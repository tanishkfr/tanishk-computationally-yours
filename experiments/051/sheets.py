import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).parent
EVIDENCE = ROOT / "evidence"
BLIND_ORDERS = (
    (3, 8, 0, 6, 5, 2, 9, 4, 1, 7),
    (6, 2, 7, 5, 1, 9, 4, 8, 0, 3),
    (5, 9, 2, 4, 8, 0, 7, 3, 6, 1),
)


def font(points):
    try:
        return ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", points)
    except OSError:
        return ImageFont.load_default(points)


def sheet(name, title, rows, captures, *, width, labelled=True, crop=False, destination=EVIDENCE):
    height = round(width * 594 / 420) if not crop else width
    margin, gap = 24, 12
    header = 47 if labelled else 0
    labels = 49 if labelled else 0
    columns = max(len(row["cells"]) for row in rows)
    image = Image.new("RGB", (2 * margin + columns * width + (columns - 1) * gap,
        2 * margin + header + len(rows) * (height + labels + gap) - gap), "#181817")
    draw = ImageDraw.Draw(image)
    if labelled:
        draw.text((margin, margin), f"O / 051   {title}", font=font(24), fill="#f4eee0")
    for index, row in enumerate(rows):
        y = margin + header + index * (height + labels + gap)
        if labelled:
            draw.text((margin, y), row["title"], font=font(16), fill="#f4eee0")
        for column, cell in enumerate(row["cells"]):
            x = margin + column * (width + gap)
            if labelled:
                draw.text((x, y + 24), cell["label"], font=font(14), fill="#cfc7b6")
            capture = captures[cell["id"]]
            with Image.open(capture["file"]) as source:
                source = source.convert("RGB")
                if crop:
                    cx, cy = capture["layout"]["centre"]
                    cx = round(cx * source.width / 420)
                    cy = round(cy * source.height / 594)
                    before = width // 2
                    after = width - before
                    panel = source.crop((cx - before, cy - before, cx + after, cy + after))
                else:
                    panel = source.resize((width, height), Image.Resampling.LANCZOS)
                image.paste(panel, (x, y + labels))
    image.save(destination / f"{name}.jpg", quality=93, subsampling=0, optimize=True)


def verify_sweep(rows, captures, report, destination):
    count = 0
    for row in rows:
        reference = captures[row["cells"][0]["id"]]["layout"]
        for cell in row["cells"]:
            capture = captures[cell["id"]]
            layout = capture["layout"]
            if any(layout[key] != reference[key] for key in ("centre", "opening")):
                raise ValueError(f"{row['title']} changed opening geometry between studies")
            x, y = layout["centre"]
            with Image.open(capture["file"]) as source:
                pixel = source.convert("RGBA").getpixel((round(x * source.width / 420), round(y * source.height / 594)))
            if pixel != (0, 0, 0, 255):
                raise ValueError(f"{row['title']} has a non-black opening in {cell['label']}")
            count += 1
    report["sweep"] = {"seeds": len(rows), "opaqueBlackCentres": count, "sameGeometryAcrossStudies": True}
    (destination / "verification.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main(mode):
    data = json.loads((ROOT / "work" / f"{mode}.json").read_text(encoding="utf-8"))
    rows, captures = data["rows"], data["captures"]
    final = mode == "final"
    destination = EVIDENCE / "final" if final else EVIDENCE
    interval = "A–E" if mode != "comparison" else "A–D"
    name = "pilot" if mode == "pilot" else "treatments"
    sheet(name, f"{interval} · Matched treatments", rows["treatments"], captures, width=234,
          destination=ROOT / "work" if mode == "pilot" else destination)
    if mode == "pilot":
        return

    verify_sweep(rows["sweep"], captures, data["verification"], destination)
    history = rows["history"]
    sheet("matched-history", "046–051 · Same origin and time", history, captures, width=182, destination=destination)
    blind = []
    key = []
    for index, (row, order) in enumerate(zip(history, BLIND_ORDERS, strict=True)):
        if final:
            spot = (2, 7, 1)[index]
            order = (*order[:spot], 10, *order[spot:])
        cells = [row["cells"][column] for column in order]
        blind.append({"cells": cells})
        key.append({"painting": row["title"], "columns": [cell["label"] for cell in cells]})
    sheet("matched-unlabelled", "", blind, captures, width=182, labelled=False, destination=destination)
    (destination / "unlabelled-key.json").write_text(json.dumps(key, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for row in history:
        name = row["title"].lower().replace(" ", "-")
        paired = [{"title": "Earlier experiments", "cells": row["cells"][:6]},
                  {"title": "Experiment 051", "cells": row["cells"][6:]}]
        sheet(name, row["title"], paired, captures, width=246, destination=destination)

    sheet("opening-details", f"{interval} · Opening details at capture scale", rows["treatments"], captures,
          width=232, crop=True, destination=destination)
    sheet("consumption", "Vermilion Plume · Consumption", rows["consumption"], captures, width=202, destination=destination)
    for start in range(0, len(rows["keySeeds"]), 3):
        sheet(f"key-seeds-{start // 3 + 1}", f"{interval} · Earlier automatic seeds", rows["keySeeds"][start:start + 3],
              captures, width=212, destination=destination)
    sheet("recorded-origins", f"{interval} · Recorded Moment and Daily origins", rows["origins"], captures,
          width=202, destination=destination)
    for column, letter in enumerate("abcde" if final else "abcd"):
        grouped = []
        for start in range(0, len(rows["sweep"]), 10):
            group = rows["sweep"][start:start + 10]
            cells = [dict(row["cells"][column], label=row["title"]) for row in group]
            grouped.append({"title": f"{group[0]['title']}–{group[-1]['title'].split()[-1]}", "cells": cells})
        title = rows["sweep"][0]["cells"][column]["label"]
        sheet(f"sweep-{letter}", title, grouped, captures, width=146, destination=destination)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "comparison")

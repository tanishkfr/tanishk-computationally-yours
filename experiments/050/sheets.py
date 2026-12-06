import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).parent
evidence = root / "evidence"

def font(size):
    try:
        return ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", size)
    except OSError:
        return ImageFont.load_default(size)

def sheet(name, rows, captures, *, width=215, labelled=True):
    height = round(width * 594 / 420)
    side, gap, top = 24, 12, 56 if labelled else 0
    label_height = 49 if labelled else 0
    columns = max(len(row["cells"]) for row in rows)
    image = Image.new("RGB", (2 * side + columns * width + (columns - 1) * gap,
        2 * side + top + len(rows) * (height + label_height + gap) - gap), "#181817")
    draw = ImageDraw.Draw(image)
    if labelled:
        draw.text((side, side), "O / 050   " + name.replace("-", " ").capitalize(),
                  font=font(23), fill="#f1ead9")
    for j, row in enumerate(rows):
        y = side + top + j * (height + label_height + gap)
        if labelled:
            draw.text((side, y), row["title"], font=font(16), fill="#f0ecdf")
        for i, cell in enumerate(row["cells"]):
            x = side + i * (width + gap)
            if labelled:
                draw.text((x, y + 23), cell["label"], font=font(13), fill="#c4bcaa")
            with Image.open(captures[cell["id"]]["file"]) as source:
                image.paste(source.convert("RGB").resize((width, height), Image.Resampling.LANCZOS),
                            (x, y + label_height))
    image.save(evidence / (name + ".jpg"), quality=92, subsampling=0, optimize=True)

def main(mode):
    path = root / "work" / (mode + ".json")
    data = json.loads(path.read_text(encoding="utf-8"))
    captures = data["captures"]
    for name, rows in data["rows"].items():
        if name == "automatic":
            for start in range(0, len(rows), 15):
                section = rows[start:start + 15]
                grouped = [{"title": group[0]["title"] + " to " + group[-1]["title"],
                            "cells": [dict(row["cells"][0], label=row["title"]) for row in group]}
                           for group in (section[j:j + 5] for j in range(0, len(section), 5))]
                sheet(f"automatic-{121+start}-{121+start+len(section)-1}", grouped, captures)
        elif name in ("required", "alternates"):
            for start in range(0, len(rows), 4):
                prefix = mode + "-" if mode != "final" else ""
                sheet(f"{prefix}{name}-{start//4+1}", rows[start:start + 4], captures)
        else:
            prefix = mode + "-" if mode != "final" else ""
            sheet(prefix + name, rows, captures, width=185 if name in ("history", "progression") else 215)
    if "history" in data["rows"]:
        order = [[3, 0, 5, 6, 2, 4, 1], [6, 1, 5, 2, 0, 3, 4], [4, 2, 1, 6, 3, 5, 0]]
        blinded = [{"cells": [row["cells"][i] for i in order[j]]}
                   for j, row in enumerate(data["rows"]["history"])]
        sheet("history-unlabelled", blinded, captures, width=185, labelled=False)
    if mode == "final":
        for item in captures.values():
            item.pop("file")
        (evidence / "renders.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "final")

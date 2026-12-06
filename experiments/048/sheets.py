import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parent
FONT = Path("C:/Windows/Fonts")
BG = "#191916"
FG = "#f2ece1"


def font(size):
    try:
        return ImageFont.truetype(str(FONT / "segoeui.ttf"), size)
    except OSError:
        return ImageFont.load_default(size=size)


def sheet(stem, title, rows, captures, width=250, hide_labels=False):
    margin, gap = 16, 10
    height = round(width * 594 / 420)
    columns = max(len(row["cells"]) for row in rows)
    header = 53 if title else margin
    row_height = height + gap + (42 if not hide_labels else 0)
    board = Image.new("RGB", (2 * margin + columns * (width + gap) - gap,
                              header + len(rows) * row_height + margin - gap), BG)
    draw = ImageDraw.Draw(board)
    if title:
        draw.text((margin, 12), title, fill=FG, font=font(22))
    for y, row in enumerate(rows):
        top = header + y * row_height
        if not hide_labels:
            draw.text((margin, top), row["title"], fill=FG, font=font(15))
            top += 21
        for x, cell in enumerate(row["cells"]):
            left = margin + x * (gap + width)
            with Image.open(captures[cell["id"]]["file"]) as artwork:
                board.paste(artwork.convert("RGB").resize((width, height), Image.Resampling.LANCZOS),
                            (left, top))
            if not hide_labels:
                draw.text((left, top + height + 2), cell["label"], fill=FG, font=font(13))
    path = ROOT / "evidence" / (stem + ".jpg")
    path.parent.mkdir(parents=True, exist_ok=True)
    board.save(path, quality=92, subsampling=0)
    print(path.name)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=["first", "refined", "final"])
    options = parser.parse_args()
    data = json.loads((ROOT / "work" / (options.mode + ".json")).read_text(encoding="utf-8"))
    rows, captures = data["rows"], data["captures"]
    if options.mode in ("first", "refined"):
        sheet(options.mode, "048 / Native spiral exploration", rows[options.mode], captures)
        return
    for key, title in {
        "studies": "048 / Compositional studies",
        "turns": "048 / Turn count and spacing",
        "topology": "048 / Reprojected and native pigment territories",
        "centre": "048 / Centre treatments",
        "depth": "048 / Depth treatments",
        "matched": "045, 047 and 048 / Matched stills",
        "history": "045, 046, 047 and 048 / Matched stills",
        "genesis": "048 / Five recorded Genesis origins",
        "stages": "048 / Six moments",
    }.items():
        sheet(key, title, rows[key], captures, width=215 if key == "stages" else 244)
    blind = []
    for index, row in enumerate(rows["history"]):
        cells = row["cells"]
        order = [2, 0, 3, 1] if index % 2 == 0 else [1, 3, 0, 2]
        blind.append({**row, "cells": [cells[i] for i in order]})
    sheet("history-unlabelled", "", blind, captures, hide_labels=True)
    for start in (41, 61):
        subset = rows["automatic"][start - 41:start - 41 + 20]
        grid = [{"title": "", "cells": [{"id": item["cells"][0]["id"], "label": item["title"]}
                                        for item in subset[index:index + 5]]}
                for index in range(0, len(subset), 5)]
        sheet(f"seeds-{start}", f"048 / Seeds {start}–{start + 19}", grid, captures, width=220)


if __name__ == "__main__":
    main()

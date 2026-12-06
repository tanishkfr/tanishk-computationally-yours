from pathlib import Path
import json
import sys
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).parent
evidence = root / "evidence"
mode = sys.argv[1] if len(sys.argv) > 1 else "final"
data = json.loads((root / "work" / f"{mode}.json").read_text(encoding="utf-8"))
captures = data["captures"]

def font(size):
    try:
        return ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", size)
    except OSError:
        return ImageFont.load_default(size)

def make_sheet(name, matrix, *, width=240, labelled=True):
    height = round(width * 594 / 420)
    side, gap, title = 24, 12, 56 if labelled else 0
    row_label = 50 if labelled else 0
    nx = max(len(row["cells"]) for row in matrix)
    page = Image.new("RGB",
        (2 * side + nx * width + (nx - 1) * gap,
         2 * side + title + len(matrix) * (height + row_label + gap) - gap),
        "#181817" if labelled else "#222221")
    draw = ImageDraw.Draw(page)
    if labelled:
        draw.text((side, side), "O / 049   " + name.replace("-", " ").capitalize(), font=font(23), fill="#f1ead9")
    for j, row in enumerate(matrix):
        y = side + title + j * (height + row_label + gap)
        if labelled:
            draw.text((side, y), row["title"], font=font(16), fill="#f0ecdf")
        for i, cell in enumerate(row["cells"]):
            x = side + i * (width + gap)
            if labelled:
                draw.text((x, y + 24), cell["label"], font=font(13), fill="#b9b2a1")
            with Image.open(captures[cell["id"]]["file"]) as image:
                page.paste(image.convert("RGB").resize((width, height), Image.Resampling.LANCZOS), (x, y + row_label))
    page.save(evidence / (name + ".jpg"), quality=92, subsampling=0, optimize=True)

for key, matrix in data["rows"].items():
    if key == "stages-048":
        continue
    if key == "automatic":
        for i in range(0, len(matrix), 20):
            subset = matrix[i:i+20]
            make_sheet(f"automatic-{81+i}-{81+i+len(subset)-1}", [
                {"title": f"Seeds {subset[j]['title'].split()[-1]}–{subset[j+4]['title'].split()[-1]}",
                 "cells": [dict(row["cells"][0], label=row["title"]) for row in subset[j:j+5]]}
                for j in range(0, len(subset), 5)], width=205)
        continue
    label = f"first-{key}" if mode == "first" else key
    if key == "automatic-alternates":
        for i in range(0, len(matrix), 5):
            make_sheet(f"{label}-{i//5+1}", matrix[i:i+5], width=210)
        continue
    make_sheet(label, matrix, width=220 if len(matrix) < 7 else 190)
    if key == "history":
        order = [[3, 0, 5, 2, 4, 1], [1, 5, 2, 0, 3, 4], [4, 2, 1, 3, 5, 0]]
        make_sheet("history-unlabelled", [
            {"cells": [row["cells"][i] for i in order[j]]} for j, row in enumerate(matrix)
        ], labelled=False)


if "stages-048" in data["rows"]:
    matrix = []
    for old, current in zip(data["rows"]["stages-048"], data["rows"]["stages"]):
        matrix += [dict(old, title=old["title"] + " / 048 Native"),
                   dict(current, title=current["title"] + " / 049 Integrated")]
    make_sheet("stages-matched", matrix)

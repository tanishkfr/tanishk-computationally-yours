"""Build still-image contact sheets from the captured Press PNGs."""

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
EXPERIMENT = ROOT / "experiments" / "047"
EVIDENCE = EXPERIMENT / "evidence"
WORK = EXPERIMENT / "work"


def font(size):
    try:
        return ImageFont.truetype("arial.ttf", size)
    except OSError:
        return ImageFont.load_default(size=size)


def sheet(destination, title, rows, blind=False):
    width, height = (250, 354) if len(rows[0]) < 5 else (206, 292)
    gutter, margin = 10, 16
    heading = 0 if blind else 45
    label_height = 0 if blind else 22
    columns = max(len(row) for row in rows)
    canvas = Image.new("RGB", (2 * margin + columns * width + (columns - 1) * gutter,
        2 * margin + heading + len(rows) * (height + label_height) + (len(rows) - 1) * gutter), "#1a1717")
    draw = ImageDraw.Draw(canvas)
    if title:
        draw.text((margin, margin), title, font=font(23), fill="#f3eade")
    for y, row in enumerate(rows):
        for x, (file, label) in enumerate(row):
            left = margin + x * (width + gutter)
            top = margin + heading + y * (height + label_height + gutter)
            with Image.open(ROOT / file) as source:
                image = source.convert("RGB").resize((width, height), Image.Resampling.LANCZOS)
            canvas.paste(image, (left, top))
            if not blind:
                draw.text((left, top + height + 3), label, font=font(13), fill="#f3eade")
    canvas.save(destination, quality=92, subsampling=0)


def main():
    first = "first" in sys.argv
    manifest = json.loads((WORK / "first.json" if first else EVIDENCE / "renders.json").read_text(encoding="utf-8"))
    destination = EVIDENCE / "studies"
    destination.mkdir(exist_ok=True)
    for entry in manifest["matrix"]:
        rows = [[(manifest["captures"][item["id"]]["file"], item["caption"]) for item in row]
                for row in entry["rows"]]
        sheet(destination / (entry["name"] + ".jpg"), entry["title"], rows, entry["blind"])
        if entry["name"] == "matched":
            finalists = [row for title in ("Vermilion Plume", "Teal Fault")
                         for row in rows if row[0][1] == title]
            sheet(destination / "finalists.jpg", "047 / Vermilion Plume and Teal Fault", finalists)


if __name__ == "__main__":
    main()

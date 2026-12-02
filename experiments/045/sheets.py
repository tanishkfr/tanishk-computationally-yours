"""Assemble evidence sheets from the actual 041/045 browser renders."""
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageStat

ROOT = Path(__file__).resolve().parent
EVIDENCE = ROOT / "evidence"
WORK = ROOT / "work" / "audit"
STAGES = ["Existence", "Desire", "Attraction", "Everything", "Consumption", "Nothing"]


def font(size):
    try:
        return ImageFont.truetype("arial.ttf", size)
    except OSError:
        return ImageFont.load_default(size=size)


def sheet(path, title, rows, width=160, height=225):
    margin, gutter, caption = 18, 11, 29
    cols = max(len(row) for row in rows)
    out = Image.new("RGB", (margin * 2 + (width + gutter) * cols - gutter,
                            64 + len(rows) * (height + caption) + margin), "#181516")
    draw = ImageDraw.Draw(out)
    draw.text((margin, 17), title, fill="#f2ebe1", font=font(24))
    for y, row in enumerate(rows):
        for x, (file, label) in enumerate(row):
            with Image.open(file) as source:
                picture = source.convert("RGB")
                picture.thumbnail((width, height), Image.Resampling.LANCZOS)
            left = margin + x * (width + gutter)
            top = 64 + y * (height + caption)
            out.paste(picture, (left, top))
            draw.text((left, top + height + 3), label, fill="#e5dcd3", font=font(13))
    out.save(path, quality=92, subsampling=0)


def audit_sheets(data):
    folder = EVIDENCE / "parameters"
    folder.mkdir(exist_ok=True)
    metrics = {}
    for key, group in data["audit"].items():
        levels = group["levels"]
        chunks = [range(start, min(start + 5, len(levels))) for start in range(0, len(levels), 5)]
        for page, indices in enumerate(chunks, 1):
            rows = []
            for row in group["rows"]:
                rows.append([(WORK / (row["images"][i]["file"] + ".png"),
                              f'{row["seed"]} / {levels[i]}') for i in indices])
            suffix = f"-{page}" if len(chunks) > 1 else ""
            title = "Time / Existence, Everything, Nothing" if key == "time" else f'{key}  /  time {group["time"]:.2f}'
            sheet(folder / (key + suffix + ".jpg"), title, rows)
        metrics[key] = []
        for row in group["rows"]:
            paths = [WORK / (image["file"] + ".png") for image in row["images"]]
            with Image.open(paths[0]) as source:
                first = source.convert("RGB")
            differences = []
            for path in paths[1:]:
                with Image.open(path) as source:
                    delta = ImageChops.difference(first, source.convert("RGB"))
                differences.append(round(sum(ImageStat.Stat(delta).mean) / (3 * 255) * 100, 3))
            metrics[key].append({"seed": row["seed"], "meanAbsoluteChannelDifferencePctFromFirst": differences})
    (folder / "pixel-measurements.json").write_text(json.dumps(metrics, indent=2) + "\n", encoding="utf-8")
    texture = data["nativeTextureScale"]
    rows = [[(WORK / (item["file"] + ".png"), f'{item["seed"]} / {item["value"]}')
             for item in texture[start:start + 3]] for start in range(0, len(texture), 3)]
    sheet(folder / "markScale-native-a2.jpg", "Texture scale  /  A2 detail", rows, 250, 250)


def review_sheets(data):
    folder = EVIDENCE / "curation"
    folder.mkdir(exist_ok=True)
    candidates = data["candidates"]
    for start in range(0, len(candidates), 10):
        tiles = [(WORK / (item["key"] + ".png"), item["key"].removeprefix("hero-"))
                 for item in candidates[start:start + 10]]
        first, last = start + 1, start + len(tiles)
        sheet(folder / f"candidates-{first:02}-{last:02}.jpg", f"041   /   Candidates {first:02}–{last:02}",
              [tiles[:5], tiles[5:]], 174, 246)
    rows = []
    for start in range(0, len(data["stages"]), 6):
        rows.append([(WORK / (item["file"] + ".png"), f"{stage}  {item['time']:.2f}")
                     for item, stage in zip(data["stages"][start:start + 6], STAGES)])
    sheet(EVIDENCE / "narrative.jpg", "Six stages  /  Collection A, Diagonal 1, Currents 23", rows, 140, 198)


if __name__ == "__main__":
    audit = json.loads((EVIDENCE / "audit.json").read_text(encoding="utf-8"))
    audit_sheets(audit)
    review_sheets(audit)

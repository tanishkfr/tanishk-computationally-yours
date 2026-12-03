"""Build matched review sheets from the original browser PNGs."""
import hashlib
import json
from pathlib import Path
from random import Random
from sys import argv

from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageStat


EVIDENCE = Path(__file__).resolve().parent / "evidence"
TILE = (278, 393)
GUTTER = 10
MARGIN = 16


def font(size):
    try:
        return ImageFont.truetype("arial.ttf", size)
    except OSError:
        return ImageFont.load_default(size=size)


def sheet(path, rows, pictures, labels=(), tile=TILE):
    width, height = tile
    columns = len(rows[0][1])
    header, caption = (27, 25) if labels else (0, 0)
    out = Image.new("RGB", (2 * MARGIN + columns * width + (columns - 1) * GUTTER,
                            2 * MARGIN + header + len(rows) * (height + caption)
                            + (len(rows) - 1) * GUTTER), "#181616")
    draw = ImageDraw.Draw(out)
    if labels:
        for column, label in enumerate(labels):
            draw.text((MARGIN + column * (width + GUTTER), MARGIN), label,
                      fill="#f4eee7", font=font(17))
    for row, (work, order) in enumerate(rows):
        top = MARGIN + header + row * (height + caption + GUTTER)
        for column, variant in enumerate(order):
            photo = pictures[work["key"], variant].resize(tile, Image.Resampling.LANCZOS)
            out.paste(photo, (MARGIN + column * (width + GUTTER), top))
        if labels:
            draw.text((MARGIN, top + height + 4), f'{work["title"]}   /   Seed {work["config"]["seed"]}',
                      fill="#f4eee7", font=font(15))
    out.save(path, quality=94, subsampling=0)


def opening_crop(picture, work, size):
    x, y = map(round, work["openingCenter"])
    half = size // 2
    return picture.crop((x - half, y - half, x + half, y + half))


def verified_still(capture):
    file = EVIDENCE / "stills" / capture["file"]
    assert hashlib.sha256(file.read_bytes()).hexdigest() == capture["pngSha256"]
    with Image.open(file) as image:
        assert image.size == (840, 1188)
        return image.convert("RGB")


def outline_review():
    key = "hero-collection-A"
    original = json.loads((EVIDENCE / "combined.json").read_text(encoding="utf-8"))["variants"]["wider"]
    options = json.loads((EVIDENCE / "outlines.json").read_text(encoding="utf-8"))["variants"]
    variants = {"original": original, **options}
    # Same blue region as the annotated view, from the original still pixels.
    crop = (145, 124, 585, 564)
    pictures = {(key, name): verified_still(next(work for work in option["works"] if work["key"] == key)).crop(crop)
                for name, option in variants.items()}
    for name in options:
        assert ImageChops.difference(pictures[key, "original"], pictures[key, name]).getbbox()
    work = {"key": key, "title": "Collection A", "config": {"seed": 4}}
    sheet(EVIDENCE / "outline-review.png", [(work, tuple(variants))], pictures,
          ("Original wider opening", "Outlines removed", "Black outlines"), (440, 440))


def main(study):
    baseline = json.loads((EVIDENCE / "baseline.json").read_text(encoding="utf-8"))["works"]
    variants = json.loads((EVIDENCE / f"{study}.json").read_text(encoding="utf-8"))["variants"]
    order = ("baseline", *variants)
    baseline_label = "Baseline" if study == "convergence" else "045 baseline"
    labels = (baseline_label, *(name.title() for name in variants))
    if study == "combined":
        labels = (baseline_label, "Balanced combination", "Combination + wider opening")
    prefix = "" if study == "convergence" else f"{study}-"
    pictures = {}
    deltas = {}
    core = {}
    for index, work in enumerate(baseline):
        key = work["key"]
        deltas[key] = {}
        for variant in order:
            capture = work if variant == "baseline" else variants[variant]["works"][index]
            assert capture["key"] == key
            pictures[key, variant] = verified_still(capture)
            if study in ("depth", "opening", "combined"):
                crop = opening_crop(pictures[key, variant], work, 160)
                dark_pixels = sum(count for count, rgb in crop.getcolors(crop.width * crop.height) if max(rgb) <= 3)
                core.setdefault(key, {})[variant] = dark_pixels
            if variant != "baseline":
                difference = ImageChops.difference(pictures[key, "baseline"], pictures[key, variant])
                deltas[key][variant] = round(sum(ImageStat.Stat(difference).mean) * 100 / (3 * 255), 3)

    rng = Random(46)
    unlabelled = {}
    for start in range(0, len(baseline), 2):
        group = baseline[start:start + 2]
        suffix = f"{start + 1:02}-{start + len(group):02}"
        tile = (390, 552) if study == "opening" else TILE
        sheet(EVIDENCE / f"{prefix}matched-{suffix}.jpg", [(work, order) for work in group], pictures, labels, tile)
        rows = [(work, rng.sample(order, len(order))) for work in group]
        file = f"{prefix}unlabelled-{suffix}.jpg"
        sheet(EVIDENCE / file, rows, pictures, tile=tile)
        unlabelled[file] = [{"work": work["key"], "leftToRight": order} for work, order in rows]

    if study in ("depth", "opening", "combined"):
        works = [baseline[1], baseline[6]] if study == "depth" else [baseline[0], baseline[7]]
        crops = {(work["key"], variant): opening_crop(pictures[work["key"], variant], work, 300)
                 for work in works for variant in order}
        sheet(EVIDENCE / f"{study}-detail.jpg", [(work, order) for work in works], crops, labels, (300, 300))
    if core:
        for counts in core.values():
            assert counts["baseline"] > 0
            for name in variants:
                ratio = counts[name] / counts["baseline"]
                if study == "opening" or (study == "combined" and name == "wider"):
                    assert 1.0 < ratio < 1.45
                else:
                    assert 0.98 < ratio < 1.02

    (EVIDENCE / f"{prefix}unlabelled-key.json").write_text(json.dumps(unlabelled, indent=2) + "\n", encoding="utf-8")
    measurements = {
        "meanAbsoluteRGBChannelDifferencePercentFromBaseline": deltas,
    }
    if core:
        measurements["nearBlackPixelsWithin160pxSquareAtOpening"] = core
    (EVIDENCE / f"{prefix}pixel-differences.json").write_text(json.dumps(measurements, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    for study in argv[1:] or ["convergence"]:
        if study == "outlines":
            outline_review()
        else:
            main(study)

"""Prepare sRGB masters and verify native pixels and tile joins."""

import hashlib
import json
import struct
import zlib

from PIL import Image, ImageChops, ImageDraw, ImageStat

from sheets import ROOT, EVIDENCE, WORK, font

SIZE = (4961, 7016)
TILE_PROBE = (1984, 3008, 2112, 3136)
CROP = 540


def sha(data):
    return hashlib.sha256(data).hexdigest()


def tag_srgb(path, record):
    data = path.read_bytes()
    with Image.open(path) as image:
        has_srgb = "srgb" in image.info
    if has_srgb:
        record["sha256"] = sha(data)
        record["bytes"] = len(data)
        return
    assert sha(data) == record["sha256"]
    assert data[:16] == b"\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR"
    # Canvas drawing uses sRGB. Declare this without re-encoding the pixels.
    chunk = b"sRGB\x00"
    tagged = data[:33] + struct.pack(">I", 1) + chunk + struct.pack(">I", zlib.crc32(chunk)) + data[33:]
    path.write_bytes(tagged)
    record["browserSha256"] = record["sha256"]
    record["sha256"] = sha(tagged)
    record["bytes"] = len(tagged)


def open_crop(path, origin):
    x, y = origin
    with Image.open(path) as image:
        return image.crop((x, y, x + CROP, y + CROP)).convert("RGB")


def make_details(approved, study, entry):
    margin, gap, heading, caption = 16, 14, 56, 25
    sheet = Image.new("RGB", (margin * 2 + CROP * 2 + gap,
        heading + margin + (CROP + caption + gap) * len(entry["crops"])), "#1a1717")
    draw = ImageDraw.Draw(sheet)
    draw.text((margin, 12), entry["name"] + " / A2 at 1:1 pixels", font=font(23), fill="#f3eade")
    for row, region in enumerate(entry["crops"]):
        top = heading + row * (CROP + caption + gap)
        for col, (file, treatment) in enumerate([(approved, "approved"), (study, "study")]):
            left = margin + col * (CROP + gap)
            sheet.paste(open_crop(file, region[treatment]), (left, top))
            label = ("045 baseline" if col == 0 else "047 hybrid") + " / " + region["title"]
            draw.text((left, top + CROP + 4), label, font=font(15), fill="#f3eade")
    destination = EVIDENCE / "details" / (entry["slug"] + ".png")
    destination.parent.mkdir(exist_ok=True)
    sheet.save(destination)
    return destination.relative_to(ROOT).as_posix()


def main():
    prints = json.loads((WORK / "print-exports.json").read_text(encoding="utf-8"))
    baseline = json.loads((EVIDENCE / "renders.json").read_text(encoding="utf-8"))["baselineRows"]
    for entry in prints:
        path = ROOT / entry["print"]["file"]
        tag_srgb(path, entry["print"])
        assert path.stat().st_size < 50_000_000
        with Image.open(path) as image:
            assert image.format == "PNG" and image.size == SIZE
            assert image.info["srgb"] == 0
            dpi = image.info["dpi"]
            assert all(abs(value - 300) < .01 for value in dpi)
            image.verify()
        with Image.open(path) as image, Image.open(WORK / (entry["slug"] + "-seam.png")) as seam:
            assert image.getchannel("A").getextrema() == (255, 255)
            delta = ImageChops.difference(image.crop(TILE_PROBE).convert("RGB"), seam.convert("RGB"))
            stats = ImageStat.Stat(delta)
            assert max(stats.mean) < 0.15, stats.mean
            entry["verification"] = {"dimensions": SIZE, "ppi": dpi, "srgbChunk": True, "opaque": True,
                "tileProbe": {"box": TILE_PROBE, "meanChannelDifference": stats.mean, "maximumDifference": max(v[1] for v in stats.extrema)}}
        matching = next(item for item in baseline if item["reproduction"]["config"]["seed"] == entry["seed"])
        approved = (EVIDENCE.parent / matching["originalA2"]).resolve()
        entry["details"] = make_details(approved, path, entry)
        print(entry["slug"], entry["verification"])
    (EVIDENCE / "print-exports.json").write_text(json.dumps(prints, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()

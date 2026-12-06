import hashlib
import json
import struct
import zlib
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

from sheets import BG, FG, font


ROOT = Path(__file__).resolve().parent
EVIDENCE = ROOT / "evidence"
WORK = ROOT / "work"
CROP = 360
SIZE = (4961, 7016)
POINTS = {
    "vermilion-plume": [(0.44, 0.53), (0.31, 0.34), (0.73, 0.17)],
    "seed-48": [(0.53, 0.42), (0.42, 0.47), (0.25, 0.74)],
    "seed-70": [(0.51, 0.45), (0.66, 0.37), (0.22, 0.75)],
    "seed-76": [(0.49, 0.56), (0.43, 0.67), (0.29, 0.27)],
}


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write(path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def chunks(data):
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    found = {}
    offset = 8
    while offset < len(data):
        length, kind = struct.unpack_from(">I4s", data, offset)
        content = data[offset + 8:offset + 8 + length]
        crc = struct.unpack_from(">I", data, offset + 8 + length)[0]
        assert crc == zlib.crc32(kind + content) & 0xffffffff, kind
        if kind in (b"IHDR", b"sRGB", b"pHYs"):
            assert kind not in found
            found[kind] = content
        offset += length + 12
    return found


def native_crop(image, x, y):
    left, top = x - CROP // 2, y - CROP // 2
    return image.crop((left, top, left + CROP, top + CROP))


def channel_stats(image):
    hist = image.histogram()
    maximum = max(index % 256 for index, count in enumerate(hist) if count)
    mean = sum(index % 256 * count for index, count in enumerate(hist)) / sum(hist)
    return {"maxChannelDifference": maximum, "meanChannelDifference": mean}


def main():
    renders = read(WORK / "final.json")
    items = read(WORK / "prints.json")
    assert len(items) == len(read(ROOT / "selection.json"))
    margin, gap = 16, 10
    row_height = CROP + 38
    column_titles = ["Inner turns", "Compressed structures", "Pigment boundary",
                     "Outer surface", "Horizontal and vertical tile joins"]
    width = 2 * margin + len(column_titles) * (CROP + gap) - gap
    crops = Image.new("RGB", (width, 78 + len(items) * row_height), BG)
    draw = ImageDraw.Draw(crops)
    draw.text((margin, 12), "048 / A2 details at native pixels", fill=FG, font=font(23))
    for column, title in enumerate(column_titles):
        draw.text((margin + column * (CROP + gap), 48), title, fill=FG, font=font(15))

    preview_width, preview_height = 310, 438
    primary = Image.new("RGB", (2 * margin + len(items) * (preview_width + gap) - gap,
                                95 + preview_height), BG)
    primary_draw = ImageDraw.Draw(primary)
    primary_draw.text((margin, 12), "O / Spiral recession · A2 candidates", fill=FG, font=font(23))
    preview_dir = EVIDENCE / "candidates"
    preview_dir.mkdir(parents=True, exist_ok=True)

    catalogue = []
    for number, entry in enumerate(items, 1):
        path = ROOT / entry["print"]["file"]
        data = path.read_bytes()
        header = chunks(data)
        assert header[b"sRGB"] == b"\x00"
        assert struct.unpack(">IIB", header[b"pHYs"]) == (11811, 11811, 1)
        assert hashlib.sha256(data).hexdigest() == entry["print"]["sha256"]
        with Image.open(path) as image:
            assert image.size == SIZE
            if image.mode == "RGBA":
                assert image.getchannel("A").getextrema() == (255, 255)
            image = image.convert("RGB")
        top = 74 + (number - 1) * row_height
        draw.text((margin, top), entry["title"], fill=FG, font=font(15))
        points = [entry["nativeCentre"]] + [(round(x * SIZE[0]), round(y * SIZE[1]))
                                          for x, y in POINTS[entry["slug"]]]
        join_x, join_y, join_w, join_h = entry["join"]
        points.append([join_x + join_w // 2, join_y + join_h // 2])
        for column, (x, y) in enumerate(points):
            crops.paste(native_crop(image, x, y), (margin + column * (CROP + gap), top + 21))

        tile = image.crop((join_x, join_y, join_x + join_w, join_y + join_h))
        with Image.open(WORK / (entry["slug"] + "-join.png")) as direct:
            diff = ImageChops.difference(tile, direct.convert("RGB"))
        entry["joinDifference"] = channel_stats(diff)
        assert entry["joinDifference"]["maxChannelDifference"] <= 1, entry["joinDifference"]

        capture = renders["captures"][entry["id"]]
        with Image.open(capture["file"]) as preview:
            small = image.resize(preview.size, Image.Resampling.BOX)
            entry["previewDownsampleDifference"] = channel_stats(ImageChops.difference(small, preview.convert("RGB")))
        entry["parameters"] = {**capture["record"]["config"]}
        entry["palette"] = capture["details"]["harmony"]
        entry["resolution"] = list(SIZE)
        entry["ppi"] = 300
        entry["profile"] = "sRGB"
        entry["nativeCropCentres"] = dict(zip(column_titles, points))
        preview_path = preview_dir / (entry["slug"] + ".jpg")
        image.resize((630, 891), Image.Resampling.LANCZOS).save(preview_path, quality=92, subsampling=0)
        left = margin + (number - 1) * (preview_width + gap)
        primary.paste(image.resize((preview_width, preview_height), Image.Resampling.LANCZOS), (left, 52))
        primary_draw.text((left, 52 + preview_height + 6), entry["title"], fill=FG, font=font(15))
        catalogue.append({
            "number": f"048 · {number:02}", "title": entry["title"], "description": entry["description"],
            "preview": preview_path.relative_to(ROOT).as_posix(),
            "record": entry["reproduction"]["file"], "print": entry["print"]["file"],
        })

    crops.save(EVIDENCE / "native-details.png")
    primary.save(EVIDENCE / "finalists.jpg", quality=93, subsampling=0)
    write(EVIDENCE / "print-exports.json", items)
    write(ROOT / "catalogue.json", catalogue)
    for record in renders["captures"].values():
        del record["file"]
    write(EVIDENCE / "renders.json", renders)


if __name__ == "__main__":
    main()

import hashlib
import json
import struct
import zlib
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont

root = Path(__file__).parent
evidence = root / "evidence"
work = root / "work"
size = (4961, 7016)
paper = "#181817"
ink = "#eeeade"

def read(path):
    return json.loads(path.read_text(encoding="utf-8"))

def dump(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

def font(size):
    try:
        return ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", size)
    except OSError:
        return ImageFont.load_default(size)

def label(draw, x, y, text, height=16):
    draw.text((x, y), text, fill=ink, font=font(height))

def png_chunks(data):
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    offset = 8
    found = {}
    while offset < len(data):
        length, kind = struct.unpack_from(">I4s", data, offset)
        chunk = data[offset + 8:offset + length + 8]
        crc, = struct.unpack_from(">I", data, offset + length + 8)
        assert crc == zlib.crc32(kind + chunk) & 0xffffffff, kind
        if kind in (b"pHYs", b"sRGB"):
            assert kind not in found
            found[kind] = chunk
        offset += length + 12
    assert offset == len(data)
    return found

def native_crop(image, centre, length):
    x, y = centre
    h = length // 2
    return image.crop((x - h, y - h, x - h + length, y - h + length))

def difference(a, b):
    hist = ImageChops.difference(a, b).histogram()
    maximum = max(i % 256 for i, count in enumerate(hist) if count)
    mean = sum(i % 256 * count for i, count in enumerate(hist)) / sum(hist)
    return {"maxChannelDifference": maximum, "meanChannelDifference": round(mean, 4)}

def proof_prints(renders):
    entries = read(work / "prints.json")
    preview_dir = evidence / "finalists"
    preview_dir.mkdir(exist_ok=True)
    crop = 400
    crop_titles = ["Edge of the opening", "Inner material", "Middle pigments", "Outer surface"]
    detail = Image.new("RGB", (1692, 80 + 4 * 438), paper)
    detail_draw = ImageDraw.Draw(detail)
    label(detail_draw, 24, 18, "O / 049   Native A2 details", 23)
    for j, title in enumerate(crop_titles):
        label(detail_draw, 24 + j * 412, 55, title)
    review = Image.new("RGB", (980, 1000), paper)
    review_draw = ImageDraw.Draw(review)
    label(review_draw, 24, 18, "O / 049   Proposed print shortlist", 23)
    gallery = []
    manifest = []
    row = 0
    for index, entry in enumerate(entries):
        capture = renders["captures"][entry["id"]]
        if "print" in entry:
            path = root / entry["print"]["file"]
            data = path.read_bytes()
            chunks = png_chunks(data)
            assert chunks[b"sRGB"] == b"\0"
            assert struct.unpack(">IIB", chunks[b"pHYs"]) == (11811, 11811, 1)
            assert hashlib.sha256(data).hexdigest() == entry["print"]["sha256"]
            with Image.open(path) as source:
                assert source.size == size
                if source.mode == "RGBA":
                    assert source.getchannel("A").getextrema() == (255, 255)
                image = source.convert("RGB")
            x, y, w, h = entry["join"]
            with Image.open(work / (entry["slug"] + "-join.png")) as reference:
                stats = difference(image.crop((x, y, x + w, y + h)), reference.convert("RGB"))
            assert stats["maxChannelDifference"] <= 1, (entry["title"], stats)
            centre_x, centre_y = entry["centre"]
            edge = (centre_x + round(0.88 * entry["edgeOffset"]), centre_y)
            points = [edge] + [(round(x * size[0]), round(y * size[1])) for x, y in entry["details"]]
            entry.update({"resolution": size, "ppi": 300, "profile": "sRGB", "opaque": True,
                          "joinDifference": stats, "nativeCropCentres": dict(zip(crop_titles, points))})
            top = 79 + row * 438
            label(detail_draw, 24, top, entry["title"])
            for column, point in enumerate(points):
                detail.paste(native_crop(image, point, crop), (24 + column * 412, top + 22))
            row += 1
        else:
            with Image.open(capture["file"]) as source:
                image = source.convert("RGB")
        preview = preview_dir / (entry["slug"] + ".jpg")
        image.resize((630, 891), Image.Resampling.LANCZOS).save(preview, quality=94, subsampling=0)
        x, y = 24 + (index % 4) * 237, 60 + (index // 4) * 451
        review.paste(image.resize((223, 315), Image.Resampling.LANCZOS), (x, y))
        label(review_draw, x, y + 328, entry["title"])
        label(review_draw, x, y + 350, "A2 master" if entry["master"] else "Study still", 13)
        page = {"number": f"049 · {index+1:02}", "title": entry["title"], "description": entry["description"],
                "preview": preview.relative_to(root).as_posix(), "record": entry["record"]}
        if "print" in entry:
            page["print"] = entry["print"]["file"]
        gallery.append(page)
        manifest.append(entry)

    assert row == 4 and len(entries) == 7
    detail.save(evidence / "native-details.png", optimize=True)
    review.crop((0, 0, 980, 893)).save(evidence / "finalists.jpg", quality=93, subsampling=0)
    dump(root / "catalogue.json", gallery)
    dump(evidence / "print-exports.json", manifest)

def historical_details():
    rows = read(work / "historical-details.json")
    sheet = Image.new("RGB", (2024, 1175), paper)
    draw = ImageDraw.Draw(sheet)
    label(draw, 24, 18, "O / 049   Matched crops at A2 pixel scale", 23)
    for index, row in enumerate(rows):
        top = 64 + index * 365
        label(draw, 24, top, row["title"])
        for column, cell in enumerate(row["cells"]):
            x = 24 + column * 330
            label(draw, x, top + 21, cell["label"], 13)
            with Image.open(cell.pop("file")) as image:
                assert image.size == (320, 320)
                sheet.paste(image.convert("RGB"), (x, top + 40))
    sheet.save(evidence / "historical-details.png", optimize=True)
    dump(evidence / "historical-details.json", rows)

def motion_sheet():
    frames = [0, 14, 27, 42, 76, 99, 121, 144, 155, 168, 177, 191]
    width, height = 150, 212
    sheet = Image.new("RGB", (1000, 1016), paper)
    draw = ImageDraw.Draw(sheet)
    label(draw, 24, 18, "O / 049   Motion samples", 23)
    for side, name in enumerate(("Vermilion Plume", "Seed 70")):
        top = 56 + side * 477
        label(draw, 24, top, name)
        for i, frame in enumerate(frames):
            x = 24 + (i % 6) * 160
            y = top + 23 + (i // 6) * 224
            file = work / f"motion-{side}" / f"{frame:04d}.png"
            with Image.open(file) as image:
                sheet.paste(image.convert("RGB").resize((width, height), Image.Resampling.LANCZOS), (x, y))
            draw.rectangle((x + 3, y + 3, x + 43, y + 23), fill=paper)
            label(draw, x + 7, y + 5, f"{frame / 191:.2f}", 12)
    sheet.save(evidence / "motion-contact.jpg", quality=92, subsampling=0)

def control_audit(renders):
    report = {}
    for group in ("sizes", "positions", "turns", "compression"):
        report[group] = []
        for row in renders["rows"][group]:
            comparisons = []
            first, _, last = row["cells"]
            with Image.open(renders["captures"][first["id"]]["file"]) as a:
                with Image.open(renders["captures"][last["id"]]["file"]) as b:
                    stats = difference(a.convert("RGB"), b.convert("RGB"))
                    assert stats["meanChannelDifference"] > 0.3, (group, row["title"], stats)
                    comparisons.append({"settings": [first["label"], last["label"]], **stats})
            report[group].append({"title": row["title"], "comparisons": comparisons})
    dump(evidence / "control-audit.json", report)

renders = read(work / "final.json")
proof_prints(renders)
historical_details()
motion_sheet()
control_audit(renders)
for item in renders["captures"].values():
    item.pop("file")
dump(evidence / "renders.json", renders)

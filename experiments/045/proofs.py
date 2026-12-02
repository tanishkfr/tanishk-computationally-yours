"""Check native PNGs and make digital paper and 1:1 detail proofs."""
import hashlib
import json
import struct
import zlib
from pathlib import Path

from PIL import Image, ImageDraw
from sheets import EVIDENCE, font, sheet

ROOT = Path(__file__).resolve().parents[2]
PROOFS = EVIDENCE / "proofs"
CURATION = EVIDENCE / "curation"
MANIFEST = json.loads((EVIDENCE / "print-exports.json").read_text(encoding="utf-8"))


def tag_canvas_rgb(path, record):
    data = path.read_bytes()
    assert hashlib.sha256(data).hexdigest() == record["sha256"]
    with Image.open(path) as artwork:
        if "srgb" in artwork.info or artwork.info.get("icc_profile"):
            return
    assert data[:16] == b"\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR"
    # WebGL and 2D canvases render in their default sRGB space. Declare
    # that space, with perceptual intent, ahead of the unchanged pixel data.
    chunk = b"sRGB\x00"
    tagged = data[:33] + struct.pack(">I", 1) + chunk + struct.pack(">I", zlib.crc32(chunk)) + data[33:]
    path.write_bytes(tagged)
    record["browserSha256"] = record["sha256"]
    record["sha256"] = hashlib.sha256(tagged).hexdigest()
    record["bytes"] = len(tagged)


def check_export(record, size):
    path = ROOT / record["file"]
    tag_canvas_rgb(path, record)
    with Image.open(path) as artwork:
        assert artwork.format == "PNG" and artwork.size == size, path.name
        dpi = artwork.info.get("dpi", (0, 0))
        assert all(abs(value - 300) < .01 for value in dpi), (path.name, dpi)
        colour = {"profileEmbedded": bool(artwork.info.get("icc_profile")), "sRGBChunk": "srgb" in artwork.info}
        artwork.verify()
    with Image.open(path) as artwork:
        artwork.load()
        opaque = "A" not in artwork.getbands() or artwork.getchannel("A").getextrema() == (255, 255)
        assert opaque, path.name
        return {"file": record["file"], "size": size, "dpi": dpi, "mode": artwork.mode, "opaque": opaque, **colour}


def mounted_preview(source, destination, artwork, paper_mm, margin_mm):
    # Five proof pixels per millimetre records the placement. The browser
    # and display determine how large the proof appears on screen.
    scale = 5
    page = Image.new("RGB", tuple(dimension * scale for dimension in paper_mm), "#eee8de")
    limit = tuple((dimension - 2 * margin_mm) * scale for dimension in paper_mm)
    with Image.open(source) as incoming:
        picture = incoming.convert("RGB")
        picture.thumbnail(limit, Image.Resampling.LANCZOS)
    left = (page.width - picture.width) // 2
    top = (page.height - picture.height) // 2
    page.paste(picture, (left, top))
    ImageDraw.Draw(page).text((left, top + picture.height + 10), artwork, fill="#45362f", font=font(15))
    page.save(destination, quality=95, subsampling=0, dpi=(127, 127))


def collection_sheet():
    previews = json.loads((EVIDENCE.parent / "catalogue.json").read_text(encoding="utf-8"))
    items = [(EVIDENCE.parent / work["preview"], work["number"] + " / " + work["title"]) for work in previews]
    sheet(CURATION / "final-edition.jpg", "O  /  Final Edition", [items[:4], items[4:]], 248, 351)


def main():
    verified = []
    native_origins = [(1760, 3900), (860, 2640), (2970, 4190)]
    verification = [work for work in MANIFEST if work["proof"]]
    for work in MANIFEST:
        verified.append(check_export(work["print"], (4961, 7016)))
    for work, (left, top) in zip(verification, native_origins):
        verified.append(check_export(work["proof"], (2480, 3508)))
        caption = work["number"] + "   " + work["title"] + "   " + work["artworkId"][:12]
        key = work["key"].removeprefix("hero-")
        mounted_preview(ROOT / work["proof"]["file"], PROOFS / (key + "-a4-placement.jpg"), caption, (210, 297), 10)
        with Image.open(ROOT / work["print"]["file"]) as source:
            source.crop((left, top, left + 720, top + 720)).save(PROOFS / (key + "-native-a2.png"))
    lead = MANIFEST[0]
    mounted_preview(ROOT / lead["print"]["file"], PROOFS / "collection-a-a2-placement.jpg",
                    lead["number"] + "   " + lead["title"] + "   " + lead["artworkId"][:12], (420, 594), 15)
    collection_sheet()
    (EVIDENCE / "print-exports.json").write_text(json.dumps(MANIFEST, indent=2, ensure_ascii=False) + "\n",
                                               encoding="utf-8")
    (PROOFS / "integrity.json").write_text(json.dumps(verified, indent=2) + "\n", encoding="utf-8")
    print(f"Decoded {len(verified)} print exports with opaque pixels, 300 PPI and an explicit colour space.")


if __name__ == "__main__":
    main()

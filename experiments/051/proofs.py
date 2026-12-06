import hashlib
import json
import struct
import subprocess
import sys
import zlib
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, PngImagePlugin
from sheets import ROOT, font

WORK = ROOT / "work"
FINAL = ROOT / "evidence" / "final"
A2 = (4961, 7016)
PAPER = "#181817"
INK = "#f4eee0"


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def label(draw, x, y, text, points=16):
    draw.text((x, y), text, font=font(points), fill=INK)


def save_print(image, path):
    profile = PngImagePlugin.PngInfo()
    profile.add(b"sRGB", b"\0")
    image.save(path, dpi=(300, 300), pnginfo=profile, compress_level=7)


def check_png(path):
    data = path.read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    chunks = {}
    start = 8
    while start < len(data):
        length, kind = struct.unpack_from(">I4s", data, start)
        end = start + 8 + length
        crc, = struct.unpack_from(">I", data, end)
        assert zlib.crc32(data[start + 4:end]) & 0xffffffff == crc, kind
        if kind in (b"sRGB", b"pHYs"):
            assert kind not in chunks
            chunks[kind] = data[start + 8:end]
        start = end + 4
    assert start == len(data)
    assert chunks[b"sRGB"] == b"\0"
    assert struct.unpack(">IIB", chunks[b"pHYs"]) == (11811, 11811, 1)
    return {"bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}


def build_master(entry, path):
    export = entry["exportData"]
    assert tuple(export["size"]) == A2
    assembled = Image.new("RGB", A2)
    coverage = Image.new("1", A2)
    for tile in export["tiles"]:
        with Image.open(tile["file"]) as source:
            assert source.size == (tile["width"], tile["height"])
            if source.mode == "RGBA":
                assert source.getchannel("A").getextrema() == (255, 255)
            box = (tile["x"], tile["y"], tile["x"] + tile["width"], tile["y"] + tile["height"])
            assert coverage.crop(box).getbbox() is None
            coverage.paste(1, box)
            assembled.paste(source.convert("RGB"), box[:2])
    assert coverage.getextrema() == (1, 1)
    with Image.open(export["check"]["file"]) as independent:
        sampled = assembled.crop(export["check"]["box"])
        delta = ImageChops.difference(sampled, independent.convert("RGB"))
        maximum = max(channel[1] for channel in delta.getextrema())
        assert maximum <= 1, (entry["title"], maximum)
    save_print(assembled, path)
    stats = check_png(path)
    centre = tuple(round(p * n / s) for p, n, s in zip(export["centre"], A2, (420, 594), strict=True))
    with Image.open(path) as decoded:
        assert decoded.size == A2 and decoded.mode == "RGB"
        assert decoded.getpixel(centre) == (0, 0, 0)
        return decoded.copy(), {**stats, "size": A2, "ppi": 300, "profile": "sRGB", "opaque": True,
                                "seamMaxChannelDifference": maximum, "centre": centre}


def print_proofs():
    entries = read(WORK / "print-inputs.json")
    for sub in ("a2", "details", "finalists"):
        (FINAL / sub).mkdir(exist_ok=True)
    count = sum(entry["master"] for entry in entries)
    details = Image.new("RGB", (1392, 76 + count * 476), PAPER)
    dd = ImageDraw.Draw(details)
    label(dd, 24, 20, "O / 051   Native A2 crops", 24)
    crop_labels = ("Opening and adjacent pigment", "Middle fold", "Outer surface")
    for column, name in enumerate(crop_labels):
        label(dd, 24 + column * 452, 55, name)
    gallery = Image.new("RGB", (1044, 881), PAPER)
    gd = ImageDraw.Draw(gallery)
    label(gd, 24, 20, "O / 051   Print shortlist", 24)
    manifest = []
    master_row = 0
    for index, entry in enumerate(entries):
        slug = entry["slug"]
        preview = FINAL / "finalists" / f"{slug}.jpg"
        item = {key: entry[key] for key in ("slug", "title", "seed", "artworkId", "note")}
        item["record"] = f"records/{slug}.json"
        item["preview"] = f"finalists/{slug}.jpg"
        if entry["master"]:
            name = f"O_{entry['artworkId'][:12]}_seed-{entry['seed']}_t-0.52_{A2[0]}x{A2[1]}.png"
            path = FINAL / "a2" / name
            art, stats = build_master(entry, path)
            item["master"] = {**stats, "file": f"a2/{name}"}
            item["crops"] = []
            cx, cy = stats["centre"]
            points = [(cx + 105, cy + 48)]
            points.extend(tuple(round(v * dim) for v, dim in zip(point, A2, strict=True))
                          for point in entry["details"])
            y = 76 + master_row * 476
            label(dd, 24, y, entry["title"])
            for column, ((x, cy), title) in enumerate(zip(points, crop_labels, strict=True)):
                box = (x - 220, cy - 220, x + 220, cy + 220)
                crop = art.crop(box)
                filename = f"details/{slug}-{column + 1}.png"
                save_print(crop, FINAL / filename)
                with Image.open(FINAL / filename) as decoded:
                    assert decoded.size == (440, 440) and decoded.tobytes() == crop.tobytes()
                details.paste(crop, (24 + column * 452, y + 22))
                item["crops"].append({"title": title, "file": filename, "box": box, "size": crop.size})
            master_row += 1
        else:
            with Image.open(entry["source"]) as source:
                art = source.convert("RGB")
        art.resize((630, 891), Image.Resampling.LANCZOS).save(preview, quality=94, subsampling=0)
        x, y = 24 + index % 4 * 250, 61 + index // 4 * 409
        gallery.paste(art.resize((228, 322), Image.Resampling.LANCZOS), (x, y))
        label(gd, x, y + 329, entry["title"])
        label(gd, x, y + 351, "A2 master" if entry["master"] else "Shortlist still", 13)
        manifest.append(item)
        print(entry["title"], f"{item['master']['bytes'] / 1e6:.1f} MB" if entry["master"] else "shortlist still", flush=True)
    assert master_row == count
    details.save(FINAL / "native-details.png", optimize=True)
    gallery.save(FINAL / "shortlist.jpg", quality=94, subsampling=0)
    write(FINAL / "print-exports.json", manifest)


def encode(file, left, right, fps, frames):
    output = FINAL / file
    command = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y"]
    for subject in (left, right):
        command += ["-framerate", str(fps), "-i", str(Path(subject["directory"]) / "%04d.png")]
    command += ["-filter_complex", "hstack=inputs=2,scale=out_color_matrix=bt709",
                "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", "-color_primaries", "bt709",
                "-color_trc", "bt709", "-colorspace", "bt709", "-movflags", "+faststart", "-an", str(output)]
    subprocess.run(command, check=True)
    fields = "codec_type,codec_name,width,height,r_frame_rate,nb_frames,duration,pix_fmt,color_space"
    check = subprocess.run(["ffprobe", "-v", "error", "-show_entries", f"stream={fields}",
                            "-of", "json", str(output)], capture_output=True, text=True, check=True)
    stream, = json.loads(check.stdout)["streams"]
    assert stream["codec_type"] == "video" and stream["codec_name"] == "h264"
    assert (stream["width"], stream["height"]) == (840, 594)
    assert int(stream["nb_frames"]) == frames and stream["r_frame_rate"] == f"{fps}/1"
    assert float(stream["duration"]) == frames / fps
    assert stream["color_space"] == "bt709"
    subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-i", str(output), "-f", "null", "-"], check=True)
    return {"file": file, "left": left["title"], "right": right["title"], "bytes": output.stat().st_size,
            "sha256": hashlib.sha256(output.read_bytes()).hexdigest(), **stream, "fullDecode": True}


def motion_proofs():
    inputs = read(WORK / "motion-inputs.json")
    fps, frames = inputs["fps"], inputs["frames"]
    first, second, reference = inputs["subjects"]
    options = [("motion.mp4", first, second), ("motion-matched.mp4", reference, first)]
    clips = [encode(file, left, right, fps, frames) for file, left, right in options]
    write(FINAL / "motion-probe.json", clips)

    times = (0.00, 0.14, 0.22, 0.52, 0.68, 0.81, 0.90, 1.00)
    contact = Image.new("RGB", (1248, 790), PAPER)
    draw = ImageDraw.Draw(contact)
    label(draw, 24, 20, "O / 051   Everything to Nothing", 24)
    stages = []
    for row, subject in enumerate((first, second, reference)):
        y = 62 + row * 236
        label(draw, 24, y, f"{subject['title']} · 051 E" if row < 2 else subject["title"])
        directory = Path(subject["directory"])
        for column, time in enumerate(times):
            with Image.open(directory / f"{round(time * (frames - 1)):04d}.png") as source:
                x = 24 + column * 150
                panel = source.convert("RGB")
                if time == 1:
                    assert panel.getbbox() is None
                low = panel.resize((140, 198), Image.Resampling.LANCZOS)
                contact.paste(low, (x, y + 22))
                draw.rectangle((x, y + 198, x + 33, y + 219), fill=PAPER)
                label(draw, x + 3, y + 201, f"{time:.2f}", 13)
        stages.append({"slug": subject["slug"], "frames": frames, "lastFrameRgbBlack": True})
    contact.save(FINAL / "motion-contact.jpg", quality=93, subsampling=0)
    write(FINAL / "motion-frames.json", stages)


if __name__ == "__main__":
    {"print": print_proofs, "motion": motion_proofs}[sys.argv[1]]()

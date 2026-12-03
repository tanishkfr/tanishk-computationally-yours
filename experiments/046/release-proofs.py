"""Verify the published masters and make pixel-for-pixel proof crops."""
import hashlib
import json
from pathlib import Path

from PIL import Image
from sheets import EVIDENCE, sheet


ROOT = Path(__file__).resolve().parents[2]
release = json.loads((EVIDENCE / "release.json").read_text(encoding="utf-8"))
baseline = json.loads((EVIDENCE / "baseline.json").read_text(encoding="utf-8"))
captures = {work["key"]: work for work in release["captures"]}
masters = dict(zip((work["key"] for work in baseline["works"]), baseline["verifiedArchivedMasters"]))
regions = (
    ("hero-collection-A", "Collection A · blue pigment", 4, (1460, 1160)),
    ("hero-collection-A", "Collection A · opening", 4, (1830, 3850)),
    ("daily-968840", "Orange Descent · opening", 968840, (2259, 3885)),
)
proofs = EVIDENCE / "release-proofs"
proofs.mkdir(exist_ok=True)

for work in release["captures"]:
    master = work["master"]
    if master is None:
        continue
    file = EVIDENCE.parent / master["file"]
    assert hashlib.sha256(file.read_bytes()).hexdigest() == master["sha256"]
    with Image.open(file) as image:
        assert image.size == (4961, 7016) and image.format == "PNG"
        assert all(abs(resolution - 300) < .01 for resolution in image.info["dpi"])
        assert "srgb" in image.info
        image.verify()
    with Image.open(file) as image:
        image.load()
        assert "A" not in image.getbands() or image.getchannel("A").getextrema() == (255, 255)

pictures = {}
rows = []
for index, (key, title, seed, (x, y)) in enumerate(regions, 1):
    files = (ROOT / masters[key]["file"], EVIDENCE.parent / captures[key]["master"]["file"])
    variants = ("045", "046")
    for version, file in zip(variants, files):
        with Image.open(file) as image:
            crop = image.crop((x, y, x + 640, y + 640)).convert("RGB")
        crop.save(proofs / f"{index}-{version}.png")
        pictures[index, version] = crop
    rows.append(({"key": index, "title": title, "config": {"seed": seed}}, variants))

sheet(proofs / "native-a2-detail.jpg", rows, pictures, ("045 baseline", "046 approved"), (640, 640))
print("Verified two opaque A2 masters at 300 PPI with explicit sRGB and built native-resolution proofs.")

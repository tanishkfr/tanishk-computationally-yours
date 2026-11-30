"""Small review sheets and detail crops from browser captures; no generated imagery."""
from pathlib import Path
from PIL import Image, ImageOps

root = Path(__file__).parent


def save_review(image, name):
    path = root / name
    for quality in (85, 78, 70, 62, 54):
        image.convert("RGB").save(path, "JPEG", quality=quality, optimize=True)
        if path.stat().st_size < 700_000:
            break
    assert path.stat().st_size < 700_000, f"Review image too large: {path}"


def sheet(names, columns, output):
    tiles = [Image.open(root / name).convert("RGB").resize((315, 446)) for name in names]
    rows = (len(tiles) + columns - 1) // columns
    out = Image.new("RGB", (315 * columns, 446 * rows), "#121017")
    for index, tile in enumerate(tiles):
        out.paste(tile, ((index % columns) * 315, (index // columns) * 446))
    save_review(out, output)


sheet([f"seed-{i}.png" for i in (1, 2, 3, 4)], 2, "contact.jpg")
sheet([f"time-{t}.png" for t in (0, .2, .4, .6, .76, .85, .93, 1)], 4, "sequence.jpg")
sheet([f"palette-{name}.png" for name in ("ember", "orchid", "mineral")], 3, "palettes.jpg")

for seed, box in ((1, (390, 470, 1110, 1190)), (3, (360, 360, 1080, 1080)), (4, (330, 450, 1050, 1170))):
    with Image.open(root / f"full-seed-{seed}.png") as art:
        crop = ImageOps.fit(art.crop(box), (720, 720))
        save_review(crop, f"detail-{seed}.jpg")

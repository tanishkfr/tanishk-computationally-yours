"""Assemble small review images from browser renders; never alter source images."""
from pathlib import Path
from PIL import Image, ImageOps

root = Path(__file__).parent


def review(image, name):
    path = root / name
    for quality in (82, 74, 66, 58, 50):
        image.convert("RGB").save(path, "JPEG", quality=quality, optimize=True)
        if path.stat().st_size < 700_000:
            return
    raise ValueError(f"Review image exceeds 700 KB: {path}")


def sheet(names, columns, tile, output):
    images = [Image.open(root / name).convert("RGB").resize(tile) for name in names]
    rows = (len(images) + columns - 1) // columns
    result = Image.new("RGB", (columns * tile[0], rows * tile[1]), "#0c0b10")
    for i, image in enumerate(images):
        result.paste(image, ((i % columns) * tile[0], (i // columns) * tile[1]))
    review(result, output)


moments = [0, .08, .16, .25, .34, .43, .52, .61, .68, .75, .82, .88, .93, .97, 1]
sheet([f"stage-{mode}.png" for mode in ("016", "017", "018", "019")], 4, (210, 297), "stages.jpg")
sheet([f"seed-{seed}.png" for seed in (1, 2, 3, 4)], 4, (210, 297), "seeds.jpg")
sheet([f"time-{time}.png" for time in moments], 5, (168, 238), "sequence-15.jpg")
sheet([f"palette-{name}.png" for name in ("ember", "solar", "bio", "ultraviolet", "fossil", "chromatic")], 3, (210, 297), "palettes.jpg")
sheet(["baseline-015.png", "stage-019.png"], 2, (315, 446), "comparison-015-019.jpg")

for seed, box in ((1, (350, 370, 1050, 1070)), (3, (350, 370, 1050, 1070))):
    with Image.open(root / f"native-seed-{seed}.png") as image:
        review(ImageOps.fit(image.crop(box), (700, 700)), f"detail-{seed}.jpg")

with Image.open(root / "native-feast-seed-1.png") as image:
    review(ImageOps.fit(image.crop((220, 300, 1020, 1100)), (700, 700)), "detail-feast.jpg")

frames = [Image.open(root / f"time-{time}.png").convert("RGB").resize((315, 446)) for time in moments]
frames[0].save(root / "sampled-motion.gif", save_all=True, append_images=frames[1:], duration=180, loop=0, optimize=True)

motion = root / "motion-frames"
if motion.exists():
    frames = [Image.open(motion / f"frame-{i:02d}.png").convert("RGB").resize((315, 446)) for i in range(31)]
    frames[0].save(root / "continuous-motion.gif", save_all=True, append_images=frames[1:], duration=100, loop=0, optimize=True)
    for i in range(31):
        (motion / f"frame-{i:02d}.png").unlink()
    motion.rmdir()

"""Build lightweight review sheets from deterministic browser captures."""
from pathlib import Path
from PIL import Image, ImageOps

root = Path(__file__).resolve().parent


def review(image, name):
    path = root / name
    for quality in (84, 76, 68, 60, 52):
        image.convert("RGB").save(path, "JPEG", quality=quality, optimize=True)
        if path.stat().st_size < 700_000:
            return
    raise ValueError(f"Review image exceeds 700 KB: {path}")


def sheet(paths, columns, size, name):
    images = [Image.open(path).convert("RGB").resize(size, Image.Resampling.LANCZOS) for path in paths]
    rows = (len(images) + columns - 1) // columns
    result = Image.new("RGB", (columns * size[0], rows * size[1]), "#0c0b10")
    for i, image in enumerate(images):
        result.paste(image, ((i % columns) * size[0], (i // columns) * size[1]))
    review(result, name)


sheet([root.parent / "019" / "baseline-015.png", root.parent / "019" / "stage-019.png", root / "seed-1.png"], 3, (280, 396), "comparison-015-019-020.jpg")
sheet([root / f"seed-{i}.png" for i in range(1, 9)], 4, (210, 297), "seeds-8.jpg")
sheet([root / f"palette-{name}.png" for name in ("ember", "solar", "bio", "ultraviolet", "fossil", "chromatic")], 3, (210, 297), "palettes-6.jpg")
moments = [0, .08, .16, .25, .34, .43, .52, .61, .68, .75, .82, .88, .93, 1]
sheet([root / f"time-{time}.png" for time in moments], 7, (168, 238), "narrative-14.jpg")

for seed in (1, 3):
    with Image.open(root / f"native-seed-{seed}.png") as image:
        x, y = (610, 790) if seed == 1 else (620, 750)
        box = (x - 350, y - 350, x + 350, y + 350)
        review(ImageOps.fit(image.crop(box), (700, 700)), f"detail-{seed}.jpg")

motion = root / "motion-frames"
if motion.exists() and len(list(motion.glob("frame-*.png"))) == 41:
    frames = [Image.open(motion / f"frame-{i:02d}.png").convert("RGB") for i in range(41)]
    frames[0].save(root / "continuous-motion.gif", save_all=True, append_images=frames[1:], duration=100, loop=0, optimize=True)
    sheet([motion / f"frame-{i:02d}.png" for i in range(41)], 8, (105, 149), "motion-contact.jpg")

for path in root.glob("*.jpg"):
    if path.stat().st_size >= 700_000:
        raise ValueError(f"Review JPEG exceeds 700 KB: {path}")

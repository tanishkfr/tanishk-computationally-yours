"""Make small review sheets from native procedural browser captures."""
from pathlib import Path
from io import BytesIO
import subprocess
from PIL import Image, ImageDraw

HERE = Path(__file__).parent
INK = '#0a0b15'


def sheet(names, columns, file, tile=(210, 297), labels=None):
    rows = (len(names) + columns - 1) // columns
    label_height = 20 if labels else 0
    out = Image.new('RGB', (tile[0] * columns, (tile[1] + label_height) * rows), INK)
    draw = ImageDraw.Draw(out)
    for index, name in enumerate(names):
        x = index % columns * tile[0]
        y = index // columns * (tile[1] + label_height)
        if labels:
            draw.text((x + 4, y + 3), labels[index], fill='#f0e5d8')
        image = Image.open(HERE / name).convert('RGB').resize(tile, Image.Resampling.LANCZOS)
        out.paste(image, (x, y + label_height))
    out.save(HERE / file, quality=84, optimize=True)


sheet([f'seed-{i}.png' for i in range(1, 9)], 4, 'seeds-8.jpg', labels=[f'Seed {i}' for i in range(1, 9)])
palettes = ['electric', 'crimson', 'garden', 'ultramarine', 'gold']
sheet([f'palette-{name}.png' for name in palettes], 5, 'palettes-5.jpg', labels=palettes)
compositions = ['sweep', 'collision', 'cascade', 'fracture']
sheet([f'composition-{name}.png' for name in compositions], 4, 'compositions-4.jpg', labels=compositions)
controls = ['abundance', 'attraction', 'turbulence', 'erosion', 'scale', 'pressure', 'pigment', 'intensity']
control_names = [name for control in controls for name in (f'{control}-min.png', 'default.png', f'{control}-max.png')]
control_labels = [name for control in controls for name in (f'{control} · min', 'default', 'max')]
sheet(control_names, 3, 'controls-8.jpg', labels=control_labels)

legacy = Image.open(HERE.parent / '023/comparison-015-019-020-023.jpg').convert('RGB').crop((0, 24, 1120, 420))
current = Image.open(HERE / 'comparison-time-0.68.png').convert('RGB').resize((280, 396), Image.Resampling.LANCZOS)
comparison = Image.new('RGB', (1400, 420), INK)
comparison.paste(legacy, (0, 24))
comparison.paste(current, (1120, 24))
draw = ImageDraw.Draw(comparison)
for index, label in enumerate(['015 · ember', '019 · ember', '020 · ember', '023 · electric ink', '024 · gold / plum']):
    draw.text((index * 280 + 5, 5), label, fill='#f0e5d8')
comparison.save(HERE / 'comparison-015-019-020-023-024.jpg', quality=86, optimize=True)

for seed, box in [(1, (380, 460, 1010, 1090)), (3, (310, 460, 940, 1090)), (6, (390, 460, 1020, 1090))]:
    Image.open(HERE / f'native-seed-{seed}.png').crop(box).save(HERE / f'detail-seed-{seed}.png')


def motion_sheet(times, columns, file):
    width, height = 210, 297
    rows = (len(times) + columns - 1) // columns
    out = Image.new('RGB', (width * columns, 317 * rows), INK)
    draw = ImageDraw.Draw(out)
    video = HERE / 'living-painting-30fps.mp4'
    for index, time in enumerate(times):
        second = min(659 / 30, time * 22)
        result = subprocess.run(
            ['ffmpeg', '-v', 'error', '-ss', str(second), '-i', str(video),
             '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', 'pipe:1'],
            capture_output=True, check=True,
        )
        image = Image.open(BytesIO(result.stdout)).convert('RGB').resize((width, height), Image.Resampling.LANCZOS)
        x = index % columns * width
        y = index // columns * 317
        draw.text((x + 4, y + 3), f'{time:.3f}', fill='#f0e5d8')
        out.paste(image, (x, y + 20))
    out.save(HERE / file, quality=84, optimize=True)


motion_sheet([0, .08, .16, .24, .32, .4, .48, .56, .64, .72, .78, .82, .85, .875, 1], 5, 'narrative-15.jpg')
motion_sheet([.2, .28, .36, .44, .52, .6, .68, .76, .84], 3, 'motion-contact.jpg')

for file in ['seeds-8.jpg', 'palettes-5.jpg', 'compositions-4.jpg', 'controls-8.jpg', 'comparison-015-019-020-023-024.jpg', 'narrative-15.jpg', 'motion-contact.jpg']:
    size = (HERE / file).stat().st_size
    if size >= 700_000:
        raise RuntimeError(f'{file} is {size} bytes, above the 700 KB review limit')
    print(file, size)

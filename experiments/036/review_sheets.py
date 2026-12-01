from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path('experiments/036')
raw = root / 'evidence/raw'
diag = root / 'diagnostics'
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 15)


def sheet(name, entries, cols, width, quality=89):
    gap, label_h = 12, 34
    sources = [(Image.open(path).convert('RGB'), label) for path, label in entries]
    height = round(width * sources[0][0].height / sources[0][0].width)
    rows = (len(entries) + cols - 1) // cols
    output = Image.new('RGB', (cols * (width + gap) + gap, rows * (height + label_h + gap) + gap), '#101014')
    draw = ImageDraw.Draw(output)
    for i, (src, label) in enumerate(sources):
        x, y = gap + i % cols * (width + gap), gap + i // cols * (height + label_h + gap)
        output.paste(src.resize((width, height), Image.Resampling.LANCZOS), (x, y))
        draw.text((x + 3, y + height + 7), label, font=font, fill='#eee9df')
    target = root / name
    output.save(target, quality=quality, optimize=True)
    print(f'{target}: {output.width}x{output.height}')


sheet('comparison-035-036.jpg', [
    (raw / (f'refined-{name}.jpg' if name == 'A' and prefix == '036' else f'{prefix}-{name}.jpg'), f'{prefix} · {label}')
    for name, label in [('A', 'Curated 4'), ('seed-5', 'Auto 5'), ('seed-9', 'Auto 9')]
    for prefix in ['035', '036']
], 2, 480)

sheet('collection-A-treatments.jpg', [
    (raw / name, label) for name, label in [
        ('035-A.jpg', '035 · Original'), ('cleanup-A.jpg', '036 · Cleanup only'),
        ('refined-A.jpg', '036 · Refined material'), ('smooth-A.jpg', '036 · Smoother density 0.35')
    ]
], 4, 370)

sheet('artifact-cleanup.jpg', [
    (diag / study / f'seed-{seed}-{region}-mat--1.png', f'{study} · Seed {seed} · {region}')
    for seed, region in [(4, 'upper'), (4, 'lower'), (5, 'upper'), (5, 'lower')]
    for study in ['035', '036']
], 4, 380)

sheet('material-isolation.jpg', [
    (diag / '036' / f'seed-4-upper-mat-{mat}.png', label)
    for mat, label in [(0, 'Mineral'), (1, 'Flow contours'), (2, 'Granular'),
                       (3, 'Cellular'), (4, 'Organic pigment'), (5, 'Dendritic')]
], 3, 410)

sheet('fixed-seed-palettes.jpg', [
    (raw / f'palette-{i}.jpg', f'Seed 9 · Harmony {i}') for i in range(8)
], 4, 340)

sheet('five-hero-candidates.jpg', [
    (raw / f'hero-{name}.jpg', label) for name, label in [
        ('A-curated-seed-4', 'A · Curated 4'), ('warm-seed-2', 'Warm · Auto 2'),
        ('cool-seed-9', 'Cool · Seed 9, gen-5'), ('triad-seed-9', 'Triad · Auto 9'),
        ('spectrum-seed-9', 'Spectrum · Seed 9, gen-4')
    ]
], 5, 320)

sheet('six-moment-narrative.jpg', [
    (raw / f'moment-{i}.jpg', label) for i, label in enumerate(
        ['I · Existence', 'II · Desire', 'III · Attraction', 'IV · Everything',
         'V · Consumption', 'VI · Nothing'], 1)
], 6, 260)

sheet('motion-keyframes.jpg', [
    (root / f'evidence/motion-frames/frame-{i:03}.png', f'Frame {i:02}')
    for i in [0, 7, 14, 21, 28, 35, 42, 47]
], 8, 205)

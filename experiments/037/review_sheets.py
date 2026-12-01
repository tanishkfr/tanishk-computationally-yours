from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path('experiments/037')
material = root / 'evidence/material'
seeds = root / 'evidence/seeds'
final = root / 'evidence/final'
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 17)


def sheet(target, entries, columns, width):
    gap, label_height = 14, 32
    sources = [(Image.open(path).convert('RGB'), label) for path, label in entries]
    height = round(width * sources[0][0].height / sources[0][0].width)
    rows = (len(sources) + columns - 1) // columns
    out = Image.new('RGB', (columns * (width + gap) + gap,
                            rows * (height + label_height + gap) + gap), '#111116')
    draw = ImageDraw.Draw(out)
    for i, (src, label) in enumerate(sources):
        x = gap + (i % columns) * (width + gap)
        y = gap + (i // columns) * (height + label_height + gap)
        out.paste(src.resize((width, height), Image.Resampling.LANCZOS), (x, y))
        draw.text((x + 2, y + height + 5), label, font=font, fill='#f2efe8')
    out.save(root / target, quality=91, optimize=True)
    print(target, out.size)


sheet('comparison-036-037.jpg', [
    (material / f'{version}-A.png', f'{version} · Collection A')
    for version in ['036', '037']
], 2, 500)

sheet('native-material-crops.jpg', [
    (material / f'{version}-{name}.png', f'{version} · A · {name.title()} · native A2')
    for name in ['blue', 'red', 'orange', 'cyan'] for version in ['036', '037']
], 2, 400)

sheet('reference-crops.jpg', [
    (material / f'{version}-{name}.png', f'{version} · {label} · native A2')
    for name, label in [('seed5-orange', 'Seed 5 orange'), ('seed9-emerald', 'Seed 9 emerald')]
    for version in ['036', '037']
], 2, 400)

sheet('weak-seeds-before-after.jpg', [
    (seeds / version / f'{seed:02}.jpg', f'{version} · automatic Seed {seed}')
    for seed in [1, 6, 7, 10, 15, 21, 22] for version in ['036', '037']
], 2, 340)

sheet('five-hero-candidates.jpg', [
    (final / f'hero-{name}.jpg', label)
    for name, label in [
        ('collection-A', 'A · Asymmetric · Curated'),
        ('diagonal-1', '1 · Diagonal · Solar Emerald'),
        ('nested-6', '6 · Nested · Full Spectrum'),
        ('strata-14', '14 · Strata · Emerald Triad'),
        ('currents-23', '23 · Currents · Warm Split'),
    ]
], 5, 315)

sheet('six-moment-narrative.jpg', [
    (final / f'moment-{i}.jpg', label)
    for i, label in enumerate([
        'I · Opening', 'II · Incoming traces', 'III · Attraction',
        'IV · Full bleed', 'V · Destruction', 'VI · Spectral memory',
    ], 1)
], 6, 260)

left = Image.open(root / 'automatic-24-seeds-036.jpg').convert('RGB')
right = Image.open(root / 'automatic-24-seeds.jpg').convert('RGB')
comparison = Image.new('RGB', (left.width + right.width + 42, max(left.height, right.height) + 68), '#111116')
comparison.paste(left, (14, 54))
comparison.paste(right, (left.width + 28, 54))
draw = ImageDraw.Draw(comparison)
draw.text((20, 16), '036 · automatic Seeds 1–24', font=font, fill='#f2efe8')
draw.text((left.width + 34, 16), '037 · automatic Seeds 1–24', font=font, fill='#f2efe8')
comparison.save(root / 'comparison-24-seeds.jpg', quality=91, optimize=True)
print('comparison-24-seeds.jpg', comparison.size)

proof = Image.new('RGB', (2480, 3508), '#faf9f6')
draw = ImageDraw.Draw(proof)
title = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 54)
caption = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 30)
draw.text((280, 160), 'O / 037 — Native A2 Material Detail', font=title, fill='#202026')
draw.text((280, 245), 'A4 digital proof · 300 PPI · 1:1 pixels · Collection A', font=caption, fill='#4c4c54')
for name, x, y, source in [
    ('Blue', 280, 500, '1700, 760'), ('Red', 1300, 500, '1250, 5300'),
    ('Orange', 280, 1920, '3400, 3500'), ('Cyan', 1300, 1920, '350, 2800'),
]:
    crop = Image.open(material / f'037-{name.lower()}.png').convert('RGB')
    assert crop.size == (900, 900)
    proof.paste(crop, (x, y))
    draw.text((x, y + 925), f'{name} · A2 source {source}', font=caption, fill='#202026')
draw.text((280, 3250), 'Lossless source crops pasted without scaling. Check on intended paper.',
          font=caption, fill='#4c4c54')
proof.save(root / 'evidence/A4-native-detail-proof.png', dpi=(300, 300), optimize=True)
print('evidence/A4-native-detail-proof.png', proof.size)

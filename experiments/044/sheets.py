from pathlib import Path
import hashlib
import json
import sys

from PIL import Image, ImageDraw, ImageFont, ImageOps, PngImagePlugin


ROOT = Path(__file__).resolve().parent
EVIDENCE = ROOT / 'evidence'
EVIDENCE.mkdir(exist_ok=True)
LEVELS = ['restrained', 'expressive', 'extreme']
PILOT = ['collection-A', 'diagonal-1', 'currents-23']
PRESETS = ['collection-A', 'diagonal-1', 'currents-23', 'nested-6', 'strata-14']
REVIEW_VARIANTS = ['041', 'A-expressive', 'B-expressive', 'C-restrained', 'D-expressive', 'E-extreme']
SHOWCASE = [('collection-A', 'D-expressive'), ('diagonal-1', 'B-expressive'), ('currents-23', 'D-expressive')]
STAGES = ['Existence', 'Desire', 'Attraction', 'Everything', 'Consumption', 'Nothing']


def sheet(destination, rows, panel=310, quality=94):
    """Each cell is an image path and a short caption."""
    gap, caption = 12, 26
    first = Image.open(rows[0][0][0])
    height = round(panel * first.height / first.width)
    columns = max(map(len, rows))
    image = Image.new('RGB', (gap + columns * (panel + gap), gap + len(rows) * (height + gap + caption)), '#101014')
    draw = ImageDraw.Draw(image)
    font = ImageFont.load_default(size=15)
    for row, cells in enumerate(rows):
        y = gap + row * (height + gap + caption)
        for column, (path, label) in enumerate(cells):
            x = gap + column * (panel + gap)
            with Image.open(path) as art:
                art = ImageOps.contain(art.convert('RGB'), (panel, height), Image.Resampling.LANCZOS)
                image.paste(art, (x, y))
            draw.text((x, y + height + 4), label, font=font, fill='#f0ede7')
    image.save(destination, quality=quality, subsampling=0, optimize=True)


def strength_sheet(phase, study, names=PILOT):
    work = ROOT / 'work' / phase
    variants = ['041', *[f'{study}-{level}' for level in LEVELS]]
    sheet(EVIDENCE / f'study-{study}-strengths.jpg', [
        [(work / f'hero-{name}-{variant}.png', f'{name} / {variant}') for variant in variants]
        for name in names
    ])


def review():
    work = ROOT / 'work' / 'review'

    def comparison(stem, names):
        sheet(EVIDENCE / f'{stem}.jpg', [
            [(work / f'{name}-{variant}.png', f'{name.removeprefix("hero-")} / {variant}')
             for variant in REVIEW_VARIANTS] for name in names
        ], panel=239)

    comparison('named-comparison', [f'hero-{name}' for name in PRESETS])
    for start in (1, 5, 9):
        comparison(f'automatic-{start:02}-{start + 3:02}', [f'auto-{seed:02}' for seed in range(start, start + 4)])
    origins = json.loads((EVIDENCE / 'review-capture.json').read_text(encoding='utf-8'))['genesis']
    comparison('genesis-comparison', [f'{origin["mode"].lower()}-{origin["seed"]}' for origin in origins])
    for name, variant in SHOWCASE:
        sheet(EVIDENCE / f'narrative-{name}.jpg', [
            [(work / f'narrative-{name}-{index}-{mode}.png', f'{stage} / {mode}')
             for index, stage in enumerate(STAGES, start=1)] for mode in ['041', variant]
        ], panel=235)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def proofs():
    work = ROOT / 'work' / 'proof'
    output = EVIDENCE / 'print'
    output.mkdir(exist_ok=True)
    records = []
    for name, variant in SHOWCASE:
        for mode in ['041', variant]:
            source = work / f'{name}-{mode}.png'
            target = output / f'{name}-{mode}-a4.png'
            colour_space = PngImagePlugin.PngInfo()
            colour_space.add(b'sRGB', b'\x00')
            with Image.open(source) as art:
                art.convert('RGB').save(target, dpi=(300, 300), pnginfo=colour_space, optimize=True)
        sheet(output / f'{name}-comparison.jpg', [[
            (output / f'{name}-{mode}-a4.png', f'{name} / {mode} / A4') for mode in ['041', variant]
        ]], panel=538)

    for folder, size, format in [('artwork', (4961, 7016), 'JPEG'), ('native', (1024, 1024), 'PNG'),
                                 ('print', (2480, 3508), 'PNG')]:
        for path in sorted((EVIDENCE / folder).glob('*.jpg' if format == 'JPEG' else '*.png')):
            with Image.open(path) as image:
                image.verify()
            with Image.open(path) as image:
                image.load()
                assert image.size == size and image.format == format, path
                if folder == 'print':
                    assert all(abs(ppi - 300) < 0.01 for ppi in image.info['dpi']), path
                    assert image.info['srgb'] == 0 and image.mode == 'RGB', path
                records.append({'file': path.relative_to(EVIDENCE).as_posix(), 'size': list(size),
                                'format': format, 'dpi': image.info.get('dpi'), 'sha256': digest(path)})
    assert len(records) == 22, len(records)
    (EVIDENCE / 'file-integrity.json').write_text(json.dumps(records, indent=2) + '\n', encoding='utf-8')
    sheet(EVIDENCE / 'native-a2-comparison.jpg', [
        [(EVIDENCE / 'native' / f'{name}-{mode}.png', f'{name} / {mode}') for mode in ['041', variant]]
        for name, variant in [*SHOWCASE, ('strata-14', 'E-extreme')]
    ], panel=510)


def motion():
    for name in ['diagonal-1', 'currents-23']:
        frames = ROOT / 'work' / 'motion' / name
        indices = [9, 17, 26, 37, 48, 61, 74, 87, 96]
        sheet(EVIDENCE / f'motion-{name}-contact.jpg', [
            [(frames / f'frame-{n:03}.png', f'Time {n / 119:.3f}') for n in indices[start:start + 3]]
            for start in range(0, len(indices), 3)
        ], panel=476)


if __name__ == '__main__':
    phase = sys.argv[1]
    if phase == 'pilot':
        strength_sheet(phase, 'A')
    elif phase == 'explore':
        for study in 'ABCDE':
            strength_sheet(phase, study, PRESETS)
    elif phase == 'review':
        review()
    elif phase == 'proof':
        proofs()
    elif phase == 'motion':
        motion()
    else:
        raise ValueError(phase)

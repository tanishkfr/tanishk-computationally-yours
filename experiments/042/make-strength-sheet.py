from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path('experiments/042/evidence/strength')
FONT = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 23)
BG, FG = (13, 13, 17), (240, 237, 229)


def sheet(entries, columns, width, height, name):
    out = Image.new('RGB', (columns * width, ((len(entries) + columns - 1) // columns) * (height + 42)), BG)
    pen = ImageDraw.Draw(out)
    for i, (label, path) in enumerate(entries):
        x, y = (i % columns) * width, (i // columns) * (height + 42)
        with Image.open(path) as image:
            image.thumbnail((width - 12, height), Image.Resampling.LANCZOS)
            out.paste(image.convert('RGB'), (x + (width - image.width) // 2, y))
        pen.text((x + 8, y + height + 6), label, font=FONT, fill=FG)
    out.save(ROOT / name, quality=92)


forced = []
for name, values in [('pigment', [0, 1, 6]), ('mineral', [0, 2, 7])]:
    for native in (False, True):
        for value in values:
            suffix = '-native' if native else ''
            forced.append((f'{name} / {value}' + (' / A2' if native else ''),
                           ROOT / f'forced-{name}-{value}{suffix}.png'))
sheet(forced, 3, 390, 440, 'forced-strength.jpg')

presets = ['hero-collection-A', 'hero-diagonal-1', 'hero-nested-6',
           'hero-strata-14', 'hero-currents-23']
sheet([(f'{name.removeprefix("hero-")} / {value}', ROOT / f'{name}-{value}.png')
       for name in presets for value in (0, 6, 7)],
      3, 310, 410, 'preset-strength.jpg')

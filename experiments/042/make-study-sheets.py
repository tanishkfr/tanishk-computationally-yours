from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path('experiments/042/evidence/studies')
FONT = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 20)
BG = (13, 13, 17)
FG = (240, 237, 229)
NAMES = ['041', 'pigment', 'mineral', 'engraved', 'transition', 'gravity']
PRESETS = ['hero-collection-A', 'hero-diagonal-1', 'hero-nested-6',
           'hero-strata-14', 'hero-currents-23']


def sheet(entries, columns, width, height, filename):
    result = Image.new('RGB', (columns * width, ((len(entries) + columns - 1) // columns) * (height + 36)), BG)
    pen = ImageDraw.Draw(result)
    for index, (label, path) in enumerate(entries):
        x, y = (index % columns) * width, (index // columns) * (height + 36)
        with Image.open(path) as source:
            source.thumbnail((width - 8, height), Image.Resampling.LANCZOS)
            result.paste(source.convert('RGB'), (x + (width - source.width) // 2, y))
        pen.text((x + 5, y + height + 4), label, font=FONT, fill=FG)
    result.save(ROOT / filename, quality=92)


sheet([(f'{preset.removeprefix("hero-")} / {NAMES[t]}', ROOT / f'{preset}-{t}.png')
       for preset in PRESETS for t in range(6)], 6, 290, 390, 'five-presets.jpg')
sheet([(f'Native A2 / {NAMES[t]}', ROOT / f'native-cyan-{t}.png') for t in range(6)],
      6, 400, 400, 'native-cyan.jpg')
for treatment in range(1, 6):
    sheet([(f'{preset.removeprefix("hero-")} / {NAMES[t]}', ROOT / f'{preset}-{t}.png')
           for preset in PRESETS for t in (0, treatment)],
          2, 360, 480, f'{NAMES[treatment]}-comparison.jpg')

REVIEW = Path('experiments/042/evidence/review')
ROOT = REVIEW
for first in (1, 7):
    sheet([(f'Auto {seed:02} / {NAMES[t]}', REVIEW / f'auto-{seed:02}-{t}.png')
           for seed in range(first, first + 6) for t in range(6)],
          6, 260, 350, f'automatic-{first:02}-{first + 5:02}.jpg')

genesis = [('Moment 305572', 'moment-305572'), ('Moment 20379', 'moment-20379'),
           ('Moment 39236', 'moment-39236'), ('Daily 319178', 'daily-319178'),
           ('Daily 968840', 'daily-968840')]
sheet([(f'{label} / {NAMES[t]}', REVIEW / f'{name}-{t}.png')
       for label, name in genesis for t in (0, 3, 5)],
      3, 310, 415, 'genesis.jpg')

stages = [('I', 0), ('II', 0.14), ('III', 0.22),
          ('IV', 0.52), ('V', 0.81), ('VI', 1)]
sheet([(f'{label} / {NAMES[t]}', REVIEW / f'stage-{time:.2f}-{t}.png')
       for label, time in stages for t in (0, 3, 5)],
      3, 310, 415, 'narrative.jpg')

families = [('mineral', 2), ('engraved', 3), ('granular', 5),
            ('cellular', 5), ('pigment', 1), ('dendritic', 5)]
forced = []
for name, treatment in families:
    forced.extend([
        (f'{name} / 041', REVIEW / f'forced-{name}-0.png'),
        (f'{name} / {NAMES[treatment]}', REVIEW / f'forced-{name}-{treatment}.png'),
        (f'{name} / native 041', REVIEW / f'native-{name}-0.png'),
        (f'{name} / native study', REVIEW / f'native-{name}-{treatment}.png'),
    ])
sheet(forced, 4, 300, 350, 'forced-materials.jpg')

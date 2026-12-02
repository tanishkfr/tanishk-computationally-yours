from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path('experiments/043/evidence')
CAPTURES = ROOT / 'captures'
FONT = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 19)
BG = (13, 13, 17)
FG = (240, 237, 229)
NAMES = ['041', 'warp', 'pull', 'stress', 'opening']
PRESETS = ['hero-collection-A', 'hero-diagonal-1', 'hero-nested-6',
           'hero-strata-14', 'hero-currents-23']


def sheet(entries, columns, width, height, filename):
    rows = (len(entries) + columns - 1) // columns
    result = Image.new('RGB', (columns * width, rows * (height + 34)), BG)
    pen = ImageDraw.Draw(result)
    for index, (label, path) in enumerate(entries):
        x, y = (index % columns) * width, (index // columns) * (height + 34)
        with Image.open(path) as source:
            source.thumbnail((width - 8, height), Image.Resampling.LANCZOS)
            result.paste(source.convert('RGB'), (x + (width - source.width) // 2, y))
        pen.text((x + 5, y + height + 3), label, font=FONT, fill=FG)
    result.save(ROOT / filename, quality=91)


for preset in PRESETS:
    sheet([(f'{time:.2f} / {NAMES[t]}', CAPTURES / f'{preset}-{time:.2f}-{t}.png')
           for time in [0.22, 0.52, 0.81] for t in range(5)],
          5, 290, 390, f'{preset}-three-times.jpg')

for t in range(1, 5):
    sheet([(f'{preset.removeprefix("hero-")} / {NAMES[mode]}',
            CAPTURES / f'{preset}-0.52-{mode}.png')
           for preset in PRESETS for mode in [0, t]],
          2, 370, 490, f'{NAMES[t]}-comparison.jpg')

for first in [1, 7]:
    sheet([(f'Auto {seed:02} / {NAMES[t]}', CAPTURES / f'auto-{seed:02}-{t}.png')
           for seed in range(first, first + 6) for t in range(5)],
          5, 270, 360, f'automatic-{first:02}-{first + 5:02}.jpg')

genesis = [('Moment 305572', 'moment-305572'), ('Moment 20379', 'moment-20379'),
           ('Moment 39236', 'moment-39236'), ('Daily 319178', 'daily-319178'),
           ('Daily 968840', 'daily-968840')]
sheet([(f'{label} / {NAMES[t]}', CAPTURES / f'{name}-{t}.png')
       for label, name in genesis for t in range(5)],
      5, 290, 390, 'genesis-comparison.jpg')

sheet([(f'{preset.removeprefix("hero-")} / {NAMES[t]}',
        CAPTURES / f'native-{preset}-opening-{t}.png')
       for preset in PRESETS for t in range(5)],
      5, 340, 340, 'native-a2-openings.jpg')
sheet([(f'{region} / {NAMES[t]}', CAPTURES / f'native-collection-A-{region}-{t}.png')
       for region in ['cyan', 'yellow'] for t in range(5)],
      5, 340, 340, 'native-a2-material.jpg')

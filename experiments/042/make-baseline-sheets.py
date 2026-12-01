from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path('experiments/042/evidence/baseline')
FONT = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 24)
BG = (13, 13, 17)
FG = (240, 237, 229)


def contact(entries, columns, cell_w, image_h, name):
    rows = (len(entries) + columns - 1) // columns
    cell_h = image_h + 48
    sheet = Image.new('RGB', (columns * cell_w, rows * cell_h), BG)
    pen = ImageDraw.Draw(sheet)
    for index, (label, path) in enumerate(entries):
        x = (index % columns) * cell_w
        y = (index // columns) * cell_h
        with Image.open(path) as source:
            source.thumbnail((cell_w - 12, image_h), Image.Resampling.LANCZOS)
            sheet.paste(source.convert('RGB'), (x + (cell_w - source.width) // 2, y))
        pen.text((x + 8, y + image_h + 10), label, font=FONT, fill=FG)
    sheet.save(ROOT / name, quality=91)


materials = ['mineral', 'engraved', 'granular', 'cellular', 'pigment', 'dendritic']
entries = [('combined', ROOT / 'material-combined.png')]
entries += [(name, ROOT / f'material-{i}-{name}.png') for i, name in enumerate(materials)]
entries += [('combined / A2', ROOT / 'native-combined.png')]
entries += [(f'{name} / A2', ROOT / f'native-{i}-{name}.png') for i, name in enumerate(materials)]
contact(entries, 7, 360, 440, 'material-isolation.jpg')

contact([(f'Auto {seed:02}', ROOT / f'auto-{seed:02}.png') for seed in range(1, 13)],
        4, 330, 440, 'automatic-seeds.jpg')

stages = [('I / 0.00', 0), ('II / 0.14', 0.14), ('III / 0.22', 0.22),
          ('IV / 0.52', 0.52), ('V / 0.81', 0.81), ('VI / 1.00', 1)]
contact([(label, ROOT / f'stage-{time:.2f}.png') for label, time in stages],
        6, 280, 380, 'six-stages.jpg')

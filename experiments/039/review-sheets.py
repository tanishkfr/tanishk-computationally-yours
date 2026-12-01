"""Make compact visual review sheets from rendered evidence."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

here = Path('experiments/039/evidence')
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 18)
ink = (240, 237, 229)
muted = (184, 184, 181)
ground = (12, 12, 14)

def label(draw, x, y, words, colour=ink):
    draw.text((x, y), words, font=font, fill=colour)

# A fixed 1366 x 768 comparison at the approved Collection A configuration.
before = Image.open(here / 'before/desktop-038.png').convert('RGB')
after = Image.open(here / 'desktop-1366.png').convert('RGB')
ui = Image.new('RGB', (2732, 812), ground)
draw = ImageDraw.Draw(ui)
label(draw, 15, 12, '038 — approved artwork, prior interface')
label(draw, 1381, 12, '039 — release candidate interface')
ui.paste(before, (0, 44))
ui.paste(after, (1366, 44))
ui.save(here / 'ui-038-vs-039.jpg', quality=87, optimize=True)

# Compare the prior unsafe 1.5 extreme with the new useful 1.25 limit.
# Both original source sheets are three worlds x five depths at 420 x 594.
pers = Image.new('RGB', (840, 3 * 594 + 85), ground)
draw = ImageDraw.Draw(pers)
label(draw, 12, 9, 'Gravitational perspective · time 0.52')
label(draw, 12, 43, '038 · old maximum 1.5', muted)
label(draw, 432, 43, '039 · new maximum 1.25', muted)
old = Image.open(here / 'perspective/before-upper-range-t0.52.jpg').convert('RGB')
new = Image.open(here / 'perspective/upper-range-t0.52.jpg').convert('RGB')
for row, world in enumerate(['Collection A', 'Seed 14', 'Seed 23']):
    y = 85 + row * 594
    pers.paste(old.crop((4 * 420, 90 + row * 594, 5 * 420, 90 + (row + 1) * 594)), (0, y))
    pers.paste(new.crop((2 * 420, 90 + row * 594, 3 * 420, 90 + (row + 1) * 594)), (420, y))
    draw.text((8, y + 6), world, font=font, fill=ink, stroke_width=2, stroke_fill=ground)
pers.save(here / 'perspective/before-after.jpg', quality=88, optimize=True)

# Density uses the same fixed worlds and values in both parameter audits.
texture = Image.new('RGB', (3 * 420, 4 * 594 + 100), ground)
draw = ImageDraw.Draw(texture)
label(draw, 12, 9, 'Texture complexity · 038 / 039 · time 0.52')
for column, name in enumerate(['Calm · 0.20', 'Approved · 0.52', 'Intricate · 1.10']):
    label(draw, column * 420 + 12, 43, name, muted)
for row, (version, world_index, world_name) in enumerate([
    ('038', 0, 'Collection A'), ('039', 0, 'Collection A'),
    ('038', 1, 'Seed 14'), ('039', 1, 'Seed 14'),
]):
    source = Image.open(f'experiments/{version}/evidence/parameters/density.jpg').convert('RGB')
    y = 100 + row * 594
    for column, original_column in enumerate([0, 2, 3]):
        source_y = 108 + world_index * 633
        texture.paste(source.crop((original_column * 420, source_y,
                                   (original_column + 1) * 420, source_y + 594)),
                      (column * 420, y))
    draw.text((8, y + 6), f'{version} · {world_name}', font=font, fill=ink,
              stroke_width=2, stroke_fill=ground)
texture.save(here / 'parameters/texture-before-after.jpg', quality=88, optimize=True)
print('Built UI, perspective, and texture comparisons')

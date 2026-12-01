from pathlib import Path
from PIL import Image, ImageDraw

root = Path('experiments/041/evidence/visual')
names = ['baseline', 'depth', 'relief', 'combined']
times = ['0.22', '0.52', '0.81']
presets = ['hero-collection-A', 'hero-diagonal-1', 'hero-nested-6', 'hero-strata-14', 'hero-currents-23']

for preset in presets:
    sheet = Image.new('RGB', (4 * 310, 3 * 470), '#0e0e12')
    draw = ImageDraw.Draw(sheet)
    for row, time in enumerate(times):
        for col, name in enumerate(names):
            image = Image.open(root / f'{preset}-{time}-{name}.png').convert('RGB')
            image.thumbnail((300, 424))
            x, y = col * 310, row * 470
            sheet.paste(image, (x + 5, y + 5))
            draw.text((x + 5, y + 435), f'{time}  {name}', fill='white')
    sheet.save(root / f'comparison-{preset}.jpg', quality=92)

sheet = Image.new('RGB', (4 * 520, 3 * 555), '#0e0e12')
draw = ImageDraw.Draw(sheet)
for row, crop in enumerate(['opening', 'cyan', 'yellow']):
    for col, name in enumerate(names):
        image = Image.open(root / f'native-{crop}-{name}.png').convert('RGB')
        image.thumbnail((512, 512))
        x, y = col * 520, row * 555
        sheet.paste(image, (x + 4, y + 4))
        draw.text((x + 4, y + 520), f'{crop}  {name}', fill='white')
sheet.save(root / 'comparison-native-A2.jpg', quality=92)

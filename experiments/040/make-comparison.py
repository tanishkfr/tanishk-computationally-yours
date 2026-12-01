"""Put the matched 039 and 040 desktop captures beside each other."""
from pathlib import Path
from PIL import Image, ImageDraw

root = Path('experiments/040/evidence')
width = 960
images = []
for version in ['039', '040']:
    with Image.open(root / 'before' / f'desktop-{version}.png') as source:
        images.append(source.convert('RGB').resize((width, round(source.height * width / source.width)), Image.Resampling.LANCZOS))
height = max(image.height for image in images)
sheet = Image.new('RGB', (width * 2 + 30, height + 53), '#101014')
draw = ImageDraw.Draw(sheet)
for i, (version, image) in enumerate(zip(['039', '040'], images)):
    x = 10 + i * (width + 10)
    draw.text((x, 12), f'{version}  ·  1366 × 768', fill='#f0ede5')
    sheet.paste(image, (x, 43))
sheet.save(root / 'ui-039-vs-040.jpg', quality=91)

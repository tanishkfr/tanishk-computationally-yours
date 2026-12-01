from pathlib import Path
from PIL import Image, ImageChops, ImageStat, ImageDraw, ImageFont
import json

folder = Path('experiments/036/evidence/resolution')
results = []
tiles = []
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 16)
for time in ['0.52', '0.58']:
    images = {name: Image.open(folder / f'{time}-{name}.png').convert('RGB')
              for name in ['preview', 'detail-3x', 'native-A2']}
    reference = images['native-A2'].resize(images['detail-3x'].size, Image.Resampling.LANCZOS)
    difference = ImageChops.difference(images['detail-3x'], reference)
    mean = sum(ImageStat.Stat(difference).mean) / 3
    results.append({'time': float(time), 'nativeA2To3xMeanChannelDifference': round(mean, 2),
                    'sizes': {name: list(im.size) for name, im in images.items()}})
    for name, im in images.items():
        tiles.append((f'{time} · {name}', im.resize((300, 300), Image.Resampling.LANCZOS)))
sheet = Image.new('RGB', (3 * 312 + 12, 2 * 344 + 12), '#101014')
draw = ImageDraw.Draw(sheet)
for i, (label, image) in enumerate(tiles):
    x, y = 12 + (i % 3) * 312, 12 + (i // 3) * 344
    sheet.paste(image, (x, y))
    draw.text((x, y + 306), label, font=font, fill='#f0eae0')
sheet.save('experiments/036/resolution-time-study.jpg', quality=91, optimize=True)
(folder / 'metrics.json').write_text(json.dumps(results, indent=2))
print(json.dumps(results, indent=2))

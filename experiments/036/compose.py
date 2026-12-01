from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import sys

folder, output, cols = Path(sys.argv[1]), Path(sys.argv[2]), int(sys.argv[3])
files = sorted([*folder.glob('*.jpg'), *folder.glob('*.png')])
width = int(sys.argv[4]) if len(sys.argv) > 4 else 270
gap, label_h = 12, 28
images = [Image.open(path).convert('RGB') for path in files]
height = round(width * images[0].height / images[0].width)
rows = (len(images) + cols - 1) // cols
sheet = Image.new('RGB', (cols * (width + gap) + gap, rows * (height + label_h + gap) + gap), '#101014')
draw = ImageDraw.Draw(sheet)
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 15)
for i, (path, src) in enumerate(zip(files, images)):
    x = gap + (i % cols) * (width + gap)
    y = gap + (i // cols) * (height + label_h + gap)
    sheet.paste(src.resize((width, height), Image.Resampling.LANCZOS), (x, y))
    draw.text((x + 2, y + height + 5), path.stem, font=font, fill='#eee9de')
output.parent.mkdir(parents=True, exist_ok=True)
sheet.save(output, quality=88, optimize=True)
print(f'{output}: {sheet.width}x{sheet.height}, {len(files)} images')

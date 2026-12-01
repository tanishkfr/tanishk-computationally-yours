from pathlib import Path
import json
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path('experiments/042/evidence/proofs')
NAMES = ['041-baseline-a4', '042-engraved-research-a4']
FONT = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 24)
BG = (13, 13, 17)

full = Image.new('RGB', (1260, 900), BG)
pen = ImageDraw.Draw(full)
crops = Image.new('RGB', (1600, 2460), BG)
crop_pen = ImageDraw.Draw(crops)
regions = [('opening', 760, 1500), ('cyan', 0, 1500), ('yellow', 1450, 1900)]
checks = []

for column, name in enumerate(NAMES):
    with Image.open(ROOT / f'{name}.png') as image:
        assert image.size == (2480, 3508)
        assert all(abs(ppi - 300) < 0.01 for ppi in image.info['dpi'])
        small = image.convert('RGB')
        small.thumbnail((600, 848), Image.Resampling.LANCZOS)
        full.paste(small, (column * 630 + 15, 0))
        pen.text((column * 630 + 15, 855), name, font=FONT, fill=(240, 237, 229))
        for row, (label, x, y) in enumerate(regions):
            crop = image.crop((x, y, x + 750, y + 750)).convert('RGB')
            crops.paste(crop, (column * 800, row * 820))
            crop_pen.text((column * 800 + 12, row * 820 + 760), f'{name} / {label}', font=FONT, fill=(240, 237, 229))

        data = np.asarray(image.convert('RGB'), dtype=np.int16)
        seams = []
        for x in (1024, 2048):
            seam = np.abs(data[:, x] - data[:, x - 1]).mean()
            nearby = (np.abs(data[:, x - 1] - data[:, x - 2]).mean() +
                      np.abs(data[:, x + 1] - data[:, x]).mean()) / 2
            seams.append({'axis': 'x', 'position': x, 'mean': round(float(seam), 3),
                          'nearby': round(float(nearby), 3), 'ratio': round(float(seam / max(nearby, 0.001)), 3)})
        for y in (1024, 2048, 3072):
            seam = np.abs(data[y] - data[y - 1]).mean()
            nearby = (np.abs(data[y - 1] - data[y - 2]).mean() +
                      np.abs(data[y + 1] - data[y]).mean()) / 2
            seams.append({'axis': 'y', 'position': y, 'mean': round(float(seam), 3),
                          'nearby': round(float(nearby), 3), 'ratio': round(float(seam / max(nearby, 0.001)), 3)})
        checks.append({'proof': name, 'dimensions': image.size, 'ppi': image.info['dpi'], 'seams': seams})

full.save(ROOT / 'a4-full-comparison.jpg', quality=92)
crops.save(ROOT / 'a4-detail-comparison.jpg', quality=92)
(ROOT / 'print-review.json').write_text(json.dumps(checks, indent=2))

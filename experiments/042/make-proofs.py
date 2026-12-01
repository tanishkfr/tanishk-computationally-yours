from pathlib import Path
from hashlib import sha256
import json
from PIL import Image, ImageDraw, ImageFont

ROOT = Path('experiments/042/evidence')
PROOFS = ROOT / 'proofs'
FONT = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 31)
SMALL = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 23)
BG, FG = (12, 12, 16), (240, 237, 229)

sheet = Image.new('RGB', (2480, 3508), BG)
pen = ImageDraw.Draw(sheet)
pen.text((55, 25), 'O / 042 MATERIAL ISOLATION / NATIVE A2 CROPS', font=FONT, fill=FG)
families = [('mineral', 2), ('engraved', 3), ('granular', 5),
            ('cellular', 5), ('pigment', 1), ('dendritic', 5)]
for index, (name, treatment) in enumerate(families):
    row, pair = divmod(index, 2)
    for side, study in enumerate((0, treatment)):
        x = (pair * 2 + side) * 620
        y = 88 + row * 1135
        label = f'{name.upper()} / ' + ('041' if side == 0 else 'STUDY')
        pen.text((x + 28, y), label, font=SMALL, fill=FG)
        with Image.open(ROOT / 'review' / f'forced-{name}-{study}.png') as preview:
            preview.thumbnail((545, 545), Image.Resampling.LANCZOS)
            sheet.paste(preview.convert('RGB'), (x + (620 - preview.width) // 2, y + 44))
        with Image.open(ROOT / 'review' / f'native-{name}-{study}.png') as crop:
            crop.thumbnail((540, 540), Image.Resampling.LANCZOS)
            sheet.paste(crop.convert('RGB'), (x + 40, y + 560))
        pen.text((x + 40, y + 1100), '1024 px crop on 4961 x 7016 grid', font=SMALL, fill=FG)

material_path = PROOFS / 'a4-material-comparison.png'
sheet.save(material_path, dpi=(300, 300))

for name in ('041-baseline-a4', '042-engraved-research-a4'):
    path = PROOFS / f'{name}.png'
    with Image.open(path) as image:
        image.save(path, dpi=(300, 300))

results = json.loads((PROOFS / 'results.json').read_text())
for item in results['results']:
    path = Path(item['file'])
    with Image.open(path) as image:
        item['ppi'] = image.info.get('dpi')
        item['dimensions'] = image.size
    item['pngSha256'] = sha256(path.read_bytes()).hexdigest()
with Image.open(material_path) as image:
    results['materialProof'] = {'file': str(material_path), 'dimensions': image.size,
                                'ppi': image.info.get('dpi'),
                                'pngSha256': sha256(material_path.read_bytes()).hexdigest()}
(PROOFS / 'results.json').write_text(json.dumps(results, indent=2))

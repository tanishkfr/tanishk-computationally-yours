"""Inspect both full-size collection archives and make small visual proof sheets."""
from io import BytesIO
import json
from pathlib import Path
import struct
import zipfile

from PIL import Image, ImageChops, ImageDraw, ImageStat

root = Path('experiments/040/evidence')
names = ['existence', 'desire', 'attraction', 'everything', 'consumption', 'nothing']
moments = [0, 0.14, 0.22, 0.52, 0.81, 1]
references = [Image.open(root / 'proofs' / f'reference-{i}.png').convert('RGB') for i in range(1, 7)]
references = [image.resize((210, 297), Image.Resampling.BOX) for image in references]
result = {}

for size, dimensions in [('a4', (2480, 3508)), ('a2', (4961, 7016))]:
    archive_path = root / 'proofs' / f'six-prints-{size}.zip'
    sheet = Image.new('RGB', (780, 800), '#101014')
    draw = ImageDraw.Draw(sheet)
    with zipfile.ZipFile(archive_path) as archive:
        expected = [f'{i:02}-{name}.png' for i, name in enumerate(names, 1)] + ['reproduction-settings.json']
        actual = archive.namelist()
        assert actual == expected, actual
        assert archive.testzip() is None
        settings = json.loads(archive.read('reproduction-settings.json'))
        assert settings['config']['seed'] == 4
        assert settings['moments'] == moments
        entries = []
        for i, name in enumerate(actual[:6]):
            content = archive.read(name)
            assert content.startswith(b'\x89PNG\r\n\x1a\n')
            width, height, depth, color = struct.unpack('>IIBB', content[16:26])
            assert (width, height) == dimensions
            assert depth == 8 and color in (2, 6)
            phys = content.find(b'pHYs')
            assert phys >= 0
            pixels_per_meter = struct.unpack('>II', content[phys+4:phys+12])
            assert pixels_per_meter == (11811, 11811)
            with Image.open(BytesIO(content)) as image:
                image.load()
                assert image.mode in ('RGB', 'RGBA')
                reduced = image.convert('RGB').resize((210, 297), Image.Resampling.BOX)
                extrema = reduced.getextrema()
                assert any(low != high for low, high in extrema)
                # Mean absolute channel difference lets us compare each export to all six previews.
                differences = [sum(ImageStat.Stat(ImageChops.difference(reduced, ref)).mean)/3 for ref in references]
                closest = min(range(6), key=lambda n: differences[n])
                assert closest == i, (name, differences)
                x = 20 + (i % 3) * 255
                y = 30 + (i // 3) * 380
                sheet.paste(reduced.resize((210, 297), Image.Resampling.NEAREST), (x+20, y+20))
                draw.text((x+20, y+325), f'{i+1:02}  {names[i].title()}  {moments[i]:.2f}', fill='#eee9df')
                entries.append({'name': name, 'dimensions': [width, height], 'bitDepth': depth,
                                'pngColorType': color, 'mode': image.mode,
                                'embeddedColorProfile': bool(image.info.get('icc_profile') or image.info.get('srgb')),
                                'pixelsPerMeter': list(pixels_per_meter),
                                'nearestPreview': names[closest],
                                'meanDifference': round(differences[i], 2),
                                'byteSize': len(content)})
        result[size] = {'archiveBytes': archive_path.stat().st_size,
                        'files': actual, 'settings': settings, 'entries': entries,
                        'archiveCorruption': None}
    sheet.save(root / f'collection-{size}.jpg', quality=90)

(root / 'export-archive-check.json').write_text(json.dumps(result, indent=2), encoding='utf-8')
print(json.dumps({size: {'bytes': info['archiveBytes'], 'meanDifferences':
                  [entry['meanDifference'] for entry in info['entries']]}
                  for size, info in result.items()}, indent=2))

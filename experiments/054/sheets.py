"""Assemble native A2 evidence. Pixel crops are never resized."""
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = Path('experiments/054')
WORK = ROOT / 'work'
EVIDENCE = ROOT / 'evidence'
INK = '#eae5da'
PAPER = '#1a1916'


def load(path):
    return json.loads(Path(path).read_text(encoding='utf-8'))


def image(path):
    with Image.open(path) as source:
        return source.convert('RGB')


def average_four(paths):
    a, b, c, d = map(image, paths)
    return Image.blend(Image.blend(a, b, 0.5), Image.blend(c, d, 0.5), 0.5)


def sheet(title, columns, rows, size, outfile):
    width, height = size
    step_x, step_y = width + 14, height + 30
    panel = Image.new('RGB', (28 + len(columns) * step_x, 88 + len(rows) * step_y), PAPER)
    draw = ImageDraw.Draw(panel)
    font = ImageFont.load_default(size=15)
    draw.text((14, 12), title, font=ImageFont.load_default(size=21), fill=INK)
    for col, label in enumerate(columns):
        draw.text((14 + col * step_x, 48), label, font=font, fill=INK)
    for row, (name, cells) in enumerate(rows):
        y = 72 + row * step_y
        draw.text((14, y), name, font=font, fill=INK)
        for col, cell in enumerate(cells):
            assert cell.size == size
            panel.paste(cell, (14 + col * step_x, y + 22))
    outfile.parent.mkdir(parents=True, exist_ok=True)
    panel.save(outfile)


def diagnose():
    archive_root = Path('experiments/053/evidence/final')
    archive = load(archive_root / 'print-exports.json')
    capture = load(WORK / 'diagnosis/diagnosis.json')
    rows = []
    for row in capture['rows']:
        master = next(master for master in archive['masters'] if master['slug'] == row['slug'])
        x, y, _, _ = row['raster']
        width, height = row['size']
        baseline = image(archive_root / master['file']).crop((x, y, x + width, y + height))
        replay = image(row['sources'][0]['file'])
        assert ImageChops.difference(baseline, replay).getbbox() is None, row['slug']
        sample = average_four([source['file'] for source in row['sources'][1:]])
        difference = ImageChops.difference(baseline, sample)
        mask = difference.point(lambda value: min(255, value * 8))
        row['baselineMasterSha256'] = master['sha256']
        row['baselinePixelsMatchMaster'] = True
        rows.append((master['title'], [baseline, sample, mask]))
    sheet('054 · Round 1 | Subpixel diagnosis at native A2',
          ['053 C / archived PNG', 'Four offset samples averaged', 'Pixel difference multiplied by 8'],
          rows, tuple(capture['rows'][0]['size']), EVIDENCE / 'round-1/sampling.png')
    (EVIDENCE / 'round-1/sampling.json').write_text(json.dumps(capture, indent=2) + '\n', encoding='utf-8')


def comparisons(round_number):
    manifest = load(WORK / f'round-{round_number}/captures.json')
    labels = {'053': '053 C', 'contours': 'Thin contours removed', 'grains': 'Granular accents removed',
              'surface': 'Coverage-adjusted marks', 'A': '054 A · Stronger Intake',
              'B': '054 B · Richer Matter', 'C': '054 C · Final Synthesis'}
    titles = {'warm': 'Warm passages at native A2', 'horizon': 'Event horizon at native A2',
              'foreground': 'Foreground at native A2', 'full': 'Matched compositions'}
    evidence = EVIDENCE / f'round-{round_number}'
    for zone in titles:
        rows = [row for row in manifest['rows'] if row['zone'] == zone]
        if not rows:
            continue
        columns = [labels[cell['study']] for cell in rows[0]['cells']]
        size = tuple(rows[0]['size'])
        if zone == 'full':
            size = (245, 347)
        if zone == 'full' and round_number == 3:
            groups = [rows[start:start + 4] for start in range(0, len(rows), 4)]
            for index, group in enumerate(groups, 1):
                cells = [(work_title(row['slug']), [image(cell['file']).resize(size, Image.Resampling.LANCZOS)
                          for cell in row['cells']]) for row in group]
                sheet(f'054 · Round 3 | {titles[zone]} {index}', columns, cells, size,
                      evidence / f'sweep-{index}.jpg')
            continue
        cells = [(work_title(row['slug']), [image(cell['file']).resize(size, Image.Resampling.LANCZOS)
                  if zone == 'full' else image(cell['file']) for cell in row['cells']]) for row in rows]
        sheet(f'054 · Round {round_number} | {titles[zone]}', columns, cells, size,
              evidence / (f'{zone}.jpg' if zone == 'full' else f'{zone}.png'))
    (evidence / 'captures.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')


def work_title(slug):
    return slug.replace('-', ' ').title()


def verify():
    replay = load(WORK / 'replay/replay.json')
    archive_root = Path('experiments/053/evidence/final')
    archive = load(archive_root / 'print-exports.json')
    captures = load(WORK / 'round-3/captures.json')
    checked = []
    for row in captures['rows']:
        if row['zone'] == 'full':
            continue
        master = next(master for master in archive['masters'] if master['slug'] == row['slug'])
        x, y, _, _ = row['raster']
        width, height = row['size']
        control, synthesis = [image(cell['file']) for cell in row['cells']]
        source = image(archive_root / master['file']).crop((x, y, x + width, y + height))
        assert ImageChops.difference(source, control).getbbox() is None, (row['slug'], row['zone'])
        with Image.open(row['cells'][1]['file']) as actual:
            assert actual.convert('RGBA').getchannel('A').getextrema() == (255, 255)
        if row['zone'] == 'horizon':
            # Ignore the antialiased fringe, where pigment and coverage both affect RGB.
            interior = control.point(lambda value: 255 if value else 0).convert('L')
            interior = interior.point(lambda value: 255 if value else 0)
            black_interior = ImageChops.invert(interior).filter(ImageFilter.MinFilter(3))
            assert ImageChops.multiply(synthesis, black_interior.convert('RGB')).getbbox() is None
        tile = next(sample for sample in replay['samples']
                    if sample['slug'] == row['slug'] and sample['zone'] == row['zone'])
        left, top = tile['offset']
        patch = image(tile['patch'])
        overlap = synthesis.crop((left, top, left + patch.width, top + patch.height))
        assert ImageChops.difference(overlap, patch).getbbox() is None, (row['slug'], row['zone'])
        checked.append({'slug': row['slug'], 'zone': row['zone'], 'baselineMatchesMaster': True,
                        'opaque': True, 'overlapMaxChannelDifference': 0,
                        'blackVoidInteriorMatches': True if row['zone'] == 'horizon' else None})
    result = {'chromium': replay['chromium'], 'replay': replay['checks'], 'nativeA2Patches': checked}
    (EVIDENCE / 'round-3/verification.json').write_text(json.dumps(result, indent=2) + '\n', encoding='utf-8')
    print(f'Checked {len(checked)} archived A2 crops, opaque study patches and overlapping tiles.')


if __name__ == '__main__':
    import sys

    if len(sys.argv) > 1 and sys.argv[1] == 'verify':
        verify()
    elif len(sys.argv) > 1:
        comparisons(int(sys.argv[1]))
    else:
        diagnose()
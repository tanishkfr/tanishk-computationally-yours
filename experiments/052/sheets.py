import hashlib
import json
import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent
WORK = ROOT / 'work'
EVIDENCE = ROOT / 'evidence'
PAPER = '#1a1917'
INK = '#eee9de'


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def write(path, value):
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')


def label(draw, at, text, size=15):
    draw.text(at, text, fill=INK, font=ImageFont.load_default(size=size))


def image_at(path, size=None):
    with Image.open(path) as image:
        artwork = image.convert('RGB')
    return artwork.resize(size, Image.Resampling.LANCZOS) if size else artwork


def panel(cell, size, crop):
    if not crop:
        return image_at(cell['file'], size)
    art = image_at(cell['file'])
    x, y = cell['layout']['centre']
    cx, cy = round(x / 420 * art.width), round(y / 594 * art.height)
    half = round(art.width * 0.142)
    return art.crop((cx - half, cy - half, cx + half, cy + half)).resize(size, Image.Resampling.LANCZOS)


def sheet(path, rows, caption='', size=(170, 240), *, crop=False, anonymous=False):
    width, height = size
    columns = max(len(row['cells']) for row in rows)
    if anonymous:
        margin, gap, top, title_row = 16, 10, 16, 0
    else:
        margin, gap, top, title_row = 21, 13, 56, 26
    label_row = 0 if anonymous else 22
    row_height = title_row + label_row + height + gap
    board = Image.new('RGB', (2 * margin + columns * width + (columns - 1) * gap,
                             top + len(rows) * row_height - gap + margin), PAPER)
    draw = ImageDraw.Draw(board)
    if not anonymous:
        label(draw, (margin, 15), caption, 21)
    for i, row in enumerate(rows):
        y = top + i * row_height
        if not anonymous:
            label(draw, (margin, y), row['title'], 16)
        for j, cell in enumerate(row['cells']):
            x = margin + j * (width + gap)
            if not anonymous:
                label(draw, (x, y + title_row), cell['label'], 12)
            board.paste(panel(cell, size, crop), (x, y + title_row + label_row))
    board.save(path, quality=94, subsampling=0)


def round_one():
    folder = EVIDENCE / 'round-1'
    folder.mkdir(parents=True, exist_ok=True)
    manifest = read(WORK / 'round1' / 'renders.json')
    rows = manifest['rows']
    for start in range(0, len(rows), 3):
        part = 1 + start // 3
        sheet(folder / f'composition-{part}.jpg', rows[start:start + 3], '052 · Round one', (242, 342))
        sheet(folder / f'opening-{part}.jpg', rows[start:start + 3], '052 · Round one / opening', (220, 220), crop=True)
    write(folder / 'renders.json', manifest)


def round_two():
    folder = EVIDENCE / 'round-2'
    folder.mkdir(parents=True, exist_ok=True)
    manifest = read(WORK / 'round2' / 'renders.json')
    rows = manifest['rows']
    for start in range(0, len(rows), 3):
        part = 1 + start // 3
        sheet(folder / f'composition-{part}.jpg', rows[start:start + 3], '052 · Round two', (242, 342))
        sheet(folder / f'opening-{part}.jpg', rows[start:start + 3], '052 · Round two / opening', (220, 220), crop=True)
    write(folder / 'renders.json', manifest)


def third_round():
    folder = EVIDENCE / 'final'
    folder.mkdir(parents=True, exist_ok=True)
    manifest = read(WORK / 'round3' / 'renders.json')
    rows = manifest['rows']
    history = manifest['history']
    matched = []
    for row, old in zip(rows, history, strict=True):
        assert row['slug'] == old['slug']
        matched.append({**row, 'cells': old['cells'] + row['cells']})
    rng = random.Random(520052)
    key = []
    for start in range(0, len(rows), 3):
        part = 1 + start // 3
        subset = rows[start:start + 3]
        sheet(folder / f'treatments-{part}.jpg', subset, '052 · Static treatments A to E2', (204, 289))
        sheet(folder / f'opening-{part}.jpg', subset, '052 · Event horizon', (211, 211), crop=True)
        matched_set = matched[start:start + 3]
        sheet(folder / f'matched-history-{part}.jpg', matched_set, 'O · Matched history / Everything', (171, 242))
        blind = []
        for row in matched_set:
            cells = row['cells'].copy()
            rng.shuffle(cells)
            blind.append({**row, 'cells': cells})
            key.append({'sheet': part, 'title': row['title'], 'leftToRight': [cell['label'] for cell in cells]})
        sheet(folder / f'unlabelled-{part}.jpg', blind, size=(171, 242), anonymous=True)
    write(folder / 'unlabelled-key.json', key)
    write(folder / 'renders.json', manifest)


def sweeps():
    folder = EVIDENCE / 'final'
    manifest = read(WORK / 'round3' / 'renders.json')
    sweep = manifest['sweep']
    for study in manifest['treatments']:
        table = []
        for start in range(0, len(sweep), 10):
            cells = []
            for row in sweep[start:start + 10]:
                cell, = [cell for cell in row['cells'] if cell['study'] == study]
                cells.append({**cell, 'label': row['title']})
            table.append({'title': f'Seeds {121 + start} to {130 + start}', 'cells': cells})
        sheet(folder / f'sweep-{study.lower()}.jpg', table, f'052 · Study {study} / automatic seeds', (142, 201))
    write(folder / 'renders.json', manifest)
    verify(manifest, folder)


def verify(manifest, folder):
    study_cases = [cell for row in manifest['rows'] + manifest['sweep'] for cell in row['cells']]
    assert len(study_cases) == len({cell['sha256'] for cell in study_cases})
    for cell in study_cases:
        raw = Path(cell['file']).read_bytes()
        assert hashlib.sha256(raw).hexdigest() == cell['sha256']
        assert cell['layout']['centre'][0] == 210 and abs(cell['layout']['centre'][1] - 332.64) < 1e-12
        assert cell['layout']['opening'] == [15.6, 1.06]
        with Image.open(cell['file']) as captured:
            image = captured.convert('RGBA')
            x = round(image.width * 0.5)
            y = round(image.height * 0.56)
            assert image.getpixel((x, y)) == (0, 0, 0, 255)
            for dx, dy in [(-0.02, 0), (0.02, 0), (0, -0.02), (0, 0.02)]:
                assert image.getpixel((x + round(dx * image.width), y + round(dy * image.height))) == (0, 0, 0, 255)
            assert any(max(image.getpixel((x + dx, y + dy))[:3]) > 10 for dx, dy in [
                (-image.width // 20, 0), (image.width // 20, 0), (0, -image.height // 20), (0, image.height // 20)])
    for study in manifest['treatments']:
        seeds = [cell['record']['config']['seed'] for row in manifest['sweep'] for cell in row['cells'] if cell['study'] == study]
        assert seeds == list(range(121, 181))

    archived = 0
    matched_count = 0
    for row, old in zip(manifest['rows'], manifest['history'], strict=True):
        assert row['slug'] == old['slug']
        reference = row['cells'][0]['record']
        for cell in old['cells'] + row['cells']:
            record = cell['record']
            assert record['genesis']['originId'] == reference['genesis']['originId']
            assert record['config']['seed'] == reference['config']['seed']
            assert record['config']['time'] == reference['config']['time'] == 0.52
            assert record['config']['harmony'] == reference['config']['harmony']
            assert record['config']['composition'] == reference['config']['composition']
            if cell.get('archivedSha256'):
                assert cell['sha256'] == cell['archivedSha256']
                archived += 1
        for cell in old['cells']:
            assert hashlib.sha256(Path(cell['file']).read_bytes()).hexdigest() == cell['sha256']
            matched_count += 1
    assert archived == 15 and matched_count == 45
    write(folder / 'verification.json', {'renderCases': len(study_cases), 'blackOpening': len(study_cases),
          'historicalStills': matched_count, 'historicalPNGsMatchingArchive': archived,
          'sweepSeeds': [121, 180], 'sweepTreatments': manifest['treatments'], 'replays': manifest['checks']})


if __name__ == '__main__':
    {'round1': round_one, 'round2': round_two, 'round3': third_round, 'sweep': sweeps}[sys.argv[1]]()

"""Resolve 055's five samples and verify or assemble the comparison sheets."""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent / '055'))
from print_proofs import resolve
from review import digest

stage = sys.argv[1]
folder = ROOT / 'work' / stage
manifest = None if stage == 'motion' else json.loads((folder / 'captures.json').read_text(encoding='utf-8'))
evidence = ROOT / 'evidence'
evidence.mkdir(exist_ok=True)

if stage == 'baseline':
    checks = []
    for row in manifest['rows']:
        tile = row['tile']
        horizon = row['horizon']
        _, tile_rgb = resolve(tile, tile['layout'])
        _, horizon_rgb = resolve(horizon, horizon['layout'])
        assert [frame['sha256'] for frame in tile['frames']] == row['expectedTile']['sampleSha256'], row['slug']
        tile_hash = digest(tile_rgb.tobytes())
        horizon_hash = digest(horizon_rgb.tobytes())
        assert tile_hash == row['expectedTile']['pixelSha256'], row['slug']
        assert horizon_hash == row['expectedHorizon'], row['slug']
        checks.append(dict(slug=row['slug'], artworkId=row['source']['artworkId'],
                           gpu=horizon['layout']['gpu'], tile=tile_hash, horizon=horizon_hash))
    (evidence / 'baseline.json').write_text(json.dumps(dict(chromium=manifest['chromium'], checks=checks),
                                                      indent=2) + '\n', encoding='utf-8')
    print(f'055 archived samples, resolved tile and horizon match for {len(checks)} masters')
    sys.exit()

def sheet(rows, path, labels=True):
    cell_w, cell_h = rows[0][1][0][1].size
    gap, label_h = 8, 22 if labels else 0
    columns = len(rows[0][1])
    width = gap + columns * (cell_w + gap)
    height = gap + len(rows) * (cell_h + label_h + gap)
    canvas = Image.new('RGB', (width, height), '#191815')
    draw = ImageDraw.Draw(canvas)
    for y, (title, images) in enumerate(rows):
        for x, (name, art) in enumerate(images):
            left, top = gap + x * (cell_w + gap), gap + y * (cell_h + gap + label_h)
            if labels:
                draw.text((left, top), f'{title} · {name}', fill='white')
            canvas.paste(art, (left, top + label_h))
    canvas.save(path, quality=95, subsampling=0)

if stage == 'motion':
    result = json.loads((evidence / 'verification.json').read_text(encoding='utf-8'))
    frames = []
    for frame in result['archivedMotion']['motion']:
        with Image.open(frame['file']) as im:
            art = im.convert('RGB')
        if frame['stage'] == 'Nothing':
            assert art.getextrema() == ((2, 2), (1, 1), (2, 2)), frame['file']
        art.thumbnail((180, 245))
        frames.append((str(frame['time']), art))
    sheet([('Archived 049', frames[:5]), ('Archived 049', frames[5:])], evidence / 'motion.jpg')
    sys.exit()

def rgb_patch(patch):
    _, rgb = resolve(patch, patch['layout'])
    layout = patch['layout']
    px, py = 420 / patch['size'][0], 594 / patch['size'][1]
    cx, cy = layout['centre']
    radius, aspect = layout['opening']
    dx = ((patch['x'] + np.arange(patch['width']) + 0.5) * px - cx) / aspect
    dy = ((patch['y'] + np.arange(patch['height']) + 0.5) * py - cy) * aspect
    interior = np.hypot(dx[None, :], dy[:, None]) < radius - 1.5 * np.hypot(px, py)
    assert not rgb[interior].any(), patch['frames'][0]['file']
    Image.fromarray(rgb).save(Path(patch['frames'][0]['file']).parent / 'resolved.png')
    return Image.fromarray(rgb)

labels = {
    '055-a2-v1': '055', '056-radius15-v1': '+15%', '056-radius30-v1': '+30%',
    '056-material-v1': 'Pigment', '056-composition-v1': 'Composition',
    '056-radius-pigment-v1': '+15% and lighter pigment',
    '056-radius-pigment-darker-v1': '+15% and darker pigment',
}
all_rows = {}
records = []
for row in manifest['rows']:
    resolved = {}
    for treatment in row['treatments']:
        record = treatment['record']
        treatment_patches = []
        for patch in treatment['patches']:
            art = rgb_patch(patch)
            treatment_patches.append(dict(label=patch['label'], layout=patch['layout'],
                                          rgbSha256=digest(art.tobytes())))
            resolved.setdefault(patch['label'], []).append((record['rendererVersion'], art))
        records.append(dict(slug=row['slug'], **record, patches=treatment_patches))
    for label, images in resolved.items():
        all_rows.setdefault(label, []).append((row['title'], images))

(evidence / f'{stage}-records.json').write_text(
    json.dumps(dict(chromium=manifest['chromium'], records=records), indent=2) + '\n', encoding='utf-8')

if stage in ('studies', 'followup'):
    prefix = '' if stage == 'studies' else 'followup-'
    for label, rows in all_rows.items():
        for i in range(0, len(rows), 2):
            named = [(title, [(labels.get(version, version), image) for version, image in cells])
                     for title, cells in rows[i:i+2]]
            sheet(named, evidence / f'{prefix}{label}-{i//2+1}.jpg')
    from random import Random
    rng = Random(56)
    blind = []
    for title, images in all_rows['whole']:
        group = [(version, image.resize((168, 238), Image.Resampling.LANCZOS)) for version, image in images]
        rng.shuffle(group)
        blind.append((title, group))
    sheet(blind, evidence / f'{prefix}unlabelled.jpg', labels=False)
    (evidence / f'{prefix}unlabelled-key.json').write_text(json.dumps(
        [{'title': title, 'leftToRight': [version for version, _ in group]} for title, group in blind],
        indent=2) + '\n', encoding='utf-8')
elif stage == 'darker':
    archived = json.loads((ROOT / 'work/followup/captures.json').read_text(encoding='utf-8'))
    lighter = '056-radius-pigment-v1'
    darker = '056-radius-pigment-darker-v1'
    checks = []
    for row in manifest['rows']:
        previous_row = next(item for item in archived['rows'] if item['slug'] == row['slug'])
        previous = next(item for item in previous_row['treatments'] if item['record']['rendererVersion'] == lighter)
        control, variant = row['treatments']
        assert control['record'] == previous['record']
        assert variant['record']['genesis'] == control['record']['genesis']
        assert variant['record']['config'] == control['record']['config']
        for before, after, saved in zip(control['patches'], variant['patches'], previous['patches'], strict=True):
            assert before['layout'] == after['layout'] == saved['layout']
            assert before['layout']['opening'] == [17.94, 1.06]
            assert [frame['sha256'] for frame in before['frames']] == [frame['sha256'] for frame in saved['frames']]
        checks.append(row['slug'])
    for label, rows in all_rows.items():
        named = [(title, [(labels[version], image) for version, image in images]) for title, images in rows]
        sheet(named, evidence / f'darker-{label}.jpg')
    print(f'Matched the archived lighter samples and verified the shared layout in {len(checks)} works')
elif stage == 'sweep':
    for i in range(0, len(all_rows['whole']), 10):
        sheet(all_rows['whole'][i:i+10], evidence / f'sweep-{121+i}-{130+i}.jpg')
    for start in range(121, 181, 20):
        canvas = Image.new('RGB', (1200, 724), '#191815')
        draw = ImageDraw.Draw(canvas)
        for i, (title, images) in enumerate(all_rows['whole'][start-121:start-101]):
            x, y = (i % 5) * 240, (i // 5) * 181
            draw.text((x + 4, y + 3), title, fill='white')
            selected = [image for version, image in images if version in ('055-a2-v1', '056-composition-v1')]
            for j, image in enumerate(selected):
                canvas.paste(image.resize((112, 158), Image.Resampling.LANCZOS), (x + 4 + j * 116, y + 18))
        canvas.save(evidence / f'composition-{start}-{start+19}.jpg', quality=94)

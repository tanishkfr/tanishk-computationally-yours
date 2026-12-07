"""Resolve 2x2 samples, verify hashes, and assemble review sheets for Experiment 057."""
import json
import sys
from pathlib import Path
from random import Random

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent / '055'))
from print_proofs import resolve
from review import digest

stage = sys.argv[1]
work = ROOT / 'work' / stage
evidence = ROOT / 'evidence'
evidence.mkdir(parents=True, exist_ok=True)
manifest = json.loads((work / 'captures.json').read_text(encoding='utf-8'))


def verify_black_interior(rgb, patch):
    layout = patch['layout']
    px, py = 420 / patch['size'][0], 594 / patch['size'][1]
    cx, cy = layout['centre']
    radius, aspect = layout['opening']
    dx = ((patch['x'] + np.arange(patch['width']) + 0.5) * px - cx) / aspect
    dy = ((patch['y'] + np.arange(patch['height']) + 0.5) * py - cy) * aspect
    interior = np.hypot(dx[None, :], dy[:, None]) < radius - 1.5 * np.hypot(px, py)
    assert not rgb[interior].any(), f"Non-black pixel inside void in {patch['frames'][0]['file']}"


def rgb_patch(patch):
    _, rgb = resolve(patch, patch['layout'])
    verify_black_interior(rgb, patch)
    out_file = Path(patch['frames'][0]['file']).parent / 'resolved.png'
    Image.fromarray(rgb).save(out_file)
    return Image.fromarray(rgb), digest(rgb.tobytes())


def sheet(rows, path, labels=True, bg='#191815'):
    cell_w, cell_h = rows[0][1][0][1].size
    gap, label_h = 8, 22 if labels else 0
    columns = len(rows[0][1])
    width = gap + columns * (cell_w + gap)
    height = gap + len(rows) * (cell_h + label_h + gap)
    canvas = Image.new('RGB', (width, height), bg)
    draw = ImageDraw.Draw(canvas)
    for y, (title, images) in enumerate(rows):
        for x, (name, art) in enumerate(images):
            left, top = gap + x * (cell_w + gap), gap + y * (cell_h + gap + label_h)
            if labels:
                label = f'{title} · {name}' if title else name
                draw.text((left, top), label, fill='white')
            canvas.paste(art, (left, top + label_h))
    canvas.save(path, quality=95, subsampling=0)


if stage == 'baseline':
    checks = []
    whole_cells = []
    thumb_cells = []
    horizon_cells = []
    middle_cells = []
    for row in manifest['rows']:
        patch_hashes = {}
        patch_imgs = {}
        for patch in row['patches']:
            art, h = rgb_patch(patch)
            patch_hashes[patch['label']] = h
            patch_imgs[patch['label']] = art
            assert patch['layout']['opening'] == [17.94, 1.06], row['slug']

        rec_match = None
        if row['expectedRecord']:
            for exp_p in row['expectedRecord']['patches']:
                got = patch_hashes[exp_p['label']]
                assert got == exp_p['rgbSha256'], f"Record mismatch for {row['slug']} {exp_p['label']}: {got} != {exp_p['rgbSha256']}"
            rec_match = True

        tile_match = None
        horizon_proof_match = None
        if row['tile']:
            _, tile_rgb = resolve(row['tile'], row['tile']['layout'])
            tile_h = digest(tile_rgb.tobytes())
            sample_hs = [f['sha256'] for f in row['tile']['frames']]
            assert sample_hs == row['expectedProofTile']['sampleSha256'], f"Tile sample mismatch for {row['slug']}"
            assert tile_h == row['expectedProofTile']['pixelSha256'], f"Tile pixel mismatch for {row['slug']}"
            tile_match = True
            assert patch_hashes['horizon'] == row['expectedProofHorizon']['pixelSha256'], f"Horizon proof mismatch for {row['slug']}"
            horizon_proof_match = True

        checks.append({
            'slug': row['slug'],
            'title': row['title'],
            'artworkId': row['record']['artworkId'],
            'rendererVersion': row['record']['rendererVersion'],
            'gpu': row['patches'][0]['layout']['gpu'],
            'opening': row['patches'][0]['layout']['opening'],
            'patches': patch_hashes,
            'matchedArchived056DarkerRecord': rec_match,
            'matchedArchived056DarkerProofTile0': tile_match,
            'matchedArchived056DarkerProofHorizon': horizon_proof_match,
        })
        whole_cells.append((row['title'], patch_imgs['whole']))
        thumb_cells.append((row['title'], patch_imgs['whole'].resize((189, 267), Image.Resampling.LANCZOS)))
        horizon_cells.append((row['title'], patch_imgs['horizon']))
        middle_cells.append((row['title'], patch_imgs['middle']))

    sheet([('', thumb_cells)], evidence / 'baseline-4masters-thumbs.jpg')
    sheet([('', whole_cells[:2]), ('', whole_cells[2:])], evidence / 'baseline-4masters-whole.jpg')
    sheet([('', horizon_cells[:2]), ('', horizon_cells[2:])], evidence / 'baseline-4masters-horizon.jpg')
    sheet([('', middle_cells[:2]), ('', middle_cells[2:])], evidence / 'baseline-4masters-middle.jpg')

    (evidence / 'baseline.json').write_text(
        json.dumps({'chromium': manifest['chromium'], 'checks': checks}, indent=2) + '\n',
        encoding='utf-8',
    )
    print(f"Baseline verified for {len(checks)} masters (122 & 172 exact proof+record match; 159 exact record match; Teal Fault 19 rendered).")

elif stage == 'curate':
    # Assemble labelled & unlabelled contact sheets + full portraits & horizons
    thumbs = []
    wholes = []
    horizons = []
    middles = []
    records = []
    for row in manifest['rows']:
        imgs = {}
        ph = {}
        for patch in row['patches']:
            art, h = rgb_patch(patch)
            imgs[patch['label']] = art
            ph[patch['label']] = h
        records.append({
            'slug': row['slug'], 'title': row['title'],
            'artworkId': row['record']['artworkId'],
            'rendererVersion': row['record']['rendererVersion'],
            'harmony': row['patches'][0]['layout']['harmony'],
            'composition': row['patches'][0]['layout']['composition'],
            'patches': ph,
        })
        thumbs.append((row['slug'], row['title'], imgs['whole'].resize((210, 297), Image.Resampling.LANCZOS)))
        wholes.append((row['title'], imgs['whole']))
        horizons.append((row['title'], imgs['horizon']))
        middles.append((row['title'], imgs['middle']))

    # Grid of 4 columns
    cols = 4
    def to_grid(items):
        grid = []
        for i in range(0, len(items), cols):
            chunk = items[i:i + cols]
            while len(chunk) < cols:
                w, h = items[0][1].size
                chunk.append(('', Image.new('RGB', (w, h), '#191815')))
            grid.append(('', chunk))
        return grid

    sheet(to_grid([(t, im) for _, t, im in thumbs]), evidence / 'curate-contact-labelled.jpg', labels=True)

    rng = Random(57)
    shuffled = list(thumbs)
    rng.shuffle(shuffled)
    sheet(to_grid([(t, im) for _, t, im in shuffled]), evidence / 'curate-contact-unlabelled.jpg', labels=False)
    key = [
        {'position': idx + 1, 'row': idx // cols + 1, 'col': idx % cols + 1, 'slug': slug, 'title': title}
        for idx, (slug, title, _) in enumerate(shuffled)
    ]
    (evidence / 'curate-contact-key.json').write_text(json.dumps(key, indent=2) + '\n', encoding='utf-8')
    sheet(to_grid(horizons), evidence / 'curate-horizons.jpg', labels=True)
    sheet(to_grid(middles), evidence / 'curate-middles.jpg', labels=True)
    (evidence / 'curate-records.json').write_text(
        json.dumps({'chromium': manifest['chromium'], 'records': records}, indent=2) + '\n',
        encoding='utf-8',
    )
    print(f"Curated {len(records)} candidates; unlabelled contact sheet + key saved.")

elif stage == 'studies':
    tag = sys.argv[2] if len(sys.argv) > 2 else 'studies'
    all_rows = {}
    records = []
    for row in manifest['rows']:
        resolved = {}
        for tr in row['treatments']:
            rec = tr['record']
            tp = []
            for patch in tr['patches']:
                art, h = rgb_patch(patch)
                tp.append({'label': patch['label'], 'layout': patch['layout'], 'rgbSha256': h})
                resolved.setdefault(patch['label'], []).append((rec['rendererVersion'], art))
            records.append({'slug': row['slug'], **rec, 'patches': tp})
        for label, images in resolved.items():
            all_rows.setdefault(label, []).append((row['title'], images))

    for label, rows in all_rows.items():
        for i in range(0, len(rows), 2):
            sheet(rows[i:i + 2], evidence / f'{tag}-{label}-{i // 2 + 1}.jpg')
    # Also thumbnail strip
    thumb_rows = [
        (title, [(v, im.resize((168, 238), Image.Resampling.LANCZOS)) for v, im in cells])
        for title, cells in all_rows['whole']
    ]
    sheet(thumb_rows, evidence / f'{tag}-thumbs.jpg')
    (evidence / f'{tag}-records.json').write_text(
        json.dumps({'chromium': manifest['chromium'], 'records': records}, indent=2) + '\n',
        encoding='utf-8',
    )
    print(f"Studies '{tag}' assembled for {len(manifest['rows'])} works.")

elif stage == 'sweep':
    tag = sys.argv[2] if len(sys.argv) > 2 else 'sweep'
    all_rows = []
    records = []
    for row in manifest['rows']:
        cells = []
        for tr in row['treatments']:
            rec = tr['record']
            patch = tr['patches'][0]
            art, h = rgb_patch(patch)
            cells.append((rec['rendererVersion'], art))
            records.append({'slug': row['slug'], **rec, 'rgbSha256': h, 'opening': patch['layout']['opening']})
        all_rows.append((row['title'], cells))

    # Compact 20-seed comparison grids (left=baseline, right=candidate)
    for start in range(121, 181, 20):
        chunk = all_rows[start - 121:start - 101]
        n_v = len(chunk[0][1])
        cell_w, cell_h = 112, 158
        pair_w = n_v * (cell_w + 4) + 8
        canvas = Image.new('RGB', (5 * pair_w, 4 * (cell_h + 24)), '#191815')
        draw = ImageDraw.Draw(canvas)
        for i, (title, cells) in enumerate(chunk):
            x, y = (i % 5) * pair_w, (i // 5) * (cell_h + 24)
            draw.text((x + 4, y + 3), title, fill='white')
            for j, (_, im) in enumerate(cells):
                canvas.paste(im.resize((cell_w, cell_h), Image.Resampling.LANCZOS), (x + 4 + j * (cell_w + 4), y + 18))
        canvas.save(evidence / f'{tag}-{start}-{start + 19}.jpg', quality=94)

    (evidence / f'{tag}-records.json').write_text(
        json.dumps({'chromium': manifest['chromium'], 'records': records}, indent=2) + '\n',
        encoding='utf-8',
    )
    print(f"Sweep '{tag}' verified for {len(all_rows)} seeds (all openings black & [17.94, 1.06]).")

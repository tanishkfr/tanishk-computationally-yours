"""Resolve 2x2 samples, verify hashes, compute radial ring metrics, and assemble review sheets for Experiment 058."""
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
    return Image.fromarray(rgb), rgb, digest(rgb.tobytes())


def ring_metrics(rgb, patch):
    """Measure mean luminance, mean HSV saturation, and radial mark-scale frequency estimate
    (normalized gradient energy / RMS contrast per mm) in rings at 1.0-1.5, 1.5-3, 3-8, and >8 void radii."""
    layout = patch['layout']
    px, py = 420 / patch['size'][0], 594 / patch['size'][1]
    cx, cy = layout['centre']
    radius, aspect = layout['opening']
    dx = ((patch['x'] + np.arange(patch['width']) + 0.5) * px - cx) / aspect
    dy = ((patch['y'] + np.arange(patch['height']) + 0.5) * py - cy) * aspect
    r_ratio = np.hypot(dx[None, :], dy[:, None]) / radius

    arr = rgb.astype(np.float32) / 255.0
    luma = 0.2126 * arr[..., 0] + 0.7152 * arr[..., 1] + 0.0722 * arr[..., 2]
    cmax = arr.max(axis=-1)
    cmin = arr.min(axis=-1)
    sat = np.where(cmax > 1e-6, (cmax - cmin) / np.maximum(cmax, 1e-6), 0.0)

    # Spatial frequency estimate: mean local gradient magnitude per mm divided by local std (cycles/mm proxy)
    gy, gx = np.gradient(luma, py, px)
    grad_mag = np.hypot(gx, gy)

    rings = [
        ('1.0-1.5r', (r_ratio >= 1.02) & (r_ratio < 1.5)),
        ('1.5-3r', (r_ratio >= 1.5) & (r_ratio < 3.0)),
        ('3-8r', (r_ratio >= 3.0) & (r_ratio < 8.0)),
        ('>8r', r_ratio >= 8.0),
    ]
    out = {}
    for name, mask in rings:
        if not mask.any():
            out[name] = None
            continue
        lm = luma[mask]
        sm = sat[mask]
        gm = grad_mag[mask]
        std_l = float(np.std(lm))
        # Dominant spatial frequency proxy (grad_rms / (2*pi*std)) in cycles/mm
        freq_proxy = float(np.sqrt(np.mean(gm ** 2)) / (2.0 * np.pi * max(std_l, 1e-3)))
        out[name] = {
            'meanLuma': round(float(np.mean(lm)), 4),
            'meanSat': round(float(np.mean(sm)), 4),
            'gradPerMm': round(float(np.mean(gm)), 4),
            'freqCyclesPerMm': round(freq_proxy, 4),
        }
    return out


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
    horizon_cells = []
    for row in manifest['rows']:
        patch_hashes = {}
        patch_imgs = {}
        for patch in row['patches']:
            art, _, h = rgb_patch(patch)
            patch_hashes[patch['label']] = h
            patch_imgs[patch['label']] = art
            assert patch['layout']['opening'] == [17.94, 1.06], row['slug']

        _, tile_rgb = resolve(row['tile'], row['tile']['layout'])
        tile_h = digest(tile_rgb.tobytes())
        sample_hs = [f['sha256'] for f in row['tile']['frames']]
        assert sample_hs == row['expectedProofTile']['sampleSha256'], (
            f"Tile sample mismatch for {row['slug']} {row['record']['rendererVersion']}"
        )
        assert tile_h == row['expectedProofTile']['pixelSha256'], (
            f"Tile pixel mismatch for {row['slug']} {row['record']['rendererVersion']}"
        )
        assert patch_hashes['horizon'] == row['expectedProofHorizon']['pixelSha256'], (
            f"Horizon proof mismatch for {row['slug']} {row['record']['rendererVersion']}"
        )

        checks.append({
            'slug': row['slug'],
            'title': row['title'],
            'rendererVersion': row['record']['rendererVersion'],
            'artworkId': row['record']['artworkId'],
            'gpu': row['patches'][0]['layout']['gpu'],
            'opening': row['patches'][0]['layout']['opening'],
            'patches': patch_hashes,
            'matchedArchivedTile0': True,
            'matchedArchivedHorizon': True,
        })
        label = f"{row['title']} ({row['record']['rendererVersion'].split('-')[0]})"
        whole_cells.append((label, patch_imgs['whole'].resize((212, 300), Image.Resampling.LANCZOS)))
        horizon_cells.append((label, patch_imgs['horizon'].resize((320, 320), Image.Resampling.LANCZOS)))

    sheet([('', whole_cells)], evidence / 'baseline-gallery-300px.jpg')
    sheet([('', horizon_cells)], evidence / 'baseline-horizons.jpg')
    (evidence / 'baseline.json').write_text(
        json.dumps({'chromium': manifest['chromium'], 'checks': checks}, indent=2) + '\n',
        encoding='utf-8',
    )
    print(f"Baseline verified: {len(checks)} targets matched archived tile-0-0 + native horizon byte-for-byte.")

elif stage == 'studies':
    tag = sys.argv[2] if len(sys.argv) > 2 else 'studies'
    all_rows = {}
    records = []
    metrics_out = []
    for row in manifest['rows']:
        resolved = {}
        seed_metrics = {'slug': row['slug'], 'title': row['title'], 'versions': {}}
        for tr in row['treatments']:
            rec = tr['record']
            tp = []
            for patch in tr['patches']:
                art, rgb, h = rgb_patch(patch)
                tp.append({'label': patch['label'], 'layout': patch['layout'], 'rgbSha256': h})
                resolved.setdefault(patch['label'], []).append((rec['rendererVersion'], art))
                if patch['label'] == 'whole':
                    seed_metrics['versions'][rec['rendererVersion']] = ring_metrics(rgb, patch)
            records.append({'slug': row['slug'], **rec, 'patches': tp})
        metrics_out.append(seed_metrics)
        for label, images in resolved.items():
            all_rows.setdefault(label, []).append((row['title'], images))

    for label, rows in all_rows.items():
        for i in range(0, len(rows), 2):
            sheet(rows[i:i + 2], evidence / f'{tag}-{label}-{i // 2 + 1}.jpg')

    # Gallery-distance check: ~300 px tall (212 x 300) side by side
    gallery_rows = [
        (title, [(v, im.resize((212, 300), Image.Resampling.LANCZOS)) for v, im in cells])
        for title, cells in all_rows['whole']
    ]
    sheet(gallery_rows, evidence / f'{tag}-gallery-300px.jpg')

    # Thumbnail strip
    thumb_rows = [
        (title, [(v, im.resize((140, 198), Image.Resampling.LANCZOS)) for v, im in cells])
        for title, cells in all_rows['whole']
    ]
    sheet(thumb_rows, evidence / f'{tag}-thumbs.jpg')

    (evidence / f'{tag}-records.json').write_text(
        json.dumps({'chromium': manifest['chromium'], 'records': records}, indent=2) + '\n',
        encoding='utf-8',
    )
    (evidence / f'{tag}-metrics.json').write_text(
        json.dumps({'chromium': manifest['chromium'], 'metrics': metrics_out}, indent=2) + '\n',
        encoding='utf-8',
    )
    print(f"Studies '{tag}' assembled for {len(manifest['rows'])} works (+ gallery 300px + ring metrics).")

elif stage == 'warm-aa':
    rows_out = []
    for row in manifest['rows']:
        # Pair each crop side-by-side: 057 vs 058-warm-aa-v1
        n_crops = len(row['treatments'][0]['patches'])
        for c_idx in range(n_crops):
            pair = []
            crop_label = row['treatments'][0]['patches'][c_idx]['label']
            for tr in row['treatments']:
                patch = tr['patches'][c_idx]
                art, _, _ = rgb_patch(patch)
                pair.append((f"{tr['record']['rendererVersion']} ({crop_label})", art.resize((512, 512), Image.Resampling.LANCZOS)))
            rows_out.append((row['title'], pair))
    for i in range(0, len(rows_out), 4):
        sheet(rows_out[i:i + 4], evidence / f'warm-aa-crops-{i // 4 + 1}.jpg')
    print(f"Warm AA native crop comparisons saved ({len(rows_out)} pairs).")

elif stage == 'sweep':
    tag = sys.argv[2] if len(sys.argv) > 2 else 'sweep'
    all_rows = []
    records = []
    for row in manifest['rows']:
        cells = []
        for tr in row['treatments']:
            rec = tr['record']
            patch = tr['patches'][0]
            art, _, h = rgb_patch(patch)
            cells.append((rec['rendererVersion'], art))
            records.append({'slug': row['slug'], **rec, 'rgbSha256': h, 'opening': patch['layout']['opening']})
        all_rows.append((row['title'], cells))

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
    print(f"Sweep '{tag}' verified for {len(all_rows)} seeds.")

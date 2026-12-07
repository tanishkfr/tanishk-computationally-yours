"""Resolve 2x2 samples, verify hashes, compute radial ring metrics, and assemble colour + greyscale review sheets for Experiment 059."""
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
tag = sys.argv[2] if len(sys.argv) > 2 and not sys.argv[2].startswith('--') else stage
extra_args = dict(a.lstrip('-').split('=', 1) for a in sys.argv[2:] if a.startswith('--') and '=' in a)

work_dir = f'studies-{tag}' if stage == 'studies' else stage
work = ROOT / 'work' / work_dir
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


def to_rec709_gray(im):
    arr = np.asarray(im, dtype=np.float32)
    luma = 0.2126 * arr[..., 0] + 0.7152 * arr[..., 1] + 0.0722 * arr[..., 2]
    g = np.clip(np.round(luma), 0, 255).astype(np.uint8)
    return Image.fromarray(np.stack([g, g, g], axis=-1))


def ring_metrics(rgb, patch):
    """Measure mean luminance, mean HSV saturation, and radial mark-scale frequency estimate
    in rings at 1.0-1.5r, 1.5-3r, 3-8r, and >8r, plus inner/outer ratios."""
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
        freq_proxy = float(np.sqrt(np.mean(gm ** 2)) / (2.0 * np.pi * max(std_l, 1e-3)))
        out[name] = {
            'meanLuma': round(float(np.mean(lm)), 4),
            'meanSat': round(float(np.mean(sm)), 4),
            'gradPerMm': round(float(np.mean(gm)), 4),
            'freqCyclesPerMm': round(freq_proxy, 4),
        }
    if out.get('1.0-1.5r') and out.get('>8r'):
        out['lumaRatio'] = round(out['1.0-1.5r']['meanLuma'] / max(out['>8r']['meanLuma'], 1e-6), 3)
        out['freqRatio'] = round(out['1.0-1.5r']['freqCyclesPerMm'] / max(out['>8r']['freqCyclesPerMm'], 1e-6), 3)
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
    whole_rows = {}
    for row in manifest['rows']:
        patch_hashes = {}
        patch_imgs = {}
        for patch in row['patches']:
            art, _, h = rgb_patch(patch)
            patch_hashes[patch['label']] = h
            patch_imgs[patch['label']] = art

        matched_tile0 = None
        matched_horizon = None
        if row['expectedProofTile']:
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
            matched_tile0 = True
            matched_horizon = True

        matched_combined = None
        if row['expectedCombined']:
            for exp in row['expectedCombined']:
                assert patch_hashes[exp['label']] == exp['rgbSha256'], (
                    f"Combined {exp['label']} mismatch for {row['slug']} {row['record']['rendererVersion']}"
                )
            matched_combined = True

        checks.append({
            'slug': row['slug'],
            'title': row['title'],
            'rendererVersion': row['record']['rendererVersion'],
            'artworkId': row['record']['artworkId'],
            'gpu': row['patches'][0]['layout']['gpu'],
            'opening': row['patches'][0]['layout']['opening'],
            'patches': patch_hashes,
            'matchedArchivedProofTile0': matched_tile0,
            'matchedArchivedProofHorizon': matched_horizon,
            'matchedArchivedCombined': matched_combined,
        })
        whole_rows.setdefault(row['title'], []).append((
            row['record']['rendererVersion'],
            patch_imgs['whole'].resize((212, 300), Image.Resampling.LANCZOS),
        ))

    sheet(list(whole_rows.items()), evidence / 'baseline-gallery-300px.jpg')
    gray_rows = [(t, [(n, to_rec709_gray(im)) for n, im in cells]) for t, cells in whole_rows.items()]
    sheet(gray_rows, evidence / 'baseline-gallery-300px-gray.jpg')
    (evidence / 'baseline.json').write_text(
        json.dumps({'chromium': manifest['chromium'], 'checks': checks}, indent=2) + '\n',
        encoding='utf-8',
    )
    n_proof = sum(1 for c in checks if c['matchedArchivedProofTile0'])
    n_comb = sum(1 for c in checks if c['matchedArchivedCombined'])
    print(f"Baseline verified: {len(checks)} targets ({n_proof} proof tile-0+horizon exact, {n_comb} combined-record exact).")

elif stage == 'studies':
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

    gallery_rows = [
        (title, [(v, im.resize((212, 300), Image.Resampling.LANCZOS)) for v, im in cells])
        for title, cells in all_rows['whole']
    ]
    sheet(gallery_rows, evidence / f'{tag}-gallery-300px.jpg')
    gallery_gray = [
        (title, [(v, to_rec709_gray(im)) for v, im in cells])
        for title, cells in gallery_rows
    ]
    sheet(gallery_gray, evidence / f'{tag}-gallery-300px-gray.jpg')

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
    print(f"Studies '{tag}' assembled ({len(manifest['rows'])} works):")
    print(f"{'Seed':<9} {'Version':<26} {'L(in)':>6} {'L(out)':>6} {'L_rat':>6} {'S(in)':>6} {'S(out)':>6} {'F(in)':>6} {'F(out)':>6} {'F_rat':>6}")
    for sm in metrics_out:
        for ver, m in sm['versions'].items():
            r_in, r_out = m['1.0-1.5r'], m['>8r']
            print(
                f"{sm['title']:<9} {ver:<26} "
                f"{r_in['meanLuma']:>6.3f} {r_out['meanLuma']:>6.3f} {m['lumaRatio']:>6.3f} "
                f"{r_in['meanSat']:>6.3f} {r_out['meanSat']:>6.3f} "
                f"{r_in['freqCyclesPerMm']:>6.3f} {r_out['freqCyclesPerMm']:>6.3f} {m['freqRatio']:>6.2f}"
            )

elif stage == 'scan':
    items = []
    records = []
    for row in manifest['rows']:
        tr = row['treatments'][0]
        rec = tr['record']
        patch = tr['patches'][0]
        art, rgb, h = rgb_patch(patch)
        m = ring_metrics(rgb, patch)
        items.append((row['slug'], row['title'], art, m, rec, patch['layout']))
        records.append({
            'slug': row['slug'], **rec, 'rgbSha256': h,
            'opening': patch['layout']['opening'],
            'harmony': patch['layout']['harmony'],
            'metrics': m,
        })

    for chunk_idx in range(0, len(items), 20):
        chunk = items[chunk_idx:chunk_idx + 20]
        cw, ch = 150, 212
        gap, lh = 8, 20
        cols = 5
        rows_n = (len(chunk) + cols - 1) // cols
        canvas = Image.new('RGB', (gap + cols * (cw + gap), gap + rows_n * (ch + lh + gap)), '#191815')
        draw = ImageDraw.Draw(canvas)
        for i, (_, title, im, m, _, _) in enumerate(chunk):
            r, c = i // cols, i % cols
            x, y = gap + c * (cw + gap), gap + r * (ch + lh + gap)
            draw.text((x, y), f"{title} L={m['lumaRatio']:.2f}", fill='white')
            canvas.paste(im.resize((cw, ch), Image.Resampling.LANCZOS), (x, y + lh))
        s0 = chunk[0][0].split('-')[1]
        s1 = chunk[-1][0].split('-')[1]
        canvas.save(evidence / f'scan-{s0}-{s1}.jpg', quality=94)

    if 'top8' in extra_args:
        top8_slugs = extra_args['top8'].split(',')
        by_slug = {it[0]: it for it in items}
        cw, ch = 212, 300
        gap = 12
        cols, rows_n = 4, 2
        unlabelled = Image.new('RGB', (gap + cols * (cw + gap), gap + rows_n * (ch + gap)), '#191815')
        labelled = Image.new('RGB', (gap + cols * (cw + gap), gap + rows_n * (ch + 24 + gap)), '#191815')
        draw = ImageDraw.Draw(labelled)
        key = []
        for idx, slug in enumerate(top8_slugs):
            _, title, im, m, rec, layout = by_slug[slug]
            r, c = idx // cols, idx % cols
            resized = im.resize((cw, ch), Image.Resampling.LANCZOS)
            unlabelled.paste(resized, (gap + c * (cw + gap), gap + r * (ch + gap)))
            lx, ly = gap + c * (cw + gap), gap + r * (ch + 24 + gap)
            slot = f"{chr(65 + r)}{c + 1}"
            draw.text((lx, ly), f"{slot} · {title}", fill='white')
            labelled.paste(resized, (lx, ly + 24))
            key.append({
                'slot': slot, 'slug': slug, 'title': title,
                'harmony': layout['harmony'], 'composition': layout['composition'],
                'lumaRatio': m['lumaRatio'], 'freqRatio': m['freqRatio'],
            })
        unlabelled.save(evidence / 'scan-top8-unlabelled.jpg', quality=95, subsampling=0)
        labelled.save(evidence / 'scan-top8-labelled.jpg', quality=95, subsampling=0)
        (evidence / 'scan-top8-key.json').write_text(json.dumps(key, indent=2) + '\n', encoding='utf-8')
        print(f"Saved unlabelled top-8 contact sheet + separate key ({len(key)} seeds).")

    (evidence / 'scan-181-240-records.json').write_text(
        json.dumps({'chromium': manifest['chromium'], 'records': records}, indent=2) + '\n',
        encoding='utf-8',
    )
    print(f"Scan assembled for {len(items)} seeds.")

elif stage == 'sweep':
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

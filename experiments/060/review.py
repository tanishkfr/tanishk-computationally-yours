"""Resolve 2x2 samples, verify hashes, compute radial ring / warm-hue / outer-tooth / print-safe metrics,
and assemble colour + greyscale + 1:1 defect review sheets for Experiment 060."""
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

work_dir = f'{stage}-{tag}' if stage in ('studies', 'defects') else stage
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


def local_std9(luma):
    k = 9
    p = k // 2
    pad = np.pad(luma, ((p, p), (p, p)), mode='reflect')
    cs = np.pad(pad, ((1, 0), (1, 0))).cumsum(0).cumsum(1)
    cs2 = np.pad(pad * pad, ((1, 0), (1, 0))).cumsum(0).cumsum(1)
    s = cs[k:, k:] - cs[:-k, k:] - cs[k:, :-k] + cs[:-k, :-k]
    s2 = cs2[k:, k:] - cs2[:-k, k:] - cs2[k:, :-k] + cs2[:-k, :-k]
    n = k * k
    return np.sqrt(np.maximum(0.0, s2 / n - (s / n) ** 2))


def rgb_to_hue_deg(arr):
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    cmax = arr.max(axis=-1)
    cmin = arr.min(axis=-1)
    delta = cmax - cmin
    hue = np.zeros_like(cmax)
    mask = delta > 1e-5
    rm = mask & (cmax == r)
    gm = mask & (cmax == g) & ~rm
    bm = mask & ~rm & ~gm
    hue[rm] = (60.0 * ((g[rm] - b[rm]) / delta[rm])) % 360.0
    hue[gm] = (60.0 * ((b[gm] - r[gm]) / delta[gm]) + 120.0) % 360.0
    hue[bm] = (60.0 * ((r[bm] - g[bm]) / delta[bm]) + 240.0) % 360.0
    return hue, delta


def ring_metrics(rgb, patch):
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

    # Defect 1 hue check: warm pixels (hue 0-90 deg, chroma > 0.02) in rings 1.0-3.0r
    hue, chroma = rgb_to_hue_deg(arr)
    warm_mask = (r_ratio >= 1.02) & (r_ratio < 3.0) & (hue >= 0.0) & (hue <= 90.0) & (chroma > 0.02)
    if warm_mask.any():
        out['warm1_3r'] = {
            'count': int(warm_mask.sum()),
            'meanHueDeg': round(float(np.mean(hue[warm_mask])), 2),
            'meanChroma': round(float(np.mean(chroma[warm_mask])), 4),
            'meanLuma': round(float(np.mean(luma[warm_mask])), 4),
        }
    else:
        out['warm1_3r'] = None

    # Print-safe check: min and p5 luma (0-255 scale and 0-1 scale) of non-void pixels in 1.0-2.0r
    ps_mask = (r_ratio >= 1.02) & (r_ratio < 2.0) & (rgb.max(axis=-1) > 0)
    if ps_mask.any():
        lm_ps = luma[ps_mask]
        out['inner1_2r'] = {
            'minLuma255': round(float(np.min(lm_ps) * 255.0), 2),
            'p5Luma255': round(float(np.percentile(lm_ps, 5) * 255.0), 2),
            'meanLuma255': round(float(np.mean(lm_ps) * 255.0), 2),
        }
    else:
        out['inner1_2r'] = None

    # Outer tooth on portrait (>8r)
    ls9 = local_std9(luma)
    outer_mask = r_ratio >= 8.0
    if outer_mask.any():
        out['outerToothPortraitStd9'] = round(float(np.mean(ls9[outer_mask])), 5)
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
            'matchedArchivedProofTile0': True,
            'matchedArchivedProofHorizon': True,
            'matchedArchivedCombined': matched_combined,
        })
        whole_rows.setdefault(row['title'], []).append((
            row['record']['rendererVersion'],
            patch_imgs['whole'].resize((212, 300), Image.Resampling.LANCZOS),
        ))

    sheet(list(whole_rows.items()), evidence / 'baseline-gallery-300px.jpg')
    (evidence / 'baseline.json').write_text(
        json.dumps({'chromium': manifest['chromium'], 'checks': checks}, indent=2) + '\n',
        encoding='utf-8',
    )
    print(f"Baseline verified: {len(checks)}/4 targets matched archived 059 proof tile-0 + horizon + combined6 byte for byte.")

elif stage == 'defects':
    # Save individual 1:1 side-by-side comparison PNGs (lossless!) for each defect crop
    out_dir = evidence / f'defects-{tag}'
    out_dir.mkdir(parents=True, exist_ok=True)
    tooth_metrics = {}
    for row in manifest['rows']:
        cells = []
        for tr in row['treatments']:
            ver = tr['record']['rendererVersion']
            patch = tr['patches'][0]
            art, rgb, _ = rgb_patch(patch)
            cells.append((ver, art))
            if row['boxLabel'] == 'd3_outer':
                arr = rgb.astype(np.float32) / 255.0
                luma = 0.2126 * arr[..., 0] + 0.7152 * arr[..., 1] + 0.0722 * arr[..., 2]
                ls9 = local_std9(luma)
                tooth_metrics.setdefault(row['slug'], {})[ver] = round(float(ls9.mean()), 5)
        cw, ch = cells[0][1].size
        gap, lh = 8, 22
        canvas = Image.new('RGB', (gap + len(cells) * (cw + gap), gap + ch + lh + gap), '#191815')
        draw = ImageDraw.Draw(canvas)
        for i, (ver, im) in enumerate(cells):
            x = gap + i * (cw + gap)
            draw.text((x, gap), f"{row['title']} · {ver}", fill='white')
            canvas.paste(im, (x, gap + lh))
        fname = f"{row['slug']}_{row['boxLabel']}.png"
        canvas.save(out_dir / fname)
    if tooth_metrics:
        print('Native 1:1 outer tooth (9px local luma std):')
        for slug, vers in tooth_metrics.items():
            print(' ', slug, vers)
        (out_dir / 'tooth-metrics.json').write_text(json.dumps(tooth_metrics, indent=2) + '\n', encoding='utf-8')
    print(f"Saved {len(manifest['rows'])} lossless 1:1 defect comparisons to {out_dir}")

elif stage == 'studies':
    all_rows = {}
    records = []
    metrics_out = []
    for row in manifest['rows']:
        resolved = {}
        seed_metrics = {'slug': row['slug'], 'title': row['title'], 'versions': {}}
        for tr in row['treatments']:
            rec = tr['record']
            ver = rec['rendererVersion']
            tp = []
            for patch in tr['patches']:
                art, rgb, h = rgb_patch(patch)
                tp.append({'label': patch['label'], 'layout': patch['layout'], 'rgbSha256': h})
                resolved.setdefault(patch['label'], []).append((ver, art))
                if patch['label'] == 'whole':
                    seed_metrics['versions'][ver] = ring_metrics(rgb, patch)
                elif patch['label'] == 'd3_outer':
                    arr = rgb.astype(np.float32) / 255.0
                    luma = 0.2126 * arr[..., 0] + 0.7152 * arr[..., 1] + 0.0722 * arr[..., 2]
                    seed_metrics['versions'][ver]['outerToothA2Std9'] = round(float(local_std9(luma).mean()), 5)
            records.append({'slug': row['slug'], **rec, 'patches': tp})
        metrics_out.append(seed_metrics)
        for label, images in resolved.items():
            all_rows.setdefault(label, []).append((row['title'], images))

    for label, rows in all_rows.items():
        if label in ('whole', 'horizon'):
            for i in range(0, len(rows), 2):
                sheet(rows[i:i + 2], evidence / f'{tag}-{label}-{i // 2 + 1}.jpg')
        else:
            # Save lossless 1:1 PNGs for defect crops
            d_dir = evidence / f'{tag}-crops'
            d_dir.mkdir(parents=True, exist_ok=True)
            for title, images in rows:
                slug = title.lower().replace(' ', '-')
                cw, ch = images[0][1].size
                gap, lh = 8, 22
                canvas = Image.new('RGB', (gap + len(images) * (cw + gap), gap + ch + lh + gap), '#191815')
                draw = ImageDraw.Draw(canvas)
                for i, (ver, im) in enumerate(images):
                    x = gap + i * (cw + gap)
                    draw.text((x, gap), f"{title} · {label} · {ver}", fill='white')
                    canvas.paste(im, (x, gap + lh))
                canvas.save(d_dir / f'{slug}_{label}.png')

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

    (evidence / f'{tag}-records.json').write_text(
        json.dumps({'chromium': manifest['chromium'], 'records': records}, indent=2) + '\n',
        encoding='utf-8',
    )
    (evidence / f'{tag}-metrics.json').write_text(
        json.dumps({'chromium': manifest['chromium'], 'metrics': metrics_out}, indent=2) + '\n',
        encoding='utf-8',
    )
    print(f"Studies '{tag}' assembled ({len(manifest['rows'])} works):")
    print(f"{'Seed':<9} {'Version':<31} {'L_rat':>5} {'F_rat':>5} {'L(out)':>6} {'WarmH':>6} {'WarmC':>6} {'Std9A2':>7} {'Min255':>6} {'P5_255':>6}")
    for sm in metrics_out:
        for ver, m in sm['versions'].items():
            w = m.get('warm1_3r') or {}
            ps = m.get('inner1_2r') or {}
            print(
                f"{sm['title']:<9} {ver:<31} "
                f"{m['lumaRatio']:>5.3f} {m['freqRatio']:>5.2f} {m['>8r']['meanLuma']:>6.3f} "
                f"{w.get('meanHueDeg', 0):>6.1f} {w.get('meanChroma', 0):>6.3f} "
                f"{m.get('outerToothA2Std9', 0):>7.5f} "
                f"{ps.get('minLuma255', 0):>6.1f} {ps.get('p5Luma255', 0):>6.1f}"
            )

elif stage == 'sweep':
    all_rows = []
    records = []
    diffs = []
    for row in manifest['rows']:
        cells = []
        rgbs = []
        for tr in row['treatments']:
            rec = tr['record']
            patch = tr['patches'][0]
            art, rgb, h = rgb_patch(patch)
            cells.append((rec['rendererVersion'], art))
            rgbs.append(rgb)
            records.append({'slug': row['slug'], **rec, 'rgbSha256': h, 'opening': patch['layout']['opening']})
        all_rows.append((row['title'], cells))
        if len(rgbs) == 2:
            a = rgbs[0].astype(np.float32)
            b = rgbs[1].astype(np.float32)
            luma_a = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
            luma_b = 0.2126 * b[..., 0] + 0.7152 * b[..., 1] + 0.0722 * b[..., 2]
            diffs.append({
                'slug': row['slug'],
                'title': row['title'],
                'meanAbsRgb': round(float(np.mean(np.abs(a - b))), 2),
                'meanAbsLuma': round(float(np.mean(np.abs(luma_a - luma_b))), 2),
                'p95AbsLuma': round(float(np.percentile(np.abs(luma_a - luma_b), 95)), 2),
            })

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

    diffs.sort(key=lambda d: d['meanAbsRgb'], reverse=True)
    (evidence / f'{tag}-records.json').write_text(
        json.dumps({'chromium': manifest['chromium'], 'records': records, 'diffs': diffs}, indent=2) + '\n',
        encoding='utf-8',
    )
    print(f"Sweep '{tag}' verified for {len(all_rows)} seeds. Top 10 gallery RGB diffs:")
    for d in diffs[:10]:
        print(f"  {d['title']:<9} meanAbsRGB={d['meanAbsRgb']:5.2f} meanAbsLuma={d['meanAbsLuma']:5.2f} p95Luma={d['p95AbsLuma']:5.2f}")

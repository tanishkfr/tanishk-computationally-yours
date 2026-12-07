"""Assemble 059 candidate A2 rasters (4961x7016, 300 PPI, opaque RGB, sRGB ICC)
and verify 15-tile coverage, 22 independent seam patches, and native horizon interior."""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent / '055'))
from print_proofs import resolve
from review import digest

evidence = ROOT / 'evidence'
output = evidence / 'proofs'
output.mkdir(parents=True, exist_ok=True)
work = ROOT / 'work' / 'proof'
captures = json.loads((work / 'captures.json').read_text(encoding='utf-8'))

archive055 = ROOT.parent / '055/evidence/final'
masters055 = json.loads((archive055 / 'print-exports.json').read_text(encoding='utf-8'))['masters']
with Image.open(archive055 / masters055[0]['file']) as ref_im:
    SRGB_PROFILE = ref_im.info['icc_profile']
assert digest(SRGB_PROFILE) == masters055[0]['iccSha256']

WIDTH, HEIGHT = 4961, 7016


def bounds(patch):
    x, y = patch['x'], patch['y']
    return np.s_[y:y + patch['height'], x:x + patch['width']]


proofs = []
thumbs = []
horizons = []

for row in captures['rows']:
    record = row['record']
    version = record['rendererVersion']
    is_compact = version == '059-pull-17.94-v1'
    expected_opening = [17.94, 1.06] if is_compact else [22.4, 1.06]
    tag = '-r17.94' if is_compact else '-r22.4'
    display_title = f"{row['title']} (r=17.94)" if is_compact else f"{row['title']} (default r=22.4)"

    assert len(row['tiles']) == 15, f"{row['slug']}: expected 15 tiles, got {len(row['tiles'])}"
    assert len(row['checks']) == 23, f"{row['slug']}: expected 23 checks, got {len(row['checks'])}"

    raster = np.empty((HEIGHT, WIDTH, 3), dtype=np.uint8)
    covered = np.zeros((HEIGHT, WIDTH), dtype=bool)
    tiles = []
    for tile in row['tiles']:
        assert tile['size'] == [WIDTH, HEIGHT]
        assert tile['layout']['opening'] == expected_opening, (
            f"{row['slug']} {version}: expected opening {expected_opening}, got {tile['layout']['opening']}"
        )
        _, art = resolve(tile, tile['layout'])
        area = bounds(tile)
        assert not covered[area].any(), f"Tile overlap: {row['slug']} {tile['label']}"
        raster[area] = art
        covered[area] = True
        tiles.append({
            'box': [tile[k] for k in ('x', 'y', 'width', 'height')],
            'sampleSha256': [f['sha256'] for f in tile['frames']],
            'pixelSha256': digest(art.tobytes()),
        })
    assert covered.all(), f"Incomplete tile coverage for {row['slug']}"

    verification = []
    for patch in row['checks']:
        _, art = resolve(patch, patch['layout'])
        assert np.array_equal(art, raster[bounds(patch)]), f"Patch mismatch: {row['slug']} {patch['label']}"
        pixel_hash = digest(art.tobytes())
        if patch['label'] == 'horizon':
            h_path = output / f"{row['slug']}{tag}-native-horizon.png"
            Image.fromarray(art).save(h_path)
            horizons.append((display_title, Image.fromarray(art)))
            x, y = patch['x'], patch['y']
            cx, cy = patch['layout']['centre']
            radius, aspect = patch['layout']['opening']
            dx = ((x + np.arange(patch['width']) + 0.5) * 420 / WIDTH - cx) / aspect
            dy = ((y + np.arange(patch['height']) + 0.5) * 594 / HEIGHT - cy) * aspect
            inside = np.hypot(dx[None, :], dy[:, None]) < radius - 1.5 * np.hypot(420 / WIDTH, 594 / HEIGHT)
            assert not art[inside].any(), f"Non-black void interior in {row['slug']} ({version})"
        verification.append({'label': patch['label'], 'pixelSha256': pixel_hash})

    name = f"O_{record['artworkId'][:12]}_seed-{record['config']['seed']}{tag}_t-0.52_{WIDTH}x{HEIGHT}.png"
    path = output / name
    im_full = Image.fromarray(raster)
    im_full.save(path, dpi=(300, 300), icc_profile=SRGB_PROFILE)

    with Image.open(path) as saved:
        assert saved.mode == 'RGB' and saved.size == (WIDTH, HEIGHT)
        assert saved.info['icc_profile'] == SRGB_PROFILE
        assert all(abs(p - 300) < 0.01 for p in saved.info['dpi'])
        assert np.array_equal(np.asarray(saved), raster)

    thumbs.append((display_title, im_full.resize((420, 594), Image.Resampling.LANCZOS)))
    proofs.append({
        'slug': row['slug'],
        'title': row['title'],
        'variant': 'compact-17.94mm' if is_compact else 'default-22.4mm',
        'file': name,
        'size': [WIDTH, HEIGHT],
        'mode': 'RGB',
        'ppi': 300,
        'sha256': digest(path.read_bytes()),
        'pixelSha256': digest(raster.tobytes()),
        'iccSha256': digest(SRGB_PROFILE),
        'opening': row['tiles'][0]['layout']['opening'],
        'centre': row['tiles'][0]['layout']['centre'],
        'gpu': row['tiles'][0]['layout']['gpu'],
        'harmony': row['tiles'][0]['layout']['harmony'],
        'composition': row['tiles'][0]['layout']['composition'],
        'completeTileCoverage': True,
        'tiles': tiles,
        'independentPatches': verification,
        **record,
    })
    print(f"A2 proof verified · {display_title} ({version}) · 15 tiles · 23 exact patches · {name}")

cols = 3 if len(thumbs) <= 6 else 4
for label, items, fname in [('thumbs', thumbs, 'proofs-overview.jpg'), ('horizons', horizons, 'proofs-horizons.jpg')]:
    cw, ch = items[0][1].size
    rows_n = (len(items) + cols - 1) // cols
    gap, lh = 10, 24
    canvas = Image.new('RGB', (gap + cols * (cw + gap), gap + rows_n * (ch + lh + gap)), '#191815')
    draw = ImageDraw.Draw(canvas)
    for idx, (title, art) in enumerate(items):
        r, c = idx // cols, idx % cols
        x, y = gap + c * (cw + gap), gap + r * (ch + lh + gap)
        draw.text((x, y), title, fill='white')
        canvas.paste(art, (x, y + lh))
    canvas.save(output / fname, quality=95, subsampling=0)

(output / 'manifest.json').write_text(
    json.dumps({'chromium': captures['chromium'], 'proofs': proofs}, indent=2) + '\n',
    encoding='utf-8',
)
print(f"Saved {len(proofs)} verified A2 proofs and manifest to {output}")

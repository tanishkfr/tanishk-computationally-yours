"""Assemble 060 candidate A2 rasters (4961x7016, 300 PPI, opaque RGB, sRGB ICC),
verify 15-tile coverage, 22 independent seam patches, and native horizon interior,
and export 1800x1200 native horizon test strips + side-by-side print-safe strip sheets."""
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
strips_dir = evidence / 'strips'
output.mkdir(parents=True, exist_ok=True)
strips_dir.mkdir(parents=True, exist_ok=True)
work = ROOT / 'work' / 'proof'
captures = json.loads((work / 'captures.json').read_text(encoding='utf-8'))

archive055 = ROOT.parent / '055/evidence/final'
masters055 = json.loads((archive055 / 'print-exports.json').read_text(encoding='utf-8'))['masters']
with Image.open(archive055 / masters055[0]['file']) as ref_im:
    SRGB_PROFILE = ref_im.info['icc_profile']
assert digest(SRGB_PROFILE) == masters055[0]['iccSha256']

WIDTH, HEIGHT = 4961, 7016
STRIP_W, STRIP_H = 1800, 1200
VOID_CX_PX = round(0.5 * WIDTH)   # 2481
VOID_CY_PX = round(0.56 * HEIGHT) # 3929
STRIP_X0 = VOID_CX_PX - STRIP_W // 2
STRIP_Y0 = VOID_CY_PX - STRIP_H // 2


def bounds(patch):
    x, y = patch['x'], patch['y']
    return np.s_[y:y + patch['height'], x:x + patch['width']]


def verify_png_spec(path, expected_size, expected_arr=None):
    with Image.open(path) as saved:
        assert saved.mode == 'RGB', f"{path.name}: expected RGB, got {saved.mode}"
        assert saved.size == expected_size, f"{path.name}: expected {expected_size}, got {saved.size}"
        assert saved.info.get('icc_profile') == SRGB_PROFILE, f"{path.name}: sRGB ICC mismatch"
        dpi = saved.info.get('dpi', (0, 0))
        assert all(abs(p - 300) < 0.01 for p in dpi), f"{path.name}: expected 300 PPI, got {dpi}"
        if expected_arr is not None:
            assert np.array_equal(np.asarray(saved), expected_arr), f"{path.name}: pixel mismatch"


proofs = []
strips = []
thumbs = []
horizons = []
strip_by_seed = {}

for row in captures['rows']:
    record = row['record']
    version = record['rendererVersion']
    is_printsafe = version == '060-surface-finish-printsafe-v1'
    expected_opening = [22.4, 1.06]
    vtag = 'printsafe' if is_printsafe else 'default'
    display_title = f"{row['title']} ({'print-safe' if is_printsafe else 'default'})"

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
            h_path = output / f"{row['slug']}-{vtag}-native-horizon.png"
            Image.fromarray(art).save(h_path, dpi=(300, 300), icc_profile=SRGB_PROFILE)
            horizons.append((display_title, Image.fromarray(art)))
            x, y = patch['x'], patch['y']
            cx, cy = patch['layout']['centre']
            radius, aspect = patch['layout']['opening']
            dx = ((x + np.arange(patch['width']) + 0.5) * 420 / WIDTH - cx) / aspect
            dy = ((y + np.arange(patch['height']) + 0.5) * 594 / HEIGHT - cy) * aspect
            inside = np.hypot(dx[None, :], dy[:, None]) < radius - 1.5 * np.hypot(420 / WIDTH, 594 / HEIGHT)
            assert not art[inside].any(), f"Non-black void interior in {row['slug']} ({version})"
        verification.append({'label': patch['label'], 'pixelSha256': pixel_hash})

    name = f"O_{record['artworkId'][:12]}_seed-{record['config']['seed']}-{vtag}_t-0.52_{WIDTH}x{HEIGHT}.png"
    path = output / name
    im_full = Image.fromarray(raster)
    im_full.save(path, dpi=(300, 300), icc_profile=SRGB_PROFILE)
    verify_png_spec(path, (WIDTH, HEIGHT), raster)

    # Export 1800x1200 native horizon test strip centred on void at 300 PPI with sRGB embedded
    strip_arr = np.ascontiguousarray(raster[STRIP_Y0:STRIP_Y0 + STRIP_H, STRIP_X0:STRIP_X0 + STRIP_W])
    strip_im = Image.fromarray(strip_arr)
    strip_name = f"O_{record['artworkId'][:12]}_seed-{record['config']['seed']}-{vtag}_horizon-strip_{STRIP_W}x{STRIP_H}.png"
    strip_path = strips_dir / strip_name
    strip_im.save(strip_path, dpi=(300, 300), icc_profile=SRGB_PROFILE)
    verify_png_spec(strip_path, (STRIP_W, STRIP_H), strip_arr)
    strip_by_seed.setdefault(row['slug'], {})[vtag] = (record, strip_im, strip_name)

    strips.append({
        'slug': row['slug'],
        'title': row['title'],
        'variant': vtag,
        'rendererVersion': version,
        'artworkId': record['artworkId'],
        'file': strip_name,
        'cropBox': [STRIP_X0, STRIP_Y0, STRIP_W, STRIP_H],
        'size': [STRIP_W, STRIP_H],
        'mode': 'RGB',
        'ppi': 300,
        'sha256': digest(strip_path.read_bytes()),
        'pixelSha256': digest(strip_arr.tobytes()),
        'iccSha256': digest(SRGB_PROFILE),
    })

    thumbs.append((display_title, im_full.resize((420, 594), Image.Resampling.LANCZOS)))
    proofs.append({
        'slug': row['slug'],
        'title': row['title'],
        'variant': vtag,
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
    print(f"A2 proof + 1800x1200 strip verified · {display_title} ({version}) · {name}")

# Export side-by-side comparison strip sheet for each seed with both default & print-safe variants
paired_sheets = []
for slug, variants in strip_by_seed.items():
    if 'default' in variants and 'printsafe' in variants:
        rec_d, im_d, _ = variants['default']
        rec_p, im_p, _ = variants['printsafe']
        margin = 48
        gutter = 48
        header_h = 84
        footer_h = 56
        sheet_w = margin * 2 + STRIP_W * 2 + gutter
        sheet_h = header_h + STRIP_H + footer_h
        canvas = Image.new('RGB', (sheet_w, sheet_h), '#ffffff')
        draw = ImageDraw.Draw(canvas)
        seed_num = rec_d['config']['seed']
        draw.text(
            (margin, 24),
            f"O · Seed {seed_num} · Native Horizon Test Strip (1800x1200 @ 300 PPI, sRGB) · Left: 060-surface-finish-v1 ({rec_d['artworkId'][:12]})",
            fill='#111111',
        )
        draw.text(
            (margin + STRIP_W + gutter, 24),
            f"Right: 060-surface-finish-printsafe-v1 ({rec_p['artworkId'][:12]})",
            fill='#111111',
        )
        canvas.paste(im_d, (margin, header_h))
        canvas.paste(im_p, (margin + STRIP_W + gutter, header_h))
        draw.text(
            (margin, header_h + STRIP_H + 16),
            f"Crop box: x={STRIP_X0}..{STRIP_X0 + STRIP_W}, y={STRIP_Y0}..{STRIP_Y0 + STRIP_H} (centred on void [0.5W, 0.56H], opening 22.4 mm, ratio 1.06, t=0.52)",
            fill='#333333',
        )
        sheet_name = f"O_seed-{seed_num}_horizon-strip-comparison_{sheet_w}x{sheet_h}.png"
        sheet_path = strips_dir / sheet_name
        canvas.save(sheet_path, dpi=(300, 300), icc_profile=SRGB_PROFILE)
        verify_png_spec(sheet_path, (sheet_w, sheet_h))
        paired_sheets.append({
            'slug': slug,
            'file': sheet_name,
            'size': [sheet_w, sheet_h],
            'mode': 'RGB',
            'ppi': 300,
            'sha256': digest(sheet_path.read_bytes()),
            'iccSha256': digest(SRGB_PROFILE),
            'leftVersion': rec_d['rendererVersion'],
            'rightVersion': rec_p['rendererVersion'],
        })
        print(f"Side-by-side test strip sheet verified · {sheet_name}")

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
    json.dumps({
        'chromium': captures['chromium'],
        'proofs': proofs,
        'strips': strips,
        'pairedStripSheets': paired_sheets,
    }, indent=2) + '\n',
    encoding='utf-8',
)
print(f"Saved {len(proofs)} verified A2 proofs, {len(strips)} strips, and {len(paired_sheets)} paired strip sheets.")

"""Assemble the 056 candidate A2 rasters and verify independently rendered patches."""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent / '055'))
from print_proofs import resolve
from review import digest

evidence = ROOT / 'evidence'
options = {
    'lighter': ('proof', 'followup', evidence / 'proofs', '056-radius-pigment-v1'),
    'darker': ('proof-darker', 'darker', evidence / 'proofs' / 'darker', '056-radius-pigment-darker-v1'),
}
tone = sys.argv[1] if len(sys.argv) > 1 else 'lighter'
if tone not in options:
    raise SystemExit('Use lighter or darker.')
stage, source, output, version = options[tone]
output.mkdir(parents=True, exist_ok=True)
work = ROOT / 'work'
captures = json.loads((work / stage / 'captures.json').read_text(encoding='utf-8'))
comparison = json.loads((evidence / f'{source}-records.json').read_text(encoding='utf-8'))
archive = ROOT.parent / '055/evidence/final'
masters = json.loads((archive / 'print-exports.json').read_text(encoding='utf-8'))['masters']
width, height = 4961, 7016
proofs = []

def bounds(patch):
    x, y = patch['x'], patch['y']
    return np.s_[y:y + patch['height'], x:x + patch['width']]

assert [row['record']['config']['seed'] for row in captures['rows']] == [122, 172]
for row in captures['rows']:
    assert row['record']['rendererVersion'] == version
    assert len(row['tiles']) == 15 and len(row['checks']) == 23
    raster = np.empty((height, width, 3), dtype=np.uint8)
    covered = np.zeros((height, width), dtype=bool)
    tiles = []
    for tile in row['tiles']:
        assert tile['size'] == [width, height]
        assert tile['layout']['opening'] == [17.94, 1.06]
        _, art = resolve(tile, tile['layout'])
        area = bounds(tile)
        assert not covered[area].any(), tile['label']
        raster[area] = art
        covered[area] = True
        tiles.append(dict(box=[tile[key] for key in ('x', 'y', 'width', 'height')],
                          sampleSha256=[frame['sha256'] for frame in tile['frames']],
                          pixelSha256=digest(art.tobytes())))
    assert covered.all()
    verification = []
    for patch in row['checks']:
        _, art = resolve(patch, patch['layout'])
        assert np.array_equal(art, raster[bounds(patch)]), (row['slug'], patch['label'])
        pixel_hash = digest(art.tobytes())
        if patch['label'] == 'horizon':
            record = next(item for item in comparison['records'] if item['artworkId'] == row['record']['artworkId'])
            assert pixel_hash == next(item['rgbSha256'] for item in record['patches'] if item['label'] == 'horizon')
            Image.fromarray(art).save(output / f"{row['slug']}-native-horizon.png")
            x, y = patch['x'], patch['y']
            cx, cy = patch['layout']['centre']
            radius, aspect = patch['layout']['opening']
            dx = ((x + np.arange(patch['width']) + 0.5) * 420 / width - cx) / aspect
            dy = ((y + np.arange(patch['height']) + 0.5) * 594 / height - cy) * aspect
            inside = np.hypot(dx[None, :], dy[:, None]) < radius - 1.5 * np.hypot(420 / width, 594 / height)
            assert not art[inside].any()
        verification.append(dict(label=patch['label'], pixelSha256=pixel_hash))
    master = next(item for item in masters if item['slug'] == row['slug'])
    with Image.open(archive / master['file']) as previous:
        profile = previous.info['icc_profile']
    assert digest(profile) == master['iccSha256']
    record = row['record']
    name = f"O_{record['artworkId'][:12]}_seed-{record['config']['seed']}_t-0.52_{width}x{height}.png"
    path = output / name
    Image.fromarray(raster).save(path, dpi=(300, 300), icc_profile=profile)
    with Image.open(path) as proof:
        assert proof.mode == 'RGB' and proof.size == (width, height)
        assert proof.info['icc_profile'] == profile
        assert all(abs(ppi - 300) < 0.01 for ppi in proof.info['dpi'])
        assert np.array_equal(np.asarray(proof), raster)
    proofs.append(dict(title=row['title'], file=name, size=[width, height], mode='RGB', ppi=300,
                       sha256=digest(path.read_bytes()), pixelSha256=digest(raster.tobytes()),
                       iccSha256=digest(profile), opening=row['tiles'][0]['layout']['opening'],
                       completeTileCoverage=True, tiles=tiles,
                       independentPatches=verification, **record))
    print(f"{row['title']} · {len(tiles)} tiles · {len(verification)} exact patch matches · {name}")
(output / 'manifest.json').write_text(json.dumps(dict(chromium=captures['chromium'], proofs=proofs),
                                                indent=2) + '\n', encoding='utf-8')

import hashlib
import os
import sys
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageChops, ImageCms

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent / '052'))
from proofs import assemble
from sheets import read, sheet, write

FINAL = ROOT / 'evidence' / 'final'
WORK = ROOT / 'work' / 'print'
A2 = (4961, 7016)
PPI = 300
PROFILE_SOURCE = ROOT.parent / '052' / 'evidence' / 'final' / 'a2' / 'O_a42d930f7879_seed-19_t-0.52_4961x7016.png'


def digest(data):
    return hashlib.sha256(data).hexdigest()


def verify_horizon(entry, art, centre):
    horizon = entry['exportData']['horizon']
    path = Path(horizon['file'])
    assert digest(path.read_bytes()) == horizon['expectedSha256'] == horizon['replaySha256']
    with Image.open(path) as patch:
        extent = ImageChops.difference(art.crop(horizon['box']), patch.convert('RGB')).getextrema()
    difference = max(channel[1] for channel in extent)
    assert difference <= 1, (entry['slug'], 'horizon', difference)

    for dx, dy in [(0, 0), (-0.02, 0), (0.02, 0), (0, -0.02), (0, 0.02)]:
        point = (centre[0] + round(dx * A2[0]), centre[1] + round(dy * A2[1]))
        assert art.getpixel(point) == (0, 0, 0)
    return difference


def verify_package(entry, art, profile):
    name = f"O_{entry['artworkId'][:12]}_seed-{entry['seed']}_t-0.52_4961x7016.png"
    temp = WORK / name
    art.save(temp, format='PNG', dpi=(PPI, PPI), icc_profile=profile, compress_level=7)
    with Image.open(temp) as proof:
        proof.verify()
    with Image.open(temp) as proof:
        dpi = proof.info['dpi']
        assert proof.mode == 'RGB' and proof.size == A2 and 'transparency' not in proof.info
        assert all(abs(measured - PPI) < 0.01 for measured in dpi)
        assert proof.info['icc_profile'] == profile
        assert ImageChops.difference(proof, art).getbbox() is None
    size_bytes = temp.stat().st_size
    assert size_bytes <= 50_000_000, f'{name} exceeds the project’s 50 MB Git limit.'
    sha256 = digest(temp.read_bytes())
    path = FINAL / 'a2' / name
    if path.exists():
        assert digest(path.read_bytes()) == sha256, f'{name} changed when encoded again.'
    os.replace(temp, path)
    return {
        'file': f'a2/{name}', 'size': A2, 'ppi': PPI, 'decodedPpi': dpi, 'colourMode': 'RGB',
        'profile': 'sRGB ICC', 'iccSha256': digest(profile), 'opaque': True, 'bytes': size_bytes,
        'sha256': sha256, 'pixelSha256': digest(art.tobytes()),
    }


def verify_tiles(entry, repeat):
    assert entry['artworkId'] == repeat['artworkId']
    assert entry['preview'] == repeat['preview']
    tiles = entry['exportData']['tiles']
    for tile, replay in zip(tiles, repeat['exportData']['tiles'], strict=True):
        for key in ('x', 'y', 'width', 'height', 'sha256'):
            assert tile[key] == replay[key], (entry['slug'], key)
        for captured in (tile, replay):
            assert digest(Path(captured['file']).read_bytes()) == captured['sha256']
    return len(tiles)


def main():
    entries = read(WORK / 'tiles.json')
    repeats = read(WORK.parent / 'print-replay' / 'tiles.json')
    selection = read(ROOT / 'print-selection.json')
    assert [entry['slug'] for entry in entries] == selection
    with Image.open(PROFILE_SOURCE) as archived:
        profile = archived.info['icc_profile']
    assert 'srgb' in ImageCms.getProfileDescription(BytesIO(profile)).lower()
    (FINAL / 'a2').mkdir(parents=True, exist_ok=True)
    (WORK / 'previews').mkdir(exist_ok=True)

    manifest = []
    gallery = []
    for entry, repeat in zip(entries, repeats, strict=True):
        export = entry['exportData']
        assert export['opening'] == [15.6, 1.06]
        assert entry['preview']['expectedSha256'] == entry['preview']['replaySha256']
        replayed_tiles = verify_tiles(entry, repeat)
        art, centre, seam_delta = assemble(entry)
        horizon_delta = verify_horizon(entry, art, centre)
        file = verify_package(entry, art, profile)
        details = {key: entry[key] for key in (
            'slug', 'title', 'seed', 'time', 'rendererVersion', 'artworkId', 'record', 'tileSize', 'preview'
        )}
        details.update(file, centre=centre, opening=export['opening'], chromium=export['chromium'], gpu=export['gpu'],
                       tileJoinMaxChannelDifference=seam_delta, horizonMaxChannelDifference=horizon_delta,
                       nativeHorizonSha256=export['horizon']['replaySha256'], identicalReplayTiles=replayed_tiles)
        manifest.append(details)
        preview_path = WORK / 'previews' / f"{entry['slug']}.jpg"
        art.resize((540, 764), Image.Resampling.LANCZOS).save(preview_path, quality=97, subsampling=0)
        gallery.append({'file': str(preview_path), 'label': entry['title']})
        print(f"{entry['title']} · {file['bytes'] / 1e6:.1f} MB · {replayed_tiles} matching tiles · join and horizon deltas {seam_delta}/{horizon_delta}",
              flush=True)

    sheet(FINAL / 'masters.jpg', [{'title': 'Infinite Descent', 'cells': gallery}],
          'O · Experiment 053 | A2 masters', (260, 368))
    write(FINAL / 'print-exports.json', {
        'profileSource': PROFILE_SOURCE.relative_to(ROOT.parent.parent).as_posix(),
        'masters': manifest,
    })


if __name__ == '__main__':
    main()

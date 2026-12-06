"""Check the 60-seed sweep and package the independently replayed A2 renders."""
import sys
from io import BytesIO

import numpy as np
from PIL import Image, ImageCms, ImageDraw, ImageFont
from PIL import __version__ as pillow_version

from review import ARCHIVE, EVIDENCE, WORK, combine, digest, metrics, read, rgb, rim_weight, single, soften, write

VERSION = '055-a2-v1'
A2 = [4961, 7016]
PPI = 300
FINAL = EVIDENCE / 'final'
OFFSETS = [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]


def check_record(record):
    assert record['rendererVersion'] == VERSION
    assert record['source']['rendererVersion'] == '053-round3-v1'
    assert record['config']['time'] == 0.52 and record['config']['study'] == 'C'
    assert record['production'] == {
        'size': A2, 'ppi': PPI, 'offsets': OFFSETS, 'averaging': 'srgb-linear-light', 'silhouetteHold': [0.78, 0.72],
    }


def resolve(patch, layout):
    frames = patch['frames']
    assert [frame['offset'] for frame in frames] == [[0, 0], *OFFSETS]
    base = single(frames[:1])
    weight = rim_weight(patch, layout)
    art, _ = combine(frames[1:], base, weight)
    unchanged = weight[:, :, 0] == 0.0
    assert np.array_equal(art[unchanged], base[unchanged])
    return base, art


def compare_native_seed(row):
    width, height = A2
    baseline = np.empty((height, width, 3), dtype=np.uint8)
    polished = np.empty_like(baseline)
    coverage = np.zeros((height, width), dtype=bool)
    assert len(row['tiles']) == 15
    for tile in row['tiles']:
        base, art = resolve(tile, row['layout'])
        assert tile['size'] == A2 and not cut(coverage, tile).any()
        cut(baseline, tile)[:] = base
        cut(polished, tile)[:] = art
        cut(coverage, tile)[:] = True
    assert coverage.all()
    previews = [np.asarray(Image.fromarray(image).resize((420, 594), Image.Resampling.LANCZOS))
                for image in (baseline, polished)]
    low = metrics(*[soften(image, 4) for image in previews])
    assert low['meanRgbSteps'] <= 0.65 and low['p95PixelMaxRgbSteps'] <= 2.0, (row['slug'], low)
    seed = row['record']['config']['seed']
    joined = Image.new('RGB', (864, 652), '#191815')
    draw = ImageDraw.Draw(joined)
    draw.text((8, 8), f'O · Seed {seed} · A2 raster comparison, reduced for viewing',
              font=ImageFont.load_default(size=19), fill='#f1eade')
    for i, (title, image) in enumerate(zip(('053 C', 'Study A'), previews, strict=True)):
        x = 8 + 428 * i
        draw.text((x, 34), title, fill='#f1eade')
        joined.paste(Image.fromarray(image), (x, 53))
    joined.save(EVIDENCE / f'regression-native-{seed}.png')
    return {**low, 'size': A2, 'tileCount': 15, 'archivePixelSha256': digest(baseline.tobytes()),
            'candidatePixelSha256': digest(polished.tobytes()), 'comparison': f'regression-native-{seed}.png'}


def review_sweep():
    captures = read(WORK / 'sweep' / 'captures.json')
    archived = read(ARCHIVE.parent / 'round-3' / 'sweep.json')
    assert captures['rendererVersion'] == VERSION
    seeds = []
    pairs = []
    # Compare broad values and color relationships at a fixed viewing scale.
    # These bounds are on 8-bit channel levels after a four-pixel Gaussian.
    for index, row in enumerate(captures['rows']):
        archived_row = archived['rows'][index]
        baseline = next(cell for cell in archived_row['cells'] if cell['study'] == 'C')
        record = row['record']
        check_record(record)
        assert record['config'] == baseline['record']['config'] and record['genesis'] == baseline['record']['genesis']
        assert record['source']['artworkId'] == baseline['record']['artworkId']
        assert row['layout'] == baseline['layout']
        patch = row['patch']
        assert patch['frames'][0]['sha256'] == baseline['sha256']
        seed = record['config']['seed']
        assert seed == index + 121
        base, art = resolve(patch, row['layout'])
        # A whole-sweep preview is reduced. The full A2 rasters are verified separately.
        low = metrics(soften(base, 4), soften(art, 4))
        native = None
        if low['meanRgbSteps'] > 0.65 or low['p95PixelMaxRgbSteps'] > 2.0:
            diagnostic_file = WORK / 'diagnose' / 'captures.json'
            assert diagnostic_file.exists(), (seed, low, 'Run the native A2 sweep diagnostic.')
            diagnostic = read(diagnostic_file)
            assert diagnostic['chromium'] == captures['chromium'] and diagnostic['rendererVersion'] == VERSION
            followup = next(item for item in diagnostic['rows'] if item['record']['config']['seed'] == seed)
            assert followup['layout'] == row['layout'] and followup['record'] == record
            native = compare_native_seed(followup)
        assert np.array_equal(art[base.max(axis=2) == 0], base[base.max(axis=2) == 0]), seed
        seeds.append({
            'seed': seed, 'record': record, 'archivePreviewSha256': baseline['sha256'],
            'sampleSha256': [frame['sha256'] for frame in patch['frames'][1:]],
            'finalPreviewPixelSha256': digest(art.tobytes()),
            'lowFrequencyComparison': low, 'intake': row['layout']['intake'],
            'nativeFollowup': native,
        })
        pairs.append((seed, base, art))
    assert len(seeds) == 60
    for start in range(0, 60, 20):
        paired_sheet(pairs[start:start + 20], EVIDENCE / f'regression-{121 + start}-{140 + start}.jpg')
    write(EVIDENCE / 'regression.json', {
        'passed': True, 'rendererVersion': VERSION, 'chromium': captures['chromium'],
        'gpu': captures['rows'][0]['layout']['gpu'], 'size': archived['size'],
        'thresholds': {'meanRgbSteps': 0.65, 'p95PixelMaxRgbSteps': 2},
        'matchedArchivedPreviews': 60, 'matchedVoidMasks': 60, 'seeds': seeds,
    })
    print(f"60/60 seeds passed · maximum low-frequency mean {max(seed['lowFrequencyComparison']['meanRgbSteps'] for seed in seeds):.4f}")


def paired_sheet(pairs, file):
    width, height = 108, 153
    step_x, step_y = 2 * width + 22, height + 29
    panel = Image.new('RGB', (24 + step_x * 5, 65 + step_y * 4), '#191815')
    draw = ImageDraw.Draw(panel)
    draw.text((12, 10), f'O · Experiment 055 · Seeds {pairs[0][0]} to {pairs[-1][0]}',
              font=ImageFont.load_default(size=22), fill='#f1eade')
    draw.text((12, 39), 'Archived 053 C on the left and Study A on the right', fill='#f1eade')
    for index, (seed, base, art) in enumerate(pairs):
        x, y = 12 + index % 5 * step_x, 65 + index // 5 * step_y
        draw.text((x, y), f'Seed {seed}', font=ImageFont.load_default(size=13), fill='#f1eade')
        panel.paste(Image.fromarray(base).resize((width, height), Image.Resampling.LANCZOS), (x, y + 18))
        panel.paste(Image.fromarray(art).resize((width, height), Image.Resampling.LANCZOS), (x + width + 4, y + 18))
    panel.save(file, quality=95, subsampling=0)


def cut(image, patch):
    x, y, width, height = (patch[key] for key in ('x', 'y', 'width', 'height'))
    return image[y:y + height, x:x + width]


def assemble(row, replay, archived):
    width, height = A2
    art = np.empty((height, width, 3), dtype=np.uint8)
    coverage = np.zeros((height, width), dtype=bool)
    replays = []
    for tile, repeat in zip(row['tiles'], replay['tiles'], strict=True):
        for key in ('x', 'y', 'width', 'height', 'size'):
            assert tile[key] == repeat[key]
        assert [frame['sha256'] for frame in tile['frames']] == [frame['sha256'] for frame in repeat['frames']]
        assert tile['size'] == A2
        target = cut(coverage, tile)
        assert not target.any()
        base, resolved = resolve(tile, row['layout'])
        assert np.array_equal(base, cut(archived, tile))
        assert np.array_equal(resolved, resolve(repeat, replay['layout'])[1])
        cut(art, tile)[:] = resolved
        target[:] = True
        replays.append({'box': [tile[key] for key in ('x', 'y', 'width', 'height')],
                        'sampleSha256': [frame['sha256'] for frame in tile['frames']],
                        'pixelSha256': digest(resolved.tobytes())})
    assert coverage.all() and len(replays) == 15
    return art, replays


def render_masters():
    captured = read(WORK / 'export' / 'captures.json')
    replayed = read(WORK / 'replay' / 'captures.json')
    assert captured['chromium'] == replayed['chromium']
    assert captured['rendererVersion'] == replayed['rendererVersion'] == VERSION
    masters_dir = FINAL / 'a2'
    masters_dir.mkdir(parents=True, exist_ok=True)
    archive = read(ARCHIVE / 'print-exports.json')['masters']
    masters = []
    previews = []
    for row, replay, master in zip(captured['rows'], replayed['rows'], archive, strict=True):
        record = row['record']
        check_record(record)
        assert row['slug'] == replay['slug'] == master['slug']
        assert record == replay['record'] and row['layout'] == replay['layout']
        assert record['source']['artworkId'] == master['artworkId']
        record_path = f"records/{row['slug']}.json"
        assert record == read(FINAL / record_path)
        source_path = ARCHIVE / row['archiveFile']
        with Image.open(source_path) as source:
            profile = source.info['icc_profile']
        assert 'srgb' in ImageCms.getProfileDescription(BytesIO(profile)).lower()
        assert digest(profile) == master['iccSha256']
        archived = rgb(source_path)
        assert digest(archived.tobytes()) == row['archivedPixelSha256'] == master['pixelSha256']
        art, tile_replays = assemble(row, replay, archived)
        assert len(row['joins']) == 22
        for join in row['joins']:
            _, patch = resolve(join, row['layout'])
            assert np.array_equal(patch, cut(art, join)), (row['slug'], join['label'])
        horizon = row['horizon']
        _, patch = resolve(horizon, row['layout'])
        assert np.array_equal(patch, cut(art, horizon)), (row['slug'], 'horizon')
        locked = rim_weight(horizon, row['layout'])[:, :, 0] == 0.0
        assert np.array_equal(cut(art, horizon)[locked], cut(archived, horizon)[locked])
        cx, cy = master['centre']
        assert np.all(art[cy, cx] == 0)
        # Check the outermost pixels for an added frame or uncovered margin.
        edges = (art[0], art[-1], art[:, 0], art[:, -1])
        assert all(np.any(edge != edge[0]) for edge in edges), row['slug']

        scene = Image.fromarray(art)
        native = np.asarray(scene.resize((420, 594), Image.Resampling.LANCZOS))
        reference = np.asarray(Image.fromarray(archived).resize((420, 594), Image.Resampling.LANCZOS))
        low = metrics(soften(reference, 4), soften(native, 4))
        assert low['meanRgbSteps'] <= 0.65 and low['p95PixelMaxRgbSteps'] <= 2.0, (row['slug'], low)
        name = f"O_{record['artworkId'][:12]}_seed-{record['config']['seed']}_t-0.52_4961x7016.png"
        file = masters_dir / name
        draft = WORK / name
        scene.save(draft, dpi=(PPI, PPI), icc_profile=profile, compress_level=7)
        with Image.open(draft) as png:
            png.verify()
        with Image.open(draft) as png:
            dpi = list(png.info['dpi'])
            assert png.size == tuple(A2) and png.mode == 'RGB' and 'transparency' not in png.info
            assert all(abs(value - PPI) < 0.01 for value in dpi)
            assert png.info['icc_profile'] == profile
            assert np.array_equal(np.asarray(png), art)
        data = draft.read_bytes()
        assert len(data) <= 50_000_000, f'{name} exceeds the project’s 50 MB Git limit.'
        if file.exists():
            assert digest(file.read_bytes()) == digest(data), f'{name} changed on repeat encoding.'
        draft.replace(file)
        masters.append({
            'title': row['title'], 'slug': row['slug'], 'seed': record['config']['seed'],
            'rendererVersion': VERSION, 'artworkId': record['artworkId'],
            'archiveArtId': record['source']['artworkId'], 'record': record_path, 'file': f'a2/{name}',
            'size': A2, 'mode': 'RGB', 'opaque': True, 'profile': 'sRGB ICC', 'iccSha256': digest(profile),
            'ppi': PPI, 'decodedPpi': dpi, 'bytes': len(data), 'sha256': digest(data), 'pixelSha256': digest(art.tobytes()),
            'completeCoverage': True, 'checkedAllFourRasterEdges': True,
            'identicalReplayTiles': len(tile_replays), 'tileReplays': tile_replays,
            'joinPatches': len(row['joins']), 'maximumJoinChannelDifference': 0, 'maximumHorizonChannelDifference': 0,
            'horizonPixelSha256': digest(patch.tobytes()), 'archivedSilhouettePixelsMatched': int(locked.sum()),
            'lowFrequencyComparison': low, 'chromium': captured['chromium'], 'gpu': row['layout']['gpu'],
        })
        previews.append((row['title'], scene.resize((238, 337), Image.Resampling.LANCZOS)))
        print(f"{row['title']} · {len(data) / 1e6:.1f} MB · native replay and all 22 joins exact", flush=True)
    assert len(masters) == 4
    write(FINAL / 'print-exports.json', {'rendererVersion': VERSION,
          'encodingEnvironment': {'pillow': pillow_version, 'numpy': np.__version__}, 'masters': masters})
    sheet = Image.new('RGB', (1014, 422), '#191815')
    draw = ImageDraw.Draw(sheet)
    draw.text((14, 14), 'O · Experiment 055 · A2 masters', fill='#f1eade', font=ImageFont.load_default(size=22))
    for index, (title, thumbnail) in enumerate(previews):
        x = 14 + index * 250
        draw.text((x, 54), title, fill='#f1eade', font=ImageFont.load_default(size=15))
        sheet.paste(thumbnail, (x, 75))
    sheet.save(FINAL / 'masters.jpg', quality=96, subsampling=0)


def match_study_crops():
    study = read(WORK / 'sampling.json')
    export = read(FINAL / 'print-exports.json')
    matches = []
    for row, master in zip(study['rows'], export['masters'], strict=True):
        assert row['slug'] == master['slug'] and row['record']['artworkId'] == master['archiveArtId']
        final = rgb(FINAL / master['file'])
        crops = []
        for patch in row['patches']:
            if patch['label'] == 'whole':
                continue
            base = single(patch['frames']['053'])
            proof, _ = combine(patch['frames']['A2'], base, rim_weight(patch, row['layout']))
            assert np.array_equal(proof, cut(final, patch)), (row['slug'], patch['label'])
            crops.append({'label': patch['label'], 'box': [patch[key] for key in ('x', 'y', 'width', 'height')],
                          'pixelSha256': digest(proof.tobytes())})
        matches.append({'slug': row['slug'], 'master': master['file'], 'matchedNativeCrops': crops})
    count = sum(len(row['matchedNativeCrops']) for row in matches)
    assert count == 52
    write(FINAL / 'study-to-master.json', {'rendererVersion': VERSION, 'matchedNativeCrops': count, 'masters': matches})
    print(f'{count} native Study A crops matched their final print master pixel for pixel')


if __name__ == '__main__':
    commands = {'sweep': review_sweep, 'masters': render_masters, 'match-study': match_study_crops}
    commands[sys.argv[1]]()

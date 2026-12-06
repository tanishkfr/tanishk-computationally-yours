"""Verify the archived print replay and assemble the 055 study comparisons."""
import hashlib
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent
WORK = ROOT / 'work'
EVIDENCE = ROOT / 'evidence'
ARCHIVE = ROOT.parent / '053' / 'evidence' / 'final'
REPLAY = ROOT.parent / '053' / 'work' / 'print-replay'
STUDIES = [('053', '053 C'), ('A2', 'A · 2x2 sampling'), ('B', 'B · Grain shape'), ('C', 'C · Sampling + grain')]
PAPER = '#191815'
INK = '#f1eade'


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2) + '\n', encoding='utf-8')


def digest(data):
    return hashlib.sha256(data).hexdigest()


def rgb(file):
    with Image.open(file) as source:
        assert source.mode in ('RGB', 'RGBA'), file
        if source.mode == 'RGBA':
            assert source.getchannel('A').getextrema() == (255, 255), file
        return np.asarray(source.convert('RGB'))


def baseline_replay():
    check = read(REPLAY / 'tiles.json')
    archived = read(ARCHIVE / 'print-exports.json')['masters']
    rows = []
    for master, trial in zip(archived, check, strict=True):
        assert trial['artworkId'] == master['artworkId']
        assert trial['preview']['replaySha256'] == master['preview']['expectedSha256']
        path = ARCHIVE / master['file']
        assert digest(path.read_bytes()) == master['sha256']
        original = rgb(path)
        assert digest(original.tobytes()) == master['pixelSha256']
        width, height = master['size']
        coverage = np.zeros((height, width), dtype=bool)
        tests = trial['exportData']['tiles'] + [trial['exportData']['check'], trial['exportData']['horizon']]
        for index, tile in enumerate(tests):
            if 'box' in tile:
                x, y, right, bottom = tile['box']
            else:
                x, y = tile['x'], tile['y']
                right, bottom = x + tile['width'], y + tile['height']
            patch = rgb(tile['file'])
            assert np.array_equal(patch, original[y:bottom, x:right]), (master['slug'], tile['file'])
            if index < len(tests) - 2:
                assert not coverage[y:bottom, x:right].any()
                coverage[y:bottom, x:right] = True
        assert coverage.all(), master['slug']
        rows.append({'seed': master['seed'], 'rendererVersion': master['rendererVersion'],
                     'pngSha256': master['sha256'], 'pixelSha256': master['pixelSha256'],
                     'matchingReplayTiles': len(tests) - 2, 'matchingHorizon': True, 'matchingJoin': True,
                     'chromium': trial['exportData']['chromium'], 'gpu': trial['exportData']['gpu']})
        print(f"{master['title']}: full A2 pixel replay matched", flush=True)
    write(EVIDENCE / 'baseline-replay.json', rows)


VALUES = np.arange(256, dtype=np.float32) / 255.0
LINEAR = np.where(VALUES <= 0.04045, VALUES / 12.92, ((VALUES + 0.055) / 1.055)**2.4)


def encode(linear):
    srgb = np.where(linear <= 0.0031308, linear * 12.92, 1.055 * linear**(1 / 2.4) - 0.055)
    return np.rint(np.clip(srgb, 0.0, 1.0) * 255.0).astype(np.uint8)


def rim_weight(patch, layout):
    x, y, width, height = (patch[key] for key in ('x', 'y', 'width', 'height'))
    pitch_x, pitch_y = 420.0 / patch['size'][0], 594.0 / patch['size'][1]
    cx, cy = layout['centre']
    radius, aspect = layout['opening']
    dx = ((np.arange(x, x + width) + 0.5) * pitch_x - cx) / aspect
    dy = ((np.arange(y, y + height) + 0.5) * pitch_y - cy) * aspect
    rim = np.hypot(dx[np.newaxis, :], dy[:, np.newaxis]) - radius
    footprint = np.hypot(pitch_x, pitch_y)
    # Retain 053's exact antialiased silhouette. Resume subpixel sampling over the next pixel.
    weight = np.clip((abs(rim) / footprint - 0.78) / 0.72, 0.0, 1.0).astype(np.float32)
    return (weight * weight * (3.0 - 2.0 * weight))[:, :, None]


def render_samples(records):
    images = []
    for frame in records:
        path = Path(frame['file'])
        assert digest(path.read_bytes()) == frame['sha256'], path
        images.append(rgb(path))
    return np.stack(images)


def single(frames):
    assert len(frames) == 1
    return render_samples(frames)[0]


def combine(frames, baseline, weight):
    samples = render_samples(frames)
    mean = LINEAR[samples].mean(axis=0)
    return encode(LINEAR[baseline] + weight * (mean - LINEAR[baseline])), samples


def difference(left, right):
    return np.abs(left.astype(np.int16) - right.astype(np.int16))


def metrics(left, right):
    delta = difference(left, right)
    return {'meanRgbSteps': round(float(delta.mean()), 5),
            'p95PixelMaxRgbSteps': float(np.percentile(delta.max(axis=2), 95)),
            'maximumRgbSteps': int(delta.max()),
            'pixelsChanged': int(np.count_nonzero(delta.max(axis=2)))}


def soften(image, radius):
    return np.asarray(Image.fromarray(image).filter(ImageFilter.GaussianBlur(radius)))


def enlarge(image):
    height, width = image.shape[:2]
    crop = Image.fromarray(image).crop((width // 2 - 88, height // 2 - 88, width // 2 + 88, height // 2 + 88))
    return crop.resize((352, 352), Image.Resampling.NEAREST)


def sheet(filename, heading, columns, rows):
    width, height = rows[0][1][0].size
    step_x, step_y = width + 12, height + 28
    panel = Image.new('RGB', (24 + len(columns) * step_x, 68 + len(rows) * step_y), PAPER)
    draw = ImageDraw.Draw(panel)
    normal = ImageFont.load_default(size=15)
    draw.text((12, 10), heading, font=ImageFont.load_default(size=21), fill=INK)
    for col, label in enumerate(columns):
        draw.text((12 + col * step_x, 39), label, font=normal, fill=INK)
    for row, (label, images) in enumerate(rows):
        y = 66 + row * step_y
        draw.text((12, y - 4), label, font=normal, fill=INK)
        for col, frame in enumerate(images):
            assert frame.size == (width, height)
            panel.paste(frame, (12 + col * step_x, y + 15))
    panel.save(EVIDENCE / filename)


def frames_for(source, other, stage, label):
    if other is None:
        return {}
    row = next(row for row in other['rows'] if row['slug'] == source['slug'])
    assert row['record'] == source['record'] and row['layout'] == source['layout'], (row['slug'], stage)
    return next(patch['frames'] for patch in row['patches'] if patch['label'] == label)


def sample_review(stage):
    EVIDENCE.mkdir(exist_ok=True)
    sampling = read(WORK / 'sampling.json')
    material = read(WORK / 'material.json') if stage in ('material', 'synthesis') else None
    synthesis = read(WORK / 'synthesis.json') if stage == 'synthesis' else None
    final = stage == 'synthesis'
    assert np.array_equal(encode(LINEAR), np.arange(256))
    assert encode(np.array([0.5], dtype=np.float32))[0] == 188
    summaries = []
    bundles = {}
    for row in sampling['rows']:
        master = rgb(ARCHIVE / row['master'])
        crops = {}
        for patch in row['patches']:
            label = patch['label']
            frames = patch['frames']
            base = single(frames['053'])
            if label != 'whole':
                x, y, width, height = (patch[key] for key in ('x', 'y', 'width', 'height'))
                assert np.array_equal(base, master[y:y+height, x:x+width]), (row['slug'], label)
            weight = rim_weight(patch, row['layout'])
            a2, samples = combine(frames['A2'], base, weight)
            images = {'053': base, 'A2': a2}
            if 'A4' in frames:
                a4, _ = combine(frames['A4'], base, weight)
                span = np.ptp(samples, axis=0).max(axis=2)
                refinement = np.clip((span.astype(np.float32) - 4.0) / 20.0, 0.0, 1.0)
                adaptive = LINEAR[a2] + refinement[:, :, None] * (LINEAR[a4] - LINEAR[a2])
                images.update(A4=a4, adaptive=encode(adaptive))
            images.update({key: single(group)
                           for key, group in frames_for(row, material, 'material', label).items()})
            refined = frames_for(row, synthesis, 'synthesis', label)
            if refined:
                images['C'], _ = combine(refined['C'], base, weight)
            if 'B' in images:
                images['B'] = encode(LINEAR[base] + weight * (LINEAR[images['B']] - LINEAR[base]))
            if 'coverage' in images:
                images['coverage'] = encode(LINEAR[base] + weight * (LINEAR[images['coverage']] - LINEAR[base]))
            if label == 'tile-join' and final:
                entry = next(item for item in synthesis['rows'] if item['slug'] == row['slug'])
                overlap = next(part['overlap'] for part in entry['patches'] if part['label'] == label)
                overlapping = overlap['frames']
                origin = single(overlapping['053'])
                for key in ('A2', 'C'):
                    replay, _ = combine(overlapping[key], origin, rim_weight(overlap, row['layout']))
                    x0, y0 = overlap['x'] - patch['x'], overlap['y'] - patch['y']
                    assert np.array_equal(replay, images[key][y0:y0+replay.shape[0], x0:x0+replay.shape[1]]), (row['slug'], key)
            measurements = {key: metrics(base, images[key]) for key in ('A2', 'A4', 'B', 'C', 'coverage') if key in images}
            for key in ('A2', 'A4', 'B', 'C', 'coverage'):
                if key in images:
                    assert np.array_equal(base[weight[:, :, 0] == 0], images[key][weight[:, :, 0] == 0]), (row['slug'], label, key)
            summary = {'slug': row['slug'], 'patch': label, 'rasterBox': [patch[k] for k in ('x', 'y', 'width', 'height')],
                       'rasterSize': patch['size'], 'comparisonWith053': measurements}
            if 'A4' in images:
                summary['comparisonWith4x4'] = {key: metrics(images['A4'], images[key])
                                               for key in ('053', 'A2', 'adaptive')}
            if label == 'whole':
                summary['lowFrequencyComparisonWith053'] = {key: metrics(soften(base, 8), soften(images[key], 8))
                                                           for key in ('A2', 'B', 'C') if key in images}
            if label == 'tile-join' and final:
                summary['overlappingRenderPixelExact'] = ['A2', 'C']
            summaries.append(summary)
            crops[label] = images
        bundles[row['slug']] = {'title': row['title'], 'crops': crops}

    def comparison(filename, heading, variants, label, crop_names=None, transform=Image.fromarray):
        rows = []
        for slug, work in bundles.items():
            selected = crop_names if crop_names else [label]
            if label == 'whole':
                transform = lambda image: Image.fromarray(image).resize((265, 375), Image.Resampling.LANCZOS)
            for region in selected:
                crops = work['crops'][region]
                name = work['title'] if crop_names is None else f"{work['title']} · {region}"
                rows.append((name, [transform(crops[key]) for key, _ in variants]))
        sheet(filename, heading, [name for _, name in variants], rows)

    variants = [('053', '053 C'), ('A2', '2x2 linear light'), ('A4', '4x4 reference'), ('adaptive', 'Adaptive reference')]
    if material:
        variants += [('coverage', 'Grain coverage only')]
    comparison('sampling.png', 'O · Sampling at native A2 · 1:1 pixels', variants, 'warm')
    all_horizons = [name for name in STUDIES if final or name[0] in ('053', 'A2', 'B') and (material or name[0] != 'B')]
    comparison('horizon.png', 'O · Event horizon at native A2 · 1:1 pixels', all_horizons, 'horizon')
    comparison('whole.png', 'O · Matched whole artworks · reduced previews', all_horizons, 'whole')
    if material:
        probes = [('053', '053 C'), ('mute-contours', 'Without fine contours'), ('mute-grain', 'Without grain accents'),
                  ('body', 'Pigment body only'), ('stretch', 'Grain-field stretch')]
        comparison('layer-probes.png', 'O · Material diagnosis at native A2 · 1:1 pixels', probes, 'warm')
        comparison('boundary-probes.png', 'O · Pigment transitions at native A2 · 1:1 pixels', probes, 'transition')
    if final:
        comparison('warm.png', 'O · Warm pigment at native A2 · 1:1 pixels', STUDIES, 'warm')
        comparison('transitions.png', 'O · Pigment transitions at native A2 · 1:1 pixels', STUDIES, 'transition')
        comparison('detail-2x.png', 'O · Warm-pigment diagnostic · 2x enlargement', STUDIES, 'warm', transform=enlarge)
        comparison('tile-joins.png', 'O · Native A2 tile joins · 1:1 pixels', STUDIES, 'tile-join')
        difference_rows = []
        for work in bundles.values():
            images = work['crops']['warm']
            deltas = [np.minimum(difference(images[left], images[right]) * 8, 255).astype(np.uint8)
                      for left, right in [('053', 'A2'), ('A2', 'A4'), ('A2', 'C')]]
            difference_rows.append((work['title'], [Image.fromarray(image) for image in [images['053'], *deltas]]))
        sheet('differences.png', 'O · Warm-pigment differences · absolute RGB changes multiplied by 8',
              ['053 C', '053 to A', 'A to 4x4 reference', 'A to C'], difference_rows)
        for slug, work in bundles.items():
            grid = [(name.removeprefix('grid-'),
                     [Image.fromarray(images[key]) for key, _ in STUDIES])
                    for name, images in work['crops'].items() if name.startswith('grid-')]
            sheet(f'grid-{slug}.png', f"O · {work['title']} · native A2 grid · 1:1 pixels",
                  [label for _, label in STUDIES], grid)
        secondary_rows = {'horizon': [], 'whole': []}
        for row in synthesis['rows']:
            if row['slug'] in bundles:
                continue
            for patch in row['patches']:
                label = patch['label']
                base = single(patch['frames']['053'])
                weight = rim_weight(patch, row['layout'])
                images = [Image.fromarray(base)]
                summary = {'slug': row['slug'], 'patch': label, 'secondary': True, 'comparisonWith053': {}}
                for key in ('A2', 'C'):
                    result, _ = combine(patch['frames'][key], base, weight)
                    assert np.array_equal(base[weight[:, :, 0] == 0], result[weight[:, :, 0] == 0])
                    summary['comparisonWith053'][key] = metrics(base, result)
                    images.append(Image.fromarray(result))
                if label == 'whole':
                    images = [image.resize((205, 290), Image.Resampling.LANCZOS) for image in images]
                secondary_rows[label].append((row['title'], images))
                summaries.append(summary)
        sheet('secondary-horizons.png', 'O · Secondary seeds at native A2 · 1:1 pixels',
              ['053 C', 'A · 2x2 sampling', 'C · Sampling + grain'], secondary_rows['horizon'])
        sheet('secondary-whole.png', 'O · Secondary seeds · reduced previews',
              ['053 C', 'A · 2x2 sampling', 'C · Sampling + grain'], secondary_rows['whole'])
    write(EVIDENCE / f'{stage}-measurements.json', summaries)
    print(f'{stage} · {len(summaries)} regions compared, including 52 native crops checked against the masters.', flush=True)


if __name__ == '__main__':
    task = sys.argv[1]
    if task == 'baseline':
        baseline_replay()
    else:
        assert task in ('sampling', 'material', 'synthesis')
        sample_review(task)

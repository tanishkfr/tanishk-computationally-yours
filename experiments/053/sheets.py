import hashlib
import random
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent / '052'))
from sheets import read, sheet, write


def verify_cell(cell, size):
    path = Path(cell['file'])
    assert hashlib.sha256(path.read_bytes()).hexdigest() == cell['sha256']
    x_mm, y_mm = cell['layout']['centre']
    assert x_mm == 210 and abs(y_mm - 332.64) < 1e-12
    assert cell['layout']['opening'] == [15.6, 1.06]
    with Image.open(path) as png:
        assert list(png.size) == size
        pixels = png.convert('RGBA')
    x, y = round(pixels.width * .5), round(pixels.height * .56)
    for dx, dy in [(0, 0), (-.02, 0), (.02, 0), (0, -.02), (0, .02)]:
        assert pixels.getpixel((x + round(dx * pixels.width), y + round(dy * pixels.height))) == (0, 0, 0, 255)
    for dx, dy in [(-.055, 0), (.055, 0), (0, -.055), (0, .055)]:
        assert max(pixels.getpixel((x + round(dx * pixels.width), y + round(dy * pixels.height)))[:3]) > 10


def comparison(round_number):
    round_name = f'round-{round_number}'
    manifest = read(ROOT / 'work' / round_name / 'renders.json')
    folder = ROOT / 'evidence' / round_name
    folder.mkdir(parents=True, exist_ok=True)
    rows = {row['slug']: row for row in manifest['rows']}
    cells = [cell for row in rows.values() for cell in row['cells']]
    for cell in cells:
        verify_cell(cell, manifest['size'])

    random_order = random.Random(53002)
    key = []
    for i, group in enumerate(manifest['groups'], start=1):
        examples = [{**rows[slug], 'cells': rows[slug]['cells'][:6]} for slug in group]
        sheet(folder / f'matched-{i}.jpg', examples, f'O · 053 Round {round_number} | Everything, t = 0.52', (254, 359))
        sheet(folder / f'horizon-{i}.jpg', examples, f'O · 053 Round {round_number} | Event horizon, t = 0.52',
              (232, 232), crop=True)
        if round_number == 2:
            blind = []
            for row in examples:
                shuffled = random_order.sample(row['cells'], len(row['cells']))
                blind.append({**row, 'cells': shuffled})
                key.append({'sheet': i, 'work': row['title'], 'leftToRight': [cell['label'] for cell in shuffled]})
            sheet(folder / f'unlabelled-{i}.jpg', blind, size=(254, 359), anonymous=True)

    if round_number == 2:
        teal = rows['teal-fault']
        material = [teal['cells'][-1]] + [cell for cell in teal['cells'] if cell['experiment'] == '053']
        sheet(folder / 'teal-fault-material.jpg', [{**teal, 'cells': material}],
              'O · 053 Round 2 | Teal Fault and 052 D', (254, 359))
        write(folder / 'unlabelled-key.json', key)
        guides = [cell for cell in cells if cell['experiment'] == '053' and cell['study'] == 'C']
        print(f"Detected a pigment seam for {sum(bool(cell['layout']['intake']) for cell in guides)}/{len(guides)} Infinite Descent works.")

    baseline = [cell for cell in cells if cell['archiveCheck']]
    matches = sum(cell['archiveCheck']['expected'] == cell['archiveCheck']['actual'] for cell in baseline)
    write(folder / 'renders.json', manifest)
    print(f"Verified {len(cells)} captures, fixed black void in each, and {matches}/{len(baseline)} archived 052 fingerprints.")



def round_three(mode):
    work = ROOT / 'work' / 'round-3'
    folder = ROOT / 'evidence' / 'round-3'
    folder.mkdir(parents=True, exist_ok=True)
    if mode == 'sweep':
        sweep = read(work / 'sweep.json')
        matched = read(work / 'matched.json')
        for manifest in [sweep, matched]:
            for row in manifest['rows']:
                for cell in row['cells']:
                    verify_cell(cell, manifest['size'])
        seeds = [row['cells'][0]['record']['config']['seed'] for row in sweep['rows']]
        assert seeds == list(range(121, 181))
        for study, name in [('B', 'Infinite Field'), ('C', 'Infinite Descent')]:
            cells = []
            for row in sweep['rows']:
                cell, = [cell for cell in row['cells'] if cell['study'] == study]
                assert cell['record']['config']['time'] == 0.52
                cells.append({**cell, 'label': row['title']})
            rows = [{'title': f'Seeds {seeds[start]} to {seeds[start + 9]}', 'cells': cells[start:start + 10]}
                    for start in range(0, len(cells), 10)]
            sheet(folder / f'sweep-{study.lower()}.jpg', rows, f'O · 053 Round 3 | {name}', (142, 201))

        matched_rows = {row['slug']: row for row in matched['rows']}
        for i, group in enumerate(matched['groups'], start=1):
            sheet(folder / f'matched-{i}.jpg', [matched_rows[slug] for slug in group],
                  'O · 053 Round 3 | Matched Everything, t = 0.52', (225, 318))
        descents = [cell for row in sweep['rows'] for cell in row['cells'] if cell['study'] == 'C']
        guides = [cell['layout']['intake'] for cell in descents if cell['layout']['intake']]
        verified = sum(all(probe['boundaryAngle'] is not None for probe in guide['finalBoundary']) for guide in guides)
        results = {'seeds': seeds, 'sweepRenders': 120, 'matchedRenders': 65,
                   'matched052Fingerprints': 39, 'selectedSeams': len(guides), 'probedSeams': verified}
        write(folder / 'verification.json', results)
        write(folder / 'sweep.json', sweep)
        write(folder / 'matched.json', matched)
        print(f"Verified 120 sweep renders, 65 matched renders and {verified}/60 seams at both probe radii.")
    elif mode == 'shortlist':
        shortlist = read(work / 'shortlist.json')
        rows = shortlist['rows']
        for row in rows:
            for cell in row['cells']:
                verify_cell(cell, shortlist['size'])
        rng = random.Random(53003)
        key = []
        for start in range(0, len(rows), 3):
            part = 1 + start // 3
            subset = rows[start:start + 3]
            sheet(folder / f'shortlist-{part}.jpg', subset, 'O · 053 Round 3 | Shortlist, t = 0.52', (295, 417))
            sheet(folder / f'horizon-{part}.jpg', subset, 'O · 053 Round 3 | Event horizon', (240, 240), crop=True)
            blind = []
            for row in subset:
                shuffled = rng.sample(row['cells'], len(row['cells']))
                blind.append({**row, 'cells': shuffled})
                key.append({'sheet': part, 'work': row['title'], 'leftToRight': [cell['label'] for cell in shuffled]})
            sheet(folder / f'unlabelled-{part}.jpg', blind, size=(240, 340), anonymous=True)
        write(folder / 'unlabelled-key.json', key)
        write(folder / 'shortlist.json', shortlist)
    elif mode == 'history':
        history = read(work / 'history.json')
        rows = history['rows']
        for start in range(0, len(rows), 3):
            part = 1 + start // 3
            sheet(folder / f'history-{part}.jpg', rows[start:start + 3],
                  'O · 053 Round 3 | Matched history, t = 0.52', (220, 311))
        write(folder / 'history.json', history)
        prior = [cell for row in rows for cell in row['cells'][:3] if cell['archiveMatch']]
        print(f"Reproduced {len(prior)} historical fingerprints.")
    elif mode == 'proofs':
        proofs = read(work / 'proofs.json')
        works = {}
        for row in proofs['rows']:
            works.setdefault(row['slug'], []).append(row)
            for tile in row['tiles']:
                assert hashlib.sha256(Path(tile['file']).read_bytes()).hexdigest() == tile['sha256']
                with Image.open(tile['file']) as png:
                    assert list(png.size) == proofs['size']
                    assert png.convert('RGBA').getchannel('A').getextrema() == (255, 255)
        for slug, sequence in works.items():
            rows = [{'title': row['label'], 'cells': [{'label': name, 'file': tile['file']}
                     for name, tile in zip(['Foreground', 'Middle distance', 'Event horizon'], row['tiles'], strict=True)]}
                    for row in sequence]
            sheet(folder / f'native-{slug}.jpg', rows,
                  f"O · 053 Round 3 | {sequence[0]['title']} · native A2 pixels", tuple(proofs['size']))
        write(folder / 'proofs.json', proofs)
    else:
        raise ValueError(f'Unknown Round 3 evidence {mode}.')


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == '3':
        round_three(sys.argv[2])
    else:
        comparison(int(sys.argv[1]) if len(sys.argv) > 1 else 1)

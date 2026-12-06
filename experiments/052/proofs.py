import hashlib
import math
from io import BytesIO

from PIL import Image, ImageChops, ImageCms, ImageDraw

from sheets import EVIDENCE, PAPER, WORK, image_at, label, read, write

A2 = (4961, 7016)
FINAL = EVIDENCE / 'final'
PROFILE = ImageCms.ImageCmsProfile(ImageCms.createProfile('sRGB')).tobytes()


def digest(data):
    return hashlib.sha256(data).hexdigest()


def assemble(entry):
    export = entry['exportData']
    assert tuple(export['size']) == A2
    art = Image.new('RGB', A2)
    coverage = Image.new('1', A2)
    for tile in export['tiles']:
        with Image.open(tile['file']) as source:
            assert source.size == (tile['width'], tile['height'])
            if source.mode == 'RGBA':
                assert source.getchannel('A').getextrema() == (255, 255)
            x, y = tile['x'], tile['y']
            box = (x, y, x + source.width, y + source.height)
            assert coverage.crop(box).getbbox() is None
            coverage.paste(1, box)
            art.paste(source.convert('RGB'), (x, y))
    assert coverage.getextrema() == (1, 1)
    patch = export['check']
    with Image.open(patch['file']) as independent:
        delta = ImageChops.difference(art.crop(patch['box']), independent.convert('RGB'))
        seam_difference = max(channel[1] for channel in delta.getextrema())
    assert seam_difference <= 1, (entry['slug'], seam_difference)
    centre = tuple(round(v * n / paper) for v, n, paper in zip(export['centre'], A2, (420, 594), strict=True))
    assert art.getpixel(centre) == (0, 0, 0)
    return art, centre, seam_difference


def save_master(art, entry, seam_difference):
    name = f"O_{entry['artworkId'][:12]}_seed-{entry['seed']}_t-0.52_4961x7016.png"
    path = FINAL / 'a2' / name
    art.save(path, dpi=(300, 300), icc_profile=PROFILE, compress_level=7)
    with Image.open(path) as proof:
        proof.verify()
    with Image.open(path) as proof:
        assert proof.mode == 'RGB' and proof.size == A2
        assert all(abs(dpi - 300) < 0.01 for dpi in proof.info['dpi'])
        assert 'sRGB' in ImageCms.getProfileDescription(BytesIO(proof.info['icc_profile']))
        assert proof.info['icc_profile'] == PROFILE
        assert ImageChops.difference(proof, art).getbbox() is None
    return {'file': f'a2/{name}', 'size': A2, 'ppi': 300, 'profile': 'sRGB ICC',
            'iccSha256': digest(PROFILE), 'opaque': True, 'bytes': path.stat().st_size,
            'sha256': digest(path.read_bytes()), 'pixelSha256': digest(art.tobytes()),
            'seamMaxChannelDifference': seam_difference}


def crop_detail(art, slug, points, board, master_row):
    result = []
    for index, (descriptor, (x, y)) in enumerate(points):
        box = (x - 220, y - 220, x + 220, y + 220)
        assert box[0] >= 0 and box[1] >= 0 and box[2] <= art.width and box[3] <= art.height
        crop = art.crop(box)
        file = f'details/{slug}-{index + 1}.png'
        crop.save(FINAL / file, dpi=(300, 300), icc_profile=PROFILE)
        with Image.open(FINAL / file) as decoded:
            assert decoded.size == (440, 440) and decoded.tobytes() == crop.tobytes()
        board.paste(crop, (24 + 452 * index, 95 + 476 * master_row))
        result.append({'title': descriptor, 'file': file, 'box': box, 'size': crop.size})
    return result


def main():
    entries = read(WORK / 'print' / 'tiles.json')
    for sub in ('a2', 'details', 'finalists'):
        (FINAL / sub).mkdir(parents=True, exist_ok=True)
    gallery = Image.new('RGB', (1044, 66 + 386 * math.ceil(len(entries) / 4)), PAPER)
    details = Image.new('RGB', (1392, 76 + 476 * 4), PAPER)
    gdraw = ImageDraw.Draw(gallery)
    ddraw = ImageDraw.Draw(details)
    label(gdraw, (24, 18), 'O / 052   Print shortlist', 24)
    label(ddraw, (24, 20), 'O / 052   Native A2 crops', 24)
    fields = ('Opening and adjacent pigment', 'Middle fold', 'Outer surface')
    for index, field in enumerate(fields):
        label(ddraw, (24 + 452 * index, 52), field)
    manifest = []
    master_row = 0
    for index, entry in enumerate(entries):
        slug = entry['slug']
        item = {key: entry[key] for key in ('title', 'study', 'seed', 'slug', 'record', 'artworkId', 'note', 'previewSha256')}
        if entry['master']:
            art, centre, difference = assemble(entry)
            item['master'] = save_master(art, entry, difference)
            item['master']['centre'] = centre
            item['master']['gpu'] = entry['exportData']['gpu']
            points = [(centre[0] + entry['edge'][0], centre[1] + entry['edge'][1])]
            points.extend((round(x * A2[0]), round(y * A2[1])) for x, y in entry['details'])
            label(ddraw, (24, 75 + 476 * master_row), entry['title'])
            item['crops'] = crop_detail(art, slug, zip(fields, points, strict=True), details, master_row)
            master_row += 1
            print(f"{entry['title']} · {item['master']['bytes'] / 1e6:.1f} MB", flush=True)
        else:
            art = image_at(entry['referenceImage'])
        item['preview'] = f'finalists/{slug}.jpg'
        art.resize((630, 891), Image.Resampling.LANCZOS).save(FINAL / item['preview'], quality=95, subsampling=0)
        x, y = 24 + index % 4 * 250, 60 + index // 4 * 386
        gallery.paste(art.resize((228, 322), Image.Resampling.LANCZOS), (x, y))
        label(gdraw, (x, y + 327), entry['title'])
        label(gdraw, (x, y + 348), f"{entry['study']} · {'A2 master' if entry['master'] else 'Shortlist still'}", 13)
        manifest.append(item)
    assert master_row == 4
    gallery.save(FINAL / 'shortlist.jpg', quality=94, subsampling=0)
    details.save(FINAL / 'native-details.png', optimize=True, icc_profile=PROFILE)
    write(FINAL / 'print-exports.json', manifest)


if __name__ == '__main__':
    main()

"""Build a one-page, color-managed print test from the verified A2 masters."""
import hashlib
import math
import os
from pathlib import Path

from PIL import Image
from pypdf import PdfReader, PdfWriter
from pypdf.generic import ArrayObject, DecodedStreamObject, NameObject, NumberObject
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

from print_proofs import FINAL, PPI
from review import WORK, read, write

PATCH_PIXELS = 480
PATCH_PT = PATCH_PIXELS * 72 / PPI
PATCHES = [
    ('Black opening', 'teal-fault', (2480, 3929)),
    ('Recessed red', 'seed-159', (2490, 4160)),
    ('Copper flecks', 'teal-fault', (2676, 3857)),
    ('Orange bands', 'seed-159', (3240, 5543)),
    ('Saturated magenta', 'teal-fault', (827, 1169)),
    ('Cyan and turquoise', 'teal-fault', (3980, 5680)),
    ('Fine gold seam', 'seed-172', (2195, 4345)),
    ('Broad warm texture', 'seed-122', (3900, 2030)),
]


def text(page, x, y, value, size, bold=False):
    page.setFont('PrintBold' if bold else 'PrintRegular', size)
    page.drawString(x * mm, y * mm, value)


def make_pdf(path, masters, profile):
    draft = WORK / 'print-test-unprofiled.pdf'
    fonts = Path(os.environ.get('O_PRINT_FONT_DIR', str(Path(os.environ.get('WINDIR', 'C:/Windows')) / 'Fonts')))
    pdfmetrics.registerFont(TTFont('PrintRegular', str(fonts / 'arial.ttf')))
    pdfmetrics.registerFont(TTFont('PrintBold', str(fonts / 'arialbd.ttf')))
    page = Canvas(str(draft), pagesize=landscape(A4), invariant=True, pageCompression=True, initialFontName='PrintRegular')
    page.setTitle('O - Experiment 055 | Print test')
    page.setCreator('Experiment 055 print-test script')
    page.setAuthor('')
    page.setSubject('Eight native-scale sRGB crops from the approved A2 collection')
    page.setFillColorRGB(0.12, 0.12, 0.12)
    text(page, 25, 190, 'O / Experiment 055', 22, bold=True)
    text(page, 25, 181, 'Print test  /  A4 landscape  /  Print at 100% actual size', 11)
    page.setStrokeColorRGB(0.25, 0.25, 0.25)
    page.setLineWidth(0.35)
    page.line(25 * mm, 174 * mm, 272 * mm, 174 * mm)
    patches = []
    for index, (label, slug, (cx, cy)) in enumerate(PATCHES):
        x = 25 + (index % 4) * 66
        y = 118 - (index // 4) * 62
        half = PATCH_PIXELS // 2
        box = (cx - half, cy - half, cx + half, cy + half)
        master = masters[slug]
        with Image.open(FINAL / master['file']) as source:
            assert source.info['icc_profile'] == profile
            crop = source.crop(box)
        text(page, x, y + 46.0, label, 10, bold=True)
        text(page, x, y - 5, f"{master['title']}  /  {PATCH_PIXELS} px at {PPI} PPI", 8)
        page.drawImage(ImageReader(crop), x * mm, y * mm, width=PATCH_PT, height=PATCH_PT, mask=None)
        patches.append({'label': label, 'slug': slug, 'seed': master['seed'], 'master': master['file'],
                        'box': box, 'widthPixels': PATCH_PIXELS, 'heightPixels': PATCH_PIXELS,
                        'sideMm': PATCH_PT / mm, 'pixelSha256': hashlib.sha256(crop.tobytes()).hexdigest()})

    page.line(25 * mm, 34 * mm, 272 * mm, 34 * mm)
    text(page, 25, 26, 'Use the intended printer and paper. Disable automatic color enhancement and sharpening.', 9)
    text(page, 25, 19, 'Check near-black separation, saturated hues and the smallest pigment marks.', 9)
    text(page, 222, 26, '50 mm scale check', 8, bold=True)
    page.setLineWidth(0.55)
    page.line(222 * mm, 18 * mm, 272 * mm, 18 * mm)
    for mark in range(0, 51, 10):
        x = (222 + mark) * mm
        page.line(x, 17 * mm, x, 19 * mm)
    page.showPage()
    page.save()

    writer = PdfWriter(clone_from=draft)
    icc = DecodedStreamObject()
    icc.set_data(profile)
    icc[NameObject('/N')] = NumberObject(3)
    icc[NameObject('/Alternate')] = NameObject('/DeviceRGB')
    icc_ref = writer._add_object(icc)
    for item in writer.pages[0]['/Resources']['/XObject'].values():
        image = item.get_object()
        assert image['/Subtype'] == '/Image' and image['/ColorSpace'] == '/DeviceRGB'
        image[NameObject('/ColorSpace')] = ArrayObject([NameObject('/ICCBased'), icc_ref])
    with path.open('wb') as output:
        writer.write(output)
    return patches


def verify(path, patches, profile):
    pdf = PdfReader(path)
    assert len(pdf.pages) == 1
    page = pdf.pages[0]
    assert all(abs(float(measured) - target) < 0.001
               for measured, target in zip((page.mediabox.width, page.mediabox.height), landscape(A4), strict=True))
    rendered = page['/Resources']['/XObject']
    actual = []
    matrix = None
    for operands, operation in page.get_contents().operations:
        if operation == b'cm':
            matrix = [float(value) for value in operands]
        elif operation == b'Do':
            assert matrix is not None
            assert all(math.isclose(value, PATCH_PT, abs_tol=0.0001) for value in (matrix[0], matrix[3]))
            assert matrix[1] == matrix[2] == 0
            image = rendered[operands[0]].get_object()
            assert image['/Width'] == image['/Height'] == PATCH_PIXELS and image['/BitsPerComponent'] == 8
            assert image['/ColorSpace'][0] == '/ICCBased' and image['/ColorSpace'][1].get_object().get_data() == profile
            actual.append(hashlib.sha256(image.get_data()).hexdigest())
    assert actual == [patch['pixelSha256'] for patch in patches]
    labels = page.extract_text()
    assert '50 mm scale check' in labels and 'Print at 100% actual size' in labels
    assert all(patch['label'] in labels for patch in patches)


if __name__ == '__main__':
    manifest = read(FINAL / 'print-exports.json')
    masters = {master['slug']: master for master in manifest['masters']}
    with Image.open(FINAL / manifest['masters'][0]['file']) as source:
        profile = source.info['icc_profile']
    file = FINAL / 'O-055-print-test-A4.pdf'
    patches = make_pdf(file, masters, profile)
    verify(file, patches, profile)
    write(FINAL / 'print-test.json', {'file': file.name, 'sha256': hashlib.sha256(file.read_bytes()).hexdigest(),
          'rendererVersion': manifest['rendererVersion'], 'pageMm': [297, 210], 'ppiAtActualSize': PPI,
          'iccProfileSha256': hashlib.sha256(profile).hexdigest(), 'scaleCheckMm': 50,
          'patches': patches, 'embeddedPixelHashesMatchMasters': True})
    print('A4 PDF verified · eight sRGB crops embedded pixel for pixel at 300 PPI')

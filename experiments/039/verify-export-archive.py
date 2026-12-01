"""Check the six-print download produced by ui-functional.mjs."""
import json
import struct
import zipfile
from pathlib import Path

root = Path('experiments/039/evidence')
with zipfile.ZipFile(root / 'proofs/six-prints-review.zip') as archive:
    names = archive.namelist()
    pngs = [name for name in names if name.endswith('.png')]
    sizes = [list(struct.unpack('>II', archive.read(name)[16:24])) for name in pngs]
    settings = json.loads(archive.read('reproduction-settings.json'))
    result = {
        'files': names,
        'pngDimensions': sizes,
        'settingsPresent': bool(settings),
        'badFile': archive.testzip(),
    }
    assert len(pngs) == 6 and all(size == [420, 594] for size in sizes)
    assert result['badFile'] is None and result['settingsPresent']
(root / 'export-archive-check.json').write_text(json.dumps(result, indent=2), encoding='utf-8')
print('Six PNGs and reproduction settings verified')

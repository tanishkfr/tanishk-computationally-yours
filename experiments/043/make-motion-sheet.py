from pathlib import Path
from PIL import Image

ROOT = Path('experiments/043/evidence')
frames = ROOT / 'motion-frames'
contact = Image.new('RGB', (1680, 3150), (13, 13, 17))
for index, frame in enumerate(range(0, 60, 6)):
    with Image.open(frames / f'frame-{frame:03}.png') as image:
        image.thumbnail((820, 608), Image.Resampling.LANCZOS)
        x, y = (index % 2) * 840, (index // 2) * 630
        contact.paste(image.convert('RGB'), (x, y))
contact.save(ROOT / 'motion-contact.jpg', quality=90)

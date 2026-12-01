from pathlib import Path
from PIL import Image, ImageDraw
import json

root=Path('experiments/041/evidence/genesis')
data=json.loads((root/'evidence.json').read_text())
groups=[
    ('moment', [f'moment-{i:02d}.png' for i in range(1,13)], [f'Moment {i:02d} · {v["seed"]}' for i,v in enumerate(data['moments'],1)],4),
    ('daily', [f'daily-{v["dateUtc"]}.png' for v in data['daily']], [f'{v["dateUtc"]} · {v["seed"]}' for v in data['daily']],4),
    ('lunar', [f'lunar-{i}.png' for i in range(8)], [f'phase {v["phase"]:.3f} · diversity {v["diversity"]:.2f}' for v in data['lunar']],4),
]
for name,files,labels,cols in groups:
    cell_w,cell_h=250,380
    rows=(len(files)+cols-1)//cols
    sheet=Image.new('RGB',(cell_w*cols,cell_h*rows),'#0e0e12')
    draw=ImageDraw.Draw(sheet)
    for i,(file,label) in enumerate(zip(files,labels)):
        image=Image.open(root/file).convert('RGB')
        image.thumbnail((242,342))
        x,y=(i%cols)*cell_w,(i//cols)*cell_h
        sheet.paste(image,(x+4,y+4))
        draw.text((x+4,y+350),label,fill='white')
    sheet.save(root/f'{name}-contact.jpg',quality=92)

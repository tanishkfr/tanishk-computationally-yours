from PIL import Image, ImageDraw
from pathlib import Path
p=Path('experiments/011')
def sheet(files,labels,name):
    out=Image.new('RGB',(900,900),'#11141c'); draw=ImageDraw.Draw(out)
    for i,(file,label) in enumerate(zip(files,labels)):
        im=Image.open(p/file).convert('RGB'); im.thumbnail((280,400)); x=(i%3)*300+10; y=(i//3)*450+20; out.paste(im,(x,y)); draw.text((x,y+405),label,fill='white')
    out.save(p/name,quality=85,optimize=True)
sheet([f'seed-{i}.png' for i in range(1,7)],[f'Seed {i} / time 0.48' for i in range(1,7)],'contact.jpg')
times=['0','0.2','0.4','0.6','0.8','1']
sheet([f'time-{t}.png' for t in times],[f'Seed 1 / time {t}' for t in times],'sequence.jpg')
im=Image.open(p/'seed-1.png'); im.crop((120,220,470,570)).save(p/'detail.png')




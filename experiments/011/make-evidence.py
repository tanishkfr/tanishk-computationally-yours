from PIL import Image,ImageDraw
from pathlib import Path
p=Path('experiments/011'); f=p/'frames'
out=Image.new('RGB',(1100,1300),'#11141c');d=ImageDraw.Draw(out)
for i in range(20):
 im=Image.open(f/f'seed-{i+1}.png').convert('RGB');im.thumbnail((205,290));x=(i%5)*220+7;y=(i//5)*325+8;out.paste(im,(x,y));d.text((x,y+293),f'Seed {i+1}',fill='white')
out.save(p/'contact-20.jpg',quality=82,optimize=True)
ids=[0,3,6,9,12,15,19,22,25,28,31,35]
out=Image.new('RGB',(1100,975),'#11141c');d=ImageDraw.Draw(out)
for k,i in enumerate(ids):
 im=Image.open(f/f'frame-{i:02}.png').convert('RGB');im.thumbnail((265,280));x=k%4*275+7;y=k//4*325+8;out.paste(im,(x,y));d.text((x,y+285),f'time {i/35:.2f}',fill='white')
out.save(p/'sequence-12.jpg',quality=82,optimize=True)
frames=[Image.open(f/f'frame-{i:02}.png').convert('RGB') for i in range(36)]
frames[0].save(p/'progression.gif',save_all=True,append_images=frames[1:],duration=140,loop=0,optimize=True)
for seed in (1,4,9):
 im=Image.open(p/f'art-seed-{seed}.png');im.crop((240,440,940,1140)).save(p/f'detail-{seed}.png')

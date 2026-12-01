from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path('experiments/038/evidence/parameters')
names=['richness','attraction','distortion','turbulence']
w,h=420,594
row_h=636
sheet=Image.new('RGB',(w*4,50+row_h*len(names)),(14,14,16))
draw=ImageDraw.Draw(sheet)
font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',18)
draw.text((12,12),'037 response at limits     |     038 calibrated response at limits  ·  Collection A seed and harmony',font=font,fill=(234,226,215))
for row,name in enumerate(names):
    new=Image.open(root/(name+'.jpg')).convert('RGB')
    top=50+row*row_h
    draw.text((12,top+3),name+'  ·  old minimum / maximum  →  new minimum / maximum',font=font,fill=(215,173,124))
    old_min=Image.open(root/'before'/(name+'-0.jpg')).convert('RGB')
    old_max=Image.open(root/'before'/(name+'-1.jpg')).convert('RGB')
    for col,crop in enumerate([old_min,old_max,new.crop((0,108,w,108+h)),new.crop((3*w,108,4*w,108+h))]):
        sheet.paste(crop,(col*w,top+32))
sheet.save(root/'before-after-controls.jpg',quality=88,optimize=True)
print('Built before/after control sheet')

from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path('experiments/039/evidence/variants')
font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',20)
groups=[
 ('composition-choices.jpg',['asymmetric','diagonal','streams','strata','cellular'],'composition-'),
 ('tested-presets.jpg',['hero-collection-A','hero-diagonal-1','hero-nested-6','hero-strata-14','hero-currents-23'],''),
]
for output,names,prefix in groups:
    sheet=Image.new('RGB',(420*5,640),(13,13,16))
    draw=ImageDraw.Draw(sheet)
    for col,name in enumerate(names):
        draw.text((col*420+12,12),name.replace('hero-','').replace('composition-','').replace('-', ' '),font=font,fill=(230,221,208))
        image=Image.open(root/(prefix+name+'.jpg')).convert('RGB')
        sheet.paste(image,(col*420,45))
    sheet.save(root/output,quality=90,optimize=True)
print('Built composition and preset sheets')

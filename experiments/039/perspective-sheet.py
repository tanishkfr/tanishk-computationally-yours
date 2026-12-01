from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root=Path('experiments/039/evidence/perspective')
worlds=['collection-A','seed-14','seed-23']
depths=[1,1.15,1.25,1.35,1.5]
w,h=420,594
font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',18)
for time in [.22,.52,.81]:
    sheet=Image.new('RGB',(w*5,h*3+90),(12,12,14))
    draw=ImageDraw.Draw(sheet)
    draw.text((12,10),f'Perspective upper-range study | time {time} | fixed worlds',font=font,fill=(240,237,229))
    for col,depth in enumerate(depths):
        draw.text((col*w+10,38),f'depth {depth}',font=font,fill=(184,184,181))
    for row,world in enumerate(worlds):
        for col,depth in enumerate(depths):
            image=Image.open(root/f'{world}_t{time}_d{depth}.jpg').convert('RGB')
            sheet.paste(image,(col*w,90+row*h))
        draw.text((12,90+row*h+4),world,font=font,fill=(240,237,229),stroke_width=2,stroke_fill=(12,12,14))
    sheet.save(root/f'upper-range-t{time}.jpg',quality=86,optimize=True)

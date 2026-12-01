from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path('experiments/038/evidence/parameters')
sheet=Image.new('RGB',(2700,1870),(14,14,16))
draw=ImageDraw.Draw(sheet)
font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',28)
for col,scale in enumerate([.6,1,1.5]):
    draw.text((col*900+20,15),f'Texture scale {scale}',font=font,fill=(230,220,205))
for row,name in enumerate(['blue','orange']):
    for col,scale in enumerate([.6,1,1.5]):
        im=Image.open(root/'crops'/f'{name}-{scale}.png').convert('RGB')
        sheet.paste(im,(col*900,55+row*905))
sheet.save(root/'texture-scale-native-A2.jpg',quality=90,optimize=True)
print('Built native scale sheet')

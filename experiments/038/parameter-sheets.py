from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json
root=Path('experiments/038/evidence/parameters')
data=json.loads((root/'index.json').read_text(encoding='utf-8'))
font_path='C:/Windows/Fonts/arial.ttf'
font=ImageFont.truetype(font_path,18)
small=ImageFont.truetype(font_path,15)
for item in data['index']:
    w,h=420,594
    top=80
    row_h=633
    sheet=Image.new('RGB',(w*4,top+row_h*3),(15,15,18))
    draw=ImageDraw.Draw(sheet)
    draw.text((18,14),item['param']+'  |  time '+str(item['time'])+'  |  fixed worlds',font=font,fill=(235,230,220))
    for col,value in enumerate(item['values']):
        label=['Minimum','Intermediate','Approved default','Maximum'][col]+'  '+str(value)
        draw.text((col*w+15,49),label,font=small,fill=(215,173,124))
    for row,name in enumerate(item['worlds']):
        draw.text((15,top+row*row_h+5),name,font=small,fill=(235,230,220))
        for col in range(4):
            image=Image.open(root/'raw'/f"{item['param']}_{name}_{col}.jpg").convert('RGB')
            sheet.paste(image,(col*w,top+row*row_h+28))
    sheet.save(root/(item['param']+'.jpg'),quality=88,optimize=True)
print('Built',len(data['index']),'parameter sheets')

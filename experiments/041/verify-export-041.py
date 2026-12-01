"""Open the actual A4/A2 Genesis archives, verify metadata, and make review sheets."""
from io import BytesIO
from pathlib import Path
import hashlib, json, struct, zipfile
from PIL import Image, ImageChops, ImageDraw, ImageStat

root=Path('experiments/041/evidence')
names=['existence','desire','attraction','everything','consumption','nothing']
references=[Image.open(root/'proofs'/f'reference-{i}.png').convert('RGB').resize((210,297),Image.Resampling.BOX) for i in range(1,7)]
report={}

def canonical(value):
    return json.dumps(value,sort_keys=True,separators=(',',':'),ensure_ascii=False)

def identity(value):
    return hashlib.sha256(canonical(value).encode()).hexdigest()

def check_png(content,size):
    assert content.startswith(b'\x89PNG\r\n\x1a\n')
    width,height,depth,color=struct.unpack('>IIBB',content[16:26])
    assert (width,height)==size and depth==8 and color in (2,6)
    phys=content.find(b'pHYs')
    assert phys>=0
    assert struct.unpack('>II',content[phys+4:phys+12])==(11811,11811)
    with Image.open(BytesIO(content)) as image:
        image.load()
        reduced=image.convert('RGB').resize((210,297),Image.Resampling.BOX)
        assert any(a!=b for a,b in reduced.getextrema())
        return reduced,{'width':width,'height':height,'bitDepth':depth,'colourType':color,'bytes':len(content)}

for label,size in [('a4',(2480,3508)),('a2',(4961,7016))]:
    archive_path=root/'proofs'/f'genesis-six-prints-{label}.zip'
    sheet=Image.new('RGB',(780,800),'#101014')
    draw=ImageDraw.Draw(sheet)
    with zipfile.ZipFile(archive_path) as archive:
        expected=[f'{i:02}-{name}.png' for i,name in enumerate(names,1)]+['reproduction-settings.json','origin-record.txt']
        assert archive.namelist()==expected and archive.testzip() is None
        settings=json.loads(archive.read('reproduction-settings.json'))
        record=settings['genesis']
        assert record['mode']=='Moment' and record['rendererVersion']=='039'
        content={k:v for k,v in record.items() if k!='originId'}
        assert identity(content)==record['originId']
        assert record['derivedSeed']==settings['config']['seed']==811757
        assert settings['moments']==[0,0.14,0.22,0.52,0.81,1]
        assert identity({'originId':record['originId'],'rendererVersion':'039','config':settings['config']})==settings['artworkId']
        artistic={k:v for k,v in settings['config'].items() if k!='time'}
        assert identity({'originId':record['originId'],'rendererVersion':'039','artisticSettings':artistic,'moments':settings['moments']})==settings['collectionId']
        assert len(settings['printArtworkIds'])==6
        rows=[]
        for i,name in enumerate(expected[:6]):
            cfg={**settings['config'],'time':settings['moments'][i]}
            assert identity({'originId':record['originId'],'rendererVersion':'039','config':cfg})==settings['printArtworkIds'][i]
            reduced,metadata=check_png(archive.read(name),size)
            distances=[sum(ImageStat.Stat(ImageChops.difference(reduced,ref)).mean)/3 for ref in references]
            assert min(range(6),key=lambda j:distances[j])==i
            x,y=20+(i%3)*255,30+(i//3)*380
            sheet.paste(reduced,(x+20,y+20))
            draw.text((x+20,y+325),f'{i+1:02}  {names[i].title()}  {settings["moments"][i]:.2f}',fill='#eee9df')
            rows.append({**metadata,'name':name,'nearestPreview':names[i],'meanDifference':round(distances[i],2)})
        assert record['originId'] in archive.read('origin-record.txt').decode()
        single,individual=check_png((root/'proofs'/f'genesis-single-{label}.png').read_bytes(),size)
        report[label]={'archiveBytes':archive_path.stat().st_size,'originId':record['originId'],'collectionId':settings['collectionId'],'files':rows,'single':individual}
    sheet.save(root/f'genesis-collection-{label}.jpg',quality=90)
(root/'genesis-export-check.json').write_text(json.dumps(report,indent=2))
print(json.dumps({key:{'archiveBytes':value['archiveBytes'],'entries':len(value['files']),'nearestPreviewMatches':all(row['nearestPreview']==names[i] for i,row in enumerate(value['files']))} for key,value in report.items()},indent=2))

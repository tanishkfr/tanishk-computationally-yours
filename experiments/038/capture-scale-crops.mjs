import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir,writeFile,readFile } from 'node:fs/promises';
const root='experiments/038/evidence/parameters';
await mkdir(root+'/crops',{recursive:true});
const cfg=JSON.parse(await readFile('experiments/037/settings.json','utf8')).collectionA;
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=vulkan','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1280,height:900}});
try {
  await page.goto('http://127.0.0.1:8000/experiments/038/');
  await page.waitForFunction(() => window.studyState);
  for (const [name,x,y] of [['blue',1700,760],['orange',3400,3500]]) {
    for (const scale of [.6,1,1.5]) {
      const image=await page.evaluate(({cfg,x,y,scale})=>{
        const c=window.studyRenderCrop(4961,7016,x,y,900,900,{...cfg,markScale:scale});
        return c.toDataURL('image/png').split(',')[1];
      },{cfg,x,y,scale});
      await writeFile(root+'/crops/'+name+'-'+scale+'.png',Buffer.from(image,'base64'));
    }
  }
} finally { await browser.close(); }

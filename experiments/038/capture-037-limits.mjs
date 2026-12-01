import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
const root='experiments/038/evidence/parameters/before';
await mkdir(root,{recursive:true});
const cfg=JSON.parse(await readFile('experiments/037/settings.json','utf8')).collectionA;
const cases={richness:{time:.52,values:[.4,1.35]},attraction:{time:.22,values:[.65,1.35]},distortion:{time:.52,values:[0,1.5]},turbulence:{time:.22,values:[0,1.5]}};
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=vulkan','--ignore-gpu-blocklist']});
const page=await browser.newPage();
await page.goto('http://127.0.0.1:8000/experiments/037/');
await page.waitForFunction(() => window.studyRender && window.studyState);
for(const [name,entry] of Object.entries(cases)) {
  for(let i=0;i<entry.values.length;i++) {
    const b64=await page.evaluate(({cfg,name,time,value})=>{
      window.studyRender(1,{...cfg,time,[name]:value});
      return document.querySelector('#art').toDataURL('image/jpeg',.9).split(',')[1];
    },{cfg,name,time:entry.time,value:entry.values[i]});
    await writeFile(root+'/'+name+'-'+i+'.jpg',Buffer.from(b64,'base64'));
  }
}
await browser.close();

import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
const root='experiments/038/evidence/variants';
await mkdir(root,{recursive:true});
const settings=JSON.parse(await readFile('experiments/038/settings.json','utf8'));
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=vulkan','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1280,height:900}});
try {
  await page.goto('http://127.0.0.1:8000/experiments/038/');
  await page.waitForFunction(() => window.studyState);
  for (const composition of ['asymmetric','diagonal','streams','strata','cellular']) {
    const data=await page.evaluate(({cfg,composition})=>{
      window.studyRender(1,{...cfg,composition});
      return document.querySelector('#art').toDataURL('image/jpeg',.9).split(',')[1];
    },{cfg:settings.collectionA,composition});
    await writeFile(root+'/composition-'+composition+'.jpg',Buffer.from(data,'base64'));
  }
  for (const preset of settings.presets) {
    const data=await page.evaluate(cfg=>{
      window.studyRender(1,cfg);
      return document.querySelector('#art').toDataURL('image/jpeg',.9).split(',')[1];
    },preset.config);
    await writeFile(root+'/'+preset.name+'.jpg',Buffer.from(data,'base64'));
  }
} finally { await browser.close(); }

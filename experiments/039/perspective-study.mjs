import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
const folder='experiments/039/evidence/perspective';
await mkdir(folder,{recursive:true});
const settings=JSON.parse(await readFile('experiments/039/settings.json','utf8'));
const worlds=[{name:'collection-A',config:settings.collectionA},
  {name:'seed-14',config:{...settings.baseCfg,seed:14,composition:'auto',harmony:'auto'}},
  {name:'seed-23',config:{...settings.baseCfg,seed:23,composition:'auto',harmony:'auto'}}];
const depths=[1,1.15,1.25,1.35,1.5];
const times=[.22,.52,.81];
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=vulkan','--ignore-gpu-blocklist']});
const page=await browser.newPage();
await page.goto('http://127.0.0.1:8000/experiments/039/');
await page.waitForFunction(() => window.studyState);
for(const time of times) for(const world of worlds) for(const depth of depths) {
  const b64=await page.evaluate(({config,time,depth})=>{
    window.studyRender(1,{...config,time,depth});
    return document.querySelector('#art').toDataURL('image/jpeg',.85).split(',')[1];
  },{config:world.config,time,depth});
  await writeFile(`${folder}/${world.name}_t${time}_d${depth}.jpg`,Buffer.from(b64,'base64'));
}
await browser.close();
console.log('Captured',times.length*worlds.length*depths.length,'perspective frames');

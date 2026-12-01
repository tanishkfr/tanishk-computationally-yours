import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
const root='experiments/039/evidence/parameters';
await mkdir(root+'/raw',{recursive:true});
const settings=JSON.parse(await readFile('experiments/039/settings.json','utf8'));
const worlds=[
  {name:'collection-A',config:settings.collectionA},
  {name:'seed-14',config:{...settings.baseCfg,seed:14,composition:'auto',harmony:'auto'}},
  {name:'seed-23',config:{...settings.baseCfg,seed:23,composition:'auto',harmony:'auto'}},
];
const stageTime={regionScale:.52,dominance:.52,richness:.52,density:.52,diversity:.52,markScale:.52,depth:.52,attraction:.22,distortion:.52,turbulence:.22,destruction:.81,memory:1};
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=vulkan','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1280,height:900}});
page.setDefaultTimeout(120000);
const errors=[];
page.on('pageerror',e=>errors.push(String(e)));
try {
  await page.goto('http://127.0.0.1:8000/experiments/039/');
  await page.waitForFunction(() => window.studyState);
  const index=[];
  const selected=process.argv.slice(2);
  for (const [param,time] of Object.entries(stageTime).filter(([param]) => !selected.length || selected.includes(param))) {
    const input=page.locator('#'+param);
    const bounds=await input.evaluate(el=>({min:Number(el.min),max:Number(el.max),step:Number(el.step)}));
    const approved=settings.collectionA[param];
    const values=[bounds.min,(bounds.min+bounds.max)/2,approved,bounds.max].map(n=>Number(n.toFixed(2)));
    index.push({param,time,values,worlds:worlds.map(x=>x.name)});
    for (const world of worlds) {
      for (let i=0;i<values.length;i++) {
        const b64=await page.evaluate(({cfg,param,value,time})=>{
          window.studyRender(1,{...cfg,time,[param]:value});
          return document.querySelector('#art').toDataURL('image/jpeg',.9).split(',')[1];
        },{cfg:world.config,param,value:values[i],time});
        await writeFile(root+'/raw/'+param+'_'+world.name+'_'+i+'.jpg',Buffer.from(b64,'base64'));
      }
    }
    console.log(param+' captured');
  }
  await writeFile(root+'/index.json',JSON.stringify({index,errors},null,2));
} finally { await browser.close(); }

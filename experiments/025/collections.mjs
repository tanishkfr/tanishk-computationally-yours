import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
page.setDefaultTimeout(180000);
page.on('pageerror',error=>console.error('Browser error:',error));
await page.goto('http://127.0.0.1:8000/experiments/025/');
await page.waitForFunction(()=>window.studyState);
async function set(id,value){await page.locator(id).evaluate((input,next)=>{input.value=String(next);input.dispatchEvent(new Event('input'));},value);}
const times=[0,.12,.27,.6,.92,1];
const collections=[['primary',1,{}],['alternate-a',5,{abundance:1.1,richness:.9,depth:1.2}],['alternate-b',8,{abundance:.9,turbulence:1.2,richness:1.2,depth:.8}]];
const settings={artwork:'025',canvasMm:[420,594],previewPixels:[420,594],palette:'full',composition:'auto',controls:{abundance:1,attraction:1,distortion:1,turbulence:1,complexity:1,erosion:1,diversity:1,richness:1,depth:1,memory:1},collections:[]};
for(const [name,seed,overrides] of collections){
  await set('#seed',seed);
  await page.evaluate(overrides=>{
    for(const id of ['abundance','attraction','distortion','turbulence','complexity','erosion','diversity','richness','depth','memory'])document.querySelector(`#${id}`).value=String(overrides[id]??1);
    window.studyRender();
  },overrides);
  const states=[];
  const seriesTimes=seed===8?[0,.12,.27,.6,.9,1]:times;
  for(let i=0;i<seriesTimes.length;i++){
    await set('#time',seriesTimes[i]);
    const path=`${name}-${String(i+1).padStart(2,'0')}.jpg`;
    const data=await page.evaluate(()=>document.querySelector('#art').toDataURL('image/jpeg',.89).split(',')[1]);
    await writeFile(`experiments/025/${path}`,Buffer.from(data,'base64'));
    const state=await page.evaluate(()=>window.studyState);
    states.push({print:['Existence','Desire','Attraction','Everything','Consumption','Nothing'][i],time:seriesTimes[i],file:path,active:state.active,consumed:state.consumed,horizonMm:state.horizon});
    console.log(name,path,state.active,state.horizon.toFixed(1));
  }
  settings.collections.push({name,seed,overrides,prints:states});
}
await writeFile('experiments/025/settings.json',JSON.stringify(settings,null,2)+'\n');
await browser.close();

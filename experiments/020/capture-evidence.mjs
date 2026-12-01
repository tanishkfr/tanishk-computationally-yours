import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
page.setDefaultTimeout(180000);
page.on('pageerror',error=>console.error('Browser error:',error));
await page.goto('http://127.0.0.1:8000/experiments/020/',{timeout:180000});
await page.waitForFunction(()=>window.studyState);
async function set(id,value){await page.locator(id).evaluate((input,next)=>{input.value=String(next);input.dispatchEvent(new Event('input'));},value);}
async function save(name,scale){
  const data=await page.evaluate(scale=>{if(scale)window.studyRender(scale);return document.querySelector('#art').toDataURL().split(',')[1];},scale);
  await writeFile(`experiments/020/${name}`,Buffer.from(data,'base64'));
  if(scale)await page.evaluate(()=>window.studyRender());
  console.log(name,await page.evaluate(()=>({seed:window.studyState.seed,time:window.studyState.time,horizon:window.studyState.horizon.toFixed(1)})));
}
await set('#time',.68);
for(const seed of [1,2,3,4,5,6,7,8]){await set('#seed',seed);await save(`seed-${seed}.png`);}
await set('#seed',1);
for(const palette of ['ember','solar','bio','ultraviolet','fossil','chromatic']){await set('#palette',palette);await save(`palette-${palette}.png`);}
await set('#palette','ember');
const moments=[0,.08,.16,.25,.34,.43,.52,.61,.68,.75,.82,.88,.93,1];
for(const time of moments){await set('#time',time);await save(`time-${time}.png`);}
await set('#time',.68);
for(const seed of [1,3]){await set('#seed',seed);await save(`native-seed-${seed}.png`,3);}
await browser.close();

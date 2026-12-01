import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1400,height:900}});
page.on('pageerror',error=>console.error('Browser error:',error));
await page.goto('http://127.0.0.1:8000/experiments/021/');
await page.waitForFunction(()=>window.studyState);
async function set(id,value){await page.locator(id).evaluate((input,next)=>{input.value=String(next);input.dispatchEvent(new Event('input'));},value);}
async function save(name,scale=1){
  const result=await page.evaluate(scale=>{const start=performance.now();window.studyRender(scale);return{data:document.querySelector('#art').toDataURL('image/png').split(',')[1],ms:performance.now()-start,state:window.studyState};},scale);
  await writeFile(`experiments/021/${name}`,Buffer.from(result.data,'base64'));
  console.log(name,Math.round(result.ms)+' ms',result.state.active,result.state.consumed,result.state.horizon.toFixed(1));
}
for(const seed of [1,2,3,4,5,6]){await set('#seed',seed);await save(`seed-${seed}.png`);}
await set('#seed',1);
for(const time of [0,.15,.3,.45,.62,.75,.85,.93,1]){await set('#time',time);await save(`time-${time}.png`);}
await set('#time',.62);await save('native-seed-1.png',3);
for(const palette of ['electric','crimson','garden','ultramarine','gold']){await set('#palette',palette);await save(`palette-${palette}.png`);}
await browser.close();

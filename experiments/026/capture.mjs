import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
page.setDefaultTimeout(180000);
page.on('pageerror',error=>console.error('Browser error:',error));
await page.goto('http://127.0.0.1:8000/experiments/026/');
await page.waitForFunction(()=>window.studyState);
async function set(id,value){await page.locator(id).evaluate((input,next)=>{input.value=String(next);input.dispatchEvent(new Event('input'));},value);}
async function save(name,scale=1){
  const data=await page.evaluate(scale=>{window.studyRender(scale);return document.querySelector('#art').toDataURL().split(',')[1];},scale);
  await writeFile(`experiments/026/${name}`,Buffer.from(data,'base64'));
  console.log(name,await page.evaluate(()=>({time:window.studyState.time,horizon:window.studyState.horizon.toFixed(1),active:window.studyState.active,ms:window.studyState.renderMs.toFixed(0)})));
}
const pass=process.argv[2]||'pass1';
for(const t of pass==='pass1'?[.1,.3,.48,.6,.7,.8,.92,1]:[.6]){await set('#time',t);await save(`${pass}-time-${t}.png`,['pass5','pass6'].includes(pass)?3:1);}
await page.screenshot({path:'experiments/026/press-desktop.png'});
await browser.close();

\n
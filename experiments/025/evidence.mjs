import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
page.setDefaultTimeout(180000);
page.on('pageerror',error=>console.error('Browser error:',error));
await page.goto('http://127.0.0.1:8000/experiments/025/');
await page.waitForFunction(()=>window.studyState);
async function set(id,value){await page.locator(id).evaluate((input,next)=>{input.value=String(next);input.dispatchEvent(new Event('input'));},value);}
async function save(name){
  const data=await page.evaluate(()=>document.querySelector('#art').toDataURL('image/jpeg',.9).split(',')[1]);
  await writeFile(`experiments/025/${name}`,Buffer.from(data,'base64'));
  console.log(name,await page.evaluate(()=>({seed:window.studyState.seed,time:window.studyState.time,active:window.studyState.active,horizon:window.studyState.horizon.toFixed(1),ms:window.studyState.renderMs.toFixed(0)})));
}
if(process.argv[2]!=='curate'){
  await set('#time',.6);
  for(let seed=1;seed<=8;seed++){await set('#seed',seed);await save(`seed-${seed}.jpg`);}
  await set('#seed',1);
  for(const time of [0,.07,.15,.22,.32,.44,.52,.6,.68,.76,.84,.9,.96,1]){await set('#time',time);await save(`moment-${time}.jpg`);}
}else{
  for(const time of [.12,.27,.91,.93,.94,.95]){await set('#time',time);await save(`moment-${time}.jpg`);}
}
await page.screenshot({path:'experiments/025/press-desktop.png'});
await browser.close();

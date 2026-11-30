import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1320,height:1500},deviceScaleFactor:1});
page.on('pageerror',error=>console.error(error));
await page.goto('http://127.0.0.1:8000/experiments/015/');
await page.waitForFunction(()=>window.studyState);
const canvas=page.locator('#art');
async function set(id,value){await page.locator(id).evaluate((input,v)=>{input.value=v;input.dispatchEvent(new Event('input'));},value);}
async function full(path){const url=await page.evaluate(()=>document.querySelector('#art').toDataURL());await writeFile(path,Buffer.from(url.slice(url.indexOf(',')+1),'base64'));}
async function digest(){const url=await page.evaluate(()=>document.querySelector('#art').toDataURL());return createHash('sha256').update(url).digest('hex');}

for(const seed of [1,2,3,4]){
  await set('#seed',seed);await canvas.screenshot({path:`experiments/015/seed-${seed}.png`});
  if(seed===1||seed===3||seed===4)await full(`experiments/015/full-seed-${seed}.png`);
  console.log('seed',await page.evaluate(()=>window.studyState));
}
await set('#seed',1);
const states=[];
for(const time of [0,.2,.4,.6,.76,.85,.93,1]){
  await set('#time',time);await canvas.screenshot({path:`experiments/015/time-${time}.png`});
  const state=await page.evaluate(()=>window.studyState);states.push(state);console.log('time',state);
}
await set('#time',.76);const original=await digest();
await set('#time',.3);await set('#time',.76);
if(await digest()!==original)throw new Error('Seeking changed the same seed and time');
await set('#seed',2);
if(await digest()===original)throw new Error('Different seeds produced the same image');
if(states.some(s=>s.active+s.pending+s.consumed!==s.total))throw new Error('Material ledger changed');
if(states.some((s,i)=>i>0&&s.consumed<states[i-1].consumed))throw new Error('Consumption went backwards');
if(states.at(-1).active!==0||states.at(-1).pending!==0)throw new Error('Matter survived the ending');
console.log('Checks: seek reproducibility, seed variation, fixed inventory, monotonic consumption, exhaustion passed');
await set('#seed',1);await set('#time',.76);
for(const palette of ['ember','orchid','mineral']){
  await page.locator('#palette').selectOption(palette);
  await canvas.screenshot({path:`experiments/015/palette-${palette}.png`});
}
await browser.close();

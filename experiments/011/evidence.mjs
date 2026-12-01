import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const dir='experiments/011'; mkdirSync(`${dir}/frames`,{recursive:true});
const browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1200,height:1400}});
page.on('pageerror',e=>console.error(e));await page.goto('http://127.0.0.1:8000/experiments/011/');await page.waitForFunction(()=>window.studyState);
async function set(seed,time){await page.locator('#seed').fill(String(seed));await page.locator('#time').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input'))},time);}
async function save(path,width){const data=await page.evaluate(w=>{const c=document.createElement('canvas');c.width=w;c.height=Math.round(w*594/420);c.getContext('2d').drawImage(document.querySelector('#art'),0,0,c.width,c.height);return c.toDataURL().split(',')[1]},width);writeFileSync(path,Buffer.from(data,'base64'));}
for(let seed=1;seed<=20;seed++){await set(seed,.48);await save(`${dir}/frames/seed-${seed}.png`,210);if([1,4,9].includes(seed))await save(`${dir}/art-seed-${seed}.png`,1260);}
for(let i=0;i<36;i++){await set(1,i/35);await save(`${dir}/frames/frame-${String(i).padStart(2,'0')}.png`,420);}
await set(1,.48);const a=await page.evaluate(()=>document.querySelector('#art').toDataURL());await set(1,.2);await set(1,.48);const b=await page.evaluate(()=>document.querySelector('#art').toDataURL());console.log('Canvas seeking byte-identical:',a===b);await set(2,.48);console.log('Different seed changes image:',a!==await page.evaluate(()=>document.querySelector('#art').toDataURL()));
await browser.close();

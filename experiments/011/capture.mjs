import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
const browser=await chromium.launch({headless:true}); const page=await browser.newPage({viewport:{width:1200,height:1400}});
page.on('pageerror', e=>console.error(e));
await page.goto('http://127.0.0.1:8000/experiments/011/'); await page.waitForFunction(()=>window.studyState);
for (const seed of [1,2,3,4,5,6]) { await page.locator('#seed').fill(String(seed)); await page.locator('#art').screenshot({path:`experiments/011/seed-${seed}.png`}); }
for (const time of [0,.2,.4,.6,.8,1]) {await page.locator('#seed').fill('1'); await page.locator('#time').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input'))},time); await page.locator('#art').screenshot({path:`experiments/011/time-${time}.png`}); console.log(time,await page.evaluate(()=>window.studyState));}
await browser.close();





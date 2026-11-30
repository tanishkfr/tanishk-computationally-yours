import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1320,height:1500}});
page.on('pageerror',error=>console.error(error));
await page.goto('http://127.0.0.1:8000/experiments/013/growth.html');
await page.waitForFunction(()=>window.studyState);
for(const seed of [1,2,3,4]){await page.locator('#seed').fill(String(seed));await page.locator('#art').screenshot({path:`experiments/013/growth-seed-${seed}.png`});console.log(await page.evaluate(()=>window.studyState));}
await browser.close();

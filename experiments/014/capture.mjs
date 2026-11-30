import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1320,height:1500},deviceScaleFactor:1});
page.on('pageerror',error=>console.error(error));
await page.goto('http://127.0.0.1:8000/experiments/014/');
await page.waitForFunction(()=>window.studyState);
for(const seed of [1,2,3,4]) {
  await page.locator('#seed').fill(String(seed));
  await page.locator('#art').screenshot({path:`experiments/014/seed-${seed}.png`});
  console.log(await page.evaluate(()=>window.studyState));
}
for(const time of [0,.25,.5,.76,.9,1]) {
  await page.locator('#seed').fill('1');
  await page.locator('#time').evaluate((input,value)=>{input.value=value;input.dispatchEvent(new Event('input'));},time);
  await page.locator('#art').screenshot({path:`experiments/014/time-${time}.png`});
  console.log(await page.evaluate(()=>window.studyState));
}
await page.locator('#time').evaluate(input=>{input.value=.76;input.dispatchEvent(new Event('input'));});
for(const palette of ['ember','orchid','mineral'])for(const ground of ['dark','paper']) {
  await page.locator('#palette').selectOption(palette);
  await page.locator('#ground').selectOption(ground);
  await page.locator('#art').screenshot({path:`experiments/014/${palette}-${ground}.png`});
}
await browser.close();

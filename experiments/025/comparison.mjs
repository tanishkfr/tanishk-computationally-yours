import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';

const browser=await chromium.launch({headless:true});
for(const [experiment,palette] of [['020','chromatic'],['024','electric'],['025','full']]){
  const page=await browser.newPage({viewport:{width:1400,height:900}});
  page.setDefaultTimeout(180000);
  await page.goto(`http://127.0.0.1:8000/experiments/${experiment}/`);
  await page.waitForFunction(()=>window.studyState);
  await page.locator('#seed').evaluate(input=>{input.value='1';input.dispatchEvent(new Event('input'));});
  await page.locator('#time').evaluate(input=>{input.value='0.6';input.dispatchEvent(new Event('input'));});
  await page.locator('#palette').evaluate((input,palette)=>{input.value=palette;input.dispatchEvent(new Event('input'));},palette);
  const data=await page.evaluate(()=>document.querySelector('#art').toDataURL('image/jpeg',.9).split(',')[1]);
  await writeFile(`experiments/025/comparison-${experiment}.jpg`,Buffer.from(data,'base64'));
  console.log(experiment,await page.evaluate(()=>window.studyState));
  await page.close();
}
await browser.close();

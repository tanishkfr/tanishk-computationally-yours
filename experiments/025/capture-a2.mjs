import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { stat } from 'node:fs/promises';

const seed=Number(process.argv[2]||1),time=Number(process.argv[3]||.6);
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
page.setDefaultTimeout(1200000);
page.on('pageerror',error=>console.error('Browser error:',error));
await page.goto('http://127.0.0.1:8000/experiments/025/');
await page.waitForFunction(()=>window.studyState);
async function set(id,value){await page.locator(id).evaluate((input,next)=>{input.value=String(next);input.dispatchEvent(new Event('input'));},value);}
await set('#seed',seed);await set('#time',time);
await page.locator('#export-size').selectOption('11.811');
const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#download').click()]);
const path=`experiments/025/a2-seed-${seed}-time-${time}.png`;
await download.saveAs(path);
console.log(JSON.stringify({path,filename:download.suggestedFilename(),bytes:(await stat(path)).size,state:await page.evaluate(()=>window.studyState)}));
await browser.close();

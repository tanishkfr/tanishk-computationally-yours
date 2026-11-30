import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { stat } from 'node:fs/promises';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
page.setDefaultTimeout(180000);
await page.goto('http://127.0.0.1:8000/experiments/023/');
await page.waitForFunction(()=>window.studyState);
await page.locator('#export-size').selectOption('11.811');
const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#download').click()]);
const path='experiments/023/a2-seed-1.png';
await download.saveAs(path);
console.log(JSON.stringify({path,filename:download.suggestedFilename(),bytes:(await stat(path)).size}));
await browser.close();

import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir } from 'node:fs/promises';

const out='experiments/041/evidence/genesis';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=vulkan','--ignore-gpu-blocklist']});
const context=await browser.newContext({viewport:{width:1366,height:768},recordVideo:{dir:out,size:{width:1366,height:768}}});
const page=await context.newPage();
try {
  await page.goto('http://127.0.0.1:8000/experiments/041/');
  await page.waitForFunction(()=>window.press41?.getGenesis());
  await page.waitForTimeout(700);
  await page.locator('#genesis-mode').selectOption('Moment');
  await page.waitForTimeout(550);
  await page.locator('#capture-moment').click();
  await page.waitForFunction(()=>window.press41.getGenesis().mode==='Moment');
  await page.waitForTimeout(900);
  await page.locator('#origin-open').click();
  await page.waitForTimeout(1100);
  await page.locator('#origin-dialog .dialog-close').click();
  await page.locator('[data-target="material-heading"]').click();
  await page.locator('#density').fill('0.69');
  await page.waitForTimeout(850);
  await page.locator('[data-target="universe-heading"]').click();
  await page.locator('#genesis-mode').selectOption('Daily');
  await page.waitForTimeout(550);
  await page.locator('#discover-daily').click();
  await page.waitForFunction(()=>window.press41.getGenesis().mode==='Daily');
  await page.waitForTimeout(950);
  await page.locator('#collection-tab').click();
  await page.waitForFunction(()=>document.querySelectorAll('#collection-grid img').length===6 && [...document.querySelectorAll('#collection-grid img')].every(img=>img.complete));
  await page.waitForTimeout(1200);
} finally {
  const video=page.video();
  await context.close();
  await video.saveAs(`${out}/genesis-interaction.webm`);
  await browser.close();
}
console.log(`${out}/genesis-interaction.webm`);

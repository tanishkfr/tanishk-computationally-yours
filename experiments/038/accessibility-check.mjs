import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=vulkan','--ignore-gpu-blocklist']});
const reports={};
for (const width of [1440,390]) {
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.goto('http://127.0.0.1:8000/experiments/038/');
  await page.waitForFunction(() => window.press38 && window.studyState);
  await page.addScriptTag({path:'C:/AI Workspace/creative/browser/node_modules/axe-core/axe.min.js'});
  const run=async key => {const result=await page.evaluate(() => axe.run(document)); reports[key]=result.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,nodes:v.nodes.map(n=>n.target)}));};
  await run(width+'-initial');
  if (width===390) {await page.locator('#controls-toggle').click();await run('390-controls-open');}
  await page.locator('#collection-tab').click();
  await page.waitForFunction(() => [...document.querySelectorAll('.print-card img')].every(img=>img.complete&&img.naturalWidth));
  await run(width+'-collection');
  await page.locator('#export-open').click();await run(width+'-export');
  await page.close();
}
await browser.close();
await writeFile('experiments/038/evidence/accessibility.json',JSON.stringify(reports,null,2));
console.log(JSON.stringify(reports,null,2));

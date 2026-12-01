import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';

const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=vulkan','--ignore-gpu-blocklist']});
try {
  for(const [name,query] of [['baseline',''],['engraved','?material=1'],['mineral','?material=0']]) {
    const page=await browser.newPage({viewport:{width:1366,height:768}});
    await page.goto(`http://127.0.0.1:8000/experiments/040/${query}`);
    await page.waitForFunction(()=>window.studyRenderCrop);
    await page.evaluate(()=>window.studyRenderCrop(4961,7016,0,3000,1024,1024));
    const data=await page.locator('#art').evaluate(el=>el.toDataURL('image/png').split(',')[1]);
    await writeFile(`experiments/041/evidence/visual/contour-${name}.png`,Buffer.from(data,'base64'));
    await page.close();
  }
  console.log('Captured approved baseline and forced material crops at native A2 sampling.');
} finally { await browser.close(); }

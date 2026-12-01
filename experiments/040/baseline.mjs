import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=vulkan','--ignore-gpu-blocklist']});
const result={};
await mkdir('experiments/040/evidence/before',{recursive:true});
try {
  for(const version of ['039','040']) {
    const page=await browser.newPage({viewport:{width:1366,height:768}});
    await page.goto('http://127.0.0.1:8000/experiments/'+version+'/');
    await page.waitForFunction(() => window.studyState);
    const data=await page.locator('#art').evaluate(el=>el.toDataURL('image/png').split(',')[1]);
    result[version]=createHash('sha256').update(data).digest('hex');
    await page.screenshot({path:'experiments/040/evidence/before/desktop-'+version+'.png',fullPage:true});
    await page.close();
  }
  result.match=result['039']===result['040'];
  await writeFile('experiments/040/evidence/baseline.json',JSON.stringify(result,null,2));
  console.log(result);
  if(!result.match) process.exitCode=1;
} finally {await browser.close();}

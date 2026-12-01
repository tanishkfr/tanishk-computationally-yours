import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
try{
  await page.goto('http://127.0.0.1:8000/experiments/026/?mono=1');
  await page.waitForFunction(()=>window.studyState);
  for(const depth of [0,1,1.6]){
    const jpg=await page.evaluate(depth=>{
      document.querySelector('#depth').value=String(depth);
      window.studyRender();
      return document.querySelector('#art').toDataURL('image/jpeg',.9).split(',')[1];
    },depth);
    await writeFile(`experiments/026/monochrome-depth-${depth}.jpg`,Buffer.from(jpg,'base64'));
  }
}finally{await browser.close();}

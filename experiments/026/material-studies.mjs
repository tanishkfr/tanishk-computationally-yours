import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
page.setDefaultTimeout(180000);
try{
  for(const [kind,name] of ['membrane','crystal','pigment','network'].entries()){
    await page.goto(`http://127.0.0.1:8000/experiments/026/?material=${kind}`);
    await page.waitForFunction(()=>window.studyState);
    const data=await page.evaluate(()=>{window.studyRender(1.5);return document.querySelector('#art').toDataURL('image/jpeg',.9).split(',')[1];});
    await writeFile(`experiments/026/material-${name}.jpg`,Buffer.from(data,'base64'));
    console.log(name,await page.evaluate(()=>window.studyState.renderMs));
  }
}finally{await browser.close();}

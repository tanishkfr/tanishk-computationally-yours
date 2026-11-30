import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
page.setDefaultTimeout(180000);
const results=[];
try{
  for(const [label,path] of [['025 baseline','025/'],['026 exact','026/'],['026 approximate','026/?fast=1']]){
    await page.goto(`http://127.0.0.1:8000/experiments/${path}`);
    await page.waitForFunction(()=>window.studyState);
    const timings=[];
    for(const scale of [1,.5,1.5,1]){
      const result=await page.evaluate(scale=>{
        window.studyRender(scale);
        return{ms:window.studyState.renderMs,png:document.querySelector('#art').toDataURL().split(',')[1]};
      },scale);
      timings.push({scale,ms:Math.round(result.ms)});
      if(scale===1)await writeFile(`experiments/026/benchmark-${label.replaceAll(' ','-')}.png`,Buffer.from(result.png,'base64'));
    }
    results.push({label,timings});
  }
  await writeFile('experiments/026/benchmark.json',JSON.stringify(results,null,2)+'\n');
  console.log(JSON.stringify(results));
}finally{await browser.close();}

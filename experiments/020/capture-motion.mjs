import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir, writeFile } from 'node:fs/promises';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage();
await page.goto('http://127.0.0.1:8000/experiments/020/',{timeout:120000});
await page.waitForFunction(()=>window.studyState,{timeout:120000});
await mkdir('experiments/020/motion-frames',{recursive:true});
for(let i=0;i<=40;i++){
  const time=i/40;
  const data=await page.evaluate(value=>{
    const input=document.querySelector('#time');input.value=String(value);
    window.studyRender(.75);
    return document.querySelector('#art').toDataURL().split(',')[1];
  },time);
  await writeFile(`experiments/020/motion-frames/frame-${String(i).padStart(2,'0')}.png`,Buffer.from(data,'base64'));
  console.log(i,time.toFixed(3));
}
await browser.close();

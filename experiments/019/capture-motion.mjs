import {chromium} from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import {mkdir,writeFile} from 'node:fs/promises';

const folder='experiments/019/motion-frames';
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1100,height:1200}});
page.on('pageerror',error=>console.error(error));
await page.goto('http://127.0.0.1:8000/experiments/019/');
await page.waitForFunction(()=>window.studyState);
for(let i=0;i<=30;i++){
  await page.locator('#time').evaluate((input,value)=>{input.value=value;input.dispatchEvent(new Event('input'));},i/30);
  const url=await page.evaluate(()=>document.querySelector('#art').toDataURL());
  await writeFile(`${folder}/frame-${String(i).padStart(2,'0')}.png`,Buffer.from(url.slice(url.indexOf(',')+1),'base64'));
  console.log('frame',i);
}
await browser.close();

import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { stat,readFile,writeFile } from 'node:fs/promises';

const times=[0,.12,.27,.6,.84,1];
const selected=process.argv[2]==='all'?[0,1,2,3,4,5]:[Number(process.argv[2]||4)-1];
const browser=await chromium.launch({headless:true});
for(const i of selected){
  if(i<0||i>5)throw new Error('Print index must be 1–6 or all');
  const path=`experiments/026/a2-primary-${String(i+1).padStart(2,'0')}.jpg`;
  if(process.argv[2]==='all'){
    try{console.log(JSON.stringify({path,bytes:(await stat(path)).size,skipped:true}));continue;}catch{}
  }
  const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
  page.setDefaultTimeout(1200000);
  page.on('pageerror',error=>console.error('Browser error:',error));
  await page.goto('http://127.0.0.1:8000/experiments/026/');
  await page.waitForFunction(()=>window.studyState);
  await page.locator('#time').evaluate((input,t)=>{input.value=String(t);input.dispatchEvent(new Event('input'));},times[i]);
  const start=performance.now();
  const [download]=await Promise.all([
    page.waitForEvent('download'),
    page.evaluate(async()=>{
      window.studyRender(11.811);
      const canvas=document.querySelector('#art');
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.98));
      const url=URL.createObjectURL(blob),link=document.createElement('a');
      link.href=url;link.download='a2-print.jpg';link.click();
    })
  ]);
  await download.saveAs(path);
  const bytes=await readFile(path);
  if(bytes.toString('ascii',6,11)!=='JFIF\0')throw new Error('Expected JFIF header for density metadata');
  bytes[13]=1;bytes.writeUInt16BE(300,14);bytes.writeUInt16BE(300,16);
  await writeFile(path,bytes);
  console.log(JSON.stringify({path,time:times[i],bytes:(await stat(path)).size,seconds:((performance.now()-start)/1000).toFixed(1)}));
  await page.close();
}
await browser.close();

\n
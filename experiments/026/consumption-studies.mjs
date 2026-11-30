import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
try{
  await page.goto('http://127.0.0.1:8000/experiments/026/');
  await page.waitForFunction(()=>window.studyState);
  for(const time of [.84,.86,.88,.9]){
    const {state,jpg}=await page.evaluate(time=>{
      document.querySelector('#time').value=String(time);
      window.studyRender();
      return{state:window.studyState,jpg:document.querySelector('#art').toDataURL('image/jpeg',.9).split(',')[1]};
    },time);
    await writeFile(`experiments/026/consumption-${time}.jpg`,Buffer.from(jpg,'base64'));
    console.log(time,{active:state.active,consumed:state.consumed,horizon:state.horizon});
  }
}finally{await browser.close();}

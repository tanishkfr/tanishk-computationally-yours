import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
page.setDefaultTimeout(180000);
await page.goto('http://127.0.0.1:8000/experiments/025/');
await page.waitForFunction(()=>window.studyState);
async function set(id,value){await page.locator(id).evaluate((input,next)=>{input.value=String(next);input.dispatchEvent(new Event('input'));},value);}
async function save(name){
  const data=await page.evaluate(()=>document.querySelector('#art').toDataURL('image/jpeg',.9).split(',')[1]);
  await writeFile(`experiments/025/${name}`,Buffer.from(data,'base64'));
  console.log(name,await page.evaluate(()=>window.studyState.renderMs.toFixed(0)));
}
await set('#time',.6);
for(const id of process.argv[2]==='palette'?[]:['abundance','diversity','richness','depth','attraction','turbulence']){
  const input=page.locator(`#${id}`),min=await input.getAttribute('min'),max=await input.getAttribute('max');
  for(const [label,value] of [['min',min],['default',1],['max',max]]){await set(`#${id}`,value);await save(`${id}-${label}.jpg`);}
  await set(`#${id}`,1);
}
for(const palette of ['full','mineral','ember','nocturne']){await set('#palette',palette);await save(`palette-${palette}.jpg`);}
await browser.close();

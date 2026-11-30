import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
page.setDefaultTimeout(180000);
const errors=[];page.on('pageerror',error=>errors.push(String(error)));
try{
  await page.goto('http://127.0.0.1:8000/experiments/026/');
  await page.waitForFunction(()=>window.studyState);
  await page.screenshot({path:'experiments/026/press-desktop.png'});
  const first=await page.evaluate(()=>document.querySelector('#art').toDataURL());
  await page.evaluate(()=>window.studyRender());
  const repeat=await page.evaluate(()=>document.querySelector('#art').toDataURL());
  assert.equal(repeat,first,'repeat render changed pixels');
  await page.locator('#time').evaluate(el=>{el.value='.25';window.studyRender();});
  await page.locator('#time').evaluate(el=>{el.value='.6';window.studyRender();});
  const sought=await page.evaluate(()=>document.querySelector('#art').toDataURL());
  assert.equal(sought,first,'seeking back changed pixels');
  const summaries=[];
  for(let seed=1;seed<=8;seed++){
    const result=await page.evaluate(seed=>{
      document.querySelector('#seed').value=String(seed);
      window.studyRender(.5);
      const states=Array.from({length:51},(_,i)=>window.studyMath.stateAt(i/50));
      const total=states[0].total;
      return{seed,total,valid:states.every((s,i)=>s.active+s.waiting+s.consumed===total&&s.active>=0&&
        (!i||s.consumed>=states[i-1].consumed&&s.horizon>=states[i-1].horizon-.001)),
        final:states.at(-1).active,canvas:document.querySelector('#art').toDataURL().split(',')[1]};
    },seed);
    assert(result.valid&&result.final===0,`ledger failed for seed ${seed}`);
    summaries.push({seed,total:result.total,hash:createHash('sha256').update(result.canvas).digest('hex')});
  }
  assert.equal(new Set(summaries.map(s=>s.hash)).size,8,'seed images did not all differ');
  await page.locator('#seed').evaluate(el=>{el.value='1';window.studyRender();});
  await page.locator('#present').click();
  assert(await page.locator('body').evaluate(el=>el.classList.contains('presenting')));
  await page.keyboard.press('Escape');
  assert(!(await page.locator('body').evaluate(el=>el.classList.contains('presenting'))));
  for(const width of [390,320]){
    await page.setViewportSize({width,height:850});
    await page.screenshot({path:`experiments/026/press-${width}.png`,fullPage:true});
  }
  assert.equal(errors.length,0,errors.join('\n'));
  console.log(JSON.stringify({seeds:summaries.map(({seed,total})=>({seed,total})),repeat:true,seeking:true,errors}));
}finally{await browser.close();}

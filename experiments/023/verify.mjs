import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
const errors=[];page.on('pageerror',error=>errors.push(error.message));
await page.goto('http://127.0.0.1:8000/experiments/023/');
await page.waitForFunction(()=>window.studyState);
const result=await page.evaluate(()=>{
  const failures=[];
  for(const seed of [1,2,3,7])for(const attraction of [.6,1,1.45])for(const turbulence of [0,1.8]){
    document.querySelector('#seed').value=String(seed);
    document.querySelector('#attraction').value=String(attraction);
    document.querySelector('#turbulence').value=String(turbulence);
    let previous=-1,lastRadius=-1;
    for(let i=0;i<=40;i++){
      document.querySelector('#time').value=String(i/40);window.studyRender();
      const s=window.studyState;
      if(s.consumed<previous||s.horizon<lastRadius||s.waiting+s.active+s.consumed!==s.total||i===40&&s.active!==0)
        failures.push({seed,attraction,turbulence,step:i,state:s});
      previous=s.consumed;lastRadius=s.horizon;
    }
  }
  return failures;
});
assert.equal(result.length,0,JSON.stringify(result.slice(0,2)));
async function frame(seed,time){
  return page.evaluate(({seed,time})=>{document.querySelector('#seed').value=String(seed);document.querySelector('#time').value=String(time);document.querySelector('#attraction').value='1';document.querySelector('#turbulence').value='1';window.studyRender();return document.querySelector('#art').toDataURL();},{seed,time});
}
const a=createHash('sha256').update(await frame(1,.62)).digest('hex');
await frame(1,1);
const b=createHash('sha256').update(await frame(1,.62)).digest('hex');
const c=createHash('sha256').update(await frame(2,.62)).digest('hex');
assert.equal(a,b,'Seeking to the same seed and time changed the image');
assert.notEqual(a,c,'Different seeds produced identical images');
await page.locator('#reset').click();
assert.equal(await page.locator('#seed').inputValue(),'1');
assert.equal(await page.locator('#palette').inputValue(),'electric');
await page.locator('#present').click();
assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('presenting')),true);
await page.keyboard.press('Escape');
assert.equal(await page.locator('body').evaluate(el=>el.classList.contains('presenting')),false);
for(const width of [390,320]){
  await page.setViewportSize({width,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`Horizontal overflow at ${width}px`);
}
await page.setViewportSize({width:1440,height:1000});
const motion=await page.evaluate(async()=>{
  document.querySelector('#time').value='0';window.studyRender();
  let redraws=0;const context=document.querySelector('#art').getContext('2d'),original=context.fillRect.bind(context);
  context.fillRect=(...args)=>{redraws++;return original(...args);};
  const start=performance.now();
  document.querySelector('#play').click();
  await new Promise(resolve=>setTimeout(resolve,3000));
  document.querySelector('#play').click();
  const elapsedMs=performance.now()-start;
  context.fillRect=original;
  return{redraws,elapsedMs,fps:redraws*1000/elapsedMs,time:window.studyState.time};
});
assert.ok(motion.redraws>=30,`Playback rendered only ${motion.redraws} frames in three seconds`);
assert.ok(Math.abs(motion.time-motion.elapsedMs/22000)<.005,`Playback time drifted from wall time: ${JSON.stringify(motion)}`);
assert.deepEqual(errors,[]);
console.log(JSON.stringify({ledgerCases:24,timelineSamples:984,seekRepeat:true,seedVariation:true,presentation:true,responsiveWidths:[390,320],playback:motion,pageErrors:errors},null,2));
await browser.close();

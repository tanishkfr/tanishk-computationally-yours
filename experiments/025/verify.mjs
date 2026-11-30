import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
page.setDefaultTimeout(180000);
const errors=[];page.on('pageerror',error=>errors.push(String(error)));
await page.goto('http://127.0.0.1:8000/experiments/025/');
await page.waitForFunction(()=>window.studyState);
const result=await page.evaluate(()=>{
  const states=Array.from({length:51},(_,i)=>window.studyMath.stateAt(i/50));
  const total=states[0].total;
  const ledger=states.every(s=>s.active+s.consumed+s.waiting===total&&s.active>=0);
  const monotonic=states.every((s,i)=>i===0||(s.consumed>=states[i-1].consumed&&s.horizon>=states[i-1].horizon-.001));
  const canvas=document.querySelector('#art'),ctx=canvas.getContext('2d'),data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  const {sink}=window.studyMath.world,h=window.studyState.horizon;
  let outside=0,coloured=0;
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
    if(Math.hypot(x-sink[0],y-sink[1])<=h)continue;
    outside++;const i=(y*canvas.width+x)*4,r=data[i],g=data[i+1],b=data[i+2];
    if(Math.max(r,g,b)>35&&Math.max(r,g,b)-Math.min(r,g,b)>15)coloured++;
  }
  return{total,ledger,monotonic,final:states.at(-1),coverage:coloured/outside,renderMs:window.studyState.renderMs};
});
assert(result.ledger&&result.monotonic,'inventory or horizon changed non-monotonically');
assert.equal(result.final.active,0);
const first=await page.evaluate(()=>document.querySelector('#art').toDataURL());
await page.evaluate(()=>window.studyRender());
const second=await page.evaluate(()=>document.querySelector('#art').toDataURL());
assert.equal(first,second,'render differed when repeated');
for(let seed=1;seed<=8;seed++){
  await page.locator('#seed').evaluate((input,seed)=>{input.value=String(seed);input.dispatchEvent(new Event('input'));},seed);
  const sample=await page.evaluate(()=>{
    const states=Array.from({length:51},(_,i)=>window.studyMath.stateAt(i/50)),total=states[0].total;
    return{seed:window.studyState.seed,ok:states.every((s,i)=>s.active+s.waiting+s.consumed===total&&s.horizon>=23&&(!i||s.consumed>=states[i-1].consumed&&s.horizon>=states[i-1].horizon-.001)),final:states.at(-1).active};
  });
  assert(sample.ok&&sample.final===0,`inventory failed for seed ${seed}`);
}
await page.locator('#seed').evaluate(input=>{input.value='1';input.dispatchEvent(new Event('input'));});
await page.locator('#present').click();assert(await page.locator('body').evaluate(el=>el.classList.contains('presenting')));
await page.keyboard.press('Escape');assert(!(await page.locator('body').evaluate(el=>el.classList.contains('presenting'))));
for(const width of [390,320]){await page.setViewportSize({width,height:850});await page.screenshot({path:`experiments/025/press-${width}.png`,fullPage:true});}
assert.equal(errors.length,0,errors.join('\n'));
await page.setViewportSize({width:1800,height:650});
await page.goto('http://127.0.0.1:8000/experiments/025/gallery.html');
await page.screenshot({path:'experiments/025/gallery-wall.png',fullPage:true});
await page.setViewportSize({width:1350,height:850});
await page.goto('http://127.0.0.1:8000/experiments/025/studies.html');
await page.screenshot({path:'experiments/025/parameter-sheet.png',fullPage:true});
await page.goto('http://127.0.0.1:8000/experiments/025/palettes.html');
await page.screenshot({path:'experiments/025/palette-sheet.png',fullPage:true});
await page.goto('http://127.0.0.1:8000/experiments/025/comparison.html');
await page.screenshot({path:'experiments/025/comparison-020-024-025.png',fullPage:true});
console.log(JSON.stringify(result));
await browser.close();

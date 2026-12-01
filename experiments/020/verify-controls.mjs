import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { createHash } from 'node:crypto';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage();
const errors=[];page.on('pageerror',error=>errors.push(error.message));
await page.goto('http://127.0.0.1:8000/experiments/020/',{timeout:120000});
await page.waitForFunction(()=>window.studyState,{timeout:120000});
async function set(id,value){await page.locator(id).evaluate((input,next)=>{input.value=String(next);input.dispatchEvent(new Event('input'));},value);}
async function digest(){return createHash('sha256').update(await page.evaluate(()=>document.querySelector('#art').toDataURL())).digest('hex');}
const base=await digest();
if(!process.argv.includes('--extreme-only'))for(const [id,low,high] of [['abundance',.7,1.3],['attraction',.65,1.25],['distortion',0,1.1],['turbulence',0,1.1],['complexity',.5,1.5],['erosion',0,1.5]]){
  await set(`#${id}`,low);const a=await digest();
  await set(`#${id}`,high);const b=await digest();
  if(a===b||a===base&&b===base)throw Error(`${id} did not change the image`);
  console.log(id,'changes pixels at both ends:',a!==base,b!==base);
  await set(`#${id}`,1);
}
for(const seed of process.argv.includes('--extreme-only')?[9]:[1,4,9])for(const time of process.argv.includes('--extreme-only')?[.82]:[.68,.82,1]){
  await set('#seed',seed);await set('#time',time);
  for(const [id,value] of [['attraction',1.25],['distortion',1.1],['turbulence',1.1],['erosion',1.5]])await set(`#${id}`,value);
  const result=await page.evaluate(()=>{
    const s=window.studyState,{world,forward,inverse}=window.studyMath;
    let worst=0,checked=0;
    for(let i=0;i<world.inventory.length;i+=Math.max(1,Math.floor(world.inventory.length/200))){
      const m=world.inventory[i],p=forward(m.x,m.y,s,s.time,s.seed);
      if(!p||s.time<m.birth)continue;
      const q=inverse(p[0],p[1],s,s.time,s.seed);
      if(!q)throw Error('Inverse missing');
      worst=Math.max(worst,Math.hypot(q[0]-m.x,q[1]-m.y));checked++;
    }
    return{state:s,worst,checked};
  });
  const s=result.state;
  if(s.active+s.waiting+s.consumed!==s.total)throw Error(`Inventory mismatch ${seed}/${time}`);
  if(time===1&&(s.active||s.waiting))throw Error(`Ending not empty ${seed}`);
  if(result.worst>5)throw Error(`Inverse mismatch ${seed}/${time}: ${result.worst}`);
  console.log('extreme',seed,time,'worst',result.worst.toFixed(2),'/',result.checked);
}
if(errors.length)throw Error(errors.join('\n'));
console.log('Control extremes passed');
await browser.close();

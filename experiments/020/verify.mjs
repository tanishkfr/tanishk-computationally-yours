import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { createHash } from 'node:crypto';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage();
const errors=[];page.on('pageerror',error=>errors.push(error.message));
await page.goto('http://127.0.0.1:8000/experiments/020/',{timeout:120000});
await page.waitForFunction(()=>window.studyState,{timeout:120000});
async function set(id,value){await page.locator(id).evaluate((input,next)=>{input.value=String(next);input.dispatchEvent(new Event('input'));},value);}
async function digest(){return createHash('sha256').update(await page.evaluate(()=>document.querySelector('#art').toDataURL())).digest('hex');}
const quick=process.argv.includes('--quick'),caseOnly=process.argv.includes('--case');
let globalWorst=0,globalFailures=0;
for(const seed of caseOnly?[4]:quick?[1,2]:[1,2,3,4,9,16]){
  await set('#seed',seed);
  let previous=0;
  for(const time of caseOnly?[.82]:quick?[.45,.68,.82]:[0,.2,.45,.68,.82,.94,1]){
    await set('#time',time);
    const result=await page.evaluate(()=>{
      const s=window.studyState,{forward,inverse,world}=window.studyMath;
      let worst=0,failures=0,checked=0,issues=[];
      for(let i=0;i<world.inventory.length;i+=Math.max(1,Math.floor(world.inventory.length/400))){
        const m=world.inventory[i],p=forward(m.x,m.y,s,s.time,s.seed);
        if(!p||s.time<m.birth)continue;
        const q=inverse(p[0],p[1],s,s.time,s.seed);
        if(!q){failures++;continue;}
        const error=Math.hypot(q[0]-m.x,q[1]-m.y);
        worst=Math.max(worst,error);if(error>5){
          failures++;const v=forward(q[0],q[1],s,s.time,s.seed);
          issues.push({original:[m.x,m.y],inverse:[q[0],q[1]],screen:[p[0],p[1]],error,reprojection:v?Math.hypot(v[0]-p[0],v[1]-p[1]):null});
        }checked++;
      }
      return{state:s,worst,failures,checked,issues};
    });
    const s=result.state;
    if(s.active+s.consumed+s.waiting!==s.total)throw Error(`Inventory changed: ${seed}/${time}`);
    if(s.consumed<previous)throw Error(`Consumed samples reappeared: ${seed}/${time}`);
    if(time===1&&(s.active||s.waiting||s.consumed!==s.total))throw Error(`Nonempty ending: ${seed}`);
    previous=s.consumed;globalWorst=Math.max(globalWorst,result.worst);globalFailures+=result.failures;
    console.log(seed,time,'horizon',s.horizon.toFixed(1),'worst',result.worst.toFixed(2),'failures',result.failures,'/',result.checked);
    if(result.issues.length)console.log('Issues:',result.issues);
  }
}
await set('#seed',1);await set('#time',.68);
const boundary=await page.evaluate(()=>{
  const {rawPosition,world,state}=window.studyMath,canvas=document.querySelector('#art'),ctx=canvas.getContext('2d');
  let seam=0,badPixels=0;
  for(const r of [80,200,450,700]){
    const p=rawPosition(world.sink[0]-r,world.sink[1]+.0001,.68,1);
    const q=rawPosition(world.sink[0]-r,world.sink[1]-.0001,.68,1);
    seam=Math.max(seam,Math.hypot(p[0]-q[0],p[1]-q[1]));
  }
  for(const angle of [0,1,2,3,4,5])for(const fraction of [0,.35,.7]){
    const x=Math.floor(world.sink[0]+state.horizon*fraction*Math.cos(angle));
    const y=Math.floor(world.sink[1]+state.horizon*fraction*Math.sin(angle));
    const pixel=ctx.getImageData(x,y,1,1).data;
    if(pixel[0]!==4||pixel[1]!==4||pixel[2]!==8)badPixels++;
  }
  return{seam,badPixels};
});
if(boundary.seam>.1||boundary.badPixels)throw Error(`Wraparound or horizon masking failed: ${JSON.stringify(boundary)}`);
console.log('Boundary checks:',boundary);
const first=await digest();await set('#time',.24);await set('#time',.68);
if(await digest()!==first)throw Error('Seeking changed the image');
await set('#seed',2);if(await digest()===first)throw Error('Seeds produced the same image');
if(errors.length)throw Error(errors.join('\n'));
console.log('Global worst inverse mismatch:',globalWorst.toFixed(2),'failed samples:',globalFailures);
await browser.close();
if(globalWorst>5||globalFailures)process.exitCode=1;

import {chromium} from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import {writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1320,height:1500},deviceScaleFactor:1});
page.on('pageerror',error=>console.error('Browser error:',error));
const root='http://127.0.0.1:8000/experiments';
async function open(mode){await page.goto(`${root}/${mode}/`);await page.waitForFunction(()=>window.studyState);}
async function set(id,value){await page.locator(id).evaluate((input,v)=>{input.value=v;input.dispatchEvent(new Event('input'));},String(value));}
async function save(name){const url=await page.evaluate(()=>document.querySelector('#art').toDataURL());await writeFile(`experiments/019/${name}`,Buffer.from(url.slice(url.indexOf(',')+1),'base64'));}
async function digest(){const url=await page.evaluate(()=>document.querySelector('#art').toDataURL());return createHash('sha256').update(url).digest('hex');}

if(process.argv.includes('--end-only')){
  await open('019');await set('#time',1);
  const ending=await page.evaluate(()=>({state:window.studyState,outerRadius:window.studyMath.world.outerRadius}));
  if(ending.state.active||ending.state.waiting||ending.state.consumed!==ending.state.total||ending.state.cutoff<ending.outerRadius)throw Error('The ending did not consume the bounded source');
  await save('time-1.png');console.log('Bounded source exhausted at ending:',ending);await browser.close();process.exit(0);
}

await open('015');await set('#time',.68);await save('baseline-015.png');
const stageDigests=[];
for(const mode of ['016','017','018','019']){
  await open(mode);await set('#time',.68);await save(`stage-${mode}.png`);
  stageDigests.push(await digest());
  console.log('stage',mode,await page.evaluate(()=>window.studyState));
}
if(new Set(stageDigests).size!==4)throw Error('Two study stages produced the same image');
await open('019');
const moments=[0,.08,.16,.25,.34,.43,.52,.61,.68,.75,.82,.88,.93,.97,1],states=[];
for(const time of moments){await set('#time',time);await save(`time-${time}.png`);const state=await page.evaluate(()=>window.studyState);states.push(state);console.log('time',time,state.active,state.consumed,state.waiting,state.horizon.toFixed(1));}
if(states.some(s=>s.active+s.consumed+s.waiting!==s.total))throw Error('Material inventory changed');
if(states.some((s,i)=>i>0&&(s.consumed<states[i-1].consumed||s.horizon<states[i-1].horizon)))throw Error('Consumption or horizon reversed');
if(states.at(-1).active!==0||states.at(-1).waiting!==0)throw Error('Material survived ending');
await set('#time',.68);const original=await digest();await set('#time',.25);await set('#time',.68);
if(original!==await digest())throw Error('Deterministic seeking failed');
const roundtrip=await page.evaluate(()=>{
  const {forward,inverse,state,world}=window.studyMath;let worst=0,count=0;
  for(const m of world.inventory){if(m.r<state.cutoff+20)continue;const p=forward(m.x,m.y,state,.68,1);if(!p)continue;const q=inverse(p[0],p[1],state,.68,1);if(!q)continue;worst=Math.max(worst,Math.hypot(m.x-q[0],m.y-q[1]));count++;if(count>=500)break;}
  return{count,worst};
});
console.log('roundtrip',roundtrip);
if(roundtrip.worst>8)throw Error(`Inverse map disagrees with forward map: ${roundtrip.worst}`);
for(const seed of [1,2,3,4]){await set('#seed',seed);await save(`seed-${seed}.png`);}
await set('#seed',2);if(original===await digest())throw Error('Seeds did not change the image');
await set('#seed',1);
for(const palette of ['ember','solar','bio','ultraviolet','fossil','chromatic']){await set('#palette',palette);await save(`palette-${palette}.png`);}
await set('#palette','ember');
for(const seed of [1,3]){await set('#seed',seed);await set('#resolution',3);await save(`native-seed-${seed}.png`);await set('#resolution',1.5);}
await set('#seed',1);await set('#time',.52);await set('#resolution',3);await save('native-feast-seed-1.png');
console.log('Checks passed: fixed inventory, monotonic growth, empty ending, repeatable seeking, distinct seeds, map agreement');
await browser.close();

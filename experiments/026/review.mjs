import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
page.setDefaultTimeout(180000);
const errors=[];page.on('pageerror',error=>errors.push(String(error)));
const observations=[];
async function save(name,{seed=1,time=.6,depth=1}={},scale=1){
  const result=await page.evaluate(({seed,time,depth,scale})=>{
    document.querySelector('#seed').value=String(seed);
    document.querySelector('#time').value=String(time);
    document.querySelector('#depth').value=String(depth);
    window.studyRender(scale);
    return{state:window.studyState,jpg:document.querySelector('#art').toDataURL('image/jpeg',.9).split(',')[1]};
  },{seed,time,depth,scale});
  await writeFile(`experiments/026/${name}.jpg`,Buffer.from(result.jpg,'base64'));
  const {active,consumed,horizon,renderMs}=result.state;
  observations.push({name,seed,time,depth,scale,active,consumed,horizon,renderMs});
  console.log(name,Math.round(renderMs));
}
try{
  await page.goto('http://127.0.0.1:8000/experiments/026/');
  await page.waitForFunction(()=>window.studyState);
  for(const depth of [0,1,1.6])await save(`depth-${depth}`,{depth});
  for(let seed=1;seed<=8;seed++)await save(`seed-${seed}`,{seed});
  for(const [kind,name] of ['membrane','crystal','pigment','network'].entries()){
    await page.goto(`http://127.0.0.1:8000/experiments/026/?material=${kind}`);
    await page.waitForFunction(()=>window.studyState);
    await save(`material-${name}`,{},1.5);
  }
  for(const side of ['left','right']){
    await page.goto(`http://127.0.0.1:8000/experiments/026/?light=${side}`);
    await page.waitForFunction(()=>window.studyState);
    await save(`light-${side}`);
  }
  await writeFile('experiments/026/review-settings.json',JSON.stringify(observations,null,2)+'\n');
  if(errors.length)throw new Error(errors.join('\n'));
}finally{await browser.close();}

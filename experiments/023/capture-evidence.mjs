import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';

const dir='experiments/023',browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
page.on('pageerror',error=>console.error('Browser error:',error));
await page.goto('http://127.0.0.1:8000/experiments/023/');
await page.waitForFunction(()=>window.studyState);
async function set(values){await page.evaluate(values=>{for(const [id,value] of Object.entries(values))document.querySelector('#'+id).value=String(value);},values);}
async function save(name,scale=1){
  const result=await page.evaluate(scale=>{window.studyRender(scale);return{data:document.querySelector('#art').toDataURL('image/png').split(',')[1],state:window.studyState};},scale);
  await writeFile(`${dir}/${name}`,Buffer.from(result.data,'base64'));
  console.log(name,`${result.state.renderMs.toFixed(1)} ms`,result.state.consumed,result.state.horizon.toFixed(1));
  return result.state;
}
const defaults={seed:1,time:.62,palette:'electric',composition:'seeded',abundance:1,attraction:1,turbulence:1,erosion:1,scale:1,pressure:1,pigment:1,intensity:1};
await set(defaults);const base=await save('default.png');
await set({...defaults,time:.68});await save('comparison-time-0.68.png');
for(let seed=1;seed<=8;seed++){await set({...defaults,seed});await save(`seed-${seed}.png`);}
for(const palette of ['electric','crimson','garden','ultramarine','gold']){await set({...defaults,palette});await save(`palette-${palette}.png`);}
for(const composition of ['sweep','collision','cascade','fracture']){await set({...defaults,composition});await save(`composition-${composition}.png`);}
const ranges={};
for(const id of ['abundance','attraction','turbulence','erosion','scale','pressure','pigment','intensity']){
  const range=await page.locator('#'+id).evaluate(input=>({min:Number(input.min),max:Number(input.max)}));ranges[id]=range;
  for(const [tag,value] of Object.entries(range)){await set({...defaults,[id]:value});await save(`${id}-${tag}.png`);}
}
for(const seed of [1,3,6]){await set({...defaults,seed});await save(`native-seed-${seed}.png`,3);}
await set(defaults);await page.evaluate(()=>window.studyRender());
await page.screenshot({path:`${dir}/press-desktop.png`});
for(const width of [390,320]){await page.setViewportSize({width,height:844});await page.screenshot({path:`${dir}/press-${width}.png`,fullPage:true});}
await writeFile(`${dir}/settings.json`,JSON.stringify({defaults,ranges,comparisonTime:.62,frameRate:30,motionSeconds:22,nativeStillPixels:[1260,1782],baseline:base},null,2)+'\n');
await browser.close();

import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';

const times=[0,.12,.27,.6,.84,1];
const names=['Existence','Desire','Attraction','Everything','Consumption','Nothing'];
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
page.setDefaultTimeout(180000);
const errors=[];page.on('pageerror',error=>errors.push(String(error)));
try{
  await page.goto('http://127.0.0.1:8000/experiments/026/');
  await page.waitForFunction(()=>window.studyState);
  const prints=[];
  for(let i=0;i<times.length;i++){
    const result=await page.evaluate(time=>{
      document.querySelector('#time').value=String(time);
      window.studyRender(1);
      return{state:window.studyState,jpg:document.querySelector('#art').toDataURL('image/jpeg',.9).split(',')[1]};
    },times[i]);
    const file=`primary-${String(i+1).padStart(2,'0')}.jpg`;
    await writeFile(`experiments/026/${file}`,Buffer.from(result.jpg,'base64'));
    const {active,consumed,waiting,horizon,renderMs}=result.state;
    prints.push({name:names[i],time:times[i],file,active,consumed,waiting,horizonMm:horizon,renderMs});
    console.log(names[i],{time:times[i],active,consumed,horizon:horizon.toFixed(1)});
  }
  const settings={artwork:'026',seed:1,canvasMm:[420,594],palette:'full',composition:'auto',
    controls:{abundance:1,attraction:1,distortion:1,turbulence:1,complexity:1,erosion:1,diversity:1,richness:1,depth:1,memory:1},prints};
  await writeFile('experiments/026/settings.json',JSON.stringify(settings,null,2)+'\n');
  if(errors.length)throw new Error(errors.join('\n'));
}finally{await browser.close();}

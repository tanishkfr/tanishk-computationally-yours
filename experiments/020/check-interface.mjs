import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
const errors=[];page.on('pageerror',error=>errors.push(error.message));
await page.goto('http://127.0.0.1:8000/experiments/020/',{timeout:120000});
await page.waitForFunction(()=>window.studyState,{timeout:120000});
await page.screenshot({path:'experiments/020/press-desktop.png',fullPage:true});
for(const width of [390,320]){
  await page.setViewportSize({width,height:844});
  await page.screenshot({path:`experiments/020/press-${width}.png`,fullPage:true});
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
  if(overflow)throw Error(`Horizontal overflow at ${width}px`);
}
await page.setViewportSize({width:1440,height:1000});
const initial=await page.evaluate(()=>window.studyState);
await page.locator('#composition').selectOption('collision');
if((await page.evaluate(()=>window.studyState.composition))!=='collision')throw Error('Composition control failed');
await page.locator('#seed-rand').click();
if((await page.evaluate(()=>window.studyState.seed))===initial.seed)throw Error('Random seed failed');
await page.locator('#reset').click();
const reset=await page.evaluate(()=>window.studyState);
if(reset.seed!==1||reset.composition!=='sweep'||reset.time!==.68)throw Error('Reset failed');
await page.locator('#play').click();
await page.waitForTimeout(1400);
await page.locator('#play').click();
const played=await page.evaluate(()=>window.studyState.time);
if(played<=.68)throw Error('Playback did not advance');
await page.locator('#reset').click();
const downloadPromise=page.waitForEvent('download',{timeout:180000});
await page.locator('#export-size').selectOption('3');
await page.locator('#download').click();
const download=await downloadPromise;
await download.saveAs('experiments/020/native-export.png');
console.log('Export:',download.suggestedFilename());
if(errors.length)throw Error(errors.join('\n'));
console.log('Interface checks passed: responsive widths, controls, playback, native raster download');
await browser.close();

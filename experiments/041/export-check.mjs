import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const size=process.argv[2];
if (!['a4','a2'].includes(size)) throw new Error('Use a4 or a2');
const root='experiments/041/evidence';
await mkdir(`${root}/proofs`,{recursive:true});
const settings=JSON.parse(await readFile('experiments/041/settings.json','utf8'));
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=vulkan','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});
page.setDefaultTimeout(240000);
const errors=[],result={size};
page.on('pageerror',e=>errors.push(e.message));
try {
  await page.goto('http://127.0.0.1:8000/experiments/041/');
  await page.waitForFunction(() => window.press41?.getGenesis());
  const record=await page.evaluate(async defaults => (await import('./genesis.js')).momentGenesis('2026-12-01T12:00:00.000Z',defaults),settings.collectionA);
  await page.evaluate(record => window.press41.restore({config:record.initialConfig,genesis:record}),record);
  const hash=async()=>createHash('sha256').update(await page.locator('#art').evaluate(el=>el.toDataURL('image/png').split(',')[1])).digest('hex');
  result.originId=record.originId;
  result.before=await hash();
  await page.locator('#collection-tab').click();
  await page.waitForFunction(() => document.querySelectorAll('.print-card img').length===6 && [...document.querySelectorAll('.print-card img')].every(img=>img.complete && img.naturalWidth));
  if(size==='a4') {
    const images=await page.locator('.print-card img').evaluateAll(elements=>elements.map(el=>el.src.split(',')[1]));
    for(let i=0;i<images.length;i++) await writeFile(`${root}/proofs/reference-${i+1}.png`,Buffer.from(images[i],'base64'));
  }
  await page.locator('#export-open').click();
  await page.locator('#export-size').selectOption(size);
  const start=performance.now();
  const pending=page.waitForEvent('download');
  await page.locator('#download').click();
  const zip=await pending;
  await zip.saveAs(`${root}/proofs/genesis-six-prints-${size}.zip`);
  result.collectionSeconds=Number(((performance.now()-start)/1000).toFixed(2));
  result.collectionFilename=zip.suggestedFilename();
  await page.waitForFunction(() => !document.querySelector('#download').disabled);
  await page.locator('#export-scope').selectOption('single');
  const singlePending=page.waitForEvent('download');
  await page.locator('#download').click();
  const single=await singlePending;
  await single.saveAs(`${root}/proofs/genesis-single-${size}.png`);
  result.singleFilename=single.suggestedFilename();
  await page.waitForFunction(() => !document.querySelector('#download').disabled);
  result.after=await hash();
  result.previewRestored=result.before===result.after;
  result.errors=errors;
  await writeFile(`${root}/export-${size}.json`,JSON.stringify(result,null,2));
  console.log(JSON.stringify(result));
  if(errors.length || !result.previewRestored) process.exitCode=1;
} finally { await browser.close(); }

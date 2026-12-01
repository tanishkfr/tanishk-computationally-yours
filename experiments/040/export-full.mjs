import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, writeFile } from 'node:fs/promises';

const size = process.argv[2];
if (!['a4','a2'].includes(size)) throw new Error('Run with a4 or a2');
const root = 'experiments/040/evidence';
await mkdir(root+'/proofs',{recursive:true});
const exec = promisify(execFile);
const browser = await chromium.launch({headless:true,acceptDownloads:true,args:['--use-gl=angle','--use-angle=vulkan','--ignore-gpu-blocklist','--enable-precise-memory-info']});
const page = await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});
page.setDefaultTimeout(240000);
const errors = [], memory = [], progress = [];
page.on('pageerror',error => errors.push(String(error)));
page.on('console',message => { if (message.type()==='error') errors.push(message.text()); });
let sampler;
try {
  await page.goto('http://127.0.0.1:8000/experiments/040/');
  await page.waitForFunction(() => window.press39 && window.studyState);
  const previewHash = async () => createHash('sha256').update(await page.locator('#art').evaluate(el => el.toDataURL('image/png').split(',')[1])).digest('hex');
  const before = await previewHash();
  await page.locator('#collection-tab').click();
  await page.waitForFunction(() => [...document.querySelectorAll('.print-card img')].every(img => img.complete && img.naturalWidth));
  if (size === 'a4') {
    const images = await page.locator('.print-card img').evaluateAll(elements => elements.map(el => el.src.split(',')[1]));
    for (let i=0;i<images.length;i++) await writeFile(root+'/proofs/reference-'+(i+1)+'.png',Buffer.from(images[i],'base64'));
  }
  await page.locator('#export-open').click();
  await page.locator('#export-size').selectOption(size);
  await page.evaluate(() => {
    window.exportProgress = [];
    new MutationObserver(() => window.exportProgress.push({time:performance.now(),text:document.querySelector('#export-status').textContent})).observe(document.querySelector('#export-status'),{childList:true,characterData:true,subtree:true});
  });
  const sample = async () => {
    try {
      const heap = await page.evaluate(() => performance.memory?.usedJSHeapSize || 0);
      const {stdout} = await exec('powershell',['-NoProfile','-Command','(Get-Process -Name chrome-headless-shell -ErrorAction SilentlyContinue | Measure-Object WorkingSet64 -Sum).Sum']);
      memory.push({time:Date.now(),jsHeapMB:Math.round(heap/1048576),browserWorkingSetMB:Math.round(Number(stdout.trim()||0)/1048576)});
    } catch(error) { errors.push('Memory sample: '+error.message); }
  };
  await sample();
  sampler = setInterval(sample,2500);
  const started = performance.now();
  const pending = page.waitForEvent('download',{timeout:240000});
  await page.locator('#download').click();
  const download = await pending;
  await download.saveAs(root+'/proofs/six-prints-'+size+'.zip');
  await page.waitForFunction(() => !document.querySelector('#download').disabled);
  const seconds = Number(((performance.now()-started)/1000).toFixed(1));
  clearInterval(sampler); sampler = null;
  await sample();
  const after = await previewHash();
  const result = {
    size,download:download.suggestedFilename(),seconds,previewRestored:before===after,
    previewHash:after,progress:await page.evaluate(() => window.exportProgress),
    memory,peakBrowserWorkingSetMB:Math.max(...memory.map(s => s.browserWorkingSetMB)),
    peakJSHeapMB:Math.max(...memory.map(s => s.jsHeapMB)),errors,
  };
  await writeFile(root+'/export-'+size+'.json',JSON.stringify(result,null,2));
  console.log(JSON.stringify(result,null,2));
  if (errors.length || !result.previewRestored) process.exitCode=1;
} finally {
  if (sampler) clearInterval(sampler);
  await browser.close();
}

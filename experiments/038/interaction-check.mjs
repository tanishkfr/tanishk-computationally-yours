import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import { mkdir, writeFile, readFile, rename } from 'node:fs/promises';

const root = 'experiments/038/evidence';
await mkdir(root + '/video', {recursive:true});
const browser = await chromium.launch({headless:true, acceptDownloads:true, args:['--use-gl=angle','--use-angle=vulkan','--ignore-gpu-blocklist']});
const context = await browser.newContext({viewport:{width:1280,height:800},acceptDownloads:true,recordVideo:{dir:root+'/video',size:{width:1280,height:800}}});
const page = await context.newPage();
const errors = [], checks = {};
page.on('pageerror',e=>errors.push(String(e)));
page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
try {
  await page.goto('http://127.0.0.1:8000/experiments/038/');
  await page.waitForFunction(() => window.press38 && window.studyState);
  checks.defaultTime = await page.locator('#time').inputValue();
  await page.keyboard.press('Tab');
  checks.keyboardFocus = await page.evaluate(() => document.activeElement?.tagName);
  assert.notEqual(checks.keyboardFocus, 'BODY');
  await page.locator('#about-open').click();
  assert(await page.locator('#about-dialog').isVisible());
  await page.keyboard.press('Escape');
  assert(!await page.locator('#about-dialog').isVisible());
  checks.aboutKeyboard = true;
  await page.locator('#play').click();
  const frames = await page.evaluate(() => new Promise(resolve => {
    const times = [];
    const start = performance.now();
    function sample(now) {
      times.push(now);
      if (now - start < 6000) requestAnimationFrame(sample);
      else resolve(times);
    }
    requestAnimationFrame(sample);
  }));
  await page.locator('#play').click();
  const intervals = frames.slice(1).map((t,i)=>t-frames[i]).sort((a,b)=>a-b);
  checks.sustainedFrames = {durationMs:Math.round(frames.at(-1)-frames[0]),count:intervals.length,
    medianMs:Number(intervals[Math.floor(intervals.length/2)].toFixed(2)),
    p95Ms:Number(intervals[Math.floor(intervals.length*.95)].toFixed(2)),
    over50Ms:intervals.filter(n=>n>50).length};
  await page.locator('#collection-tab').click();
  await page.waitForFunction(() => [...document.querySelectorAll('.print-card img')].every(img => img.complete && img.naturalWidth));
  await page.locator('#collection-grid button').first().click();
  await page.locator('#export-open').click();
  await page.waitForTimeout(500);
  await page.keyboard.press('Escape');
  await page.locator('#present').click();
  await page.waitForTimeout(500);
  await page.keyboard.press('Escape');
  checks.presentationEscape = !await page.locator('body').evaluate(el=>el.classList.contains('presenting'));
  await page.locator('#single-tab').click();
  await page.locator('#reset').click();
  await page.locator('#export-open').click();
  await page.locator('#export-size').selectOption('high');
  const waiting = page.waitForEvent('download');
  await page.locator('#download').click();
  const download = await waiting;
  await download.saveAs(root+'/proofs/high-collection-A.png');
  const png = await readFile(root+'/proofs/high-collection-A.png');
  checks.highPng = [png.readUInt32BE(16),png.readUInt32BE(20)];
  assert.deepEqual(checks.highPng,[1260,1782]);
  checks.errors = errors;
  assert.equal(errors.length,0);
} finally {
  await page.close();
  const path = await page.video().path();
  await context.close();
  await rename(path,root+'/interaction.webm');
  await browser.close();
}
const fallbackBrowser = await chromium.launch({headless:true});
const fallbackContext = await fallbackBrowser.newContext();
await fallbackContext.addInitScript(() => {
  const original = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(type,...args) { return type === 'webgl2' ? null : original.call(this,type,...args); };
});
const fallback = await fallbackContext.newPage();
const fallbackErrors = [];
fallback.on('pageerror',e=>fallbackErrors.push(String(e)));
await fallback.goto('http://127.0.0.1:8000/experiments/038/');
checks.webglFallback = await fallback.locator('#canvas-fallback').isVisible();
checks.webglFallbackErrors = fallbackErrors;
checks.webglExportDisabled = await fallback.locator('#export-open').isDisabled();
assert(checks.webglFallback && checks.webglExportDisabled);
assert.equal(fallbackErrors.length,0);
await fallbackBrowser.close();
await writeFile(root+'/interaction-check.json',JSON.stringify(checks,null,2));
console.log(JSON.stringify(checks,null,2));

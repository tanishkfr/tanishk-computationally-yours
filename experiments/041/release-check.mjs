import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';

const browser = await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=vulkan','--ignore-gpu-blocklist']});
const result = {layouts:[],controlGroups:{},presentation:{},errorRecovery:{}};
try {
  for (const [width,height] of [[1280,720],[1366,768],[1440,900],[1920,1080],[390,844],[320,720]]) {
    const page = await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror',error => errors.push(String(error)));
    page.on('requestfailed',request => errors.push(request.url()+' '+request.failure()?.errorText));
    await page.goto('http://127.0.0.1:8000/experiments/041/');
    await page.waitForFunction(() => window.press39 && window.studyState);
    if (width === 1366) {
      for (const name of ['Universe','Spectrum','Material','Gravity']) {
        const button = page.locator('.control-nav button',{hasText:name});
        await button.click();
        result.controlGroups[name] = await page.locator('.control-group:visible h2').allTextContents();
        assert.equal(result.controlGroups[name].length,1);
        assert.equal(await button.getAttribute('aria-pressed'),'true');
      }
      assert(await page.locator('#reset').isVisible());
      assert(await page.locator('#save-open').isVisible());
    }
    if ([1366,390,320].includes(width)) {
      await page.locator('#present').click();
      const presented = await page.locator('#art').boundingBox();
      assert(Math.abs(presented.width/presented.height - 420/594) < 0.002);
      assert(presented.x>=0 && presented.y>=0 && presented.x+presented.width<=width && presented.y+presented.height<=height);
      await page.keyboard.press('Escape');
      assert.equal(await page.evaluate(() => document.activeElement?.id),'present');
      result.presentation[width] = {aspectPreserved:true,escapeRestoresFocus:true};
    }
    if (width <= 390) {
      await page.locator('#controls-toggle').click();
      assert.equal(await page.locator('.control-group:visible').count(),4);
      await page.locator('#controls-toggle').click();
    }
    await page.locator('#collection-tab').click();
    await page.waitForFunction(() => [...document.querySelectorAll('.print-card img')].every(img=>img.complete&&img.naturalWidth));
    const layout = await page.evaluate(() => {
      const collection = document.querySelector('#collection-view');
      const box = collection.getBoundingClientRect();
      const cards = [...document.querySelectorAll('.print-card')].map(card => card.getBoundingClientRect());
      return {width:innerWidth,height:innerHeight,documentWidth:document.documentElement.scrollWidth,
        cards:cards.length,allSixInViewport:cards.every(card=>card.top>=box.top-1&&card.bottom<=box.bottom+1),
        collectionScrollHeight:collection.scrollHeight,collectionClientHeight:collection.clientHeight,
        reducedMotion:matchMedia('(prefers-reduced-motion:reduce)').matches};
    });
    assert.equal(layout.documentWidth,width);
    assert.equal(layout.cards,6);
    if (width>700) assert(layout.allSixInViewport,JSON.stringify(layout));
    assert(layout.reducedMotion);
    assert.deepEqual(errors,[]);
    result.layouts.push({...layout,errors});
    await page.close();
  }
  const page = await browser.newPage({viewport:{width:1366,height:768}});
  await page.goto('http://127.0.0.1:8000/experiments/041/');
  await page.waitForFunction(() => window.press39 && window.studyState);
  await page.evaluate(() => { HTMLCanvasElement.prototype.toBlob = callback => callback(null); });
  await page.locator('#export-open').click();
  await page.locator('#download').click();
  await page.waitForFunction(() => document.querySelector('#export-status').textContent.startsWith('Export failed:'));
  result.errorRecovery = {message:await page.locator('#export-status').textContent(),
    downloadEnabled:await page.locator('#download').isEnabled()};
  assert(result.errorRecovery.downloadEnabled);
  await page.locator('#export-dialog .dialog-close').click();
  await page.locator('#art').evaluate(el => el.dispatchEvent(new Event('webglcontextlost',{cancelable:true})));
  result.errorRecovery.contextLossFallback = await page.locator('#canvas-fallback').isVisible();
  assert(result.errorRecovery.contextLossFallback);
  assert(await page.locator('#export-open').isDisabled());
  await page.close();
} finally {
  await browser.close();
}
await writeFile('experiments/041/evidence/release-check.json',JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));

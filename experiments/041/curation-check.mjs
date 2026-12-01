import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';

const settings = JSON.parse(await readFile('experiments/041/settings.json','utf8'));
const browser = await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=vulkan','--ignore-gpu-blocklist']});
const page = await browser.newPage({viewport:{width:1366,height:768}});
const checks = {};
try {
  await page.goto('http://127.0.0.1:8000/experiments/041/');
  await page.waitForFunction(() => window.press39 && window.studyState);
  const presetKeys = ['collection-a','diagonal-1','nested-6','strata-14','currents-23'];
  for (const [index,preset] of settings.presets.entries()) {
    await page.locator('#preset').selectOption(presetKeys[index]);
    assert.deepEqual(await page.evaluate(() => window.press39.getConfig()), preset.config);
  }
  checks.presetReproduction = presetKeys;
  await page.locator('#reset').click();
  await page.locator('#chapters button').nth(4).click();
  assert.equal(Number(await page.locator('#time').inputValue()), 0.81);
  assert.equal(await page.locator('#chapters button[aria-current=true]').count(), 1);
  checks.chapterNavigation = true;
  const ledger = await page.evaluate(() => window.studyMath.stateAt(0.81));
  const consumed = Number((await page.locator('#consumption-value').textContent()).replace('%',''));
  assert.equal(consumed, Math.round(100 * ledger.consumed / ledger.total));
  checks.consumption = {at:0.81,percent:consumed};
  await page.locator('#collection-tab').click();
  await page.locator('#detail-mode').click();
  await page.locator('.print-editor summary').nth(3).click();
  const input = page.locator('.print-editor input').nth(3);
  await input.fill('0.61');
  await input.dispatchEvent('change');
  assert.equal(await page.locator('.print-meta span').nth(3).textContent(),'0.61');
  await page.waitForTimeout(350);
  assert(page.url().includes('moments=0%2C0.14%2C0.22%2C0.61%2C0.81%2C1'));
  checks.editedMoment = 0.61;
  await page.reload();
  await page.waitForFunction(() => window.press39 && window.studyState);
  await page.locator('#collection-tab').click();
  assert.equal(await page.locator('.print-meta span').nth(3).textContent(),'0.61');
  checks.momentShareLink = true;
  await page.locator('#moments-reset').click();
  assert.equal(await page.locator('.print-meta span').nth(3).textContent(),'0.52');
  checks.momentReset = true;
  await page.locator('#single-tab').click();
  await page.keyboard.press('Tab');
  const focus = await page.evaluate(() => {
    const el = document.activeElement;
    const style = getComputedStyle(el);
    return {tag:el.tagName,outlineWidth:style.outlineWidth,outlineStyle:style.outlineStyle};
  });
  assert.notEqual(focus.outlineStyle,'none');
  checks.visibleKeyboardFocus = focus;
} finally { await browser.close(); }
await writeFile('experiments/041/evidence/curation-check.json',JSON.stringify(checks,null,2));
console.log(JSON.stringify(checks,null,2));

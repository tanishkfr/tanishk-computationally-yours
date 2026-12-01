import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
page.setDefaultTimeout(180000);
try {
  await page.goto('http://127.0.0.1:8000/experiments/036/');
  await page.waitForFunction(() => window.studyState);
  await page.locator('#export-size').selectOption('5.905');
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#download').click()]);
  const path = 'experiments/036/evidence/A4-proof-default.png';
  await download.saveAs(path);
  const png = await readFile(path);
  assert.equal(png.readUInt32BE(16), 2480);
  assert.equal(png.readUInt32BE(20), 3508);
  let ppm = null;
  for (let pos = 8; pos < png.length;) {
    const len = png.readUInt32BE(pos);
    const type = png.toString('ascii', pos + 4, pos + 8);
    if (type === 'pHYs') { ppm = [png.readUInt32BE(pos + 8), png.readUInt32BE(pos + 12), png[pos + 16]]; break; }
    pos += len + 12;
  }
  assert.deepEqual(ppm, [11811, 11811, 1]);
  const result = { file: path, width: 2480, height: 3508, ppm, ppi: Number((ppm[0] * 0.0254).toFixed(2)),
    bytes: png.length, gpuRenderer: await page.evaluate(() => window.studyState.gpuRenderer) };
  await writeFile('experiments/036/evidence/A4-proof-check.json', JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
} finally {
  await browser.close();
}

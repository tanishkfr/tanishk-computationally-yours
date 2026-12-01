import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const root = 'experiments/037/evidence/proofs';
await mkdir(root, { recursive: true });
const settings = JSON.parse(await readFile('experiments/037/settings.json', 'utf8'));
const proofs = [
  ['A4-collection-A', settings.proofConfigs.A4CollectionA],
  ['A4-contrasting-seed-14', settings.proofConfigs.A4ContrastingUniverse],
  ['A4-opening-void', settings.proofConfigs.A4Opening],
  ['A4-spectral-halo', settings.proofConfigs.A4MemoryHalo],
];

const browser = await chromium.launch({ headless: true,
  args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
page.setDefaultTimeout(180000);
const errors = [];
page.on('pageerror', err => errors.push(String(err)));
page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });

function inspectPng(bytes) {
  assert.equal(bytes.subarray(1, 4).toString(), 'PNG');
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  let ppm = null;
  for (let pos = 8; pos < bytes.length;) {
    const len = bytes.readUInt32BE(pos);
    const type = bytes.toString('ascii', pos + 4, pos + 8);
    if (type === 'pHYs') {
      ppm = [bytes.readUInt32BE(pos + 8), bytes.readUInt32BE(pos + 12), bytes[pos + 16]];
      break;
    }
    pos += len + 12;
  }
  assert.deepEqual([width, height, ppm], [2480, 3508, [11811, 11811, 1]]);
  return { width, height, ppm, ppi: Number((ppm[0] * 0.0254).toFixed(2)), bytes: bytes.length };
}

try {
  await page.goto('http://127.0.0.1:8000/experiments/037/');
  await page.waitForFunction(() => window.studyState);
  await page.locator('#export-size').selectOption('5.905');
  const results = [];
  for (const [name, config] of proofs) {
    await page.evaluate(cfg => {
      for (const [key, value] of Object.entries(cfg)) {
        const el = document.getElementById(key);
        if (el) el.value = String(value);
      }
      document.getElementById('time').dispatchEvent(new Event('input'));
    }, config);
    const [download] = await Promise.all([
      page.waitForEvent('download'), page.locator('#download').click(),
    ]);
    const file = `${root}/${name}.png`;
    await download.saveAs(file);
    results.push({ name, file, config, ...inspectPng(await readFile(file)) });
    console.log(`${name}: ${results.at(-1).bytes} bytes, 300 PPI`);
  }
  if (errors.length) throw new Error(errors.join('\n'));
  await writeFile(`${root}/proof-index.json`, JSON.stringify({ results, errors }, null, 2));
} finally {
  await browser.close();
}

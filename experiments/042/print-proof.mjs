import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const settings = JSON.parse(await readFile('experiments/041/settings.json', 'utf8'));
const out = 'experiments/042/evidence/proofs';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true,
  args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const results = [];

async function proof(name, url, treatment = null) {
  await page.goto(url);
  await page.waitForFunction(() => window.press39 && window.studyRenderTiled);
  await page.evaluate(config => window.press39.applyConfig(config), settings.collectionA);
  const started = performance.now();
  const png = await page.evaluate(treatment => {
    const options = treatment === null ? null : { treatment };
    return window.studyRenderTiled(2480, 3508, 1024, options).toDataURL('image/png').split(',')[1];
  }, treatment);
  const file = `${out}/${name}.png`;
  await writeFile(file, Buffer.from(png, 'base64'));
  results.push({ name, file, width: 2480, height: 3508, treatment,
    wallMs: performance.now() - started, pngSha256: createHash('sha256').update(Buffer.from(png, 'base64')).digest('hex') });
}

try {
  await proof('041-baseline-a4', 'http://127.0.0.1:8000/experiments/041/');
  await proof('042-engraved-research-a4', 'http://127.0.0.1:8000/experiments/042/visual-study.html', 3);
  await writeFile(`${out}/results.json`, JSON.stringify({ results, errors }, null, 2));
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(JSON.stringify({ proofs: results.length, errors }));
} finally {
  await browser.close();
}

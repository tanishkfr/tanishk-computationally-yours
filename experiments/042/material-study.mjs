import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const settings = JSON.parse(await readFile('experiments/041/settings.json', 'utf8'));
const out = 'experiments/042/evidence/studies';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
const records = [];

async function capture(name, config, treatment) {
  await page.evaluate(config => window.press39.applyConfig(config), config);
  const state = await page.evaluate(treatment => window.studyRender(null, { treatment }), treatment);
  const png = await page.locator('#art').evaluate(el => el.toDataURL('image/png').split(',')[1]);
  const file = `${out}/${name}-${treatment}.png`;
  await writeFile(file, Buffer.from(png, 'base64'));
  records.push({ name, treatment, file, hash: createHash('sha256').update(png).digest('hex'), drawMs: state.drawMs });
}

try {
  await page.goto('http://127.0.0.1:8000/experiments/042/visual-study.html');
  try {
    await page.waitForFunction(() => window.press39 && window.studyState, undefined, { timeout: 10000 });
  } catch (error) {
    console.error({ errors, status: await page.locator('#live-status').textContent() });
    throw error;
  }
  for (const preset of settings.presets) {
    for (let treatment = 0; treatment <= 5; treatment++) {
      await capture(preset.name, preset.config, treatment);
    }
  }
  for (let treatment = 0; treatment <= 5; treatment++) {
    await page.evaluate(config => window.press39.applyConfig(config), settings.collectionA);
    const png = await page.evaluate(treatment => {
      window.studyRenderCrop(4961, 7016, 0, 3000, 1024, 1024, { treatment });
      return document.querySelector('#art').toDataURL('image/png').split(',')[1];
    }, treatment);
    await writeFile(`${out}/native-cyan-${treatment}.png`, Buffer.from(png, 'base64'));
  }
  await writeFile(`${out}/results.json`, JSON.stringify({ records, errors }, null, 2));
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(JSON.stringify({ captures: records.length, crops: 6, baselineHash: records[0].hash, errors }));
} finally {
  await browser.close();
}

import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = 'experiments/041';
const settings = JSON.parse(await readFile(`${root}/settings.json`, 'utf8'));
const out = `${root}/evidence/visual`;
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const observations = [];
try {
  await page.goto('http://127.0.0.1:8000/experiments/041/visual-study.html');
  await page.waitForFunction(() => window.press39 && window.studyState);
  for (const preset of settings.presets) {
    for (const time of [0.22, 0.52, 0.81]) {
      const config = { ...preset.config, time };
      await page.evaluate(config => window.press39.applyConfig(config), config);
      for (const [treatment, name] of [[0, 'baseline'], [1, 'depth'], [2, 'relief'], [3, 'combined']]) {
        const state = await page.evaluate(treatment => window.studyRender(null, { treatment }), treatment);
        const base64 = await page.locator('#art').evaluate(el => el.toDataURL('image/png').split(',')[1]);
        const file = `${out}/${preset.name}-${time}-${name}.png`;
        await page.locator('#art').screenshot({ path: file });
        observations.push({ preset: preset.name, time, treatment: name, hash: createHash('sha256').update(base64).digest('hex'), drawMs: state.drawMs, file });
      }
    }
  }
  const a2 = [4961, 7016];
  const crops = [
    { name: 'opening', x: 1500, y: 3000, size: 1024 },
    { name: 'cyan', x: 0, y: 3000, size: 1024 },
    { name: 'yellow', x: 2900, y: 3900, size: 1024 },
  ];
  await page.evaluate(config => window.press39.applyConfig(config), settings.collectionA);
  for (const crop of crops) {
    for (const [treatment, name] of [[0, 'baseline'], [1, 'depth'], [2, 'relief'], [3, 'combined']]) {
      await page.evaluate(({crop,treatment,a2}) => window.studyRenderCrop(...a2, crop.x, crop.y, crop.size, crop.size, { treatment }), {crop,treatment,a2});
      const native = await page.locator('#art').evaluate(el => el.toDataURL('image/png').split(',')[1]);
      await writeFile(`${out}/native-${crop.name}-${name}.png`, Buffer.from(native,'base64'));
    }
  }
  await writeFile(`${out}/results.json`, JSON.stringify({ errors, observations }, null, 2));
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(JSON.stringify({ comparisons: observations.length, crops: crops.length * 4, errors }));
} finally {
  await browser.close();
}

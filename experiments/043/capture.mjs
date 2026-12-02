import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = 'experiments/043/evidence';
const captures = `${root}/captures`;
const settings = JSON.parse(await readFile('experiments/041/settings.json', 'utf8'));
const prior = JSON.parse(await readFile('experiments/042/evidence/review/results.json', 'utf8'));
await mkdir(captures, { recursive: true });
const browser = await chromium.launch({ headless: true,
  args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
const records = [];
const modes = [0, 1, 2, 3, 4];
const cropsOnly = process.argv.includes('--crops-only');

async function capture(name, config, treatments = modes) {
  await page.evaluate(value => window.press39.applyConfig(value), config);
  for (const treatment of treatments) {
    const state = await page.evaluate(value => window.studyRender(null, { treatment: value }), treatment);
    const png = await page.locator('#art').evaluate(el => el.toDataURL('image/png').split(',')[1]);
    await writeFile(`${captures}/${name}-${treatment}.png`, Buffer.from(png, 'base64'));
    records.push({ name, treatment, hash: createHash('sha256').update(png).digest('hex'),
      renderMs: state.renderMs });
  }
}

async function crop(name, config, x, y) {
  await page.evaluate(value => window.press39.applyConfig(value), config);
  for (const treatment of modes) {
    const png = await page.evaluate(({ x, y, treatment }) => {
      window.studyRenderCrop(4961, 7016, x, y, 1024, 1024, { treatment });
      return document.querySelector('#art').toDataURL('image/png').split(',')[1];
    }, { x, y, treatment });
    await writeFile(`${captures}/native-${name}-${treatment}.png`, Buffer.from(png, 'base64'));
  }
}

try {
  await page.goto('http://127.0.0.1:8000/experiments/043/visual-study.html');
  await page.waitForFunction(() => window.press39 && window.studyState);
  if (!cropsOnly) {
    for (const preset of settings.presets) {
      for (const time of [0.22, 0.52, 0.81])
        await capture(`${preset.name}-${time.toFixed(2)}`, { ...preset.config, time });
    }
    for (let seed = 1; seed <= 12; seed++)
      await capture(`auto-${String(seed).padStart(2, '0')}`, {
        ...settings.baseCfg, seed, composition: 'auto', harmony: 'auto', time: 0.52,
      });
    for (const origin of prior.genesis)
      await capture(`${origin.mode.toLowerCase()}-${origin.seed}`, origin.config);
  }
  for (const preset of settings.presets)
    await crop(`${preset.name}-opening`, preset.config, 1750, 3500);
  await crop('collection-A-cyan', settings.collectionA, 0, 3000);
  await crop('collection-A-yellow', settings.collectionA, 2900, 3900);
  if (errors.length) throw new Error(errors.join('\n'));
  if (!cropsOnly)
    await writeFile(`${root}/capture-results.json`, JSON.stringify({ records, genesis: prior.genesis, errors }, null, 2));
  console.log(JSON.stringify({ views: records.length, crops: settings.presets.length * modes.length + 2 * modes.length, errors }));
} finally {
  await browser.close();
}

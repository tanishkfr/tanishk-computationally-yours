import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { momentGenesis, dailyGenesis } from '../041/genesis.js';

const settings = JSON.parse(await readFile('experiments/041/settings.json', 'utf8'));
const saved = JSON.parse(await readFile('experiments/041/evidence/genesis/evidence.json', 'utf8'));
const out = 'experiments/042/evidence/review';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true,
  args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const records = [];

async function open(material = null) {
  await page.goto(`http://127.0.0.1:8000/experiments/042/visual-study.html${material === null ? '' : `?material=${material}`}`);
  await page.waitForFunction(() => window.press39 && window.studyState);
}

async function capture(name, config, treatments = [0, 1, 2, 3, 4, 5]) {
  await page.evaluate(config => window.press39.applyConfig(config), config);
  for (const treatment of treatments) {
    const state = await page.evaluate(treatment => window.studyRender(null, { treatment }), treatment);
    const png = await page.locator('#art').evaluate(el => el.toDataURL('image/png').split(',')[1]);
    await writeFile(`${out}/${name}-${treatment}.png`, Buffer.from(png, 'base64'));
    records.push({ name, treatment, drawMs: state.drawMs, renderMs: state.renderMs });
  }
}

try {
  await open();
  for (let seed = 1; seed <= 12; seed++) {
    await capture(`auto-${String(seed).padStart(2, '0')}`, {
      ...settings.baseCfg, seed, composition: 'auto', harmony: 'auto',
    });
  }

  const genesis = [];
  for (const record of saved.moments.filter(item => [305572, 20379, 39236].includes(item.seed))) {
    const origin = await momentGenesis(record.timestampUtc, settings.collectionA);
    if (origin.derivedSeed !== record.seed || origin.originId !== record.originId) throw new Error('Moment origin mismatch');
    await capture(`moment-${record.seed}`, origin.initialConfig, [0, 3, 5]);
    genesis.push({ mode: 'Moment', seed: record.seed, originId: origin.originId, config: origin.initialConfig });
  }
  for (const record of saved.daily.filter(item => [319178, 968840].includes(item.seed))) {
    const origin = await dailyGenesis(record.dateUtc, settings.collectionA);
    if (origin.derivedSeed !== record.seed || origin.originId !== record.originId) throw new Error('Daily origin mismatch');
    await capture(`daily-${record.seed}`, origin.initialConfig, [0, 3, 5]);
    genesis.push({ mode: 'Daily', seed: record.seed, originId: origin.originId, config: origin.initialConfig });
  }

  for (const time of settings.moments) {
    await capture(`stage-${time.toFixed(2)}`, { ...settings.collectionA, time }, [0, 3, 5]);
  }

  const families = [
    { id: 0, name: 'mineral', treatment: 2 },
    { id: 1, name: 'engraved', treatment: 3 },
    { id: 2, name: 'granular', treatment: 5 },
    { id: 3, name: 'cellular', treatment: 5 },
    { id: 4, name: 'pigment', treatment: 1 },
    { id: 5, name: 'dendritic', treatment: 5 },
  ];
  for (const family of families) {
    await open(family.id);
    await capture(`forced-${family.name}`, settings.collectionA, [0, family.treatment]);
    for (const treatment of [0, family.treatment]) {
      const png = await page.evaluate(treatment => {
        window.studyRenderCrop(4961, 7016, 0, 3000, 1024, 1024, { treatment });
        return document.querySelector('#art').toDataURL('image/png').split(',')[1];
      }, treatment);
      await writeFile(`${out}/native-${family.name}-${treatment}.png`, Buffer.from(png, 'base64'));
    }
  }

  await writeFile(`${out}/results.json`, JSON.stringify({ records, genesis, errors }, null, 2));
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(JSON.stringify({ captures: records.length, genesis: genesis.length, families: families.length, errors }));
} finally {
  await browser.close();
}

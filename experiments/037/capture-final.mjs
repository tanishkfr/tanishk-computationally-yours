import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = 'experiments/037';
const raw = `${root}/evidence/final`;
await mkdir(raw, { recursive: true });
const prior = JSON.parse(await readFile('experiments/036/settings.json', 'utf8'));
const A = prior.comparison.A;
const auto = seed => ({ ...prior.automaticSheet.config, seed });
const heroes = [
  ['collection-A', A],
  ['diagonal-1', auto(1)],
  ['nested-6', auto(6)],
  ['strata-14', auto(14)],
  ['currents-23', auto(23)],
];
const moments = prior.moments;

const browser = await chromium.launch({ headless: true,
  args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(180000);
const errors = [];
page.on('pageerror', err => errors.push(String(err)));
page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });

async function render(name, cfg, scale) {
  const result = await page.evaluate(({ cfg, scale }) => {
    const state = window.studyRender(scale, cfg);
    return { data: document.querySelector('#art').toDataURL('image/jpeg', 0.94).split(',')[1],
      gesture: state.composition, harmony: state.harmonyLabel };
  }, { cfg, scale });
  await writeFile(`${raw}/${name}.jpg`, Buffer.from(result.data, 'base64'));
  return { name, config: cfg, gesture: result.gesture, harmony: result.harmony };
}

try {
  await page.goto('http://127.0.0.1:8000/experiments/037/');
  await page.waitForFunction(() => window.studyState);
  const selected = [];
  for (const [name, cfg] of heroes) selected.push(await render(`hero-${name}`, cfg, 2));
  for (let i = 0; i < moments.length; i++) {
    await render(`moment-${i + 1}`, { ...A, time: moments[i] }, 1);
  }
  if (errors.length) throw new Error(errors.join('\n'));
  const settings = {
    experiment: '037', basedOn: '036 @ 5d86dc8c30b40b3b3389172f926a5f89b660b847',
    baseCfg: prior.baseCfg, collectionA: A, automaticSheet: prior.automaticSheet,
    heroes: selected, moments, proofConfigs: {
      A4CollectionA: A, A4ContrastingUniverse: auto(14),
      A4Opening: { ...A, time: moments[0] }, A4MemoryHalo: { ...A, time: moments[5] },
    },
    nativeCropSpace: [4961, 7016], nativeCropSize: [900, 900],
    nativeCrops: {
      blue: [1700, 760], red: [1250, 5300],
      orange: [3400, 3500], cyan: [350, 2800],
      matchedSeed5Orange: [1450, 4750], matchedSeed9Emerald: [1650, 850],
    },
    errors,
  };
  await writeFile(`${root}/settings.json`, JSON.stringify(settings, null, 2));
  console.log('Captured five distinct heroes and six narrative moments with exact settings.');
} finally {
  await browser.close();
}

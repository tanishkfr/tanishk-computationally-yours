import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const base = 'experiments/036/evidence';
const raw = `${base}/raw`;
const motion = `${base}/motion-frames`;
await mkdir(raw, { recursive: true });
await mkdir(motion, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(180000);
const errors = [];
page.on('pageerror', error => errors.push(String(error)));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });

const baseCfg = { time: 0.52, regionScale: 1.08, dominance: 0.74, richness: 1,
  density: 0.52, diversity: 0.45, markScale: 1, depth: 1, attraction: 1,
  distortion: 1.05, turbulence: 1, destruction: 1, memory: 1 };
const A = { ...baseCfg, seed: 4, composition: 'asymmetric', harmony: 'vermilion-cobalt' };
const auto = seed => ({ ...baseCfg, seed, composition: 'auto', harmony: 'auto' });
const heroes = [
  ['A-curated-seed-4', A],
  ['warm-seed-2', auto(2)],
  ['cool-seed-9', { ...auto(9), harmony: 'gen-5' }],
  ['triad-seed-9', auto(9)],
  ['spectrum-seed-9', { ...auto(9), harmony: 'gen-4' }],
];

async function visit(n) {
  await page.goto(`http://127.0.0.1:8000/experiments/${n}/`);
  await page.waitForFunction(() => window.studyState);
}
async function render(name, cfg, scale = 1.45, ext = 'jpg') {
  const encoded = await page.evaluate(({ cfg, scale, ext }) => {
    const st = window.studyRender(scale, cfg);
    const mime = ext === 'png' ? 'image/png' : 'image/jpeg';
    return { data: document.querySelector('#art').toDataURL(mime, 0.91).split(',')[1],
      label: st.harmonyLabel, gesture: st.composition };
  }, { cfg, scale, ext });
  await writeFile(`${raw}/${name}.${ext}`, Buffer.from(encoded.data, 'base64'));
  return { name, ...encoded, data: undefined };
}
async function crop(name, cfg, x, y, size = 900) {
  const data = await page.evaluate(({ cfg, x, y, size }) => {
    window.studyRenderCrop(4961, 7016, x, y, size, size, cfg);
    return document.querySelector('#art').toDataURL('image/png').split(',')[1];
  }, { cfg, x, y, size });
  await writeFile(`${base}/${name}.png`, Buffer.from(data, 'base64'));
}

try {
  await visit('035');
  for (const [name, cfg] of [['A', A], ['seed-5', auto(5)], ['seed-9', auto(9)]]) {
    await render(`035-${name}`, cfg);
  }
  // Playwright substitutes only the shader module; all other 036 code stays fixed.
  const cleanupShader = await readFile('experiments/036/variants/cleanup-shaders.js', 'utf8');
  const shaderRoute = async route => route.fulfill({ status: 200, contentType: 'text/javascript', body: cleanupShader });
  await page.route('**/experiments/036/shaders.js', shaderRoute);
  await visit('036');
  await render('cleanup-A', A);
  await page.unroute('**/experiments/036/shaders.js', shaderRoute);
  await visit('036');
  await render('refined-A', A);
  await render('smooth-A', { ...A, density: 0.35 });
  for (const [name, cfg] of [['seed-5', auto(5)], ['seed-9', auto(9)]]) await render(`036-${name}`, cfg);

  const palette = [];
  for (let i = 0; i < 8; i++) {
    palette.push(await render(`palette-${i}`, { ...auto(9), harmony: `gen-${i}` }, 0.95));
  }
  const selected = [];
  for (const [name, cfg] of heroes) selected.push(await render(`hero-${name}`, cfg, 2.0));
  const moments = [0, 0.14, 0.22, 0.52, 0.81, 1];
  for (let i = 0; i < moments.length; i++) {
    await render(`moment-${i + 1}`, { ...A, time: moments[i] }, 1.0);
  }
  await crop('native-A-blue', A, 1700, 760);
  await crop('native-A-red', A, 1250, 5300);
  await crop('native-seed-5-orange', { ...auto(5), harmony: 'vermilion-cobalt' }, 1450, 4750);
  await crop('native-seed-9-emerald', auto(9), 1650, 850);

  for (let i = 0; i < 48; i++) {
    const t = 0.12 + i / 47 * 0.76;
    const frame = await page.evaluate((cfg) => {
      window.studyRender(1.0, cfg);
      return document.querySelector('#art').toDataURL('image/png').split(',')[1];
    }, { ...A, time: t });
    await writeFile(`${motion}/frame-${String(i).padStart(3, '0')}.png`, Buffer.from(frame, 'base64'));
  }
  const settings = {
    experiment: '036', basedOn: '035 @ 8a78c58',
    baseCfg, comparison: { A, seed5: auto(5), seed9: auto(9) },
    heroes: heroes.map(([name, config], i) => ({ name, config, harmonyLabel: selected[i].label })),
    automaticSheet: { seeds: '1-24', config: { ...baseCfg, composition: 'auto', harmony: 'auto' }, scale: 0.74 },
    fixedSeedPalettes: palette.map(({ name, label }, i) => ({ name, label, config: { ...auto(9), harmony: `gen-${i}` } })),
    moments, motion: { candidate: 'A-curated-seed-4', start: 0.12, end: 0.88, frames: 48, fps: 16 },
    nativeCropSpace: [4961, 7016], nativeCrops: {
      'native-A-blue': [1700, 760, 900, 900], 'native-A-red': [1250, 5300, 900, 900],
      'native-seed-5-orange': [1450, 4750, 900, 900], 'native-seed-9-emerald': [1650, 850, 900, 900],
    }, errors,
  };
  await writeFile('experiments/036/settings.json', JSON.stringify(settings, null, 2));
  await writeFile(`${base}/render-index.json`, JSON.stringify({ heroes: selected.map(({ name, label, gesture }) => ({ name, label, gesture })), errors }, null, 2));
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('Captured comparison, palette, hero, narrative, native detail and 48 motion frames.');
} finally {
  await browser.close();
}

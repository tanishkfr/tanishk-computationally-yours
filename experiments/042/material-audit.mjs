import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

// Capture the unchanged 041 renderer before any 042 material treatment.
const settings = JSON.parse(await readFile('experiments/041/settings.json', 'utf8'));
const out = 'experiments/042/evidence/baseline';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));

async function open(material = null) {
  const query = material === null ? '' : `?material=${material}`;
  await page.goto(`http://127.0.0.1:8000/experiments/041/${query}`);
  await page.waitForFunction(() => window.press39 && window.studyState);
}

try {
  const materials = ['mineral', 'engraved', 'granular', 'cellular', 'pigment', 'dendritic'];
  const materialResults = [];
  for (const [id, name] of materials.entries()) {
    await open(id);
    await page.evaluate(config => window.press39.applyConfig(config), settings.collectionA);
    const state = await page.evaluate(() => window.studyState);
    await page.locator('#art').screenshot({ path: `${out}/material-${id}-${name}.png` });
    const native = await page.evaluate(() => {
      window.studyRenderCrop(4961, 7016, 0, 3000, 1024, 1024);
      return document.querySelector('#art').toDataURL('image/png').split(',')[1];
    });
    await writeFile(`${out}/native-${id}-${name}.png`, Buffer.from(native, 'base64'));
    materialResults.push({ id, name, stage: state.stage, seed: state.seed });
  }

  await open();
  await page.evaluate(config => window.press39.applyConfig(config), settings.collectionA);
  await page.locator('#art').screenshot({ path: `${out}/material-combined.png` });
  const native = await page.evaluate(() => {
    window.studyRenderCrop(4961, 7016, 0, 3000, 1024, 1024);
    return document.querySelector('#art').toDataURL('image/png').split(',')[1];
  });
  await writeFile(`${out}/native-combined.png`, Buffer.from(native, 'base64'));

  const automatic = [];
  for (let seed = 1; seed <= 12; seed++) {
    const state = await page.evaluate(config => {
      window.press39.applyConfig(config);
      return window.studyState;
    }, {
      ...settings.baseCfg, seed, composition: 'auto', harmony: 'auto',
    });
    await page.locator('#art').screenshot({ path: `${out}/auto-${String(seed).padStart(2, '0')}.png` });
    automatic.push({ seed, composition: state.composition, harmony: state.harmonyLabel });
  }

  for (const time of settings.moments) {
    await page.evaluate(config => window.press39.applyConfig(config), { ...settings.collectionA, time });
    await page.locator('#art').screenshot({ path: `${out}/stage-${time.toFixed(2)}.png` });
  }

  await writeFile(`${out}/audit.json`, JSON.stringify({ materials: materialResults, automatic, errors }, null, 2));
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(JSON.stringify({ materials: materialResults.length, automatic: automatic.length, stages: settings.moments.length, errors }));
} finally {
  await browser.close();
}

import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const settings = JSON.parse(await readFile('experiments/041/settings.json', 'utf8'));
const out = 'experiments/042/evidence/strength';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true,
  args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));

async function render(name, config, treatment, native = false) {
  await page.evaluate(config => window.press39.applyConfig(config), config);
  const png = await page.evaluate(({ treatment, native }) => {
    if (native) window.studyRenderCrop(4961, 7016, 0, 3000, 1024, 1024, { treatment });
    else window.studyRender(null, { treatment });
    return document.querySelector('#art').toDataURL('image/png').split(',')[1];
  }, { treatment, native });
  await writeFile(`${out}/${name}-${treatment}${native ? '-native' : ''}.png`, Buffer.from(png, 'base64'));
}

try {
  for (const [id, name, variants] of [[4, 'pigment', [0, 1, 6]], [0, 'mineral', [0, 2, 7]]]) {
    await page.goto(`http://127.0.0.1:8000/experiments/042/visual-study.html?material=${id}`);
    await page.waitForFunction(() => window.press39 && window.studyState);
    for (const treatment of variants) {
      await render(`forced-${name}`, settings.collectionA, treatment);
      await render(`forced-${name}`, settings.collectionA, treatment, true);
    }
  }
  await page.goto('http://127.0.0.1:8000/experiments/042/visual-study.html');
  await page.waitForFunction(() => window.press39 && window.studyState);
  for (const preset of settings.presets) {
    for (const treatment of [0, 6, 7]) await render(preset.name, preset.config, treatment);
  }
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(JSON.stringify({ forcedMaterials: 2, presets: 5, errors }));
} finally {
  await browser.close();
}

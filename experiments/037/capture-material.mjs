import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = 'experiments/037/evidence/material';
await mkdir(root, { recursive: true });
const settings = JSON.parse(await readFile('experiments/036/settings.json', 'utf8'));
const A = settings.comparison.A;
const auto = seed => ({ ...settings.automaticSheet.config, seed });
const crops = [
  ['blue', A, 1700, 760],
  ['red', A, 1250, 5300],
  ['orange', A, 3400, 3500],
  ['cyan', A, 350, 2800],
  ['seed5-orange', { ...auto(5), composition: 'cellular', harmony: 'vermilion-cobalt' }, 1450, 4750],
  ['seed9-emerald', { ...auto(9), composition: 'strata' }, 1650, 850],
];

const browser = await chromium.launch({ headless: true,
  args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(180000);
const errors = [];
page.on('pageerror', err => errors.push(String(err)));
page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });

try {
  for (const version of ['036', '037']) {
    await page.goto(`http://127.0.0.1:8000/experiments/${version}/`);
    await page.waitForFunction(() => window.studyState);
    const full = await page.evaluate(cfg => {
      window.studyRender(1.45, cfg);
      return document.querySelector('#art').toDataURL('image/png').split(',')[1];
    }, A);
    await writeFile(`${root}/${version}-A.png`, Buffer.from(full, 'base64'));
    for (const [name, cfg, x, y] of crops) {
      const data = await page.evaluate(({ cfg, x, y }) => {
        window.studyRenderCrop(4961, 7016, x, y, 900, 900, cfg);
        return document.querySelector('#art').toDataURL('image/png').split(',')[1];
      }, { cfg, x, y });
      await writeFile(`${root}/${version}-${name}.png`, Buffer.from(data, 'base64'));
    }
  }
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('Captured two matched full views and twelve native A2 crops.');
} finally {
  await browser.close();
}

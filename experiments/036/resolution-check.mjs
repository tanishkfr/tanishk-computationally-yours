import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir, writeFile } from 'node:fs/promises';

const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
const dir = 'experiments/036/evidence/resolution';
await mkdir(dir, { recursive: true });
try {
  await page.goto('http://127.0.0.1:8000/experiments/036/');
  await page.waitForFunction(() => window.studyState);
  for (const time of [0.52, 0.58]) {
    for (const [name, fullW, fullH] of [['preview', 420, 594], ['detail-3x', 1260, 1782], ['native-A2', 4961, 7016]]) {
      const x = Math.round(fullW * 140 / 420);
      const y = Math.round(fullH * 40 / 594);
      const size = Math.round(fullW * 75 / 420);
      const b64 = await page.evaluate(({ fullW, fullH, x, y, size, time }) => {
        window.studyRenderCrop(fullW, fullH, x, y, size, size, {
          seed: 4, time, composition: 'asymmetric', harmony: 'vermilion-cobalt',
          regionScale: 1.08, dominance: 0.74, density: 0.52, diversity: 0.45,
          distortion: 1.05,
        });
        return document.querySelector('#art').toDataURL('image/png').split(',')[1];
      }, { fullW, fullH, x, y, size, time });
      await writeFile(`${dir}/${time.toFixed(2)}-${name}.png`, Buffer.from(b64, 'base64'));
    }
  }
} finally { await browser.close(); }

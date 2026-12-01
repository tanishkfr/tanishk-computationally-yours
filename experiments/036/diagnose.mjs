import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir, writeFile } from 'node:fs/promises';

const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const study = process.argv[2] || '035';
const root = `experiments/036/diagnostics/${study}`;
await mkdir(root, { recursive: true });
const cfgs = [
  { seed: 4, composition: 'asymmetric', harmony: 'vermilion-cobalt' },
  { seed: 5, composition: 'auto', harmony: 'vermilion-cobalt' },
];
const regions = [
  { name: 'upper', x: 420, y: 120 },
  { name: 'lower', x: 250, y: 1190 },
];
try {
  await page.goto(`http://127.0.0.1:8000/experiments/${study}/`);
  await page.waitForFunction(() => window.studyState);
  for (const cfg of cfgs) {
    for (const region of regions) {
      for (const mat of [-1, 0, 1, 2, 3, 4, 5]) {
        const b64 = await page.evaluate(({ cfg, region, mat }) => {
          window.studyRenderCrop(1260, 1782, region.x, region.y, 500, 500, { ...cfg, time: 0.52, materialStudy: mat < 0 ? null : mat });
          return document.querySelector('#art').toDataURL('image/png').split(',')[1];
        }, { cfg, region, mat });
        await writeFile(`${root}/seed-${cfg.seed}-${region.name}-mat-${mat}.png`, Buffer.from(b64, 'base64'));
      }
    }
  }
} finally {
  await browser.close();
}

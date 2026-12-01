import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = 'experiments/037/evidence/isolation';
await mkdir(root, { recursive: true });
const settings = JSON.parse(await readFile('experiments/036/settings.json', 'utf8'));
const browser = await chromium.launch({ headless: true,
  args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(180000);
const errors = [];
page.on('pageerror', err => errors.push(String(err)));
page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });

try {
  for (const material of [0, 1, 3, 4]) {
    await page.goto(`http://127.0.0.1:8000/experiments/037/?material=${material}`);
    await page.waitForFunction(() => window.studyState);
    for (const seed of [7, 10, 21]) {
      const data = await page.evaluate(cfg => {
        window.studyRender(1.15, cfg);
        return document.querySelector('#art').toDataURL('image/jpeg', 0.94).split(',')[1];
      }, { ...settings.automaticSheet.config, seed });
      await writeFile(`${root}/seed-${seed}-material-${material}.jpg`, Buffer.from(data, 'base64'));
    }
  }
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('Captured material isolation for Seeds 7, 10 and 21.');
} finally {
  await browser.close();
}

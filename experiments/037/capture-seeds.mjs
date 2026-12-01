import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = 'experiments/037/evidence/seeds';
const settings = JSON.parse(await readFile('experiments/036/settings.json', 'utf8'));
const browser = await chromium.launch({ headless: true,
  args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(180000);
const errors = [];
page.on('pageerror', err => errors.push(String(err)));
page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
const index = [];

try {
  for (const version of ['036', '037']) {
    await mkdir(`${root}/${version}`, { recursive: true });
    await page.goto(`http://127.0.0.1:8000/experiments/${version}/`);
    await page.waitForFunction(() => window.studyState);
    for (let seed = 1; seed <= 24; seed++) {
      const cfg = { ...settings.automaticSheet.config, seed };
      const result = await page.evaluate(cfg => {
        const state = window.studyRender(0.74, cfg);
        return { data: document.querySelector('#art').toDataURL('image/jpeg', 0.94).split(',')[1],
          harmony: state.harmonyLabel, gesture: state.composition };
      }, cfg);
      await writeFile(`${root}/${version}/${String(seed).padStart(2, '0')}.jpg`,
        Buffer.from(result.data, 'base64'));
      index.push({ version, seed, config: cfg, harmony: result.harmony, gesture: result.gesture });
    }
  }
  if (errors.length) throw new Error(errors.join('\n'));
  await writeFile(`${root}/index.json`, JSON.stringify({ samples: index, errors }, null, 2));
  console.log('Captured matched 036 and 037 automatic Seeds 1–24.');
} finally {
  await browser.close();
}

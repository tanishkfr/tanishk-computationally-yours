import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';
const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const checks = [];
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('http://127.0.0.1:8000/experiments/037/');
    await page.waitForFunction(() => window.studyState);
    await page.screenshot({ path: `experiments/037/evidence/preview-${width}.jpg`, type: 'jpeg', quality: 88, fullPage: true });
    await page.locator('#harmony').selectOption('gen-5');
    await page.waitForFunction(() => window.studyState.harmonyLabel.includes('Cool Spectral'));
    const chosenHarmony = await page.evaluate(() => window.studyState.harmonyLabel);
    checks.push(await page.evaluate(({ errors, chosenHarmony }) => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth,
      canvas: [document.querySelector('#art').width, document.querySelector('#art').height],
      stage: document.querySelector('#stage-label').textContent, chosenHarmony, errors }), { errors, chosenHarmony }));
    await page.close();
  }
  await writeFile('experiments/037/evidence/ui-check.json', JSON.stringify(checks, null, 2));
  console.log(JSON.stringify(checks, null, 2));
} finally { await browser.close(); }

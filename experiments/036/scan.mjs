import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir, writeFile } from 'node:fs/promises';

const study = process.argv[2] || '036';
const dir = `experiments/036/diagnostics/scan-${study}`;
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
try {
  await page.goto(`http://127.0.0.1:8000/experiments/${study}/`);
  await page.waitForFunction(() => window.studyState);
  for (let seed = 1; seed <= 24; seed++) {
    const result = await page.evaluate((seed) => {
      const st = window.studyRender(0.74, { seed, time: 0.52, composition: 'auto', harmony: 'auto' });
      return { image: document.querySelector('#art').toDataURL('image/jpeg', 0.86).split(',')[1], harmony: st.harmonyLabel, material: st.composition };
    }, seed);
    await writeFile(`${dir}/${String(seed).padStart(2, '0')}.jpg`, Buffer.from(result.image, 'base64'));
    console.log(`${seed}: ${result.harmony}, ${result.material}`);
  }
} finally {
  await browser.close();
}

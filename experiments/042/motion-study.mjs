import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const settings = JSON.parse(await readFile('experiments/041/settings.json', 'utf8'));
const out = 'experiments/042/evidence/motion-frames';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true,
  args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));

try {
  await page.goto('http://127.0.0.1:8000/experiments/042/visual-study.html');
  await page.waitForFunction(() => window.press39 && window.studyState);
  for (let frame = 0; frame < 60; frame++) {
    const time = frame / 59;
    const png = await page.evaluate(({ config, time }) => {
      window.press39.applyConfig({ ...config, time });
      window.studyRender(null, { treatment: 0 });
      const art = document.querySelector('#art');
      const before = document.createElement('canvas');
      before.width = art.width;
      before.height = art.height;
      before.getContext('2d').drawImage(art, 0, 0);
      window.studyRender(null, { treatment: 3 });
      const combined = document.createElement('canvas');
      combined.width = art.width * 2;
      combined.height = art.height + 44;
      const pen = combined.getContext('2d');
      pen.fillStyle = '#0d0d11';
      pen.fillRect(0, 0, combined.width, combined.height);
      pen.drawImage(before, 0, 0);
      pen.drawImage(art, art.width, 0);
      pen.fillStyle = '#f0ede5';
      pen.font = '16px Arial';
      pen.fillText(`041 / ${time.toFixed(2)}`, 10, art.height + 29);
      pen.fillText(`Engraved study / ${time.toFixed(2)}`, art.width + 10, art.height + 29);
      return combined.toDataURL('image/png').split(',')[1];
    }, { config: settings.collectionA, time });
    await writeFile(`${out}/frame-${String(frame).padStart(3, '0')}.png`, Buffer.from(png, 'base64'));
  }
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(JSON.stringify({ frames: 60, errors }));
} finally {
  await browser.close();
}

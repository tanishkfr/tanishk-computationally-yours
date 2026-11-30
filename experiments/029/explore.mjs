import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile, stat } from 'node:fs/promises';

const GPU_ARGS = ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ headless: true, args: GPU_ARGS });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(120000);
page.on('pageerror', (err) => console.error('PAGE ERROR:', err));
page.on('console', (msg) => {
  if (msg.type() === 'error') console.error('CONSOLE ERROR:', msg.text());
});

async function composeGrid(items, cols, outPath, quality = 0.85, maxW = 1520) {
  const b64 = await page.evaluate(
    async ({ items, cols, quality, maxW }) => {
      const imgs = await Promise.all(
        items.map((it) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res({ im, label: it.label }); im.onerror = rej; im.src = it.dataUrl; }))
      );
      const rawW = imgs[0].im.width;
      const rawH = imgs[0].im.height;
      const pad = 12;
      const labelH = 28;
      const scale = Math.min(1, (maxW - (cols + 1) * pad) / (cols * rawW));
      const cw = Math.round(rawW * scale);
      const ch = Math.round(rawH * scale);
      const rows = Math.ceil(imgs.length / cols);
      const out = document.createElement('canvas');
      out.width = cols * cw + (cols + 1) * pad;
      out.height = rows * (ch + labelH) + (rows + 1) * pad;
      const ctx = out.getContext('2d');
      ctx.fillStyle = '#0c0c0f';
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.font = '600 15px system-ui, -apple-system, sans-serif';
      ctx.textBaseline = 'middle';
      imgs.forEach(({ im, label }, idx) => {
        const x = pad + (idx % cols) * (cw + pad);
        const y = pad + Math.floor(idx / cols) * (ch + labelH + pad);
        ctx.drawImage(im, x, y, cw, ch);
        ctx.fillStyle = '#efeae0';
        ctx.fillText(label, x + 2, y + ch + labelH * 0.5);
      });
      return out.toDataURL('image/jpeg', quality).split(',')[1];
    },
    { items, cols, quality, maxW }
  );
  await writeFile(outPath, Buffer.from(b64, 'base64'));
  const st = await stat(outPath);
  console.log(`${outPath}: ${(st.size / 1024).toFixed(1)} KB`);
}

try {
  await page.goto('http://127.0.0.1:8000/experiments/029/');
  await page.waitForFunction(() => window.studyState);

  // 1. Controlled Studies A / B / C comparison (seed=1, time=0.56)
  const abcItems = [];
  for (const [mode, label] of [
    ['A', 'Study A · Pigment & Microstructure (2D)'],
    ['B', 'Study B · Procedural Mark-Making (2D Print)'],
    ['C', 'Study C · Spatially Projected Abstraction (3D Comp + 2D Marks)'],
  ]) {
    const res = await page.evaluate((studyMode) => {
      const st = window.studyRender(1.25, { studyMode, seed: 1, time: 0.56, tilt: 0.26 });
      return { dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.92), drawMs: st.drawMs };
    }, mode);
    console.log(`Study ${mode}: draw=${res.drawMs.toFixed(1)}ms`);
    abcItems.push({ dataUrl: res.dataUrl, label });
    await writeFile(`experiments/029/study-${mode.toLowerCase()}.jpg`, Buffer.from(res.dataUrl.split(',')[1], 'base64'));
  }
  await composeGrid(abcItems, 3, 'experiments/029/comparison-studies-abc.jpg', 0.85, 1520);

  // 2. All 6 Colour-as-Material isolation studies (colour & monochrome!)
  const matLabels = [
    '0 · Crimson Fractured Pigment',
    '1 · Cobalt Flowing Contours',
    '2 · Amber Granular Stippling',
    '3 · Emerald Cellular Marbling',
    '4 · Magenta Broken Marks',
    '5 · Turquoise Dendritic Network',
  ];
  const colItems = [];
  const monoItems = [];
  for (let m = 0; m < 6; m++) {
    const cUrl = await page.evaluate((mat) => {
      window.studyRender(1.0, { studyMode: 'C', seed: 1, time: 0.56, materialStudy: mat, monochrome: 0 });
      return document.querySelector('#art').toDataURL('image/jpeg', 0.90);
    }, m);
    colItems.push({ dataUrl: cUrl, label: matLabels[m] });

    const mUrl = await page.evaluate((mat) => {
      window.studyRender(1.0, { studyMode: 'C', seed: 1, time: 0.56, materialStudy: mat, monochrome: 1 });
      return document.querySelector('#art').toDataURL('image/jpeg', 0.90);
    }, m);
    monoItems.push({ dataUrl: mUrl, label: `${matLabels[m]} (Mono)` });
  }
  await composeGrid(colItems, 3, 'experiments/029/materials-colour.jpg', 0.78, 1200);
  await composeGrid(monoItems, 3, 'experiments/029/materials-monochrome.jpg', 0.78, 1200);
} finally {
  await browser.close();
}

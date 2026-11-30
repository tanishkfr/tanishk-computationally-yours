import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';

const GPU_ARGS = ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'];

const browser = await chromium.launch({ headless: true, args: GPU_ARGS });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(120000);
page.on('pageerror', (err) => console.error('PAGE ERROR:', err));
page.on('console', (msg) => {
  if (msg.type() === 'error') console.error('CONSOLE ERROR:', msg.text());
});

async function composeGrid(items, cols, outPath, quality = 0.88) {
  // items: [{ dataUrl, label }]
  const b64 = await page.evaluate(
    async ({ items, cols, quality }) => {
      const imgs = await Promise.all(
        items.map(
          (it) =>
            new Promise((res, rej) => {
              const img = new Image();
              img.onload = () => res({ img, label: it.label });
              img.onerror = rej;
              img.src = it.dataUrl;
            })
        )
      );
      const cw = imgs[0].img.width;
      const ch = imgs[0].img.height;
      const rows = Math.ceil(imgs.length / cols);
      const pad = 16;
      const labelH = 34;
      const out = document.createElement('canvas');
      out.width = cols * cw + (cols + 1) * pad;
      out.height = rows * (ch + labelH) + (rows + 1) * pad;
      const ctx = out.getContext('2d');
      ctx.fillStyle = '#0d0d11';
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.font = '600 18px system-ui, -apple-system, sans-serif';
      ctx.textBaseline = 'middle';
      imgs.forEach(({ img, label }, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const x = pad + col * (cw + pad);
        const y = pad + row * (ch + labelH + pad);
        ctx.drawImage(img, x, y);
        ctx.fillStyle = '#eee9df';
        ctx.fillText(label, x + 2, y + ch + labelH * 0.5);
      });
      return out.toDataURL('image/jpeg', quality).split(',')[1];
    },
    { items, cols, quality }
  );
  await writeFile(outPath, Buffer.from(b64, 'base64'));
}

try {
  await page.goto('http://127.0.0.1:8000/experiments/027/');
  await page.waitForFunction(() => window.studyState);
  const init = await page.evaluate(() => ({
    renderer: window.studyState.gpuRenderer,
    software: window.studyState.isSoftwareGpu,
    bakeMs: window.studyState.bakeMs,
    drawMs: window.studyState.drawMs,
    total: window.studyState.total,
    consumed: window.studyState.consumed,
    horizon: window.studyState.horizon,
  }));
  console.log('GPU INIT:', JSON.stringify(init));

  // 1. Controlled 3-approach comparison (seed=1, time=0.60, scale=1.25)
  const abcItems = [];
  for (const [approach, label] of [
    ['A', 'A · Enhanced 025 (2D)'],
    ['B', 'B · 2.5D Surface Relief'],
    ['C', 'C · Procedural 3D Surface'],
  ]) {
    const res = await page.evaluate(
      ({ approach }) => {
        const st = window.studyRender(1.25, { approach, seed: 1, time: 0.6, colourMode: 'colony', tilt: 0.24 });
        return {
          dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.92),
          drawMs: st.drawMs,
          bakeMs: st.bakeMs,
        };
      },
      { approach }
    );
    console.log(`Approach ${approach}: draw=${res.drawMs.toFixed(1)}ms bake=${res.bakeMs.toFixed(1)}ms`);
    abcItems.push({ dataUrl: res.dataUrl, label });
    await writeFile(`experiments/027/approach-${approach.toLowerCase()}.jpg`, Buffer.from(res.dataUrl.split(',')[1], 'base64'));
  }
  await composeGrid(abcItems, 3, 'experiments/027/comparison-approaches-abc.jpg', 0.86);

  // 2. Monochrome 4-Material Isolation Study (Approach B 2.5D Relief so height & structure shine!)
  const matNames = ['0 · Liquid Membranes', '1 · Crystalline Mineral', '2 · Raised Impasto', '3 · Organic Networks'];
  const monoItems = [];
  const colItems = [];
  for (let m = 0; m < 4; m++) {
    const resMono = await page.evaluate(
      (mat) => {
        const st = window.studyRender(1.0, {
          approach: 'B',
          seed: 1,
          time: 0.6,
          materialStudy: mat,
          monochrome: 1,
          depth: 1.15,
        });
        return document.querySelector('#art').toDataURL('image/jpeg', 0.92);
      },
      m
    );
    monoItems.push({ dataUrl: resMono, label: `${matNames[m]} (Mono)` });

    const resCol = await page.evaluate(
      (mat) => {
        const st = window.studyRender(1.0, {
          approach: 'B',
          seed: 1,
          time: 0.6,
          materialStudy: mat,
          monochrome: 0,
          depth: 1.15,
        });
        return document.querySelector('#art').toDataURL('image/jpeg', 0.92);
      },
      m
    );
    colItems.push({ dataUrl: resCol, label: matNames[m] });
  }
  await composeGrid(monoItems, 4, 'experiments/027/monochrome-materials.jpg', 0.85);
  await composeGrid(colItems, 4, 'experiments/027/materials-colour.jpg', 0.85);

  console.log('Saved comparison-approaches-abc.jpg, monochrome-materials.jpg, materials-colour.jpg');
} finally {
  await browser.close();
}

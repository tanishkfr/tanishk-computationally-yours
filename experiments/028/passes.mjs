import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile, readFile, stat } from 'node:fs/promises';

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
      const rawW = imgs[0].img.width;
      const rawH = imgs[0].img.height;
      const pad = 14;
      const labelH = 30;
      const scale = Math.min(1, (maxW - (cols + 1) * pad) / (cols * rawW));
      const cw = Math.round(rawW * scale);
      const ch = Math.round(rawH * scale);
      const rows = Math.ceil(imgs.length / cols);
      const out = document.createElement('canvas');
      out.width = cols * cw + (cols + 1) * pad;
      out.height = rows * (ch + labelH) + (rows + 1) * pad;
      const ctx = out.getContext('2d');
      ctx.fillStyle = '#0c0c10';
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.font = '600 16px system-ui, -apple-system, sans-serif';
      ctx.textBaseline = 'middle';
      imgs.forEach(({ img, label }, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const x = pad + col * (cw + pad);
        const y = pad + row * (ch + labelH + pad);
        ctx.drawImage(img, x, y, cw, ch);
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
  await page.goto('http://127.0.0.1:8000/experiments/028/');
  await page.waitForFunction(() => window.studyState);

  // 1. Controlled Pass A -> Pass B -> Pass C comparison (seed=1, t=0.56)
  const passItems = [];
  for (const [pm, label] of [
    [0, 'Pass A · Material Imperfections & Jewel Colour'],
    [1, 'Pass B · Deeper Asymmetric Funnel & Lighting'],
    [2, 'Pass C · Micro-Detail, AA Rim & Smooth Emergence'],
  ]) {
    const res = await page.evaluate((passMode) => {
      const st = window.studyRender(1.25, { approach: 'C', seed: 1, time: 0.56, passMode, forceHighMesh: true });
      return {
        dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.92),
        consumed: st.consumed,
        total: st.total,
        horizon: st.horizon,
        drawMs: st.drawMs,
      };
    }, pm);
    console.log(`Pass ${pm}: consumed=${res.consumed}/${res.total} horizon=${res.horizon.toFixed(1)} draw=${res.drawMs.toFixed(1)}ms`);
    passItems.push({ dataUrl: res.dataUrl, label });
    if (pm === 2) {
      await writeFile('experiments/028/hero-seed-1.jpg', Buffer.from(res.dataUrl.split(',')[1], 'base64'));
    }
  }
  await composeGrid(passItems, 3, 'experiments/028/refinement-passes.jpg', 0.85, 1480);

  // 2. Controlled 027 vs 028 comparison (seed=1, Approach C)
  const img027 = `data:image/jpeg;base64,${(await readFile('experiments/027/hero-seed-1.jpg')).toString('base64')}`;
  await composeGrid(
    [
      { dataUrl: img027, label: '027 · Previous Foundation (Seed 1, Approach C)' },
      { dataUrl: passItems[2].dataUrl, label: '028 · Refined Final Universe (Seed 1, Approach C)' },
    ],
    2,
    'experiments/028/comparison-027-028.jpg',
    0.86,
    1200
  );

  // 3. Six-Print Narrative Check across SERIES_TIMES
  const seriesItems = [];
  const times = [0.0, 0.13, 0.27, 0.56, 0.80, 1.0];
  const titles = ['I · Existence', 'II · Desire', 'III · Attraction', 'IV · Everything', 'V · Consumption', 'VI · Nothing'];
  for (let i = 0; i < times.length; i++) {
    const t = times[i];
    const res = await page.evaluate((time) => {
      const st = window.studyRender(1.0, { approach: 'C', seed: 1, time, passMode: 2, forceHighMesh: true });
      return {
        dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.90),
        consumed: st.consumed,
        total: st.total,
        horizon: st.horizon,
      };
    }, t);
    console.log(`Print ${i + 1} (t=${t.toFixed(2)}): consumed=${res.consumed}/${res.total} (${((res.consumed / res.total) * 100).toFixed(1)}%) horizon=${res.horizon.toFixed(1)}`);
    seriesItems.push({ dataUrl: res.dataUrl, label: `${titles[i]} (t=${t.toFixed(2)})` });
  }
  await composeGrid(seriesItems, 3, 'experiments/028/primary-series.jpg', 0.84, 1380);
} finally {
  await browser.close();
}

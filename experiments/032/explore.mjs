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

async function composeGrid(items, cols, outPath, quality = 0.84, maxW = 1520) {
  const b64 = await page.evaluate(
    async ({ items, cols, quality, maxW }) => {
      const imgs = await Promise.all(
        items.map(
          (it) =>
            new Promise((res, rej) => {
              const im = new Image();
              im.onload = () => res({ im, label: it.label });
              im.onerror = rej;
              im.src = it.dataUrl;
            })
        )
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
      ctx.font = '600 14px system-ui, -apple-system, sans-serif';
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
  // Capture 031 baselines for Seeds 4, 9, 5 first for exact side-by-side comparison
  await page.goto('http://127.0.0.1:8000/experiments/031/');
  await page.waitForFunction(() => window.studyState);
  const base031 = {};
  for (const s of [4, 9, 5]) {
    base031[s] = await page.evaluate((seed) => {
      window.studyRender(1.0, { seed, time: 0.56, density: 0.70, passMode: 2 });
      return document.querySelector('#art').toDataURL('image/jpeg', 0.90);
    }, s);
  }

  // Switch to 032
  await page.goto('http://127.0.0.1:8000/experiments/032/');
  await page.waitForFunction(() => window.studyState);

  // 1. Controlled Perspective Comparison (depth 0.65, 0.95, 1.15, 1.35) on Seed 4
  const perspItems = [];
  for (const [depth, label] of [
    [0.65, 'Depth 0.65 · Subtle Oblique'],
    [0.95, 'Depth 0.95 · Balanced Oblique Plunge'],
    [1.15, 'Depth 1.15 · Deep Elliptical Funnel'],
    [1.35, 'Depth 1.35 · Steep Overhang Descent'],
  ]) {
    const dataUrl = await page.evaluate((d) => {
      window.studyRender(1.0, { seed: 4, time: 0.52, abundance: 1.08, depth: d, density: 0.74 });
      return document.querySelector('#art').toDataURL('image/jpeg', 0.90);
    }, depth);
    perspItems.push({ dataUrl, label });
  }
  await composeGrid(perspItems, 4, 'experiments/032/perspective-comparison.jpg', 0.84, 1560);

  // 2. Direct 031 vs 032 comparison across collaborator-preferred Seeds 4, 9, 5
  const cmpItems = [];
  for (const s of [4, 9, 5]) {
    cmpItems.push({ dataUrl: base031[s], label: `031 · Seed ${s} (t=0.56)` });
  }
  const heroSpecs = [
    { seed: 4, time: 0.52, abundance: 1.08, depth: 1.00, density: 0.74 },
    { seed: 9, time: 0.54, abundance: 1.05, depth: 1.02, density: 0.74 },
    { seed: 5, time: 0.54, abundance: 1.05, depth: 1.02, density: 0.74 },
  ];
  for (const spec of heroSpecs) {
    const info = await page.evaluate((cfg) => {
      const st = window.studyRender(1.0, cfg);
      return { dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.90), comp: st.composition };
    }, spec);
    cmpItems.push({ dataUrl: info.dataUrl, label: `032 · Seed ${spec.seed} (${info.comp}, oblique)` });
  }
  await composeGrid(cmpItems, 3, 'experiments/032/comparison-031-032.jpg', 0.84, 1380);

  // 3. Intermediate Density Print-Scale 3x Crops (0.50, 0.72, 0.92, 1.12) on Seed 4
  const densCrops = [];
  for (const d of [0.50, 0.72, 0.92, 1.12]) {
    const dataUrl = await page.evaluate((density) => {
      window.studyRenderCrop(420 * 3, 594 * 3, 390, 620, 480, 480, { seed: 4, time: 0.52, abundance: 1.08, depth: 1.00, density });
      return document.querySelector('#art').toDataURL('image/jpeg', 0.92);
    }, d);
    densCrops.push({ dataUrl, label: `Density ${d.toFixed(2)} · Print-Scale 3× Crop (Seed 4)` });
  }
  await composeGrid(densCrops, 4, 'experiments/032/density-crops.jpg', 0.85, 1600);

  // 4. Refined Hyperspeed Incoming Streams (Print III candidates across Seeds 4, 9, 5)
  const streamItems = [];
  for (const [seed, time, ab, label] of [
    [4, 0.21, 1.08, 'Seed 4 · t=0.21 (Multi-Scale Streams)'],
    [4, 0.24, 1.08, 'Seed 4 · t=0.24 (Converging Filaments)'],
    [9, 0.22, 1.05, 'Seed 9 · t=0.22 (Multi-Scale Streams)'],
    [5, 0.22, 1.05, 'Seed 5 · t=0.22 (Multi-Scale Streams)'],
  ]) {
    const res = await page.evaluate(({ s, t, a }) => {
      const st = window.studyRender(1.0, { seed: s, time: t, abundance: a, depth: 1.00, density: 0.74 });
      return { dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.90), active: st.active, consumed: st.consumed };
    }, { s: seed, t: time, a: ab });
    streamItems.push({ dataUrl: res.dataUrl, label: `${label}` });
    console.log(`Stream seed=${seed} t=${time}: active=${res.active} consumed=${res.consumed}`);
  }
  await composeGrid(streamItems, 4, 'experiments/032/incoming-streams.jpg', 0.84, 1560);

  // 5. Destructive-Stage Alternatives (Print V candidates at t=0.76, 0.80, 0.83, 0.86 on Seed 4)
  const destItems = [];
  for (const t of [0.76, 0.80, 0.83, 0.86]) {
    const res = await page.evaluate((time) => {
      const st = window.studyRender(1.0, { seed: 4, time, abundance: 1.08, depth: 1.00, density: 0.74, destruction: 1.0 });
      const pct = ((st.consumed / st.total) * 100).toFixed(1);
      return {
        dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.90),
        pct,
        horizon: st.horizon.toFixed(1),
        consumed: st.consumed,
        total: st.total,
      };
    }, t);
    destItems.push({
      dataUrl: res.dataUrl,
      label: `t=${t.toFixed(2)} · ${res.pct}% consumed · O=${res.horizon}mm`,
    });
    console.log(`Destruction t=${t}: ${res.consumed}/${res.total} (${res.pct}%), horizon=${res.horizon}mm`);
  }
  await composeGrid(destItems, 4, 'experiments/032/destruction-alternatives.jpg', 0.84, 1560);

  // 6. Curated variations for Seeds 4, 9, 5 (testing distortion / depth / markScale)
  const curItems = [];
  const curConfigs = [
    { seed: 4, time: 0.52, abundance: 1.08, depth: 1.00, distortion: 1.05, markScale: 1.00, density: 0.74, label: 'Seed 4 · A (depth 1.00, dist 1.05)' },
    { seed: 4, time: 0.50, abundance: 1.12, depth: 1.10, distortion: 1.20, markScale: 0.96, density: 0.78, label: 'Seed 4 · B (depth 1.10, dist 1.20)' },
    { seed: 9, time: 0.54, abundance: 1.05, depth: 1.02, distortion: 1.05, markScale: 1.00, density: 0.74, label: 'Seed 9 · A (depth 1.02, dist 1.05)' },
    { seed: 9, time: 0.52, abundance: 1.08, depth: 1.12, distortion: 1.20, markScale: 0.96, density: 0.78, label: 'Seed 9 · B (depth 1.12, dist 1.20)' },
    { seed: 5, time: 0.54, abundance: 1.05, depth: 1.02, distortion: 1.05, markScale: 1.00, density: 0.74, label: 'Seed 5 · A (depth 1.02, dist 1.05)' },
    { seed: 5, time: 0.52, abundance: 1.08, depth: 1.12, distortion: 1.20, markScale: 0.96, density: 0.78, label: 'Seed 5 · B (depth 1.12, dist 1.20)' },
  ];
  for (const c of curConfigs) {
    const dataUrl = await page.evaluate((cfg) => {
      window.studyRender(1.0, cfg);
      return document.querySelector('#art').toDataURL('image/jpeg', 0.90);
    }, c);
    curItems.push({ dataUrl, label: c.label });
  }
  await composeGrid(curItems, 3, 'experiments/032/curated-seeds.jpg', 0.83, 1380);
} finally {
  await browser.close();
}

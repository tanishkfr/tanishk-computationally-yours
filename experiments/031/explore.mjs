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

async function composeGrid(items, cols, outPath, quality = 0.83, maxW = 1480) {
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
  await page.goto('http://127.0.0.1:8000/experiments/031/');
  await page.waitForFunction(() => window.studyState);

  // 1. Controlled Refinement Passes (Pass A -> Pass B -> Pass C)
  const passItems = [];
  for (const [pm, label] of [
    [0, 'Pass A · Intermediate Texture & Material Character'],
    [1, 'Pass B · Optical Colour & Interacting Materials'],
    [2, 'Pass C · Smooth Horizon, Depth & Hyperspeed'],
  ]) {
    const res = await page.evaluate((passMode) => {
      const st = window.studyRender(1.25, { seed: 1, time: 0.56, density: 0.70, passMode });
      return { dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.92), drawMs: st.drawMs };
    }, pm);
    console.log(`Pass ${pm}: draw=${res.drawMs.toFixed(1)}ms`);
    passItems.push({ dataUrl: res.dataUrl, label });
    if (pm === 2) {
      await writeFile('experiments/031/hero-seed-1.jpg', Buffer.from(res.dataUrl.split(',')[1], 'base64'));
    }
  }
  await composeGrid(passItems, 3, 'experiments/031/refinement-passes.jpg', 0.83, 1480);

  // 2. Controlled 029 vs 030 vs 031 comparison
  const img029 = `data:image/jpeg;base64,${(await readFile('experiments/029/hero-seed-1.jpg')).toString('base64')}`;
  const img030 = `data:image/jpeg;base64,${(await readFile('experiments/030/hero-seed-1.jpg')).toString('base64')}`;
  await composeGrid(
    [
      { dataUrl: img029, label: '029 · Dense Uniform Printmaking' },
      { dataUrl: img030, label: '030 · Over-Simplified Broad Planes' },
      { dataUrl: passItems[2].dataUrl, label: '031 · Controlled Complexity (Balanced)' },
    ],
    3,
    'experiments/031/comparison-029-030-031.jpg',
    0.83,
    1480
  );

  // 3. Controlled Texture-Density Comparison (0.35 vs 0.70 vs 1.15)
  const densItems = [];
  for (const [d, label] of [
    [0.35, 'Density 0.35 · Calm Mineral Planes with Internal Character'],
    [0.70, 'Density 0.70 · Controlled Complexity (Selected Default)'],
    [1.15, 'Density 1.15 · Intricate Polarized Microscopic Detail'],
  ]) {
    const dataUrl = await page.evaluate((density) => {
      window.studyRender(1.0, { seed: 1, time: 0.56, density, passMode: 2 });
      return document.querySelector('#art').toDataURL('image/jpeg', 0.90);
    }, d);
    densItems.push({ dataUrl, label });
  }
  await composeGrid(densItems, 3, 'experiments/031/density-comparison.jpg', 0.82, 1440);

  // 4. Native 3x Detail Crops (checking horizon smoothness, incomplete crystal fractures, nested cells, pigment marbling)
  const crops = await page.evaluate(() => {
    window.studyRender(3, { seed: 1, time: 0.56, density: 0.70, passMode: 2 });
    const src = document.querySelector('#art');
    const defs = [
      { label: 'Incomplete Crystal Fractures & Nested Cells (3×)', x: 430, y: 120, w: 460, h: 460 },
      { label: 'Razor-Clean O Horizon & Converging Marks (3×)', x: 410, y: 650, w: 460, h: 460 },
      { label: 'Marigold Mineral Character & Stipples (3×)', x: 640, y: 520, w: 460, h: 460 },
      { label: '020-Style Marbled Pigment & Inclusions (3×)', x: 200, y: 980, w: 460, h: 460 },
    ];
    return defs.map((d) => {
      const c = document.createElement('canvas');
      c.width = 480;
      c.height = 480;
      c.getContext('2d').drawImage(src, d.x, d.y, d.w, d.h, 0, 0, 480, 480);
      return { dataUrl: c.toDataURL('image/jpeg', 0.90), label: d.label };
    });
  });
  await composeGrid(crops, 2, 'experiments/031/crops-4-details.jpg', 0.84, 1040);

  // 5. Six Hero Candidates (Seeds 1, 2, 4, 5, 7, 9)
  const seedItems = [];
  for (const seed of [1, 2, 4, 5, 7, 9]) {
    const info = await page.evaluate((s) => {
      const st = window.studyRender(1.0, { seed: s, time: 0.56, density: 0.70, passMode: 2 });
      return { dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.90), comp: st.composition };
    }, seed);
    seedItems.push({ dataUrl: info.dataUrl, label: `Seed ${seed} · ${info.comp}` });
    if ([2, 4].includes(seed)) {
      await writeFile(`experiments/031/hero-seed-${seed}.jpg`, Buffer.from(info.dataUrl.split(',')[1], 'base64'));
    }
  }
  await composeGrid(seedItems, 3, 'experiments/031/hero-candidates.jpg', 0.80, 1280);

  // 6. Refined Hyperspeed Incoming-Stream Compositions
  const streamItems = [];
  for (const [seed, t, label] of [
    [1, 0.14, 'Seed 1 · t=0.14 (Delicate Spectral Traces)'],
    [1, 0.21, 'Seed 1 · t=0.21 (Multi-Scale Hyperspeed Streams)'],
    [2, 0.21, 'Seed 2 · t=0.21 (Interlocking Textured Streams)'],
    [4, 0.21, 'Seed 4 · t=0.21 (Asymmetric Incoming Currents)'],
  ]) {
    const dataUrl = await page.evaluate(
      ({ s, time }) => {
        window.studyRender(1.0, { seed: s, time, density: 0.70, passMode: 2 });
        return document.querySelector('#art').toDataURL('image/jpeg', 0.90);
      },
      { s: seed, time: t }
    );
    streamItems.push({ dataUrl, label });
  }
  await composeGrid(streamItems, 4, 'experiments/031/incoming-streams.jpg', 0.82, 1480);
} finally {
  await browser.close();
}

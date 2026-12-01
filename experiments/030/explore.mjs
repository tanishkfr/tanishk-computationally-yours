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
  await page.goto('http://127.0.0.1:8000/experiments/030/');
  await page.waitForFunction(() => window.studyState);

  // 1. Pass A -> Pass B -> Pass C comparison (seed=1, t=0.56)
  const passItems = [];
  for (const [pm, label] of [
    [0, 'Pass A · Visual Hierarchy (Broad Calm Planes)'],
    [1, 'Pass B · Decoupled Materials & Nested Inclusions'],
    [2, 'Pass C · Smudge-Free Depth & Converging Strata'],
  ]) {
    const res = await page.evaluate((passMode) => {
      const st = window.studyRender(1.25, { seed: 1, time: 0.56, passMode, throatMode: passMode === 2 ? 2 : 1 });
      return { dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.92), drawMs: st.drawMs };
    }, pm);
    console.log(`Pass ${pm}: draw=${res.drawMs.toFixed(1)}ms`);
    passItems.push({ dataUrl: res.dataUrl, label });
    if (pm === 2) {
      await writeFile('experiments/030/hero-seed-1.jpg', Buffer.from(res.dataUrl.split(',')[1], 'base64'));
    }
  }
  await composeGrid(passItems, 3, 'experiments/030/refinement-passes.jpg', 0.83, 1480);

  // 2. Controlled 029 vs 030 comparison
  const img029 = `data:image/jpeg;base64,${(await readFile('experiments/029/hero-seed-1.jpg')).toString('base64')}`;
  await composeGrid(
    [
      { dataUrl: img029, label: '029 · Uniformly Dense Printmaking (Seed 1)' },
      { dataUrl: passItems[2].dataUrl, label: '030 · Hierarchical Planes & Decoupled Marks (Seed 1)' },
    ],
    2,
    'experiments/030/comparison-029-030.jpg',
    0.85,
    1200
  );

  // 3. Throat shading comparison: Disabled vs Reduced vs Refined
  const throatItems = [];
  for (const [tm, label] of [
    [0, 'Throat Shading: Disabled (Pure Mark Compression)'],
    [1, 'Throat Shading: Reduced (Crisp Rim Only)'],
    [2, 'Throat Shading: Refined (Subtle Depth Step)'],
  ]) {
    const dataUrl = await page.evaluate((throatMode) => {
      window.studyRender(1.0, { seed: 1, time: 0.56, passMode: 2, throatMode });
      return document.querySelector('#art').toDataURL('image/jpeg', 0.90);
    }, tm);
    throatItems.push({ dataUrl, label });
  }
  await composeGrid(throatItems, 3, 'experiments/030/throat-comparison.jpg', 0.83, 1440);

  // 4. Broad colour planes vs intricate detail (Texture Hierarchy comparison)
  const hierItems = [];
  for (const [h, label] of [
    [0.0, 'Hierarchy 0.0 · Dense Micro-Detail Everywhere'],
    [1.0, 'Hierarchy 1.0 · Balanced Planes & Detail (Default)'],
    [1.5, 'Hierarchy 1.5 · Broad Serene Colour Planes'],
  ]) {
    const dataUrl = await page.evaluate((hierarchy) => {
      window.studyRender(1.0, { seed: 1, time: 0.56, passMode: 2, hierarchy });
      return document.querySelector('#art').toDataURL('image/jpeg', 0.90);
    }, h);
    hierItems.push({ dataUrl, label });
  }
  await composeGrid(hierItems, 3, 'experiments/030/hierarchy-comparison.jpg', 0.83, 1440);

  // 5. Hyperspeed incoming-stream compositions (early Desire / Attraction stage!)
  const streamItems = [];
  for (const [seed, t, label] of [
    [1, 0.14, 'Seed 1 · t=0.14 (First Hyperspeed Traces)'],
    [1, 0.21, 'Seed 1 · t=0.21 (Spectral Incoming Streams)'],
    [2, 0.20, 'Seed 2 · t=0.20 (Interlocking Streams)'],
    [5, 0.21, 'Seed 5 · t=0.21 (Overlapping Strata Streams)'],
  ]) {
    const dataUrl = await page.evaluate(
      ({ s, time }) => {
        window.studyRender(1.0, { seed: s, time, passMode: 2 });
        return document.querySelector('#art').toDataURL('image/jpeg', 0.90);
      },
      { s: seed, time: t }
    );
    streamItems.push({ dataUrl, label });
  }
  await composeGrid(streamItems, 4, 'experiments/030/incoming-streams.jpg', 0.82, 1480);
} finally {
  await browser.close();
}

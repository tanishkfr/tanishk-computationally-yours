// Experiment 034 — Independent Parameter Tests, Material Close-ups & 033 vs 034 Comparison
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

async function composeGrid(items, cols, outPath, quality = 0.87, maxW = 1680) {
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
      ctx.font = '600 13px system-ui, -apple-system, sans-serif';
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

const BASE_SEED4 = {
  seed: 4,
  time: 0.52,
  composition: 'asymmetric',
  harmony: 'vermilion-cobalt',
  regionScale: 1.08,
  dominance: 0.74,
  richness: 1.00,
  density: 0.52,
  diversity: 0.45,
  markScale: 1.00,
  depth: 1.00,
  attraction: 1.00,
  distortion: 1.05,
  turbulence: 1.00,
  destruction: 1.00,
  memory: 1.00,
};

const HERO_SPECS = [
  { name: 'Seed 4 · Vermilion & Cobalt', cfg: BASE_SEED4 },
  { name: 'Seed 11 · Solar & Violet', cfg: { ...BASE_SEED4, seed: 11, composition: 'asymmetric', harmony: 'solar-violet', regionScale: 1.10, density: 0.50 } },
  { name: 'Seed 9 · Harmonic Spectrum', cfg: { ...BASE_SEED4, seed: 9, composition: 'strata', harmony: 'spectral-balanced', regionScale: 1.12, density: 0.52 } },
];

try {
  // 1. Capture exact 033 baselines for Seeds 4, 11, 9 + Print V (t=0.81) on Seed 4
  await page.goto('http://127.0.0.1:8000/experiments/033/');
  await page.waitForFunction(() => window.studyState);
  const base033 = [];
  for (const h of HERO_SPECS) {
    const dataUrl = await page.evaluate((cfg) => {
      window.studyRender(1.2, cfg);
      return document.querySelector('#art').toDataURL('image/jpeg', 0.91);
    }, h.cfg);
    base033.push({ dataUrl, label: `033 · ${h.name}` });
  }
  const dest033 = await page.evaluate((cfg) => {
    window.studyRender(1.2, { ...cfg, time: 0.81 });
    return document.querySelector('#art').toDataURL('image/jpeg', 0.91);
  }, BASE_SEED4);

  // Switch to 034
  await page.goto('http://127.0.0.1:8000/experiments/034/');
  await page.waitForFunction(() => window.studyState);

  // 2. Controlled 033 vs 034 comparison on Seeds 4, 11, 9
  const cmpItems = [...base033];
  for (const h of HERO_SPECS) {
    const dataUrl = await page.evaluate((cfg) => {
      window.studyRender(1.2, cfg);
      return document.querySelector('#art').toDataURL('image/jpeg', 0.91);
    }, h.cfg);
    cmpItems.push({ dataUrl, label: `034 · ${h.name}` });
  }
  await composeGrid(cmpItems, 3, 'experiments/034/comparison-033-034.jpg', 0.88, 1560);

  // 3. Independent one-variable-at-a-time parameter tests (Seed 4 fixed baseline)
  const paramSuites = [
    { file: 'experiments/034/param-density.jpg', key: 'density', label: 'Texture Density', vals: [0.40, 0.52, 0.64] },
    { file: 'experiments/034/param-diversity.jpg', key: 'diversity', label: 'Material Diversity', vals: [0.30, 0.45, 0.60] },
    { file: 'experiments/034/param-regionScale.jpg', key: 'regionScale', label: 'Colour Region Scale', vals: [0.95, 1.08, 1.20] },
    { file: 'experiments/034/param-dominance.jpg', key: 'dominance', label: 'Colour Dominance', vals: [0.55, 0.74, 0.90] },
  ];
  for (const suite of paramSuites) {
    const items = [];
    for (const v of suite.vals) {
      const cfg = { ...BASE_SEED4, [suite.key]: v };
      const dataUrl = await page.evaluate((c) => {
        window.studyRender(1.2, c);
        return document.querySelector('#art').toDataURL('image/jpeg', 0.90);
      }, cfg);
      items.push({ dataUrl, label: `${suite.label}: ${v.toFixed(2)} (others fixed)` });
    }
    await composeGrid(items, 3, suite.file, 0.87, 1500);
  }

  // 4. Material-specific close-ups (5 core materials isolated at 3x native resolution on Seed 4)
  const matSpecs = [
    { id: 0, label: '0 · Crystalline Mineral (Large Cleavage Planes · 3×)' },
    { id: 1, label: '1 · Flowing Contours (Directional Inflow Lines · 3×)' },
    { id: 2, label: '2 · Elongated Granular (Directional Strain Stipple · 3×)' },
    { id: 3, label: '3 · Organic Cellular (Irregular Membranes & Nuclei · 3×)' },
    { id: 4, label: '4 · Organic Pigment (Calm Matte Wash · 3×)' },
  ];
  const matItems = [];
  for (const m of matSpecs) {
    const dataUrl = await page.evaluate(({ id, cfg }) => {
      window.studyRenderCrop(420 * 3, 594 * 3, 350, 560, 480, 480, { ...cfg, materialStudy: id, density: 0.56 });
      return document.querySelector('#art').toDataURL('image/jpeg', 0.92);
    }, { id: m.id, cfg: BASE_SEED4 });
    matItems.push({ dataUrl, label: m.label });
  }
  await composeGrid(matItems, 5, 'experiments/034/material-closeups.jpg', 0.88, 1800);

  // 5. Destruction comparison: 033 Print V vs 034 Print V (t=0.78, 0.81, 0.84)
  const destItems = [{ dataUrl: dest033, label: '033 · Print V (t=0.81 · Dark/Muddy)' }];
  for (const t of [0.78, 0.81, 0.84]) {
    const res = await page.evaluate(({ time, cfg }) => {
      const st = window.studyRender(1.2, { ...cfg, time });
      const pct = ((st.consumed / st.total) * 100).toFixed(1);
      return { dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.91), pct, h: st.horizon.toFixed(1) };
    }, { time: t, cfg: BASE_SEED4 });
    destItems.push({ dataUrl: res.dataUrl, label: `034 · Print V (t=${t.toFixed(2)} · ${res.pct}% · O=${res.h}mm)` });
  }
  await composeGrid(destItems, 4, 'experiments/034/destruction-comparison.jpg', 0.88, 1720);
} finally {
  await browser.close();
}

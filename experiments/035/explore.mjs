// Experiment 035 — 034 vs 035 Comparisons, Directional Material Study, Colour-Generator Check & Independent Control Tests
import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { readFile, writeFile, stat } from 'node:fs/promises';

const GPU_ARGS = ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ headless: true, args: GPU_ARGS });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(120000);
page.on('pageerror', (err) => console.error('PAGE ERROR:', err));
page.on('console', (msg) => {
  if (msg.type() === 'error') console.error('CONSOLE ERROR:', msg.text());
});

async function loadJpegUrl(path) {
  return 'data:image/jpeg;base64,' + (await readFile(path)).toString('base64');
}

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
      const labelH = 26;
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
      ctx.font = '600 12px system-ui, -apple-system, sans-serif';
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

const BASE = {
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

const PRIORITY_CANDIDATES = [
  { name: 'Curated Seed 4 (Vermilion & Cobalt)', cfg: { ...BASE } },
  { name: 'Curated Seed 9 (Harmonic Spectrum)', cfg: { ...BASE, seed: 9, composition: 'strata', harmony: 'spectral-balanced', regionScale: 1.12 } },
  { name: 'Auto Seed 9 (Procedural)', cfg: { ...BASE, seed: 9, composition: 'auto', harmony: 'auto' } },
  { name: 'Auto Seed 4 (Procedural)', cfg: { ...BASE, seed: 4, composition: 'auto', harmony: 'auto' } },
  { name: 'Auto Seed 5 (Procedural)', cfg: { ...BASE, seed: 5, composition: 'auto', harmony: 'auto' } },
];

const GEN_SEEDS = [3, 4, 5, 6, 9, 11];

try {
  // Capture 034 baselines
  await page.goto('http://127.0.0.1:8000/experiments/034/');
  await page.waitForFunction(() => window.studyState);

  const cand034 = [];
  for (const c of PRIORITY_CANDIDATES) {
    const dataUrl = await page.evaluate((cfg) => {
      window.studyRender(1.1, cfg);
      return document.querySelector('#art').toDataURL('image/jpeg', 0.90);
    }, c.cfg);
    cand034.push({ dataUrl, label: `034 · ${c.name}` });
  }

  const matCrops034 = [];
  for (const [id, name] of [[0, 'Crystalline'], [1, 'Flowing Contours'], [2, 'Elongated Granular'], [-1, 'Mixed Throat Compression']]) {
    const dataUrl = await page.evaluate(({ id, cfg }) => {
      window.studyRenderCrop(420 * 3, 594 * 3, 350, 560, 480, 480, { ...cfg, materialStudy: id < 0 ? null : id, density: 0.56 });
      return document.querySelector('#art').toDataURL('image/jpeg', 0.92);
    }, { id, cfg: BASE });
    matCrops034.push({ dataUrl, label: `034 · ${name} (3×)` });
  }

  const gen034 = [];
  for (const s of GEN_SEEDS) {
    const dataUrl = await page.evaluate(({ seed, base }) => {
      window.studyRender(1.0, { ...base, seed, composition: 'auto', harmony: 'auto' });
      return document.querySelector('#art').toDataURL('image/jpeg', 0.90);
    }, { seed: s, base: BASE });
    gen034.push({ dataUrl, label: `034 · Auto Seed ${s}` });
  }

  // Switch to 035
  await page.goto('http://127.0.0.1:8000/experiments/035/');
  await page.waitForFunction(() => window.studyState);

  // 1. Direct 034 vs 035 comparison across all 5 prioritized candidates (+ 033 Seed 4 reference)
  const cand035 = [];
  for (const c of PRIORITY_CANDIDATES) {
    const dataUrl = await page.evaluate((cfg) => {
      window.studyRender(1.1, cfg);
      return document.querySelector('#art').toDataURL('image/jpeg', 0.90);
    }, c.cfg);
    cand035.push({ dataUrl, label: `035 · ${c.name}` });
  }
  await composeGrid([...cand034, ...cand035], 5, 'experiments/035/comparison-034-035.jpg', 0.87, 1800);

  // 2. Directional-material refinements (034 vs 035 at 3×)
  const matCrops035 = [];
  for (const [id, name] of [[0, 'Crystalline (Striated)'], [1, 'Flowing Contours (Smooth)'], [2, 'Elongated Granular'], [-1, 'Mixed Throat Compression']]) {
    const dataUrl = await page.evaluate(({ id, cfg }) => {
      window.studyRenderCrop(420 * 3, 594 * 3, 350, 560, 480, 480, { ...cfg, materialStudy: id < 0 ? null : id, density: 0.56 });
      return document.querySelector('#art').toDataURL('image/jpeg', 0.92);
    }, { id, cfg: BASE });
    matCrops035.push({ dataUrl, label: `035 · ${name} (3×)` });
  }
  await composeGrid([...matCrops034, ...matCrops035], 4, 'experiments/035/directional-materials-034-vs-035.jpg', 0.88, 1680);

  // 3. Colour-generator comparison (034 vs 035 on identical automatic seeds 3, 4, 5, 6, 9, 11)
  const gen035 = [];
  for (const s of GEN_SEEDS) {
    const res = await page.evaluate(({ seed, base }) => {
      const st = window.studyRender(1.0, { ...base, seed, composition: 'auto', harmony: 'auto' });
      return { dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.90), harm: st.harmonyLabel };
    }, { seed: s, base: BASE });
    gen035.push({ dataUrl: res.dataUrl, label: `035 · Auto Seed ${s} (${res.harm.replace('Generated · ', '')})` });
  }
  await composeGrid([...gen034, ...gen035], 6, 'experiments/035/colour-generator-034-vs-035.jpg', 0.87, 1840);

  // 4. Independent refined artistic control tests (Seed 4 fixed baseline)
  const controlSuites = [
    { file: 'experiments/035/controls-density.jpg', key: 'density', label: 'Texture Density', vals: [0.35, 0.52, 0.70] },
    { file: 'experiments/035/controls-diversity.jpg', key: 'diversity', label: 'Material Diversity', vals: [0.25, 0.45, 0.65] },
    { file: 'experiments/035/controls-dominance.jpg', key: 'dominance', label: 'Colour Dominance', vals: [0.55, 0.74, 0.90] },
    { file: 'experiments/035/controls-regionScale.jpg', key: 'regionScale', label: 'Colour Region Scale', vals: [0.95, 1.08, 1.20] },
  ];
  for (const suite of controlSuites) {
    const items = [];
    for (const v of suite.vals) {
      const cfg = { ...BASE, [suite.key]: v };
      const dataUrl = await page.evaluate((c) => {
        window.studyRender(1.1, c);
        return document.querySelector('#art').toDataURL('image/jpeg', 0.90);
      }, cfg);
      items.push({ dataUrl, label: `${suite.label}: ${v.toFixed(2)} (others fixed)` });
    }
    await composeGrid(items, 3, suite.file, 0.87, 1480);
  }

  // Reference check sheet: 033 Seed 4 vs 035 Curated Seed 4 vs 035 Auto Seed 9 vs 035 Auto Seed 5
  const ref033 = await loadJpegUrl('experiments/033/hero-seed-4.jpg');
  await composeGrid(
    [
      { dataUrl: ref033, label: '033 Ref · Seed 4 (Cyan-Magenta-Vermilion)' },
      cand035[0],
      cand035[2],
      cand035[4],
    ],
    4,
    'experiments/035/reference-and-top-candidates.jpg',
    0.88,
    1720
  );
} finally {
  await browser.close();
}

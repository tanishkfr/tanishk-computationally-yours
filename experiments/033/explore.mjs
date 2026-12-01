// Experiment 033 — Controlled Artistic Tests A, B, C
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

async function composeGrid(items, cols, outPath, quality = 0.86, maxW = 1600) {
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

const mode = process.argv[2] || 'A';

try {
  await page.goto('http://127.0.0.1:8000/experiments/033/');
  await page.waitForFunction(() => window.studyState);

  if (mode === 'A' || mode === 'all') {
    // TEST A: Composition & Simplification — 4 controlled degrees of regionScale / density / diversity
    const testASpecs = [
      {
        label: 'A1 · Moderate (region 0.85, density 0.68, div 0.70)',
        cfg: { seed: 4, time: 0.52, composition: 'asymmetric', harmony: 'vermilion-cobalt', regionScale: 0.85, dominance: 0.65, density: 0.68, diversity: 0.70, depth: 1.00 },
      },
      {
        label: 'A2 · Balanced (region 1.05, density 0.52, div 0.45)',
        cfg: { seed: 4, time: 0.52, composition: 'asymmetric', harmony: 'vermilion-cobalt', regionScale: 1.05, dominance: 0.72, density: 0.52, diversity: 0.45, depth: 1.00 },
      },
      {
        label: 'A3 · Broad (region 1.25, density 0.42, div 0.35)',
        cfg: { seed: 4, time: 0.52, composition: 'asymmetric', harmony: 'vermilion-cobalt', regionScale: 1.25, dominance: 0.78, density: 0.42, diversity: 0.35, depth: 1.00 },
      },
      {
        label: 'A4 · Minimal (region 1.45, density 0.28, div 0.15)',
        cfg: { seed: 4, time: 0.52, composition: 'asymmetric', harmony: 'vermilion-cobalt', regionScale: 1.45, dominance: 0.85, density: 0.28, diversity: 0.15, depth: 1.00 },
      },
    ];
    const itemsA = [];
    for (const spec of testASpecs) {
      const dataUrl = await page.evaluate((cfg) => {
        window.studyRender(1.2, cfg);
        return document.querySelector('#art').toDataURL('image/jpeg', 0.90);
      }, spec.cfg);
      itemsA.push({ dataUrl, label: spec.label });
    }
    await composeGrid(itemsA, 4, 'experiments/033/test-a-simplification.jpg', 0.86, 1680);
  }

  if (mode === 'B' || mode === 'all') {
    // TEST B: Chromatic Harmony — 4 distinct full-spectrum harmonious systems
    const testBSpecs = [
      {
        label: 'B1 · Vermilion & Cobalt (Seed 4, asymmetric)',
        cfg: { seed: 4, time: 0.52, composition: 'asymmetric', harmony: 'vermilion-cobalt', regionScale: 1.15, dominance: 0.75, density: 0.48, diversity: 0.45, depth: 1.00 },
      },
      {
        label: 'B2 · Emerald & Ultramarine (Seed 4, asymmetric)',
        cfg: { seed: 4, time: 0.52, composition: 'asymmetric', harmony: 'emerald-ultramarine', regionScale: 1.15, dominance: 0.75, density: 0.48, diversity: 0.45, depth: 1.00 },
      },
      {
        label: 'B3 · Solar & Violet (Seed 4, asymmetric)',
        cfg: { seed: 4, time: 0.52, composition: 'asymmetric', harmony: 'solar-violet', regionScale: 1.15, dominance: 0.75, density: 0.48, diversity: 0.45, depth: 1.00 },
      },
      {
        label: 'B4 · Harmonic Spectrum (Seed 4, asymmetric)',
        cfg: { seed: 4, time: 0.52, composition: 'asymmetric', harmony: 'spectral-balanced', regionScale: 1.15, dominance: 0.72, density: 0.48, diversity: 0.45, depth: 1.00 },
      },
    ];
    const itemsB = [];
    for (const spec of testBSpecs) {
      const dataUrl = await page.evaluate((cfg) => {
        window.studyRender(1.2, cfg);
        return document.querySelector('#art').toDataURL('image/jpeg', 0.90);
      }, spec.cfg);
      itemsB.push({ dataUrl, label: spec.label });
    }
    await composeGrid(itemsB, 4, 'experiments/033/test-b-harmonies.jpg', 0.86, 1680);
  }

  if (mode === 'C' || mode === 'all') {
    // TEST C: Controlled Material Complexity — Low / Medium / High + Native 3x Crops
    const testCSpecs = [
      { label: 'C1 · Low Texture (density 0.32, div 0.25)', density: 0.32, diversity: 0.25 },
      { label: 'C2 · Medium Texture (density 0.50, div 0.45)', density: 0.50, diversity: 0.45 },
      { label: 'C3 · High Texture (density 0.74, div 0.65)', density: 0.74, diversity: 0.65 },
    ];
    const itemsC = [];
    for (const spec of testCSpecs) {
      const cfg = {
        seed: 4,
        time: 0.52,
        composition: 'asymmetric',
        harmony: 'vermilion-cobalt',
        regionScale: 1.15,
        dominance: 0.75,
        density: spec.density,
        diversity: spec.diversity,
        depth: 1.00,
      };
      const fullUrl = await page.evaluate((c) => {
        window.studyRender(1.2, c);
        return document.querySelector('#art').toDataURL('image/jpeg', 0.90);
      }, cfg);
      itemsC.push({ dataUrl: fullUrl, label: spec.label });
    }
    for (const spec of testCSpecs) {
      const cfg = {
        seed: 4,
        time: 0.52,
        composition: 'asymmetric',
        harmony: 'vermilion-cobalt',
        regionScale: 1.15,
        dominance: 0.75,
        density: spec.density,
        diversity: spec.diversity,
        depth: 1.00,
      };
      const cropUrl = await page.evaluate((c) => {
        window.studyRenderCrop(420 * 3, 594 * 3, 350, 560, 504, 712, c);
        return document.querySelector('#art').toDataURL('image/jpeg', 0.92);
      }, cfg);
      itemsC.push({ dataUrl: cropUrl, label: `${spec.label} · 3× Native Crop` });
    }
    await composeGrid(itemsC, 3, 'experiments/033/test-c-texture-complexity.jpg', 0.87, 1560);
  }
} finally {
  await browser.close();
}

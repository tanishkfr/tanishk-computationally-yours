// Experiment 034 — Complete Review Evidence, Three Variation Sheets, 6-Print Gallery Mockup & A4 Print Proofs
import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile, mkdir, stat } from 'node:fs/promises';

const GPU_ARGS = ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ headless: true, args: GPU_ARGS });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(180000);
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

async function saveDataUrl(dataUrl, outPath) {
  await writeFile(outPath, Buffer.from(dataUrl.split(',')[1], 'base64'));
  const st = await stat(outPath);
  console.log(`${outPath}: ${(st.size / 1024).toFixed(1)} KB`);
}

const HERO_4 = {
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

const HERO_11 = { ...HERO_4, seed: 11, composition: 'asymmetric', harmony: 'solar-violet', regionScale: 1.10, density: 0.50 };
const HERO_9 = { ...HERO_4, seed: 9, composition: 'strata', harmony: 'spectral-balanced', regionScale: 1.12, density: 0.52 };

try {
  await page.goto('http://127.0.0.1:8000/experiments/034/');
  await page.waitForFunction(() => window.studyState);

  // 1. Refined Heroes (Seeds 4, 11, 9) at 2x resolution
  const refinedHeroes = [
    { file: 'experiments/034/hero-seed-4.jpg', label: 'Refined Seed 4 · Vermilion & Cobalt (asymmetric)', cfg: HERO_4 },
    { file: 'experiments/034/hero-seed-11.jpg', label: 'Refined Seed 11 · Solar & Violet (asymmetric)', cfg: HERO_11 },
    { file: 'experiments/034/hero-seed-9.jpg', label: 'Refined Seed 9 · Harmonic Spectrum (strata)', cfg: HERO_9 },
  ];
  const heroItems = [];
  for (const h of refinedHeroes) {
    const dataUrl = await page.evaluate((cfg) => {
      window.studyRender(2.0, cfg);
      return document.querySelector('#art').toDataURL('image/jpeg', 0.92);
    }, h.cfg);
    await saveDataUrl(dataUrl, h.file);
    heroItems.push({ dataUrl, label: h.label });
  }
  await composeGrid(heroItems, 3, 'experiments/034/refined-heroes-4-11-9.jpg', 0.88, 1620);

  // 2. SHEET A — Seed-Only Variation (12 seeds, fixed harmony='vermilion-cobalt', fixed composition='asymmetric')
  const sheetA = [];
  for (let s = 1; s <= 12; s++) {
    const dataUrl = await page.evaluate(({ seed, base }) => {
      window.studyRender(1.0, { ...base, seed });
      return document.querySelector('#art').toDataURL('image/jpeg', 0.89);
    }, { seed: s, base: HERO_4 });
    sheetA.push({ dataUrl, label: `Seed ${s} · Vermilion & Cobalt (asymmetric)` });
  }
  await composeGrid(sheetA, 4, 'experiments/034/sheet-a-seed-only-12.jpg', 0.86, 1680);

  // 3. SHEET B — Automatic Universe Variation (12 seeds, composition='auto', harmony='auto' procedural!)
  const sheetB = [];
  const sheetBMono = [];
  for (let s = 1; s <= 12; s++) {
    const res = await page.evaluate(({ seed, base }) => {
      const st = window.studyRender(1.0, { ...base, seed, composition: 'auto', harmony: 'auto' });
      const colUrl = document.querySelector('#art').toDataURL('image/jpeg', 0.89);
      window.studyRender(0.8, { ...base, seed, composition: 'auto', harmony: 'auto', monochrome: 1 });
      const monoUrl = document.querySelector('#art').toDataURL('image/jpeg', 0.86);
      return { colUrl, monoUrl, comp: st.composition, harm: st.harmonyLabel };
    }, { seed: s, base: HERO_4 });
    sheetB.push({ dataUrl: res.colUrl, label: `Seed ${s} · ${res.harm} (${res.comp})` });
    sheetBMono.push({ dataUrl: res.monoUrl, label: `Seed ${s} · ${res.comp} (mono silhouette)` });
  }
  await composeGrid(sheetB, 4, 'experiments/034/sheet-b-auto-universe-12.jpg', 0.86, 1680);
  await composeGrid(sheetBMono, 4, 'experiments/034/sheet-b-monochrome-12.jpg', 0.84, 1520);

  // 4. SHEET C — Harmony-Only Variation (Fixed Seed 4, composition='asymmetric', identical geometry & materials!)
  const harmonySpecs = [
    { key: 'vermilion-cobalt', label: 'Curated · Vermilion & Cobalt' },
    { key: 'emerald-ultramarine', label: 'Curated · Emerald & Ultramarine' },
    { key: 'solar-violet', label: 'Curated · Solar & Violet' },
    { key: 'spectral-balanced', label: 'Curated · Harmonic Spectrum' },
    { key: 'full-spectrum', label: 'Curated · Full Spectrum' },
    { key: 'gen-0', label: 'Procedural · Warm Split' },
    { key: 'gen-1', label: 'Procedural · Cool Split' },
    { key: 'gen-2', label: 'Procedural · Triadic Mineral' },
    { key: 'gen-3', label: 'Procedural · Chromatic Dyad' },
    { key: 'gen-4', label: 'Procedural · Full Spectrum Arc' },
  ];
  const sheetC = [];
  for (const h of harmonySpecs) {
    const dataUrl = await page.evaluate(({ key, base }) => {
      window.studyRender(1.0, { ...base, harmony: key });
      return document.querySelector('#art').toDataURL('image/jpeg', 0.90);
    }, { key: h.key, base: HERO_4 });
    sheetC.push({ dataUrl, label: h.label });
  }
  await composeGrid(sheetC, 5, 'experiments/034/sheet-c-harmony-only.jpg', 0.86, 1800);

  // 5. Six-Moment Narrative Preview (I..VI) on Refined Seed 4
  const moments = [
    { roman: 'I', name: 'Existence', t: 0.00 },
    { roman: 'II', name: 'Desire', t: 0.14 },
    { roman: 'III', name: 'Attraction', t: 0.22 },
    { roman: 'IV', name: 'Everything', t: 0.52 },
    { roman: 'V', name: 'Consumption', t: 0.81 },
    { roman: 'VI', name: 'Nothing', t: 1.00 },
  ];
  const narrativeItems = [];
  const narrativeUrls = [];
  const ledgers = [];
  for (const m of moments) {
    const res = await page.evaluate(({ t, cfg }) => {
      const st = window.studyRender(1.4, { ...cfg, time: t });
      return {
        dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.92),
        total: st.total,
        active: st.active,
        consumed: st.consumed,
        waiting: st.waiting,
        horizon: Number(st.horizon.toFixed(2)),
        consumedPct: Number(((st.consumed / st.total) * 100).toFixed(1)),
      };
    }, { t: m.t, cfg: HERO_4 });
    ledgers.push({ ...m, total: res.total, active: res.active, consumed: res.consumed, waiting: res.waiting, horizon: res.horizon, consumedPct: res.consumedPct });
    narrativeUrls.push({ dataUrl: res.dataUrl, title: `${m.roman}. ${m.name}` });
    narrativeItems.push({
      dataUrl: res.dataUrl,
      label: `${m.roman} · ${m.name} (t=${m.t.toFixed(2)} · ${res.consumedPct}% · O=${res.horizon}mm)`,
    });
  }
  await composeGrid(narrativeItems, 3, 'experiments/034/narrative-6.jpg', 0.88, 1620);

  // 6. Complete Six-Print Exhibition Gallery Wall Mockup
  const gallery6B64 = await page.evaluate(async (prints) => {
    const imgs = await Promise.all(
      prints.map(
        (p) =>
          new Promise((res, rej) => {
            const i = new Image();
            i.onload = () => res({ im: i, title: p.title });
            i.onerror = rej;
            i.src = p.dataUrl;
          })
      )
    );
    const Wc = 2000;
    const Hc = 940;
    const out = document.createElement('canvas');
    out.width = Wc;
    out.height = Hc;
    const ctx = out.getContext('2d');

    // Warm contemporary gallery wall with soft track lighting
    const wallGrad = ctx.createRadialGradient(Wc * 0.5, 220, 80, Wc * 0.5, 420, 1250);
    wallGrad.addColorStop(0, '#f4f1ea');
    wallGrad.addColorStop(0.6, '#e8e4db');
    wallGrad.addColorStop(1, '#d6d1c7');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, Wc, Hc);

    // Baseboard & warm oak gallery floor
    ctx.fillStyle = '#c8c3b8';
    ctx.fillRect(0, 770, Wc, 16);
    const floorGrad = ctx.createLinearGradient(0, 786, 0, Hc);
    floorGrad.addColorStop(0, '#b8a793');
    floorGrad.addColorStop(1, '#9b8974');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 786, Wc, Hc - 786);

    // Subtle gallery bench in foreground
    ctx.fillStyle = 'rgba(20,18,16,0.10)';
    ctx.fillRect(680, 815, 640, 18);
    ctx.fillStyle = '#3a342e';
    ctx.fillRect(700, 795, 600, 18);
    ctx.fillStyle = '#27231f';
    ctx.fillRect(735, 813, 18, 42);
    ctx.fillRect(1247, 813, 18, 42);

    // Hang all 6 A2 framed prints evenly across the wall
    const artW = 224;
    const artH = Math.round(artW * (594 / 420)); // 317
    const mat = 18;
    const frame = 8;
    const fw = artW + (mat + frame) * 2; // 276
    const fh = artH + (mat + frame) * 2; // 369
    const gap = 36;
    const totalW = 6 * fw + 5 * gap;
    const startX = Math.round((Wc - totalW) / 2);
    const fy = 210;

    imgs.forEach(({ im, title }, idx) => {
      const fx = startX + idx * (fw + gap);
      // Soft frame shadow
      ctx.save();
      ctx.shadowColor = 'rgba(20,18,16,0.24)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 14;
      ctx.fillStyle = '#1b1a1c';
      ctx.fillRect(fx, fy, fw, fh);
      ctx.restore();

      // Ebony frame
      ctx.fillStyle = '#1d1c1e';
      ctx.fillRect(fx, fy, fw, fh);
      // Cotton rag mat
      ctx.fillStyle = '#faf8f3';
      ctx.fillRect(fx + frame, fy + frame, artW + mat * 2, artH + mat * 2);
      ctx.strokeStyle = 'rgba(0,0,0,0.14)';
      ctx.lineWidth = 1;
      ctx.strokeRect(fx + frame + mat - 0.5, fy + frame + mat - 0.5, artW + 1, artH + 1);
      // Print
      ctx.drawImage(im, fx + frame + mat, fy + frame + mat, artW, artH);

      // Clean gallery wall caption under each frame
      ctx.fillStyle = '#4e4b47';
      ctx.font = '600 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, fx + fw * 0.5, fy + fh + 26);
    });

    // Exhibition title wall vinyl at upper left
    ctx.textAlign = 'left';
    ctx.fillStyle = '#262426';
    ctx.font = '600 26px Georgia, serif';
    ctx.fillText('O — Everything Held, Everything Lost', startX, 112);
    ctx.fillStyle = '#5e5a55';
    ctx.font = '400 13px system-ui, sans-serif';
    ctx.fillText('Experiment 034 · Seed 4 (Vermilion & Cobalt) · Six Archival Pigment Prints · A2 (420 × 594 mm)', startX, 140);

    return out.toDataURL('image/jpeg', 0.90).split(',')[1];
  }, narrativeUrls);
  await writeFile('experiments/034/gallery-mockup-6-prints.jpg', Buffer.from(gallery6B64, 'base64'));
  console.log('experiments/034/gallery-mockup-6-prints.jpg written');

  // 7. Physical Print Proofs (A4 · 300 PPI · 2480 x 3508 PNG)
  await mkdir('experiments/034/proofs', { recursive: true });

  // 7a. A4 Hero Proof (Seed 4)
  const a4HeroB64 = await page.evaluate((cfg) => {
    const out = window.studyRenderTiled(2480, 3508, 1024, cfg);
    return out.toDataURL('image/png').split(',')[1];
  }, HERO_4);
  await writeFile('experiments/034/proofs/A4-hero-seed-4.png', Buffer.from(a4HeroB64, 'base64'));
  const stHero = await stat('experiments/034/proofs/A4-hero-seed-4.png');
  console.log(`experiments/034/proofs/A4-hero-seed-4.png: ${(stHero.size / 1024 / 1024).toFixed(2)} MB`);

  // 7b. A4 Native-Scale A2 (4961 x 7016) 1:1 Detail Crops Proof (4 quadrants on one 2480 x 3508 A4 sheet)
  const a4CropsB64 = await page.evaluate(async (cfg) => {
    const A2W = 4961;
    const A2H = 7016;
    const cw = 1120;
    const ch = 1520;
    const cropDefs = [
      { x: 1450, y: 2650, label: '1:1 A2 Crop A · Oblique Throat & Plunging Seams' },
      { x: 2500, y: 780, label: '1:1 A2 Crop B · Cobalt Cellular & Matte Wash' },
      { x: 1850, y: 4550, label: '1:1 A2 Crop C · Vermilion & Marigold Contours' },
      { x: 420, y: 1200, label: '1:1 A2 Crop D · Turquoise Mineral Cleavage' },
    ];
    const out = document.createElement('canvas');
    out.width = 2480;
    out.height = 3508;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#0e0e12';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.fillStyle = '#efeae0';
    ctx.font = '600 34px Georgia, serif';
    ctx.fillText('O — Experiment 034 · Native A2 (4961 × 7016, 300 PPI) 1:1 Detail Proof · Seed 4', 80, 96);

    const padX = 80;
    const padY = 150;
    const gapX = 80;
    const gapY = 120;
    for (let i = 0; i < cropDefs.length; i++) {
      const cd = cropDefs[i];
      const tile = window.studyRenderCrop(A2W, A2H, cd.x, cd.y, cw, ch, cfg);
      const col = i % 2;
      const row = Math.floor(i / 2);
      const dx = padX + col * (cw + gapX);
      const dy = padY + row * (ch + gapY);
      ctx.drawImage(tile, dx, dy, cw, ch);
      ctx.fillStyle = '#efeae0';
      ctx.font = '600 24px system-ui, sans-serif';
      ctx.fillText(cd.label, dx, dy + ch + 44);
    }
    return out.toDataURL('image/png').split(',')[1];
  }, HERO_4);
  await writeFile('experiments/034/proofs/A4-native-A2-crops-seed-4.png', Buffer.from(a4CropsB64, 'base64'));
  const stCrops = await stat('experiments/034/proofs/A4-native-A2-crops-seed-4.png');
  console.log(`experiments/034/proofs/A4-native-A2-crops-seed-4.png: ${(stCrops.size / 1024 / 1024).toFixed(2)} MB`);

  // 8. Save exact reproducible settings.json
  const finalState = await page.evaluate((cfg) => window.studyRender(1.0, cfg), HERO_4);
  const settings = {
    experiment: '034',
    title: 'O — Chromatic Materiality',
    gpuRenderer: finalState.gpuRenderer,
    isSoftwareGpu: finalState.isSoftwareGpu,
    primaryHero: HERO_4,
    refinedHeroes: [
      { label: 'Refined Seed 4 · Vermilion & Cobalt', config: HERO_4 },
      { label: 'Refined Seed 11 · Solar & Violet', config: HERO_11 },
      { label: 'Refined Seed 9 · Harmonic Spectrum', config: HERO_9 },
    ],
    narrativeLedgers: ledgers,
  };
  await writeFile('experiments/034/settings.json', JSON.stringify(settings, null, 2));
  console.log('experiments/034/settings.json written');
} finally {
  await browser.close();
}

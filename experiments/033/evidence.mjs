// Experiment 033 — Review Evidence Generator
// Produces:
// 1. comparison-027-030-032-033.jpg (direct 4-experiment lineage comparison)
// 2. heroes-selected.jpg + individual high-res hero stills
// 3. seeds-6.jpg (6 distinct seeds proving cross-seed chromatic harmony & compositional variety)
// 4. crops-4-details.jpg (4 native-resolution 3× detail crops)
// 5. narrative-6.jpg (6-moment narrative progression I..VI with ledger stats)
// 6. gallery-mockup.jpg (A2-scale framed print on a contemporary gallery wall)
// 7. motion-study.mp4 + motion-contact.jpg (short 12-second motion study across t=0..1)
// 8. settings.json (exact reproducible settings & ledger metrics)

import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { readFile, writeFile, mkdir, rm, stat } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const GPU_ARGS = ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ headless: true, args: GPU_ARGS });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(120000);
page.on('pageerror', (err) => console.error('PAGE ERROR:', err));
page.on('console', (msg) => {
  if (msg.type() === 'error') console.error('CONSOLE ERROR:', msg.text());
});

async function loadImageAsDataUrl(filePath) {
  const buf = await readFile(filePath);
  return 'data:image/jpeg;base64,' + buf.toString('base64');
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
      const labelH = 30;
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

async function saveDataUrl(dataUrl, outPath) {
  await writeFile(outPath, Buffer.from(dataUrl.split(',')[1], 'base64'));
  const st = await stat(outPath);
  console.log(`${outPath}: ${(st.size / 1024).toFixed(1)} KB`);
}

try {
  await page.goto('http://127.0.0.1:8000/experiments/033/');
  await page.waitForFunction(() => window.studyState);

  // Primary selected hero config (Test A2 / Test C2 sweet spot)
  const HERO_PRIMARY = {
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

  // Render primary hero at 2x (840 x 1188) for crisp standalone & comparison use
  const heroPrimaryRes = await page.evaluate((cfg) => {
    const st = window.studyRender(2.0, cfg);
    return {
      dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.92),
      state: st,
    };
  }, HERO_PRIMARY);
  await saveDataUrl(heroPrimaryRes.dataUrl, 'experiments/033/hero-seed-4.jpg');

  // 1. Direct Comparison: 027 vs 030 vs 032 vs 033
  const img027 = await loadImageAsDataUrl('experiments/027/hero-seed-1.jpg');
  const img030 = await loadImageAsDataUrl('experiments/030/hero-seed-1.jpg');
  const img032 = await loadImageAsDataUrl('experiments/032/hero-seed-4.jpg');
  await composeGrid(
    [
      { dataUrl: img027, label: '027 · Strong Colour Territories (Glossy/Metallic 3D)' },
      { dataUrl: img030, label: '030 · Clear Segmentation (Flat/2D Perspective)' },
      { dataUrl: img032, label: '032 · Strong Oblique 3D Depth (Overly Busy)' },
      { dataUrl: heroPrimaryRes.dataUrl, label: '033 · Oblique Depth + Chromatic Harmony (Matte)' },
    ],
    4,
    'experiments/033/comparison-027-030-032-033.jpg',
    0.88,
    1760
  );

  // 2. Curated Hero Compositions (4 distinct harmonious candidates)
  const heroCandidates = [
    {
      file: 'experiments/033/hero-seed-4.jpg',
      label: 'Hero 1 · Seed 4 (Vermilion & Cobalt · Asymmetric)',
      cfg: HERO_PRIMARY,
    },
    {
      file: 'experiments/033/hero-seed-7.jpg',
      label: 'Hero 2 · Seed 7 (Emerald & Ultramarine · Diagonal)',
      cfg: { ...HERO_PRIMARY, seed: 7, composition: 'diagonal', harmony: 'emerald-ultramarine', regionScale: 1.12, density: 0.50 },
    },
    {
      file: 'experiments/033/hero-seed-11.jpg',
      label: 'Hero 3 · Seed 11 (Solar & Violet · Asymmetric)',
      cfg: { ...HERO_PRIMARY, seed: 11, composition: 'asymmetric', harmony: 'solar-violet', regionScale: 1.10, density: 0.50 },
    },
    {
      file: 'experiments/033/hero-seed-9.jpg',
      label: 'Hero 4 · Seed 9 (Harmonic Spectrum · Strata)',
      cfg: { ...HERO_PRIMARY, seed: 9, composition: 'strata', harmony: 'spectral-balanced', regionScale: 1.12, density: 0.52 },
    },
  ];
  const heroGridItems = [];
  for (const h of heroCandidates) {
    const dataUrl = await page.evaluate((cfg) => {
      window.studyRender(1.8, cfg);
      return document.querySelector('#art').toDataURL('image/jpeg', 0.92);
    }, h.cfg);
    await saveDataUrl(dataUrl, h.file);
    heroGridItems.push({ dataUrl, label: h.label });
  }
  await composeGrid(heroGridItems, 4, 'experiments/033/heroes-selected.jpg', 0.87, 1720);

  // 3. Six Seed Variations (auto gesture + auto harmony across 6 diverse seeds)
  const seedList = [1, 2, 3, 5, 6, 8];
  const seedItems = [];
  for (const s of seedList) {
    const res = await page.evaluate((seed) => {
      const st = window.studyRender(1.2, {
        seed,
        time: 0.52,
        composition: 'auto',
        harmony: 'auto',
        regionScale: 1.08,
        dominance: 0.74,
        richness: 1.00,
        density: 0.52,
        diversity: 0.45,
        markScale: 1.00,
        depth: 1.00,
        distortion: 1.05,
      });
      return {
        dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.90),
        comp: st.composition,
        harm: st.harmonyLabel,
      };
    }, s);
    seedItems.push({ dataUrl: res.dataUrl, label: `Seed ${s} · ${res.harm} (${res.comp})` });
  }
  await composeGrid(seedItems, 3, 'experiments/033/seeds-6.jpg', 0.87, 1560);

  // 4. Native-Resolution Detail Crops (4 crops at 3× print scale on Hero 1)
  const cropSpecs = [
    { x: 350, y: 580, label: 'Crop 1 · Oblique Throat & Plunging Colour Seams (3×)' },
    { x: 640, y: 180, label: 'Crop 2 · Broad Cobalt/Rose Pigment & Subtle Tooth (3×)' },
    { x: 160, y: 1050, label: 'Crop 3 · Vermilion & Marigold Engraved Contours (3×)' },
    { x: 120, y: 240, label: 'Crop 4 · Turquoise Mineral Wash & Organic Cells (3×)' },
  ];
  const cropItems = [];
  for (const c of cropSpecs) {
    const dataUrl = await page.evaluate(({ x, y, cfg }) => {
      window.studyRenderCrop(420 * 3, 594 * 3, x, y, 480, 480, cfg);
      return document.querySelector('#art').toDataURL('image/jpeg', 0.92);
    }, { x: c.x, y: c.y, cfg: HERO_PRIMARY });
    cropItems.push({ dataUrl, label: c.label });
  }
  await composeGrid(cropItems, 4, 'experiments/033/crops-4-details.jpg', 0.88, 1680);

  // 5. Six-Moment Narrative Preview (I..VI) using Hero 1 (Seed 4)
  const moments = [
    { roman: 'I', name: 'Existence', t: 0.00 },
    { roman: 'II', name: 'Desire', t: 0.14 },
    { roman: 'III', name: 'Attraction', t: 0.22 },
    { roman: 'IV', name: 'Everything', t: 0.52 },
    { roman: 'V', name: 'Consumption', t: 0.81 },
    { roman: 'VI', name: 'Nothing', t: 1.00 },
  ];
  const narrativeItems = [];
  const ledgers = [];
  for (const m of moments) {
    const res = await page.evaluate(({ t, cfg }) => {
      const st = window.studyRender(1.2, { ...cfg, time: t });
      return {
        dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.91),
        total: st.total,
        active: st.active,
        consumed: st.consumed,
        waiting: st.waiting,
        horizon: Number(st.horizon.toFixed(2)),
        consumedPct: Number(((st.consumed / st.total) * 100).toFixed(1)),
      };
    }, { t: m.t, cfg: HERO_PRIMARY });
    ledgers.push({ ...m, total: res.total, active: res.active, consumed: res.consumed, waiting: res.waiting, horizon: res.horizon, consumedPct: res.consumedPct });
    narrativeItems.push({
      dataUrl: res.dataUrl,
      label: `${m.roman} · ${m.name} (t=${m.t.toFixed(2)} · ${res.consumedPct}% · O=${res.horizon}mm)`,
    });
  }
  await composeGrid(narrativeItems, 3, 'experiments/033/narrative-6.jpg', 0.87, 1560);

  // 6. Gallery-Wall Mockup (A2 scale framed print on warm museum plaster wall)
  const mockupB64 = await page.evaluate(async (heroUrl) => {
    const im = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = heroUrl;
    });
    const out = document.createElement('canvas');
    out.width = 1600;
    out.height = 1080;
    const ctx = out.getContext('2d');

    // Warm gallery plaster wall with soft museum track-light gradient
    const wallGrad = ctx.createRadialGradient(800, 320, 60, 800, 480, 950);
    wallGrad.addColorStop(0, '#f4f1ea');
    wallGrad.addColorStop(0.55, '#e7e3da');
    wallGrad.addColorStop(1, '#d5d0c6');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, 1600, 1080);

    // Gallery oak floor strip at bottom
    const floorGrad = ctx.createLinearGradient(0, 940, 0, 1080);
    floorGrad.addColorStop(0, '#b9a894');
    floorGrad.addColorStop(1, '#9e8c77');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 940, 1600, 140);
    ctx.fillStyle = '#c8c3b8';
    ctx.fillRect(0, 922, 1600, 18); // baseboard

    // Subtle human-scale reference bench silhouette on right
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(1080, 932, 340, 14);

    // Framed A2 print (420x594 ratio -> 490x693 px art inside mat & slim dark walnut/ebony frame)
    const artW = 476;
    const artH = Math.round(artW * (594 / 420)); // 673
    const mat = 34;
    const frame = 14;
    const fx = Math.round((1600 - (artW + (mat + frame) * 2)) / 2);
    const fy = 112;
    const fw = artW + (mat + frame) * 2;
    const fh = artH + (mat + frame) * 2;

    // Soft cast shadow on wall
    ctx.save();
    ctx.shadowColor = 'rgba(20, 18, 16, 0.28)';
    ctx.shadowBlur = 42;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 22;
    ctx.fillStyle = '#1b1a1c';
    ctx.fillRect(fx, fy, fw, fh);
    ctx.restore();

    // Slim gallery frame outer bevel
    ctx.fillStyle = '#1d1c1e';
    ctx.fillRect(fx, fy, fw, fh);
    ctx.strokeStyle = '#333136';
    ctx.lineWidth = 2;
    ctx.strokeRect(fx + 1, fy + 1, fw - 2, fh - 2);

    // Archival cotton rag mat
    ctx.fillStyle = '#faf8f3';
    ctx.fillRect(fx + frame, fy + frame, artW + mat * 2, artH + mat * 2);

    // Inner mat bevel shadow
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(fx + frame + mat - 1, fy + frame + mat - 1, artW + 2, artH + 2);

    // Actual generated 033 artwork
    ctx.drawImage(im, fx + frame + mat, fy + frame + mat, artW, artH);

    // Wall placard beside frame
    const px = fx + fw + 46;
    const py = fy + fh - 110;
    ctx.fillStyle = '#faf8f4';
    ctx.shadowColor = 'rgba(0,0,0,0.08)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    ctx.fillRect(px, py, 195, 76);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#222124';
    ctx.font = '600 12px Georgia, serif';
    ctx.fillText('O — IV. Everything', px + 14, py + 24);
    ctx.fillStyle = '#5a5753';
    ctx.font = '400 10px system-ui, sans-serif';
    ctx.fillText('Experiment 033 · Seed 4', px + 14, py + 42);
    ctx.fillText('Archival Pigment Print · A2 (420 × 594 mm)', px + 14, py + 58);

    return out.toDataURL('image/jpeg', 0.90).split(',')[1];
  }, heroPrimaryRes.dataUrl);
  await writeFile('experiments/033/gallery-mockup.jpg', Buffer.from(mockupB64, 'base64'));
  console.log('experiments/033/gallery-mockup.jpg written');

  // 7. Short Motion Study (10 seconds @ 30fps = 300 frames -> smooth mp4 + 6-frame contact sheet)
  const framesDir = 'experiments/033/_frames_tmp';
  await mkdir(framesDir, { recursive: true });
  const totalFrames = 300;
  const contactFrames = [];
  const contactIndices = new Set([0, 42, 72, 150, 238, 299]);
  for (let i = 0; i < totalFrames; i++) {
    // Smooth eased timeline giving slightly more dwell to Desire/Attraction/Everything/Consumption
    const u = i / (totalFrames - 1);
    const t = Math.min(1, Math.max(0, u));
    const dataUrl = await page.evaluate(({ time, cfg }) => {
      window.studyRender(1.5, { ...cfg, time }); // 630 x 891 (even dims via ffmpeg scale)
      return document.querySelector('#art').toDataURL('image/jpeg', 0.88);
    }, { time: t, cfg: HERO_PRIMARY });
    const fName = `${framesDir}/frame_${String(i).padStart(4, '0')}.jpg`;
    await writeFile(fName, Buffer.from(dataUrl.split(',')[1], 'base64'));
    if (contactIndices.has(i)) {
      contactFrames.push({ dataUrl, label: `Frame ${i} · t=${t.toFixed(2)}` });
    }
  }
  await composeGrid(contactFrames, 6, 'experiments/033/motion-contact.jpg', 0.85, 1680);

  await execFileAsync('ffmpeg', [
    '-y',
    '-framerate', '30',
    '-i', `${framesDir}/frame_%04d.jpg`,
    '-vf', 'scale=630:890',
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-crf', '20',
    '-movflags', '+faststart',
    'experiments/033/motion-study.mp4',
  ]);
  await rm(framesDir, { recursive: true, force: true });
  const mp4Stat = await stat('experiments/033/motion-study.mp4');
  console.log(`experiments/033/motion-study.mp4: ${(mp4Stat.size / 1024).toFixed(1)} KB`);

  // 8. Save exact reproducible settings.json
  const settings = {
    experiment: '033',
    title: 'O — Chromatic Harmony',
    gpuRenderer: heroPrimaryRes.state.gpuRenderer,
    isSoftwareGpu: heroPrimaryRes.state.isSoftwareGpu,
    primaryHero: HERO_PRIMARY,
    curatedHeroes: heroCandidates.map((h) => ({ label: h.label, file: h.file, config: h.cfg })),
    narrativeLedgers: ledgers,
  };
  await writeFile('experiments/033/settings.json', JSON.stringify(settings, null, 2));
  console.log('experiments/033/settings.json written');
} finally {
  await browser.close();
}

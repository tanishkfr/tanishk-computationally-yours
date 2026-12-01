import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile, mkdir, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';

const GPU_ARGS = ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ headless: true, args: GPU_ARGS });
const page = await browser.newPage({ viewport: { width: 1600, height: 1100 } });
page.setDefaultTimeout(180000);
page.on('pageerror', (err) => console.error('PAGE ERROR:', err));
page.on('console', (msg) => {
  if (msg.type() === 'error') console.error('CONSOLE ERROR:', msg.text());
});

await mkdir('experiments/032/proofs', { recursive: true });

async function composeGrid(items, cols, outPath, quality = 0.84, maxW = 1480) {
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

async function composeGalleryMockup(items, title, subtitle, outPath) {
  const b64 = await page.evaluate(
    async ({ items, title, subtitle }) => {
      const imgs = await Promise.all(
        items.map(
          (it) =>
            new Promise((res, rej) => {
              const im = new Image();
              im.onload = () => res({ im, label: it.shortLabel });
              im.onerror = rej;
              im.src = it.dataUrl;
            })
        )
      );
      const W = 1800;
      const H = 820;
      const out = document.createElement('canvas');
      out.width = W;
      out.height = H;
      const ctx = out.getContext('2d');

      // Architectural warm gallery plaster wall with soft museum track-light wash
      const wallGrad = ctx.createLinearGradient(0, 0, 0, H * 0.78);
      wallGrad.addColorStop(0, '#eae6de');
      wallGrad.addColorStop(0.55, '#f2efe9');
      wallGrad.addColorStop(1, '#e1dcd2');
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, W, H * 0.78);

      // Subtle overhead spotlights above each of the 6 frames
      const n = imgs.length;
      const artW = 218;
      const artH = Math.round(artW * (594 / 420)); // exact A2 aspect ratio
      const frame = 7;
      const gap = 54;
      const totalSpan = n * (artW + frame * 2) + (n - 1) * gap;
      const startX = Math.round((W - totalSpan) / 2);
      const artY = 175;

      for (let i = 0; i < n; i++) {
        const cx = startX + i * (artW + frame * 2 + gap) + frame + artW * 0.5;
        const spot = ctx.createRadialGradient(cx, artY - 40, 20, cx, artY + artH * 0.35, 310);
        spot.addColorStop(0, 'rgba(255,253,246,0.42)');
        spot.addColorStop(1, 'rgba(255,253,246,0)');
        ctx.fillStyle = spot;
        ctx.fillRect(0, 0, W, H * 0.78);
      }

      // Baseboard and pale concrete gallery floor
      ctx.fillStyle = '#d4cfc5';
      ctx.fillRect(0, H * 0.78, W, 8);
      const floorGrad = ctx.createLinearGradient(0, H * 0.78 + 8, 0, H);
      floorGrad.addColorStop(0, '#cbc6bc');
      floorGrad.addColorStop(1, '#b6b0a6');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, H * 0.78 + 8, W, H - (H * 0.78 + 8));

      // Wall exhibition header (restrained museum typography)
      ctx.fillStyle = '#252320';
      ctx.font = '600 22px Georgia, serif';
      ctx.fillText(title, startX, 74);
      ctx.fillStyle = '#6c665d';
      ctx.font = '400 13px system-ui, -apple-system, sans-serif';
      ctx.fillText(subtitle, startX, 100);

      // Draw each A2 print in a slim matte-black gallery frame with soft cast shadow
      imgs.forEach(({ im, label }, i) => {
        const fx = startX + i * (artW + frame * 2 + gap);
        const fy = artY;

        ctx.save();
        ctx.shadowColor = 'rgba(20,18,16,0.28)';
        ctx.shadowBlur = 22;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 12;
        ctx.fillStyle = '#151417';
        ctx.fillRect(fx, fy, artW + frame * 2, artH + frame * 2);
        ctx.restore();

        // Slim inner museum frame reveal + artwork
        ctx.fillStyle = '#18171a';
        ctx.fillRect(fx, fy, artW + frame * 2, artH + frame * 2);
        ctx.drawImage(im, fx + frame, fy + frame, artW, artH);

        // Tiny gallery wall placard beneath each work
        ctx.fillStyle = '#756e65';
        ctx.font = '500 11px system-ui, -apple-system, sans-serif';
        ctx.fillText(label, fx + 2, fy + artH + frame * 2 + 24);
      });

      // Subtle architectural scale cue (museum bench silhouette centered below)
      const benchW = 460;
      const benchX = Math.round((W - benchW) / 2);
      const benchY = H * 0.78 + 38;
      ctx.fillStyle = 'rgba(30,28,26,0.16)';
      ctx.fillRect(benchX + 18, benchY + 54, benchW - 36, 12);
      ctx.fillStyle = '#3c3834';
      ctx.fillRect(benchX, benchY, benchW, 14);
      ctx.fillStyle = '#262320';
      ctx.fillRect(benchX + 36, benchY + 14, 14, 46);
      ctx.fillRect(benchX + benchW - 50, benchY + 14, 14, 46);

      ctx.fillStyle = '#6c665d';
      ctx.font = '400 11px system-ui, -apple-system, sans-serif';
      ctx.fillText('Scale reference: 6 × A2 archival matte prints (420 × 594 mm each), 100 mm spacing, 1.50 m centre hang', startX, H - 24);

      return out.toDataURL('image/jpeg', 0.88).split(',')[1];
    },
    { items, title, subtitle }
  );
  await writeFile(outPath, Buffer.from(b64, 'base64'));
  const st = await stat(outPath);
  console.log(`${outPath}: ${(st.size / 1024).toFixed(1)} KB`);
}

const COLLECTIONS = [
  {
    id: 'A',
    name: 'Collection A · Seed 4 (Asymmetric Plunge)',
    subtitle: 'Seed 4 · Asymmetric oblique descent · density 0.76 · depth 1.00 · distortion 1.05 · abundance 1.08',
    baseCfg: { seed: 4, abundance: 1.08, depth: 1.00, density: 0.76, distortion: 1.05, markScale: 1.00, richness: 1.00, attraction: 1.00, turbulence: 1.00, destruction: 1.00, memory: 1.00 },
    moments: [
      { roman: 'I', name: 'Existence', t: 0.0 },
      { roman: 'II', name: 'Desire', t: 0.14 },
      { roman: 'III', name: 'Attraction', t: 0.22 },
      { roman: 'IV', name: 'Everything', t: 0.52 },
      { roman: 'V', name: 'Consumption', t: 0.81 },
      { roman: 'VI', name: 'Nothing', t: 1.0 },
    ],
  },
  {
    id: 'B',
    name: 'Collection B · Seed 9 (Chromatic Vortex)',
    subtitle: 'Seed 9 · Sweeping spectral vortex · density 0.76 · depth 1.02 · distortion 1.05 · abundance 1.05',
    baseCfg: { seed: 9, abundance: 1.05, depth: 1.02, density: 0.76, distortion: 1.05, markScale: 1.00, richness: 1.00, attraction: 1.00, turbulence: 1.00, destruction: 1.00, memory: 1.00 },
    moments: [
      { roman: 'I', name: 'Existence', t: 0.0 },
      { roman: 'II', name: 'Desire', t: 0.14 },
      { roman: 'III', name: 'Attraction', t: 0.22 },
      { roman: 'IV', name: 'Everything', t: 0.54 },
      { roman: 'V', name: 'Consumption', t: 0.80 },
      { roman: 'VI', name: 'Nothing', t: 1.0 },
    ],
  },
  {
    id: 'C',
    name: 'Collection C · Seed 5 (Mineral Strata)',
    subtitle: 'Seed 5 · Descending mineral strata · density 0.76 · depth 1.02 · distortion 1.05 · abundance 1.05',
    baseCfg: { seed: 5, abundance: 1.05, depth: 1.02, density: 0.76, distortion: 1.05, markScale: 1.00, richness: 1.00, attraction: 1.00, turbulence: 1.00, destruction: 1.00, memory: 1.00 },
    moments: [
      { roman: 'I', name: 'Existence', t: 0.0 },
      { roman: 'II', name: 'Desire', t: 0.14 },
      { roman: 'III', name: 'Attraction', t: 0.22 },
      { roman: 'IV', name: 'Everything', t: 0.54 },
      { roman: 'V', name: 'Consumption', t: 0.80 },
      { roman: 'VI', name: 'Nothing', t: 1.0 },
    ],
  },
];

try {
  await page.goto('http://127.0.0.1:8000/experiments/032/');
  await page.waitForFunction(() => window.studyState);

  const collectionLedgers = {};

  // 1. Render all three 6-print exhibition candidates + gallery mockups + hero stills
  for (const col of COLLECTIONS) {
    const items = [];
    const ledgers = [];
    for (const m of col.moments) {
      const res = await page.evaluate(
        ({ cfg, time }) => {
          const st = window.studyRender(1.25, { ...cfg, time });
          return {
            dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.92),
            total: st.total,
            active: st.active,
            consumed: st.consumed,
            waiting: st.waiting,
            horizon: Number(st.horizon.toFixed(2)),
            composition: st.composition,
          };
        },
        { cfg: col.baseCfg, time: m.t }
      );
      const pct = ((res.consumed / res.total) * 100).toFixed(1);
      items.push({
        dataUrl: res.dataUrl,
        label: `${m.roman} · ${m.name} (t=${m.t.toFixed(2)} · ${pct}% · O=${res.horizon.toFixed(0)}mm)`,
        shortLabel: `${m.roman} — ${m.name}`,
      });
      ledgers.push({ ...m, total: res.total, active: res.active, consumed: res.consumed, waiting: res.waiting, horizon: res.horizon, consumedPct: Number(pct) });
      if (m.roman === 'IV') {
        await writeFile(`experiments/032/hero-seed-${col.baseCfg.seed}.jpg`, Buffer.from(res.dataUrl.split(',')[1], 'base64'));
      }
    }
    collectionLedgers[col.id] = { name: col.name, config: col.baseCfg, ledgers };
    await composeGrid(items, 3, `experiments/032/collection-${col.id}-seed${col.baseCfg.seed}.jpg`, 0.84, 1440);
    await composeGalleryMockup(items, `O — ${col.name}`, col.subtitle, `experiments/032/gallery-mockup-${col.id}.jpg`);
  }

  // 2. Native-resolution 4-panel detail crops for recommended Collection A (Seed 4) at A2 300 PPI (4961 x 7016)
  const cropDefs = [
    { label: 'Oblique Elliptical Horizon & Plunging Throat (1:1 A2)', x: 1700, y: 3100, w: 960, h: 960 },
    { label: 'Polarized Mineral Cleavage & Spectral Bands (1:1 A2)', x: 2050, y: 1750, w: 960, h: 960 },
    { label: 'Nested Organic Cells & Ivory Seam Deposits (1:1 A2)', x: 860, y: 4550, w: 960, h: 960 },
    { label: 'Directional Granular Stipples & Marbled Pigment (1:1 A2)', x: 3250, y: 2650, w: 960, h: 960 },
  ];
  const cropItems = [];
  for (const cd of cropDefs) {
    const dataUrl = await page.evaluate(
      ({ cd, cfg }) => {
        window.studyRenderCrop(4961, 7016, cd.x, cd.y, cd.w, cd.h, { ...cfg, time: 0.52 });
        return document.querySelector('#art').toDataURL('image/jpeg', 0.92);
      },
      { cd, cfg: COLLECTIONS[0].baseCfg }
    );
    cropItems.push({ dataUrl, label: cd.label });
  }
  await composeGrid(cropItems, 2, 'experiments/032/crops-4-details.jpg', 0.86, 1280);

  // 3. Physical Print Proofs (A4 300 PPI = 2480 x 3508 px, clean artwork free of UI/text)
  for (const col of COLLECTIONS) {
    const heroT = col.moments.find((m) => m.roman === 'IV').t;
    const b64 = await page.evaluate(
      ({ cfg, time }) => {
        const c = window.studyRenderTiled(2480, 3508, 1024, { ...cfg, time });
        return c.toDataURL('image/png').split(',')[1];
      },
      { cfg: col.baseCfg, time: heroT }
    );
    const outPath = `experiments/032/proofs/A4-hero-seed-${col.baseCfg.seed}.png`;
    await writeFile(outPath, Buffer.from(b64, 'base64'));
    const st = await stat(outPath);
    console.log(`${outPath}: ${(st.size / 1024 / 1024).toFixed(2)} MB (2480×3508 A4 300 PPI)`);
  }

  // 4. Native-Scale A2 Detail Crops Proof Sheet on A4 (2480 x 3508 px, 1:1 native A2 pixels!)
  const a4CropsB64 = await page.evaluate(
    async ({ cfg }) => {
      const sheet = document.createElement('canvas');
      sheet.width = 2480;
      sheet.height = 3508;
      const ctx = sheet.getContext('2d');
      ctx.fillStyle = '#0c0c0f';
      ctx.fillRect(0, 0, 2480, 3508);

      const cw = 1140;
      const ch = 1600;
      const padX = 66;
      const padY = 86;
      const regions = [
        [1650, 2850], // Oblique elliptical horizon & plunging throat
        [2000, 1450], // Polarized crystalline cleavage & spectral bands
        [780, 4400],  // Multiscale organic cells & luminous ivory deposits
        [3200, 2400], // Directional granular stipples & marbled pigment
      ];
      regions.forEach(([rx, ry], idx) => {
        const tile = window.studyRenderCrop(4961, 7016, rx, ry, cw, ch, { ...cfg, time: 0.52 });
        const dx = padX + (idx % 2) * (cw + padX);
        const dy = padY + Math.floor(idx / 2) * (ch + padY);
        ctx.drawImage(tile, dx, dy);
      });
      return sheet.toDataURL('image/png').split(',')[1];
    },
    { cfg: COLLECTIONS[0].baseCfg }
  );
  await writeFile('experiments/032/proofs/A4-native-A2-crops-seed-4.png', Buffer.from(a4CropsB64, 'base64'));
  console.log(`experiments/032/proofs/A4-native-A2-crops-seed-4.png: ${((await stat('experiments/032/proofs/A4-native-A2-crops-seed-4.png')).size / 1024 / 1024).toFixed(2)} MB`);

  // 5. Dark-Value & Spectral-Halo Print Proof on A4 (2480 x 3508 px)
  const darkProofB64 = await page.evaluate(
    async ({ cfg }) => {
      const sheet = document.createElement('canvas');
      sheet.width = 2480;
      sheet.height = 3508;
      const ctx = sheet.getContext('2d');
      ctx.fillStyle = '#0a0a0e';
      ctx.fillRect(0, 0, 2480, 3508);

      // Top-left: Print I (Existence, t=0.00)
      const c1 = window.studyRenderTiled(1140, 1612, 1024, { ...cfg, time: 0.0 });
      ctx.drawImage(c1, 66, 70);

      // Top-right: Print VI (Nothing, t=1.00)
      const c6 = window.studyRenderTiled(1140, 1612, 1024, { ...cfg, time: 1.0 });
      ctx.drawImage(c6, 1274, 70);

      // Bottom-left: Native A2 1:1 crop of the Spectral Memory Halo arc at t=1.00
      const haloCrop = window.studyRenderCrop(4961, 7016, 1780, 1960, 1140, 1140, { ...cfg, time: 1.0 });
      ctx.drawImage(haloCrop, 66, 1760);

      // Bottom-right: Native A2 1:1 crop of the Opening Void rim at t=0.00
      const voidCrop = window.studyRenderCrop(4961, 7016, 1980, 2900, 1140, 1140, { ...cfg, time: 0.0 });
      ctx.drawImage(voidCrop, 1274, 1760);

      // Calibrated dark-value discrimination step strip (pure black to charcoal) across the bottom
      const steps = ['#000000', '#030305', '#060609', '#0a0a0f', '#101018', '#181822', '#222230', '#303040', '#444456', '#606074'];
      const sw = Math.floor((2480 - 132) / steps.length);
      steps.forEach((hex, idx) => {
        ctx.fillStyle = hex;
        ctx.fillRect(66 + idx * sw, 3020, sw - 4, 340);
      });

      return sheet.toDataURL('image/png').split(',')[1];
    },
    { cfg: COLLECTIONS[0].baseCfg }
  );
  await writeFile('experiments/032/proofs/A4-dark-halo-proof-seed-4.png', Buffer.from(darkProofB64, 'base64'));
  console.log(`experiments/032/proofs/A4-dark-halo-proof-seed-4.png: ${((await stat('experiments/032/proofs/A4-dark-halo-proof-seed-4.png')).size / 1024 / 1024).toFixed(2)} MB`);

  // 6. Short Continuous Motion Study (240 frames @ 30fps = 8.0s, Seed 4 recommended universe)
  const totalFrames = 240;
  const contactIdx = [0, 34, 53, 84, 125, 194, 214, 239];
  const contactItems = [];
  const ff = spawn(
    'ffmpeg',
    [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      '-r', '30',
      '-i', 'pipe:0',
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-crf', '22',
      '-movflags', '+faststart',
      'experiments/032/motion-study.mp4',
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );
  let ffErr = '';
  ff.stderr.on('data', (d) => (ffErr += d.toString()));

  const t0 = performance.now();
  for (let i = 0; i < totalFrames; i++) {
    const t = i / (totalFrames - 1);
    const res = await page.evaluate(
      ({ cfg, time }) => {
        const st = window.studyRender(1.0, { ...cfg, time });
        return { dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.92), stage: st.stage };
      },
      { cfg: COLLECTIONS[0].baseCfg, time: t }
    );
    const buf = Buffer.from(res.dataUrl.split(',')[1], 'base64');
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (contactIdx.includes(i)) {
      contactItems.push({ dataUrl: res.dataUrl, label: `t=${t.toFixed(2)} · ${res.stage}` });
    }
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', (code) => (code === 0 ? res() : rej(new Error(ffErr)))));
  console.log(`motion-study.mp4: ${((await stat('experiments/032/motion-study.mp4')).size / 1024 / 1024).toFixed(2)} MB in ${((performance.now() - t0) / 1000).toFixed(1)}s`);
  await composeGrid(contactItems, 4, 'experiments/032/motion-contact.jpg', 0.82, 1440);

  // 7. Save exact reproducible settings.json
  const meta = await page.evaluate((cfg) => {
    const st = window.studyRender(1.0, { ...cfg, time: 0.52 });
    return {
      gpuRenderer: st.gpuRenderer,
      isSoftwareGpu: st.isSoftwareGpu,
      previewDrawMs: Number(st.drawMs.toFixed(2)),
      previewTotalMs: Number(st.renderMs.toFixed(2)),
    };
  }, COLLECTIONS[0].baseCfg);

  const settings = {
    experiment: '032',
    title: 'O — The Final Composition',
    recommendedCollection: 'A',
    ...meta,
    defaults: {
      seed: 4,
      time: 0.52,
      composition: 'asymmetric',
      abundance: 1.08,
      density: 0.76,
      markScale: 1.0,
      depth: 1.0,
      richness: 1.0,
      attraction: 1.0,
      distortion: 1.05,
      turbulence: 1.0,
      destruction: 1.0,
      memory: 1.0,
    },
    collections: collectionLedgers,
  };
  await writeFile('experiments/032/settings.json', JSON.stringify(settings, null, 2) + '\n');
  console.log('Saved experiments/032/settings.json');
} finally {
  await browser.close();
}

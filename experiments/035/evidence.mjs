// Experiment 035 — Curated 3 Exhibition Collections, Gallery Mockups & 300 PPI Verified A4 Print Proofs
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

// Exact PNG pHYs chunk injector & parser for verified 300 PPI physical print metadata
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function injectPngPhys(pngBuf, ppi = 300) {
  const ppm = Math.round(ppi / 0.0254); // 11811 px/m for 300 PPI
  const chunk = Buffer.alloc(4 + 4 + 9 + 4);
  chunk.writeUInt32BE(9, 0);
  chunk.write('pHYs', 4, 'ascii');
  chunk.writeUInt32BE(ppm, 8);
  chunk.writeUInt32BE(ppm, 12);
  chunk[16] = 1; // metres
  chunk.writeUInt32BE(crc32(chunk.subarray(4, 17)), 17);
  // Insert right after 8-byte PNG signature + 25-byte IHDR chunk (offset 33)
  return Buffer.concat([pngBuf.subarray(0, 33), chunk, pngBuf.subarray(33)]);
}
function inspectPngMetadata(pngBuf) {
  const width = pngBuf.readUInt32BE(16);
  const height = pngBuf.readUInt32BE(20);
  const bitDepth = pngBuf[24];
  const colorType = pngBuf[25];
  let ppmX = null, ppmY = null, unit = null;
  let off = 8;
  while (off + 12 <= pngBuf.length) {
    const len = pngBuf.readUInt32BE(off);
    const type = pngBuf.toString('ascii', off + 4, off + 8);
    if (type === 'pHYs' && len === 9) {
      ppmX = pngBuf.readUInt32BE(off + 8);
      ppmY = pngBuf.readUInt32BE(off + 12);
      unit = pngBuf[off + 16];
      break;
    }
    off += 12 + len;
  }
  const ppiX = ppmX && unit === 1 ? Number((ppmX * 0.0254).toFixed(2)) : null;
  const ppiY = ppmY && unit === 1 ? Number((ppmY * 0.0254).toFixed(2)) : null;
  const widthMm = ppmX && unit === 1 ? Number(((width / ppmX) * 1000).toFixed(1)) : null;
  const heightMm = ppmY && unit === 1 ? Number(((height / ppmY) * 1000).toFixed(1)) : null;
  return { width, height, bitDepth, colorType, ppmX, ppmY, unit, ppiX, ppiY, widthMm, heightMm, colorSpace: 'sRGB (8-bit RGBA PNG)' };
}

async function composeGrid(items, cols, outPath, quality = 0.88, maxW = 1680) {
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

async function renderSixPrintGallery(prints, title, subtitle, outPath) {
  const b64 = await page.evaluate(async ({ prints, title, subtitle }) => {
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

    const wallGrad = ctx.createRadialGradient(Wc * 0.5, 220, 80, Wc * 0.5, 420, 1250);
    wallGrad.addColorStop(0, '#f4f1ea');
    wallGrad.addColorStop(0.6, '#e8e4db');
    wallGrad.addColorStop(1, '#d6d1c7');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, Wc, Hc);

    ctx.fillStyle = '#c8c3b8';
    ctx.fillRect(0, 770, Wc, 16);
    const floorGrad = ctx.createLinearGradient(0, 786, 0, Hc);
    floorGrad.addColorStop(0, '#b8a793');
    floorGrad.addColorStop(1, '#9b8974');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 786, Wc, Hc - 786);

    ctx.fillStyle = 'rgba(20,18,16,0.10)';
    ctx.fillRect(680, 815, 640, 18);
    ctx.fillStyle = '#3a342e';
    ctx.fillRect(700, 795, 600, 18);
    ctx.fillStyle = '#27231f';
    ctx.fillRect(735, 813, 18, 42);
    ctx.fillRect(1247, 813, 18, 42);

    const artW = 224;
    const artH = Math.round(artW * (594 / 420));
    const mat = 18;
    const frame = 8;
    const fw = artW + (mat + frame) * 2;
    const fh = artH + (mat + frame) * 2;
    const gap = 36;
    const totalW = 6 * fw + 5 * gap;
    const startX = Math.round((Wc - totalW) / 2);
    const fy = 210;

    imgs.forEach(({ im, title: pTitle }, idx) => {
      const fx = startX + idx * (fw + gap);
      ctx.save();
      ctx.shadowColor = 'rgba(20,18,16,0.24)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 14;
      ctx.fillStyle = '#1b1a1c';
      ctx.fillRect(fx, fy, fw, fh);
      ctx.restore();

      ctx.fillStyle = '#1d1c1e';
      ctx.fillRect(fx, fy, fw, fh);
      ctx.fillStyle = '#faf8f3';
      ctx.fillRect(fx + frame, fy + frame, artW + mat * 2, artH + mat * 2);
      ctx.strokeStyle = 'rgba(0,0,0,0.14)';
      ctx.lineWidth = 1;
      ctx.strokeRect(fx + frame + mat - 0.5, fy + frame + mat - 0.5, artW + 1, artH + 1);
      ctx.drawImage(im, fx + frame + mat, fy + frame + mat, artW, artH);

      ctx.fillStyle = '#4e4b47';
      ctx.font = '600 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(pTitle, fx + fw * 0.5, fy + fh + 26);
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = '#262426';
    ctx.font = '600 26px Georgia, serif';
    ctx.fillText(title, startX, 112);
    ctx.fillStyle = '#5e5a55';
    ctx.font = '400 13px system-ui, sans-serif';
    ctx.fillText(subtitle, startX, 140);

    return out.toDataURL('image/jpeg', 0.90).split(',')[1];
  }, { prints, title, subtitle });
  await writeFile(outPath, Buffer.from(b64, 'base64'));
  console.log(`${outPath} written`);
}

const BASE = {
  time: 0.52,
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

const COLLECTIONS = [
  {
    id: 'A',
    name: 'Collection A · Curated Seed 4 (Vermilion & Cobalt)',
    subtitle: 'Experiment 035 · Curated Seed 4 (Vermilion & Cobalt · Asymmetric) · Six A2 Prints (420 × 594 mm)',
    heroFile: 'experiments/035/hero-A-curated-seed-4.jpg',
    sheetFile: 'experiments/035/collection-A-curated-seed-4.jpg',
    galleryFile: 'experiments/035/gallery-mockup-A.jpg',
    cfg: { ...BASE, seed: 4, composition: 'asymmetric', harmony: 'vermilion-cobalt' },
    moments: [0.00, 0.14, 0.22, 0.52, 0.81, 1.00],
  },
  {
    id: 'B',
    name: 'Collection B · Automatic Seed 9 (Procedural Full Spectrum)',
    subtitle: 'Experiment 035 · Automatic Seed 9 (Procedural Full Spectrum · Strata) · Six A2 Prints (420 × 594 mm)',
    heroFile: 'experiments/035/hero-B-auto-seed-9.jpg',
    sheetFile: 'experiments/035/collection-B-auto-seed-9.jpg',
    galleryFile: 'experiments/035/gallery-mockup-B.jpg',
    cfg: { ...BASE, seed: 9, composition: 'auto', harmony: 'auto' },
    moments: [0.00, 0.14, 0.22, 0.53, 0.81, 1.00],
  },
  {
    id: 'C',
    name: 'Collection C · Automatic Seed 5 (Procedural Warm Split)',
    subtitle: 'Experiment 035 · Automatic Seed 5 (Procedural Warm Split · Cellular) · Six A2 Prints (420 × 594 mm)',
    heroFile: 'experiments/035/hero-C-auto-seed-5.jpg',
    sheetFile: 'experiments/035/collection-C-auto-seed-5.jpg',
    galleryFile: 'experiments/035/gallery-mockup-C.jpg',
    cfg: { ...BASE, seed: 5, composition: 'auto', harmony: 'auto' },
    moments: [0.00, 0.14, 0.22, 0.52, 0.81, 1.00],
  },
];

const STAGE_NAMES = [
  ['I', 'Existence'],
  ['II', 'Desire'],
  ['III', 'Attraction'],
  ['IV', 'Everything'],
  ['V', 'Consumption'],
  ['VI', 'Nothing'],
];

try {
  await page.goto('http://127.0.0.1:8000/experiments/035/');
  await page.waitForFunction(() => window.studyState);

  const heroGridItems = [];
  const collectionMeta = {};

  for (const col of COLLECTIONS) {
    // 2x standalone hero
    const heroUrl = await page.evaluate((cfg) => {
      window.studyRender(2.0, cfg);
      return document.querySelector('#art').toDataURL('image/jpeg', 0.92);
    }, { ...col.cfg, time: col.moments[3] });
    await writeFile(col.heroFile, Buffer.from(heroUrl.split(',')[1], 'base64'));
    console.log(`${col.heroFile} written`);
    heroGridItems.push({ dataUrl: heroUrl, label: col.name });

    // Six-print narrative sequence (identical seed & settings across all 6 prints)
    const sheetItems = [];
    const galleryPrints = [];
    const ledgers = [];
    for (let i = 0; i < 6; i++) {
      const t = col.moments[i];
      const [roman, sName] = STAGE_NAMES[i];
      const res = await page.evaluate(({ time, cfg }) => {
        const st = window.studyRender(1.4, { ...cfg, time });
        return {
          dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.91),
          total: st.total,
          active: st.active,
          consumed: st.consumed,
          waiting: st.waiting,
          horizon: Number(st.horizon.toFixed(2)),
          consumedPct: Number(((st.consumed / st.total) * 100).toFixed(1)),
          composition: st.composition,
          harmonyLabel: st.harmonyLabel,
        };
      }, { time: t, cfg: col.cfg });
      ledgers.push({ roman, name: sName, t, total: res.total, active: res.active, consumed: res.consumed, waiting: res.waiting, horizon: res.horizon, consumedPct: res.consumedPct });
      sheetItems.push({
        dataUrl: res.dataUrl,
        label: `${roman} · ${sName} (t=${t.toFixed(2)} · ${res.consumedPct}% · O=${res.horizon}mm)`,
      });
      galleryPrints.push({ dataUrl: res.dataUrl, title: `${roman}. ${sName}` });
    }
    await composeGrid(sheetItems, 3, col.sheetFile, 0.88, 1620);
    await renderSixPrintGallery(galleryPrints, 'O — Everything Held, Everything Lost', col.subtitle, col.galleryFile);
    collectionMeta[col.id] = { name: col.name, config: col.cfg, moments: col.moments, ledgers };
  }

  await composeGrid(heroGridItems, 3, 'experiments/035/heroes-top-3.jpg', 0.88, 1680);

  // Physical Print Proofs (A4 · 300 PPI · 2480 x 3508 PNG with verified pHYs 11811 px/m metadata!)
  await mkdir('experiments/035/proofs', { recursive: true });
  const proofReport = {};

  async function writeVerifiedA4Proof(filePath, b64Png) {
    const rawBuf = Buffer.from(b64Png, 'base64');
    const physBuf = injectPngPhys(rawBuf, 300);
    await writeFile(filePath, physBuf);
    const meta = inspectPngMetadata(physBuf);
    const st = await stat(filePath);
    meta.sizeMB = Number((st.size / 1024 / 1024).toFixed(2));
    console.log(`${filePath}: ${meta.width}x${meta.height}, ${meta.ppiX}x${meta.ppiY} PPI (${meta.widthMm}x${meta.heightMm} mm), ${meta.sizeMB} MB`);
    return meta;
  }

  // Proof 1: A4 Hero Proof — Collection A (Curated Seed 4)
  const a4HeroAB64 = await page.evaluate((cfg) => {
    const out = window.studyRenderTiled(2480, 3508, 1024, cfg);
    return out.toDataURL('image/png').split(',')[1];
  }, COLLECTIONS[0].cfg);
  proofReport['A4-hero-collection-A-seed-4.png'] = await writeVerifiedA4Proof('experiments/035/proofs/A4-hero-collection-A-seed-4.png', a4HeroAB64);

  // Proof 2: A4 Hero Proof — Collection B (Automatic Seed 9)
  const a4HeroBB64 = await page.evaluate((cfg) => {
    const out = window.studyRenderTiled(2480, 3508, 1024, cfg);
    return out.toDataURL('image/png').split(',')[1];
  }, { ...COLLECTIONS[1].cfg, time: 0.53 });
  proofReport['A4-hero-collection-B-auto-seed-9.png'] = await writeVerifiedA4Proof('experiments/035/proofs/A4-hero-collection-B-auto-seed-9.png', a4HeroBB64);

  // Proof 3: Native-Scale A2 (4961 x 7016) 1:1 Detail Crops Proof on A4 (Seed 4)
  const a4CropsB64 = await page.evaluate((cfg) => {
    const A2W = 4961;
    const A2H = 7016;
    const cw = 1120;
    const ch = 1520;
    const cropDefs = [
      { x: 1450, y: 2650, label: '1:1 A2 Crop A · Oblique Throat & Granular Compression' },
      { x: 2500, y: 780, label: '1:1 A2 Crop B · Cobalt Cellular & Matte Pigment Wash' },
      { x: 1850, y: 4550, label: '1:1 A2 Crop C · Vermilion & Marigold Flowing Contours' },
      { x: 420, y: 1200, label: '1:1 A2 Crop D · Turquoise Striated Mineral Cleavage' },
    ];
    const out = document.createElement('canvas');
    out.width = 2480;
    out.height = 3508;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#0e0e12';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.fillStyle = '#efeae0';
    ctx.font = '600 32px Georgia, serif';
    ctx.fillText('O — Experiment 035 · Native A2 (4961 × 7016, 300 PPI) 1:1 Detail Proof · Seed 4', 80, 96);

    const padX = 80, padY = 150, gapX = 80, gapY = 120;
    for (let i = 0; i < cropDefs.length; i++) {
      const cd = cropDefs[i];
      const tile = window.studyRenderCrop(A2W, A2H, cd.x, cd.y, cw, ch, cfg);
      const dx = padX + (i % 2) * (cw + gapX);
      const dy = padY + Math.floor(i / 2) * (ch + gapY);
      ctx.drawImage(tile, dx, dy, cw, ch);
      ctx.fillStyle = '#efeae0';
      ctx.font = '600 22px system-ui, sans-serif';
      ctx.fillText(cd.label, dx, dy + ch + 44);
    }
    return out.toDataURL('image/png').split(',')[1];
  }, COLLECTIONS[0].cfg);
  proofReport['A4-native-A2-crops-seed-4.png'] = await writeVerifiedA4Proof('experiments/035/proofs/A4-native-A2-crops-seed-4.png', a4CropsB64);

  // Proof 4: Separate Dark-Value Proof (Print I opening void + Print VI spectral memory halo + 1:1 horizon-edge detail)
  const a4DarkB64 = await page.evaluate((cfg) => {
    const out = document.createElement('canvas');
    out.width = 2480;
    out.height = 3508;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#0e0e12';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.fillStyle = '#efeae0';
    ctx.font = '600 34px Georgia, serif';
    ctx.fillText('O — Experiment 035 · Dark-Value & Spectral Halo Print Proof (A4 · 300 PPI)', 80, 96);

    // Top-left: Print I (Existence, t=0.00) full plate at A4-half scale
    const p1 = window.studyRenderTiled(1120, 1584, 1024, { ...cfg, time: 0.0 });
    ctx.drawImage(p1, 80, 150, 1120, 1584);
    ctx.fillStyle = '#efeae0';
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText('Print I · Existence (t=0.00 · O=22mm opening void hairline)', 80, 1778);

    // Top-right: Print VI (Nothing, t=1.00) full plate at A4-half scale
    const p6 = window.studyRenderTiled(1120, 1584, 1024, { ...cfg, time: 1.0 });
    ctx.drawImage(p6, 1280, 150, 1120, 1584);
    ctx.fillText('Print VI · Nothing (t=1.00 · O=124mm spectral memory halo)', 1280, 1778);

    // Bottom-left: 1:1 A2 crop of Print I opening void center
    const c1 = window.studyRenderCrop(4961, 7016, 1920, 2900, 1120, 1480, { ...cfg, time: 0.0 });
    ctx.drawImage(c1, 80, 1860, 1120, 1480);
    ctx.fillText('1:1 A2 Crop · Print I Opening Void Rim Separation', 80, 3384);

    // Bottom-right: 1:1 A2 crop of Print VI spectral memory halo edge
    const c6 = window.studyRenderCrop(4961, 7016, 2500, 1950, 1120, 1480, { ...cfg, time: 1.0 });
    ctx.drawImage(c6, 1280, 1860, 1120, 1480);
    ctx.fillText('1:1 A2 Crop · Print VI Spectral Memory Halo Fidelity', 1280, 3384);

    return out.toDataURL('image/png').split(',')[1];
  }, COLLECTIONS[0].cfg);
  proofReport['A4-dark-value-halo-proof.png'] = await writeVerifiedA4Proof('experiments/035/proofs/A4-dark-value-halo-proof.png', a4DarkB64);

  // Tiled vs direct export consistency check (verify tiled 840x1188 matches single-pass 840x1188!)
  const tileCheck = await page.evaluate((cfg) => {
    window.studyRender(2.0, cfg);
    const direct = document.querySelector('#art').toDataURL('image/png');
    const tiledCanvas = window.studyRenderTiled(840, 1188, 512, cfg);
    const tiled = tiledCanvas.toDataURL('image/png');
    // Compare pixel mean abs diff
    const c1 = document.createElement('canvas'); c1.width = 840; c1.height = 1188;
    const x1 = c1.getContext('2d'); x1.drawImage(document.querySelector('#art'), 0, 0);
    const d1 = x1.getImageData(0, 0, 840, 1188).data;
    const d2 = tiledCanvas.getContext('2d').getImageData(0, 0, 840, 1188).data;
    let maxDiff = 0, sumDiff = 0;
    for (let i = 0; i < d1.length; i += 4) {
      const df = Math.max(Math.abs(d1[i] - d2[i]), Math.abs(d1[i + 1] - d2[i + 1]), Math.abs(d1[i + 2] - d2[i + 2]));
      if (df > maxDiff) maxDiff = df;
      sumDiff += df;
    }
    return {
      exactMatch: direct === tiled,
      maxChannelDiff: maxDiff,
      meanChannelDiff: Number((sumDiff / (840 * 1188)).toFixed(4)),
    };
  }, COLLECTIONS[0].cfg);
  console.log('Tiled export consistency:', JSON.stringify(tileCheck));

  const finalState = await page.evaluate((cfg) => window.studyRender(1.0, cfg), COLLECTIONS[0].cfg);
  const settings = {
    experiment: '035',
    title: 'O — Final Artistic Polish',
    recommendedCollection: 'A',
    gpuRenderer: finalState.gpuRenderer,
    isSoftwareGpu: finalState.isSoftwareGpu,
    collections: collectionMeta,
    printProofs: proofReport,
    tiledExportConsistency: tileCheck,
  };
  await writeFile('experiments/035/settings.json', JSON.stringify(settings, null, 2));
  console.log('experiments/035/settings.json written');
} finally {
  await browser.close();
}

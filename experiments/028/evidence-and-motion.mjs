import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';

const GPU_ARGS = ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ headless: true, args: GPU_ARGS });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(300000);
page.on('pageerror', (err) => console.error('PAGE ERROR:', err));

async function composeGrid(items, cols, outPath, quality = 0.84, maxW = 1480) {
  const b64 = await page.evaluate(
    async ({ items, cols, quality, maxW }) => {
      const imgs = await Promise.all(
        items.map(
          (it) =>
            new Promise((res, rej) => {
              const img = new Image();
              img.onload = () => res({ img, label: it.label });
              img.onerror = rej;
              img.src = it.dataUrl;
            })
        )
      );
      const rawW = imgs[0].img.width;
      const rawH = imgs[0].img.height;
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
      ctx.fillStyle = '#0c0c10';
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.font = '600 15px system-ui, -apple-system, sans-serif';
      ctx.textBaseline = 'middle';
      imgs.forEach(({ img, label }, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const x = pad + col * (cw + pad);
        const y = pad + row * (ch + labelH + pad);
        ctx.drawImage(img, x, y, cw, ch);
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

// Smooth emotional rhythm curve mapping normalized video time u in [0,1] -> universe time t in [0,1]
// Stillness (0..0.05) -> Discovery (0.05..0.21) -> Excitement (0.21..0.40) ->
// Overwhelming Beauty (0.40..0.63) -> Destruction (0.63..0.90) -> Silence (0.90..1.00)
function narrativeTime(u) {
  const segs = [
    [0.0, 0.0],
    [0.05, 0.0],    // 1.2s opening stillness hold
    [0.21, 0.20],   // 3.8s discovery (filaments)
    [0.40, 0.46],   // 4.5s excitement (assembly)
    [0.63, 0.64],   // 5.5s overwhelming beauty (slow drift through climax)
    [0.90, 1.0],    // 6.5s progressive destruction -> exhaustion
    [1.0, 1.0],     // 2.4s closing silence hold
  ];
  for (let i = 0; i < segs.length - 1; i++) {
    const [u0, t0] = segs[i];
    const [u1, t1] = segs[i + 1];
    if (u <= u1) {
      const f = u1 === u0 ? 0 : (u - u0) / (u1 - u0);
      const s = f * f * (3 - 2 * f);
      return t0 + (t1 - t0) * (i === 3 ? f : 0.45 * f + 0.55 * s);
    }
  }
  return 1.0;
}

try {
  await page.goto('http://127.0.0.1:8000/experiments/028/');
  await page.waitForFunction(() => window.studyState);

  // 1. Material-specific close-ups (isolated 3x crops of all 4 refined materials)
  const matItems = [];
  const matLabels = [
    '0 · Nested Liquid Membranes (3×)',
    '1 · Natural Mineral Crystals (3×)',
    '2 · Sculptural Impasto Pigment (3×)',
    '3 · Embedded Organic Networks (3×)',
  ];
  for (let m = 0; m < 4; m++) {
    const dataUrl = await page.evaluate((mat) => {
      window.studyRender(3, { approach: 'C', seed: 1, time: 0.56, materialStudy: mat, passMode: 2, forceHighMesh: true });
      const src = document.querySelector('#art');
      const c = document.createElement('canvas');
      c.width = 480;
      c.height = 480;
      c.getContext('2d').drawImage(src, 390, 560, 480, 480, 0, 0, 480, 480);
      return c.toDataURL('image/jpeg', 0.90);
    }, m);
    matItems.push({ dataUrl, label: matLabels[m] });
  }
  await composeGrid(matItems, 2, 'experiments/028/crops-4-materials.jpg', 0.85, 1040);

  // 2. Colour, Lighting & Approach B vs C comparison
  const colLightItems = [];
  for (const [opts, label] of [
    [{ approach: 'C', lightAngle: -42, palette: 'full' }, '3D Hero · Light -42° (Full)'],
    [{ approach: 'C', lightAngle: 132, palette: 'full' }, '3D Hero · Light +132° (Full)'],
    [{ approach: 'B', lightAngle: -42, palette: 'full' }, '2.5D Print Alt · Light -42°'],
    [{ approach: 'C', lightAngle: -42, palette: 'mineral' }, '3D · Mineral Palette'],
  ]) {
    const dataUrl = await page.evaluate((o) => {
      window.studyRender(1.0, { seed: 1, time: 0.56, passMode: 2, forceHighMesh: true, ...o });
      return document.querySelector('#art').toDataURL('image/jpeg', 0.90);
    }, opts);
    colLightItems.push({ dataUrl, label });
  }
  await composeGrid(colLightItems, 4, 'experiments/028/colour-lighting-comparison.jpg', 0.84, 1480);

  // 3. Six strong seed variations
  const seedItems = [];
  for (const seed of [1, 2, 3, 5, 7, 8]) {
    const res = await page.evaluate((s) => {
      const st = window.studyRender(1.0, { approach: 'C', seed: s, time: 0.56, passMode: 2, forceHighMesh: true });
      return { dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.90), comp: st.composition };
    }, seed);
    seedItems.push({ dataUrl: res.dataUrl, label: `Seed ${seed} · ${res.comp}` });
  }
  await composeGrid(seedItems, 3, 'experiments/028/seeds-6.jpg', 0.80, 1280);

  // 4. Curated 5 editable presets comparison
  const presetNames = ['abundance', 'liquid', 'crystal', 'sculptural', 'collapse'];
  const presetLabels = ['Full-spectrum abundance', 'Delicate liquid membranes', 'Crystalline intensity', 'Sculptural material', 'Violent gravitational collapse'];
  const presetItems = [];
  for (let i = 0; i < presetNames.length; i++) {
    const dataUrl = await page.evaluate((name) => {
      window.studyApplyPreset(name);
      window.studyRender(1.0, { forceHighMesh: true });
      return document.querySelector('#art').toDataURL('image/jpeg', 0.90);
    }, presetNames[i]);
    presetItems.push({ dataUrl, label: presetLabels[i] });
  }
  await composeGrid(presetItems, 5, 'experiments/028/presets-5.jpg', 0.84, 1560);

  // 5. Parameter sheet (min / default / max for key artistic dials)
  const paramDefs = [
    ['abundance', 'Abundance', 0.6, 1.0, 1.4],
    ['attraction', 'Attraction', 0.65, 1.0, 1.35],
    ['turbulence', 'Turbulence', 0.0, 1.0, 1.5],
    ['diversity', 'Diversity', 0.0, 1.0, 1.5],
    ['richness', 'Richness', 0.3, 1.0, 1.5],
    ['depth', 'Surface depth', 0.0, 1.0, 1.6],
  ];
  const paramItems = [];
  for (const [key, title, mn, df, mx] of paramDefs) {
    for (const [tag, val] of [['min', mn], ['def', df], ['max', mx]]) {
      const dataUrl = await page.evaluate(
        ({ key, val }) => {
          window.studyApplyPreset('abundance');
          window.studyRender(0.7, { [key]: val, forceHighMesh: true });
          return document.querySelector('#art').toDataURL('image/jpeg', 0.88);
        },
        { key, val }
      );
      paramItems.push({ dataUrl, label: `${title} ${tag} (${val})` });
    }
  }
  await composeGrid(paramItems, 6, 'experiments/028/parameter-sheet.jpg', 0.80, 1480);

  // 6. High-quality 24-second motion artwork: 720 frames @ 30fps, 630x891!
  await page.evaluate(() => window.studyApplyPreset('abundance'));
  const totalFrames = 720;
  const mw = 630;
  const mh = 891;
  const contactFrames = [0, 60, 120, 180, 240, 300, 380, 460, 520, 575, 625, 719];
  const contactItems = [];

  const ff = spawn(
    'ffmpeg',
    [
      '-y',
      '-f', 'rawvideo',
      '-pix_fmt', 'rgba',
      '-s', `${mw}x${mh}`,
      '-r', '30',
      '-i', 'pipe:0',
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-crf', '22',
      '-preset', 'medium',
      '-movflags', '+faststart',
      'experiments/028/motion-24s-30fps.mp4',
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );
  let ffErr = '';
  ff.stderr.on('data', (d) => (ffErr += d.toString()));

  const t0 = performance.now();
  for (let i = 0; i < totalFrames; i++) {
    const u = i / (totalFrames - 1);
    const t = narrativeTime(u);
    const frameRes = await page.evaluate(
      ({ t, wantContact, mw, mh }) => {
        const st = window.studyRender(1.5, { approach: 'C', seed: 1, time: t, passMode: 2, forceHighMesh: true });
        const src = document.querySelector('#art');
        if (!window.__motionTmp) {
          window.__motionTmp = document.createElement('canvas');
          window.__motionTmp.width = mw;
          window.__motionTmp.height = mh;
          window.__motionCtx = window.__motionTmp.getContext('2d', { willReadFrequently: true });
        }
        window.__motionCtx.drawImage(src, 0, 0, mw, mh);
        const rgba = window.__motionCtx.getImageData(0, 0, mw, mh).data;
        let bin = '';
        for (let k = 0; k < rgba.length; k += 16384) {
          bin += String.fromCharCode.apply(null, rgba.subarray(k, k + 16384));
        }
        return {
          b64: btoa(bin),
          stage: st.stage,
          dataUrl: wantContact ? window.__motionTmp.toDataURL('image/jpeg', 0.85) : null,
        };
      },
      { t, wantContact: contactFrames.includes(i), mw, mh }
    );
    const buf = Buffer.from(frameRes.b64, 'base64');
    if (!ff.stdin.write(buf)) {
      await new Promise((r) => ff.stdin.once('drain', r));
    }
    if (frameRes.dataUrl) {
      contactItems.push({ dataUrl: frameRes.dataUrl, label: `${(i / 30).toFixed(1)}s · t=${t.toFixed(2)} (${frameRes.stage})` });
    }
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', (code) => (code === 0 ? res() : rej(new Error(ffErr)))));
  const mp4Stat = await stat('experiments/028/motion-24s-30fps.mp4');
  console.log(`motion-24s-30fps.mp4: ${(mp4Stat.size / 1024 / 1024).toFixed(2)} MB (720 frames @ 630x891 in ${((performance.now() - t0) / 1000).toFixed(1)}s)`);

  await composeGrid(contactItems, 4, 'experiments/028/motion-contact.jpg', 0.80, 1440);
} finally {
  await browser.close();
}

// Phase 1 verification for Experiment 062:
// 1. Prove bit-for-bit pixel identity vs 061 for t <= 0.58 (t = 0, 0.30, 0.52, 0.58) across all 4 seeds
// 2. Capture side-by-side 061 vs 062 frames at t = 0.55..1.00 (10 steps) for 150, 194, 156, 216
// 3. Capture native 1:1 edge crops (preview & A2 4961x7016) at t = 0.75 and 0.90 for 156 and 216
// 4. Capture Nothing endings (A: ground, B: lastlight) at t = 1.0 for all 4 seeds + measure ground & void luma

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import http from 'node:http';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { inBrowser } from '../045/browser.mjs';

const ROOT = process.cwd();
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
};

function startStaticServer(rootDir) {
  return new Promise(resolve => {
    const server = http.createServer(async (req, res) => {
      try {
        const cleanUrl = (req.url || '/').split('?')[0];
        let filePath = path.join(rootDir, decodeURIComponent(cleanUrl));
        const info = await stat(filePath).catch(() => null);
        if (info?.isDirectory()) filePath = path.join(filePath, 'index.html');
        const data = await readFile(filePath);
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, origin: `http://127.0.0.1:${port}` });
    });
  });
}

const SEEDS = [150, 194, 156, 216];
const PARITY_TIMES = [0, 0.30, 0.52, 0.58];
const COMPARE_TIMES = [0.55, 0.60, 0.65, 0.70, 0.75, 0.80, 0.85, 0.90, 0.95, 1.00];

await mkdir(path.join(ROOT, 'experiments/062/work/compare'), { recursive: true });
await mkdir(path.join(ROOT, 'experiments/062/work/crops'), { recursive: true });
await mkdir(path.join(ROOT, 'experiments/062/work/nothing'), { recursive: true });
await mkdir(path.join(ROOT, 'experiments/062/evidence'), { recursive: true });

const { server, origin } = await startStaticServer(ROOT);

try {
  await inBrowser(async browser => {
    const p61 = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const p62 = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errs = [];
    p62.on('pageerror', e => errs.push(String(e)));
    p62.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });

    await p61.goto(`${origin}/experiments/061/?nofallbackredirect=1`);
    await p61.waitForFunction(() => Boolean(window.press061 && window.studyState), null, { timeout: 20000 });
    await p62.goto(`${origin}/experiments/062/?nofallbackredirect=1`);
    await p62.waitForFunction(() => Boolean(window.press062 && window.studyState), null, { timeout: 20000 });
    assert.equal(errs.length, 0, `062 boot errors: ${errs.join('; ')}`);

    // Verify genesis rendererVersion fix
    const gen62 = await p62.evaluate(() => window.press062.getGenesis());
    assert.equal(gen62.rendererVersion, '062-consumption-v1', `Expected 062 genesis version, got ${gen62.rendererVersion}`);
    console.log('062 boot OK · genesis.rendererVersion =', gen62.rendererVersion);

    const renderHashAndPng = async (page, seed, time, scale = 0.8, ending = null) => {
      return page.evaluate(({ s, t, sc, end }) => {
        const api = window.press062 || window.press061;
        if (end && api.setEnding) api.setEnding(end);
        api.applyConfig({ ...api.getConfig(), seed: s, time: t, composition: 'auto', harmony: 'auto' });
        api.render({ scale: sc, moving: false });
        const c = document.getElementById('art');
        const gl = api.renderer.gl;
        const w = c.width, h = c.height;
        const buf = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
        // Compute void max & mean luma
        const cx = Math.round(0.5 * w), cy = Math.round((1.0 - 0.56) * h);
        let voidMax = 0;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const i = ((cy + dy) * w + (cx + dx)) * 4;
            voidMax = Math.max(voidMax, buf[i], buf[i + 1], buf[i + 2]);
          }
        }
        let lumaSum = 0;
        for (let i = 0; i < buf.length; i += 4) {
          lumaSum += 0.2126 * buf[i] + 0.7152 * buf[i + 1] + 0.0722 * buf[i + 2];
        }
        const meanLuma = lumaSum / (w * h);
        return {
          png: c.toDataURL('image/png').split(',')[1],
          voidMax,
          meanLuma: Number(meanLuma.toFixed(2)),
          w, h,
        };
      }, { s: seed, t: time, sc: scale, end: ending });
    };

    // 1. Prove exact pixel-hash parity vs 061 for all t <= 0.58
    const parityPre058 = [];
    for (const seed of SEEDS) {
      for (const t of PARITY_TIMES) {
        const a = await renderHashAndPng(p61, seed, t, 1.0);
        const b = await renderHashAndPng(p62, seed, t, 1.0, '062-nothing-ground-v1');
        const ha = createHash('sha256').update(Buffer.from(a.png, 'base64')).digest('hex');
        const hb = createHash('sha256').update(Buffer.from(b.png, 'base64')).digest('hex');
        assert.equal(hb, ha, `Pre-0.58 parity mismatch at seed ${seed} t=${t}!`);
        parityPre058.push({ seed, t, sha256: hb, matched061: true });
      }
    }
    console.log(`Pre-0.58 parity PASSED: ${parityPre058.length}/${parityPre058.length} bit-for-bit matches with 061!`);

    // 2. Capture side-by-side 061 vs 062 consumption frames (t = 0.55..1.00)
    for (const seed of SEEDS) {
      for (const t of COMPARE_TIMES) {
        const tag = t.toFixed(2).replace('.', '_');
        const r61 = await renderHashAndPng(p61, seed, t, 0.7);
        const r62 = await renderHashAndPng(p62, seed, t, 0.7, '062-nothing-ground-v1');
        assert.equal(r62.voidMax, 0, `Void non-black in 062 at seed ${seed} t=${t}`);
        await writeFile(path.join(ROOT, `experiments/062/work/compare/061_seed-${seed}_t-${tag}.png`), Buffer.from(r61.png, 'base64'));
        await writeFile(path.join(ROOT, `experiments/062/work/compare/062_seed-${seed}_t-${tag}.png`), Buffer.from(r62.png, 'base64'));
      }
      console.log(`Captured 061 vs 062 compare frames for Seed ${seed}`);
    }

    // 3. Capture native 1:1 edge crops (preview & A2 4961x7016) at t = 0.75 and 0.90 for 156 and 216
    for (const seed of [156, 216]) {
      for (const t of [0.75, 0.90]) {
        const tag = t.toFixed(2).replace('.', '_');
        // Preview full frame (420x594) + A2 native 1:1 crop (640x640 near upper-left/mid spiral edge)
        const cropRes = await p62.evaluate(({ s, time }) => {
          window.press062.setEnding('062-nothing-ground-v1');
          window.press062.applyConfig({ ...window.press062.getConfig(), seed: s, time, composition: 'auto', harmony: 'auto' });
          const cfg = window.press062.getConfig();
          // Preview 1:1
          window.press062.renderer.renderFrame(cfg, 420, 594, { version: '060-surface-finish-v1', ending: '062-nothing-ground-v1' });
          const c = document.getElementById('art');
          const previewPng = c.toDataURL('image/png').split(',')[1];
          // A2 native 1:1 crop (640x640) positioned on the active torn spiral edge around the void
          const cx = time === 0.75 ? 1750 : 2100;
          const cy = time === 0.75 ? 2950 : 3400;
          window.press062.renderer.renderFrame(cfg, 640, 640, {
            raster: [cx, cy, 4961, 7016],
            version: '060-surface-finish-v1',
            ending: '062-nothing-ground-v1',
          });
          const a2CropPng = c.toDataURL('image/png').split(',')[1];
          return { previewPng, a2CropPng, box: [cx, cy, 640, 640] };
        }, { s: seed, time: t });
        await writeFile(path.join(ROOT, `experiments/062/work/crops/preview_seed-${seed}_t-${tag}.png`), Buffer.from(cropRes.previewPng, 'base64'));
        await writeFile(path.join(ROOT, `experiments/062/work/crops/a2crop_seed-${seed}_t-${tag}.png`), Buffer.from(cropRes.a2CropPng, 'base64'));
      }
      console.log(`Captured preview & A2 1:1 edge crops for Seed ${seed}`);
    }

    // 4. Capture Nothing endings (A and B) at t = 1.0 for all 4 seeds + measure ground & O luma
    const nothingStats = [];
    for (const seed of SEEDS) {
      for (const ending of ['062-nothing-ground-v1', '062-nothing-lastlight-v1']) {
        const res = await p62.evaluate(({ s, end }) => {
          window.press062.setEnding(end);
          window.press062.applyConfig({ ...window.press062.getConfig(), seed: s, time: 1.0, composition: 'auto', harmony: 'auto' });
          window.press062.render({ scale: 1.0, moving: false });
          const c = document.getElementById('art');
          const gl = window.press062.renderer.gl;
          const w = c.width, h = c.height;
          const buf = new Uint8Array(w * h * 4);
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
          const cx = Math.round(0.5 * w), cy = Math.round((1.0 - 0.56) * h);
          let voidSum = 0, voidMax = 0, voidN = 0;
          for (let dy = -8; dy <= 8; dy++) {
            for (let dx = -8; dx <= 8; dx++) {
              const i = ((cy + dy) * w + (cx + dx)) * 4;
              const l = 0.2126 * buf[i] + 0.7152 * buf[i + 1] + 0.0722 * buf[i + 2];
              voidSum += l; voidMax = Math.max(voidMax, buf[i], buf[i + 1], buf[i + 2]); voidN++;
            }
          }
          // Sample outer ground (top-left 60x60 patch)
          let gSum = 0, gN = 0;
          for (let y = h - 80; y < h - 20; y++) {
            for (let x = 20; x < 80; x++) {
              const i = (y * w + x) * 4;
              gSum += 0.2126 * buf[i] + 0.7152 * buf[i + 1] + 0.0722 * buf[i + 2];
              gN++;
            }
          }
          return {
            png: c.toDataURL('image/png').split(',')[1],
            voidLuma: Number((voidSum / voidN).toFixed(2)),
            voidMax,
            groundLuma: Number((gSum / gN).toFixed(2)),
          };
        }, { s: seed, end: ending });
        assert.equal(res.voidMax, 0, `Non-black O in Nothing ${ending} seed ${seed}`);
        const tag = ending.includes('lastlight') ? 'B-lastlight' : 'A-ground';
        await writeFile(path.join(ROOT, `experiments/062/work/nothing/seed-${seed}_${tag}.png`), Buffer.from(res.png, 'base64'));
        nothingStats.push({ seed, ending, voidLuma: res.voidLuma, voidMax: res.voidMax, groundLuma: res.groundLuma });
      }
    }
    console.log('Nothing A/B stills & luma stats captured:', nothingStats.slice(0, 2));

    await writeFile(
      path.join(ROOT, 'experiments/062/evidence/strips-and-nothing.json'),
      JSON.stringify({ parityPre058, nothingStats }, null, 2) + '\n'
    );
  });
} finally {
  server.close();
}

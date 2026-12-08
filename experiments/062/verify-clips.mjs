// Phase 2 verification for Experiment 062:
// 1. Render 10 s (t=0->1), 0.52->1.0 (~6 s), and full-length 36 s (t=0->1) MP4 clips for 150, 194, 156, 216
//    kept compact (< 20 MB total evidence) at 508x720.
// 2. Measure mean-luma curve over time (061 vs 062), dead-black seconds (luma < 8) before Nothing,
//    and surviving-pigment fraction.
// 3. Measure frame-difference stats (median, p95, max jump) across the whole clip and across the t=0.58..0.60 handoff.
// 4. Verify finite inventory (active + waiting + consumed === total, Nothing at t=1) for all 4 seeds.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { inBrowser } from '../045/browser.mjs';
import { setupWorld, stateAt } from '../041/universe.js';
import { timeForProgress } from './motion.js';
import { timeForProgress as timeForProgress061 } from '../061/motion.js';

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

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
}

function stats(arr) {
  const s = [...arr].sort((a, b) => a - b);
  const mean = s.reduce((a, b) => a + b, 0) / s.length;
  return {
    mean: Number(mean.toFixed(3)),
    median: Number(percentile(s, 50).toFixed(3)),
    p95: Number(percentile(s, 95).toFixed(3)),
    max: Number(s[s.length - 1].toFixed(3)),
  };
}

function startFfmpeg(outPath, width, height, fps, crf = 24) {
  const proc = spawn('ffmpeg', [
    '-y',
    '-f', 'rawvideo',
    '-pixel_format', 'rgba',
    '-video_size', `${width}x${height}`,
    '-framerate', String(fps),
    '-i', 'pipe:0',
    '-vf', 'vflip',
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', String(crf),
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    outPath,
  ], { stdio: ['pipe', 'ignore', 'pipe'] });
  let stderr = '';
  proc.stderr.on('data', d => { stderr += d.toString(); });
  return {
    writeFrame(buf) {
      return new Promise(resolve => {
        if (!proc.stdin.write(buf)) proc.stdin.once('drain', resolve);
        else resolve();
      });
    },
    finish() {
      return new Promise((resolve, reject) => {
        proc.stdin.end();
        proc.on('close', code => {
          if (code === 0) resolve();
          else reject(new Error(`ffmpeg exited ${code}: ${stderr.slice(-400)}`));
        });
      });
    },
  };
}

const SEEDS = [150, 194, 156, 216];
const CLIP_W = 508;
const CLIP_H = 720;

// Finite inventory reconciliation across all 4 exhibition seeds
const inventoryChecks = [];
for (const seed of SEEDS) {
  const cfg = {
    seed, time: 0.52, composition: 'auto', harmony: 'auto',
    regionScale: 1.08, dominance: 0.74, richness: 1, density: 0.52,
    diversity: 0.45, markScale: 1, depth: 1, attraction: 1,
    distortion: 1.05, turbulence: 1, destruction: 1, memory: 1,
  };
  const world = setupWorld(cfg);
  const snaps = [0, 0.52, 0.75, 0.9, 0.98, 1].map(t => {
    const st = stateAt(world, t, seed, cfg);
    assert.equal(st.active + st.waiting + st.consumed, st.total, `Inventory mismatch seed ${seed} t=${t}`);
    return { t, active: st.active, waiting: st.waiting, consumed: st.consumed, total: st.total };
  });
  assert.equal(snaps.at(-1).active, 0);
  assert.equal(snaps.at(-1).waiting, 0);
  inventoryChecks.push({ seed, snaps });
}
console.log('Finite inventory & Nothing checks PASSED for all 4 seeds.');

await mkdir(path.join(ROOT, 'experiments/062/evidence/clips'), { recursive: true });
const { server, origin } = await startStaticServer(ROOT);

try {
  await inBrowser(async browser => {
    const p61 = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const p62 = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await p61.goto(`${origin}/experiments/061/?nofallbackredirect=1`);
    await p61.waitForFunction(() => Boolean(window.press061 && window.studyState), null, { timeout: 20000 });
    await p62.goto(`${origin}/experiments/062/?nofallbackredirect=1`);
    await p62.waitForFunction(() => Boolean(window.press062 && window.studyState), null, { timeout: 20000 });

    // 1. Mean-luma curve over 10 s clip timeline (061 vs 062) + dead-black seconds before t=0.98
    const lumaComparison = [];
    const sampleFrames = 100; // 0.1 s resolution across 10 s clip
    for (const seed of SEEDS) {
      await p61.evaluate(s => window.press061.applyConfig({ ...window.press061.getConfig(), seed: s, time: 0.52, composition: 'auto', harmony: 'auto' }), seed);
      await p62.evaluate(s => {
        window.press062.setEnding('062-nothing-ground-v1');
        window.press062.applyConfig({ ...window.press062.getConfig(), seed: s, time: 0.52, composition: 'auto', harmony: 'auto' });
      }, seed);

      const measureSeries = async (page, times) => {
        return page.evaluate(ts => {
          const api = window.press062 || window.press061;
          const gl = api.renderer.gl;
          const cfg = api.getConfig();
          const w = 210, h = 297;
          const buf = new Uint8Array(w * h * 4);
          const out = [];
          for (const t of ts) {
            api.renderer.renderFrame({ ...cfg, time: t }, w, h);
            gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
            let lSum = 0;
            let aboveGround = 0;
            for (let i = 0; i < buf.length; i += 4) {
              const l = 0.2126 * buf[i] + 0.7152 * buf[i + 1] + 0.0722 * buf[i + 2];
              lSum += l;
              if (l > 19.5) aboveGround++;
            }
            out.push({
              t: Number(t.toFixed(4)),
              meanLuma: Number((lSum / (w * h)).toFixed(2)),
              pigmentPct: Number(((aboveGround / (w * h)) * 100).toFixed(2)),
            });
          }
          return out;
        }, times);
      };

      const times061 = Array.from({ length: sampleFrames }, (_, i) => timeForProgress061(i / (sampleFrames - 1)));
      const times062 = Array.from({ length: sampleFrames }, (_, i) => timeForProgress(i / (sampleFrames - 1)));
      const s61 = await measureSeries(p61, times061);
      const s62 = await measureSeries(p62, times062);

      // Count seconds with meanLuma < 8 before t = 0.98 in 10 s clip & 36 s clip
      const dead61 = s61.filter(r => r.t < 0.98 && r.meanLuma < 8).length;
      const dead62 = s62.filter(r => r.t < 0.98 && r.meanLuma < 8).length;
      const keyTs = [0.52, 0.60, 0.70, 0.75, 0.80, 0.85, 0.90, 0.95, 0.98, 1.00];
      const key61 = await measureSeries(p61, keyTs);
      const key62 = await measureSeries(p62, keyTs);

      lumaComparison.push({
        seed,
        deadBlackSec10s_061: Number(((dead61 / sampleFrames) * 10).toFixed(2)),
        deadBlackSec10s_062: Number(((dead62 / sampleFrames) * 10).toFixed(2)),
        deadBlackSec36s_061: Number(((dead61 / sampleFrames) * 36).toFixed(2)),
        deadBlackSec36s_062: Number(((dead62 / sampleFrames) * 36).toFixed(2)),
        keyPoints_061: key61,
        keyPoints_062: key62,
      });
      console.log(`Luma Seed ${seed}: 061 dead-black(10s/36s)=${((dead61 / sampleFrames) * 10).toFixed(2)}s/${((dead61 / sampleFrames) * 36).toFixed(2)}s -> 062=${((dead62 / sampleFrames) * 10).toFixed(2)}s/${((dead62 / sampleFrames) * 36).toFixed(2)}s`);
    }

    // 2. Render clips (10s t=0->1, ~6s t=0.52->1, 36s t=0->1) + measure frame-diff stats on 10s clip
    const renderClip = async (seed, outRel, times, fps, crf, collectStats = false) => {
      const outPath = path.join(ROOT, outRel);
      const ff = startFfmpeg(outPath, CLIP_W, CLIP_H, fps, crf);
      const frameDeltas = [];
      let prevSample = null;
      let maxVoidRgb = 0;

      for (let fi = 0; fi < times.length; fi++) {
        const t = times[fi];
        const res = await p62.evaluate(({ time, w, h, wantStats }) => {
          const cfg = window.press062.getConfig();
          const gl = window.press062.renderer.gl;
          window.press062.renderer.renderFrame({ ...cfg, time }, w, h, {
            version: '060-surface-finish-v1',
            ending: '062-nothing-ground-v1',
          });
          const buf = new Uint8Array(w * h * 4);
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);

          let voidMax = 0;
          let sample = null;
          if (wantStats) {
            const cx = Math.round(0.5 * w), cy = Math.round((1.0 - 0.56) * h);
            for (let dy = -2; dy <= 2; dy++) {
              for (let dx = -2; dx <= 2; dx++) {
                const idx = ((cy + dy) * w + (cx + dx)) * 4;
                voidMax = Math.max(voidMax, buf[idx], buf[idx + 1], buf[idx + 2]);
              }
            }
            // Strided whole-frame sample (every 16th pixel) for fast frame-diff stats
            sample = [];
            for (let i = 0; i < buf.length; i += 64) {
              sample.push(buf[i], buf[i + 1], buf[i + 2]);
            }
          }
          let bin = '';
          const chunk = 0x8000;
          for (let i = 0; i < buf.length; i += chunk) {
            bin += String.fromCharCode.apply(null, buf.subarray(i, i + chunk));
          }
          return { b64: btoa(bin), voidMax, sample };
        }, { time: t, w: CLIP_W, h: CLIP_H, wantStats: collectStats });

        if (collectStats) {
          maxVoidRgb = Math.max(maxVoidRgb, res.voidMax);
          if (prevSample) {
            let sum = 0;
            for (let k = 0; k < res.sample.length; k++) sum += Math.abs(res.sample[k] - prevSample[k]);
            frameDeltas.push(sum / res.sample.length);
          }
          prevSample = res.sample;
        }
        await ff.writeFrame(Buffer.from(res.b64, 'base64'));
      }
      await ff.finish();
      const st = await stat(outPath);
      return {
        file: outRel,
        sizeKB: Math.round(st.size / 1024),
        frames: times.length,
        fps,
        maxVoidRgb,
        frameDeltaRgb: collectStats ? stats(frameDeltas) : null,
      };
    };

    const clipsReport = [];
    const times10s = Array.from({ length: 300 }, (_, i) => timeForProgress(i / 299));
    // Find u where timeForProgress(u) >= 0.52 for the 0.52->1.0 clip
    let u052 = 0;
    while (u052 < 1 && timeForProgress(u052) < 0.52) u052 += 0.001;
    const times052 = Array.from({ length: 180 }, (_, i) => timeForProgress(u052 + (1 - u052) * (i / 179)));
    const times36s = Array.from({ length: 720 }, (_, i) => timeForProgress(i / 719)); // 36s @ 20fps

    for (const seed of SEEDS) {
      await p62.evaluate(s => {
        window.press062.setEnding('062-nothing-ground-v1');
        window.press062.applyConfig({ ...window.press062.getConfig(), seed: s, time: 0.52, composition: 'auto', harmony: 'auto' });
      }, seed);

      // Measure handoff continuity around t=0.58..0.60
      const handoff = await p62.evaluate(() => {
        const gl = window.press062.renderer.gl;
        const cfg = window.press062.getConfig();
        const w = 420, h = 594;
        const readAt = t => {
          window.press062.renderer.renderFrame({ ...cfg, time: t }, w, h);
          const b = new Uint8Array(w * h * 4);
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b);
          return b;
        };
        const delta = (a, b) => {
          let s = 0;
          for (let i = 0; i < a.length; i += 4) s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
          return Number((s / (w * h * 3)).toFixed(4));
        };
        const f57 = readAt(0.57), f58 = readAt(0.58), f59 = readAt(0.59), f60 = readAt(0.60);
        return { d_57_58: delta(f57, f58), d_58_59: delta(f58, f59), d_59_60: delta(f59, f60) };
      });

      const c10 = await renderClip(seed, `experiments/062/evidence/clips/062-10s-seed-${seed}.mp4`, times10s, 30, 24, true);
      const c052 = await renderClip(seed, `experiments/062/evidence/clips/062-052to1-seed-${seed}.mp4`, times052, 30, 24, false);
      const c36 = await renderClip(seed, `experiments/062/evidence/clips/062-36s-seed-${seed}.mp4`, times36s, 20, 26, false);

      assert.equal(c10.maxVoidRgb, 0);
      clipsReport.push({ seed, handoff058: handoff, clip10s: c10, clip052to1: c052, clip36s: c36 });
      console.log(`Seed ${seed} clips: 10s=${c10.sizeKB}KB (delta med=${c10.frameDeltaRgb.median} p95=${c10.frameDeltaRgb.p95} max=${c10.frameDeltaRgb.max}) · 0.52->1=${c052.sizeKB}KB · 36s=${c36.sizeKB}KB · handoff58=${handoff.d_57_58}/${handoff.d_58_59}/${handoff.d_59_60}`);
    }

    await writeFile(
      path.join(ROOT, 'experiments/062/evidence/clips-and-luma.json'),
      JSON.stringify({ inventoryChecks, lumaComparison, clipsReport }, null, 2) + '\n'
    );
    console.log('ALL 12 CLIPS, LUMA CURVES, AND INVENTORY CHECKS COMPLETE!');
  });
} finally {
  server.close();
}

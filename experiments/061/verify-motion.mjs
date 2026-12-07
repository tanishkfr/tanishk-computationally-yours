// Phase 2 verification for Experiment 061:
// 1. Render 10 s, 1080 px tall (764x1080, 30 fps, 300 frames) MP4 motion clips for seeds 150, 194, 156, 216
//    using the eased pacing curve from motion.js.
// 2. Measure temporal coherence (static paper diff, filament-zone frame-to-frame delta, and 0.52 boundary continuity).
// 3. Measure preview frame-time performance (median & p95 ms) on hardware GPU and SwiftShader software GPU.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { inBrowser } from '../045/browser.mjs';
import { timeForProgress } from './motion.js';

const ROOT = process.cwd();
const playwrightModule = process.env.O_PLAYWRIGHT_MODULE ??
  'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
const { chromium } = await import(playwrightModule);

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
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
}

function stats(arr) {
  const s = [...arr].sort((a, b) => a - b);
  const mean = s.reduce((a, b) => a + b, 0) / s.length;
  return {
    count: s.length,
    mean: Number(mean.toFixed(3)),
    median: Number(percentile(s, 50).toFixed(3)),
    p95: Number(percentile(s, 95).toFixed(3)),
    max: Number(s[s.length - 1].toFixed(3)),
  };
}

function startFfmpeg(outPath, width, height, fps = 30) {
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
    '-crf', '22',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    outPath,
  ], { stdio: ['pipe', 'ignore', 'pipe'] });
  let stderr = '';
  proc.stderr.on('data', d => { stderr += d.toString(); });
  return {
    writeFrame(buf) {
      return new Promise((resolve, reject) => {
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
const CLIP_W = 764;
const CLIP_H = 1080;
const FRAMES = 300; // 10 s at 30 fps
const TIMES = Array.from({ length: FRAMES }, (_, i) => Number(timeForProgress(i / (FRAMES - 1)).toFixed(5)));

await mkdir(path.join(ROOT, 'experiments/061/evidence'), { recursive: true });
const { server, origin } = await startStaticServer(ROOT);

try {
  const clipMetrics = [];
  let gpuPerf = null;

  await inBrowser(async browser => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(`${origin}/experiments/061/?nofallbackredirect=1`);
    await page.waitForFunction(() => Boolean(window.press061 && window.studyState), null, { timeout: 20000 });

    const gpuName = await page.evaluate(() => window.studyState.gpuRenderer);

    // 1. Performance benchmark on hardware GPU (60 moving frames + 15 paused full frames)
    const hwTimings = await page.evaluate(async () => {
      window.press061.applyConfig({ ...window.press061.getConfig(), seed: 150, time: 0.25, composition: 'auto', harmony: 'auto' });
      const movingMs = [];
      const pausedMs = [];
      const gl = window.press061.renderer.gl;
      for (let i = 0; i < 60; i++) {
        const t = 0.1 + (i / 60) * 0.85;
        const t0 = performance.now();
        window.press061.render({ overrides: { time: t }, moving: true });
        gl.finish(); // Measure true GPU completion time for honest reporting
        movingMs.push(performance.now() - t0);
      }
      for (let i = 0; i < 15; i++) {
        const t = 0.1 + (i / 15) * 0.85;
        const t0 = performance.now();
        window.press061.render({ overrides: { time: t }, moving: false });
        gl.finish();
        pausedMs.push(performance.now() - t0);
      }
      return {
        movingRes: [Math.round(420 * 0.75), Math.round(594 * 0.75)],
        pausedRes: [420, 594],
        movingMs,
        pausedMs,
      };
    });
    gpuPerf = {
      gpu: gpuName,
      movingResolution: hwTimings.movingRes,
      movingFrameMs: stats(hwTimings.movingMs),
      movingMedianFps: Number((1000 / stats(hwTimings.movingMs).median).toFixed(1)),
      pausedResolution: hwTimings.pausedRes,
      pausedFrameMs: stats(hwTimings.pausedMs),
    };
    console.log(`HW GPU perf (${gpuName}): moving median=${gpuPerf.movingFrameMs.median} ms (p95=${gpuPerf.movingFrameMs.p95} ms, ~${gpuPerf.movingMedianFps} fps) · paused median=${gpuPerf.pausedFrameMs.median} ms`);

    // 2. Render 4 motion clips (764x1080, 300 frames) + compute temporal coherence metrics
    for (const seed of SEEDS) {
      const outPath = path.join(ROOT, `experiments/061/evidence/motion-seed-${seed}.mp4`);
      const ff = startFfmpeg(outPath, CLIP_W, CLIP_H, 30);

      // Compute filament-zone mask indices and static-paper check inside browser for speed
      await page.evaluate(s => {
        window.press061.applyConfig({ ...window.press061.getConfig(), seed: s, time: 0.52, composition: 'auto', harmony: 'auto' });
      }, seed);

      const filamentDeltas = [];
      let prevFil = null;
      let maxVoidRgb = 0;

      // Also check continuity across t = 0.519 -> 0.520 -> 0.521
      const seamJump = await page.evaluate(() => {
        const gl = window.press061.renderer.gl;
        const cfg = window.press061.getConfig();
        const w = 420, h = 594;
        const readAt = t => {
          window.press061.renderer.renderFrame({ ...cfg, time: t }, w, h);
          const buf = new Uint8Array(w * h * 4);
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
          return buf;
        };
        const a = readAt(0.519);
        const b = readAt(0.520);
        const c = readAt(0.521);
        let dAB = 0, dBC = 0;
        for (let i = 0; i < a.length; i += 4) {
          dAB += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
          dBC += Math.abs(b[i] - c[i]) + Math.abs(b[i + 1] - c[i + 1]) + Math.abs(b[i + 2] - c[i + 2]);
        }
        const n = w * h * 3;
        // Static paper check at t=0.999 vs t=1.000
        const p1 = readAt(0.999);
        const p2 = readAt(1.000);
        let paperDiff = 0;
        for (let i = 0; i < p1.length; i += 4) {
          paperDiff += Math.abs(p1[i] - p2[i]) + Math.abs(p1[i + 1] - p2[i + 1]) + Math.abs(p1[i + 2] - p2[i + 2]);
        }
        return {
          meanDelta_0519_0520: Number((dAB / n).toFixed(4)),
          meanDelta_0520_0521: Number((dBC / n).toFixed(4)),
          staticPaperMeanDelta_0999_1000: Number((paperDiff / n).toFixed(4)),
        };
      });

      // Stream 300 frames at 764x1080 into ffmpeg
      for (let fi = 0; fi < FRAMES; fi++) {
        const t = TIMES[fi];
        const frameData = await page.evaluate(({ time, w, h }) => {
          const cfg = window.press061.getConfig();
          const gl = window.press061.renderer.gl;
          window.press061.renderer.renderFrame({ ...cfg, time }, w, h);
          const buf = new Uint8Array(w * h * 4);
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);

          // Sample void centre (5x5) and filament annulus (1.1r..2.8r, strided)
          const cx = Math.round(0.5 * w);
          const cy = Math.round((1.0 - 0.56) * h);
          let voidMax = 0;
          for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
              const idx = ((cy + dy) * w + (cx + dx)) * 4;
              voidMax = Math.max(voidMax, buf[idx], buf[idx + 1], buf[idx + 2]);
            }
          }
          // Filament zone sample (128 points around 1.8r ring)
          const rPx = (22.4 * 1.8 / 420) * w;
          const fil = [];
          for (let k = 0; k < 128; k++) {
            const ang = (k / 128) * Math.PI * 2;
            const fx = Math.round(cx + Math.cos(ang) * rPx * 1.06);
            const fy = Math.round(cy + Math.sin(ang) * rPx / 1.06);
            const idx = (fy * w + fx) * 4;
            fil.push(buf[idx], buf[idx + 1], buf[idx + 2]);
          }
          // Fast base64 encode in chunks
          let bin = '';
          const chunk = 0x8000;
          for (let i = 0; i < buf.length; i += chunk) {
            bin += String.fromCharCode.apply(null, buf.subarray(i, i + chunk));
          }
          return { b64: btoa(bin), voidMax, fil };
        }, { time: t, w: CLIP_W, h: CLIP_H });

        maxVoidRgb = Math.max(maxVoidRgb, frameData.voidMax);
        if (prevFil) {
          let sum = 0;
          for (let k = 0; k < frameData.fil.length; k++) sum += Math.abs(frameData.fil[k] - prevFil[k]);
          filamentDeltas.push(sum / frameData.fil.length);
        }
        prevFil = frameData.fil;
        await ff.writeFrame(Buffer.from(frameData.b64, 'base64'));
      }

      await ff.finish();
      const clipStat = await stat(outPath);
      const filStats = stats(filamentDeltas);
      assert.equal(maxVoidRgb, 0, `Void purity broken in motion clip for seed ${seed}`);
      clipMetrics.push({
        seed,
        file: `experiments/061/evidence/motion-seed-${seed}.mp4`,
        sizeKB: Math.round(clipStat.size / 1024),
        resolution: [CLIP_W, CLIP_H],
        frames: FRAMES,
        fps: 30,
        maxVoidRgb,
        boundary052: seamJump,
        filamentZoneFrameDeltaRgb: filStats,
      });
      console.log(`Clip saved: motion-seed-${seed}.mp4 (${Math.round(clipStat.size / 1024)} KB) · filDelta median=${filStats.median} p95=${filStats.p95} · 0.52-boundary=${seamJump.meanDelta_0519_0520}/${seamJump.meanDelta_0520_0521} · staticPaper=${seamJump.staticPaperMeanDelta_0999_1000}`);
    }
  });

  // 3. Software GPU (SwiftShader) performance profile
  let swPerf = null;
  const swBrowser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const page = await swBrowser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(`${origin}/experiments/061/?nofallbackredirect=1`);
    await page.waitForFunction(() => Boolean(window.press061 && window.studyState), null, { timeout: 30000 });
    const swRes = await page.evaluate(() => {
      const gl = window.press061.renderer.gl;
      const movingMs = [];
      const pausedMs = [];
      for (let i = 0; i < 20; i++) {
        const t = 0.15 + (i / 20) * 0.75;
        const t0 = performance.now();
        window.press061.render({ overrides: { time: t }, moving: true });
        gl.finish();
        movingMs.push(performance.now() - t0);
      }
      for (let i = 0; i < 5; i++) {
        const t = 0.2 + (i / 5) * 0.6;
        const t0 = performance.now();
        window.press061.render({ overrides: { time: t }, moving: false });
        gl.finish();
        pausedMs.push(performance.now() - t0);
      }
      return {
        gpu: window.studyState.gpuRenderer,
        isSoftwareGpu: window.studyState.isSoftwareGpu,
        movingMs,
        pausedMs,
      };
    });
    swPerf = {
      gpu: swRes.gpu,
      isSoftwareGpu: swRes.isSoftwareGpu,
      movingResolution: [Math.round(420 * 0.55), Math.round(594 * 0.55)],
      movingFrameMs: stats(swRes.movingMs),
      movingMedianFps: Number((1000 / stats(swRes.movingMs).median).toFixed(1)),
      pausedResolution: [420, 594],
      pausedFrameMs: stats(swRes.pausedMs),
    };
    console.log(`SW GPU perf (${swPerf.gpu}): moving median=${swPerf.movingFrameMs.median} ms (p95=${swPerf.movingFrameMs.p95} ms, ~${swPerf.movingMedianFps} fps) · paused median=${swPerf.pausedFrameMs.median} ms`);
  } finally {
    await swBrowser.close();
  }

  await writeFile(
    path.join(ROOT, 'experiments/061/evidence/motion-and-perf.json'),
    JSON.stringify({ gpuPerf, swPerf, clipMetrics }, null, 2) + '\n'
  );
  console.log('ALL MOTION CLIPS, COHERENCE METRICS, AND PERFORMANCE BENCHMARKS COMPLETE!');
} finally {
  server.close();
}

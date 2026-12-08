import http from 'node:http';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { inBrowser } from '../045/browser.mjs';

const ROOT = process.cwd();
const MIME = { '.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json' };
const server = http.createServer(async (req, res) => {
  try {
    let p = path.join(ROOT, decodeURIComponent((req.url || '/').split('?')[0]));
    if ((await stat(p).catch(() => null))?.isDirectory()) p = path.join(p, 'index.html');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
    res.end(await readFile(p));
  } catch { res.writeHead(404); res.end('404'); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;

await mkdir(path.join(ROOT, 'experiments/063/work'), { recursive: true });
await mkdir(path.join(ROOT, 'experiments/063/evidence'), { recursive: true });

const baseCfg = seed => ({
  seed, time: 0.52, composition: 'auto', harmony: 'auto',
  regionScale: 1.08, dominance: 0.74, richness: 1, density: 0.52,
  diversity: 0.45, markScale: 1, depth: 1, attraction: 1,
  distortion: 1.05, turbulence: 1, destruction: 1, memory: 1,
});

try {
  await inBrowser(async browser => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.on('console', m => { if (m.type() === 'error') console.error('[console]', m.text()); });
    page.on('pageerror', e => console.error('[pageerror]', e));
    await page.goto(`${origin}/experiments/063/study.html`);
    await page.waitForFunction(() => Boolean(window.study063), null, { timeout: 20000 });

    const capture = (which, cfg, w, h, raster = [0, 0, w, h]) => page.evaluate(({ wh, c, width, height, rast }) => {
      const r = wh === '62' ? window.study063.r62 : window.study063.r63;
      const cv = wh === '62' ? window.study063.c62 : window.study063.c63;
      r.renderFrame(c, width, height, { raster: rast, version: '060-surface-finish-v1', ending: '062-nothing-ground-v1', checkError: true });
      return cv.toDataURL('image/png').split(',')[1];
    }, { wh: which, c: cfg, width: w, height: h, rast: raster });

    for (const seed of [150, 194, 156, 216]) {
      const cfg = baseCfg(seed);
      // Whole sheet 630x891
      for (const wh of ['62', '63']) {
        const b64 = await capture(wh, cfg, 630, 891);
        await writeFile(path.join(ROOT, `experiments/063/work/whole_${wh}_seed-${seed}.png`), Buffer.from(b64, 'base64'));
        // Void 1:1 crop at A2 scale (900x900 centred at 0.5*4961, 0.56*7016)
        const vx = Math.round(0.5 * 4961 - 450);
        const vy = Math.round(0.56 * 7016 - 450);
        const vb64 = await capture(wh, cfg, 640, 640, [vx + 130, vy + 130, 4961, 7016]);
        await writeFile(path.join(ROOT, `experiments/063/work/void_${wh}_seed-${seed}.png`), Buffer.from(vb64, 'base64'));
      }
      console.log(`Captured 062 vs 063 whole & void crop for Seed ${seed}`);
    }

    // Seed 156 upper-right indigo Pigment(Marble) 1:1 crop at A2 scale
    for (const wh of ['62', '63']) {
      const b64 = await capture(wh, baseCfg(156), 640, 640, [3100, 1100, 4961, 7016]);
      await writeFile(path.join(ROOT, `experiments/063/work/marble156_${wh}.png`), Buffer.from(b64, 'base64'));
      // Seed 156 upper-left/mid-left yellow-gold + ultramarine + pink-magenta clash crop (half-A2 scale)
      const sb64 = await capture(wh, baseCfg(156), 640, 820, [260, 820, 2480, 3508]);
      await writeFile(path.join(ROOT, `experiments/063/work/seam156_${wh}.png`), Buffer.from(sb64, 'base64'));
    }

    // 062 vs 063 motion strip for 156 and 216 across t = 0, 0.52, 0.75, 0.90, 1.00
    for (const wh of ['62', '63']) {
      for (const seed of [156, 216]) {
        for (const t of [0, 0.52, 0.75, 0.90, 1.00]) {
          const tag = t.toFixed(2).replace('.', '_');
          const b64 = await capture(wh, { ...baseCfg(seed), time: t }, 336, 475);
          await writeFile(path.join(ROOT, `experiments/063/work/motion${wh}_seed-${seed}_t-${tag}.png`), Buffer.from(b64, 'base64'));
        }
      }
    }
    console.log('All 063 comparison frames captured!');
  });
} finally {
  server.close();
}

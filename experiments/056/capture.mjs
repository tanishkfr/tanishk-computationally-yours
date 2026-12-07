import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { inBrowser } from '../045/browser.mjs';
import { canonical, sha256 } from '../041/genesis.js';
import { CENTRE, OPENING } from '../052/field.js';

const root = 'experiments/056';
const archive = 'experiments/055/evidence/final';
const read = async file => JSON.parse(await readFile(file, 'utf8'));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const origin = process.env.O_056_URL ?? 'http://127.0.0.1:8056';
const offsets = [[0, 0], [-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]];
const a2 = [4961, 7016];
const portrait = [756, 1069];
const stage = process.argv[2];
assert.ok(['baseline', 'studies', 'sweep', 'followup', 'replay', 'proof', 'darker', 'proof-darker'].includes(stage), 'Use baseline, studies, sweep, followup, replay, proof, darker or proof-darker.');
const output = `${root}/work/${stage}`;
const manifest = await read(`${archive}/print-exports.json`);
const masters = await Promise.all(manifest.masters.map(async master => ({
  ...master, source: await read(`${archive}/${master.record}`),
})));

function region(label, size, width = size[0], height = size[1], fx = 0.5, fy = 0.5) {
  return { label, size, width, height, x: Math.round(fx * size[0] - width / 2),
    y: Math.round(fy * size[1] - height / 2) };
}

await inBrowser(async browser => {
  const page = await browser.newPage();
  page.on('pageerror', error => console.error(error.message));
  const response = await page.goto(`${origin}/experiments/${stage === 'baseline' ? '053' : '056'}/`);
  assert.ok(response.ok());
  await page.waitForFunction(() => window.render053 || window.renderStudy056, null, { timeout: 12000 });

  async function capture(row, version, part, points = offsets) {
    const dir = `${output}/${row.slug}/${version}/${part.label}`;
    await mkdir(dir, { recursive: true });
    const frames = [];
    let layout;
    for (const [index, offset] of points.entries()) {
      const raster = [part.x + offset[0], part.y + offset[1], ...part.size];
      const result = await page.evaluate(({ config, version, size, raster }) => (
        window.render053 ? window.render053('053', config, ...size, raster, '053-round3-v1')
          : window.renderStudy056(config, size, raster, version)
      ), { config: row.source.config, version, size: [part.width, part.height], raster });
      assert.deepEqual(result.layout.centre, CENTRE);
      if (layout) assert.deepEqual(result.layout, layout);
      layout = result.layout;
      const bytes = Buffer.from(result.png, 'base64');
      const file = `${dir}/${index}.png`;
      await writeFile(file, bytes);
      frames.push({ file, offset, sha256: digest(bytes) });
    }
    return { ...part, layout, frames };
  }

  const rows = [];
  if (stage === 'baseline') {
    for (const row of masters) {
      const [cx, cy] = [Math.floor(a2[0] * 0.5), Math.round(a2[1] * 0.56)];
      const horizon = await capture(row, manifest.rendererVersion,
        { ...region('horizon', a2, 512, 512), x: cx - 256, y: cy - 256 });
      assert.deepEqual(horizon.layout.opening, OPENING);
      const [x, y, width, height] = row.tileReplays[0].box;
      const tile = await capture(row, manifest.rendererVersion, { label: 'tile', size: a2, x, y, width, height });
      rows.push({ slug: row.slug, title: row.title, source: row.source, horizon, tile,
        expectedHorizon: row.horizonPixelSha256, expectedTile: row.tileReplays[0] });
      console.log(`055 replay captured · ${row.title} · ${horizon.layout.gpu}`);
    }
  } else if (stage === 'proof' || stage === 'proof-darker') {
    const darker = stage === 'proof-darker';
    const version = darker ? '056-radius-pigment-darker-v1' : '056-radius-pigment-v1';
    const source = darker ? 'darker' : 'followup';
    const matched = await read(`${root}/work/${source}/captures.json`);
    for (const row of masters.filter(row => ['seed-122', 'seed-172'].includes(row.slug))) {
      const reference = matched.rows.find(item => item.slug === row.slug).treatments
        .find(item => item.record.rendererVersion === version);
      const tiles = [];
      const checks = [];
      for (const [x, y, width, height] of row.tileReplays.map(tile => tile.box)) {
        tiles.push(await capture(row, version, { label: `tile-${x}-${y}`, x, y, width, height, size: a2 }));
        if (x) {
          checks.push(await capture(row, version, { label: `join-x-${x}-${y}`, x: x - 48,
            y: y + Math.floor(height / 2) - 48, width: 96, height: 96, size: a2 }));
        }
        if (y) {
          checks.push(await capture(row, version, { label: `join-y-${x}-${y}`, y: y - 48,
            x: x + Math.floor(width / 2) - 48, width: 96, height: 96, size: a2 }));
        }
      }
      const horizon = reference.patches.find(patch => patch.label === 'horizon');
      assert.deepEqual(horizon.layout.opening, [17.94, 1.06]);
      checks.push(await capture(row, version, horizon));
      rows.push({ slug: row.slug, title: row.title, record: reference.record, tiles, checks });
      console.log(`Proof · ${row.title} · ${tiles.length} tiles and ${checks.length} patches`);
    }
  } else {
    const prior = 'experiments/053/evidence';
    const sweep = await read(`${prior}/round-3/sweep.json`);
    const comparison = await read(`${prior}/round-3/shortlist.json`);
    const roundTwo = await read('experiments/053/evidence/round-2/renders.json');
    const cases = new Map(masters.map(row => [row.slug, row]));
    for (const row of [...comparison.rows, ...sweep.rows, ...roundTwo.rows]) {
      const cell = row.cells.find(cell => cell.study === 'C');
      if (cell && !cases.has(row.slug)) {
        cases.set(row.slug, { slug: row.slug, title: row.title, source: cell.record });
      }
    }
    const slugs = stage === 'sweep' ? sweep.rows.map(row => row.slug) : [
      'teal-fault', 'seed-122', 'seed-159', 'seed-172', 'seed-150', 'seed-178',
      'vermilion-plume', 'orange-descent',
    ];
    const requested = process.argv.slice(3);
    const matched = [
      '055-a2-v1', '056-radius15-v1', '056-radius30-v1', '056-material-v1', '056-composition-v1',
    ];
    const stageVersions = {
      followup: ['055-a2-v1', '056-radius15-v1', '056-radius-pigment-v1'],
      darker: ['056-radius-pigment-v1', '056-radius-pigment-darker-v1'],
    };
    const versions = requested.length ? requested : stageVersions[stage] ?? matched;
    const stageSlugs = {
      replay: ['teal-fault'],
      darker: ['seed-122', 'seed-159', 'seed-172'],
    };
    const selectedSlugs = stageSlugs[stage] ?? slugs;
    for (const slug of selectedSlugs) {
      const row = cases.get(slug);
      assert.ok(row, `Missing archived record for ${slug}`);
      assert.equal(row.source.config.time, 0.52);
      const treatments = [];
      for (const version of versions) {
        const recordKey = { rendererVersion: version, originId: row.source.genesis.originId, config: row.source.config };
        const artworkId = version === row.source.rendererVersion ? row.source.artworkId : await sha256(canonical(recordKey));
        const record = { artworkId, rendererVersion: version, config: row.source.config,
          genesis: row.source.genesis, source: { rendererVersion: row.source.rendererVersion, artworkId: row.source.artworkId } };
        const whole = await capture(row, version, region('whole', stage === 'sweep' ? [252, 356] : portrait));
        const patches = stage === 'sweep' ? [whole] : [
          whole, await capture(row, version, region('horizon', a2, 640, 640, 0.5, 0.56)),
          await capture(row, version, region('middle', a2, 384, 384, 0.60, 0.65)),
        ];
        treatments.push({ record, patches });
      }
      rows.push({ slug, title: row.title, treatments });
      console.log(`${stage} · ${rows.length}/${selectedSlugs.length} · ${row.title}`);
    }
  }
  await writeFile(`${output}/captures.json`, JSON.stringify({ chromium: browser.version(), rows }, null, 2) + '\n');
});

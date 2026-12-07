import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { inBrowser } from '../045/browser.mjs';
import { canonical, sha256 } from '../041/genesis.js';
import { CENTRE } from '../052/field.js';

const root = 'experiments/058';
const archive055 = 'experiments/055/evidence/final';
const archive056 = 'experiments/056/evidence';
const archive057 = 'experiments/057/evidence';
const read = async file => JSON.parse(await readFile(file, 'utf8'));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const origin = process.env.O_058_URL ?? 'http://127.0.0.1:8058';
const offsets = [[0, 0], [-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]];
const a2 = [4961, 7016];
const portrait = [756, 1069];

const stage = process.argv[2];
assert.ok(
  ['baseline', 'studies', 'warm-aa', 'sweep', 'proof', 'replay'].includes(stage),
  'Use baseline, studies, warm-aa, sweep, proof or replay.'
);

const output = `${root}/work/${stage}`;
const manifest055 = await read(`${archive055}/print-exports.json`);
const masters = await Promise.all(manifest055.masters.map(async master => ({
  ...master, source: await read(`${archive055}/${master.record}`),
})));

const prior = 'experiments/053/evidence';
const sweep053 = await read(`${prior}/round-3/sweep.json`);
const shortlist053 = await read(`${prior}/round-3/shortlist.json`);
const roundTwo053 = await read(`${prior}/round-2/renders.json`);

const cases = new Map(masters.map(row => [row.slug, row]));
for (const row of [...shortlist053.rows, ...sweep053.rows, ...roundTwo053.rows]) {
  const cell = row.cells.find(cell => cell.study === 'C');
  if (cell && !cases.has(row.slug)) {
    cases.set(row.slug, { slug: row.slug, title: row.title, source: cell.record });
  }
}

const tileBoxes = masters[0].tileReplays.map(t => t.box);

function region(label, size, width = size[0], height = size[1], fx = 0.5, fy = 0.5) {
  return {
    label, size, width, height,
    x: Math.round(fx * size[0] - width / 2),
    y: Math.round(fy * size[1] - height / 2),
  };
}

async function makeRecord(row, version) {
  const recordKey = {
    rendererVersion: version,
    originId: row.source.genesis.originId,
    config: row.source.config,
  };
  const artworkId = version === row.source.rendererVersion
    ? row.source.artworkId
    : await sha256(canonical(recordKey));
  return {
    artworkId,
    rendererVersion: version,
    config: row.source.config,
    genesis: row.source.genesis,
    source: { rendererVersion: row.source.rendererVersion, artworkId: row.source.artworkId },
  };
}

await inBrowser(async browser => {
  const page = await browser.newPage();
  page.on('pageerror', error => console.error('PAGEERROR:', error.message));
  const response = await page.goto(`${origin}/experiments/058/`);
  assert.ok(response.ok(), `Failed to load ${origin}/experiments/058/`);
  await page.waitForFunction(() => typeof window.render058 === 'function', null, { timeout: 12000 });

  async function capture(row, version, part, points = offsets) {
    const dir = `${output}/${row.slug}/${version}/${part.label}`;
    await mkdir(dir, { recursive: true });
    const frames = [];
    let layout;
    for (const [index, offset] of points.entries()) {
      const raster = [part.x + offset[0], part.y + offset[1], ...part.size];
      const result = await page.evaluate(
        ({ config, version, size, raster }) => window.render058(config, size, raster, version),
        { config: row.source.config, version, size: [part.width, part.height], raster }
      );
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
    const proofManifest057 = await read(`${archive057}/proofs/manifest.json`);
    const darkerManifest056 = await read(`${archive056}/proofs/darker/manifest.json`);

    const targets = [
      { slug: 'seed-156', version: '057-exhibition-v1', manifest: proofManifest057 },
      { slug: 'seed-172', version: '057-exhibition-v1', manifest: proofManifest057 },
      { slug: 'seed-159', version: '057-exhibition-v1', manifest: proofManifest057 },
      { slug: 'seed-122', version: '057-exhibition-v1', manifest: proofManifest057 },
      { slug: 'seed-122', version: '056-radius-pigment-darker-v1', manifest: darkerManifest056 },
    ];

    for (const { slug, version, manifest } of targets) {
      const row = cases.get(slug);
      assert.ok(row, `Missing ${slug}`);
      const record = await makeRecord(row, version);
      const patches = [
        await capture(row, version, region('whole', portrait)),
        await capture(row, version, region('horizon', a2, 640, 640, 0.5, 0.56)),
        await capture(row, version, region('middle', a2, 384, 384, 0.60, 0.65)),
      ];
      const archivedProof = manifest.proofs.find(p => p.config.seed === row.source.config.seed);
      assert.ok(archivedProof, `Missing archived proof for ${slug} ${version}`);
      const [x, y, width, height] = archivedProof.tiles[0].box;
      const tile = await capture(row, version, { label: 'tile-0-0', size: a2, x, y, width, height });
      rows.push({
        slug,
        title: row.title,
        record,
        patches,
        tile,
        expectedProofTile: archivedProof.tiles[0],
        expectedProofHorizon: archivedProof.independentPatches.find(p => p.label === 'horizon'),
      });
      console.log(`baseline · ${row.title} (${version}) · ${patches[0].layout.gpu}`);
    }
  } else if (stage === 'studies') {
    const args = Object.fromEntries(
      process.argv.slice(3).map(a => a.replace(/^--/, '').split('='))
    );
    const slugs = (args.slugs ?? 'seed-156,seed-172,seed-159,seed-122').split(',');
    const versions = (args.versions ?? '057-exhibition-v1').split(',');
    for (const slug of slugs) {
      const row = cases.get(slug);
      assert.ok(row, `Missing ${slug}`);
      const treatments = [];
      for (const version of versions) {
        const record = await makeRecord(row, version);
        const patches = [
          await capture(row, version, region('whole', portrait)),
          await capture(row, version, region('horizon', a2, 640, 640, 0.5, 0.56)),
          await capture(row, version, region('middle', a2, 384, 384, 0.60, 0.65)),
        ];
        treatments.push({ record, patches });
      }
      rows.push({ slug, title: row.title, treatments });
      console.log(`studies · ${rows.length}/${slugs.length} · ${row.title}`);
    }
  } else if (stage === 'warm-aa') {
    const versions = ['057-exhibition-v1', '058-warm-aa-v1'];
    const targets = [
      { slug: 'seed-141', crops: [
        region('horizon', a2, 640, 640, 0.5, 0.56),
        region('upper-warm', a2, 512, 512, 0.44, 0.36),
        region('lip-orange', a2, 512, 512, 0.42, 0.54),
      ] },
      { slug: 'seed-159', crops: [
        region('horizon', a2, 640, 640, 0.5, 0.56),
        region('lower-red', a2, 512, 512, 0.56, 0.62),
        region('middle', a2, 512, 512, 0.60, 0.65),
      ] },
      { slug: 'seed-156', crops: [
        region('horizon', a2, 640, 640, 0.5, 0.56),
        region('upper-indigo', a2, 512, 512, 0.72, 0.34),
      ] },
    ];
    for (const { slug, crops } of targets) {
      const row = cases.get(slug);
      const treatments = [];
      for (const version of versions) {
        const record = await makeRecord(row, version);
        const patches = [];
        for (const crop of crops) {
          patches.push(await capture(row, version, crop));
        }
        treatments.push({ record, patches });
      }
      rows.push({ slug, title: row.title, treatments });
      console.log(`warm-aa · ${row.title}`);
    }
  } else if (stage === 'sweep') {
    const versions = process.argv.slice(3);
    assert.ok(versions.length > 0, 'Pass renderer version(s) for sweep');
    for (const srow of sweep053.rows) {
      const row = cases.get(srow.slug);
      const treatments = [];
      for (const version of versions) {
        const record = await makeRecord(row, version);
        const whole = await capture(row, version, region('whole', [252, 356]));
        treatments.push({ record, patches: [whole] });
      }
      rows.push({ slug: srow.slug, title: row.title, treatments });
      if (rows.length % 10 === 0 || rows.length === sweep053.rows.length) {
        console.log(`sweep · ${rows.length}/${sweep053.rows.length} · ${row.title}`);
      }
    }
  } else if (stage === 'proof') {
    const pairs = process.argv.slice(3).map(spec => spec.split(':'));
    assert.ok(pairs.length > 0, 'Pass slug:version pairs for proof');
    for (const [slug, version] of pairs) {
      const row = cases.get(slug);
      assert.ok(row, `Missing ${slug}`);
      const record = await makeRecord(row, version);
      const tiles = [];
      const checks = [];
      for (const [x, y, width, height] of tileBoxes) {
        tiles.push(await capture(row, version, { label: `tile-${x}-${y}`, x, y, width, height, size: a2 }));
        if (x) {
          checks.push(await capture(row, version, {
            label: `join-x-${x}-${y}`,
            x: x - 48, y: y + Math.floor(height / 2) - 48,
            width: 96, height: 96, size: a2,
          }));
        }
        if (y) {
          checks.push(await capture(row, version, {
            label: `join-y-${x}-${y}`,
            x: x + Math.floor(width / 2) - 48, y: y - 48,
            width: 96, height: 96, size: a2,
          }));
        }
      }
      const horizon = region('horizon', a2, 640, 640, 0.5, 0.56);
      checks.push(await capture(row, version, horizon));
      rows.push({ slug, title: row.title, record, tiles, checks });
      console.log(`proof · ${row.title} (${version}) · ${tiles.length} tiles · ${checks.length} checks`);
    }
  } else if (stage === 'replay') {
    const pairs = process.argv.slice(3).map(spec => spec.split(':'));
    assert.ok(pairs.length > 0, 'Pass slug:version pairs for replay');
    for (const [slug, version] of pairs) {
      const row = cases.get(slug);
      const record = await makeRecord(row, version);
      const patches = [
        await capture(row, version, region('whole', portrait)),
        await capture(row, version, region('horizon', a2, 640, 640, 0.5, 0.56)),
        await capture(row, version, region('middle', a2, 384, 384, 0.60, 0.65)),
      ];
      rows.push({ slug, title: row.title, record, patches });
      console.log(`replay · ${row.title} (${version})`);
    }
  }

  await mkdir(output, { recursive: true });
  await writeFile(`${output}/captures.json`, JSON.stringify({ chromium: browser.version(), rows }, null, 2) + '\n');
});

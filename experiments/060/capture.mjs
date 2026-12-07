import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { inBrowser } from '../045/browser.mjs';
import { canonical, manualGenesis, sha256 } from '../041/genesis.js';
import { CENTRE } from '../052/field.js';

const root = 'experiments/060';
const archive055 = 'experiments/055/evidence/final';
const archive059 = 'experiments/059/evidence';
const read = async file => JSON.parse(await readFile(file, 'utf8'));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const origin = process.env.O_060_URL ?? 'http://127.0.0.1:8060';
const offsets = [[0, 0], [-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]];
const a2 = [4961, 7016];
const portrait = [756, 1069];

const stage = process.argv[2];
assert.ok(
  ['baseline', 'studies', 'defects', 'sweep', 'proof', 'replay'].includes(stage),
  'Use baseline, studies, defects, sweep, proof or replay.'
);

const args = Object.fromEntries(
  process.argv.slice(3).filter(a => a.startsWith('--')).map(a => a.replace(/^--/, '').split('='))
);
const positional = process.argv.slice(3).filter(a => !a.startsWith('--'));
const stageDir = (stage === 'studies' || stage === 'defects') && args.tag ? `${stage}-${args.tag}` : stage;
const output = `${root}/work/${stageDir}`;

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

const templateConfig = { ...cases.get('seed-156').source.config };

async function getCase(slug) {
  if (cases.has(slug)) return cases.get(slug);
  const match = /^seed-(\d+)$/.exec(slug);
  assert.ok(match, `Unknown slug: ${slug}`);
  const seed = Number(match[1]);
  const baseCfg = { ...templateConfig, seed };
  delete baseCfg.study;
  const genesis = await manualGenesis(baseCfg);
  const config = { ...baseCfg, study: 'C' };
  const artworkId = await sha256(canonical({
    rendererVersion: '059-pull-v1',
    originId: genesis.originId,
    config,
  }));
  const row = {
    slug,
    title: `Seed ${seed}`,
    source: {
      artworkId,
      rendererVersion: '059-pull-v1',
      config,
      genesis,
    },
  };
  cases.set(slug, row);
  return row;
}

const tileBoxes = masters[0].tileReplays.map(t => t.box);

function region(label, size, width = size[0], height = size[1], fx = 0.5, fy = 0.5) {
  return {
    label, size, width, height,
    x: Math.round(fx * size[0] - width / 2),
    y: Math.round(fy * size[1] - height / 2),
  };
}

function boxRegion(label, x, y, width, height, size = a2) {
  return { label, size, width, height, x, y };
}

// Per-seed primary 1:1 defect crop boxes (A2 native pixels)
const DEFECT_BOXES = {
  'seed-156': [
    boxRegion('d1_olive', 2350, 4150, 600, 600),
    boxRegion('d3_outer', 1000, 1200, 500, 500),
  ],
  'seed-216': [
    boxRegion('d1_olive', 2200, 4150, 600, 600),
    boxRegion('d3_outer', 1500, 1200, 500, 500),
    boxRegion('d5_slab', 1700, 4500, 500, 500),
  ],
  'seed-150': [
    boxRegion('d2_mesh', 2600, 3200, 600, 600),
    boxRegion('d3_outer', 1500, 1200, 500, 500),
    boxRegion('d4_gloss', 1700, 4500, 500, 500),
  ],
  'seed-172': [
    boxRegion('d2_mesh', 2650, 3700, 500, 500),
    boxRegion('d3_outer', 1500, 1200, 500, 500),
  ],
  'seed-194': [
    boxRegion('d2_mesh', 2350, 4150, 600, 600),
    boxRegion('d3_outer', 1500, 1200, 500, 500),
  ],
  'seed-159': [
    boxRegion('d1_olive', 2350, 4150, 600, 600),
    boxRegion('d3_outer', 1500, 1200, 500, 500),
  ],
};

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
  const response = await page.goto(`${origin}/experiments/060/`);
  assert.ok(response.ok(), `Failed to load ${origin}/experiments/060/`);
  await page.waitForFunction(() => typeof window.render060 === 'function', null, { timeout: 12000 });

  async function capture(row, version, part, points = offsets) {
    const dir = `${output}/${row.slug}/${version}/${part.label}`;
    await mkdir(dir, { recursive: true });
    const frames = [];
    let layout;
    for (const [index, offset] of points.entries()) {
      const raster = [part.x + offset[0], part.y + offset[1], ...part.size];
      const result = await page.evaluate(
        ({ config, version, size, raster }) => window.render060(config, size, raster, version),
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
    const proofManifest059 = await read(`${archive059}/proofs/manifest.json`);
    const combined059 = await read(`${archive059}/combined6-records.json`);
    const slugs = ['seed-156', 'seed-216', 'seed-150', 'seed-194'];
    const version = '059-pull-v1';

    for (const slug of slugs) {
      const row = await getCase(slug);
      const record = await makeRecord(row, version);
      const patches = [
        await capture(row, version, region('whole', portrait)),
        await capture(row, version, region('horizon', a2, 640, 640, 0.5, 0.56)),
        await capture(row, version, region('lip', a2, 384, 384, 0.585, 0.555)),
        await capture(row, version, region('middle', a2, 384, 384, 0.60, 0.65)),
      ];
      const archivedProof = proofManifest059.proofs.find(
        p => p.config.seed === row.source.config.seed && p.rendererVersion === version
      );
      const archivedCombined = combined059.records.find(
        r => r.slug === slug && r.rendererVersion === version
      );
      assert.ok(archivedProof, `Missing archived 059 proof for ${slug}`);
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
        expectedCombined: archivedCombined ? archivedCombined.patches : null,
      });
      console.log(`baseline · ${row.title} (${version}) · ${patches[0].layout.gpu}`);
    }
  } else if (stage === 'studies') {
    const slugs = (args.slugs ?? 'seed-156,seed-216,seed-150,seed-194,seed-159,seed-172').split(',');
    const versions = (args.versions ?? '059-pull-v1').split(',');
    const withDefects = args.defects !== '0';
    for (const slug of slugs) {
      const row = await getCase(slug);
      const treatments = [];
      for (const version of versions) {
        const record = await makeRecord(row, version);
        const patches = [
          await capture(row, version, region('whole', portrait)),
          await capture(row, version, region('horizon', a2, 640, 640, 0.5, 0.56)),
        ];
        if (withDefects && DEFECT_BOXES[slug]) {
          for (const box of DEFECT_BOXES[slug]) {
            patches.push(await capture(row, version, box));
          }
        }
        treatments.push({ record, patches });
      }
      rows.push({ slug, title: row.title, treatments });
      console.log(`studies · ${rows.length}/${slugs.length} · ${row.title}`);
    }
  } else if (stage === 'defects') {
    // Fast targeted defect-only capture for rapid visual iteration
    const versions = (args.versions ?? '059-pull-v1').split(',');
    const targets = (args.targets ?? 'seed-156:d1_olive,seed-216:d1_olive,seed-216:d5_slab,seed-150:d2_mesh,seed-150:d4_gloss,seed-172:d2_mesh,seed-216:d3_outer,seed-156:d3_outer,seed-150:d3_outer,seed-194:d3_outer').split(',');
    for (const spec of targets) {
      const [slug, boxLabel] = spec.split(':');
      const row = await getCase(slug);
      const box = DEFECT_BOXES[slug]?.find(b => b.label === boxLabel);
      assert.ok(box, `Unknown defect box ${spec}`);
      const treatments = [];
      for (const version of versions) {
        const record = await makeRecord(row, version);
        const patch = await capture(row, version, box);
        treatments.push({ record, patches: [patch] });
      }
      rows.push({ slug, title: `${row.title} · ${boxLabel}`, boxLabel, treatments });
    }
    console.log(`defects · captured ${rows.length} target crops across ${versions.length} versions`);
  } else if (stage === 'sweep') {
    const versions = positional.length ? positional : ['059-pull-v1', '060-surface-finish-v1'];
    for (const srow of sweep053.rows) {
      const row = await getCase(srow.slug);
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
    const pairs = positional.map(spec => spec.split(':'));
    assert.ok(pairs.length > 0, 'Pass slug:version pairs for proof');
    for (const [slug, version] of pairs) {
      const row = await getCase(slug);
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
    const pairs = positional.map(spec => spec.split(':'));
    assert.ok(pairs.length > 0, 'Pass slug:version pairs for replay');
    for (const [slug, version] of pairs) {
      const row = await getCase(slug);
      const record = await makeRecord(row, version);
      const patches = [
        await capture(row, version, region('whole', portrait)),
        await capture(row, version, region('horizon', a2, 640, 640, 0.5, 0.56)),
      ];
      rows.push({ slug, title: row.title, record, patches });
      console.log(`replay · ${row.title} (${version})`);
    }
  }

  await mkdir(output, { recursive: true });
  await writeFile(`${output}/captures.json`, JSON.stringify({ chromium: browser.version(), rows }, null, 2) + '\n');
});

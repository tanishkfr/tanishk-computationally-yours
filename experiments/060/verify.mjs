import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { setupWorld, stateAt } from '../041/universe.js';

const root = 'experiments/060';
const read = async file => JSON.parse(await readFile(file, 'utf8'));

const [proofManifest, sweepRecords, replayCaptures, combinedCaptures] = await Promise.all([
  read(`${root}/evidence/proofs/manifest.json`),
  read(`${root}/evidence/surface-sweep-records.json`),
  read(`${root}/work/replay/captures.json`),
  read(`${root}/work/studies-combined6/captures.json`),
]);

// 1. Determinism replay check: separate Chromium session must match exact frame hashes
const replayChecks = [];
for (const row of replayCaptures.rows) {
  const version = row.record.rendererVersion;
  const priorRow = combinedCaptures.rows.find(r => r.slug === row.slug);
  assert.ok(priorRow, `Missing combined6 row for ${row.slug}`);
  const prior = priorRow.treatments.find(t => t.record.rendererVersion === version);
  assert.ok(prior, `Missing combined6 treatment ${version} for ${row.slug}`);
  assert.deepEqual(row.record, prior.record);
  for (const [i, patch] of row.patches.entries()) {
    assert.deepEqual(patch.layout, prior.patches[i].layout);
    assert.deepEqual(
      patch.frames.map(f => f.sha256),
      prior.patches[i].frames.map(f => f.sha256)
    );
  }
  replayChecks.push({
    slug: row.slug,
    rendererVersion: version,
    samplesMatched: row.patches.length * row.patches[0].frames.length,
  });
}

// 2. Finite inventory & final Nothing state reconciliation across all sweep (121-180) + proofs
const seen = new Map();
for (const rec of [...proofManifest.proofs, ...sweepRecords.records]) {
  if (!seen.has(rec.slug)) seen.set(rec.slug, rec);
}
const inventoryChecks = [];
for (const [slug, rec] of seen) {
  const world = setupWorld(rec.config);
  const snapshots = [0.52, 0.65, 0.8, 0.9, 0.96, 1].map(time => {
    const { active, waiting, consumed, total } = stateAt(world, time, rec.config.seed, rec.config);
    assert.equal(active + waiting + consumed, total, `Inventory mismatch at t=${time} for ${slug}`);
    return { time, active, waiting, consumed, total };
  });
  assert.equal(snapshots.at(-1).active, 0, `Active matter at t=1 for ${slug}`);
  assert.equal(snapshots.at(-1).waiting, 0, `Waiting matter at t=1 for ${slug}`);
  inventoryChecks.push({ slug, snapshots });
}

// 3. Proof manifest structural invariants
assert.equal(proofManifest.proofs.length, 6);
assert.equal(proofManifest.strips.length, 6);
assert.equal(proofManifest.pairedStripSheets.length, 2);
for (const p of proofManifest.proofs) {
  assert.deepEqual(p.size, [4961, 7016]);
  assert.equal(p.mode, 'RGB');
  assert.equal(p.ppi, 300);
  assert.deepEqual(p.opening, [22.4, 1.06]);
  assert.equal(p.completeTileCoverage, true);
  assert.equal(p.tiles.length, 15);
  assert.equal(p.independentPatches.length, 23);
}
for (const s of proofManifest.strips) {
  assert.deepEqual(s.size, [1800, 1200]);
  assert.equal(s.mode, 'RGB');
  assert.equal(s.ppi, 300);
}

const summary = {
  chromium: proofManifest.chromium,
  independentReplay: replayChecks,
  inventoryCheckedWorks: inventoryChecks.length,
  a2ProofsVerified: proofManifest.proofs.length,
  horizonStripsVerified: proofManifest.strips.length,
  pairedStripSheetsVerified: proofManifest.pairedStripSheets.length,
};
await writeFile(`${root}/evidence/verification.json`, JSON.stringify(summary, null, 2) + '\n');
console.log(
  `Verified: ${replayChecks.length} independent session replays · ${inventoryChecks.length} inventory/Nothing checks · ${proofManifest.proofs.length} A2 proofs · ${proofManifest.strips.length} horizon strips · ${proofManifest.pairedStripSheets.length} paired strip sheets.`
);

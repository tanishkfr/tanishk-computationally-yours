import { mkdir, writeFile } from 'node:fs/promises';
import { strengths, studies } from './gravity.js';
import { genesis, hash, imageAt, root, settings, withBrowser } from './browser.mjs';

const phase = process.argv[2] ?? 'pilot';
const levels = Object.keys(strengths);
const variants = Object.keys(studies).flatMap(study => levels.map(level => `${study}-${level}`));
const records = [];
const work = `${root}/work/${phase}`;
await mkdir(work, { recursive: true });
const evidence = `${root}/evidence`;

const showcase = [
  { preset: 'collection-A', variant: 'D-expressive', crop: [1720, 3630, 1024, 1024], proof: true },
  { preset: 'diagonal-1', variant: 'B-expressive', crop: [2190, 3640, 1024, 1024], proof: true },
  { preset: 'currents-23', variant: 'D-expressive', crop: [2080, 3510, 1024, 1024], proof: true },
  { preset: 'strata-14', variant: 'E-extreme', crop: [2080, 3490, 1024, 1024], proof: false },
];

function configFor(preset) {
  return settings.presets.find(item => item.name === `hero-${preset}`).config;
}

await withBrowser(async (page, errors) => {
  async function capture(name, config, variant = '041', options = {}, destination = work, type = 'image/png') {
    const bytes = await imageAt(page, { config, variant, ...options }, type);
    const file = `${destination}/${name}-${variant}.${type === 'image/png' ? 'png' : 'jpg'}`;
    await writeFile(file, bytes);
    records.push({ name, variant, time: config.time, config, file, sha256: hash(bytes), ...options });
  }
  if (phase === 'pilot' || phase === 'explore') {
    const presets = phase === 'pilot'
      ? settings.presets.filter(({ name }) => /collection-A|diagonal-1|currents-23/.test(name))
      : settings.presets;
    for (const preset of presets) {
      for (const variant of ['041', ...(phase === 'pilot' ? variants.filter(name => name.startsWith('A-')) : variants)]) {
        await capture(preset.name, preset.config, variant, { width: 840, height: 1188 });
      }
    }
  } else if (phase === 'review') {
    const comparison = ['041', 'A-expressive', 'B-expressive', 'C-restrained', 'D-expressive', 'E-extreme'];
    const cases = [
      ...settings.presets,
      ...Array.from({ length: 12 }, (_, i) => ({ name: `auto-${String(i + 1).padStart(2, '0')}`,
        config: { ...settings.baseCfg, seed: i + 1, composition: 'auto', harmony: 'auto' } })),
      ...genesis.map(origin => ({ name: `${origin.mode.toLowerCase()}-${origin.seed}`, config: origin.config })),
    ];
    for (const { name, config } of cases) {
      for (const variant of comparison) await capture(name, config, variant, { width: 630, height: 891 });
    }
    for (const { preset, variant, proof } of showcase.filter(item => item.proof)) {
      for (const [index, time] of settings.moments.entries()) {
        for (const mode of ['041', variant]) {
          await capture(`narrative-${preset}-${index + 1}`, { ...configFor(preset), time }, mode);
        }
      }
    }
  } else if (phase === 'proof') {
    for (const folder of ['native', 'artwork']) await mkdir(`${evidence}/${folder}`, { recursive: true });
    for (const { preset, variant, crop, proof } of showcase) {
      const config = configFor(preset);
      for (const mode of ['041', variant]) {
        await capture(preset, config, mode, { width: 4961, height: 7016, crop }, `${evidence}/native`);
        await capture(preset, config, mode, { width: 4961, height: 7016, tileSize: 1024 },
          `${evidence}/artwork`, 'image/jpeg');
        if (proof) await capture(preset, config, mode, { width: 2480, height: 3508, tileSize: 1024 });
        console.log(`Captured ${preset} / ${mode}`);
      }
    }
  } else {
    throw new Error(`Unknown capture phase ${phase}`);
  }
  const gpu = await page.evaluate(() => window.study44.gpu);
  const manifest = phase === 'pilot' ? work : evidence;
  await writeFile(`${manifest}/${phase}-capture.json`, JSON.stringify({ gpu, records, genesis: phase === 'review' ? genesis : undefined, errors }, null, 2));
  console.log(`${phase}: ${records.length} captures on ${gpu}`);
});

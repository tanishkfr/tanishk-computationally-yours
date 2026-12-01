# Experiment 034 — O: Chromatic Materiality (Round 17)

**Direction:** Build directly on 033's approved colour harmony, oblique gravitational perspective, and visual restraint while upgrading material differentiation, procedural colour generation, compositional silhouette diversity, full-bleed corner coverage, and Print V pigment preservation.

## What Changed from 033

1. **Differentiated Matte Materiality (`shaders.js`)**
   - **Crystalline (`0`)**: Larger, irregular matte mineral cleavage planes with crisp tonal facet steps and occasional fine fractures (030 lineage; zero stained-glass outlines or metallic sheen).
   - **Flowing Contours (`1`)**: Longer, more legible directional engraved lines aligned with gravitational inflow (`flowDir`), with variable spacing and subtle light/dark tonal bands.
   - **Elongated Granular (`2`)**: 029-inspired directional stippling stretched `3.4×` along gravitational flow, applied selectively in strain/compression zones and along high-strain material boundaries.
   - **Organic Cellular (`3`)**: Larger irregular cellular formations with distinct membranes and restrained peak nuclei that expand cleanly during Consumption.
   - **Organic Pigment (`4`)**: Preserves 033's calm matte washes as essential visual breathing space.

2. **Expressive Procedural Harmony Generator (`universe.js`)**
   - Preserves all four 033 curated harmonies (`vermilion-cobalt`, `emerald-ultramarine`, `solar-violet`, `spectral-balanced`) and adds a dedicated `full-spectrum` option.
   - Replaces `HARMONIES[(seed - 1) % 4]` in `harmony: 'auto'` with `generateProceduralHarmony(seed)` across five perceptually guarded archetypes (Warm Split, Cool Split, Triadic Mineral, Chromatic Dyad, Full-Spectrum Arc) that avoid muddy olive/brown dead zones and calibrate lightness/saturation per hue family.

3. **Compositional Diversity & Full-Bleed Perimeter Coverage (`universe.js`)**
   - Distinct spatial partitioning per gesture (`asymmetric`, `diagonal`, `streams` / intersecting currents, `strata`, `cellular` / nested formations) verifiable in monochrome (`sheet-b-monochrome-12.jpg`).
   - Added 4 outer-quadrant inventory territories aligned with the spatial colour partition, eliminating unintended dark corner slivers across all 12 verified seeds (`cornerDarkFailures: 0`) through inventory rules rather than a static background.

4. **Luminous Print V Destruction (`shaders.js`)**
   - Replaced wide muddy partial-alpha fading during Consumption with crisp material-specific fracture/erosion survival (`smoothstep(0.24, 0.56, combinedSurvive)`) and subtle chroma preservation on surviving shards, ribbons, and pigment islands against clean dark depletion voids.

## Review Assets

- `comparison-033-034.jpg` — Controlled 033 vs 034 comparison across Seeds 4, 11, and 9.
- `refined-heroes-4-11-9.jpg` (`hero-seed-4.jpg`, `hero-seed-11.jpg`, `hero-seed-9.jpg`) — Refined primary hero candidates.
- Independent one-variable-at-a-time parameter tests: `param-density.jpg`, `param-diversity.jpg`, `param-regionScale.jpg`, `param-dominance.jpg`.
- `material-closeups.jpg` — 3× native-resolution close-ups isolating the 5 core materials.
- Three generative variation sheets: `sheet-a-seed-only-12.jpg`, `sheet-b-auto-universe-12.jpg` (+ `sheet-b-monochrome-12.jpg`), `sheet-c-harmony-only.jpg`.
- `destruction-comparison.jpg` — 033 Print V vs 034 Print V (`t = 0.78, 0.81, 0.84`).
- `narrative-6.jpg` — Six-moment narrative preview (I–VI) for refined Seed 4.
- `gallery-mockup-6-prints.jpg` — Complete six-print A2 exhibition wall mockup.
- Physical print proofs (`proofs/`): `A4-hero-seed-4.png` (2480 × 3508, 300 PPI) and `A4-native-A2-crops-seed-4.png` (1:1 A2 4961 × 7016 detail crops on A4).
- `settings.json` — Exact reproducible parameters and narrative ledgers.

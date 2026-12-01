# Experiment 032 — O: The Final Composition

Round 15 exhibition curation and physical print preparation study on branch `o/visual-development`, built directly on checkpoint `e77e8cd` (experiment 031).

## Artistic refinements over 031

1. **Oblique gravitational perspective**: Upgraded the funnel geometry and camera projection so the artwork no longer reads as a flat painting with a pasted black circle. A tilted oblique viewing angle, steeper C¹-smooth funnel descent, asymmetric foreshortening, perspective-scaled marks (larger in foreground, finer plunging down the throat), and a slightly elliptical recessed opening communicate immense depth while remaining completely matte and two-dimensional in surface character.
2. **Selective polarized-mineral spectral colour**: Added delicate birefringence spectral bands across crystalline cleavage planes, irregular angular mineral inclusions, complementary tint transitions along engraved paths and cellular membranes, and responsive print-scale texture density (`0.50` to `1.12`).
3. **Multi-scale hyperspeed incoming streams (Print III)**: Replaced averaged ribbons with independent major textured currents, curving hairline filaments, and granular light darts cutting through generous dark negative space, all governed by the exact same finite-universe birth schedule.
4. **Material-specific visible destruction (Print V)**: Softened and redistributed post-peak absorption (`radiusScale`/`mappedRadius`) so `t = 0.78–0.84` exhibits 25–65% genuine mass consumption and a visibly expanded horizon (`45–70 mm`), paired with material-specific breakup (fracturing crystalline shards, elongating contour trajectories, concentrating granular streams, rupturing cellular membranes, flaking marbled pigment islands, and skeletal dendritic veins).
5. **Print-safe opening void & preserved spectral memory halo**: Lifted the `Existence` (`t = 0.00`) hairline void rim slightly for matte paper legibility without adding decoration, and verified that `Nothing` (`t = 1.00`) reflects each universe's exact consumed pigment history.

## Three curated 6-print exhibition collections

| Collection | Universe | Recommended Role | Sheet & Gallery Mockup |
| --- | --- | --- | --- |
| **A (Recommended)** | Seed 4 · `Asymmetric Plunge` (`depth 1.00`, `density 0.76`, `abundance 1.08`, `distortion 1.05`) | Strongest overall gallery arc: monumental crimson-gold cascade plunging into an oblique abyss, crisp multi-scale Print III, dramatic violet-teal-gold shattering Print V | [6-print sheet](collection-A-seed4.jpg) · [Gallery mockup](gallery-mockup-A.jpg) · [Hero](hero-seed-4.jpg) |
| **B** | Seed 9 · `Chromatic Vortex` (`depth 1.02`, `density 0.76`, `abundance 1.05`, `distortion 1.05`) | Most rotational, fluid colour sweep; lush emerald/magenta/tangerine spiral vortex and radiant Print III filaments | [6-print sheet](collection-B-seed9.jpg) · [Gallery mockup](gallery-mockup-B.jpg) · [Hero](hero-seed-9.jpg) |
| **C** | Seed 5 · `Mineral Strata` (`depth 1.02`, `density 0.76`, `abundance 1.05`, `distortion 1.05`) | Boldest diagonal strata contrast (deep ultramarine/crimson above marbled ochre/olive) and architectural Print III | [6-print sheet](collection-C-seed5.jpg) · [Gallery mockup](gallery-mockup-C.jpg) · [Hero](hero-seed-5.jpg) |

## Review comparisons & motion study

- [comparison-031-032.jpg](comparison-031-032.jpg) — Direct 031 vs 032 side-by-side for Seeds 4, 9, and 5.
- [perspective-comparison.jpg](perspective-comparison.jpg) — Controlled oblique perspective strengths (`depth 0.65 / 0.95 / 1.15 / 1.35`).
- [density-crops.jpg](density-crops.jpg) — Print-scale 3× detail crops across intermediate densities (`0.50 / 0.72 / 0.92 / 1.12`).
- [incoming-streams.jpg](incoming-streams.jpg) — Refined multi-scale hyperspeed Print III candidates across Seeds 4, 9, and 5.
- [destruction-alternatives.jpg](destruction-alternatives.jpg) — Progressive Print V alternatives (`t = 0.76 / 0.80 / 0.83 / 0.86`, `16.7% → 86.3%` consumed).
- [curated-seeds.jpg](curated-seeds.jpg) — Controlled composition variations for Seeds 4, 9, and 5.
- [crops-4-details.jpg](crops-4-details.jpg) — Four 1:1 native A2 (`4961 × 7016`) detail crops of recommended Seed 4.
- [motion-study.mp4](motion-study.mp4) & [motion-contact.jpg](motion-contact.jpg) — 8-second, 30 fps continuous motion study of Seed 4 (`9.12 MB`).
- [settings.json](settings.json) — Exact reproducible parameters, narrative ledgers, and hardware WebGL2 metrics.

## Physical print proofs (A4 · 300 PPI · 2480 × 3508 px)

Clean artwork files prepared for physical inkjet proofing before committing to six A2 prints (no physical print claim is made until proofs are inspected on paper):

- [proofs/A4-hero-seed-4.png](proofs/A4-hero-seed-4.png) — Clean borderless A4 hero proof (Collection A, Seed 4).
- [proofs/A4-hero-seed-9.png](proofs/A4-hero-seed-9.png) — Clean borderless A4 hero proof (Collection B, Seed 9).
- [proofs/A4-hero-seed-5.png](proofs/A4-hero-seed-5.png) — Clean borderless A4 hero proof (Collection C, Seed 5).
- [proofs/A4-native-A2-crops-seed-4.png](proofs/A4-native-A2-crops-seed-4.png) — Four 1:1 native A2 (`4961 × 7016`) detail crops on an A4 proof sheet.
- [proofs/A4-dark-halo-proof-seed-4.png](proofs/A4-dark-halo-proof-seed-4.png) — Dark-value & spectral-halo proof (`Existence`, `Nothing`, 1:1 A2 halo & void crops, plus 10-step dark-value discrimination wedge).
- Native A2 collection exporter (run once the final collection is selected): `node experiments/032/export-a2-collection.mjs A` (or `B` / `C`).

## Verification

- `node experiments/032/verify.mjs` — Repeatability, deterministic seeking, slider-order invariance, 408 finite-inventory states across 8 seeds, universe-specific spectral memory rings, sustained GPU FPS, 0 console/runtime errors.
- `node tests/simulation.test.mjs` — Core Press simulation suite (5/5 passing).

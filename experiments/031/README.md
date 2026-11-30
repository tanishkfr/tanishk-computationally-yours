# Experiment 031 — O: Controlled Complexity

Round 14 experimental study on branch `o/visual-development`.

## Artistic objective

Find the balanced middle ground between experiment 029 (too uniformly dense) and experiment 030 (over-simplified flat vector planes, stained-glass Voronoi outlines, simplified cellular discs, and a slightly jagged 3× horizon silhouette). Retain matte 2D colour-as-material procedural artwork on an oblique 3D perspective composition with zero metallic/glossy CGI lighting.

## Key structural refinements

1. **Internal pigment life in quiet regions**: Replaced 030's flat vector fills with `organicPigmentBase` — multi-octave warped colour variation, fine incomplete fissures, contrasting mineral inclusions, delicate contour bands, and localized paper/pigment grain so calm areas remain tactile at both room distance and 3× close-up.
2. **Incomplete mineral fractures (no stained-glass outlines)**: Replaced continuous thick black Voronoi cell walls with discontinuous, variable-width mineral cleavage fissures, contrasting mineral vein fills, and internal micro-striations.
3. **Organic nested cellular fluid**: Replaced 030's circular vector discs with heavily domain-warped 3-scale fluid cells containing thin irregular membranes, contrasting micro-nuclei, and interstitial marbling.
4. **Refined hyperspeed incoming streams**: Multi-scale asymmetric curving streams at `t = 0.14–0.28` with varied widths, irregular angular arrivals, and full mineral/pigment texture carried inside each ribbon.
5. **Razor-clean horizon silhouette**: Upgraded the oblique funnel mesh from `180×256` to `280×400` and replaced the sharp vertex Z kink at `r <= uHorizon` with a C¹-smooth `funnelDepthSmooth` transition, eliminating all 3× crop jaggedness.

## Review assets

- [comparison-029-030-031.jpg](comparison-029-030-031.jpg) — Direct side-by-side of 029 (dense), 030 (simplified), and 031 (controlled complexity).
- [density-comparison.jpg](density-comparison.jpg) — Controlled structural texture density at `0.35`, `0.70` (default), and `1.15`.
- [refinement-passes.jpg](refinement-passes.jpg) — Three iterative passes (Pass 1 raw base → Pass 2 structural balance → Pass 3 final Controlled Complexity).
- [crops-4-details.jpg](crops-4-details.jpg) — Four native-resolution 3× detail crops (horizon rim, mineral fractures, nested cellular fluid, marbled/dendritic veins).
- [hero-candidates.jpg](hero-candidates.jpg) — Six distinct hero candidates across seeds 1, 2, 4, 5, 7, and 9 (`hero-seed-1.jpg`, `hero-seed-2.jpg`, `hero-seed-4.jpg`).
- [incoming-streams.jpg](incoming-streams.jpg) — Refined asymmetric hyperspeed incoming streams (`t = 0.14, 0.20, 0.28`).
- [narrative-6.jpg](narrative-6.jpg) — Six-moment narrative arc (`Existence → Desire → Attraction → Everything → Consumption → Nothing`).
- [motion-study.mp4](motion-study.mp4) & [motion-contact.jpg](motion-contact.jpg) — 8-second 30 fps motion study (`630×890`, 7.63 MB).
- [settings.json](settings.json) — Exact reproducible defaults, narrative ledger values, and GPU timing.

## Interactive preview & verification

- Open `experiments/031/index.html` through a local HTTP server (`python -m http.server 8000`).
- Verification: `node experiments/031/verify.mjs` (repeatability, deterministic seeking, slider-order invariance across 8 seeds / 408 states, ~221 fps on RTX 4060 Laptop GPU, 0 errors).
- Core tests: `node tests/simulation.test.mjs` (5/5 passing).

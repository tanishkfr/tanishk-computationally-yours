# Experiment 027 — Sculpting the Universe

## Summary
Experiment 027 investigates whether genuine procedural surface geometry, macro-distinct material structures, physically inspired directional lighting, and hardware-accelerated WebGL2 rendering produce a substantial artistic leap over 025 and 026.

- **Renderer**: WebGL2 (GLSL ES 3.00) with cached deterministic `1536 × 1536` 3×RGBA16F source-space material maps (`geo`, `col`, `mat`) separated from time-dependent gravitational flow, funnel projection, and lighting.
- **Controlled approaches** (all sharing identical seed, finite inventory, colonies, and source-space material maps):
  - **Approach A**: Enhanced 025 (2D flat projection, high-chroma marbling, reduced uniform grit).
  - **Approach B**: Genuine 2.5D Surface Relief (unified funnel + material height field, finite-difference normals, 12-step ray-marched self-shadowing, 6-tap height-field AO, thin-film iridescence, chromatic shadows).
  - **Approach C (Selected Hero)**: Procedural 3D Displaced Mesh (`440 × 620` vertex grid) plunging into an asymmetric 3D gravitational funnel with perspective camera, hardware depth occlusion (foreground ridges and crystal slabs overlapping deeper strata), and per-pixel relief lighting.

## Key Review Assets
- [Selected Hero (Seed 1, Approach C)](hero-seed-1.jpg)
- [Controlled A / B / C Comparison](comparison-approaches-abc.jpg)
- [Refinement Passes (Pass 1 → Pass 2 → Pass 3)](refinement-passes.jpg)
- [Monochrome Material Isolation Study](monochrome-materials.jpg)
- [Colour Material Isolation Study](materials-colour.jpg)
- [High-Resolution 3× Material & Rim Crops](crops-4-materials.jpg)
- [Directional Lighting Comparison (-42°, +45°, +138°)](lighting-comparison.jpg)
- [Six Diverse Seed Variations](seeds-6.jpg)
- [Direct Comparison: 020 vs 025 vs 026 vs 027](comparison-020-025-026-027.jpg)
- [8-Second Motion Test (240 frames @ 30 fps)](motion-test.mp4) and [Motion Contact Sheet](motion-contact.jpg)
- [Performance & Cross-Backend Benchmark](benchmark.json)

## Commands
- Preview: open `http://127.0.0.1:8000/experiments/027/`
- Approach & material studies: `node experiments/027/explore.mjs`
- Review evidence & motion test: `node experiments/027/evidence.mjs`
- Reproducibility & integrity verification: `node experiments/027/verify.mjs`
- Multi-backend GPU/Software benchmark: `node experiments/027/benchmark.mjs`

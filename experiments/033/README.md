# Experiment 033 — O: Chromatic Harmony (Round 16)

**Direction:** 032's oblique 3D gravitational perspective + 027 and 030's broad colour territories and compositional clarity + restrained matte organic material craft.

## What Changed from 032

1. **Spatially Coherent Colour Territories (`universe.js`, `shaders.js`)**
   - Replaced 032's 16–18 randomly hue-shuffled colonies with 8–16 larger, spatially grouped macro territories (`regionScale`, default `1.08`) partitioned smoothly around O along a seeded spatial axis.
   - Removed the per-pixel random material switcher (`nestField > 0.34`) and the chaotic `+56°..+156°` rainbow island injector (`incField > 0.41`).
   - Calmed macro coordinate warp (`48` vs `62`) and edge warp (`0.20` vs `0.28`) so colour boundaries sweep cleanly along the gravitational field.

2. **Hierarchical Full-Spectrum Colour System (`harmony`, `dominance`)**
   - Four distinct full-spectrum chromatic systems (`vermilion-cobalt`, `emerald-ultramarine`, `solar-violet`, `spectral-balanced`), each organized into two dominant sweeping colour families, supporting bridge hues, and small high-chroma contrasting accents (~3–6% area).
   - Added per-colony tonal & saturation modulation (`uColonyTone`) so regions breathe in value and chroma rather than competing equally across the canvas.

3. **~35% Texture Simplification & Visual Hierarchy (`density`, `diversity`)**
   - Restricted each seed to 1–2 dominant material families + 1 secondary contrasting material (controlled by `diversity`, default `0.45`).
   - Shaped `detailAmt` so ~55% of the canvas rests in calm, tactile matte pigment with subtle painterly tooth (never flat vector fills), ~30% carries medium-scale structure (engraved contours, crystalline planes, organic cells), ~12% blooms into localized intricate focal texture, and ~3% carries restrained seam accents.
   - Removed harsh `+145°/+152°` complementary internal rims inside materials so every texture supports its colour territory.
   - Softened 032's concentric `depthRings` so gravitational descent reads through perspective curvature, foreshortened mark scaling, and the plunging matte throat lip without mechanical rings.

4. **Preserved Core Strengths**
   - 032's oblique 3D funnel projection, off-axis perspective, foreshortening, matte surface treatment (zero metallic/glossy shading), six-moment narrative progression (Existence → Desire → Attraction → Everything → Consumption → Nothing), finite conserved inventory, multi-scale incoming streams, material-specific Consumption breakup, growing horizon, and palette-accurate spectral memory halo.

## Review Artifacts

- `comparison-027-030-032-033.jpg` — Direct comparison across 027, 030, 032, and 033.
- `test-a-simplification.jpg` — Test A: four controlled degrees of region scale and texture simplification.
- `test-b-harmonies.jpg` — Test B: four distinct full-spectrum harmonious colour systems on the strongest composition.
- `test-c-texture-complexity.jpg` — Test C: Low, Medium, and High texture complexity with 3× native-resolution crops.
- `heroes-selected.jpg` (`hero-seed-4.jpg`, `hero-seed-7.jpg`, `hero-seed-11.jpg`, `hero-seed-9.jpg`) — Four curated hero candidates.
- `seeds-6.jpg` — Six auto-seeded variations proving cross-seed chromatic harmony and gestural variety.
- `crops-4-details.jpg` — Four 3× native-resolution detail crops.
- `narrative-6.jpg` — Six-moment narrative preview (I–VI) with conserved inventory ledger metrics.
- `gallery-mockup.jpg` — A2-scale framed print mockup on a gallery wall.
- `motion-study.mp4` & `motion-contact.jpg` — 10-second, 30 fps motion study across `t = 0..1`.
- `settings.json` — Exact reproducible parameters and narrative ledgers.

## Verification

Run `node experiments/033/verify.mjs` against a local server on `127.0.0.1:8000`:
- Repeatability, deterministic seeking, and slider-order invariance: **PASS**
- 8 seeds × 51 timeline states (408 states): finite conserved inventory, monotonic consumption & horizon growth, 100% exhaustion at `t = 1`, 8 distinct spectral memory rings: **PASS**
- Sustained hardware WebGL2 playback: **106.5 FPS** (`9.39 ms/frame`), **0** console/page errors.

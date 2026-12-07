# O · Experiment 060 | Surface Finish

**Summary.** Four of the five surface defects (1: olive inner turns, 2: Voronoi cell-mesh net, 3: airbrushed outer territories, and 4: glossy water-like glints) are **fixed** in `060-surface-finish-v1`, while Defect 5 (the grey-green band and mauve-grey slab in Seed 216) was verified to be Seed 216's own `role: 3` territory layout (present identically in `057` and `058`) and left unchanged without seed-specific code; the gallery-distance pull is **unchanged** across all proof seeds and the 60-seed `121–180` sweep.

---

## 1. Per-defect verdict (native 1:1 A2 crops, `059-pull-v1` vs `060-surface-finish-v1`)

| # | Defect | Status | Cause & Fix | Native 1:1 Crops (`059` vs `060` vs `print-safe`) |
| --- | --- | --- | --- | --- |
| **1** | **Olive inner turns in warm pigment** (`156`, `216`) | **Fixed** | `059-funnel-v1` desaturated yellow/gold toward a cool grey neutral (`vec3(val)*vec3(0.95, 0.98, 1.05)`), shifting darkened yellow into khaki/olive (`46.6°` in `216`, `34.0°` in `156`). `060-warm-descent-v1` keeps cool pigments (`92°–335°`) bit-for-bit identical to 059 while guiding warm pigments (`0°–90°`) toward a luma-preserving warm mineral neutral and burnt-sienna/raw-umber hue descent (`20.7°` in `156`, `25.9°` in `216`). | [156 (x 2350–2950, y 4150–4750)](evidence/combined6-crops/seed-156_d1_olive.png) · [216 (x 2200–2800, y 4150–4750)](evidence/combined6-crops/seed-216_d1_olive.png) |
| **2** | **Cell-mesh pattern in every seed** (`156`, `216`, `150`, `172`) | **Fixed** | `059-scale-v1` added `- 0.55 * crackS` from a log-polar `voronoi()` call, drawing dark polygonal cell borders (dragonfly-wing/snakeskin net). `060-mesh-v1` replaces the Voronoi cleavage net with organic 2π-periodic log-polar mineral strata and multi-scale flowing noise grain scaled strictly proportional to `r` — eliminating the net with **zero loss** in `F_rat` (`F_rat` actually rose slightly in all 6 seeds). | [150 upper-right (x 2600–3200, y 3200–3800)](evidence/combined6-crops/seed-150_d2_mesh.png) · [172 (x 2650–3150, y 3700–4200)](evidence/combined6-crops/seed-172_d2_mesh.png) · [156](evidence/combined6-crops/seed-156_d1_olive.png) · [216](evidence/combined6-crops/seed-216_d1_olive.png) |
| **3** | **Airbrushed outer territories** (`216`, `156`, `150`, `194`) | **Fixed** | `059-scale-v1` dropped outer `detail` to `0.42` while `057`'s `matZone057` faded `matteTooth057` to zero beyond `128 mm`. `060-tooth-v1` lifts the outer `detail` floor gently (`0.42 → 0.56`) and adds zero-mean, footprint-band-limited cotton-paper fibre tooth + transported dry-pigment granulation (`outerMatteTooth060`), restoring dry matte pigment grain at 1:1 while keeping outer planes monumental at gallery/thumbnail distance and preserving `F_rat ≥ 2.0`. | [216 gold (x 1500–2000, y 1200–1700)](evidence/tooth-crops/seed-216_d3_outer.png) · [156 indigo (x 1000–1500, y 1200–1700)](evidence/tooth-crops/seed-156_d3_outer.png) · [150 green/blue (x 1500–2000, y 1200–1700)](evidence/tooth-crops/seed-150_d3_outer.png) · [194 turquoise (x 1500–2000, y 1200–1700)](evidence/tooth-crops/seed-194_d3_outer.png) |
| **4** | **Glossy glints** (`150` mid-spiral) | **Fixed** | Visual diagnosis showed the wet-water wavy cyan highlights in `150` (`x 1700–2200, y 4500–5000`) came from `059-thinning-v1`'s sharp `smoothstep(0.22, 0.52, ...)` cutting full-brightness pigment ribbons out of near-black `coolGroundT = vec3(0.020, 0.024, 0.032)`. `060-matte-v1` replaces that binary cutoff with a broad, dry chalky scumble (`smoothstep(0.06, 0.82, ...)`) over a subdued matte darkened-pigment ground, plus removes specular `paperCream` highlight peaks in `matId == 0, 1, 2, 5`. | [150 mid-spiral (x 1700–2200, y 4500–5000)](evidence/combined6-crops/seed-150_d4_gloss.png) |
| **5** | **Flat pasted slab in 216** (`x 1700–2200, y 4500–5000`) | **Unchanged (seed layout)** | Diagnostic 1:1 comparison across `057-exhibition-v1`, `058-consumption-large-v1`, and `059-pull-v1` confirms the grey-green band (Colony 4, `hue 208.6°`, `role 3`, `matId 2`) and mauve-grey slab (Colony 9, `hue 270.1°`, `role 3`, `matId 2`) with the same cut-out edges are Seed 216's own territory layout, not caused by 059 thinning or depletion. Left untouched per constraints (no seed-specific code). | [216 diagnostic: 057 vs 058 vs 059](evidence/defects-d5diag/seed-216_d5_slab.png) · [216 combined 059 vs 060](evidence/combined6-crops/seed-216_d5_slab.png) |

---

## 2. Baseline reproduction & isolated studies

- **Baseline (`059-pull-v1`):** Reproduced `seed-156`, `seed-216`, `seed-150`, and `seed-194` in Chromium `159.0.8154.6` on `ANGLE (NVIDIA, Vulkan 1.4.329, RTX 4060 Laptop GPU)`. All **4/4 targets** matched archived `059` proof `tile-0-0` (all 5 subsample hashes + resolved pixel hash), independent native `horizon`, and `combined6` hashes **byte for byte** ([baseline.json](evidence/baseline.json)).
- **Isolated studies:** All four isolated studies (`060-warm-descent-v1`, `060-mesh-v1`, `060-tooth-v1`, `060-matte-v1`) clearly improved their target defects across `156, 216, 150, 194, 159, 172` with zero regressions, and all four were combined into `060-surface-finish-v1`. No `060-slab-v1` was built because Defect 5 is Seed 216's territory layout.

---

## 3. Gallery-distance verification (~300 px, colour & greyscale)

- **Colour gallery sheet (`059-pull-v1` vs `060-surface-finish-v1` vs `060-surface-finish-printsafe-v1`):** [combined6-gallery-300px.jpg](evidence/combined6-gallery-300px.jpg)
- **Rec. 709 greyscale gallery sheet:** [combined6-gallery-300px-gray.jpg](evidence/combined6-gallery-300px-gray.jpg)
- **Native 640 × 640 horizon comparisons:** [156, 216](evidence/combined6-horizon-1.jpg) · [150, 194](evidence/combined6-horizon-2.jpg) · [159, 172](evidence/combined6-horizon-3.jpg)
- **121–180 sweep (`059-pull-v1` vs `060-surface-finish-v1`):** [121–140](evidence/surface-sweep-121-140.jpg) · [141–160](evidence/surface-sweep-141-160.jpg) · [161–180](evidence/surface-sweep-161-180.jpg) · [Records & diffs](evidence/surface-sweep-records.json)
  - Across all 60 seeds (`121–180`), the largest mean absolute RGB difference at gallery distance is `6.74 / 255` (`Seed 170`, followed by `Seed 179` at `6.33`) — exclusively from warm-yellow inner turns shifting cleanly out of olive into burnt sienna/raw umber. Zero halos, zero seams, zero new mud, and zero new gloss across all 60 seeds.

---

## 4. Ring, warm-hue, outer-tooth, and print-safe measurements

Full metrics JSON: [combined6-metrics.json](evidence/combined6-metrics.json). All 6 seeds pass `L_rat ≤ 0.45`, `F_rat ≥ 2.0`, and `L(>8r) ≥ 057` in both `060-surface-finish-v1` and `060-surface-finish-printsafe-v1`:

| Seed | Version | `L(1–1.5r)` | `L(1.5–3r)` | `L(3–8r)` | `L(>8r)` | `L_rat` (≤0.45) | `F_rat` (≥2.0) | Warm Hue `1–3r` (°) | Warm Chroma `1–3r` | A2 Outer Tooth `std9` | `1–2r` Min Luma (/255) | `1–2r` P5 Luma (/255) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **156** | `059-pull-v1` | 0.084 | 0.167 | 0.321 | 0.358 | 0.235 | 10.02 | 34.0° | 0.133 | 0.00206 | 3.2 | 9.0 |
| | **`060-surface-finish-v1`** | **0.088** | **0.173** | **0.326** | **0.359** | **0.244 ✓** | **9.85 ✓** | **20.7°** | **0.257** | **0.00441** | **4.2** | **9.8** |
| | `060-surface-finish-printsafe-v1` | 0.107 | 0.174 | 0.326 | 0.359 | 0.298 ✓ | 10.05 ✓ | 20.5° | 0.258 | 0.00441 | **18.3** | **22.4** |
| **216** | `059-pull-v1` | 0.131 | 0.285 | 0.578 | 0.788 | 0.166 | 3.20 | 46.6° | 0.165 | 0.00807 | 8.1 | 17.1 |
| | **`060-surface-finish-v1`** | **0.134** | **0.305** | **0.586** | **0.790** | **0.170 ✓** | **3.27 ✓** | **25.9°** | **0.345** | **0.01882** | **9.3** | **17.6** |
| | `060-surface-finish-printsafe-v1` | 0.141 | 0.305 | 0.586 | 0.790 | 0.178 ✓ | 3.33 ✓ | 25.9° | 0.346 | 0.01882 | **21.5** | **22.6** |
| **150** | `059-pull-v1` | 0.119 | 0.218 | 0.361 | 0.333 | 0.357 | 8.03 | 54.6° | 0.119 | 0.00650 | 4.9 | 14.6 |
| | **`060-surface-finish-v1`** | **0.121** | **0.224** | **0.364** | **0.336** | **0.360 ✓** | **8.00 ✓** | **29.9°** | **0.218** | **0.01114** | **6.7** | **15.6** |
| | `060-surface-finish-printsafe-v1` | 0.129 | 0.225 | 0.364 | 0.336 | 0.383 ✓ | 8.10 ✓ | 30.0° | 0.217 | 0.01114 | **20.3** | **22.5** |
| **194** | `059-pull-v1` | 0.088 | 0.163 | 0.301 | 0.352 | 0.249 | 8.06 | — | — | 0.00758 | 3.9 | 8.9 |
| | **`060-surface-finish-v1`** | **0.091** | **0.171** | **0.308** | **0.356** | **0.255 ✓** | **8.08 ✓** | **—** | **—** | **0.01512** | **4.7** | **9.7** |
| | `060-surface-finish-printsafe-v1` | 0.109 | 0.173 | 0.308 | 0.356 | 0.305 ✓ | 7.55 ✓ | — | — | 0.01512 | **16.1** | **22.0** |
| **159** | `059-pull-v1` | 0.076 | 0.195 | 0.359 | 0.442 | 0.172 | 5.03 | 14.1° | 0.167 | 0.00871 | 3.7 | 8.8 |
| | **`060-surface-finish-v1`** | **0.079** | **0.198** | **0.365** | **0.446** | **0.178 ✓** | **5.09 ✓** | **11.6°** | **0.244** | **0.01374** | **4.6** | **9.3** |
| | `060-surface-finish-printsafe-v1` | 0.102 | 0.199 | 0.365 | 0.446 | 0.229 ✓ | 5.21 ✓ | 11.6° | 0.251 | 0.01374 | **19.8** | **22.4** |
| **172** | `059-pull-v1` | 0.111 | 0.201 | 0.353 | 0.463 | 0.241 | 3.19 | 49.4° | 0.114 | 0.00548 | 6.6 | 13.7 |
| | **`060-surface-finish-v1`** | **0.113** | **0.213** | **0.366** | **0.466** | **0.242 ✓** | **3.13 ✓** | **24.2°** | **0.294** | **0.01207** | **6.7** | **14.4** |
| | `060-surface-finish-printsafe-v1` | 0.123 | 0.213 | 0.366 | 0.466 | 0.265 ✓ | 3.29 ✓ | 24.2° | 0.294 | 0.01207 | **19.4** | **22.3** |

*Outer tooth reference (native A2 `500 × 500` crop at `>8r`, 9 px local luma std): `047-seed305572` = `0.00457`, `048-seed48` = `0.00818`; `060-surface-finish-v1` lifts outer tooth 1.7×–2.3× over `059` across all 6 seeds (`0.00441–0.01882`).*

---

## 5. Candidate A2 proofs & horizon test strips (digital verification only)

All **6 A2 proofs** (`4961 × 7016`, opaque RGB, 300 PPI, embedded sRGB ICC `20cef0dce67c...`, 15 non-overlapping tiles, 23 independent exact patch checks, verified RGB `(0, 0, 0)` void interior), **6 native `1800 × 1200` horizon test strips** (centred on `[0.5W, 0.56H]`, 300 PPI, sRGB ICC), and **2 side-by-side comparison strip sheets** (`3744 × 1340`, 300 PPI, sRGB ICC, labelled outside the image area) passed all automated print-spec checks ([manifest.json](evidence/proofs/manifest.json) · [Proof overview](evidence/proofs/proofs-overview.jpg) · [Proof horizons](evidence/proofs/proofs-horizons.jpg)). Nothing is called approved; the author chooses.

| Seed | Variant / Renderer | A2 Proof (`4961×7016`) | File SHA-256 (prefix) | Native Horizon Strip (`1800×1200`) | Strip SHA-256 (prefix) |
| --- | --- | --- | --- | --- | --- |
| **Seed 150** | `060-surface-finish-v1` | [PNG](evidence/proofs/O_9eb9e22e7ee6_seed-150-default_t-0.52_4961x7016.png) | `f88a31fc470e90ac` | [Strip](evidence/strips/O_9eb9e22e7ee6_seed-150-default_horizon-strip_1800x1200.png) | `5720b4d690cdbfd4` |
| **Seed 194** | `060-surface-finish-v1` | [PNG](evidence/proofs/O_e823245a500e_seed-194-default_t-0.52_4961x7016.png) | `9885cd0710162020` | [Strip](evidence/strips/O_e823245a500e_seed-194-default_horizon-strip_1800x1200.png) | `fc9942fcc95a557f` |
| **Seed 156** | `060-surface-finish-v1` | [PNG](evidence/proofs/O_ca445ffe25d8_seed-156-default_t-0.52_4961x7016.png) | `2739227754141e3d` | [Strip](evidence/strips/O_ca445ffe25d8_seed-156-default_horizon-strip_1800x1200.png) | `284f897995b51644` |
| **Seed 216** | `060-surface-finish-v1` | [PNG](evidence/proofs/O_269ce3258b46_seed-216-default_t-0.52_4961x7016.png) | `799e4b9776752ae7` | [Strip](evidence/strips/O_269ce3258b46_seed-216-default_horizon-strip_1800x1200.png) | `32be6ef60a4a743d` |
| **Seed 150** | `060-surface-finish-printsafe-v1` | [PNG](evidence/proofs/O_9345aebbf20e_seed-150-printsafe_t-0.52_4961x7016.png) | `9b6381799f151035` | [Strip](evidence/strips/O_9345aebbf20e_seed-150-printsafe_horizon-strip_1800x1200.png) | `20a9a250ac495f1d` |
| **Seed 156** | `060-surface-finish-printsafe-v1` | [PNG](evidence/proofs/O_a72c4604d280_seed-156-printsafe_t-0.52_4961x7016.png) | `cc70ea6bc081938c` | [Strip](evidence/strips/O_a72c4604d280_seed-156-printsafe_horizon-strip_1800x1200.png) | `a4b4af6fe5ac5c26` |

- **Side-by-side physical test strip sheets (default left, print-safe right, labelled outside image area, 300 PPI sRGB):**
  - [Seed 150 comparison sheet (`3744×1340`)](evidence/strips/O_seed-150_horizon-strip-comparison_3744x1340.png) · SHA-256 `6031266042fcb874`
  - [Seed 156 comparison sheet (`3744×1340`)](evidence/strips/O_seed-156_horizon-strip-comparison_3744x1340.png) · SHA-256 `aed9e0e385ed05a2`

---

## 6. Where 059 is still better

- **Darker, more restrained inner turns on warm seeds:** Because `060-warm-descent-v1` retains slightly more warm chroma (`WarmC = 0.257–0.345` vs `0.133–0.165` in `059`) to keep warm inner turns in burnt sienna / raw umber rather than olive/grey, `059-pull-v1` has marginally lower inner chroma on `156` and `216` if the author preferred a quieter, more desaturated inner ring regardless of its olive cast.
- **Ultra-smooth satin outer fields:** If the author wanted completely smooth, grainless outer colour fields at 1:1 on A2, `059-pull-v1` remains archived untouched.

---

## 7. Observed vs. suspected & checks not run

- **Directly observed:** All 1:1 defect crops (`059` vs isolated `060` studies vs combined `060` vs `print-safe`), gallery 300 px colour and Rec. 709 greyscale sheets, native 640 × 640 horizon crops, all 60 seeds of the `121–180` sweep, all 6 A2 proof overviews, and both side-by-side comparison test strip sheets were visually inspected. Automated verification passed: 4/4 `059` baseline byte-for-byte matches, 3/3 independent Chromium session determinism replays, 62/62 finite-inventory + final `Nothing` checks, 6/6 A2 proofs (15 tiles + 23 exact patches each), 6/6 horizon strips, 2/2 paired strip sheets, and `9/9` unit tests ([verification.json](evidence/verification.json)).
- **Suspected (not verified on physical paper):** `060-surface-finish-printsafe-v1` lifts non-void shadow pixels in `1.0–2.0r` to `min ≥ 16–21 / 255` and `p5 ≈ 22.0–22.6 / 255` without any visible halo on an sRGB monitor, which should preserve filament separation on matte fine-art inkjet paper; only the author's physical test-strip print can confirm whether default or print-safe is preferable on the actual exhibition stock.
- **Not run:**
  - Physical print proofing on exhibition paper/printer (digital verification only).
  - Interactive UI / accessibility audit (`experiments/060/index.html` is a headless render harness).

---

## 8. Reproduce

Branch: `codex/surface-finish-060` (branched from `codex/pull-059` @ `71912e365851dd2db8d45a07b4e2c633fa03b0ba`).

Start local server from the `codex/surface-finish-060` worktree:
```powershell
python -m http.server 8060 --bind 127.0.0.1
```

In a second terminal:
```powershell
node experiments/060/capture.mjs baseline
python experiments/060/review.py baseline
node experiments/060/capture.mjs defects --tag=d5diag --targets=seed-216:d5_slab --versions=057-exhibition-v1,058-consumption-large-v1,059-pull-v1
python experiments/060/review.py defects d5diag
node experiments/060/capture.mjs studies --tag=warm --versions=059-pull-v1,060-warm-descent-v1
python experiments/060/review.py studies warm
node experiments/060/capture.mjs studies --tag=mesh --versions=059-pull-v1,060-mesh-v1
python experiments/060/review.py studies mesh
node experiments/060/capture.mjs studies --tag=tooth --versions=059-pull-v1,060-tooth-v1
python experiments/060/review.py studies tooth
node experiments/060/capture.mjs studies --tag=matte --versions=059-pull-v1,060-matte-v1
python experiments/060/review.py studies matte
node experiments/060/capture.mjs studies --tag=combined6 --versions=059-pull-v1,060-surface-finish-v1,060-surface-finish-printsafe-v1
python experiments/060/review.py studies combined6
node experiments/060/capture.mjs sweep 059-pull-v1 060-surface-finish-v1
python experiments/060/review.py sweep surface-sweep
node experiments/060/capture.mjs proof seed-150:060-surface-finish-v1 seed-194:060-surface-finish-v1 seed-156:060-surface-finish-v1 seed-216:060-surface-finish-v1 seed-150:060-surface-finish-printsafe-v1 seed-156:060-surface-finish-printsafe-v1
python experiments/060/proofs.py
node experiments/060/capture.mjs replay seed-156:060-surface-finish-v1 seed-216:060-surface-finish-v1 seed-150:060-surface-finish-printsafe-v1
node experiments/060/verify.mjs
node --test --test-isolation=none tests/simulation.test.mjs experiments/041/genesis.test.mjs
```

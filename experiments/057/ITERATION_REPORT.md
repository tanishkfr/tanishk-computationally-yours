# O · Experiment 057 | Exhibition Set

**Outcome.** Built and digitally verified renderer `057-exhibition-v1` on top of `056-radius-pigment-darker-v1` (fixed +15% opening `[17.94, 1.06]` at `[0.5W, 0.56H]`, opaque RGB `(0, 0, 0)` void interior, `t = 0.52`), curated a 12-seed shortlist (with an unlabelled contact sheet and separate key), ran the full 121–180 regression sweep, and produced **6 digitally verified A2 candidate proofs** (`Seed 122`, `Seed 172`, `Seed 159`, `Seed 155`, `Seed 141`, `Seed 156`). All selections remain candidate proofs; the author chooses the final prints.

---

## 1. Baseline reproduction (`056-radius-pigment-darker-v1`)

Reproduced `056-radius-pigment-darker-v1` in Chromium `159.0.8154.6` on `ANGLE (NVIDIA, Vulkan 1.4.329, RTX 4060 Laptop GPU)`:

- **Seed 122 & Seed 172**: matched the archived `056` darker records (`whole`, `horizon`, `middle`) AND the archived `056` darker A2 proof fingerprints (`tile-0-0` 5-sample + resolved pixel SHA-256, and native horizon pixel SHA-256) byte for byte.
- **Seed 159**: matched the archived `056` darker record (`whole`, `horizon`, `middle`) byte for byte.
- **Teal Fault (Seed 19)**: newly rendered in `056-radius-pigment-darker-v1` so all four 055 masters can be judged together under the darker treatment.
- Evidence: [Baseline manifest](evidence/baseline.json) · [4-master thumbnails](evidence/baseline-4masters-thumbs.jpg) · [Full portraits](evidence/baseline-4masters-whole.jpg) · [Native horizons](evidence/baseline-4masters-horizon.jpg) · [Native 1:1 details](evidence/baseline-4masters-middle.jpg)

---

## 2. Curated 12-seed shortlist (from 121–180 sweep & benchmarks)

Selected 12 seeds with distinct compositions and harmonious palettes, including **4 seeds that break the "even concentric swirl" look** (marked with `*`):

| Seed / Work | Palette & composition (1-line rationale) |
| --- | --- |
| **Seed 122** \* | Broken warm ochre, rust, and amber strata collapsing diagonally with the richest granular foreground texture. |
| **Seed 141** \* | Steep burnt-orange upper diagonal plunge against a cool cerulean flank—strongly directional rather than concentric. |
| **Seed 143** \* | Broad ochre-gold left wall shearing vertically against dark viridian-emerald, forming a clean vertical fault. |
| **Seed 156** \* | Heavy brooding indigo/ultramarine canopy pressing down onto a burnished ochre-gold lower tide. |
| **Seed 172** | Quietest, most atmospheric field: deep forest viridian with a delicate granular gold filament entering the void. |
| **Seed 150** | Nocturnal cobalt and deep teal territories with a quiet amber-gold intake trace. |
| **Seed 155** | Crisp warm-cool counterpoint: calm slate-teal upper ocean meeting a concentrated vermilion-gold hook at the void. |
| **Seed 147** | Cohesive all-warm crimson, burnt sienna, and ochre palette relieved by a narrow ice-blue inner turn. |
| **Seed 144** | Clean two-territory complementary balance: royal ultramarine basin sweeping into a broad golden-amber current. |
| **Seed 159** | Strongest multi-scale recession sequence: wide cobalt stepping down into tighter orange, gold, and crimson turns. |
| **Teal Fault (19)** | Broad turquoise sweep and deep plum-magenta upper bank converging on a speckled copper arc at the void. |
| **Vermilion Plume** | High-drama graphic sweep with a luminous cream-gold plume arcing between vermilion and cerulean. |

- [Unlabelled contact sheet](evidence/curate-contact-unlabelled.jpg) · [Separate key](evidence/curate-contact-key.json) · [Labelled sheet](evidence/curate-contact-labelled.jpg) · [Curated horizons](evidence/curate-horizons.jpg) · [Curated native 1:1 details](evidence/curate-middles.jpg)

---

## 3. Isolated improvement studies

Each study started from `056-radius-pigment-darker-v1` and changed one axis in isolation across 6 diagnostic works (`Teal Fault`, `122`, `159`, `172`, `146` saturation stress test, `130` hook/curl stress test):

| Study | Renderer | Observed visual result | Disposition |
| --- | --- | --- | --- |
| **(a) Harmony v1** | `057-harmony-v1` | Tamed neon magenta/cyan, **but** contained a chroma-knee bug (`knee` instead of `min(chroma, knee)`) plus RGB `hostTint` mixing that boosted quiet greys/blues into neon green/magenta fringes in `122` and `Teal Fault`, and washed warm yellow in `130` toward beige. | **Rejected** (bug caught in native crops). |
| **(a) Harmony v2** | `057-harmony-v2` | Fixed chroma knee (`min(chroma, 0.48)`), removed cross-hue tinting, and focused extra restraint on high-chroma cool/magenta peaks. Seats neon magentas, cyans, and rainbow seeds (`146`, `Teal Fault`, `172` lower-left violet) into matte mineral pigment while keeping warm ochres (`122`, `155`) luminous and zero-muddy. | **Kept.** |
| **(b) Material** | `057-material-v1` | Erodes soft airbrushed territory joins (`4–118 mm`) into crisper mineral edges and adds localized matte dry-pigment tooth around the void without making the outer sheet noisy or adding any rim/halo. | **Kept.** |
| **(c) Recession** | `057-recession-v1` | Logarithmic mark-scale compression and inner radial packing visibly shrink repeated mineral forms and grain into tighter turns toward the void. Clear gain in `122` (blue-grey seam curls in with real broken texture), `172` (tighter emerald facets + crisper gold seam), `Teal Fault` (denser copper arc), and `159` (cleaner red-blue horizon). | **Kept.** |
| **(d) Composition** | `057-composition-v1` | Purely 1st-harmonic eccentricity avoided 2nd-harmonic ripples, **but** still produced a visible secondary swirl knot in upper-right `Seed 130`, enlarged `Seed 122`'s blue-grey patch while pulling violet up-left, and pushed a violet smear near `Seed 172`'s void. | **Rejected** (curated seed selection gives cleaner composition variety without transport knots). |
| **Combined** | `057-exhibition-v1` | Combines `057-harmony-v2` + `057-material-v1` + `057-recession-v1` on the `056` darker base. Strongest tactile matte surface, cleanest inner recession, and balanced mineral colour across both masters and fresh seeds. | **Selected for 057 A2 proofs.** |

- Isolated sheets: [Thumbnails](evidence/isolated-thumbs.jpg) · [Whole 1](evidence/isolated-whole-1.jpg) · [Whole 2](evidence/isolated-whole-2.jpg) · [Whole 3](evidence/isolated-whole-3.jpg) · [Horizon 1](evidence/isolated-horizon-1.jpg) · [Horizon 2](evidence/isolated-horizon-2.jpg) · [Native 1:1 (1)](evidence/isolated-middle-1.jpg) · [Native 1:1 (2)](evidence/isolated-middle-2.jpg)
- Combined sheets: [Whole 1](evidence/combined-whole-1.jpg) · [Whole 2](evidence/combined-whole-2.jpg) · [Whole 3](evidence/combined-whole-3.jpg) · [Horizon 1](evidence/combined-horizon-1.jpg) · [Horizon 2](evidence/combined-horizon-2.jpg) · [Native 1:1 (1)](evidence/combined-middle-1.jpg) · [Native 1:1 (2)](evidence/combined-middle-2.jpg)

---

## 4. Regression sweep (Seeds 121–180)

Ran all 60 seeds (`121–180`) comparing `056-radius-pigment-darker-v1` (left) vs `057-exhibition-v1` (right):

- **Zero regressions** across all 60 seeds; every opening is opaque RGB `(0, 0, 0)` at `[17.94, 1.06]`.
- **Recurring hooks (`Seed 130`, `Seed 139`)**: baseline hooks remain unchanged; zero new secondary curls were introduced.
- **Weak contrast (`Seed 133`)**: still groups dark violets around the void with weak thumbnail separation; excluded from the exhibition shortlist.
- **Saturation & recession**: over-saturated seeds (`146`, `149`, `158`, `138`, `151`, `164`) sit more cohesively as matte pigment, and inner strata pack more decisively around the void.
- Sweep sheets: [121–140](evidence/exhibition-sweep-121-140.jpg) · [141–160](evidence/exhibition-sweep-141-160.jpg) · [161–180](evidence/exhibition-sweep-161-180.jpg) · [Records](evidence/exhibition-sweep-records.json)

---

## 5. Recommended A2 candidate proofs (`057-exhibition-v1`)

All 6 candidate proofs are **4961 × 7016 px**, opaque **RGB**, **300 PPI**, with embedded **sRGB ICC** profile (`20cef0dce67c...`), assembled from **15 non-overlapping tiles** with exact coverage, verified against **22 independent seam-join patches** and **1 independent native horizon patch** (with verified RGB `(0, 0, 0)` interior). Digital verification only; physical print approval is pending.

| Seed | Role in exhibition set | A2 PNG | Native horizon | File SHA-256 (prefix) |
| --- | --- | --- | --- | --- |
| **Seed 122** | Warm broken mineral strata (\*breaks swirl); richest tactile deposits | [PNG](evidence/proofs/O_ee666ad543e4_seed-122_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/seed-122-native-horizon.png) | `62baf5ed10e98bda` |
| **Seed 172** | Quietest viridian/teal field with crisp granular gold filament | [PNG](evidence/proofs/O_1c2ee41be611_seed-172_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/seed-172-native-horizon.png) | `8436acc76455753b` |
| **Seed 159** | Strongest multi-scale recession (cobalt → orange/gold → crimson) | [PNG](evidence/proofs/O_f33d59805a22_seed-159_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/seed-159-native-horizon.png) | `912e413118a307f7` |
| **Seed 155** | Crisp slate-teal ocean & decisive vermilion-gold intake hook | [PNG](evidence/proofs/O_12544a52a33d_seed-155_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/seed-155-native-horizon.png) | `de55c6cb112e68cb` |
| **Seed 141** | Asymmetric diagonal burnt-orange plunge vs cerulean (\*breaks swirl) | [PNG](evidence/proofs/O_553af34e655c_seed-141_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/seed-141-native-horizon.png) | `fd70fcb6360a5337` |
| **Seed 156** | Brooding ultramarine/indigo canopy over burnished gold (\*breaks swirl) | [PNG](evidence/proofs/O_26c17da70b3f_seed-156_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/seed-156-native-horizon.png) | `382e01f528d7384c` |

- [Proof overview](evidence/proofs/proofs-overview.jpg) · [Proof native horizons](evidence/proofs/proofs-horizons.jpg) · [Proof manifest & full checksums](evidence/proofs/manifest.json)
- **Where 055 / 056 remain competitive:** If the author prefers the smaller `15.6 mm` void and higher neon chroma on `Teal Fault` or `Seed 159`, `055-a2-v1` remains archived untouched. If the author prefers slightly less inner radial compression in `Seed 122` (keeping its blue-grey patch farther from the black lip), `056-radius-pigment-darker-v1` remains archived untouched.

---

## 6. Observed vs. suspected (including warm-pigment note)

- **Directly observed in native 1:1 crops:** In `056-radius-pigment-darker-v1`, warm orange/red territories using `matId == 1` (Flowing Engraved Contours in `experiments/041/shaders.js`, lines 359–391) exhibit sharp, jagged zig-zag contour hairlines where spiral shear folds `sin(phase)` without `fwidth` anti-aliasing—clearly visible in [curate-middles.jpg](evidence/curate-middles.jpg) (`Seed 147` lower-right, `Seed 159` lower-right red/blue edge, `Seed 122` ochre ripples, `Seed 141` upper rust). In `057-exhibition-v1`, the `Seed 159` lower-right zig-zag pinch moved out of the crop / smoothed cleanly ([combined-middle-2.jpg](evidence/combined-middle-2.jpg)), though `matId == 1` contour lines still exist in other warm passages (e.g., `Seed 141` horizon).
- **Suspected (unverified):** These `matId == 1` sheared contour folds are a strong suspect for the previously reported "artifacting on the orange", **but** I cannot confirm they are the exact artifact the author saw, and I do not claim it is resolved.

---

## 7. Verification & checks not run

- **Ran & passed:**
  - Exact SHA-256 baseline replay of `056-radius-pigment-darker-v1` (`122`, `172`, `159`).
  - Independent Chromium session determinism replay (`seed-122`, `seed-155` in `057-exhibition-v1`, 15 samples each).
  - Finite inventory & final `Nothing` state reconciliation across all 60 sweep seeds (`t = 0.52..1.00`, `active = 0`, `waiting = 0` at `t = 1`).
  - All 6 A2 proofs: 15-tile exact coverage, 22 seam joins + 1 native horizon exact pixel match, RGB `(0, 0, 0)` void interior, 4961 × 7016, 300 PPI, embedded sRGB ICC.
  - Existing simulation & Genesis test suite: `9/9` passed.
  - [Verification summary](evidence/verification.json)
- **Not run:**
  - Physical print proofing on target paper/printer (digital verification only).
  - Interactive UI / axe accessibility check (not applicable: `experiments/057/index.html` is a minimal headless render harness, not an interactive compare page).
  - Re-rendering of archived `049` late-time motion frames (unchanged static `t = 0.52` renderer).

---

## 8. Reproduce

From the `codex/exhibition-057` worktree, start a local server on port 8057:

```powershell
python -m http.server 8057 --bind 127.0.0.1
```

In a second terminal:

```powershell
$env:O_057_URL = 'http://127.0.0.1:8057'
node experiments/057/capture.mjs baseline
python experiments/057/review.py baseline
node experiments/057/capture.mjs curate seed-122 seed-141 seed-143 seed-156 seed-172 seed-150 seed-155 seed-147 seed-144 seed-159 teal-fault vermilion-plume
python experiments/057/review.py curate
node experiments/057/capture.mjs studies --slugs=teal-fault,seed-122,seed-159,seed-172,seed-146,seed-130 --versions=056-radius-pigment-darker-v1,057-harmony-v1,057-material-v1,057-recession-v1,057-composition-v1
python experiments/057/review.py studies isolated
node experiments/057/capture.mjs studies --slugs=teal-fault,seed-122,seed-159,seed-172,seed-146,seed-155 --versions=056-radius-pigment-darker-v1,057-harmony-v2,057-exhibition-v1
python experiments/057/review.py studies combined
node experiments/057/capture.mjs sweep 056-radius-pigment-darker-v1 057-exhibition-v1
python experiments/057/review.py sweep exhibition-sweep
node experiments/057/capture.mjs proof seed-122:057-exhibition-v1 seed-172:057-exhibition-v1 seed-159:057-exhibition-v1 seed-155:057-exhibition-v1 seed-141:057-exhibition-v1 seed-156:057-exhibition-v1
python experiments/057/proofs.py
node experiments/057/capture.mjs replay seed-122:057-exhibition-v1 seed-155:057-exhibition-v1
node experiments/057/verify.mjs
node --test --test-isolation=none tests/simulation.test.mjs experiments/041/genesis.test.mjs
```

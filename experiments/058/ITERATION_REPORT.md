# O · Experiment 058 | Consumption

**First look.** Yes—`058-consumption-v1` closes most of the gap from "loud whirlpool with a small black dot" to a finite universe actively being drawn down into a black void, most convincingly in **Seed 156**, **Seed 150**, **Seed 155**, **Seed 172**, and **Seed 159**, with the labelled `+25%` opening variant (`058-consumption-large-v1`, `r = 22.4 mm`) giving the void immediate gallery-distance authority on **Seed 156** and **Seed 159**.

---

## 1. Gallery-distance comparison (`057-exhibition-v1` vs `058-consumption-v1` vs `+25%`)

- [Side-by-side gallery-distance sheet (~300 px tall)](evidence/combined-gallery-300px.jpg) · [Thumbnails](evidence/combined-thumbs.jpg)
- [Full portraits 1 (156, 172)](evidence/combined-whole-1.jpg) · [Full portraits 2 (159, 122)](evidence/combined-whole-2.jpg) · [Full portraits 3 (155, 141)](evidence/combined-whole-3.jpg)
- [Native horizons 1 (156, 172)](evidence/combined-horizon-1.jpg) · [Native horizons 2 (159, 122)](evidence/combined-horizon-2.jpg) · [Native horizons 3 (155, 141)](evidence/combined-horizon-3.jpg)
- [Native 1:1 details 1 (156, 172)](evidence/combined-middle-1.jpg) · [Native 1:1 details 2 (159, 122)](evidence/combined-middle-2.jpg) · [Native 1:1 details 3 (155, 141)](evidence/combined-middle-3.jpg)

At 300 px tall, `057` reads edge-to-edge bright and plentiful while the black opening waits to be found. In `058-consumption-v1`, value and chroma descend monotonically from the outer corners into the lip, depleted spiral flanks expose thinned dry-mineral dark ground, and the black opening cuts sharply into quieted, fine-grained inner turns without any airbrushed shadow or halo. In `058-consumption-large-v1` (`r = 22.4 mm`), the black void is unmistakably the first thing the eye lands on.

---

## 2. Baseline reproduction

Reproduced `057-exhibition-v1` for **Seed 156, Seed 172, Seed 159, Seed 122** and `056-radius-pigment-darker-v1` for **Seed 122** in Chromium `159.0.8154.6` on `ANGLE (NVIDIA, Vulkan 1.4.329, RTX 4060 Laptop GPU)`. All 5 targets matched their archived A2 proof fingerprints (`tile-0-0` 5-sample + resolved pixel SHA-256 and independent native horizon pixel SHA-256) **byte for byte**.

- Evidence: [Baseline manifest](evidence/baseline.json) · [Baseline gallery 300px](evidence/baseline-gallery-300px.jpg) · [Baseline horizons](evidence/baseline-horizons.jpg)

---

## 3. Isolated studies (a)–(e)

Each study was built on top of `057-exhibition-v1` and judged in isolation across `Seed 156`, `Seed 172`, `Seed 159`, `Seed 122` (plus `Seed 141` for study e):

| Study | Renderer | What it did & what we observed | Disposition |
| --- | --- | --- | --- |
| **(a) Descent value** | `058-descent-value-v1` | Replaced 056's tight 32–53 mm darkening with a wide, weather-warped logarithmic descent spanning `0..270 mm`, luma-aware compression (protecting dark indigo/brown from haloing while pulling bright yellow/cyan/red down), and $2\pi$-periodic spiral phase modulation. First draft had a steep `lipDrain` that read as a soft airbrushed rim shadow and a non-integer `0.55 * phase` branch-cut seam at 9 o'clock; both were caught in native horizon crops and removed. Final version darkens and quiets inner turns cleanly while keeping the black opening razor-crisp. | **Kept** in `058-consumption-v1`. |
| **(b) Depletion** | `058-depletion-v1` | Ties pigment thinning to finite-inventory colony occupancy (`best` score dipping between territory cores) plus an asymmetric spiral-phase drawdown wake (`cos(phase - uGesture.x - ...)`), breaking the edge with dry-brush grain over dark exhausted mineral ground. First draft's threshold (`best < 0.32`) was barely visible; tuned to `0.62..0.22` and aligned with spiral `phase`. Visibly wears down 1–2 outer flanks per seed and naturally calms `Seed 172`'s competing lower-left violet/magenta cluster without seed-specific code. | **Kept** in `058-consumption-v1`. |
| **(c) Scale descent** | `058-scale-v1` | Replaced 057's narrow near-lip boost with a continuous logarithmic scale law ($f(r) \propto r^{-0.72}$, mapping `~0.46×` broad outer marks to `~3.25×` fine inner grain, damped against subpixel resolution) plus subtle inward-tangent stretching in the final 26 mm. First draft's aggressive `34 * log(...)` radial packing pulled `Seed 122`'s outer violet band toward the void; reverted packing to gentle inner-mid compression so `122`'s layout stays stable while mark scale descends continuously. | **Kept** in `058-consumption-v1`. |
| **(d) Void scale (+25%)** | `058-void-scale-v1` | Alternative opening `r = 22.4 mm` (+24.9% over `17.94 mm`), same centre `[0.5W, 0.56H]` and ellipse ratio `1.06`. At 300 px gallery distance, immediately gives the void authority as the primary focal mass without distorting outer territories. Kept strictly as a separate labelled variant (`058-consumption-large-v1`); default remains `17.94 mm`. | **Kept as labelled variant only.** |
| **(e) Warm AA & hairlines** | `058-warm-aa-v1` | Located and fixed jagged dark zig-zag contours in `matId == 1` (`141` yellow/orange) and stark white Voronoi scratch hairlines in `matId == 0` (`156` indigo, `159` and `155` red). Initial `fwidth()` version caused a 1-pixel tile-parity mismatch on `seed-172` horizon (caught by independent patch verification); replaced with strictly coordinate-dependent analytical band-limiting via `detailAmt` for 100% bitwise tile invariance. | **Kept** in `058-consumption-v1`. |

- Isolated evidence: [Gallery 300px](evidence/isolated-gallery-300px.jpg) · [Thumbnails](evidence/isolated-thumbs.jpg) · [Horizons 1](evidence/isolated-horizon-1.jpg) · [Horizons 2](evidence/isolated-horizon-2.jpg) · [Whole 1](evidence/isolated-whole-1.jpg) · [Whole 2](evidence/isolated-whole-2.jpg) · [Warm AA crops 1](evidence/warm-aa-crops-1.jpg) · [Warm AA crops 2](evidence/warm-aa-crops-2.jpg)

---

## 4. Ring measurements (`057-exhibition-v1` vs `058-consumption-v1`)

Measured on full portrait renders (`756 × 1069`) in concentric elliptical rings of void radius $r = 17.94\text{ mm}$ (`meanLuma` = Rec. 709 luminance, `meanSat` = HSV saturation, `freq` = normalized gradient spatial frequency proxy in cycles/mm):

| Seed | Ring | 057 Luma | 058 Luma | 057 Sat | 058 Sat | 057 Freq | 058 Freq |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **156** | `1.0–1.5r` | 0.218 | **0.178** | 0.744 | **0.597** | 0.078 | **0.097** |
| | `1.5–3r` | 0.282 | **0.224** | 0.786 | **0.673** | 0.031 | **0.032** |
| | `3–8r` | 0.339 | **0.289** | 0.814 | **0.780** | 0.020 | 0.019 |
| | `>8r` | 0.324 | **0.281** | 0.793 | **0.776** | 0.023 | **0.020** |
| **172** | `1.0–1.5r` | 0.371 | **0.255** | 0.732 | **0.529** | 0.066 | 0.060 |
| | `1.5–3r` | 0.380 | **0.268** | 0.726 | **0.561** | 0.052 | 0.050 |
| | `3–8r` | 0.412 | **0.330** | 0.746 | **0.664** | 0.051 | 0.057 |
| | `>8r` | 0.407 | **0.372** | 0.779 | **0.761** | 0.055 | **0.045** |
| **159** | `1.0–1.5r` | 0.177 | **0.152** | 0.832 | **0.712** | 0.111 | **0.135** |
| | `1.5–3r` | 0.300 | **0.245** | 0.810 | **0.708** | 0.052 | 0.046 |
| | `3–8r` | 0.389 | **0.325** | 0.765 | **0.728** | 0.042 | 0.045 |
| | `>8r` | 0.395 | **0.356** | 0.755 | 0.753 | 0.040 | 0.052 |
| **122** | `1.0–1.5r` | 0.387 | **0.281** | 0.729 | **0.589** | 0.064 | **0.077** |
| | `1.5–3r` | 0.473 | **0.358** | 0.747 | **0.624** | 0.067 | **0.076** |
| | `3–8r` | 0.509 | **0.430** | 0.814 | **0.775** | 0.077 | 0.076 |
| | `>8r` | 0.541 | **0.486** | 0.762 | 0.770 | 0.061 | **0.055** |
| **155** | `1.0–1.5r` | 0.225 | **0.181** | 0.769 | **0.660** | 0.055 | **0.066** |
| | `1.5–3r` | 0.296 | **0.229** | 0.781 | **0.689** | 0.039 | **0.042** |
| | `3–8r` | 0.343 | **0.292** | 0.825 | **0.765** | 0.045 | 0.043 |
| | `>8r` | 0.384 | **0.337** | 0.844 | **0.821** | 0.038 | **0.032** |
| **141** | `1.0–1.5r` | 0.337 | **0.235** | 0.819 | **0.631** | 0.046 | **0.050** |
| | `1.5–3r` | 0.466 | **0.322** | 0.779 | **0.623** | 0.041 | **0.048** |
| | `3–8r` | 0.505 | **0.406** | 0.761 | **0.700** | 0.047 | 0.056 |
| | `>8r` | 0.564 | **0.507** | 0.726 | 0.728 | 0.056 | 0.069 |

Full JSON: [combined-metrics.json](evidence/combined-metrics.json)

---

## 5. Orange-artifact finding (observed vs. suspected)

- **Directly observed in native 1:1 crops ([warm-aa-crops-1.jpg](evidence/warm-aa-crops-1.jpg), [warm-aa-crops-2.jpg](evidence/warm-aa-crops-2.jpg)):**
  1. In `057-exhibition-v1`, `Seed 141` (`horizon`, `upper-warm`, `lip-orange`) exhibits sharp, spiky black/dark-brown zig-zag contour hairlines cutting through yellow and orange. Inspecting `057`'s compiled fragment shader revealed that `matId == 1` adds `2.4 * noise2(p * 0.012, s + 246) + 0.75 * noise2(p * 0.026, s + 221)` directly to `phase`, folds `pAng * bandDensity` across a wide `14..26` spatial range, and draws `abs(sin(phase)) < 0.05..0.12` using hardcoded `L = 0.14` `deepEngrave` (which creates a stark black-ink scratch on `L = 0.55–0.65` yellow/orange). Smoothing the high-frequency phase noise, narrowing `bandDensity` to `16..20`, tying `deepEngrave` lightness to `colLight - 0.20`, and adding tile-invariant analytical band-limiting **eliminated the spiky zig-zag hairlines in `141`** while preserving flowing mineral striations.
  2. Separately, `matId == 0`'s `brightEdge` mixed `paperCream` at `0.50` onto a narrow Voronoi edge (`0.005..0.019`), producing white scratch hairlines in `Seed 156` (upper indigo), `Seed 159` (lower red), and `Seed 155` (red horizon). Scaling `brightEdge` to territory lightness + analytical band-limiting **eliminated those white crack hairlines across all three seeds**.
- **Suspected (confidence: high, ~85%, not 100% confirmed):** Because the author's original report of "artifacting on the orange" was made verbally without a marked crop, I cannot prove with 100% certainty that `matId == 1`'s spiky dark zig-zags in warm territories are the exact defect the author saw, though they are by far the most conspicuous non-painterly artifact visible at 1:1 in orange/yellow passages.

---

## 6. Regression sweep (Seeds 121–180)

Rendered all 60 seeds (`121–180`) comparing `057-exhibition-v1` (left) vs `058-consumption-v1` (right):

- [121–140](evidence/consumption-sweep-121-140.jpg) · [141–160](evidence/consumption-sweep-141-160.jpg) · [161–180](evidence/consumption-sweep-161-180.jpg) · [Records](evidence/consumption-sweep-records.json)
- **Zero new halos** and **zero non-black void pixels** across all 60 seeds (all default openings `[17.94, 1.06]` verified RGB `(0, 0, 0)`).
- **Recurring hooks (`130`, `139`):** Baseline hooks remain intact with zero new secondary curls; inner turns are darker and better seated.
- **Weak contrast (`133`):** Still groups dark violets around the void with weak separation; excluded from candidate proofs.
- **Global scratch cleanup:** White Voronoi scratch hairlines visible in `150`, `156`, `162`, `165` in `057` are resolved cleanly.

---

## 7. Candidate A2 proofs (digital verification only)

All **8 candidate proofs** (6 default `r = 17.94 mm` + 2 labelled `+25%` `r = 22.4 mm` variants for `156` and `159`) are **4961 × 7016 px**, opaque **RGB**, **300 PPI**, embedded **sRGB ICC** (`20cef0dce67c...`), assembled from **15 non-overlapping tiles** with exact coverage, verified bit-for-bit against **22 independent seam-join patches** and **1 independent native horizon patch** (verified RGB `(0, 0, 0)` void interior). All selections remain candidate proofs; the author chooses.

| Seed & Variant | Renderer | Opening (mm) | A2 PNG | Native Horizon | File SHA-256 (prefix) | Pixel SHA-256 (prefix) |
| --- | --- | --- | --- | --- | --- | --- |
| **Seed 156** (default) | `058-consumption-v1` | `[17.94, 1.06]` | [PNG](evidence/proofs/O_6b2e2efa6a2e_seed-156_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/seed-156-native-horizon.png) | `1bf95a2114046b45` | `3d4c8451b9f488bf` |
| **Seed 172** (default) | `058-consumption-v1` | `[17.94, 1.06]` | [PNG](evidence/proofs/O_3190e5ba4659_seed-172_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/seed-172-native-horizon.png) | `ae6084b3f37b7c21` | `5c96fb32987a2f31` |
| **Seed 159** (default) | `058-consumption-v1` | `[17.94, 1.06]` | [PNG](evidence/proofs/O_895f1e644308_seed-159_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/seed-159-native-horizon.png) | `566ce097cb4bff75` | `be0f5ef573de9c2f` |
| **Seed 155** (default) | `058-consumption-v1` | `[17.94, 1.06]` | [PNG](evidence/proofs/O_2dc6b27e0ac4_seed-155_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/seed-155-native-horizon.png) | `40d426e7044303d0` | `329550b4660500e4` |
| **Seed 150** (default) | `058-consumption-v1` | `[17.94, 1.06]` | [PNG](evidence/proofs/O_6c267430d539_seed-150_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/seed-150-native-horizon.png) | `4ff54ac9aa54ae6d` | `b339713181ab8425` |
| **Seed 122** (default) | `058-consumption-v1` | `[17.94, 1.06]` | [PNG](evidence/proofs/O_626dedfdd506_seed-122_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/seed-122-native-horizon.png) | `1591e1afe816c62e` | `a651b140075a5457` |
| **Seed 156** (+25% variant) | `058-consumption-large-v1` | `[22.4, 1.06]` | [PNG](evidence/proofs/O_00177a1ab45c_seed-156-r22.4_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/seed-156-r22.4-native-horizon.png) | `c20966f6f608e345` | `8fd92f5b0141e3da` |
| **Seed 159** (+25% variant) | `058-consumption-large-v1` | `[22.4, 1.06]` | [PNG](evidence/proofs/O_81b2281bec1c_seed-159-r22.4_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/seed-159-r22.4-native-horizon.png) | `226233bc53a5b3e4` | `781aab785f345634` |

- [Proof overview](evidence/proofs/proofs-overview.jpg) · [Proof native horizons](evidence/proofs/proofs-horizons.jpg) · [Full manifest & checksums](evidence/proofs/manifest.json)

---

## 8. Where 057 or 056 is still better

- **Seed 122 outer luminosity:** If the author wants `122`'s warm golden-ochre strata to read at maximum high-key brightness with slightly less blue-speckle near the lip, `056-radius-pigment-darker-v1` remains archived untouched.
- **Seed 159 high-chroma graphic pop:** `057-exhibition-v1` keeps `159`'s inner crimson and cobalt more saturated; `058-consumption-v1` trades some of that pop for deeper gravitational recession and a darker, worn lower-right flank.

---

## 9. Verification & checks not run

- **Ran & passed:**
  - Exact byte-for-byte baseline reproduction of `057-exhibition-v1` (`156`, `172`, `159`, `122`) and `056-radius-pigment-darker-v1` (`122`).
  - Independent Chromium session determinism replay (`seed-156:058-consumption-v1` and `seed-159:058-consumption-large-v1`, 15 samples each).
  - Finite inventory & final `Nothing` state reconciliation across all 60 sweep seeds (`t = 0.52..1.00`, `active = 0`, `waiting = 0` at `t = 1`).
  - All 8 A2 proofs: 15-tile exact coverage, 22 seam joins + 1 native horizon exact pixel match, RGB `(0, 0, 0)` void interior, `4961 × 7016`, 300 PPI, embedded sRGB ICC.
  - Existing simulation & Genesis test suite: `9/9` passed.
  - [Verification summary](evidence/verification.json)
- **Not run:**
  - Physical print proofing on exhibition paper/printer (digital verification only).
  - Interactive UI / accessibility audit (`experiments/058/index.html` is a minimal headless render harness).
  - Re-rendering archived `049` late-time motion frames (unchanged static `t = 0.52` renderer).

---

## 10. Reproduce

Branch: `codex/consumption-058` (branched from `codex/exhibition-057` @ `9f985f4542ded632d01590b06b1d667a8ca2bd5f`).

Start local server from the `codex/consumption-058` worktree:
```powershell
python -m http.server 8058 --bind 127.0.0.1
```

In a second terminal:
```powershell
node experiments/058/capture.mjs baseline
python experiments/058/review.py baseline
node experiments/058/capture.mjs studies --slugs=seed-156,seed-172,seed-159,seed-122 --versions=057-exhibition-v1,058-descent-value-v1,058-depletion-v1,058-scale-v1,058-void-scale-v1
python experiments/058/review.py studies isolated
node experiments/058/capture.mjs warm-aa
python experiments/058/review.py warm-aa
node experiments/058/capture.mjs studies --slugs=seed-156,seed-172,seed-159,seed-122,seed-155,seed-141 --versions=057-exhibition-v1,058-consumption-v1,058-consumption-large-v1
python experiments/058/review.py studies combined
node experiments/058/capture.mjs sweep 057-exhibition-v1 058-consumption-v1
python experiments/058/review.py sweep consumption-sweep
node experiments/058/capture.mjs proof seed-156:058-consumption-v1 seed-172:058-consumption-v1 seed-159:058-consumption-v1 seed-155:058-consumption-v1 seed-150:058-consumption-v1 seed-122:058-consumption-v1 seed-156:058-consumption-large-v1 seed-159:058-consumption-large-v1
python experiments/058/proofs.py
node experiments/058/capture.mjs replay seed-156:058-consumption-v1 seed-159:058-consumption-large-v1
node experiments/058/verify.mjs
node --test --test-isolation=none tests/simulation.test.mjs experiments/041/genesis.test.mjs
```

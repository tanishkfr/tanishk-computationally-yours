# O · Experiment 059 | Finish the Pull

**First look.** Yes — the feeling is there in the first second at gallery distance in **Seed 216**, **Seed 150**, **Seed 156**, **Seed 194**, and **Seed 172**, and mostly there in **Seed 159** (where the inner turns now read as a cohesive dark crimson/slate vortex, though its outer ring still carries strong multi-hue contrast).

---

## 1. Gallery-distance comparison (`057-exhibition-v1` vs `058-consumption-large-v1` vs `059-pull-v1`)

- **Gallery 300 px (colour & greyscale):** [Colour gallery sheet (~300 px tall)](evidence/combined6-gallery-300px.jpg) · [Rec. 709 greyscale gallery sheet (~300 px tall)](evidence/combined6-gallery-300px-gray.jpg) · [Thumbnails](evidence/combined6-thumbs.jpg)
- **Full portraits:** [156, 150](evidence/combined6-whole-1.jpg) · [159, 172](evidence/combined6-whole-2.jpg) · [216, 194](evidence/combined6-whole-3.jpg)
- **Event-horizon crops (640 × 640 native):** [156, 150](evidence/combined6-horizon-1.jpg) · [159, 172](evidence/combined6-horizon-2.jpg) · [216, 194](evidence/combined6-horizon-3.jpg)
- **Native 1:1 lip filament crops:** [156, 150](evidence/combined6-lip-1.jpg) · [159, 172](evidence/combined6-lip-2.jpg) · [216, 194](evidence/combined6-lip-3.jpg)
- **Native 1:1 mid-spiral / thinned crops:** [156, 150](evidence/combined6-middle-1.jpg) · [159, 172](evidence/combined6-middle-2.jpg) · [216, 194](evidence/combined6-middle-3.jpg)
- **Opening size comparison (`17.94 mm` vs `22.4 mm` on `156` & `150`):** [Colour 300 px](evidence/voidsize-gallery-300px.jpg) · [Greyscale 300 px](evidence/voidsize-gallery-300px-gray.jpg)

### Per-seed gallery verdict (colour + greyscale)

| Seed | Feeling verdict | Why (observed in colour + Rec. 709 greyscale at 300 px and 1:1) |
| --- | --- | --- |
| **Seed 216** | **There** | Strongest value funnel in the set (`L_rat = 0.166`). Incandescent solar gold fills the outer sheet, fractures into smaller mineral plates as it spirals in, and tears into fine dark-gapped filaments straight into the black void. Zero competing dark masses at the edges. |
| **Seed 150** | **There** | Cohesive cool emerald/teal/cobalt palette; the outer sheet is brighter than 057 (`0.333` vs `0.315`), the greyscale funnel falls smoothly along the spiral into the black, and the lip filaments visibly shred the final turn without any halo. |
| **Seed 156** | **There** | Removing 058's muddy lower-right umber wedge restores luminous outer gold and indigo; the eye now lands immediately on the 22.4 mm void surrounded by stretched violet/ochre filaments (`L_rat = 0.235`, `F_rat = 10.02`). |
| **Seed 194** | **There** | Pure nocturnal sapphire/cerulean/turquoise field with zero distracting warm/pink corner accents; value drops monotonically along the spiral (`L_rat = 0.249`) into crisp cobalt/slate filaments at the black lip. |
| **Seed 172** | **There** | In greyscale, the lower-left violet no longer competes with the void (`L_rat` dropped from `0.659` in 058 to `0.241`), the bright gold lip is deeply seated, and logarithmic mineral scale descent is clearly visible from edge to centre (`F_rat = 3.19`). |
| **Seed 159** | **Partly there** | Huge improvement over 058: the inner crimson/orange/blue turns now collapse into a dark, unified spaghettified vortex (`L_rat = 0.172`), and the outer universe glows cleanly. Rated "partly there" only because the outer corners still carry inherently rainbow-split hues (red/orange/magenta/blue) from the seed's palette. |

**Void-size confirmation (`17.94 mm` vs `22.4 mm`):** In [voidsize-gallery-300px.jpg](evidence/voidsize-gallery-300px.jpg) and [voidsize-gallery-300px-gray.jpg](evidence/voidsize-gallery-300px-gray.jpg), `059-pull-v1` (`22.4 mm`) gives the void immediate gallery-distance gravity as the primary focal mass on both `156` and `150`, whereas `059-pull-17.94-v1` reads slightly more delicate and distant. Both preserve exact value descent and filament clarity so the author can confirm the opening size.

---

## 2. Baseline reproduction

Reproduced `058-consumption-v1` (`17.94 mm`) and `058-consumption-large-v1` (`22.4 mm`) for **Seed 156, Seed 150, Seed 159, and Seed 172** in Chromium `159.0.8154.6` on `ANGLE (NVIDIA, Vulkan 1.4.329, RTX 4060 Laptop GPU)`:

- All **6 archived 058 proof targets** (`156, 150, 159, 172` at `17.94 mm` + `156, 159` at `22.4 mm`) matched their archived `tile-0-0` 5-sample SHA-256, resolved `tile-0-0` pixel SHA-256, and independent native `horizon` pixel SHA-256 **byte for byte**.
- All **6 archived 058 combined-record targets** (`156, 159, 172` at both openings) matched `whole`, `horizon`, and `middle` pixel SHA-256 **byte for byte**.
- Evidence: [Baseline manifest](evidence/baseline.json) · [Baseline colour 300 px](evidence/baseline-gallery-300px.jpg) · [Baseline greyscale 300 px](evidence/baseline-gallery-300px-gray.jpg)

---

## 3. Isolated studies (built on `058-consumption-large-v1`)

Each study was implemented as its own renderer version on top of `058-consumption-large-v1` and judged in isolation across `Seed 156`, `Seed 150`, `Seed 159`, and `Seed 172`:

| Study | Renderer | What changed & what was observed in real images | Disposition |
| --- | --- | --- | --- |
| **Funnel (Priorities 1 & 5)** | `059-funnel-v1` | Confined darkening and chroma narrowing to `1.0–6.4r` along spiral-warped streamlines (`phase` + `weather`), restored outer luminance (`>4r`) above 057 without clipping highlights, and biased neutral desaturation 4% cool so warm golds never turn olive-muddy. Immediately restored luminous outer sheets and dropped `L_rat` to `0.266–0.489` (even before removing 058's edge depletion) with zero halos or rim shadows. [Colour 300 px](evidence/funnel-gallery-300px.jpg) · [Greyscale 300 px](evidence/funnel-gallery-300px-gray.jpg) · [Horizons 1](evidence/funnel-horizon-1.jpg) · [Horizons 2](evidence/funnel-horizon-2.jpg) | **Kept** in `059-pull-v1`. |
| **Filament (Priority 2)** | `059-filament-v1` | Added tangential coordinate shear and $2\pi$-periodic cylindrical spiral filaments (macro ribbons + medium strands + fine 1:1 threads with cool near-black gaps) across the last `1–2` turns (`1.0–3.25r`). Replaces 058's smooth band meeting a hard disc with shredded mineral threads terminating crisply into the opaque black ellipse, visible at both 300 px and 1:1. [Colour 300 px](evidence/filament-gallery-300px.jpg) · [Horizons 1](evidence/filament-horizon-1.jpg) · [Horizons 2](evidence/filament-horizon-2.jpg) · [1:1 lip](evidence/filament-lip-1.jpg) | **Kept** in `059-pull-v1`. |
| **Thinning (Priority 3)** | `059-thinning-v1` vs `059-no-depletion-v1` vs `058` | Direct three-way comparison. Removing 058 depletion (`059-no-depletion-v1`) eliminated the muddy umber/maroon sheet-edge wedges in `156` and `155` and lifted outer luma across all 4 seeds. `059-thinning-v1` replaced it with crisp dry-brush pigment coverage breaks strictly upstream along the mid-spiral intake arm (`1.65–6.8r`) over cool near-black ground (`vec3(0.020, 0.024, 0.032)`), zero brown mud and zero edge wedges. Reads cleanly as drawn-down/scraped mineral paint upstream of the filaments. [3-way 300 px](evidence/thinning-gallery-300px.jpg) · [1:1 middle 1](evidence/thinning-middle-1.jpg) · [1:1 middle 2](evidence/thinning-middle-2.jpg) | **Kept** (`059-thinning-v1`) in `059-pull-v1`. |
| **Scale (Priority 4)** | `059-scale-v1` | Strengthened logarithmic mark-scale law (`r^-0.88`, calming outer high-frequency detail so the outer universe reads as bold monumental planes) and added self-similar log-polar mineral strata and Voronoi cleavage flakes whose physical size scales strictly proportional to `r` (~30–78 mm at 10r stepping down to ~3.5–9 mm at 1.2r, analytically band-limited). First draft was too subtle (`172` `F_rat = 1.39`); second draft made the scale descent unmistakably visible even at 140 px thumbnails (`156`: `4.77`, `150`: `4.02`, `159`: `2.52`, `172`: `1.96`). [Colour 300 px](evidence/scale-gallery-300px.jpg) · [Thumbnails](evidence/scale-thumbs.jpg) · [Horizons 2](evidence/scale-horizon-2.jpg) | **Kept** in `059-pull-v1`. |

---

## 4. Ring measurements (`057-exhibition-v1` vs `058-consumption-large-v1` vs `059-pull-v1`)

Measured on full portrait renders (`756 × 1069`) in concentric elliptical rings of each renderer's void radius (`17.94 mm` for `057`, `22.4 mm` for `058-large` and `059-pull-v1`). Targets: **`L_rat` (`1.0–1.5r / >8r`) ≤ 0.45**, **`F_rat` (`1.0–1.5r / >8r`) ≥ 2.0**, and **`>8r` luma ≥ 057**. All 6 proof seeds pass every target:

| Seed | Ring | 057 Luma | 058-L Luma | **059 Luma** | 057 Sat | 058-L Sat | **059 Sat** | 057 Freq | 058-L Freq | **059 Freq** |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **156** | `1.0–1.5r` | 0.218 | 0.190 | **0.084** | 0.744 | 0.591 | **0.454** | 0.078 | 0.066 | **0.168** |
| | `1.5–3r` | 0.282 | 0.234 | **0.167** | 0.786 | 0.702 | **0.621** | 0.031 | 0.027 | **0.050** |
| | `3–8r` | 0.339 | 0.293 | **0.321** | 0.814 | 0.788 | **0.774** | 0.020 | 0.018 | **0.020** |
| | `>8r` | 0.324 | 0.277 | **0.358** | 0.793 | 0.772 | **0.760** | 0.023 | 0.020 | **0.017** |
| | **Ratios** | `L=0.672` | `L=0.685` | **`L=0.235` ✓** | — | — | — | `F=3.48` | `F=3.25` | **`F=10.02` ✓** |
| **150** | `1.0–1.5r` | 0.376 | 0.262 | **0.119** | 0.709 | 0.513 | **0.430** | 0.068 | 0.061 | **0.169** |
| | `1.5–3r` | 0.390 | 0.296 | **0.218** | 0.736 | 0.605 | **0.571** | 0.045 | 0.044 | **0.079** |
| | `3–8r` | 0.396 | 0.313 | **0.361** | 0.781 | 0.713 | **0.746** | 0.039 | 0.038 | **0.038** |
| | `>8r` | 0.315 | 0.261 | **0.333** | 0.819 | 0.800 | **0.793** | 0.031 | 0.029 | **0.021** |
| | **Ratios** | `L=1.196` | `L=1.000` | **`L=0.357` ✓** | — | — | — | `F=2.19` | `F=2.14` | **`F=8.03` ✓** |
| **159** | `1.0–1.5r` | 0.177 | 0.169 | **0.076** | 0.832 | 0.700 | **0.574** | 0.111 | 0.108 | **0.180** |
| | `1.5–3r` | 0.300 | 0.261 | **0.195** | 0.810 | 0.707 | **0.629** | 0.052 | 0.057 | **0.098** |
| | `3–8r` | 0.389 | 0.327 | **0.359** | 0.765 | 0.741 | **0.731** | 0.042 | 0.044 | **0.043** |
| | `>8r` | 0.395 | 0.364 | **0.442** | 0.755 | 0.751 | **0.723** | 0.040 | 0.053 | **0.036** |
| | **Ratios** | `L=0.448` | `L=0.464` | **`L=0.172` ✓** | — | — | — | `F=2.75` | `F=2.02` | **`F=5.03` ✓** |
| **172** | `1.0–1.5r` | 0.371 | 0.254 | **0.111** | 0.732 | 0.510 | **0.442** | 0.066 | 0.057 | **0.150** |
| | `1.5–3r` | 0.380 | 0.268 | **0.201** | 0.726 | 0.570 | **0.556** | 0.052 | 0.055 | **0.083** |
| | `3–8r` | 0.412 | 0.326 | **0.353** | 0.746 | 0.697 | **0.710** | 0.051 | 0.047 | **0.040** |
| | `>8r` | 0.407 | 0.385 | **0.463** | 0.779 | 0.766 | **0.745** | 0.055 | 0.049 | **0.047** |
| | **Ratios** | `L=0.911` | `L=0.659` | **`L=0.241` ✓** | — | — | — | `F=1.20` | `F=1.16` | **`F=3.19` ✓** |
| **216** | `1.0–1.5r` | 0.460 | 0.313 | **0.131** | 0.743 | 0.540 | **0.379** | 0.084 | 0.060 | **0.152** |
| | `1.5–3r` | 0.553 | 0.417 | **0.285** | 0.715 | 0.607 | **0.503** | 0.041 | 0.048 | **0.100** |
| | `3–8r` | 0.622 | 0.520 | **0.578** | 0.722 | 0.658 | **0.651** | 0.050 | 0.042 | **0.044** |
| | `>8r` | 0.725 | 0.643 | **0.788** | 0.658 | 0.678 | **0.633** | 0.056 | 0.042 | **0.047** |
| | **Ratios** | `L=0.634` | `L=0.487` | **`L=0.166` ✓** | — | — | — | `F=1.49` | `F=1.43` | **`F=3.20` ✓** |
| **194** | `1.0–1.5r` | 0.221 | 0.171 | **0.088** | 0.850 | 0.665 | **0.599** | 0.095 | 0.070 | **0.164** |
| | `1.5–3r` | 0.280 | 0.213 | **0.163** | 0.855 | 0.712 | **0.680** | 0.035 | 0.036 | **0.065** |
| | `3–8r` | 0.321 | 0.263 | **0.301** | 0.842 | 0.747 | **0.761** | 0.033 | 0.031 | **0.033** |
| | `>8r` | 0.312 | 0.275 | **0.352** | 0.814 | 0.817 | **0.796** | 0.030 | 0.023 | **0.020** |
| | **Ratios** | `L=0.709` | `L=0.620` | **`L=0.249` ✓** | — | — | — | `F=3.14` | `F=3.02` | **`F=8.06` ✓** |

Full JSON: [combined6-metrics.json](evidence/combined6-metrics.json)

---

## 5. Fresh seed scan (`181–240`) & top-8 shortlist

Scanned all 60 seeds (`181–240`) in `059-pull-v1`:
- Full scan sheets: [181–200](evidence/scan-181-200.jpg) · [201–220](evidence/scan-201-220.jpg) · [221–240](evidence/scan-221-240.jpg) · [Records](evidence/scan-181-240-records.json)
- **Top 8 unlabelled contact sheet** (blind review): [Unlabelled contact sheet](evidence/scan-top8-unlabelled.jpg) · [Separate key](evidence/scan-top8-key.json) · [Labelled sheet](evidence/scan-top8-labelled.jpg)
- **Selected 2 new candidate proofs from 181–240:**
  - **Seed 216** (`A3`): Pure high-key solar gold & warm ochre strata collapsing into an abyssal black void (`L_rat = 0.166`, `F_rat = 3.20`), zero rainbow clutter, extraordinary gallery-distance pull.
  - **Seed 194** (`A1`): Cohesive nocturnal sapphire, cerulean, and turquoise stream (`L_rat = 0.249`, `F_rat = 8.06`), completely free of distracting warm/magenta corner accents.

---

## 6. Regression sweep (`121–180`)

Compared `058-consumption-large-v1` (left) vs `059-pull-v1` (right) across all 60 seeds (`121–180`):
- [121–140](evidence/pull-sweep-121-140.jpg) · [141–160](evidence/pull-sweep-141-160.jpg) · [161–180](evidence/pull-sweep-161-180.jpg) · [Records](evidence/pull-sweep-records.json)
- **Zero halos, zero muddy edge wedges, zero branch-cut seams, and zero non-black void pixels** across all 60 seeds (and all 60 scan seeds `181–240`).
- **Recurring hooks (`130`, `139`):** Baseline hooks remain intact with zero new secondary curls; outer warmth is restored and inner turns pull cleanly into dark filaments.
- **Weak contrast (`133`):** Outer violet and lower gold are brighter and inner separation improves, though dark inner-upper violet still makes it weaker than the proof picks (excluded).
- **Mud cleanup (`155`, `156`):** 058's muddy maroon-brown in `155` and dark umber edge wedge in `156` are completely resolved.
- **058 warm-AA preserved:** Zero regression of jagged warm contour hairlines (`141`) or white Voronoi crack lines (`156`, `150`, `159`, `155`).

---

## 7. Candidate A2 proofs (digital verification only)

All **6 candidate proofs** (`059-pull-v1`, default exhibition opening `[22.4, 1.06]` at `[0.5W, 0.56H]`, `t = 0.52`) are **4961 × 7016 px**, opaque **RGB**, **300 PPI**, embedded **sRGB ICC** (`20cef0dce67c...`), assembled from **15 non-overlapping tiles** with exact coverage, verified bit-for-bit against **22 independent seam-join patches** and **1 independent native horizon patch** (verified RGB `(0, 0, 0)` void interior). Nothing is called approved; the author chooses.

| Seed | Renderer | Opening (mm) | A2 PNG | Native Horizon | File SHA-256 (prefix) | Pixel SHA-256 (prefix) |
| --- | --- | --- | --- | --- | --- | --- |
| **Seed 156** | `059-pull-v1` | `[22.4, 1.06]` | [PNG](evidence/proofs/O_a72aa3e9618b_seed-156-r22.4_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/seed-156-r22.4-native-horizon.png) | `d04cba3da15f0cdf` | `5eb12e61f5d0c6be` |
| **Seed 150** | `059-pull-v1` | `[22.4, 1.06]` | [PNG](evidence/proofs/O_1a74c97c0afa_seed-150-r22.4_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/seed-150-r22.4-native-horizon.png) | `a44d2d330552818e` | `79ddce996e5dab34` |
| **Seed 159** | `059-pull-v1` | `[22.4, 1.06]` | [PNG](evidence/proofs/O_2a3f486a8796_seed-159-r22.4_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/seed-159-r22.4-native-horizon.png) | `2ec559f49fe21f08` | `fd1653da41b0c8d1` |
| **Seed 172** | `059-pull-v1` | `[22.4, 1.06]` | [PNG](evidence/proofs/O_5283cb892409_seed-172-r22.4_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/seed-172-r22.4-native-horizon.png) | `3104f41f0182f4f0` | `0c06f1fc8864334e` |
| **Seed 216** | `059-pull-v1` | `[22.4, 1.06]` | [PNG](evidence/proofs/O_a22392297014_seed-216-r22.4_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/seed-216-r22.4-native-horizon.png) | `286a915c88aeca97` | `dc972511d9f983c7` |
| **Seed 194** | `059-pull-v1` | `[22.4, 1.06]` | [PNG](evidence/proofs/O_f3f1fed2515e_seed-194-r22.4_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/seed-194-r22.4-native-horizon.png) | `c656d354482b8dd3` | `361971f70638d562` |

- [Proof overview](evidence/proofs/proofs-overview.jpg) · [Proof native horizons](evidence/proofs/proofs-horizons.jpg) · [Full manifest & checksums](evidence/proofs/manifest.json)

---

## 8. Where 058 is still better

- **Softer, quieter inner-lip continuity:** If the author prefers a calmer, unbroken band of dark pigment meeting the black ellipse without dramatic high-contrast filament tearing right at the lip (for instance on `Seed 156` or `Seed 159`), `058-consumption-large-v1` remains archived untouched.
- **More luminous inner-turn colour at 1:1:** Because `059-pull-v1` combines strong radial value descent with dark inter-filament gaps (`L(in) = 0.076–0.131`), the inner 1.0–1.5r ring is noticeably darker up close than `058-consumption-large-v1` (`0.169–0.313`). On a matte A2 ink print with limited shadow separation, `058`'s brighter inner pigment would hold slightly more visible hue inside the final turn.

---

## 9. Observed vs. suspected & checks not run

- **Directly observed:** All gallery sheets (colour and Rec. 709 greyscale), 4-scale crops (thumbnails, full portraits, native 640 × 640 horizons, native 1:1 lip and mid-spiral crops), 121–180 regression sweep, 181–240 scan, and 6 A2 proof overviews/horizons were visually inspected. All 6 proofs passed 15-tile coverage, 23 independent exact pixel patch checks, RGB `(0, 0, 0)` void interior, 300 PPI, embedded sRGB ICC, independent Chromium session determinism replay (`seed-156`, `seed-216`, 20 samples each), 120-seed finite inventory + final `Nothing` reconciliation, and `9/9` unit tests ([verification.json](evidence/verification.json)).
- **Suspected (not verified on physical paper):** Because `059-pull-v1` pushes inner-ring luminance down to `0.076–0.131` (approx. RGB 19–33), matte fine-art ink-on-paper black-point compression could soften the contrast between the dark inter-filament gaps (`~RGB 4–6`) and the opaque `RGB(0, 0, 0)` void ellipse slightly more than on an sRGB monitor. A single physical test strip of the horizon is recommended before full A2 printing.
- **Not run:**
  - Physical print proofing on exhibition paper/printer (digital verification only).
  - Interactive UI / accessibility audit (`experiments/059/index.html` is a headless render harness).
  - Re-rendering archived `049` late-time motion frames (unchanged static `t = 0.52` renderer).

---

## 10. Reproduce

Branch: `codex/pull-059` (branched from `codex/consumption-058` @ `63007de6f8d184729e20b86d5d310547e1ecef2b`).

Start local server from the `codex/pull-059` worktree:
```powershell
python -m http.server 8059 --bind 127.0.0.1
```

In a second terminal:
```powershell
node experiments/059/capture.mjs baseline
python experiments/059/review.py baseline
node experiments/059/capture.mjs studies --tag=funnel --slugs=seed-156,seed-150,seed-159,seed-172 --versions=057-exhibition-v1,058-consumption-large-v1,059-funnel-v1
python experiments/059/review.py studies funnel
node experiments/059/capture.mjs studies --tag=filament --slugs=seed-156,seed-150,seed-159,seed-172 --versions=058-consumption-large-v1,059-filament-v1
python experiments/059/review.py studies filament
node experiments/059/capture.mjs studies --tag=thinning --slugs=seed-156,seed-150,seed-159,seed-172 --versions=058-consumption-large-v1,059-no-depletion-v1,059-thinning-v1
python experiments/059/review.py studies thinning
node experiments/059/capture.mjs studies --tag=scale --slugs=seed-156,seed-150,seed-159,seed-172 --versions=058-consumption-large-v1,059-scale-v1
python experiments/059/review.py studies scale
node experiments/059/capture.mjs studies --tag=voidsize --slugs=seed-156,seed-150 --versions=059-pull-17.94-v1,059-pull-v1
python experiments/059/review.py studies voidsize
node experiments/059/capture.mjs scan 059-pull-v1 --start=181 --end=240
python experiments/059/review.py scan --top8=seed-194,seed-200,seed-216,seed-220,seed-223,seed-227,seed-237,seed-238
node experiments/059/capture.mjs studies --tag=combined6 --slugs=seed-156,seed-150,seed-159,seed-172,seed-216,seed-194 --versions=057-exhibition-v1,058-consumption-large-v1,059-pull-v1
python experiments/059/review.py studies combined6
node experiments/059/capture.mjs sweep 058-consumption-large-v1 059-pull-v1
python experiments/059/review.py sweep pull-sweep
node experiments/059/capture.mjs proof seed-156:059-pull-v1 seed-150:059-pull-v1 seed-159:059-pull-v1 seed-172:059-pull-v1 seed-216:059-pull-v1 seed-194:059-pull-v1
python experiments/059/proofs.py
node experiments/059/capture.mjs replay seed-156:059-pull-v1 seed-216:059-pull-v1
node experiments/059/verify.mjs
node --test --test-isolation=none tests/simulation.test.mjs experiments/041/genesis.test.mjs
```

# O · Experiment 052 | Gravitational Depth

**Recommended direction · E2, Integrated Intake.** Let a few seams take a short route into the black while the surrounding pigment travels farther around it. Vermilion Plume and Seed 150 show this best. Keep D as an alternate for works such as Teal Fault, where its wider, rougher pigment edges carry more of the composition.

The opening sits at 50% of the page width and 56% of its height. Its size and silhouette are shared across every 052 seed and treatment.

[Print shortlist](evidence/final/shortlist.jpg) · [Native A2 crops](evidence/final/native-details.png) · [Iteration and reference study](ITERATION_REPORT.md)

## Compare the works

| Set | Sheets |
| --- | --- |
| Static treatments | [Named works](evidence/final/treatments-1.jpg) · [Moment and seeds 136, 152](evidence/final/treatments-2.jpg) · [Seeds 160, 162, 168](evidence/final/treatments-3.jpg) |
| Matched history | [1](evidence/final/matched-history-1.jpg) · [2](evidence/final/matched-history-2.jpg) · [3](evidence/final/matched-history-3.jpg) |
| Unlabelled history | [1](evidence/final/unlabelled-1.jpg) · [2](evidence/final/unlabelled-2.jpg) · [3](evidence/final/unlabelled-3.jpg) · [Key](evidence/final/unlabelled-key.json) |
| Event horizon | [1](evidence/final/opening-1.jpg) · [2](evidence/final/opening-2.jpg) · [3](evidence/final/opening-3.jpg) |
| Full automatic sweeps, seeds 121–180 | [B](evidence/final/sweep-b.jpg) · [D](evidence/final/sweep-d.jpg) · [E](evidence/final/sweep-e.jpg) · [E2](evidence/final/sweep-e2.jpg) |

The historical sheets pair all nine records with 047 Hybrid, 048 Native, 048 Reprojected, 050, and 051 E. New and historical captures use the same origin, seed, harmony, composition setting, and Everything time of `0.52` within each row. The new renderers use two ways of placing that pigment. A, B, and C use 048's bank inventory. D, E, and E2 use the archived pigment territories behind 047.

## Print masters

Each master is an opaque **4961 × 7016 px** PNG at **300 PPI**, with an embedded **sRGB ICC** profile. The proof sheet shows 440 × 440 px crops taken directly from the masters.

| Work | Treatment | A2 PNG | Reproduction record |
| --- | --- | --- | --- |
| Vermilion Plume | E2 | [Download](evidence/final/a2/O_c3848f27ccdd_seed-305572_t-0.52_4961x7016.png) | [Genesis and settings](evidence/final/records/vermilion-plume.json) |
| Orange Descent | E | [Download](evidence/final/a2/O_9bfecb4df049_seed-968840_t-0.52_4961x7016.png) | [Genesis and settings](evidence/final/records/orange-descent.json) |
| Teal Fault | D | [Download](evidence/final/a2/O_a42d930f7879_seed-19_t-0.52_4961x7016.png) | [Genesis and settings](evidence/final/records/teal-fault.json) |
| Seed 150 | E2 | [Download](evidence/final/a2/O_c4e904706ea9_seed-150_t-0.52_4961x7016.png) | [Genesis and settings](evidence/final/records/seed-150.json) |

The remaining shortlist records are [Moment 39236](evidence/final/records/moment-39236.json), [Seed 169](evidence/final/records/seed-169.json), and [Seed 178](evidence/final/records/seed-178.json). The [print manifest](evidence/final/print-exports.json) holds individual previews, crop coordinates, checksums, and tile-join results. The [render verification](evidence/final/verification.json) records 294 new stills, 45 historical stills, 15 archive fingerprint matches, and a replay check for each new treatment.

## Reproduce the evidence

From the 052 checkout, start the local capture server. The static `index.html` exposes a canvas renderer to Chromium for the evidence scripts.

```powershell
python -m http.server 8052 --bind 127.0.0.1
```

In another terminal in the same checkout, run the scripts below. They use the project's existing Playwright Chromium and Pillow. `O_PLAYWRIGHT_MODULE` can point to a different Playwright entry module, and `O_052_URL` can override the local server address. The capture manifests include the GPU renderer. The raster comparisons were made in Chromium using ANGLE on NVIDIA Vulkan. Raw captures and A2 tiles go into the ignored `work/` folder.

```powershell
node experiments/052/capture.mjs round1
python experiments/052/sheets.py round1
node experiments/052/capture.mjs round2
python experiments/052/sheets.py round2
node experiments/052/capture.mjs round3
node experiments/052/capture.mjs sweep
node experiments/052/capture.mjs refine
python experiments/052/sheets.py round3
python experiments/052/sheets.py sweep
node experiments/052/print.mjs
python experiments/052/proofs.py
node --test --test-isolation=none tests/simulation.test.mjs experiments/041/genesis.test.mjs
```

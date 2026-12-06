# O · Experiment 055 | Final Polish

**Study A was selected for the four A2 prints as renderer `055-a2-v1`.** Four quarter-pixel samples of the approved 053 C pigment field are averaged in linear light. The existing antialiased silhouette is held at the event horizon. All four records retain their archived Genesis data, seed, settings and Everything state at `t = 0.52`. The 053 C masters and records remain under [Experiment 053](../053/ITERATION_REPORT.md).

## What the native studies showed

| Study | Native A2 result | Disposition |
| --- | --- | --- |
| A · Sampling only | Fine traces and flecks break less often in Teal Fault’s copper, Seed 122’s blue and Seed 172’s gold. Engraved lines, coarser grains and irregular pigment edges remain visible. | Adopted at 2×2. The 4×4 and adaptive references had modest additional gains around the most compressed flecks. |
| B · Grain shape | Shortens strongly stretched granules at their existing centers. Seed 122’s resolved blue marks change visibly while Seed 159’s broad orange bands remain. | Excluded to preserve the approved grain shapes. |
| C · Sampling and grain shape | Carries A’s edge improvement and B’s shorter marks. The broad areas that motivated the material treatment still show the same stretched bands and some hard joins. | Excluded. |

The sampling improvement is visible across warm and cool pigment. The contour and grain layer probes identify different sources of dotted tracing and broken flecks. Some longer colored bands survive in the pigment-body view. The hard edges in Seeds 122 and 159 coincide with material shading and survive the contour and grain probes. Their exact causes are unresolved. They remain part of the same pigment territories in the print masters. The material review used [047 Hybrid](../047/evidence/studies/finalists.jpg) as a reference for irregular edges and grain.

[Native warm pigment](evidence/warm.png) · [Native event horizons](evidence/horizon.png) · [Native transitions](evidence/transitions.png) · [Whole artworks](evidence/whole.png) · [Full studies and per-artwork grids](STUDY_REVIEW.md)

## Regression sweep

All **60 seeds from 121 through 180 passed**. The archived 053 previews reproduced byte for byte and retained their recorded intake paths. Study A retained the zero-black pixels. The secondary seeds also have matched native horizon and reduced whole-artwork comparisons.

Seed 178 exceeded the reduced-preview screening threshold at the 95th percentile. We rendered both versions across the full A2 raster, reduced them in the same way, and applied the same low-frequency limits. The mean absolute difference was 0.114 RGB levels out of 255 and the 95th percentile was one level, within the two-level limit. We kept the same renderer and screening thresholds.

[121–140](evidence/regression-121-140.jpg) · [141–160](evidence/regression-141-160.jpg) · [161–180](evidence/regression-161-180.jpg) · [Seed 178 native follow-up](evidence/regression-native-178.png) · [Sweep records and measurements](evidence/regression.json)

## Verified A2 masters

| Artwork | Native A2 PNG | Reproduction record |
| --- | --- | --- |
| Teal Fault · Seed 19 | [PNG](evidence/final/a2/O_69422672f3c6_seed-19_t-0.52_4961x7016.png) | [Record](evidence/final/records/teal-fault.json) |
| Seed 122 | [PNG](evidence/final/a2/O_4960aeb48001_seed-122_t-0.52_4961x7016.png) | [Record](evidence/final/records/seed-122.json) |
| Seed 159 | [PNG](evidence/final/a2/O_cdd3a174cd24_seed-159_t-0.52_4961x7016.png) | [Record](evidence/final/records/seed-159.json) |
| Seed 172 | [PNG](evidence/final/a2/O_709e7c658148_seed-172_t-0.52_4961x7016.png) | [Record](evidence/final/records/seed-172.json) |

Each master is a native 4961 × 7016 pixel opaque RGB PNG with 300 PPI metadata and embedded sRGB. The 60 tiles replayed exactly in a separate Chromium session. Independently rendered patches matched the assembled rasters at 88 sampled tile joins and all four event horizons. Checks covered complete raster coverage, the four outer edges, PNG integrity, opacity, the ICC profile, and file and pixel SHA-256 fingerprints. The reference 053 masters replayed pixel for pixel in the same environment.

[Master overview](evidence/final/masters.jpg) · [Print verification manifest](evidence/final/print-exports.json) · [52 exact study-to-master crop matches](evidence/final/study-to-master.json) · [053 baseline replay](evidence/baseline-replay.json)

## Physical proof

The one-page A4 landscape sheet contains eight crops embedded losslessly at native print scale. It includes a 50 mm scale check, black and recessed pigment, warm passages, saturated magenta, cyan, turquoise, gold, and broad warm texture. The scale, RGB profile and crop pixels passed digital verification. Approval of ink density, shadow separation and material detail requires a physical proof on the intended printer and paper.

[A4 print test](evidence/final/O-055-print-test-A4.pdf) · [Print production note](PRINT_PRODUCTION.md) · [Test sheet verification](evidence/final/print-test.json)

## Reproduce

Run the capture server from this checkout with `python -m http.server 8055 --bind 127.0.0.1`. Use Chromium with the archived GPU settings, Pillow and NumPy for the raster checks, and the bundled ReportLab and pypdf runtime for the PDF. The PDF script embeds Arial from the Windows Fonts folder. Set `O_PRINT_FONT_DIR` if those font files are in another directory.

```powershell
$env:O_053_URL = 'http://127.0.0.1:8055'
node experiments/055/print.mjs sweep
node experiments/055/print.mjs diagnose 178
python experiments/055/print_proofs.py sweep
node experiments/055/print.mjs export
node experiments/055/print.mjs replay
python experiments/055/print_proofs.py masters
python experiments/055/print_test.py
```

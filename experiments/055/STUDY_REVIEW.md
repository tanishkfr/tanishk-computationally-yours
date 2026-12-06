# O · Experiment 055 | Renderer review

**Study A with 2×2 sampling advanced to print verification.** The approved 053 C records are the source for every comparison.

## Matched comparisons

| What to look at | Evidence |
| --- | --- |
| Copper, amber, blue and gold grain | [Native A2](evidence/warm.png) · [2× enlargement](evidence/detail-2x.png) · [Difference maps](evidence/differences.png) |
| Black opening and tight inner turns | [Native A2 horizons](evidence/horizon.png) |
| Hard pigment boundaries | [Matched native crops](evidence/transitions.png) · [Layer probes](evidence/boundary-probes.png) |
| Grain and fine contour diagnosis | [Layer probes](evidence/layer-probes.png) · [Sampling alternatives](evidence/sampling.png) |
| Foreground, middle distance and broad pigment | [Teal Fault](evidence/grid-teal-fault.png) · [Seed 122](evidence/grid-seed-122.png) · [Seed 159](evidence/grid-seed-159.png) · [Seed 172](evidence/grid-seed-172.png) |
| Whole images and sampled print seams | [Reduced whole-artwork views](evidence/whole.png) · [Native tile joins](evidence/tile-joins.png) |
| Secondary seeds 126, 137, 148, 157, 164, 166, 176, 178 | [Native horizons](evidence/secondary-horizons.png) · [Reduced whole-artwork views](evidence/secondary-whole.png) |

Open each native comparison at 100% to view one image pixel per display pixel. The nine grid positions per artwork are the centers of a regular 3×3 division of the A2 raster. The horizon, warm passage, transition and tile join use fixed additional coordinates listed in the [measurements](evidence/synthesis-measurements.json).

## Findings

- **Study A · Sampling only.** Four quarter-pixel offsets render the archived pigment shader at the original output footprint. Averaging in linear light reconnects fine marks and reduces stair-stepping. The clearest gains are on Teal Fault’s copper arc, the cool flecks in Seed 122 and the gold seam in Seed 172. The continuous engraved marks remain visible. The protected silhouette pixels match 053 exactly.
- **Study B · Material detail.** The probe that mutes contours removes the thin tracing lines. The grain probe removes both broken edges and resolved pigment marks. The grain candidate measures local stretching in the original grain coordinate field and shortens strongly elongated grain marks around their existing centers. It changes visible blue marks in Seed 122 while the larger orange bands in Seed 159 persist. Those bands are also visible in the pigment-body probe. The grain-field stretch map measures the ratio between the strongest and weakest local coordinate changes. Bright areas have greater directional stretch. That association does not identify the contribution of each noise term.
- **Study C · Combined candidate.** Study C carries over the sampling gain and the shorter grain shapes. The shorter forms are most evident in Teal Fault’s copper and Seed 122’s blue. They give up some of the existing material character without resolving the broader orange formations.
- **Boundaries.** Study A reduces pixel stair-stepping along several traces. The longer hard red–orange edge in Seed 159 and yellow shelf in Seed 122 survive both the contour and grain probes and recede in the pigment-body view. The evidence points to material shading at those joins. The body probe removes multiple mechanisms together, so it does not establish the precise cause of each edge.

In the four native comparison crops on the sampling sheet, Study A reduces the mean absolute RGB difference to the 4×4 reference by 70% for Teal Fault, 60% for Seed 122, 11% for Seed 159, and 61% for Seed 172. The 4×4 and adaptive references provide a modest additional edge improvement in the Teal Fault crop. The adaptive comparison uses an already-rendered 4×4 reference to estimate where denser sampling helps. The grain-coverage experiment integrates only the narrow grain edges and misses contour aliasing elsewhere.

## Digital checks

- All four 053 A2 masters replayed pixel for pixel, including all 60 tiles, four overlap patches and four horizon patches. [Baseline replay](evidence/baseline-replay.json)
- A and C matched overlapping renders pixel for pixel at the sampled tile junction in each primary artwork. All candidates used the original void geometry and intake path. In the four reduced whole previews, the mean low-frequency RGB difference for A stayed below 0.22 levels out of 255. [Measurements](evidence/synthesis-measurements.json)
- A separate Chromium launch reproduced all 36 tested sample fingerprints across A, B and C. [Study records and replay](evidence/study-replay.json)

The [final iteration report](ITERATION_REPORT.md) records the sweep, native print exports and physical test sheet.

## Replay the comparisons

From this checkout, start the static server with `python -m http.server 8055 --bind 127.0.0.1`. Use the existing project Chromium, Pillow and NumPy environment.

```powershell
$env:O_053_URL = 'http://127.0.0.1:8055'
node experiments/053/print.mjs replay
python experiments/055/review.py baseline
node experiments/055/capture.mjs sampling
node experiments/055/capture.mjs material
node experiments/055/capture.mjs synthesis
python experiments/055/review.py synthesis
node experiments/055/capture.mjs replay
```

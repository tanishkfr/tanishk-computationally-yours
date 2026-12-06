# O · Experiment 054 | Event Horizon

## Recommendation

**Retain 053 C, Infinite Descent, for the four A2 prints.** The shortlisted works remain Teal Fault and Seeds 122, 159, and 172. Study C visibly cleans some dotted marks and gives Seed 159 a clearer final approach. Across the four works, the foreground still lacks the irregular mass of 047, and the change in absorption is inconsistent. The following comparisons are digital proofs made from native A2 crops and matched lower-resolution whole images. No 054 masters were exported.

Baseline `b46e244`. Every matched pair uses the same Genesis record, seed, pigment inventory and configuration at `t = 0.52`. The 053 C shader, 047 Hybrid pigment edges, 048 Reprojected scale progression, and 052 B/E/E2 spatial comparisons established the reference. [053 archive](../053/ITERATION_REPORT.md) · [047 finalists](../047/evidence/studies/finalists.jpg) · [048 topology](../048/evidence/topology.jpg) · [052 horizon](../052/evidence/final/opening-3.jpg) · [Radix’s Inspirals](https://radixart.io/work-inspirals.html)

## Round 1 · Diagnose the warm artifacts

The four replayed warm patches match the archived 053 A2 PNGs pixel for pixel. Moving the sampling position by a quarter pixel in four directions changed the spacing and strength of the smallest copper, amber and cool flecks. Averaging the four samples reduces the broken edges without materially changing the shape of the pigment banks. [Subpixel comparison](evidence/round-1/sampling.png) · [Coordinates and fingerprints](evidence/round-1/sampling.json)

Two shader probes isolate the marks. Muting thin contours removes the narrow light and dark tracing lines. Muting granular accents removes the fleck-shaped breaks, especially in Teal Fault’s copper and Seed 172’s gold, and also removes larger grains worth keeping. Some broader abrupt boundaries persist through both probes. The experiment establishes subpixel sampling as a contributor to broken edges and identifies the two material layers that draw them. It leaves the cause of every broad hard edge open. The coverage treatment measures how far apart adjacent pixels land in the pigment field, then adjusts the narrow masks. The broad color fields use the original shading. [Material-layer comparison](evidence/round-1/warm.png)

## Round 2 · Compare intake and matter

**A · Stronger Intake.** A bends the existing seam close to the void and brings its two flanks together. Seed 159’s blue tip enters more directly. Teal Fault’s copper and magenta meet the black a little lower on the right. Seed 172’s gold moves down the rim and still reads as a short shoulder at native size. Seed 122 changes only slightly. The long spiral remains legible in all four.

**B · Richer Matter.** A seeded displacement varies the existing foreground pigment edges and grain. Teal Fault gains some irregularity in its darker turquoise edge and Seed 159’s orange marks vary in width. In Seed 122 the foreground remains strongly striated. The coverage treatment also softens resolved cobalt edging in Seed 159. This limits the material gain compared with 047.

[Four matched compositions](evidence/round-2/full.jpg) · [Horizon crops](evidence/round-2/horizon.png) · [Warm crops](evidence/round-2/warm.png) · [Foreground crops](evidence/round-2/foreground.png)

## Round 3 · Final Synthesis

C combines a slightly gentler final bend with a smaller foreground displacement. It adds restrained tonal variation inside the broad pigment and reduces the coverage correction there. The 12 matched works retain their spiral paths and the fixed black opening. In the additional seeds, Seed 137 keeps its broad asymmetric return, Seed 164 keeps its compressed middle turns, and Seed 178 still wraps noticeably around the opening.

| Priority work | What the native proofs show |
| --- | --- |
| Teal Fault | The copper is less brittle and fine light tracing below the void recedes. The broad current keeps its shape, with only a small gain in irregularity. |
| Seed 122 | Fine dark tracing in the amber and breaks in the cool grains diminish. The warm-to-cool edge still has abrupt steps, and some of the original engraved detail is lost near the rim. |
| Seed 159 | The blue tip leads into the black more clearly and the progression of spiral scales holds. The orange passage still includes long, even bands and a hard edge against the neighboring red. |
| Seed 172 | The thin gold stream still supports the quiet composition. Its flecks are less brittle, while the last patch of gold looks broader against the black. |

The surface improvement is clearest where the original marks broke into dots. The revised horizon and foreground do not make a clear collection-wide improvement together. The 054 studies are useful evidence for future work. The four approved 053 reproduction records remain the print shortlist.

[Priority works](evidence/round-3/sweep-1.jpg) · [Seeds 126, 137, 148, 157](evidence/round-3/sweep-2.jpg) · [Seeds 164, 166, 176, 178](evidence/round-3/sweep-3.jpg) · [Warm crops](evidence/round-3/warm.png) · [Horizon crops](evidence/round-3/horizon.png) · [Foreground crops](evidence/round-3/foreground.png)

## Reproduce the proofs

From the repository root, run the static server and then use the installed 053 Playwright and Pillow environment in a second terminal. The proof captures use A2 page coordinates of 4961 × 7016. The comparison script writes cropped rasters and preview images only.

```powershell
python -m http.server 8054 --bind 127.0.0.1
```

```powershell
$env:O_053_URL = 'http://127.0.0.1:8054'
node experiments/054/capture.mjs diagnose
python experiments/054/sheets.py
foreach ($round in 1, 2, 3) {
  node experiments/054/compare.mjs $round
  python experiments/054/sheets.py $round
}
node experiments/054/compare.mjs verify
python experiments/054/sheets.py verify
```

[Round 1 capture records](evidence/round-1/captures.json) · [Round 2 capture records](evidence/round-2/captures.json) · [Round 3 capture records](evidence/round-3/captures.json) · [Digital proof verification](evidence/round-3/verification.json)

# 026 — Material, Light and Depth

This is a separate raster study on `o/visual-development`. Experiment 025 and the production Press remain intact. Open `/experiments/026/` from a local web server at the repository root.

## What the code does

The seed creates a finite inventory in source space. The same source coordinates control colour, arrival, material identity, cavities, facets, pigment ridges and veins. The flow moves those properties toward O; a projected bowl compresses marks near its edge. The surface normal combines material relief and the bowl slope under one directional light. Consumed sample colours enter a weighted 24-bin memory, which colours the final thin trace. This is an artistic construction, not a fluid or astrophysical simulation.

The four materials can be inspected separately with `?material=0`, `1`, `2` or `3` appended to the local study URL. `?mono=1` removes colour for the depth check; `?light=right` reverses the study light. These URL studies do not change the six primary prints. `?fast=1` is an approximate inverse-map comparison and is not the default render path.

## Review evidence

- [025 left, 026 right](comparison-025-026.jpg) holds seed 1, time 0.60, full spectrum and default controls. Their underlying flow and horizon rules differ, so this is an artwork comparison.
- Three visible passes: [early material field](pass-a-hero.png), [projected bowl](pass-b-hero.png), and the [integrated hero](primary-04.jpg).
- [Four isolated material studies](materials-sheet.jpg), close views of [membranes](detail-membrane.jpg), [crystal](detail-crystal.jpg), [pigment](detail-pigment.jpg) and [veins](detail-network.jpg), the [depth range](depth-sheet.jpg), [monochrome depth range](monochrome-depth-sheet.jpg), [two light directions](lighting-sheet.jpg) and [eight seeds](seeds-8.jpg).
- [Six-print collection](primary-series.jpg) and [gallery mockup](gallery-wall.png). All six use seed 1 and one set of controls. Times are **0, 0.12, 0.27, 0.60, 0.84 and 1.00**. Exact states are in [settings.json](settings.json).
- Native A2 prints are `a2-primary-01.jpg` through `a2-primary-06.jpg`, each 4961 × 7016 pixels with 300 PPI JFIF density metadata. [A2 proof sheet](a2-proof-series.jpg) is downsampled from those exports. The [hero detail](a2-hero-detail.jpg) and [025/026 detail comparison](a2-comparison-detail.jpg) show actual native pixels. A screen proof is not a physical print proof.
- [24-second motion review](primary-motion-review.mp4) contains 720 frames at 30 fps. Its [12-frame contact](motion-contact.jpg) shows the arc. It is rendered offline; it does not imply live 30 fps interaction.

## Reproduce and check

From the repository root, start a local HTTP server on port 8000. Then run `node experiments/026/collection.mjs`, `node experiments/026/review.mjs`, `node experiments/026/monochrome-study.mjs`, `node experiments/026/verify.mjs`, `node experiments/026/export-a2.mjs all`, `node experiments/026/verify-exports.mjs`, `node experiments/026/make-a2-proof.mjs` and `node experiments/026/make-sheets.mjs`. The browser scripts use the same locally installed Playwright path as 025. `node experiments/026/benchmark.mjs` compares 025, exact 026 and the approximate flow; `node experiments/026/gpu-probe.mjs` reports the browser's WebGL2 adapter. `node experiments/026/capture-motion.mjs` renders the 24-second motion master through FFmpeg.

The 026 artwork is **not selected as an exhibition final**. Its material regions separate better than in 025, but crystalline facets and branching networks remain too subtle; some areas still read as a coloured map. The bowl is clearer in monochrome, yet is not as sculptural as the second reference. Interactive speed is still inadequate: exact 420 × 594 redraws measured 1.92–2.29 seconds in the final browser benchmark. The critical assessment is in the Round 9 section of [ITERATION_REPORT.md](../../ITERATION_REPORT.md).

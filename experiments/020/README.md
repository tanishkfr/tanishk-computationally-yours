# 020 — Living Flow

020 is a separate raster experiment and experimental Press preview. It does not change the production Press, plotter SVG, or GitHub Pages site. Open `/experiments/020/` from a local server at the repository root.

## What moves

A seed creates a finite field of overlapping pigment colonies. The same source coordinates set colour bands, grain, fissures, calm areas, birth times, and etched marks. A continuous map moves those coordinates toward O. Matter farther from O turns at a different angular speed, while local seeded eddies and periodic angular terms shear its internal boundaries. The source texture moves with the field. Etched marks use the same map and are clipped outside the horizon.

The four composition choices alter how colonies enter the **same** flow rule: a sweep, opposing currents, a partial vortex, or several connected arms. `Seeded` cycles these behaviours across seeds. Seed 1 is a sweep, 2 a collision, 3 a vortex, and 4 a fracture.

Consumption is counted from source samples on a fixed six-unit grid. At each requested time, born samples whose mapped position is inside O count as consumed. O's radius responds to that count: `13 + 97 × (consumed / total)^0.4`. A sample that reaches O before its birth remains waiting, then is consumed when it is born. At time 1 all samples have arrived and entered O. This is an artistic sample inventory, not conserved fluid mass or a physical gravity simulation.

## Review

- [015 · 019 · 020 comparison](comparison-015-019-020.jpg), seed 1, time 0.68, ember/verdigris.
- [Eight seeds](seeds-8.jpg), time 0.68, ember/verdigris.
- [Six palettes](palettes-6.jpg), seed 1, time 0.68.
- [Fourteen narrative moments](narrative-14.jpg), seed 1, ember/verdigris.
- [Continuous motion](continuous-motion.gif): 41 evenly spaced renders from 0 to 1, sampled at 10 fps over 4.1 seconds; the GIF merges three identical ending frames. [Frame contact](motion-contact.jpg).
- [Close views](detail-1.jpg) and [seed 3 close view](detail-3.jpg), cropped from procedural 1260 × 1782 renders of [seed 1](native-seed-1.png) and [seed 3](native-seed-3.png).
- [Experimental Press desktop](press-desktop.png) and [390 px](press-390.png) / [320 px](press-320.png) layouts.

The review JPEGs are below 700 KB; the PNGs preserve the rendered pixels. The default interface settings are seed 1, time 0.68, seeded composition, ember/verdigris, and all six numeric controls at 1. Playback renders at 210 × 297 for responsiveness; still previews use 420 × 594 or 630 × 891. The larger export path renders 1260 × 1782 procedural pixels rather than enlarging a small screenshot. Exports contain only the canvas artwork.

For local evidence regeneration, run `node experiments/020/capture-evidence.mjs`, `node experiments/020/capture-motion.mjs`, then `python experiments/020/make-evidence.py` while the root server is available at port 8000. The capture scripts use the same pinned Playwright path as experiment 019. `node experiments/020/verify.mjs`, `node experiments/020/verify-controls.mjs`, and `node experiments/020/check-interface.mjs` run the technical and UI checks.

## Limits

This is a CPU-rendered Canvas study. Playback reduces resolution and is slower than the offline 10 fps motion GIF on the tested machine. The 1260 × 1782 PNG is a larger raster study, not a certified A2 300 PPI print. There is no plotter geometry, paper test, resin export, or fluid-physics claim. The near-horizon texture can still read as radial in some crops; the eight seeds share a central O even when their larger silhouettes differ. Palette and final artistic direction remain the student's choice.

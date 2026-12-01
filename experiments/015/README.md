# 015 — Living material: selected candidate

This synthesis keeps the irregular pigment field from 013, the fine material-bound marks from 014, and the dark ground. Pigment emerges from the dense interior of each seeded area toward its edge. O bends and compresses that material, then consumes the sampled source points. The field has a finite bounded source area. The counter uses a regular sample of that area: waiting + visible + consumed is constant for a seed. It is an **artistic inventory of source samples**, not a claim of physically conserved fluid mass.

The image is built by looking backwards through the inward deformation map to find the original pigment coordinate for each screen pixel. The original coordinate sets the colour, eroded boundary, grain and etching. A point entering O is omitted from the image and counted as consumed. At time 1 the inward map takes every material sample into O; the ending follows exhaustion of this finite source field. The inverse map is approximate, so this is a designed deformation rather than a fluid solver.

## Review images

- [Four seeds](contact.jpg), [eight moments of seed 1](sequence.jpg), and [three palettes](palettes.jpg) are each under 700 KB.
- Full 1260 × 1782 pixel compositions: [seed 1](full-seed-1.png), [seed 3](full-seed-3.png), [seed 4](full-seed-4.png).
- Close views: [seed 1](detail-1.jpg), [seed 3](detail-3.jpg), [seed 4](detail-4.jpg).
- [The local study](index.html) accepts seed, time and palette and downloads a review PNG. Defaults are seed 1, time 0.76, ember / verdigris.

## Critique and limits

The strongest frames have a broad irregular silhouette, layered warm and cool pigment, rough internal boundaries, and a legible absence. Seeds change the overall shape instead of merely rotating a cluster. The dark ground gives the colour more depth than the warm paper trial. The work feels closer to a fine art print than 011's isolated tiles, but it is still a candidate for the student's judgement, not a final artistic decision.

The ending becomes visually quiet before the last moment; the strongest richness is around 0.6–0.76. Some fine grain looks digital at full resolution, and the short etched strokes can disappear at page scale. The inward map is analytical, not a fluid simulation; a larger physical print and a continuous motion review have not been tested. The 1260 × 1782 PNGs are review files, **not** the Press's 300 PPI archival export. No SVG or pen layers were added to the Press.

Run a local HTTP server from the repository root and open `/experiments/015/`. `node experiments/015/capture.mjs` captures the browser images and checks repeatability, seed variation, fixed sampled inventory, monotonic consumption and exhaustion. `make-evidence.py` assembles the small review sheets with Pillow.

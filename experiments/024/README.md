# 024 — Broken pigment

This is a material and colour refinement of [023](../023/README.md), kept as a separate study. Open `/experiments/024/` on a local server. The production Press and its GitHub Pages deployment are unchanged.

The finite, seeded brush inventory, six-stage 22-second movement, and growing O are the same as 023. The brush now leaves short, uneven pigment sections and source-locked dry deposits over a thinner wash. Dark pools are intermittent. The default is liquid gold: plum carries much of the large gesture, ochre carries the countergesture, and pale/teal marks remain accents. Broad strokes enter later and load more gradually in discovery. These are procedural drawing rules, not scanned brushes, imported paintings, AI imagery, or a fluid simulation. The small deposits are render detail attached to the 4,900 default material samples, not additional simulated matter.

## Review

- [Eight seeds](seeds-8.jpg), [five palettes](palettes-5.jpg), [four composition modes](compositions-4.jpg), [all eight numeric controls at minimum/default/maximum](controls-8.jpg). These controls are compared at seed 1 and time 0.62.
- [015 / 019 / 020 / 023 / 024](comparison-015-019-020-023-024.jpg) at seed 1 and time 0.68. The earlier studies use ember, 023 electric ink, and 024 liquid gold; the comparison tests visual character, not a controlled palette study.
- [Native compositions](native-seed-1.png), [seed 3](native-seed-3.png), [seed 6](native-seed-6.png), with [close crops](detail-seed-1.png), [seed 3](detail-seed-3.png), [seed 6](detail-seed-6.png).
- [Fifteen-moment narrative](narrative-15.jpg), [motion contact](motion-contact.jpg), [22-second 30 fps MP4](living-painting-30fps.mp4), [settings and control ranges](settings.json).
- Experimental Press at [desktop](press-desktop.png), [390 px](press-390.png), [320 px](press-320.png); [direct A2-sized raster export](a2-seed-1.png) at 4961 × 7016 pixels.

The JPEG review sheets are under 700 KB. The A2-sized file is a native procedural raster and has no embedded PPI metadata or print test. The experimental pigment has no plotter-compatible SVG. The browser PNG download includes the seed, time, palette, composition, controls and pixel dimensions in its name.

## Technical and artistic judgement

`node experiments/024/verify.mjs` checks 24 parameter/seed cases at 41 timeline points each, monotonic consumption and horizon, repeatable seeking, different seeds, responsive layout, presentation, playback, and page errors. It passed all 984 ledger states. At seed 1/time 0.62, 287 of 4,900 samples are consumed and the horizon is 39.5 drawing units; all are consumed at time 1. The interactive 420 × 594 preview measured 40.5 redraws/s over the final automated 3-second playback sample on this machine. The offline render has 660 individually rendered frames at 30 fps and 840 × 1188 pixels. These measurements do not guarantee the same rate on other devices.

024 has a clearer dominant colour, more dry-brush variation and stronger scale hierarchy than 023. Several individual frames are more compelling as images. The close crop is still visibly composed of polygons and small digital slashes. The perfect dark rim still feels imposed in places, and the end can feel more like technical exhaustion than emotional loss. This is an improvement and an alternative for the student to judge, **not** a claim that the desired collectible painting standard has been reached.

The actual reference URLs and the principles studied are recorded in [023's reference notes](../023/REFERENCES.md). No reference artwork is copied into the render.

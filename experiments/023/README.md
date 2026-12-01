# 023 — Living painting

023 combines 021's seeded brush identities with 022's composition and colour families, then gives the painting a 22-second six-stage arc. The experimental Press is at `/experiments/023/` on a local server. The production Press, its plotter SVG and the main Pages deployment remain unchanged.

## What is finite

At default settings, 35 source strokes carry 4,900 material samples. Each sample has a fixed position across the width of a stroke and a fixed arrival time. The transport rule decreases every sample's distance from O while changing its angle by spatially varying, seeded flow. Once a born sample reaches the growing horizon, it cannot leave it. O grows from 17 to 110 drawing units as the consumed share rises. At time 1, all 4,900 samples are consumed. The extra pigment strips, bristles and dry marks are render samples attached to these strokes; they are not extra simulated matter. This is an artistic movement rule, not a fluid or gravitational simulation.

The phases are silence (0–0.1), discovery (0.1–0.24), attraction (0.24–0.45), ecstasy (0.45–0.72), destruction (0.72–0.875) and isolation (0.875–1). Interactive playback maps the full interval to 22 seconds and holds on the empty ending. Restart is an explicit action. The saved video contains 660 separately rendered frames at 30 fps, 840 × 1188 pixels and 22 seconds; no still-frame interpolation or automatic reverse is used.

## Review evidence and settings

Default: seed 1, time 0.62, seeded composition (sweep for seed 1), electric ink; abundance, attraction, turbulence, erosion, brush scale, pressure, pigment density and colour intensity all 1. [Machine-readable settings and dial ranges](settings.json).

- [015 / 019 / 020 / 023 comparison](comparison-015-019-020-023.jpg) at seed 1 and time 0.68. Earlier studies use ember/verdigris; 023 uses electric ink, so colour is not held constant.
- [Eight diverse seeds](seeds-8.jpg), [four composition modes](compositions-4.jpg), [five palettes](palettes-5.jpg), and [every numeric control at minimum / default / maximum](controls-8.jpg), all at time 0.62 with the same seed unless labelled.
- [Native 1260 × 1782 compositions](native-seed-1.png), [seed 3](native-seed-3.png), [seed 6](native-seed-6.png), with [seed 1](detail-seed-1.png), [seed 3](detail-seed-3.png), and [seed 6](detail-seed-6.png) close crops.
- [Fifteen-moment narrative](narrative-15.jpg), [lightweight motion contact](motion-contact.jpg), and the [22-second 30 fps motion preview](living-painting-30fps.mp4).
- Experimental Press: [desktop](press-desktop.png), [390 px](press-390.png), [320 px](press-320.png).
- [A2-sized procedural raster](a2-seed-1.png) at 4961 × 7016 pixels. This was rendered directly from the geometry, not enlarged from the preview. The PNG has no embedded PPI metadata and has not been print tested.

All JPEG review sheets are below 700 KB. The browser PNG export names the seed, time, composition, palette and pixel size. Plotter-compatible vector art remains the separate production Press output; the opaque and translucent paint in 023 has no plotter SVG equivalent yet.

## Verification and adversarial judgement

`node experiments/023/verify.mjs` checks a 984-state sample of the ledger, monotonic horizon and consumption, full exhaustion, deterministic seeking, seed variation, presentation mode, playback timing, 390/320 px overflow and page errors. A separate A2 export test used the real download control. FFprobe reported 660 frames, 30/1 fps and 22 seconds. Interactive playback measured 39 redraws per second in the automated 3-second verification and 54–55 redraws per second in separate 4-second opening and peak samples, at 420 × 594 on this machine. These are browser measurements, not guarantees for other devices.

The new family is more legible at thumbnail scale than 020: broad gestures, clear pigment roles and varying directions have replaced the marbled mineral texture. The colour is much more forceful. But the close crops still show layered vector strips and clean curves, not convincing physical paint. Several seeds resemble luminous ribbons or a colourful screensaver. O's rim remains a near-perfect circle, and the first broad marks enter too quickly for the discovery phase. This study improves the structural language, motion accounting and performance; it does **not** yet meet the requested professional painting standard. A further material study should test denser, less uniform pigment deposits and quieter colour distribution before any final selection.

The [reference notes](REFERENCES.md) list each opened source and the specific principle considered. No reference image or AI-generated artwork was used in the render.

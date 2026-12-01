# 025 — The Beauty of Everything

An experimental raster Press on `o/visual-development`. It leaves the production Press, experiment 020, experiment 024, and the main-branch site intact. Open `/experiments/025/` through a local web server from the repository root.

## Artistic construction

This study extends 020's finite source-space pigment field and continuous inward map. Seventeen large, irregular, overlapping colonies cover a wider finite source domain. Their source coordinates define colour, four material behaviours, marbled contours, pores, veins, fissures, and grain. The same map deforms those properties toward O. A fixed 11-unit sample grid counts matter crossing the growing horizon; the raster samples and etched marks add no inventory. The horizon is `23 + 102 × (consumed / total)^1.45` drawing units. At time 1, the inventory is exhausted.

Full Spectrum is the default. Colony position establishes large coherent hue regions; warped strata and material type change local pigment. The alternative palettes remap those same regions. Depth changes pigment relief lighting and the shadow descending into O. A narrow spectral memory uses the mean hue of consumed samples and is separate from active matter. This is an artistic flow and optical interpretation, not astrophysical or material science simulation.

## Review evidence

- [020 / 024 / 025 comparison](comparison-020-024-025.png): same seed 1, time 0.60 and sweep composition, with each system's nearest broad-colour palette. Their inventories and horizon equations differ, so the image is a visual comparison, not a controlled physics experiment.
- [Three refinement stages](pass1-hero.jpg), [colour structure](pass2-hero.jpg), [organic tear correction](pass6-hero.jpg), and [final hero](primary-04.jpg).
- [Eight seeds](seeds-8.jpg) at time 0.60. The [parameter sheet](parameter-sheet.png) changes one control at a time; the [palette sheet](palette-sheet.png) holds seed, matter and time fixed.
- Primary [six-print review](primary-series.jpg) and [gallery-wall mockup](gallery-wall.png), plus [alternate A](alternate-a-series.jpg) and [alternate B](alternate-b-series.jpg). The gallery wall uses the actual six rendered images. All frames have the A2 aspect ratio; the mockup does not simulate physical colour, paper or gallery lighting.
- A2 hero close views: [cellular warm field](detail-cellular.jpg), [blue marbling](detail-blue-field.jpg), and [horizon](a2-final-detail.jpg). The [experimental Press desktop](press-desktop.png), [390 px](press-390.png), and [320 px](press-320.png) captures show the interface. The exact seeds, time values, settings and ledgers for all three collections are in [settings.json](settings.json).

The selected primary sequence uses seed 1 and times **0, 0.12, 0.27, 0.60, 0.92, 1.00**. Alternative A uses seed 5, abundance 1.1, richness 0.9 and depth 1.2. Alternative B uses seed 8, abundance 0.9, turbulence 1.2, richness 1.2 and depth 0.8; it uses time 0.90 for Consumption because its material depletes earlier. These values were selected from actual rendered moments. The six primary A2 JPEGs are named `a2-primary-01.jpg` through `a2-primary-06.jpg`; their [downsampled proof sheet](a2-proof-series.jpg) was made from the large files, not the review canvases.

## Print and motion

`node experiments/025/export-a2.mjs all` renders each print procedurally at **4961 × 7016 pixels**, corresponding to A2 portrait at approximately **300 PPI**. All six exports were checked for those pixel dimensions, 300 × 300 DPI JFIF density and an embedded browser ICC profile. These are 8-bit RGB raster files. The Press can also download a native-resolution PNG; that download does not embed PPI metadata. A 70 MB experimental PNG check was excluded from Git to avoid repository bloat. None of these raster images is a plotter-compatible SVG.

Screen appearance is not a print proof. Paper, ink, printer gamut, black density, and the browser colour pipeline may change the result. Soft-proof with the chosen printer profile and make a physical test before exhibition. Fine fissures and grain need inspection at print size; they must not be judged only from the small JPEG reviews.

`node experiments/025/capture-motion.mjs` renders 720 original procedural frames into a 24-second, 30 fps, 420 × 594 MP4 using a pipe to FFmpeg; it saves no intermediate frames. The 40 MB original encode stays local. A [23 MB review MP4](primary-motion-review.mp4) was encoded at CRF 23 from that file and is the only video included in the repository; a [12-frame contact](motion-contact.jpg) shows the overall arc. Both MP4s were checked for 720 frames, 30/1 fps and 24 seconds. Interactive rendering is currently much slower than real-time motion on this machine; offline frame rate does not imply smooth live playback.

The review encode command is `ffmpeg -i experiments/025/primary-motion-30fps.mp4 -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -movflags +faststart experiments/025/primary-motion-review.mp4`.

## Verification and unresolved art direction

`node experiments/025/verify.mjs` checks 51 timeline positions for each of eight seeds (408 sampled ledger states) for inventory conservation, monotonic consumption and horizon growth, and complete exhaustion. It also checks repeated pixels, presentation exit, responsive screenshots and browser errors. At seed 1/time 0.60, the review canvas has **95.9% chromatic coverage outside the horizon** using a deliberately conservative pixel threshold. Its measured redraw was about 1.5–2.2 seconds at 420 × 594 pixels on this machine, far too slow for 30 fps interaction.

The wall sequence reads from absence to abundance to loss, and the full-spectrum hero is a substantial change from both 020 and 024. The strongest remaining weakness is material hierarchy: 020's isolated forms have a stronger silhouette, while 025's full field can read as topographic noise. The 2.5D treatment is visible near the horizon but does not yet match the tactile depth of the selected reference. The early incoming matter also arrives in clumps rather than the most delicate traces. This is a candidate for the student's judgement, not a claim of finished exhibition quality.

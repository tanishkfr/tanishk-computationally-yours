# O · Computationally Yours — Final Edition

[Open the local Press](http://127.0.0.1:8000/experiments/045/) · [Open the local collection](http://127.0.0.1:8000/experiments/045/#collection) · [Round 28](../../ITERATION_REPORT.md#round-28--045-final-edition)

Experiment 045 is an exhibition and print interface for the approved 041 renderer. It loads the original 041 renderer, simulation, shaders, Genesis and export code directly. The renderer remains version `039`. The baseline Collection A image still produces SHA-256 `9223ff97a738170e65fc642ec9f559c92c528ec1095b43818db5c71272127dc8`. The public Press is outside this edition. [041 baseline](../041/README.md) · [044 archive](../044/README.md)

## Press review

View opens on the full composition at Everything. The left-hand stage title is an exhibition label. The artwork sits a little right of centre, with a fine, ember-coloured timeline under the image. The accent recalls the vermilion and ochre deposits in Collection A. Dark surroundings give the darker early and late stages room to register. The restrained use of ember ties the time line, active stage and keyboard focus together.

Create opens the controls beside the artwork. The active group replaces the other controls on desktop and mobile. On a phone the canvas moves above the stage label and becomes shorter in Create so the controls start closer to the preview. The gallery uses the full width and presents two columns on a phone. The lighter Print dialog recalls paper and states the current seed, stage and physical size. Brief interface transitions respect reduced-motion settings. Playback is explicit in both motion preferences.

| Review | Evidence |
| --- | --- |
| Desktop View | [041 before, 1440 px](evidence/before/desktop-1440.png) · [045 after, 1440 px](evidence/after/desktop-1440.png) |
| Mobile View | [041 before, 390 px](evidence/before/mobile-390.png) · [045 after, 390 px](evidence/after/mobile-390.png) · [045 after, 320 px](evidence/after/mobile-320.png) |
| Creation and keyboard | [Desktop Colour and focus](evidence/after/desktop-create-1440.png) · [Mobile Matter](evidence/after/mobile-create-390.png) · [Daily Genesis](evidence/after/creation-daily.png) · [Keyboard chapter jump](evidence/after/keyboard-stage.png) |
| Collection | [Final Edition on desktop](evidence/after/collection-desktop.png) · [Final Edition on mobile](evidence/after/mobile-collection-390.png) · [Six editable moments](evidence/after/six-moments.png) |
| Print | [Desktop A2](evidence/after/print-a2.png) · [Mobile A2 at 320 px](evidence/after/mobile-print-320.png) |
| Recovery | [Empty local collection](evidence/after/empty-saved.png) · [Catalogue loading](evidence/after/loading-collection.png) · [Import error](evidence/after/error-import.png) · [Export error](evidence/after/error-export.png) · [Renderer fallback](evidence/after/error-webgl.png) · [Retry after catalogue error](evidence/after/error-collection.png) |

The first pass used the browser's heavy range tracks, mobile control groups extended down the page, and the mobile gallery capture showed empty image frames while its previews loaded. The refined track carries only the progress line and thumb. Mobile groups now switch in place, and the gallery previews are a total of about 1.2 MB, with the first four loaded eagerly. The final captures were made after decoding their artwork images.

## Parameter comparisons

The audit used Collection A, Diagonal 1 and Currents 23. Numeric controls show their minimum, midpoint and maximum at the stage where the effect is most legible. Pigment and arrangement selectors show every available choice. The same seeded world settings were held fixed except for the control under review. Seed endpoints repeat in rows that already use the same seeded arrangement and palette. [Capture settings and hashes](evidence/audit.json) · [Pixel difference measurements](evidence/parameters/pixel-measurements.json)

| Control in 045 | What the renders show | Decision |
| --- | --- | --- |
| Seed | Replaces the initial territories, pigments and materials. A fixed family can still produce a different arrangement. [Seed](evidence/parameters/seed.jpg) | Keep Manual seed and New universe. |
| Arrangement of matter | Changes the large-scale approach to O. The effect is clear in seed 23's change from intersecting currents to bands. [Arrangements 1](evidence/parameters/composition-1.jpg) · [Arrangements 2](evidence/parameters/composition-2.jpg) | Keep the selection and seeded choice. Retire its separate random button. |
| Pigment family | Reassigns colour across the existing large shapes. The generated families vary within each seed. [Families 1](evidence/parameters/harmony-1.jpg) · [Families 2](evidence/parameters/harmony-2.jpg) · [Families 3](evidence/parameters/harmony-3.jpg) | Keep the selection and seeded choice. Retire its separate random button. |
| Pigment territories | Changes the scale and meeting points of the broad colour fields. [Territories](evidence/parameters/regionScale.jpg) | Keep in Origin. |
| Pigment balance | Changes which families occupy the largest territories. Stronger on seeds 1 and 23 than on Collection A. [Balance](evidence/parameters/dominance.jpg) | Keep in Colour. |
| Pigment intensity | Changes saturation while the underlying shapes stay legible. [Intensity](evidence/parameters/richness.jpg) | Keep in Colour. |
| Texture complexity | Adds finer marks and deposits across the surface. Outlines and pigment stay legible even at the quiet end. [Complexity](evidence/parameters/density.jpg) | Keep in Matter, with a shortcut to Everything. |
| Material diversity | Changes which surface families appear. In seed 23, the high end replaces broad painterly red with more distinct deposits. [Diversity](evidence/parameters/diversity.jpg) | Keep in Matter. |
| Texture scale | Changes the spacing of fine marks. The A2 crop makes the effect far easier to read than the full composition. [Full image](evidence/parameters/markScale.jpg) · [A2 detail](evidence/parameters/markScale-native-a2.jpg) | Keep inside Print detail. |
| Depth of descent | Changes perspective and how far down the composition the opening reads. [Depth](evidence/parameters/depth.jpg) | Keep as the first Gravity control. |
| Inward pull | Changes where the approaching strands gather and how quickly they travel inward. [Pull](evidence/parameters/attraction.jpg) | Keep with a shortcut to Attraction. |
| Bend of the current | Curves the direction of marks without changing the large territories as strongly as Depth. [Bend](evidence/parameters/distortion.jpg) | Keep in Movement & aftermath. |
| Turbulence | Alters waviness near boundaries. Its strongest differences in the examples overlap with how a visitor reads Bend or Texture complexity. [Turbulence](evidence/parameters/turbulence.jpg) | Retire the visible control. Imported and shared settings still carry the original value. |
| Breakup at the edge | Makes a substantial change to surviving pigment during Consumption. [Breakup](evidence/parameters/destruction.jpg) | Keep in Movement & aftermath, with a stage shortcut. |
| Colour that remains | Changes the small spectral rim after all matter is gone. The full-image pixel change is small because the rim is thin. [Memory](evidence/parameters/memory.jpg) | Keep with a shortcut to Nothing. |
| Time | Changes which stage is held. Existence and Nothing both use darkness, while the midpoint holds the full pigment field. [Time](evidence/parameters/time.jpg) | Keep play, seek and six chapter jumps. |

The numerical ranges, defaults and parameter mappings retain their historical meanings. No renderer version bump was needed. The five original starting points are still available. Manual, Moment and Daily Genesis remain sources of recorded origins. A visitor can save, import or download the complete reproduction data from Create.

## Finalist collection

The [40-candidate review](evidence/curation/) included five existing named works, 30 automatic seeds and five recorded Genesis origins. Every candidate was reviewed at Everything. Repeated images from named and automatic seeds were counted once in selection. This keeps the field, pigment and paper relationships comparable.

The sequence begins with broad warm/cool counterweight, passes through Diagonal 1's two banks into Teal Fault's narrow palette, then gives the dense works room with Vermilion Plume's low opening. The second row builds from Nested 6's ochre weight and Cold Deposit's blue shadows through the green and yellow basin to the long orange descent. Strata 14 and Currents 23 remain available as starting points. Strata 14's more diffuse rim had less directional clarity next to Teal Fault. Currents 23's dense vermilion repeated the hottest edge of Collection A and the shorter Plume offered more open blue. [Final contact sheet](evidence/curation/final-edition.jpg) · [Selection notes](selection.json)

| Edition work | Native A2 print | Reproduction |
| --- | --- | --- |
| O–01 Collection A | [PNG](evidence/artworks/O_b2bbd53ec447_seed-4_t-0.52_4961x7016.png) | [JSON](evidence/artworks/O_b2bbd53ec447_reproduction.json) |
| O–02 Diagonal 1 | [PNG](evidence/artworks/O_8b9d0879873e_seed-1_t-0.52_4961x7016.png) | [JSON](evidence/artworks/O_8b9d0879873e_reproduction.json) |
| O–03 Teal Fault | [PNG](evidence/artworks/O_ab97693eb54c_seed-19_t-0.52_4961x7016.png) | [JSON](evidence/artworks/O_ab97693eb54c_reproduction.json) |
| O–04 Vermilion Plume | [PNG](evidence/artworks/O_7de39defcf4c_seed-305572_t-0.52_4961x7016.png) | [JSON](evidence/artworks/O_7de39defcf4c_reproduction.json) |
| O–05 Nested 6 | [PNG](evidence/artworks/O_6b103fa4a5b1_seed-6_t-0.52_4961x7016.png) | [JSON](evidence/artworks/O_6b103fa4a5b1_reproduction.json) |
| O–06 Cold Deposit | [PNG](evidence/artworks/O_7160ce5ab473_seed-26_t-0.52_4961x7016.png) | [JSON](evidence/artworks/O_7160ce5ab473_reproduction.json) |
| O–07 Ochre Basin | [PNG](evidence/artworks/O_c80927cd88f3_seed-13_t-0.52_4961x7016.png) | [JSON](evidence/artworks/O_c80927cd88f3_reproduction.json) |
| O–08 Orange Descent | [PNG](evidence/artworks/O_0d3460b2f623_seed-968840_t-0.52_4961x7016.png) | [JSON](evidence/artworks/O_0d3460b2f623_reproduction.json) |

O–01 through O–08 identify the catalogue works. The print filename carries the first 12 digits of the Artwork ID, the seed, time and pixel dimensions. Each record holds the full Origin, Artwork, Collection and six moment print IDs. The catalogue order, titles and proof margins are curatorial choices for review. The edition numbers identify works and make no claim about a physical run size.

## Narrative review

Existence holds an almost black field and a small opening. Desire gives the first strands room to gather. Attraction makes their trajectory legible before Everything fills the image with broad deposits. Consumption shifts quickly from crowded fields to isolated fragments. Nothing holds the larger dark opening and a thin spectral trace. The isolated white and yellow deposits make the late Diagonal 1 breakdown easier to follow than Collection A's dark blue.

The new replay control makes it possible to start the full passage from the still that opens View. The preview pauses at the endpoint. The two recorded Press runs reached it in about 16.8 seconds on the review machine. The inherited playback loop quantizes time to the scrubber step, so runtime can vary by display and GPU. The final passage reads fast. Its pacing on an exhibition display remains a decision for in-person review. [Matched six-stage stills](evidence/narrative.jpg) · [Playback filmstrip](evidence/motion/playback-contact.jpg) · [Collection A recording](evidence/motion/collection-A.webm) · [Diagonal 1 recording](evidence/motion/diagonal-1.webm) · [Playback timing](evidence/motion/playback.json)

## Print verification

The live Press rendered eight tiled A2 PNGs at 4961 × 7016 and three A4 test PNGs at 2480 × 3508. All decoded at the expected dimensions with opaque pixels and 300 PPI metadata. The prepared masters and proof PNGs also declare sRGB. The sRGB annotation leaves the browser's compressed pixel bytes in place. On-demand PNG colour tagging depends on the browser's encoder. [File integrity](evidence/proofs/integrity.json) · [Export manifest and SHA-256 values](evidence/print-exports.json)

Collection A keeps the small blue and teal steps visible at the edge of O. Diagonal 1's yellow engraving resolves into fine lines, including discontinuities. Cold Deposit's navy and turquoise remain distinct on screen, with the lowest values more dependent on display and paper. These observations come from screen proofs and one-to-one A2 pixel crops. The unmarked A2 artwork fills the file. The placement proofs show a centred image with at least 10 mm on A4 and 15 mm on A2, and put the catalogue and reproduction references in the paper margin. Print stock, ink, physical scale, colour matching and shadow separation still need physical proofing.

[A2 placement](evidence/proofs/collection-a-a2-placement.jpg) · [A4 placement, Collection A](evidence/proofs/collection-A-a4-placement.jpg) · [A4 placement, Diagonal 1](evidence/proofs/diagonal-1-a4-placement.jpg) · [A4 placement, Cold Deposit](evidence/proofs/auto-26-a4-placement.jpg) · [Native opening](evidence/proofs/collection-A-native-a2.png) · [Native engraving](evidence/proofs/diagonal-1-native-a2.png) · [Native cool shadows](evidence/proofs/auto-26-native-a2.png)

## Technical verification

- The baseline hash and seek-back hash matched 041. All 1,212 sampled inventory states conserved matter. All 12 final Nothing images matched the corresponding 041 image, with exhausted matter and retained spectral memory.
- The real browser imported and exported the archived reproduction record with its exact IDs and restored a legacy save carrying a setting now hidden in Create. Moment and Daily origins retained their UTC records. The live gallery restored a work from its checked-in record, and the six-moment ZIP contained all six PNGs and both records.
- The tile comparison at preview resolution had a mean maximum channel difference of about 0.00058 on a 0–255 scale. The review GPU rendered the preview at about 11 ms median. Chromium completed playback twice and FFprobe decoded both recordings.
- There was no horizontal overflow at 390 or 320 CSS px in View, Create, Collection or Print. Keyboard tests covered stage seeking, parameter adjustment and returning focus after Print and Present. Axe found no flagged checks in the tested desktop states. Screenshots and browser automation used Chromium with a local RTX 4060. Real phones, other browser engines and assistive technologies were outside this pass.
- All nine existing simulation and Genesis tests passed. Only the isolated edition, evidence, Round 28 and 044's archival note belong to this change.

[Browser and renderer verification](evidence/verification.json) · [Existing test results](evidence/unit-tests.txt) · [Video decode results](evidence/motion/decode.json)

## Reproducing the evidence

Serve the repository root with `python -m http.server 8000 --bind 127.0.0.1`. The Press runs without a build step. Its candidate benchmark uses local Chromium, Playwright, Pillow and FFmpeg. The scripts accept `O_PLAYWRIGHT_MODULE`, `O_AXE_PATH` and `O_PRESS_URL` for equivalent local installations.

1. Run `node experiments/045/audit.mjs` then `python experiments/045/sheets.py` to render the baseline and build the comparison sheets.
2. Run `node experiments/045/print.mjs` then `python experiments/045/proofs.py` to export and inspect the selected works.
3. Run `node experiments/045/verify.mjs` and the existing simulation and Genesis tests.
4. Run `node experiments/045/motion.mjs` then `python experiments/045/motion-review.py` to record and review both playbacks.

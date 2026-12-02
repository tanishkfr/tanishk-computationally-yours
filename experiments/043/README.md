# O / Experiment 043: warp grammar and gravitational pull

**Study only. Recommendation: retain 041.** Four isolated treatments were compared with the approved 041 raster renderer. None clearly improves the reading of warped matter across the collection without weakening its painterly character. The student has not approved any 043 renderer for production.

Serve the repository root and open `http://127.0.0.1:8000/experiments/043/visual-study.html`. The page shows the exact 041 baseline. Study modes are available only to the local capture scripts through `window.studyRender`; they are not Press controls or valid new Artwork IDs. No combined mode was retained because the isolated treatments did not earn it.

## What was tested

| Study | Change in the copied shader | Recommendation |
| --- | --- | --- |
| Warp grammar | Stretches the engraved material's polar paths toward O and interrupts their regular spacing. | **Reject.** Some contour bands break, but long trajectories become wavy or faint. Diagonal 1 and Currents 23 lose directional clarity. |
| Local pull | Reads material farther out along selected approach paths near O, adding local compression and shear. | **Research only.** It strengthens a few near-O passages in Nested 6 and Currents 23, but shifts useful colour structure in Collection A and does not consistently change the overall reading. |
| Charcoal stress | Adds sparse, broken, flow-aligned dark filaments in selected high-stress areas. | **Reject.** They remain too slight at full size to explain force. At native detail they add lines without correcting the underlying contour grammar. |
| Opening contour | Adds a small seeded irregularity to the event region. | **Reject.** The aperture becomes noticeably lumpy at native A2 scale, especially in Collection A and Strata 14. Its silhouette feels designed rather than inevitable. |

The main issue remains in the engraved material's angular and radial sine phase. Diagonal 1's yellow arcs and Currents 23's curved lines can read as ripples. Auto 01, 07, and 10 show related contour or petal readings. Other automatic and Genesis universes already converge convincingly without more marks. The early and late narrative stages also show how strongly the approved lines can read as trajectories when matter is sparse or breaking apart. Collection A is the highest-risk benchmark for extra intervention.

## Visual evidence

- [Warp versus 041](evidence/warp-comparison.jpg) · [pull versus 041](evidence/pull-comparison.jpg) · [stress lines versus 041](evidence/stress-comparison.jpg) · [opening versus 041](evidence/opening-comparison.jpg).
- Full-composition, matched `0.22`, `0.52`, and `0.81` comparisons: [Collection A](evidence/hero-collection-A-three-times.jpg) · [Diagonal 1](evidence/hero-diagonal-1-three-times.jpg) · [Nested 6](evidence/hero-nested-6-three-times.jpg) · [Strata 14](evidence/hero-strata-14-three-times.jpg) · [Currents 23](evidence/hero-currents-23-three-times.jpg).
- [Automatic seeds 01–06](evidence/automatic-01-06.jpg) · [07–12](evidence/automatic-07-12.jpg) · [five recorded Genesis origins](evidence/genesis-comparison.jpg). The Genesis configurations and full Origin IDs are in [capture results](evidence/capture-results.json).
- [Native A2 opening sheet](evidence/native-a2-openings.jpg) · [material sheet](evidence/native-a2-material.jpg). The individual `1024 × 1024` PNGs in [native/](evidence/native/) retain pixels sampled from a `4961 × 7016` grid; the sheets resize them for overview. For example, [Diagonal baseline](evidence/native/native-hero-diagonal-1-opening-0.png) versus [warp](evidence/native/native-hero-diagonal-1-opening-1.png), and [Collection A baseline](evidence/native/native-hero-collection-A-opening-0.png) versus [opening study](evidence/native/native-hero-collection-A-opening-4.png).
- [Five-second continuous baseline versus pull video](evidence/motion-study.webm) · [sampled filmstrip](evidence/motion-contact.jpg) · [browser playback result](evidence/motion-playback.json). The filmstrip showed a consistent relation between the local pull and moving matter in sampled frames. It cannot rule out every possible intermediate-frame artifact.

## Preservation and checks

The copied `universe.js`, `genesis.js`, and `interface.js` match 041 byte for byte. `shaders-baseline.js` is an exact copy of 041's shader; the study renderer chooses that original program for mode 0. Collection A still matches SHA-256 `9223ff97a738170e65fc642ec9f559c92c528ec1095b43818db5c71272127dc8`. [Verification results](evidence/verify.json) cover repeat rendering, seeking, the identical final Nothing image, twelve finite inventories, thirty control extremes, slider order, and tiled output for all five modes. Four Genesis derivation tests passed.

No treatment was adopted, so no new renderer version, Origin ID, Artwork ID, or migration was made. The approved renderer remains `039` in 041. Existing saved universes and export rules continue to use the unchanged 041 files. The public root Press and all earlier experiments were left intact.

These are digital reviews. The native crops are not full A2 exports, and no paper or colour proof was printed. The study was rendered and played in Chromium on the local NVIDIA GPU; other browsers were not retested for 043.

Run `node experiments/043/verify.mjs`, `capture.mjs`, `python experiments/043/make-sheets.py`, `node experiments/043/motion-study.mjs`, `python experiments/043/make-motion-sheet.py`, and `node experiments/043/play-motion.mjs` with the local server running to reproduce the checks and review evidence. The study scripts require the installed local Playwright runtime and FFmpeg for the WebM assembly. Intermediate captures and motion frames are kept locally and ignored by Git.

# O / Experiment 044 — Gravitational spatial deformation

Archived as artistic research by [Experiment 045](../045/README.md). [B expressive / Diagonal 1](./?preset=hero-diagonal-1&variant=B-expressive&time=0.52) remains an individual study alongside its [A4 proof](evidence/print/diagonal-1-B-expressive-a4.png) and [motion comparison](evidence/motion-diagonal-1.webm). The Final Edition uses 041.

Study renderer on `o/visual-development`, based on the approved Experiment 041 at `63f4ced`. The recommendation is to retain 041 for the complete collection and review **B expressive / Diagonal 1** as the strongest isolated gravitational study. **D expressive / Collection A** and **D expressive / Currents 23** show what a structural gap can do, and where it can overwhelm the opening.

## Five studies at three strengths

The comparison sheets hold seed, palette, settings, and time at `0.52` fixed. Restrained, expressive, and extreme use `0.24`, `0.62`, and `1.00` of each study's range. Study A began with Collection A, Diagonal 1, and Currents 23 before the strength review expanded to all five named compositions.

| Study | Change | Strength evidence |
| --- | --- | --- |
| A · Slit-scan-inspired stretching | Takes material from different distances along long, seeded approach directions. Territory edges, pigment, and engraved marks are evaluated at the same displaced position. | [041 and all three strengths](evidence/study-A-strengths.jpg) |
| B · Nonlinear compression | Packs material into a shorter distance near O and squeezes and shears it sideways at different rates on each bank. | [041 and all three strengths](evidence/study-B-strengths.jpg) |
| C · Structural gaps | Increases the separation needed for neighbouring territories to occupy an area. Where neither has enough of an advantage, the surface opens into negative space. | [Three strengths](evidence/study-C-strengths.jpg) · [first pass before reducing low-strength coverage loss](evidence/study-C-first-pass.jpg) |
| D · Combined deformation | Combines A's long approach and B's squeeze with C's gaps concentrated on one approach. | [Three strengths](evidence/study-D-strengths.jpg) · [rejected first pass with wider gaps](evidence/study-D-first-pass.jpg) |
| E · Extreme deformation | Strongly narrows one bank, stretches the other, and opens much larger gaps. | [041 and all three strengths](evidence/study-E-strengths.jpg) |

## Matched visual review

- [Five named compositions](evidence/named-comparison.jpg) · automatic seeds [01–04](evidence/automatic-01-04.jpg), [05–08](evidence/automatic-05-08.jpg), and [09–12](evidence/automatic-09-12.jpg) · [five recorded Genesis origins](evidence/genesis-comparison.jpg). Each row starts with 041. Diagonal 1 and Nested 6 also appear in the automatic set under their original seed numbers.
- Six stages from Existence to Nothing for [Collection A](evidence/narrative-collection-A.jpg), [Diagonal 1](evidence/narrative-diagonal-1.jpg), and [Currents 23](evidence/narrative-currents-23.jpg).
- Five-second, 24 fps comparisons for [Diagonal 1 / B expressive](evidence/motion-diagonal-1.webm) and [Currents 23 / D expressive](evidence/motion-currents-23.webm). The [Diagonal 1 filmstrip](evidence/motion-diagonal-1-contact.jpg) and [Currents 23 filmstrip](evidence/motion-currents-23-contact.jpg) mark the sampled times.

The full artwork files are `4961 × 7016` JPEGs. The native PNG crops are `1024 × 1024` samples of those same A2 coordinates. The digital A4 proofs are sRGB PNGs at `2480 × 3508` with 300 PPI metadata. [Native crop overview](evidence/native-a2-comparison.jpg) · [dimensions, metadata and hashes](evidence/file-integrity.json).

| Composition | Full A2 artwork | Native crop | Digital A4 proof |
| --- | --- | --- | --- |
| Collection A | [041](evidence/artwork/collection-A-041.jpg) · [D expressive](evidence/artwork/collection-A-D-expressive.jpg) | [041](evidence/native/collection-A-041.png) · [D expressive](evidence/native/collection-A-D-expressive.png) | [Comparison](evidence/print/collection-A-comparison.jpg) · [041 PNG](evidence/print/collection-A-041-a4.png) · [D expressive PNG](evidence/print/collection-A-D-expressive-a4.png) |
| Diagonal 1 | [041](evidence/artwork/diagonal-1-041.jpg) · [B expressive](evidence/artwork/diagonal-1-B-expressive.jpg) | [041](evidence/native/diagonal-1-041.png) · [B expressive](evidence/native/diagonal-1-B-expressive.png) | [Comparison](evidence/print/diagonal-1-comparison.jpg) · [041 PNG](evidence/print/diagonal-1-041-a4.png) · [B expressive PNG](evidence/print/diagonal-1-B-expressive-a4.png) |
| Currents 23 | [041](evidence/artwork/currents-23-041.jpg) · [D expressive](evidence/artwork/currents-23-D-expressive.jpg) | [041](evidence/native/currents-23-041.png) · [D expressive](evidence/native/currents-23-D-expressive.png) | [Comparison](evidence/print/currents-23-comparison.jpg) · [041 PNG](evidence/print/currents-23-041-a4.png) · [D expressive PNG](evidence/print/currents-23-D-expressive-a4.png) |
| Strata 14 | [041](evidence/artwork/strata-14-041.jpg) · [E extreme](evidence/artwork/strata-14-E-extreme.jpg) | [041](evidence/native/strata-14-041.png) · [E extreme](evidence/native/strata-14-E-extreme.png) | — |

## Reproduction

Serve the repository root with `python -m http.server 8044 --bind 127.0.0.1`. Open `http://127.0.0.1:8044/experiments/044/`. For the lead candidate use `?preset=hero-diagonal-1&variant=B-expressive&time=0.52`. The baseline key is `041` and the preset names come from `041/settings.json`. These are study labels. Production Artwork and Collection IDs are generated only in 041.

At the repository root, with the local server running and the studio's installed Chromium, Playwright, Pillow, and FFmpeg available, run the captures and sheets in pairs. The local `work/` directory holds intermediate PNGs. The archived first-pass images of C and D are historical captures.

```powershell
foreach ($phase in @('explore', 'review', 'proof')) {
    node experiments/044/capture.mjs $phase
    python experiments/044/sheets.py $phase
}
node experiments/044/motion.mjs
python experiments/044/sheets.py motion
foreach ($preset in @('diagonal-1', 'currents-23')) {
    ffmpeg -framerate 24 -i "experiments/044/work/motion/$preset/frame-%03d.png" -threads 4 -c:v libvpx-vp9 -deadline good -cpu-used 4 -row-mt 1 -b:v 0 -crf 20 -pix_fmt yuv420p "experiments/044/evidence/motion-$preset.webm"
}
node experiments/044/verify.mjs
node experiments/044/verify-motion.mjs
node --test --test-isolation=none tests/simulation.test.mjs experiments/041/genesis.test.mjs
```

[Strength capture settings](evidence/explore-capture.json) · [matched configurations and Origin IDs](evidence/review-capture.json) · [native coordinates and render hashes](evidence/proof-capture.json) · [renderer and compatibility checks](evidence/verification.json) · [motion decoding and playback](evidence/motion-verification.json) · [Round 27 findings](../../ITERATION_REPORT.md#round-27--044-gravitational-spatial-deformation).

# O / Experiment 042: archived material language research

**Archived — completed research, not approved for production.** The final decision is to retain experiment 041 as the approved Press candidate with artistic renderer `039` and Genesis. None of the five isolated treatments or two stronger pigment/mineral bounds was adopted. This directory retains its source, comparisons, rejected treatments, and verification evidence as the research record. No combined treatment or A2 hero was made because no treatment earned adoption. The public root Press remains unchanged pending production approval.

The study page uses a copy of 041's renderer and interface. It opens at the exact 041 baseline. The seven material variants are applied only by the local comparison scripts through `uTreatment`; they are not Press controls and are not assigned Artwork IDs. Do not use this study page to save a variant as renderer `039`. The copied `universe.js` and `genesis.js` are byte identical to 041. The untreated Collection A canvas matches SHA-256 `9223ff97a738170e65fc642ec9f559c92c528ec1095b43818db5c71272127dc8`.

## Baseline audit

The [material-isolation sheet](evidence/baseline/material-isolation.jpg) shows all six existing material IDs at preview size and as crops sampled from a `4961 × 7016` A2 grid. [Twelve automatic seeds](evidence/baseline/automatic-seeds.jpg), the [six Collection A stages](evidence/baseline/six-stages.jpg), the [five preset comparisons](evidence/studies/five-presets.jpg), and the recovered [Genesis comparisons](evidence/review/genesis.jpg) provide the wider context. The exact captured Moment timestamps and Daily dates were recovered from 041's saved evidence, then regenerated and checked against their full Origin IDs in [review results](evidence/review/results.json). Numerical seed alone was not treated as a complete Genesis configuration.

At normal desktop size, the most visible weaknesses are broad mineral planes in some automatic universes, long regular engraved lines in Diagonal and Currents, and occasional sharply segmented material boundaries. Smooth pigment reads as intentional quiet in most complete compositions; its lack of fine accumulation is clearer in native print crops. The mineral planes come from a dominant warped Voronoi cell colour. Engraved lines come from a polar spiral phase. Material transitions use a narrow blend around the two highest colony scores. The existing `strain` is largely a horizon-distance falloff, not a measured deformation of each material trajectory. Cellular, granular, and dendritic matter already have distinct rules; their A2 detail does not justify adding new families.

## Isolated treatments

| Study | Result | Artistic decision |
| --- | --- | --- |
| [Pigment](evidence/studies/pigment-comparison.jpg) | Flow-aligned small deposits add a little variation in isolated A2 pigment, but the complete compositions remain nearly identical. The quiet areas gain no clear tactile presence. | **Reject** |
| [Mineral](evidence/studies/mineral-comparison.jpg) | Weaker plane fill and gated secondary fractures soften some flat patches. The large plane boundaries remain, while several regions lose useful contrast. Collection A has no visible mineral colony at its saved material mix, so the other presets carry this judgment. | **Research only** |
| [Engraved](evidence/studies/engraved-comparison.jpg) | Warped phase and interrupted continuity make some lines less regular. They also thin the directional sweep that gives Attraction and Everything momentum. | **Reject** |
| [Transitions](evidence/studies/transition-comparison.jpg) | Fine variation changes some seam pixels but does not convincingly join adjacent matter at viewing size. | **Reject** |
| [Gravity](evidence/studies/gravity-comparison.jpg) | Travel and tangential shear influence existing strain and align pigment marks. In forced granular material and some automatic universes it creates conspicuous bands and boundaries. The stronger response is less restrained. | **Reject** |

No study introduced a new colour rule or slider. Material complexity, scale, gravity, and destruction remain the existing controls. The study changed only the copied shader; the inherited finite inventory and inward movement are untouched. Some technical differences are visible only when enlarged and should not be called improvements.

The [stronger pigment and mineral bounds](evidence/strength/forced-strength.jpg) were also compared in [all five presets](evidence/strength/preset-strength.jpg). Stronger pigment accumulation becomes somewhat clearer in A2 detail but still barely changes the complete works. Stronger mineral fractures add small marks while the large flat planes persist. Neither bound changes the artistic decision.

## Rendered review

- [Forced material comparisons and native A2 crops](evidence/review/forced-materials.jpg) · [individual native A2 crop files](evidence/review/) · [five-preset overview](evidence/studies/five-presets.jpg).
- [Automatic seeds 1–6](evidence/review/automatic-01-06.jpg) · [seeds 7–12](evidence/review/automatic-07-12.jpg) · [selected Moment and Daily origins](evidence/review/genesis.jpg) · [six-stage narrative](evidence/review/narrative.jpg).
- [A4 material comparison proof](evidence/proofs/a4-material-comparison.png) · [041 A4 artwork proof](evidence/proofs/041-baseline-a4.png) · [engraved research A4 proof](evidence/proofs/042-engraved-research-a4.png) · [full proof comparison](evidence/proofs/a4-full-comparison.jpg) · [A4 detail comparison](evidence/proofs/a4-detail-comparison.jpg).
- [Five-second continuous motion comparison](evidence/motion-study.webm) · [motion filmstrip](evidence/motion-contact.jpg) · [browser playback result](evidence/motion-playback.json).

The two full artwork proofs and the material sheet are `2480 × 3508` with approximately 300 PPI PNG metadata. The full artwork proofs contain no labels or interface. The native crops are `1024 × 1024` samples of the A2 grid, not full A2 exports. No A2 hero was exported because 042 was not accepted. [Print review](evidence/proofs/print-review.json) found tile-boundary differences close to neighboring pixels; the six-treatment direct/tiled comparison had mean channel difference `0.0003–0.0004` at `840 × 1188`. No paper or colour proof has been printed.

## Technical checks

[Study verification](evidence/study-check.json) passed repeat rendering and seeking for all eight shader modes, same final Nothing image, 12 finite and eventually exhausted inventories sampled at 51 times, 18 selected control extremes, and slider-order invariance for baseline, engraved, and gravity. The A4 full proofs and native crops were decoded and visually compared. The motion file is VP9, `840 × 638`, 12 fps, 5 seconds; Chromium played it to the end without a decode error. The filmstrip showed no new abrupt stage threshold, though it cannot prove every intermediate frame is artistically smooth.

On the same NVIDIA RTX 4060 laptop GPU, one 30-frame loop averaged `13.33 ms` for 041 and `12.23 ms` for the 042 study baseline. Individual study loops ranged from `12.28–13.95 ms`; this single run is too noisy to establish a speed change. These are renderer loop measurements, not browser frame-rate claims. Chrome was used for the new study. Other browsers were not retested for the experimental shader.

The unchanged 041 [legacy save and link checks](evidence/compat-check.json), [Genesis browser workflow](evidence/genesis-check/browser-check.json), [Press layout and recovery checks](evidence/press-check.json), and four Genesis derivation tests passed again. The 041 source and evidence files were not edited. Old 039/040/041 saved universes therefore continue to use the approved renderer and origin rules; 042 study variants have no new IDs and no migration path.

## Reproduce locally

Serve the repository root at `http://127.0.0.1:8000/`. Then run `node experiments/042/material-audit.mjs`, `node experiments/042/material-study.mjs`, `node experiments/042/strength-study.mjs`, `node experiments/042/review-evidence.mjs`, `node experiments/042/print-proof.mjs`, and `node experiments/042/study-check.mjs`. The Python sheet scripts assemble review images from those captures. The motion script writes local intermediate frames; `ffmpeg` assembles the tracked WebM. Full A4 proof metadata is added by `make-proofs.py`. The same baseline and study scripts can be rerun without changing 041.

The repository's `identity.md` and `manifesto.md` remain student templates. This report does not invent an authored statement. The 042 study and its evidence are preserved on `o/visual-development`.

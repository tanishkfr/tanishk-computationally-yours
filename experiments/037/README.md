# Experiment 037 — Material Fidelity & Final Refinement

This is a review candidate built from [036](../036/README.md) at checkpoint `5d86dc8c30b40b3b3389172f926a5f89b660b847`. The finite universe, eight procedural harmony families, explicit controls, six narrative moments and 300 PPI export route remain. No earlier experiment, production Press file, raw data or output was changed.

## What changed

- The crystalline material no longer uses evenly spaced sine striations that made Seeds 6, 7, 10, 15 and 21 resemble folded fabric. Irregular mineral wash and small source-bound cleavage variation keep the planes alive without glossy relief.
- Engraved contours vary in bend and width. Their tonal background no longer repeats at a fixed fraction of the line phase. Calm pigment receives faint, short deposits at native print scale. A few bright cellular rims are softer. The 036 cavity, crack and inclusion cleanup remains intact.
- Automatic gestures and material pairs use independent seeded hashes rather than the same repeating five-seed cycle. Explicit gesture choices keep their prior deterministic world construction. The eight harmony archetypes are unchanged. Favored automatic Seeds 8, 9, 14 and 23 retain their 036 gesture and material pairing.

## Direct review

| Review question | Evidence |
| --- | --- |
| Did Collection A keep its integration? | [036 versus 037 at identical settings](comparison-036-037.jpg) |
| What changed at A2 detail scale? | [Four matched Collection A crop pairs](native-material-crops.jpg) · lossless 037 [blue](evidence/material/037-blue.png), [red](evidence/material/037-red.png), [orange](evidence/material/037-orange.png), [cyan](evidence/material/037-cyan.png) |
| Do the original 036 reference regions still compare fairly? | [Matched Seed 5 orange and Seed 9 emerald](reference-crops.jpg), with their 036 gestures selected explicitly in both versions |
| Were weak structures reduced? | [Seeds 1, 6, 7, 10, 15, 21 and 22 before/after](weak-seeds-before-after.jpg) · [isolated material studies](material-isolation.jpg) |
| Is automatic quality consistent? | [Complete 036 versus 037 sheet](comparison-24-seeds.jpg) · [037 Seeds 1–24](automatic-24-seeds.jpg) |
| Are there five distinct candidates? | [Five hero candidates](five-hero-candidates.jpg): curated asymmetric 4; automatic diagonal 1, nested 6, strata 14 and currents 23 |
| Is the narrative intact? | [Six moments](six-moment-narrative.jpg) |

[Exact reproduction settings](settings.json) include every control, seed, gesture, harmony, time, proof configuration and native crop position. The native crops are lossless `900 × 900` pixel samples from a `4961 × 7016` A2 canvas. They were not resized. The [seed capture index](evidence/seeds/index.json) records each automatic sample's actual gesture and harmony.

## Digital print proofs

- [Collection A A4 hero](evidence/proofs/A4-collection-A.png)
- [Contrasting automatic Seed 14 A4 hero](evidence/proofs/A4-contrasting-seed-14.png)
- [Native A2 detail on an A4 sheet](evidence/A4-native-detail-proof.png) — four `900 × 900` crops pasted at 1:1 pixels
- [Opening void](evidence/proofs/A4-opening-void.png) and [final spectral halo](evidence/proofs/A4-spectral-halo.png)

The four exports from the experiment page and the separate detail sheet measure `2480 × 3508` pixels and carry `pHYs = 11811` pixels/metre, approximately 300 PPI. The [proof index](evidence/proofs/proof-index.json) records the export checks. These are digital proofs; their colour, darkness and fine marks have not been judged on the intended paper. No full A2 six-print set was generated.

## Technical verification

[Verification](evidence/verify-037.json) passed repeat rendering, deterministic seeking, slider-order invariance, 12 seeds × 51 timeline states, finite inventory accounting, monotonic consumption and horizon, eventual exhaustion, 12 distinct memory rings and zero dark corner slivers. The tested `840 × 1188` tiled/direct mean channel difference was `0.0004`. A local 30-frame loop measured `5.75 ms/frame` on an NVIDIA WebGL2 renderer; this short loop is not a display frame-rate guarantee. [Desktop and phone checks](evidence/ui-check.json) found no horizontal overflow or console errors; [captures](evidence/preview-1440.jpg) and [phone](evidence/preview-390.jpg) show the page.

## Critical assessment

Collection A remains the strongest integrated image. The full-view difference from 036 is deliberately slight. The most convincing gain is the removal of repeated mineral ribs across weak automatic seeds. Their palettes remain vibrant and varied, and five candidates now use five different gestures rather than recolourings of one geometry.

The calm red pigment still reads smoother than the mineral passages at native A2 scale; its new marks are intentionally faint. Some blue/cyan boundaries still have a digital outline. The mineral treatment in Seeds 10 and 21 can read as broad facets after removing the fabric-like ridges. Several automatic compositions still converge on sectors around O. Seed 22 is livelier than before but is not a hero candidate. These remain judgments for physical proofing and the student's selection, not claims that print quality or the final collection is approved.

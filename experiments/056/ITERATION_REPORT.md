# O · Experiment 056 | Void Composition

Keep 055 as the four-print set. The +15% opening with the lighter pigment falloff is the strongest 056 print candidate. It makes the black easier to register at sheet scale while keeping the gold approach legible in seed 172. The composition study makes Teal Fault and 159 easier to distinguish, but it also introduces secondary curls. It stays a separate study.

## Matched studies

| Study | Renderer | Observed result |
| --- | --- | --- |
| Opening | `056-radius15-v1`, `056-radius30-v1` | The 17.94 mm radius gives the black more area and keeps the same centre and ellipse ratio. At 20.28 mm the edge takes more of Teal Fault's darker teal passage and the short red-blue approach in 159. Both treatments hold the original pigment field in place. |
| Pigment | `056-material-v1` | Darkening and desaturating the approach gives the opening more depth in Vermilion Plume. Seed 122 loses too much warm separation, and some of the finer marks collect visibly into streaks. |
| Composition | `056-composition-v1` | The existing joins are traced through unequal turns. Teal Fault reads as a long turquoise sweep while the orange folds more sharply around 159. The blue-grey passage in 122 enters at a steeper angle, although its hard boundary remains. In 172, the gold approach survives and the violet foreground becomes more active. |
| Follow-up | `056-radius-pigment-v1` | The +15% opening gives the black more weight. A shorter, lighter falloff keeps seed 122's yellow and seed 172's gold distinct into the approach. Seed 159 retains its hard red-blue join and some fine lines become more conspicuous in the red. The follow-up uses 055's composition. |

The compact sweep pairs 055 on the left with the composition study on the right. The main hook is still visible in 130 and 139. The added curl in 130 is particularly conspicuous. Seed 133 still groups dark violets around the black and has weak separation at thumbnail size. Seed 123 gains a more decisive bent gold approach, and 159 gains asymmetry. Seed 178 is the clearest alternate in the evaluated set if a different silhouette is needed, though I prefer its direct intake in 052 E2. I would keep 052 E for Orange Descent and 052 E2 for the intakes in 150 and Vermilion Plume. The broken colour boundaries in 047 Hybrid and the granular passages in 048 and 052 D are still stronger material references than the new mark scaling. The additional curls appear where the study opens one side of the field and tightens the other. The renders show the curls, but the cause would need a separate test.

- [Local compare page](http://127.0.0.1:8056/experiments/056/) · [Unlabelled thumbnails](evidence/unlabelled.jpg) · [Separate key](evidence/unlabelled-key.json) · [Follow-up thumbnails](evidence/followup-unlabelled.jpg) · [Follow-up key](evidence/followup-unlabelled-key.json)
- Full portraits [19 and 122](evidence/whole-1.jpg) · [159 and 172](evidence/whole-2.jpg) · [150 and 178](evidence/whole-3.jpg) · [Vermilion Plume and Orange Descent](evidence/whole-4.jpg)
- Native horizon crops [19 and 122](evidence/horizon-1.jpg) · [159 and 172](evidence/horizon-2.jpg) · [150 and 178](evidence/horizon-3.jpg) · [Vermilion Plume and Orange Descent](evidence/horizon-4.jpg)
- Native material crops [19 and 122](evidence/middle-1.jpg) · [159 and 172](evidence/middle-2.jpg) · [150 and 178](evidence/middle-3.jpg) · [Vermilion Plume and Orange Descent](evidence/middle-4.jpg)
- Composition sweep [121–140](evidence/composition-121-140.jpg) · [141–160](evidence/composition-141-160.jpg) · [161–180](evidence/composition-161-180.jpg)
- Historical comparisons [047 Hybrid and 048](../053/evidence/round-3/history-1.jpg) · [052 D](../053/evidence/round-2/teal-fault-material.jpg) · [052 E and E2](../053/evidence/round-2/matched-1.jpg) · [150 and 178 intake](../053/evidence/round-2/horizon-2.jpg)

## Candidate proofs

Seed 122 shows how the falloff handles a warm passage. Seed 172 shows how it handles a quieter field and a narrow gold seam. Each candidate is an opaque 4961 × 7016 RGB PNG with 300 PPI metadata and an embedded sRGB profile. Each used 15 tiles for complete coverage. Twenty-two separately rendered seam patches and one native horizon patch per candidate matched the assembled pixels exactly. The horizon also matched the earlier capture and the interior was black. The manifest records file and pixel SHA-256 fingerprints, the candidate IDs and Genesis inputs. These are digital candidate proofs. Physical approval is pending.

- [Seed 122 A2](evidence/proofs/O_b41eb8e90b98_seed-122_t-0.52_4961x7016.png) · [Native crop](evidence/proofs/seed-122-native-horizon.png)
- [Seed 172 A2](evidence/proofs/O_5d0070648523_seed-172_t-0.52_4961x7016.png) · [Native crop](evidence/proofs/seed-172-native-horizon.png)
- [Proof manifest](evidence/proofs/manifest.json)

## Checks

- **Baseline replay.** The five component samples, resolved top-left native tile and resolved horizon crop matched the archived hashes for Teal Fault and 122, 159 and 172. This replay sampled the masters. [Baseline checks](evidence/baseline.json)
- **Matched inputs and repeatability.** The eight works and 60 sweep seeds kept their fixed Genesis inputs, seed, harmony, settings and Everything time. A separate Chromium session reproduced all 90 samples for Teal Fault across the six settings. The three resolved regions and versioned records are available for each of the eight works. [Study records](evidence/studies-records.json) · [Follow-up records](evidence/followup-records.json) · [Sweep records](evidence/sweep-records.json)
- **Inventory and late states.** Inventory reconciled at six times for each of the 68 matched rows, with zero active or waiting matter by the final state. Experiment 056 changes a static Everything renderer. The ten late frames replay the archived 049 motion path for Vermilion Plume, which ends in its uniform Nothing field, RGB (2, 1, 2). The 056 stills have RGB (0, 0, 0) inside the opaque opening. [Archived motion contact sheet](evidence/motion.jpg) · [Verification records](evidence/verification.json)
- **Local preview.** Keyboard selection, image loading, axe and horizontal reflow passed in Chromium at 1280, 390 and 320 CSS px. The nine existing simulation and Genesis tests passed. The branch contains only local Experiment 056 additions.

## Reproduce

Base commit `3ed928b27e0c4e5c4ce82b81f28c22ae5caa5257`. From the 056 worktree, run `python -m http.server 8056 --bind 127.0.0.1`. In a second terminal, run the local capture and review scripts with the repository's Playwright Chromium, Pillow and NumPy. Capture frames go into the ignored `work/` folder.

```powershell
node experiments/056/capture.mjs baseline
python experiments/056/review.py baseline
node experiments/056/capture.mjs studies
python experiments/056/review.py studies
node experiments/056/capture.mjs sweep
python experiments/056/review.py sweep
node experiments/056/capture.mjs followup
python experiments/056/review.py followup
node experiments/056/capture.mjs replay 055-a2-v1 056-radius15-v1 056-radius30-v1 056-material-v1 056-composition-v1 056-radius-pigment-v1
node experiments/056/verify.mjs
python experiments/056/review.py motion
node experiments/056/capture.mjs proof
python experiments/056/proofs.py
node --test --test-isolation=none tests/simulation.test.mjs experiments/041/genesis.test.mjs
```

[Study source](field.js) · [Local renderer](render.js) · [Capture script](capture.mjs) · [Verification script](verify.mjs)

## Darker pigment follow-up

`056-radius-pigment-darker-v1` holds the 17.94 mm opening and the lighter candidate's shapes, texture, saturation and falloff distance. It moves the darkening strength from 0.28 to 0.36, one-third of the way to the original pigment study's 0.52. The lighter frames replayed at their archived fingerprints. Each matched pair used the same Genesis record, settings, layout and 2×2 sampling.

The strongest gain is in 159. The inner red recedes a little farther into the black. In 122, the ochre by the opening is slightly deeper and the blue-grey passage still separates from it. In 172, the gold seam stays legible all the way to the black in the whole portrait and at native scale. The change is subtle at whole-sheet scale. I recommend the darker setting for these three works at digital review scale. The two earlier A2 proofs still document the lighter candidate.

[Whole portraits](evidence/darker-whole.jpg) · [Native horizon comparisons](evidence/darker-horizon.jpg) · [Native pigment details](evidence/darker-middle.jpg) · [Versioned records](evidence/darker-records.json)

Open the local matched preview for [122](http://127.0.0.1:8056/experiments/056/?pigment=darker&seed=122), [159](http://127.0.0.1:8056/experiments/056/?pigment=darker&seed=159), or [172 at the horizon](http://127.0.0.1:8056/experiments/056/?pigment=darker&seed=172&view=horizon).

```powershell
node experiments/056/capture.mjs darker
python experiments/056/review.py darker
node experiments/056/verify.mjs --darker
```

### Darker A2 proofs

The preferred darker treatment has two A2 proofs with the +15% opening. Both are opaque 4961 × 7016 RGB PNGs with 300 PPI metadata and embedded sRGB. All 15 tiles per proof cover the raster exactly, and the 22 sampled seams and native horizon patch per proof match the assembled pixels. The native horizons also match the earlier darker study. Seed 172's gold seam remains visible into the opening. The lighter proofs retain their original checksums.

| Seed | Darker A2 | Lighter A2 | Darker native crop |
| --- | --- | --- | --- |
| 122 | [PNG](evidence/proofs/darker/O_a72ce7524ac9_seed-122_t-0.52_4961x7016.png) | [PNG](evidence/proofs/O_b41eb8e90b98_seed-122_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/darker/seed-122-native-horizon.png) |
| 172 | [PNG](evidence/proofs/darker/O_aecd7913593c_seed-172_t-0.52_4961x7016.png) | [PNG](evidence/proofs/O_5d0070648523_seed-172_t-0.52_4961x7016.png) | [Horizon](evidence/proofs/darker/seed-172-native-horizon.png) |

[Darker proof manifest and checksums](evidence/proofs/darker/manifest.json)

```powershell
node experiments/056/capture.mjs proof-darker
python experiments/056/proofs.py darker
```

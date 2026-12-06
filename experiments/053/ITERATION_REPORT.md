# O · Experiment 053 | Infinite Descent

## Round 1 · Matched comparisons at t = 0.52

| Works | Full compositions | Event horizon |
| --- | --- | --- |
| Vermilion Plume, Orange Descent and Teal Fault | [Matched 1](evidence/round-1/matched-1.jpg) | [Horizon 1](evidence/round-1/horizon-1.jpg) |
| Seeds 150, 152, 159, 166 and 178 | [Matched 2](evidence/round-1/matched-2.jpg) | [Horizon 2](evidence/round-1/horizon-2.jpg) |
| Moment 39236 and Seeds 136, 160, 162 and 168 | [Matched 3](evidence/round-1/matched-3.jpg) | [Horizon 3](evidence/round-1/horizon-3.jpg) |

**Deepened Funnel (053 A)** keeps 052 B's oblique view and bank layout. More of the far-side pigment fits into the inner turn, and the existing texture follows the same coordinates. In Seed 152, the broad blue and magenta banks narrow into visibly finer seams. In Seed 159, there is a clearer change in scale between the torn outer orange deposit and the inner yellow turn. The page-wide hook remains recognizable in both and recurs in other seeds. In Orange Descent, the cobalt turns farther, but the foreground and middle distance still read similarly to 052 B.

**Infinite Field (053 B)** keeps 052 E's pigment territories and extends their curves. In Vermilion Plume, the cream seam is easier to follow inward and the cobalt carries into a smaller turn. Seed 159 has the clearest depth sequence in this round. Its outer blue field gives way to narrower orange and gold streams and a tight red turn. In Seed 166, a small green and yellow approach continues the motion of the wider field. I still prefer 052 E for Orange Descent. The older copper and cobalt banks have more room to meet, and the new violet tip stops short of the black.

**Absorption remains the main weakness.** The opening has the same silhouette and position in every image. Both studies ease the turn near the edge in two narrow directions, but those directions can miss the visible pigment joins. In Infinite Field's Seed 150, the amber line curls inward and fades before the opening. In Seed 178, the inner turns are more legible, but the direct entry in 052 E2 still reads more decisively. The next study should test keying the final inward bend to an existing pigment join while preserving the long outer turn. Some close-ups also show dotted fine contours, especially Deepened Funnel's Vermilion Plume and Seed 152. Their appearance at native A2 remains to be assessed.

## Reproduce Round 1

The [render manifest](evidence/round-1/renders.json) contains all 13 Genesis records, comparison settings, renderer versions, GPU information and PNG hashes. Each row shares the Genesis record, seed, harmony, composition settings and Everything time. At their respective archived dimensions, all 26 renders of 052 B and E matched their saved fingerprints. All 52 matched renders had the fixed black opening. For each renderer, the first comparison was reproduced after rendering the other seeds.

Start the existing local capture server from the 053 checkout.

```powershell
python -m http.server 8053 --bind 127.0.0.1
```

Run the capture and assemble the sheets in a second terminal.

```powershell
node experiments/053/capture.mjs
python experiments/053/sheets.py
```


## Round 2 · Infinite Descent

| Works | Matched against 052 B, E and E2 | Event horizon | Unlabelled |
| --- | --- | --- | --- |
| Vermilion Plume, Orange Descent and Teal Fault | [Matched 1](evidence/round-2/matched-1.jpg) | [Horizon 1](evidence/round-2/horizon-1.jpg) | [Sheet 1](evidence/round-2/unlabelled-1.jpg) |
| Seeds 150, 152, 159, 166 and 178 | [Matched 2](evidence/round-2/matched-2.jpg) | [Horizon 2](evidence/round-2/horizon-2.jpg) | [Sheet 2](evidence/round-2/unlabelled-2.jpg) |
| Moment 39236 and Seeds 136, 160, 162 and 168 | [Matched 3](evidence/round-2/matched-3.jpg) | [Horizon 3](evidence/round-2/horizon-3.jpg) | [Sheet 3](evidence/round-2/unlabelled-3.jpg) |

[Unlabelled sheet key](evidence/round-2/unlabelled-key.json) · [Teal Fault against 052 D](evidence/round-2/teal-fault-material.jpg)

**Infinite Descent (053 C)** retains Infinite Field's long turns and compresses more material on one side of the approach. A preliminary render samples outward from the opening and tracks a visible join between two pigments. The final render turns that join inward near the opening with its neighboring edges and grain. On the first pass, the search missed Teal Fault and Seed 150 because the joins faded early. Extending the search and following those same pigments into the last part of the spiral made the intake visible in more cases.

- **Teal Fault** is the clearest improvement over Infinite Field. Its copper forms an arc over the mouth and meets the black on the right. The turquoise and magenta still sweep across the page. The more irregular geometry and rougher surfaces of 052 D remain the material benchmark.
- **Seed 159** has the clearest progression in scale. A broad outer blue field gives way to smaller orange and gold turns, then the red-blue boundary meets the upper edge of the void. That last blue tip is fairly blunt. **Seed 166** has a quieter yellow-green entry, with more of the contrast retained in the wider curve.
- **Orange Descent** still reads better in 052 E, where the broad copper bank gives the cobalt more room. **Seeds 150 and 178** still have clearer directional intake in 052 E2. Infinite Descent keeps their long turns visible, but the selected join has less contrast than E2's amber streak in Seed 150.
- Deepened Funnel still makes the broad foreground in Seed 152 the most distinct from its inner seams. Infinite Field is very close to Infinite Descent at thumbnail scale in several rows. The strongest differences are visible at the horizon.

At this stage I would advance Infinite Descent alongside Infinite Field. The fixed void and continuous spiral hold across the matched set. A painted seam reaches the opening more reliably in the synthesis, but its visual strength varies. Stronger foreground-to-middle scale differences and a less repeated curl still need work. The native A2 texture and the consistency across seeds 121–180 remain open checks.

### Reproduce Round 2

With the same local capture server running, execute:

```powershell
node experiments/053/capture.mjs 2
python experiments/053/sheets.py 2
```

The [Round 2 render manifest](evidence/round-2/renders.json) records the matched inputs, PNG hashes, and the selected pigment join and measured approach for Infinite Descent. The selected join was measured at 1 mm and 7 mm outside the black edge in all 13 Infinite Descent renders. The 79 captures include 40 archived 052 comparisons, including 052 D for Teal Fault. The Round 1 treatment fingerprints and the archived 052 fingerprints were checked again.


## Round 3 · Seed sweep and print recommendation

[Infinite Field, seeds 121–180](evidence/round-3/sweep-b.jpg) · [Infinite Descent, seeds 121–180](evidence/round-3/sweep-c.jpg)

| Works | Against 052 | Event horizon | Against 047 and 048 |
| --- | --- | --- | --- |
| Teal Fault and Seeds 122, 159 | [Shortlist 1](evidence/round-3/shortlist-1.jpg) | [Horizon 1](evidence/round-3/horizon-1.jpg) | [History 1](evidence/round-3/history-1.jpg) |
| Seeds 172, 168, 166 | [Shortlist 2](evidence/round-3/shortlist-2.jpg) | [Horizon 2](evidence/round-3/horizon-2.jpg) | [History 2](evidence/round-3/history-2.jpg) |
| Vermilion Plume and Seeds 152, 153 | [Shortlist 3](evidence/round-3/shortlist-3.jpg) | [Horizon 3](evidence/round-3/horizon-3.jpg) | [History 3](evidence/round-3/history-3.jpg) |

[All 13 matched benchmarks, part 1](evidence/round-3/matched-1.jpg) · [Part 2](evidence/round-3/matched-2.jpg) · [Part 3](evidence/round-3/matched-3.jpg)

[Unlabelled 1](evidence/round-3/unlabelled-1.jpg) · [Unlabelled 2](evidence/round-3/unlabelled-2.jpg) · [Unlabelled 3](evidence/round-3/unlabelled-3.jpg) · [Key](evidence/round-3/unlabelled-key.json)

Infinite Field varies the width and direction of the middle turns by seed while preserving the same Genesis pigment inventory. Infinite Descent carries the same idea into a more asymmetrically compressed spiral. Its final approach narrows the two flanks of the selected pigment join together. This made the intake easier to read in Teal Fault and Seed 172. The recurring hook is still visible in seeds such as 130 and 139. Seed 133 groups several similar values around the opening and reads weakly at thumbnail size. The two 053 studies remain close on many thumbnails, with the main differences visible in the approach.

**Recommend Infinite Descent for the four A2 masters.**

| Work | Reason to include | Native A2 comparison |
| --- | --- | --- |
| Teal Fault | A broad turquoise current and magenta bank tighten around the copper join at the edge. 052 D sets the benchmark for the roughness of the larger pigment masses. | [Foreground, middle distance and horizon](evidence/round-3/native-teal-fault.jpg) |
| Seed 122 | Thick, broken warm deposits squeeze into a smaller gold and cool passage. The foreground remains especially tactile. | [Foreground, middle distance and horizon](evidence/round-3/native-seed-122.jpg) |
| Seed 159 | The clearest sequence of scales. Wide cobalt gives way to the gold middle turn and a small red-blue meeting at the black. The innermost blue tip still has a hard edge. | [Foreground, middle distance and horizon](evidence/round-3/native-seed-159.jpg) |
| Seed 172 | The quietest composition of the four. A slim gold seam turns into the opening while the broad green field carries the overall movement. | [Foreground, middle distance and horizon](evidence/round-3/native-seed-172.jpg) |

Seed 166 is the alternate for a more saturated set. Seed 168 has softer transitions and a convincing copper approach, but repeats more of Teal Fault's cool balance. In Orange Descent, 052 E still gives the copper and cobalt more breathing room. In Seeds 150 and 178, 052 E2 still has the clearer intake. At native A2, the finest contour marks still show occasional dotted edges, and several compressed deposits have more abrupt boundaries than their foreground counterparts. The native sheets are digitally inspected 512 × 512 pixel crops from the proposed print raster. The physical print and full master verification are separate checks once the selection is made.

### Reproduce Round 3

Keep the same local capture server running.

```powershell
node experiments/053/round3.mjs sweep
python experiments/053/sheets.py 3 sweep
node experiments/053/round3.mjs shortlist
python experiments/053/sheets.py 3 shortlist
node experiments/053/round3.mjs proofs
python experiments/053/sheets.py 3 proofs
node experiments/053/history.mjs
python experiments/053/sheets.py 3 history
```

The [verification summary](evidence/round-3/verification.json) records 120 sweep captures, 65 benchmark captures and 39 matching 052 fingerprints. Infinite Descent's selected join was detected 1 mm and 7 mm outside the black edge across all 60 automatic seeds. The [sweep records](evidence/round-3/sweep.json), [shortlist records](evidence/round-3/shortlist.json), and [native crop records](evidence/round-3/proofs.json) preserve the Genesis inputs, renderer version, and PNG fingerprints.


## Approved A2 masters

Infinite Descent was selected for the following works at `t = 0.52`. Each master is an opaque RGB PNG at **4961 × 7016 pixels**, tagged **300 PPI** with an embedded **sRGB ICC** profile.

| Artwork | A2 PNG | Reproduction record |
| --- | --- | --- |
| Teal Fault (Seed 19) | [Download](evidence/final/a2/O_8685a26e7f6f_seed-19_t-0.52_4961x7016.png) | [Record](evidence/final/records/teal-fault.json) |
| Seed 122 | [Download](evidence/final/a2/O_7492de621ace_seed-122_t-0.52_4961x7016.png) | [Record](evidence/final/records/seed-122.json) |
| Seed 159 | [Download](evidence/final/a2/O_c9bbcc9bc305_seed-159_t-0.52_4961x7016.png) | [Record](evidence/final/records/seed-159.json) |
| Seed 172 | [Download](evidence/final/a2/O_eb16d63a8362_seed-172_t-0.52_4961x7016.png) | [Record](evidence/final/records/seed-172.json) |

All 60 native-resolution tiles reproduced byte for byte in an independent Chromium session. Independently rendered patches matched the assembled prints at sampled tile joins and the event horizon. The final encoding was checked for complete raster coverage, lossless RGB pixels, opacity, dimensions and the embedded profile. The manifest records file and pixel hashes, the render environment, and the exact artwork IDs. These are digital verification results. [Master preview sheet](evidence/final/masters.jpg) · [Print verification manifest](evidence/final/print-exports.json)

With the same local capture server running, reproduce and verify the masters with the following commands.

```powershell
node experiments/053/print.mjs
node experiments/053/print.mjs replay
python experiments/053/print_proofs.py
```

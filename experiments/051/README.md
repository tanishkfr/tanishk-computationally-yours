# O · Experiment 051 | Gravitational Spiral

## E · Integrated Gravitational Spiral

The opening keeps A’s position and ellipse for the same seed. Pigment keeps C’s long colour paths through the broad turn, and one seam takes B’s shorter route into the edge. The tighter folds gather on one side and ease before they reach the opening. During Consumption, some banks reach the edge ahead of their neighbours, opening a break in the remaining pigment.

[Print shortlist](evidence/final/shortlist.jpg) · [Native A2 crops](evidence/final/native-details.png) · [Labelled 046–051 comparison](evidence/final/matched-history.jpg) · [Unlabelled comparison](evidence/final/matched-unlabelled.jpg) · [Unlabelled key](evidence/final/unlabelled-key.json) · [Matched A–E treatments](evidence/final/treatments.jpg) · [E seed sweep](evidence/final/sweep-e.jpg)

Vermilion Plume is the clearest synthesis. The cobalt stays broad while the red folds tighten and a narrow magenta seam reaches the black edge. Orange Descent is slower across the page, but the blue and copper meet directly at the opening. Seed 162 tests the same pull with closer values and a quieter edge. In Moment 39236, the angular gold bank stays open through the lower half of the sheet. Teal Fault is still a useful limit. Its violet contours repeat around much of the opening, and some automatic seeds retain the tight hook visible in the earlier studies. [Opening details](evidence/final/opening-details.jpg) · [Recorded origins](evidence/final/recorded-origins.jpg)

### A2 masters

Four opaque **4961 × 7016 px** PNG masters at **300 PPI**, tagged sRGB, with three unscaled **440 × 440 px** crops per master. The seven-work shortlist also includes Teal Fault, Seed 136, and Seed 168. The crops show sharp pigment edges in Vermilion Plume and a softer blue-to-copper join in Orange Descent. Fine lines still repeat through the open blue in Moment 39236. The file checks are digital. Paper, ink, and shadow separation remain for physical proofing.

| Work | A2 master | Genesis and reproduction settings |
| --- | --- | --- |
| Vermilion Plume | [PNG](evidence/final/a2/O_e6e2cddbefa5_seed-305572_t-0.52_4961x7016.png) | [JSON](evidence/final/records/vermilion-plume.json) |
| Orange Descent | [PNG](evidence/final/a2/O_9ba5ef203a38_seed-968840_t-0.52_4961x7016.png) | [JSON](evidence/final/records/orange-descent.json) |
| Seed 162 | [PNG](evidence/final/a2/O_15311e1cdada_seed-162_t-0.52_4961x7016.png) | [JSON](evidence/final/records/seed-162.json) |
| Moment 39236 | [PNG](evidence/final/a2/O_ce1f1a28fb2c_seed-39236_t-0.52_4961x7016.png) | [JSON](evidence/final/records/moment-39236.json) |

[Checksums, all 12 crop coordinates, and the complete shortlist](evidence/final/print-exports.json)

### Motion studies

Both silent films run eight seconds at 24 fps. The two-work study places **Vermilion Plume** on the left and **Seed 162** on the right, both in E. The matched study holds Vermilion Plume’s origin and time constant, with **050** on the left and **051 E** on the right. In Seed 162, the outer green field recedes past the thin purple seam. Vermilion Plume holds a bright piece of pigment near the opening late in the sequence, where it can still read as a separate fragment. [Two E works](evidence/final/motion.mp4) · [050 and 051 matched](evidence/final/motion-matched.mp4) · [Filmstrip](evidence/final/motion-contact.jpg) · [Motion records](evidence/final/motion-records.json)

### Verification and reproduction

The final check reproduced all 338 records and PNGs from the A–D review and matched 18 historical captures against their archived fingerprints. The opening geometry held across A–E for the same seed. All 300 automatic sweep images had opaque black centre pixels. The print proof checks PNG CRCs, sRGB and 300 PPI tags, full tile coverage, opacity, and an independently rendered patch across two tile seams. The motion files decoded fully and played to the end in Chromium. [Browser and comparison checks](evidence/final/verification.json) · [Render manifest](evidence/final/renders.json) · [Print verification](evidence/final/print-exports.json) · [Video probe](evidence/final/motion-probe.json) · [Playback](evidence/final/motion-playback.json)

From the 051 checkout, use the local server described below, then run the final capture and proof scripts. The E records use `051-e-v1`. A–D retain `051-v1`.

```powershell
node experiments/051/capture.mjs final
python experiments/051/sheets.py final
node experiments/051/finish.mjs print
python experiments/051/proofs.py print
node experiments/051/finish.mjs motion
python experiments/051/proofs.py motion
node experiments/051/finish.mjs playback
```

## A–D review

[Matched 046–051 comparisons](evidence/matched-history.jpg) · [Unlabelled comparison](evidence/matched-unlabelled.jpg) · [Unlabelled key](evidence/unlabelled-key.json) · [A–D treatment sheet](evidence/treatments.jpg) · [Opening details](evidence/opening-details.jpg) · [Consumption frames](evidence/consumption.jpg)

The historical sheet uses the recorded Genesis, seed, and Everything time of each painting. Its columns include both Native and Reprojected from 048. [Vermilion Plume · 305572](evidence/vermilion-plume.jpg) · [Teal Fault · 19](evidence/teal-fault.jpg) · [Orange Descent · 968840](evidence/orange-descent.jpg)

The automatic sweep runs seeds 121–180 through all four treatments. The nine earlier automatic seeds and five recorded Moment and Daily origins form separate matched sets. [Sweep A](evidence/sweep-a.jpg) · [Sweep B](evidence/sweep-b.jpg) · [Sweep C](evidence/sweep-c.jpg) · [Sweep D](evidence/sweep-d.jpg) · [Key seeds 48–65](evidence/key-seeds-1.jpg) · [Key seeds 70–76](evidence/key-seeds-2.jpg) · [Key seeds 79–101](evidence/key-seeds-3.jpg) · [Recorded origins](evidence/recorded-origins.jpg)

- **A · Fixed Void Spiral.** A broad turn makes the relationship between the colour and the fixed opening easy to trace. Vermilion Plume carries the red across most of the sheet, with a broad blue bank meeting it at the black edge.
- **B · Absorption Field.** Some bands bend directly into the opening and thin into seams. In Orange Descent, blue and copper meet the black at a narrow join. The nearby green deposit partly breaks away, so the path through it can be harder to follow.
- **C · Harmonic Spiral.** Longer deposits and gentler joins carry orange into gold in Orange Descent. Blue maintains a long path into the black. Teal Fault trades some of B's pressure for clearer transitions between the purple and green.
- **D · Perspective Collapse.** Pigment bands tighten faster as they approach the centre. Vermilion Plume shows the clearest descent through stacked red folds. The folds crowd into repeated contours in Teal Fault and in seeds 134 and 175.

Across the sweep, the centre stays between 49.07% and 50.95% of page width and between 55.00% and 57.00% of page height. The same seed gives A–D the same opening geometry. The recurring tight hook is the main limit on compositional variety, even as direction, palette, width and surface change. The opening details are crops from the comparison renders at their original pixel scale.

## Reproduce the review

From the 051 checkout, serve the parent directory so both the 051 and 046 checkouts are available. Open `/tpersona-051/experiments/051/` to enter a study, seed and time. The capture uses the archived records for the named paintings.

```powershell
python -m http.server 8051 --bind 127.0.0.1 --directory ..
```

In a second terminal, from the 051 checkout:

```powershell
node experiments/051/capture.mjs
python experiments/051/sheets.py
node --test --test-isolation=none tests/simulation.test.mjs experiments/041/genesis.test.mjs
```

The capture uses the installed Playwright Chromium and axe-core. Set `O_PRESS_URL` and `O_PRESS_046_URL` for different checkout addresses, or `O_PLAYWRIGHT_MODULE` and `O_AXE_PATH` for different local installations. Pillow makes the sheets from the captured PNGs. The intermediate PNGs live in `work/`. The manifest contains every record and its SHA-256 fingerprint.

All 18 historical renders matched their archived fingerprints. Each 051 treatment reproduced the same Vermilion Plume image after seeking a different time. The centre pixel was opaque black in all 240 sweep images. Each sampled tile matched the equivalent area of the full render exactly, and each treatment ended on opaque black. The review page passed keyboard and axe checks at 1440, 390 and 320 pixels in Chromium. [Capture manifest](evidence/renders.json) · [Technical verification](evidence/verification.json)

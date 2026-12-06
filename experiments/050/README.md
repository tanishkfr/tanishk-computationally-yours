# O · Experiment 050 | Inward Collapse

Pigment comes into being, gathers, and travels into a small black opening. Some fields turn for most of the sheet. Others enter along a short fold or a seam. **Expressive Collapse** opens the Press and leaves enough room for both kinds of movement. **Single Seam** and **Progressive Compression** produced two of the four selected masters.

[Seven finalists](evidence/finalists.jpg) · [Print masters](#a2-print-masters) · [Blind comparison](evidence/history-unlabelled.jpg) · [Motion studies](#everything-to-nothing) · [Iteration report](ITERATION_REPORT.md)

## In the Press

Open [the experimental Press](index.html) from a local server. Under **Create → Spiral**, choose one of the six 050 studies. Spiral strength changes how far the fields turn. Opening size and position change where and how pigment meets the black. Material compression changes the spacing of inner deposits and the scale of their marks. Use the inward pull and breakup controls at Consumption to see the outer banks travel and fragment. The older studies retain their versions and settings. [Control sheet](evidence/controls.jpg) · [Control measurements](evidence/control-audit.json)

The **Collection** opens each finalist at Everything, with its original seed and Genesis record. Four entries offer a prepared A2 PNG. **Print** can also export the current image, the six moments as a ZIP, or a JSON reproduction record. The experimental Press shares the archive’s interface and pigments. The 049 and earlier experimental pages keep their own renderers. Experiment 046 is preserved in its [release checkout](https://github.com/tanishkfr/tanishk-computationally-yours/tree/f46ea4ef36ad3a0d396c8104e34e6e6f6faf8e94/experiments/046).

## A2 print masters

All four PNGs measure **4961 × 7016 pixels**, with 300 PPI and an sRGB tag. They are opaque and edge to edge.

| Work | Study | Print master and record |
| --- | --- | --- |
| Vermilion Plume | C · Expressive Collapse | [A2 PNG](evidence/a2/O_a52df8b5ec65_seed-305572_t-0.52_4961x7016.png) · [Reproduction record](evidence/records/vermilion-plume.json) |
| Seed 132 | F · Single Seam | [A2 PNG](evidence/a2/O_a75321a47831_seed-132_t-0.52_4961x7016.png) · [Reproduction record](evidence/records/seed-132.json) |
| Seed 160 | C · Expressive Collapse | [A2 PNG](evidence/a2/O_ab3c5139d6c5_seed-160_t-0.52_4961x7016.png) · [Reproduction record](evidence/records/seed-160.json) |
| Seed 172 | D · Progressive Compression | [A2 PNG](evidence/a2/O_5d489d1d3cb1_seed-172_t-0.52_4961x7016.png) · [Reproduction record](evidence/records/seed-172.json) |

Three additional full-composition stills complete the shortlist. [Orange Descent](evidence/finalists/orange-descent.jpg) · [Moment 39236](evidence/finalists/moment-39236.jpg) · [Seed 162](evidence/finalists/seed-162.jpg)

[Full-composition stills](evidence/finalists/) · [Individual 1:1 PNG crops](evidence/details/) · [1:1 detail sheet](evidence/native-details.png) · [Print checksums and crop coordinates](evidence/print-exports.json)

## Comparisons and seed sweep

- All six directions in the [matched study sheet](evidence/treatments.jpg), the [first draft](evidence/first-treatments.jpg), and the [second draft](evidence/second-treatments.jpg).
- Vermilion Plume, Teal Fault, and Orange Descent matched by Genesis, seed, and Everything time across 045, 046, 047 Hybrid, 048 Native, 048 Reprojected, 049, and 050. [Labelled paintings](evidence/history.jpg) · [Unlabelled paintings](evidence/history-unlabelled.jpg) · [Matched native crops](evidence/historical-details.png)
- All nine required seeds across six directions. [48–70](evidence/required-1.jpg) · [74–85](evidence/required-2.jpg) · [101](evidence/required-3.jpg)
- Sixty additional automatic seeds. [121–135](evidence/automatic-121-135.jpg) · [136–150](evidence/automatic-136-150.jpg) · [151–165](evidence/automatic-151-165.jpg) · [166–180](evidence/automatic-166-180.jpg)
- Twelve automatic seeds shown in all six directions, plus three recorded Moment origins and two Daily origins. [Alternates 1](evidence/alternates-1.jpg) · [Alternates 2](evidence/alternates-2.jpg) · [Alternates 3](evidence/alternates-3.jpg) · [Genesis, including Moment 39236](evidence/genesis.jpg)

## Everything to Nothing

Existence begins with faint pigment at the margins. In Desire and Attraction the banks take shape and start to turn. Everything holds the broadest and richest fields. As material travels inward, the outer paper goes black and each current shortens at its own pace. The last slivers reach the opening, leaving an opaque black sheet. The six print markers stay the same. The historical matter ledger counts the earlier simulation inventory. [Six 050 stages](evidence/stages.jpg) · [Same origin in 049](evidence/stages-049.jpg)

Both silent studies are eight seconds at 24 fps. In the first, Vermilion Plume is on the left and Seed 70 is on the right. In the matched study, 049 is on the left and 050 is on the right, both with Vermilion Plume’s Genesis and time. [Two 050 subjects](evidence/motion.mp4) · [049 and 050 matched](evidence/motion-matched.mp4) · [Filmstrip](evidence/motion-contact.jpg) · [Motion records](evidence/motion-records.json)

## Reproduce and verify

From this checkout, start the first server. In a separate checkout at the [046 release commit](https://github.com/tanishkfr/tanishk-computationally-yours/commit/f46ea4ef36ad3a0d396c8104e34e6e6f6faf8e94), serve the repository root on port 8046. The scripts use Node, existing Playwright Chromium, Pillow, FFmpeg, and axe-core. The runner accepts `O_PRESS_URL`, `O_PRESS_046_URL`, `O_PLAYWRIGHT_MODULE`, and `O_AXE_PATH` for alternate local installations.

```powershell
python -m http.server 8050 --bind 127.0.0.1
```

In a separate terminal at the 050 root:

```powershell
node experiments/050/capture.mjs final
python experiments/050/sheets.py final
node experiments/050/print.mjs
node experiments/050/details.mjs
node experiments/050/motion.mjs
python experiments/050/encode-motion.py
python experiments/050/proofs.py
node experiments/050/verify.mjs
node --test --test-isolation=none tests/simulation.test.mjs experiments/041/genesis.test.mjs
```

Final artworks use `050-v1`. Genesis identifies the recorded origin. The renderer version and settings determine the artwork ID. The six print times determine the collection ID with those same settings and origin. The [render manifest](evidence/renders.json) records settings and hashes for 251 stills. The [draft archive](evidence/drafts/) stores the two earlier shader revisions as patches against the final shader, with their own source hashes and render manifests. Use `git apply --unidiff-zero experiments/050/evidence/drafts/<round>.patch` in a disposable checkout before running `capture.mjs first` or `capture.mjs second`, followed by `sheets.py` with the same argument.

[Browser verification](evidence/verification.json) · [Unit tests](evidence/unit-tests.txt) · [Video metadata](evidence/motion-probe.json)

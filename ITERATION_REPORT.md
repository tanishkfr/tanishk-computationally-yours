# O — visual development, round 1

## Objective

Explore O's contradiction: a beautiful process of consumption that ends in an empty universe. This is an exploratory round, not a finished work. The source identity and manifesto remain student-owned placeholders; the brief supplied in the conversation describes O.

## Experiments

All four studies use the same underlying seeded inventory of 42 pieces of matter. Each piece has an arrival time, an end time, location, orientation and colour chosen once from the seed. Its position and deformation are calculated from time. O's radius grows with the number of pieces whose end time has passed; pieces do not respawn. This is a designed timeline, not a physical simulation. The four experiments change the geometry drawn for each piece.

| Study | Hypothesis | Evidence | Commit |
| --- | --- | --- | --- |
| 001 | Folded membranes become more intricate under pressure. | [Contact sheet](experiments/001/contact.png) · [sequence](experiments/001/sequence.png) · [critique](experiments/001/README.md) | `a6c8487` |
| 002 | Ordered grids fracture as information is consumed. | [Contact sheet](experiments/002/contact.png) · [sequence](experiments/002/sequence.png) · [critique](experiments/002/README.md) | `228bc1d` |
| 003 | Intersecting waves create woven interference as matter is compressed. | [Contact sheet](experiments/003/contact.png) · [sequence](experiments/003/sequence.png) · [detail](experiments/003/detail.png) · [critique](experiments/003/README.md) | `67ef173` |
| 004 | Grains stretch into trajectories that suggest velocity. | [Contact sheet](experiments/004/contact.png) · [sequence](experiments/004/sequence.png) · [critique](experiments/004/README.md) | `1a1bb8d` |

Each sheet shows seeds 1–6 at time 0.58. Each sequence shows seed 1 at time 0, 0.2, 0.4, 0.6, 0.8 and 1. Turbulence is 1. Each folder preserves the corresponding source and parameter settings. The PNGs are browser captures of SVGs; they are not the 300 PPI archival exports.

![Interference: six moments of one universe](experiments/003/sequence.png)

![Interference: close detail](experiments/003/detail.png)

## Findings and critique

The wave crossings in 003 create the richest material and make abundance feel more seductive than the other studies. The empty ending is visibly different from the busy middle. The grid in 002 supplies an intelligible sense of information, while 004 gives a clearer hint of velocity. The first two and the last study, however, all feel like isolated objects dispersed on a page. None yet achieves the overwhelming pressure, microscopic complexity or dramatic direction of the brief.

The close-up of 003 shows why it is promising and why it remains incomplete: its crossing lines form intricate woven areas, but the strips repeat a similar sine wave and resolve into rectangular patches. Seeds rearrange and rotate pieces, but do not yet produce substantially different overall structures. The fixed number of uniformly scattered pieces contributes to that sameness. The work is not yet convincing without its explanation.

The timeline is coherent in the limited sense that the same seeded pieces persist across time. It does not yet implement material transforming into another material: the four studies are alternatives, not combined states. Nor does a piece actually cross a simulated event horizon: its seeded end time removes it, while O's size counts those removals. Fade changes stroke thickness rather than continuous opacity and can still pop. The apparent void is an outline and does not mask strokes. These are central creative and technical limitations to address, not evidence of a solved simulation.

## Reproducibility and tests

- The live branch preview is provisionally study 003, selected for comparison rather than as a final artistic decision. Its controls are time and turbulence. The output is A2, 420 × 594 mm.
- On the selected version, six repeated renders of seed 1 at times 0, 0.2, 0.4, 0.6, 0.8 and 1 were byte-identical in each pair. Seed 2 differed from seed 1. Turbulence extremes 0 and 3 rendered without error; this is a limited test, not exhaustive.
- In a local browser, the press loaded, the 20-item contact sheet opened, and selecting the second tile selected seed 2. SVG and 300 PPI PNG downloads completed. The PNG measured 4961 × 7016 pixels; the SVG retained A2 dimensions and no background rectangle. The PNG uses the dark background; the plotter SVG deliberately does not.
- A seed-1 default render displayed 1849 marks and approximately 80 ms in this browser. Timings vary by machine. SVG files can be large and dense: closely spaced lines and light inks require real pen and paper tests. Screen interference may not translate faithfully to a plotter. No physical, resin or 3D fabrication test was performed.
- The SVG groups strokes by colour in the selected version. Colour and very fine lines are intended for visual experiments, not a proven pen set. No changes were made to the press architecture. Batch rendering was not run because it writes to the protected `outputs/` directory; its shared rendering engine was exercised directly instead.

## Recommended next round

Develop 003's interference as one possible ingredient, not the whole visual identity. Try a smaller number of much larger asymmetrical structures with linked fragments, seeded composition-level differences, and actual transformation from coherent geometry into dispersed matter. Give each piece a trajectory that reaches a visible boundary before removal, tie O's growth to an explicit conserved quantity, and test whether the time curve produces a genuinely climactic consumption stage. Compare these changes against 002's information loss and 004's directional marks. Test plotting on paper before making fabrication claims.

## Branch and preview

Branch: [`o/visual-development`](https://github.com/tanishkfr/tanishk-computationally-yours/tree/o/visual-development). The last experiment checkpoint before this report is `1a1bb8d`; the branch history contains the report commit and its full SHA. The existing Pages site is associated with the main branch, so no branch preview URL is assumed and no deployment settings were changed.

For a local preview, run a static web server from the repository root, for example `py -m http.server 8000`, and open `http://localhost:8000/`. The press needs HTTP rather than opening `index.html` as a file. To reproduce an earlier study, use its saved `system.js` and `params.json` with the unchanged press in a separate copy of the repository.

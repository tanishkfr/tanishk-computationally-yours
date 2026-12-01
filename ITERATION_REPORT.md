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

---

# Round 2 — restore the presence of the void

## Aim and outcome

Make O unmistakable before adding material complexity, then replace scheduled disappearance with finite matter that actually reaches a growing boundary. Three new studies were made and visually inspected at thumbnail, page and detail scales. **007 is the strongest of this round for its combination of a visible void, movement and material variety, but it is not a finished or visually exceptional result.** It still resembles a radial starburst and falls short of the brief's continuous folding fabric, intricate surfaces and overwhelming richness.

| Study | Direction and refinement | Evidence |
| --- | --- | --- |
| 005 | Seeded clusters of simulated trajectories; a second pass strengthened strokes near O. | [First pass](experiments/005/pass1.png) · [six seeds](experiments/005/contact.png) · [sequence](experiments/005/sequence.png) · [critique and source](experiments/005/) |
| 006 | Joined neighbouring particles into a web, then interpolated strands between their recent paths. | [First pass](experiments/006/pass1.png) · [second pass](experiments/006/pass2.png) · [six seeds](experiments/006/contact.png) · [sequence](experiments/006/sequence.png) · [critique and source](experiments/006/) |
| 007 | Combined streams and a smaller connected field; split some matter into two equal-mass fragments. A second pass increased field presence and added white highlights near O. | [20 seeds](experiments/007/contact-20.png) · [12 moments](experiments/007/sequence-12.png) · [detail](experiments/007/detail.png) · [critique and source](experiments/007/) |

![Twenty seeds, experiment 007](experiments/007/contact-20.png)

![Twelve moments, seed 1](experiments/007/sequence-12.png)

Full compositions at 1400 × 1980 pixels: [seed 1](experiments/007/art-seed-1.png), [seed 4](experiments/007/art-seed-4.png), [seed 9](experiments/007/art-seed-9.png). [Monochrome comparison](experiments/007/monochrome.png). [Short animated sequence](experiments/007/progression.gif). These are review captures, not archival 300 PPI output. Exact defaults and time values are in [007's notes](experiments/007/README.md) and its saved parameter file.

## What changed

The seed creates a finite inventory with initial mass, position, speed, angular bias, material class, arrival step and fragmentation threshold. From the beginning, a fixed-step simulation is replayed up to the requested time. Each active piece accelerates inward with a tangential and oscillating component. This is an artistic force, not an astrophysical calculation. A segment/circle intersection detects a horizon crossing, including a segment that passes all the way through in one step. A growing horizon can also engulf a piece already inside it.

When a piece reaches the horizon, its mass moves from active to consumed. A chosen piece may split into two children of half its mass; neither the split nor the interpolated drawing strands adds inventory. Pending + active + consumed equals initial mass. The radius is `17 + 52 × sqrt(consumed / initial)` mm, so it grows monotonically from 17 to 69 mm. The marks depicting recent paths are **traces**, not active matter, and can remain briefly after absorption. Their line segments and the field links are clipped with an additional 1 mm clearance to keep rounded stroke ends outside the horizon. O's visible boundary is an outline; the dark interior is the press background, not a filled plotter shape.

The field is a visual interpolation between nearby simulated paths. It does not yet model a continuous material with its own conserved mass, and neighbourhoods can change abruptly. The 007 material selector changes the emphasis of these visual connections; it is not a complete physical material system. The colour option compares prismatic and monochrome ink; some fast paths close to O turn white. No Canvas or WebGL renderer was added: the existing stroke-only SVG engine was sufficient for these preliminary studies, although a richer renderer remains worth exploring separately.

## Visual judgement

The void now reads at thumbnail scale and the first and final frames echo one another with a much larger final circle. The 20-seed sheet shows meaningful changes in the direction of the main incoming clusters, but all seeds remain fundamentally centre-and-rays compositions. At full scale 007 has clearer hierarchy than round one, yet the consumption is not as spectacular as requested. The close-up exposes many straight, hair-like strokes and simple polygonal links, not the wished-for liquid or crystalline detail. The final emptiness follows actual exhaustion in the tested examples, but its faint outline can disappear on a dark screen. The sparse beginning and end make the arc legible; the transition still feels abrupt.

## Verification and limits

- `node tests/simulation.test.mjs`: **5 passed, 0 failed**. The checks cover conservation and monotonic growth over six times for four seeds, split mass, a high-speed crossing, clipping of the rendered line centres with clearance, and seeking reproducibility. The standard `node --test` launcher encountered a sandbox `spawn EPERM`; running the same test file directly succeeded.
- An additional 40 runs used seeds 1–20, attraction 0.5 and 2, maximum angular momentum and turbulence, and full fragmentation. At time 1 the maximum remaining mass and maximum measured ledger error were both zero. This is sampling, not proof for all possible seeds and parameters.
- The browser contact sheet displayed 20 seeds and selected seed 2. With the final version, SVG and 300 PPI PNG downloads completed; the PNG was 4961 × 7016 pixels and the background-free SVG retained 420 × 594 mm dimensions. The SVG uses light strokes with no background for plotting; it may be hard to see on white paper and needs a real pen/paper test.
- One default browser render showed 7,666 marks and about 155 ms; timing varies. Before the final small clipping adjustment, a Node run rendered 20 default seeds in about 1.1 seconds and produced about 17.6 million SVG characters. A 20-up DOM can be costly on slower devices; no broad device benchmark was performed.
- The GIF is a 30-frame, 420 × 594, 6 fps, five-second, silent sequence of real simulation renders. FFprobe verified its dimensions and duration; individual stills were inspected, but continuous playback was not reviewed. No physical fabrication or 3D artefact was tested.

## Next questions

Experiment with a genuinely continuous surface whose points share an explicit material topology and tear under measurable strain, rather than reconnecting nearest neighbours each frame. Investigate stronger angular curvature and more spatially varied depth while preserving the readable centre. Compare the same mass-conserving simulation with a separate higher-fidelity screen renderer and a deliberately designed vector interpretation if screen richness cannot be expressed by the pen. Test the horizon outline and selected inks on actual paper before claiming plotter suitability.

The working preview remains on [`o/visual-development`](https://github.com/tanishkfr/tanishk-computationally-yours/tree/o/visual-development); the branch history contains each checkpoint and the current report commit. No branch preview URL or GitHub Pages change is assumed. Run a static server from the repository root to preview locally, as described in the round-one section above.

---

# Round 3 — experiment 008 checkpoint

Experiment 008 is a first Canvas 2D study, kept separate from the Press. It turns the existing active particles into a smooth density field with coherent colour and rippled illumination; no new simulated mass is introduced. The original SVG export remains a separate vector interpretation. [Six seeds](experiments/008/contact.jpg), [six narrative moments](experiments/008/sequence.jpg), [composition](experiments/008/seed-1.png), [detail](experiments/008/detail.png), [first pass](experiments/008/pass1.png), and [source and critique](experiments/008/README.md) document the work.

The second pass is brighter and more continuous than the first, and the void remains visible. It still looks too regular and synthetic to convincingly suggest compressed material: the ripples are screen-space decoration rather than persistent matter being deformed by gravity. The study was provisional; the continuation and comparison are recorded below. Existing simulation tests passed (5/5); seed 1's ending was checked against the mass ledger. No changes were made to the Press or the simulation.

## Round 3 — continuation: 009–011

**Assessment:** 011 is the strongest *lifecycle sketch* because it combines recognisable moving facets with a granular state tied to fragmentation. It is not a finished artwork and does not yet meet the objective of a convincing, spectacular universe under gravitational pressure. At thumbnail scale it remains centre-and-rays; the surface is made of overlapping individual tiles, not a shared membrane; the transition to grains is abrupt. The 20 seeds mostly rearrange similar clusters. The work is useful evidence for the next creative decision, not proof of visual excellence.

| Study | Technique and outcome | Visual evidence |
| --- | --- | --- |
| 008 | Soft density footprints and screen-coordinate colour folds. Strongest broad colour fields, but foggy and decorative; texture does not travel with matter. | [Six seeds](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/008/contact.jpg) · [sequence](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/008/sequence.jpg) · [source and critique](https://github.com/tanishkfr/tanishk-computationally-yours/tree/o/visual-development/experiments/008) |
| 009 | Independently moving polygons with local facet coordinates, stretched and narrowed by proximity. Their texture travels with the item, but the repeating tiles do not share topology or form a convincing large membrane. | [Six seeds](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/009/contact.jpg) · [sequence](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/009/sequence.jpg) · [source and critique](https://github.com/tanishkfr/tanishk-computationally-yours/tree/o/visual-development/experiments/009) |
| 010 | Deterministic visual grains around each active item and streaks aligned with its recorded movement. The denser pass is more granular, but resembles a radial cloud. | [Six seeds](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/010/contact.jpg) · [sequence](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/010/sequence.jpg) · [source and critique](https://github.com/tanishkfr/tanishk-computationally-yours/tree/o/visual-development/experiments/010) |
| 011 | Facets become less prominent near the horizon, and broken pieces appear as grains; recent simulated movement supplies streak direction. Material states read more clearly, but the result still feels like a burst rather than a continuous surface being crushed. | [20 seeds](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/011/contact-20.jpg) · [12 moments](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/011/sequence-12.jpg) · [animation](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/011/progression.gif) · [source and critique](https://github.com/tanishkfr/tanishk-computationally-yours/tree/o/visual-development/experiments/011) |

011 full 1260 × 1782 compositions: [seed 1](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/011/art-seed-1.png), [seed 4](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/011/art-seed-4.png), [seed 9](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/011/art-seed-9.png). Detail crops: [1](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/011/detail-1.png), [4](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/011/detail-4.png), [9](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/011/detail-9.png). The contact sheets are each under 700 KB. All seed comparisons use time 0.48 and the defaults in [the configuration](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/config/params.json); the 12 moments and GIF use seed 1. The GIF contains 36 frames at 140 ms each.

The simulation, vector Press, parameters and horizon-crossing rule are unchanged. Raster samples and facets do not add simulated mass. 009–011 are separate Canvas studies with seed, time and simulation controls and raster PNG downloads; 010 and 011 use a 1260 × 1782 canvas. These are screen images, not plotter geometry or A2 300 PPI archival images. The existing Press retains the distinct stroke-only SVG interpretation.

The five existing simulation tests passed, including conservation, fragmentation, clipping and deterministic seeking. For 011, browser pixel output for seed 1 at time 0.48 matched after seeking to 0.2 and back; seed 2 differed. Seed 1's ledger at time 1 showed zero active and pending mass. These are limited checks, not exhaustive. The GIF opened in a browser and different playback states were observed; continuous smoothness and texture tracking were not independently verified throughout. The 20-seed sheet, full compositions and detail were inspected; the hierarchy and repeated topology remain major shortcomings.

The [working branch](https://github.com/tanishkfr/tanishk-computationally-yours/tree/o/visual-development) contains experiment checkpoints 009 `78270a6`, 010 `ccc6a55`, and 011 `79192e8dd73cf187a6182a548c9d37bb6e056cb4`. The report commit follows the 011 checkpoint in branch history. No merge or deployment change was made.



---

# Round 4 — art before simulation

## Artistic judgement

**015 is the strongest visual candidate so far.** It replaces 011's repeated tiles and radial grains with irregular areas of colour that bend, compress and disappear around O. In the [four-seed comparison](https://github.com/tanishkfr/tanishk-computationally-yours/blob/6ec3ecc2a0099d8a74489a6b5298a2a411b7552e/experiments/015/contact.jpg), each seed has a different silhouette and distribution of negative space. The [close view](https://github.com/tanishkfr/tanishk-computationally-yours/blob/6ec3ecc2a0099d8a74489a6b5298a2a411b7552e/experiments/015/detail-1.jpg) shows eroded colour boundaries, fine deposits and strokes pulled with the material. Its strongest frames could be judged as images without first reading the O concept. This is a candidate for the student's choice, not a declaration that the artwork is finished.

The uploaded references informed the material emphasis: image 1's dark absence within irregular pigment, image 2's warm and cool flowing masses, image 3's layered contour detail, and image 4's intense colour separated by fine dark fissures. The new images are generated by this project's seeded code, without AI image generation or copies of those references.

| Study | Visual finding | Decision |
| --- | --- | --- |
| [012 — living pigment](https://github.com/tanishkfr/tanishk-computationally-yours/tree/6ec3ecc2a0099d8a74489a6b5298a2a411b7552e/experiments/012) | Connected swathes solved the independent-polygon problem but read as smooth coloured ribbons, even after filling them. | Rejected. |
| [013 — organic structures](https://github.com/tanishkfr/tanishk-computationally-yours/tree/6ec3ecc2a0099d8a74489a6b5298a2a411b7552e/experiments/013) | A local differential-growth trial formed connected folds but remained sparse outlines. A separate warped pigment field produced varied, tactile formations. | Carry the field forward; preserve the growth trial as evidence. |
| [014 — painterly marks](https://github.com/tanishkfr/tanishk-computationally-yours/tree/6ec3ecc2a0099d8a74489a6b5298a2a411b7552e/experiments/014) | Material-bound etching adds close detail. The [dark ground](https://github.com/tanishkfr/tanishk-computationally-yours/blob/6ec3ecc2a0099d8a74489a6b5298a2a411b7552e/experiments/014/ember-dark.png) gives O a stronger presence than [warm paper](https://github.com/tanishkfr/tanishk-computationally-yours/blob/6ec3ecc2a0099d8a74489a6b5298a2a411b7552e/experiments/014/ember-paper.png). | Keep the dark ground and subtle etching. |
| [015 — living material](https://github.com/tanishkfr/tanishk-computationally-yours/tree/6ec3ecc2a0099d8a74489a6b5298a2a411b7552e/experiments/015) | Dense cores emerge first, boundaries follow, the field bends under O's pull, and consumption empties it. | Best candidate of this round. |

![Four seeded compositions from 015](experiments/015/contact.jpg)

[Eight moments](https://github.com/tanishkfr/tanishk-computationally-yours/blob/6ec3ecc2a0099d8a74489a6b5298a2a411b7552e/experiments/015/sequence.jpg) show the arc; [three palettes](https://github.com/tanishkfr/tanishk-computationally-yours/blob/6ec3ecc2a0099d8a74489a6b5298a2a411b7552e/experiments/015/palettes.jpg) compare expressive colour. Full 1260 × 1782 pixel compositions: [seed 1](https://github.com/tanishkfr/tanishk-computationally-yours/blob/6ec3ecc2a0099d8a74489a6b5298a2a411b7552e/experiments/015/full-seed-1.png), [seed 3](https://github.com/tanishkfr/tanishk-computationally-yours/blob/6ec3ecc2a0099d8a74489a6b5298a2a411b7552e/experiments/015/full-seed-3.png), [seed 4](https://github.com/tanishkfr/tanishk-computationally-yours/blob/6ec3ecc2a0099d8a74489a6b5298a2a411b7552e/experiments/015/full-seed-4.png). Close views: [1](https://github.com/tanishkfr/tanishk-computationally-yours/blob/6ec3ecc2a0099d8a74489a6b5298a2a411b7552e/experiments/015/detail-1.jpg), [3](https://github.com/tanishkfr/tanishk-computationally-yours/blob/6ec3ecc2a0099d8a74489a6b5298a2a411b7552e/experiments/015/detail-3.jpg), [4](https://github.com/tanishkfr/tanishk-computationally-yours/blob/6ec3ecc2a0099d8a74489a6b5298a2a411b7552e/experiments/015/detail-4.jpg). Every JPEG sheet and crop is under 700 KB. These GitHub links will resolve once the branch checkpoint is pushed.

## Material and ending

015 begins with a finite bounded field of pigment. Each source position has a seeded colour, boundary, grain and birth time. The screen image looks backwards through an inward deformation map to sample that original position. Near O the map bends and compresses more strongly, changing the shapes and their internal pattern. A source sample entering the irregular horizon moves from visible to consumed; no new material is created. The displayed counter samples the source on a regular grid. It is an **artistic inventory**, not physical fluid mass or a claim that raster pixels are conserved. Its invariant is waiting + visible + consumed = initial sample count. The map takes every source position into O at time 1, so the blank ending follows exhaustion.

For seed 1 the sampled count was 10,733 at every checked time. At time 0 all were waiting; at 0.4, 5,552 were visible, 5 consumed and 5,176 waiting; at 0.76, 10,491 were visible and 242 consumed; at 0.93, 8,739 were visible and 1,994 consumed; at 1, all 10,733 were consumed. This is a designed gravitational pull, not astrophysical or fluid accuracy. The strongest abundance is around 0.6–0.76, before the final collapse.

## Reference investigation

[Anders Hoff's Differential Line source](https://github.com/inconvergent/differential-line) describes connected nodes, insertion and local growth; the 013 growth trial tests that general kind of interaction with its own rules, without reproducing Hoff's image. [Jared Tarbell's Substrate archive](https://www.complexification.net/gallery/machines/substrate/) shows how a simple growth rule and sand-like accumulation can produce intricate surfaces. [Jonathan McCabe's Bridges statement and works](https://gallery.bridgesmathart.org/exhibitions/2010-bridges-conference/jonathanmccabe) and [Nervous System's Reaction project](https://n-e-r-v-o-u-s.com/projects/reaction/) show multiscale and reaction-diffusion approaches; this round did **not** implement those processes. [The Met's account of suminagashi](https://www.metmuseum.org/ja/perspectives/playing-with-paper) informed the interest in transported ink and negative space. The current field uses its own multiscale seeded spatial variation and analytical deformation. Hoff's cited site page was unavailable during this round; his public source was accessible.

## Verification and open limitations

The 015 browser capture checked pixel-identical seeking back to seed 1 at time 0.76, a different pixel result for seed 2, constant sampled inventory, monotonic consumption across eight times, and zero waiting or visible matter at time 1. The old Press simulation test file still passed 5/5. Browser screenshots, full compositions, crops and sheets were opened and inspected. No continuous playback or physical print was tested. The fine grain still shows a digital raster character at full resolution, and some etching disappears at page scale. The inverse deformation is approximate and does not simulate fluid mechanics. These are review PNGs, not 300 PPI archival prints or stroke-only plotter SVGs. The Press, `src/system.js`, parameters, and earlier experiments were left intact.

**Implementation checkpoint:** `6ec3ecc2a0099d8a74489a6b5298a2a411b7552e` on `o/visual-development`. The subsequent report commit records this critique. The branch is ahead locally; the GitHub evidence links await push authorization. No merge or Pages change was made.

---

# Round 5 — beautiful destruction, experiments 016–019

## Visual comparison

The [same-seed comparison](experiments/019/comparison-015-019.jpg) holds seed 1, time 0.68 and ember/verdigris constant. 015 has the stronger broad expanse of pigment, but its void remains small and its forms show less directional force. 019 makes O unmistakable: the horizon grows, adjoining colour pulls into narrow arms, and the broad lower field holds its marbled character. The new composition gives up some of 015's abundance by time 0.68. Its strongest full frame is earlier, around 0.52–0.61. This is a trade-off for the student's artistic judgement, not a final selection.

The [four-stage comparison](experiments/019/stages.jpg) uses seed 1, time 0.68, ember/verdigris and 630 × 891 pixels throughout. 016 changes the movement from one squeeze to angularly varied contraction and shear. 017 cuts small source-bound fissures and granular gaps where the material is strained. 018 adds light in strained pigment near the intake boundary and longer veins traced through surviving source material. 019 combines these effects. The source field, marks and seeded composition come from 015, which remains unchanged. The experiments share [one readable renderer](experiments/019/study.js), with a mode for each stage.

![Four stages of the same pigment source](experiments/019/stages.jpg)

## Sequence, compositions and palettes

The [15-frame narrative](experiments/019/sequence-15.jpg) follows seed 1 at times 0, 0.08, 0.16, 0.25, 0.34, 0.43, 0.52, 0.61, 0.68, 0.75, 0.82, 0.88, 0.93, 0.97 and 1, all in ember/verdigris at 630 × 891. Pigment emerges from source cores; the void grows as matter is consumed; the last frame has no surviving source samples. The darker void remains visible against the dark ground after the last pigment disappears. [Continuous motion](experiments/019/continuous-motion.gif) samples 31 evenly spaced times at 10 fps. It supports a motion review but is a short GIF, not a physical exhibition test.

![Fifteen moments of consumption](experiments/019/sequence-15.jpg)

[Seeds 1–4](experiments/019/seeds.jpg) use time 0.68 and ember/verdigris. Their silhouettes and directions differ; each retains the same basic near-horizon fan plus broader outer mass. [Six palettes](experiments/019/palettes.jpg) hold seed 1 and time 0.68: ember/verdigris, solar, bioluminescence, ultraviolet, fossil and chromatic overload. Solar makes the compression feel hot, bioluminescence is more aquatic, ultraviolet separates the negative space clearly, fossil is restrained, and chromatic overload is the most graphic. The ember baseline still offers the strongest balance of warm and cool matter in this small comparison. Palette preference remains the student's decision.

Native procedural renders at 1260 × 1782 pixels: [seed 1](experiments/019/native-seed-1.png) and [seed 3](experiments/019/native-seed-3.png) at time 0.68, and the fuller [seed 1 feast moment](experiments/019/native-feast-seed-1.png) at time 0.52, all in ember/verdigris. [Detail crop 1](experiments/019/detail-1.jpg), [detail crop 3](experiments/019/detail-3.jpg) and [feast detail](experiments/019/detail-feast.jpg) show fissures, grains and the drawn etching without upscaling the review image. Every JPEG sheet and crop is under 700 KB. These images have no physical size or 300 PPI print certification.

## Material rule and verification

015's eight seeded colonies and source-space pigment texture remain the material. The source is sampled on a fixed 5-unit grid over the bounded field. Sorting these samples by distance from O gives an intake radius for each time; a sample enters the consumed count once the radius reaches it. The consumed fraction is `time^2.25` until complete exhaustion at time 1, when the intake passes every corner of the bounded source field. O's displayed radius is `13 + 97 × sqrt(consumed / total)` drawing units. The forward deformation maps surviving source coordinates to the screen; the inverse pixel lookup solves that same map. Source coordinates set colour, grit, fissures and etching. The background void uses the same growing radius.

For seed 1 there were 10,733 samples at every checked moment. At time 0 all were waiting and the horizon radius was 13. At time 0.52, 2,464 were consumed, 6,970 remained active, 1,299 were waiting and the radius was 59.5. At time 0.68, 4,506 were consumed, 6,227 remained and the radius was 75.9. At time 1, all 10,733 were consumed and the radius was 110. The counter says **remaining** because a source sample can be outside the screen; it is not a pixel or fluid-mass count.

`node experiments/019/capture.mjs` passed fixed inventory, monotonic consumption and radius, empty ending, byte-identical seeking back to seed 1/time 0.68, different output for seed 2, and a 500-point forward/inverse check. The latter's worst source-coordinate mismatch was 2.11 drawing units at seed 1/time 0.68. `node tests/simulation.test.mjs` still passed all five Press simulation tests. This does not prove exact inversion for all pixels, seeds and times.

## Limits and next choice

019 conveys a stronger force than 015, but some stretched areas still read as a radial fan. Erosion opens gaps in the original material; detached pieces do not yet have independent acceleration or a visible transition into fine filaments. The brighter passages remain subdued beside the requested overwhelming climax. Late frames can feel sparse before the final circle. The native detail has crisp raster grain that needs a real print test. A 1260 × 1782 pixel screen image is far below a 300 PPI A2 print, and no plotter geometry has been created or tested. The existing Press, its parameters, `src/system.js`, and experiments 001–015 were not changed.

The clearest next decision is whether to keep 019's enlarged, readable O while bringing back more of 015's broad pigment at the feast stage, or to accept the current spare composition as the destructive direction. This remains a proposal for the student to choose.

---

# Round 6 — Living Flow, experiment 020

## Critical assessment

020 is the strongest synthesis of abundance and O's consuming presence so far. In the [same-seed comparison](experiments/020/comparison-015-019-020.jpg) at time 0.68, 015 still has a compelling, quiet marbled composition; 019 makes the void legible but leaves less pigment near the feast; 020 carries a broad sweep across and beyond the page while the dark horizon remains readable. The new flow gives the material a more active direction than either earlier study. It does not settle the student's final choice: 015 may still be preferred as a standalone still image.

The [eight-seed sheet](experiments/020/seeds-8.jpg) shows sweep, collision, partial vortex, and fracture behaviours from one algorithm. They are recognisably related, yet the large shapes are more varied than 019's repeated fan. The [six-palette sheet](experiments/020/palettes-6.jpg) holds composition and time constant. Ember/verdigris keeps warm and cool material in tension; solar reads hotter, bioluminescence cooler, ultraviolet more theatrical, fossil quieter, and chromatic overload more graphic. These are options for the student, not a palette selection. [Native close views](experiments/020/detail-1.jpg) and [seed 3](experiments/020/detail-3.jpg) show material-bound marks, calmer colour patches, fissures, and fine eroded edges. Near the horizon, some marks still resemble radial filaments; seed 3 can still feel like a corona. Some compositions are densely textured enough to lose hierarchy at thumbnail scale.

The [fourteen-moment narrative](experiments/020/narrative-14.jpg) and [continuous motion preview](experiments/020/continuous-motion.gif) show emergence, an abundant middle, rotation and shear, collapse, and a larger empty ending. The [motion contact](experiments/020/motion-contact.jpg) makes the broad pigment's changing curvature visible between 41 sampled times. The motion is an artistic deformation, not fluid dynamics. The experimental [Press preview](experiments/020/press-desktop.png) keeps controls to the left and the canvas separate; [390 px](experiments/020/press-390.png) and [320 px](experiments/020/press-320.png) captures show its narrow layout.

## Rule and reproducibility

The seeded source field contains finite pigment colonies extending beyond the canvas. Its texture and etched marks remain tied to source coordinates while a continuous map applies inward pull, distance-dependent angular speed, periodic shear, and local seeded eddies. Neighbouring transported source points provide a local strain measure for erosion. The four composition choices alter initial colony placement, not the movement rule. No AI image generation, independent coloured wires, polygon tiles, generic particles, or glow were used.

At each time, a six-unit source grid counts samples that have been born and transported inside O. The horizon responds to the consumed share, rather than following 019's prescribed consumed fraction. A sample already inside before its birth remains waiting, then enters the consumed count at birth. Seed 1 has 13,390 samples: at time 0.68, 11,463 remain active, 1,927 are consumed, and O's radius is 57.7 drawing units; at time 1, all 13,390 are consumed and the radius is 110. This is a deterministic artistic inventory, not conserved fluid mass. Defaults are seed 1, time 0.68, seeded composition, ember/verdigris, and all six numeric controls at 1. Exact generation and evidence commands are in [020's notes](experiments/020/README.md).

## Verification and limits

`node experiments/020/verify.mjs` passed six seeds at seven times: fixed inventory, monotonic consumption, empty endings, deterministic seeking, different seeds, and sampled forward/inverse agreement. The worst mismatch was 0.01 drawing units; an angular-wrap check differed by 0.000103 drawing units, and sampled pixels inside the horizon showed no stray marks. `node experiments/020/verify-controls.mjs` confirmed each numeric dial changes pixels at both ends and checked combined high settings on seeds 1, 4, and 9 at times 0.68, 0.82, and 1; the worst sampled inverse mismatch was 0.01. These samples do not prove the map is one-to-one for every possible seed and parameter. The existing Press tests passed 5/5.

The experimental interface was checked at desktop, 390 px, and 320 px without horizontal overflow; seed randomisation, reset, playback, composition selection, and native PNG download worked in the local browser. The larger download is a 1260 × 1782 procedural raster, not an enlarged review screenshot. Playback uses a 210 × 297 preview to limit CPU cost. The offline GIF samples 41 renders at 10 fps over 4.1 seconds; it encodes 38 distinct frames because three identical ending frames are merged. Live playback is slower on the tested machine. The PNG is not certified for A2 300 PPI archival printing. There is no plotter SVG for 020, paper test, resin export, or physical-accuracy claim. The production Press, `src/system.js`, `config/params.json`, 015, 019, and Pages deployment were not changed.

---

# Round 7 — The Last Painting of the Universe, experiments 021–024

## Curatorial review

020's mineral texture and nearly uniform detail could not carry the student's request for authored painting. [021](experiments/021/README.md) made a virtual brush the unit of construction: curved, tapered strokes with seeded bristle and wash layers. Its close view still looked like clean digital ribbons, so 021 was retained as a technique study. [022](experiments/022/README.md) added large gesture families, unequal pigment roles, and five palette systems. Its colour and silhouette became more varied, but its bright bands and long parallel edges still tended toward a screensaver. [023](experiments/023/README.md) joined those brush identities to the finite material rule and a 22-second movement. At thumbnail scale it has clearer direction than 020; at native scale it is visibly a stack of translucent polygons. The electric palette can overstate every hue at once.

[024](experiments/024/README.md) is the stronger **direction to review**, because its default gold/plum composition gives large masses different jobs, and its short pigment deposits interrupt the clean strips. The [eight-seed sheet](experiments/024/seeds-8.jpg) shows meaningful changes in overall silhouette: broad horizontal collisions, falling vertical gestures, and asymmetric sweeps. Several images have enough momentum and negative space to stand without explanatory text. The [five-study comparison](experiments/024/comparison-015-019-020-023-024.jpg) also keeps 015's quieter, complex material in view. This comparison changes both method and palette; it establishes no controlled winner. 015 may remain the better still image for a student who values ambiguity and material depth over 024's force.

The [native crop](experiments/024/detail-seed-1.png) is the main objection to calling 024 finished. The deposits are directional and attached to the brush, but many are hard-edged slashes over faceted bands, not convincing wet or dry physical pigment. O still has a perfect circular rim, which can read as an imposed mask. The attractive peak is legible, but the disappearance can feel abrupt; it does not reliably make the viewer feel a loss. I cannot defend this as professional, collectible painting or motion art yet. A physical print and a further study of irregular edges, colour restraint, and slower destruction would be needed before that claim. The student should choose whether 015's material field or 024's brush structure is the more promising artistic path.

![Eight distinct outputs from 024](experiments/024/seeds-8.jpg)

## Reference to rule, rather than decoration

The [reference investigation](experiments/023/REFERENCES.md) records the actual opened works and URLs. Sifu suggested large colour separation and focal hierarchy; Mapan suggested judging imperfect deposition and algorithmic gesture; Kōrin and Hokusai suggested a hierarchy between dominant movement and fine detail; splashed-ink painting suggested restraint and active absence; Hobbs suggested composition-level family variation; Hodgin suggested attraction legible through movement. Sifu's Chinese art direction and the Japanese painting sources were considered distinctly. No literal cultural motif or reference image enters the generated output. These are influences on decisions, not evidence that the work reaches those artists' quality.

## Material, movement, and controls

023 and 024 begin with 35 seeded brush strokes and 4,900 fixed inventory samples at default settings. A sample's source position, stroke membership and birth time persist. Its radial distance to O decreases under a continuous, spatially varying map; its angle bends with the shared flow. The growing horizon follows the share of samples consumed. At seed 1/time 0.62, 287 samples are consumed and its radius is 39.5 drawing units; at time 1, all 4,900 are consumed and the artwork is empty except for O. Bristle lines, pigment deposits, transparent layers and dark pools are **render detail carried by those source strokes**, not newly created simulated matter. This is a designed artistic transport rule and approximate visual accounting, not conserved physical fluid. The visible polygons are clipped by the horizon; the sample ledger does not measure every rendered pigment pixel.

The [15-moment narrative](experiments/024/narrative-15.jpg) begins with a quiet small void and ends with a larger void held on screen. Material enters more slowly in 024's discovery phase than in 023. A time-varying angular fold makes the abundant middle move rather than remain a nearly static composition; the radial rule still pulls each sample inward. The [30 fps MP4](experiments/024/living-painting-30fps.mp4) contains 660 separately rendered frames at 840 × 1188 over 22 seconds, with no interpolation, reversal or automatic loop. Its [lightweight contact](experiments/024/motion-contact.jpg) permits a quick check of changing gestures. Even after the fold adjustment, the motion has more geometrical coherence than painterly secondary life, and the late contraction remains fast.

The [minimum/default/maximum sheet](experiments/024/controls-8.jpg) uses identical seed and time for each row. Abundance changes the number of gestures; attraction changes the horizon and how close the remaining mass sits; turbulence changes the curvature; scale and pressure change the broadness and loading of each stroke; pigment and intensity change coverage and chromatic force. Erosion is more evident near O and later in time than at this 0.62 comparison, so it remains a weaker artistic dial at the shown frame. These are visual judgements, not conclusions from pixel hashes. Exact default values and ranges are in [settings.json](experiments/024/settings.json).

## Evidence and limits

The experimental [desktop Press](experiments/024/press-desktop.png) has seed, time, play/pause, restart, composition, palettes, controls, reset, export and presentation mode; [390 px](experiments/024/press-390.png) and [320 px](experiments/024/press-320.png) captures show the narrow layout. The [direct A2-sized raster](experiments/024/a2-seed-1.png) is 4961 × 7016 pixels from the procedural geometry, not an enlarged preview. It has no embedded PPI metadata and has not been print tested. The production Press still provides the separate stroke-only plotter SVG; these experimental translucent raster paintings do not.

`node experiments/023/verify.mjs` and `node experiments/024/verify.mjs` sampled 24 cases across 41 times each, or 984 states per study. 024 passed fixed inventory, monotonic consumption and horizon, empty ending, repeatable seeking, differing seeds, presentation, playback, responsive widths and no browser page errors. Its interactive 420 × 594 preview measured 40.5 redraws per second during the final automated three-second sample on this machine; this is a local measurement, not a universal frame-rate promise. The 024 video was checked as 660 frames, 30/1 fps and 22 seconds. Every JPEG review sheet is under 700 KB. Native stills, crop evidence and controls remain available within each experiment. No AI image generation, imported painting, main-branch merge, production Press edit or Pages deployment was used.

---

# Round 8 — 025: The Beauty of Everything

The student selected 020 as the foundation and supplied three visual references. The former Japanese painting and Sifu direction no longer governs this candidate. [025](experiments/025/README.md) preserves 020 and 024 as comparisons and does not change the production Press. Its finite seeded source field, continuous inward coordinate map, inventory ledger and horizon-based disappearance descend from 020. Its experimental Press retains 024's left controls, presentation mode, playback and native raster download. No reference image is used as a texture or output.

## Actual images and curatorial judgement

The [controlled comparison](experiments/025/comparison-020-024-025.png) holds seed 1, time 0.60 and sweep composition constant. The broad-colour palettes differ because the systems do not share a palette; horizon rules also differ. 020's isolated marbled silhouettes still have more contrast and a stronger individual identity. 024 has large movement but its translucent faceted ribbons are visually less relevant to the selected direction. 025 achieves the requested full field and much wider colour, but some areas read as a bright topographic map rather than layered physical matter.

Three visible refinement stages show the change from [dense neon texture](experiments/025/pass1-hero.jpg), through [broader colour territories](experiments/025/pass2-hero.jpg), to [organic rather than square fragmentation](experiments/025/pass6-hero.jpg). The [selected hero](experiments/025/primary-04.jpg) has a small void, warm and cool coherent regions, continuous inward deformation, and colour to all four edges. A conservative threshold on the rendered review canvas measured **95.9% chromatic coverage outside O** at seed 1/time 0.60. This is a pixel classification, not an inventory measurement or proof of artistic quality.

The [eight-seed sheet](experiments/025/seeds-8.jpg) demonstrates deterministic compositional variation. Seeds 1, 5 and 8 are the strongest primary candidates. The other five show range but are less compelling: some have a dark upper field that weakens the first impression. The [palette sheet](experiments/025/palette-sheet.png) shows Full Spectrum, Mineral, Ember and Nocturne on identical matter and flow. Full Spectrum is the best expression of the brief. The [one-control-at-a-time sheet](experiments/025/parameter-sheet.png) shows abundance, material diversity, colour richness, depth, attraction and turbulence. Abundance and richness change wall-scale appearance; material diversity and depth are clearer close up. Some dials remain too subtle at a distance to earn a final exhibition interface without further curation.

The [primary six prints](experiments/025/primary-series.jpg) use one seed and the visually selected times 0, 0.12, 0.27, 0.60, 0.92 and 1.00. [Alternative A](experiments/025/alternate-a-series.jpg) uses seed 5 with more abundance and depth and less richness; [alternative B](experiments/025/alternate-b-series.jpg) uses seed 8 with less abundance and depth and more turbulence and richness. [Exact settings and material ledgers](experiments/025/settings.json) make them reproducible. The [gallery-wall mockup](experiments/025/gallery-wall.png) places the six actual rendered images in equal A2-proportion frames on a neutral wall. Across the room, the progression from two quiet black prints through the full-spectrum peak and back to a larger absence is legible. At normal distance, Print III and IV are the strongest pair. Close up, [warm cellular marbling](experiments/025/detail-cellular.jpg), [blue fields](experiments/025/detail-blue-field.jpg) and fissures are visible, but the crystalline and translucent structures of references 1 and 3 are less developed than the colour. The funnel shadow creates some apparent depth; it does not yet match the tactile, layered depth of reference 2.

**Adversarial verdict:** the hero might stop a viewer for its colour and contrast, and a pilot A2 print is justified. It does not yet earn a claim of finished collectible or professional exhibition quality. The void still has a too-perfect circular edge, some regions are uniformly busy, the Desire print arrives as bright clumps rather than delicate traces, and the loss accelerates sharply near time 0.92–0.95. The final absence feels stronger after the abundance, but the transition needs more temporal care. Keep 025 as a candidate; the student should judge it against 020 at actual print scale before selecting a final direction.

## Integrity, print and performance

`node experiments/025/verify.mjs` passed 51 sampled timeline states for each of eight seeds (408 ledger states) for finite inventory accounting, monotonic consumption and horizon growth, exhaustion at time 1, repeated-pixel determinism, presentation exit, responsive captures and browser errors. At seed 1/time 0.60, 15,422 of 15,659 inventory samples remain active, 237 are consumed, and the horizon radius is 23.2 drawing units. The spectral trace is calculated from consumed pigment and is not active matter. These samples approximate area; they do not conserve physical fluid.

The A2 export script draws the procedure directly at **4961 × 7016 pixels**, writes 300 DPI JFIF density metadata, and preserves the browser's embedded ICC profile in the JPEG. All six files were checked for those dimensions, density and ICC marker; their [proof sheet](experiments/025/a2-proof-series.jpg) was downsampled from the large exports. The [hero close crop](experiments/025/a2-final-detail.jpg) revealed square digital tears in an earlier pass; replacing that square mask with continuous source-space noise corrected them. The A2 images remain 8-bit RGB and have no physical print proof or printer-specific gamut conversion. The raster does not imply plotter compatibility. A browser-downloaded PNG can be native-resolution but lacks the script's DPI metadata. No `outputs/`, raw data or photos were modified.

The [motion review](experiments/025/primary-motion-review.mp4) contains **720 separately rendered procedural frames at 30 fps over 24 seconds**, verified with FFprobe. Its [12-frame contact](experiments/025/motion-contact.jpg) shows an opening and final hold, substantial middle abundance and a sharp late collapse. The repository review encode is 23 MB; the higher-quality 40 MB original remains local, with no intermediate frames saved. The contact and selected frames were inspected, but uninterrupted playback was not independently judged here. Interactive rendering is the most serious technical regression: a 420 × 594 hero redraw measured about **1.5–2.2 seconds** on this machine, versus 024's reported ~40 redraws per second. The current Canvas 2D inverse map cannot deliver genuinely smooth live 30 fps. Offline frame rendering does not solve interactivity. Acceleration, likely a GPU renderer that preserves the same finite source-space rules, is necessary before a final motion installation. This limitation must be resolved alongside the artistic gaps, not hidden by the still prints.

---

# Round 9 — 026: Material, Light and Depth

## Artistic verdict against the three supplied images

**Keep 025 as the stronger exhibition candidate for now.** The [controlled seed-1 hero comparison](experiments/026/comparison-025-026.jpg) places 025 on the left and 026 on the right at time 0.60 with default full-spectrum settings. 026 has calmer large colour areas, irregular dark cavities, and less of 025's dominant warm/cool angular split. Its [A2 detail comparison](experiments/026/a2-comparison-detail.jpg) also reveals the regression: 025's energetic marbling and colour around O are more arresting, while 026's smooth colour plates and pale etched dashes can feel flatter. These are different flow and horizon rules, so the sheet is a controlled artistic comparison, not a claim of physical equivalence.

The first supplied reference has nested dark liquid cells bounded by remarkably thin luminous films; 026's [membrane close view](experiments/026/detail-membrane.jpg) reaches dark irregular cavities but they often stretch into torn black rivers instead of layered translucent pores. The second reference has a deep oblique opening and thick, directional impasto; the [monochrome depth range](experiments/026/monochrome-depth-sheet.jpg) shows a real inward slope and compressed detail, but 026 still reads largely as a circular aperture and shaded radial texture. The third reference combines broad coherent spectral planes with crystalline cracks and changing optical colour; 026 has stronger local colour variation than 025, yet its [crystal close view](experiments/026/detail-crystal.jpg) is still too soft and its surface lacks that reference's luminous, hard-edged mineral structure. The [pigment](experiments/026/detail-pigment.jpg) and [network](experiments/026/detail-network.jpg) crops are distinct in the isolated studies, though the veins are not yet clearly branching at A2 viewing distance. No reference image was copied into the renderer or generated output.

## Three passes and the collection

[Pass A](experiments/026/pass-a-hero.png) changed the source-space material rules and broke the angular hue assignment. Warped Voronoi cells, faceted mineral cells, low-frequency raised pigment and a source-bound vein field now occupy coherent regions. [Pass B](experiments/026/pass-b-hero.png) replaced the radial brightness multiplier with projected bowl compression, material normals, directional diffuse light and material-dependent glints. [Pass C](experiments/026/primary-04.jpg) enlarged the liquid cavities, let delicate source-space veins arrive before broad bodies, adjusted the horizon response, and rebuilt the memory trace from a weighted distribution of consumed pigment colours. The [material isolation sheet](experiments/026/materials-sheet.jpg), [depth sheet](experiments/026/depth-sheet.jpg) and [opposing-light comparison](experiments/026/lighting-sheet.jpg) make those rules inspectable. The light direction changes the apparent slope, but this is still an artistic height field, not physical surface simulation.

The [six-print review](experiments/026/primary-series.jpg) and [gallery wall](experiments/026/gallery-wall.png) use seed 1, one palette, one set of controls and times **0, 0.12, 0.27, 0.60, 0.84, 1.00**. [Settings and ledgers](experiments/026/settings.json) record each print. Desire now enters as finer filaments rather than 025's bright detached clumps. The 0.84 Consumption frame was chosen after comparing [0.84–0.90](experiments/026/consumption-0.84.jpg); 0.90 had already lost too much of the image. The [12-frame motion contact](experiments/026/motion-contact.jpg) reveals the unresolved timing: abundance lasts through much of the film, then collapses quickly. Print III and IV are still closer in composition than an ideal exhibition arc, and several of the [eight seeds](experiments/026/seeds-8.jpg) retain the same central fan even as colours and surrounding forms change.

## Print, motion, integrity and performance

Six native procedural [A2 JPEGs](experiments/026/a2-proof-series.jpg) were exported at **4961 × 7016 pixels** with 300 PPI JFIF density metadata; the linked proof sheet was downsampled from those files. The [native hero crop](experiments/026/a2-hero-detail.jpg) shows actual pixel detail, including flat black tears, short pale relief marks and fine fissures that should be checked on paper. This is 8-bit raster output, not plotter SVG, colour-managed printer proof or evidence of physical material quality. The [motion review](experiments/026/primary-motion-review.mp4) is 420 × 594, 720 separately rendered frames, 30 fps and 24 seconds; FFprobe verified those values. The 17.7 MB review encode is committed as evidence, while the 32.3 MB master stays local under the MP4 ignore rule. The contact sheet was visually inspected; uninterrupted playback was not independently judged.

`node experiments/026/verify.mjs` passed 51 sampled times for each of eight seeds: fixed inventory, monotonic consumption and horizon growth, exhaustion, repeatable pixels, deterministic seeking, distinct seeds, presentation exit and narrow layouts, with no browser page errors. Seed 1 has 15,167 finite samples: **315 consumed at 0.60**, **2,479 at 0.84**, all consumed at 1. The early count improves slightly on 025's 237 at 0.60, but most disappearance still happens late. `node experiments/026/verify-exports.mjs` checked all six dimensions and density metadata; the production Press tests passed 5/5.

The final [browser benchmark](experiments/026/benchmark.json) measured 025 at **1.52–1.64 s** and exact 026 at **1.92–2.29 s** per 420 × 594 redraw; 026 took **4.46 s** at 630 × 891. A four-iteration approximate inverse reduced the 420 × 594 time to **1.56–1.58 s**, but changed fine edges (420 × 594 SSIM 0.623 against the exact render), so it remains a comparison URL rather than the supported path. The headless browser exposes WebGL2 through **SwiftShader software rendering** with an 8192-pixel texture limit; this is not evidence of hardware GPU speed. No quality-matched GPU port was built. Live 30 fps remains unachieved, and offline video encoding does not repair interaction. Preserve 025, treat 026 as a material and depth study, and let the student choose which specific changes deserve a later renderer rather than claiming this reaches the references.

---

# Round 10 — 027: Sculpting the Universe

## Artistic verdict against the three supplied references

**Approach C (Procedural 3D Displaced Surface) in [027](experiments/027/README.md) is a genuine artistic leap over both 025 and 026, and replaces 025 as the strongest hero candidate.** The [four-generation comparison](experiments/027/comparison-020-025-026-027.jpg) places 020, 025, 026, and 027 side by side at seed 1. 025's colour energy is restored and surpassed, while 026's muddy brown plates, subdued purples, and artificial etched dashes are eliminated. Instead of reading as a flat psychedelic topographic map, [027's hero](experiments/027/hero-seed-1.jpg) reads as raised, physical, multi-material matter plunging into a central abyss.

In the [controlled A / B / C comparison](experiments/027/comparison-approaches-abc.jpg), all three renderers share the exact same deterministic seed, colonies, finite inventory, and baked `1536 × 1536` source-space material maps:
- **Approach A (Enhanced 025)** restores chromatic intensity and removes uniform pixel grit, but still reads as a flat 2D plane with radial darkening.
- **Approach B (2.5D Surface Relief)** derives normals directly from the unified funnel + material height field and adds 12-step ray-marched self-shadowing, 6-tap height-field AO, thin-film iridescence, and chromatic shadows. Every ridge and facet immediately feels physically raised.
- **Approach C (Procedural 3D Surface)** displaces a `440 × 620` WebGL2 mesh into an asymmetric 3D gravitational funnel with a subtle oblique perspective camera and hardware depth testing (`gl.DEPTH_TEST`). Foreground impasto crests and crystal slabs physically overlap and occlude deeper funnel strata as the universe descends into O, while preserving O's unmistakable circular identity and full-bleed portrait framing.

## Material construction, colour, and refinement passes

The [monochrome material study](experiments/027/monochrome-materials.jpg) and [colour material study](experiments/027/materials-colour.jpg) confirm that all four material structures remain clearly distinguishable without relying on hue:
1. **Liquid Membranes**: Macro-scale organic warped cells with nested bubbles, deep velvety translucent cavities, and razor-thin luminous double-meniscus walls.
2. **Crystalline Mineral**: Multi-scale irregular polygonal slabs with flat tilted crystal planes, secondary splinter fractures near cleavage edges, sharp dark cleavage grooves, and optical facet-to-facet thin-film colour transitions.
3. **Raised Impasto**: Broad sweeping palette-knife ridges with asymmetric heaped crests, multi-scale directional bristle grooves, dry pigment tooth, and satin-matte oil shading (corrected from Pass 1's overly glossy plastic sheen).
4. **Organic Networks**: Connected branching vascular ridge webs built from multi-scale Voronoi edges with luminous 3-way junction nodes over a deep dark bed.

Three documented [refinement passes](experiments/027/refinement-passes.jpg) resolved concrete visual flaws found by inspecting the actual renders:
- **Pass 1 → Pass 2**: Removed the harsh binary erosion spiderweb ring around O, replaced hard colony colour seams with softmax colony hue blending, added painterly bristle tooth and higher roughness to impasto, replaced regular crystal stripes with irregular stepped terraces and splinter fractures, and smoothed 3D vertex heights (`440 × 620` mesh) to eliminate sawtooth overhang silhouettes.
- **Pass 2 → Pass 3 (Final)**: Fixed a subtle 1-pixel cyan/green wraparound seam caused by GPU linear filtering across the `355° ↔ 5°` scalar hue boundary by storing hue and saturation as a Cartesian vector `(cos(h)·s, sin(h)·s)` in the `RGBA16F` source map, and expanded colony radii slightly to eliminate a tiny corner notch.

The [high-resolution 3× crops](experiments/027/crops-4-materials.jpg) show clean, physical surface detail across all four materials and O's sculpted rim. The [directional lighting comparison](experiments/027/lighting-comparison.jpg) (`-42°`, `+45°`, `+138°`) confirms that cast shadows, specular glints, and inner funnel wall illumination respond coherently to light direction on identical geometry. The [six-seed sheet](experiments/027/seeds-6.jpg) demonstrates strong compositional and chromatic variety across `sweep`, `collision`, `vortex`, and `fracture` modes without muddy brown regions.

**Honest critical limits:** At `t = 0.11–0.20` in the [8-second motion test](experiments/027/motion-test.mp4) ([contact sheet](experiments/027/motion-contact.jpg)), Approach C's deep vertex drop for unborn regions turns the incoming Desire filaments into dramatic 3D radial shards rather than 026's softer 2D tendrils; softening the vertex height ramp across `time - birth` will be worth exploring before locking a final six-print narrative or exhibition film. O's central horizon remains mathematically circular at the cutoff boundary, though the surrounding sculpted 3D funnel walls and inner-throat shading integrate it far more convincingly than 025 or 026. No new set of six A2 exports was generated in this round, per the development strategy.

## Reproducibility, integrity, and GPU performance

`node experiments/027/verify.mjs` passed all checks with zero console or page errors:
- **World cache & slider-order invariance**: Fixed 026's cache key defect by including `seed`, `composition`, `colourMode`, `palette`, `abundance`, `complexity`, `diversity`, `richness`, and `materialStudy` in `worldKey`. Changing sliders in forward vs reverse order produced **byte-identical canvas SHA-256 hashes** and identical inventory ledgers.
- **Palette-accurate spectral memory**: Consumed inventory samples now store actual palette-mapped RGB colours; switching `palette` between `full`, `ember`, and `nocturne` updates the spectral memory halo accurately (mean ring RGB: `ember (245, 116, 65)` vs `nocturne (59, 140, 241)`).
- **Finite universe**: Verified across 8 seeds × 51 timeline states (408 states): fixed finite inventory (16,612 samples at seed 1, 293 consumed at `t = 0.60`, horizon `25.49`), monotonic consumption and horizon growth, complete exhaustion at `t = 1.00`, repeatable seeking, distinct seeds, presentation mode, and clean 390 px / 320 px layouts. Existing Press tests passed `5/5`.

The [multi-backend benchmark](experiments/027/benchmark.json) measured actual hardware-accelerated WebGL2 vs software WebGL2 and previous CPU baselines:
- **Hardware GPU (NVIDIA GeForce RTX 4060 Laptop GPU, ANGLE Vulkan)**: Approach C runs at **5.70 ms total** (**175.4 fps** effective; 0.43 ms GPU draw + ~5.2 ms JS inventory state) at 420 × 594 and **5.97 ms** (**167.5 fps**) at 630 × 891 — roughly **300×–400× faster** than 025/026's 1,523–2,288 ms CPU redraws. Cold `1536 × 1536` 3×RGBA16F source-map bake took **0.15 ms** GPU (`46.3 ms` including CPU inventory setup); native tiled `1260 × 1782` export took **33.6 ms**.
- **Hardware GPU (AMD Radeon 780M, ANGLE D3D11)**: Approach C ran at **5.24 ms** (**190.8 fps**) at 420 × 594, though 630 × 891 hit a D3D11 pipeline stall (406.7 ms).
- **Software WebGL2 (SwiftShader)**: Approach B averaged **32.6 ms** at 420 × 594; cross-backend pixel comparison against Hardware Vulkan measured **MAE 2.05 / 255 (PSNR 31.84 dB)**, confirming consistent visual output across software and hardware drivers. The 240-frame, 8-second, 30 fps H.264 [motion test](experiments/027/motion-test.mp4) (`6.82 MB`) rendered and encoded in **12.4 seconds**. Production Press, `src/`, `config/`, `outputs/`, and `main` remain untouched.

---

# Round 11 — 028: The Final Universe

## Controlled comparison (027 → 028) and three refinement passes

Built directly on 027's approved WebGL2 Approach C (retaining Approach B as an optional 2.5D print mode), [028](experiments/028/README.md) refines colour, material craft, gravitational depth, narrative pacing, and print sharpness across three controlled passes ([Pass A → Pass B → Pass C](experiments/028/refinement-passes.jpg)) and compares directly against 027 on identical seed, camera, and lighting ([027 vs 028](experiments/028/comparison-027-028.jpg)):

- **Colour sophistication**: 027's bright neon plastic sheen is replaced by a jewel-toned pigment hierarchy (ruby, sapphire, emerald, amethyst, amber-gold) with uneven pigment density, warm ivory-gold highlight roll-off, deep velvety chromatic shadows, and localized fluorescent accents strictly confined to thin liquid membranes, crystal bevels, and vein junctions.
- **Refined four materials** ([3× material close-ups](experiments/028/crops-4-materials.jpg)): Liquid membranes gain 3-scale nested bubbles, uneven film thickness, and subtle internal circulation; crystalline matter shifts to anisotropic, irregular multi-scale mineral slabs with localized inclusions and zero mechanical striping; sculptural impasto retains 027's flowing ridges while adding 020-inspired organic pigment tooth and satin-matte oil shading; organic networks embed partially beneath neighbouring formations and taper from primary trunks into fine capillaries.
- **Gravitational depth & smooth emergence**: Pass B deepens the asymmetric central throat and sweeping sculptural currents; Pass C adds analytical resolution-independent micro-detail, an anti-aliased horizon edge, and a smooth vertex-emergence ramp (`smoothstep(0, 0.14, time - birth)`) that eliminates 027's `t = 0.11–0.20` vertex cliff spikes while preserving delicate incoming spectral filaments.

## Six-print exhibition series, gallery wall, and independent curator evaluation

All six prints in the [primary exhibition series](experiments/028/primary-series.jpg) come from one deterministic universe (seed 1, `auto/sweep`, `full` palette; exact parameters and ledgers in [settings.json](experiments/028/settings.json)) at `t = 0.00, 0.13, 0.27, 0.56, 0.80, 1.00`, mounted in equal A2-proportion frames in the [gallery-wall mockup](experiments/028/gallery-wall.jpg):

- **I — Existence (`0.00`)**: Isolated small void with an intentional whisper of rim presence (`0 / 17,244` consumed, horizon `22.0`).
- **II — Desire (`0.13`)**: Sparse, delicate jewel-toned filaments entering the dark field (`9` consumed, horizon `22.0`).
- **III — Attraction (`0.27`)**: Visually distinct from the hero; long organic trajectories assembling into directional currents (`90` consumed, horizon `22.2`).
- **IV — Everything (`0.56`, [hero JPEG](experiments/028/hero-seed-1.jpg) / [lossless 3× PNG](experiments/028/hero-seed-1.png))**: Full-bleed sculptural abundance surrounding a small, commanding dark opening (`611` consumed, `3.5%`, horizon `24.2`).
- **V — Consumption (`0.80`)**: Asymmetric tearing, folding, and inward collapse into a visibly enlarged void (`3,500` consumed, `20.3%`, horizon `38.3`), retaining enough sculptural majesty to stand alone.
- **VI — Nothing (`1.00`)**: Immense dark void (`17,244 / 17,244` consumed, horizon `124.0`) encircled by a fine, delicate, palette-accurate spectral memory halo.

**Independent curator assessment:**
- *Does the hero stop someone walking past?* Yes — the macro contrast between deep velvety ruby/sapphire/emerald impasto, luminous gold-ivory crests, and the plunging central void reads powerfully from across a room, without the cheap neon-CGI look of 027.
- *Up close and across materials?* Yes — the [native A2 1:1 crops](experiments/028/a2-hero-detail.jpg) show crisp organic mineral cleavage, layered translucent membranes, satin impasto tooth, and an anti-aliased void rim with zero visible tile seams.
- *Across seeds, controls, and presets?* [Six seeds](experiments/028/seeds-6.jpg) remain unmistakably O while varying compositionally; all [five editable presets](experiments/028/presets-5.jpg), [colour/lighting modes](experiments/028/colour-lighting-comparison.jpg), and [parameter ranges](experiments/028/parameter-sheet.jpg) produce clear artistic shifts.
- *Honest limitations:* At `t = 0.56` the hero still consumes only `3.5%` of total inventory (though double 027's `1.8%` and rising to `20.3%` at `t = 0.80`), because preserving a full-bleed hero with a small opening mathematically requires most outer matter to remain outside the horizon until the destructive phase. Exports are 8-bit sRGB JPEGs/PNGs; **no physical print test or CMYK/wide-gamut printer proof has been performed**, so physical gallery-print certification awaits a physical proof.

## Native A2 print quality, 24-second motion artwork, and sustained performance

- **Native A2 exports (`4961 × 7016`, 300 DPI JFIF)**: All six prints (`experiments/028/a2-primary-01.jpg`–`06.jpg`, `0.20–9.82 MB`) were rendered directly via perspective-consistent `1024 × 1024` tiles backed by a `4096 × 4096` GPU source-map bake (taking `0.57–2.08 s` each). A direct **tiled vs untiled** comparison at `1260 × 1782` measured **MAE 0.0022 / 255, RMSE 0.0594, PSNR 72.66 dB**, confirming seamless perspective consistency across tiles.
- **Motion artwork**: [motion-24s-30fps.mp4](experiments/028/motion-24s-30fps.mp4) (`19.98 MB`, `630 × 890`, `30 fps`, `720` separately rendered procedural frames, `24.0 s`, verified with FFprobe) follows a deliberate non-looping emotional rhythm (Stillness → Discovery → Excitement → Overwhelming Beauty → Destruction → Silence) with opening and closing holds ([12-frame contact](experiments/028/motion-contact.jpg)).
- **Verification & sustained benchmarks** ([benchmark.json](experiments/028/benchmark.json)):
  - `node experiments/028/verify.mjs` passed every check with zero errors: repeatability, deterministic seeking, complete cache invalidation, byte-identical slider-order invariance, all 5 editable presets, palette-accurate spectral memory (`ember (237, 78, 62)` vs `nocturne (55, 60, 234)`), 408 finite-inventory states across 8 seeds, responsive `390 px` / `320 px` layouts, all 6 A2 300 DPI headers, and MP4 stream metadata. Existing Press tests passed `5/5`.
  - **NVIDIA RTX 4060 (ANGLE Vulkan)** sustained **156.9 fps** (`6.30 ms` avg, `7.4 ms` p95) at `420 × 594`, **156.7 fps** at `630 × 891`, and **160.7 fps** at `840 × 1188` across 60 continuous frames; seed randomisation + `2048 × 2048` source bake averaged `42.4 ms` (`0.20 ms` GPU bake).
  - **AMD Radeon 780M (ANGLE D3D11 Adaptive)** sustained **145.7 fps** (`6.80 ms`) at `420 × 594`; at `630 × 891` the first frame after canvas resize still exhibits a one-off D3D11 swapchain/pipeline flush (`p95 10.3 s`) while steady-state frames run smoothly. **SwiftShader (Software Adaptive)** averaged `16.8 ms` (Approach B) and `8.05 ms` (Approach C adaptive mesh) at `420 × 594`.
  - **Documented approximation**: Inventory accounting runs on an 11-unit source grid (`17,244` samples) on CPU (`stateAt`), while GPU surface shading evaluates the identical flow map continuously per pixel from the baked `2048/4096` source maps; production Press, `src/`, `config/`, `outputs/`, earlier experiments, and `main` remain untouched.

---

# Round 12 — 029: Return to the Artwork

## Artistic pivot: Three-dimensional composition, two-dimensional mark-making

Following the student's direct rejection of 027 and 028 as overly metallic, glossy, cloth-like, and reminiscent of generic CGI, [029](experiments/029/README.md) strips away all specular shading, normal-mapped relief lighting, Fresnel rims, and bumpy 3D cloth geometry. In their place, it returns to the raw, matte, tactile printmaking qualities of 020 and the full-bleed chromatic abundance of 025, while preserving 027's oblique inward spatial perspective and GPU acceleration.

The [five-generation comparison](experiments/029/comparison-020-025-027-028-029.jpg) (020 · 025 · 027 · 028 · 029) shows this shift directly: 029 abandons 027/028's folded iridescent satin look and returns to dry, intricate, flat-printed pigment and marks plunging into an oblique central opening.

## Controlled A / B / C studies and colour as material

In the [A / B / C comparison](experiments/029/comparison-studies-abc.jpg) (seed 1, `t = 0.56`):
- **Study A (Pigment & Microstructure)**: Flat 2D projection restoring 020/025's matte organic pigment character.
- **Study B (Procedural Mark-Making)**: Sharpens discrete computational printmaking marks (engraved contours, stipple dots, fractured flakes, cellular rings, broken strokes, dendritic veins) on flat 2D.
- **Study C (Spatially Projected Abstraction — Selected Hero)**: Projects Study B's exact flat 2D marks onto a smooth oblique 3D perspective funnel (`tilt = 0.26`). Depth emerges from **foreshortening, directional mark compression, spatial mark-size variation, and matte tonal deepening** toward O — with zero metallic or specular lighting.

Six colour-associated mark-making systems (+ bone-ivory and gold mineral veins woven across territory boundaries) remain unmistakably distinct in both [colour](experiments/029/materials-colour.jpg) and [monochrome](experiments/029/materials-monochrome.jpg):
0. **Crimson & Vermilion**: Fractured angular mineral flakes separated by crisp ink cracks, shattering finer under high strain.
1. **Ultramarine & Cobalt**: Bold engraved contour ribbons and Prussian ink grooves compressing into inward trajectories.
2. **Amber & Luminous Yellow**: Multi-scale pointillist stippling that stretches into hyperspeed-like streaks plunging toward O.
3. **Emerald & Lime**: Domain-warped cellular marbling with matte dark cavities and nested organic rings.
4. **Magenta & Violet**: Expressive broken woodcut/printmaking strokes layered over organic washes.
5. **Turquoise & Cyan**: Branching dendritic veins and etched capillaries stretching into fine hairlines.

Three documented [refinement passes](experiments/029/refinement-passes.jpg) resolved concrete flaws from Pass 1: eliminating muddy brown gravel in the amber stippling region, lowering contour and broken-mark frequencies so they read boldly at print distance, balancing all six colour-material territories across the composition, and tightening the fractured mineral rim around O. The [3× close-up crops](experiments/029/crops-4-details.jpg) confirm crisp per-pixel procedural mark fidelity with organic lithographic interleaving between neighbouring territories (no hard collage seams). All [six seeds](experiments/029/seeds-6.jpg) permute colour-material dominance while remaining unmistakably O.

## Motion, integrity, and honest evaluation

The [8-second motion study](experiments/029/motion-study.mp4) (`14.29 MB`, 240 frames @ 30 fps, `420 × 594`, [contact sheet](experiments/029/motion-contact.jpg)) confirms that all marks remain attached to finite source-space coordinates as they emerge, compress, fracture, and disappear into the growing horizon, ending in the delicate spectral memory halo. `node experiments/029/verify.mjs` passed with zero errors: repeatability, deterministic seeking, slider-order invariance, 408 finite-inventory states across 8 seeds (`17,244` samples at seed 1, `611` consumed at `t = 0.56`, horizon `24.2`, `0` remaining at `t = 1.00`), and **210.4 fps** sustained (`4.75 ms` avg on NVIDIA RTX 4060 WebGL2). Existing Press tests passed `5/5`. Exact parameters are saved in [settings.json](experiments/029/settings.json).

**Honest critical assessment:** 029 is a decisive artistic correction back toward authentic, gallery-worthy computational printmaking — it no longer looks like glossy AI/CGI cloth, and the interplay between hyperspeed amber stipples, fractured crimson flakes, emerald cells, cobalt contours, and turquoise veins around the oblique dark void has genuine visual originality. Before generating a full six-print A2 collection or 24-second exhibition film, the student should review [hero-seed-1.jpg](experiments/029/hero-seed-1.jpg) and [seeds-6.jpg](experiments/029/seeds-6.jpg) to confirm whether the balance between dense mark-making and quieter breathing space feels right for A2 wall scale. Production Press, `src/`, `config/`, `outputs/`, earlier experiments, and `main` remain untouched.

---

# Round 13 — 030: The Art of Everything

## Artistic advancement over 029

[030](experiments/030/README.md) keeps 029's approved matte 2D mark-making + oblique 3D perspective foundation (zero metallic shading, zero glossy cloth, zero specular CGI) and directly resolves 029's four artistic weaknesses across three controlled passes ([Pass A → Pass B → Pass C](experiments/030/refinement-passes.jpg)):

- **Visual hierarchy ([029 vs 030](experiments/030/comparison-029-030.jpg), [hierarchy comparison](experiments/030/hierarchy-comparison.jpg))**: Replaces 029's uniform micro-grain with an intentional balance of broad, serene flat-colour planes (~40% visual rest inside the coloured pigment itself) contrasting directly against medium structures (~35%), localized intricate microstructures (~20%), and fine ivory/gold mineral accents (~5%).
- **Decoupled colour-material relationships & refined six materials ([colour](experiments/030/materials-colour.jpg) · [monochrome](experiments/030/materials-monochrome.jpg))**: Colours are no longer permanently locked 1:1 to a single texture swatch; secondary materials and small contrasting colour inclusions nest organically inside broad colour territories. Fractured pigment now pairs large clean mineral slabs with localized fracture clusters; contours are long uninterrupted engraved paths with varying spacing; stippling transitions smoothly from open pigment to elongated hyperspeed streaks; cellular matter forms true nested cells containing smaller internal cells; pigment washes drop excessive grain; and dendritic networks vary in weight and dip beneath calm planes.
- **Smudge-free gravitational depth ([throat comparison](experiments/030/throat-comparison.jpg))**: Comparing throat shading disabled, reduced, and refined confirms that the opening reads as deep primarily through perspective compression, converging marks, and subtle asymmetric depth-strata contours rather than a broad dark radial smudge.
- **Compositional diversity & hyperspeed incoming streams**: Five distinct macro gestures (`diagonal`, `streams`, `cellular`, `asymmetric`, `strata`) break the pinwheel monotony across [six seeds](experiments/030/seeds-6.jpg) and [three hero candidates](experiments/030/heroes-3.jpg). During `Desire` and early `Attraction` ([incoming streams](experiments/030/incoming-streams.jpg)), irregular organic clusters of long multicoloured light-rivers carry actual mineral and cellular textures through darkness into O before coalescing into the hero.

## Viewing-scale evaluation, motion, and verification

- **Across the room**: [hero-seed-1.jpg](experiments/030/hero-seed-1.jpg) and [heroes-3.jpg](experiments/030/heroes-3.jpg) hold together immediately through bold, luminous full-spectrum planes (marigold, vermilion, hot pink, electric turquoise, deep violet, cobalt) sweeping asymmetrically into a clean dark central opening.
- **Normal distance & close inspection**: The [3× detail crops](experiments/030/crops-4-details.jpg) reveal crisp ink fractures, nested violet cells, clean marigold washes, and dense crimson/gold stippled eddies with zero uniform noise and zero metallic sheen.
- **Motion & integrity**: The [8-second motion test](experiments/030/motion-test.mp4) (`4.63 MB`, 240 frames @ 30 fps, `420 × 594`, [contact sheet](experiments/030/motion-contact.jpg)) demonstrates a continuous arc from delicate curving traces through hyperspeed spectral streams and full-bleed abundance to asymmetric collapse and the delicate spectral memory halo. `node experiments/030/verify.mjs` passed with zero errors: repeatability, deterministic seeking, slider-order invariance, 408 finite-inventory states across 8 seeds (`17,452` samples at seed 1, `0` remaining at `t = 1`), and **193.5 fps** sustained (`5.17 ms` avg on NVIDIA RTX 4060 WebGL2). Existing Press tests passed `5/5`. Exact parameters are saved in [settings.json](experiments/030/settings.json).

**Honest critical note:** 030 is the strongest artistic candidate in the entire project — genuinely original contemporary computational printmaking with real visual hierarchy, clean full-spectrum colour, and a poetic hyperspeed emergence stage. Before committing to a final six-print A2 exhibition series and 24-second film, the student should review [hero-seed-1.jpg](experiments/030/hero-seed-1.jpg), [heroes-3.jpg](experiments/030/heroes-3.jpg), and [incoming-streams.jpg](experiments/030/incoming-streams.jpg) to confirm their preferred hero gesture and whether any fractured-plane black lines should be softened slightly for A2 print scale. Production Press, `src/`, `config/`, `outputs/`, earlier experiments, and `main` remain untouched.

---

# Round 14 — 031: Controlled Complexity

**Goal:** Find the true structural balance between 029's uniform procedural intricacy and 030's over-simplified flat planes, thick stained-glass Voronoi outlines, vector-like cells, and jagged 3× horizon silhouette — without reintroducing 027/028's metallic/glossy cloth aesthetic or changing the rendering architecture.

### What changed structurally in [experiments/031/](experiments/031/)

- **Structural blend in quiet areas (`organicPigmentBase` in `shaders.js`)**: Broad colour planes remain visually coherent from across a room, but up close they carry multi-octave pigment drift, delicate contour bands, small contrasting mineral inclusions, fine irregular fissures, and localized printmaking grain.
- **Mineral cleavage instead of stained glass**: Replaced 030's continuous black Voronoi outlines with discontinuous, variable-width fractures (`fractureMask`), mineral vein fills, and internal micro-striations so crystalline zones read like polarized mineral thin-sections rather than leaded glass.
- **Organic 3-scale fluid cells & 020 marbling**: Replaced circular vector discs with domain-warped multi-scale cellular fluids, thin organic membranes, and 020-style marbled pigment veins; added a live `Controlled Complexity (uDensity)` dial defaulting to `0.70`.
- **Smooth C¹ oblique funnel horizon (`280×400` mesh + `funnelDepthSmooth`)**: Eliminated the vertex Z kink at `r <= uHorizon`, producing a razor-clean circular O silhouette even in native-resolution 3× detail crops.
- **Asymmetric multi-scale hyperspeed incoming streams (`universe.js`)**: Replaced 030's overly regular spoke-like arrivals with varied-width, organically curving streams carrying real mineral/pigment textures from the outer frame into O.

### Direct review assets

- **029 vs 030 vs 031 comparison**: [comparison-029-030-031.jpg](experiments/031/comparison-029-030-031.jpg)
- **Controlled texture-density study (`0.35 / 0.70 / 1.15`)**: [density-comparison.jpg](experiments/031/density-comparison.jpg)
- **Three iterative refinement passes**: [refinement-passes.jpg](experiments/031/refinement-passes.jpg)
- **Native-resolution 3× detail crops**: [crops-4-details.jpg](experiments/031/crops-4-details.jpg)
- **Hero candidates (6 seeds)**: [hero-candidates.jpg](experiments/031/hero-candidates.jpg) · [hero-seed-1.jpg](experiments/031/hero-seed-1.jpg) · [hero-seed-2.jpg](experiments/031/hero-seed-2.jpg) · [hero-seed-4.jpg](experiments/031/hero-seed-4.jpg)
- **Refined incoming streams (`t = 0.14, 0.20, 0.28`)**: [incoming-streams.jpg](experiments/031/incoming-streams.jpg)
- **Six-moment narrative arc**: [narrative-6.jpg](experiments/031/narrative-6.jpg)
- **Short motion study (8s, 30fps, 7.63 MB)**: [motion-study.mp4](experiments/031/motion-study.mp4) · [motion-contact.jpg](experiments/031/motion-contact.jpg)
- **Exact settings & ledger**: [settings.json](experiments/031/settings.json)

### Verification & performance

- **Determinism & physics (`node experiments/031/verify.mjs`)**: Repeatability `true`, deterministic seeking `true`, slider-order invariance `true` across 8 seeds and 408 timeline states, 0 console/runtime errors.
- **Core simulation suite (`node tests/simulation.test.mjs`)**: 5/5 passed.
- **GPU performance**: `4.53 ms` average frame time (`~221 fps`) on NVIDIA GeForce RTX 4060 Laptop GPU (hardware WebGL2); exact finite ledger conserved across all six moments (`16,533` total mass; horizon `22.00 mm → 124.00 mm`).

**Honest critical note:** 031 resolves the oscillation between 029 and 030. The stained-glass Voronoi lines, flat vector fills, simplified cellular dots, and 3× horizon jaggedness are gone, while 030's compositional hierarchy, colour-material interleaving, and hyperspeed emergence are preserved and enriched. Six large A2 exports were intentionally deferred until the student selects preferred hero seed(s) and confirms whether `uDensity = 0.70` is the exact print-scale target. Production Press, `src/`, `config/`, `outputs/`, earlier experiments, and `main` remain untouched.

---

# Round 15 — 032: The Final Composition

**Goal:** Build directly on 031's approved matte procedural material foundation (no stylistic reset, no metallic shading or glossy CGI) to solve its remaining compositional and narrative weaknesses: transform the flat-painting-with-a-black-circle feel into genuine oblique gravitational depth, elevate Print III's multi-scale hyperspeed trajectories, make Print V's consumption visibly destructive across materials, curate three six-print exhibition collections around collaborator-preferred Seeds 4, 9, and 5, and prepare physical A4 print proofs ahead of final A2 production.

### What changed in [experiments/032/](https://github.com/tanishkfr/tanishk-computationally-yours/tree/o/visual-development/experiments/032)

- **Oblique gravitational perspective ([031 vs 032](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/comparison-031-032.jpg) · [perspective comparison](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/perspective-comparison.jpg))**: Replaced 031's nearly overhead camera with a genuine oblique viewing angle (`tiltRad = 0.44 * effDepth`), steeper C¹-smooth funnel descent, asymmetric foreshortening, foreground-larger / throat-finer perspective mark scaling (`vPerspScale`), and a naturally elliptical recessed dark opening — preserving a completely matte 2D printmaking surface with zero metallic lighting or radial shadow smudge.
- **Selective polarized-mineral spectral refinements ([print-scale density crops](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/density-crops.jpg) · [1:1 A2 detail crops](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/crops-4-details.jpg))**: Added delicate birefringence spectral bands across crystalline cleavage planes, irregular angular mineral inclusions, complementary tint transitions on engraved paths and cellular membranes, luminous ivory seam deposits, and a more responsive `uDensity` range (`0.50 → 1.12`) verified at 3× and 1:1 A2 print scale.
- **Multi-scale hyperspeed Print III ([incoming streams](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/incoming-streams.jpg))**: Replaced averaged ribbons with `min()`-combined major textured currents, independent curving hairline filaments, and granular light darts traversing generous dark negative space, all driven by the exact same finite-universe birth schedule in `universe.js` and `shaders.js`.
- **Material-specific visible destruction in Print V ([destruction alternatives](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/destruction-alternatives.jpg))**: Re-shaped the post-peak absorption curve so `t = 0.76 → 0.86` consumes `16.7% → 86.3%` of the finite inventory (`O = 37.6 → 109.4 mm`), paired with material-specific collapse (shattering crystal shards, elongating contour trajectories, concentrating granular streams, rupturing cellular cavities, flaking marbled pigment islands, and skeletal dendritic veins).
- **Opening void & preserved spectral memory halo ([dark-value & halo proof](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/proofs/A4-dark-halo-proof-seed-4.png))**: Slightly lifted Print I's hairline void rim for matte-paper legibility without decoration, and verified that Print VI's spectral halo reflects each universe's exact consumed pigment history across all 8 tested seeds.

### Three curated 6-print exhibition collections

- **Collection A — Seed 4 (`Asymmetric Plunge`, Recommended)**: [6-print sheet](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/collection-A-seed4.jpg) · [Gallery mockup](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/gallery-mockup-A.jpg) · [Hero](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/hero-seed-4.jpg) (`t = 0.00, 0.14, 0.22, 0.52, 0.81, 1.00`; `depth 1.00`, `density 0.76`, `abundance 1.08`, `distortion 1.05`).
- **Collection B — Seed 9 (`Chromatic Vortex`)**: [6-print sheet](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/collection-B-seed9.jpg) · [Gallery mockup](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/gallery-mockup-B.jpg) · [Hero](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/hero-seed-9.jpg) (`t = 0.00, 0.14, 0.22, 0.54, 0.80, 1.00`; `depth 1.02`, `density 0.76`, `abundance 1.05`, `distortion 1.05`).
- **Collection C — Seed 5 (`Mineral Strata`)**: [6-print sheet](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/collection-C-seed5.jpg) · [Gallery mockup](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/gallery-mockup-C.jpg) · [Hero](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/hero-seed-5.jpg) (`t = 0.00, 0.14, 0.22, 0.54, 0.80, 1.00`; `depth 1.02`, `density 0.76`, `abundance 1.05`, `distortion 1.05`).

**Curatorial recommendation:** **Collection A (Seed 4)** is recommended as the primary exhibition series. From across a gallery wall, its vertical crimson-vermilion-marigold plunge into the recessed elliptical opening creates the strongest gravitational pull of all three candidates; its Print III balances bold warm-and-emerald currents with dozens of crisp curving filaments; its Print V (`t = 0.81`, `33.4%` consumed, `O = 54 mm`) shows unmistakable material disintegration across violet cells, turquoise flakes, and golden stipples; and its Print VI resolves cleanly into a quiet, full-spectrum memory ring. **Collection B (Seed 9)** is a strong runner-up if the student prefers a more rotational, fluid vortex over Collection A's dramatic downward cascade.

### Physical print proofs (A4 · 300 PPI · 2480 × 3508 px) & motion study

- **Clean A4 hero proofs**: [Seed 4](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/proofs/A4-hero-seed-4.png) · [Seed 9](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/proofs/A4-hero-seed-9.png) · [Seed 5](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/proofs/A4-hero-seed-5.png)
- **Native-scale A2 (4961 × 7016) 1:1 detail crops on A4**: [A4-native-A2-crops-seed-4.png](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/proofs/A4-native-A2-crops-seed-4.png)
- **Dark-value & spectral-halo proof on A4**: [A4-dark-halo-proof-seed-4.png](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/proofs/A4-dark-halo-proof-seed-4.png)
- **Motion study (8s, 30 fps, 9.12 MB)**: [motion-study.mp4](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/motion-study.mp4) · [motion-contact.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/motion-contact.jpg)
- **Exact reproducible settings & ledgers**: [settings.json](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/settings.json) · [curated-seeds.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/032/curated-seeds.jpg)

### Verification & honest critical review

- **Determinism & physics (`node experiments/032/verify.mjs`)**: Repeatability `true`, deterministic seeking `true`, slider-order invariance `true`, 408 finite-inventory states verified across 8 seeds with 8 distinct consumed-pigment spectral memory rings, **153.1 fps** sustained (`6.53 ms` avg on NVIDIA GeForce RTX 4060 Laptop GPU, hardware WebGL2), 0 console/runtime errors.
- **Core Press tests (`node tests/simulation.test.mjs`)**: 5/5 passed.
- **Honest critical note:** 032 achieves the biggest compositional leap since 029: the oblique funnel genuinely makes the universe feel as though it is falling into O rather than framing a flat black disc, Print III now stands on its own as a multi-scale hyperspeed work, and Print V finally shows real material collapse. Two honest caveats remain before final A2 printing: (1) physical print quality (especially dark-value separation in Print I, subtle spectral halo density in Print VI, and high-saturation magenta/marigold gamut on matte cotton rag) has **not** been physically verified on paper yet — inspect the A4 proofs in `experiments/032/proofs/` on the target printer first; (2) in the 8-second motion study, final collapse completes around `t = 0.89–0.92`, leaving a brief, contemplative pause before `t = 1.00`, which works well poetically but can be eased further if a longer late-collapse tail is desired. Once the student approves Collection A, B, or C, run `node experiments/032/export-a2-collection.mjs A` (or `B` / `C`) to export the six native A2 (`4961 × 7016`, 300 PPI) master PNGs. Production Press, `src/`, `config/`, `outputs/`, earlier experiments, and `main` remain untouched.


---

# Round 16 — 033: Chromatic Harmony

**Goal:** Respond directly to faculty feedback on 032 (visually overwhelming, splintered colour, competing textures) by uniting **032's oblique 3D gravitational depth** with **027 and 030's broad, coherent colour territories and compositional clarity** and **the matte organic material qualities of the later experiments** — without reintroducing 027/028's metallic/glossy CGI sheen or 030's flat vector fills.

### What changed in [experiments/033/](https://github.com/tanishkfr/tanishk-computationally-yours/tree/o/visual-development/experiments/033)

- **Direct four-experiment lineage comparison ([027 vs 030 vs 032 vs 033](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/033/comparison-027-030-032-033.jpg))**: Restored broad, sweeping colour territories readable from across a gallery room while retaining 032's off-axis oblique funnel, foreshortened mark scaling, elliptical recessed opening, and completely matte organic pigment surface.
- **Spatially grouped colour territories & hierarchical colour systems (`universe.js`, `shaders.js`)**: Replaced 032's 16–18 randomly hue-shuffled colonies, per-pixel random material switcher (`nestField`), and chaotic `+56°..+156°` rainbow island injector (`incField`) with 8–16 larger, spatially partitioned territories (`regionScale`, default `1.08`). Added four distinct full-spectrum harmonic systems (`vermilion-cobalt`, `emerald-ultramarine`, `solar-violet`, `spectral-balanced`) organized into two dominant sweeping colour families, supporting bridge hues, and small high-chroma jewel accents (~3–6% area), plus per-colony value and saturation variation (`uColonyTone`) so regions breathe rather than competing equally.
- **~35% texture simplification & visual hierarchy (`density`, `diversity`)**: Restricted each seed to 1–2 dominant material families + 1 secondary contrasting material (`diversity`, default `0.45`). Shaped `detailAmt` so ~55% of the canvas rests in calm, tactile matte pigment with subtle painterly tooth, ~30% carries medium-scale material structure (engraved contours, crystalline cleavage planes, organic cells), ~12% blooms into localized intricate focal texture, and ~3% carries restrained seam accents. Removed harsh `+145°/+152°` complementary rims inside materials and softened 032's concentric `depthRings` so gravitational descent reads naturally without mechanical target lines.
- **Preserved narrative & physics**: Full six-moment narrative progression (Existence → Desire → Attraction → Everything → Consumption → Nothing), finite conserved inventory, multi-scale hyperspeed incoming streams, material-specific Consumption breakup, growing horizon (`22.00 mm → 124.00 mm`), and universe-specific spectral memory halo remain intact.

### Three controlled artistic tests

- **Test A — Composition & simplification ([test-a-simplification.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/033/test-a-simplification.jpg))**: Compared four degrees of region scale and texture restraint (`A1` Moderate → `A2` Balanced → `A3` Broad → `A4` Minimal). **`A2` (`regionScale 1.05–1.08`, `density 0.52`, `diversity 0.45`)** delivered the strongest gallery-distance hierarchy without losing organic texture.
- **Test B — Four harmonious colour studies ([test-b-harmonies.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/033/test-b-harmonies.jpg))**: Evaluated **Vermilion & Cobalt**, **Emerald & Ultramarine**, **Solar & Violet**, and **Harmonic Spectrum** on the same oblique funnel composition. All four remain vibrant and full-spectrum while maintaining clear macro colour grouping and zero muddy collisions.
- **Test C — Controlled material complexity ([test-c-texture-complexity.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/033/test-c-texture-complexity.jpg))**: Compared Low (`density 0.32`), Medium (`density 0.50`), and High (`density 0.74`) at both full composition and 3× native print crops. **Medium (`0.50–0.52`)** was selected as the physical-print sweet spot: serene and monumental from across a room, tactile and finely crafted up close.

### Curated heroes, generative variation, narrative & gallery evidence

- **Selected hero compositions ([heroes-selected.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/033/heroes-selected.jpg))**:
  - [Hero 1 · Seed 4 (Vermilion & Cobalt · Asymmetric)](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/033/hero-seed-4.jpg) — Primary recommendation.
  - [Hero 2 · Seed 7 (Emerald & Ultramarine · Diagonal)](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/033/hero-seed-7.jpg)
  - [Hero 3 · Seed 11 (Solar & Violet · Asymmetric)](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/033/hero-seed-11.jpg)
  - [Hero 4 · Seed 9 (Harmonic Spectrum · Strata)](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/033/hero-seed-9.jpg)
- **Six auto-seeded variations ([seeds-6.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/033/seeds-6.jpg))**: Seeds `1, 2, 3, 5, 6, 8` with `composition: auto` and `harmony: auto`, confirming consistent colour harmony, varied dominant families, and controlled texture density across seeds.
- **Native-resolution 3× detail crops ([crops-4-details.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/033/crops-4-details.jpg))**: Throat plunge, cobalt/rose painterly wash, vermilion/marigold engraved contours, and turquoise mineral cells.
- **Six-moment narrative preview ([narrative-6.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/033/narrative-6.jpg))**: Prints I–VI for Hero 1 (`Seed 4`, `t = 0.00, 0.14, 0.22, 0.52, 0.81, 1.00`, `18,816` conserved mass samples, `O = 22.00 → 124.00 mm`).
- **A2 gallery-wall mockup ([gallery-mockup.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/033/gallery-mockup.jpg))**: Framed A2 proportion using actual generated 033 Seed 4 artwork.
- **Short motion study (10s, 30 fps, 8.86 MB)**: [motion-study.mp4](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/033/motion-study.mp4) · [motion-contact.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/033/motion-contact.jpg)
- **Exact reproducible settings & ledgers**: [settings.json](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/033/settings.json)

### Verification & adversarial curatorial assessment

- **Determinism & physics (`node experiments/033/verify.mjs`)**: Repeatability `true`, deterministic seeking `true`, slider-order invariance `true`, 408 finite-inventory states verified across 8 seeds with 100% exhaustion at `t = 1` and 8 distinct spectral memory rings, **106.5 fps** sustained (`9.39 ms` avg on NVIDIA GeForce RTX 4060 Laptop GPU, hardware WebGL2), **0** console/page errors.
- **Honest curatorial assessment**:
  - **What succeeded**: Experiment 033 directly resolves the faculty's core critique. At gallery viewing distance (`gallery-mockup.jpg`), the eye now immediately reads monumental, harmonious colour masses descending into O rather than a wall of static noise. Up close (`crops-4-details.jpg`), matte painterly washes, delicate engraved contours, and localized fractures reward inspection without fatigue. All four colour systems feel intentional and gallery-ready, with zero metallic CGI sheen.
  - **Honest caveats**: (1) In `seeds-6.jpg`, `Seed 1` (`asymmetric`) still exhibits a tiny dark corner sliver at the extreme upper-left edge because asymmetric colony placement biased mass to the right; tightening the minimum corner coverage for extreme asymmetric seeds is a quick polish item if Seed 1 is ever selected. (2) Broad calm regions in `C1` (`density 0.32`) can border on slightly too soft at close range — `density 0.50–0.58` (`C2` / Hero 1) is noticeably stronger for A2 print scale. (3) Full 300 PPI A2 exports were intentionally held pending student approval of the artistic direction and preferred hero/harmony. Production Press, `src/`, `config/`, `outputs/`, earlier experiments, and `main` remain untouched.


---

# Round 17 — 034: Chromatic Materiality

**Goal:** Build directly on 033's approved harmony, oblique perspective, and visual restraint (preserving `experiments/033/` unchanged) to strengthen individual material identities without adding clutter, replace 4-palette cycling with a perceptually guarded procedural harmony generator, diversify macro compositional silhouettes, fix unintended dark corner slivers via source-space inventory coverage, and make Print V (Consumption) break apart into vibrant surviving pigments against clean depletion voids rather than muddy darkening.

### What changed in [experiments/034/](https://github.com/tanishkfr/tanishk-computationally-yours/tree/o/visual-development/experiments/034)

- **Controlled 033 vs 034 comparison ([comparison-033-034.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/comparison-033-034.jpg))**: Preserved the exact 033 configurations for Seeds 4, 11, and 9 alongside 034's refined materiality and silhouette treatments.
- **Differentiated matte materiality ([material-closeups.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/material-closeups.jpg))**: Isolated 3× native crops prove five clearly distinct structural languages without increasing global clutter:
  - **Crystalline (`0`)**: Larger, irregular matte mineral cleavage planes with crisp tonal facet steps and occasional fine fractures (030 lineage; zero stained-glass outlines or metallic sheen).
  - **Flowing Contours (`1`)**: Longer, legible variable-spacing directional lines aligned with local gravitational inflow (`flowDir`).
  - **Elongated Granular (`2`)**: 029-inspired directional stippling stretched `3.4×` along gravitational inflow, applied selectively in strain zones and along high-strain territory seams.
  - **Organic Cellular (`3`)**: Larger irregular cellular formations with delicate nested membranes and restrained peak nuclei.
  - **Organic Pigment (`4`)**: Preserves 033's calm matte washes as essential breathing space.
- **Expressive deterministic procedural harmony generator (`universe.js`, [sheet-c-harmony-only.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/sheet-c-harmony-only.jpg))**: Preserves all four 033 curated harmonies + a new **Full Spectrum** option, and replaces `HARMONIES[(seed - 1) % 4]` in `harmony: 'auto'` with `generateProceduralHarmony(seed)` across five perceptually guarded archetypes (Warm Split, Cool Split, Triadic Mineral, Chromatic Dyad, Full-Spectrum Arc) that avoid muddy olive/brown dead zones and calibrate lightness/saturation per hue family.
- **Compositional diversity & full-bleed inventory coverage ([sheet-b-monochrome-12.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/sheet-b-monochrome-12.jpg))**: Each gesture (`asymmetric`, `diagonal`, `streams`, `strata`, `cellular`) now uses its own spatial partitioning coordinate so silhouettes differ visibly even in monochrome. Four outer-quadrant inventory territories aligned with the spatial partition eliminated dark corner slivers across all 12 tested seeds (`cornerDarkFailures: 0`) without any static background texture.
- **Luminous Print V destruction ([destruction-comparison.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/destruction-comparison.jpg))**: Sharpened material-specific fracture/erosion survival (`smoothstep(0.24, 0.56, combinedSurvive)`) with subtle chroma preservation so surviving cobalt shards, turquoise granular streams, and vermilion/marigold pigment islands remain vivid against clean dark depletion voids (`t = 0.78, 0.81, 0.84`).

### Independent parameter tests (Seed 4 fixed baseline)

- **Texture density (`0.40 / 0.52 / 0.64`)**: [param-density.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/param-density.jpg) — **`0.52`** remains the ideal balance of calm pigment and crisp structural accents.
- **Material diversity (`0.30 / 0.45 / 0.60`)**: [param-diversity.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/param-diversity.jpg) — **`0.45`** clearly separates primary and secondary materials without fragmentation; `0.60` introduces an extra warm crystalline shift on the right wing.
- **Colour region scale (`0.95 / 1.08 / 1.20`)**: [param-regionScale.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/param-regionScale.jpg) — **`1.08`** keeps monumental sweeps while preserving a delicate rose bridge accent.
- **Colour dominance (`0.55 / 0.74 / 0.90`)**: [param-dominance.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/param-dominance.jpg) — **`0.74`** provides strong warm/cool equilibrium without crowding out supporting bridges.

### Three generative variation sheets, refined heroes & print proofs

- **Refined heroes (Seeds 4, 11, 9)**: [refined-heroes-4-11-9.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/refined-heroes-4-11-9.jpg) · [Seed 4](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/hero-seed-4.jpg) · [Seed 11](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/hero-seed-11.jpg) · [Seed 9](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/hero-seed-9.jpg)
- **Sheet A — Seed-only variation (12 seeds, fixed `vermilion-cobalt` + `asymmetric`)**: [sheet-a-seed-only-12.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/sheet-a-seed-only-12.jpg)
- **Sheet B — Automatic universe variation (12 seeds, `auto` gesture + procedural `auto` harmony)**: [sheet-b-auto-universe-12.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/sheet-b-auto-universe-12.jpg) · [Monochrome silhouettes](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/sheet-b-monochrome-12.jpg)
- **Sheet C — Harmony-only variation (fixed Seed 4 geometry across 5 curated + 5 procedural harmonies)**: [sheet-c-harmony-only.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/sheet-c-harmony-only.jpg)
- **Six-moment narrative & complete six-print exhibition wall mockup**: [narrative-6.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/narrative-6.jpg) · [gallery-mockup-6-prints.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/gallery-mockup-6-prints.jpg)
- **Physical print proofs (A4 · 300 PPI · 2480 × 3508 PNG)**: [A4-hero-seed-4.png](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/proofs/A4-hero-seed-4.png) (`10.21 MB`) · [A4-native-A2-crops-seed-4.png](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/proofs/A4-native-A2-crops-seed-4.png) (`6.35 MB`)
- **Exact reproducible settings & ledgers**: [settings.json](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/034/settings.json)

### Verification & honest curatorial assessment

- **Determinism, coverage & performance (`node experiments/034/verify.mjs`)**: Repeatability `true`, deterministic seeking `true`, slider-order invariance `true`, **12 seeds / 612 timeline states** verified with conserved finite inventory, 100% exhaustion at `t = 1`, 12 distinct spectral memory rings, **`0` dark corner slivers**, **111.2 fps** sustained hardware WebGL2 (`8.99 ms/frame` on NVIDIA GeForce RTX 4060 Laptop GPU), **0** console/page errors.
- **Honest critical assessment**:
  - **What succeeded**: Experiment 034 solves every remaining gap in 033 without sacrificing its restraint. Print V (`destruction-comparison.jpg` & `gallery-mockup-6-prints.jpg`) is a dramatic leap forward — surviving pigments now shatter with full gallery chroma against clean depletion voids. The 12-seed Sheet A and Sheet B prove genuine generative range (warm-dominant, cool-dominant, triadic, and full-spectrum) with zero dark corners and distinct monochrome silhouettes.
  - **Honest caveats / weaker outputs**: (1) In `sheet-b-auto-universe-12.jpg`, `Seed 11` (magenta-orange-mint warm split) and `Seed 6` (teal-cobalt-hot-pink triadic) lean slightly high-key/pop compared to the deeper museum gravity of `Seeds 3, 4, 5, 7, 8, 9, 10, 12`; tightening the upper lightness cap slightly on mint/magenta generated swatches would pull those edge seeds into even tighter curatorial consistency. (2) In `material-closeups.jpg`, `Elongated Granular (2)` is now distinctly directional, though in mixed-material heroes it appears mostly near seams/accents — which is intentional to avoid clutter, but can be dialed up via `diversity` if more granular presence is desired. (3) Full six-print A2 exports remain intentionally held until the student approves the direction and tests the A4 proofs (`experiments/034/proofs/`). Experiment 033, earlier experiments, production Press, `src/`, `config/`, `outputs/`, and `main` remain completely untouched.


---

# Round 18 — 035: Final Artistic Polish

**Goal:** Apply selective final polish to 034's approved visual language (preserving `experiments/034/` and `experiments/033/` unchanged): refine directional material details, calibrate high-key procedural colours, improve artistic control responsiveness, curate three exhibition-ready six-print collections with gallery mockups, and prepare 300 PPI metadata-verified A4 physical print proofs (including a separate dark-value & spectral-halo proof).

### What changed in [experiments/035/](https://github.com/tanishkfr/tanishk-computationally-yours/tree/o/visual-development/experiments/035)

- **Direct 034 vs 035 comparisons ([comparison-034-035.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/comparison-034-035.jpg) · [033 reference & top candidates](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/reference-and-top-candidates.jpg))**: Preserved 034's colour harmony, oblique gravitational depth, and luminous Print V collapse while keeping 033's original Seed 4 cyan-magenta reference alongside the refined 035 candidates.
- **Directional material refinements ([directional-materials-034-vs-035.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/directional-materials-034-vs-035.jpg))**:
  - **Flowing Contours (`1`)**: Replaced irregular crack-like wiggle with smooth polar-spiral inflow lines and fine parallel mineral striations with variable spacing curving into O.
  - **Crystalline (`0`)**: Added internal parallel cleavage striations and softer interior wash blending so cleavage planes read as natural matte mineral rather than digital polygons.
  - **Selective Granular Compression**: Added localized elongated stipple currents along high-strain material boundaries and throat compression zones without disturbing broad calm pigment regions.
- **Procedural colour generator calibration ([colour-generator-034-vs-035.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/colour-generator-034-vs-035.jpg))**: Deepened high-key mint (`138°..176°`) and hot-pink/magenta (`304°..342°`) generated swatches and strengthened adjacent tonal separation — visibly elevating automatic Seeds 6 and 11 while preserving automatic Seeds 3, 4, 5, and 9.
- **Refined artistic controls (no new sliders)**:
  - **Texture density (`0.35 / 0.52 / 0.70`)**: [controls-density.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/controls-density.jpg) — wider usable range centered on approved `0.52`.
  - **Material diversity (`0.25 / 0.45 / 0.65`)**: [controls-diversity.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/controls-diversity.jpg) — smooth, graduated progression replacing discrete thresholds.
  - **Colour dominance (`0.55 / 0.74 / 0.90`)**: [controls-dominance.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/controls-dominance.jpg) — deliberate shift in dominant vs supporting colour balance.
  - **Colour region scale (`0.95 / 1.08 / 1.20`)**: [controls-regionScale.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/controls-regionScale.jpg) — preserved.

### Three preferred six-print exhibition collections

- **Top-3 hero comparison**: [heroes-top-3.jpg](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/heroes-top-3.jpg)
- **Collection A — Curated Seed 4 (`Vermilion & Cobalt · Asymmetric`, Primary Recommendation)**: [Hero](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/hero-A-curated-seed-4.jpg) · [6-print sheet](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/collection-A-curated-seed-4.jpg) · [Gallery mockup](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/gallery-mockup-A.jpg)
- **Collection B — Automatic Seed 9 (`Procedural Full Spectrum · Strata`)**: [Hero](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/hero-B-auto-seed-9.jpg) · [6-print sheet](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/collection-B-auto-seed-9.jpg) · [Gallery mockup](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/gallery-mockup-B.jpg)
- **Collection C — Automatic Seed 5 (`Procedural Warm Split · Cellular`)**: [Hero](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/hero-C-auto-seed-5.jpg) · [6-print sheet](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/collection-C-auto-seed-5.jpg) · [Gallery mockup](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/gallery-mockup-C.jpg)

### Print preparation & 300 PPI verified A4 proofs (`sRGB`, `2480 × 3508`, `pHYs = 11811 px/m`, `210.0 × 297.0 mm`)

- **A4 Hero Proof — Collection A (Curated Seed 4)**: [A4-hero-collection-A-seed-4.png](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/proofs/A4-hero-collection-A-seed-4.png) (`10.22 MB`, verified `300 × 300 PPI`)
- **A4 Hero Proof — Collection B (Automatic Seed 9)**: [A4-hero-collection-B-auto-seed-9.png](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/proofs/A4-hero-collection-B-auto-seed-9.png) (`10.68 MB`, verified `300 × 300 PPI`)
- **Native-Scale A2 (`4961 × 7016`) 1:1 Detail Crops on A4**: [A4-native-A2-crops-seed-4.png](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/proofs/A4-native-A2-crops-seed-4.png) (`6.34 MB`, verified `300 × 300 PPI`)
- **Separate Dark-Value & Spectral Halo Proof (Print I void + Print VI halo + 1:1 A2 edge crops)**: [A4-dark-value-halo-proof.png](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/proofs/A4-dark-value-halo-proof.png) (`0.59 MB`, verified `300 × 300 PPI`)
- **Exact reproducible settings, ledgers & PNG metadata**: [settings.json](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/035/settings.json)

### Verification & honest note

- **Verification (`node experiments/035/verify.mjs`)**: Repeatability `true`, deterministic seeking `true`, slider-order invariance `true`, **12 seeds / 612 timeline states** verified with conserved finite inventory, 100% exhaustion at `t = 1`, 12 distinct spectral memory rings, **`0` dark corner slivers**, tiled-vs-direct export `meanChannelDiff = 0.0006`, **84.8 fps** sustained hardware WebGL2 (`11.79 ms/frame`), **0** errors.
- **Physical print caveat**: Digital files now embed verified `300 PPI` `pHYs` metadata in sRGB 8-bit PNG and await actual physical test-printing on target paper before any archival colour-accuracy claim is made. Full six-print A2 exports remain held until the student selects Collection A, B, or C (or requests 033's cyan-magenta Seed 4 reference). Experiment 034, earlier experiments, production Press, `src/`, `config/`, `outputs/`, and `main` remain untouched.

## Round 19 — Experiment 036: Material Harmony & Artifact Refinement

**Status:** Local review proposal on `o/visual-development`, based on confirmed checkpoint `8a78c58`. The links below point to the development branch and become available on GitHub after an authorized push. [Experiment notes](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/036/README.md) · [exact settings](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/036/settings.json).

### Changes and identified causes

- Matched material-isolation crops traced Collection A's dark, outlined islands mainly to the cellular shader's hard per-cell cavity mask, near-black interior and bright ring. Narrow pigment-vein thresholding formed separate dark loops in warm regions. Mineral cracks and dark granular inclusions added smaller high-contrast marks. Forced material studies changed the blemishes while keeping their geometry, so these sampled defects came from intentional material functions rather than a tiled-export seam. [Artifact comparison](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/036/artifact-cleanup.jpg) · [material isolation](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/036/material-isolation.jpg).
- 036 clusters and softens cellular pores, moderates mineral and granular darkness, and makes pigment contours and deposits less abrupt. A separate material pass adds fine fibre and directional pigment variation to quiet regions. No global blur or desaturation was used. [Four Collection A treatments](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/036/collection-A-treatments.jpg).
- The five original procedural harmony slots and curated options remain. One overlapping dyad was recalibrated as gold and emerald; three new seeded relationships add cool spectral, warm spectral and emerald/violet/amber possibilities. All eight generated families can be selected in the 036 experiment page. [24 complete automatic seeds](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/036/automatic-24-seeds.jpg) · [fixed-seed palette comparison](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/036/fixed-seed-palettes.jpg).

### Direct visual assessment

[035 versus 036](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/036/comparison-035-036.jpg) shows the curated Seed 4 blue cavities reduced and red contour remnants softened without changing its funnel or broad colour territories. Automatic Seeds 5 and 9 change palette as part of the generator revision, so those pairs show integrated outcomes; the fixed curated Seed 5 crops isolate cleanup under identical colours. Collection A remains the strongest balance of depth and materiality. The deliberately smoother density `0.35` treatment loses useful detail and was not chosen. [Five proposed hero directions](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/036/five-hero-candidates.jpg) cover curated, warm, cool, triadic and spectrum arrangements. These are candidates for student selection.

### Narrative and technical verification

- [Six moments](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/036/six-moment-narrative.jpg) · [3-second continuous motion study](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/036/motion-study.mp4) retain emergence, inward transport, fracture, full consumption and the final spectral halo. A 48-frame inspection showed no obvious texture popping in the selected sequence.
- Independently reran [035](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/036/evidence/verify-035.json) and [036](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/036/evidence/verify-036.json) on the same NVIDIA WebGL2 backend. Both passed 12 seeded universes, 612 timeline states, conserved inventory, monotonic consumption and horizon, 100% final exhaustion, deterministic seeking, slider-order invariance and 12 different memory rings. Tiled/direct mean channel difference: `0.0006` (035), `0.0004` (036). Short 30-frame render loops measured `6.32` and `5.82` ms/frame respectively; this does not establish a display-FPS gain.
- The actual UI [A4 download of its default automatic palette](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/036/evidence/A4-proof-default.png) was verified at `2480 × 3508`, `300` PPI (`pHYs = 11811 px/m`). [Lossless native A2 detail crops](https://github.com/tanishkfr/tanishk-computationally-yours/tree/o/visual-development/experiments/036/evidence) were rendered from a `4961 × 7016` canvas. [Resolution/time study](https://github.com/tanishkfr/tanishk-computationally-yours/blob/o/visual-development/experiments/036/resolution-time-study.jpg) compared the same area at preview, 3× and A2 at two times; native-to-3× mean channel differences after scaling were `0.41` and `0.40`.

### Remaining artistic limits

The 24-seed sheet is more diverse but uneven. Seeds 10 and 21 have repetitive banding, Seed 22 lacks a compelling colour balance, and fixed-seed archetypes `gen-5` and `gen-7` retain some similar cool relationships. Some red pigment fields are still quiet at A2 distance; some tiny contour remnants remain. The revised cyan/green passages are cleaner, but a few compositions still approach the smooth, synthetic look the student rejected. The strongest candidates are worth physical proofing, yet no actual physical print, paper colour or framing has been verified. No full six-print A2 export was generated. Experiments 001–035, production Press, `main`, and existing uncommitted review work remain untouched.

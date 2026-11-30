# 021 — Computational brushwork

This separate experiment replaces 020's pixel pigment field with seeded brush geometry. Each of 35 strokes has a fixed source curve, width, birth time, colour role and bristle pattern. At each requested time, the same source points move under a continuous artistic map. The broad body, translucent wash, separated fibres and directional dry marks all belong to those points. No frame creates random marks anew.

The finite inventory contains 4,900 source samples across the strokes. A born sample inside O's horizon is counted as consumed. The horizon is determined by that count and grows from 13 to 110 drawing units. At time 1, every sample is consumed. Additional marks represent the sampled stroke's appearance, not new material. This is an artistic transport rule, not a fluid or gravity simulation.

## Visual evidence

- [Six seeds](contact.jpg) at time 0.62, electric ink, all controls at 1.
- [Native 1260 × 1782 render](native-seed-1.png) and [close crop](detail-seed-1.png), seed 1 at time 0.62.
- [Opening](time-0.png), [discovery](time-0.3.png), [abundance](time-0.62.png), [destruction](time-0.85.png), [ending](time-1.png), seed 1.

## Adversarial judgement

021 establishes an inspectable virtual brush and strong colour areas, but it is **not** an acceptable final direction. At thumbnail scale the six seeds are too similar: most differ by rotation and modest position changes. At close range the large deposits are flat polygons and the fine marks resemble scratches over ribbons. O still reads as a clean disc placed over the painting. Consumption accelerates sharply between times 0.75 and 0.9; the narrative needs a more deliberate destruction interval. The next study should vary composition at the level of large gestures and give pigment more uneven accumulation, mixing and local restraint.

The live study is at `/experiments/021/` when served from the repository root. Its PNG download is a 1260 × 1782 procedural raster. It is neither a certified A2 archival print nor a plotter SVG. The production Press is unchanged.

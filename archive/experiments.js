// One record for each numbered directory, in the order the studies were made.
// The third field describes the evidence image in assets/studies.
const records = [
  // 001–011 · Marks and movement
  ["Folded membranes", "Fine parallel lines fold as they approach O. Their abrupt disappearance makes the pull hard to follow.", "Six starting seeds at the same moment show scattered, folded surfaces."],
  ["Fracturing grids", "Small shifted cells make consumption look like order breaking apart. The repeated lattice remains conspicuous.", "Six seed variations on a field of fragmenting grids."],
  ["Interfering waves", "Two families of crossing lines make pressure visible through luminous, woven interference.", "Close detail of the overlapping line patterns."],
  ["Compressed grains", "Short marks lengthen and converge to suggest acceleration. The repeated oval clusters still look orderly.", "Contact sheet comparing the arrangement of compressed marks across seeds."],
  ["Hyperspeed", "Long paths show where particles have travelled. A growing horizon clips those paths as matter moves inward.", "Six seed studies of long, bright trajectories converging on O."],
  ["A connected field", "Neighbouring particle trails are joined with extra strands, forming loose sheets that share the inward force.", "Seed comparisons of neighbouring trajectories and their connecting lines."],
  ["The feast", "Fast streams, connected fields and actual particle splits are combined. White traces brighten the concentration near O.", "A full composition of the combined streams and fragmentation."],
  ["Chromatic fluid", "A Canvas experiment paints smooth colour around active particles, turning lines into softer areas of light.", "Detail of the fluid colour footprints in the separate raster experiment."],
  ["Material under strain", "Travelling facets stretch and narrow near the horizon. They carry their patterns with them as they turn.", "Close view of elongated polygonal material and its fractures."],
  ["Disintegrating matter", "Broken items are drawn as clusters of grains. Short streaks follow their recent motion.", "Grain and streak detail from the particulate rendering."],
  ["Material lifecycle", "Solid facets give way to grains as matter nears the horizon. The transition still feels abrupt when a tile splits.", "A close view of facets and granular marks sharing the frame."],

  // 012–032 · Pigment and composition
  ["Living pigment", "Continuous, filled ribbons replace independent tiles. Their overly smooth contours prompt a different material approach.", "A filled ribbon composition preserved from the rejected study."],
  ["Organic structures under tension", "Growing loops are tested beside irregular mineral tissue. The pigment field is chosen for its more varied boundaries.", "A full composition from the mineral tissue renderer."],
  ["Painterly computational art", "Contour marks are attached to the moving field. Dark ground and warm paper tests change how clearly the void reads.", "The Ember palette on the selected dark ground."],
  ["Living material", "Irregular pigment, attached etching and a finite source field come together. The final image empties when its source samples are used up.", "Seed 1 in the selected living material study."],
  ["Tidal deformation", "Different regions contract at different rates. Long arms of pigment stretch beside broad fields.", "The first panel of the controlled 016–019 comparison, cropped from the shared sheet."],
  ["Erosion", "Gaps and fissures form under strain. Because they belong to the source field, the holes stretch with the pigment.", "The second panel of the controlled 016–019 comparison."],
  ["Energy and scale", "Brightness increases near the strained intake edge. Longer veins follow the same coordinates as the pigment.", "The third panel of the controlled 016–019 comparison."],
  ["Refined synthesis", "Tidal stretch, erosion and compression light are combined. The growing intake boundary is tied to a finite pigment inventory.", "Native render showing the combined rules in seed 1."],
  ["Living Flow", "The field shears and turns continuously. Seeds vary the larger gesture through sweeps, collisions, vortices and fractures.", "Eight seeds show different arrangements under the same flow rule."],
  ["Computational brushwork", "Thirty-five seeded strokes carry their wash, fibres and dry marks with them. Every frame moves the same source points.", "A native render of the first seeded brushwork composition."],
  ["Expressive colour and composition", "Uneven pigment strips and dominant colour roles give the brushwork a clearer hierarchy and more varied gestures.", "A full image of seed 1 in the Electric Ink palette."],
  ["Living painting", "Brushwork and colour families are combined into a 22-second arc that begins in silence and holds on isolation.", "A full still from the six-stage Living Painting study."],
  ["Broken pigment", "Rougher deposits and interrupted pigment strips refine the brushwork while retaining the finite intake and six-stage structure.", "Hero still of the broken pigment treatment."],
  ["The Beauty of Everything", "Overlapping pigment colonies return. Pores, veins and fissures share the same inward map as the colour.", "A full field of chromatic pigment and tonal relief in 025."],
  ["Material, light and depth", "A projected bowl compresses marks at the edge. Directional lighting models relief, and consumed colour informs a final trace.", "The hero composition from the lighting and depth study."],
  ["Sculpting the universe", "Flat, projected and sculptural approaches test how geometry and light can put different materials under the same force.", "The sculptural WebGL study, with glossy depth and material relief."],
  ["The Final Universe", "Jewel-toned pigment, a deeper throat and smoother entry are refined across three passes, with A2 detail and motion tested.", "One result from the refined sculptural series."],
  ["Return to the artwork", "Matte pigment takes over from glossy shading. The spatial composition is retained, with depth conveyed by overlap and compression.", "A matte 029 image after the return to two-dimensional mark-making."],
  ["The Art of Everything", "Broad calm fields balance intricate areas. Material types and colours vary more independently, and early incoming streams return.", "One of the fuller fields after the hierarchy and material changes."],
  ["Controlled complexity", "The study restores some detail to 030’s simplified planes while preserving calm areas and the matte surface.", "Seed 4 in the controlled-complexity studies."],
  ["The Final Composition", "The funnel becomes more oblique. Marks grow finer into the opening, and six-print collections test how stills work together.", "Seed 4 shows the off-axis opening and foreground-to-depth shift."],

  // 033–045 · Colour and Press
  ["Chromatic harmony", "Large colour territories are grouped spatially, reducing the sense that unrelated colours were scattered across the field.", "Seed 4 after the macro palette was reorganised."],
  ["Chromatic materiality", "Mineral, engraved, pigment and cellular surfaces receive distinct matte marks, with tests for coverage and colour relationships.", "Close-ups compare material behaviour at a finer scale."],
  ["Final artistic polish", "Contour lines follow the spiral more consistently. Three series are curated and the 300 PPI export metadata is verified.", "Three selected compositions from the refined colour and material system."],
  ["Material harmony and artifact refinement", "Forced-material comparisons trace small dark loops and bright pore rims back to individual rendering layers.", "Controlled comparisons of 035 and 036 show surface cleanup."],
  ["Material fidelity", "Repeating crystal stripes are replaced by irregular mineral wash, and engraved contours vary in bend and width.", "Matched examples compare the surface refinements in 036 and 037."],
  ["Universe Press candidate", "Six selected frames become an editable print collection. The Press records settings and exports individual stills or a set.", "The candidate Press in artwork presentation mode."],
  ["Press release candidate", "The Collection A image is preserved as the controls and six moments become easier to inspect and edit.", "A direct comparison of the 038 and 039 interfaces."],
  ["Press production candidate", "The portrait gains space, controls are regrouped, and a compact six-print overview is added around the same renderer.", "The 040 desktop Press layout."],
  ["Genesis", "The Press records the origin of a universe. Manual, daily and moment-based starts get a reproducible origin without altering the approved renderer.", "An origin record from the Genesis interface."],
  ["Material language research", "Pigment, mineral, engraving and gravitational treatments are checked in isolation. The edition stays with the 041 renderer.", "A narrative contact sheet preserved with the archived material studies."],
  ["Warp grammar and gravitational pull", "Isolated warp, pull, stress-line and event-shape treatments test how far the image can bend while retaining its painterly surface.", "A controlled warp comparison against the 041 baseline."],
  ["Gravitational spatial deformation", "Five kinds of spatial deformation are compared. The Diagonal 1 treatment remains an individual study and the collection keeps 041.", "Named comparisons reveal how gaps and folds change the approach."],
  ["Final Edition", "The approved 041 renderer is presented with an exhibition and print workflow. The opening is anchored for new generations.", "The edition’s six moments displayed together."],

  // 046–065 · Depth and print
  ["Gravitational collapse", "Balanced convergence, a wider opening and cleaner blue pigment are selected for this Press edition.", "A2 proof of seed 4 from the 046 edition."],
  ["Spiral composition", "Removing or reducing the opening gives broad pigment more room to turn. The strongest results are retained as alternate print studies.", "Finalists include Vermilion Plume and Teal Fault."],
  ["Spiral recession", "A broad outer bank leads to a narrower passage and a tighter turn, making depth readable through changing scale.", "Topology comparison between 047 and 048."],
  ["The Event Horizon", "An organic edge gives the spiral a destination. Local breaks test how the opening can read as part of the painting.", "An early full composition with the revised horizon treatment."],
  ["Inward collapse", "Some colour fields travel around the sheet. Other seams carry colour quickly into the opening. Four A2 masters are shortlisted.", "Vermilion Plume, seed 305572, in the 050 proof set."],
  ["Gravitational spiral", "Integrated Gravitational Spiral combines long paths with a shorter entry seam and unevenly spaced inner turns.", "Vermilion Plume from the matched treatment comparisons."],
  ["Gravitational depth", "A few seams take a short route into the black while other pigment takes a longer turn around the same fixed opening.", "The print shortlist for the Gravitational Depth treatments."],
  ["Infinite descent", "Wider outer banks narrow into fine inner turns. Four candidates carry forward from the selected Infinite Descent treatment.", "The four digital masters selected from variant 053 C."],
  ["Event horizon and warm pigment", "Matched A2 crops identify subpixel sampling as one cause of dotted warm marks. The 053 composition remains the print choice.", "Close comparisons around the opening in round two of 054."],
  ["Final polish", "Four quarter-pixel samples are averaged in linear light. This improves fine marks while holding the silhouette and the selected compositions.", "The approved 055 print set at Everything."],
  ["Void composition", "Larger openings and shorter pigment falloff are compared for gallery distance. The +15% opening becomes a strong alternate.", "Whole-image comparison from the darker pigment and opening study."],
  ["Exhibition set", "A blind contact sheet and six digital A2 candidate proofs test which seeds have enough contrast and variation for display.", "Labelled contact sheet from the exhibition seed review."],
  ["Consumption", "The inward bands darken and lose colour. Thinned pigment and a larger opening make the force legible at a distance.", "Gallery-distance comparisons of 057, 058 and a wider opening."],
  ["Finish the pull", "The funnel, inner filaments and changes in mark scale make the final approach into the opening more distinct.", "Native-size crops around the lip on two matched seeds."],
  ["Surface finish", "Warm hues, matte grain and dry pigment replace olive shadows, cell mesh and glossy glints. A Print-safe finish helps hold shadow separation.", "Matched event-horizon crops used to compare the underlying surfaces."],
  ["Rebuilt Universe Press", "The 060 surface becomes the Press default, with a separate fallback renderer and motion and layout checks.", "Desktop interface of the rebuilt Press."],
  ["Consumption and the ending", "A torn spiral clarifies the later pull. Two Nothing endings are compared and the playback path is optimised.", "Matched details show the edge treatment on seeds 156 and 216."],
  ["Organic void", "A softer, irregular edge and more matte cohesion make the opening feel embedded in the field. Consumption becomes more atmospheric.", "Whole-image comparison in the 063 release studies."],
  ["Tidal gravity and filaments", "A sharper change in inward pull, stronger mineral contrast and luminous filaments make the descent more visible.", "Exhibition seed review comparing the 063 and 064 renderers."],
  ["Flow-following rim", "Strand loss follows the direction of motion. Pigment cleanup and Print-safe fixes carry into the published Universe Press.", "Published renderer, seed 65783, at Everything."],

  // 066 · Local studies
  ["Rim continuity, taper and drop", "Three local A2 variants test the same opening. Remove the dark band, taper thin strands, or let one current fall away earlier.", "The published 065 baseline beside the local 066 Drop study on seed 65783."]
];

const studyBranches = {
  33: "o/visual-development", 34: "o/visual-development", 35: "o/visual-development",
  36: "o/visual-development", 37: "o/visual-development", 38: "o/visual-development",
  39: "o/visual-development", 40: "o/visual-development", 42: "o/visual-development",
  43: "o/visual-development", 47: "o/spiral-composition", 48: "o/spiral-recession",
  49: "o/event-horizon", 50: "o/inward-collapse", 51: "codex/gravitational-spiral-051",
  52: "codex/gravitational-depth-052", 53: "codex/infinite-descent-053",
  54: "codex/event-horizon-054", 55: "codex/final-polish-055",
  56: "codex/void-composition-056", 57: "codex/exhibition-057",
  58: "codex/consumption-058", 59: "codex/pull-059", 60: "codex/surface-finish-060"
};

const phases = [
  { through: 11, key: "marks", label: "Marks and movement" },
  { through: 32, key: "pigment", label: "Pigment and composition" },
  { through: 45, key: "press", label: "Colour and Press" },
  { through: 65, key: "depth", label: "Depth and print" },
  { through: 66, key: "rim", label: "Local rim studies" }
];
const repository = "https://github.com/tanishkfr/tanishk-computationally-yours";

export const experiments = records.map(([title, description, evidence], index) => {
  const number = index + 1;
  const id = String(number).padStart(3, "0");
  const branch = number === 66 ? null : studyBranches[number] ?? "main";
  const noteBranch = number <= 45 ? "o/visual-development" : branch;
  const noteName = number <= 52 ? "README.md" : "ITERATION_REPORT.md";

  return {
    id, title, description, evidence, branch,
    phase: phases.find(phase => number <= phase.through),
    image: "assets/studies/" + id + ".webp",
    source: branch ? repository + "/tree/" + branch + "/experiments/" + id : "#rim-studies",
    notes: number <= 60 ? repository + "/blob/" + noteBranch + "/experiments/" + id + "/" + noteName : null
  };
});

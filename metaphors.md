# Metaphors

The intention is to translate each voice into a process, rather than a literal illustration. One underlying algorithm per persona should generate a range of related pieces. The visual and 3D directions below are proposals for exploration, not completed artworks.

## O — Accumulation becomes absence

**Metaphor:** The more a system consumes, the less remains around it.

| Narrative behaviour | Generative rule |
| --- | --- |
| Attraction | Elements move towards a centre of force. |
| Distortion | Their paths bend or stretch as they approach it. |
| Compression | Elements converge and their local density changes. |
| Consumption | Elements crossing a defined boundary are removed from the active field. |
| Isolation | Without new elements entering, the field is gradually depleted. |

**Core algorithm:** Start with a field of elements and a centre of attraction. Update their positions using an inward force, with optional rotation or turbulence. Remove elements that cross the consumption boundary. Record their paths, allowing older traces to fade. Capture the field at different stages of depletion.

**What stays constant:** Elements are subject to attraction and can be consumed. They are not endlessly replaced.

**What can vary:** Random seed, density, starting distribution, attraction strength, rotation, turbulence, void size, trail length, colour and capture time.

**Possible abstract outcomes:** Long radial streaks, curved or tangled trajectories, dense bands of converging marks, and near-empty fields with faint residual traces. The centre may appear as a dark circle or simply as an unmarked region. The composition can evoke light moving at hyperspeed without depicting outer space literally.

**3D exploration:** Generate curved strands along the trajectories of the elements. Vary their thickness and density to express distortion, while leaving an empty central region. For a physical piece, connections and structural support would need to be tested.

## 23:59 — An ending without arrival

**Metaphor:** Movement is possible without ever reaching completion.

| Narrative behaviour | Generative rule |
| --- | --- |
| Passing time | Each iteration advances a transformation. |
| Deceleration | Each step closes a fixed fraction of the remaining difference. |
| Incompletion | The target is approached without explicitly snapping to it. |
| Suspended motion | Intermediate states remain visible as traces. |

**Core algorithm:** Define an initial state and a target state for a form. At every iteration, move a fraction of the remaining distance towards the target. Record intermediate states. Render a finite sequence of those states before numerical precision erases the remaining difference.

**What stays constant:** Each transformation approaches a limit through progressively smaller changes.

**What can vary:** Starting geometry, target geometry or position, rate of approach, direction, trace count, opacity and capture time.

**Possible abstract outcomes:** Outlines that become increasingly compressed, lines separated by diminishing gaps, layers of a rotation caught in progress, or forms suspended between two geometries. The subject is the interval between states, not a clock or an image of time.

**3D exploration:** Arrange a series of cross-sections or surfaces with decreasing spacing or rotation, approaching a final plane without reaching it. The minimum spacing and thickness would depend on the fabrication method.

## ERR — Difference through repetition

**Metaphor:** Imperfection allows new possibilities to emerge from what was meant to stay the same.

| Narrative behaviour | Generative rule |
| --- | --- |
| Origin | Begin with a single seed form. |
| Replication | Copies inherit the properties of their parent. |
| Mutation | Selected properties change by a random amount. |
| Inheritance | Those changes can pass to subsequent generations. |
| Diversity | Independent lineages develop different characteristics. |

**Core algorithm:** Generate copies of a seed form over successive generations. Give each copy a probability of inheriting a small change to its geometry or other properties. Use the resulting copies as parents for the next generation. Retain some unchanged copies and limit the total population so the process remains manageable.

**What stays constant:** Each new form derives from a previous form. Variation is inherited, rather than independently randomised at every step.

**What can vary:** Seed geometry, random seed, mutation probability, mutation magnitude, branching factor, generation count and layout.

**Possible abstract outcomes:** Related forms arranged by generation, regular geometries gradually becoming irregular, branching lineages or complex patterns emerging from a simple shape. Each piece records a different history of inherited changes.

**3D exploration:** Generate a family of related meshes or branching volumes whose vertices, proportions or surface details change across generations. Physical outputs would require checks for viable thickness and mesh integrity.

## Relationship between the three systems

| Voice | Core process | Direction of change |
| --- | --- | --- |
| O | Attraction and consumption | Many elements converge and disappear. |
| 23:59 | Deceleration | Change approaches a limit. |
| ERR | Replication and mutation | One form gives rise to many. |

## How to explore the range of outputs

For whichever persona is selected, begin with one basic implementation of its core rule. First vary the random seed while keeping the other settings fixed. Then change one behavioural parameter at a time to see how it influences the composition. Finally, combine parameters and record the settings of each selected output so it can be reproduced.

The goal is a series of visibly different pieces that still feel connected by a shared behaviour. Variation should come from the rules of the system, not simply from changing colours or applying a different visual style.

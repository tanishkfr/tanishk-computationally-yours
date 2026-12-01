# O · Universe Press 039

Release candidate for student review on `o/visual-development`. This folder is separate from the root SVG Press and every earlier experiment. Open `index.html` through a local web server, for example `py -m http.server 8000` from the repository root, then visit `http://127.0.0.1:8000/experiments/039/`.

039 keeps the approved Collection A starting image exactly. It refines the editorial controls, makes six selected chapter moments explicit beside the continuous Time scrubber, adds a ledger-driven material-consumption readout, and gives the six-print collection quieter inspection and editing actions. Perspective now has a useful `0–1.25` range; texture complexity and colour balance respond more clearly away from their unchanged defaults. `settings.json` records the starting configuration and five tested presets.

## Review

- `evidence/ui-038-vs-039.jpg`: matched desktop interface comparison.
- `evidence/desktop-1366.png`, `desktop-1440.png`, `desktop-390.png`, `desktop-320.png`: final layouts.
- `evidence/collection-desktop.png`, `collection-details.png`, `collection-editing.png`, `collection-mobile.png`: six-print curation.
- `evidence/presentation.png`, `interaction.webm`: artwork-only view and short interaction recording.
- `evidence/parameters/`: controlled colour, texture and perspective sheets; `texture-before-after.jpg` compares 038 and 039.
- `evidence/perspective/before-after.jpg`: old and revised upper perspective across three universes.
- `evidence/variants/tested-presets.jpg`, `composition-choices.jpg`: actual rendered starting points and gestures.

## Verification

Run `node experiments/039/baseline.mjs`, `smoke.mjs`, `curation-check.mjs`, `ui-functional.mjs`, `interaction-check.mjs`, `accessibility-check.mjs`, and `verify.mjs` from the repository root while the server is running. The matching JSON results are in `evidence/`. The 039 Collection A canvas SHA-256 is `9223ff97a738170e65fc642ec9f559c92c528ec1095b43818db5c71272127dc8`, exactly matching 038. The individual A4 and A2 PNGs have 300 PPI metadata. The six-print ZIP was checked for six valid 420 × 594 PNGs and reproduction settings; `.zip` is ignored by the repository and can be generated again in the Press.

## Limits

The browser needs WebGL2 for raster output. Local saves remain in the current browser; use settings JSON or a share link to move a universe. A2 and six-print exports can use substantial browser memory. Physical paper and colour results have not been proofed. The root SVG Press remains the separate plotter-stroke workflow. The student's identity and manifesto files were left to the student.

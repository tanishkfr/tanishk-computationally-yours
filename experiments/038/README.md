# O — The Universe Press, candidate 038

Open `index.html` through a local web server, for example `py -m http.server 8000` from the repository folder, then visit `http://127.0.0.1:8000/experiments/038/`. This is a separate WebGL2 raster artwork Press. The existing root Press remains the plotter-compatible SVG system.

Collection A is the exact default: seed 4, asymmetric composition, vermilion and cobalt harmony, time 0.52 and the approved values in [settings.json](settings.json). The five starting points come from tested 037 heroes. The six moments begin at 0, 0.14, 0.22, 0.52, 0.81 and 1; each can be adjusted in Collection view. Playback stops at Nothing. Restart is intentional.

The URL records every visible artistic setting and all six print moments. Saved universes live in this browser's local storage; a settings JSON file can carry them elsewhere. Changing a seed or palette does not alter previously saved items. Prints use the artwork canvas only. Review is 420 × 594, high resolution is 1260 × 1782, A4 is 2480 × 3508, and A2 is 4961 × 7016. A4 and A2 include 300 PPI metadata. Six-print export packages six PNGs and the settings JSON.

Review material: [parameter audit](PARAMETER_AUDIT.md), [desktop](evidence/desktop-1440.png), [phone](evidence/desktop-390.png), [collection](evidence/collection-desktop.png), [presentation](evidence/presentation.png), [export dialog](evidence/export-dialog.png), [interaction recording](evidence/interaction.webm), [tested presets](evidence/variants/tested-presets.jpg), [composition choices](evidence/variants/composition-choices.jpg), [A4 PNG](evidence/proofs/A4-collection-A.png), and [A2 PNG](evidence/proofs/A2-collection-A.png).

Checks: `node experiments/038/verify.mjs`, `node experiments/038/smoke.mjs`, `node experiments/038/ui-functional.mjs`, `node experiments/038/interaction-check.mjs`, and `node experiments/038/accessibility-check.mjs`. Browser tests use the local Playwright installation at the path in each script. Visual capture scripts under this folder recreate the comparison sheets; `capture-037-limits.mjs` supplies the old frames for `before-after-sheet.py`.

This is a digital print proof. Paper, ink, colour management and physical dimensions need a real print test. Browser local storage is device and browser specific. A2 collection export can require substantial memory and time; the dialog shows progress and the canvas-memory estimate per print. WebGL2 and GPU support are required to make the artwork.

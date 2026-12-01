# O · Universe Press 040

Final production candidate for student approval. This folder is independent of the root SVG Press and all earlier experiments. Serve the repository root, then open `http://127.0.0.1:8000/experiments/040/`. The page uses local CSS and JavaScript modules, system font fallbacks, and no build step or runtime test dependency.

The approved 039 renderer files `study.js`, `shaders.js` and `universe.js` are byte-for-byte unchanged. The renderer version and browser save key remain `039` so previously saved universes and settings JSON can reopen in 040. Collection A's canvas SHA-256 is `9223ff97a738170e65fc642ec9f559c92c528ec1095b43818db5c71272127dc8` in both versions.

040 gives the portrait more room, switches the desktop sidebar between four control groups, and adds a compact six-print overview alongside the larger detail and editing view. The artwork, presets and artistic parameters are unchanged.

## Verification

- `evidence/ui-039-vs-040.jpg`: matched 1366 × 768 interface comparison.
- `evidence/desktop-1366.png`, `desktop-1440.png`, `desktop-320.png`, `desktop-390.png`: final artwork layouts. `desktop-1280.png` and `desktop-1920.png` cover the other requested desktop sizes.
- `evidence/collection-desktop.png`, `collection-details.png`, `collection-editing.png`, `collection-mobile.png`: overview and editing states.
- `evidence/presentation.png`, `export-dialog.png`, `interaction.webm`: presentation, export and interaction proof.
- `evidence/baseline.json`: exact 039/040 canvas hash match.
- `evidence/export-archive-check.json`, `collection-a4.jpg`, `collection-a2.jpg`, `export-a4.json`, `export-a2.json`: full-size collection export checks. The actual ZIPs stay local in `evidence/proofs/` and are ignored by Git.
- `evidence/verify-040.json`, `ui-functional.json`, `curation-check.json`, `controls-check.json`, `release-check.json`, `accessibility.json`, `browser-check.json`, `interaction-check.json`, `webgl-fallback.png`: renderer and browser checks.

Run the local server at port 8000, then the `smoke.mjs`, `baseline.mjs`, `ui-functional.mjs`, `curation-check.mjs`, `controls-check.mjs`, `release-check.mjs`, `accessibility-check.mjs`, `browser-check.mjs`, `interaction-check.mjs`, and `verify.mjs` scripts in this folder with `node` from the repository root. For the full archives, run `node experiments/040/export-full.mjs a4`, then `a2`, then run `verify-export-archive.py` with a Python environment containing Pillow. These are verification tools only; the Press does not import them.

## Production integration proposal

The existing GitHub Pages root (`index.html`) is the SVG Press. It imports `press/press.js`, which reads `config/params.json` and `src/system.js`. No deployment workflow is present in this checkout. Keep that Press available when promoting the raster candidate:

1. After explicit student approval, copy the root SVG `index.html` to `svg/index.html` and add `<base href="../">` in its head so its existing CSS, JavaScript, configuration and authored-document requests still resolve from the repository root. Verify the SVG preview and downloads at `/svg/`.
2. Change the three SVG Press links in `experiments/040/index.html` from `../../index.html` to `../../svg/`. Verify those links on a nested GitHub Pages path.
3. Make the root `index.html` a small relative redirect to `./experiments/040/`, with a direct fallback link. Confirm the public root reaches the raster Press and old `experiments/039/` links still work.
4. Check page title, favicon, console, WebGL2 fallback, sharing and print downloads on the deployed Pages URL. Then publish only with separate authorization. The raster files have relative imports and no development-tool dependency.

**Rollback:** Revert the production integration commit without rewriting history. This restores the original root SVG Press; the 040 candidate and its evidence remain under `experiments/040/` for review. Do not merge 040 or replace the live root page before approval.

## Limits

The tested full A4 ZIP took 4.4 seconds; A2 took 11.5 seconds on headless Chromium with an RTX 4060 laptop GPU. Sampled browser working set peaked around 595 MB and 1,010 MB respectively. A2 can still fail on a smaller device; the detail view allows the six moments to be exported individually. Chrome and Edge rendered the artwork. The installed WebKit build could not link the 039/040 shader; 040 now shows a usable SVG Press fallback without a page error. Firefox was not verified because its installed binary is incompatible with the available Playwright runner. The PNGs are 8-bit RGBA with 300 PPI metadata but no embedded ICC colour profile was found. Physical paper and colour have not been proofed. The authored identity and manifesto files still contain template prompts, so this interface does not claim to quote them.

# O · Universe Press 041: Genesis candidate

Experiment 041 adds recorded origins to the independent raster Press. Serve the repository root and open `http://127.0.0.1:8000/experiments/041/`. The public root SVG Press, 040, and earlier experiments are unchanged. No build, network service, account, or runtime package is needed.

## Artistic decision

The visible renderer remains the approved 040 renderer: `study.js`, `shaders.js`, and `universe.js` are byte for byte identical to 040, and Collection A's canvas SHA-256 is `9223ff97a738170e65fc642ec9f559c92c528ec1095b43818db5c71272127dc8`. The renderer version stays `039`. The 041 interface adds Genesis without changing O's finite inventory, inward flow, consumption, horizon, or final spectral memory.

Two visual treatments were built only in [`visual-study.html`](visual-study.html), [`study-visual.js`](study-visual.js), and [`shaders-visual.js`](shaders-visual.js). Treatment A adds slight tonal variation along the projected funnel slope and source pigment. Treatment B adds shallow directional deposit relief and reduces the engraved line strength; the combined treatment uses both. The matched [five-preset, three-time comparisons](evidence/visual/) and [native A2 crops](evidence/visual/comparison-native-A2.jpg) did not show a clear improvement over 040. The default retains 040. The treatment shaders are study artifacts, not accepted rendering options.

The [forced-material contour crops](evidence/visual/contour-baseline.png) isolate the thin cyan lines: [engraved material](evidence/visual/contour-engraved.png) strengthens them; [mineral material](evidence/visual/contour-mineral.png) removes them. They come from the engraved material's polar-spiral `phase`, `sin`, and `smoothstep` line rules in the approved shader, rather than a global image filter. Treatment B only lightens them and does not justify altering the established material. Pigment boundaries, print texture, colour harmony, and O remain clearer in the approved rendering.

## Three methods of origin

- **Manual:** existing seed, preset, palette, composition, and artistic controls. Changing a seed or selecting a preset starts a new Manual origin. Changing other controls or internal time keeps the Origin ID.
- **Moment:** `Capture this moment` freezes the browser's current UTC timestamp to the millisecond and derives a seed. It does not keep reading the clock. Its initial artistic settings are the 041 defaults with seeded composition and harmony.
- **Daily:** `Discover today's universe` reads the UTC calendar date only when pressed. All visitors using the same date and Genesis version receive the same starting configuration. The captured date does not change at midnight; pressing again intentionally discovers the next day.

The internal narrative time remains its own control, from I — Existence through VI — Nothing. External time affects only the seed and recorded origin. The user may shape the resulting universe afterward. The lunar phase is **origin metadata only** in this candidate.

## Deterministic derivation

[`genesis.js`](genesis.js) owns the complete v1 specification:

1. Canonical strings are exactly `YYYY-MM-DDTHH:mm:ss.sssZ` for Moment and `YYYY-MM-DD` for Daily. Daily lunar metadata is sampled at `12:00:00.000Z` on that date.
2. Objects are serialized recursively as JSON with keys in Unicode code-unit sort order; arrays retain order. Values are finite JSON scalars, arrays, or objects. The implementation rejects nonfinite or undefined values.
3. SHA-256 of the canonical object `{attempt,derivation,mode,origin}` derives a renderer seed. `derivation` is `genesis-sha256-v1`. Each digest is read in eight 32-bit words. A word is accepted only below `floor(2^32/999999) × 999999`; the accepted word modulo 999999 plus one gives a seed in **1–999999**. If a digest has no accepted word, `attempt` increments and it hashes again. This avoids modulo bias and respects the existing renderer's seed input domain. Different origins can still share a seed or artwork.
4. The Genesis record stores `schemaVersion: 1`, derivation version, mode, captured UTC timestamp or date where available, lunar version and recorded astronomical values where available, derived seed, initial artistic configuration, and renderer version. The full **Origin ID** is SHA-256 of the canonical record without `originId`.
5. The full **Artwork ID** hashes `{originId,rendererVersion,config}` including the current internal time. The **Collection ID** hashes `{originId,rendererVersion,artisticSettings,moments}` where `artisticSettings` excludes the currently selected preview time and `moments` contains all six selected times. Each print has its own Artwork ID. Twelve-character forms are only display abbreviations.

These are deterministic configuration identifiers, not claims of ownership, authenticity, uniqueness, or identical pixels across devices. Record validation checks the full Origin ID when importing or reopening. Stored initial settings are used as recorded, not rederived from today's date.

## Lunar calculation and rejected mapping

`mean-synodic-2024-v1` uses the [US Naval Observatory new moon at 2024-04-08 18:21 UTC](https://aa.usno.navy.mil/calculated/moon/phases?date=2024-03-23&format=p&nump=5&submit=Get+Data) as an epoch and a mean synodic period of 29.530588853 days. [NASA describes the lunar cycle as about 29.53 days](https://science.nasa.gov/eclipses/glossary/). The phase is the fractional cycle since the epoch; approximate illuminated fraction is `(1 − cos(2π × phase)) / 2`. This is an artistic, offline approximation, not an ephemeris or a claim about black hole behaviour.

The seven selected [USNO reference instants in the test](genesis.test.mjs), spanning 2024–2026 and including new and full moons, were within 12 hours of their expected phase under this mean-period model. This sample does not establish a general error bound; actual lunations vary. The interface says “about” and the record keeps the calculation version and values.

An eight-point [controlled lunar study](evidence/genesis/lunar-contact.jpg) held Seed 4 and every unrelated setting constant while mapping phase to the existing material-diversity dial from 0.33 to 0.57. The mapping was mathematically continuous, but the renderer's discrete per-colony material choices made the visual result uneven: a conspicuous lavender structure appears at one end while several other phases barely differ. The direct mapping was rejected and removed from Moment and Daily generation. Lunar values remain recorded metadata, without any colour, brightness, or material effect.

## Preservation and export

The browser save key remains `o-press-039-collection`. Old 039/040 saved universes, settings JSON, and share links without Genesis records migrate to a Manual origin marked `legacy`, with no invented timestamp or lunar values. The original seed and artwork remain unchanged. New settings JSON and share links contain the full frozen Genesis record; links include the current artistic settings and six moments. Existing origins survive palette, composition, texture, gravity, and time changes. A new seed or preset intentionally begins a Manual origin.

An individual PNG filename contains a short Artwork ID and stays artwork-only. Its full reproduction JSON is a separate button in the export dialog. A six-print ZIP contains six artwork-only PNGs, `reproduction-settings.json` with the complete origin and IDs, and a small `origin-record.txt`. The editable six moments share one origin. The origin dialog shows a concise edition-style record and lets the user inspect or copy the complete JSON.

## Evidence and checks

- [040 versus A, B, and combined across five presets](evidence/visual/) at 0.22, 0.52, and 0.81; [native A2 opening, cyan, and yellow crops](evidence/visual/comparison-native-A2.jpg).
- [Twelve captured Moment universes](evidence/genesis/moment-contact.jpg), [seven dated Daily universes](evidence/genesis/daily-contact.jpg), [eight-point lunar isolation](evidence/genesis/lunar-contact.jpg), and [three complete six-print collections](evidence/genesis/).
- [Manual](evidence/genesis/manual-desktop.png), [Moment](evidence/genesis/moment-desktop.png), [Daily](evidence/genesis/daily-desktop.png), [mobile](evidence/genesis/daily-mobile.png), [origin record](evidence/genesis/origin-record.png), and [short interaction recording](evidence/genesis/genesis-interaction.webm).
- [Fresh baseline hash and browser workflow](evidence/genesis/browser-check.json), [legacy, timezone, midnight, offline checks](evidence/genesis/compat-check.json), [renderer invariants](evidence/verify-041.json), [15-state accessibility scan](evidence/accessibility.json), [keyboard](evidence/genesis/keyboard-check.json), [six-width layouts and recovery](evidence/release-check.json), and [browser fallback](evidence/browser-check.json).
- [A4](evidence/genesis-collection-a4.jpg) and [A2](evidence/genesis-collection-a2.jpg) Genesis collection proof sheets, with [archive validation](evidence/genesis-export-check.json). All six prints and one individual print at each size decoded with correct dimensions and 300 PPI `pHYs` metadata. The complete ZIPs and single PNGs remain local in ignored `evidence/proofs/` because the A2 ZIP alone is 119 MB.

Run `node --test --test-isolation=none experiments/041/genesis.test.mjs` for derivation checks. With the local server running, `node experiments/041/genesis-browser-check.mjs`, `genesis-compat-check.mjs`, `genesis-keyboard-check.mjs`, `verify.mjs`, `release-check.mjs`, `accessibility-check.mjs`, and `browser-check.mjs` reproduce the main checks. `visual-study.mjs`, `genesis-evidence.mjs`, `make-visual-sheets.py`, and `make-genesis-sheets.py` regenerate the review images. `export-check.mjs a4`, then `a2`, followed by `verify-export-041.py`, rechecks full prints.

## Limits

The tested A4 collection took 4.81 seconds and A2 took 13.04 seconds in headless Chromium on an RTX 4060 laptop GPU. The A2 archive was 119 MB and may exceed memory on smaller devices; individual print export remains available. Chrome and Edge rendered the page. The installed WebKit build could not link the inherited shader and showed the working SVG Press fallback; the installed Firefox binary was incompatible with this Playwright runner. The PNGs carry PPI metadata but no embedded ICC profile was verified. Paper and colour have not been physically proofed. The project's identity and manifesto remain student templates; no authored statement was invented.

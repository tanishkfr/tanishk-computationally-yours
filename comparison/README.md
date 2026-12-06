# O / Comparative Press

Run a static server from the root of the `codex/press-comparison` worktree.

```powershell
python -m http.server 8077 --bind 127.0.0.1
```

Open [the landing page](http://127.0.0.1:8077/comparison/) in a WebGL2 browser. It links to [Original](http://127.0.0.1:8077/comparison/press.html), [Infinite Descent](http://127.0.0.1:8077/comparison/press.html?renderer=descent), and [Compare both](http://127.0.0.1:8077/comparison/compare.html). The existing production deployment remains on `main`.

## Renderers

| Press | Source | Lifecycle and print |
| --- | --- | --- |
| Original, 046 default | `f46ea4ef36ad3a0d396c8104e34e6e6f6faf8e94` | Archived 046 shader and drawing path, including the opening framing stored in 046 records. Full timeline and tiled PNG export. |
| Original, 047 Hybrid | `89d6436bc0e9f3affb1caf9a6798640a6edc071f`, renderer `047-v1` | Balanced Hybrid with the archived reduced opening, moderate pull and shallow relief. Full 047 timeline and tiled PNG export. Settings from other 047 variants remain available in the 047 archive. |
| Infinite Descent preview | `b46e244eb0d75e9b72eb520bf2dc9f38e1e2edbc`, renderer `053-round3-v1` | Approved 053 C at Everything, `t = 0.52`. A single sample per preview pixel. |
| Infinite Descent A2 | `3ed928b27e0c4e5c4ce82b81f28c22ae5caa5257`, renderer `055-a2-v1` | Same 053 C artwork with Study A’s four quarter-pixel samples, linear-light averaging and original silhouette retention. 4961 × 7016 RGB PNG at 300 PPI with the archived sRGB profile. |

The Press reuses the 045 Create, Collection and Print layout, including the later 046 edition interface. The 046, 047, and 053 drawing paths are kept in the comparison directory or imported from their existing archives. The 053 copy returns its canvas layout without encoding an intermediate PNG, so preview and print can use the same shader. The 055 browser export applies Study A’s sampling to new works. For exact master records it verifies and downloads the archived PNG byte for byte.

Each Press supports Manual, Moment and Daily Genesis, and stores saved works by renderer. Open **Create → Saved universes & import** to manage browser saves or import a reproduction JSON. The comparison uses fresh browser storage keys, so archived saves and IDs do not need to be migrated. New saves include a creation timestamp.

## Comparison inputs

The two panes receive one verified Genesis record and the same seed, composition and harmony choices, pigment territories, balance, intensity, material diversity, and mark scale when synchronized. Their previews are both 420 × 594 pixels. For archived presets the saved source settings and Genesis record are used together. The ten requested works are joined by three 046 selections from its release catalogue, Diagonal 1, Cold Deposit and Ochre Basin.

Use **Apply origin** to commit a seed or capture a Moment or Daily origin. **Random seed** samples the full manual seed range. Turn synchronization off to change a pane independently or seek Original away from Everything. **Hold at Everything** returns Original to `t = 0.52`, where Infinite Descent is held.

The renderer-specific geometry stays with its renderer. Original’s timeline, texture complexity, gravity, and opening frame are independent of the controls available for 053 C. The archived 053 C implementation has no motion outside Everything, so its Press omits the timeline and six-moment print controls. Its A2 option uses Study A, while its smaller digital proofs use 053 C. Fresh exports use the browser’s WebGL implementation and PNG encoding, so pixel-level results can vary across graphics environments. The archived masters have an exact download path.

## Verification

- [Browser verification results](evidence/verification.json) cover both Presses, Hybrid, renderer-aware save and reopen, Original playback and seeking, independent and synchronized comparisons, and the comparison PNG. Every requested preset was opened and checked for a matching Genesis record.
- The four 055 masters (seeds 19, 122, 159, and 172) were downloaded through the Press and matched their archived PNG hashes and reproduction records. Recombining their original archived replay tiles with the historical Study A code also matched all four decoded RGB hashes. This confirms the archived replay using its recorded samples.
- The browser generated a new A2 for seed 150. The downscaled print and interactive preview were visually consistent, with a mean difference of 1.08 steps per 8-bit RGB channel after four-pixel blur. The 95th percentile of the maximum channel difference was 6 steps. [Preview and print](evidence/preview-print-150.jpg)
- Chromium captures cover [Original desktop](evidence/original-desktop.png), [Original mobile](evidence/original-mobile.png), [Hybrid desktop](evidence/hybrid-desktop.png), [Hybrid mobile](evidence/hybrid-mobile.png), [Infinite Descent desktop](evidence/descent-desktop.png), [Infinite Descent mobile](evidence/descent-mobile.png), [compare desktop](evidence/compare-desktop.png), and [compare mobile](evidence/compare-mobile.png). The `matched-*.png` captures in the evidence directory show each preset pair.
- `node comparison/verify.mjs` reruns the local Chromium verification with the server running. Set `O_PLAYWRIGHT_MODULE` to a Playwright module URL if using a different installation, and `O_COMPARISON_URL` if using another address.

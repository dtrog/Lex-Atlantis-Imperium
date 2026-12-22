# Wave 7 — Label legibility gate (task-36)

**Owner:** label-gate · **Status:** DONE — PASS · **Date:** 2026-12-22
**Contract:** all six overview district titles measurably ≥ 11 px title-em at the 1440×1120 overview,
inside the 0.93/0.88 NDC safe area, no pairwise card overlap; close-up labels still read well and
the other LOD tiers are unchanged.

![Overview after the fix — six district plates, all ≥ 12 px title em](<../../screenshots/label-legibility-live.png>)

## Verdict

**PASS.** Before: **5 of 6** district titles were below 11 px em (only THE MARBLE passed at 11.44 px).
After: **all six titles measure 12.00 px em** in the live Three.js camera/projection and in the 1147×720
canonical layout, **0 pairwise overlaps**, **0 districts outside the safe area / canvas**, venue and
close-up actor tiers still hidden at overview (`visibleVenue 0 / visibleOther 0`), and the Nocturne
close-up shot is unchanged (`lodScale 1`, title em 14.96 px). The real screenshot confirms glyphs are
actually drawn: 9–10 bright glyph rows and 461–924 glyph pixels inside each title band.

The Wave-4 audit's "3/5 under 11 px" was too generous: it assumed the 21 px design font for every
title. The live per-title `fit()` shrinks **NOCTURNE · TAVERN & VICE DOMUS to 15 px** and
**THE MARBLE · LIBITINARIUS to 20 px** (others fit at 21 px), so the real baseline was worse.

## What changed (only 2 files + 3 screenshots)

### `src/components/ImperiumWorld3DView.tsx`

1. **Far-tier legibility floor** — new constants + pure helper after `LabelTitleMetrics`
   (lines 206–243):
   - `DISTRICT_FAR_BASE_SCALE = 2.8` (the old far scale is the floor)
   - `DISTRICT_TITLE_TARGET_EM_PX = 12` (gate is ≥ 11 px; +1 px render/antialias margin)
   - `DISTRICT_FAR_MAX_SCALE = 6.5`, `DISTRICT_SPRITE_HEIGHT = 0.62`, `DISTRICT_ATLAS_DRAW_HEIGHT = 84`
   - `districtFarScale(depth, tanHalfFov, viewportHeight, titleFontPx, targetEmPx = 12)`:
     `pxPerWorld = viewportHeight / (2 * depth * tan(fov/2))`;
     `neededScale = targetEmPx * 84 / (0.62 * pxPerWorld * titleFontPx)`;
     returns `min(6.5, max(2.8, neededScale))`.
   - It uses the label's **live fitted** `titleMetrics.titleSize` (read every frame, updated after
     `document.fonts.ready`), so long titles that `fit()` shrinks automatically get the extra zoom.
2. **Label LOD loop** (lines 5975–6011, same loop otherwise untouched):
   - once per frame before the loop: `camera.updateMatrixWorld()`,
     `labelTanHalfFov = Math.tan(fov * π / 360)`,
     `labelViewportHeight = renderer.domElement.clientHeight || height`,
     `labelViewMatrix = camera.matrixWorldInverse.elements`;
   - per label, view-space depth from the inverse world matrix (before `.project(camera)`):
     `viewDepth = -(e[2]·x + e[6]·y + e[10]·z + e[14])`;
   - district branch:
     `distance > 26 ? districtFarScale(viewDepth, labelTanHalfFov, labelViewportHeight, label.titleMetrics.titleSize) : distance > 16 ? 1.8 : 1`
     then `sprite.scale.set(2.35 * scale, 0.62 * scale, 1)` (unchanged).
   - **Near (≤16 m → 1×) and mid (16–26 m → 1.8×) tiers are byte-for-byte the original logic.**
     Venue (≤14 m) / actor (≤9.5 m) visibility, `isDistrictLabel` / `isVenueLabel` rules and the
     0.93/0.88 safe-area culling are untouched. The other agent's renderer/perf telemetry after
     `renderFrame()` was not touched.
   - No y-offset nudge was needed in the end: with the legibility target at 12 px the real card is
     only `68/84` of the sprite height, so CHANCERY bottom (page y ≈ 743.7) and BASILICA top
     (≈ 753.4) keep a **9.64 px gap** at the original `yOffset 3.06` (which `chanceryStory.test.ts`
     pins as a source literal). The `3.06` value was restored after an early 3.25 experiment.
3. **Read-only label QA probe** (lines 4766–4900, cleanup at 6038): `window.__lexWorldLabelQa()`
   projects every live label sprite through the current camera and returns canvas rect, camera,
   safe area, label counts, and per-district `titleFontPx`, `lodScale`, `distance`, `ndc`,
   `centerPx`, `sizePx`, `rectPx`, `titleEmPx = titleFontPx/84 × projectedSpriteHeightPx`. It is
   on-demand only (never called in the render loop), allocates nothing per frame, and is deleted on
   unmount. Pairwise `overlaps` come from the projected sprite rectangles.

### `tests/e2e/world-label-legibility.mjs` (new, rerunnable)

Default (after) mode boots the real app at 1440×900, opens **3D Imperium**, clicks
**Imperium Overview**, waits for webfonts, and:
- reads the QA probe in both layouts: **canonical** live layout with the 11 px scrollbar
  (canvas **1147×720**) and **screenshot-parity** layout with measurement-only
  `html{overflow-y:hidden;scrollbar-width:none}` (canvas **1158×720** at left 261 / top 447.5 —
  `Page.captureScreenshot` with a 1440-wide clip lays the page out without the classic scrollbar,
  widening the canvas by 11 px; hiding it makes QA rects and screenshot pixels share one layout;
  camera height/FOV/depth are unchanged so title em is identical in both);
- captures `docs/screenshots/label-legibility-live.png` (1440×1120, `captureBeyondViewport`);
- decodes the PNG and, inside each district's **title-only band** (atlas rows 20–47 of 84, x inset
  4%: excludes transparent scene above the card, the gold card border and subtitle ascenders),
  counts warm glyph pixels (`luma ≥ 110`, card base < 60, thin 12 px Cinzel strokes peak 157–193
  depending on subpixel coverage) and reports their vertical row extent (empirical glyph bbox);
- asserts in after mode: exactly the six expected district titles; each `titleEmPx ≥ 11`;
  `inSafeArea`; card rect inside the canvas; `overlaps.length === 0`; `visibleVenue === 0` and
  `visibleOther === 0`; glyph rows ≥ 5 and glyph pixels ≥ 120; the same checks on the canonical
  1147×720 QA; then clicks landmark `world3d-landmark-nocturne`, waits, and asserts the Nocturne
  plate is visible, `lodScale === 1` and `titleEmPx ≥ 11`, capturing
  `docs/screenshots/label-legibility-closeup.png`.
- `LABEL_GATE_MODE=before` records the baseline without the ≥ 11 px / no-overlap assertions (run
  against pre-fix code; it was used with a temporary revert of the three edit regions to capture
  `label-legibility-before.png` and the before numbers below).
- `LABEL_GATE_REPORT=/abs/path.json` writes the full machine-readable report (env, both layouts,
  camera, per-label QA, screenshot glyph stats, overlaps, assertions). `LABEL_GATE_SHOT=name.png`
  overrides the overview capture filename.

## Before → after (overview camera: pos [2.5, 26, 36] → target [2.4, 1.0, −4.2], FOV 44, height 720)

Per-label numbers from `window.__lexWorldLabelQa()`; glyph rows/pixels are measured from the decoded
1440×1120 screenshot. Centres/NDC do not move (same world positions); safe area `|x|≤0.93, |y|≤0.88`.

| District title | fitted font px | LOD scale before → after | title em px before → after | sprite card px before → after | centre px (canvas-local) | in safe area | glyph rows before → after | glyph pixels before → after |
|---|---|---|---|---|---|---|---|---|
| Basilica of Precedent | 21 | 2.800 → 3.949 | 8.51 → **12.00** | 129×34 → 181.9×48 | 332.0, 325.3 | true / true | 6 → 9 | 293 → 461 |
| PANEM ET CIRCENSES | 21 | 2.800 → 3.149 | 10.67 → **12.00** | 161.7×42.7 → 181.9×48 | 770.1, 406.5 | true / true | 8 → 10 | 451 → 491 |
| ASYLUM · MEDICUS ANIMI | 21 | 2.800 → 3.462 | 9.71 → **12.00** | 147.2×38.8 → 181.9×48 | 1005.8, 355.0 | true / true | 7 → 9 | 343 → 611 |
| THE MARBLE · LIBITINARIUS | 20 | 2.800 → 2.937 | 11.44 → **12.00** | 182.1×48.1 → 191×50.4 | 622.2, 524.6 | true / true | 9 → 10 | 595 → 673 |
| NOCTURNE · TAVERN & VICE DOMUS | 15 | 2.800 → 3.883 | 8.65 → **12.00** | 183.7×48.5 → 254.7×67.2 | 351.8, 523.1 | true / true | 7 → 9 | 463 → 924 |
| CHANCERY OF THE VEIL | 21 | 2.800 → 4.441 | 7.57 → **12.00** | 114.7×30.3 → 181.9×48 | 432.8, 276.8 | true / true | 6 → 9 | 194 → 554 |

- NDC before = after: Basilica (−0.427, 0.096); PANEM (0.330, −0.129); ASYLUM (0.737, 0.014);
  MARBLE (0.075, −0.457); NOCTURNE (−0.392, −0.453); CHANCERY (−0.252, 0.231) — all inside the safe area.
- Distances: 47.20 / 37.12 / 44.18 / 32.77 / 33.46 / 52.01 m; all six are in the far tier (>26 m).
- Card heights before → after: 27.5 / 34.6 / 31.4 / 38.9 / 39.3 / 24.5 → 38.9 / 38.9 / 38.9 / 40.8 / 54.4 / 38.9 px.
- Screenshot extents (canvas-local sprite rects, canvas 1158×720 at page offset 261, 447.5):
  ASYLUM right edge 1096.8 px, BASILICA left 241.1, CHANCERY top 252.8 (page 700.3), NOCTURNE bottom
  556.7 (page 1004.2) — everything comfortably on-canvas.
- Overlaps: **0 before, 0 after** in both the 1147×720 canonical and 1158×720 screenshot-parity
  layouts. Tightest gap: CHANCERY card bottom 743.7 → BASILICA card top 753.4 = **9.64 px**.
- Tier isolation: `labelCounts { district: 6, venue: 7, other: 26, visibleVenue: 0, visibleOther: 0 }`
  unchanged at overview.

## Close-up tier (Nocturne landmark, screenshot-parity layout)

Camera [−8, 5.4, 18.4] → [−5.7, 1.85, 12.0], FOV 44, 1158×720:
**NOCTURNE · TAVERN & VICE DOMUS** visible, distance 6.91 m, **`lodScale = 1` (near tier untouched)**,
title em **14.96 px**, card 317.6×83.8 px, screenshot glyph rows 11. The landmark shot also shows the
THE BROKER'S SCALE venue plate and THE NOCTURNE · TAPSTER actor plate as before.

![Nocturne close-up after the fix — near tier unchanged at scale 1](<../../screenshots/label-legibility-closeup.png>)

Baseline overview for comparison:

![Overview before the fix — 5 of 6 district titles under 11 px](<../../screenshots/label-legibility-before.png>)

## Commands and results (final state, run from the repo root)

| Command | Result |
|---|---|
| `npm run lint` (`tsc --noEmit`) | PASS, 0 errors |
| `npm run build` | PASS — built in ~0.9 s; only the pre-existing >500 kB chunk-size warning |
| `npm test` | PASS — **2133 tests, 2133 pass, 0 fail** (includes `chanceryStory.test.ts`, `nocturneStory.test.ts`, `world3dOfficesUi.test.ts`, `world3dSimulation.test.ts`) |
| `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-label-legibility.mjs` | PASS, exit 0 (default GPU: `ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)`, WebGL2, dpr 1, viewport 1440×900) |
| `LABEL_GATE_MODE=before LABEL_GATE_REPORT=/tmp/label-before.json E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-label-legibility.mjs` | PASS exit 0 against the temporarily reverted pre-fix source; captured before screenshot + before numbers |
| `LABEL_GATE_REPORT=/tmp/label-after.json E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-label-legibility.mjs` | PASS exit 0; wrote before→after JSON + refreshed live/closeup screenshots |

> Note on the before capture: the LOD helper/loop edits were temporarily reverted in the working
> tree (same three regions, forward-reapplied by patch — not a whole-file restore, so concurrent
> edits elsewhere were preserved), rebuilt, measured, then the fix was re-applied and rebuilt.
> The final screenshots/reports are from the fixed tree (`e2e_exit=0`, 02:17 local).

## Residual limits / risks

- **Mid (16–26 m) and near (≤16 m) tiers are deliberately unchanged** per the contract. Title em
  still depends on distance there: for the fit-shrunk NOCTURNE title (15 px font) em is ≈ 6.8 px at
  26 m and ≈ 8.9 px at 20 m at the 1.8× tier, only crossing ≥ 11 px within ≈ 16 m (on-axis); the 1×
  near tier crosses ≥ 11 px only within ≈ 9 m. The other titles cross ≥ 11 px within ≈ 22.6 m / 12.5 m
  (21 px font) and ≈ 21.5 m / 12.0 m (20 px MARBLE). This dip between tiers is pre-existing design
  and out of scope here; a follow-up could apply the same fitted-title floor to the mid tier.
- The far tier is capped at **6.5×** (`DISTRICT_FAR_MAX_SCALE`). At 720 px canvas height the largest
  needed scale is 4.44×, so the cap is inactive; a much shorter viewport (canvas height below ≈ 490 px)
  would saturate the cap and fall below 12 px for the farthest title.
- `titleEmPx` is derived from live fitted font metrics × projected sprite height (no OCR). It is
  corroborated by real screenshot pixels: 9–10 bright title rows at 12 px em (Cinzel cap height) and
  461–924 glyph pixels per plate; CHANCERY peaks at 157 luma vs 168–193 for the others due to
  subpixel sampling, which is why the glyph-pixel threshold is 110.
- Measurement is at dpr 1, viewport 1440×900 / 1440×1120 capture. The 11 px scrollbar reduces the
  live canvas to 1147×720; the capture reflows to 1158×720. Both layouts were measured and give
  identical 12.00 px em, same scales, 0 overlaps. Other camera presets were not pixel-measured
  (only the Nocturne close-up was gated).
- Title fit depends on Cinzel loading (`document.fonts.ready` re-paints the atlas). The LOD reads
  `titleMetrics.titleSize` live each frame, so a changed fit adjusts the far scale automatically;
  the E2E waits for `document.fonts.status === 'loaded'` before sampling.
- Extra per-frame work: one `camera.updateMatrixWorld()`, one `clientHeight` read, one `Math.tan`,
  and a handful of arithmetic ops per label (no allocations). Renderer/perf telemetry untouched.
- Files left for other tasks: `docs/screenshots/label-legibility-*.png`, this report, the E2E, and
  the label sections of `ImperiumWorld3DView.tsx` only. Docs guides, textures, and task-37
  attributes (`data-world-*` / `world_perf_*`) were not edited.

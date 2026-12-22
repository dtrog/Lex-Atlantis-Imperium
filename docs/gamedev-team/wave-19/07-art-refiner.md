# Wave 19 — Art Refiner Review

## Verdict

**Conditional pass (B) — Wave 18 is the strongest texture pass the city has had, and the job now is fit, not more sheets.** Asylum's mindweb court earns the headline: 35,076 teal pixels (4.19 % of the WebGL canvas) at mean luma 105.6 against 36.1 for the flat ground just outside the disc. The Palace porphyry is the largest W18 surface on screen (plinth bbox ≈1052×315 px) and its eagle-and-laurel inlay reads at 2×. Chancery and Mädchen are real but partial: the velvet folds read only in the upper-left lobe and the wall is *darker* than the flat `0x211e28` it replaced (cool-drape mean luma 26.8, median 29.2); the Mädchen lozenge is legible at 5× but occupies ≈1.4 % of the canvas.

What blocks a clean pass is one pattern: **a single 1024² sheet is given to every face of a solid, and the same repeat is shared by two solids of different size.** On the asylum cylinder the sheet also wraps the 0.2 m outer side — ≈46 px/m around by 5,120 px/m up (111:1) — and that squashed band, 18–45 px tall from x≈490 to x≈1150, is the only thing in that capture that reads as a bug. On the Palatium the steps' repeat `[2, 1]` is what the 7.6 × 6.2 m plinth inherits (269.5 px/m in x vs 165.2 px/m in z → 1.63:1 texels) and the sheet is smeared over the 1.1 m front lip. The second blocker is value: the Chancery velvet's emissive (`0x3a2b5c` × 0.26 through a map whose linear mean is ≈0.006) adds ≈0.0002 linear — nothing — so the wall is lit only by the lantern.

**Answer in one line.** The most detail for the least edit is a W18 fit pass, W2-TEXFIT-01: a 3-material array on the asylum cylinder (one line), a plinth-only texture clone at repeat `[2, 1.63]` plus a 6-material array on the plinth, a real self-light on the velvet (`0xd8ccff` @ 2.0), and the Mädchen repeat corrected to `[1, 1]`. No new sheets, no camera change, no overlay. This removes the most obvious artifact in the set, gives the largest textured floor square texels, and makes the weakest mapping read as drape instead of a black wall.

**Priority order if only part ships:** AR-01 (asylum rim) → AR-04 (velvet value) → AR-02 (plinth aspect/lip) → AR-06 (Mädchen repeat) → AR-05/AR-03 wording. AR-07 is optional.

**Ranked by visible payoff at the landmark camera (measured area × defect).**

| Rank | Fix | Pixels affected on screen | What the player sees change | Cost |
|---|---|---|---|---|
| 1 | AR-01 asylum rim array | 18–45 px × ≈660 px band on the city's best floor | striped "stack of sheets" edge → clean patinated bronze lip | 3 lines, one material array |
| 2 | AR-04 velvet self-light | wall bbox 97k px; cool drape 18.7k px (19.2 %) now mean 26.8 | black wall → read folds, threads and gold specks; median 29 → ≈40 | 2 values |
| 3 | AR-02 plinth clone + array | plinth ≈1052×315 px (≈39 % of canvas) | elongated frames/wreaths → square inlay; smeared 30 px lip → flat marble | ≈12 lines, one texture clone |
| 4 | AR-06 Mädchen repeat `[1,1]` | ≈184×62 px; seam not presently visible | latent 5–8× seam removed; symmetric lozenge centred | 1 value |
| 5 | AR-05 / AR-03 manifest wording | 0 px | nothing on screen; truthful docs / density maths | 3 lines of comment |

Not ranked: AR-07 (software-GL material parity, no visible effect on these captures) and the runner-up camera move (bigger pixel gain but outside the geometry/material/lighting/label menu).

## Evidence inspected

| Source | What was read | Method / notes |
|---|---|---|
| `docs/screenshots/texture-pass-{asylum,chancery,madchen,palace}-live.png` | 4 live captures, 1440×1260 RGB, mtime 07:39, untracked | PIL: WebGL canvas spans x 260–1419, y 484–1204 → **1160×721 px (836,360 px)**; HUD status bar overlays y 1205–1247. Crops under `/tmp/w19-art/` at 2×, 5×, 7×. |
| `docs/screenshots/{asylum-isle,chancery,madchen-yard}-live.png` | pre-W18 captures (1147×720, 1440×1260, 1440×1260) | confirm the surfaces were flat colours before; framing differs (old chancery canvas top y≈498 vs 484), so no pixel diff. No pre-W18 palace landmark capture exists. |
| `public/textures/{asylum_mindweb_mosaic,chancery_veil_velvet,madchen_drill_floor,palace_porphyry}.jpg` | 1024×1024 RGB each; 1,275,238 / 911,331 / 1,196,057 / 1,293,447 B = **4.68 MB** | PIL statistics (tables below); 2×2 contact sheet `/tmp/w19-art/textures_sheet.png`. |
| `src/components/world3d/worldTexturesWave18.ts:34-86, 105-140` | 4 specs, repeats, placement manifest | repeats: asylum `:43` [1,1], chancery `:55` [1.6,1], madchen `:67` [1.3,1], palace `:79` [2,1]; chancery `face` `:119` says **[5.0, 2.5]**. |
| `src/components/ImperiumWorld3DView.tsx` | loader `:1539-1573`; cameras `:415-451`; lights `:1455-1457`; geometry `:1714-1721, 2895-2897, 4163-4166, 5433`; W18 mounts `:6751-6808` | `texture.repeat` set once per spec at `:1558`; FOV 44 `:1440`; exposure 1.18 `:1413`; hemi 1.15 / sun 2.35 (`:1455-1457`). |
| `src/game/chanceryStory.ts:32-38`, `src/game/madchenYardStory.ts:39-44` | site footprints | `CHANCERY_SITE.width = 3.4`, depth 2.4; `MADCHEN_YARD_SITE = 2.0 × 1.5`. |
| `tests/e2e/texture-pass.mjs:27-37, 142` (146 lines) | 4 `-loaded` assertions, 4 1440×1260 captures | not run in this review. |
| `src/game/worldTexturePass.test.ts:54-55` | repeat pins are only `> 0 && <= 4` | a change to `[1,1]` needs no test edit. |

**Texture ledger (PIL, luma = 0.299R + 0.587G + 0.114B).**

| Sheet | mean luma | median | p5 | p95 | mean RGB | repeat |
|---|---|---|---|---|---|---|
| asylum_mindweb_mosaic | 60.0 | 48.9 | 10.6 | 160.9 | (54, 63, 62) | [1, 1] |
| chancery_veil_velvet | **17.9** | 12.9 | 1.0 | 53.8 | (18, 17, 21) | [1.6, 1] |
| madchen_drill_floor | 109.9 | 86.0 | 26.8 | 199.2 | (120, 107, 98) | [1.3, 1] |
| palace_porphyry | 66.2 | 56.0 | 24.3 | 143.9 | (85, 59, 54) | [2, 1] |

**Wrap-seam ledger — mean absolute Δluma across the wrap edge vs the interior adjacent-line Δ of the same sheet.**

| Sheet | L/R wrap Δ vs interior | T/B wrap Δ vs interior | tiles in use? | where the seam lands in the capture |
|---|---|---|---|---|
| asylum | 15.9 vs 12.3 (1.29×) | 43.3 vs 11.6 (3.7×) | no ([1,1]) | no seam in use |
| chancery | 12.7 vs 6.2 (**2.05×**) | 14.2 vs 7.8 (1.82×) | u only | x≈853 — behind the MARKUS VELLUS plate (y≈685–725) |
| madchen | 27.1 vs 5.3 (**5.1×**) | 48.9 vs 6.4 (**7.7×**) | u only | x≈886 — under the right pell / Vanguard boot |
| palace | 14.8 vs 11.5 (1.28×) | 16.9 vs 11.4 (1.48×) | u only | u seam at plinth centre x≈840 — under the central column/guards |

**Screen ledger — measured on the 1440×1260 PNGs (canvas 1160×721).**

| Surface | Measurement | Result |
|---|---|---|
| Asylum court | teal mask (`g>r+14, g≥b−8, g>55, b>45`), luma stats | **35,076 px = 4.19 %** of canvas; mean **105.6**, median 97.3, p5 60.1, p95 189.6; ground outside court (300,900) = 36.1 |
| Asylum rim | striated band from the 2× crop, `/tmp/w19-art/asylum_rim_2x.png` | x≈490–1150, **18–45 px tall**; at x=760 the band spans y≈1145–1200 |
| Chancery wall | wall bbox x 533–1045, y 600–790 (512×190 = 97,280 px) | cool-violet drape (`b≥r+2, b≥g+2`) = **19.2 %** of the bbox (18.7k px = 2.2 % of canvas); mean **26.8**, median **29.2**, p10 5.6, p90 46.8 |
| Chancery, pre-W18 | same bbox on `chancery-live.png` (+14 px shift, indicative only) | flat wall mean ≈33.5, median ≈38.5 → today's textured wall is **darker** than the fallback |
| Palatium plinth | porphyry top bbox in the capture | x≈300–1370, y≈875–1198 → **≈1052×315 px ≈ 39 % of canvas**; luma samples 38.9–59.1 (street beside it 45–61) |
| Palatium steps | pinhole projection of the top face, camera `:420`, FOV 44 `:1440`, aspect 1160/721 | top-front row **y≈1383**, bottom row 1445; top-back row y≈1179 is behind the plinth front edge (model 1176, measured ≈1198) → **0 visible pixels** |
| Mädchen slab | pale-pattern bbox in the capture | x 749–932, y≈948–1010 → **≈184×62 px = 1.36 % of canvas**; samples 91.9–113.8 luma vs 44.6 basalt plinth, 83.2 water |
| Mädchen scale | camera `:446-450`, d≈9.8 m, pitch 31.8° | screen ≈91 px/m × sin 31.8° foreshortening → 167×64 px expected vs 184×62 measured; source 724 px/m at repeat 1.3 → **~8× linear oversampling** |

## Findings

| ID | Sev | Evidence | Impact | Recommended fix |
|---|---|---|---|---|
| AR-01 | **P1** | Asylum: the mosaic sheet also maps the cylinder's side and bottom. `ImperiumWorld3DView.tsx:6753-6765` sets `asylumCourt.material = mosaicMat` on `CylinderGeometry(3.55, 3.85, 0.2, 22)` (`:2895-2897`). Side UVs span 0..1 over 22.3 m around and 0..1 over 0.2 m up → ≈46 px/m × 5,120 px/m = **111:1**. In `texture-pass-asylum-live.png` the rim is a striated band x≈490–1150, 18–45 px tall (2× crop `/tmp/w19-art/asylum_rim_2x.png`). | The strongest surface in the city still shows a "stack of sheets" edge all along its front rim — it reads as a bug, not inlay. | Material array: `const rim = createSurfaceMat(0x22343a, 0.88, 0.12); asylumCourt.material = [rim, mosaicMat, rim];`. three 0.174.0 CylinderGeometry group order is side 0, top cap 1, bottom cap 2 (`node_modules/three/src/geometries/CylinderGeometry.js:188,296`). The cap keeps the mosaic. |
| AR-02 | **P1** | Palatium: the plinth inherits the steps' repeat. `worldTexturesWave18.ts:79` `[2,1]` is applied to one shared texture at `ImperiumWorld3DView.tsx:6806-6807`; the plinth top is 7.6×6.2 m (`:1714`) → 269.5 px/m in x vs 165.2 px/m in z = **1.63:1** texels. Its side faces get the full sheet across 1.1 m (squashed lip band at the canvas bottom, x≈300–1370, y≈1172–1202 in `texture-pass-palace-live.png`). | The biggest W18 surface (plinth bbox ≈1052×315 px) shows elongated wreaths/frames and a smeared lip. | Give the plinth its own clone: `const plinthTex = texture.clone(); plinthTex.repeat.set(2, 1.63); plinthTex.needsUpdate = true; wave6Textures.push(plinthTex);`, build a `porphyryPlinthMat` with map/emissiveMap = `plinthTex`, then `acropolisPlinth.material = [marbleMat, marbleMat, porphyryPlinthMat, marbleMat, marbleMat, marbleMat]` (BoxGeometry order +x,−x,+y,−y,+z,−z → top index 2). Keep `palaceSteps.material = porphyryMat`. |
| AR-03 | **P1** | Palatium steps are 100 % out of the throne camera frame. Projection (FOV 44, aspect 1160/721, `:420` camera): steps top-front edge at y≈1383 (bottom 1445); canvas scene bottom is y=1204. Steps top-back edge y≈1179 lies behind the plinth front top edge y≈1176 (measured ≈1198). Captured porphyry exists only on the plinth. Manifest `:134` still presents steps as a landmark surface. | Half of the "palace porphyry" placement buys zero visible detail in the only shot that justifies it. | Not in this task: the camera / throne / Imperator reveal is AD-04/AD-05. Here only correct the manifest wording to "plinth visible; steps below the frame". Do not move the landmark camera or add a steps texture. |
| AR-04 | **P1** | Chancery velvet reads dark and only in part. Wall is actually 3.4×2.5 m (`chanceryStory.ts:32`; `BoxGeometry(CHANCERY_SITE.width, 2.5, 0.2)` `:4163-4166`); wall bbox x 533–1045, y 600–790. Cool-violet drape pixels (b≥r+2 and b≥g+2): **19.2 %** of the bbox (18.7k px = 2.2 % of canvas), mean luma **26.8**, median 29.2, p10 5.6, p90 46.8. Pre-W18 flat wall in the same box (shifted capture, indicative): mean ≈33.5, median ≈38.5. Emissive `0x3a2b5c` × 0.26 × map mean ≈0.006 linear ≈ **0.0002 linear** (`:6768-6780`) — it does nothing. | The most subtle sheet reads as a black wall; folds and gold specks show only in the upper-left lobe; the veil reads as absence. | Material only: `emissive: 0xd8ccff`, `emissiveIntensity: 2.0` (replaces `0x3a2b5c` / 0.26). Estimate: +≈0.010 linear on the mean texel → cool-drape mean ≈40, p90 ≈65–75, specks ≤190; tune ±25 % once. Alternative if too violet: `0xcfc0f2` @ 1.8. |
| AR-05 | P2 | Manifest face is wrong: `worldTexturesWave18.ts:119` says `[5.0, 2.5]`; the wall is 3.4×2.5 m (`:4163-4166`, `chanceryStory.ts:32`). | Any density computed from the manifest is 47 % too optimistic; the repeat seam is placed from this face. | Change to `face: [3.4, 2.5]`; note `[1.6,1]` ⇒ tile 2.125×2.5 m = 482×410 px/m (1.18:1). No repeat change: the u seam at 62.5 % of the wall = screen x≈853 hides behind the MARKUS VELLUS plate (y≈685–725). |
| AR-06 | P2 | Latent wrap seams and an off-centre tile (numbers in the wrap-seam ledger). With `madchenDrillFloor.repeat: [1.3, 1]` (`:67`) the only seam is at u=0.769 → x_local +0.495 m = screen x≈886 (under right pell/boot), and the sheet centre (u=0.5) maps to u_uv 0.385 → **21 cm left** of slab centre. | No seam is visible in today's four captures — repeats currently hide behind labels, figures and the central column. That is luck; the first camera move exposes the 5–8× Mädchen seam. | In the same edit: `repeat: [1.3, 1]` → `[1, 1]` for `madchenDrillFloor` (centres the symmetric lozenge, removes the wrap). No other repeat changes. Record the seam ratios in LEARNINGS so the next repeat bump is not blind. |
| AR-07 | P2 | Software-GL divergence: W18 mounts build `MeshStandardMaterial` unconditionally (`:6754, :6769, :6784, :6796`) while every older surface uses `createSurfaceMat` (Lambert when `isSoftwareGl`, `:1495`). | On the software renderer these are the only Standard surfaces in the quarter: cost plus a slightly different specular response. Invisible in these desktop captures. | Optional: pick `MeshLambertMaterial` when `isSoftwareGl` inside the same callbacks and drop roughness/metalness there. Do not block the task on it. |
| ST-01 | **strength** | **Asylum mindweb court** — teal mask 35,076 px = **4.19 %** of the canvas, mean 105.6, median 97.3, p5 60.1, p95 189.6; flat ground outside the court at (300,900) = 36.1. Screen density 76.9 px/m at the court centre (d≈11.6 m) vs 144 source px/m at repeat 1. | Eye-mandala opus sectile fills the 7.1 m cap and stays inside the teal / black-violet / brass palette; the gate and holo rings read cleanly over it. | Keep. Only remove the rim (AR-01). |
| ST-02 | **strength** | **Palatium porphyry on the plinth** — eagles, laurel wreaths and gilded frames legible at 2× (`/tmp/w19-art/palace_pattern_zoom.png`); samples 38.9–59.1 luma vs 45–61 for the street beside it; plinth bbox ≈1052×315 px. | Largest W18 surface and the one where "rich, dark, legible at distance" is achieved. | Keep the material; fix only its aspect/lip (AR-02). |
| ST-03 | **strength** | **Mädchen drill slab** — pattern legible at 5× (`/tmp/w19-art/madchen_slab_5x.png`): ivory/charcoal chevrons with crimson stripes, samples 91.9–113.8 luma vs 44.6 for the basalt plinth and 83.2 for the water. Slab 1.84×1.34 m at d≈9.8 m → 167×64 px expected, 184×62 measured. | Values are right and the inlay contrasts the stone; the sheet itself holds up. | Keep the sheet; only repeat `[1,1]` (AR-06). Read the framing limit in the runner-up. |
| ST-04 | **strength** | **Chancery material swap works** — folds, vertical threads and small gold specks are visible in the 7× crop of the upper-left lobe (`/tmp/w19-art/chancery_seam_zone.png`, specks at y≈630–646). Pre-W18 capture shows a flat `0x211e28` wall. | Proves the velvet sheet reads where it is not occluded; AR-04 is a brightness fix, not a sheet problem. | Keep; lift only the self-light. |
| ST-05 | **strength** | **Plumbing** — one `loadWorldTexture` path (`:1539-1573`), sRGB `:1554`, anisotropy 4 `:1555`, repeat `:1558`, `-loaded` / `-fallback` markers `:1561, :1567`, disposal list `:1559`; 4 attrs asserted in `tests/e2e/texture-pass.mjs:27-30`; fallback colours intact (`0x24212f`, `0x211e28`, `0xc6bca8`, `0x454154`). | A safer pattern than W6; all four sheets load and read somewhere at their landmark. | Reuse it; add per-surface repeats rather than new loaders. |

## Wave-2 task

**W2-TEXFIT-01 — "One sheet, one face": finish the W18 fit pass.** One commit, two source files, the existing capture re-run.

**Goal.** Stop stretching each 1024² sheet over faces and solids it was not sized for, and restore the value of the weakest mapping: (a) the mosaic goes only on the asylum cap, not its 0.2 m side; (b) the Palatium plinth gets square texels and flat marble sides while the steps keep the shared material; (c) the Chancery velvet gets a real self-light so folds and gold thread read; (d) the Mädchen repeat is centred to `[1,1]`. No new art, no camera, no labels.

**Files — `src/components/ImperiumWorld3DView.tsx`.**

`:6753-6765` (asylum, inside the `loadWorldTexture('asylumMindwebMosaic', …)` callback), replace `asylumCourt.material = mosaicMat;` with:

```ts
const rim = createSurfaceMat(0x22343a, 0.88, 0.12);
asylumCourt.material = [rim, mosaicMat, rim];   // three order: side, top cap, bottom cap
```

`:6768-6780` (chancery velvet) — change two values only:

```ts
emissive: new THREE.Color(0xd8ccff),   // was 0x3a2b5c
emissiveIntensity: 2.0,                // was 0.26
```

`:6795-6808` (palace porphyry) — keep `porphyryMat` for the steps, add a plinth clone + 6-material array:

```ts
const plinthTex = texture.clone();
plinthTex.repeat.set(2, 1.63);          // 7.6/2 : 6.2/1.63 → 269.5 px/m both axes
plinthTex.needsUpdate = true;
wave6Textures.push(plinthTex);
const porphyryPlinthMat = new THREE.MeshStandardMaterial({
  map: plinthTex, color: 0xffffff, roughness: 0.58, metalness: 0.18,
  emissive: new THREE.Color(0x2a0c10), emissiveMap: plinthTex, emissiveIntensity: 0.14,
});
porphyryPlinthMat.name = 'acropolis_plinth_imperial_porphyry';
palaceSteps.material = porphyryMat;
acropolisPlinth.material = [marbleMat, marbleMat, porphyryPlinthMat,
  marbleMat, marbleMat, marbleMat];     // BoxGeometry: +x, −x, +y(top), −y, +z, −z
```

`marbleMat` is already in scope at `:1495`; `wave6Textures` is the existing disposal list at `:1536/1559`.

**Files — `src/components/world3d/worldTexturesWave18.ts`.**

- `:67` — `madchenDrillFloor`: `repeat: [1.3, 1]` → `[1, 1]`.
- `:119` — chancery `face: [5.0, 2.5]` → `[3.4, 2.5]`.
- `:134` — wording only: "acropolisPlinth 7.6×6.2 (visible); palace-local steps z 3.4 are below the throne-camera frame".
- No change expected in `src/game/worldTexturePass.test.ts` (`:54-55` only bound the repeat to (0,4]); re-run it.

**Re-run.** `tests/e2e/texture-pass.mjs` regenerates the four `texture-pass-*-live.png` captures used below. No other capture is in scope.

**Acceptance.**
1. **Asylum:** the rim no longer carries mosaic stripes — 10×6 px patches along the rim (e.g. (700,1160), (900,1180), (1090,1150)) are within ±6 luma of 0x22343a's lit value; the teal mask stays ≥ 33,000 px (≥ 94 % of the current 35,076); a cap sample (7×7 at (900,1010)) stays ≈140.
2. **Palatium:** `acropolisPlinth` repeat is (2, 1.63) → 269.5 px/m both ways; on a 2× crop the wreath frame's long/short axis ratio is 1.0 ± 0.1; the front lip reads flat marble (0x454154) with no pattern; the new v-wrap (local z +0.70 → screen y≈1004) is confirmed not visible against the porphyry noise (sheet T/B step 16.9 vs 11.4 interior).
3. **Chancery:** same wall bbox (x 533–1045, y 600–790): cool-drape mean luma 26.8 → **38–48**, median 29.2 → **36–44**, p90 46.8 → **60–80**, no pixel above 200, title/name plates untouched. If the mean lands outside 38–48, scale `emissiveIntensity` once by the ratio and stop.
4. **Mädchen:** repeat `[1,1]`; the centre motif sits at the slab centre (u=0.5 → x_local 0, checked by orthographic top-down shot or UV arithmetic); the u=0.769 line at screen x≈886 is gone.
5. **Gates (not run in this review):** `npm run lint` clean; `npx tsx --test src/game/worldTexturePass.test.ts` passes; `texture-pass.mjs` → all four `data-*-texture-loaded="1"`, zero `data-*-texture-fallback`, four 1440×1260 PNGs regenerated.

**Out of scope.** New textures or re-prompting; the palace camera, throne and Imperator reveal (AD-04/AD-05); the Mädchen drillmaster rig (AD-06); label placement and plate sizes; any geometry rebuild; any CSS/full-screen grade, vignette or softening overlay; changes to the other W6 sheets.

**Runner-up — W2-MADCHEN-FRAME-01.** Change only `LANDMARK_CAMERAS.madchen` (`:446-450`) from pos `[7.9, 5.35, 20.2]` / target `[8.15, 1.75, 11.9]` to pos `[8.15, 3.6, 16.0]` / target `[8.15, 1.2, 11.9]` (d≈4.4 m). The slab goes from ≈184×62 px to ≈385×140 px — **≈4.8× the area, the single biggest drill-floor detail gain available** — but it is a camera change (not geometry/material/lighting/label), it loses the arena backdrop, and the pell/Vanguard silhouettes need a clipping check. If cameras are off-limits, the cheaper runner-up is shrinking the two Chancery name plates (MARKUS VELLUS, THE MARGIN), which together cover ≈15k px of the 97k wall bbox — smaller than AR-04's value gain and it touches label geometry.

## Confidence

- **Unverified.** No Chrome, E2E, build or test was run in this review (per brief); every number comes from the committed PNGs/JPEGs and source read on 2026-12-22. The four captures are assumed to be hardware-GL (the PNGs do not record the renderer).
- The camera projection is a pinhole model with vertical FOV 44 (`:1440`) and aspect 1160/721; it lands the plinth front top edge at y=1176 vs 1198 measured (≈22 px high, likely settle/animation). The steps-off-frame conclusion has an ≈180 px margin and survives the error.
- AR-04's target lumas are calculated from sRGB→linear and `emissive = colour × intensity × emissiveMap` (mean map linear ≈0.006), not rendered; expect ±10 luma and tune once.
- The new Palace v-wrap (local z +0.70, screen y≈1004) is predicted sub-visible from sheet statistics (T/B step 16.9 vs interior 11.4) but not rendered.
- AR-07 (software-GL Standard vs Lambert) is unmeasured; `/tmp/w19-art/` scratch crops are outside the repo.
- Not inspected: WebGL context limits/texture memory, mobile layout, the other five W6 sheets, or any second camera angle for these four landmarks.
- The "Pixels affected on screen" column is the area each surface occupies in the existing landmark captures, not the delta a fix will produce; the lumas in AR-04 and the seam in AR-02 are the only predictions, both computed above.
- Source read is from the working tree on 2026-12-22; line numbers refer to the current `ImperiumWorld3DView.tsx` (8534 lines) and `worldTexturesWave18.ts` as read, and other Wave-19 seats were editing neighbouring files concurrently.

*Only file written is this report (`docs/gamedev-team/wave-19/07-art-refiner.md`). No app, test, screenshot or git changes were made; scratch crops live under `/tmp/w19-art/`.*

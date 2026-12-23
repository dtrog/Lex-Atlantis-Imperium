# Wave 87 — Art Refiner Review

## Verdict

**Conditional pass (B+): the city is the richest it has been, and the single best next spend is one generated facade sheet for the eight skyline towers that frame every Imperium Overview.**

The default overview (`docs/screenshots/world-war-footing-live.png`, 1440×1260; 3D canvas 1157×705 = 815,685 px at x 262–1419, y 484–1189) opens on **80,558 near-black skyline pixels — 9.9 % of the 3D canvas — at mean luma 18.9, σ 4.2**, against only 1,296 bright window pixels (0.86 % of the six measured tower boxes). The eight four-sided shells total ≈1,348 m² of lateral wall, but the only detail is 48 lancet boxes (6.8 m² = 0.50 %) plus 8 banners (7.9 m² = 0.59 %), all placed on the origin-facing `+Z` face. From the overview camera, the blank side faces project almost as much as the detailed face (cos incidence 0.14–0.90), and for the two flank towers the blank face wins (0.89 vs 0.45; 0.90 vs 0.43).

**Answer in one line:** W2-SKYLINE-01 — one generated 768×1536 gothic-cyber-Roman facade sheet, applied through the existing `loadWorldTexture` marker pipeline to the shared `skylineMat` used by all 8 towers, turns the largest flat surface in the game into its next texture showpiece for one asset and three files, with no new mesh, light, pickable or draw call.

| Rank | Fix | Screen area on the 1157×705 canvas | Cost |
| :---: | :--- | :--- | :--- |
| 1 | **W2-SKYLINE-01** gothic facade sheet on all tower faces | 80,558 near-black px (9.9 %) | 1 sheet + 1 manifest + ~20 lines |
| 2 | terracotta roof-tile sheet on `roofTileMat` (runner-up) | 40,992 red px (5.0 %) | 1 sheet + 1 material |
| 3 | district-label scale / fade in overview | 6 plates over the city centre | touches the Wave-7 label gate → defer |

No P0/P1 defect was found this pass (P0 = crash/data loss · P1 = breaks the primary loop · P2 = real, recoverable visual gap). Everything below is P2 art ROI, and every proposed change is additive.

## Evidence inspected

- `CLAUDE.md`; `docs/gamedev-team/README.md`; `docs/gamedev-team/LEARNINGS.md` (tail); `docs/gamedev-team/REPORT_TEMPLATE.md`; `scripts/gamedev-wave.mjs` (gate: frozen headings, local links, 300-line warning).
- `docs/civic-art-direction.md`; `docs/blender-mcp.md`; `docs/atlantis-aether-eclipse.md`; `docs/artwork-gallery.md`; `scripts/blender/` listing; `ls docs/gamedev-team/wave-87` (empty before this file).
- `src/components/world3d/worldTextures.ts`; `worldTexturesWave18.ts` (143 lines, read in full); `heirWardrobe.ts`; `livingAtmosphere.ts`; `index.ts`.
- `src/components/ImperiumWorld3DView.tsx`: label sprite code 331–450; renderer / lights / `createSurfaceMat` 1625–1774; skyline + eclipse 2160–2287; Wave 18 texture mounts 7500–7620; dispose 8330–8360; world-canvas markup 8482–8610.
- `tests/e2e/city-story-truth.mjs` (all 228 lines; `STORY_SHOT` :25, `EXPECTED_PICKABLES = 44` :28, capture :149–154); `tests/e2e/` listing.
- Screenshots viewed with `read_image`: [world-war-footing-live.png](../../screenshots/world-war-footing-live.png) (1440×1260), civic-role-quarter-live.png (1440×1120), civic-quarter-world-live.png (1158×720), asylum-isle-live.png (1147×720), heir-wardrobe-live.png (1440×900), arena-theatre-clean-live.png (1440×900), chancery-veil-live.png (1440×900).
- 2× inspection crops in `/tmp`: `overview_grid.png`, `skyline_mask.png`, `overview_center_2x.png`, `overview_centerleft_2x.png`, `tower_left.png`, `quarter_plaza_2x.png`.
- Commands actually run: `git log --oneline -20`; `grep` line lookups; PIL/Python pixel statistics below. **Not run:** `npm test`, `npm run build`, lint, any E2E (Wave 87 rule).

**Measurement ledger** (PIL on the 1440×1260 capture, canvas bbox x 262–1419, y 484–1189).

| Quantity | Measured |
| :--- | :--- |
| 3D canvas | 1157×705 = **815,685 px** |
| six visible tower boxes (canvas-relative) | (30,100)-(200,340) · (220,80)-(325,260) · (360,0)-(445,180) · (655,0)-(755,200) · (770,95)-(860,255) · (935,30)-(1075,320) = **150,000 px** |
| near-black in those boxes (luma < 30, max−min < 20) | **80,558 px** = 53.7 % of boxes = **9.9 % of canvas**; mean luma **18.9**, σ **4.2** |
| bright window px (luma > 120) | **1,296 px** = 0.86 % of boxes |
| six-box mean / median luma | **31.7** / 21.1, σ 23.5 |
| whole-canvas mean luma | 43.6, σ 32.7 |
| red-roof mask (r > 70, r > 1.5 g, r > 1.5 b) | **40,992 px** = **5.0 %** of canvas; mean RGB (120, 60, 51), luma σ 16.9 |

**Geometry ledger** (source arithmetic, not screenshot).

- 8 towers at `ImperiumWorld3DView.tsx:2198-2206`; lateral wall Σ2(w+d)h = **1,348.1 m²**; the roof cones share the flat `roofTileMat` `0x7c3626` (`:1642`, `:2217-2223`).
- Lancets: `row < 3` × `col −1,1` = 6 per tower = **48** boxes, 0.22×0.64 m = 0.1408 m² each = **6.76 m²**; they sit only at z = d/2 + 0.03 (`:2230-2243`) → **0.50 %** of lateral wall. Banners add 8 × 0.47×2.1 = **7.9 m²** (`:2244-2249`). Feature coverage including banners is **1.09 %**.
- `skylineMat` `0x10121d` at `:2196` is one shared material for all 8 shells (`:2211-2216`) → one texture assignment covers 32 faces.
- `loadWorldTexture` seam: `:1684-1718` (sRGB, anisotropy ≤ cap, repeat, `data-*` loaded/fallback attrs, `wave6Textures` dispose list). Manifest shape: `worldTexturesWave18.ts:34-86`. Whole-material map precedent: `:7515-7590`.
- Overview camera `pos [2.5,26,36] → target [2.4,1.0,−4.2]` at `:439`.
- Label sprites: `createLabelSprite` `:331-433`; `sprite.scale.set(2.35, 0.62, 1)` at `:430`; `depthTest:false` `:427`; `renderOrder 10` `:431`; six district plates named in `isDistrictLabel` `:497-508`.
- How the six boxes were chosen: I drew the boxes around the six unobstructed near-black silhouettes in `/tmp/skyline_mask.png`. Eight towers exist in source; two are occluded in this capture, so 80,558 px is a **floor**, not a ceiling.

**Candidate screen ledger (same capture, same colour masks).**

| Candidate | Measurement | Call |
| :--- | :--- | :--- |
| Skyline tower shells, 6 boxes | 80,558 near-black px (9.9 % canvas) | AR87-01 — chosen |
| Terracotta roofs (`roofTileMat`) | 40,992 red px (5.0 % canvas), luma σ 16.9 | AR87-02 — runner-up |
| District label plates | six opaque 200 px-class plates cross the palace front / arena ring | AR87-03 — defer (label gate) |
| Civic Quarter forum floor | pale flat floor under brass arcs in `civic-quarter-world-live.png` (1158×720); not measured | worth a later pass, not this wave |
| Asylum court, palace porphyry, Mädchen floor | W18 sheets visibly cover their surfaces | strong — keep |

**Why a texture and not a light or more geometry.**

- Adding a point light per tower would add 8 lights and repeat the Wave 84 mid-rite headless-chamber wedge; window light comes from an emissive map instead.
- 4 faces × 6 window boxes × 8 towers = 192 extra boxes (~2,300 tris) plus that many outline candidates to buy what a 2D sheet does for 0 tris; BoxGeometry faces already have UVs.
- A new Blender skyline GLB would need a builder, audit, manifest and loader path for the same silhouette; the quarter GLB's 413 meshes show the cost of that route.
- Moving the overview camera is seat 06's call and would not fix the surface.
- The facade falls back to exactly today's flat `0x10121d` if the load fails — no regression path.

**Reuse, not new machinery.**

- `loadWorldTexture` at `:1684-1718` already sets sRGB, anisotropy cap, repeat, loaded/fallback attrs and a warning.
- `wave6Textures` is the existing dispose list (`:8336-8339`); the marker cleanup loops at `:8342-8349` show the attr removal the new manifest should join.
- Asylum (`:7515-7530`) and Chancery (`:7533-7545`) are the exact map + emissiveMap precedents for a single-material swap.
- The gate is already wired: `city-story-truth.mjs:25` writes the overview PNG and `:28` pins 44 pickables.
- The six district plates are pinned by `isDistrictLabel` `:497-508` — the task adds no seventh label.

**Risk controls.**

- Exposure: ACES night at 1.18 — keep emissive at 0.5 and fail acceptance above canvas mean luma 51.6.
- Seam: repeat is [1,1] per face and the sheet has edge buttresses, so no tiling dependence.
- Software GL: `createSurfaceMat` returns MeshLambertMaterial there (`:1634-1637`); it accepts `map`/`emissiveMap`, but verify the attribute test on both paths.
- Fallback: `data-skyline-facade-texture-fallback` + flat colour, by the existing loader contract.

## Findings

| ID | Sev | Evidence (`file:line` or measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| AR87-01 | P2 (headline) | `ImperiumWorld3DView.tsx:2196-2252`; 80,558 near-black px = 9.9 % of canvas, σ 4.2; 48 lancets = 0.50 % of 1,348 m² wall | Default Imperium Overview: six flat `0x10121d` boxes read as cut-outs against the excellent water; blank side faces out-project the detailed face for the two flank towers | **W2-SKYLINE-01**: generated facade sheet (map + emissive) on the shared `skylineMat`, all 4 faces / 8 towers, via `loadWorldTexture` |
| AR87-02 | P2 | `ImperiumWorld3DView.tsx:1642` `roofTileMat = createSurfaceMat(0x7c3626, 0.72, 0.1)`; 40,992 red px = 5.0 % canvas, luma σ 16.9 | Every civic roof and all 8 spire cones are flat red — the second-largest flat fill after the skyline; the Nocturne hip roofs are pure fill | Runner-up: 512² terracotta standing-seam sheet on `roofTileMat` via the same loader pattern; repeat ≈ [3,2] hipped roofs, [1,1] cones |
| AR87-03 | P2 | `ImperiumWorld3DView.tsx:430` scale 2.35×0.62; `:427` depthTest:false; `:431` renderOrder 10 | At overview the six opaque district plates hide the palace front and half the arena ring; "CHANCERY OF THE VEIL" is wider than the chancery roof it names | Defer: title-only or alpha 0.55 beyond ~28 m; keep the six pinned plates (Wave-7 gate) |
| S-01 | — | `worldTexturesWave18.ts:34-45`; asylum-isle-live.png | The Asylum court eye-mandala is the strongest single surface in the city — protect it | keep |
| S-02 | — | `heirWardrobe.ts:14-23`; heir-wardrobe-live.png | 8 heir palettes + procedurally built weapons give the cast identity at a glance | keep |
| S-03 | — | `ImperiumWorld3DView.tsx:2254-2287` | The fog-free eclipse (disc 3.1, rim 3.1–3.42, `0xff5c3c`) is the city's best single graphic mark | keep |
| S-04 | — | `ImperiumWorld3DView.tsx:1684-1718`, `:7500-7620` | Wave 18 loader: async, loaded/fallback attrs, dispose list, repeat maths — a new sheet slots in with no new mechanism | reuse for W2-SKYLINE-01 |
| S-05 | — | `ImperiumWorld3DView.tsx:2250` `addInkOutline(group)` | The ink outline on the skyline stays; the new map must not replace it | keep |

Severity: P0 crash/data loss · P1 breaks the primary loop · P2 real but recoverable. S rows are strengths (Sev "—").

**Already strong, do not regress:** the Wave 18 texture fits now read cleanly (the asylum mindweb court is the standout), the eight heir palettes and their procedural weapons carry identity, the fog-free eclipse rim is the strongest graphic mark in the scene, and the `loadWorldTexture` loaded/fallback marker contract is exactly the right seam for another sheet.

## Wave-2 task

### W2-SKYLINE-01 — one generated gothic facade sheet for all eight skyline towers

- **Goal:** Replace the unbroken `0x10121d` shell of the eight distant skyline towers with a gothic-cyber-Roman facade on all four faces, from ONE generated 768×1536 albedo sheet re-used as its own emissive map. Player-visible result: the default Imperium Overview stops showing six black cut-outs; no camera, HUD, pickable or entity changes.
- **Files:**
  - `public/textures/skyline_gothic_facade.jpg` — new, 768×1536, ≤ 900 KB, image-model output cropped in GIMP.
  - `src/components/world3d/worldTexturesWave87.ts` — new manifest, same shape as Wave18: key `skylineGothicFacade`; `url '/textures/skyline_gothic_facade.jpg'`; `attr 'data-skyline-facade-texture-loaded'`; `fallbackAttr 'data-skyline-facade-texture-fallback'`; `repeat [1,1]`; one-line `purpose`.
  - `src/components/ImperiumWorld3DView.tsx` — import near `:152`; extend the `loadWorldTexture` union/selection at `:1684-1691`; after the skyline block (`:2196-2252`) call `loadWorldTexture('skylineGothicFacade', (texture) => { skylineMat.map = texture; skylineMat.color.setHex(0xffffff); skylineMat.emissiveMap = texture; skylineMat.emissive.setHex(0xffffff); skylineMat.emissiveIntensity = 0.5; skylineMat.needsUpdate = true; });`. All 8 shells already share `skylineMat`, so this covers 32 faces; dispose is covered by `wave6Textures`.
  - `tests/e2e/city-story-truth.mjs` — 3 lines only: after the world mounts assert `[data-world-canvas]` has `data-skyline-facade-texture-loaded="1"` and not the fallback attr. Do not change `EXPECTED_PICKABLES` (44).
  - `src/game/skylineFacade.test.ts` — new, cheap unit test: manifest URL exists in `public/`, attr names match, repeat is `[1,1]`.
- **Asset brief (image-gen + GIMP):** 768×1536 flat orthographic front elevation; 3 vertical bays × 4 storeys; pointed gothic lancets with lead mullions, some lit `#FFCF78` amber and a few `#3EE8D2` cyan; ashlar courses and vertical brass ribs in `#10121d` / `#2a2936` / `#d4a44a`; edge buttresses at left and right so the 4 box seams read as masonry; no roof, no text, no perspective, no vignette; bottom 20 % mostly plain wall (it sits in fog). Optional second pass: threshold lit windows into a black-background `skyline_gothic_facade_emissive.jpg`; otherwise the same sheet at `emissiveIntensity 0.5` works because the stone is near-black.
- **Avoid:** text, logos, sky, the eclipse, or colours outside the palette; no new geometry, lights or pickables.
- **Acceptance (implementation wave; not run here).**
  1. `python3 -c "from PIL import Image; im=Image.open('public/textures/skyline_gothic_facade.jpg'); assert im.size==(768,1536); print(im.size)"` prints `(768, 1536)`; `stat -f%z public/textures/skyline_gothic_facade.jpg` ≤ 900000.
  2. `npm run lint` exits 0.
  3. `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/city-story-truth.mjs` passes (pickables still 44) and rewrites `docs/screenshots/world-war-footing-live.png`; `[data-world-canvas]` carries `data-skyline-facade-texture-loaded="1"` and no fallback.
  4. Pixel gate on that new PNG, same crop (262,484)–(1419,1189) and same six boxes: near-black (luma<30 and max−min<20) **≤ 40,000** (baseline 80,558); bright (luma>120) **≥ 4,000** (baseline 1,296); six-box mean luma **≥ 42** (baseline 31.7); whole-canvas mean luma **≤ 51.6** (43.6 + 8, so it does not blow out).
  5. `data-world-draw-calls` must not exceed the pre-change reading by more than 1 (one shared material, no new geometry).

```
python3 - <<'PY'
from PIL import Image
im = Image.open('docs/screenshots/world-war-footing-live.png').convert('RGB').crop((262,484,1419,1189))
boxes = [(30,100,200,340),(220,80,325,260),(360,0,445,180),(655,0,755,200),(770,95,860,255),(935,30,1075,320)]
nb = br = 0; ls = []
for box in boxes:
    for r,g,b in im.crop(box).getdata():
        l = 0.2126*r + 0.7152*g + 0.0722*b; ls.append(l)
        nb += l < 30 and max(r,g,b) - min(r,g,b) < 20
        br += l > 120
assert nb <= 40000 and br >= 4000 and sum(ls)/len(ls) >= 42
print('PASS', nb, br, round(sum(ls)/len(ls),1))
PY
```

- **Out of scope:** new tower geometry/GLB, any new light or point light (Wave 84 lockup lesson), tower positions or orientation, roof textures, label changes, new pickables/entities, changing `tests/e2e` capture geometry, editing the frozen `worldTextures.ts` manifest.
- **Runner-up:** `W2-ROOFTILE-01` — the same manifest + marker pattern with a 512² terracotta standing-seam sheet on `roofTileMat` (`:1642`; 40,992 red px = 5.0 % of canvas). It touches roofs in every landmark, not only the overview.

## Confidence

- **High** on every measured number: PIL statistics are reproducible on the checked-in PNG; geometry sums are from the cited source lines.
- **High** that the skyline is the largest flat candidate measured: 80,558 near-black px vs 40,992 roof red px.
- **Medium** that one generated sheet will look right on all four faces under BoxGeometry's default UVs (no per-face UV rotation; identical texture per face is acceptable at this distance) — untested.
- **Medium** on the acceptance thresholds: a brief-derived target, not a produced result.
- **Unverified:**
  - no `npm test`, `npm run build`, `npm run lint` or E2E was run (Wave 87 rule) — `city-story-truth.mjs` and the acceptance commands were read, not executed;
  - no asset was generated or composited; 768×1536 and ≤ 900 KB are a brief, not delivery;
  - software-WebGL appearance (`createSurfaceMat` → MeshLambertMaterial at `:1634-1637`) was not checked, though Lambert accepts `map`/`emissiveMap`;
  - `data-world-draw-calls` / `data-world-triangles` before and after were not measured (the change adds no geometry);
  - two of the eight towers are occluded in the capture and excluded from the 150,000-px box union;
  - the 40,992-px roof mask also catches crimson banners/carpets that match the same colour rule, so pure roof area is smaller than stated — the mask is a ranking signal, not a segmentation;
  - no Blender, GIMP or image-generation tool was invoked in this review.

Only file written is this report. No app/tests/git changes.

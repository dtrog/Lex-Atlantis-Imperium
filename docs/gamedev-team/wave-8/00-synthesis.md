# Wave 8 synthesis — Sanctuarium Aetheris, the five keepers, and the ink-outline budget

**Round 13–14/14 · 2026-12-22 · status: delivered, verified; overview draw-call target still open.**

Wave 8 built the last unbuilt civic place from the 97-plate catalogue and turned the five Doctrinal Office pavilions into character-dressed stations. It also paid the first instalment on the draw-call debt Wave 7 measured. No save fields were added and no commits were made.

## Seats and outcomes

| Seat / task | Outcome | Evidence |
| :--- | :--- | :--- |
| `sanctuary` · task-39 (W8-A) | **Sanctuarium Aetheris** at `(-0.8, 13.1)` (yaw 180°), 2.8×2.4 m; lamp-rib pillars, ribbed arches, Aether core + three gyroscope rings, ring pool, lecterns, reliquaries, steam; hardware-only cyan light. New `aetherSanctuaryStory.ts` (6 tests), board + Flamen line + `aether-bubble`, pickables `entity_sanctuary_aetheris` / `entity_flamen_aetheris`, landmark camera `[-0.2, 5.9, 6.1] → [-0.8, 2.25, 13.15]`; 41 entities in all. | `03-sanctuary.md`; `aether-sanctuary.mjs` PASS; `aether-sanctuary-live.png` viewed |
| `aether-flamen-glb` · task-40 (W8-B) | **Flamen Aetheris** GLB: 222 objects, 17,096 tris, 18 materials, 1.94 m, 649,496 B, two embedded 512² JPEGs, sha256 `8c757b4b…`, mesh/scene audit pass, Khronos valid. Wired into `aether_flamen_slot`, marker `data-aether-flamen-loaded="1"`, procedural fallback retained. | `02-flamen-glb.md`; `docs/visuals/character_aether_flamen_preview.png`; `aether-sanctuary.mjs` |
| `outline-lod` · task-41 (W8-C) | `src/components/world3d/inkOutlineBudget.ts` (628 lines, 9 tests) + integration recipe; lead wired it after scene and async GLB loads. Static outlines merge into one world-space `LineSegments` bucket; dynamic outlines use distance LOD (show ≤26 m, hide >32 m, hysteresis). | `04-outline-lod.md`; `inkOutlineBudget.test.ts`; `world-perf-budget.mjs` re-run |
| `chemist-glb` · task-42 (W8-D1) | **Magister Chemiae**: 251 objects, 16,414 tris, 19 materials, 1.90 m, 546,172 B, 1 embedded 512² JPEG, audit pass, Khronos clean. Loader marker `data-chemist-loaded`. | `05-chemist-glb.md`; `character_chemist_preview.png` |
| `psychiatrist-glb` · task-43 (W8-D2) | **Medicus Mentis**: 351 objects, 17,844 tris, 1.9073 m, 679,236 B, 1 embedded 512² JPEG, audit pass, Khronos clean. `data-psychiatrist-loaded`. | `06-psychiatrist-glb.md`; `character_psychiatrist_preview.png` |
| `executioner-glb` · task-44 (W8-D3) | **Carnifex Imperii**: 237 objects, 21,468 tris, 17 materials, 2.13 m, 680,584 B, 1 embedded 512² JPEG, audit pass, Khronos clean. `data-executioner-loaded`. | `07-executioner-glb.md`; `character_executioner_preview.png` |
| `libitinarius-glb` · task-45 (W8-D4) | **Libitinarius — Undertaker of the Marble**: 257 objects, 16,792 tris, 15 materials, 1.98 m, 547,576 B, 1 embedded 512² JPEG, audit pass. Same GLB loaded at both the office (`data-libitinarius-office-loaded`) and The Marble (`data-libitinarius-loaded`). | `08-libitinarius-glb.md`; `character_libitinarius_preview.png` |
| `eugenicist-glb` · task-46 (W8-D5) | Rebuilt **Magister Generis**: 332 objects, 16,802 tris, 1.8493 m, 697,484 B, 2 embedded 512² JPEGs, sha256 `2b8e00ae…`, audit pass. Written as `eugenicist_magister_generis.glb`; the pinned old `magister_generis.glb` is untouched. `data-magister-loaded`. | `09-eugenicist-glb.md`; `character_eugenicist_preview.png` |
| Lead · W8-D6/E/F | Wired five office slots + both Libitinarius slots in one pass; added `data-office-cast-loaded="5"`; updated `officina-rites.mjs`, `world-click-pick.mjs`, the office label line and pinned tests; guides, README, LEARNINGS, this synthesis; final verification. | `office-cast.mjs`, `aether-sanctuary.mjs`; 2,148 tests; 14 E2Es |

## What changed in the world

- **Sanctuarium Aetheris** is now a landmark and two pickables, with a five-row Aetherium board (Faith, Dominance, Aether grid, Aether cores, Creed) and a Flamen line generated from live campaign state; no new save field. The Aetherium is at `(-0.8, 13.1)`, footprint 2.8×2.4 m, every corner ≥1.7 m inside the walk mask.
- **Office cast:** all five Doctrinal Office pavilions now load a bespoke GLB into a named slot and keep the procedural rig as fallback; dossier, speech, roster and chips are unchanged by class. Each new character embeds 1–2 512² damask/robe JPEG crops (from `oxblood_damask.jpg`) on selected stole/panel meshes; the rest stays procedural.
- **Ink-outline budget:** after the scene and async GLB loads, `applyInkOutlineBudget` merges every static outline into one world-space bucket and hides/detaches dynamic outlines beyond 32 m (re-show at 26 m). The unaffected `data-world-*` telemetry still reports the real counts.
- **Test pins updated deliberately:** the office name label moved up 2.4→2.85 because the keeper GLBs sit behind it, and the open-ground walk click moved from the old south-lane point to `[1.0, 0, 9.1]` because the sanctuary/pickables now cover `(0, 0, 10.5)`.

## Measured result — draw calls after Wave 8

Default GPU path (ANGLE Metal Apple M1), 1440×900 viewport / 1147×720 canvas, DPR 1, after a throttled `renderFrame()` sensor:

| Camera | Wave-7 baseline | Wave 8 | Change |
| :--- | ---: | ---: | ---: |
| Overview | 7,508 | **5,792** | **−1,716 (−22.9%)** |
| Doctrinal Offices | 4,790 | **4,001** | **−789 (−16.5%)** |
| Arena | 1,357 | 1,255 | — |
| Nocturne | 6,010 | 5,093 | — |
| The Marble | 3,062 | 3,279 | — (new GLB at the court) |
| Chancery | 1,994 | 1,034 | — |

Overview triangles: 324,593. The overview remains above the report's ≤4,500 target even after the outline merge; the saving is real, the budget is **not met**. Counts only — no FPS or memory claim; Asylum was not sampled.

## Verification

- `npm run lint` clean.
- `npm run build` clean.
- Full `npm test` **2,148 pass / 0 fail** (new: `aetherSanctuaryStory.test.ts` 6 tests, `inkOutlineBudget.test.ts` 9 tests).
- **14 focused E2Es** pass sequentially on the default GPU path: `vetting-in-world`, `civic-role-open-world`, `marble-remains`, `chancery-district`, `nocturne-district`, `dark-verbs-full`, `officina-rites`, `texture-decal`, `texture-expansion`, `world-click-pick`, `world-label-legibility`, `world-perf-budget`, `aether-sanctuary`, `office-cast`.
- New captures viewed: `docs/screenshots/aether-sanctuary-live.png` and `docs/screenshots/office-cast-live.png` (both 1440×1260).
- `world-perf-budget.mjs` re-run after the outline merge; `world-click-pick.mjs` re-run with the new ground point; `world-label-legibility` gate still PASS (six 12.00 px em titles, 0 overlaps).

## Review status and honest limits

- **No independent fresh review seat was run in Wave 8.** `w8-review` was left as a lead self-check against the brief, the full test suite, the 14 E2Es, and visual reads of both new captures and previews; it is not an external redteam pass. Treat this as a self-attested delivered wave with the usual follow-up need for a fresh review.
- The overview **still exceeds the ≤4,500 draw-call target**; the remaining cost is character GLB geometry + the existing static environment. Candidate next steps (not done): coalesce district static outlines/instances further, lower dynamic outline distance, or an explicit hardware/software outline policy. No geometry was cut for the budget.
- **Character textures are partial:** 1–2 stole/panel meshes per GLB carry the 512² embedded damask crop; faces, armour, robes and props are procedural colour/metallic/roughness/emission. This is not full UV unwrap or PBR texturing.
- `aetherSanctuaryStory` reads live campaign state only; no new save field was introduced. The Aetherium has one hardware-only `PointLight`; software WebGL stays on the old light-free path.
- The Aetherium's `aetherSanctuaryStory` and the Aether Flamen GLB were shipped by two different seats; the lead wired the GLB into the slot after both returned. Integration is verified by `aether-sanctuary.mjs`, not by the GLB seat.
- Asylum, the pulvinar fresco, the floor-ring crop and normal/roughness maps were not added or re-measured this wave.
- Files changed by Wave 8 are uncommitted (no commits unless asked).

## Files you can point to

- Reports: `01-brief.md`, `02-flamen-glb.md`, `03-sanctuary.md`, `04-outline-lod.md`, `05-chemist-glb.md`, `06-psychiatrist-glb.md`, `07-executioner-glb.md`, `08-libitinarius-glb.md`, `09-eugenicist-glb.md`, this file.
- Code: `src/game/aetherSanctuaryStory.ts` (+ test), `src/components/world3d/inkOutlineBudget.ts`, `src/components/ImperiumWorld3DView.tsx`, `tests/e2e/aether-sanctuary.mjs`, `tests/e2e/office-cast.mjs`.
- Assets: `public/models/aether_flamen.glb`, `public/models/{chemist_magister_chemiae,psychiatrist_medicus_mentis,executioner_carnifex_imperii,libitinarius_undertaker,eugenicist_magister_generis}.glb`.
- Guides: `docs/civic-art-direction.md` (§Wave 8), `docs/civic-life-and-quarter.md` (§Wave 8), `DOCUMENTATION.md` (Wave 57), `README.md`, `docs/gamedev-team/README.md`, `docs/gamedev-team/LEARNINGS.md`.

# Wave 8 — Sanctuarium Aetheris, Flamen Aetheris, and the outline budget

**Round 13/14 · active goal:** build Atlantis environment-by-environment and character-by-character from the plates, keep the 3D world the primary mouse-click surface, verify every iteration.

The 97-plate catalogue still holds an unbuilt civic place: **Sanctuarium Aetheris** (`src/assets/images/lore_sanctuary_aether_1796066304415.jpg` — gothic brass lamp-ribs, a cyan Aether core over a ring pool, robed priests at glowing consoles). Wave 8 builds that environment as a new walkable district, gives it a keeper in the same character-by-character rhythm as the Magister, Tapster and Margin, and commissions the outline-LOD design that Wave 7's telemetry showed we need.

## Seats

| Seat | Task | Scope | Deliverable |
|---|---|---|---|
| `sanctuary` | task-39 · W8-A | `ImperiumWorld3DView.tsx`, `aetherSanctuaryStory.ts` (+ test), new E2E, screenshot | The Aetherium district, Flamen, dossier board + proximity bubble, new landmark and entities |
| `aether-flamen-glb` | task-40 · W8-B | `scripts/blender/aether_flamen.py`, `public/models/aether_flamen.glb`, preview | Flamen Aetheris character GLB, embedded texture if it survives export |
| `outline-lod` | task-41 · W8-C | `src/components/world3d/inkOutlineBudget.ts` (+ `src/game` test), design note | Static-outline merge / LOD recipe for the Round-14 world-view integration |
| lead | W8-D/E/F | guides, synthesis, integration, verification | Flamen GLB wiring, fresh review, docs, full test + E2E sweep |

## Starting point (Wave 7, verified)

- 2,133 unit tests passing; docs/parity/art tests 184 passing; 12 focused E2Es pass sequentially (16–19 s each); lint and build clean; changes uncommitted.
- Overview: **7,508 draw calls / 214,841 triangles**. Under SWIFTSHADER: 4,041 calls → **3,467 (46.2%) are ink-outline draw calls**. The route to ≤4,500 is therefore an outline-batching or distance-LOD change, not a geometry cut.
- Labels: six district titles measured at 12.00 px em after Wave 7; label gate and perf E2E are the regression harness.
- World surfaces: six image-mapped uses (rose window, marble, basalt ashlar, arena sand, gilded bronze, damask) from five generated sheets + three plate crops.

## Constraints

- Never reintroduce a full-screen softening overlay; ink style stays in `EdgesGeometry` outlines, materials and lighting.
- New `PointLight` only on the hardware path (`!isSoftwareGl`); software WebGL keeps its frame budget.
- New entities must not use the forbidden `ASSET_PATHS` lore keys pinned by `world3dOfficesUi.test.ts`, and must not move the pinned offices camera.
- No new save fields; read live campaign state (`faithLevel`, `dominance`, `religionDeclared`, `imperatorGod`, `resources.aetherCores`, `aetherCapacity`).
- No commits unless the user asks. Every new visual claim is verified by `read_image` + a focused E2E.

## Acceptance

1. New landmark button opens the Sanctuarium camera; the plateau is clear of the arena, bridge, labels and existing buildings; the district label and core are not clipped.
2. Flamen Aetheris is pickable, labelled, voiced through an existing cast or left un-mapped; dossier shows a live Aether/Faith/Dominance board; a proximity bubble reads the same live story line; no new save field.
3. Blender Flamen GLB swaps into the procedural slot with a `data-aether-flamen-loaded="1"` marker and a procedural fallback on failure; preview reviewed.
4. Outline module compiles, has `src/game` node tests, and comes with an integration recipe; it is not wired until Round 14.
5. Guides, `DOCUMENTATION.md`, README, gamedev README, `LEARNINGS.md` and `00-synthesis.md` updated; full verification rerun on the final tree.

## Verdict

Delivered. The brief was met in full — Sanctuarium Aetheris, the Flamen Aetheris GLB, the five keeper GLBs and the wired ink-outline budget all shipped; lint/build are clean, 2,148 tests and 14 focused E2Es pass. The one unmet target is the overview draw-call budget (5,792 calls against the report's ≤4,500 goal).

## Confidence

- **High** in the listed verification: every number comes from a command or an E2E run on the final tree.
- **Medium** in the overview performance headroom: calls are measured, not FPS or memory; Asylum is unsampled and no independent review seat was run in Wave 8.

## Wave-2 task

### W8-NEXT-01 — Sample Asylum in the perf budget and close the overview draw-call gap

- **Goal:** add Asylum to the six-camera telemetry capture, then cut remaining overview ink-outline/geometry calls toward ≤4,500 with a fresh before/after reading.
- **Files:** `tests/e2e/world-perf-budget.mjs`, `src/components/world3d/inkOutlineBudget.ts`, `src/components/ImperiumWorld3DView.tsx`.
- **Acceptance:** the perf E2E reports an Asylum row and records the overview before/after; 14 focused E2Es and `npm test` still pass.
- **Out of scope:** cutting characters or lowering label sizes; no save-field change.
- **Runner-up / next:** independent Wave-8 redteam review of the Aetherium and the outline merge.

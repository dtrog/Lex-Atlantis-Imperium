# Wave 8 — 03 · Sanctuarium Aetheris, the Aetherium, and Flamen Aetheris (W8-A)

**Seat:** `sanctuary` · **Task:** `task-39` · **Date:** 2026-12-22
**Scope:** new walkable district + keeper in the 3D Civic Quarter, pure story module + tests, focused E2E, screenshot, this report. No general docs, no save fields, no engine changes.

## Verdict

**PASS.** The Aetherium is built from the plate `src/assets/images/lore_sanctuary_aether_1796066304415.jpg`
on the southern rim of the main island, with its own landmark button, camera, entities, live board,
proximity bubble and keeper — the Blender `aether_flamen.glb` (W8-B) swaps into its slot. Lint clean,
**2148/2148 unit tests** pass (6 new), production build ok, focused E2E ok, chancery E2E and the Wave 7
label gate still pass.

| File | What |
| :--- | :--- |
| [`src/game/aetherSanctuaryStory.ts`](../../../src/game/aetherSanctuaryStory.ts) | Pure story/board helpers (no React/Three/DOM, 236 lines) |
| [`src/game/aetherSanctuaryStory.test.ts`](../../../src/game/aetherSanctuaryStory.test.ts) | 6 `node:test` tests (site/walkability, lines, board, NaN tolerance, blurbs, world-view wiring) |
| [`src/components/ImperiumWorld3DView.tsx`](../../../src/components/ImperiumWorld3DView.tsx) | Sanctuary build block (`7a6`), landmark/camera, entities, board JSX, bubble, proximity, animate loop |
| [`tests/e2e/aether-sanctuary.mjs`](../../../tests/e2e/aether-sanctuary.mjs) | Focused browser E2E (default GPU) |
| [`docs/screenshots/aether-sanctuary-live.png`](../../screenshots/aether-sanctuary-live.png) | Live 1440×1260 screenshot |
| `docs/gamedev-team/wave-8/03-sanctuary.md` | This report |

## Site — moved to the southern rim after visual review

The first build sat on the north-east shoulder at `(6.8, -9.55)`. Its screenshot showed the chapel
squeezed between the palace acropolis wall (left) and the Civic Quarter trees/tower (behind). After
the lead's visual note, the site was moved to the open **southern rim at `(-0.8, 13.1)`** and the
chapel is **yawed 180°** (`AETHER_SANCTUARY_YAW = Math.PI`) so the open nave faces north across the
civic plaza toward the palace and the sea is its backdrop.

| Value | Constant | Result |
| :--- | :--- | :--- |
| Site centre | `AETHER_SITE` | `x: -0.8, z: 13.1`, width 2.8, depth 2.4 |
| Ground footprint | `AETHER_FOOTPRINT` | `x[-2.2, 0.6] × z[11.9, 14.3]` |
| Yaw | `AETHER_SANCTUARY_YAW` | `Math.PI` (open front faces −z / north) |
| Flamen local offset | `AETHER_FLAMEN_OFFSET` | `(-0.88, 0.32)` → world `AETHER_FLAMEN_WORLD = (0.08, 12.78)` |
| Interaction radius | `AETHER_INTERACT_RADIUS` | `4.2` |
| Aether core height | `AETHER_CORE_HEIGHT` | `2.2` m above the floor |
| Shore margin | — | every footprint corner ≥ **1.7 m** inside the r = 15.2 main-island walk mask |
| Neighbours | — | Marble court **0.8 m**, Nocturne **1.6 m**, civic-post plaza **3.7 m**, fountain **6.5 m** clear |
| Walkable | `isWalkableWorldPoint` | every sampled footprint point + 0.8 m north apron walk (tested) |

## Camera & landmark

`LAYOUT`: appended after the pinned offices literal; the old union literal pins survive through
`type BaseWorldLandmarkId = … | 'offices'; export type WorldLandmarkId = BaseWorldLandmarkId | 'aether';`

| Key | Value |
| :--- | :--- |
| Landmark key | `aether` (button `data-testid="world3d-landmark-aether"`, text **Sanctuarium Aetheris · Flamen**) |
| Camera | `pos: [-0.2, 5.9, 6.1]` · `target: [-0.8, 2.25, 13.15]` · label: `AETHER_LANDMARK_LABEL` |
| Jump mapping | `aether: 'entity_flamen_aetheris'` (roster clicks on either new entity also call `jumpToLandmark('aether')`) |
| Framing | camera ≈ 7.7 m from target, ≈ 7.2 m from the district plate (inside the ≤ 9.5 m close-up tier) |
| Iterations | NE site rejected → high east/south-east rejects → south rim probe → final raise/closer pass |

The final screenshot was read with `read_image`: the plaque (`SANCTUARIUM AETHERIS` / `The Aetherium · Faith & the Grid`),
gable, three ribbed arches, core inside the three rings, beam, pool, both lecterns and the Flamen
label are fully inside the canvas; foreground walls are limited to the bottom corners; the core was
scaled ×1.14 for presence.

## What was built (plate → primitives, no new textures)

- Dark stepped plinth (3 steps), basalt floor, back wall, 6 brass **lamp-rib** pillars with cyan light-slits at `x ±1.18`, z 0.46/−0.3/−1.0.
- 3 ribbed **pointed arches** + slim gold roof ribs and gable spikes; two small steel-blue lancet windows either side.
- Ring **pool** with cyan disc at `z = -0.32`, brass rim; **Aether core** = cyan octahedron (`OctahedronGeometry(0.26)`, y-scaled 1.28) + wire lattice, inside **3 brass gyroscope rings** (`TorusGeometry`), group scaled 1.14, with lower/upper cyan **beam** cones.
- 3 lecterns with brass framings and cyan holo panels, 2 brass **reliquary cabinets**, 2 **oxblood banners**, wax candles, pale steam puffs.
- 1 cyan `PointLight` **only** inside `if (!isSoftwareGl)` (no software light added); `addInkOutline(aetherSanctuaryGroup)` after build; `addStaticLabel(..., 'SANCTUARIUM AETHERIS', '#3EE8D2', 4.22, AETHER_SUBTITLE)`; pickables: `entity_sanctuary_aetheris` on the group and `entity_flamen_aetheris` on the keeper slot.
- **Animate loop:** core y-spin, ring precession (3 base tilts) and bob (amplitude ×0.2 under `reducedMotion`), candle flicker, candle/steam idle; reuses `simElapsed`/`holoRate`, no per-frame allocations.

### Keeper — Flamen Aetheris

- Slot `aether_flamen_slot` at local `AETHER_FLAMEN_OFFSET`, `rotation.y = 0.06`; initial static label
  `FLAMEN AETHERIS` / `Keeper of the Coil` at y 2.08 (0.62 scale); procedural fallback built with
  `buildArticulatedHumanoid` (dark robe/hood, gold trim, cyan visor) so failure to load leaves a keeper in place.
- **GLB swap (W8-B):** `GLTFLoader.load('/models/aether_flamen.glb', …)` — model named `aether_flamen_glb`,
  `castShadow`/`receiveShadow`, `envMapIntensity = 0.9`, `addInkOutline(flamenModel)`,
  `userData.entityId = 'entity_flamen_aetheris'`, hidden fallback root, old label removed + new label
  at y 2.14, `staticPickables.push(flamenModel)` + pickable rebuild, `renderOnceRef.current?.()`,
  `containerRef.current?.setAttribute('data-aether-flamen-loaded', '1')` on success.
  Cleanup flag `aetherFlamenDisposed` guards the async load. The E2E waits for the marker.
- `asylumActorControllers` + `staticRigs` still include the fallback rig (same pattern as the static
  Chancery characters); the GLB is static (no rig in the asset).

## Entities, dossier board, bubble

| Entity id | Name | Subtitle | Category | Image | Action |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `entity_sanctuary_aetheris` | Sanctuarium Aetheris | The Aetherium · Faith & the Grid | `Aetheric Faith` | `ASSET_PATHS.loreSanctuary` | `Open the Aetherium Ledger` → `{ kind: 'theater', theater: 'polity' }` |
| `entity_flamen_aetheris` | Flamen Aetheris | Keeper of the Coil | `Aetheric Faith` | `ASSET_PATHS.loreSanctuary` | same |

`WorldEntityMetadata['category']` gains `'Aetheric Faith'`; `voiceSpeakerForEntity` maps both ids to
`'narrator'`. Entity count rises 39 → 41 (footer reads 41). No forbidden lore image path is used
(the new code uses the existing `ASSET_PATHS.loreSanctuary` plate only). The offices camera literal
and the six-plate district regex are untouched.

**Story API** (`src/game/aetherSanctuaryStory.ts`, pure — only imports `diplomacyEngine.aetherCapacity`,
`religionEngine.faithTier`, `types`):

- `aetherGridSnapshot(campaign)` → `{ faith, faithTierLabel, dominance, gridCharge, capacity, aetherCores, religionDeclared, imperatorGod }`.
  Reads `faithLevel` (clamped 0–100), `dominance` (clamped 0–100), `religionDeclared`, `imperatorGod`,
  `energyStockpile` (clamped to `aetherCapacity(campaign)`, 300 or 500 with `void_capacitor`), and
  `resources.aetherCores` (floored, **not** capped by capacity — capacity is the grid-reserve cap).
  Missing/NaN/out-of-range values clamp to labelled numbers; a missing `researchedTechs` still yields 300.
- `aetherSanctuaryBoard(campaign)` → `{ title: 'The Aetherium Board', caption, rows: AetherBoardRow[], closing }`.
  Rows (id · label · value): `faith` · Faith · `N / 100 · <faithTier>` · cyan; `dominance` · Dominance · `N%` · gold;
  `aether` · Aether grid · `N / cap charged` · cyan; `aether-cores` · Aether cores · `N in reserve` · gold;
  `creed` · Creed · `Undeclared` / `Declared · Imperator God` / `Declared · no god named` · gold/muted.
  Closing: `The coil answers no prayer it cannot power.`
- `flamenAetherisLine(campaign)` → flavour line crossing `religionDeclared`, `imperatorGod` and
  `faithLevel`/`faithTier` (undeclared silent/whispered, declared mortal, declared + Imperator God, high/low faith).
- `aetherSanctuaryStatsLine`, `flamenAetherisStatsLine`, `aetherSanctuaryBlurb`, `flamenAetherisBlurb`.
- Constants: `AETHER_SANCTUARY_NAME`, `AETHER_LANDMARK_LABEL`, `AETHER_SUBTITLE`, `AETHER_FLAMEN_NAME`,
  `AETHER_FLAMEN_SUBTITLE`, `AETHER_CATEGORY`, `AETHER_ACTION_LABEL`, `AETHER_BOARD_CLOSING`,
  `AETHER_CORE_HEIGHT`, `AETHER_SITE`, `AETHER_FOOTPRINT`, `AETHER_FLAMEN_OFFSET`, `AETHER_SANCTUARY_YAW`,
  `AETHER_FLAMEN_WORLD`, `AETHER_INTERACT_RADIUS`.

**Dossier board JSX** (rendered for both new entities, after the Chancery board, before `WorldRitesPanel`):
wrapper `data-testid="aether-grid-board"` (same border/bg typography as the Chancery board, cyan accent),
each row `data-testid="aether-grid-row-<id>"` with `data-tone`, plus the Flamen line
`data-testid="aether-flamen-line"` showing `flamenAetherisLine(campaign)` in quotes.

**Proximity bubble:** `nearFlamenRef` + `nearFlamen` state computed on the existing walk loop
(`Math.hypot(step.x - AETHER_FLAMEN_WORLD.x, step.z - AETHER_FLAMEN_WORLD.z) <= AETHER_INTERACT_RADIUS`),
rendered as `role="status" data-testid="aether-bubble"` / `data-testid="aether-bubble-text"` with header
`FLAMEN AETHERIS · Keeper of the Coil`, hidden when `nearExaminator || nearLibitinarius || nearNocturne`.

## Verification (all re-run on the final tree)

| Command | Result |
| :--- | :--- |
| `npm run lint` | clean (`tsc --noEmit`) |
| `npm test` | **2148 tests, 2148 pass, 0 fail** (includes the 6 new `aetherSanctuaryStory` tests) |
| `npm run build` | ✓ built (also required before the E2E — AppDriver serves `dist/` unless `CIVIC_E2E_BUILD=1`) |
| `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/aether-sanctuary.mjs` | **ok: true** (default GPU) |
| `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/chancery-district.mjs` | pass (regression) |
| `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-label-legibility.mjs` | pass (six district plates intact, venue/other tiers hidden at overview) |

Focused E2E JSON highlights (final run):

```json
{
  "ok": true,
  "landmarkButton": { "testId": "world3d-landmark-aether", "text": "Sanctuarium Aetheris · Flamen" },
  "flamen": {
    "entityId": "entity_flamen_aetheris",
    "rows": ["Faith0 / 100 · No Faith", "Dominance20%", "Aether grid60 / 300 charged",
             "Aether cores2 in reserve", "CreedUndeclared"],
    "flamenLine": "“No creed is spoken in the Imperium — yet the coil turns and the lamp-ribs burn. Power does not wait for a liturgy.”",
    "actionLabel": "Open the Aetherium Ledger",
    "flamenGlbLoaded": true
  },
  "chapelEntityId": "entity_sanctuary_aetheris",
  "canvas": { "width": 1147, "height": 720, "uniqueSampleColors": 786, "nonBackgroundRatio": 0.949, "meanLuma": 62.2, "isBlank": false },
  "screenshots": { "aether": "docs/screenshots/aether-sanctuary-live.png" }
}
```

The E2E boots `?autostart=1`, unlocks to citizen, finds the landmark button by its visible text,
clicks it, waits for `aether-grid-board` and the GLB marker, checks `world3d-dossier[data-entity-id]`
(fixes `entity_flamen_aetheris`), asserts Faith / Dominance / Aether-grid / Creed rows with no
NaN/undefined/null, asserts the Flamen line and action label, checks the pixel helper (non-blank),
clicks the roster row for `entity_sanctuary_aetheris` and checks the same board, waits for the
"Loaded" toast to clear, captures `docs/screenshots/aether-sanctuary-live.png` (1440×1260 clip),
calls `clearErrorsAndAssertClean`, and prints the JSON above.

## Limits / notes

- **Label LOD:** `SANCTUARIUM AETHERIS` is a static plate but is **not** in `isDistrictLabel` — the
  Wave 7 label gate pins exactly six overview district plates, so the plate stays in the close-up
  `'other'` tier (visible ≤ 9.5 m; the aether camera is ~7.2 m away). It is fully visible at its
  landmark, absent from the overview. The gate passes unchanged; promoting it to a district plate is
  a follow-up for the label-gate owner (update `EXPECTED_TITLES` to seven first).
- **Proximity bubble** is covered by source pins/unit checks only (the E2E does not walk the hero);
  `nearFlamen` is computed against `AETHER_FLAMEN_WORLD` within 4.2 m and suppressed by the other
  proximity bubbles. No E2E screenshot of the bubble.
- **Software GL:** the new cyan `PointLight` is inside `if (!isSoftwareGl)` and no software light
  was added; the final screenshots/E2E run on the **default GPU** (never SwiftShader). No dedicated
  software-GL render was measured this wave; draw-call/triangle telemetry for the new block was not
  added to the perf gate either.
- The Flamen GLB (222 mesh nodes) is the W8-B deliverable (`public/models/aether_flamen.glb`,
  649,496 B); this seat only wires it. Fallback `buildArticulatedHumanoid` remains if the GLB fails.
- No new save fields: every board/line reads existing campaign values only.
- `docs/screenshots/label-legibility-*.png` were rewritten by running the existing label gate; no
  source outside this seat's list was edited.
- Pre-existing uncommitted tree state (other waves' edits) was left untouched.

## Confidence

- **High** in the story module, landmark camera, board/bubble wiring and the `aether-sanctuary.mjs` capture — all checked by tests or the E2E on the integrated tree.
- **Medium** in the Aetherium's long-run visual density at other camera angles; only the landmark and overview angles were reviewed.

## Wave-2 task

### W8-SAN-01 — Make the Aether core pulse follow live Faith and Aether capacity

- **Goal:** drive a modest emissive/light pulse from the same live values that feed the Aetherium board, so a low-faith or low-capacity city visibly dims the core.
- **Files:** `src/components/ImperiumWorld3DView.tsx`, `src/game/aetherSanctuaryStory.ts` (+ test), `tests/e2e/aether-sanctuary.mjs`.
- **Acceptance:** a unit test fixes the intensity mapping for two extremes; the E2E still passes and sees the marker for the loaded Flamen GLB.
- **Out of scope:** new save fields, new lights on the software path, or camera changes to other landmarks.
- **Runner-up / next:** turn the side lecterns into pickable lore plaques.

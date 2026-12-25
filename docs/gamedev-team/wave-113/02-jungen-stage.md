# Wave 113 — Seat: 3D world stage — Junge Umbra (the Atlantis Jungen)

**Status:** done. Three files touched: `src/components/ImperiumWorld3DView.tsx` (stage only), new `src/game/jungenStage.test.ts`, this report. No save-schema change, no new mechanic, no mission-board edit, no `scripts/test-parity-manifest.json` edit.
**Name rule (Imperator, final):** the cast is named exactly **Atlantis Mädchen** and **Atlantis Jungen** — never translated. Existing imports/identifiers keep their original spelling (`madchenYardStory`, `'Mädchen Vanguard'`); my own comments and copy use the exact names.

## What was added

1. **Cast entity** `entity_jungen_umbra` — name `Junge Umbra`, subtitle `Concilium Umbrae · Shadow-Council Aspirant`, category `'Atlantis Jungen'` (new member of the `WorldEntityMetadata['category']` union), portrait `ASSET_PATHS.loreAtlantisJungenElite`, pick target `Open Civic Dossier` → `{ kind: 'theater', theater: 'polity' }` (same as the drillmaster). It is pushed into the same `worldEntities` list the 3D roster renders (`world3d-roster-entity_jungen_umbra`).
2. **Shadow post in the world** — group `jungen_umbra_post` at `JUNGEN_UMBRA_SITE = { x: 9.78, z: 11.8 }`, on the shore lane at the east flank of the Atlantis Mädchen training yard, facing the drill (`rotation.y = -1.18`). The Concilium Umbrae has no built hall in the city yet (Wave 111 synthesis), so its first visible agent stands watch beside the Vanguard's yard rather than in a new building. The post is a 0.1 m basalt dais (0.84 × 0.7 m) with a shadow-violet thread inlay, a wound spool, and an octahedron sigil — the asset's own motifs (spool at the hip, thread, `#5c3a72` shadow violet).
3. **Blender-built GLB swap** — `/models/jungen_umbra.glb` (public/models/jungen_umbra.glb, 411,636 B) is loaded with `GLTFLoader` and swapped into the named slot `jungen_umbra_slot` on the same pattern as the Flamen Aetheris / Chancery scribe swaps. A procedural `buildArticulatedHumanoid` councillor (ink cloak, violet armor, scale 1.34) holds the post until the GLB lands and on load failure. On success: procedural watcher hidden, its label removed and the close-up `JUNGE UMBRA` label re-added on the unscaled slot (violet `#B58AD9`, sub `Concilium Umbrae · Shadow-Council Aspirant`, 0.5 scale), outline pass added, `userData.entityId = 'entity_jungen_umbra'` stamped on every node, model pushed into `staticPickables`, and `data-jungen-umbra-loaded="1"` set on the container. `jungenUmbraDisposed` guards the callback and is set in the scene cleanup.

## Placement arithmetic (pinned by the test)

- Dais seats at x 9.36–10.20, z 11.45–12.15; the Atlantis Mädchen yard plinth ends at x 9.15 → **0.21 m gap**; the pell arms reach x 9.21 → 0.15 m gap. The dais is sized to clear the figure's real footprint (0.751 × 0.652 m; the first 0.72 × 0.6 m dais was too narrow and was widened).
- Amphitheatre wall (r 4.92 around 10.2, 6.2): nearest dais corner at 5.25 m → 0.33 m outside.
- Every dais corner is a walkable point of the main island mask (r 15.2 around 0, 1); worst corner r = 15.11, so the whole dais sits on the terrain cylinder with shore margin.
- All four checks are asserted in `src/game/jungenStage.test.ts` via `isWalkableWorldPoint` and `MADCHEN_YARD_FOOTPRINT`.

## GLB measurement (what the loader relies on)

`jungen_umbra.glb`: 196 nodes (all root meshes, no children/skins/animations), 26 materials, `asset.extras.jungenUmbra.heightM = 1.72`. Node scale 0.9550 + translations; **world-space** bounds with node rotations/scales applied: min y = 0.000, max y = 1.720, x ±0.376, z −0.326…+0.303. The raw POSITION accessor range (1.854 m) is not the height — the test composes each node's rotation/translation/scale before asserting 1.72 m ± 0.01 and ground contact at y = 0. The loader therefore adds **no rescale**: the model sits at the slot origin (dais top, y = 0.1). It is a static display model, so there is no rig or animation; it watches the yard from a fixed yaw.

## Verification

- `npm run lint` → `tsc --noEmit`, clean (exit 0), run after the final edit.
- `./node_modules/.bin/tsx --test src/game/jungenStage.test.ts` → **tests 4, pass 4, fail 0**:
  1. the Junge Umbra is a cast entity of the Atlantis Jungen in the 3D world view (source pins + exact names + roster fields);
  2. the Blender-built jungen_umbra.glb swaps into its named slot (loader pins, label re-add pin, cleanup flag, file exists, size 411,636, GLB length header);
  3. jungen_umbra.glb is the measured 1.72 m static display model, grounded at y = 0 (world bbox, no skins/anims, dais covers footprint);
  4. the shadow post stands on the shore lane, clear of the yard, arena wall and water.
- **Live check** (dev server http://127.0.0.1:3000, headless Chrome via `tests/e2e/cdp-client.mjs`, `?autostart=1` → travel → Mädchen landmark, 1440×1260): `{"jungeLoaded":"1","vanguard":"1","rosterJunge":true}`, page errors `[]`. With the vetting overlay hidden for the shot, the Blender-built Junge is visible on his dais immediately right of the Vanguard, label `JUNGE UMBRA / Concilium Umbrae · Shadow-Council Aspirant` rendered beside `MÄDCHEN VANGUARD`, no clipping into the yard plinth or water. The overlay normally covers that corner of the canvas on a fresh campaign, so the check hid it in the page only (no repo screenshot replaced).

## Notes for the Lead

- `scripts/test-parity-manifest.json` was **not** edited; if the wave gate wants the new test registered there, that is Lead work. No `data.ts` edit was needed (`loreAtlantisJungenElite` already exists).
- The figure is 1.72 m as measured, so it reads shorter than the oversized Vanguard rigs beside it; it is not rescaled, per the measured-height brief. If Ops wants him taller, that is a one-constant change in the loader — not done.
- Placement is a single dial: `JUNGEN_UMBRA_SITE` in the world view (plus the matching `JUNGEN_SITE` in the test, which pins the clearances). Moving him into a future Concilium Umbrae hall only needs the site, the slot, and the entity `position`.
- The post is presence only: no new save field, no dialogue, no board. He is a pickable entity with the same Civic Dossier action as the drillmaster.

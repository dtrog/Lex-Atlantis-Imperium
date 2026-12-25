# Wave 115 — Art Refiner Review — The Atlantis Jungen: Shadow Before the Word, Dressed in Brass

## Verdict

**Conditional pass (grade C, 5.5/10).** The Atlantis Jungen now have a real 3D body: a static, texture-free 1.72 m GLB (16,270 tris, grounded at min y = 0, 0 skins, 0 animations) on a tested dais at the Mädchen yard's edge, with a graceful procedural fallback, a merged ink outline, and a stable `entity_jungen_umbra` → `polity` pick. That part is honest engineering and should stay. The art direction is not yet delivered, though: the model wears gold on 61 of 196 meshes and a crimson sash, its thread and holo spool emit up to 4.5× (`scripts/blender/jungen_umbra.py:659–670`), its "sigil" is an open spiral on the back and a floating octahedron in the world, the doctrine's closed-eye/needle/knot glyph is absent from the chest and dais, and the cast label `#B58AD9` sits only 24.8 RGB units from the explicitly banned holo violet `#c792e8` (`src/components/ImperiumWorld3DView.tsx:522`). Mission board and asylum march exist only in the lore plate and the engine. Verdict is conditional on the Wave-2 re-material + glyph pass in this report before any building or new cast slot touches the Shadow Post.

## Evidence inspected

- **Doctrine**: `doctrine/atlantis-jungen.md:376–420` — art direction "Shadow Before the Word", silhouette (1.45–1.55 m target, read below adult cast), palette table (ink `#1e1d26`, basalt `#10121d`, thread violet `#4a2c5e/#5c3a72`, brass `#d4a44a`, humility-gauge crimson only), "> **Not the hologram.** … explicitly **NOT** the bright holo violet `#c792e8` … The Jungen whisper; they never glow." and the glyph spec (single continuous line: closed eye left, needle right, knot centre, cyan `#22ccb8` knot, embroidered on the chest). `:476` "Nothing is rebuilt"; `:483–490` the three palette gates (no gold but the speaker label in a street-dialogue frame).
- **Prior waves**: `docs/gamedev-team/wave-111/00-synthesis.md:1–40` (art direction + four lore plates + the 3D asset, asset only), `docs/gamedev-team/wave-113/02-jungen-stage.md` (entity, site, 1.72 m measured post, clearance tests), `docs/gamedev-team/wave-112/01-legifer-v1.md:260` (crimson is the Mädchen's alone; brass is a gang brother's colour), `docs/dev/civic-art-direction.md:286` (Wave-8 outline merge to 5,792 calls / 324,593 tris) and `:530` (software WebGL skips ink lines).
- **GLB, measured read-only** (`python3` struct/json read, no Blender): `public/models/jungen_umbra.glb`, 411,636 B, sha256 `50af8bae75ea633bc1b86130bb9425a5d37c911752347d84e00a3e89111374d4`; 196 nodes, 196 meshes, 196 primitives, 26 materials, 0 images, 0 textures, 0 skins, 0 animations, 16,270 triangles, POSITION accessor total 8,657 vertices, extras `heightM: 1.72`, `rig: "none (static display model)"`. Material histogram and emissive factors re-read from the glTF JSON.
- **Cast comparison** (`public/models/*.glb`, 38 files): triangle median 17,169.5 (range 256–23,716; `madchen_vanguard.glb` 23,716); material median 18, **max 26 = `jungen_umbra.glb`**; mesh-count median 2 (most cast files are 1–2 merged meshes; recent forge characters 196–387).
- **Generator**: `scripts/blender/jungen_umbra.py:64–66` (NORM_HEIGHT 1.72, HEIGHT_BAND, TRI_BAND 16,000–18,000), `:659–670` (emission strengths violet 1.35, violet_hi 2.6, hood 0.16, cyan 2.2, cyan_hi 4.5, cyan_dim 1.0), `:979–980` (MantleMedallion + gold rim), `:1043–1048` (crimson sash + tails), `:1257–1271` (`build_sigil` = 28-point, 1.55-turn open spiral + 4 beads on the cloak back), `:1281–1289` (`build_holo` = HoloRing 30-seg torus + inner ring + 3 cyan_hi nodes), `:1902–1907` (budgets: tri band, objects ≤ 400, materials ≤ 26), `:1943–1966` (manifest extras payload), `:7–15` docstring.
- **World wiring**: `src/components/ImperiumWorld3DView.tsx:518–522` (site, URL, name, subtitle, `JUNGEN_UMBRA_LABEL_COLOR`), `:1604–1668` (isSoftwareGl switches: shadows off, antialias off, pixelRatio 0.75, NoToneMapping), `:1838–1858` (`addStaticLabel`), `:1870–1872` (`addInkOutline`), `:1920–1923` (asylum bridge box), `:6538–6545` (Mädchen Vanguard label, `#F2C45A`, 2.24), `:6617–6765` (the whole Jungen post block + GLB loader), `:8350–8382` (`inkDynamicRoots`, `InkOutlineBudget.ingest`, `renderOnceRef`).
- **Engine / tests**: `src/game/jungenMissionBoard.ts:58,595,646`; `src/game/jungeTargetOps.ts:340–445` (`jungeStrike` outcome shape); `src/game/jungenStage.test.ts`; `src/components/scene3d/inkOutline.ts:31` (software gate). `grep -rn` for `jungenMissionBoard` importers across `src/` and for board/march props in the world view.
- **Images viewed**: `docs/visuals/character_jungen_umbra_preview.png` (gold piping, medallion, boot cuffs, crimson sash + gold pin, bright lavender thread, glowing cyan ring), `src/assets/images/lore_atlantis_jungen_umbra_dais.jpg` (stepped slab, inlaid thread glyph, spool, kneeling cowled witnesses), `src/assets/images/lore_atlantis_jungen_mission_board.jpg` (four parchment offers, seals, rings), `src/assets/images/lore_atlantis_jungen_asylum_march.jpg` (husk led by two guards to the Panopticon).
- **Executed**: `./node_modules/.bin/tsx --test src/game/jungenStage.test.ts` → `✔ jungenStage.test.ts — 4 cases`, `tests 1`, `pass 1`, `fail 0`, ~193 ms. Not executed: `npm run lint`, `npm test` (full), `npm run build`, E2E, browser or Blender render.

**Scorecard (measured vs. expectation)**

| Metric | Measured | Budget / peer | Result |
| --- | --- | --- | --- |
| Triangles | 16,270 | TRI_BAND 16,000–18,000; cast median 17,169.5 | pass |
| Height / grounding | 1.72 m, min y = 0.0 | band 1.70–1.75; below Vanguard 1.86 | pass |
| Textures / skins / anims | 0 / 0 / 0 | software-first; static display | pass |
| Materials | 26 | **cast max**, median 18; forge cap 26 | at cap |
| Mesh nodes (draw calls) | 196 | cast median 2; forge 196–387 | P1 |
| Gold mesh nodes | 61/196 (31%) | accents only | fail |
| Crimson garment nodes | 11 | none (gauge / Mädchen only) | fail |
| Peak emissive strength | 4.5× (HoloCyanBright), 2.6× violet | "they never glow" | fail |
| Label hue vs `#c792e8` | 24.8 RGB units | ≥ 100 (canonical violet is 182) | fail |
| Chest glyph / dais glyph | absent / octahedron | doctrine spec | fail |
| Mission-board prop / UI | 0 / 0 | 4 offers authored | missing |
| Asylum march | 0 | lore plate hero moment | missing |

## Findings

| ID | Sev | Finding | Evidence |
| --- | --- | --- | --- |
| ART-115-01 | P1 | Palette reads "gold-trimmed heir", not shadow: 61 gold nodes, 11 crimson garment nodes, 6 emissive materials (cyan up to 4.5×, violet 2.6×). | GLB JSON; `scripts/blender/jungen_umbra.py:659–670`, `:979–980`, `:1043–1048`; `doctrine/atlantis-jungen.md:396–413`; preview |
| ART-115-02 | P1 | Label `#B58AD9` is 24.8 RGB units from banned `#c792e8`; the thread inlay is an unlit `MeshBasicMaterial(0x7b4fa6)` (120.9 from banned, constant-glow under every light). | `src/components/ImperiumWorld3DView.tsx:522`, `:6626`; doctrine `:410–413` |
| ART-115-03 | P1 | Doctrine glyph absent. Back "sigil" is an open 1.55-turn spiral + 4 beads; chest shows a gold medallion + studs + thread; world "sigil" is a floating `OctahedronGeometry(0.03)`. | `scripts/blender/jungen_umbra.py:979–980`, `:1257–1271`; `src/components/ImperiumWorld3DView.tsx:6657–6660`; doctrine `:415–420` |
| ART-115-04 | P1 | Dais is a bare 0.84 × 0.1 × 0.7 box with one bar inlay; no bevel, no step, no inlay glyph, no witnesses (the plate's slab). | `src/components/ImperiumWorld3DView.tsx:6631–6641`; `lore_atlantis_jungen_umbra_dais.jpg` |
| ART-115-05 | P1 | 196 mesh nodes = 196 draw calls, the forge's per-part habit; 26 materials is the cast maximum and sits exactly on the generator cap. No software-GL reduction. | GLB JSON; `scripts/blender/jungen_umbra.py:1905–1907`; cast scan; `src/components/ImperiumWorld3DView.tsx:1604–1668` |
| ART-115-06 | P2 | Mission board exists only as engine (`JUNGEN_MISSION_BOARD_OFFERS = 4`): no UI surface, no 3D prop, no actionTarget kind, no importer outside tests. | `src/game/jungenMissionBoard.ts:58,595,646`; grep results; `src/components/ImperiumWorld3DView.tsx:234–238` |
| ART-115-07 | P2 | Asylum march exists only in the plate: no husk, no guards, no bridge walk, no trigger from a successful `zersetzung` strike. | `src/game/jungeTargetOps.ts:340–445`; `src/components/ImperiumWorld3DView.tsx:1920–1923`; grep |
| ART-115-08 | P2 | The cyan "holo spool" is built as a full 30-segment ring + inner ring + 3 nodes (the doctrine's hologram grammar), not the small knotted spool. | `scripts/blender/jungen_umbra.py:1281–1289`; preview; doctrine `:410–420` |
| DOC-115-01 | P2 | Wave-111 synthesis cites `doctrine/atlantis-jungen-art.md`, which does not exist; that doc lived at `docs/atlantis-jungen-art.md` at e02c749 and is now folded into `doctrine/atlantis-jungen.md:376–490` (the old path is deleted in the working tree). | `docs/gamedev-team/wave-111/00-synthesis.md:17`; `git show HEAD:docs/atlantis-jungen-art.md`; `git status` |

**What is already strong (keep, do not regress)**

- Tri weight, texture-free GLB and 0 skins/animations are exactly the software-WebGL-first posture the rest of the cast should copy; the GLB is 16,270 tris vs. 23,716 for the Mädchen Vanguard.
- Grounding, footprint (0.751 × 0.652 m on a 0.84 × 0.7 m dais), 1.72 m measured height, 0.21 m gap to the yard, 0.15 m to the pell arms are pinned by `src/game/jungenStage.test.ts` — keep all of them; do not move the site in this pass.
- The procedural councillor fallback, the graceful `data-jungen-umbra-loaded` swap, disposal flag and error path are a well-behaved loader; the outline of the loaded model is static, so `InkOutlineBudget.ingest` merges its 196 `EdgesGeometry` children into the world bucket (it is not in `inkDynamicRoots`, which only holds `staticRigs` roots) — outline draw calls are therefore not 196.
- Cast face and silhouette (hood up, swept standing collar, hood lining violet) read correctly at a glance in the preview; spool at the right hip matches the plate's prop.
- Mission-board content (4 offers, targets 2–4, engine + tests) and the success/failure outcome shape are ready to be sited; nothing new needs inventing for the board's data.

### ART-115-01 — Re-material: ink and violet first, brass as an accent, zero glow

Do inside `scripts/blender/jungen_umbra.py` (`:659–670` material block, `:979–980` medallion, `:1043–1048` sash):
- Gold nodes 61 → ≤ 6 (the needle eye and its rim only). Drop GoldPiping (27), GoldShadow (7), boot cuffs and buckle to the dark leather/basalt families.
- Crimson sash and tails → one shadow-violet family (`#4a2c5e` base, `#3f2a52` shadow). Crimson stays a gauge / Mädchen colour (`docs/gamedev-team/wave-112/01-legifer-v1.md:260`).
- Emission: ThreadViolet strength 1.35 → 0–0.15; ThreadVioletBright 2.6 → ≤ 0.5; HoloCyanBright 4.5 → ≤ 1.0 (or delete the ring, see ART-115-08); HoloCyan 2.2 → ≤ 0.6.
- Target audit: gold nodes ≤ 6, crimson garment nodes 0, max `KHR_materials_emissive_strength` ≤ 1.0, no non-cyan strong emitter. Material count should fall from 26 toward ~18–20 (also removes the cast-max distinction).

### ART-115-02 — Fix the label and the thread colour in the world post

- `src/components/ImperiumWorld3DView.tsx:522`: `JUNGEN_UMBRA_LABEL_COLOR = '#B58AD9'` → `'#8E72AD'` (88 RGB units from `#c792e8`, 96 from `#5c3a72`) or the established brass nameplate `'#D8B06A'`; keep `JUNGEN_UMBRA_SUBTITLE` and the 2.14 m offset. Do not change the `addStaticLabel` helper.
- `:6626`: the inlay `new THREE.MeshBasicMaterial({ color: 0x7b4fa6 })` (unlit) → a lit `MeshStandardMaterial` (`color 0x5c3a72`, roughness 0.55, metalness 0.1, `emissive 0x000000`) or an unlit `#4a2c5e`, with `#3f2a52` for the shadow segments. Keep it inside palette gate 2: no hex within 60 RGB units of `#c792e8`.
- Optional guard: add a numeric assertion to `src/game/jungenStage.test.ts` (pure helper, no DOM) that the label hex's RGB distance to `#c792e8` is at least 60.

### ART-115-03 — Put the closed-eye/needle/knot glyph where the doctrine says

- Build one reusable 2D outline (Shape → ShapeGeometry, 0.003 m proud): closed-eye lens (two arcs), needle shaft with an eye loop on the right, knot torus at centre. Size 0.16 × 0.05 m on the chest, 0.18 m on the cloak back (replacing `build_sigil` at `scripts/blender/jungen_umbra.py:1257–1271`); material `violet_hi`/`violet` (no new material), cyan knot bead using existing `cyan_dim`. Budget ≤ +260 tris. Keep the old spiral only if labelled as a secondary mark — do not call it the glyph.
- In the world (`src/components/ImperiumWorld3DView.tsx:6657–6660`) delete the `OctahedronGeometry(0.03, 0)` "sigil" (it floats at y ≈ 0.46 behind the figure's shoulder) and put an extruded glyph plate (0.44 × 0.16 × 0.004 m) flush on the dais top at y 0.107, inside the tested footprint (x ± 0.42, z ± 0.35), with a small cyan `#22ccb8` knot only. Budget ≤ +180 tris, 2 draws; reuse `jungenThreadMat`/new dark-violet lit material from ART-115-02.

### ART-115-04 — Dais: bevel and inlay without touching the pinned footprint

The dais box is `src/components/ImperiumWorld3DView.tsx:6631–6641`. A wider lower step is **not allowed** by the tests: the model clears the dais edge by only 4.5 cm (x) and 2.4 cm (z), and the site's shore/arena/pell margins are pinned in `src/game/jungenStage.test.ts`. So:
- Replace the box with an `ExtrudeGeometry` slab of the same 0.84 × 0.7 plan and 0.1 height, bevelled inside the footprint (`bevelSize 0.012`, `bevelThickness 0.012`, `bevelSegments 1`, top stays at y 0.1) and add two shallow groove lines in `jungenThreadDarkMat`; +≤ 140 tris, 1 draw.
- Witnesses: there is no room for kneeling figures on the dais (figure footprint 0.751 × 0.652). Keep the crowd in the lore plate; if wanted as 3D later, site them behind the dais (z > 12.15) only after a new clearance test — out of this task.
- Do not change `JUNGEN_UMBRA_SITE`, `JUNGEN_UMBRA_OFFSET`, dais dims or the 0.1 m y; `jungenStage.test.ts` must pass untouched.

### ART-115-05 — Draw-call budget: merge by material in the generator

196 nodes → 196 draw calls (3.4% of the Wave-8 5,792-call overview budget), on hardware and software GL alike; there is no software branch for the mesh count (only shadows/antialias/pixelRatio in `:1604–1668`). 26 materials at the generator's hard cap (`scripts/blender/jungen_umbra.py:1907`).
- In `jungen_umbra.py`, after assembly, join meshes that share a material into one object per material (the model is `rig: "none (static display model)"`, so no per-part animation cost). Acceptance: meshes ≤ 30, materials ≤ 26, triangles 16,270 unchanged ± 0.
- Expected: 196 → ≤ 26 draw calls (≤ 0.45% of the overview budget), 8,657 vertices unchanged; EdgesGeometry cost after merge should stay in the same order (verify visually, **Unverified** until a render).
- Do not attempt to solve this with software-only culling: the Jungen post is visible from the yard and the whole point is the shadow being seen.

### ART-115-06 — Mission board: site the authored offers as a small "shadow ledger"

- No UI consumer and no prop exist (grep). Minimal art scope: a wall-leaning board inside the post group's footprint: 10 meshes → 3 materials → ≤ 700 tris, 2 draws after merge. Basalt frame 0.62 × 0.50 × 0.03, four parchment strips (0.11 × 0.30, pale `#d9cdb4`, four slots matching `JUNGEN_MISSION_BOARD_OFFERS = 4`), four ink/violet wax seals (r 0.022, 8 seg) and four small brass rings (the only brass allowed by palette gate 1 as an accent). No crimson; no new textures; drive the visible strip count from the engine constant.
- Pick: reuse `actionTarget: { kind: 'theater', theater: 'polity' }` (same as `entity_jungen_umbra`, `src/components/ImperiumWorld3DView.tsx:234–238,1199`) and add it to `staticPickables` — do not add a new actionTarget kind in the art pass. Wiring the board into `JungenOperationsPanel` is the engine/UI half of Wave 2.

### ART-115-07 — Asylum march: the lowest-cost high-narrative prop

- The plate's hero moment is absent from the world. Proposal (kept out of the first task unless budget allows): three low-poly figures (bent husk in ink cloak, two upright guards with pikes) ≤ 900 tris, 2 materials, merged to **1 mesh / 1 draw call**, walking the existing asylum bridge centre line (`BoxGeometry(5.0, 0.35, 2.2)` at (16.4, −0.1, 2.0), top y 0.075, x 13.9–18.9, z 0.9–3.1; `src/components/ImperiumWorld3DView.tsx:1920–1923`) from x ≈ 14.2 to x ≈ 20.4 at z 2.0, ~8 s at 0.85 m/s, stepping from bridge top 0.075 down to isle top 0.0, then disposed. No per-frame allocations; one-shot per successful `zersetzung` strike (`jungeStrike` outcome `method === 'zersetzung' && success`, `src/game/jungeTargetOps.ts:340–445`), which today has no world-cue channel — that trigger is the non-art dependency.
- If not funded, state so in the Wave-2 closeout rather than faking it with a static silhouette.

### DOC-115-01 — Fix the errata line only

`docs/gamedev-team/wave-111/00-synthesis.md:17` points at `doctrine/atlantis-jungen-art.md`; that path never existed — the doc was `docs/atlantis-jungen-art.md` at HEAD (`git show HEAD:docs/atlantis-jungen-art.md`) and its content now lives in `doctrine/atlantis-jungen.md:376–490` (the old file shows as deleted in `git status`). Append a one-line pointer correction in the Wave-2 summary (do not rewrite the Wave-111 body).

## Wave-2 task

**W2-ART-01 — Re-clothe Junge Umbra in shadow, give the post its glyph, merge the mesh (assets + Jungen post only).**

- **Goal**: make the formed Jungen GLB and its Shadow Post read as "Shadow Before the Word" in one pass, within the pinned footprint and tri budget, with measurable acceptance.
- **Files (ownership)**: `scripts/blender/jungen_umbra.py`, `public/models/jungen_umbra.glb`, `src/components/ImperiumWorld3DView.tsx` (Jungen post block `:6617–6765` only), `src/game/jungenStage.test.ts` (guards only), `docs/visuals/character_jungen_umbra_preview.png`, this seat's Wave-2 report. No other files.
- **Acceptance**:
  1. GLB readback: triangles 15,800–18,000; meshes ≤ 30; materials ≤ 26; 0 images, 0 textures, 0 skins, 0 animations; height 1.72 ± 0.05 m; min y = 0.0; sha256 of the rebuilt GLB recorded in the report.
  2. Material audit: gold mesh nodes ≤ 6; crimson garment nodes 0; max `KHR_materials_emissive_strength` ≤ 1.0; thread and holo no longer glow above that.
  3. Glyphs: a `ThreadGlyph*` chest mesh exists in the GLB; no `OctahedronGeometry` sigil in the post; dais glyph plate flush on the top, inside x ± 0.42 / z ± 0.35; post total ≤ +1,200 tris over the measured baseline.
  4. World post: no `MeshBasicMaterial` with `0x7b4fa6`; label colour ≥ 60 RGB units from `#c792e8`; asserted in a pure helper test.
  5. `./node_modules/.bin/tsx --test src/game/jungenStage.test.ts` → 4 cases pass unchanged; `npm run lint` exit 0; `npm run build` succeeds.
  6. Fresh preview render (gold coverage visibly absent, glyph legible) and a browser screenshot from another seat; if no render is produced, the report says **Unverified** and names why.
- **Out of scope**: moving the site/dais footprint, kneeling witnesses, textures, skins/animations, new cast slots, the mission-board UI, the asylum march, any 2D dashboard.
- **Runner-up (W2-ART-02, if a second slot exists)**: mission-board prop as a 10-mesh "shadow ledger" with four strips driven by `JUNGEN_MISSION_BOARD_OFFERS`, pick → polity theater, merged to ≤ 2 draws; then the asylum-march one-draw animated trio gated on a successful `zersetzung`.

## Confidence

High on every measured claim (GLB JSON counts, material names/emissive factors, generator `file:line`, world-view `file:line`, test run). Medium on the art judgement of "reads gold-trimmed": it rests on the rendered preview plus mesh/material counts. **Unverified**: no browser/E2E run, no Blender re-render, no in-world screenshot of the Shadow Post, no full lint/build/test run; draw-call and triangle deltas are static estimates and must be confirmed on the rebuilt GLB; the `#8E72AD` label candidate, the bevel geometry and the 0.44 × 0.16 m glyph plate were not rendered; the mission-board and asylum-march siting numbers are proposals, not measurements; the Wave-8 overview budget (5,792 calls / 324,593 tris) was read from docs, not measured.

---
Read-only review: the only file written is this report; no app, test, asset, or git changes were made.

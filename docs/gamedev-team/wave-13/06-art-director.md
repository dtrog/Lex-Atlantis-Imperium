# Wave 13 — Art Director Review

## Verdict

**Conditional pass — the city has arrived; its two closest, most-scripted images have not.** On the evidence of the post-Wave-8 captures, `civic-role-quarter-live.png` and `office-cast-live.png` do read as ink-woodcut cyberpunk Atlantis: basalt shell, brass lanterns, the blood-red annular eclipse, cyan holo accents, six readable district plates and a bespoke Blender keeper cast. The two full-screen rites that Waves 11–12 made the game's most intimate moments — `EugenicsExperiment3D` and `DomusCeremony3D` — break that grammar at the exact place the player is looking hardest: no model-space ink line, no image-mapped material, a radial vignette + grain + scanlines over the canvas that the team rules forbid, and a cast rendered at 9–15 % of frame height against near-black walls. The post-Wave-8 state therefore reads as **ink-woodcut Atlantis in the world, and a smooth, under-lit diorama in the theatre**.

| Surface | Grade | One-line read |
| :--- | :---: | :--- |
| The living city overview (`civic-role-quarter-live.png`) | **B** | Eclipse, spires, plates, textured sand/opus; a real ink-woodcut world |
| Doctrinal Offices cast (`office-cast-live.png`) | **B+** | Five genuinely bespoke keepers; gold/cyan/violet accents land |
| Eugenics theatre (`eugenics-*-live.png`) | **D+** | Strong composition and VFX; un-inked plastic, vignette, ~40 px progeny |
| Domus ceremonies (`domus-*-live.png`) | **D** | Almost empty black frame; toy-rig cast; the glowing ring is the protagonist |
| Atlantis Mädchen | **n/a (gap)** | Three superb 2D plates; zero new art; procedural rig only |

**The single art pass that buys the most:** an **Ink Stage Kit** applied to the two full-screen rite theatres — remove the softening `CinematicOverlay`, give the stage geometry real model-space ink edges via one shared helper, map the five already-shipped textures onto floor/wall/bed/slab/coils, and reframe the camera so the cast fills the frame. It needs no new asset generation, touches two scene files plus one extracted helper, and turns the two worst images in the game into the two most on-brand.

- **Keep:** the overview, the Wave-8 keeper cast, the eugenics staging idea (violet portal ring, twin coils, four beats), the HTML card/ledger typography.
- **Fix first:** the two WebGL rite stages — ink, materials, light, scale, and the forbidden soft overlay (`A-01`…`A-04`).
- **Queue second:** the Mädchen Vanguard as a bespoke GLB + training yard (`A-07` runner-up); the three plates are the best ink-woodcut art in the repo and the least built faction.

## Evidence inspected

**Screenshots opened with `read_image` (all eight named in the seat brief, 1440×900 unless noted):**

| File | Size | What I looked for |
| :--- | :--- | :--- |
| `docs/screenshots/domus-office-live.png` | 1440×900 | investiture: laurel ring, two rigs, lectern, seal |
| `docs/screenshots/domus-dose-live.png` | 1440×900 | Soma dosing: table, cup, cup-bearer, target |
| `docs/screenshots/domus-adultery-live.png` | 1440×900 | curtained bed, canopy, petals, two rigs |
| `docs/screenshots/domus-discipline-live.png` | 1440×900 | stool, rod, two fasces, two rigs |
| `docs/screenshots/eugenics-fallen-live.png` | 1440×900 | THE FALLEN: shroud on slab, coils, portal, Magister |
| `docs/screenshots/eugenics-progeny-live.png` | 1440×900 | THE PROGENY: hybrid on slab, fallen + progeny cards |
| `docs/screenshots/civic-role-quarter-live.png` | 1440×1120 top-page clip | overview: eclipse, towers, six district plates, arena sand, opus apron |
| `docs/screenshots/office-cast-live.png` | 1440×1260 | five bespoke keepers under the Offices landmark camera |

- **PIL crops written only to `/tmp` (nothing added to the repo):** the office actors region (450,420)–(960,650) and the progeny region (560,380)–(900,620), each 2× upscaled for reading.
- **Mädchen plates opened with `read_image`:** `src/assets/images/lore_atlantis_madchen_arena.jpg` (2720×1530, 3,549,898 B) and `src/assets/images/lore_atlantis_madchen_vanguard.jpg` (2720×1530, 3,474,991 B); `src/assets/images/lore_mercenaries_atlantis_madchen.jpg` (2720×1530, 3,631,939 B) confirmed by `sips`/`ls` but not re-opened.
- **Docs read:** `docs/gamedev-team/README.md`, `docs/gamedev-team/REPORT_TEMPLATE.md`, `.agents/skills/lex-gamedev-team/SKILL.md`, `docs/civic-art-direction.md:1-425`, `docs/civic-life-and-quarter.md:270-300`.
- **Source read:**
  - `src/components/DomusCeremony3D.tsx` — whole file (514 lines; 1–410 read directly).
  - `src/components/EugenicsExperiment3D.tsx:104-203` (scene, camera, lights, materials), `:436-555` (victim, shroud, wisp, rigs), `:640-729` (Magister GLB, arcs, animation start).
  - `src/components/CinematicOverlay.tsx:1-32` (gradient, grain, scanlines).
  - `src/components/ImperiumWorld3DView.tsx:1540-1584` (the local `addInkOutline` closure).
  - `src/components/scene3d/rigFactory.ts:1378-1400` (Mädchen rig extras).
  - `src/components/scene3d/atmosphere.ts:47-57` (`configureCinematicRenderer` = ACES tone map + shadows only — no ink, no texture).
  - `src/components/PolityView.tsx:5954-6060` (Mädchen bouts are 2D button rows; no dedicated 3D art surface).
- **Greps (actual results):**
  - `grep -n "addInkOutline\|EdgesGeometry\|TextureLoader\|normalMap\|roughnessMap" src/components/DomusCeremony3D.tsx src/components/EugenicsExperiment3D.tsx` → **0 matches** in either file (only `.map` JS calls matched `map`).
  - `grep -n "CinematicOverlay"` → `src/components/DomusCeremony3D.tsx:451`, `src/components/EugenicsExperiment3D.tsx:995`; the component is used by 9 scene files in total.
  - `grep -n "glb" src/components/DomusCeremony3D.tsx` → 0 matches (no GLB loader in the Domus).
  - `ls public/models` → 13 GLBs; **none** is a Mädchen model (Aether Flamen, rose window, scribe, five keepers, three civic characters, quarter, old Magister Generis, Tapster).
  - `grep -rl "madchen\|Mädchen" src/components` → 5 files: `ImperiumWorld3DView.tsx`, `PolityView.tsx`, `CombatArena3D.tsx`, `scene3d/rigFactory.ts`, `CharacterStage3D.tsx`.

**PIL 13.0.0 measurements on the committed 1440×900 PNGs** (luma = 0.2126 R + 0.7152 G + 0.0722 B; "stage crop" = the canvas area clear of the HTML panels):

| Shot | Stage crop (x0–x1, y0–y1) | Stage mean luma | Stage pixels < luma 20 | Whole-frame mean |
| :--- | :--- | ---: | ---: | ---: |
| `domus-office-live.png` | 300–1140, 260–740 | 20.3 | 79.1 % | 14.5 |
| `domus-dose-live.png` | 300–1140, 260–740 | 17.4 | 91.4 % | 12.8 |
| `domus-adultery-live.png` | 300–1140, 260–740 | 21.9 | 86.5 % | 14.0 |
| `domus-discipline-live.png` | 300–1140, 260–740 | 12.1 | 94.6 % | 10.6 |
| `eugenics-fallen-live.png` | 270–1170, 90–780 | 31.8 | 68.5 % | 21.7 |
| `eugenics-progeny-live.png` | 270–1170, 90–780 | 25.2 | 79.3 % | 19.6 |
| `civic-role-quarter-live.png` | whole frame | — | 47.4 % of frame | 28.9 |
| `office-cast-live.png` | whole frame | — | 36.0 % of frame | 40.9 |

**Measured scale** (bounding box of luma > 60 pixels in the actor columns of each 1440×900 frame; 900 px = frame height):

| Shot | Actor 1 height | Actor 2 height | Share of frame |
| :--- | ---: | ---: | ---: |
| `domus-office-live.png` | 83 px | 94 px | 9.2 % / 10.4 % |
| `domus-dose-live.png` | 120 px | 97 px | 13.3 % / 10.8 % |
| `domus-discipline-live.png` | 132 px | 78 px | 14.7 % / 8.7 % |
| `eugenics-progeny-live.png` (warm mask, x 690–780 / y 450–520) | 37 × 54 px hybrid | — | ~6.0 % of frame height |

- **Method note:** the two full-screen rites are **darker than the open world** (stage means 12.1–31.8 vs. overview 28.9 / offices 40.9 whole-frame) — the intended "one accent in deep ink" has become "black frame plus ring".
- **Commands run:** `wc -l`, `grep`, `ls`, `sips`, and the inline PIL script; all read-only. No app, test, build, E2E, Blender or git command was run for this review.

## Findings

Severity here is art severity: **P1** = breaks the house ink-woodcut grammar at a headline moment; **P2** = real but local/recoverable.

| ID | Sev | Evidence (`file:line` or measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| A-01 | P1 | `grep` for `addInkOutline`/`EdgesGeometry` in `src/components/DomusCeremony3D.tsx` and `src/components/EugenicsExperiment3D.tsx` → 0 matches. Ink exists only as a local closure in `src/components/ImperiumWorld3DView.tsx:1549-1565` (`new THREE.EdgesGeometry(mesh.geometry, angle)` with `angle = 26` → `LineSegments`, material `0x05060b`, opacity 0.68, `renderOrder = 2`, skipped when `isSoftwareGl`). | The two scenes the player stares at full-screen have **no ink contour at all** — every pillared wall, slab, bed post and actor is a smooth shaded volume. In the captures the pillars are near-black columns with no silhouette line; the eye gets no woodcut "cut" anywhere. Repro: open any `domus-*-live.png`; compare with the ink-edged skyline in `civic-role-quarter-live.png`. | Extract the helper into `src/components/scene3d/inkOutline.ts` (`addInkOutline(root: THREE.Object3D, opts?: { angle?: number; isSoftwareGl?: boolean }) => number`, one shared `LineBasicMaterial`), import it in `ImperiumWorld3DView.tsx` (no behaviour change) and call it on the stage root of both rite scenes after GLB/rig population. Software-WebGL keeps skipping it. |
| A-02 | P1 | `src/components/DomusCeremony3D.tsx:451` `<CinematicOverlay intensity={0.58} />`; `src/components/EugenicsExperiment3D.tsx:995` `<CinematicOverlay intensity={0.72} />`; `src/components/CinematicOverlay.tsx:16` radial gradient `rgba(0,0,0,0)` at 42 % → `rgba(0,0,0,${intensity})` at 100 %, plus film grain (`:19-27`, `feTurbulence`) and scanlines (`:29-34`, `repeating-linear-gradient`). | The team rule "the ink-woodcut look must stay sharp and geometry/material/line based" (`docs/gamedev-team/README.md:59`) and the removed `world-ink-wash` are being re-introduced here as a different soft overlay. At intensity 0.72 the eugenics corners lose ~3/4 of their brightness, exactly where the vats, candelabra and vault live; the vignette is also a large part of why the stage measures 12–32 mean luma. | Delete both `<CinematicOverlay …/>` usages (keep the component for the other scenes that still use it, out of scope). Do not replace it with another overlay, blur or paper texture over the canvas: contrast must come from ink lines, albedo and one warm key. |
| A-03 | P1 | `src/components/DomusCeremony3D.tsx:45-50` backgrounds `0x0a0807/0x08060d/0x0b0608/0x0a0606`; `:155-173` wall `0x15121a`, pillar `0x2a2532`, stone `0x15121a`, floor `0x0c0a11`; `src/components/EugenicsExperiment3D.tsx:114-115` `0x050409`, fog `14–34`; `:199-213` stone `0x100d17`, pillar `0x2a2534`, floor `0x0c0a11`. Measured stage mean 12.1–21.9 (Domus) / 25.2–31.8 (Eugenics), 68.5–94.6 % of stage pixels < 20. | Exposure is already 1.45 in Domus (`:112`) and the scene still reads as black: the albedo is too low for any light to return a shape. In `domus-discipline-live.png` the stool, the rod and the two fasces are effectively invisible (94.6 % < 20); the player reads the red floor ring and the HTML card, not the set. | Lift the *surfaces*, not the exposure: wall/stone ≈ `0x2a2532`, floor ≈ `0x1a1720`, pillars ≈ `0x3a3344`; give the back wall a vertical gradient or one arch/banner slab so the top half is not a void; keep the accent ring violet/red for the rite, add one warm `DirectionalLight` raking from camera-left so shoulders catch gold. Target: stage mean ≥ 28 and < 70 % of stage pixels below luma 20, measured the same way. |
| A-04 | P1 | Camera `src/components/DomusCeremony3D.tsx:107-109` `PerspectiveCamera(45, 1, 0.1, 100)` at `(0, 4.8, 12.4)` looking at `(0, 1.65, 0.45)`; `src/components/EugenicsExperiment3D.tsx:117-120` same at `(0, 4.9, 12.6)`. Measured actors **78–132 px of 900 (8.7–14.7 %)**; progeny **37×54 px (~6 %)**. | The composition is a giant empty dark frame with a bright ring at the centre. In `domus-office-live.png` the gold laurel ring (y≈270–450) is the first read; the two oath-takers (y≈481–581) are the third. In `eugenics-progeny-live.png` the "Sentient Hybrid (Brutus × Aelia)" the whole rite exists for is a ~50 px brown cub on a pale slab. The story is told by the HTML card, not the stage. | Reframe both: camera ≈ `(0, 3.0, 7.4)`, lookAt ≈ `(0, 1.3, 0.6)`, FOV 40; trim the back-wall width to match so pillars still frame the set. Move the laurel ring to a halo *behind* the investing office or drop it; raise the slab / stand the progeny so the hybrid is the highest-contrast object at THE PROGENY. Acceptance target: principal actor(s) ≥ 22 % of frame height and fully clear of the 260 px left / 230 px right HTML cards. |
| A-05 | P2 | `src/components/DomusCeremony3D.tsx:194-211` `addRig()` passes only `archetype`, `gender`, `cloakColor`, `armorColor: accent`, `visualTheme: 'cyber_cyan'` into `buildArticulatedHumanoid`. No GLB loader in Domus (`grep "glb"` → 0); the eugenics scene loads only its own Magister GLB at `src/components/EugenicsExperiment3D.tsx:645-674`. Wave-8 keeper GLBs exist: `public/models/chemist_magister_chemiae.glb` (16,414 tris), `psychiatrist_medicus_mentis.glb` (17,844), `executioner_carnifex_imperii.glb` (21,468), `libitinarius_undertaker.glb` (16,792), `eugenicist_magister_generis.glb` (16,802) — `docs/civic-art-direction.md:274-282`. | The investiture shows two stubby procedural toy soldiers (round pale head, brass shoulder balls, single cyan halo) — the same rigs the arena crowd uses — while the world's Doctrinal Offices have bespoke Blender keepers. A Legifer's oath looks like a placeholder next to `office-cast-live.png`; the "toga settles on different shoulders" copy is unsupported by the image. | Swap in the existing bespoke GLB for the office-conferring rite (the keeper GLB matching the office, or the sovereign/citizen GLBs for the household side) and keep `buildArticulatedHumanoid` only as the load-failure fallback; for dose/adultery/discipline keep the rigs but let ink lines and light carry them. No new models needed for this pass. |
| A-06 | P2 | `docs/civic-art-direction.md:339` says "`DomusCeremony3D` (canvas 2D)"; `docs/civic-life-and-quarter.md:291` says "ceremonies are canvas overlays". Actual file: `src/components/DomusCeremony3D.tsx:2` imports `three`, `:41` constructs `new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })`, `:368` calls `renderer.render(scene, camera)`. `src/components/EugenicsExperiment3D.tsx:122-124` likewise constructs a `WebGLRenderer`. | The two newest "3D" stages are documented as 2D canvas, so a reviewer or planner may think they are cheap overlays rather than real 3D sets that can carry ink/material/light. This framing directly feeds the "deliberately small and dark … so the gesture reads before the scenery" sentence treated as settled. | Correct both lines to "full-screen WebGL Three.js stage (not canvas 2D)" and record the ink/texture/light rule in the Wave-12/13 paragraph. |
| A-07 | P2 | Three 2720×1530 plates only: `src/assets/images/lore_atlantis_madchen_arena.jpg`, `lore_atlantis_madchen_vanguard.jpg`, `lore_mercenaries_atlantis_madchen.jpg`; no file matching `madchen` under `public/models`; runtime is `src/components/scene3d/rigFactory.ts:1386-1394` (`madchenEnrolled` → `derivedWeapon = 'halberd'`, `derivedCrest = 'diadem'`, `derivedCloak = 0xa8202c`, `derivedArmor = 0xf2c45a`, `derivedHaloColor = 0xff9442`, `derivedHolo = true`) on the generic `buildArticulatedHumanoid`. `docs/civic-life-and-quarter.md:287` confirms "this wave adds no new explicit art". | The Mädchen have the best ink-woodcut art in the repository — cross-hatched armour, cyan holo rings over the Amphitheatrum, gothic skyline, rain-slicked stone (`vanguard` plate) — and the least built presence: three static archive plates and a procedural rig re-used for every heir. The faction most likely to make a new player say "I want that" is not in the city. | Runner-up task (below), not this pass: one Mädchen GLB (the Vanguard silhouette: ink-black coat, gold epaulettes, crimson sash, brass diadem, cyan holo ring) + a small training-yard set keyed to the vanguard plate. Needs a plot fit and asset pipeline, so it is a separate wave rather than part of the Ink Stage Kit. |

**What is strong (keep):**

- **The overview is the house style.** `civic-role-quarter-live.png` is load-bearing: one black annular eclipse ringed `#ff5c3c`, eight ink-black towers with lit lancets, the Basilica's rose and brass tracery, arena sand/blood pools, six district plates at the 12 px em gate (`docs/civic-art-direction.md:239`), and warm gold only where law and lanterns live. Do not touch its palette or plates.
- **The Wave-8 cast is the model for the rest.** `office-cast-live.png` shows five distinct silhouettes (brass plague mask, chrome head-mirror, gold death-mask armour, gold-masked undertaker, teal-monocled Magister) with readable colour coding and bespoke props — the right answer to "how do people look in this world". Copy this method into the rite stages rather than inventing new looks.
- **The eugenics composition is worth saving.** The violet portal ring, twin tesla coils, candelabra, vats, the shroud-on-slab image and the fallen/progeny card pair are a real gothic set; the staging idea (THE BINDING → THE TRANSFUSION → THE FALLEN → THE PROGENY) works. It needs ink, matter and scale — not a redesign.
- **Textures already on disk.** `public/textures/atlantean_marble.jpg` (1,100,804 B), `basalt_ashlar.jpg` (936,572 B), `oxblood_damask.jpg` (1,254,683 B), `gilded_bronze.jpg` (1,257,783 B), `marble_opus.jpg` (1,239,720 B) are already shipped and loaded through `src/components/world3d/worldTextures.ts`. Reuse them in the rite sets — no image generation, no new bytes.
- **The HTML card grammar is good.** The Domus side-panels and ledger (`THE HOUSEHOLD LEDGER`, `LUCK CHECK — 46 / 100`) and the eugenics ledger/cards are typographically consistent with the city's plaques; keep the chrome, fix the frame behind it.

**Per-shot notes (what the captures actually show):**

- `domus-office-live.png`: laurel ring floats at centre; two tiny rigs stand on a brown slab; lectern at right with seal. Pillars read as black stripes; no wall detail; no ink. Dominant colour is black-brown.
- `domus-dose-live.png`: violet floor rings around a small table; two rigs at the table edges; the cup/vial read as coloured dots. 91.4 % of stage pixels < 20.
- `domus-adultery-live.png`: the oxblood canopy is the strongest read; the bed and two rigs are legible; the corner vignette swallows the right wall.
- `domus-discipline-live.png`: weakest frame — stool/rod/fasces read as red lines; the two figures are silhouettes; 94.6 % of stage pixels < 20.
- `eugenics-fallen-live.png`: best of the six — portal ring, coils, candelabra, Magister GLB, THE FALLEN card. Still un-inked and under-lit; the shroud reads as a cream slab with a tiny red seal, not a body under cloth.
- `eugenics-progeny-live.png`: the violet ring is huge and bright while the hybrid is ~6 % of frame height; the new "something" is legible from the card only. Note the Magister GLB (operator) is small and dark at left, though present.
- `civic-role-quarter-live.png`: a confident post-Wave-8 world: eclipse, eight towers, six plates at 12 px em, arena sand/blood, Asylum Isle at the right edge, brass/cyan/gold accents. Chrome above the canvas is dense but the world remains the hero.
- `office-cast-live.png`: five distinct keepers + Broker's Scale + Civic Posts; strongest single art frame in the set. The dark plaza and the cream opus apron give the gold arms/brass good contrast.

## Wave-2 task

### W2-INK-01 — Ink Stage Kit: make the two full-screen rites read as ink-woodcut Atlantis

- **Goal.** The Domus ceremonies and the Eugenics theatre use the same sharp, material/line-based ink-woodcut grammar as the city: geometry ink edges, image-mapped materials from the existing texture set, a lit and legible set, and a camera that puts the act at 22–30 % of frame height — with the soft `CinematicOverlay` vignette/grain/scanlines gone from both scenes.
- **Files (lead may edit):**
  - `src/components/scene3d/inkOutline.ts` — new: extract `addInkOutline(root, { angle = 26, isSoftwareGl = false })` and the shared `LineBasicMaterial` from `src/components/ImperiumWorld3DView.tsx:1549-1565`; export it; return the count of `LineSegments` added.
  - `src/components/ImperiumWorld3DView.tsx` — replace the local closure with the import (no behaviour change; the city's draw calls stay flat).
  - `src/components/DomusCeremony3D.tsx` — remove `CinematicOverlay`; raise albedo of wall/floor/pillars; map `basalt_ashlar.jpg` on the wall, `marble_opus.jpg` on the dais, `oxblood_damask.jpg` on the bed/abacus; reframe camera; apply ink outlines to the stage root; swap the office GLB in for the investiture per A-05 if it fits the pass, else leave to W2-CAST-01.
  - `src/components/EugenicsExperiment3D.tsx` — remove `CinematicOverlay`; raise stone/floor albedo and one warm raking key; map `basalt_ashlar.jpg` on the back wall/vat plinths and `gilded_bronze.jpg` on the portal frame/coils; reframe camera; apply ink outlines after the Magister GLB resolves; scale/stand the progeny at THE PROGENY.
  - `tests/e2e/domus-ceremonies.mjs` — add the ink-stage marker assertion; re-capture the four `docs/screenshots/domus-*-live.png`.
  - `tests/e2e/eugenics-cinematic.mjs` — add the same assertion; re-capture the two `docs/screenshots/eugenics-*-live.png`.
  - `docs/civic-art-direction.md:337-339` and `docs/civic-life-and-quarter.md:281-291` — fix the "canvas 2D"/"canvas overlays" claim and record the pass.
- **Implementation sketch:**
  1. `inkOutline.ts`: `export function addInkOutline(root, { angle = 26, isSoftwareGl = false } = {}): number` — traverse meshes, `new THREE.EdgesGeometry(mesh.geometry, angle)`, add a `THREE.LineSegments(edges, sharedMaterial)` to each mesh (`renderOrder = 2`), return the segment count; caller disposes the lines with the stage.
  2. Domus: call `addInkOutline(stageRoot)` after the rigs and props are built; set `container.dataset.inkStageLines = String(count)` on the canvas wrap; load the three textures with `THREE.TextureLoader`, `SRGBColorSpace`, `anisotropy ≤ 4`, set `mapping`/`repeat` per surface, dispose on unmount.
  3. Eugenics: same, call after the GLB resolves; for THE FALLEN keep the current shroud build but raise the slab and add the oxblood seal so the body-under-cloth silhouette survives; at THE PROGENY stand the hybrid at the slab head so it is the focal object.
  4. Lighting: keep the accent ring/violet identity, add one warm direction light and lift surface albedo; delete both `CinematicOverlay` renders.
- **Acceptance (testable):**
  1. `grep -n "CinematicOverlay" src/components/DomusCeremony3D.tsx src/components/EugenicsExperiment3D.tsx` → 0 matches; `grep -n "addInkOutline"` in both → ≥ 1 call each; `grep -n "TextureLoader"` in both → ≥ 1 each.
  2. Both canvas wraps expose the count of ink line segments actually added, e.g. `data-ink-stage-lines` on `[data-testid="domus-ceremony-canvas-wrap"]` and `[data-testid="eugenics-canvas-wrap"]`; the focused E2E asserts the value is **> 0** on the default GPU path and **0** under `SWIFTSHADER=1` (the city's software-tier rule, `ImperiumWorld3DView.tsx:1556`).
  3. Re-captured screenshots measured by the same PIL crop method: Domus stage mean luma **≥ 28** (was 12.1–21.9) and < 70 % of stage pixels below luma 20 (was 79.1–94.6 %); eugenics stage mean **≥ 30** (was 25.2–31.8); no corner of the canvas darker than the centre (no radial darkening).
  4. In `domus-office-live.png` the two principal actors' vertical bounding extent is **≥ 22 % of the 900 px frame** (was 83–94 px = 9.2–10.4 %), and neither overlaps the 260 px left card nor the 230 px right card; in `eugenics-progeny-live.png` the hybrid bounding box is **≥ 12 % of frame height** (was 37 × 54 px ≈ 6 %) at THE PROGENY.
  5. `E2E_CHROME_NO_SANDBOX=1 SWIFTSHADER=1 node tests/e2e/domus-ceremonies.mjs` and `... node tests/e2e/eugenics-cinematic.mjs` pass with the existing phase/name/card assertions intact; `npm run lint` clean; `npm test` ≥ 2,173 pass / 0 fail; `node tests/e2e/world-perf-budget.mjs` overview draw calls unchanged (the helper extraction is a no-op for the city).
  6. Zero new image or model files: the pass uses only `public/textures/{atlantean_marble,basalt_ashlar,oxblood_damask,gilded_bronze,marble_opus}.jpg` already on disk; `git diff --stat` shows no binary adds.
- **Out of scope:** no new Blender GLBs; no Mädchen art (runner-up below); no change to rite copy, phase timing, engine state, card text, ledger rows or `src/game/domusCeremony.ts`; do not remove `CinematicOverlay` from the other scenes that use it (`BeastBreeding3D`, `BeastZoo3D`, `CombatArena3D`, `Interrogation3D`, `TortureDungeon3D`, `RaceTrack3D`, `CitadelScene3D`, `SlaveRanch3D`) — log them as a follow-up; no new 2D panel or dashboard; no change to `worldTextures.ts` manifest.
- **Rollback / risk:** each scene change is independent (revert one file at a time); the refactor of `addInkOutline` must be landed first and verified by `world-perf-budget.mjs` unchanged; the texture loader must fall back to the current flat colour if a JPG is missing (same pattern as `worldTextures.ts`), so a blocked asset never black-renders a rite.
- **Why this pass and not the Mädchen first:** the theatre pass is 2 scene files + 1 extracted helper, reuses 5 shipped textures and 1 shipped helper, needs no plot survey or new Blender asset, and removes a rule-breaking soft overlay while doubling the legibility of existing drama. The Mädchen pass is the bigger identity dividend but needs its own plot fit, GLB generator, audit, manifest and E2E — a Wave-2 district-sized job.
- **Definition of done, in one sentence:** in the re-captured `domus-*-live.png` and `eugenics-*-live.png`, an observer who has never seen the code describes the frame as "an inked, candle-lit woodcut stage with a real cast" — not "a dark screen with a glowing ring".
- **Runner-up / next:** **W2-MADCHEN-01 — the Mädchen Vanguard made real.** Build `public/models/madchen_vanguard.glb` from the `lore_atlantis_madchen_vanguard.jpg` plate (ink-black coat, gold epaulettes, crimson sash, brass diadem, one cyan holo ring) via `scripts/blender/`, put her on a small training-yard set near the Amphitheatrum (plot fit first), and keep `src/components/scene3d/rigFactory.ts:1386-1394` as the fallback. That is the bigger identity win long-term, but it needs a new asset pipeline and a plot fit — not one pass.

## Confidence

- **High** on A-01, A-02, A-03, A-04, A-06: greps and file reads give exact lines; luma and bounding-box numbers are reproducible-cheap (same PNGs, same crop boxes, PIL only). The visual read (empty dark frame, tiny cast, no ink contour) is directly visible in the eight committed captures.
- **Medium** on A-05: the GLB swap is a proposal; I did not test how the 1.85–2.13 m keeper models dress into the 12.4 m-away cine camera or their material response at exposure 1.45. The procedural rigs are certain; the fit is inferred.
- **Medium** on A-07: plate content and the absence of a Mädchen GLB are verified; whether a training-yard plot fits inside `SOVEREIGN_BOUNDS` was not surveyed.
- **Low** on the exact mean-luma targets in the acceptance list (≥ 28 / ≥ 30): they are derived from the measured before-state and the reference overview (28.9) / offices (40.9); the implementer should treat them as a floor, not an artistic ceiling.
- **Unverified:** I did not launch the app, run any E2E, take a fresh screenshot, run `npm run lint`/`npm test`/`npm run build`, measure draw calls, or inspect the live WebGL canvas — every number here comes from the committed PNGs and source at rest. No Blender/GLB validation was run. `world-perf-budget.mjs`, `domus-ceremonies.mjs` and `eugenics-cinematic.mjs` were read only at the grep level, not executed. The other `CinematicOverlay`-using scenes were not audited for the vignette rule. The third Mädchen plate was not opened. The working tree already had unrelated modifications before this review (e.g. `docs/civic-art-direction.md`, `src/App.tsx`, `src/components/EugenicsExperiment3D.tsx`); I did not touch them.
- Read-only footer: **Only file written is this report. No app/tests/other docs/git changes.** (PIL crops were written to `/tmp` only.)

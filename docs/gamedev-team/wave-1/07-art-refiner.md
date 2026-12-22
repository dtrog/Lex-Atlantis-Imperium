# Wave 1 — Art Refiner Review

> **Seat:** Art Refiner / hands-on visual polish · **Wave:** 1, review only · **Date:** 2026-12-21
> **Question:** what concrete, low-risk visual refits make the living city read sharper and richer — especially the Basilica, Asylum Isle, arena, skyline, labels and Blender assets — without adding a screen overlay or breaking the software-WebGL tier?

## Verdict

**Good bones, one repair pass away.** The Blender assets are in good shape (all four GLBs are audited, hashed and grounded; 22,112-tri quarter; 15–17k-tri characters), the palette is coherent and the geometry-edge ink outline is the right idea. What is holding the **screenshots** back is not a lack of content — it is six small, local mistakes:

1. the Basilica's vault ribs are rotated into a horizontal "golden harp" and its rose window floats in mid-air (AR-01, AR-02);
2. the label atlas is 320 px and hard-crops text mid-word, and ~30 plates stack over the overview (AR-05, AR-06, AR-07);
3. the Asylum camera sits **inside** the arena spectator ring, so a hexagon-headed spectator fills the foreground (AR-09);
4. the Examinator nameplate is clipped off the top-left of the vetting shot (AR-10);
5. the quarter's emissive strengths (4.5–6.0) tone-map every window to pure white (AR-12);
6. the Asylum's six actors and gate posts stand 20 cm sunk in its court, and the gate lanterns are buried inside the lintel (AR-13).

None of these needs a new asset, a new system, a post-processing pass or a screen overlay. Almost all live in `src/components/ImperiumWorld3DView.tsx` and are constants, rotations or one helper. Everything quoted below was measured read-only (source lines, GLB JSON stats, Node-`three` projection at the captured camera pose and 1158×720 canvas, `fov 44`) — nothing was re-rendered.

**Priority strip — P0 (breaks a committed screenshot):** AR-01, AR-02, AR-05, AR-06, AR-08, AR-09, AR-10, AR-12. **P1 (cheap polish, same file):** AR-03, AR-04, AR-07, AR-11, AR-13, AR-14. **P2 (measured/perf, not in this bundle):** AR-15, AR-16. **Keep as-is:** the GLBs, the ink-edge approach, the eclipse, the density splits — see *Do not touch*.

## Evidence inspected

- `src/components/ImperiumWorld3DView.tsx` (3,643 lines) — whole scene-setup block 804–1990 (renderer, lights, materials, ocean, palace, skyline, eclipse, Basilica, domus, arena, offices, posts, **Asylum Isle**, GLB loaders); `createLabelSprite` 137–178; `LANDMARK_CAMERAS` 180–195; ink outline 983–1002; `addDynLabel` 2270–2304; dynamic rebuild 2320–2560; animation loop 2792–2840; landmark jumps 3016–3062.
- Screenshots, read with `read_image` and zoomed with `sips` into `/tmp/artref` (repo untouched): `civic-role-quarter-live.png` 1440×1120, `civic-quarter-world-live.png` 1158×720, `asylum-isle-live.png` 1147×720, `vetting-in-world-live.png` 1440×900, `civic-role-panel-live.png` 1440×900 (no 3D in frame).
- Blender: `scripts/blender/civic_quarter.py` (955 lines; materials 281–322, builders 331–648), `scripts/blender/civic_characters.py` (2,565 lines; `CHARACTER_SPECS`, static-display contract), `docs/blender/civic_quarter_manifest.json`, `docs/blender/civic_characters_manifest.json`, `public/models/*.glb`, `docs/visuals/*.png` previews.
- Read-only GLB parse (plain Node): triangle counts, PBR/emissive factors, `doubleSided`, accessor bounds. **All four sha256 hashes match their manifests.**
- Docs/tests: `docs/civic-art-direction.md` (ink rules 24–44; Basilica/Asylum/arena 74–108; software tier 112–116), `tests/e2e/civic-role-open-world.mjs` (Asylum assertions 239–266), `tests/e2e/vetting-in-world.mjs`, `src/game/world3dOfficesUi.test.ts` (source-pinned strings that must survive).
- Not run: browser, SwiftShader timing, Blender. No repo file other than this report was written; `git status` shows only the pre-existing wave work plus this file.

### Anchor numbers

- **Quarter** `civic_quarter.glb`: 413 mesh nodes, 22,112 tris, 11,860 verts, 1,332,264 B, 11 materials in the GLB (manifest claims 13 — see last paragraph); `MAT-CQ-Brass` alone is 7,936 tris; 413 closed shells, audit pass, hash match.
- **Characters**: Examinator 218 parts / 15,042 tris / 10 mats / 2.91 m incl. spear · Markus 255 / 16,746 / 12 / 2.118 m · Citizen 227 / 15,708 / 14 / 1.856 m; all `auditVerdict: pass`, grounded at z = 0.
- **GLB material facts**: 47/47 materials are `doubleSided: true`; 1,113 GLB meshes in total (413 + 218 + 255 + 227); emissive strengths in the quarter = WindowWarm 4.5, HoloCyan 5.7, LanternAmber 5.0, HoloViolet 3.8.
- **Small parts**: 134/218 Examinator, 218/255 Markus, 157/227 citizen and 17/413 quarter mesh primitives have a local bbox diagonal < 0.2 m — all of them also get an ink-outline `LineSegments`.
- **Labels**: atlas 320×84, `bold 21px Cinzel` / `15px JetBrains Mono`, sprite 2.35 × 0.62 world units, `depthTest: false`, `renderOrder = 10`; 15 static plates (8 call sites incl. office/post loops) plus up to ~19 dynamic plates at full state.
- **Camera arithmetic** (captured pose, fov 44, 1158×720): overview Asylum centre NDC x 0.96 → hall 1.15 → tower 1.25; `asylum` camera 3.50 m from `ARENA_CENTER_WORLD` vs a 5.27 m spectator ring; vetting plate box x −127…418, y −28…124; sampled overview landmarks span x −0.88…1.25.

## High-value refinements

Tier legend: **Both** = same edit helps hardware and software WebGL; **HW only** / **SW only** = the code path exists only on that tier. All line numbers are current `ImperiumWorld3DView.tsx` unless stated.

### P0 — breaks a committed screenshot (do first)

| ID | Area | Exact change | Intended result | Cost / risk | Tier |
| :--- | :--- | :--- | :--- | :--- | :--- |
| AR-01 | Basilica · vault | 1326–1335: delete `rib.rotation.x = Math.PI / 2` and `rib.rotation.y = Math.PI / 2`; set `rib.position.set(0, 2.96, i * 0.92)`. `TorusGeometry(2.55, 0.05, …, Math.PI)` is already the upper XY semicircle. | Five **transverse gothic arches** spring from the column capitals, crown y = 5.51. Today they are five coplanar YZ hoops at y = 3.5 spanning z −4.39…+4.39 — the "golden harp" fan over the apse instead of a vault. | 2 lines; same triangle count; no test pins. | Both |
| AR-02 | Basilica · apse | After 1339 (`roseGroup.position.set(0, 2.75, -3.2)`) add — in `councilCenter`-local coords — a basalt apse wall `BoxGeometry(4.6, 4.3, 0.3)` at `(0, 2.3, -3.5)` plus a marble cornice `BoxGeometry(4.9, 0.14, 0.4)` at `(0, 4.52, -3.5)`; `receiveShadow = receiveShadow`. Leave the rose at z −3.2 in front of it (its back is −3.28, wall front −3.35). | The rose window reads as a **window in the far wall** of a nave, not a floating medallion above the BFT core. | 2 meshes (~100 tris); no logic. | Both |
| AR-05 | Labels · sharpness | `createLabelSprite` 142–176: make the canvas 640×168, call `ctx.scale(2, 2)` after `getContext` and keep all drawing in 320×84 units; keep `sprite.scale.set(2.35, 0.62, 1)`. Optionally `texture.minFilter = THREE.LinearFilter`. | Text stays crisp when a plate is drawn wider than its atlas. In `vetting-in-world-live.png` the Examinator plate is ~545 px wide from a 320 px texture (1.7× upscale); the new vetting camera (AR-10) makes it 423 px; a 640 atlas downsamples both. | One function; ~30 labels × 0.43 MB ≈ 13 MB VRAM (vs 3 MB). No per-frame cost. | Both |
| AR-06 | Labels · text fit | 158 and 163: replace `title.slice(0, 24)` / `subLabel.slice(0, 30)` with width-aware fit — shrink 21 px / 15 px by 1 px until `ctx.measureText(text).width <= 296`, then ellipsise. Re-fit once on `document.fonts.ready` so Cinzel/JetBrains metrics apply. | Ends mid-word crops: the Asylum shot literally reads **"Speculum Mentis · Panopticon W"**; `Concilium · BFT Holo & Frozen Law` loses "Law", `MORS VEL GLORIA · THE MOB IS WATCHING` loses "ATCHING", `Vetting Agent · Trial of Spirit` loses its final "t". | ~15-line helper; one file. | Both |
| AR-08 | Cameras · overview | 184: `pos: [2.5, 26, 36], target: [2.4, 1.0, -4.2]` (was `[0, 22, 30] → [0, 1.3, -4.6]`). Projected NDC x −0.83…0.92, Basilica ribs at −0.83, Asylum tower at 0.92. | The default hero frame **includes Asylum Isle**. Today its centre is at NDC x 0.96, hall 1.15, tower 1.25 — everything east of the court rim is off the right edge of the canonical 1440-wide capture. | 1 line; scene ~10 % smaller; still well inside `maxDistance 58`. | Both |
| AR-09 | Cameras · asylum | 193: `pos: [14.6, 5.4, 2.0], target: [22.0, 2.8, 2.0]` (bridge axis). New camera is 6.08 m from `ARENA_CENTER_WORLD` (10.2, 0.16, 6.2); old `[13.2, 4.4, 8.0]` is **3.50 m** from it, inside the 5.27 m spectator ring (1528–1546). | Kills the ~70 px yellow **hexagon spectator head + cone torso** at the bottom centre of `asylum-isle-live.png`; the gate frames the mirror; in canvas y, the label lands ~83, mirror ~422, court ~643. Twin spire tips may crop (as now). | 1 line; eyeball the regenerated capture. | Both |
| AR-10 | Cameras · vetting | 192: `pos: [1.4, 3.39, 4.42]`, target unchanged (`[-0.85, 1.4, 0.5]`) — pull back 1.1 m along the view ray. Verified plate box x 30…453, y 61…175 (was x −127…418, y −28…124). | The Examinator plate ("Examinator-III / Vetting Agent · Trial of Spirit") fits fully in frame. Today its left edge is off-canvas and its title line is above the canvas top, so the shot shows only **"g Agent · Trial of Spirit"**. Examinator stays left of the 42 % speech column. | 1 line; check the hero stays in frame. | Both |
| AR-12 | Quarter · emissives | In the `quarterLoader.load` traverse (2008–2021), clamp `emissiveIntensity`: `MAT-CQ-WindowWarm` 4.5→~2.0, `MAT-CQ-HoloCyan` 5.7→~2.2, `MAT-CQ-LanternAmber` 5.0→~2.2, `MAT-CQ-HoloViolet` 3.8→~2.4. Source of truth: `civic_quarter.py` 291–322 (`4.5` / `6.0` / `3.8` / `5.0`) + rebuild if a Blender slot is open. | Windows regain **honey-gold** hue instead of clipping to pure white; the clock medallion and obelisk halo read cyan; the lantern stays amber. Applies to hardware ACES and software NoToneMapping alike. | ~4 lines in the existing traverse (no rebuild) or 4 constants + rebuild. | Both |

### P1 — cheap polish, same file, same pass

| ID | Area | Exact change | Intended result | Cost / risk | Tier |
| :--- | :--- | :--- | :--- | :--- | :--- |
| AR-03 | Basilica · BFT core | 1394 sets `bftCore.position.set(0, 1.85, -1.15)`, but 2800 overwrites `bftCore.position.y = 1.65 + Math.sin(...) * 0.1`. Change the base in 2800 to `1.85` (or set 1394 to 1.65). | The new 1.85 height actually takes effect; no silent dead constant. | 1 number; not pinned by tests. | Both |
| AR-04 | Basilica · banners | 1386–1391: the two banners at y 1.55 (bottom 0.875 m) have no pole. Add a brass `CylinderGeometry(0.03, 0.045, 2.1)` at `(bx, 1.19, 1.6)` behind each cloth (or drop the cloth to the floor). | Removes two **floating crimson rectangles** beside the nave. | 2 small meshes. | Both |
| AR-07 | Labels · overview clutter | Tag each sprite at creation (in `addStaticLabel` 969–981 / `addDynLabel` 2270–2287) as **district** (Basilica, Asylum, arena), **venue** (5 offices, 3 posts, GLB characters) or **actor** (everything dynamic). On `controls` `change` (and after a dynamic rebuild) hide venue+actor when camera→sprite distance > 18 m; keep the 3 districts and scale them ×1.8 when > 28 m (their 2.35 m sprite is only ~45 px at the overview distance). | The overview stops stacking ~30 plates over the Basilica nave and BFT core; the 5 office plates that cover the rose window and each other drop out; the remaining 3 district signs stay readable. Close-up landmark views unchanged. | ~35 lines + registries; no per-frame work if hooked to `controls`; rebuild must re-apply. | Both |
| AR-11 | Vetting · palace steps | 1083–1085: make `palaceSteps` `marbleMat` instead of `brassMat`, and add a thin brass nosing (`BoxGeometry(3.6, 0.06, 0.12)` at the front lip, y 0.56, palace-local z 4.3). | Removes the flat `#d4a44a` slab that fills the lower right of `vetting-in-world-live.png` (top face projects to ≈829–1475 × 317–542 page px) and restores the rule "gold is warmth, never a flat yellow". | 2 meshes; no logic. | Both |
| AR-13 | Asylum · four small fixes | (a) delete the duplicate `addStaticLabel(medicusRig.root, 'Medicus Animi', …, 2.15, …)` at 1948 — the district plate 1929–1935 already names him; (b) move the octahedron lanterns 1899 y 3.12 → 3.46 (above the lintel top 3.21) and lower the brass caps 1896 2.84 → 2.72 so they show below the lintel underside 2.79; both are currently fully inside `gateLintel` (2.79–3.21, z ±1.45, x −3.225…−2.675); (c) add +0.2 to the six actor roots (1946, 1962, 1980) and gate posts (1893) — the court top is y 0.2 (1744), so they stand 20 cm sunk; (d) move banners 1906–1908 z ±1.1 → ±1.55 so they stop covering the outer barred lancets at z ±1.05. | One plate instead of two over the Speculum; the documented cyan gate lanterns actually visible; characters stand **on** the court; windows not occluded. | 4 constants + one delete. | Both |
| AR-14 | Arena · crowd | 1528–1546: hardware head `SphereGeometry(0.125, 8, 6)` (now 6×5 → hexagons) and index scale `spectator.scale.setScalar(0.92 + (i % 3) * 0.07)`; keep 22/12 count and the `i % 4 === 0` marble / `i % 5 === 0` lit-head rules. | Kills the faceted-ball silhouette at close range and breaks the clone row without touching the documented density. | 2 lines; software keeps 6×5. | Both |

### P2 — perf / measured (separate change, not in this bundle)

| ID | Area | Exact change | Intended result | Cost / risk | Tier |
| :--- | :--- | :--- | :--- | :--- | :--- |
| AR-15 | Ink outlines · coverage/perf | 992–1001: inside `addInkOutline` skip meshes whose bounding-sphere radius is tiny (`geometry.computeBoundingSphere()`; e.g. < 0.12 m), or outline only the largest parts per GLB. The 509 character primitives under 0.2 m (above) are the bulk. | Stops rivets/studs turning into sub-pixel gold line noise at distance; removes ~500 `LineSegments` draws from the 1,113 GLB meshes (each also adds an extra draw). | ~8 lines; hardware-only path already (`isSoftwareGl` early return at 993). | HW only |
| AR-16 | Software sharpness | 828: `isSoftwareGl ? 0.75 : …` → `1.0` for the same 1158×720 canvas (0.47 → 0.83 MP). The adaptive cooldown `computeSoftwareGlCooldownMs` (`worldSimulators.ts:73–78`, 80–220 ms) already absorbs frame cost. | Removes the 0.75× upscale softness in software-tier captures (the soft label/edge look of the Asylum/quarter shots is consistent with this). | 1 number, but **measure** SwiftShader frame time first; fall back to 0.9 if E2E slows > 25 %. | SW only |

### Second tier — cheap, can ride along

- **AR-17** — 2341–2357: pass `cloakColor` / `armorColor` / `scale` to the autonomous-citizen `buildArticulatedHumanoid` call from a 3-entry muted palette by `idx % 3` (options already exist; 7 agents today use archetype defaults).
- **AR-18** — 1229–1242: derive skyline window rows from height (`Math.max(2, Math.round(tower.h / 3.1))`; currently 3 rows for every h 7.4–13.5) so the 8 towers stop being copy-paste.
- **AR-19** — all 47 GLB materials are `doubleSided: true`; set `side = THREE.FrontSide` in the four loader traverses (every mesh is a closed, outward-normal shell per audit). No visual change; less backface fill, mostly a software win.
- **AR-20** — optional future detail: a small procedural `CanvasTexture` ink-paper "frozen law" plate for the rose window / gold inlay (no image asset). Not needed this pass.

## Screenshot issue list

- **`civic-role-quarter-live.png` (overview, 1440×1120)**
  - P1 — **Asylum cut**: centre ndc x 0.96, hall 1.15, tower 1.25; only the western rim and half an arc show at the right edge (AR-08).
  - P1 — **label stack**: the five office plates (Eugenicist … Libitinarius) sit on the Basilica nave / rose window; the three Civic Post plates and the citizen plates collide at centre; every sprite is `depthTest: false` (172) so it paints through geometry.
  - P1 — **Basilica**: golden fan of five coplanar ribs, floating rose window, two floating crimson banners (AR-01/02/04).
  - P2 — **white windows**: quarter `WindowWarm` emission 4.5 clips to `#fff`; the clock reads blank white; cyan bands / obelisk halo are pale (AR-12).
  - P3 — isle rim and bottom corners are dark navy-on-navy; the left skyline is nearly lost in fog. Acceptable atmosphere — do not add lights; AR-08's framing alone brings the Asylum rim in.
- **`civic-quarter-world-live.png` (forum camera, 1158×720)**
  - P2 — same emissive clipping (white windows / near-white medallion / pale cyan halo).
  - P3 — four cypresses are identical 3-tier cones; the quarter has no district nameplate of its own (optional `Civic Quarter` plate at the obelisk, AR-07).
  - Good: gate, obelisk, clock hall, braziers, lanterns and plaza inlay all read — don't rework.
- **`asylum-isle-live.png` (1147×720)**
  - P1 — **spectator in the foreground**: pale hexagon head + dark cone torso (~80 px) at bottom centre; camera 3.50 m from arena centre vs a 5.27 m ring (AR-09).
  - P1 — **duplicate plate**: `ASYLUM · MEDICUS ANIMI` (top) + `MEDICUS ANIMI · Psychiatrist · Panopticon` across the Speculum face; the lower plate is redundant and covers the mind-web (AR-13a).
  - P2 — subtitle hard-cropped to **"Speculum Mentis · Panopticon W"** (AR-06); atlas only 320 px (AR-05).
  - P2 — six actors + gate posts at y 0 on a court whose top is y 0.2 (20 cm sunk); lanterns/caps hidden inside the lintel (AR-13b/c); the two banners cover the outer lancets (AR-13d).
  - P2 — the hall is near-black outside the cyan window slots; the only relief light is the hardware-only `asylumGlow` point light (1841–1845). Don't add a software light — camera move + visible lanterns are the cheap fix.
- **`vetting-in-world-live.png` (1440×900)**
  - P1 — **clipped nameplate**: plate box projects x −127…418, y −28…124 → title above the canvas; the shot shows only **"g Agent · Trial of Spirit"** (AR-10 + AR-05/06).
  - P1 — **brass slab**: `palaceSteps` top face fills the lower right behind the balloon (AR-11).
  - P2 — the 0.14 m cyan ley strip runs under the camera as a flat `#3ee8d2` wedge at bottom right; narrow the strip to ~0.1 or lift the vetting target slightly so it reads as a line.
  - P2 — the sovereign's head is a bare 10×10 sphere with a laurel (`rigFactory.ts:1683–1697`) at 1.8 m from the lens: reads as a bald beige ball next to the 15k-tri Examinator. Cheap lift: 12×10 cranium for `sovereign` or a brass brow-band — not in the Wave-2 bundle.
  - Good: the Examinator GLB and left-column composition are strong; keep the 42 % speech column.
- **`civic-role-panel-live.png`** — no 3D in frame; nothing for this seat.

## Do not touch

- **The three character GLBs** — `examinator_iii` 218 parts / 15,042 tris, `markus_vellus` 255 / 16,746, `civic_citizen` 227 / 15,708; 10/12/14 materials; `auditVerdict: pass`; hashes match `civic_characters_manifest.json`; grounded (z min 0.0), heights 2.91 incl. spear / 2.118 / 1.856; deterministic generator. No re-export, no rig, no texture pass.
- **`civic_quarter.glb` geometry** — 413 meshes / 22,112 tris, audit pass, hash matches. Tune the 4 emission constants only; do not rebuild geometry for detail.
- **`addInkOutline`'s approach** (986–1002): EdgesGeometry at 26°, 0.68 opacity, `depthWrite: false`, hardware only. Do not replace it with EffectComposer, an outline pass, CSS vignette or screen wash — art direction explicitly bans a screen layer.
- **The eclipse** (1255–1286): unlit, `fog: false`, disc + rim + halo — keep.
- **Density splits** (`isSoftwareGl` branches): 90 vs 300 motes, 12 vs 22 spectators, 22 vs 48 torus segments, basic vs emissive materials, point lights hardware-only. Keep parity; do not add lights to the software path.
- **Palette constants** 912–916 and the 0x090b12 background / 0x241912 ground bounce — they match the documented palette; only the GLB emissive strengths are off.
- **`offices` camera and source-pinned strings** in `src/game/world3dOfficesUi.test.ts` (e.g. `offices: { label: 'Doctrinal Offices', pos: [0, 7.2, 13.5], target: [0, 0.4, 2.6] }`, the office `addStaticLabel(...)`, the sigil torus literal). Leave those lines byte-identical.
- **Arena counts** (4 blood pools, 8 pennants, 22/12 silhouettes) and the **vetting overlay's** 42 % column — documented design; only vary the individuals (AR-14).
- **The determinism contract** in both Blender generators (no random/seed/wall-clock): any variation must be index-derived.
- **Already good, keep:** the Blender character previews (`docs/visuals/character_*_preview.png`), the quarter hero/aerial renders, the palace holo globe + rings, the arena's blood/pennant/spectator layer, and the gold serif nameplate style itself (it is the text metrics that need fixing, not the look).

## Wave-2 task

### W2-AR1 — "Basilica, framing & nameplate repair" (one file, one sitting)

**File(s):** `src/components/ImperiumWorld3DView.tsx` only. Optional follow-up when a Blender slot is free: `scripts/blender/civic_quarter.py:297,305,313,321` emission constants + the documented rebuild (updates GLB, manifest and previews together).

**Edits, in order**
1. **Basilica (AR-01…04):** remove both rib rotations and spring the ribs at y 2.96; add the 4.6 × 4.3 apse wall + cornice behind the rose at z −3.5; change the 2800 BFT-core base to 1.85; add the two banner poles.
2. **Nameplates (AR-05, AR-06; stretch AR-07):** 2× label atlas + `ctx.scale(2, 2)`; width-aware fit + ellipsis (re-fit after `document.fonts.ready`); add the district/venue/actor LOD gate if time allows — the Asylum and overview captures are the acceptance targets.
3. **Cameras (AR-08, AR-09, AR-10):** overview `[2.5, 26, 36] → [2.4, 1.0, -4.2]`; asylum `[14.6, 5.4, 2.0] → [22.0, 2.8, 2.0]`; vetting `pos [1.4, 3.39, 4.42]`, target unchanged.
4. **Vetting foreground (AR-11, AR-12):** marble steps + brass nosing; clamp the four quarter emissives in the existing loader traverse (WindowWarm ~2.0, HoloCyan ~2.2, LanternAmber ~2.2, HoloViolet ~2.4) — do it in TSX so no GLB rebuild is needed.
5. **Asylum (AR-13) + spectators (AR-14):** delete the medicus root plate; lift lanterns to 3.46 and lower caps to 2.72; +0.2 y on the six actor roots and gate posts; banners z ±1.55; hardware spectator sphere 8×6 + index scale.

**Acceptance (show evidence in the completion note)**
- `npm run lint` clean; `./node_modules/.bin/tsx --test src/game/world3dOfficesUi.test.ts` still green (pinned office camera/strings untouched).
- `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/civic-role-open-world.mjs` and `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/vetting-in-world.mjs` rerun; screenshots regenerate; non-blank and `nonBackgroundRatio > 0.08` assertions unchanged; no new console warnings.
- New `asylum-isle-live.png`: no foreground spectator, one MEDICUS ANIMI plate, full "Speculum Mentis · Panopticon Ward", two cyan lanterns on the gate, feet on the court.
- New `civic-role-quarter-live.png`: Asylum inside the right edge; Basilica reads as arched nave + apse + rose; no white-clipped windows; label stack gone (or at least the office plates no longer cover the rose).
- New `vetting-in-world-live.png`: full Examinator plate inside the canvas, no flat brass slab, subtitle not cut.
- **SwiftShader smoke:** `SWIFTSHADER=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/civic-role-open-world.mjs` completes non-blank, and no frame-time regression > 25 % (keep `pixelRatio` at 0.75 in this PR; AR-16 is separate). No `EffectComposer` / post-process / CSS overlay / filter; no new light on the software path; no `offices` camera change; no GLB triangle change.

**Rollback:** single file; every item is a constant, one block or one helper, so the blocks revert independently.

## Confidence

**High** — AR-01, AR-02, AR-05, AR-06, AR-08, AR-09, AR-10, AR-12, AR-13b: defect and fix are proved by source plus arithmetic quoted above (rib world-space endpoints, label NDC boxes, arena distance, exact `slice(0,30)` outputs, emissive factors and GLB accessor bounds). AR-03 (BFT y overwrite), AR-04 (banner bottom 0.875 vs floor 0.28) and AR-13c (court top 0.2 vs actor y 0) are plain code facts.

**Medium** — AR-07 (the LOD rule is a design choice; thresholds/tiers should be eyeballed), AR-09 framing details (spire-tip crop, gate proportion), AR-11 (marble + nosing is a judgement call), and the visual magnitude of the emissive clamp (2.0–2.4 derived from ACES/NoToneMapping behaviour, not rendered here).

**Not verified** — no browser render, no SwiftShader timing, no Blender run; the committed screenshots' tier is unknown (if they came from the software path, the 0.75 DPR at line 828 contributes to their softness — AR-16). Projections assume the captured `fov 44`, 1158×720 canvas and current `LANDMARK_CAMERAS`. Confidence would rise with one post-edit E2E and a side-by-side capture set.

**Data hygiene** — `docs/blender/civic_quarter_manifest.json` lists 13 materials but the GLB holds 11: `MAT-CQ-Floor` and `MAT-CQ-Plaster` never appear in the GLB (`Plaster` is defined at `civic_quarter.py:286` and never assigned; `Floor` is not defined at all). Manifest-only drift, no visual impact — regenerate the material list from the GLB at the next rebuild. All other manifest numbers (objects 413, verts 11,860, tris 22,112) match the GLB.

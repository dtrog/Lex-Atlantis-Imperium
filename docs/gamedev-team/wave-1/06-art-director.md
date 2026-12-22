# Wave 1 — Art Director Review

> **Seat:** Art Director · **Wave:** 1, review only · **Date:** 2026-12-21
> **Question:** does the walkable 3D Atlantis read as *ink-woodcut neo-Roman cyberpunk* — the world of the 97 plates — or as dark low-poly? What exactly must change, and what is the next district's visual concept?

## Verdict

**Not yet — it reads as a dark low-poly diorama with neon accents: Roman, occasionally gothic, almost never woodcut.** The ingredients are on-brief: basalt, brass, crimson, cyan holo, the blood-red eclipse, gothic spires, the gold-and-black Examinator. What is missing is the **rendering grammar** the plates live on — several tones of lit stone, a contour with weight, hatched shadow, candle-warm pools, street-level density, and a camera that looks *at* a city instead of *down* on a board.

Two facts drive the verdict.

1. **Every committed screenshot is the tier with the look switched off.** The docs' own repro runs with `SWIFTSHADER=1` (`docs/civic-art-direction.md` §VII). That path returns before adding any ink outline (`ImperiumWorld3DView.tsx:993`) and skips shadows, PMREM environment, ACES tone mapping, fog, the coloured point lights, antialiasing, and renders at `pixelRatio 0.75` (809–904, 828). The doc calls "the full-fidelity tier … the reference" (112) — but no full-fidelity capture is committed. The only evidence we can review *is* dark low-poly.
2. **Even with those features on, the plan is a tabletop.** The walkable world is a 42 × 38 m plot; the palace hall is 5.6 m wide, the arena ring 9.7 m across, the "far" skyline roughly 10–30 m past the island edge. The overview is a 31°-down map with a 62.5% empty top third and the eclipse 21 px below the canvas top. The plates are eye-level, deep, crowded.

**Score: 1.66 / 5 weighted — 33 / 100.** Strongest frame: the Examinator close-up (`vetting-in-world-live.png`), the only shot with a focal subject, a depth story and a real material (black-and-gold GLB, cyan visor, crimson cape, speech balloon). Weakest: Asylum Isle (86.4% deep ink; the mirror behind a column screen; the doctor's nameplate over his face). Best asset: the Blender Civic Quarter previews (`docs/visuals/civic_quarter_hero.png`, `civic_quarter_aerial.png`) — a proper key/fill rig and emissive windows make the same kit look good; the runtime gives it none of that.

**One-line priority:** P0 = **Hero Frame pass** — labels off the canvas, eye-level cameras, a readable value key, one full-tier capture; P1 = ink as a three-weight system, brass/bronze truth, skyline/sky, characters; P2 = street density and the next district (The Marble).

## Evidence inspected

- **Screenshots (read at native size; pixels decoded with `tests/e2e/png-diff.mjs:decodePng`):** `civic-role-quarter-live.png` (1440 × 1120; visible canvas 1158 × 730, overview), `civic-quarter-world-live.png` (1158 × 720, Civic Quarter & Forum camera), `vetting-in-world-live.png` (1440 × 900; canvas 1158 × 683 incl. overlay), `asylum-isle-live.png` (1147 × 720), plus `civic-role-panel-live.png` (1440 × 900) for the chrome below the world.
- **2D plates (12 opened):** the nine named in the brief (`title_bg`, `palace_throne_holograms`, `gladiator_duel_spectacle`, `lore_culture_amphitheatre`, `lore_doctrine_basilica`, `lore_medicus_animi_asylum`, `lore_state_control`, `citizens_houses_promenade`, `rival_leaders_cabal`) and three next-district candidates: `lore_tavern_vice_domus`, `lore_chemist_vice_vaults`, `lore_libitinarius_mortuary`.
- **Previews:** `docs/visuals/civic_quarter_hero.png`, `docs/visuals/civic_quarter_aerial.png`; `docs/blender/civic_quarter_manifest.json` (413 objects, 22,112 tris, bounds 12.55 × 11.27 × 8.27 m, 13 materials).
- **Code:** `src/components/ImperiumWorld3DView.tsx` — camera table 180–195, renderer tier 809–904, label sprite 137–178, 969–981, ink 983–1002, palette/lights 912–945, geometry 1004–1251, label call-sites 1403/1566/1678/1725/1929/1948/2097 and 2155, dynamic labels 2280–2560, HUD 3070–3255; `src/components/world3d/worldSimulators.ts` (`SOVEREIGN_BOUNDS`); `tests/e2e/civic-role-open-world.mjs` (landmark capture 226–260, `SWIFTSHADER` flag 32); `tests/e2e/app-driver.mjs:1277–1291` (`captureCanvasPng` is a CSS clip).
- **Docs:** `docs/civic-art-direction.md` (all 286 lines), `docs/artwork-gallery.md` (plate index; 22–23, 130–137, 169–176, 199–212), `docs/gamedev-team/README.md`, `docs/gamedev-team/wave-1/05-storyteller-lore.md` (next-district siting).
- **Measurements (mine, this review only):** PNG decode on the canvas crops; plates cropped to their inner art (5.5% / 7% border). No code, tests or screenshots were modified. No build or test was run.

| Frame (canvas) | Mean L (0–255) | Deep ink L<28 | Bright L>150 | Row-step edge* |
| :--- | ---: | ---: | ---: | ---: |
| Overview, `civic-role-quarter-live.png` | 27.2 | 76.9% | 1.4% | 3.5% |
| Civic Quarter & Forum | 43.7 | 58.2% | 6.8% | 2.8% |
| Asylum Isle | 22.4 | 86.4% | 1.4% | 2.4% |
| Trial of Spirit (canvas incl. overlay) | 41.2 | 57.3% | 4.7% | 4.3% |
| **11 plates, inner art** (range) | **46.6–84.3** | **7.2–35.7%** | **1.0–10.6%** | **9.3–21.0%** |

\* Row-step edge = share of pixels whose luma differs by > 22 from the pixel above — a densitometry proxy for linework/detail, not a perceptual score. 11 plates = the nine requested + `lore_tavern_vice_domus` + `lore_libitinarius_mortuary`. Also: 62.5% of the overview's top third and 25.6% of the whole canvas are within ±6 RGB of the `#090b12` background; the eclipse rim starts 21 px (2.9%) below the canvas top.

## Scorecard

The same 10-row rubric scores the current world and gates every new environment. It is judged on the committed capture, not on the prose. Weights in brackets; current weighted total **26.5 / 80 = 33 / 100 (1.66 / 5)**.

| # | Criterion (weight) | Now | A 4–5 looks like |
| :--- | :--- | ---: | :--- |
| 1 | Ink grammar — contour weight, crease, hatching [×2] | 1.5 | 2–3 px screen-constant contour on every hero; crease hierarchy; visible hatch on ≥ 30% of stone; ink visible on the captured tier |
| 2 | Value & light — midtone stone, key/fill, warm/cool, contact [×2] | 1.5 | Mean L 45–80, deep ink 15–40%, bright 3–10%; one warm pool + one cyan focal per frame; every actor/building has contact |
| 3 | Silhouette & skyline — gothic verticality, iconic in 5 s [×1.5] | 2.0 | 5 distinct silhouettes in a squint; no repeated cone-roof row; a far skyline layer; a cathedral mass |
| 4 | Palette & material truth — brass/bronze/cloth/stone [×1.5] | 2.0 | ≥ 60% blue-grey stone; no saturated non-emissive face > 4 m²; brass only as trim; crimson on cloth; windows with tracery |
| 5 | Composition & camera [×2] | 1.5 | Eye height 2.2–3.7 m for landmark cameras; foreground/mid/background; eclipse in frame with ≥ 8% headroom; a 1.8 m human ruler; focal never blocked |
| 6 | Scale & density — street wall, furniture, crowd, no void [×1.5] | 1.5 | 1.8 m figure, 2.35 m door, 0.17 m riser; ≥ 12 props 0.3–2.4 m per 100 m² of lane; no bare patch > 6 × 6 m; far skyline 60–100 m |
| 7 | Character recognisability [×1.5] | 2.5 | Each class distinct at 20 m by silhouette + accent + prop, no label; no bare sphere heads; Blender heroes are the bar |
| 8 | Label & HUD discipline [×2] | 1.0 | ≤ 8 labels, 0 overlap/clipped, ≥ 11 px, none larger than its entity; 1 contextual card; ≤ 1 slim toolbar; no count strings |
| 9 | Plate motif completeness [×1] | 2.0 | Every cited plate's 2 signature motifs present spatially; checklist signed line by line |
| 10 | Cyber-Roman synthesis — machine + holo linework [×1] | 1.5 | Holo as rings/ticks/runes/beam, not wireframe; ≥ 3 machine/prop details per district; Rome in the structure |

**Ship gate for every new environment / art pass**

- Weighted ≥ 3.6 / 5 (≥ 72 / 100) and **no row below 3**; rows 1 (ink), 2 (value), 5 (composition) and 8 (labels) must each be ≥ 4.
- Capture gates on the 1440-wide canvas crop: mean L 45–80; deep ink ≤ 40% and ≥ 15%; bright ≥ 3%; row-step edge ≥ 8%; top-third near-background ≤ 45%; ≤ 8 labels, 0 overlapping, 0 clipped, min type 11 px; the eclipse fully inside with ≥ 8% headroom.
- A frame fails review if its only capture comes from a tier that disables the named look features with no matching full-tier capture. "It looks better on hardware" is not a pass.
- The plate checklist (table in F8) must be signed; at least two signature motifs per cited plate.

## Art-direction rulings

*Each ruling is prescriptive and testable; the numbers are starting values to validate on capture, not blind edits.*

**R1 [P0] Fix the value key first: lift the stone out of black; reserve black for ink.**
- `scene.background 0x090b12 → 0x0b1220`; add a `BackSide` sky dome (r 90) with `#1b2940` horizon → `#070a12` zenith and three additive eclipse halos (`#c3372c` @0.20 / 0.10 / 0.05; rings 4.9–7.5–11.5) so the wound reads from the overview.
- `basaltMat 0x1e1d26 → 0x2c2a38`; `marbleMat 0x35313d → 0x4a4558`; new `slateMat 0x5c5a68` for cornices; ocean `0x0b1924 → 0x102633`; skyline stays `0x10121d` but gets a `0x263246` rim so it separates from the sky.
- Enable `FogExp2(0x0b1220, 0.010)` on **both** tiers (now hardware-only, 843–845). Target band: mean L 45–80, deep ink 15–40%, bright ≥ 3%.

**R2 [P0] Ink is three marks, not one 1 px hairline.**
- **Contour:** 2.5–3 px screen-constant `#05060b` only on hero silhouettes — palace, arena rim, quarter gate/towers, the three character GLBs. `LineBasicMaterial` is locked to one device pixel; use fat lines (`LineSegments2`) or an inverted-hull pass.
- **Crease:** raise `EdgesGeometry` 26° → 38° so boxes do not show every diagonal; opacity 0.68 → 0.85. **Hatch:** a 256 px tileable `CanvasTexture` of 45° cross-hatch (0.5–1.5 px strokes `#0a0b11`, 12–18% alpha) as the `map` of basalt/marble/roof materials at 0.4 m world repeat — a material map, never a screen wash (README).
- **Tier:** software must draw hero ink — ≤ 6 draw calls, one merged `LineSegments` per hero group; do not outline the 413 quarter objects on SwiftShader. The plates run 9–21% row-step edge density; the frames run 2.4–4.4%.

**R3 [P0] Split brass from bronze; ban the flat mustard dome.**
- `brassTrimMat #c79a45` (metal 0.85 / rough 0.30) for trim and small fittings only (≤ 0.25 m wide); `bronzeMat #7a6138` (metal 0.45 / rough 0.58) for the 1.9 m `palaceDome`, roof ridges and big curved metal. Today `palaceDome` is `brassMat` on a Lambert path: an ~11 m² flat ochre hemisphere that fills the left third of `civic-quarter-world-live.png`.
- Terracotta `0x7c3626 → 0x5c2a22`; the brighter `0x8a3a28` only on ≤ 3 hero roofs. Move crimson to cloth — banners, awnings, sashes (the plates are blue-grey stone with red banners).
- **Quota: no non-emissive saturated face > 4 m².** Saturation is a reward for small things. Windows: 40% dark; the rest a 2:3 lancet module (pointed head, 0.06 m dark mullion, 2 px frame, `#ffd88a` core) plus a 0.35-alpha additive halo quad.

**R4 [P0] Two temperatures, one key — and contact shadows on both tiers.**
- Hardware: warm key `#ffcf8f` × 1.8 from (14, 22, 14); sky hemisphere `#6f9fd0` 0.55 / ground `#241912` 0.8; eclipse-rim directional `#c3372c` × 0.35 from (0, 8, −44); ≤ 3 cyan point lights (palace, forum, asylum) + one arena fire.
- Software: hemisphere 1.55 → **1.05**, sun 2.6 → **1.9** (873–875). The 1.55 sky fill is what flattens the current frames.
- **Contact:** a 64 px radial blob texture `#05060b` @ 0.55, 1.4× footprint, under every actor and prop; a 0.8 m AO strip at wall bases; a 0.35-alpha warm pool decal under each lantern/brazier. Works in Lambert; stops the mannequins floating. Frame rule: **one warm pool, one cyan focal**; everything else in ink.

**R5 [P0] Overview as a poster, not a map; every landmark camera at eye level.**

| Landmark | Now (pos → target) | Starting value |
| :--- | :--- | :--- |
| overview | [0, 22, 30] → [0, 1.3, −4.6] | **[0, 15, 31] → [0, 3.6, −8.0]** — eclipse ≥ 8% headroom, top-third void ≤ 45% |
| forum | [9.7, 8.4, −3.4] → [0, 1.5, −16.2] | **[5.8, 2.8, −6.4] → [0.2, 2.5, −14.0]** — 3/4 at eye height, gate as proscenium |
| asylum | [13.2, 4.4, 8.0] → [21.6, 2.0, 1.6] | **[14.2, 2.7, 2.0] → [21.5, 2.1, 2.0]** — bridge axis through the gate |
| palace | [0, 5.6, 2.8] → [0, 2.5, −5.5] | **[0, 2.9, 0.3] → [0, 3.8, −5.8]** — under the holo globe, spires against the eclipse |
| gladiators | [10.2, 6.2, 13.4] → [10.2, 1.2, 6.2] | **[15.6, 3.5, 10.4] → [10.2, 1.7, 6.2]** — 19° down instead of 35° |
| houses | [−13.8, 5.2, 13.0] → [−8.5, 1.0, 8.2] | **[−11.8, 2.4, 11.2] → [−8.6, 1.6, 8.0]** — a street, not a plan |

- Rule for the rest (councils, domus, offices, rivals, vetting): `pos.y` 2.2–3.7 m, target y 1.4–2.6, FOV 46; keep the Examinator in the left third with the balloon clear. Validate the decimals on capture — the rule matters, the numbers are a proposal.
- Structural cause: the quarter gate faces the palace's 7.6 m acropolis 2 m away, so no straight-on eye-level street shot exists; shoot from the open SE corner at eye height (above) instead of from a 23° drone.

**R6 [P1] Rebuild the skyline as a cathedral cliff; give the horizon air.**
- Replace the 8 identical box + cone towers (3.5–4.8 m wide, 7.4–13.5 m + 4.4–6.8 m spire; 1193–1251) with **two clusters + one landmark**: a cathedral mass behind the palace at z ≈ −34 (nave 6 × 10 m, twin 18 m towers with 8 m spires, buttress fins, gabled transept, rose window) and a west and north cluster of four each. Vary caps — gable, crocketed spire, domed lantern, stair-turret — and add pointed gables and buttress shoulders to every block. Height ladder 10 / 14 / 18 / 24 m.
- **Far layer:** 5–7 flat silhouette cards at 60–100 m in `#0a0f19` @ 90%, fogged. Today the deepest object is ~35 m away.
- **Sky:** a cloud band of 4–6 low-poly `#13203a`/`#1b2940` arcs around the eclipse; target top-third void ≤ 45% (now 62.5%). Roof caps go slate `#2b2f3b`; brass finials only on three hero spires.

**R7 [P1] Give the quarter and the asylum their plates' close-up detail; unblock their focal.**
- **Civic Quarter** (strongest asset — gate, clocktower, holo column): add 6–8 procedural set-dressing props in front of the GLB — 3 crimson awnings (2.4 × 1.4 m), a market stall, 4 banner poles, a low balustrade, a cypress bed; a row of 6–8 crystal obelisks (cyan, 1.2–2.4 m) at the gate; a bridge arch; cobbled paving (R9). Replace the white box windows with the lancet module (R3).
- **Asylum Isle:** the 2.6 m columns at r 3.1 and the 2.75 m watcher ring cage the 0.82 m mirror. Move columns to r 3.65 and 2.2 m height; ring y 3.14 → 2.95; mirror r 0.82 → 1.05, centre y 2.42 → 2.8 on a 0.15 m dais; put the Medicus in front of the mirror, not behind the gate post. Make the 8 watcher octahedra r 0.14 → 0.24 with a dark pupil disc and brass iris ring; add the plate's tripod/gear/lens machine and a 1.6 m rune band (R11).
- **Arena:** the 22 spectators and 8 pennants exist but are invisible at overview; bring the front rows to ~50 instanced silhouettes, add 3 large (1.6 m) banners and 2 braziers with a flame quad and a warm pool.

**R8 [P0] Label budget: ≤ 8 labels, DOM-rendered, collision-solved; put names on stone.**
- **Delete the 35 sprites.** 15 static (basilica, PANEM, 5 offices, 3 posts, asylum, medicus, examinator, markus, citizen) + up to 20 dynamic (imperator, 7 agents, domus, arena, spouse, 4 heirs, 4 rivals, sovereign). Each is a 320 × 84 canvas on a 2.35 × 0.62 m sprite with `depthTest:false`, `renderOrder 10`: it draws through walls, collides with everything, and the 21 px title lands at ~4 px high in the overview — illegible.
- **Three tiers in a DOM overlay.** *(a) Focus (1)* — hovered/selected or nearest interactable within 5.5 m: 12 px title / 9 px subtitle, 1 px `#C89B54` hairline, 4 px category tick, `rgba(8,10,16,.82)`, radius 2, max-width 220; no 3 px coloured frame. *(b) District pins (≤ 6, overview only)* — PALACE · BASILICA · ARENA · CIVIC QUARTER · ASYLUM · THE MARBLE, 6 px brass diamond + 10 px small caps, hidden when a landmark camera is active. *(c) Proximity (≤ 2)* — 11 px one-liners at 70% view distance, no box.
- `worldLabels.ts` (new, pure): project anchor → screen, clamp 8 px inside the canvas, drop any rect intersecting a higher-priority rect (12 px padding), hide off-screen; hard cap `LABEL_BUDGET = 8`. Hide all labels while `!vetting.completed` except one 2D Examinator plate beside the balloon (the world sprite is currently clipped to "g Agent · Trial of Spirit"). Remove the torso `selectionHalo` (0.48 / 0.03) that reads as a hula hoop in the vetting shot; use a 0.42 m ground ring, tube 0.012.
- **Names on stone:** `PANEM ET CIRCENSES` → a 4.8 × 0.5 m additive inscription plane on the arena gate lintel; `ASYLUM · MEDICUS ANIMI` and `BASILICA OF PRECEDENT` → carved lintels/friezes. Floating labels only for people and selection.
- **Chrome:** the hero starts at y ≈ 390 of 1120 px in `civic-role-quarter-live.png`; above and below it sit 11 landmark buttons, 5 office chips, a camera toggle, two intro paragraphs and two status strips ("Sovereign: IDLE", "27 Interactive 3D Characters & Landmarks Active", the click hint). Collapse to one 44 px toolbar — `[District ▾] [Follow] [Offices ▾]` — 1–5 hotkeys, a coachmark hint that fades after 8 s, no count string.

**R9 [P1] The ground is a surface and the lanes are a street.**
- One 512 px tileable paving texture (opus incertum, joints `#0b0c14`, stone `#2c2b36` / `#3a3744`, 1.2 m repeat) on main/civic/asylum ground and bridges; the cyan ley lines become recessed 0.06 m channels with a light pool either side (the 0.14 m strips read as glowing tape).
- **No bare patch > 6 × 6 m** inside the walkable ring: six awnings/stalls on the promenade (crimson cloth on `#2c2b36` posts), four banner poles, three braziers (0.9 m, ember + pool decal), two stone benches, two cypress beds, an Aquila plinth (2.2 m), two lantern chains, barrels/jars — ≥ 12 props at 0.3–2.4 m per 100 m² of lane, each traceable to a plate.
- Add the far skyline layer (R6) and one 1.8 m human ruler in every landmark frame.

**R10 [P1] Characters: three values, one prop, one emissive — no bare ball heads.**
- The three Blender GLBs are the bar. The procedural rigs read as gummy mannequins: beige sphere heads, round shoulders, flat saturated cloth; the beige heads are the brightest objects in the overview. Rule per class: **ink wool** `#1a1a22–#2a2830` + **one accent cloth** (`#641c24` crimson / `#c79a45` gold / `#cfc6ae` bone) + **one brass item** + **one emissive** ≤ 0.1 m². Cover heads — crested helmet, hood, hair mass; skin `#b48a6b` only close-up.
- One prop per class: guard spear 2.1 m; senator scroll + crimson stripe; citizen bucket/lantern; medicus lens. Give the four rivals a standard and a unique crest/accent (`#C792E8`, `#3EE8D2`, `#F08E8E`, `#E0B04E`) — today they are four identical violet pawns. Holograms get scan rings (R11), not solid fills.

**R11 [P1] Holograms are linework, not wireframe; put the machine in "cyber".**
- Replace `wireframe:true` icosahedra with a holo kit: 3–5 thin concentric torus rings (tube ≤ 0.02, 36–64 seg, additive `#3ee8d2`), 24 ticks per ring, a 1024 × 64 alpha rune band (numerals, ticks, latitude lines), a `#d6fff8` core, a 0.16-alpha cone beam, 20 rising particles. Cyan ≤ 2% of canvas; at most two holo focal points per district.
- The plates' cyber is hardware: brass stills, coiled pipes, gauge lenses, conduit, gear trains, aether pylons. The open world has almost none. Add ≥ 3 machine details per district — palace brass armillary on a plinth, conduit covers + a cable run up a basilica column, a gear hoist at the arena.
- The three Civic Post crystals are one octahedron in three colours: make them true ritual objects (I bucket/well-head, II lantern post, III ledger lectern) keyed to the citizen duties, colour as a small accent.

## Findings

**F1 [P0] The look is unverified: the only capture path is the one that switches it off.** `SWIFTSHADER=1` in the docs' own commands; that tier returns before ink (993) and skips shadows, env, tone map, fog, point lights and AA, at DPR 0.75 (810–845, 828, 889–904). The four captures show exactly that. The "full-fidelity tier is the reference" claim (112) is aspirational, not evidenced. → R2, R4, W2.

**F2 [P0] The value structure is 2–3× below the plates.** Overview mean L 27.2 vs plates 47–84; deep ink 77–86% vs 7–36%; bright 1.4% vs 1–11%; edge 2.4–4.4% vs 9–21%. The top third is 62.5% flat `#090b12`; 1.4% of the frame is above L150. There is no lit stone to read — black objects on black. → R1, R4, R6.

**F3 [P0] Ink is absent on software and a hairline on hardware.** `EdgesGeometry` at 26°, `LineBasicMaterial` at 0.68 opacity, one device pixel (986–1002) — subpixel at overview distance, and zero on the captured tier; no hatch anywhere in the scene. → R2.

**F4 [P0] Flat colour is carrying material.** The 1.9 m `palaceDome` is a Lambert `brassMat` sphere: an ochre blob filling the left of the quarter shot (1105–1118). Skyline roofs, spires and four quarter roofs share terracotta `0x7c3626`; white `#ffcf78` window boxes read as stickers. The saturated share (12.9–18.0%) is not the problem; the size of the saturated faces is. → R3.

**F5 [P1] The skyline is eight boxes with pyramid hats — and it is not far away.** 3.5–4.8 m wide, 7.4–13.5 m + spire, one shared cone cap, roughly 10–30 m past the island edge (1193–1251); the palace's "spires" are four cones; no gables, buttresses or crockets; no far layer. The only true cathedral cluster is in `CombatArena3D`, not the open world. → R5, R6, R9.

**F6 [P0] A 35-label board game.** [Counts and sizes in R8.] `depthTest:false`; the five office labels stack into a staircase over the pavilions; the Civic Post labels sit on citizens; "Medicus Animi" covers the doctor; the Examinator label is clipped at the canvas edge; a label is 42% of the 5.6 m palace hall's width. Plus 11 landmark buttons, 5 office chips and 3 HUD strips outside the canvas. → R8.

**F7 [P0] The cameras look down, not at.** Overview: 31° down, eclipse 2.9% from the top edge, 62.5% void. Landmarks: `pos.y` 4.2–8.4 m (except the 2.95 m vetting close-up); arena 35° down; quarter 23°, and its camera sits almost directly over the rival pavilion. The quarter gate is 2 m behind the palace acropolis, so no straight-on shot exists. The plates are eye-level and layered — `citizens_houses_promenade` has a foreground figure, mid stalls, a far bridge and towers. → R5, R7.

**F8 [P1] Scale and density: a hamlet on bare ground; most of the plates' spatial detail is absent.** The world is a 42 × 38 m plot: palace hall 5.6 × 2.4 m, arena r 4.87 m, houses 2.9 × 2.4 × 1.55 m, quarter 12.55 m wide. There is no street wall, no paving, no furniture at 0.3–2.4 m, no crowd density; the walkable floor outside the prop ring is bare dark disc. Missing by plate:

| Plate | In the 3D today | Missing spatially |
| :--- | :--- | :--- |
| `title_bg` | eclipse, 4 palace spires, 8 skyline towers, brass trim | storm-cloud sky, cathedral cliff, riveted war-metal, harbour, far skyline |
| `palace_throne_holograms` | wire globe + 2 rings, dome, 10 columns, 2 guards | rib vault, carved capitals, candelabra, hanging banners, stepped dais, rune/latitude bands |
| `gladiator_duel_spectacle` | 4 blood pools, 8 pennants, 22/12 spectator cones, 3 spire caps, holo ring | tiered cavea, arcade wall, braziers + fire-light, dense crowd, readable gladiators/beasts |
| `lore_culture_amphitheatre` | ring, banners, holo ring, eclipse | cathedral cluster + flying buttresses, 2-storey arcade, velarium, 3-storey cavea |
| `lore_doctrine_basilica` | 2 × 5 colonnade, 5 ribs, rose window, 2 aquilae, BFT core, dais | seated Senate, candle banks, inlaid floor, an apse seen from eye level |
| `lore_medicus_animi_asylum` | 8-column ring, 8 eyes, mirror + 6 nodes, barred windows, eye sigil | brass tripod machine (gears, arms, lens), rune-web lattice, patient chair, torch warmth, window tracery |
| `lore_state_control` | the 8 watcher eyes | Panopticon gallery around the Forum: eye-ring holo, light beams, balustrade, cable conduits, watchers |
| `citizens_houses_promenade` | 5 houses, cypress, lamps, quarter gate + clocktower | street wall: awnings/stalls, cobbles, balconies, cloth, bridge arch, crystal obelisks, tracery, crowd |
| `rival_leaders_cabal` | 4 violet holo pawns + labels | round table + map projection, vault + gargoyles, candle points, four distinct leader silhouettes/crests |

**F9 [P1] Character recognisability: the heroes pass, the ensemble doesn't.** The Examinator GLB (black/gold armour, cyan visor, crimson cape) lands at 1.5 m, and Markus and the Veteran Citizen are close behind. The procedural cast is beige-headed mannequins (round heads and shoulders, flat cloth); at overview the brightest things in the frame are flesh-coloured balls. Rivals are four identical violet pawns; no class has a prop or a distinct silhouette at 20 m; the hero's `selectionHalo` reads as a hula hoop in the vetting frame. → R10.

**F10 [P1] "Cyber" is one wireframe shape.** `holoCyanMat` is `wireframe:true` (917–931) on an icosahedron; the holo rings are brass tori; there is barely a machine in the open world. The plates' cyber is lens machines, stills, pipes, gauges, conduit and etched runes — the 3D holo reads synthwave, not etched light. → R11.

## Next-district concept

### DOMUS LIBITINAE — "The Marble" (the Libitinarius's mortuary)

- **Pitch:** *the only warm room in Atlantis is where the dead are weighed.* A walled, open-vaulted columbarium-crypt on the south lane behind the arena: candle-amber against ash, bone-white shrouds, one cyan reading lattice, red wax seals. The first district built *from* the ink-woodcut rules rather than retrofitted to them. Siting agrees with `05-storyteller-lore.md`'s P0 (the south lane below the arena); the Storyteller owns the ritual and remains system; this is its visual and spatial contract.
- **Why before the Tavern:** the Libitinarius is already a playable office, and the arena already "queues the body for the Libitinarius" (`docs/artwork-gallery.md:154`) — the Marble gives the death loop a destination. It is one court, one ritual, four prop families: the cheapest possible proof that the ink grammar survives at human scale. The Nocturne Tavern / Vice Domus (`lore_tavern_vice_domus`, `lore_chemist_vice_vaults`) is the natural next district after it — three rooms, a bar, copper stills, a crowd, 3–4× the build, and it should be the Chemist's home. Runner-up, not this pass.
- **Plates read:** `lore_libitinarius_mortuary.jpg` (primary: vaulted crypt, niches, shrouded biers, brazier, red seals, cyan scan, masked undertaker), `office_libitinarius_undertaker_of_the_marble.jpg` (the Undertaker), `lore_medicus_animi_asylum.jpg` (brass machine + cyan lattice vocabulary).
- **Placement:** south lane below the arena's outer wall, centre ≈ (4.0, 11.8); a 5.2 × 3.4 m court, footprint x 1.4–6.6, z 10.1–13.5 — inside `SOVEREIGN_BOUNDS` (maxZ 14) on the main-island disc (corner radius ≈ 14.1 < 15.2), clear of the arena ring (r 4.87 at 10.2, 6.2; nearest corner 5.3 m from the arena centre) and of the civic posts. Slightly west of the Storyteller's ≈ (6.2, 10.8) so the court does not clip the arena ring. A low pointed gate at the north-west corner is the only threshold; the south wall is solid (no new islet, no new bounds).
- **Spatial program (open to the sky):**
  1. **Seal-gate** — a 2.6 m pointed arch between two 2.4 m piers, each with a red wax seal (r 0.3) + ribbon and an iron candle bracket; carved lintel `DOMUS LIBITINAE`. First sight: a bone-white tablet wall on black stone.
  2. **Columbarium wall** — 3 tiers × 7 niches (0.55 × 0.45 × 0.35 m) in a 2.8 m ashlar wall; two wax-sealed, three candle points, a dark pointed doorway behind (inset black + two warm slits). This wall alone supplies the plate's linework density.
  3. **Four biers** — 2.1 × 0.8 × 0.6 m carved slabs in two rows, three under bone shrouds (`#cfc6ae` lit / `#8e876f` shadow) with a crimson tag, one empty and lime-dusted; 1.3 m aisle.
  4. **The Weighing Table** — marble block, brass balance beam, and the cyan *reading lattice* over the empty bier: a 1.6 m square of 6 × 6 lines (`#3ee8d2` @ 0.8, additive `CanvasTexture`) with a slow 4 s vertical sweep. The only cyan in the district.
  5. **The brazier** — bronze bowl r 0.55 on a 1.0 m tripod at the south-west corner: three crossed alpha flame quads (`#ffe0a8` core, `#ffb45e`), 24 embers, one warm point light `#ff9a4a` 2.4 / 9 m, a 0.5-alpha pool decal. The only warm light.
  6. **Three bays of pointed ribs** on four 3.0 m piers along the long sides, with only a stone beam + two arched braces over the north wall — enough rib linework and a gothic frame, with the sky left open for the eclipse.
- **Palette & light tokens:** vault shadow `#15161b`; ashlar `#34343d`; lit marble `#5a5660`; bone `#cfc6ae`; ash `#7c7a76`; wax `#7a1f24`; mourning banner `#5a1a1c`; gilt only on the Undertaker's trim and the lintel `#b08a46`; brazier `#ffb45e` / core `#ffe0a8`; cyan `#3ee8d2` / core `#d6fff8`. Light: one warm point (brazier), one low blue fill `#5b79a0` @ 0.35, hemisphere 0.55, candles emissive only. **No red roof; no saturated face > 4 m².**
- **Characters:** the **Libitinarius** at the Weighing Table — hooded charcoal robe with a gold hem, long brass beaked mask, ledger + stylus, seal stamp; 2 ash-grey hooded *lictores* with a crimson sash and pole; 1 kneeling mourner in a bone shroud. The first silhouettes in the open world that are hood + beak, not ball head.
- **Iconic frame (the art proof):** camera inside the court at 2.2 m looking north-west across the empty bier and the brazier to the city — foreground amber flame + bone shroud; middle the promenade, office pavilions and the palace; background the palace spires, the quarter towers and the eclipse in the top third. Warm inside, ink outside. Default landmark camera: the south-lane approach at 2.5 m, gate as proscenium (do not use the Storyteller's 5 m drone value unmodified — lower it by rule R5).
- **Budget & gate:** ~8–10k tris, ≤ 12 materials, ≤ 60 objects, 1 point light, 2 alpha planes, 512–1024 px textures; no new system or save field. Ship gate = the Scorecard (weighted ≥ 3.6; rows 1/2/5/8 ≥ 4; capture gates; plate checklist signed: vault ribs, niches, biers, brazier, cyan scan, wax seals, masked undertaker, candle points).

## Wave-2 task

### W2-ART-01 — "Hero Frame v1: label budget, eye-level cameras, readable value" (P0)

**Goal.** After this task the committed overview and the landmark captures read as ink-woodcut at a glance — no label cloud, no flat void, a framed gothic horizon, stone you can see and ink you can see — and the E2E proves it with pixels. No new district, no new system.

**Files (2 new modules + 3 edits + tests).**
1. `src/components/world3d/worldArt.ts` (new, pure): `LANDMARK_CAMERAS` (moved out of the view) + `WORLD_ART` palette tokens + `LABEL_BUDGET = 8`.
2. `src/components/world3d/worldLabels.ts` (new, pure): `projectLabels(candidates, camera, viewport)` → ≤ 8 anchors, clamp 8 px, greedy collision drop with 12 px padding, priority focus > proximity > district pins.
3. `src/components/ImperiumWorld3DView.tsx`: remove `createLabelSprite` / `addStaticLabel` / `addDynLabel`; render the DOM label layer; apply R5 cameras, R1 value tokens + sky dome/halos, R3 brass/bronze + lancet windows, R4 light rebalance + blob shadows, R2 hero ink on software + DPR 1.0 + AA; move `PANEM` to a lintel plane; collapse the HUD to one toolbar.
4. `src/game/worldArtDirection.test.ts` (new): camera rules (non-overview `pos.y ≤ 3.7`, overview values), label-solver properties (≤ 8, no overlap, clamped), palette tokens, and a source check that the view no longer calls `createLabelSprite` / `addStaticLabel`.
5. `tests/e2e/civic-role-open-world.mjs`: assert DOM label count/overlap/clipping at overview and after the quarter/asylum jumps; recompute `decodePng` metrics on the canvas; capture the new overview + landmarks; write the new `docs/screenshots/*.png`; update `docs/civic-art-direction.md` (same guide, no new doc).

**Acceptance (all measured on the committed capture).**
- Overview: `[data-world-label]` count ≤ 8; pairwise rect intersection = 0; every rect ≥ 8 px inside the canvas; min font 11 px; zero labels during vetting except one Examinator plate; **no label larger than the entity it names.**
- Overview canvas: mean L 45–80; deep ink (L < 28) ≤ 40%; bright (L > 150) ≥ 3%; row-step edge ≥ 8%; top-third near-background ≤ 45%; the eclipse fully inside with ≥ 8% headroom (now 2.9%).
- Cameras: every non-overview landmark `pos.y` in 2.2–3.7; the forum camera is the 3/4 gate view and does not sit over the rival pavilion; each of the four landmark captures has a foreground, a middle and a background layer.
- Software tier renders at DPR ≥ 1.0 with `antialias:true`; hero ink is visible on palace, arena, quarter gate and the 3 GLBs in the capture; a hardware-tier screenshot is committed if a GPU is available.
- `npm run lint` clean; `npm test` green (incl. the new contract); both E2Es green on SwiftShader; no new files in `src/assets/images`; no screen overlay; no new guide.

**Out of scope (P1/P2, next wave):** skyline rebuild + far layer (R6), quarter/asylum set-dressing (R7), ground paving/props (R9), character palette/prop pass (R10), holo kit (R11), The Marble (the district this pass makes buildable).

## Confidence

- **High** — the visual read: 12 plates opened and 4 captures read at native size; the luminance/palette measurements are mine; every code line cited was read (camera table, renderer tier, label sprite, ink, label call-sites, HUD).
- **High** — the "software tier hides the look" claim: `SWIFTSHADER=1` is the docs' own repro; the tier guards are explicit at 809–904, 993, 828; the captures show exactly those features absent.
- **Medium** — exact tokens and camera decimals (R1–R7, R11): starting points from the metrics and geometry math, not rendered here; verify each on capture. The 4–5 thresholds are judgement calls calibrated to the 11 plate measurements.
- **Unverified** — the hardware tier (never captured), real-GPU cost after hero ink/hatch work, and whether the hatch map reads as woodcut rather than noise in motion. No build, test or new screenshot was produced (review-only).
- **Read-only:** only `docs/gamedev-team/wave-1/06-art-director.md` was written; no app code, tests, other docs or git were touched; task-12 completed.

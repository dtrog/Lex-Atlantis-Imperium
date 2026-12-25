# Ink, Ash & Aether — The Civic Art Direction

> **Codex Classification:** Volumen XVI (*Ars Civitatis*) · Ink-Woodcut, Gothic Gloom, Crowd, Hologram & the FF7-Style Field
> **Principium:** *"Lux in atramento; vox in turba."* — Light in the ink; a voice in the crowd.
> **Archival Seal:** *Recorded by the Chancery of Markus Vellus, Magister Umbrae (§2.10), under the blood-red eclipse*

> *Markus Vellus:* "The plate was always the promise; the city is the delivery. Ink for the skyline, gold for the ledgers, crimson for what the sand remembers, and a cyan ghost over all of it. And when the Examinator finally speaks, he speaks the way the old stories did — a name ribbon, a balloon, and no escape from the question."

The 2D plates of the Imperial archive have always set the look: black ink, cross-hatched shadow, gothic stone, gold and candle warmth, crimson banners and blood, and bright cyan holograms cut through the gloom. This pass makes the walkable 3D city answer them — at street level, in the faces, in the interface, and in the score.

- **The look:** *ink-woodcut neo-Roman cyberpunk* — heavy ink line, deep basalt and umber, warm gold and lantern amber, crimson blood and banners, cyan/violet holograms, a gothic skyline under a red annular eclipse.
- **The stage:** the **full-width 3D city** is the hero of the page — not a panel beside a dossier. The world viewport is `80vh` tall (`min 600px`, `max 980px`); the dossier and the roster sit below it in a two-column grid, and the **Civic Role** panel comes after them.
- **The first frame:** at 1440 × 900 the 3D canvas starts within 260 px of the page top with at least 540 px of stage visible before scrolling, at most 3 controls sit above it, and the 16 landmarks plus 5 office chips fold into a closed-by-default **Travel ▾** disclosure while the camera toggle stays in the in-canvas controls.
- **The people:** Examinator-III and a Veteran Citizen and Markus Vellus are now Blender-built display models grown from the 2D portraits. Examinator-III is the in-world Trial of Spirit; the other two stand in the city as named, inspectable characters.
- **The voice:** the Trial of Spirit now happens **in the 3D world**, in FF7-style field speech balloons with an authored reply list, live verdicts, and a call-to-arms into the Regula Octava duel. A swirl-and-iris battle transition and two new procedural audio cues sell the hand-off.
- **The sound:** the world gets its own hostile mood, **Vigil of Ash** — low, Phrygian, with a filtered crowd swell and distant iron under the music — and the combat mood gets the same hostile breath.
- **The limits:** this is original, stylised geometry and procedural material, not copied art. The character models are static displays (no rig or animation); the transcription from portrait to model keeps silhouette, palette and iconography, not a literal facial likeness.

![The full-width overview of the living city after a sealed civic duty: crisp ink-edged gothic skyline towers with lit lancets and banners, the palace, the Amphitheatrum and the civic plaza, all beneath the 3D header](../docs/screenshots/civic-role-quarter-live.png)

*Live capture (`docs/screenshots/civic-role-quarter-live.png`, 1440 × 1120 top-page clip) from `tests/e2e/civic-role-open-world.mjs`: the **Imperium Overview** after the Citizen duty was sealed. The 3D city is the full-width hero; the dossier, roster and **Civic Role** panel sit below it.*

## I. The ink-woodcut grammar

The plates do not use flat cartoon black. They use a *woodcut* black: cut, hatched, and rubbed with coloured light. The 3D city follows five rules.

1. **Ink first.** Basalt, soot and umber carry the architecture; the basalt `#1e1d26` / marble `#35313d` shell and the ink-black `#10121d` skyline keep the city in a nocturnal palette. The ink line is drawn in geometry, not over the pixels: on hardware GPUs `addInkOutline` attaches crisp black silhouette and crease edges (`EdgesGeometry` + `LineSegments`, 26° threshold) to the palace, arena, offices, skyline towers, civic posts and the Blender GLBs. Software WebGL skips those lines for its frame budget, and no screen wash, vignette or crosshatch blurs the render.
2. **Gold is civic warmth — never a flat yellow.** Brass `#d4a44a` is the metal of law, ledgers, gates and trim; the lit window `#ffcf78` / emissive `#e69c32` and the dust motes `#ffd3a0` are candle and lantern warmth. Gold is the *only* bright colour allowed to feel welcoming.
3. **Crimson is what the city spends.** Banner crimson `#641c24`, the blood pools `#65101b`, and the terracotta roof `#7c3626` are the gore and penalty side of the Roman revival. They belong to the arena and the civic rites, not as decoration on the peaceful streets.
4. **Cyan is the ghost in the machine.** Holo cyan `#3ee8d2` (emissive `#22ccb8`), holo violet `#c792e8` and the warm-white `#ffcf78` lantern are the emissive family. Holograms — the palace globe, the BFT core, the arena seal, the speech UI accents — are how the cyber side of *Cyberpunk × Rome* appears in the world.
5. **Gothic verticality gives the horizon a threat.** Pointed arches, lancets, spires, needle finials and a low blood-red annular eclipse `#ff5c3c` / `#c3372c` sit above the player. The plate *Neo-Roma Imperium* (`title_bg_1796062836752.jpg`) is the clearest statement of this: storm-ink clouds, a cathedral cliff, a black eclipse with a red rim, and brass war metal in the foreground. The open world now has that horizon.

### The palette in one table

| Role | Colour(s) | Where it lives |
| :--- | :--- | :--- |
| Ink / basalt / soot | `#1e1d26`, `#10121d`, `#04060b` | civic stone, skyline tower shells, screen wash, battle-transition veil |
| Ash marble | `#35313d` | main island shell, civic trim, statue bodies |
| Brass / gold | `#d4a44a`, `#ffcf78`, `#e69c32` | gates, law, window glow, civic halos, the role panel |
| Candle / dust | `#ffd3a0` | drifting motes, bridge warmth, lantern pools |
| Crimson / blood | `#641c24`, `#65101b`, `#7c3626` | arena banners and blood pools, roof tiles, danger copy |
| Cyan / violet holo | `#3ee8d2`, `#22ccb8`, `#c792e8` | palace hologram, BFT core, arena seal, speech accents, role accents |
| Blood-red eclipse | `#ff5c3c`, `#c3372c` | the annular eclipse over the bay |

### The reference plates

The plates were read as a style bible — palette, silhouette, motif and composition. Until Wave 5 no plate pixels were copied into 3D geometry: the skyline, eclipse, arena rites and ink edges were procedural meshes/materials/lines, and the character GLBs still carry no UVs or image textures. Waves 5–6 add image-mapped environment surfaces — the **Basilica rose window** cropped from the Basilica plate, the **Nocturne back-bar mural** cropped from the tavern plate, and eight generated surface textures (marble, bronze, damask, arena sand, basalt, opus paving) — see *Textures* below.

| Plate | What the 3D city takes from it |
| :--- | :--- |
| `title_bg_1796062836752.jpg` — *Neo-Roma Imperium* | Storm-ink sky, the blood-red annular eclipse, the gothic cathedral cliff, brass and riveted metal |
| `palace_throne_holograms.jpg` — *The Chair & Imperial Seal* | Vaulted gothic halls, the cyan holographic globe and its tilted rings, crimson drapes, candle gold |
| `gladiator_duel_spectacle.jpg` — *Duel of Spectacle* | Packed arena tiers, crowd silhouette, braziers, crimson banners, eclipse overhead, a cyan holo ring |
| `lore_culture_amphitheatre_1796066281896.jpg` — *Amphitheatrum Atlantidis* | The full arena statement: cathedral, eclipse, cyan ritual rings, banners, braziers and the mob |
| `lore_doctrine_basilica_1796066279679.jpg` — *Basilica of Precedent* | Vaulted ribs, gold eagles, rose window, the cyan hologram at the centre of the law |
| `lore_forum_dynasty_1796066305251.jpg` — *Forum & Lineage* | Gothic colonnade, city spires beyond, a cyan holographic scroll at the heart of civic life |
| `citizens_houses_promenade.jpg` — *Civitas Promenade* | Gothic tenements, arch bridge, market awnings, cypress, cyan holo shards above the street |
| `rival_leaders_cabal.jpg` — *The Rival Cabal* | Vaulted gloom, red candle-points, the cyan map table — pressure, not a new theatre of war |
| `lore_swarm_consensus.jpg` — *The BFT Collegium* | Vaulted hall, crimson banners, torch-warm columns and the cyan world-hologram |
| `lore_sanctuary_aether_1796066304415.jpg` — *Sanctuarium Aetheris* | Gothic lamp-ribs, steam, cyan core-light and the gold/ink machine-religion |
| `lore_sentient_arena.jpg` — *The Sentient Arena* | The gate's iron teeth, packed cavea, banners, braziers and the cyan scale hologram |

The plate index is in [`doctrine/../docs/dev/artwork-gallery.md`](../docs/dev/artwork-gallery.md); the art-direction rules on the game side are the `lex-blender-world-art` and `lex-civic-role-design` skills in `.agents/skills/`.

## II. The living city — what this pass added

All of the following live in `src/components/ImperiumWorld3DView.tsx` (built procedurally in its scene setup) and `src/index.css` (the battle-transition CSS only; the ink edges are scene-graph line segments, not a screen layer). They sit on top of the existing world (palace, councils, domus, offices, arena, civic posts and the Blender Civic Quarter GLB); the quarter itself is unchanged at `(0, 0, -16.2)`.

### The stage gets bigger

- **Full-width, tall viewport.** The canvas wrapper is `w-full h-[80vh] min-h-[600px] max-h-[980px]`, and the world sits alone in a full-width grid row (`grid-cols-1`). The dossier and the quick roster are now a two-column block **below** the world (`grid-cols-1 lg:grid-cols-2`), and `CivicRolePanel` is mounted **below** that. The **Imperial Plate Archive** is collapsed to a single slim "open" row by default so the 3D scene, not the 2D gallery, dominates the page. The city is the hero; the panels are the margin.
- **Click to walk.** A single left-click on open ground sets the sovereign's walk target (`heroPosRef.targetX/targetZ`); a single click on a pickable character/building still opens its dossier. Double-click walking is retained as a faster gesture, but it now selects a pickable instead of walking under it. Cross-water clicks are routed through the bridge gates and held keys slide along the shoreline, so no walk step enters open ocean. The non-modal speech bubbles carry `data-world-overlay="true"`, so WASD stays live at the Trial of Spirit.
- **The overview pulls back.** The `overview` landmark camera is `pos: [2.5, 26, 36]`, looking at `[2.4, 1.0, -4.2]` (W2-C, from the art-refiner projection): the first frame now shows the skyline, the eclipse-side horizon, the palace, the arena, the quarter **and Asylum Isle inside the right edge** (previously cut at NDC x 0.96–1.25). The `vetting` camera moved back to `[1.4, 3.39, 4.42]` so the full Examinator nameplate fits, and the `asylum` camera is `[13.2, 7.0, 6.4] → [22.0, 2.0, 1.8]`, looking over the gate instead of standing inside the arena spectator ring.
- **The whole quarter is walkable.** `SOVEREIGN_BOUNDS` in `src/components/world3d/worldSimulators.ts` is `minX: -14, maxX: 27.5, minZ: -24, maxZ: 14` — the extended `minZ` reaches across the north bridge to the Civic Quarter island, and `maxX` crosses the east bridge to Asylum Isle.
- **Conditional heading.** With vetting incomplete the page reads **The Trial of Spirit · Examinator-III in the Living City**; once vetting is complete it reads **3D Atlantis · Civic Quarter & Living City**. `tests/e2e/vetting-in-world.mjs` asserts the world is at least `500 px` tall and the page has no horizontal overflow.

### The gothic horizon

- **A spire cluster behind the throne hall.** Four basalt-and-roof spires flank the palace (two tall at `±2.92, -2.85`, two lower at `±1.72, -3.18`), each with a lantern-lancet slit (`holoCyanMat` / `windowGlowMat` alternating), a four-sided pinnacle and a brass finial. They rise from the palace acropolis so the first view behind the Imperator reads as a cathedral silhouette rather than a box.
- **Eight distant skyline towers.** Beyond the walkable bounds (from `x = -25 … 25`, `z = -32 … 9`), ink-black shells `#10121d` carry a four-sided spire, brass needle, six lit lancets (2 columns × 3 rows, with a cyan exception on the middle-right window of every third tower) and one crimson banner each. They are scenery, not colliders or entities; they give the bay its depth.
- **The blood-red annular eclipse.** At `(0, 8, -44)` a dark disc (radius `3.1`) is ringed by a `#ff5c3c` rim (`3.1–3.42`, opacity `0.88`) and a `#c3372c` halo (`3.42–4.9`, opacity `0.2`). It is unlit (`MeshBasicMaterial`) and ignores fog (`fog: false`) so the wound stays vivid over the bay.
- **The Basilica of Precedent.** The council platform at `(-10.2, 0, -3.5)` is now a proper basilica nave: a marble floor, a basalt BFT dais, two rows of gothic columns with brass capitals, five ribbed vault arches overhead, a glowing 12-spoke rose window on the far wall, twin Aquila guardians at the south steps, crimson standard banners, and the floating cyan BFT core over its aether beam.
- **A small arcade of light.** Two cyan octahedral holo pillars flank the palace approach at `(±3.4, 2.2, 2.6)` like a two-post arcade; the new full-quality point lights add a cyan glow over the civic forum `(0, 5, -16.2)` and a warm bridge pool `(0, 2.6, -12.4)`. The palace holo globe, the BFT core and the arena cycle keep their cyan signatures. (Software-WebGL runs skip the added point lights, as they skip the existing holo and arena fire lights.)

### The amphitheatre's ink rites

The existing arena — the sand, the ring, the fighters and the real-time show — gets a layer of ink-woodcut gore and crowd at its rim (`src/components/ImperiumWorld3DView.tsx`):

- **Four dark blood pools** on the sand (`#65101b`, opacity `0.74`, radii `0.62–1.05`), with fewer circle segments on software WebGL.
- **Eight crimson pennants** on the arena ring at radius `4.87` (`#641c24`; shorter on software WebGL).
- **A bobbing mob of spectator silhouettes** — **22** on full fidelity, **12** on the software-WebGL path — built from cone torsos and small sphere heads (every fourth torso in marble, every fifth head lit warm), bobbing in phase around the ring.
- **Three gothic spires** rise from the arena wall (`±3.55, -2.65` and `0, -3.75`), basalt shafts with four-sided roof-caps.
- **A hologram headline** over the sand: **`PANEM ET CIRCENSES`** with the sub-label **`MORS VEL GLORIA · THE MOB IS WATCHING`** at label height `5.25`.

### Asylum Isle — the Speculum Mentis

The first topic-level district built on the new east bridge (`SOVEREIGN_BOUNDS.maxX = 27.5`) is the **Insane Asylum** at `(21.5, 0, 2.0)`, read from the *Medicus Animi* plates and the asylum chapters of the campaign manual:

- **The island and bridge.** A basalt isle joins the main island by a marble bridge at `z = 2.0`; the bridge and isle are in the walkable ground raycast, so single-click walking reaches the ward.
- **The Panopticon court.** Eight basalt columns with brass capitals ring the court; eight cyan octahedral watcher-eyes sit on a brass ring at `y = 3.14`, and a brass path-ring marks the inner circle.
- **The Speculum Mentis.** A basalt pedestal and brass stem hold the brass-framed mind-mirror: a blue glowing lens with an inner cyan ring; six cyan orbital nodes and thread-lines fan out from it as the mind-web. A cyan point light adds the glow on hardware GPUs.
- **The asylum hall.** A marble east wing carries two spire towers, eight barred lancet windows (warm and cyan), a brass-ringed watching-eye sigil over the door, a twin-post archway with cyan lanterns, and crimson banners.
- **The people.** The **Medicus Animi** (crimson-and-gold councillor rig, pickable as `entity_medicus_animi`), two steel-clad orderlies and three pale-clad inmates stand in the court. All six use animated `ActorAnimController` rigs; the doctor and the building both have dossiers, and the landmark bar gained **Asylum Isle · Medicus Animi**.

![Live capture of Asylum Isle: the Panopticon colonnade and brass mind-ring around the Speculum Mentis, the Medicus Animi and inmates, with the marble hall and spires behind](../docs/screenshots/asylum-isle-live.png)

*Live capture (`docs/screenshots/asylum-isle-live.png`, from `tests/e2e/civic-role-open-world.mjs`): the Asylum Isle landmark jump, dossier and canvas are asserted by the E2E.*

**Wave 82 — the isle is a ward, not a doorway (`W2-PSYCH-06`).** Both Asylum Isle dossiers (`entity_asylum`, `entity_medicus_animi`) now carry the **Ward roll** (`data-testid="asylum-ward-board"`, `src/game/asylumWard.ts`): every inmate by name with the Polity card's own wording — `psyche N · <condition>`, twin-aware through `stateOf`, enslaved inmates marked — plus the disorder line. An empty ward reads *"The ward is empty. No minds await the Medicus."* (`asylum-ward-empty`). The roll writes nothing; catharsis, aversion, conditioning, discharge and experiment still happen in the Polity ward. Proof: `src/game/asylumWard.test.ts` (empty roll, Polity-wording mirror, enslaved-twin condition, dossier wiring) and the same E2E now asserts the roll on both entities.

### The Marble — Domus Libitinae (W2-F)

The first district built after the W2-C repair pass is **The Marble**, the Libitinarius's mortuary on the south lane at `(4.0, 11.8)`, from the Storyteller's P0 and the art director's *Domus Libitinae* concept. It is a self-contained, open-vaulted columbarium court (`5.2 × 3.4 m`, inside the walkable main island, clear of the arena ring):

- **The court.** A basalt-and-ash court with side walls, an ashlar **columbarium wall** (3 rows × 7 niches, urns in every fourth niche, three wall candles), three marble **biers** in a row, a **Weighing Table** with brass balance beam and two pans, a red-sealed pointed **gate arch** with two pier candles, and a burning **brazier** (the one warm point light; hardware-only, with two animated flame cones).
- **The cyan reading lattice.** A 5×5 `GridHelper` at `y 1.4` above the last bier, slowly turning and breathing — the only cyan in the district.
- **The dead on the slabs.** The three shrouds are bound to the live remains roster (`Math.min(3, campaign.remains.length)` via `bierCountFor`); `computeStructuralSceneKey` now includes the remains count, so a burn/bury/dispose or a new death immediately re-shrouds the court.
- **The people.** The **Libitinarius** (`entity_libitinarius`, `buildArticulatedHumanoid` councillor in charcoal and brass, with the label *LIBITINARIUS · Undertaker of the Marble*) and a grey ash-lictor; both are animated. The district plate **THE MARBLE · LIBITINARIUS / DOMUS LIBITINAE · Burn or Bury** sits at `y 3.95`.
- **Dossier & Remains board.** Selecting the Libitinarius (or the landmark `The Marble · Libitinarius`, camera `[1.5, 4.7, 18.2] → [4.0, 1.7, 11.7]`) opens a live **Remains board** (`data-testid="marble-remains-board"`): newest-first three records in the exact office-practica wording `awaiting the rites · <Kind> · <cause> · cycle <N>`, a live count, `N/3 biers shrouded`, and the empty line **No remains await the rites.** when the marble is clean. The action is **Open the Office of Burial** → Polity.
- **Voice & bubble.** `libitinariusLine(remainsCount, lastRite?)` in `src/game/marbleStory.ts` gives three distinct count-aware lines; a compact proximity bubble (`data-testid="marble-bubble"`) appears within 4.4 units of the Libitinarius. There is **no** dossier **♪ Speak** button and **no** TTS call site — `voiceEngine` is unwired and the cast is mute (see *Voices — the TTS engine, not wired* below). `marbleStory.test.ts` covers the lines/bier count/board.
- **Label LOD (three tiers).** District plates (Basilica, Asylum, Marble, PANEM; and Nocturne from Wave 3) persist at any distance and grow in the overview (`2.8×` beyond 26 m, `1.8×` beyond 16 m); office/venue plates (the four glyph offices, Officina Generis, The Broker's Scale) show within 14 m; every other actor/room plate within 9.5 m. Labels whose centre leaves the canvas safe area (`|NDC.x| ≤ 0.93`, `|NDC.y| ≤ 0.88`) are hidden instead of clipping. That leaves five district signs in `civic-role-quarter-live.png` and only the district's own labels in the Marble capture.

![Live capture of The Marble with three shrouded biers, the columbarium wall, the cyan reading lattice, the brazier and the Libitinarius at the gate](../docs/screenshots/marble-live.png)

*Live capture (`docs/screenshots/marble-live.png`, from `tests/e2e/marble-remains.mjs`): seeded with three remains; the Remains board showed all three office-practica lines and `3/3 biers shrouded` before the shot.*

### Officina Generis — the Bloodline Ledger (W2-G)

The Eugenicist's pavilion at `(-5.4, 2.7)` was upgraded in place (same entity `entity_office_eugenicist`, same office camera/chips, no new landmark):

- **Gene-vat & phrenology table.** A brass-capped glass vat on a basalt plinth holds a **horned beast silhouette** (never a human body) and breathes cyan only while `eugenicsPolicy.active` — abolish the Trait Standard and it is a cold dark cylinder. Beside it: a marble lectern, low-poly cranium + jaw, two brass caliper arms, and a cyan wireframe holo skull + ring.
- **Bloodline Ledger.** A marble lectern with a brass eagle, open pages, five holo pedigree nodes and four edges — and a new pickable **`entity_bloodline_ledger`** (roster entry *The Bloodline Ledger / Officina Generis · Bloodline Registry*, action **Open Office Practica**). The eugenicist dossier gets a **Read the Bloodline Ledger** button (`world3d-open-bloodline-ledger`) and the selected ledger renders `bloodline-ledger-lines` (≤5 lines, each `bloodline-ledger-line-<id>` + `data-kind`) from `buildBloodlineRegistry` / `bloodlineLedgerLines` in `src/game/bloodlineRegistry.ts`: Trait Standard — ACTIVE or ABOLISHED (+12 Ethical); heirs with **FIT** / **UNFIT — struck through** (crimson CSS line-through; UNFIT spelled out); stock (`Oracle Strain · Tier 2/3 · Lucid`, etc.); and `Vats heated · −3 Aether/cycle · N struck from the roll`. No new save field, no new engine; the panel is a window, not a dashboard.
- **Magister Generis GLB.** The procedural Registrar was retired; the Blender-crafted **`public/models/magister_generis.glb`** now stands at the lectern (330 objects, 8,244 verts, 15,448 tris, 16 materials, 1.796 m, 557,428 B; audit mesh **pass** / scene **pass**; static, no rig; sha256 `324de882…eab3`). It comes from `scripts/blender/magister_generis.py`, with a 1200² preview at `docs/visuals/character_magister_preview.png` and its own `docs/blender/magister_generis_manifest.json`. Design: thin stooped old clerk in an oxblood cassock, brass head-caliper arc and monocle, a caliper in one hand and a skull-topped ledger in the other, cyan vials at the belt.

![Live capture of Officina Generis: the cyan gene-vat with its beast silhouette, the Magister Generis GLB, the phrenology table, the Bloodline Ledger lectern and the offices landmark view](../docs/screenshots/officina-generis-live.png)

*Live capture (`docs/screenshots/officina-generis-live.png`, 1440×1260, from `tests/e2e/officina-rites.mjs`): the offices landmark after opening the ledger — Officina Generis with its fifth cyan sigil above the cold gene-vat, the Magister Generis GLB, and the Broker's Scale at lower left. The fresh campaign's ledger lines (ABOLISHED Trait Standard, empty heir/stock rows, cold vats) were asserted from the dossier in the same run, below this scroll-0 clip.*

### The Three Dark Verbs (W2-H)

A new pure module `src/game/worldRites.ts` turns the three player-persona fantasies into **world-side rites that use only existing engines** — no new save field, no new rule:

- **`gutterCutOffer(campaign)`** at **The Broker's Scale** (`entity_brokers_scale`, a brass scale + red ledger at `(-3.0, 7.6)`, label *THE BROKER'S SCALE / The Gutter's Cut · Dark Rite*): picks the first ready, affordable choice with a positive `dinarii` effect (the corrupt Water Rota option at citizen rank) and returns the engine's XP/trust/DA/ethical deltas; the panel measures the **applied** values by running `performCivicRoleDuty` on a copy and marks clamped fields. **Take the cut** is one click: App's existing `onPerformCivicDuty` fires, the city pays.
- **`sentenceOffer(campaign)`** at the Executioner pavilion: **The Sentence** — *Public Example on <name>* (`performOfficePractice('executioner','public_example',subjectId)`) over the first war captive; shows the applied Dominance/Tyranny/Ethics/Suspicion/Stability chips (measured via `performOfficePractice`; a clamped field is marked and the authored `detail` is labelled nominal); **Pronounce the sentence → Let the axe fall** (two-step confirm).
- **`whisperOffer(campaign, rivalId)`** at a rival leader: **The Whisper** — *Rumor Seeding* through `applyZersetzung(rivalId,'rival_faction','rumor_seeding')`, gated by the exact Council `canPerformStageGatedAction('zersetzung')` (Custos Umbrae / Speculator / Imperium, hegemon, 60 DA); shows the applied `influence −9` (or the clamped −5 at influence 5) with its before → after, `Shadow +3`, and `60 DA`; clamped chips carry the `world3d-rite-whisper-clamped` note; **Whisper it → Seal the whisper** (two-step confirm).
- `WorldRitesPanel.tsx` renders `world3d-rite-gutter` / `-sentence` / `-whisper` with `data-status`, action/confirm/cancel buttons, a `world3d-rite-feedback` live region and cancel-on-campaign-move; wrong selection returns `null`. App owns the callbacks (`performWorldSentence`, `performWorldWhisper`, existing `onPerformCivicDuty`), passed to the world via `{...worldRiteCallbacks}`. Audio: `audioEngine.playWhisper()` (two low filtered tones) on the whisper confirm, `playCoins` after the cut, `playSealStamp` + arena horn after the axe. `worldRites.test.ts` (28) + `worldRitesMachine.test.ts` (9) pin applied/clamped engine parity, gates, determinism, the confirm/disarm reducer and focus restore, including the pre-Trial gate.

![Live capture of The Broker's Scale and the Gutter's Cut dossier panel](../docs/screenshots/dark-rites-live.png)

*Live capture (`docs/screenshots/dark-rites-live.png`, from `officina-rites.mjs`): the dossier's Gutter's Cut offer scrolled into view — nominal engine deltas `+10 XP · trust −5 · +6 DA`, one-click **Take the cut**, and the sealed Water Rota result verified against the autosave (`DA 460 → 466`). The scale itself is visible in the same run's `officina-generis-live.png` (lower left) and the run's `world3d-dossier` assertion records the Broker's Scale entity.*

![The Sentence panel at the Carnifex's Dais — Public Example on Titus the Captive, READY with nominal +4 Dominance / +2 Tyranny / −4 Ethics / −3 Suspicion / −2 stability chips](../docs/screenshots/dark-verb-sentence-live.png)

*`dark-verb-sentence-live.png`, from `tests/e2e/dark-verbs-full.mjs`: the Imperator sees the war captive and the exact chips; clicking **Pronounce the sentence** arms **Let the axe fall**.*

![The Whisper panel against High Commissioner Astrid Lindholm — Rumor Seeding 60 DA, influence 78 → 69, Shadow +3](../docs/screenshots/dark-verb-whisper-live.png)

*`dark-verb-whisper-live.png`: after the Sentence, the Whisper is READY against the rival leader; **Whisper it → Seal the whisper** applies −9 influence, +3 Shadow and −60 DA (verified against the autosave).*

### Wave 2 audio & AI follow-through

- **Audio (W2-D remainder):** `audioEngine.playWhisper()`, a music duck bus (`audioEngine.duckMusic` + `musicEngine.duck`; battle call 0.35×1.0 s, verdict 0.5×0.55 s), arena crowd cues wired from `crowdVerdict`/comical-humiliation events (`crowd_boo`/`crowd_laugh`/`crowd_murmur`), and **Ludi Cursus race audio**: ambience + start horn + `cursusCrowdReaction` → `playArenaCrowd` + finish fanfare/drone. The arena start horn/bed now enter 1.15 s after mount (behind the 1.08 s battle transition) rather than doubling its opening. `arenaAudio` tests 22 → 26; new `audioEngine.test.ts` 4.
- **AI grounding (W2-AI-01 follow-through):** Council audiences and Swarm deliberations now send the shared `campaignContext` card from `buildAiContextCard`; `/api/audience` and `/api/swarm-deliberate` clamp it with `sanitizeCampaignContext` and inject it via `withCampaignContext`. `/api/swarm-deliberate` returns a deterministic EQUIVOCATE payload (`provider: 'deterministic-fallback'`, `bftSummary.passed: false`) instead of a raw 500 on provider failure; the offline protocol path is unchanged. `aiContext.test.ts` + `aiRouteContracts.test.ts` = 11 tests.

### The Nocturne — Tavern & Vice Domus (Wave 3)

The next walkable district is **The Nocturne**, the tavern and vice hall from the Storyteller's P0 / *lore_tavern_vice_domus.jpg*. After a fit check against the domus roofs it sits at **`(-5.7, 12.0)`**, court footprint `x[-7.6, -3.8] × z[10.6, 13.4]` (the suggested `(-7.8, 10.8)` overlapped a small domus roof; this site is ≥0.66 m inside the walk mask and 0.54 m clear of the nearest roof):

- **The hall.** Six stone columns with brass capitals, three rib vaults + bosses and ridge, a back wall/gable with an amber rose window, a long bar counter with **copper still** (pot, onion head, two coils, condenser), back-bar shelves with six glowing bottles (cyan **Soma**, amber **Nectar**, violet **Dust**) + three bar flasks, two chandeliers and four table candles, four crimson banners, two tables + benches, barrels, **three seated hooded patrons**, wet-floor cyan ley strips + puddles, and **cyan holo dice + lattice** over both tables (animated on `holoRate`). Two warm point lights are hardware-only. The district plate **NOCTURNE · TAVERN & VICE DOMUS** rides the district tier; the keeper has only a close-up plate.
- **The keeper.** The **Nocturne Tapster** at the bar: the Blender GLB **`public/models/nocturne_tapster.glb`** (291 mesh nodes, 8,290 verts, 15,628 tris, 16 materials, 1.80 m, 510,780 B, audit **pass/pass**, static; sha256 `959102a9…c55e`) swaps into the named `nocturne_tapster_slot`; the procedural hooded fallback remains only if the GLB fails. Design: hooded, stocky barkeep in charcoal + oxblood apron, brass half-mask with cyan-glass eyes, a brass tray with a glowing cyan Soma vial and green bottle in one hand, the other on a cask tap, belt keys/corkscrew/coin pouch. Preview: `docs/visuals/character_nocturne_tapster_preview.png`; manifest `docs/blender/nocturne_tapster_manifest.json`; generator `scripts/blender/nocturne_tapster.py`.
- **Landmark & dossiers.** New landmark **The Nocturne · Tavern & Vice Domus**, camera `[-8.0, 5.4, 18.4] → [-5.7, 1.85, 12.0]`, ordered after The Marble and before the offices; pickables **`entity_nocturne`** (hall) and **`entity_nocturne_tapster`** (keeper), new category **Vice & Nightlife**, action **Open Tavern & Vice** → Polity. `nocturneStory.ts` (7 tests) builds the live dossier block `nocturne-ledger-lines` (five lines + `nocturne-tapster-quip`): Soma/Nectar/Dust supply, price and quality (or dry), the tap-room licence/regulars/cellar/till, and household alcohol/drug dependence + spouse counters. Missing/corrupt fields fail safe to cold-but-readable copy. A `nocturne-bubble` proximity quip shows within 4.2 m of the hall. No TTS voice is wired for the Tapster or hall (the former dossier Speak mapping was removed; see *Voices — the TTS engine, not wired*).
- **Proof.** `tests/e2e/nocturne-district.mjs` lands on the landmark, asserts `entity_nocturne`, five live ledger lines (Soma/Nectar/Dust/tap-room/household, no NaN/undefined), the Tapster GLB requested + `data-tapster-loaded="1"`, the Tapster roster dossier, and captures `nocturne-live.png`.

![Live capture of The Nocturne: vaulted tavern hall with columns, crimson banners, bar with copper still and glowing bottles, holo dice, hooded patrons and the Tapster at the bar](../docs/screenshots/nocturne-live.png)

*Live capture (`docs/screenshots/nocturne-live.png`, 1440×1260, from `tests/e2e/nocturne-district.mjs`): The Nocturne at a fresh Citizen campaign — the live ledger reads `Soma — 12 doses · 18 DA`, `Nectar — 6 doses · 35 DA`, `Dust — dry`, a licensed tap-room with 35 regulars, and no household dependence on the ledger.*

### Chancery of the Veil — Markus's Shadow Chancery (Wave 4)

The actual ruler finally gets an address. The Storyteller placed the Chancery at the palace's west stair `(-4.8, -3.0)`, but the acropolis plinth and the Basilica floor leave only ~1.4 m there, so the court was moved to the palace's rear-west court at **`(-6.0, -9.9)`** (`3.4 × 2.4 m`, footprint `x[-7.7,-4.3] × z[-11.1,-8.7]`; **0.50 m** clear of the acropolis, **0.77 m** clear of the Basilica floor, **2.90 m** clear of the north bridge, ≥0.86 m inside the walk mask, 0.8 m apron) — hidden behind the acropolis from the overview. Landmark **Chancery of the Veil · Cursus Honorum**, camera `[-7.0, 4.2, -5.0] → [-6.0, 1.5, -9.7]` (outside the colonnade, sight line east of the apse and above the capitals); the sixth district plate **CHANCERY OF THE VEIL / The door has no handle · Cursus Honorum**.

- **The set.** Basalt court + two low steps and a **black basalt door with no handle**, brass jambs/lintel/hinges, a brass ledger-knocker plate with ruled lines and ring; the **Cursus Honorum wall** — 22 brass plaques in a 4×6 grid (last row 2), the held office lit in live campaign state, held-seat and chiselled-lacuna materials updated in the loop without rebuild; the **Lacuna wall** — 12 plaques (rows chiselled from `campaign.damnatio`, live) and a nine-bar cyan **witness strip** (dim when silent, lit with records); a desk with leather ledger, eight ink lines, wax seal and a **cyan map plane** with grid, pins and brass rim; high-backed chair, warm hanging lantern + two desk candles, two hardware-only point lights (warm + cyan), no new textures; static set ≈1.84k tris by constructor audit.
- **The seated Markus.** A second `markus_vellus.glb` loader sits him in the high-backed chair behind the desk (scale 0.84, sunk 0.50 m so the desk hides the legs; slot at world `(-5.98, -10.34)`, rot −0.12) as `entity_chancery_markus`; a procedural seated fallback remains without the GLB.
- **The Margin — the Chancery scribe GLB.** `public/models/chancery_scribe.glb` (358 objects, 8,698 verts, 16,200 tris, 21 materials, 1.80 m, 603,476 B; mesh/scene audit **pass/pass**; static; sha256 `69d3653a…f8abd`) swaps into `chancery_scribe_slot` at world `(-4.84, -9.32)`; on success it sets `data-scribe-loaded="1"`, hides the procedural scribe + label, adds the GLB + ink outline and its close-up **THE MARGIN / Scribe of the Lacuna** plate; on failure the fallback stays. Design: slender bowed hooded clerk in ink-black/charcoal with muted-teal lining, brass chain of office and lacuna seal, ink-stained fingers, an open ledger with a glowing cyan witness hash, a stylus, keys and a lacuna plaque. Preview: `docs/visuals/character_chancery_scribe_preview.png`; manifest `docs/blender/chancery_scribe_manifest.json`; generator `scripts/blender/chancery_scribe.py`; test `chanceryScribeAsset.test.ts` (hash + real GLB chunk parse).
- **Entities & dossier.** `entity_chancery` (hall), `entity_chancery_markus`, `entity_chancery_scribe` (category **Shadow Chancery**, action **Open the Civic Dossier** → Polity). `chanceryStory.ts` (7 tests) builds `chancery-lines`, `chancery-line-{cursus,legitimacy,lacuna,markus,briefing,door}`, `chancery-markus-line`, `chancery-lacuna-line`: the live 22-seat Cursus (current office/rank/tier), chain of title, Lacuna plaques + Witness Chain count/hash, both Storyteller Markus quotes + clipped `markusBriefing` when present (≤168 chars), and the handle-less door line; fresh = 5 or 6 lines, corrupt state fails safe, cap 6. TTS: no voice is wired for Markus, the hall or the scribe (see *Voices — the TTS engine, not wired*). `jumpToLandmark('chancery') → entity_chancery`; a roster click on any `entity_chancery*` uses the Chancery camera rather than the generic south-east roster orbit.
- **Proof.** `tests/e2e/chancery-district.mjs`: landmark → `entity_chancery`, Cursus `Civis Atlantis lit at rank 2 of 22 · tier 1`, Lacuna `12 plaques · 0 chiselled`, Markus quote, five–six capped lines, The Margin GLB requested + `data-scribe-loaded="1"`, both Markus and The Margin roster dossiers keep `chancery-lines`; captures `chancery-live.png`.

![Live capture of the Chancery of the Veil: the handle-less basalt door, brass knocker, Cursus Honorum plaques, Lacuna wall, ledger/map desk, seated Markus and The Margin](../docs/screenshots/chancery-live.png)

*Live capture (`docs/screenshots/chancery-live.png`, 1440×1260, from `tests/e2e/chancery-district.mjs`): the Chancery at a fresh Citizen campaign — Civis Atlantis lit at rank 2 of 22 · tier 1, 0 chiselled lacuna plaques, the Witness Chain silent.*

### Textures — the first image-mapped assets (Wave 5)

Until Wave 5 every mesh in the city was an untextured colour/emission material. The city now has **two real image-mapped surfaces**, both loaded in the browser from real files and both kept auditable:

- **Basilica rose window decal — cropped from the existing 2D plate.** `scripts/blender/textures/build_textures.py` crops the rose window `(856,95)–(990,229)` from `src/assets/images/lore_doctrine_basilica_1796066279679.jpg` into `scripts/blender/textures/basilica_rose.jpg` (768², sha256 `8b2cc3a0…`) plus a luminance-boosted emissive copy `basilica_rose_emissive.jpg` (768², sha256 `9c9ea3df…`). `scripts/blender/basilica_rose_window.py` builds a 256-triangle circular disc (radius 1.02, front face +Z, 4 mm backing in the same glass material) UV-mapped 0..1 with Principled **Base Color + Emission** using those images, and exports **`public/models/basilica_rose_window.glb`** (250,148 B, sha256 `4c805be7…`, 1 node `GEO-BASILICA-ROSE-DISC`, 1 material `MAT_BASILICA_ROSE_GLASS`, **2 embedded 768² JPEG images**, `baseColorTexture` + `emissiveTexture`, `emissiveFactor` 0.9, OPAQUE, doubleSided false, audit mesh/scene pass/pass). The world loader loads it with `GLTFLoader` and places it at **`(-10.2, 2.75, -6.72)`**, no rotation: 0.02 m behind the old `roseGlow`/brass-ring plane (`z −6.70`, glow hidden on load) and behind the tracery (`−6.69`), so the brass and spokes stay in front of the glass; the apse wall face is at `−6.85`, leaving 0.13 m clearance. On load it sets `data-rose-texture-loaded="1"` on the world container; a failure keeps the procedural glow and logs a warning. `textureDecalAsset.test.ts` parses the GLB JSON to assert the embedded images/one material/256 tris and the manifest hashes (2 tests).
- **Atlantean marble apse backdrop — generated, not cropped.** The plate's rose glass is art; for a larger wall surface the first generated texture was made with the image-gen workbench (`google-sub` / `gemini-3.1-flash-image`, since the default Google API key returned 402). Prompt: a *flat orthographic, seamless tileable, deep charcoal-blue Atlantean marble with brass and oxblood veins, chisel-led rune/spiral micro-ornament, gold flecks, ink-woodcut* surface. Output: `public/textures/atlantean_marble.jpg` (1,024², 1,100,804 B, sha256 `adcecb91…`; the earlier 16:9 attempt is `atlantean_marble_wide.jpg` 1408×768, kept as an alternate). Provenance, prompt, byte size and limits live in `docs/blender/generated_textures_manifest.json`; source copy `scripts/blender/textures/generated/atlantean_marble.jpg`. In the world a 4.46 × 4.16 m `MeshStandardMaterial` plane at `(-10.2, 2.3, -6.84)` — 0.01 m in front of the apse wall, behind the rose — shows it as a patterned dark-marble reredos; `THREE.TextureLoader` loads `/textures/atlantean_marble.jpg` (SRGB, anisotropy ≤4) and sets `data-marble-texture-loaded="1"`; the decal maps are SRGB too and are disposed on unmount. **Honest limit:** the generated marble is an AI-made seamless *attempt*, not guaranteed tile-perfect; it currently reads as a single backdrop, not tiled; the default Google route returned 402 credits-depleted and the working provider was the `google-sub` subscription. No plate pixels were used for this second surface.
- **What this proves.** (1) The existing 2D artwork can supply usable texture sources: a 134 px crop becomes a readable, glowing rose window with a real `baseColorTexture` and `emissiveTexture`; (2) the pipeline is plain Blender + Pillow + glTF, with source crop rects, hashes, node/tri/image counts and audit in `docs/blender/texture_sources_manifest.json` and `basilica_rose_window_manifest.json`; (3) the runtime can load and dispose embedded GLB textures and a sibling JPG without new libraries. **Still procedural:** all character GLBs, the Civic Quarter, Marble, Nocturne, Chancery and Basilica stone/brass remain colour/emission materials; a second crop pass could turn the candidate files (`scripts/blender/textures/basilica_floor_ring.jpg`, `nocturne_bar_still.jpg`, `cursus_pulvinar_panel.jpg`) into decals, and tiling marble on floors/walls is the next affordability decision.
- **Proof.** `tests/e2e/texture-decal.mjs` (new) loads the world at the Councils camera, asserts both resources are requested with real transfer sizes, waits for `data-rose-texture-loaded="1"` and `data-marble-texture-loaded="1"`, and captures `docs/screenshots/basilica-rose-textured-live.png` (1440×1260); the GLB/resource sizes are also asserted in `textureDecalAsset.test.ts`. The texture manifest files are `docs/blender/basilica_rose_window_manifest.json`, `docs/blender/texture_sources_manifest.json`, `docs/blender/generated_textures_manifest.json`.

![Live capture of the Basilica rose window decal from the 2D plate and the generated Atlantean marble apse backdrop, behind the brass tracery and spokes](../docs/screenshots/basilica-rose-textured-live.png)

*Live capture (`docs/screenshots/basilica-rose-textured-live.png`, 1440×1260, from `tests/e2e/texture-decal.mjs`): the Councils camera — the 768² rose-window decal (base + emissive) sits behind the 12-spoke brass ring, with the generated dark-marble wall panel behind it; a failure fallback keeps the previous procedural glow.*

### Textures — Wave 6: six more mapped surfaces

Wave 6 expands the map from the Basilica apse to six further surfaces across the city. The manifest is `src/components/world3d/worldTextures.ts`: each entry names a texture, its success marker and its fallback marker. One loader (`loadWorldTexture`) uses `THREE.TextureLoader`, `SRGBColorSpace`, `RepeatWrapping` and anisotropy `min(4, renderer.capabilities.getMaxAnisotropy())`, sets `data-*-texture-loaded="1"` on success or `data-*-texture-fallback="1"` on error, disposes on unmount, and leaves the original flat colour visible if the file fails.

| Surface | Asset (`public/textures/`) | Mapping | Success marker |
|---|---|---|---|
| Nocturne back-bar mural, behind the Tapster | `nocturne_bar_still.jpg` (562×768 plate crop, 138,377 B) | 1.33×1.82 m framed plane at nocturne-local (0.735, 1.94, −1.214), brass surround, dark-wood backing | `data-nocturne-bar-texture-loaded` |
| Nocturne bar front | `gilded_bronze.jpg` (1,024², 1,257,783 B) | existing 0.86×0.46 m bar front, repeat 2×1 | `data-bar-bronze-texture-loaded` |
| Amphitheatrum sand floor | `arena_sand.jpg` (1,024², 1,382,941 B) | existing 7.8×7.8 m sand top cap, repeat 2×2; blood pools/pennants untouched | `data-arena-sand-texture-loaded` |
| Palace plaza apron at the foot of the steps | `marble_opus.jpg` (1,024², 1,239,720 B) | new 4.4×2.2×0.06 m box centred (0, 0.04, −0.05), top y 0.07, repeat 2×1, tint 0xd9d2c1 | `data-marble-floor-texture-loaded` |
| Six existing banners (2 Basilica nave + 4 Nocturne) | `oxblood_damask.jpg` (1,024², 1,254,683 B) | cloth planes, repeat 1×2.8 | `data-damask-texture-loaded` |
| Marble columbarium wall | `basalt_ashlar.jpg` (1,024², 936,572 B) | existing 4.8×2.85 m wall around the niche grid, repeat 2×1 | `data-basalt-texture-loaded` |

- **Provenance.** The five new generated sheets (`oxblood_damask`, `gilded_bronze`, `arena_sand`, `basalt_ashlar`, `marble_opus`) were made with `google-sub` / `gemini-3.1-flash-image` via the image-gen workbench; prompts, byte sizes, sha256 and the honest "seamless attempt" note are in `docs/blender/generated_textures_manifest.json`. The bar mural is a real crop from the Nocturne plate (`lore_tavern_vice_domus.jpg`), copied to `public/textures/nocturne_bar_still.jpg`; its crop rect and provenance are in `docs/blender/texture_sources_manifest.json` and `scripts/blender/textures/nocturne_bar_still.jpg`.
- **Fallback and tests.** `worldTextures.test.ts` (3 tests) checks the manifest hygiene, JPEG bytes/sha against both provenance manifests and the single-loader wiring. `tests/e2e/texture-expansion.mjs` loads the world, waits for all eight success markers (six Wave-6 + rose + marble) at four landmark cameras, asserts no fallback markers and captures the four screenshots below; a blocked-URL remount sets all seven Wave-6 fallback markers and throws zero console errors. The Wave-5 `data-marble-texture-loaded` gap is also closed (`data-marble-texture-fallback` / `data-rose-texture-fallback` on failure).
- **Limits.** These are image *surfaces*, not a remade material library: character GLBs, the Civic Quarter, structures and most props remain colour/emission materials. The generated sheets are seamless *attempts* used with gentle repeats (damask 1×2.8; sand 2×2; bronze 2×1; ashlar 2×1; opus 2×1), not tile-verified PBR sets; there are no normal or roughness maps. The opus apron intentionally covers a 2.2 m stretch of the central ley road (its top y = 0.07 clears the road at 0.06). The pulvinar and floor-ring crops remain unused candidates.

![Live capture of The Nocturne with the back-bar still mural, gilded-bronze bar front and damask banners](../docs/screenshots/texture-expansion-nocturne-live.png)

*Live capture (`docs/screenshots/texture-expansion-nocturne-live.png`, 1440×1260, from `tests/e2e/texture-expansion.mjs`): the Nocturne camera — the cropped back-bar still mural behind the Tapster, embossed bronze on the bar front and oxblood damask on the banners.*

![Live capture of the Amphitheatrum with generated arena sand, blood pools and actors](../docs/screenshots/texture-expansion-arena-live.png)

*Live capture (`docs/screenshots/texture-expansion-arena-live.png`, 1440×1260): the Amphitheatrum landmark — generated trampled sand over the existing sand top cap, with the blood pools, pennants, spectators and actors untouched.*

![Live capture of the opus-sectile marble apron before the palace steps at the vetting camera](../docs/screenshots/texture-expansion-paving-live.png)

*Live capture (`docs/screenshots/texture-expansion-paving-live.png`, 1440×1260): the vetting camera — the tinted opus-sectile apron before the palace steps under the player and Examinator.*

![Live capture of The Marble with the basalt-ashlar columbarium wall around the niches](../docs/screenshots/texture-expansion-marble-live.png)

*Live capture (`docs/screenshots/texture-expansion-marble-live.png`, 1440×1260): The Marble landmark — basalt ashlar blocks around the niche grid, with the shrouded biers, lattice and brazier in front.*

### Wave 7 — label legibility, a draw-call baseline and the arena-sand seam

Wave 7 added no new buildings. It measured three things Wave 6 still left unknown and closed them with repeatable gates.

- **District label legibility gate.** At the overview camera the six district title plates were re-measured after Chancery and Nocturne joined the city: fitted title em was **7.57–11.44 px** (five of six under 11 px — the Wave-4 audit had only sampled three). Only the far tier changed. `districtFarScale()` (`ImperiumWorld3DView.tsx:206–243`) derives the far scale from the live fitted title size, view depth, viewport height and FOV: `clamp(2.8, target 12 px em, 6.5)`; measured scales are Basilica **3.949**, PANEM **3.149**, Asylum **3.462**, Marble **2.937**, Nocturne **3.883**, Chancery **4.441**. After: all six titles are **12.00 px em**, **0 pairwise overlaps**, all inside the safe area; the Nocturne close-up stays on the 1× tier (14.96 px). Mid (16–26 m) and near tiers, venue/actor visibility, and the safe-area gate are unchanged. Residual limits: the fit-shrunk Nocturne title still dips under 11 px around 20–26 m, and the 6.5× cap saturates below a ~490 px canvas. Evidence: `tests/e2e/world-label-legibility.mjs` (`LABEL_GATE_MODE=before` records the baseline), `docs/gamedev-team/wave-7/01-label-gate.md`, and the captures below.
- **Draw-call baseline.** After each `renderFrame()` a throttled (≈1 s) sensor writes `data-world-draw-calls`, `-triangles`, `-lines`, `-points`, `-geometries`, `-textures` and `-perf-at` on the world container (`ImperiumWorld3DView.tsx:5608–5630`, `:5954–5958`; removed on unmount). `tests/e2e/world-perf-budget.mjs` measures the default GPU path (ANGLE Metal Apple M1, 1440×900 viewport, 1147×720 canvas, DPR 1):

| Landmark camera | Draw calls | Triangles |
|---|---:|---:|
| Imperium Overview | 7,508 | 214,841 |
| Doctrinal Offices | 4,790 | 148,722 |
| Gladiator Arena | 1,357 | 51,772 |
| The Nocturne | 6,010 | 179,673 |
| The Marble | 3,062 | 100,950 |
| Chancery of the Veil | 1,994 | 49,578 |

  The same overview under `SWIFTSHADER=1` (no ink outlines) measures 4,041 calls / 203,185 triangles: **3,467 of the 7,508 overview calls (46.2%) are GPU-only outline draws**. This is a recorded baseline, **not** an enforced budget. The report proposes a distance LOD/cull for ink outlines (up to ~3.5k calls), merging/instancing static geometry and coalescing district outlines, with an eventual overview target of ≤4,500 calls. Counts are draw calls/triangles only — no FPS or memory claim is made, and Asylum was not sampled. Evidence: `docs/gamedev-team/wave-7/02-perf-budget.md`, `docs/screenshots/perf-budget-overview-live.png`.
- **Texture seam audit.** `scripts/blender/textures/seam_audit.py` matched each repeated sheet's edges and rendered 16 seam contact sheets. Only `arena_sand` failed as used (a bright y-wrap step); a `candidates/arena_sand_seamless.jpg` composite (1024², 597,801 B, sha `032a7043…`) passes both axes and was adopted as `public/textures/arena_sand.jpg` (y luma step 12.43 → 0.48). `docs/blender/texture_seams_manifest.json` records before/after metrics and guard rails: never wrap `gilded_bronze` or `basalt_ashlar` on y, keep `marble_opus` safe on both axes, keep `oxblood_damask` at 1×2.8. The `cursus_pulvinar_panel.jpg` crop was evaluated as a 1.3–1.5 m framed fresco (Ludi Cursus pulvinar wall, Basilica nave side or Chancery stair hall) but is **not integrated**. Evidence: `docs/gamedev-team/wave-7/03-texture-depth.md`, `texture-seam-*.png`, `texture-seam-cursus_pulvinar-mock.png`.

![Live capture of the six overview district labels after the Wave-7 legibility gate](../docs/screenshots/label-legibility-live.png)

*Live capture (`docs/screenshots/label-legibility-live.png`, 1440×1120): all six district titles are 12 px em at the overview, with no overlaps — Chancery, Basilica, PANEM, Asylum, Nocturne and The Marble are individually readable.*

![Close-up capture of The Nocturne with the 1× label tier and its tavern sign](../docs/screenshots/label-legibility-closeup.png)

*Live capture (`docs/screenshots/label-legibility-closeup.png`, 1440×1120): the Nocturne camera — district and venue labels stay on the untouched 1× tier (title 14.96 px em); the before/after evidence is in `01-label-gate.md`.*

![Overview capture from the draw-call telemetry E2E](../docs/screenshots/perf-budget-overview-live.png)

*Live capture (`docs/screenshots/perf-budget-overview-live.png`, 1440×900, scrolled to the canvas): the overview measured for the draw-call baseline — 7,508 calls / 214,841 triangles on the default GPU path.*

### Wave 8 — Sanctuarium Aetheris, five office keepers and the ink-outline budget

Wave 8 built the Aetherium on the southern rim and turned the five Doctrinal Office pavilions from schematic stands into fully character-dressed stations. It also paid the first instalment on the Wave-7 draw-call debt.

- **Sanctuarium Aetheris.** At **`(-0.8, 13.1)`**, yawed 180° so the open nave faces north across the plaza: a dark three-step plinth, six brass lamp-rib pillars with cyan slits, three ribbed pointed arches and gold gabled ribs, a ring pool with a cyan disc, and the **Aether core** — a cyan octahedron scaled ×1.14 inside three precessing brass gyroscope rings, with beam cones — plus three lecterns, two reliquary cabinets, two oxblood banners, wax candles and steam. One cyan `PointLight` is hardware-only. Landmark **Sanctuarium Aetheris · Flamen**, camera `[-0.2, 5.9, 6.1] → [-0.8, 2.25, 13.15]`; pickables **`entity_sanctuary_aetheris`** and **`entity_flamen_aetheris`** (new category **Aetheric Faith**; the Aether Flamen is the landmark's default dossier). A `SANCTUARIUM AETHERIS` plate sits at y 4.22 and stays in the `other`/close-up tier — the six overview district plates are unchanged. `src/game/aetherSanctuaryStory.ts` (6 tests) builds `aether-grid-board`: five live rows (Faith `N / 100 · <tier>`, Dominance `N%`, Aether grid `N / cap charged`, Aether cores `N in reserve`, Creed) and the Flamen line, with the closing *“The coil answers no prayer it cannot power.”* A `aether-bubble` shows within 4.2 m of `AETHER_FLAMEN_WORLD = (0.08, 12.78)`.
- **Flamen Aetheris GLB.** **`public/models/aether_flamen.glb`** — 222 mesh objects, 17,096 tris, 18 materials, 1.94 m, **649,496 B**, two embedded 512² JPEGs, mesh/scene audit **pass**, sha256 `8c757b4b…`. The hooded dark-robed keeper has a gold mask with cyan lit eyes, a spiked halo and crescent back-ring, a gold shoulder-rail, and a brass-relief **Codex** held at the chest with a cyan core jewel; the damask stole and box panels are UV-mapped. Loader swaps it into `aether_flamen_slot`, sets `data-aether-flamen-loaded="1"`, hides the procedural fallback and keeps the fallback when the request fails. Preview `docs/visuals/character_aether_flamen_preview.png`; report `wave-8/02-flamen-glb.md`.
- **Five Doctrinal Office keepers.** Every pavilion now has a bespoke Blender model swapped into its slot on load (procedural fallback stays on failure; every model is static, faces +Z, origin at the feet, audit mesh/scene **pass**, Khronos validator 0 errors):

| Keeper | GLB | Objects · tris | Height | Bytes | Embedded texture |
| :--- | :--- | :---: | :---: | :---: | :---: |
| Chemist — **Magister Chemiae** | `chemist_magister_chemiae.glb` | 251 · 16,414 | 1.90 m | 546,172 | 1 × 512² |
| Psychiatrist — **Medicus Mentis** | `psychiatrist_medicus_mentis.glb` | 351 · 17,844 | 1.91 m | 679,236 | 1 × 512² |
| Executioner — **Carnifex Imperii** | `executioner_carnifex_imperii.glb` | 237 · 21,468 | 2.13 m | 680,584 | 1 × 512² |
| Libitinarius — **Undertaker of the Marble** | `libitinarius_undertaker.glb` | 257 · 16,792 | 1.98 m | 547,576 | 1 × 512² |
| Eugenicist — **Magister Generis** | `eugenicist_magister_generis.glb` | 332 · 16,802 | 1.85 m | 697,484 | 2 × 512² |

  The Chemist is a brass plague-mask alchemist with violet-ringed lenses, a glowing swan-neck retort and alembic, eight violet vials and a crimson tabard; the Psychiatrist has a chrome head-mirror, a cyan neural lattice inside a brass roundel and a brass clockwork console; the Executioner is 2.13 m of black-and-gold armour with a gold death-mask helmet, eagle breastplate, leather pteruges and a tall crimson-lined axe; the Libitinarius is the gold-masked undertaker with a damask stole, brass balance, soul-weight and censer (also loaded at The Marble, `data-libitinarius-loaded="1"` / `data-libitinarius-marble-loaded="1"`); the Eugenicist was rebuilt from the portrait as a grey-haired, teal-monocled **Magister Generis** in a dark-green robe with oxblood stole, skull clasps, calipers and ledger (the old `magister_generis.glb` is preserved, untouched). Texture crops were cut from `public/textures/oxblood_damask.jpg` and embedded as 512² JPEGs (`scripts/blender/textures/char_*_*.jpg`). Loader markers: `data-chemist-loaded`, `data-psychiatrist-loaded`, `data-executioner-loaded`, `data-libitinarius-office-loaded`, `data-magister-loaded`, and `data-office-cast-loaded="5"` when all five are present. Previews `docs/visuals/character_{chemist,psychiatrist,executioner,libitinarius,eugenicist}_preview.png`; reports `wave-8/05`–`09`.
- **Ink-outline budget (W8-C, wired).** `src/components/world3d/inkOutlineBudget.ts` (628 lines, 9 tests) merges every **static** outline into one world-space `LineSegments` bucket (same shared material/renderOrder), hides/detaches the per-mesh line children, and applies a distance LOD with hysteresis (`showBelow 26 m` / `hideBeyond 32 m`) to the outlines that must stay dynamic (animated rigs and async GLBs). The world view now wires it after the scene and async GLB loads. Measured by `world-perf-budget.mjs` after the additions: **overview 5,792 calls** (was 7,508; **−1,716, −22.9%**) / 324,593 tris; **offices 4,001** (was 4,790; −16.5%) / 223,174; arena 1,255; Nocturne 5,093; The Marble 3,279; Chancery 1,034. The overview still exceeds the report's ≤4,500 target because Wave 8 added a district and six character GLBs on top of the Wave-7 baseline — the merge/LOD is a real saving, not a met budget. `data-world-*` telemetry is unchanged. Report `wave-8/04-outline-lod.md`.
- **Verification.** `npm run lint` clean; `npm run build` clean; full `npm test` **2,148 pass / 0 fail** (new `aetherSanctuaryStory` 6 and `inkOutlineBudget` 9 tests); **14 focused E2Es** pass sequentially — the Wave-7 twelve plus **`aether-sanctuary.mjs`** (landmark → `entity_flamen_aetheris`, board rows, Flamen line, GLB marker, roster `entity_sanctuary_aetheris`, capture `aether-sanctuary-live.png`) and **`office-cast.mjs`** (all five keeper GLBs, chips and dossiers, `office-cast-live.png`). `world-click-pick.mjs` was updated: the new sanctuary/pickables cover the old south-lane ground point, so the open-ground click now uses **`[1.0, 0, 9.1]`** (grid-swept; walk still HUD `MOVE`→`IDLE`). `world-perf-budget.mjs` re-ran against the merged outlines. See `docs/gamedev-team/wave-8/*`.

![Live capture of the Sanctuarium Aetheris: the brass lamp-rib chapel, glowing Aether core, ring pool and Flamen Aetheris](../docs/screenshots/aether-sanctuary-live.png)

*Live capture (`docs/screenshots/aether-sanctuary-live.png`, 1440×1260, from `tests/e2e/aether-sanctuary.mjs`): the Aether core inside its three gyroscope rings above the pool, the Flamen Aetheris GLB at the lectern, with the plaque and landmark fully in frame.*

![Live capture of the Doctrinal Offices with all five keeper GLBs in their pavilions](../docs/screenshots/office-cast-live.png)

*Live capture (`docs/screenshots/office-cast-live.png`, 1440×1260, from `tests/e2e/office-cast.mjs`): all five keepers in their pavilions — the rebuilt Magister Generis, the masked Chemist, the mirror-bearing Psychiatrist, the 2.13 m Executioner and the Libitinarius at the right; all five chips and dossiers were asserted in the same run.*

### Wave 9 — Civic Instruments: the role-bound desk

Wave 9 gave the three economic instruments a home inside the 3D world after the War Table left the civic nav. The new **Civic Instruments · Role-Bound Offices** panel (`src/components/CivicInstrumentsPanel.tsx`) sits directly below the Civic Role panel and is rendered for every vetted campaign. Its three cards are always visible so the role dependency is legible; only the active role's card is usable, and the other two state the offices that unlock them.

- **Officina Scientiae — Research Window** (Archivist: Archivist, Scientist, Chemist, Psychiatrist, Eugenicist, Libitinarius): shows `N/11` researched and opens the existing `TechTreeModal` ("Four Lanes of the Imperium"). **Legation Licences — Tech Exchange** (Envoy: Diplomat, Secret Agent, Custos Umbrae, Speculator Civitatis): lists allied, unowned, prerequisite-ready techs at the existing 70% licence price and calls `exchangeTech` (including +3 Doctrine Spread to the ally). **Port Ledger — AMS Trade Corridors** (Steward: Debt Collector, Consiliarius Integritatis, Imperator): shows active routes and net DA/cycle, the best open lane from `listOpenableTradePairs` + `computeRouteEconomics`, and opens it for 200 DA or maximises affordable corridors. All other roles see every card locked with its role hint. The pure module `src/game/civicInstruments.ts` (5 tests) derives every option and preview; the App callbacks use the existing engines, so research, licences and routes persist through the autosave.
- **Evidence.** `tests/e2e/civic-instruments.mjs` proves Scientist→Archivist research (`0→2`), Diplomat→Envoy licensing (`Doctrinal Kernel — 182 DA`, DA `2000→1818`) and Debt Collector→Steward trade (routes `1→2`, DA `2000→1800`, best lane `+71 DA/cycle`), with the other two cards locked in each state. Capture below. The active instrument is also announced by `data-testid="civic-instrument-active"` and the inline result by `civic-instrument-message`.

![Live capture of the Civic Instruments panel as Steward: Port Ledger active, Research Window and Tech Exchange locked behind their roles](../docs/screenshots/civic-instruments-live.png)

*Live capture (`docs/screenshots/civic-instruments-live.png`, 1440×900, from `tests/e2e/civic-instruments.mjs`): the Steward view after opening the richest new corridor — Port Ledger is active, the two neighbouring cards are locked with the office families that unlock them, and the result line reports the 200 DA corridor.*

### Wave 10 — the War Table returns at Magistrate+

At **Magistrate+** the **War Table** is in the nav again, with its Global Strategic War Table map, Court Ledger, four tabs (Directives, Covert, War, Realm, etc.) and the three 3D AP launch buttons. `visibleTheaters` no longer filters `wartable`, `onNavigateTheater` accepts it under the stage gate, and the old early rejection of `siege` / `assassination` in `launchCombatMission` is gone (`canLaunchCombatMission` still enforces Magistrate+). A foreign campaign now returns to the **War Table** when it concludes; `brawl` / `gladiator_games` still return to Polity and `vetting_duel` to `world3d`. Below Magistrate the War Table stays hidden, and the save loader / clamp still repair a saved `theater: 'wartable'` to `world3d`; at Magistrate+ the same save round-trips. The war table is the economy's strategic frame once more, while the role-bound instruments above stay the quickest route to research, licensing and a single corridor.

- **Evidence.** `tests/e2e/war-table-return.mjs` boots a Magistrate+ campaign, asserts the War Table nav item and both launch buttons (`Launch 3D AP Tactical Siege`, `Assassinate Chief Regulator (3D AP)`), captures the table, launches a 3D AP Siege and finds `CombatArena3D` with `Bastion Enforcer` and `Regulatory Siege Turret`; two captures below.
- **Verification (Waves 9–10).** `npm run lint` clean; `npm run build` clean; full `npm test` **2,158 pass / 0 fail**; **16 focused E2Es** pass sequentially (14 plus `civic-instruments.mjs` and `war-table-return.mjs`).

![Live capture of the restored Global Strategic War Table at Magistrate+](../docs/screenshots/war-table-return-live.png)

*Live capture (`docs/screenshots/war-table-return-live.png`, 1440×900, from `tests/e2e/war-table-return.mjs`): the restored War Table — global map, Court Ledger, Court Ledger pair standing, the 3D AP launch buttons and the War Table tabs.*

![Live capture of the 3D AP Siege opened from the War Table on the Amphitheatrum tactical grid](../docs/screenshots/war-table-siege-live.png)

*Live capture (`docs/screenshots/war-table-siege-live.png`, 1440×900, from `tests/e2e/war-table-return.mjs`): a foreign `siege` launch reaching `CombatArena3D` — the Imperial Tactical Siege grid with the Bastion Enforcer and Regulatory Siege Turret present.*

### Wave 11 — the Eugenecist's Frankenstein

Wave 11 gives the beast laboratory’s darkest verbs a stage. `EugenicsExperiment3D` is a self-contained, full-screen gothic operating theatre (a sibling of `BeastBreeding3D`, not a replacement): violet portal ring, twin tesla coils, gene-vats, brass candelabra, a marble slab and a raised shroud under a single lamp, with the **Magister Generis** office GLB — the Eugenicist — standing at the table as operator. The camera trucks through four real-time beats: **THE BINDING** (prep), **THE TRANSFUSION** (`charge`, 2.4 s), **THE FALLEN** (`fallen`, 5.0 s) and **THE PROGENY** (`born`, 7.6 s). Shockwave rings, hit bursts, three procedural lightning arcs, a white flash and an exposure kick fire on the beat; the victim is hidden at THE FALLEN under a shroud that grows across the slab with a soul-wisp rising; at THE PROGENY the progeny rig swells into place while two gold rings mark the newborn.

The deterministic engine runs **before** the curtain: `onHybridBreedSentient` / `onCrossBreedBeasts` resolve the splice, write the real state (consumed slave/heir/spouse, added Sentient Hybrid or Chimera, `−300`/`−350 DA`, ethics/tyranny, `markusBriefing`), then open the overlay with that scene. The component never touches campaign state. **THE FALLEN** card names the victim and role (`eugenics-fallen-name`); a beast × beast cross-breed renders **no fallen card**; **THE PROGENY** card names the hybrid/chimera (`eugenics-progeny-name`). Leaving is disabled until the progeny rises (`Leave the Theatre` at born); `Escape` closes only after birth. `data-phase`, `data-mode`, `eugenics-canvas-wrap[data-eugenicist-loaded]` and the two cards are the E2E contract.

- **Evidence.** `tests/e2e/eugenics-cinematic.mjs` boots a seeded campaign (Genetic Splicing researched, a tamed Molossian Hound and Caspian Panther, a slave and an heir), then proves **Hybrid w/ Slave** (Aelia the Bound → Sentient Hybrid `Brutus × Aelia`), **Hybrid w/ Heir** (Caius Corvus → `Brutus × Caius`) and **Cross-Breed** (`Chimera Brutus/Nox`, no fallen card), including autosave persistence of the hybrids/chimera, the costs and the consumed slave/heir. `src/game/eugenicsCinematic.test.ts` pins the four phases, cards, phase timings, App wiring and E2E coverage. The 15 s CDP transport timeout is retried (`evaluateRetry`) because a fresh 3D scene can stall a single evaluate; the shadow map is 1024² for the same reason.
- **Captures.** `docs/screenshots/eugenics-fallen-live.png` and `docs/screenshots/eugenics-progeny-live.png`, both 1440×900, taken by the E2E at the fallen beat (after the card rises) and 900 ms after birth.

![The Fallen beat of the Eugenecist's Frankenstein operating theatre](../docs/screenshots/eugenics-fallen-live.png)

*Live capture (`docs/screenshots/eugenics-fallen-live.png`): THE FALLEN — Aelia the Bound, a slave of the house, is covered on the slab; the fallen card names her while the portal and coil arcs flare and the Magister waits at the table.*

![The Progeny beat of the Eugenecist's Frankenstein operating theatre](../docs/screenshots/eugenics-progeny-live.png)

*Live capture (`docs/screenshots/eugenics-progeny-live.png`): THE PROGENY — the Sentient Hybrid `(Brutus × Aelia)` stands on the slab; the memorial fallen card remains at left, the ledger records −300 DA, −18 Ethics, +5 Tyranny, and Leave the Theatre unlocks.*

### Wave 12 — the Domus takes the stage

`DomusCeremony3D` (canvas 2D) stages the four household rites in the full-screen `domus-cinematic` overlay: office investiture, dosing, adultery, discipline. It is deliberately small and dark — a table, two or three `buildArticulatedHumanoid` actors, one accent light, 280 dust motes — so the gesture reads before the scenery. Its ledger replaces the stacked DiceRollOverlay: a roll of 46 is written as `LUCK CHECK — 46 / 100` on the panel. `domusPets` adds two procedural buttons per pet in the Domus Hub (Serve Alcohol, dose Soma/Nectar/Dust) and the results flow through the existing tavern/vice state. The four live captures are `docs/screenshots/domus-office-live.png`, `domus-dose-live.png`, `domus-adultery-live.png`, `domus-discipline-live.png`; `domus-ceremonies.mjs` is the 17th focused E2E (2,173 unit tests). The Atlantis Mädchen have their three existing plates; their dedicated animated pass is queued.

### Waves 14–15 — ink stages, true ledgers and the Mädchen Yard

The three house stages now share one **Ink Stage Kit**: `addInkOutline` moved to `src/components/scene3d/inkOutline.ts`, the World wraps it with its own material, and `DomusCeremony3D` / `EugenicsExperiment3D` add their ink linework after the scene is built (`data-ink-stage-lines` on the stage root). The domestic stage left the near-black pass behind: `basalt_ashlar`, `marble_opus` floor, `gilded_bronze` and `oxblood_damask` now carry the old grey boxes, exposure rises to 1.55, its camera moves to `FOV 40, (0, 3.2, 9.5) → (0, 1.45, 0.55)`, court actors stand at 1.40–1.48 scale on a 0.34 m dais, and the audit's measured luminance moves from the high teens into the mid-30s. The eugenics theatre gets the same pass (`FOV 42`, `(0, 4.0, 10.2)`, exposure 1.28, 1.25-scale progeny). Both stages keep the hardware-only light rule and dispose their stage textures.

The other half is truthful copy: `DomusCeremonyScene.outcome` now distinguishes caught / hidden adultery, backfired / held discipline, and office/dose results; the ledger and the third beat say what the engine actually did. A new **Deed Cinema** (`DeedCinematic3D`, `data-testid="deed-cinematic"`) follows a newly recorded deed with three authored beats — THE DEED → THE CENSOR'S LEDGER → THE COURT REMEMBERS — a brand card, the real Ethics / Notoriety / Cycle ledger and a lock until the brand sets. `tests/e2e/deed-cinematic.mjs` forces a cycle-2 caught adultery and checks the persisted brand `Adulterer` and `Notoriety 6`; the capture is `docs/screenshots/deed-cinematic-live.png`.

Finally, the **Mädchen Yard** at `(8.15, 11.9)` gives the training path a physical home on the south-east court: basalt plinth, marble drill floor, cyan holo rings, two pells, a weapon rack, banners and the drillmaster **Vibia Ferox**, with the Blender **Mädchen Vanguard** (`madchen_vanguard.glb`, 1.86 m, 23.7k tris) in the vanguard slot. The yard uses the existing adult Mädchen order — no new canon or age framing; the vanguard is an adult elite warrior.

![The Mädchen Yard in the 3D world](../docs/screenshots/madchen-yard-live.png)

*Live capture (`docs/screenshots/madchen-yard-live.png`): MÄDCHEN · TRAINING YARD with the Vanguard GLB, drillmaster Vibia Ferox, pells and the arena ring behind; the live board rows read `Lyra Corvus — MÄDCHEN · ELITE · MARTIAL` and `Aemilia Vex — MÄDCHEN · MARTIAL, drill 1/4`.*

### Wave 16 — the city admits the war

The city's chrome now tells the truth about the war the War Table restored. Where the HUD once closed with "there is no world map and no war abroad", it now reads *"The city keeps the peace the War Table spends — its campaigns are argued from the magistrate's chair."* The palace hologram dossier — unchanged geometry, unchanged 44 pickables — appends the live footing (`Hostile War: 3` on the opening campaign, naming the Europan Regulatory Directorate, the Eurasian Iron Syndicate and the Celestial Mandate Directorate); a rival legation whose base nation is in Hostile War gets the war line with its Regulatory Grip, while a neutral rival keeps the regulatory-sanctions line; and the dynasty's villa is **Domus Corvus**, never *Domus Domus Corvus*. The chronicle is plain data (`src/game/cityChronicle.ts`: `cityWarFooting`, `rivalLegationLine`, `houseShortName`), consumed by both `ImperiumWorld3DView.tsx` and `progressionGuide.ts`.

![The city header, palace dossier and war footing](../docs/screenshots/world-war-footing-live.png)

*Live capture (`docs/screenshots/world-war-footing-live.png`, 1440×1260): a Magistrate save on the overview — the War Table is back in the nav and the HUD copy points to it; the palace dossier carries `Hostile War: 3` and the three hostile powers; the villa reads `Domus Corvus & Patrician Houses`.*

### Wave 17 — the guide points at real places

The top strip is the first thing a player reads, so it now says only what a click can reach. `progressionGuide.ts` gives the Domus steps concrete anchors: **Send her to the Atlantis Mädchen** (`domus-heir-card`) when a daughter has the grit, **N drills remain** while she is enrolled, and the **Domus Hub** (`household-hub-panel`) after she graduates. Research is role-gated: `hasResearchInstrument(campaign)` gives `first_research` its **Open the Tech Tree** CTA only for the Archivist family; every other role reads **Open Civic Instruments** and lands on the role-bound instruments panel. The War Table's research button follows the same gate, and App's objective handler refuses a disallowed tree request with a toast rather than opening an empty promise. `CampaignObjectivesPanel` carries each anchor, `App.tsx` scrolls whitelisted targets into view after the tab switch, and `TechTreeModal` exposes `data-testid="tech-tree-modal"` so the proof can assert what did not open.

![The next-step strip sending the player to the heir card](../docs/screenshots/onboarding-domus-guide-live.png)

*Live capture (`docs/screenshots/onboarding-domus-guide-live.png`, 1440×900): a Domus save where the daughter is eligible — the guide reads **Send her to the Atlantis Mädchen**, CTA **Open Her Heir Card**, with the world camera reset to the Imperium overview for the shot.*

![The CTA landing on the heir card](../docs/screenshots/onboarding-domus-cta-landing-live.png)

*Live capture (`docs/screenshots/onboarding-domus-cta-landing-live.png`, 1440×900): after the CTA — Polity → House & Lineage, the heir card and her **Atlantis Mädchen** button inside the viewport.*

**Evidence.** `src/game/progressionGuideLayers.test.ts` (6 tests); `tests/e2e/onboarding-codex-handoff.mjs` (Domus save: guide CTA → House & Lineage and the Mädchen button in view; Citizen save: milestone buttons only **Enter the Civic Quarter** and **Open Civic Instruments**, and neither opens the tree; clean canvas for both captures). The E2E explicitly dismisses the 4.2 s Load toast before the guide shot and waits for the anchored heir button — not the hub — before measuring the landing, so a screenshot cannot pass on a half-finished smooth scroll. Frozen: lint + build clean, full `npm test` **2,210 pass / 0 fail**, focused E2Es **22**.

### Wave 18 — four more image-mapped surfaces

Wave 6 mapped the first six environment textures; Wave 18 adds four generated 1024² sheets (google-sub; no plate crops) to places the player stands in. Each goes through the shared marker loader — a successful fetch sets `data-…-texture-loaded="1"`, a failed one sets the `-fallback` marker and leaves the flat material — and all four keys are removed from the container on cleanup.

- **Asylum Isle court — `asylum_mindweb_mosaic.jpg`.** Teal, black-violet and brass tesserae laid in concentric **watchful-eye mandalas**, with cyan neural-filament circuits between them. Applied across the Panopticon court disc (repeat 1×1); `emissive` teal at 0.18 lets the eye pattern read at the Asylum landmark camera under the holo ring.
- **Chancery of the Veil — `chancery_veil_velvet.jpg`.** A near-black violet velvet veil with gold-thread star sigils and closed eyes, hung on the back wall behind Markus and The Margin (repeat 1.6×1). The warm brass desk and lamplight now sit against a textile, not flat purple stone.
- **Mädchen training yard — `madchen_drill_floor.jpg`.** Pale ivory marble and charcoal basalt inlays with crimson chevrons, brass hairlines and rivets, mapped on the yard's 1.84 × 1.34 m drill-floor slab (repeat 1.3×1). It is a small, busy surface under the pell posts, so it reads as inlaid drill-yard stone more than as a billboard.
- **Palatium — `palace_porphyry.jpg`.** Deep purple-red porphyry with eagle-and-laurel gold inlay on the palace steps and the large acropolis plinth. The first capture used only the steps and the Palace camera could not see them, so the plinth shares the same porphyry material; the eagle squares now read from the throne camera.

![texture-pass asylum](../docs/screenshots/texture-pass-asylum-live.png)

*Live capture (`docs/screenshots/texture-pass-asylum-live.png`, 1440×1260): Asylum Isle court — the watchful-eye opus sectile disc inside the golden panopticon ring.*

![texture-pass chancery](../docs/screenshots/texture-pass-chancery-live.png)

*Live capture (`docs/screenshots/texture-pass-chancery-live.png`, 1440×1260): the Chancery back wall — violet veil velvet with gold thread behind Markus and The Margin.*

![texture-pass madchen](../docs/screenshots/texture-pass-madchen-live.png)

*Live capture (`docs/screenshots/texture-pass-madchen-live.png`, 1440×1260): the Mädchen training yard — the crimson-chevron drill floor under the Vanguard and drillmaster, with the arena beyond.*

![texture-pass palace](../docs/screenshots/texture-pass-palace-live.png)

*Live capture (`docs/screenshots/texture-pass-palace-live.png`, 1440×1260): the Palatium — eagle-and-laurel porphyry on the plinth and steps beneath the throne and holo dome.*

**Evidence.** `src/game/worldTexturePass.test.ts` (3 tests: key/attr uniqueness against the frozen Wave-6 pairs, JPEG bytes + SHA-256 parity with the `wave18` manifest block, world loader/material/cleanup pins) and `tests/e2e/texture-pass.mjs` (waits for all four `-loaded` markers, asserts no fallbacks and >50 KB wire transfers, re-checks markers after each landmark, asserts clean console, writes the four 1440×1260 captures above). Frozen: lint + build clean, full `npm test` **2,215 pass / 0 fail**, focused E2Es **23**, docs 184.

### Wave 20 — one sheet, one face

The fit pass after the sixteen-seat review changed mapping, not the sheets: the Asylum's eye-mandala mosaic now covers only the cylinder cap (a flat dark-teal rim material closes the sides); the Palatium plinth uses its own cloned `(2, 1.63)` repeat and porphyry material while the steps keep theirs; the Chancery velvet emissive is lifted to `0xd8ccff` × 2.0 so the gold-thread sigils read against the drape; the Mädchen drill floor repeat is `[1, 1]`; and the manifest's Chancery face is `[3.4, 2.5]` (the Palatium's local steps sit below the throne frame). `texture-pass-{asylum,chancery,madchen,palace}-live.png` were recaptured by `texture-pass.mjs` after the change. See the Wave 20 synthesis and `07-texture-fit.md` in `docs/gamedev-team/wave-20/`.

### Wave 21 — the Palatium staged, the Deed heard

The throne room now reads as a staged court. The palace camera is a front-right three-quarter view `[2.75, 3.55, 3.6] → [0.15, 2.75, −3.95]` (a west-side attempt put the Examinator's giant nameplate in frame; the east side clears it). The hall face uses the existing Wave-18 `basalt_ashlar` map on `palaceHallFaceMat` (`data-palace-hall-ashlar="1"`); a pointed portal with a brass frame and dark leaf, four marble pilasters, two glowing lancets and a marble/brass cornice now sit in it. The eight front/back columns carry base, collar, shaft, capital and brass abacus (front row `−3.35, −2.3, 2.3, 3.35`, centre bay open; back row `−3…3`). A new dais (3.0×0.2×1.7, local z 2.2) seats the throne: marble base, oxblood cushion (`throneCushionMat`), tall marble back, brass rails/finials/crest and armrests. Imperator Aurelian and the two guards stand on the dais in front of the hall — `(0, 1.3, −3.14)` and `(±1.24, 1.3, −2.86)` — not behind the old column row; the Imperator's nameplate is raised to `2.6` so the crown reads. The plinth top is basalt with a bordered 4.4×2.0 inlay; the porphyry map is cloned with repeat `(1, 0.46)` on its own material, a single framed inlay (this supersedes the Wave-20 whole-plinth `(2, 1.63)` repeat). The dome gets its own darker brass (`palaceDomeMat`: `0x51412d`, roughness 0.62, metalness 0.55, emissive `0x4a3014` × 0.22) so it stops reading as a clipped bright ball.

**Measured.** `palace-throne.mjs` reads `data-palace-subject-visible` / `data-palace-subject-height`: **216 px** subject height (gate ≥150), dome crop mean luma **82.7** and **3.1%** pixels above 200 (gates ≤110 and <5%), `hallAshlar=1`, `porphyryLoaded=1`.

![palace throne](../docs/screenshots/palace-throne-live.png)

*Live capture (`docs/screenshots/palace-throne-live.png`, 1440×1260): the staged Palatium — Imperator Aurelian on the throne dais at the front of the basalt hall, guards at his shoulders, with the cased columns, lancets, controlled dome and the porphyry inlay on the plinth.*

**Deed sound (`W2-AUDIO-12`).** The Deed Cinema now has its own score: `DeedCueBeat` (`one|two|three|done`), `audioEngine.playDeedCue(virtue, beat)` re-arms a score duck per beat (`DEED_CUE_DUCK`: 2600/2600/2600/2500 ms; duck 0.4 for 600 ms) with a bright major root (261.63 Hz) for a virtue and a low minor tritone root (146.83 Hz) for a vice; `DeedCinematic3D` fires a cue on each phase transition and `musicEngine.releaseDuck()` closes the dip when the chamber closes. The Mädchen Yard gains a world cue: `WorldCueKind` includes `madchen_yard`, and the Mädchen landmark jump plays it.

**Evidence.** `src/game/palaceStage.test.ts` (2 tests), updated `src/game/worldTexturePass.test.ts` (3 tests), `tests/e2e/palace-throne.mjs`, and the audio/music tests. Frozen: lint + build clean, full `npm test` **2,243 pass / 0 fail**, docs + parity + artwork **184 pass**, 24 focused E2Es; `texture-pass.mjs` recaptured the palace texture shot with the new camera, and the audio-affected `deed-cinematic`, `domus-ceremonies`, `eugenics-cinematic` and `madchen-yard` E2Es were re-run.

### Wave 22 — truth on the chrome

The truth pass touches the world chrome and the coffer, not the skyline. The 3D HUD's footer line now carries the city's actual mood in the same sentence as the sovereign state: `world3d-city-mood` reads `The city still believes in the throne — trust 41 · fear 28 · resentment 41.` on the opening save and `The city mutters against the throne — trust 40 · fear 29 · resentment 41.` after one domestic White broadcast. The line comes from `cityMoodLine` (the city speaks through `publicMoodLine` at intensity ≥ 60 or every fourth cycle, otherwise the `computePublicMood` tally speaks) and sits inside the existing dark glass status bar, left of the `Civic exploration` hint — no new panel, no overlay.

On the War Table's **Covert** page, the propaganda buttons now wear their costs (`White Propaganda · 60 DA`, `Memetic Warfare · 170 DA`, `Domestic Broadcast · 60 DA`), sink to a disabled state with a native `Requires N DA` reason when the treasury is short, and feed a **Broadcast Receipts** block above the buttons: the newest three records, each with its cycle, technique → target and the engine's own outcome sentence. The State Control meter (`propaganda-state-control`) shows the live `N/100`. In **Vice & Labs**, the sovereign's own habit joins heat and dealers on the right: `Your habit N/100`, and after a dry cycle `withdrawal 3/100 · Aether grid −1 energy this cycle` with the `Take Soma` / `Take Nectar` / `Treat Your Own Addiction (150 DA)` buttons.

![The HUD mood line and the restored world](../docs/screenshots/propaganda-mood-hud-live.png)

*Live capture (`docs/screenshots/propaganda-mood-hud-live.png`, 1440 × 900): after domestic White → domestic Black → foreign White broadcasts, the world HUD reads `The city mutters against the throne — trust 39 · fear 36 · resentment 42.` under the Imperium overview.*

![Covert page with receipts and costs](../docs/screenshots/propaganda-mood-live.png)

*Live capture (`docs/screenshots/propaganda-mood-live.png`, 1440 × 900): War Table → Covert with all eight domestic crafts — domestic White then domestic Black then a foreign White broadcast; State Control 10/100 → 12/100 (White) → 18/100 (Black) and the newest-first receipts show the real outcomes and belief vectors.*

**Evidence.** `propagandaFeedback.test.ts`, `cityChronicle.test.ts`, `aiContext.test.ts`, `viceEngine.test.ts`, `saveSystem.test.ts`; lint + build clean; full `npm test` **2,254 pass / 0 fail**; docs + parity + artwork **184 pass**; 26 focused E2Es, including `propaganda-mood.mjs` and `player-vice.mjs`; captures `propaganda-mood-{live,broke,hud-live}.png` and `player-vice-live.png`.

### Wave 25 — every cinematic has a cast

The deed and breeding chambers had light, ledgers and sigils but nobody to read them. `DeedCinematic3D` now stages four rigs around the sigil: the **Censor** behind a lectern on the right (wood base, brass plate, leather book with an open accent page and a quill), the **accused** on the left (charcoal cloak for a vice, warm umber for a virtue), and **two witnesses** in the shadows at `(±4.15, −1.65)`. On beat II the Censor slams the book (`attack`, variant `slam`) and the accused takes the hit; on beat III the accused bows 0.22 rad. The root advertises `data-cast="censor,accused,witness-1,witness-2"`; the ink outline pass and disposal cover the new rigs.

`BeastBreeding3D` sets the **Magister** at an observation desk with an open ledger on the left and the **assistant** across the circle on the right. Both react as the first progeny is born and again on the born beat; the stage root carries `data-testid="beast-breeding"` and `data-cast="magister,assistant"`. `src/game/cinematicCast.test.ts` (3 tests) pins the casts, reactions, ink outlines and disposal, and fails if any `*3D.tsx` stage other than the `TortureStage3D` helper lacks `buildArticulatedHumanoid` (the `BattleTransition` and `CinematicOverlay` overlays are not staged scenes).

![The Censor's Ledger with the Censor, accused and witnesses](../docs/screenshots/deed-cinematic-live.png)

*Live capture (`docs/screenshots/deed-cinematic-live.png`, 1440 × 900): the Censor at his lectern, the accused left of the flame and two witnesses beyond, under the brand.*

![Beast Breeding with the Magister and assistant at the circle](../docs/screenshots/beast-breeding-live.png)

*Live capture (`docs/screenshots/beast-breeding-live.png`, 1440 × 900): the Magister at the observation desk and the assistant across from him while PROGENY BORN is announced.*

**Evidence.** `src/game/cinematicCast.test.ts` (3 tests), lint + build clean, full `npm test` **2,257 pass / 0 fail**, docs + parity + artwork **184 pass**; 27 focused E2Es, including the cast-asserting `deed-cinematic.mjs` and the new `beast-breeding-cast.mjs`; captures `deed-cinematic-live.png` and `beast-breeding-live.png`.

### Wave 24 — the wager before the rite

The Domus stage now has a door with a price on it. `PolityView` opens the shared graphite **Rite of Consequence** prompt before `Discipline`, `Adultery` and every slave order: gold small-caps title (`THE CURTAINED ROOM · AELIA THE BOUND`), the `LEX ATLANTIS · THE UNLAWFUL BED` clause, the exact ledger lines, and a two-step footer (`WITHDRAW THE RITE` beside the seal, which arms after 500 ms). `Discipline` names the rod, the threshold (20% or 50%) and the path to the brand; `Adultery` names the catch chance, the +40 grievance, `Adulterer`, deed weight 12 and the secret heir; slave orders show their health and work-rate cost. The Household Hub brawls use the same prompt with the real `diffConsequences` ledger before `Seal the blow`. The chamber then quotes the bet the player actually placed: one `LUCK CHECK` row (`42 / 100 · 50 TO CATCH · CAUGHT`), applied rows for no-roll acts (never `HELD`), no zero ETHICS row, and a `DEED WEIGHT` row in the Censor's ledger instead of a duplicate figure.

![The wager before the bed is risked](../docs/screenshots/domus-wager-live.png)

*Live capture (`docs/screenshots/domus-wager-live.png`, 1440×900): the stakes prompt before `Adultery`; the gold seal is one `Risk the bed` press away.*

**Evidence.** `spouseDynamics.test.ts`, `domusCeremony.test.ts`, `domusCeremonyWiring.test.ts`, `deedCinematic.test.ts` (60 focused tests); full `npm test` **2,266 pass / 0 fail**; lint + build clean; docs + parity + artwork **184 pass**; `domus-ceremonies.mjs` re-run with the prompt assertions and `domus-wager-live.png`.

### Wave 26 — the chamber names the poison

The rite theatre no longer flattens every bad night into a discovery. `attemptAdultery` can return `outcome: 'poisoned'` (spouse agent `ethicalScore < −20`, 35% exposure → `murderedBySpouse: true`); `ceremonyForAdultery` now carries that structured outcome through `App.tsx` (never `poisoned → caught`), and `domusCeremonyCopy` stages the fatal branch: heading `THE UNLAWFUL BED`, title **`The Poisoned Bed`**, subtitle `Valerius Corvus and Aelia the Bound`, secondary `The spouse knows — and has already acted`, beat III `III · THE POISON` ("the wine was already bitter. Valerius Corvus does not rise from the bed."), and a `THE HOUSE: POISONED` ledger row beside `LUCK CHECK 42 / 100 · 50 TO CATCH · POISONED`. The authored `copy.title` was not rendered before — the chamber now shows it under the heading (`data-testid="domus-ceremony-title"`), and the ledger labels carry `data-testid="domus-ledger-label"` so the row reads as a pair. On stage, a small side table with a brass goblet of green poison (`0x86e09a`, one unshadowed `PointLight` `0x7fd18a` on the hardware path only) joins the bed, the door and the spouse. Both the chamber and the Deed Cinema can be skipped after their **first one-second beat** (`Skip the rite ›`, `Skip the brand ›`; `Escape` likewise) — `data-domus-skip` / `data-deed-skip` turn `true` at 1 s, the close button stays locked until the end; while either theatre is open the global `Escape` no longer pauses the campaign behind it.

![The poisoned bed, beat III](../docs/screenshots/domus-rite-poisoned-live.png)

*Live capture (`docs/screenshots/domus-rite-poisoned-live.png`, 1440×900): `III · THE POISON` in the chamber — `The Poisoned Bed`, `THE HOUSE: POISONED`, the goblet on the side table, and the `Skip the rite ›` control already offered.*

**Evidence.** `src/game/domusCeremony.test.ts` (17 tests, incl. the new poisoned-branch test), `domusCeremonyWiring.test.ts`, `deedCinematicWiring.test.ts`, full `npm test` **2,337 pass / 0 fail**; lint + build clean; docs + parity + artwork **184 pass**; **28 focused E2Es**, including the new `domus-rite-poisoned.mjs` (seeds an evil spouse at cycle 2; asserts the fatal title/beat/`POISONED` row, `data-domus-skip` at 1 s, `Escape` closes the chamber and the brand while their close buttons are still locked, and the adultery deed persists) and a re-run `domus-ceremonies.mjs`.

**Wave 84 — the stage finally diverges by outcome (PSY-14).** The rite theatre used `outcome` only for the luck label, so a caught affair and an unseen one played the same blocking. Now: **a caught affair builds a hooded witness silhouette at the door** (two cheap meshes, pale `0x8a8fa0`, leaning in at beat III — never a fourth articulated rig), and **a backfired discipline ends with the target standing straighter** (`rotation.x` eased to `−0.2`) instead of cowed (`+0.34` for held/struck). The canvas wrap exposes `data-outcome-staging` (`witness` / `upright` / `base`) and `data-witness`, and `domus-ceremonies.mjs` asserts all three branches live. **GPU lesson:** the first version also added a cold discovery `PointLight` that ramped up only at beat III — that light wedged the headless chamber twice at exactly that beat (`Runtime.evaluate` 15 s timeouts right after the beat-III screenshot); removing the lamp while keeping the silhouette made the whole four-chamber E2E pass. A point light that switches on mid-rite is a wedge risk in this theatre; prefer geometry, not lamps, for outcome staging.

### Wave 27 — the guide names the dark path (W2-KINDS-02)

Seat 11's finding was a signpost, not a new system: at Stage 4 the guidance pointed only at the Domus Hub, never at the player's own habit, and the Field Manual never sent anyone to the one place where a citizen could pay themselves first. `getGuidedNextStep` now appends to the Stage-4 sentence: "The Vice & Labs tab in the same hub owns your own habit: Take Soma, watch Your habit climb, and Treat Your Own Addiction before withdrawal takes the Aether grid." At Hegemon the guide names the instruments of the shadow state — "The Operative Cadre and its theatre of interrogation answer to High Power; the Vice & Labs tab names your own habit." `getCampaignObjectives` gains **"Weigh The Gutter's Cut at The Broker's Scale"** (`theater: 'world3d'`, `cta: "Walk to The Broker's Scale"`, detail: "The Broker's Scale stands at the corner of the Civic Quarter. Its Gutter's Cut is your role's first predatory choice — a quiet payment now, someone else's burden later. Take the cut or leave the scale clean."). It is done by `tookGutterCut(campaign)` — the campaign's own `civicRole.lastResult` names a choice whose `effects.dinarii > 0` — so **zero new save fields**: take the cut and the objective is gone. Both new guide sentences are read from state the guide already derives from, so they hold for old saves too.

![The Field Manual names The Broker's Scale](../docs/screenshots/guide-dark-signpost-live.png)

*Live capture (`docs/screenshots/guide-dark-signpost-live.png`, 1440×900): the Stage-4 Field Manual over the campaign panel — The Broker's Scale / Gutter's Cut is listed with its "Civic Quarter" placement, while the Stage-4 guide behind it carries the Vice & Labs sentence.*

**Evidence.** `src/game/progressionGuide.test.ts` (2 new W2-KINDS-02 tests: the Stage-4 guide names Vice & Labs + your own habit and the Broker's Scale objective completes only on a paying `lastResult`; the Hegemon guide names the Operative Cadre / theatre of interrogation); `tests/e2e/guide-dark-signpost.mjs` (seeds an incomplete household → Stage-4 guide + Field Manual listing the Scale; seeds a paid `lastResult` → the Scale objective is gone; dominance 45 → Hegemon guide); full `npm test` **2,339 pass / 0 fail**; lint + build clean; docs + parity + artwork **184 pass**; **29 focused E2Es**.

### Wave 28 — a household status is not a deed (W2-PSY-16)

The Censor's Ledger had one last invented number. `statusCinematicScene` mints the **Alcoholic** epithet when the household gains an alcohol-dependent soul, but `deedsEngine` has no `alcoholic` deed kind — nothing ever records a weight or a notoriety gain for it. Yet `deedCinematicCopy` printed `DEED WEIGHT 8` and `NOTORIETY +4` on that status film, so the chamber claimed a brand arithmetic no ledger held. Now a **`kind === 'status'`** scene prints only its **`CYCLE`** row (the household ledger's own stamp); a real deed keeps `DEED WEIGHT` + `NOTORIETY` exactly as before. The brand card (`Alcoholic`), the three beats and the one-second skip are unchanged.

**Evidence.** `src/game/deedCinematic.test.ts` (the status scene prints only `CYCLE`; a real deed keeps its weight/notoriety rows), `tests/e2e/deed-status-ledger.mjs` (a seeded alcoholic spouse opens the film, the ledger reads only the cycle, the film skips after its first beat and announces once; capture `docs/screenshots/deed-status-ledger-live.png`).

### Wave 40 — the Fallen gets its shroud (`AD-09`)

`AD-09` judged the old fallen beat a white box on a white slab: the `addBox(3.05, 0.11, 0.98)` cloth was a flat sheared plane, and the body beneath it could not be read from the stage camera. The replacement is the first **Blender-built ritual prop** (not a character): a 97×31 height-field sheet draped over the slab, carrying the ridge of the body and a fallen hem, gold edging on all four sides and a brass chest seal (rim, inner ring, domed eye). The source is `scripts/blender/eugenics_shroud.py`; it runs inside the attached visible Blender 5.3.1 GUI through `blender_py` (~10.5 s) without `read_factory_settings` (which would unload the DSH bridge) and uses only `from_pydata` meshes — **9 parts, 4,531 vertices, 8,432 triangles, 4 materials** (`Shroud_OxbloodLinen`, `Shroud_BrassTrim`, `Shroud_SealBrass`, `Shroud_SealEnamel`), one embedded 512² texture, a 264,980 B glTF 2.0 (`public/models/eugenics_shroud.glb`). The source `.blend` (`scripts/blender/eugenics_shroud.blend`, 215,053 B) and a 1200×800 preview are kept.

The cloth texture is new: a generated seamless oxblood linen with a woven eye-and-laurel damask, graded in **GIMP 3.2.8** batch mode to `public/textures/eugenics_oxblood_shroud.jpg` (1024², 432,487 B) plus a 512² copy for embedding. The batch had to run unshared (`-n -i -d -f --no-shm --batch-interpreter=python-fu-eval … --quit`) — a default batch attaches to the open GUI and never returns; the first `hue_saturation` call also needed the alpha-mask argument (six arguments, not five).

In `EugenicsExperiment3D.tsx` the GLB loads into `shroudGroup` at `(0, 1.055, 0.7)` (origin on the slab top; head −x, feet +x), hidden until THE FALLEN and unrolled by the original 0.55 s `scale.x` sweep. The meshes are `DoubleSide` with `envMapIntensity 0.8`, the linen is tinted to `(1.0, 0.5, 0.45)` so the violet lamps leave it oxblood rather than pink, and the shared Ink Stage Kit adds `EdgesGeometry` folds on hardware. The stage publishes `data-eugenics-shroud-loaded="1"` on success, `"fallback"` when the GLB is unavailable (the old flat box stays as fallback), and cleans the marker up. `eugenicsCinematic.test.ts` pins the asset trio (GLB magic, texture size, no factory reset) and the loader/fallback/ink/cleanup source; `eugenics-cinematic.mjs` waits for the flag before the fallen capture.

![The Blender-built oxblood shroud prop, draped over a body](../docs/visuals/eugenics_shroud_preview.png)

*Preview (`docs/visuals/eugenics_shroud_preview.png`, 1200×800): the Blender 5.3.1 prop — oxblood woven linen, gold hems, brass chest seal, rendered in its own preview studio. Live capture: `docs/screenshots/eugenics-fallen-live.png` (THE FALLEN).*

**E2E stability.** The eugenics proof crosses three theatres; after the known cumulative WebGL stall (`W2-DOMUS-GPU-02`, logged in `docs/gamedev-team/LEARNINGS.md`) it now relaunches Chrome between plays, re-injects the autosave and resumes via Quick Resume, like the Domus proof. A plain boot lands the Arena on its compact Command Deck (`arenaView` defaults to `hub` unless `?autostart=1`), so the helper enters the Arena and explicitly selects `arena-view-house` before waiting for `arena-menagerie`. With that it passes all three plays and recaptured `eugenics-fallen-live.png` / `eugenics-progeny-live.png`.

**Evidence.** Full `npm test` **2,431 pass / 0 fail**; docs + parity + artwork **187 pass / 0 fail**; lint + build clean; `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/eugenics-cinematic.mjs` exit 0. (`AD-09`'s slab-albedo, floor-texture and Magister-placement notes remain open; the shroud and its ink folds close the story-object finding.)

### W2-C — the repair pass (basilica, framing, nameplates, value)

Wave 2 applied the art-refiner's one-file repair list to `ImperiumWorld3DView.tsx`:

- **Label atlas:** `createLabelSprite` now paints a **640×168** atlas at `ctx.scale(2, 2)` (drawing stays in 320×84 units) with `LinearFilter`, and uses width-aware fitting (shrink 21px → 15px title / 15px → 11px subtitle, then ellipsis) plus a `document.fonts.ready` re-fit. Full subtitles like `Speculum Mentis · Panopticon Ward` and `MORS VEL GLORIA · THE MOB IS WATCHING` no longer hard-crop mid-word.
- **Basilica:** vault ribs are real transverse XY semicircles at `y = 2.96` (the "golden harp" of coplanar YZ hoops is gone); an apse wall `4.6×4.3×0.3` + marble cornice sits behind the rose at `z = −3.5`; the two nave banners have brass poles; the BFT core base in the loop is now `1.85` (no dead constant).
- **Cameras:** overview `[2.5, 26, 36] → [2.4, 1.0, −4.2]` (Asylum included); vetting `[1.4, 3.39, 4.42]` (full nameplate); asylum `[13.2, 7.0, 6.4] → [22.0, 2.0, 1.8]` (over the gate, not inside the spectator ring).
- **Vetting foreground:** `palaceSteps` is marble with a thin brass nosing (no flat brass slab); quarter GLB emissives are clamped in the loader traverse (WindowWarm ≤2.0, HoloCyan ≤2.2, LanternAmber ≤2.2, HoloViolet ≤2.4) so windows read honey-gold/cyan instead of clipping white.
- **Asylum:** six actors and gate posts stand on the court (`+0.2 y`), lanterns sit above the lintel at `3.46` (caps at `2.72`), banners at `z ±1.55` no longer cover the outer lancets, and the duplicate Medicus root plate is gone (one district plate names him).
- **Arena:** hardware spectator heads are `8×6` spheres with an index-derived `0.92–1.06` scale; the 22/12 count and 4/8/3 documented set pieces are unchanged. Still no screen overlay, no post-process, no new lights on the software tier.

### W2-D — the world cue bus and an audible score

- **Gain staging:** music master `0.14 → 0.55`, pad bus `0.5 → 1.0`, voice peak ×2 and drum gain ×2; the world mood is now measurable in the mix instead of a sub-audible drone.
- **Harmony:** world3d cycles `[0,1,7,12] → [1,5,8,13] → [0,3,7,12] → [10,13,17,22]`; combat cycles `[0,3,7] → [1,5,8] → [10,13,17] → [0,3,7]` (`MOOD_CHORD_PROGRESSIONS`, four bars, Phrygian ♭2 is a chord tone). The scheduler resyncs after a stall so it never schedules notes in the past.
- **`audioEngine.playWorldCue(kind, {zone?, pan?})`** (rate-limited, mute-aware, procedural): `ground_click`, `footstep`, `landmark`, `zone` (forum / civic_quarter / asylum_isle / amphitheatrum / palace / gate) and `examinator` (hysteresis via `examinatorSting`: 4.4 in / 5.4 out). `src/game/worldAudio.ts` is the pure zone lookup (`worldZoneFor`, `nextZoneCue`, `examinatorSting`) with its own tests.
- **Wired in the view:** ground click, 0.4 s footstep cadence while moving, every landmark jump, zone changes from the real hero position, and first Examinator entry. Standing in the radius or repeating a click inside the rate guard does not retrigger; mute silences the whole bus.

### Dust, ink and the software tier

- **Dust motes:** `addDustMotes` adds **300** warm motes on full fidelity and **90** on software WebGL (`color 0xffd3a0`, spread `44`, height `14`, size `0.055`, opacity `0.34` / `0.24`). They drift slowly through the city and catch the lantern gold.
- **Ink edges:** `addInkOutline` walks each mesh and adds `EdgesGeometry` → `LineSegments` in a near-black `LineBasicMaterial`. On desktop the effect is a sharp woodcut contour (silhouettes and creases) with full underlying detail; on SwiftShader/software WebGL the lines are skipped so the render stays responsive and pixel-sharp.
- **Reduced detail, not a different city:** the same scene code branches on `isSoftwareGl` for motes, spectator count, circle/torus segments, holo materials and point lights. The full-fidelity tier is the reference; the software tier keeps the silhouettes and the palette.

### The high-water mark is the arena

The player-facing mechanics of the city remain in [`doctrine/gameplay-complete-guide.md`](gameplay-complete-guide.md); this guide and the arena guide own the look, feel and sound. The rebuilt *Amphitheatrum Atlantidis* inside `CombatArena3D` remains the maximal expression of the art direction, and is documented in full in [`doctrine/arena-breeding-gambling.md`](arena-breeding-gambling.md):

- a six-tier *cavea* wrapped by a pointed-arch arcade and red velarium, two rows of crimson banners and pennants, four arched gates, the Imperator's canopied box, and a gothic cathedral cluster (nave, twin towers, three spires, cross finials, lit lancets, flying buttresses, rose window) behind the arcade;
- a clouded sky dome with the blood-red annular eclipse in an additive corona, a cyan holographic seal with four tilted rune rings, bronze tripod braziers with rising embers, and an instanced crowd of **over a thousand** seated silhouettes (thinned to a few hundred on the software path), bobbing in per-seat phase with **Crowd Fervor**;
- its own procedural arena audio — a crowd-murmur bed driven by the live crowd meter, a war horn, and the `ARENA_SFX_CUES` catalogue (see the same guide's *Sound cues & ambience*).

This pass does not replace or rewrite that stagecraft or its audio. The open world now **echoes** it at street scale: 22 (or 12) silhouettes instead of a thousand, four blood pools and eight banners instead of the velarium, eight skyline towers and one eclipse where the bowl has its full cathedral cluster. The arena remains the high-water mark; the city borrows its weather. The arena's own docs stay authoritative for the bowl.

## III. Characters from the plates

Three static Blender display models were authored from three 2D portraits by `scripts/blender/civic_characters.py`. The generator is deterministic (fixed constants; no random seeds, network or wall-clock values in geometry, materials or exports), runs through the DSH Blender plugin as a headless job, and writes the GLBs, `scripts/blender/civic_characters.blend`, three 1200 × 1200 previews and `docs/blender/civic_characters_manifest.json`.

| Model | Title | Source plate | Objects · verts · tris | GLB bytes | Preview |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **`examinator_iii.glb`** | EXAMINATOR-III | `portrait_examinator.jpg` | 218 · 7,867 · 15,042 | 470,988 | `docs/visuals/character_examinator_preview.png` |
| **`civic_citizen.glb`** | Veteran Citizen | `portrait_citizen_hero_1796062837927.jpg` | 227 · 8,282 · 15,708 | 569,720 | `docs/visuals/character_citizen_preview.png` |
| **`markus_vellus.glb`** | Markus Vellus, Shadow Chancellor | `portrait_markus_vellus_1796062837862.jpg` | 255 · 8,795 · 16,746 | 521,860 | `docs/visuals/character_markus_preview.png` |

The three GLBs total **700 mesh objects, 24,944 vertices, 47,496 triangles**; the full review scene (characters plus studio) audits at **701 objects / 47,692 triangles**. Each character is authored in metres, faces −Y in Blender (so it faces **+Z** after the glTF Y-up conversion), and has its origin at the feet centre on the ground (`lowest vertex z = 0.0`). The manifest records the exact bounds, material lists, hashes, per-character source-art SHA-256 and the generator SHA-256 (verified to match the checked-in script).

![EXAMINATOR-III character preview: black and gold armour, cyan-lit stern visor, crimson cape and a gold-bladed polearm, on a studio floor](../docs/visuals/character_examinator_preview.png)

*EXAMINATOR-III — 2.15 m to the helmet ring, 2.91 m to the spear tip; 218 closed mesh objects, 10 `MAT-CH-EXA-*` materials (crimson, gold, leather, steel, ruby, cyan emission).*

![Veteran Citizen character preview: a grey-haired, moustached veteran in a dark greatcoat with gold pauldrons, a crimson sash, a gold eagle plate and a skull badge](../docs/visuals/character_citizen_preview.png)

*Veteran Citizen — 1.86 m; 227 objects, 14 `MAT-CH-CTZ-*` materials (charcoal, crimson, gold, skin, hair, steel); a stylised reading of the citizen-hero portrait, not a facial copy.*

![Markus Vellus character preview: a white-bearded chancellor in black and gold robes with a high collar, chains, a monocle-like red ember, a skull chalice and a skull-topped staff](../docs/visuals/character_markus_preview.png)

*Markus Vellus, Shadow Chancellor — head/hair ~1.85 m, collar tips 1.894 m, staff finial 2.12 m; 255 objects, 12 `MAT-CH-MKV-*` materials (robe, gold, bone, iron, leather, red lens, grey hair, skin).*

### Where they stand

- **Examinator-III** is the in-world Trial of Spirit. The GLB loads at `(-2.75, 0.02, 0.95)` (the Gate of Initiation in the main plaza); a cyan audience halo (torus, radius `0.62`) sits at his feet, his static label carries the name with the sub-line *Vetting Agent · Trial of Spirit*, and the whole group is the pickable entity **`entity_examinator`**. When the player is within **4.4** world units, the speech-bubble overlay wakes. He turns to face the sovereign every frame and idles with a small vertical bob (`0.022 m` at `1.4 rad/s`, damped to 20% under reduced motion). If the GLB fails to load, a console warning is logged and the trial bubble still works.
- **Markus Vellus** is the world entity **`entity_markus`** at `(2.2, -2.0)`: the GLB is loaded at `(2.2, 0.02, -2.0)` with a label and pickable binding, and replaces the articulated placeholder at that spot once it loads. Until then (or if the GLB is absent/blocked) the procedural Markus rig holds the spot.
- **Veteran Citizen** is the world entity **`entity_veteran_citizen`** at `(4.05, 5.72)`, category *Houses & Citizens*, with his own dossier entry and label. He is a static display, not a quest-giver; the Trial of Spirit is Examinator-III's.
- The other two GLBs are **static world characters**, not extra systems: no speech bubble, no duty, no save field. Only Examinator-III is wired into the trial and its verdicts. (The civic E2E asserts that all three character GLB payloads load over the network.)

### Audit and honest limits

`workflow.audit` ran in the same headless job with `self_intersect: true`:

| Audit | Objects | Tris | Result | Defects |
| :--- | :---: | :---: | :--- | :--- |
| Per-character mesh audit (three runs) | 218 / 227 / 255 | 15,042 / 15,708 / 16,746 | **pass / pass / pass**, `clean: true` | 0 boundary, 0 non-manifold, 0 degenerate, 0 loose verts/edges, 0 self-intersections, 0 inverted normals, 0 out-of-bounds, 0 empty; all normals checked |
| Scene audit (characters + studio) | 701 | 47,692 | **pass**, `clean: true` | same zero totals; 701 normals checked; `self_intersections_analyzed: true` |

- **Scope.** The mesh audit is per closed shell. The characters are built as **rigid parts that overlap at joints by design** (shoulder, neck, hip) — the same convention as the Civic Quarter kit — so the audit checks each mesh object's topology, not inter-object interference. It is **not** an assembly gate (`gate_*` was not run or claimed), not a rigging test, not a physics/collision pass and not a runtime performance certificate.
- **Static display models.** No skeleton, armature, skinning or animation is authored or exported (`animations: 0`, `skins: 0`). Poses are baked rigid-part poses; any "idle" in the world is applied to the whole group by the scene code (the Examinator's bob), not by an animation clip.
- **Stylised, not photographic.** Silhouettes, palette, costume iconography and props are matched to the portraits; facial likeness is not. The three original character GLBs carry no UVs or textures: materials are Principled BSDF colour/metallic/roughness with sparing emission. Wave 8's six new characters break that rule deliberately: the five office keepers and Flamen Aetheris embed 512² damask/robe JPEGs cropped from `oxblood_damask.jpg` (1–2 per GLB) on selected stole/panel meshes, with the rest still procedural colour/emission; the environment image maps are the rose window, marble backdrop and six Wave-6 surfaces, plus the Wave-8 Aetherium primitives (which add no new texture). Preview renders include a studio floor/backdrop/lights that are **not** part of the exported GLBs. In the editable `.blend` the three character collections are spread `2.6 m` apart for review; the exported GLBs keep their origin at the feet.
- **Determinism and provenance.** The manifest stores `generatorSha256`, per-GLB SHA-256, per-preview SHA-256 and the audit totals. The manifest's `honestLimits` list repeats the points above in machine-readable form.

### Rebuilding the characters

```text
# DSH Blender plugin tool calls (not shell commands), from the repository root.
blender_run(action="submit", kind="headless", script_file="scripts/blender/civic_characters.py", preload="workflow.audit", workdir="<repo>", outdir="artifacts/blender-characters")
blender_run(action="wait", id="<jobId>")
blender_run(action="collect", id="<jobId>")
```

The job writes `public/models/examinator_iii.glb`, `public/models/civic_citizen.glb`, `public/models/markus_vellus.glb`, `scripts/blender/civic_characters.blend`, the three `docs/visuals/character_*_preview.png` renders and `docs/blender/civic_characters_manifest.json`. Set `CIVIC_CHAR_ONLY=examinator|civilian|markus` in the job environment to build one character while iterating; the delivery run builds all three. The previews use 1200 × 1200 EEVEE at 64 samples. The generated character previews are not part of the 100-plate `src/assets` gallery.

## IV. FF7-style field speech

The Trial of Spirit now plays out in the 3D world. `src/components/VettingSpeechOverlay.tsx` overlays the world while vetting is incomplete: the walking, the quarter and the Examinator stay visible behind a dark-glass speech UI. The overlay is the only place the authored inquiries are answered now: the Polity stage-1 page is a read-only docket with one **Enter the Trial in the City** CTA, and the Regula Octava footnote notes that the Trial record stays open there. `onAnswerVetting` remains the single mutation entry point.

**Props.** `campaign`; `nearAgent` (true inside the 4.4-unit radius); `onAnswerVetting(inquiryId, optionIndex)` returning `{ accepted, feedback }` (the same engine call the Polity panel uses); `onLaunchVettingDuel()`; and optional `onFocusAgent()` for the **Face Examinator-III** button.

![Live capture of the in-world Trial of Spirit: Examinator-III's black-and-gold GLB beside the plaza, the first inquiry in a right-hand speech balloon (Inquiry 1 of 4), an accepted verdict and Continue button beneath it, and the Examinator dossier below the world](../docs/screenshots/vetting-in-world-live.png)

*Live capture (`docs/screenshots/vetting-in-world-live.png`, 1440 × 900, from `tests/e2e/vetting-in-world.mjs`): the Examinator-III GLB, the first inquiry just answered, an **accepted** verdict with **Continue**, and the dossier/roster below the world.*

### Visual grammar

- **One inquiry balloon at a time**, in a right-aligned column over the world: the wrapper is `absolute right-0 top-0 z-30 w-full sm:w-[min(42%,560px)]`. On small screens it spans the width; on desktop it takes at most 42% (max 560 px), so the Examinator stays in view to the left. Only the balloons capture pointer events; the rest of the 3D city stays live.
- **FF7-style field name ribbon** pinned to the top edge (`EXAMINATOR-III · VETTING AGENT`), a CSS border-triangle speech tail pointing down at the speaker, a circular 2D portrait avatar with a live cyan dot, dark translucent glass (`bg-[#0B0C14]/93`, brass border, soft shadow), serif question text, a pillar chip, clause reference and `Inquiry N of 4` counter.
- **The authored reply list.** One button per authored option — **two or three**, never a fixed three. Across the four inquiries the authored counts are **3, 2, 2, 3** (ten replies in all). Each option is a serif row with a Roman-numeral badge (`I`, `II`, `III`) and a `▸` prompt; the row hover swaps brass for holo cyan.
- **The verdict.** On answer, the question stays visible and a second glass card appears below it: turquoise **Verdict · Accepted** (`data-accepted="true"`) or red **Verdict · Refused** (`data-accepted="false"`), with the engine's feedback. **Continue** resets the verdict; an accepted answer advances to the next pending inquiry (or the duel bubble), a refused one returns to the same inquiry. Focus moves to Continue when a verdict appears, then to the next balloon / duel prompt once Continue is pressed; there is no initial autofocus.
- **The call to arms.** When all inquiries are recorded and the duel has not been won, the balloon becomes the **Regula Octava** card (`vetting-duel-bubble`): “All four inquiries are recorded. Only the sand remains.” and a gold **Enter the Regula Octava Duel** button (`vetting-duel-cta-world`) that calls `onLaunchVettingDuel`. If the duel is already won but the trial is not sealed, a restrained seal-pending card (`vetting-seal-bubble`) appears instead.
- **When you are far away.** If the sovereign is outside the 4.4-unit radius, only a compact approach hint (`vetting-approach-hint`) renders — never the replies or the duel CTA. It says where Examinator-III waits and, when the parent passes `onFocusAgent`, offers **Face Examinator-III**: the world teleports the sovereign to `(-1.75, 2.15)`, marks him near and jumps to the `vetting` landmark.
- **World-side details.** The initial camera and selection at the vetting stage are the `vetting` landmark (*Trial of Spirit · Examinator*) and `entity_examinator`. The dynamic name sprites (Imperator, guards, citizens, NPC labels) are suppressed while vetting is incomplete so the close-up and balloon stay legible; full labels return when citizenship is sealed. The Examinator's own static label, cyan halo and GLB remain.
- **Accessible and quiet.** The question is a non-modal `role="dialog"` with a live status line for inquiry/pillar changes; a verdict is `role="status" aria-live="polite"`; motion is reduced under `prefers-reduced-motion`; the overlay runs no timers and no keyboard listeners (the Civic Post panel's `Escape` belongs to the role panel, not this overlay).

The complete protocol — every inquiry, its options and the engine's acceptance rules — is in [`doctrine/civic-life-and-quarter.md`](civic-life-and-quarter.md) §III; the visual contract and its tests are in `src/game/vettingSpeechOverlayUi.test.ts` (8 tests).

### Test ids

`vetting-speech-overlay` (root) · `vetting-approach-hint` · `vetting-speech-bubble` · `vetting-choice-<idx>` (0..n−1) · `vetting-verdict-bubble` with `data-accepted` · `vetting-verdict-continue` · `vetting-duel-bubble` · `vetting-duel-cta-world` · `vetting-seal-bubble` (edge state).

## V. The battle swirl

`src/components/BattleTransition.tsx` is a purely visual overlay (`aria-hidden="true"`, `pointer-events-none`, fixed at `z-[95]`) that covers the hand-off into and out of the combat theater. App owns its state; the component never touches combat state.

- **Modes:** `enter` and `exit`, passed with a `label`. Enter reads **Battle Start** with the kicker *Tactical field opening*; exit reads **The City Waits** with *Returning to the city*.
- **Labels:** on enter, `Regula Octava · Vetting Duel`, `Alley Brawl`, `The Amphitheatrum` or `Tactical Field` (chosen from the active `combat.missionType`); on exit, `The City of Atlantis`.
- **Motion:** a dark veil with a bright cyan-to-white iris flash, a large rotating conic aether swirl (cyan / gold / violet), top and bottom letterbox bars, and a cut-in title that scales down and sheds letter-spacing. All of it is CSS animation: `.battle-transition` fades over **1050 ms**; the swirl runs **980 ms**, the iris **900 ms**, the bars **1000 ms** and the title **1020 ms**.
- **Lifetime:** the component calls `onDone` after **1080 ms** (not 1050 ms — that is the fade's duration); under `prefers-reduced-motion: reduce` the CSS animations are disabled and the overlay dismisses after **240 ms**.
- **Trigger:** an App effect watches `theater` transitions. When the theater becomes `combat` from a non-combat theater it sets `enter` and calls `audioEngine.playBattleCall()`; when it leaves combat it sets `exit` (no extra audio call). The overlay is mounted while state is non-null and unmounts on `onDone`.
- **What the E2E proves:** `tests/e2e/vetting-in-world.mjs` waits for `[data-testid="battle-transition"][data-mode="enter"]` after the duel CTA, then for `combat-arena-3d` and for the transition to be gone. **No screenshot of the transient overlay is committed** — it lasts about a second and is covered by the E2E assertions, not by a still.

## VI. The hostile score

All audio stays procedural Web Audio; no asset files and no network. The changes this pass are in `src/game/musicEngine.ts`, `src/game/audio.ts` and their wiring in `src/App.tsx`.

### The world mood — “Vigil of Ash”

`MUSIC_MOODS.world3d` is now **Vigil of Ash**: `rootMidi: 37`, the **PHRYGIAN** scale (`[0, 1, 3, 5, 7, 8, 10]`), **62 BPM**, layers `{ pad: 0.58, choir: 0.55, harp: 0.12, drums: 0.42, bell: 0.35, bass: 0.5, counter: 0.14 }`, percussion pattern `[1, 0, 1, 1, 0, 1, 1, 0]` and **`ambience: 0.34`**. App calls `musicEngine.setMood(theater)`, so the city carries this low, chromatic, choir-heavy watch whenever `world3d` is on screen.

The combat mood **Cruor** (`rootMidi: 40`, PHRYGIAN, 92 BPM, drums `0.9`) gains the matching hostile bed at **`ambience: 0.28`**. The other seven moods keep their names, scales, roots and tempos; a later score pass added the extra voices described next.

### The hostile bed

The ambience is a new optional `MoodConfig.ambience` (0–1) consumed in the composer's per-step schedule. When a mood sets it above `0.02`:

- **Crowd swell** — on step 0 every bar: a two-second seeded noise buffer (`mulberry32(0xc0ffee)`) looped through a bandpass (`Q 0.72`) whose frequency sweeps `210 → 470 → 290 Hz`, swelling over 0.85 s and fading out around 3.5 s. Gain is scaled by the mood's ambience (`0.085 × amount` peak). It is the sound of a thousand throats behind the walls, never a sampled crowd.
- **Iron clank** — on step 5 with a 62% chance, and a second, quieter pass on step 2 with a 30% chance (offset `+0.11 s`): three short tones (`1320 Hz` square, `1890 Hz` triangle, `690 Hz` sawtooth) — distant chains and gates, scaled by ambience.
- The seeded random keeps the sequencing reproducible; the noise buffer is created once per engine.

### Field cues

- **`audioEngine.playBattleCall()`** — the FF7-style battle call: a sawtooth brass plunge (`92 → 44 Hz`), a triangle sub (`138.5 → 69 Hz`), a rising sawtooth sweep (`277 → 554 Hz`) and a sine shimmer (`1108 → 277 Hz`). App fires it exactly on the non-combat → combat transition, alongside the `enter` transition.
- **`audioEngine.playVettingVerdict(accepted)`** — the Gate's verdict. Accepted: a bright two-note seal (`554.37 → 622.25 Hz` sine, then `739.99 → 880 Hz` triangle). Refused: a low dissonant pair (`146.83 → 110 Hz` sawtooth and `155.56 → 103.83 Hz` square). Wired to both `onAnswerVetting` callbacks in `App.tsx` (the in-world overlay is the live one; the Polity docket is read-only).
- **Relation to the arena audio.** The arena's own `arenaAudio.ts` cue system — the crowd-murmur bed driven by the live crowd meter, the war horn, the `ARENA_SFX_CUES` catalogue — is documented in [`doctrine/arena-breeding-gambling.md`](arena-breeding-gambling.md) and is unchanged by this pass. The new `musicEngine` ambience and the two `audioEngine` cues are the global score and field layer that sit beneath/alongside it; they do not replace the arena's live cues or its crowd-driven sound.

### Enriched score and combat sound (immersive cast pass)

The nine mood names, roots, tempos, scales, the 0.55 master, mute, ducking and the public functions are unchanged. The composer now adds four voices to the five older ones: a bowed low-string **bass** on the chord's bass, a slow **counter-melody** in the answering phrases, short **brass calls** (fifth, fifth, root) closing bar 3 of those phrases, and a struck **anvil** (`metal`, armed in `wartable`, `combat` and `armory`). Skin drums gain accent steps, a thinned lull and a rising fill into each new phrase; the plucked `harp` line plays one deterministic motif, answered backwards in the even bars and replaced every four phrases. `MOOD_CHORD_PROGRESSIONS` now gives all nine moods a four-bar chord cycle inside their own scale. The form is four phrases — statement, answer, lull, full return — and a mood change **crossfades**: each mood plays into its own pair of buses while the drums stay dry. The `0.32 s` feedback delay is damped at `1.8 kHz` and the pad also feeds it, so the stone tail is audible without masking the plucks.

Combat sound (`src/game/arenaAudio.ts`) adds layered weapon swings, steel, shield, flesh and armour impacts that grow louder and lower with weapon weight, damage and power strikes, with a small pitch variation per hit. Footsteps gain a sandy scuff, the crowd gets stereo width and two more ambience voices. The 40-voice cap, the 0.55 master, mute and ducking hold; a delayed layer that could once leak at full gain and click is fixed (largest sample-to-sample jump in the fight render 0.327 before → 0.163 after). `CombatArena3D` now passes `includeMove: true` to `playArenaVisualEvent`, so `move_step` footsteps are heard in the arena show. Offline real-Web-Audio renders in headless Chrome measured 0 clipped samples and peaks of -17.4 dBFS (combat music), -18.6 (world music), -10.2 (fight effects) and -5.0 (six stacked cues plus music). No one has listened to the samples; the checks are numeric only.

### Voices — the TTS engine, not wired

`src/game/voiceEngine.ts` adds **Web Speech TTS** on top of the procedural score: eight casting profiles — Examinator-III (`rate 0.88 / pitch 0.70`), Markus Vellus (`0.84 / 0.58`), Medicus Animi (`0.86 / 1.04`), Imperator (`0.76 / 0.50`), praeco (`1.16 / 1.14`), Libitinarius (`0.72 / 0.42`), Veteran Citizen (`0.94 / 0.86`) and narrator (`0.90 / 0.88`) — with en-GB voice hints, a priority queue (`low < normal < high < interrupt`), dedupe, per-line segmentation, a watchdog, `audioEngine` mute integration, SSR/headless no-ops and an optional server-TTS adapter seam. The full casting map, aliases, lines inventory and limits are in [`docs/gamedev-team/wave-2/audio-tts.md`](gamedev-team/wave-2/audio-tts.md).

**Not wired (retracted in Wave 102 — the earlier "Wired" claim was false):** the engine is present and unit-tested, but there are **zero non-test `voiceEngine` call sites** in the app, so the cast is mute. `App.tsx` no longer calls `voiceEngine.unlock()` on the first gesture, and its two `onAnswerVetting` answer callbacks no longer call `voiceEngine.speak()`; `VettingSpeechOverlay` no longer voices the current question or the duel call; and `ImperiumWorld3DView` no longer renders the dossier **♪ Speak** button (`world3d-voice-dossier`) or the entity→speaker casting (`voiceSpeakerForEntity`). `src/game/worldFirstOnboarding.test.ts` pins that removal (it asserts the absence of `voiceEngine` in `App.tsx` and the overlay, and of the Speak button in the world). The text always stays on screen; the mute listener inside `voiceEngine` is dormant until a caller returns. No network calls, no keys, and headless Chrome would still report `voiceCount: 0` (never assert audible speech in E2E). Restoring speech means re-adding the four call sites (first-gesture unlock, question/duel, verdict, dossier Speak) — not attempted in Wave 102.

### Wave 88 — the Eclipse Cathedral in the skyline gap

The empty centre gap between the skyline towers now holds one Blender-authored **Eclipse Cathedral** at `(0, -0.45, -32.0)`: an 8.4 m-wide, 9.2 m-tall, 4,618-triangle two-material GLB (`public/models/eclipse_cathedral.glb`, 496,852 B) built by `scripts/blender/eclipse_cathedral.py` from a plinth, gabled nave, twin west towers with four-sided spires, a central flèche, six flying buttresses, six pinnacles, 14 lancet quads and a r=0.8 rose disc. `EclipseFront` maps the GIMP-graded 768×1024 front plate (`public/textures/eclipse_cathedral_front.jpg` + `eclipse_cathedral_front_emissive.jpg`, emission strength 1.6 raised to intensity 2.0 in the loader with both Eclipse materials fog-exempt, roughness 0.72, metalness 0.18); `EclipseWall` repeats the 512×512 wall plate every 2 m on every side and tower face. The loader sits after the skyline tower loop in `src/components/ImperiumWorld3DView.tsx`, sets `data-eclipse-cathedral-loaded="1"` (or `-fallback`), pushes both maps into `eclipseCathedralTextures` so the unmount cleanup disposes them, and adds no pickable, label or light (44 pickables unchanged). Provenance is in `docs/blender/eclipse_cathedral_manifest.json` (sha256 of the GLB and four JPEGs, prompt/model, GIMP 3.2.8 + atlas script sha, `pixelGate`, honest limits); the preview is `docs/visuals/eclipse_cathedral_preview.png`. Tests: `src/game/eclipseCathedralAsset.test.ts`, and `tests/e2e/city-story-truth.mjs` now waits for the `data-eclipse-cathedral-loaded="1"` marker before its capture.

Rebuild: `/Applications/GIMP.app/Contents/MacOS/gimp --no-interface --batch-interpreter=python-fu-eval -b "exec(open('scripts/gimp/eclipse_cathedral_atlas.py').read())" --quit` then `/Applications/Blender.app/Contents/MacOS/Blender --background --python scripts/blender/eclipse_cathedral.py`.

### Wave 89 — the skyline wears carved basalt

The eight distant skyline shells no longer read as flat `0x10121d` voids: every face now carries one generated Gothic-cyber-Roman facade. `public/textures/skyline_gothic_facade.jpg` is 768×1536, 342,208 B (cap 900,000 B), sha256 `de1c6933…9dc6977`, graded by `scripts/gimp/skyline_facade_atlas.py` (GIMP 3.2.8) from the staged `docs/art/skyline-facade/source_a_768x1376.jpg`: crop the generated black side margins / bottom lip to 740×1372, LOHALO scale to 768×1536, then one value curve (0→22, 16→40, 32→56, 64→82, 96→110, 128→140, 160→172, 200→206, 235→236, 255→252) lifts the soot floor and mid courses so the black basalt survives the 72 m FogExp2 pass; JPEG q0.86 4:4:4. The plate is 3 vertical bays × 4 storeys, 12 lancets (amber + 2 cyan), brass ribs, edge buttresses and a plain bottom fifth. `src/components/world3d/worldTexturesWave87.ts` declares the single key `skylineGothicFacade` (`/textures/skyline_gothic_facade.jpg`, repeat `[1,1]`, `data-skyline-facade-texture-loaded` / `data-skyline-facade-texture-fallback`); the loader after the skyline tower loop sets the shared `skylineMat.map` and `skylineMat.emissiveMap` to the same sheet, with `color` and `emissive` white and **`emissiveIntensity: 0.5`** (roughness 0.95, metalness 0.08 as before) — one material, all 8 shells / 32 faces, no new geometry, light or pickable (44 unchanged). The markers are removed on unmount and the sheet is disposed with `wave6Textures`. Tests: `src/game/skylineFacade.test.ts` (3/3) and the 3-line marker wait in `tests/e2e/city-story-truth.mjs`.

Wave-89 gate, before → after (final run; ±~250 px run to run from the animated water). The Wave-87 report’s absolute crop (262,484)–(1419,1189) predates Wave 88’s first-frame layout move: the 3D canvas is now 1147×720 at (261,204), so the gate is re-read on that canvas bbox with the identical six relative boxes. near-black (luma<30 & max−min<20) 81,504 → **13,239** (≤40,000); bright luma>120 1,328 → **8,505** (≥4,000); six-box mean luma 31.5 → **54.2** (≥42); whole-canvas mean luma 43.34 → **47.67** (≤51.6). `data-world-draw-calls` 2492 → 2492 (+0), triangles 1,002,393 unchanged, textures 1512 → 1513. For the record, the literal old crop no longer covers the towers and reads 46,129 → 45,505 near-black, 9,624 → 9,631 bright, six-box mean 49.5 → 49.6, 42.5 → 42.96 mean — its near-black failure pre-dates this pass.

### Wave 96 — the finisher score

The wind-up to the verdict now has its own score, and the arena a twelve-voice finisher palette. `ARENA_SFX_CUES` grew **37 → 49**; the twelve new cues (family · duration · gain, read from the catalogue in `src/game/arenaAudio.ts`) are:

| cue | family | ms | gain |
|---|---|---:|---:|
| `swing_riser` | weapon | 380 | 0.60 |
| `crowd_apex` | crowd | 900 | 1.00 |
| `crowd_hush` | crowd | 700 | 0.50 |
| `body_fall` | body | 560 | 0.95 |
| `armor_clatter` | impact | 400 | 0.75 |
| `brass_sting` | fanfare | 1300 | 0.85 |
| `humiliation_razz` | fanfare | 1300 | 0.85 |
| `chicken_honk` | body | 360 | 0.80 |
| `pacifier_squeak` | body | 280 | 0.80 |
| `pram_creak` | body | 460 | 0.80 |
| `jester_bells` | body | 560 | 0.80 |
| `raspberry_rasp` | body | 400 | 0.80 |

`playArenaCue(cue, { volume?, delayMs? })` takes a bounded per-call volume and an audio-clock delay (`ctx.currentTime + max(5, delayMs) / 1000`, so the finisher's off-beats are scheduled ahead of the beat rather than fired late by a timer); the voice budget keeps its `priorityCueHeadroom` (4) for `PRIORITY_CUES`, which now also holds the finisher's riser, apex, hush, fall, clatter, sting, razz, impact, blade, poleaxe, trident, swing, bite, drum, chime and brazier voices plus `crowd_laugh`; `getArenaAudioDiagnostics().recentCues` is a bounded ring holding only the last 16 scheduled cues. The beat timeline is `finisherSoundTimeline(style, kind, propId?)` in `src/game/arenaFinisher.ts` (a humiliation's contact stack is now just `crowd_laugh`), the six-prop map is `humiliationPropSound(propId)` in `src/game/arenaHumiliation.ts`, and `CombatArena3D.tsx` gates the terminal effect: the victory fanfare is withheld while a spectacle verdict is pending, only a `spare` plays horn + cheer, and `data-arena-audio-beats` on the canvas host reports the beats that fired.

## VII. Verification and provenance

```bash
# Documentation integrity (one H1, directory, links, unique art, legacy guards)
./node_modules/.bin/tsx --test src/game/docs.test.ts
./node_modules/.bin/tsx --test src/game/docParityRegistry.test.ts
./node_modules/.bin/tsx --test src/game/artworkCatalog.test.ts

# The new in-world speech overlay contract (8 tests)
./node_modules/.bin/tsx --test src/game/vettingSpeechOverlayUi.test.ts

# Focused real-browser proofs (headless Chrome via CDP; SWIFTSHADER for software WebGL)
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/vetting-in-world.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/civic-role-open-world.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/marble-remains.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/chancery-district.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/nocturne-district.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/dark-verbs-full.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/officina-rites.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/texture-decal.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/texture-expansion.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-click-pick.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-label-legibility.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-perf-budget.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/aether-sanctuary.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/office-cast.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/civic-instruments.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/war-table-return.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/eugenics-cinematic.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/city-story-truth.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/onboarding-codex-handoff.mjs
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/texture-pass.mjs
```

- **`vetting-in-world.mjs`** — the vetting stage opens 3D Imperium; the Examinator GLB is requested; the overlay/question renders with at least two replies; four inquiries are answered (choosing the aligned first reply each time, expecting `data-accepted="true"`); the duel bubble and CTA appear; the `enter` battle transition leads to `combat-arena-3d` (the Regula Octava duel) and the transition clears. It writes `docs/screenshots/vetting-in-world-live.png`.
- **`civic-role-open-world.mjs`** — the citizen-stage civic proof (three posts, one duty resolved and persisted, office switch to Vetting Agent changes the duty ids, no War Table in the citizen nav, Civic Quarter GLB load, all three character GLBs load, Asylum Isle + Medicus Animi). It captures `civic-role-quarter-live.png` (1440 × 1120 top-page), `civic-role-panel-live.png` (1440 × 900), `civic-quarter-world-live.png` (1158 × 720 canvas) and `asylum-isle-live.png`.
- **`marble-remains.mjs`** — the Marble proof split out in Wave 5 (zero-remains dossier → Save/Load seeding of three remains → `3/3 biers shrouded`, three board lines, `marble-live.png`). **`chancery-district.mjs`**, **`nocturne-district.mjs`**, **`dark-verbs-full.mjs`**, **`officina-rites.mjs`** and **`texture-decal.mjs`** cover the other districts, the three Dark Verbs and the two Wave-5 image-mapped surfaces respectively. **`texture-expansion.mjs`** (Wave 6) exercises all eight texture success markers at four landmark cameras, blocks the texture URLs to prove the seven fallback markers and writes `texture-expansion-{nocturne,arena,paving,marble}-live.png`; **`world-click-pick.mjs`** (Wave 6) proves a genuine CDP mouse click on the overview canvas raycasts the arena floor to `entity_gladiator_arena`, that double-clicking a pickable does not walk, and that clicking ground still walks (`world-click-pick-live.png`; Wave 8 moved the open-ground point to `[1.0, 0, 9.1]`). **`world-label-legibility.mjs`** (Wave 7) measures all six overview title em/depth/overlap and captures `label-legibility-{before,live,closeup}.png`; **`world-perf-budget.mjs`** (Wave 7) reads the renderer telemetry at six landmark cameras and records the draw-call/triangle baseline in `02-perf-budget.md`. **`aether-sanctuary.mjs`** (Wave 8) lands on the Aetherium, asserts `entity_flamen_aetheris`, the five board rows, the Flamen line and `data-aether-flamen-loaded="1"`, then the hall's roster dossier (`aether-sanctuary-live.png`); **`office-cast.mjs`** (Wave 8) proves all five keeper GLBs, the five roster chips/dossiers and captures `office-cast-live.png`. **`civic-instruments.mjs`** (Wave 9) proves the role-bound research, licensing and trade flows with the other cards locked (`civic-instruments-live.png`); **`war-table-return.mjs`** (Wave 10) proves the restored War Table nav entry, both foreign launch buttons and a live 3D AP Siege (`war-table-return-live.png`, `war-table-siege-live.png`); **`eugenics-cinematic.mjs`** (Wave 11) plays Hybrid w/ Slave, Hybrid w/ Heir and Cross-Breed through the four-beat `EugenicsExperiment3D` theatre, asserting THE FALLEN and THE PROGENY cards, persistence and consumes (`eugenics-fallen-live.png`, `eugenics-progeny-live.png`).
- **`city-story-truth.mjs`** (Wave 16) — boots a Magistrate save and reads the header, the palace dossier (`Hostile War: 3` with all three hostile powers), a hostile and a neutral rival dossier and the villa (`Domus Corvus`); captures `world-war-footing-live.png`; then boots a Citizen save and confirms the same clean header, the War Table absent from the nav and 44 pickables.
- **`onboarding-codex-handoff.mjs`** (Wave 17) — Domus save: the next-step strip reads **Send her to the Atlantis Mädchen**, its **Open Her Heir Card** CTA lands Polity → House & Lineage with the heir's **Atlantis Mädchen** button inside the viewport (waiting for the smooth scroll, not just the hub); Citizen save: with the top milestones cleared, the milestone buttons are **Enter the Civic Quarter** and **Open Civic Instruments**, neither click opens the Tech Tree (`tech-tree-modal` stays absent), and the guide/dossier evidence is captured as `onboarding-domus-guide-live.png` and `onboarding-domus-cta-landing-live.png`.
- **macOS BTM note (Wave 5).** macOS 27's Background Task Management kills a non-foreground headless Chrome about 30 s after launch (`is not allowed to run non-foreground`). The civic E2E was split into `civic-role-open-world.mjs` (~20 s) and `marble-remains.mjs` (~16 s) so each finishes well inside that deadline; do not run more than two of these Chrome instances concurrently. This is an OS scheduling limit, not an app or CDP bug.
- **Audio coverage.** The finisher cues and ambience are procedural Web Audio guarded for non-browser runs, and the synthesis path is unit-tested with a fake AudioContext: `src/game/arenaAudio.test.ts` (28 cases) asserts that `playArenaCue('crowd_hush', { volume: 0.5, delayMs: 240 })` schedules its first oscillator at `startedAt = 10.245` s on a 10 s audio clock, that `delayMs` is clamped and `volume` stays bounded, that `recentCues` is a 16-entry ring of scheduled cues only, and that the voice budget recovers once scheduled sources end; `src/game/arenaFinisher.test.ts` (17 cases) and `src/game/arenaHumiliation.test.ts` (4 cases) pin the beat timeline and the six-prop map. In the browser, `tests/e2e/arena-fatality.mjs` and `tests/e2e/arena-humiliation.mjs` read `data-arena-audio-beats` at the strike and a `createOscillator` spy records each distinct `playArenaHorn` call site (one — the start horn — for both verdicts; the terminal fanfare is withheld).
- **Character art:** the source of truth is `docs/blender/civic_characters_manifest.json`; its `generatorSha256` matches `scripts/blender/civic_characters.py`, and its GLB/preview SHA-256 fields are checked into the manifest. The previews are in `docs/visuals/character_*_preview.png`; the GLBs in `public/models/`.
- **Screenshots.** There is no still of the transient battle transition; each focused E2E writes its own capture (`docs/screenshots/*.png`) and the `docs.test.ts` image checks keep them documented and unique per guide.

## VIII. Source map

| Area | Where |
| :--- | :--- |
| World atmosphere (spires, skyline, eclipse, blood/pennants/spectators/arena spires/hologram, dust), layout, camera, Examinator/Markus/citizen GLB loading | `src/components/ImperiumWorld3DView.tsx` |
| Basilica of Precedent & Concilium nave (columns, rib-vault, rose window, aquilae, BFT core) | `src/components/ImperiumWorld3DView.tsx` |
| Asylum Isle & Medicus Animi (Panopticon, Speculum Mentis, hall, doctor/orderlies/inmates) | `src/components/ImperiumWorld3DView.tsx` |
| Asylum E2E assertion + capture | `tests/e2e/civic-role-open-world.mjs` → `docs/screenshots/asylum-isle-live.png` |
| Battle-transition CSS (`battleTransition*`) | `src/index.css` |
| Ink-edge outlines (`addInkOutline`, `EdgesGeometry`, `LineSegments`) | `src/components/ImperiumWorld3DView.tsx` |
| Ink-outline budget (static merge + dynamic distance LOD), Aetherium and the five office keepers | `src/components/world3d/inkOutlineBudget.ts`, `src/game/aetherSanctuaryStory.ts`, `public/models/aether_flamen.glb`, `public/models/{chemist_magister_chemiae,psychiatrist_medicus_mentis,executioner_carnifex_imperii,libitinarius_undertaker,eugenicist_magister_generis}.glb`, `tests/e2e/aether-sanctuary.mjs`, `tests/e2e/office-cast.mjs`, `docs/gamedev-team/wave-8/` |
| Civic Instruments panel (research window, allied licensing, trade corridors) + role mapping | `src/components/CivicInstrumentsPanel.tsx`, `src/game/civicInstruments.ts`, `src/game/strategyEngine.ts` (`listOpenableTradePairs`), `src/App.tsx`, `tests/e2e/civic-instruments.mjs` |
| War Table restored at Magistrate+: nav, foreign launches, return theater and stage-gated save coercion | `src/App.tsx`, `src/game/saveSystem.ts`, `tests/e2e/war-table-return.mjs` |
| City chronicle: live Hostile War footing, rival legation line and short house names | `src/game/cityChronicle.ts`, `src/game/cityChronicle.test.ts`, `tests/e2e/city-story-truth.mjs`, `docs/screenshots/world-war-footing-live.png` |
| Wave 17 guide layers: anchors, Domus/Mädchen steps, role-gated research | `src/game/progressionGuide.ts`, `src/game/progressionGuideLayers.test.ts`, `src/components/CampaignObjectivesPanel.tsx`, `src/App.tsx`, `src/components/TechTreeModal.tsx`, `tests/e2e/onboarding-codex-handoff.mjs`, `docs/screenshots/onboarding-domus-guide-live.png`, `docs/screenshots/onboarding-domus-cta-landing-live.png` |
| Wave 18 image-mapped surfaces: Asylum court, Chancery velvet, Mädchen drill floor, Palatium steps + acropolis plinth | `src/components/world3d/worldTexturesWave18.ts`, `src/game/worldTexturePass.test.ts`, `public/textures/{asylum_mindweb_mosaic,chancery_veil_velvet,madchen_drill_floor,palace_porphyry}.jpg`, `tests/e2e/texture-pass.mjs`, `docs/screenshots/texture-pass-{asylum,chancery,madchen,palace}-live.png` |
| Eugenecist's Frankenstein theatre (beast × beast, slave, heir, spouse) | `src/components/EugenicsExperiment3D.tsx`, `src/App.tsx`, `src/game/eugenicsCinematic.test.ts`, `tests/e2e/eugenics-cinematic.mjs`, `docs/screenshots/eugenics-fallen-live.png`, `docs/screenshots/eugenics-progeny-live.png` |
| Movement bounds / extended quarter walk | `src/components/world3d/worldSimulators.ts` (`SOVEREIGN_BOUNDS`) |
| In-world Trial of Spirit overlay | `src/components/VettingSpeechOverlay.tsx` |
| FF7-style battle transition | `src/components/BattleTransition.tsx`, mounted in `src/App.tsx` |
| Battle call / verdict cues | `src/game/audio.ts` (`playBattleCall`, `playVettingVerdict`) |
| World/combat mood, ambience (`Vigil of Ash`, `Cruor`) | `src/game/musicEngine.ts` (`MUSIC_MOODS`, `crowdSwell`, `ironClank`) |
| Character generator, editable scene, manifest | `scripts/blender/civic_characters.py`, `scripts/blender/civic_characters.blend`, [`docs/blender/civic_characters_manifest.json`](blender/civic_characters_manifest.json) |
| Character GLBs / previews | `public/models/examinator_iii.glb`, `public/models/civic_citizen.glb`, `public/models/markus_vellus.glb`, `docs/visuals/character_*_preview.png` |
| Reference plates | `src/assets/images/title_bg_1796062836752.jpg`, `palace_throne_holograms.jpg`, `gladiator_duel_spectacle.jpg`, `lore_culture_amphitheatre_1796066281896.jpg`, `lore_doctrine_basilica_1796066279679.jpg`, `lore_forum_dynasty_1796066305251.jpg`, `citizens_houses_promenade.jpg`, `rival_leaders_cabal.jpg`, `lore_swarm_consensus.jpg`, `lore_sanctuary_aether_1796066304415.jpg`, `lore_sentient_arena.jpg` |
| Overlay unit suite | `src/game/vettingSpeechOverlayUi.test.ts` |
| Arena stagecraft & audio (the high-water mark, authoritative) | `src/components/scene3d/arenaEnvironment.ts`, `src/game/arenaAudio.ts`, [`doctrine/arena-breeding-gambling.md`](arena-breeding-gambling.md) |
| Civic roles, the Trial protocol, layout flow, save | [`doctrine/civic-life-and-quarter.md`](civic-life-and-quarter.md) |

- See also: [doctrine/civic-life-and-quarter.md](civic-life-and-quarter.md), [doctrine/arena-breeding-gambling.md](arena-breeding-gambling.md), [doctrine/gameplay-complete-guide.md](gameplay-complete-guide.md), [doctrine/../docs/dev/artwork-gallery.md](../docs/dev/artwork-gallery.md), [doctrine/office-practica.md](office-practica.md), [docs/dev/ai-architecture-multi-llm-and-testing.md](../docs/dev/ai-architecture-multi-llm-and-testing.md)

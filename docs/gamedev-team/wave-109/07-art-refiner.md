# Wave 109 — Art Refiner Review

## Verdict

**Pass — the three cheapest visual wins for the Jungen content are a single material knob on the gene-vat, one new archetype colour in `HUMANOID_ARCHETYPE_PRESETS`, and the existing `buildArticulatedHumanoid` as the fleeing bystander rig. None of the three requires a new GLB, a new Blender session, or a new texture sheet. The most detail per unit of risk is the vat emissive swap: one hex string, zero new geometry, instant horror payoff.**

The Zersetzung alley and the street combat both reuse `CombatArena3D` with a Civic Quarter backdrop; the splicing theatre reuses the existing Officina Generis pavilion. Every visual question in the Jungen design doc (`docs/atlantis-jungen.md`) can be answered inside the existing ink-woodcut palette (`docs/civic-art-direction.md`) with the rig factory that already builds every combat unit in the game (`src/components/scene3d/rigFactory.ts`).

### Palette alignment — the Junge in ink-woodcut

The Jungen sit at the intersection of two ink-woodcut roles that already exist:

| Palette role | Current assignment | Junge need | Proposed hex |
| :--- | :--- | :--- | :--- |
| Ink / basalt | `#1e1d26` — civic stone, skyline shells | Junge cloak base | `#1a3040` — deep ink-teal, darker than the heir `#244854`, the shadow_agent's `#3b1f4a` shifted toward intellect |
| Brass / gold | `#d4a44a` — gates, law, trim | Junge armor trim | `#7c6a4c` — dull bronze, colder than the martial heir's `#e0b04e` gold |
| Crimson / blood | `#641c24` — arena banners, blood pools | Gene-vat horror emissive | `#8b0020` — deep crimson, the "gore and penalty" family (`docs/civic-art-direction.md:29`) |
| Cyan holo | `#3ee8d2` — palace globe, BFT core, speech accent | Junge scroll trim emissive | `#3ee8d2` — unchanged; the intellect telegraph |
| Ash marble | `#35313d` — main island shell | Street combat alley floor | Already present in the Civic Quarter GLB |

The Junge cloak colour `#1a3040` is a deliberate shift: the heir default (`#244854`) is warm teal (hue 192°); the Junge variant drops the saturation and tips toward blue-green (hue 198°) to read as cold intellect. The Mädchen crimson (`#641c24`, hue 353°) and the Junge ink-teal (`#1a3040`, hue 198°) sit opposite each other on the colour wheel — the two heir paths are visually antithetical without needing a new mesh.

### Options weighed — detail bought per unit of risk

| Option | What is actually on screen today | Cost / risk | Call |
| :--- | :--- | :--- | :--- |
| **Gene-vat emissive swap — horror** | `applyVatGlow()` (`ImperiumWorld3DView.tsx:3021–3031`) breathes cyan `0x22ccb8` when the Trait Standard is active, dark `0x1b3034` when cold. No red/violet state exists. | One conditional branch: when `splicingInProgress` is true, set emissive to `0x8b0020` (deep crimson) and emissiveIntensity to 1.2. Two hex strings, zero new geometry. | **Chosen — W2-JUNGEN-VAT-HORROR-01.** |
| **Junge cloak colour** | `resolveHumanoidArchetype` (`CombatArena3D.tsx:823–853`) maps `ally_` units to heir/praetorian/spouse; `buildArticulatedHumanoid` (`:1180–1204`) checks `madchenEnrolled` but has no `jungenEnrolled` path. No Junge heir is visually distinct from an unenrolled boy. | One new entry in `HUMANOID_ARCHETYPE_PRESETS` (`rigFactory.ts:204`) — `junge: { cloakColor: 0x1a3040, armorColor: 0x7c6a4c, … }` — plus a `jungenEnrolled` override in the rig builder (`:1595` already has a `madchenEnrolled` branch). One conditional, zero new meshes. | **Chosen — W2-JUNGEN-CLOAK-01.** |
| **Fleeing bystanders** | `buildArticulatedHumanoid({ archetype: 'citizen' })` already builds animated citizen rigs. The Zersetzung alley needs 2–3 civilians who flee on first strike. | `buildArticulatedHumanoid` with `archetype: 'citizen'`, a flee target vector, and a one-time `controller.walkTo(target)` call. No new GLB, no new archetype. | Runner-up — W2-JUNGEN-FLEE-01. |
| New Civic Quarter alley geometry (stalls, pillars) | `public/models/civic_quarter.glb` — 22,112 tris, 413 meshes, 11 materials, 0 textures, 4 emissive. The current layout is the offices plaza; no alley subset exists. | A Blender session to carve an alley section from the quarter or build a new GLB. Multi-session, texture bake needed. | Not this wave. |
| Splicing theatre overlay (new meshes) | The Officina Generis gene-vat (`:3067–3133`) has a horned beast silhouette in dark glass; the phrenology table, holo skull and Bloodline Ledger are all cyan-themed `officinaHoloMat` (`:3038–3043`). | A new brass surgical arm, restraint rings or a drain grate on the dais floor. New geometry, new material, potential pavilion clip. | Not this wave. |
| Junge-specific weapon mesh | `RigWeaponKind` (`rigFactory.ts`) offers sword, trident, halberd, axe, scroll, staff, none. No needle, stylus or small blade. | A new weapon kind needs a new geometry builder in the `buildWeapon*` block (`:1080–1327`) and a new `RigWeaponKind` entry. 50+ lines, touch risk. | Not this wave — cloak colour carries the read first. |

### Pipeline — what the implementer needs

All three chosen fixes sit in existing code paths with no new files, no GLB export, and no Blender session:

1. **Gene-vat emissive (`W2-JUNGEN-VAT-HORROR-01`):** `applyVatGlow` (`ImperiumWorld3DView.tsx:3021`) already accepts a `heated` boolean and toggles between two emissive colours. The implementation extends this to a tri-state enum (`'cold' | 'heated' | 'splicing'`) with one new `case`. The animation loop (`:8350`) already calls `applyVatGlow` on the `officinaAnimations.vatGlassMat` reference — the same reference, same call site, one new branch.
2. **Junge cloak (`W2-JUNGEN-CLOAK-01`):** `buildArticulatedHumanoid` (`rigFactory.ts:1329`) already has a `madchenEnrolled` branch (`:1595` and `:1725`). A `jungenEnrolled` branch at the same indentation level adds one `if (options.jungenEnrolled)` block that overrides `derivedCloak`, `derivedArmor`, and the scroll's emissive. The call site in `CombatArena3D.tsx:1180–1204` adds `jungenEnrolled: heirMatch?.jungen?.enrolled` beside the existing `madchenEnrolled` line (`:1192`). Zero new imports, zero new types.
3. **Fleeing bystanders (`W2-JUNGEN-FLEE-01`):** `buildArticulatedHumanoid({ archetype: 'citizen' })` builds a complete animated rig. The `ActorAnimController` returned by `createActorAnimController` (`rigFactory.ts` export) exposes `walkTo(target: THREE.Vector3)`. The street combat mount spawns 2–3 citizen rigs at scene setup time and calls `controller.walkTo(fleePoint)` on the first strike event. No new GLB, no new archetype preset, no new animation clip.

None of the three chosen fixes touches `public/models/`, `scripts/blender/`, or a texture file. The gene-vat and cloak fixes are one-conditional each; the bystander fix is three `buildArticulatedHumanoid` calls with an existing archetype.

## Evidence inspected

### Design docs

- `docs/atlantis-jungen.md` — full design (`:1–418`). The four art-facing scenes: Zersetzung dialogue (`:182–187` — "full-viewport 3D alley, forum or tavern with the Junge, his called gang members, and the target citizen"), street combat (`:222–237` — "CombatArena3D street fight against the target and their retainers … Civic Quarter street with stalls, pillars and bystanders"), torture dungeon (`:240–253` — existing `applyTortureAct`, 3D torture dungeon), genetic splicing (`:276–294` — "Officina Generis … Junge selects beast donor … splicing overlay").
- `docs/civic-art-direction.md` — ink-woodcut grammar (`:27–31`): basalt `#1e1d26`, brass `#d4a44a`, crimson `#641c24`, cyan holo `#3ee8d2`. Five rules (`:27–31`) — ink first, gold is civic warmth, crimson is what the city spends, cyan is the ghost in the machine, gothic verticality. Palette table (`:35–43`).
- `docs/madchen-first-blood-to-knife.md` — Mädchen visual identity: bloodlust meter, three banner families, wind shader, humilation plaque (`:31–37`). The Mädchen's visual signature is crimson (`#641c24`), arena blood, and the halberd.
- `docs/madchen-blood-rites.md` — the four-blood ladder, First Blood aftermath card, MadchenStrikeCinematic3D (`:114–138`).

### Runtime — combat unit rigs

- `src/components/scene3d/rigFactory.ts:204–323` — `HUMANOID_ARCHETYPE_PRESETS`: 22 archetypes with cloak/armor/halo/weapon/crest. Junge has no entry. Closest dark-cloak rigs: `shadow_agent` (`:268–277`, cloak `0x3b1f4a`, no crest), `markus` (`:278–287`, cloak `0x1a1524`, no crest). Heir default (`:299–308`): cloak `0x244854`, armor `0xe0b04e`, scale 0.68 — this is what a Junge heir draws today.
- `src/components/scene3d/rigFactory.ts:1329–1595` — `buildArticulatedHumanoid`. The `madchenEnrolled` branch (`:1595`) swaps the weapon to halberd and adds a shield; no `jungenEnrolled` branch exists. The `madchenEnrolled` override (`:1725`) adds the Mädchen vanguard's deep crimson accent.
- `src/components/CombatArena3D.tsx:823–853` — `resolveHumanoidArchetype`: `ally_` → heir if child, spouse if spouse, praetorian otherwise. No Junge-specific path. `:1167–1208` — `buildCombatUnitRig`: passes `madchenEnrolled` at `:1192`; no `jungenEnrolled` equivalent. `:893–909` — `resolveHumanoidWeaponLoadout`: Mädchen enrolled heir gets halberd; unenrolled heir gets sword/scroll by doctrine.

### Runtime — Officina Generis pavilion

- `src/components/ImperiumWorld3DView.tsx:3001–3300` — `buildOfficinaGeneris`: gene-vat (`:3066–3133`) with `vatGlassMat` (cyan `MeshStandardMaterial`, emissive `0x22ccb8`, emissiveIntensity 0.8), `applyVatGlow` (`:3021–3031`) toggles heated/cold. Horned beast silhouette inside (`:3109–3133`). Phrenology table (`:3135–3187`) with bone cranium, brass calipers, cyan holo skull. Bloodline Ledger (`:3189–3265`) with brass eagle, open pages, five cyan pedigree nodes. The Magister Generis GLB (`public/models/magister_generis.glb`, `:3375`) loads beside the pavilion.
- `src/components/ImperiumWorld3DView.tsx:8350–8375` — animation loop: gene-vat breathes cyan only while `eugenicsPolicy.active`; holo skull and pedigree nodes rotate on `holoRate`.

### Runtime — Civic Quarter and combat arena backdrop

- `src/components/ImperiumWorld3DView.tsx:5806–5836` — Civic Quarter GLB loader: `/models/civic_quarter.glb`, positioned at `(0, 0, -16.2)`, `addInkOutline(quarter)`, no textures, 4 emissive materials.
- `docs/gamedev-team/wave-101/07-art-refiner.md:75` — civic quarter audit: 22,112 tris, 43,118 verts, 413 meshes, 11 materials, 0 textures, 4 emissive. "District-wide texture bake; no surgical version exists."
- `src/components/scene3d/rigFactory.ts:258–267` — `citizen` archetype: cloak `0x1d3b42`, armor `0xc89b54`, scale 0.96, weapon scroll, no crest. Suitable as a Zersetzung bystander rig.
- `src/components/scene3d/rigFactory.ts:268–277` — `shadow_agent` archetype: cloak `0x3b1f4a` (deep violet), armor `d4a44a`, scale 0.98, weapon scroll, no crest. Nearest visual cousin for a Junge operative.

### Tools and libraries

- `src/components/scene3d/index.ts:6,14` — `buildArticulatedHumanoid`, `HumanoidArchetype` are public exports.
- `src/components/scene3d/rigFactory.ts:22–44` — `HumanoidArchetype` union: 22 members. No `junge` member today.
- `src/components/scene3d/rigFactory.ts:46–50` — `BeastArchetype`: `arena_lion`, `household_hound`, `panther`, `dire_wolf`.
- `src/game/types.ts` — `JungenRecord` interface per `atlantis-jungen.md:50–80`: `enrolled`, `graduated`, `darkness`, `gang[]`, etc. `DynastyHeir.jungen?: JungenRecord`.

### Prior art-refiner round (Wave 101) for comparison

- `docs/gamedev-team/wave-101/07-art-refiner.md:7` — "The cheapest real visual gain is still the label, not another geometry pass." The 101 round chose a typography fix (humiliation plaque colour) over cape re-binding. The same principle holds here: a material knob beats a geometry pass.

## Findings

### F-01 — Gene-vat has no horror state (W2-JUNGEN-VAT-HORROR-01)

**File:** `src/components/ImperiumWorld3DView.tsx:3021–3031`

`applyVatGlow` toggles exactly two states: `heated` (cyan `0x7ce0c9`, emissive `0x22ccb8`) and cold (dark `0x1b3034`, emissive `0x000000`). The Jungen splicing rite (`docs/atlantis-jungen.md:276–294`) takes place in the same gene-vat but should read as horror — a deep, pulsing crimson or violet — not laboratory cyan. The current cyan palette (`docs/civic-art-direction.md:30` — "cyan is the ghost in the machine") is machine-clean; the splicing is a violation, and the art direction's crimson role (`:29` — "crimson is what the city spends … the gore and penalty side") is the correct palette slot.

**Fix:** Add a third `splicing` state to `applyVatGlow`. When `splicingInProgress` (a new boolean derived from the campaign state or set when the Junge splicing scene mounts), set `mat.emissive.setHex(0x8b0020)` (deep crimson, the same family as `#641c24` / `#65101b`), `emissiveIntensity = 1.2`, and add a slow pulse `0.85–1.2` on the breathing cycle. The beast silhouette inside the vat stays dark — the horror is the light, not the shape. Zero new geometry; one conditional in the animation loop (`:8350–8375`).

### F-02 — Junge heirs have no visual identity (W2-JUNGEN-CLOAK-01)

**File:** `src/components/scene3d/rigFactory.ts:204, :1595, :1725`

A Junge heir enrolled in the Concilium Umbrae draws the default `heir` archetype (`:299–308`): teal cloak `0x244854`, gold armor, scale 0.68, scroll weapon. The Mädchen equivalent has a distinct visual swap (`:1595` — halberd, shield, Mädchen accent) but the Junge path is blank. The design doc (`docs/atlantis-jungen.md:10–13`) describes Jungen as "trained not in the blade but in the word, the vice, the needle and the beast" — their visual read should be cold intellect, not martial.

**Fix:** Add `jungenEnrolled` override in `buildArticulatedHumanoid` (mirroring the `madchenEnrolled` branch at `:1595`): cloak `0x1a3040` (deep ink-teal, darker and colder than the heir default `0x244854`), armor `0x7c6a4c` (dull bronze, not the bright gold of martial heirs), weapon `scroll` (unchanged — the Junge fights with the word), add a thin cyan `0x3ee8d2` emissive trim on the scroll edges (the "ghost in the machine" telegraphs intellect, not force). No new archetype needed in `HUMANOID_ARCHETYPE_PRESETS` — the override lives entirely in the existing per-archetype branch. In `resolveHumanoidArchetype` (`CombatArena3D.tsx:838–841`), a Junge-enrolled `ally_` still maps to `heir` — the rig builder's `jungenEnrolled` flag does the rest. In `resolveHumanoidWeaponLoadout` (`:893–909`), a Junge-enrolled heir keeps the scroll (intellect doctrine) but gets a `label: 'Stylus'` instead of 'Law Scroll'.

### F-03 — Zersetzung alley has no living bystanders (W2-JUNGEN-FLEE-01)

**File:** `src/components/CombatArena3D.tsx:1167–1208` (rig builder), docs/atlantis-jungen.md:227 ("non-combatants that flee on first strike")

The Jungen street combat design (`docs/atlantis-jungen.md:227`) calls for "bystanders (non-combatants that flee on first strike)." The combat rig builder already supports `archetype: 'citizen'` (`HUMANOID_ARCHETYPE_PRESETS.citizen` — cloak `0x1d3b42`, armor `0xc89b54`, scale 0.96). No new mesh or archetype is needed. A bystander is a `CombatUnit` with `faction: 'neutral'`, `archetype: 'civilian'`, and a one-time `controller.walkTo(fleePoint)` call on the first strike event.

**Fix:** In the street combat scene setup (a new `buildJungenStreetScene` or inline in the Zersetzung combat mount), spawn 2–3 `buildArticulatedHumanoid({ archetype: 'citizen', scale: 0.92 })` rigs at fixed alley positions. On the first `CombatVisualEvent` of kind `strike`, call each citizen controller's `walkTo(fleeVector)` — a point 8+ units away along the alley axis. The rigs are animated through the existing `ActorAnimController`; no new animation clip is needed.

### F-04 — The label on the Zersetzung dialogue HUD

**File:** `src/components/CombatArena3D.tsx` (HUD overlay); `docs/gamedev-team/wave-101/07-art-refiner.md:7` (prior art: "label, not another geometry pass")

The Mädchen arena has a live bloodlust meter with tier names (`madchen-bloodlust-meter`, `data-bloodlust`, `data-tier`, `data-berserk` — `CombatArena3D.tsx:5360` area). The Junge Zersetzung dialogue (`docs/atlantis-jungen.md:213–220`) carries a **humiliation gauge** (target confidence 0–100, humiliation 0–100, psyche 0–100) and a **darkness** meter (0–100, "the shadow of his mind"). The cheapest visual frame — before any Zersetzung alley geometry — is a HUD overlay in the same ink-woodcut typography as the Wave 101 humiliation plaque.

The design:
- **Target state word box** — left-aligned, same gradient family as the humiliation plaque (`#FFF6E6 → #FFE29A → #FF9BD1 → #B44BD6` per `wave-101/07-art-refiner.md:31`), but with a colder palette: `#FFF6E6 → #E6DCC3 → #7CB8C4 → #3EE8D2`. Reads `Confidence · N%` (0–100), `Humiliation · N%`, and at humiliation 100, the word **BROKEN** in the plaque's `min(9.6vw, 11vh, 156px)` word caps.
- **Darkness meter** — right-aligned, `data-jungen-darkness`, `data-tier`: `Shadow · Cold (0–24) / Hungry (25–49) / Darkening (50–74) / Ravenous (75–84) / Consumed (85+)`. The tier names mirror the bloodlust `Cold / Hungry / Thirsting / Ravenous / Berserk` (`madchen-first-blood-to-knife.md:25`) but use shadow language. The bar fills in deep violet `#3b1f4a` (the `shadow_agent` cloak colour).
- **Gang indicator** — below the meters: up to 4 small name chips (one per gang member) with `data-jungen-gang-chip`. Each chip carries the brother's name and a `Call` CTA visible during dialogue turns (`docs/atlantis-jungen.md:148`).

Zero new 3D geometry; one JSX block in the combat overlay or the new Zersetzung dialogue component. The prior art-refiner round (`wave-101/07-art-refiner.md:7`) proved this principle: the humiliation plaque fix was one class string change and delivered more visual detail than three geometry passes combined. The same holds for the Junge HUD.

## Wave-2 task

**W2-JUNGEN-VAT-HORROR-01 — Gene-vat horror state for splicing**

**File:** `src/components/ImperiumWorld3DView.tsx:3021–3031, :8350–8375`

Add a `splicing` mode to the Officina Generis gene-vat: when the Junge splicing rite is active, `applyVatGlow` sets the vat's emissive to deep crimson `0x8b0020` (instead of cyan `0x22ccb8`), emissiveIntensity to 1.2, and the breathing cycle pulses between 0.85 and 1.2. The beast silhouette inside the vat stays dark. The animation loop (`:8350–8375`) already calls `applyVatGlow` on the `officinaAnimations.vatGlassMat` — the `heated` boolean becomes a tri-state (`heated` / `cold` / `splicing`) or a separate `splicingInProgress` flag. Derive `splicingInProgress` from a new prop (`splicingActive?: boolean`) passed to the world view when the splicing scene mounts, or from a campaign flag. Unit test: assert the emissive hex and intensity in each of the three states. Acceptance criterion: the gene-vat glows crimson (not cyan) during an active splicing rite.

**Note:** If the splicing scene is a separate 3D mount (not the world view), the same material swap applies directly in that scene's setup.

## Confidence

**High on the material findings (F-01, F-02) — medium on the scene-work findings (F-03, F-04).** The gene-vat emissive swap and the Junge cloak colour are one-conditional changes in code paths whose full palette and rig contracts were read at this HEAD (`rigFactory.ts:204–323`, `ImperiumWorld3DView.tsx:3021–3031`, `CombatArena3D.tsx:823–853, :1167–1208`). The fleeing bystander rigs and the Zersetzung HUD label depend on the street combat mount, which does not exist yet (the design doc's Wave 112 allocates the 3D Zersetzung dialogue scene). The `buildArticulatedHumanoid` call site and the `ActorAnimController.walkTo` API are verified present through the code reads; the neutral-faction unit wiring and the Zersetzung combat hook are design-level assertions, not runtime-verified.

### Unverified

- The exact world coordinates of the Zersetzung alley section inside the Civic Quarter. The design doc (`docs/atlantis-jungen.md:398–401`) states the backdrop is "a static environment with stalls/pillars, no new GLB" — the alley dimensions and walkable floor geometry are not defined.
- Whether `CombatArena3D` accepts a neutral `faction` for bystander units without breaking the combat engine's turn order or victory condition. The `resolveHumanoidArchetype` function (`:823–853`) does not branch on `faction: 'neutral'` today.
- The `splicingInProgress` flag derivation. The design doc's Wave 111 allocates the splicing rite wiring; the flag may be a campaign field, a scene prop, or a mount-time boolean. The material swap itself is independent of the plumbing.
- The `jungenEnrolled` override's interaction with the Mädchen override when a player has both. The rig builder (`:1329`) applies one gender derivation and one `madchenEnrolled` branch per call — a `jungenEnrolled` override needs its own precedence rule (Mädchen takes priority, or the call site picks one).

### Read-only footer

This review was written from the following files at their Wave 109 HEAD:

- `docs/atlantis-jungen.md` (418 lines) — full Jungen design doc
- `docs/civic-art-direction.md` (258+ lines) — ink-woodcut grammar, palette, gothic rules
- `docs/madchen-first-blood-to-knife.md` (67 lines) — Mädchen visual identity
- `docs/madchen-blood-rites.md` (141 lines) — Mädchen blood rites and Strike cinematic
- `docs/gamedev-team/wave-101/07-art-refiner.md` (156 lines) — prior art-refiner format and the label-first principle
- `src/components/CombatArena3D.tsx` (8964 lines) — unit rig builder, `resolveHumanoidArchetype` (`:823–853`), `buildCombatUnitRig` (`:1004–1209`), `resolveHumanoidWeaponLoadout` (`:893–965`)
- `src/components/scene3d/rigFactory.ts` (2475 lines) — `HUMANOID_ARCHETYPE_PRESETS` (`:204–344`), `buildArticulatedHumanoid` (`:1329–1730`), `madchenEnrolled` branch (`:1595, :1725`)
- `src/components/ImperiumWorld3DView.tsx` (10396 lines) — `buildOfficinaGeneris` (`:3001–3300`), `applyVatGlow` (`:3021–3031`), animation loop vat breathing (`:8350–8375`), Civic Quarter loader (`:5806–5836`)


---
*Read-only seat report — no app/tests/git changes (only file written is this report).*

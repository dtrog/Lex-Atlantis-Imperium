# The High-Resolution Cast, the Watching Mob & Visible Luck Checks

The 3D Imperium now presents one high-resolution cast from palace to sand: the sovereign, consort, heirs, slaves, battle allies, war hound, arena lion, guards, office keepers and amphitheatre spectators all use Blender-authored GLB meshes. The old low-poly placeholders are hidden when a replacement is attached, and every eligible actor root reports full coverage at runtime.

> **Later pass:** the cast now uses skinned rigs and six bone clips in the world, Amphitheatrum, skirmish and race. The current skeleton guide is [skeletal cast animation](skeletal-cast-animation.md); the geometry, cast, gear and dice details below remain the foundation.

![High-resolution sovereign, spouse/heir slots and retainers in the Civic Quarter](screenshots/highres-cast-overview-live.png)

## 1 · The cast and the battle-bound retinue

`src/components/world3d/livingCast.ts` loads the seven material-merged GLB sources once and shares their geometry across clones. **Later pass:** all seven are now skinned rigs with a 19-bone humanoid or 20-bone beast skeleton and six bone clips; the runtime URLs point at `public/models/rigged/*_rigged.glb` while the original paths below are preserved as `sourceUrl`. See [skeletal cast animation](skeletal-cast-animation.md) for the current motion and integration proof. The existing controllers still drive root movement, facing, action state and the follow order; the GLB is attached as `hires_cast_override` and its old meshes are hidden. The seven assets are real Blender exports, not billboards:

| Role source | Blender GLB | Triangles |
| :--- | :--- | ---: |
| Sovereign, male spouse/heir/slave, citizens | `public/models/civic_citizen.glb` | 15,708 |
| Female sovereign/spouse/heir/slave, vanguard | `public/models/madchen_vanguard.glb` | 23,716 |
| Arena executioner / Imperator source | `public/models/executioner_carnifex_imperii.glb` | 21,468 |
| Chancery scribe | `public/models/chancery_scribe.glb` | 16,200 |
| Medicus mentis | `public/models/psychiatrist_medicus_mentis.glb` | 17,844 |
| **New** Molossian war hound | `public/models/sovereign_hound_highres.glb` | 16,852 |
| **New** arena lion | `public/models/arena_lion_highres.glb` | 14,772 |

The hound and lion were built in Blender 5.3.1 by `scripts/blender/living_cast_beasts.py` with the same primitive-part, palette, bevel/Subsurf and studio-preview workflow used by the previous character cast. Their exact bytes, triangle counts and preview hashes are pinned in `docs/blender/living_cast_manifest.json`; previews are `docs/visuals/living_cast_hound_preview.png` and `docs/visuals/living_cast_lion_preview.png`. The five human sources reuse the established high-resolution office-cast GLBs by role and gender; the new work on them is the world integration, material-merged instancing and equipment path. The source table paths were the pre-skeleton assets; the same seven shapes are now exported as rigged copies and the older files remain untouched.

### Who follows you

The world already has an explicit enlist model in Polity (`activeAllySupport`, `activeSlaveId`, `activePetId`). The 3D world now mirrors exactly those choices — it does not invent a second combat roster:

- an active ally follows as **Consort**, **Heir** or **Ally · Battle-bound**;
- an active living slave follows as **Enlisted Slave · Battle-bound**;
- a tamed active beast follows as **Battle Beast · Battle-bound** (hound or lion mesh by species).
- The accessible `world3d-retinue` strip names every follower, its role, any fitted arena gear and **FOLLOWING**. The default Brutus hound is one following member.
- `retinueFormationPoint` seeds a staggered wedge behind the sovereign: 1.45 m back, ±0.92 m lateral for the first pair, then a second row +0.95 m back and wider. Followers ease to their moving slot each frame; reduced motion keeps the same target with a lower amplitude.

The real-browser proof clicks open ground, waits for `Sovereign · MOVE`, samples the diagnostic max follower distance while walking and after stopping: **2.80 m before → 3.45 m max during walk → 2.80 m after**, across 10 samples. That is a live-follow measurement, not just a DOM label.

### Equipment survives the swap

Fitted humiliation gear is first built on the hidden legacy rig. `liftArenaGearToHighRes` now roots each `arena_gear_*` prop on the high-resolution rig and rescales/repositions it by `desiredHeight / (1.28 × rigScale)`, then clears inherited hidden flags. Lifted props are counted in `data-highres-retinue-gear`. The seeded ally carries the **Ceremonial Rubber Chicken**, the slave the **Motley Cap & Bells**, and the hound the **Pacifier Scepter**; the runtime reports 3 lifted props for 3 equipped followers.

![Three battle-bound followers showing their equipped humiliation gear](screenshots/highres-retinue-gear-live.png)

## 2 · The amphitheatre is one gladiator blood-sport

The Gladiator Games and the arena are the same place in this world, so the redesign is one Amphitheatrum: high-resolution gladiators fight on the sand under your eyes, while **Imperator Aurelian** watches from a crimson-canopied pulvinar, crowned and larger than life. The old 22-cone mob is gone. A smaller ring of 10 high-resolution spectators stands on a new outer walkway, each in a distinct actor model, holding a placard with a jeer: **THUMBS DOWN · POLLICE VERSO**, **NO MERCY**, **BREAD & BLOOD**, **TEAR HIM APART**, **MAKE HIM DANCE**, **SHAME! SHAME!**, **CRUSH THE CHAMPION**, **LAUGH AT THE FALLEN**.

Visible props use the existing arena-gear builders as standalone meshes (so the high-resolution clone cannot hide them): rubber chicken, pacifier scepter, motley cap & bells, thorn crown, gilded manacles, shock collar and wooden rudis — all seven IDs are recorded in `data-arena-humiliation-gear`. The walkway, pulvinar, name banner, crimson carpet, braziers and finial stay in the existing arena group and its pickable/label metadata. When the gladiator landmark is active, `data-world-arena-focus="1"` limits the floating labels to PANEM ET CIRCENSES and the Amphitheatrum control so the new scene is not buried under district signs.

![The high-resolution angry mob, Imperator pulvinar and equipped humiliation props](screenshots/arena-highres-mob-live.png)

Runtime proof: **11/11** arena anchors got high-res replacements (10 spectators + Imperator), 7 distinct gear IDs, `data-arena-highres-mob="11"`, and `data-arena-vicious-atmosphere="imperator-pulvinar+vicious-mob+humiliation-gear"`. The gladiator landmark camera is now `[10.2, 6.5, 18.0] → [10.2, 2.25, 6.2]`, fitting both the crowned pulvinar and the sand pair. The existing two combatants and the lion are still the live actors on the sand; no fight result or settlement rule was changed.

## 3 · The dice roll is visible where it decides

The game was already rolling hidden percentile values in the Domus ceremonies and War Table mission reports. They are now shown by the new `LuckDie` component in the same ledger card that states the outcome:

- `DomusCeremony3D` renders a 100-sided die for any ceremony scene with a `roll` (adultery and household discipline today): tumbling emblem during the first **1.45 s**, then an octagonal gold face with **42 / 100**, threshold label and result CHIP (for example **50 TO CATCH · CAUGHT**).
- `WarTableView` renders the after-action d100 with its threshold and Success/Failure label beside the existing report.
- It is a visualisation of the already-committed engine face (`rollToFace(roll,100)`); it never changes RNG, threshold or outcome. A rolling screen reader label changes to the exact landed face. With `prefers-reduced-motion`, the face is immediate (`data-rolling="false"`) and the landscape is static.
- Test seams: root `data-testid="domus-luck-dice"` / `war-table-luck-die`, `data-rolling`, `data-face`, `data-sides`, `data-threshold`, `data-outcome`; the ledger still has its original `domus-ledger-value` text.

![The settled d100 in the Household Ledger: 42 / 100, 50 TO CATCH, CAUGHT](screenshots/domus-luck-dice-settled-live.png)

`tests/e2e/luck-dice.mjs` passes in real Chrome: mid-roll `rolling=true`, settled face **42**, outcome **CAUGHT**, ledger match, 208 px die / 264 px ledger, and the reduced-motion Discipline check lands immediately on **82 / 100 · HELD**. The five original Domus smoke screenshots were regenerated with the visible die by the existing `domus-ceremonies.mjs` suite.

## 4 · Coverage, verification and limits

Counters live on the world canvas: `data-highres-cast-loaded` (all seven IDs), `data-highres-cast-failed` (empty), `data-highres-cast-applied` / `data-highres-cast-eligible` (**33 / 33** at boot, **34 / 34** after seeding the ally+slave), `data-arena-highres-mob` / `data-arena-highres-eligible` (**11 / 11**), `data-highres-retinue-gear` and `data-living-retinue-max-distance`. `tests/e2e/highres-cast-arena.mjs` asserts the equality, the gear lists, the three-member retinue names and the walk-follow telemetry. `src/game/livingCast.test.ts` adds unit checks for the seven GLB triangle budgets, the beast manifest hashes, ally/slave/pet and spouse/heir mapping, formation geometry, scale-correct and idempotent gear lifting, and the UI wiring markers. The later skeleton pass updates the URL assertions and adds the separate [skeletal animation guide](skeletal-cast-animation.md).

Commands run from the workspace root: `npm run lint` (pass), `npm test` (**2,284 passed, 0 failed** at the end of this cast pass; **2,297 passed, 0 failed** after the later skeleton, gender, clarity and full-screen additions), `node tests/e2e/highres-cast-arena.mjs` (pass), `node tests/e2e/luck-dice.mjs` (pass), and `CIVIC_E2E_BUILD=1 node tests/e2e/domus-ceremonies.mjs` (pass). The skeleton pass added `node tests/e2e/skeletal-arena.mjs`, `node tests/e2e/skeletal-battle.mjs`, `node tests/e2e/skeletal-race.mjs` and `node tests/e2e/battle-fullscreen.mjs` (all pass). The production Vite build was rebuilt for these Chrome runs. The compact machine-readable evidence is `docs/art/living-cast-arena-proof.json`.

Read the stills as proof of the current interface at 1440×900: `screenshots/highres-cast-overview-live.png`, `screenshots/highres-cast-palace-live.png`, `screenshots/arena-highres-mob-live.png`, `screenshots/highres-retinue-live.png`, `screenshots/highres-retinue-gear-live.png`, `screenshots/domus-luck-dice-rolling-live.png`, `screenshots/domus-luck-dice-settled-live.png` and `screenshots/domus-luck-dice-reduced-live.png`.

### Limits

- **Superseded skeleton limit.** This first cast pass used static display meshes with no skeleton or skin. The later skeleton pass re-exported all seven GLBs with 19 humanoid / 20 beast bones, added six bone clips and connected the existing controllers in the world, Amphitheatrum, skirmish and race. See [skeletal cast animation](skeletal-cast-animation.md) for the current behaviour and measured evidence. There are still no finger bones, morph targets or cloth simulation; those limits stand.
- Reuse is deliberate: the five existing human sources are not newly sculpted bespoke portraits, and gender chooses among the available high-res roster models rather than a new character creator. The hound and lion are new Blender exports from this pass.
- Coverage means every actor root that the world's `staticRigs` and dynamic rig lists expose received a clone (applied equals eligible); non-character set dressing, labels and particles are unchanged. High-res cast still uses the shared materials and the game's normal lighting.
- The d100 is a presentation of the engine's committed roll, not a physics simulation. No rules, save schema field or combat RNG changed for the dice. The arena camera change is visual only. The world's native browser fullscreen caveat remains the CSS-fallback behaviour documented in `living-atmosphere.md`. The separate **Full Screen Battle** control and its Clean Field declutter are documented in [arena clarity and full-screen battles](arena-clarity-and-fullscreen.md); headless Chrome again verified the edge-to-edge fallback, not the native top-layer transition.

The prepass originals and earlier deliverables remain untouched: `living-atmosphere.md`, `living-world-motion.md`, `atlantis-aether-eclipse.md`, `aether-eclipse-overture.md` and `blender-mcp.md`.
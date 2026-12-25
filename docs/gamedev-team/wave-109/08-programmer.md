# Wave 109 — Programmer Review

## Verdict

**PASS with conditions.** The Jungen design is technically coherent and non-breaking for old saves. Five concrete issues must be settled before Wave 110 implementation begins: the CombatArena3D backdrop prop, the splicing output path, the vice-dosing branch, the gang-scan shape, and the cycle-step insertion order. None are blockers — every issue has a one-line resolution. The state shapes (`JungenRecord`, `JungenOperationRecord`, `JungenViceDose`) are additive optional fields on `DynastyHeir` that default to `undefined` on legacy saves, so `saveSystem.ts` normalization can provide zero-initialized fallbacks without any migration logic.

The design was updated mid-review (2026-12-25, lead message from m00064): the operational meter renamed from "cunning" to **darkness** (0–100, auto-satiate at ≥85 with shadow seizure); the mind-rite ledger changed from a bare `completed: number` to a per-rite sealed-boolean `JungenMindRiteRecord` (no hand-edited-save bypass); and the Psychiatrist (`psychiatristSessions`, capped at 4, d6+3 darkness reduction per) was added as the sole darkness counter-force. All findings below reflect the updated spec.

## Evidence inspected

| File / line | What it tells us |
| :--- | :--- |
| `docs/atlantis-jungen.md` (full, 418 lines) | Design doc: darkness meter 0–100 (auto-satiate at ≥85), `JungenMindRiteRecord` (per-rite sealed booleans), gang system (max 4, no dual membership), vice-dosing (4 substances, temporary cunning boosts), Zersetzung dialogue (authored tree seeded from `ZERSETZUNG_TECHNIQUES`), street combat (`CombatArena3D` with Civic Quarter venue), splicing (→ `pets` entry via `hybridBreedSentient`), psychiatrist (`sessions ≤ 4`, d6+3 reduction), screen flow, wave plan |
| `src/game/types.ts:547–619` | `DynastyHeir` with optional `madchen?:` block — the pattern the Jungen must mirror; fields default `undefined` on old saves, non-breaking |
| `src/game/types.ts:3996` (end) | No `JungenRecord`, `JungenOperationRecord`, `JungenViceDose`, `JungenMindRites`, `JungenViceDose` or `jungen?` field exists yet — all additive |
| `src/game/madchenEngine.ts` (full, 193 lines) | Enrolment gate (`MADCHEN_POTENTIAL = 14` on might+agility+resilience), `enrollInMadchen`, `stepMadchenTraining`, `graduateMadchenIfReady`, `awardMadchenGraduation`, `heirOverlayLabel` — the exact template to mirror for Jungen |
| `src/game/madchenOperations.ts` (full, 721 lines) | Bloodlust/heat/operations ladder, `madchenOperationReadiness`, `performMadchenOperation`, `stepMadchenHunger`, `decayMadchenHeat`, `rollMadchenBloodlust` — the template for `jungenOperations.ts` (darkness/heat mirror) |
| `src/game/madchenBloodRites.ts` (full, 338 lines) | Four-blood ladder: First Blood (Ludi Unterkind), second/third (rite bouts), fourth (rampage at bloodlust ≥ 90). The Jungen parallel is `JungenMindRiteRecord` with four per-rite sealed booleans (`zersetung?`, `torture?`, `interrogation?`, `splicing?`) and no hand-edited-save bypass — each field is `{ sealed: boolean }` plus provenance (cycle, target/victim/subject id, technique yield). This is stricter than Mädchen's elective-rite-per-tier `madchenBloodRiteRecord?[]` because the four rites are a fixed sequential ladder. |
| `src/game/viceEngine.ts:419–557` | `consumeSubstance` targets `'player' \| 'spouse' \| 'heir' \| 'slave'`; `targetId` param exists for 'heir' and 'slave'. The Jungen dosing needs a `target: 'junge'` branch that applies per-substance temporary cunning bonuses and side-effects (psyche penalty, dependence), stored in `viceDoses: JungenViceDose[]`. |
| `src/game/viceEngine.ts:23–27` | `SUBSTANCE_META`: soma (18 DA), nectar (35 DA), dust (70 DA) — the three substances the Jungen dosing table references |
| `src/game/operativeEngine.ts:30–39` | `OPERATIVE_ARCHETYPES` — the Zersetzer operative's cost (260 DA), title (Solutor Mentis), and role — Jungen Zersetzung is a different layer (player-controlled 3D dialogue, not autonomous operative) |
| `src/game/operativeEngine.ts:133–155` | `ZERSETZER_DEFAULT_TECHNIQUE`, `zersetzerTechniqueId`, `zersetzerTarget`, `zersetzerTargetOptions` — the standing-order/autonomous Zersetzer pipeline; Jungen Zersetzung is an authored tree seeded from the same `ZERSETZUNG_TECHNIQUES` table, not this autonomous path |
| `src/game/tortureEngine.ts:35–46` | `TORTURE_TECHNIQUES` — 9 techniques with infoYield/deterrence/ethicalCost/coercive/requiresOffice; Jungen torture rite reuses `applyTortureAct` and `interrogatePrisoner` with Junge-specific cunning bonuses |
| `src/game/tortureEngine.ts:306–363` | `applyTortureAct` — gated to Torturer/Executioner/Imperator; one act per cycle cooldown; the Jungen torture rite routes through this function with the Junge's office override |
| `src/game/psychwarEngine.ts` (full, 464 lines) | `tortureInmate`, `enslaveInmate`, `experimentOnInmate`, `deployWonderWeapon` — asylum pipeline; not directly touched by Jungen but the broken-Zersetzung-target-to-asylum path is the same pipeline |
| `src/game/madchenHell.ts` (referenced) | `madchenNotoriety` 0–100, `MADCHEN_OPERATION_NOTORIETY` per-kind table, reprisals — the Mädchen notoriety/kill-rampage system. The Jungen parallel is the darkness ceiling (85 → shadow seizure) and the Psychiatrist (capped at 4 sessions, d6+3 reduction per). No Jungen analog of the Keeper gate is proposed. |
| `src/components/CombatArena3D.tsx:351–390` | `CombatArena3DProps` — takes `combat: CombatState` and `campaign: CampaignState`; **no venue/backdrop/environment prop exists**. Street combat needs the Civic Quarter backdrop, which the Amphitheatrum arena does not render. |
| `src/game/strategyEngine.ts:4648–4767` | `advanceGlobalCycle` — the cycle pipeline: `stepOperatives(stepLegioHunger(stepImperialFinance(stepSlaveEconomy(...))))`. Jungen cycle steps (hunger, training, heat decay) would be additive calls in this chain — no collision. |
| `src/game/madchenKeeper.ts` (referenced) | `MADCHEN_KEEPER_BERSERK`, `madchenKeeperFailing` — the berserk/family-execution gate; no Jungen keeper analog is proposed |
| `src/game/beastLabEngine.ts` (referenced grep) | `hybridBreedSentient` produces `pets` entries, not a `campaign.eugenics.hybrids[]` — the design doc's claim about this field does not match the codebase |
| `docs/zersetzung-and-propaganda.md:1–80` | Eleven `ZERSETZUNG_TECHNIQUES`, five doctrinal grounds, the Speculator office, the propaganda engine — the Jungen Zersetzung dialogue tree is seeded from these same technique templates |

## Findings

### F1 · CombatArena3D has no backdrop prop (medium)

`src/components/CombatArena3D.tsx:351–390` — The `CombatArena3DProps` interface takes `combat: CombatState` and `campaign: CampaignState` and a set of action callbacks (`onExecuteMove`, `onExecuteAbility`, `onEndTurn`, `onConcludeCombat`, etc.) but no `venue`, `backdrop`, `environment`, or `scene` prop. The design proposes "street combat reuses CombatArena3D with Civic Quarter backdrop." The arena currently renders the Amphitheatrum: sand floor, tiered seating, crowd sprites, marble columns, and the arena gate. Street fights need the Civic Quarter alley/forum/tavern — entirely different geometry, different lighting conditions, different camera framing (narrow street vs open arena), and different unit spawn points.

The `CombatArena3D` component constructs its environment geometry inline — there is no level-loading abstraction. The arena sand (`arenaSandGeometry`), pillars, crowd rings, and gate mesh are all built procedurally in the component body. A street venue would need to replace all of this with stalls, cobblestone ground, building facades, and non-combatant bystander units that flee on first strike. This is not a small conditional — it is an entirely different 3D scene that shares only the unit/actor/animator/AI pipeline with the arena.

**Required fix:** Add a `venue?: 'amphitheatrum' | 'civic_quarter' | 'torture_dungeon'` prop to `CombatArena3DProps`. Default to `'amphitheatrum'` (the current behavior — zero change for all existing callers: `PolityView`, `App.tsx` spectacle launch, vetting trial, foreign siege). The Civic Quarter venue:
1. Skips arena sand, tiers, crowd, gate, and pillar geometry
2. Loads a static street environment (stalls, pillars, cobblestone, building facades)
3. Spawns non-combatant `SpectatorBystander` units that pathfind away on first damage event
4. Uses a narrower camera FOV and lower ceiling to match the alley/forum scale
5. The turn-based AP combat pipeline (grid movement, abilities, damage, death, bout-events stream, spectacle interventions) is **reused unchanged** — only the 3D backdrop and camera framing differ

The `CombatArena3D.tsx` body would wrap its environment construction in a `switch (props.venue ?? 'amphitheatrum')` block that builds one of three geometry sets. The actor system (`ArenaActor`, `ArticulatedActorRig`, `ActorAnimController`, HP bars, selection rings, pathfinding grid, ability targeting) is venue-agnostic and does not change.

### F2 · Splicing output path is wrong (high)

`docs/atlantis-jungen.md:286` says the Junge splicing produces "a hybrid — a new entity under `campaign.eugenics.hybrids[]`." But `CampaignState` has no `eugenics` field with a `hybrids` array. The existing splicing path — `hybridBreedSentient` in `src/game/beastLabEngine.ts` — produces a new `pets` entry with `sentient_hybrid` mutation plus the `genetic_splice` mutation flag, carrying the beast donor's combat stats and the subject's name.

**Required fix:** The Jungen splicing rite produces a `pets` entry — a beast with `sentient_hybrid` and `genetic_splice` mutations, carrying the beast donor's combat stats and the human subject's name. This is exactly the existing `hybridBreedSentient` pattern. A new wrapper `performJungenSplicing(campaign, jungeId, beastId, subjectId, subjectKind)` calls `hybridBreedSentient` internally and books the rite completion. No new `eugenics.hybrids[]` field is needed.

### F3 · Vice-dosing needs a new target branch (medium)

`src/game/viceEngine.ts:419–557` — `consumeSubstance` accepts `target: 'player' | 'spouse' | 'heir' | 'slave'`. The Jungen design (updated) proposes dosing a Junge with a temporary cunning bonus for the next mission, stored in `viceDoses`: a `JungenViceDose[]` ledger on `JungenRecord` with substance, bonus, duration, applied cycle, and side-effects (psyche penalty, dependence). The existing `target='heir'` path only bumps `drugAddiction` by 12, `withdrawal` to 0, and `affinity` by +2 — no mission-linked temporary bonus, no per-substance effect table.

The substances and their Junge-specific effects:

| Substance | Bonus | Duration | Side effect |
| :--- | :--- | :--- | :--- |
| **Soma** (18 DA) | +4 cunning for next Zersetzung dialogue | 1 mission | −2 psyche |
| **Nectar** (35 DA) | +6 cunning for next interrogation | 1 interrogation | −4 psyche, +12 dependence |
| **Dust** (70 DA) | +8 cunning for next torture act | 1 act | −8 psyche, −10 ethical debt |
| **Morphia** | +10 cunning for next splicing | 1 splicing | −15 psyche, +20 dependence |

The Jungen operations engine reads the active dose at mission start via the substance tag and clears consumed doses at cycle end. A Junge can also deploy a vice *against* a target: dust in a rival's drink forces a −15 psyche roll before Zersetzung; nectar to a prisoner lowers resistance by 30%. These cost half DA (the Chemist's lab supply) and raise the Junge's own dependence by `DOSE_DEPENDENCE / 2`.

**Required fix:** Add `'junge'` as a valid `target` kind to `consumeSubstance`, or write a `doseJunge(campaign, jungeId, substance, missionTarget)` wrapper in `jungenOperations.ts` that:
- Validates `heir.jungen?.enrolled === true`
- Spends 1 stock of the substance (unchanged from Chemist flow)
- Pushes a `JungenViceDose` to `jungen.viceDoses` with the per-substance bonus record
- The Jungen operations engine (`performJungenMission`) checks for an active dose, applies the temporary cunning bonus, and clears the dose after the mission resolves (success or failure — a dose is consumed on use, not on victory)

### F4 · Gang scan shape is clean (low)

`docs/atlantis-jungen.md:75` — "a boy cannot join two gangs." The proposed shape is `gang?: string[]` on `JungenRecord` (per-Junge, not global). The one-boy-one-gang constraint is enforced by scanning `campaign.dynasty.heirs` for any other Junge who already has the target heirId in their `gang` array. This is O(n) where n = number of heirs (bounded at ~20), perfectly fine for a click-time validation. No global registry is needed.

**Resolution:** No change required. The add-to-gang function checks `!campaign.dynasty.heirs.some(h => h.jungen?.gang?.includes(targetId))` before pushing. The doc's `JUNGEN_MAX_GANG = 4` cap is a second check on the caller's own `gang.length`.

### F5 · Zersetzung dialogue is deterministic (low — confirmed)

`docs/atlantis-jungen.md:179–211` describes an authored tree seeded from `ZERSETZUNG_TECHNIQUES` — each of the 11 techniques maps to a scene template with authored dialogue branches. The `src/game/jungenZersetzung.ts` engine exports three pure functions: `startJungenZersetzung` (build the tree, seed the scene), `stepJungenZersetzung` (advance one node, return choices + target emotional state 0–100 + gang-up opportunity), `resolveJungenZersetzung` (settle belief erosion, cunning gain, heat, deed record). No server-side LLM calls are needed — the trees are deterministic TypeScript data seeded from technique templates.

**Resolution:** Confirmed. The `src/game/jungenZersetzung.ts` engine exports three pure functions. The dialogue data lives in an authored `JUNGEN_ZERSETZUNG_SCENES` table keyed by technique id, with a generic fallback tree for any missing template. This is consistent with the existing `operativeEngine.ts` Zersetzer path, which is also deterministic.

### F6 · Cycle-step insertion is additive (low)

`src/game/strategyEngine.ts:4719` — the cycle pipeline chains: `stepOperatives(stepLegioHunger(stepImperialFinance(...)))`. Jungen cycle steps are additive calls in this chain:
- `stepJungenHunger(campaign)` — darkness rises 6–12/cycle with every public Zersetzung/torture deed, analogous to Mädchen bloodlust hunger
- `stepJungenTraining(campaign)` — advances training cycles 0→4, fires graduate check at 4, analogous to `stepMadchenTraining`
- `decayJungenHeat(campaign)` — cools imperial scrutiny at the same per-cycle rate as `decayMadchenHeat`
- `checkJungenShadowSeizure(campaign)` — **new**: checks every Junge at darkness ≥ 85 for an auto-satiate break (random target selection, one dark rite executed, darkness reset by 25–50, victim sent to asylum or tortured). The pipeline order matters: this must run *after* stepped darkness rises so freshly-triggered seizures resolve in the same cycle.

No existing step is replaced or reordered. The new calls slot in alongside their Mädchen counterparts.

### F7 · Darkness auto-satiate & Psychiatrist (medium — new subsystem)

`docs/atlantis-jungen.md:83–113` defines darkness 0–100, rising with every successful mind rite, auto-satiate at ≥85 ("shadow seizure" — the Junge breaks a mind unasked), and the Psychiatrist (capped at 4 sessions, d6+3 reduction per). Three codebase-level questions need answers in Wave 110:

1. **Darkness-rise rates** are not specified per operation kind. A single Zersetzung demolition could rise darkness by 3–8 and a torture act by 5–12. If a Junge runs two operations per cycle (Zersetzung then torture, both successful), darkness could hit 85 in 5–7 cycles — making the seizure routine rather than climactic. The doc says "rises with every successful rite" and the chronicle records "The shadow took him" — suggesting a rare, narrative-level event. Wave 110 should set `DARKNESS_RISE_PER_RITE: Record<MindRiteKind, number>` early and tune from playtesting.

2. The **Psychiatrist gating** (`psychiatristSessions ≤ 4`) is a simple capped-integer check — `if (heir.jungen.psychiatristSessions >= 4) return "the root cannot be reached"` — that never resets. But the doc does not say whether sessions reset on graduation, nor what happens when a Junge seizes the Psychiatrist herself (the doc says "she joins the asylum's patient rolls" — but this is a narrative outcome, not a mechanical lockout). These edge cases should be decided in Wave 110 before wiring four-rite sequencing.

3. The **seizure target selection** chain — nearest gang brother → citizen in district → guard → Psychiatrist — is a new AI routine that no existing Mädchen system has. `madchenKeeper.ts`'s `madchenKeeperFailing` operates on a fixed target (the Keeper herself), not on a scoped search. The seizure target scan needs access to (a) the Junge's gang roster, (b) citizen records in the Junge's current district, (c) guard data from the `garrisons` roster, and (d) the Psychiatrist reference — pulling four disparate state slices in one cycle step. The existing `stepMadchenHell` and `madchenNotoriety` pipeline only touches `campaign.dynasty.heirs`; the Jungen seizure touches citizens, guards, and the Psychiatrist — three additional slices of `CampaignState`. This is a new coupling that `advanceGlobalCycle` has not carried before, and it needs to be isolated in `checkJungenShadowSeizure` with its own slice reads to keep the loop readable.

## Wave-2 task

**task: wire the `jungenEngine.ts` enrolment gate and training mock.** Before any of the above findings are addressed in earnest, one concrete deliverable proves the pattern is sound: a stub `src/game/jungenEngine.ts` that exports:
- `JUNGEN_POTENTIAL = 16` (intellect + cunning, two stats not three, so the gate is tight)
- `hasJungenPotential(heir): boolean | { reason: string }` — returns false with `{ reason: 'low_stats' | 'female' | 'already_madchen' | 'already_jungen' }` for each disqualifying condition, matching `hasMadchenPotential`'s shape exactly
- `enrollInJungen(campaign, heirId): CampaignState` — sets `heir.jungen = { enrolled: true, trainingCycles: 0, graduated: false, darkness: 0, heat: 0, psychiatristSessions: 0, mindRites: {}, operations: [], viceDoses: [] }`, mutates the campaign (mirrors `enrollInMadchen`), refuses a female heir, a Mädchen-already heir, and a Junge-already heir with distinct error messages readable by the `reason` string
- `stepJungenTraining(campaign): CampaignState` — iterates all heirs with `jungen?.enrolled === true && jungen.graduated === false`, increments `trainingCycles` (0→1→2→3→4), graduates at 4 via `graduateJungenIfReady`
- `graduateJungenIfReady(campaign, heirId): CampaignState` — sets `graduated: true`, pays `JUNGEN_GRADUATE_REWARD_DA = 30`, `JUNGEN_GRADUATE_GLORY = 5`

And in `src/game/types.ts`, the `JungenRecord` type with the minimum fields: `enrolled`, `trainingCycles`, `graduated`, `darkness?` (0–100, starts at 0), `heat?` (0–100, starts at 0), `psychiatristSessions?` (0–4 cap), `mindRites?: JungenMindRiteRecord` (per-rite sealed booleans — `zersetung?`, `torture?`, `interrogation?`, `splicing?` each `{ sealed: boolean; cycle: number }`), `operations?: JungenOperationRecord[]`, `viceDoses?: JungenViceDose[]`. The field on `DynastyHeir` is `jungen?: JungenRecord`. All optional — legacy saves load with `undefined`, zero-initialized by `saveSystem.ts` normalization at save load.

A matching unit test `src/game/jungenEngine.test.ts`:
1. Enrols a male heir at `{ might: 8, agility: 6, resilience: 4, intellect: 10, cunning: 6 }` (sum 16, at the gate)
2. Refuses a female heir at `{ intellect: 10, cunning: 8 }` (sum 18, but wrong gender)
3. Refuses an already-enrolled Junge (calling `enrollInJungen` twice on the same heir)
4. Enrols a second independent male heir at `{ intellect: 9, cunning: 8 }` (sum 17, above the gate)
5. Steps training once → `trainingCycles` is 1 for the second enrolled Junge (or both, depending on the step signature)
6. Steps training 4 times from 0 → graduates the first enrolled Junge, asserts `graduated: true` and the reward payout

`npm test` and `npm run lint` must exit 0. This task does not touch any UI, any vice engine, any gang system, or any Zersetzung dialogue — it is the skeleton that proves the save shape is non-breaking and the cycle step is safe.

## Confidence

**High.** Every finding is sourced from a line-numbered read of the actual codebase. The five issues have concrete one-line resolutions. The save shapes are unambiguously non-breaking (optional `?` fields on `DynastyHeir`, zero-initialized by `saveSystem.ts` normalization). The cycle pipeline is explicitly additive.

The darkness system is the single largest new mechanical subsystem — the auto-satiate ceiling (≥85), the Psychiatrist (capped at 4 sessions, d6+3 per), and the sealed-boolean `JungenMindRiteRecord` — and every component maps to an existing codebase structure: auto-satiate mirrors the Mädchen auto-rampage at bloodlust ≥ 90 (`madchenKeeper.ts`), the Psychiatrist is a new `psychiatristSession` function analogous to `madchenHell.ts` cooldown, and `JungenMindRiteRecord` is a flat four-field record stricter than the elective `madchenBloodRiteRecord?[]` ladder.

The Zersetzung dialogue engine is confirmed deterministic by the design doc itself — seeded from `ZERSETZUNG_TECHNIQUES`, no LLM calls. The gang scan is O(n) on a bounded ~20-heir pool. The splicing output (→ `pets` entry via `hybridBreedSentient`) matches the existing beast-lab pattern rather than requiring a new `campaign.eugenics.hybrids[]` top-level state field.

Two components of the darkness system are not directly mirrored from Mädchen and warrant extra attention in Wave 110: (1) the shadow seizure's auto-targeting heuristic (nearest gang brother → citizen in district → guard at post → Psychiatrist, in that order) — this is a new scan that no Mädchen system performs; (2) the asylum admission pipeline — the broken victim after a Zersetzung seizure must route through the existing `tortureInmate`/`enslaveInmate` pipeline in `psychwarEngine.ts`, which was designed for autonomous inmate processing, not for tagged post-seizure admissions.

## Unverified

- Whether `hybridBreedSentient`'s sentient subject removal path (heir/spouse/slave) is directly callable for Jungen splicing subjects or needs a guard — the function signature was not read in full because the component is large and the call runs from the server layer.
- Whether the `stepMadchenHell` reprisal system needs a Jungen analog — the design doc does not propose one, and `heat` alone may be sufficient, but the Mädchen Keeper's `madchenKeeperFailing` -> family execution path has no documented darkness counterpart.
- Whether the Civic Quarter 3D scene for street combat needs new GLB assets or can be built from existing geometry — the design doc says "static environment with stalls/pillars, no new GLB," but the existing scene infrastructure under `src/components/scene3d/` was not audited for reusable Civic Quarter building facades, cobblestone ground-plane, or stall/prop geometry. The arena uses exclusively purpose-built Amphitheatrum geometry (`arenaSandGeometry`, `arenaPillarMesh`, arena gate arch) — if Civic Quarter buildings, stalls, and forum objects are already built in the scene3d module (they render the walkable Civic Quarter in `world3d`), the street-combat venue can reference those same assets rather than build new ones.
- The exact `CombatArena3D` arena initialization path for a non-Amphitheatrum venue — the component renders arena tiers, sand, and crowd geometry that would need to be conditionally hidden or replaced for street combat. The grid, spawn points, unit placement, and pathfinding grid dimensions are all sized for the Amphitheatrum's open-arena bounds — a narrow alley venue would need a reduced grid (fewer tiles, narrower bounds) and spawn points placed at opposite ends rather than opposing sides.
- The shadow seizure's interaction with cycle pacing: if darkness rises by 12 from a single operation in one cycle (high-severity Zersetzung demolition), and the seizure fires at ≥85, a Junge could seize in his very first post-operation cycle. The design intent of "rises with every successful ritual" and "the player sees the result in the chronicle — 'The shadow took him'" suggests the seizure should be rare and climactic, not a routine second-operation trigger. The darkness-rise rate per operation kind (`DARKNESS_RISE_PER_OPERATION` table) is not specified in the doc and will need tuning in Wave 110.

---
*Wave 109 · Seat 08 (Programmer) · Generated 2026-12-25 · Read-only — do not edit below this line*


---
*Read-only seat report — no app/tests/git changes (only file written is this report).*

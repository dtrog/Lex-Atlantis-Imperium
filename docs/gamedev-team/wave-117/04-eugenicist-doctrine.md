# Wave 117 — Seat 04: The eugenic frame is real; the eugenic act is not

Angle: the doctrine's own eugenic frame — Unterkind, blood, the male First Blood, heredity, the trait standard, the splicing rite — whether the Mädchen and Jungen roads to Elite play as the doctrine describes, and where the missions can be staged in the 3D citadel. Evidence is a read of doctrine and source; line numbers are the tree as read in this session.

## Verdict

**Not ready — the frame is real, the eugenic act is not.** The sexed stat standard (fourteen body marks for daughters, sixteen mind marks for sons), the trait standard that brands rejects UNTERKIND, and the male First Blood are genuinely implemented. But the road to Elite does not play as the doctrine describes, and the one explicitly eugenic act in either school — the Jungen's genetic splicing — is a metadata seal.

- **Jungen, blocked at the gate.** The fourth rite writes `beastId`/`subjectId`/`mutagenId` that all fall back to the Junge himself, creates no hybrid, costs nothing, and has no donor/subject picker in the panel (`src/game/jungenEngine.ts:331-337`; `src/components/JungenOperationsPanel.tsx:371-384`; `src/App.tsx:3932`). Four ritual clicks plus four drill cycles therefore produce a `Junge · Elite` with zero eugenics (compare `doctrine/atlantis-jungen.md:125` and `:341-359`).
- **Mädchen, half met.** First Blood is male by construction (`src/game/madchenBloodRites.ts:63-71`; `src/game/combatEngine.ts:1148`), but the doctrine's 'raised to her own measure — twice her attack and a margin more' (`doctrine/atlantis-maedchen.md:24`) is not: his attack is a flat 10 while only his HP scales at 2.36× her attack (`src/game/combatEngine.ts:1068`, `:1156`).
- **The road to Elite drifted from the doctrine.** Mädchen graduation is now ONE discipline at level 4 plus four blood rites; the legacy four-drill count is explicitly ignored (`src/game/madchenTraining.ts:104-112`). The doctrine and dossier still say four drills and four bloods (`doctrine/atlantis-maedchen.md:55-57`).
- **Eugenics is a one-way, optional layer.** It is the only source of Unterkind (`src/game/eugenicsEngine.ts:189-215`), and it can brand an enrolled pupil, but neither school engine reads the trait standard or inherited traits (`src/game/madchenEngine.ts:36-45`; `src/game/jungenEngine.ts:101-116`). A Mädchen can take First Blood against a Ludi-supplied orphan with no eugenics act at all (`src/game/madchenBloodRites.ts:63-64`, `:122`).
- **Staging is still an overlay, not the citadel viewport.** Both strike stages are `fixed inset-0 z-[70]` scenes with their own renderer (`src/components/MadchenStrikeCinematic3D.tsx:323`, `:27-34`; `src/components/Zersetzung3D.tsx:344`), mounted as siblings of the world (`src/App.tsx:5315-5318`). The world does expose a working one-shot camera jump (`arenaReturnFocusRequest`, `src/components/ImperiumWorld3DView.tsx:9296-9307`) and an unwired `onHouseholdAction` hook whose declared verbs include `strike_heir` and `beat_slave` (`src/components/ImperiumWorld3DView.tsx:260-263`, buttons at `:10261-10286`; no caller passes it).
- **What does hold.** The 14/16 thresholds match the doctrine's wording (`src/game/madchenEngine.ts:16-44`; `src/game/jungenEngine.ts:34`, `:101-116`); the quiet ladder opens only after Elite (`src/game/madchenOperations.ts:367`); First Blood seals on any victory and only against a male Unterkind (`src/game/strategyEngine.ts:4016-4021`; `src/game/madchenBloodRites.test.ts:267`).

### Doctrine → code, at a glance

| Doctrine claim | What the code does | Status |
| --- | --- | --- |
| Sons only, intellect + cunning ≥ 16 (`doctrine/atlantis-jungen.md:39-42`) | `hasJungenPotential`, `JUNGEN_POTENTIAL = 16` (`src/game/jungenEngine.ts:34`, `:101-116`) | holds |
| Daughters only, fourteen marks of the body (`doctrine/atlantis-jungen.md:40-42`) | grit = might + agility + resilience ≥ `MADCHEN_POTENTIAL = 14` (`src/game/madchenEngine.ts:16-44`) | holds |
| First Blood opponent male, never rewritten (`doctrine/atlantis-maedchen.md:24`) | male-only eligibility, male fallback (`src/game/madchenBloodRites.ts:63-71`; `src/game/strategyEngine.ts:4016-4021`) | holds |
| Male opponent raised to her own measure, twice her attack (`doctrine/atlantis-maedchen.md:24`) | HP × 2.36 of her attack, attack flat 10 (`src/game/combatEngine.ts:1068`, `:1156`) | fails |
| Elite after four drills and four bloods (`doctrine/atlantis-maedchen.md:55-57`) | one discipline level 4 + four bloods, legacy drills ignored (`src/game/madchenTraining.ts:104-112`) | drifted |
| Unfit heirs branded UNTERKIND, sex kept (`doctrine/atlantis-maedchen.md:24`; `src/game/eugenicsEngine.ts:200-201`) | `sentenceUnfitToOrphanage` (`src/game/eugenicsEngine.ts:189-215`) | holds |
| Splicing: donor + subject + mutagen → hybrid (`doctrine/atlantis-jungen.md:125`, `:341-359`) | heir-mirror proof, no hybrid (`src/game/jungenEngine.ts:331-337`) | fails |
| Zersetzung and torture target a named victim (`doctrine/atlantis-jungen.md:118-129`) | pool of six kinds incl. citizen, pet, beast (`src/game/jungeTargetOps.ts:60-69`) | partial: no prisoners/slaves |
| Mission staged in the citadel night (`doctrine/atlantis-maedchen.md:63-67`) | `fixed inset-0` overlay (`src/components/MadchenStrikeCinematic3D.tsx:323`) | fails |

## Evidence inspected

Read in full or in the ranges shown; nothing was executed except the read-only wave gate at the end.

- `docs/gamedev-team/wave-117/00-brief.md:1-82` — the question, the report contract, the Wave 116 floor and the flagged openings.
- `doctrine/atlantis-maedchen.md:13-67` — First Blood 'is male' (`:24`), bloodlust, the quiet ladder (`:39-49`), the four-drills/four-bloods line (`:55-57`), the strike stage (`:63-67`).
- `doctrine/atlantis-jungen.md:39-129` — selection and the 16/14 wording; darkness and seizure (`:60-85`); the four rites table (`:118-129`).
- `doctrine/atlantis-jungen.md:341-359`, `:361-376`, `:378-458`, `:460-483` — splicing, graduation, art direction, the darkness meter.
- `doctrine/madchen-manual.md:33-69`; `doctrine/jungen-manual.md:17-52`, `:72-88` — the manuals, including the contradictory splicing passage (`jungen-manual.md:40`).
- `src/game/eugenicsEngine.ts:22-69`, `:75-109`, `:112-157`, `:160-182`, `:184-215` — trait standard, fit test, the four sentences, Unterkind branding.
- `src/game/eugenicsGeneticsEngine.ts:46-128` — the extant, unrelated slave-splice engine.
- `src/game/madchenEngine.ts:16-44`, `:189-193`; `src/game/madchenTraining.ts:2-7`, `:96-140` — standards, graduation gate, Wave 103 discipline note.
- `src/game/madchenBloodRites.ts:30-71`, `:85`, `:92-136`, `:160-211`, `:278-338` — rites table, First Blood opponent, bout setup, settlement of ladders.
- `src/game/combatEngine.ts:55-68`, `:1050-1165` — canonical genders, the First Blood and rite bout units.
- `src/game/strategyEngine.ts:3940-4040`, `:4860-4960` — Unterkind settlement and First Blood aftermath.
- `src/game/madchenOperations.ts:184-243`, `:349-390` — arena victory → First Blood seal; Elite gate on covert work.
- `src/game/jungenEngine.ts:34-58`, `:101-151`, `:264-369`, `:375-459` — standards, readiness, `performJungenRite`, darkness, psychiatrist.
- `src/game/jungeTargetOps.ts:60-69`, `:84-113`, `:247-289`, `:455-589` — target kinds, methods, target list, `jungeStrike`.
- `src/App.tsx:3872-3932`, `:5305-5318`; `src/components/JungenOperationsPanel.tsx:350-384` — handlers and UI controls.
- `src/components/ImperiumWorld3DView.tsx:244-277`, `:464-475`, `:700-760`, `:9225`, `:9290-9307`, `:10261-10286` — world props, landmarks, dynamic actor slots, focus request, household actions.
- `src/components/CombatArena3D.tsx:578-580`, `:2340-2357`, `:2834`, `:2397`, `:6087` — finisher hold, slow-motion, camera push, its own overlay renderer.
- `src/components/MadchenStrikeCinematic3D.tsx:27-34`, `:323`; `src/components/Zersetzung3D.tsx:344`, `:361` — overlay renderers and fixed positioning.
- Test claims cross-checked by grep and read: `src/game/madchenBloodRites.test.ts:267`; `src/game/firstBloodAftermath.test.ts:110-141`; `src/game/combatEngine.test.ts:450`.
- `scripts/gamedev-wave.mjs:95-125`, `:238-309` — the report contract this file is written against; the gate was run after writing.

## Findings

### F1 — BLOCKER — The splicing rite is a seal with an heir-shaped placeholder proof

The doctrine's splicing is a eugenic procedure: choose a beast donor (wolf, lion, chimera, bear, hyena), select a living prisoner or slave, dose with mutagens, consume the subject and create a hybrid abomination (`doctrine/atlantis-jungen.md:125`, `:341-353`). None of that happens in code.

- `performJungenRite`'s splicing branch stores `beastId: proof.beastId || proof.targetId || heirId`, `subjectId: proof.subjectId || heirId`, `mutagenId: proof.mutagenId || 'jungen_rite'` (`src/game/jungenEngine.ts:331-337`). With no proof — the only real caller — donor, subject and mutagen all resolve to the Junge himself.
- The same function then only adds darkness and appends an operation record; it creates no hybrid, checks no beast, charges nothing (`src/game/jungenEngine.ts:339-362`). `src/App.tsx:3932` calls it with no proof at all.
- The panel offers exactly one button for the next rite and passes only the heir id and kind (`src/components/JungenOperationsPanel.tsx:371-384`). Grep finds no donor, subject, prisoner, slave or mutagen selector in the panel.
- The one existing splice engine is not this rite: it requires the office `eugenicist` or `imperator`, acts on living slaves only, has no beast donor, and raises one stat/tier (`src/game/eugenicsGeneticsEngine.ts:46-128`, office gate `:51`, slave check `:54-57`).

### F2 — BLOCKER — The male First Blood is enforced; 'twice her attack' is not

`doctrine/atlantis-maedchen.md:24` says the male opponent is 'raised to her own measure — twice her attack and a margin more'. The male part holds; the measure does not.

- Male: `madchenFirstBloodOpponent` returns the first male Unterkind, else the male `Unterkind Orphan` fallback (`src/game/madchenBloodRites.ts:63-71`); the bout only sets First Blood eligibility when the victim's gender is `male` (`src/game/strategyEngine.ts:4016-4021`); the lone Unterkind unit is `gender: bout.victim.gender ?? 'male'` (`src/game/combatEngine.ts:1148`); the test asserts a female Unterkind is not the First Blood opponent (`src/game/madchenBloodRites.test.ts:267`).
- Attack: `firstBloodHp = Math.max(52, Math.ceil(attack * 2.36))` scales only HP from her live attack (`src/game/combatEngine.ts:1068`); his `attack: 10` is fixed and `armor: 0` (`src/game/combatEngine.ts:1156-1157`). He is a sponge, never a threat at her own measure.
- The Second and Third Blood units use the same flat `attack: 10` (`src/game/combatEngine.ts:1103`), so rite behaviour does not vary with her power either.
- The comment at `src/game/combatEngine.ts:1054-1061` records the intent ('52 hp at 22 attack, then scale hp with her live attack'), which is exactly the HP-only change that left the attack behind.

### F3 — MAJOR — The Mädchen road to Elite is one discipline plus bloods, not four drills plus four bloods

- Doctrine/dossier: 'Bloods N/4 · Drills N/4' and Elite only on four drills and all four bloods (`doctrine/atlantis-maedchen.md:55-57`).
- Code: the graduation gate is enrolled, not graduated, ONE discipline at level 4 and all four blood rites; the legacy `trainingCycles` counter is 'deliberately ignored' (`src/game/madchenTraining.ts:104-112`). `graduateMadchenIfReady` uses exactly that gate (`src/game/madchenEngine.ts:189-193`).
- The Wave 103 discipline note says every discipline runs 0–4 and a girl graduates when ONE reaches 4 plus all four blood rites (`src/game/madchenTraining.ts:2-7`). `MADCHEN_TRAINING_CYCLES = 4` survives only as a legacy display constant (`src/game/madchenEngine.ts:20-22`).
- The selection standards themselves do match: `MADCHEN_POTENTIAL = 14` is might + agility + resilience (`src/game/madchenEngine.ts:16-44`), the 'fourteen marks of the body'; Jungen 'mind' is intellect + cunning ≥ 16 (`src/game/jungenEngine.ts:34`, `:101-116`), the 'sixteen marks of the mind' of `doctrine/atlantis-jungen.md:39-42`.

### F4 — MAJOR — The trait standard is a one-way, optional layer the schools never consult

- Eugenics is the only producer of Unterkind: `sentenceUnfitToOrphanage` brands unfit heirs `brand: 'Unterkind'`, keeps their sex, removes them from the dynasty and appends them to `campaign.unterkind` (`src/game/eugenicsEngine.ts:189-215`; comment at `:200-201`). Grep finds no other writer to `campaign.unterkind` besides this engine (`src/game/eugenicsEngine.ts:206`) and the arena removal/settlement paths (`src/game/strategyEngine.ts:3977`, `:4172`).
- The fit test reads only the policy and `heir.inheritedTraitIds` (`src/game/eugenicsEngine.ts:56-69`); `listUnfitHeirs` filters the whole dynasty with no enrolment exemption (`src/game/eugenicsEngine.ts:75-79`), so the standard can unmake a pupil already in a school.
- But the schools never read the standard: `hasMadchenPotential` looks only at gender and the three body stats (`src/game/madchenEngine.ts:36-45`); `hasJungenPotential` only at gender and intellect + cunning (`src/game/jungenEngine.ts:101-116`). Grep finds no `inheritedTraitIds` or eugenics-policy reference in either engine.
- Heredity runs on its own rail: `inheritedTraitIds` is set from `inheritedHeirTraits(...)` (`src/game/lifeSimEngine.ts:1280`), not from the school selection.
- A Mädchen can complete First Blood without any eugenics act: when the house has no male Unterkind the Ludi supplies `arena_unterkind_orphan`, and rite bouts fill the missing victims with synthetic orphans (`src/game/madchenBloodRites.ts:63-64`, `:122`). The eugenic frame is therefore lore, not a required mechanic, on the road to Elite.

### F5 — MEDIUM — Doctrine contradicts itself on splicing and seizure; the lead must pick a canon

- Splicing: the main doctrine says a beast's genes are spliced into a prisoner/slave to make a hybrid (`doctrine/atlantis-jungen.md:125`, `:341-359`); the manual says the Junge 'step[s] under the needle' and borrows Legion, Venator or Oracle himself (`doctrine/jungen-manual.md:40`).
- Seizure: the main doctrine says darkness above 85 breaks the nearest mind into an Asylum husk or death (`doctrine/atlantis-jungen.md:74-85`); the manual frames the same threshold as medics sitting him down so he rises with darkness banked (`doctrine/jungen-manual.md:50-52`).
- The code currently implements neither splicing outcome (`src/game/jungenEngine.ts:331-337`). Wave 2 cannot build the rite until the lead rules which canon is authoritative.

### F6 — MAJOR — The target pool is not the doctrine's pool

- The strike method table contains only `zersetzung` and `torture` (`src/game/jungeTargetOps.ts:84-97`); a landed strike can seal only those two rites (`src/game/jungeTargetOps.ts:553-563`).
- `JungeStrikeTargetKind` is citizen | beast | pet | heir | spouse | psychiatrist (`src/game/jungeTargetOps.ts:60-69`), built from autonomous agents, the household's pets/beasts, other heirs, the consort and the hired psychiatrist (`src/game/jungeTargetOps.ts:247-289`). There is no prisoner, slave or captured enemy.
- That removes the doctrine's splicing subject pool ('prisoner, slave or captured enemy', `doctrine/atlantis-jungen.md:347`) and the interrogation pool (`doctrine/atlantis-jungen.md:118-129`). The direct strike is also graduate-only (`src/game/jungeTargetOps.ts:466-470`), which matches the manual's Elite mission board (`doctrine/jungen-manual.md:72-80`).

### F7 — MAJOR — The missions are staged as full-window overlay scenes, not in the citadel the player walks

- `MadchenStrikeCinematic3D` is a `fixed inset-0 z-[70]` overlay (`src/components/MadchenStrikeCinematic3D.tsx:323`) with its own `THREE.WebGLRenderer` (`src/components/MadchenStrikeCinematic3D.tsx:27-34`); `Zersetzung3D` is the same (`src/components/Zersetzung3D.tsx:344`, `:361`); App mounts both as siblings (`src/App.tsx:5315-5318`). They replace the viewport rather than occur in it.
- The arena has the choreography to reuse, but also in its own overlay: `FINISHER_HOLD_MS = 1200` and `FINISHER_SLOWMO = 0.4` (`src/components/CombatArena3D.tsx:578-580`), the hold window (`src/components/CombatArena3D.tsx:2340-2357`), the slow-motion step (`src/components/CombatArena3D.tsx:2834`), and the overlay/renderer at `src/components/CombatArena3D.tsx:6087` and `:2397`.
- What the world already offers: `jumpToLandmark` (`src/components/ImperiumWorld3DView.tsx:9225`) and a one-shot focus request whose type is restricted to the `'gladiators'` landmark (`src/components/ImperiumWorld3DView.tsx:275`), consumed at `src/components/ImperiumWorld3DView.tsx:9296-9307` and driven from App (`src/App.tsx:1246`, `:2073`, `:4464-4465`). No entity-level focus handle, ref or `useImperativeHandle` exists in the view (grep).
- `onHouseholdAction` is declared on the view with verbs `strike_spouse`, `strike_heir`, `beat_slave`, `kill_pet`, `gift_spouse`, `tavern_spouse` (`src/components/ImperiumWorld3DView.tsx:260-263`), and the buttons render for the selected Spouse & Children entity or the Domus villa (`src/components/ImperiumWorld3DView.tsx:10261-10286`) — but grep across `src` finds no caller that passes the prop. It is a ready-made, unwired hook to launch an execution from the selected world actor.
- The world has the cast: dynamic actor slots include citizens, spouse, heirs, a hound/pet slot and slaves (`src/components/ImperiumWorld3DView.tsx:716-722`). A camera that jumps to a world actor, plays a short finisher (hold 1200 ms, slow-mo 0.4) and returns to the walk is therefore a routing job, not a new renderer.

### F8 — MEDIUM — The orphanage can be skipped: fabricated orphans carry the Mädchen ladder

- Rite setup fabricates missing victims as synthetic `Unterkind Orphan I/II/III` with alternating gender and an `Arena Beast` fallback (`src/game/madchenBloodRites.ts:92-136`, ids at `:85` and `:120-122`). They are not written to `campaign.unterkind`; only `sentenceUnfitToOrphanage` does that (`src/game/eugenicsEngine.ts:206`).
- Settlement removes slain victims from the persisted rolls by id (`src/game/strategyEngine.ts:3972-3980`), so fabricated victims vanish without a ledger row or a eugenics sentence behind them.
- Hence a player can complete the whole Mädchen ladder without the trait standard ever being used, and the eugenics orphanage is decoration on that path (compare `doctrine/atlantis-maedchen.md:24`).

### F9 — Verified as consistent with the doctrine

- First Blood is a one-time write, seals on any victory (spare, humiliate or no verdict), and only against a male Unterkind (`src/game/strategyEngine.ts:4016-4021`; `src/game/madchenOperations.ts:207-243`; `src/game/firstBloodAftermath.test.ts:110-141`; `src/game/combatEngine.test.ts:450`).
- No First Blood, no blood-rite progress: `recordMadchenBloodRiteBout` returns early unless `firstBloodCycle` is set (`src/game/madchenBloodRites.ts:287`), and the ladder reads the First Blood flag for its count (`src/game/madchenBloodRites.ts:201-211`).
- The quiet ladder is Elite-gated: `madchenOperationReadiness` refuses with 'She must ascend to Mädchen · Elite — four drills and all four bloods — before she works in the dark.' (`src/game/madchenOperations.ts:357-369`).
- Jungen intake is sex-divider by code: `hasJungenPotential` returns 'The Atlantis Jungen take sons only.' for non-male heirs (`src/game/jungenEngine.ts:101-108`), mirroring `hasMadchenPotential` for daughters (`src/game/madchenEngine.ts:36-39`).
- The Fourth Blood gate is a constant 90 in the rites table (`src/game/madchenBloodRites.ts:30`, `:60`), and the rampage carries its own module with `runMadchenRampage` / `stepMadchenRampage` (`src/game/madchenRampage.ts:149`, `:192`); its cycle-resolution timing was not re-read here (Unverified detail).

### F10 — Reuse map for a citadel-staged Wave 2

- World-first staging: add an entity-targeted one-shot focus request beside `arenaReturnFocusRequest` (`src/components/ImperiumWorld3DView.tsx:275`, `:9296-9307`) and wire the existing `onHouseholdAction` verbs (`src/components/ImperiumWorld3DView.tsx:260-263`, `:10261-10286`) to a shared stage player.
- Choreography: import the arena finisher tempo constants and camera push (`src/components/CombatArena3D.tsx:578-580`, `:2340-2357`) rather than the whole arena; keep the standalone overlay components for the deed queue only (`src/App.tsx:5315-5318`).
- Splice: the Officina Generis eugenics-theatre stage and the `experimentGenetics` engine already exist (`src/game/eugenicsGeneticsEngine.ts:46-128`) but target slaves under a different office; a Wave-2 hybrid creator should be a new pure function beside `performJungenRite`, not a second meaning bolted onto that engine.
- Art tokens for the splicing overlay are specified at `doctrine/atlantis-jungen.md:443-458` (cyan surgical ring `#3ee8d2`, 8–12 mutagen droplets, shadow-violet `#4a2c5e`/`#5c3a72`).

### Open questions the synthesis should answer

- Which splicing canon stands: the main doctrine's beast-into-prisoner hybrid (`doctrine/atlantis-jungen.md:341-359`) or the manual's self-splice (`doctrine/jungen-manual.md:40`)? The Wave-2 task assumes the main doctrine.
- Is the Wave 103 shift to one discipline at level 4 an intended rule change or drift from the 'four drills' text (`src/game/madchenTraining.ts:2-7`, `:104-112`)? The dossier line `doctrine/atlantis-maedchen.md:55-57` currently contradicts it.
- Should the trait standard be load-bearing for schools at all, or remain a separate eugenics screen (`src/game/eugenicsEngine.ts:56-79`)? Today a Mädchen's First Blood can come from the Ludi fallback (`src/game/madchenBloodRites.ts:63-64`).
- Should `onHouseholdAction` be wired as the world-stage entry point (`src/components/ImperiumWorld3DView.tsx:260-263`), or replaced by a wider entity-focus request beside `arenaReturnFocusRequest` (`src/components/ImperiumWorld3DView.tsx:275`)?

## Wave-2 task

### W2-EUGENICIST-117-01 — Make the Jungen splicing rite a real Officina Generis hybrid

Replace the heir-shaped placeholder proof in `performJungenRite`'s splicing branch (`src/game/jungenEngine.ts:331-337`) with an actual eugenic operation, following canon chosen by the lead after F5. Add a pure engine function that requires a living beast donor (wolf, lion, chimera, bear or hyena), a human subject drawn from an expanded target pool (prisoner, slave or captured enemy — see F6), and a mutagen dose paid in denarii; refuse the seal when any of the three is missing. On success the subject is consumed and a hybrid abomination is created with the subject's name and the beast's combat statistics. Give `JungenOperationsPanel` a donor/subject/mutagen picker and stop `src/App.tsx:3932` from sealing without proof. Acceptance: sealing without donor, subject and mutagen is impossible from any UI path; the fourth seal exists only on a resolved splice; a resolved splice produces the hybrid record; the three earlier rites keep their existing targets; existing Jungen tests stay green. Files: `src/game/jungenEngine.ts`, `src/game/jungeTargetOps.ts`, `src/components/JungenOperationsPanel.tsx`, `src/App.tsx`, plus the matching unit tests.

## Confidence

- **High** on every code fact above: line numbers were read in the working tree during this seat, and the grep-only claims (no entity focus ref, no `onHouseholdAction` caller, no eugenics-policy read in the school engines) are stated as greps.
- **Unverified by execution**: this seat wrote only a report, made no app/test run and did not open the app; the overlay/viewport claims are read from JSX class names and renderer construction, not from a browser session. The wave gate result quoted to the lead comes from `scripts/gamedev-wave.mjs --wave 117` run after this file landed.
- **Unverified by design**: the lead's canon choice between `doctrine/atlantis-jungen.md:341-359` and `doctrine/jungen-manual.md:40` (F5); art and audio acceptance of any future staging; other seats' findings were not read and not relied on.
- **Could raise confidence**: a read of `src/game/madchenOperations.test.ts` confirming the quiet-ladder reachability flagged in the brief, and a first-person look at whether the overlays hide the world canvas on the real page.
- Every claim cites the line read; no claim rests on the brief alone except where the brief is the cited line for the user's question.

Only file written is this report. No app/tests/git changes.

# 01 — Re-validation of Iteration 3 red-team findings RF-1..RF-7 on Iteration 4 HEAD

> **Task:** t1 · **Author:** red-team · **Attempt:** 63013d8b-1c95-481d-873e-e41f2debcf46 · **Date:** 2026-12-23 evening CET
> **Baseline:** `HEAD = ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b` (`ba28d8e feat: add asylum systems, madchen operations, and expand combat arena features`). The working tree is **dirty**: 41 modified paths plus untracked files belonging to other streams (`git status --short` at write time includes `src/game/strategyEngine.ts`, `src/game/combatEngine.ts`, `src/game/types.ts`, `src/components/PolityView.tsx`, `src/game/madchenOperations.ts`, `src/game/spectacleInterventions.ts`, docs/screenshots, and untracked `src/game/madchenBloodRites.ts`, `src/game/characterTraits.test.ts`). None of those changes was edited, reverted or committed by this task. Readings and probes are against the bytes in the working tree, which is what the next contracts will edit.
> **File snapshot (sha256 prefix, working tree):** `arenaTraining.ts 7c58beb2…` · `arenaFallen.ts 74950c9a…` · `arenaLedger.ts 3155aa77…` · `arenaHonour.ts 20a6d5ab…` · `arenaWounds.ts 7ddfebbf…` · `raceEngine.ts bf94d141…` (all byte-identical to the Iteration 3/early-Iteration-4 snapshot despite the week's commits); `arenaGear.ts dcf493a0…` (+82 lines, weapon/calling additions; caps unchanged) · `strategyEngine.ts f12fa5a1…` · `combatEngine.ts 3bce36d1…` · `saveSystem.ts 45eebfc3…` · `PolityView.tsx` (large redesign; arena roll-of-honour/training JSX moved, logic unchanged). Anchors below were re-read from the working tree, not copied from the Iteration 3 audit.
> **Method:** re-read the current source, then ran fresh `/tmp/rt4/*.ts` probes (the old `/tmp/rt/*.ts` scripts were cleaned up during the week). No product file, test or fixture was modified; no commit was made. `/tmp/rt4/lib.ts` holds the shared profile/fixture; probes are listed in §Reproduction scripts.

---

## 0. Bottom line

| ID | Status | Severity | Current anchors (working tree) | Minimal fix | Effort | UI needed |
| :--- | :--- | :---: | :--- | :--- | :---: | :---: |
| **RF-1** | **STILL PRESENT** | **P1** | `combatEngine.ts:3315-3338` (report; `isLudusFighterKey` gate 3327, `ally:bout_` guard 3330, `survived: unit.hp > 0` at 3335; returned 3393) · `strategyEngine.ts:3574-3740` (`applyArenaOutcomePost`; `recordArenaFallen` at 3724) · `strategyEngine.ts:3761` spectator branch; per-fighter removal only at `:3853-3890` (`pets.filter` 3867, `consumeSentient` 3876) · `strategyEngine.ts:3991-4012` (gladiator_games defeat) and `:4103-…` (victory) never remove a fallen report · `arenaLedger.ts:56-62` · `PolityView.tsx:6925` · `arenaTraining.ts:76-103, 106-127` · `arenaHonour.ts:310-313, 343-390` | Extract an idempotent `removeFallenHouseFighter(campaign, fighterKey, cause)` from the spectator branch; call it in `applyArenaOutcomePost` for every `outcome.arenaFighters` report with `survived === false` on non-spectator cards, before `applyArenaWounds` (3718); keep Wall snapshot/career order | **S–M** | No |
| **RF-2** | **STILL PRESENT** | **P1** | `arenaTraining.ts:22` (`ARENA_TRAINING_LIMIT = 64`) · `:123` (`trainedThisCycle`) · `:168-178` (only per-cycle refusal) · `:194-204` (evicts the oldest **cycle**, i.e. a same-cycle marker; `:201-203`) · `:56-67` (normalizer keeps first 64) · `saveSystem.ts:1143` | In `trainArenaFighter` never evict a marker whose cycle equals `campaign.cycle`: evict only `cycle < campaign.cycle` (prefer keys not on the living roster); if every entry is current-cycle, refuse `{ state: campaign, ok: false, message }`. Align `normalizeArenaTraining` (forward the campaign so orphan keys are dropped and current-cycle living markers are never truncated) | **S** (S–M with normalizer) | No |
| **RF-3** | **STILL PRESENT** | **P1** | `raceEngine.ts:1588-1591` (`target.alive = false`) · `:1709-1728` (`raceCareers` loop records everyone) · `:1753-1959` (Cursus Championship settlement; `placeOf` 1777-1782, dead rivals only replaced 1831-1851, round-3 crown 1857-1901) · `:1961-1965` (`hazardDeaths` + eulogies) · `:1994-2008` (returns spread of original `campaign`) · `:955-976` (`removeRacerEntity`, called only at `:1073`) · `:310-325` (`listRaceEntrants`, re-applies `raceCareerBoon` at `:586-606`) · `:708-743` (`nominateCursusChampion`), `:803-820` (`startRace` champion guard) | After `hazardDeaths` is computed, build `let settled = campaign` and call `removeRacerEntity(settled, e)` for each hazard death (already skips `rival:` at `:958`; parameterize the cause string), then spread `...settled` in the returned state. Keep `raceCareers` for the dead racer (it ran a race) | **S** | No |
| **RF-4** | **STILL PRESENT** | P2 | `arenaGear.ts:219-220, 228-244` · `arenaTraining.ts:22, 56-67` · `arenaHonour.ts:25, 106-134` · `arenaWounds.ts:38, 122-151` · wired `saveSystem.ts:1139-1144` · `normalizeCampaign` calls normalizers as `(cloned[key], cloned)` at `saveSystem.ts:1352` but the wrappers drop the second arg · write paths `arenaGear.ts:546-565`, `arenaTraining.ts:194-204`, `arenaHonour.ts:143-181`, `arenaWounds.ts:298-303` | Roster-aware pruning + raise caps (or make caps count only stale rows); same fix family as RF-2's normalizer half | M | No |
| **RF-5** | **STILL PRESENT** | P2 | `arenaFallen.ts:83-141` (`pruneFallenFighterState`, only caller `:183`) · `slaveEconomyEngine.ts:211-229` (`killSlave`), `:230-250` (`sellSlave`) · `arenaCallings.ts:983-1012` (beastmaster `:1005-1007`, slaver `:1008-1012`) · `raceEngine.ts:955-976, 1073, 1083` (roster exit via decapitation/familicide, no arena prune) · `arenaHonour.ts:249-268` · `PolityView.tsx:6821-6822, 6836, 6855, 6863` | Pure `pruneDepartedFighterState(campaign)` keyed on roster membership; call at sale/kill/consume/race-removal choke points (and defensively in `applyArenaOutcomePost`/cycle advance); mark a legend career fallen when its key is no longer owned | S–M | **Yes** (Roll of Honour display) |
| **RF-6** | **STILL PRESENT** | P2 | `arenaFallen.ts:22, 66-74, 179-182, 190-192` · `arenaHonour.ts:249-268` · `PolityView.tsx:6821-6822, 6836, 6855, 6863` | In the Roll of Honour treat a career as fallen when its key is on the Wall **or** no longer owned (`isLudusFighterKey` at `arenaGear.ts:323-342`, plus `health > 0` for slaves — see caveat in §RF-6); add an `arenaHonour.ts` predicate so it is testable without React | S | **Yes** (Roll of Honour display) |
| **RF-7** | **STILL PRESENT** | P2 | `arenaHonour.ts:106-134, 249-268, 310-313, 343-374, 376-390` · `arenaWounds.ts:122-151` · `arenaFallen.ts:32-63, 190-192` · `arenaGear.ts:272-287` (key mapping; shifted below) · `saveSystem.ts:1139-1144` · consumers `crowdMoodEngine.ts:139`, `spectacleGrade.ts:175`, `fighterProgression.ts:167` | Loader-time purge of `ally:bout_*` rows in `arenaCareers`/`arenaWounds`/`arenaFallen` (inside the normalizers or in `normalizeCampaign`), plus defensive `ally:bout_*` skips in `arenaLegendBoard`, `arenaFallenFervor`, `arenaBoonsForCombat` | S | No |

**No finding is fixed, partial or drifted.** All seven reproduce on `ba28d8e` + dirty tree. No commit between `b610914` and `ba28d8e` closed any of them (the arena reworks, mob/luck rolls, heirs, asylum/mädchen and civic systems did not touch these mechanisms). Only line anchors moved (PolityView redesign, strategyEngine/combatEngine growth, arenaGear additions) and the Cursus interaction was re-probed.

### Recommendation — accept 3 findings this iteration

1. **RF-3 (P1, S)** — smallest, pure-engine, deterministic unit test, no UI, no schema. The **Cursus Championship actively amplifies it**: today a eulogized house champion stays on the roster and successfully starts Round 2 (probe below), and the designed `nominateCursusChampion` successor path is blocked with "can still run". Fixing RF-3 is what makes the Championship's existing successor flow reachable. **Accept.**
2. **RF-1 (P1, S–M)** — closes the Wall/roster disagreement for regular Gladiator Games cards; one idempotent helper reused from the spectator branch in `strategyEngine.ts`; focused test; no UI/schema. A dead-in-arena fighter is still fieldable in the Training Yard, the Ludi Cursus and future cards. **Accept.**
3. **RF-2 (P1, S)** — the per-cycle lock re-opens at ≥65 trainable fighters and the eviction cycles forever (probe: 10/10 extra paid sessions in the same cycle, rotating through `slave_0..slave_9`). The guard change is a handful of lines; include the normalizer half (or pair with RF-4) so reload does not re-open the lock on a 65+ marker map. **Accept.**

**Defer:** RF-4 (M; general caps policy — best done with RF-2's normalizer or as the first next-iteration item), RF-5 (needs the roster-wide purge helper and a UI predicate; becomes more visible once RF-3 turns race deaths into real roster exits), RF-6 (UI display predicate; its sensible form depends on RF-1/RF-5 removal semantics) and RF-7 (legacy-save hygiene). If capacity allows a fourth cheap item, **RF-7** is the smallest, independent P2 (S, no UI).

---

## RF-1 · P1 · STILL PRESENT — a retinue fall in a regular Gladiator Games card is carved on the Wall but never leaves the roster

**Current anchors**

- `src/game/combatEngine.ts:3315-3338` — `buildCombatOutcome` builds `arenaFighters` for every player-side roster-backed unit (`isLudusFighterKey` gate `:3327`, `ally:bout_*` guard `:3330`); **`survived: unit.hp > 0` at `:3335`**; returned at `:3393`.
- `src/game/strategyEngine.ts:3574-3740` — `applyArenaOutcomePost`: `applyArenaWounds` (`:3718`), `recordArenaCareers` (`:3720`), `recordArenaRivals` (`:3722`), **`recordArenaFallen` (`:3724`)**. No removal from `pets`/`dynasty`/`slaves` here.
- `src/game/strategyEngine.ts:3761` — `if (outcome.spectator)`; the only per-fighter roster removal is the own roster-fighter branch at `:3853-3890` (`pets.filter` + `activePetId` at `:3867-3869`, `recordRemains` `:3872`, `consumeSentient` `:3876-3883`, `spouseState: null` `:3885`). The regular `gladiator_games` defeat branch (`:3991-4012`) and victory branch (`:4103-…`) return `{ ...campaign, … }` without removing any fallen report.
- `src/game/arenaFallen.ts:151-187` — `recordArenaFallen` carves the name and calls `pruneFallenFighterState` (`:183-186`), removing loadout/training/wounds only.
- `src/game/arenaLedger.ts:56-62` — `arenaLedger` iterates `arenaTrainingOptions` and skips `fallenKeys`; the fighter vanishes from the Roll-Call, *Currently fitted* and *Wounds & the Medicus*, while remaining in the roster that `arenaTrainingOptions` (`arenaTraining.ts:76-103, 106-127`) and `listRaceEntrants` (`raceEngine.ts:310-325`) read.
- `src/components/PolityView.tsx:6925` — Training Yard: `const trainees = arenaTrainingOptions(campaign);` (does not read the ledger/wall).
- `src/game/arenaTraining.ts:123, 168` — the marker was just pruned, so `trainedThisCycle` is false and the paid session is accepted.
- `src/game/arenaHonour.ts:310-313` (`arenaEpithetBoonForKey`) and `:343-374, 376-390` (`arenaBoonsForCombat` / `arenaBoonSummaryForCombat`) — no fallen/roster check; consumed at `crowdMoodEngine.ts:139`, `spectacleGrade.ts:175`, `fighterProgression.ts:167`.

**Reproduction (HEAD+dirty, `/tmp/rt4/rf1.ts`)** — initial campaign with active pet `beast_molossian_hound`, 5W/6B career (→ *the Crowd's Own*), `gladius` fitted, training marker, `cycle: 4`; `createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, { spectator: false })`; set the pet unit's `hp = 0`, enemies to 0, `phase: 'victory'`, `buildCombatOutcome`, `applyCombatOutcome`:

```
activePetId beast_molossian_hound
player units in regular gladiator_games: [ 'hero hp=145', 'companion hp=80', 'pet_beast_molossian_hound hp=46' ]
arenaFighters: [{"fighterKey":"beast:beast_molossian_hound","unitId":"pet_beast_molossian_hound","name":"Brutus (Molossian War Hound)","survived":false}]
victory true | on Wall? true [{"fighterKey":"beast:beast_molossian_hound","name":"Brutus (Molossian War Hound)","byname":"the Crowd's Own","wins":5,"bouts":7,"bestStreak":2,"fellCycle":4}]
still in campaign.pets? true | activePetId still beast_molossian_hound
loadout present? false | training marker? false
in arenaLedger roll-call? false
in Training Yard (arenaTrainingOptions)? true
Training Yard accepts paid session for walled fighter? true | Brutus (Molossian War Hound) trains with the Ludus: +40 XP, now Level 1. | dinarii 5372 -> 5342
career after settle: {"fighterKey":"beast:beast_molossian_hound","name":"Brutus (Molossian War Hound)","bouts":7,"wins":5,"currentStreak":0,"bestStreak":2,"lastBoutCycle":4}
byname boon still applied: { attack: 0, maxHp: 0, spectacle: 3, fervor: 6, bloodlust: 0 }
```

**Impact** — A fighter the game has declared fallen (Wall entry, gear stripped, absent from the Roll-Call) stays in the roster and the active battle slot: it fights the next card, keeps earning `arenaCareers` bouts and combat XP, is offered a paid Training Yard session with its marker freshly pruned, is still fieldable in the Ludi Cursus (`listRaceEntrants` reads the roster), and its byname boon still enters the crowd/spectacle/purse grading. The Wall's `fallen` claim and the roster disagree.

**Minimal correct fix** — Extract the spectator removal into one idempotent helper in `src/game/strategyEngine.ts` (e.g. `removeFallenHouseFighter(campaign, fighterKey, cause = 'slain on the sand')`):
`beast:<id>`/`hybrid:<id>` → if a matching pet exists, `pets.filter` + clear `activePetId` if it matches + `recordRemains`; `slave:<id>` → if present, `consumeSentient(..., 'slave', cause)` (already clears `activeSlaveId`); `child:<id>` → if heir present, `consumeSentient(..., 'heir', cause)`; `spouse:<id>` → if `spouseAgentId` matches, `{ ...consumeSentient(..., 'spouse', cause), spouseState: null }` (as at `:3885`). The presence check is essential: `consumeSentient` with a cause calls `recordRemains` unconditionally (`beastLabEngine.ts:136-150`), so a rerun on an already-removed fighter must be a no-op, not a duplicate corpse.
Call it from `applyArenaOutcomePost` (before `applyArenaWounds`, around `:3716`) for every `outcome.arenaFighters` report with `survived === false` when `outcome.spectator !== true` (the spectator branch already removed its fighter; calling there is harmless only because of the presence check). Alternative only if regular-card retinue death is *not* intended: stop reporting `survived:false` for non-spectator cards — but `doctrine/arena-breeding-gambling.md` (Wall of Names: "when a house fighter falls, it leaves the roster") makes removal the intended semantics. Do not change `arenaHonour` boons or the UI for this fix.

**Covering test** — new `src/game/arenaRetinueDeath.test.ts` (or extend `arenaFallen.test.ts`): build the regular `gladiator_games` encounter, set `pet_<id>.hp = 0`, resolve a victory; assert Wall contains `beast:<id>`, `campaign.pets` excludes it, `activePetId === null`, `arenaTrainingOptions(campaign)` excludes it, `trainArenaFighter(campaign, key).ok === false`, and `arenaBoonSummaryForCombat` no longer contains its boon. Repeat for a fallen `slave_<id>` (assert `slaves` excludes it and `activeSlaveId` cleared). Controls: living pet untouched; spectator-branch removal unchanged and no duplicate `remains`; a second `applyCombatOutcome`/helper run is idempotent.

**Effort / UI** — S–M (≈25–40 LOC + test); **no UI change**.

**Cursus interaction** — The walled-but-rostered beast/slave is still offered by `listRaceEntrants(campaign)` for the Ludi Cursus, and the Cursus Championship can nominate/field a fighter that fell in the arena. The Cursus does not touch `arenaFallen`/`arenaCareers`.

---

## RF-2 · P1 · STILL PRESENT — Training Yard 64-key eviction evicts a same-cycle marker, re-opening the per-cycle lock

**Current anchors**

- `src/game/arenaTraining.ts:22` — `ARENA_TRAINING_LIMIT = 64`.
- `:123` — `trainedThisCycle: last[fighterKey] === campaign.cycle`.
- `:168-178` — the only per-cycle refusal (reads the current map only).
- `:194-204` — at the cap with a new key, evicts `Object.entries(training).sort((a, b) => a[1] - b[1])[0]` (`:201`) — the oldest **cycle**, which with ≥65 trainable fighters is a marker written this very cycle (`:195-203`); then `training[fighterKey] = campaign.cycle` (`:204`).
- `:56-67` — `normalizeArenaTraining` keeps only the first 64 valid entries (wired `saveSystem.ts:1143`), so an evicted marker stays absent after reload.

**Reproduction (HEAD+dirty, `/tmp/rt4/rf2.ts`)** — 65 living slaves + active tamed pet = **66 trainable**, `cycle: 3`, `dinarii 1 000 000`, `combatXp: 0`; train every option once, then probe the eviction:

```
trainable roster 66 cap 64
after training all once: sessions 66 training keys 64 dinarii 998020
first fighter evicted? true trainedThisCycle for first now = false
second paid session for first ok? true | Brutus (Molossian War Hound) trains with the Ludus: +40 XP, now Level 1. | dinarii left 997990
round-robin extra paid sessions accepted: 10 | fighters retrained: {"slave:slave_0":1,"slave:slave_1":1,...,"slave:slave_9":1} | training keys still 64 | dinarii 997690
normalize keeps 64
```

The first fighter can be paid-trained again immediately (its marker was evicted); each paid session evicts another same-cycle marker, so the evicted fighter becomes the next trainable one — the loop recycles forever, bounded only by the purse (66 initial sessions, then one more per paid session: 10/10 extra sessions accepted in the same cycle, rotating through `slave_0…slave_9`). Each session costs `arenaTrainingCost` = `30 + 10 × (level − 1)` DA (`:39-43`) for `+40 XP` (`:19`). The documented invariant (`doctrine/arena-breeding-gambling.md` §The Training Yard — "One session per fighter per cycle") is false at this roster size.

**Minimal correct fix** — In `trainArenaFighter` (`arenaTraining.ts:194-204`): never delete a marker whose value equals `campaign.cycle`. Evict only entries with `cycle < campaign.cycle`, oldest first; if every entry is current-cycle, refuse the session (`{ state: campaign, ok: false, message: '<name> has already trained this cycle.' }`) instead of evicting. Align the normalizer with the write path: `normalizeArenaTraining` currently cannot see the roster or cycle; the smallest coherent change is to let it accept the raw campaign (the registry already calls every normalizer as `(cloned[key], cloned)` at `saveSystem.ts:1352`; change the `:1143` wrapper to forward the second argument) and drop markers whose key is not on the living roster, then keep all remaining markers (raise the training cap to cover the roster, or remove the arbitrary truncation for roster-backed keys). Without this half, a 65+ marker map loses markers on reload and the dropped fighters become trainable once more.

**Covering test** — `arenaTraining.test.ts`: (a) 66 trainable fighters, train all once, then `trainArenaFighter(campaign, firstKey)` returns `ok:false` with the same campaign reference; earlier-cycle markers are still evicted first; (b) 66 current-cycle markers round-trip through `normalizeArenaTraining`/`normalizeCampaign` without loss; (c) a normal single-fighter campaign still trains once per cycle; (d) markers for departed keys are pruned and do not count against the cap.

**Effort / UI** — S (4–10 LOC in the guard + tests); S–M including the normalizer alignment; **no UI change**.

**Cursus interaction** — None: the Ludi Cursus does not read `arenaTraining`/`arenaTrainingOptions`, and race XP uses `raceCareers`, not `fighterProgression`.

---

## RF-3 · P1 · STILL PRESENT — Ludi Cursus hazard deaths are cosmetic; the Cursus Championship amplifies it

**Current anchors** (`src/game/raceEngine.ts`, byte-identical to the earlier snapshot)

- `:1588-1591` — in `resolveRace`, a hazard reaching `killsAt` sets `target.alive = false` on the race entrant and pushes it onto `casualtyOrder`.
- `:1709-1728` — `nextRaceCareers` records a row for every non-rival entrant, including the dead. `:1961-1965` — `hazardDeaths = entrants.filter(e => e.alive === false && !existingEulogies.some(...))`; eulogies appended. `:1994-2008` — the returned state spreads the original `campaign`; **nothing removes the dead racer from the roster**.
- `:955-976` — `removeRacerEntity(campaign, entrant)` (beast: `pets.filter` + clear `activePetId` + `recordRemains`; child/spouse/slave: `consumeSentient`; `rival:` no-op at `:958`) exists but is called only from `interveneInRace`'s `decapitate` (`:1068-1075`). `familicide` consumes heirs at `:1081-1085`.
- `:310-325` — `listRaceEntrants` still offers roster racers and re-applies `raceCareerBoon` (`:586-606`: Course Regular, Laurel Chaser, Unbroken, Course Tyrant).
- **Cursus Championship settlement** (Wave 40): `:1753-1764` recognises a championship round from `race.cursus`; `:1797-1804` writes `finishes[round-1]` for every entrant (dead entrant gets place 0 via `placeOf` `:1777-1782`); `:1831-1851` replaces **only dead active rivals** from the reserve queue, never the dead house champion; `:1857-1901` on round 3 ranks all standings, crowns `top`, and if the top is the house (`houseChampion`) increments `houseTitles` and writes `cursusTitles` onto `careersFinal[top.key]`. `nominateCursusChampion` (`:708-743`) exists to hand the colours to a successor "when the house champion can no longer run", and `startRace` refuses when the champion cannot run (`:803-820`). Neither fires today because the dead racer is still on the roster (probe: nomination refused with "can still run").

**Reproduction (HEAD+dirty, `/tmp/rt4/rf3.ts`)** — slow slave `slave_slow` (all stats 1 → entrant speed 24), `startRace(campaign, 'slave:slave_slow', 10, true)` (hellhound, `killsAt:3`), `resolveRace`:

```
entrant speed 24
started ok true hazards [ 'hellhound' ]
resolved ok true | dead house entrants: [ 'slave:slave_slow (alive=false)', 'beast:beast_molossian_hound (alive=false)', 'rival:1 (alive=false)' ]
race.eulogies: [ 'Slow Dren, who always saved the last fig for a friend.',
                 'Brutus (Molossian War Hound), who wrote poetry no one read.',
                 "Freedman Runner 2, who repaired the neighbours' roof without being asked." ]
slave still in campaign.slaves? true | pet still in campaign.pets? true | activePetId beast_molossian_hound
listRaceEntrants still offers slave_slow? true | offers pet? true
raceCareers still has entry? {"key":"slave:slave_slow","name":"Slow Dren","kind":"slave","races":1,"wins":0,"currentStreak":0,"bestStreak":0,"lastRaceCycle":3,"cursusTitles":0} | boon {"speed":0,"stamina":0,"comedy":0,"label":""}
remains recorded for dead? []
eulogized slave can start another race? true | Race started with Slow Dren.
```

Cursus Championship path (same script):

```
RF-3 championship proclaim ok true | ... "Slow Champion carries the house colours. Round 1 of 3 — The Trial."
RF-3 champ round1 start ok true hazards [ 'hellhound' ]
RF-3 after hazard round: player entrant alive false | slave still in roster true | listRaceEntrants offers it true | eulogy "Slow Champion, who kept a pet finch and a clean ledger."
RF-3 championship phase active round 2 | champion still Slow Champion | standings {"key":"slave:slave_slow","name":"Slow Champion","house":true,"finishes":[0,0,0]}
RF-3 can the eulogized champion start round 2 ? true | Race started with Slow Champion. Cursus Championship Round 2 of 3: The Ordeal.
RF-3 nominate successor while dead champion still "can run"? false | Slow Champion can still run. The house does not change horses mid-Cursus.
```

The newest headline feature lets a eulogized champion keep carrying the house colours into the next round; the designed successor hand-off never becomes available. Second-order Cursus concern to decide with the fix: a dead house champion's row keeps earlier-round points in `standings` (only rival rows are replaced at `:1831-1851`), and `nominateCursusChampion` (`:723-737`) adds/replaces the successor's row without removing the dead champion's row — so in round 3 `rankCursusStandings` could crown the dead ex-champion from banked points (`:1857-1901`). That is a follow-up Cursus-rule question (forfeit vs. vacate vs. transfer), not required to close RF-3's roster defect, but it should be noted in the RF-3 contract.

**Minimal correct fix** — In `resolveRace` (`src/game/raceEngine.ts`), after `hazardDeaths` is computed at `:1962-1964`, start from a working state `let settled: CampaignState = campaign;` and for each `hazardDead` of `hazardDeaths` call `removeRacerEntity(settled, hazardDead)` (already skips `rival:` at `:958`; consider a `cause = 'killed by a hazard at the Ludi Cursus'` parameter instead of the hard-coded "decapitated at the Ludi Cursus" wording at `:969`), then spread `...settled` in the returned state at `:1994-2008`. Existing eulogized racers (decapitate/familicide) are excluded from `hazardDeaths` by the eulogy-name test, so no double removal/duplicate `remains`. Keep `nextRaceCareers` built from `entrants` before removal — the fatal race still counts as a race, as the audit specifies. Do not touch `HAZARD_DEFS` or the simulation loop.

**Covering test** — extend `src/game/raceEngine.test.ts` (and a Cursus case in `cursusChampionship.test.ts`/`cursusRedTeam.test.ts`): (a) slow slave + `unleashHellhound = true`, `resolveRace` → entrant `alive:false`, `state.slaves` excludes it, `listRaceEntrants(state)` excludes it, `activeSlaveId` cleared, eulogy present; pet equivalent clears `pets`/`activePetId` and adds `remains`; (b) rival hazard death leaves the campaign roster untouched and adds no `remains`; (c) decapitated racer still removed once, no duplicate `remains`; (d) `raceCareers` row for the dead racer still written once; (e) Cursus: after a hazard round kills the house champion, `listRaceEntrants` no longer offers it, `startRace` refuses and `nominateCursusChampion` accepts a living successor.

**Effort / UI** — S (≈10–15 LOC + tests); **no UI change**.

**Cursus interaction** — Worsens the defect as shown above; a minimal RF-3 fix also unlocks the already-built successor flow. The banked-points/dead-champion crowning question should be raised as a noted follow-up in the RF-3 contract (not silently expanded into scope).

---

## RF-4 · P2 · STILL PRESENT — the 64-entry arena normalizer caps sit below what write paths produce; reload evicts valid state

**Current anchors**

- `src/game/arenaGear.ts:219-220` (`ARENA_LOADOUT_KINDS`, `const ARENA_LOADOUT_LIMIT = 64`), `:228-244` (`normalizeArenaWeaponLoadouts` keeps the first 64 valid entries, `:232`).
- `src/game/arenaTraining.ts:22, 56-67`.
- `src/game/arenaHonour.ts:25, 106-134` (`ARENA_CAREER_LIMIT = 64`).
- `src/game/arenaWounds.ts:38, 122-151` (`ARENA_WOUND_LIMIT = 64`; active max 2 per fighter at `:36`).
- Wiring: `src/game/saveSystem.ts:1139-1144` — each normalizer is called with only `value` (`(value) => normalizeArenaWeaponLoadouts(value)` etc.), so none can see the campaign/roster; `normalizeCampaign` (`:1346-1356`) calls every field normalizer as `(cloned[key], cloned)` at `:1352`, but the wrappers discard the second argument.
- Write paths not capped to match: `equipArenaWeapon` (`arenaGear.ts:546-565`) appends any key; `trainArenaFighter` handles only its own eviction (`arenaTraining.ts:194-204`, RF-2); `recordArenaCareers` (`arenaHonour.ts:143-181`) is unbounded; `applyArenaWounds` (`arenaWounds.ts:298-303`) appends fresh wounds up to 2 per surviving fighter per cycle. Slave count is uncapped, so a living roster can exceed 64; orphan rows (RF-5/RF-7) also count against the caps.

**Reproduction (HEAD+dirty, `/tmp/rt4/rf4567.ts`)** — 65 living slaves each with a fitted `gladius`, cycle-4 training marker, 3W/2B career and active `rib_wrap` wound; round-trip `normalizeCampaign`:

```
RF-4 normalizeCampaign round-trip: loadouts 64 /65 hasLast false | training 64 /65 hasLast false | careers 64 /65 hasLast false | wounds 64 /65 hasLast false
RF-4 orphan pressure: 64 stale + 1 living -> loadouts kept 64 living kept? false
RF-4 direct normalizers: loadouts 65 -> 64 | training 65 -> 64 | careers 65 -> 64 | wounds 65 -> 64 | wounds 66 -> 64
```

The 65th living fighter's weapon fitting, training marker, career and wound silently vanish on the next save/load; 64 stale keys for departed fighters evict a living fighter's fitting entirely.

**Minimal correct fix** — Make the caps match production and drop dead weight at load. Since `normalizeCampaign` already invokes normalizers with `(value, campaign)`, forward the campaign through the `saveSystem.ts:1139-1144` wrappers and teach the four normalizers to prune keys that are not owned by the living roster (`pets` incl. inactive owned beasts, current spouse/heirs, living slaves) before applying the cap; raise the limits to cover the maximum sensible roster (e.g. 256) or make the cap count only stale rows. Keep `ARENA_FALLEN_LIMIT = 24` (display cap by design, RF-6).

**Covering test** — extend `arenaGear.test.ts`, `arenaTraining.test.ts`, `arenaHonour.test.ts`, `arenaWounds.test.ts`, `saveSystem.test.ts`: 66 living slaves each with weapon/training/career/2 wounds survive `normalizeCampaign` intact (no last-entry loss); selling one slave and re-normalizing removes its four rows and leaves the other 65 untouched; corrupt leading entries still do not evict valid entries behind them; 64 stale keys do not evict a living fighter's fitting.

**Effort / UI** — M (normalizer + wiring + tests); **no UI change**.

**Cursus interaction** — None: championship standings/honours and `raceCareers` are separate fields not governed by these four caps. (Separate cap family, not re-reported here: `arenaRivals` M3 from the audit; new Championship fields have their own normalizer in `cursusChampionship.ts`.)

---

## RF-5 · P2 · STILL PRESENT — release-on-fall covers only arena falls; sales/kills/race removals leave stale loadout, wounds and marker, and a live Roll-of-Honour boon

**Current anchors**

- `src/game/arenaFallen.ts:83-141` — `pruneFallenFighterState`; its only caller is `recordArenaFallen` at `:183-186` (repo-wide grep: no other call outside tests/doc registry).
- Roster exits that do not call it: `killSlave` (`src/game/slaveEconomyEngine.ts:211-229`), `sellSlave` (`:230-250`), Beastmaster/Slaver sales in `performArenaCallingTrade` (`src/game/arenaCallings.ts:983-1012`; beastmaster `:1005-1007`, slaver `:1008-1012`), generic `consumeSentient` removals (`src/game/beastLabEngine.ts:136-212`), and **race removals** `removeRacerEntity` (`raceEngine.ts:955-976`, called from `interveneInRace` decapitate at `:1073`, with familicide consuming heirs at `:1083`).
- `src/game/arenaHonour.ts:249-268` — `arenaLegendBoard` includes every career with `bouts > 0`.
- `src/components/PolityView.tsx:6821-6822, 6836, 6855, 6863` — `fallen = fallenKeys.has(career.fighterKey)` (`:6836`); otherwise the chip renders the recomputed title and `arena-boon-<key>` with `arenaEpithetBoonForKey` (`:6863`).

**Reproduction (HEAD+dirty, `/tmp/rt4/rf4567.ts`)** — slave `slave_champ` with 5W/6B career, `shock_collar` fitted, `rib_wrap` wound, cycle-5 training marker:

```
RF-5 sellSlave ok true | Sold Slave 0 for 76 DA.
RF-5 sellSlave: still loadout=true training=true wounds=1 onWall=false legendEntry={"title":"the Crowd's Own","boon":{"attack":0,"maxHp":0,"spectacle":3,"fervor":6,"bloodlust":0}} roster=false
RF-5 killSlave: still loadout=true training=true wounds=1 onWall=false legendEntry={"title":"the Crowd's Own","boon":{"attack":0,"maxHp":0,"spectacle":3,"fervor":6,"bloodlust":0}} roster=false
RF-5 slaver trade ok true | The Slaver auctioned Slave 0 under the guild hammer for 76 DA.
RF-5 slaverTrade: still loadout=true training=true wounds=1 onWall=false legendEntry={"title":"the Crowd's Own","boon":{"attack":0,"maxHp":0,"spectacle":3,"fervor":6,"bloodlust":0}} roster=false
```

**Minimal correct fix** — Make release a function of roster membership: add a pure helper in `arenaFallen.ts` (reusing `pruneFallenFighterState`) that collects keys in `arenaWeaponLoadouts` / `arenaTraining` / `arenaWounds` not owned by the living roster and prunes them (careers and Wall stay). Call it at the exit choke points (`sellSlave`, `killSlave`, the Slaver/Beastmaster branches of `performArenaCallingTrade`, `removeRacerEntity`, and after `consumeSentient`-driven removals; defensively at the end of `applyArenaOutcomePost` and in `advanceGlobalCycle`). Independently, the Roll of Honour should treat a career whose key is not owned as fallen for display (no `arena-boon-<key>`); `arenaFallenKeySet` stays the Wall's own list.

**Covering test** — unit tests in `arenaFallen.test.ts` / slave-economy suite: slave with fitted weapon, wound, training marker and career, then (a) `sellSlave`, (b) `killSlave`, (c) Slaver trade: sold/dead key absent from `arenaWeaponLoadouts`, `arenaTraining`, `arenaWounds`; career and Wall stay; another living fighter's rows untouched; departed legend entry is marked fallen (no live boon); key stays out of `arenaLedger`. If the Cursus path is wired too: `interveneInRace('decapitate')` on a geared slave clears its arena state.

**Effort / UI** — S–M; **needs a UI change** (Roll of Honour fallen predicate in `PolityView.tsx`, ideally via a new pure predicate beside `arenaLegendBoard`).

**Cursus interaction** — The Cursus championship fields the house champion every round, and `interveneInRace('decapitate')` already removes that champion from the roster without pruning its arena rows; once RF-3 removes hazard deaths from the roster, hazard-dead racers become another exit that leaves stale arena rows unless the helper is also invoked from `removeRacerEntity`. If RF-3 is accepted without RF-5, note that a hazard-killed racer's arena loadout/wound/training marker remains as an orphan row feeding RF-4's cap pressure.

---

## RF-6 · P2 · STILL PRESENT — the Wall's 24-name cap is the only "fallen" signal; rolled-off dead fighters re-advertise a live boon

**Current anchors**

- `src/game/arenaFallen.ts:22` (`ARENA_FALLEN_LIMIT = 24`), `:66-74` (`arenaFallenKeySet`), `:179-182` (`[...fresh, ...existing].slice(0, ARENA_FALLEN_LIMIT)`), `:190-192` (`arenaFallenFervor`, cap `ARENA_FALLEN_FERVOR_CAP = 5` at `:23`).
- `src/game/arenaHonour.ts:249-268` — `arenaLegendBoard` includes all careers with `bouts > 0` (they outlive the 24-row wall).
- `src/components/PolityView.tsx:6821-6822` (`arenaLegendBoard`, `arenaFallenKeySet`), `:6836` (`const fallen = fallenKeys.has(career.fighterKey);`), `:6855` (`arena-career-fallen-<key>`), `:6863` (`arena-boon-<key>` rendered when not fallen).
- `doctrine/arena-breeding-gambling.md` §Roll of Honour: a fallen career prints the Wall snapshot byname and renders no `arena-boon` — true only while the name is inside the 24-name window.

**Reproduction (HEAD+dirty, `/tmp/rt4/rf4567.ts`)** — careers for `slave:s0…s25`; `s0` "Old Champion" (6B/5W, best streak 3) falls first, then 24 newer falls fill the wall (`s1…s24`); `s0` is not on the living roster/ledger:

```
RF-6 wall len 24 s0 onWall false s0 living false UI fallen flag (current predicate) false board title the Crowd's Own boon UI would render {"attack":0,"maxHp":0,"spectacle":3,"fervor":6,"bloodlust":0}
```

After 24 later deaths the dead champion's chip flips from `† … · fallen` (no boon) back to a living-looking chip advertising *the Crowd's Own · +3 spectacle, +6 fervor* (or *the Blooded · +1 attack*, etc.). This is a display/drift defect; the boon engines only apply boons to units on a card, so a removed fighter gets no live stat buff.

**Minimal correct fix** — Do not use the capped Wall as the liveness oracle. In `PolityView.tsx` Roll of Honour (`:6836`) compute `fallen = fallenKeys.has(key) || !owned(campaign, key)`; expose a pure, testable predicate next to `arenaLegendBoard` in `arenaHonour.ts` (e.g. `arenaCareerIsFallen(campaign, fighterKey)`). **Caveat on the Iteration 3 proposed oracle:** `arenaLedger(campaign)` is *not* a safe ownership oracle on its own — it iterates `arenaTrainingOptions`, which lists only the **active** tamed beast (`arenaTraining.ts:78-82`), so an owned but benched beast with an arena career (from when it was active) would be misclassified as fallen. Use roster ownership (`isLudusFighterKey(campaign, key)` at `arenaGear.ts:323-342`, plus a `health > 0` check for slaves if dead-slaves-in-roster are possible), or extend the living set with all owned pets. Keep `arenaFallenKeySet` as the Wall list; no new save field.

**Covering test** — `arenaHonour.test.ts` (plus a UI test if the project's component harness is used): after 25 falls, a career whose key rolled off the Wall is reported fallen by the new predicate and renders `arena-career-fallen-<key>`/no `arena-boon-<key>`; a living career (and a benched owned beast with a career) is not fallen and still shows its boon; a walled career still shows the snapshot byname; `docParityRegistry` tests and LA-42 remain green.

**Effort / UI** — S (≈6 LOC + test); **needs a UI change** (Roll of Honour predicate).

**Cursus interaction** — None: racing careers live in `raceCareers` (Hall of the Course), not `arenaCareers`; race hazard deaths do not write `arenaFallen`.

---

## RF-7 · P2 · STILL PRESENT — the Clean Sand filter is source-only; legacy `ally:bout_*` careers, wounds and wall names survive normalization and still lend boons/fervor

**Current anchors**

- Wave 39 closed the write sources only: `isLudusFighterKey` gate in `buildCombatOutcome` (`combatEngine.ts:3327-3330`) plus defensive guards in `recordArenaCareers` (`arenaHonour.ts:153-154`), `recordArenaFallen` (`arenaFallen.ts:162-163`) and `planArenaWounds` (`arenaWounds.ts:247-248`).
- No cleanup for rows written by Waves 33–38: `normalizeArenaCareers` (`arenaHonour.ts:106-134`), `normalizeArenaWounds` (`arenaWounds.ts:122-151`), `normalizeArenaFallen` (`arenaFallen.ts:32-63`) accept any non-empty key; wired at `saveSystem.ts:1140-1141, 1144`.
- Leaking readers: `arenaLegendBoard` (`arenaHonour.ts:249-268`) filters only `bouts > 0`; `arenaFallenFervor` (`arenaFallen.ts:190-192`) counts every wall entry; `arenaBoonsForCombat` / `arenaBoonSummaryForCombat` (`arenaHonour.ts:343-374, 376-390`) map `ally_bout_<id>` via `arenaFighterKeyForUnit` (`arenaGear.ts` key mapping, around `:272-300` after the file's +82 lines) to `ally:<id>` and read the old career's title/boon. Consumers: `crowdMoodEngine.ts:139`, `spectacleGrade.ts:175`, `fighterProgression.ts:167`.

**Reproduction (HEAD+dirty, `/tmp/rt4/rf4567.ts`)** — campaign with `arenaCareers['ally:bout_w29'] = {bouts 8, wins 5, bestStreak 3}`, matching `arenaWounds` row and `arenaFallen` entry, then `normalizeCampaign`:

```
RF-7 after normalizeCampaign: career kept true | wound kept 1 | wall kept 1 | legend board lists true | wall fervor 1 | boon summary on card {"attack":0,"maxHp":0,"spectacle":3,"fervor":6,"bloodlust":0} | opening crowd fervor with legacy 32 vs clean 25
```

So old saves keep ridicule victims in the Roll of Honour, on the Wall (each +1 opening fervor up to the +5 cap), and their career boons re-enter `createCrowd`/`gradeBout` whenever a card fields the same `ally_bout_<id>` (opening crowd fervor 32 with the legacy rows vs 25 clean). Wave 39's doc sentence that these victims "never enter careers, wounds or the Wall … no +1 opening fervor" is false for existing saves.

**Minimal correct fix** — Add one loader-time purge (no migration, no schema bump): in `saveSystem.ts` normalizeCampaign after the per-field normalizers, or inside `normalizeArenaCareers` / `normalizeArenaWounds` / `normalizeArenaFallen` directly, strip any row whose `fighterKey` starts with `ally:bout_` (or whose `unitId` starts with `ally_bout_`). Defensively skip `ally:bout_*` in `arenaLegendBoard`, `arenaFallenFervor` and `arenaBoonsForCombat` so an un-normalized in-memory campaign cannot leak either.

**Covering test** — `saveSystem.test.ts` / `arenaHonour.test.ts`: campaign containing `arenaCareers['ally:bout_w29']`, an `arenaWounds` row for it and an `arenaFallen` entry round-trips through `normalizeCampaign` with all three gone; `arenaFallenFervor` returns 0 and `arenaBoonSummaryForCombat` returns the zero boon on a card fielding `ally_bout_w29`; `arenaLegendBoard` no longer lists it; real `beast:`/`slave:` rows are untouched.

**Effort / UI** — S; **no UI change**.

**Cursus interaction** — None: `raceCareers` and `cursusChampionship` are separate fields; no legacy race rows exist from this defect.

---

## Reproduction scripts (fresh, `/tmp/rt4/`, not committed)

| Script | Findings | Run command |
| :--- | :--- | :--- |
| `/tmp/rt4/lib.ts` | shared profile/base campaign/slave fixture | imported by the probes |
| `/tmp/rt4/rf1.ts` | RF-1 | `./node_modules/.bin/tsx /tmp/rt4/rf1.ts` |
| `/tmp/rt4/rf2.ts` | RF-2 (66 trainable, eviction, round-robin retrain loop, normalizer cap) | `./node_modules/.bin/tsx /tmp/rt4/rf2.ts` |
| `/tmp/rt4/rf3.ts` | RF-3 (hazard deaths, rematch, Cursus Championship round 2 + successor refusal) | `./node_modules/.bin/tsx /tmp/rt4/rf3.ts` |
| `/tmp/rt4/rf4567.ts` | RF-4 (`normalizeCampaign` round-trip + orphan pressure + direct normalizers), RF-5 (`sellSlave`, `killSlave`, Slaver trade), RF-6 (25 falls, off-roster s0), RF-7 (`normalizeCampaign` + `createCrowd`) | `./node_modules/.bin/tsx /tmp/rt4/rf4567.ts` |

All seven findings re-validated as **STILL PRESENT** on `ba28d8e` + dirty working tree. No product file, test or fixture was modified by this task; no commit was made. Baseline `git status --short`: 41 modified paths (docs/screenshots, `src/App.tsx`, `src/components/CodexView.tsx`, `CombatArena3D.tsx`, `DomusCeremony3D.tsx`, `MadchenOperationsPanel.tsx`, `PolityView.tsx`, `src/game/arenaFinisher.test.ts`, `combatEngine.test.ts`, `combatEngine.ts`, `demoWalkthrough.ts`, `domusCeremonyWiring.test.ts`, `eugenicsEngine.ts`, `heirModels.test.ts`, `lifeSimEngine.ts`, `madchenEngine.test.ts`, `madchenEngine.ts`, `madchenOperations.test.ts`, `madchenOperations.ts`, `progressionGuide.ts`, `spectacleInterventions.test.ts`, `spectacleInterventions.ts`, `spectatorGender.test.ts`, `strategyEngine.ts`, `types.ts`, `tests/e2e/arena-humiliation.mjs`, `tests/e2e/domus-ceremonies.mjs`, and docs) plus untracked `src/game/characterTraits.test.ts`, `src/game/madchenBloodRites.ts` at baseline; other streams continued editing afterwards.

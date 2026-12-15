# 01 — Red-team audit of the post-Wave-39 arena, save and server surfaces

> **Task:** t2 · **Author:** red-team · **Attempt:** f464368f-caf0-4369-b3b3-873088947c22 · **Date:** 2026-12-15 evening CET
> **Baseline:** `HEAD = 668326c` plus the live uncommitted worktree at audit time (the Wave 39 post-QA follow-up in `arenaFallen.ts`, `arenaGear.ts`, `arenaLedger.ts`, `arenaTraining.ts`, `PolityView.tsx`, `App.tsx`, and the concurrent *Lex Intercessionis* stream in `strategyEngine.ts`, `saveSystem.ts`, `actionGating.ts`, `types.ts`). Every `file:line` below is from the **live worktree at 20:31–20:34 CET**; re-read before editing (two teams are editing the tree). The product code was read-only; only this file was written; every reproduction lives in `/tmp/rt/` and none is committed.
> **Snapshot you can pin the audit to** (sha256 of the audited files, taken 20:32 CET):
> `arenaShow.ts 2b94c58a…` · `arenaGear.ts e6745cb7…` · `arenaTraining.ts 7c58beb2…` · `arenaWounds.ts 7ddfebbf…` · `arenaFallen.ts 74950c9a…` · `arenaHonour.ts f9c61638…` · `arenaFoes.ts 44116128…` · `arenaLedger.ts 3155aa77…` · `raceEngine.ts 9d4f7d9e…` · `saveSystem.ts b72f7d49…` · `strategyEngine.ts 28a5913a…` · `combatEngine.ts eb20052b…` · `server.ts a589af4b…` · `httpRateLimit.ts 8b0a7264…` · `PolityView.tsx 8e840902…` · `App.tsx 8f27b740…`.
> **Method:** read the brief, plans 35–43, sprint-2 verification/review-server-r1, then `server.ts` admission block, `httpRateLimit.ts`, `arenaShow.ts`, `arenaGear.ts`, `arenaTraining.ts`, `arenaWounds.ts`, `arenaFallen.ts`, `arenaHonour.ts`, `arenaFoes.ts`, `arenaLedger.ts`, `raceEngine.ts`, `arenaSeason.ts`, `arenaWager.ts`, `arenaCallings.ts`, `arenaCircuitEngine.ts`, `spectacleInterventions.ts`, `saveSystem.ts` normalizers and the Armory/App handlers. Eight `/tmp/rt/*.ts` scripts (run with `./node_modules/.bin/tsx`, no network, no LLM) produced every number below. All scripts were re-run against the 20:32 tree after the concurrent edits and still reproduce.

---

## 0. Bottom line

| ID | Rank | Finding | Effort | Reproduction |
| :--- | :---: | :--- | :---: | :--- |
| **RF-1** | **P1** | A retinue fighter who falls in a **regular Gladiator Games card** is carved on the Wall and stripped, yet stays in `campaign.pets`/roster, keeps the active slot, keeps earning XP and career, still gets its byname boon, and the Training Yard still charges for it | S–M | `repro_wall_roster.ts` |
| **RF-2** | **P1** | The Training Yard's 64-key eviction evicts a **same-cycle** marker, so with ≥65 trainable fighters the same fighter can be paid-trained again and again in one cycle (66 sessions in the cycle; one fighter twice; unbounded by design) | S | `repro_training_cap.ts` |
| **RF-3** | **P1** | Ludi Cursus **hazard deaths are cosmetic**: eulogized house racers are marked `alive:false` inside the race but never removed from the roster, so they return to race with accumulated career boons | S | `repro_race_hazard.ts` |
| **RF-4** | **P2** | Save-normalizer caps (`64`) sit **below what the write paths produce**; a 65-slave Ludus silently loses loadouts, training markers, careers and wounds on reload (and stale rows evict living ones) | M | `repro_caps.ts` |
| **RF-5** | **P2** | Release-on-fall is hooked **only** to arena falls: a sold/killed/traded fighter keeps loadout, wound rows and training marker, and the Roll of Honour keeps showing it as living with a live boon | S–M | `repro_stale_sale.ts` |
| **RF-6** | **P2** | The Wall's 24-name cap is the only "fallen" signal: once a name rolls off, the Roll of Honour re-advertises that dead fighter's boon (+3 spectacle, +6 fervor) and drops its `fallen` marker | S | `repro_wall_cap.ts` |
| **RF-7** | **P2** | The Clean Sand filter is **source-only**: pre-Wave-39 `ally:bout_*` careers / wounds / wall names survive in old saves, still add wall fervor and still lend a victim's byname boon to the crowd on repeat cards | S | `repro_legacy_ally.ts` |

**Three strongest:** RF-1, RF-2, RF-3.
**Single cheapest high-leverage:** **RF-3** — about 15 lines in one pure function (`resolveRace`, `src/game/raceEngine.ts`), no UI, no schema, deterministic unit test, and it removes an entire class of "dead fighter still in the roster" behaviour for the racing lane. (Runner-up RF-2 is even smaller but its fully correct fix is entangled with the cap policy in RF-4.)

No P0 was found in the audited scope: nothing here bricks a load, mints money without bound, or bypasses an HTTP tier beyond the already-known SV-F1/SV-F2.

---

## RF-1 · P1 · Walled in the morning, fighting in the afternoon: a retinue fall in a regular Gladiator Games card is never removed from the roster

**Evidence**

- `src/game/combatEngine.ts:3222-3246` — `buildCombatOutcome` reports every roster-backed player unit with `survived: unit.hp > 0` (line 3239). A regular (non-spectator) `gladiator_games` card fields the sovereign, the companion and the retinue (`hero`, `companion`, `pet_<activePetId>`, and the active `ally_<id>` / `slave_<id>`); the pet/slave/ally units are in the report.
- `src/game/strategyEngine.ts:3586-3690` — `applyCombatOutcomeBase` removes a fallen house fighter **only** in the `outcome.spectator` own-fighter branch (`pets: campaign.pets.filter(...)` line 3675; `consumeSentient(...)` line 3684). The two non-spectator `gladiator_games` branches (defeat `:3799-3820`, victory `:3911-3932`) never remove any `outcome.arenaFighters` report.
- `src/game/strategyEngine.ts:3574` — `applyArenaOutcomePost` still feeds those reports to `recordArenaFallen` (`arenaFallen.ts:151-187`): the key is carved on the Wall and `pruneFallenFighterState` (`arenaFallen.ts:83-142`) removes the loadout, training marker and wound rows.
- `src/game/arenaLedger.ts:56-62` — the Roll-Call iterates `arenaTrainingOptions` and skips `fallenKeys`; the fighter disappears from the Armory's Roll-Call, *Currently fitted* and *Wounds & the Medicus* panels.
- `src/components/PolityView.tsx:5646` — the **Training Yard does not read the ledger**: `const trainees = arenaTrainingOptions(campaign);` — so the walled-but-rostered fighter is still offered, and its training marker was just pruned, so it is untrained again.
- `src/game/arenaHonour.ts:310-324` and `arenaHonour.ts:376-390` — `arenaEpithetBoonForKey` / `arenaBoonSummaryForCombat` have no fallen check; they are consumed by `crowdMoodEngine.ts:139-145`, `spectacleGrade.ts:168-170` and `fighterProgression.ts:167`.

**Reproduction** (`/tmp/rt/repro_wall_roster.ts`): `createInitialCampaign` (active pet `beast_molossian_hound`, career 5W/6B → *the Crowd's Own*, gladius fitted, training marker), `createCombatEncounter(nation, 'gladiator_games', campaign, { spectator: false })` → player units `[hero, companion, pet_beast_molossian_hound]`. Set `petUnit.hp = 0`, enemies to 0, `phase:'victory'`, `buildCombatOutcome`, `applyCombatOutcome`:

```
arenaFighters: [{"fighterKey":"beast:beast_molossian_hound","unitId":"pet_beast_molossian_hound","name":"Brutus (Molossian War Hound)","survived":false}]
on Wall? true  [{... "byname":"the Crowd's Own","wins":5,"bouts":7,...}]
still in campaign.pets? true | activePetId still beast_molossian_hound
loadout present? false | training marker? false | in arenaLedger roll-call? false
in Training Yard (arenaTrainingOptions)? true
Training Yard accepts paid session for walled fighter? true  "Brutus (Molossian War Hound) trains with the Ludus: +40 XP, now Level 1."
byname boon still applied: {"spectacle":3,"fervor":6}  (arenaBoonSummaryForCombat after the wall)
with a 3W/4B bestStreak-3 career: title Unbroken; boon summary {"attack":2,...} still counted
```

**Impact** — A fighter the game has declared fallen (Wall entry, gear stripped, absent from the Roll-Call) remains in the roster and in the active battle slot: it fights the next card, keeps earning `arenaCareers` bouts and combat XP, is offered a paid Training Yard session for 30 DA (+40 XP) with its marker freshly pruned, and its byname boon still enters the crowd/spectacle/purse grading (`arenaBoonSummaryForCombat`). The Wall's `fallen` claim and the roster disagree; eventually the wall entry rolls off the 24-name cap (RF-6) and the Wall silently forgets the death while the pet lives on. This is the exact class the brief (41-next-iteration-brief §b.1) said the Roll-Call must close: "the dead stop haunting the living ledgers".

**Cheapest correct fix** — Extract the spectator branch's per-fighter removal into one idempotent helper in `src/game/strategyEngine.ts` (e.g. `removeFallenHouseFighter(campaign, fighterKey)`):
`beast:<id>` → `pets.filter`, clear `activePetId`; `spouse:` / `child:` / `slave:` → `consumeSentient(..., 'spouse'|'heir'|'slave', cause)` and clear `spouseState`/`activeAllySupport`/`activeSlaveId` where the existing spectator code does. Call it from `applyArenaOutcomePost` (line 3438, before `applyArenaWounds`/`recordArenaCareers`) for every `outcome.arenaFighters` report with `survived === false` (ignore `ally:bout_*`, already filtered). Calling it for the spectator branch again is a no-op (entity already gone). Alternative only if regular-game retinue death is *not* intended: stop reporting `survived:false` for non-spectator cards — but `docs/arena-breeding-gambling.md` §The Wall of Names says "The arena is lethal … when a house fighter falls, it leaves the roster", so removal is the intended semantics. Do not change `arenaHonour` boons or the UI for this fix.

**Effort** — S–M (≈25–40 LOC in `strategyEngine.ts` + one focused unit test; no types/save change).

**How to verify** — Add a unit test (e.g. `arenaFallen.test.ts` or a new `arenaRetinueDeath.test.ts`) that builds the encounter as in the reproduction, sets `pet_<id>.hp = 0`, resolves a victory, and asserts after `applyCombatOutcome`: Wall contains `beast:<id>`; `campaign.pets` excludes it; `activePetId === null`; `arenaTrainingOptions(campaign)` excludes it; `trainArenaFighter(campaign, key).ok === false`; `arenaBoonSummaryForCombat` no longer contains its boon. Add the same assertion for a fallen `slave_<id>` on an active slave. Keep a control asserting a living pet and the spectator branch are unchanged. `npm test` (arena suites), `npm run lint`.

---

## RF-2 · P1 · Training Yard 64-key eviction re-opens the same-cycle training lock

**Evidence**

- `src/game/arenaTraining.ts:22` — `ARENA_TRAINING_LIMIT = 64`; `:123` — `trainedThisCycle: last[fighterKey] === campaign.cycle`; `:168-178` — the only per-cycle guard.
- `src/game/arenaTraining.ts:194-204` — at the cap with a new key, `trainArenaFighter` evicts `Object.entries(training).sort((a, b) => a[1] - b[1])[0]` — the **oldest cycle**, which on a ≥65 trainable roster is one of the markers written this very cycle. The evicted fighter's `trainedThisCycle` immediately reads `false` again.
- `src/game/arenaTraining.ts:56-67` — the normalizer keeps only the first 64 valid entries, so after save+load the evicted marker stays absent: the repeat works across reloads too.

**Reproduction** (`/tmp/rt/repro_training_cap.ts`): campaign with 65 living slaves (no slave cap exists in the code) + the active tamed pet = **66 trainable** (`arenaTrainingOptions(campaign).length === 66`), `cycle: 3`, `dinarii 1 000 000`. Train every option once (66 paid sessions):

```
after training all 65 once: sessions 66  training keys 64
first fighter evicted? true  trainedThisCycle for first now = false
second paid session for beast:beast_molossian_hound ok? true | "Brutus ... trains with the Ludus: +40 XP, now Level 1."
total paid sessions this cycle for one fighter (first): 2; sessions total 67
after 5 extra retrains: total sessions 72   (tests of normalizeArenaTraining keep 64 keys)
```

The cost is `30 + 10 × (level − 1)` DA per session (`arenaTrainingCost`, `:39-43`) for `+40 XP` (`ARENA_TRAINING_XP`). With 66 fighters the eviction cycle repeats forever, bounded only by DA — the "one paid session per fighter per cycle" invariant (`docs/arena-breeding-gambling.md` §The Training Yard — "One session per fighter per cycle") is false, and the doc also claims "so … the paid session cannot repeat in the same cycle" (§Save hygiene, live-worktree text).

**Impact** — The per-cycle training cap is the only brake on buying combat-level stat bonuses with DA. A 65-slave Ludus turns the Training Yard into an uncapped DA→XP converter (a fighter can be levelled to any combat level in one cycle), which also feeds `getFighterCombatStats` for non-arena missions. Reachable at a 65-head roster, which nothing in the engine prevents (slaves accumulate from raids, markets and callings); legacy/old-save orphan markers only lower the practical threshold for reaching the 64-key cap.

**Cheapest correct fix** — In `trainArenaFighter` (`src/game/arenaTraining.ts:194-204`): never evict a marker whose cycle equals `campaign.cycle`. Evict only entries with `cycle < campaign.cycle` (oldest first); if every entry is current-cycle, refuse the session with `{ state: campaign, ok: false, message: … }` rather than evicting. Align the normalizer with the write path: make `normalizeArenaTraining` keep every current-cycle marker (and prune markers for keys no longer in the living roster — see RF-4/RF-5), or raise `ARENA_TRAINING_LIMIT` to cover the permitted roster. A refusal is correct: one session per fighter per cycle.

**Effort** — S (4–10 LOC + test; together with RF-4's roster-aware caps it is ~20 LOC).

**How to verify** — Unit test in `arenaTraining.test.ts`: 66 trainable fighters, train all once; then `trainArenaFighter(campaign, firstKey)` returns `ok:false` with the same `campaign` reference (or, if caps are raised, train all 66 once and assert a second session for each is refused); `normalizeArenaTraining` round-trip does not drop a same-cycle marker; markers from earlier cycles are still evicted first; a normal single-fighter campaign still trains once per cycle. `npm test` (arenaTraining suite), `npm run lint`.

---

## RF-3 · P1 · Ludi Cursus hazard deaths are cosmetic: eulogized racers stay on the roster and keep racing

**Evidence**

- `src/game/raceEngine.ts:1177-1179` — in `resolveRace`, a hazard that reaches `killsAt` sets `target.alive = false` on the race entrant and pushes it onto `casualtyOrder`. `:1323-1326` — `hazardDeaths = entrants.filter(e => e.alive === false && !existingEulogies…)` and `eulogies = [...existingEulogies, ...hazardDeaths.map(e => eulogyFor(...))]`.
- `src/game/raceEngine.ts:655-679` — `removeRacerEntity(campaign, entrant)` (pets filter + clear `activePetId`, `recordRemains`; `consumeSentient` for child/spouse/slave) exists, but `resolveRace` never calls it. It is called only from `interveneInRace`'s `decapitate` (`:757`); `familicide` consumes heirs at `:766`. The returned state (`:1341-1357`) spreads the original `campaign` with no entrant removal.
- `src/game/raceEngine.ts:286-300` (`listRaceEntrants`) re-applies `raceCareerBoon(career)` (`:500-523`: Course Regular +2 stamina, Laurel Chaser +2 speed, Unbroken +3 stamina, Course Tyrant +4 speed/+2 comedy) to every entrant still on the roster; `:1286-1310` records a `raceCareers` row for every non-rival entrant, including the "dead".

**Reproduction** (`/tmp/rt/repro_race_hazard.ts`): campaign with a slow slave (`slave_slow`, all stats 1 → entrant speed 26). `startRace(campaign, 'slave:slave_slow', 10, true)` (hellhound on the track, `hazards:['hellhound']`, `killsAt:3`), then `resolveRace`:

```
dead house entrants: [ 'slave:slave_slow (alive=false)', 'beast:beast_molossian_hound (alive=false)' ]
race.eulogies: [ 'Slow Dren, who kept a pet finch and a clean ledger.',
                 'Brutus (Molossian War Hound), who was learning to play the lyre badly.', ... ]
slave still in campaign.slaves? true
listRaceEntrants still offers slave_slow? true
raceCareers still has entry? {"key":"slave:slave_slow","name":"Slow Dren","kind":"slave","races":1,"wins":0,...}
```

So the race overlay eulogizes two house racers while both remain in the roster and are offered for the next race (the pet is still `activePetId`, the slave still available to arena/training/other callers).

**Impact** — The Ludi Cursus is sold as lethal (the docs: "racers removed by hazard, cruelty or overdose leave a one-line eulogy"; Cannibal Pack "the slowest does not finish"); hazard deaths cost nothing, the racer returns with its `raceCareers` intact and starts stacking the Course Regular / Laurel Chaser / Unbroken / Course Tyrant boons from beyond the grave. Repeated `startRace(..., true)` with a cheap slow slave also fills `raceCareers`, `topRaceCareers` (Hall of the Course) and career boons with "dead" racers. A roster member marked dead by the engine keeps being chargeable and fieldable.

**Cheapest correct fix** — In `resolveRace` (`src/game/raceEngine.ts`), after `hazardDeaths` is computed (`:1323`), start from a working campaign and apply `removeRacerEntity` for each non-rival hazard death (the eulogy condition already excludes racers already removed by `interveneInRace`'s decapitation/familicide path; keep the `rival:` guard that `removeRacerEntity` already has at `:658`), then build the returned state from that working campaign (`:1341-1357`), leaving `raceCareers` to be written after removal (the fatal race still counts as a race). Do not touch `HAZARD_DEFS` or the hazard simulation loop.

**Effort** — S (≈10–15 LOC in one function + unit test).

**How to verify** — Extend `src/game/raceEngine.test.ts`: (a) with a slow slave + `unleashHellhound = true`, `resolveRace` → the slave's entrant is `alive:false`, `state.slaves` no longer contains it, `listRaceEntrants(state)` no longer offers it, `activeSlaveId` cleared, and a eulogy exists (one remains per death); the pet equivalent clears `pets` and `activePetId`; (b) a rival hazard death leaves the campaign roster unchanged (no Libitinarius record for rivals); (c) a decapitated racer is still removed exactly once (no duplicate `remains` entry from the new hazard-removal pass); (d) `raceCareers` for the dead racer is still written once. `./node_modules/.bin/tsx --test src/game/raceEngine.test.ts`; `npm run lint`.

---

## RF-4 · P2 · The 64-entry normalizer caps are below what the write paths produce, so valid state is evicted on load

**Evidence**

- Caps and normalizers: `arenaGear.ts:195, 203-219` (`ARENA_LOADOUT_LIMIT = 64`); `arenaTraining.ts:22, 56-67`; `arenaHonour.ts:25, 106-134` (`ARENA_CAREER_LIMIT = 64`); `arenaWounds.ts:38, 122-151` (`ARENA_WOUND_LIMIT = 64`). Wired at `saveSystem.ts:1066-1072`.
- Write paths enforce no matching cap: `equipArenaWeapon` (`arenaGear.ts:464-485`) appends any loadout key; `trainArenaFighter` handles only its own cap by evicting (RF-2); `recordArenaCareers` (`arenaHonour.ts:143-181`) is unbounded; `applyArenaWounds` (`arenaWounds.ts:298-303`) appends up to 2 active wounds per fighter (`ARENA_WOUND_MAX_ACTIVE = 2`, `:36`). There is no cap on living slaves, so a living roster can exceed 64; the normalizers also count **orphan** rows (sold/dead fighters, RF-5/RF-7) against the 64.

**Reproduction** (`/tmp/rt/repro_caps.ts`): 65 valid entries of each kind → normalizer output:

```
loadouts 65 valid -> 64  has last? false
training 65 valid -> 64  has last? false
careers  65 valid -> 64  has last? false
wounds   65 valid -> 64  has last? false
wounds   66 valid (33 fighters x 2) -> 64  dropped 2
```

**Impact** — On the next save/load, a ≥65-head Ludus silently loses: the newest fitted weapons (ownership remains in `arenaArmory`, the fitting vanishes — no refund, no notice, and the Armory's dropdown no longer shows it as fitted), the newest training markers (the fighter becomes trainable a second time in the same cycle — RF-2's repeat, also on a large but ≤64 living roster once orphans fill the map), careers (wins / best streak / byname and therefore the Roll of Honour and the boon change), and wound rows (penalties and Medicus cost disappear, or a later living fighter's wound is the one dropped). Valid entries are evicted even though the brief only hardened against corrupt leading entries. (`arenaRivals`' identical 64/oldest issue is already on the roadmap as M3 and is excluded below.)

**Cheapest correct fix** — Make the caps match production and drop dead weight at load: in the `normalizeArena*` functions (or in `normalizeCampaign` right after the arena fields) prune keys whose fighter is no longer owned (the field normalizer already receives the raw campaign as its second argument), then either raise `ARENA_LOADOUT_LIMIT` / `ARENA_TRAINING_LIMIT` / `ARENA_CAREER_LIMIT` / `ARENA_WOUND_LIMIT` to at least the maximum possible roster (e.g. 256) or make the cap count only stale entries and enforce the same eviction rule in `equipArenaWeapon` / `recordArenaCareers` / `applyArenaWounds` / `trainArenaFighter`. Keep `ARENA_FALLEN_LIMIT = 24` (a display cap by design). Tests: extend `arenaGear.test.ts`, `arenaTraining.test.ts`, `arenaHonour.test.ts`, `arenaWounds.test.ts` with 66-valid-entry round trips that preserve the last entry and with orphan-key cleanup.

**Effort** — M (normalizer edits + tests).

**How to verify** — Test: build a campaign with 66 living slaves, each with a fitted weapon, a cycle marker, a 3W/4B career and 2 active wounds; `normalizeCampaign(campaign)` preserves all 66 of each (no last-entry loss); after selling one slave and re-normalizing, its four rows are absent and the other 65 are untouched; a corrupt prefix still does not evict valid entries behind it. Run `npm test` (arena suites) and `npm run lint`.

---

## RF-5 · P2 · Release-on-fall only covers arena falls; other roster exits keep stale loadouts, wounds and training markers and a live Roll-of-Honour boon

**Evidence**

- `src/game/arenaFallen.ts:83-142, 183` — `pruneFallenFighterState` is called **only** from `recordArenaFallen` (which only runs from `applyArenaOutcomePost` for an `outcome.arenaFighters` report with `survived:false`).
- Roster exits that do not go through the Wall: `sellSlave` (`src/game/slaveEconomyEngine.ts:230-249`), `killSlave` (`:211-228`), the Slaver/Beastmaster trades in `performArenaCallingTrade` (`src/game/arenaCallings.ts:1006-1012`), and `consumeSentient` for heirs/spouses (`src/game/beastLabEngine.ts:151-212`) from other callers (office practica, familicide, etc.). None prunes the arena state.
- `src/game/arenaHonour.ts:249-268` — `arenaLegendBoard` includes every career with `bouts > 0`; `src/components/PolityView.tsx:5544-5592` decides `fallen` solely from `arenaFallenKeySet(campaign)` and otherwise renders the recomputed title and `arena-boon-<key>` via `arenaEpithetBoonForKey`.

**Reproduction** (`/tmp/rt/repro_stale_sale.ts`): slave `slave_champ` "Daga" with `arenaCareers = {6 bouts, 5 wins, currentStreak 2, bestStreak 3}`, `shock_collar` fitted (loadout `slave:slave_champ`), `rib_wrap` wound, training marker cycle 5. `sellSlave(campaign, 'slave_champ')` → `{ok:true}`:

```
after sale: ledger entries for sold key 0 | training options 0 | slave in roster? false
stale loadout still present? true | training marker? true | wound rows 1
on the Wall? false | Legend board entry: "the Crowd's Own"  boon {"spectacle":3,"fervor":6}
```

The same holds for `killSlave`, for a Slaver auction / Beastmaster sale through a calling trade, and for any other `consumeSentient`/filter departure.

**Impact** — The Clean Sand's release rule stops at arena falls. A sold or executed fighter's weapon fitting, wound rows and training marker live forever in the save, consuming the 64-entry caps (RF-4) and potentially evicting living fighters' wounds/markers on reload. The Roll of Honour — whose docs say "the dead advertise no live boon" — still prints the departed fighter beside the living with a recomputed byname and boon (e.g. *the Crowd's Own · +3 spectacle, +6 fervor*), which is wrong player-facing information about a fighter that can no longer enter the sand. (Their wounds also stay in `campaign.arenaWounds`, so any future code that reads wounds by key without a roster check would still find them.)

**Cheapest correct fix** — Make the release a function of roster membership. Add a pure helper (e.g. `pruneDepartedFighterState(campaign)` in `arenaFallen.ts`, reusing `pruneFallenFighterState`) that takes every key present in `arenaWeaponLoadouts` / `arenaTraining` / `arenaWounds`, compares against the living roster (`arenaTrainingOptions(campaign)` plus any owned non-active beasts), and removes rows for departed keys (keeping careers and the Wall). Call it once in the appropriate choke points: `sellSlave`, `killSlave`, the Slaver/Beastmaster branches of `performArenaCallingTrade`, and after `consumeSentient`-driven removals; simplest single guarantee is to also run it at the end of `applyArenaOutcomePost` and in `advanceGlobalCycle`. Independently, in `PolityView.tsx` (or a new predicate beside `arenaLegendBoard`) treat a career whose key is not in the living roster as fallen for display (no `arena-boon-<key>`); `arenaFallenKeySet` stays the wall's own list.

**Effort** — S–M.

**How to verify** — Unit tests: a slave with a fitted weapon, one wound, a training marker and a career, then (a) `sellSlave`, (b) `killSlave`, (c) a Slaver calling trade: in each case the sold/dead key is absent from `arenaWeaponLoadouts`, `arenaTraining`, `arenaWounds`; the career and wall stay; another living fighter's loadout/wound/marker is untouched; `arenaLegendBoard` entry for the departed key is marked fallen (no boon label) and its key stays out of the ledger. `npm test` (arena suites + slave economy tests), `npm run lint`.

---

## RF-6 · P2 · The Wall's 24-name cap is the only "fallen" signal; once a name rolls off, the Roll of Honour re-advertises the dead fighter's boon

**Evidence**

- `src/game/arenaFallen.ts:22` — `ARENA_FALLEN_LIMIT = 24`; `recordArenaFallen` `:179-183` builds `[...fresh, ...existing].slice(0, ARENA_FALLEN_LIMIT)` (newest first); `arenaFallenKeySet` `:66-74`; `arenaFallenFervor` `:190-193` (capped at 5 anyway).
- `src/game/arenaHonour.ts:249-268` — `arenaLegendBoard` covers all careers (up to the 64-cap), so a career outlives its wall entry.
- `src/components/PolityView.tsx:5559-5592` — `const fallen = fallenKeys.has(career.fighterKey);` If false, the chip shows the recomputed title and `arena-boon-<key>` (`arenaEpithetBoonForKey`, line 5589). The documented rule (`docs/arena-breeding-gambling.md` §Roll of Honour: "A career whose key is on the Wall of Names is marked † and fallen … prints the wall's snapshot byname … and renders no arena-boon — the dead advertise no live boon") is only true while the name is inside the 24-name window.

**Reproduction** (`/tmp/rt/repro_wall_cap.ts`): careers for `slave:s0…s25`; `s0` "Old Champion" (5W/6B) falls first, then 24 newer falls fill the wall to `24` (`s1…s24`). Then:

```
wall length 24 cap 24
s0 on wall? false | s1 on wall? true
slave:s0 Old Champion: board title=the Crowd's Own; fallen flag=false;
   UI branch would render arena-boon-slave:s0 +3 spectacle, +6 fervor;
   recomputed title=the Crowd's Own
boon of fallen-but-evicted s0: {"spectacle":3,"fervor":6}
```

**Impact** — After 24 later deaths a fallen champion's Roll-of-Honour chip flips from `† … · fallen` (no boon) back to a living-looking chip advertising *the Crowd's Own · +3 spectacle, +6 fervor* (or *the Blooded · +1 attack*, etc.). It is a player-facing lie about a fighter that can never fight again, and contradicts the doc sentence pinned by the parity registry. The engine's boon path only applies to units actually on a card, so this is a display/drift defect rather than a live stat buff. (Every fighter who died in the arena is removed from the roster in the spectator path or by RF-1's fix, so roster membership is a reliable "living" oracle.)

**Cheapest correct fix** — Do not use the capped wall as the liveness oracle in the UI. In `PolityView.tsx` Roll of Honour (`:5559`) compute `fallen = fallenKeys.has(key) || !livingKeys.has(key)` where `livingKeys = new Set(arenaLedger(campaign).map(e => e.fighterKey))` (arenaLedger already excludes wall keys and is the single living-roster view); use `fallenByKey.get(key)?.byname ?? title?.label ?? null` as the byname. Optionally add `arenaCareerIsFallen(campaign, key)` next to `arenaLegendBoard` in `arenaHonour.ts` so the rule is testable without React. No new save field.

**Effort** — S (≈6 LOC + test; the LA-42 fixture has only one wall name so it is unaffected).

**How to verify** — Unit/UI test: 25 falls; a career whose key has rolled off the wall shows `arena-career-fallen-<key>`/no `arena-boon-<key>` span; a living career still shows `arena-boon-<key>`; a walled career still shows the snapshot byname; `docParityRegistry` tests and `LA-42` remain green.

---

## RF-7 · P2 · The Clean Sand filter is source-only: legacy `ally:bout_*` careers, wounds and wall names survive and still lend boons/fervor

**Evidence**

- Wave 39 closed the source: `isLudusFighterKey` gate in `buildCombatOutcome` (`combatEngine.ts:3228-3235`) plus defensive `ally:bout_*` guards in `recordArenaCareers` (`arenaHonour.ts:153-154`), `recordArenaFallen` (`arenaFallen.ts:162-163`) and `planArenaWounds` (`arenaWounds.ts:247-248`). There is **no cleanup** for rows already written by Waves 33–38: `normalizeArenaCareers`/`normalizeArenaWounds`/`normalizeArenaFallen` accept any key; `arenaLegendBoard` (`arenaHonour.ts:249-268`) filters only `bouts > 0`; `arenaFallenFervor` counts every wall entry; `arenaBoonsForCombat` (`arenaHonour.ts:343-374`) maps a unit `ally_bout_<id>` through `arenaFighterKeyForUnit` (`arenaGear.ts:272-287`) to `ally:bout_<id>` and reads an old career's title/boon; `crowdMoodEngine.ts:139-145` and `spectacleGrade.ts:168-170` add them to the opening crowd and spectacle.

**Reproduction** (`/tmp/rt/repro_legacy_ally.ts`): campaign with `arenaCareers['ally:bout_w29'] = {bouts 8, wins 5, bestStreak 3}` and a matching `arenaFallen` record:

```
title for legacy victim key: the Crowd's Own {"spectacle":3,"fervor":6,"attack":0,"maxHp":0,"bloodlust":0}
Roll of Honour entry: ally:bout_w29 the Crowd's Own
wall fervor from legacy victim: 1
boon summary for a new ludi_asyli card with player unit ally_bout_w29: {"spectacle":3,"fervor":6}
opening crowd fervor with legacy rows: 32   | clean: 25
```

**Impact** — Every player who fought Ludi Asyli / Captivi / Unterkind cards during Waves 33–38 keeps ridicule victims in the Roll of Honour (shown as house careers with a byname, since they are not on the wall as `fallen` once the 24-cap moves), on the Wall (adding +1 opening fervor each, up to the +5 cap), and their old career boons re-enter `createCrowd`/`gradeBout` whenever a card fields a unit with the same `ally_bout_<id>` (the same inmate id while they remain in the asylum). Wave 39's doc sentence — these victims "never enter careers, wounds or the Wall … no `+1` opening fervor" — is false for existing saves; the brief's "old saves with orphaned keys read clean" was about the Roll-Call only.

**Cheapest correct fix** — Add one loader-time purge (no migration): in `saveSystem.ts` `normalizeCampaign`, after the per-field normalizers run, strip any `arenaCareers` / `arenaWounds` / `arenaFallen` row whose `fighterKey` starts with `ally:bout_` (or whose `unitId` starts with `ally_bout_`), or do it inside `normalizeArenaCareers` / `normalizeArenaWounds` / `normalizeArenaFallen` directly (each returns a repaired value). Defensively skip `ally:bout_*` in `arenaLegendBoard`, `arenaFallenFervor` and `arenaBoonsForCombat` so even an un-normalised in-memory campaign cannot show the leak. No new save field, no schema version bump needed.

**Effort** — S.

**How to verify** — Test: a campaign containing `arenaCareers['ally:bout_w29']`, `arenaWounds` row for it and an `arenaFallen` entry round-trips through `normalizeCampaign` with all three gone; `arenaFallenFervor` returns 0 and `arenaBoonSummaryForCombat` returns the zero boon on a card fielding `ally_bout_w29`; `arenaLegendBoard` no longer lists it; real `beast:` / `slave:` rows are untouched. `npm test` (saveSystem + arena suites).

---

## 1. Tried and found sound (no finding raised)

- **Server admission block / Sprint-2 HTTP limits** — `server.ts:755-775` still mounts the two-tier limiter before `express.json`, classifies by `req.originalUrl` with query stripped, uses `clientAddress` (socket first), sets `RateLimit-*` on every `/api` response and `Retry-After` on 429. `LLM_ROUTES` (`httpRateLimit.ts:67-86`) is still exactly the 18 `app.post('/api/...')` LLM routes; the two `GET` routes (`/api/llm-config`, `/api/docs`) are deliberately general. `POST /api/llm-config` loopback guard unchanged. No new route or regression since `ccd60da` (which only added the shared HTTP-server/port-search listen path and the off-loopback warning). The only known gaps are SV-F1/SV-F2 (excluded below).
- **Sprint-1/2 persistence** — `normalizeCampaign` still runs the full registry; `census` is field-by-field clamped (`saveSystem.ts:1210-1223`), `damnatio` filters then slices (validate-then-slice, `:1228-1247`), `markusLedger` has no new persisted field and its `attention`/`takeover`/`tutorFeed` normalizers are untouched; the arena additions did not change the tail order (`ledger → damnatio → census`) in `strategyEngine.ts`.
- **Wave 39 H2 rival-boon move** — `applyArenaRivalBoons` is called once from `startArenaShow` (`arenaShow.ts:651`) after branding transforms; the `if (combat.arenaShow) return combat` guard (`:646-647`) makes a second call a no-op; only enemy units are copied; same reference when no boon; the helper is pure and clamps `attack`/`maxHp`/`hp` at 1. All six `App.tsx` arena launch paths (1005, 1035, 1174, 1236, 1325, 1396) and both `demoWalkthrough.ts` paths go through `startArenaShow`; a grep finds no other `createCombatEncounter` arena path. `createCombatEncounter` no longer applies rival boons.
- **Wave 39 H1 gate** — `isLudusFighterKey` (`arenaGear.ts:298-317`) accepts only owned pet / current consort / heir / slave (no health filter, so the just-fallen slave still reports `survived:false`); rejects `ally:`, `foe:`, unknown ids and malformed keys; `buildCombatOutcome` applies it plus the `ally_bout_*` check. (The legacy-save residue is RF-7.)
- **Wagers and the live book** — `placeArenaWager`/`settleArenaWager` (`arenaWager.ts`): mission/phase/round/one-wager guards, integer + 25–500 + 25%-of-purse caps, `settled` flag makes a re-settle a no-op. `placeArenaShowLiveBet`/`resolveFall`/`finishShow` (`arenaShow.ts:1056-1081, 1145-1155, 1691-1781`): 4-open-ticket cap, 25–500 + quarter-purse cap, locked odds, only current-round tickets settle, unsettled tickets refunded once on a no-fall finish, `handledDeaths` prevents a second fall/payout. No positive-EV split between the two sides (`liveBookOdds`: `0.75 + opposite/same`, clamped `1.15–4.5`; only one side can win the same round).
- **Training cost/XP path** — `arenaTrainingCost` is `30 + 10 × (level−1)`, `+40 XP` through `grantFighterXp`; the normal `<64`-marker guard, short-purse refusal, unknown-fighter refusal and level-up flag all behave as documented (only the cap-eviction path in RF-2 is broken).
- **Wounds deterministic path** — `planArenaWounds` seed `cycle|fighterKey|unitId`, 35%/55%, at most 2 active, one new wound per fighter per cycle, a victory always leaves ≥1 mark; `treatArenaWounds` charges `30 × active` and removes all of that fighter's rows; the Armory's Medicus button computes `sameFighter × 30` from the ledger's active wounds, matching the engine; alive-only UI means a walled fighter's wounds cannot be charged.
- **Fall snapshot and prune** — `recordArenaFallen` reads the career/byname snapshot before pruning; `pruneFallenFighterState` removes only the fresh keys' loadout (+ beast/hybrid twin, both directions in the live worktree), training marker and wounds; no-op returns the same reference; other fighters untouched (verified by reading and the existing `arenaFallen.test.ts` fixtures).
- **Seasons/callings/circuit (read, not exhaustively re-probed)** — `stageArenaSeasonCard` flips patron requests only from `open`; `recordArenaSeasonBout` early-returns for met/failed/lapsed requests and for a closed or un-offered finale; stipends/purses go through `applySeasonEffects`; `openArenaSeason` refuses while a season is live. `performArenaCallingTrade`/`recordArenaCallingSpectacle` gate on the per-calling `lastTradeCycle`/`lastSpectacleCycle` and the `polity_arena` gate; `buyArenaWeapon` refuses a weapon already owned and gates circuit tier; `normalizeArenaCallings`/`normalizeArenaSeason`/`normalizeArenaRecord` are total and validate before capping.
- **Race economy** — `startRace` running-guard, entry fee + stake upfront, `placeRaceBet` running/dead-raced guards, `resolveRace` once-only (`status === 'resolved'`), loss prize `< ENTRY_FEE`, hazard escalation `base + 40 × hazards`, duplicate-hazard refusal, sabotage/dose cost + supply guards. (The hazard *death* path is RF-3.)

Minor non-findings worth a line: `unequipArenaWeapon` (`arenaGear.ts:507`) prints `Stripped undefined` when only the legacy `hybrid:<id>` twin of a `beast:<id>` fitting exists (state is correct; message cosmetic); `PolityView.tsx`'s `†` now precedes the name as the latest worktree intends.

---

## 2. Already known — exclusion list (not re-reported)

- **SV-F1 (still open at this snapshot):** Express URL aliases (`/API/CHAT`, `/api/chat/`, `/api/CHAT/`) reach the LLM handler charged to the 60/1 general bucket instead of the 12/0.2 LLM bucket — `server.ts:755-765` + `httpRateLimit.ts:89-93` still do an exact, case/trailing-slash-sensitive match (`pathOnly = (req.originalUrl || req.url || '').split('?')[0]`); owned by the sprint's HTTP task (see `00-rebaseline.md` §3.1).
- **SV-F2 (still open at this snapshot):** `MAX_TRACKED_KEYS = 512` is a sweep trigger, not a hard cap — `httpRateLimit.ts:59-60, 200-206`; owned by the sprint's HTTP task.
- **Roadmap from `42-wave39-clean-sand.md` §8:** M1 rival identity by canonical key; M2 non-champions (cockerels, wolves, Unterkind victims) in the Rivals' Dossier; **M3 `recordArenaRivals` grows past 64 and the normalizer keeps the oldest** (same 64-cap family as RF-4 but explicitly listed); M4 duplicate-name collapse order dependence; M5 corrupt `boutEvents`/`spectacleLedger` elements crash the arena render; L1 untamed active pet offered by the Training Yard; L2 `arena-rival-` testid prefix overlap.
- **Known seams flagged in `43-ludi-cursus-championship.md` §566:** free stat boosts from repeated `aid`/`motivate`; `interveneInRace('familicide')` with no heirs still logs an intervention; `interveneInRace('unleash_beast')` adds no hazard entry. Also the 43 championship engine and the 43a cruelty/vice/mercy rules are **planned, not yet in the tree** (`src/game/cursusChampionship.ts` does not exist at this snapshot), so no championship economy was audited; the "Court Ledger on the War Table" doc drift is likewise deferred roadmap.
- **Old-save / design context already documented:** the 24-name Wall cap and the 64-entry caps are intentional limits; what is reported above is their interaction with the ledger/roster (RF-4, RF-6), not the limits themselves.

---

## 3. Reproduction scripts (in `/tmp/rt/`, not committed)

| Script | Finding | Core call chain |
| :--- | :--- | :--- |
| `repro_wall_roster.ts` | RF-1 | `createCombatEncounter` → pet `hp=0` → `buildCombatOutcome` → `applyCombatOutcome` → Wall/ledger/Training Yard/boon probes |
| `repro_training_cap.ts` | RF-2 | 66 trainable → `trainArenaFighter` ×66 → first key evicted → `trainArenaFighter` again |
| `repro_race_hazard.ts` | RF-3 | `startRace(..., true)` → `resolveRace` → dead house entrants vs `campaign.slaves`/`pets`/`listRaceEntrants` |
| `repro_caps.ts` | RF-4 | 65-valid maps / 66 wound rows → four `normalizeArena*` |
| `repro_stale_sale.ts` | RF-5 | geared/wounded/trained/careered slave → `sellSlave` → residue + `arenaLegendBoard` |
| `repro_wall_cap.ts` | RF-6 | 25 falls via `recordArenaFallen` → `arenaFallenKeySet`/`arenaLegendBoard`/`arenaEpithetBoonForKey` |
| `repro_legacy_ally.ts` | RF-7 | legacy `ally:bout_w29` career + wall → boon summary, wall fervor, `createCrowd` |
| (`repro_*` run command) | all | `./node_modules/.bin/tsx /tmp/rt/<script>.ts` from the repo root |

No product file, test or fixture was modified by this task; no commit was made; no live LLM call was made.

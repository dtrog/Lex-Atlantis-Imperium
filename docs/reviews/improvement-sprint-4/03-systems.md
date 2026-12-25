# Iteration 4 — Implementation log (SYSTEMS): accepted arena/save findings

> **Filename note:** the t3 assignment names this log `impl-systems.md`; the contract (`02-iteration-contracts.md` §5) and its definition of done name the SYSTEMS log `03-systems.md`. Both files in `docs/reviews/improvement-sprint-4/` hold identical content, so either reference resolves.

- **Task:** `t3` — Implementation (SYSTEMS): accepted Iteration 4 arena/save findings
- **Author:** systems-engineer (team `lex-iteration-4`)
- **Contract:** `docs/reviews/improvement-sprint-4/02-iteration-contracts.md` (findings RF-1, RF-2, RF-3 — the three accepted P1s)
- **Re-validation basis:** `docs/reviews/improvement-sprint-4/01-rf-revalidation.md`
- **Workspace at start:** HEAD `ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b` (prompt said `b610914`); tree shared/dirty from other streams. No commit, checkout, reset or stash was run. The target files matched the contract's sha256 prefixes before editing.
- **Scope actually written:** `src/game/raceEngine.ts`, `src/game/arenaTraining.ts`, `src/game/saveSystem.ts` (one wrapper line), `src/game/strategyEngine.ts`, `src/game/raceEngine.test.ts`, `src/game/arenaTraining.test.ts`, new `src/game/arenaRetinueDeath.test.ts`, and this log. Nothing in `server.ts`, `src/components/`, `src/App.tsx`, `docs/**` (other than this log), `DOCUMENTATION.md`, `tests/e2e/`, `docParityRegistry.ts`, `docParityRegistry.test.ts` or `docs.test.ts` was touched by SYSTEMS.

## 1. Result summary

| Finding | Priority | Status | Production file(s) | New deterministic tests | Focused result |
|---|---|---|---|---|---|
| RF-3 Ludi Cursus hazard deaths did not remove the dead | P1 | **Implemented** | `src/game/raceEngine.ts` | 5 (`raceEngine.test.ts`) | 5/5 pass (0/5 before) |
| RF-1 Dead retinue fighters still active on regular cards | P1 | **Implemented** | `src/game/strategyEngine.ts` | 5 (`arenaRetinueDeath.test.ts`, new file) | 5/5 pass (0/5 before) |
| RF-2 64-key training map caps living fighters / stale markers evict paid sessions | P1 | **Implemented** | `src/game/arenaTraining.ts`, `src/game/saveSystem.ts` | 4 (`arenaTraining.test.ts`, replacing 1 obsolete test) | 4/4 new pass (0/4 before); full file 14/14 |
| RF-4, RF-5, RF-6, RF-7 | P2 | Not implemented (deferred by the contract; not dropped silently) | — | — | — |

No new `CampaignState` field was added; no persisted id was renamed (see §5). Documentation/parity hand-offs for DOCS are in §6. The only red tests left in the full suite are 4 out-of-scope doc-parity source pins that DOCS owns (see §7).

## 2. RF-3 — Ludi Cursus hazard deaths now remove the dead

**Player effect before.** A house slave, consort, heir or pet killed by a track hazard (e.g. the hellhound) got a eulogy but stayed in `campaign.slaves` / `campaign.pets`, stayed in `activeSlaveId` / `activePetId`, stayed selectable in `listRaceEntrants`, and could be entered into the next race — including Round 2 of a Cursus Championship with a dead champion. `removeRacerEntity` existed only for the `decapitate` intervention.

**After.** In `resolveRace`, every hazard-killed entrant that is not already eulogised is removed through the same `removeRacerEntity` helper before the settled state is assembled:

- `src/game/raceEngine.ts:955` — `function removeRacerEntity(campaign: CampaignState, entrant: RaceEntrant, cause?: string): CampaignState`. Only the cause strings gained `cause ??`: beast/hybrid → `cause ?? 'decapitated at the Ludi Cursus'`; child → `consumeSentient(..., 'heir', cause ?? 'killed at the Ludi Cursus')`; spouse → `'spouse'`; slave → `'slave'`. The existing `decapitate` call at `src/game/raceEngine.ts:1073` passes no third argument, so its cause string is byte-identical.
- `src/game/raceEngine.ts:1965-1970` — right after `hazardDeaths` is computed:
  ```ts
  let settledRoster: CampaignState = campaign;
  for (const hazardDead of hazardDeaths) {
    settledRoster = removeRacerEntity(settledRoster, hazardDead, 'killed by a hazard at the Ludi Cursus');
  }
  ```
- `src/game/raceEngine.ts:2002` — the returned `state` spread is now `...settledRoster,` (only that first spread changed; purse, careers, eulogies, standings, Cursus state and hazard loop are untouched).

**Behaviour now.** A hazard-killed house slave is removed from `slaves`, `activeSlaveId` is cleared, one `remains` record is queued (`kind: 'slave'`, `cause: 'killed by a hazard at the Ludi Cursus'`, `location: 'the circus track'`), the eulogy is still written, the race still counts on `raceCareers`, and a later `startRace` for that key is refused untouched. A hazard-killed active pet is removed from `pets`, `activePetId` cleared, one `remains` (`kind: 'other'`, same cause/location). Rival entrants are skipped by `removeRacerEntity` (no body, no household change). A hazard death after a `decapitate` on the same hound adds no second body and keeps the original `'decapitated at the Ludi Cursus'` cause. In the Cursus, a hazard-killed champion leaves the roster; Round 2 cannot start with the dead champion (message `… can no longer run. Nominate a successor before Round 2.`) and `nominateCursusChampion` for a living racer succeeds. Wave 40 Cursus simulation, hazard definitions and `interveneInRace` are untouched.

**Tests — `src/game/raceEngine.test.ts` (appended, lines 1626-1814).** Deterministic fixtures: `raceCampaign()` = plain `createInitialCampaign(PROFILE)` + `cycle: 3`, `dinarii: 5000`, one slow slave `slave_slow` ("Tardus", all stats 1, health 60), `activeSlaveId: 'slave_slow'`; the hellhound loose on a 10-segment race kills `slave_slow`, the active hound and `rival:1` in that order (probed). No clock, no RNG.

1. `RF-3: a hellhound-killed house slave leaves the roster, clears activeSlaveId and queues one body` (`raceEngine.test.ts:1664`)
2. `RF-3: a hellhound-killed active pet leaves the roster and clears activePetId with one body` (`:1692`)
3. `RF-3 controls: a hazard-killed rival adds no body and every hazard-dead house racer is gone` (`:1712`)
4. `RF-3 decapitation regression: decapitation keeps its cause and an already-eulogised death adds no second body` (`:1741`)
5. `RF-3 Cursus: a hazard-killed champion leaves the roster and must be succeeded before the next round` (`:1772`)

**Red evidence before the source change** (`./node_modules/.bin/tsx --test --test-name-pattern "RF-3" src/game/raceEngine.test.ts`, tests 5 / pass 0 / fail 5):

- `AssertionError [ERR_ASSERTION]: the dead slave leaves the roster` actual `true`, expected `false` (`raceEngine.test.ts:1674`)
- `… the dead pet leaves pets` actual `true`, expected `false` (`:1702`)
- `… slave:slave_slow was removed from the roster` actual `true`, expected `false` (`:1730`)
- `… the hazard-killed slave gets one body` actual `0`, expected `1` (`:1766`)
- `… the dead champion leaves the roster` actual `true`, expected `false` (`:1787`)

**Save compatibility.** `raceEngine.ts` adds no persisted field and no new state shape: it only removes deleted entities from existing arrays/slots and writes the already-existing `remains` record. Existing `raceRecord`, `raceCareers`, `cursusChampionship` and `remains` data load unchanged. The championship object is not mutated in place (the test keeps a pre-nomination reference and checks `championKey` is still the dead champion there).

## 3. RF-1 — dead retinue fighters leave the roster on every arena card

**Player effect before.** `buildCombatOutcome` reported `survived: false` and `recordArenaFallen` carved the Wall, but on a regular (non-spectator) `gladiator_games` card a fallen pet/slave stayed in `pets`/`slaves`, stayed active (`activePetId`/`activeSlaveId`), stayed in `arenaTrainingOptions`, `arenaLedger` and the fighter rail, and could still be trained or equipped. Only the `recordArenaFallen` pruning of loadout/training/wounds happened, and the spectator branch of `applyCombatOutcomeBase` actually removed its own fighter.

**After.** A new exported idempotent pure helper plus a loop in `applyArenaOutcomePost`:

- `src/game/strategyEngine.ts:3747-3787` — `export function removeFallenHouseFighter(campaign: CampaignState, fighterKey: string, cause = 'slain on the sand'): CampaignState`. Key parsed at the first `:`; malformed/empty → `campaign` unchanged. `beast`/`hybrid` → requires the pet in `pets`; removes it, clears `activePetId` when it matches, and `recordRemains(without, { name: pet.name || id, kind: 'other', cause })`. `slave` → requires the slave in `slaves`; `consumeSentient(campaign, id, 'slave', cause)`. `child` → requires the heir in `dynasty.heirs`; `consumeSentient(campaign, id, 'heir', cause)`. `spouse` → requires `dynasty.spouseAgentId === id`; `{ ...consumeSentient(campaign, id, 'spouse', cause), spouseState: null }`. `ally:*`, `foe:*` and any other kind → no-op. The presence check makes a repeat call return the **same campaign reference** with no second remains.
- `src/game/strategyEngine.ts:3722-3728` — in `applyArenaOutcomePost`, before `applyArenaWounds`:
  ```ts
  let withFallenRemoved: CampaignState = settled;
  for (const report of outcome.arenaFighters ?? []) {
    if (report && report.survived === false && typeof report.fighterKey === 'string') {
      withFallenRemoved = removeFallenHouseFighter(withFallenRemoved, report.fighterKey);
    }
  }
  const withWounds = applyArenaWounds(withFallenRemoved, outcome);
  ```
  The rest of the chain (`recordArenaCareers(withWounds, outcome)` → `recordArenaRivals(withCareers, outcome)` → `recordArenaFallen(withRivals, outcome)` → diplomacy → deed → season bout) is unchanged. The variable is named `withFallenRemoved` as the contract requires.
- `combatEngine.ts` is untouched: `survived: unit.hp > 0` still reports a surviving unit. `arenaHonour`, `arenaFallen`, the spectator branch in `applyCombatOutcomeBase` and all UI remain untouched.

**Behaviour now.** On a regular `gladiator_games` card (victory or defeat, `survived: false` report): the fallen pet/slave is removed from the roster and active slot, the career still gets its bout + loss and the Wall still gets its snapshot (`wins 5`, `bouts 7`, byname `the Crowd's Own`), the byname boon is not lent (a fresh encounter built from the settled campaign fields no other beast), the loadout and training marker are released by the existing `recordArenaFallen` prune, `arenaTrainingOptions` no longer lists the fighter and `trainArenaFighter` refuses it, and exactly one remains is queued with `cause: 'slain on the sand'`. A standing pet keeps its slot and gets no Wall row / remains. `removeFallenHouseFighter` is idempotent and no-ops for `beast:not_owned`, `ally:x`, `foe:1`, `garbage`. A spectator beast defeat still removes the pet once through the pre-existing branch (cause `'slain in a spectacle fight on the sand'`) and the settlement loop adds no duplicate body.

**Tests — new `src/game/arenaRetinueDeath.test.ts`** (5 tests; fixtures use `createInitialCampaign`, `createCombatEncounter(..., { spectator: false })`, `buildCombatOutcome` from a synthetic `CombatState`; fully deterministic).

1. `RF-1: a fallen pet on a regular gladiator_games victory leaves the roster and keeps its Wall snapshot` (`:112`)
2. `RF-1: a fallen active slave on a regular gladiator_games victory leaves the roster and queues one body` (`:162`)
3. `RF-1: a fallen pet on a regular gladiator_games defeat is removed as well` (`:181`)
4. `RF-1 controls: a standing pet keeps its slot and unknown/ally/foe/malformed keys are no-ops` (`:200`)
5. `RF-1 idempotence: a repeated removal returns the same reference and spectator cards queue one body` (`:219`)

**Red evidence before the source change** (`./node_modules/.bin/tsx --test src/game/arenaRetinueDeath.test.ts`, tests 5 / pass 0 / fail 5):

- T1 `AssertionError [ERR_ASSERTION]: the fallen pet leaves pets` actual `true`, expected `false` (`arenaRetinueDeath.test.ts:128`)
- T2 `… the fallen slave leaves slaves` actual `true`, expected `false` (`:171`)
- T3 `… the fallen pet leaves pets on a defeat too` actual `true`, expected `false` (`:191`)
- T4/T5 `TypeError [Error]: strategyEngine.removeFallenHouseFighter is not a function` (`:213`/`:222`)

**Save compatibility.** No persisted field is added or renamed. Removal reuses the existing `pets`/`slaves`/`dynasty`/`activePetId`/`activeSlaveId`/`remains` shape written by the spectator branch and by `refine`/`consumeSentient`. Existing arena careers, Wall rows and other fighters' loadouts/training/wounds are preserved (T1–T3 assert the Wall and the career survive).

## 4. RF-2 — a full training cycle can never evict a living fighter's paid marker

**Player effect before.** At 64 markers, training a 65th living fighter deleted the oldest cycle's marker; on reload that fighter read as never trained for the current cycle (and could be charged again), or a stale bookmark could evict the fresh marker. A Ludus with more than 64 trainable fighters could never have all of them marked.

**After.**

- `src/game/arenaTraining.ts:62-75` — `export function normalizeArenaTraining(value: unknown, campaign?: CampaignState): Record<string, number>`: bare call keeps the legacy behaviour (valid non-negative-integer entries, first 64 entries). With a campaign (`owned = trainingCandidateKeys(campaign)`): entries whose key is not a current training candidate are dropped (already-removed fighters, inactive/untamed beasts, former consorts, fallen slaves); **no length cap** — long-lived markers are never evicted by a later paid session. `ARENA_TRAINING_LIMIT = 64` is kept as the constant.
- `src/game/arenaTraining.ts:118-124` — `trainingCandidateKeys(campaign)` builds `Set<string>` from the existing `trainingCandidates` (active tamed beast, existing consort in `autonomousAgents`, heirs, slaves with `health > 0`) using `arenaTrainingKey`.
- `src/game/arenaTraining.ts:76-115` — `trainingCandidates` now guards `pets`, `autonomousAgents`, `dynasty.heirs` and `slaves` with `Array.isArray` (corrupt/non-array roster reads as empty; the normalizer never throws).
- `src/game/arenaTraining.ts:173-233` — `trainArenaFighter` deletes the old eviction block (`if (!hasOwnProperty … length >= LIMIT) evict oldest`) and builds `const training = { ...normalizeArenaTraining(campaign.arenaTraining, campaign) }; training[fighterKey] = campaign.cycle;`. Refusals (already trained this cycle, short purse, unknown fighter) and cost/XP (`30 DA` + `10` per level above 1, `+40 XP`) are unchanged.
- `src/game/saveSystem.ts:1145` — exhaustive registry wrapper now forwards the cloned campaign: `arenaTraining: (value, raw) => normalizeArenaTraining(value, raw),` (same `(value, raw)` pattern as the other cross-field normalizers). No other wrapper, field or saved id changed.

**Behaviour now.** With 65 living slaves plus the active pet (66 trainable), a cycle lets all 66 train once; the treasury is charged `30 DA` per session; every marker survives the next save/load through `normalizeCampaign`; a second session for any of them is refused untouched; a legacy map of 64 stale `slave:ghost*` entries plus the active pet cannot evict the pet's current-cycle marker or the newly trained slave's marker. Legacy saves with orphan keys load cleanly (orphans dropped, living markers kept); a corrupt roster normalizes to `{}` without throwing. No living marker is ever dropped to satisfy the 64-entry limit; `arenaWeaponLoadouts` / `arenaWounds` remain untouched (RF-4 is deferred).

**Tests — `src/game/arenaTraining.test.ts`** (the obsolete test `trainArenaFighter at the 64-key cap evicts the oldest cycle…` was removed and replaced by these 4; the rest of the file, including the pre-existing cap/refusal tests, is untouched):

1. `RF-2: 65 living fighters each train once in one cycle without evicting a paid marker or double charging` (`arenaTraining.test.ts:264`)
2. `RF-2: the roster-aware normalizer keeps every living marker and drops orphans; a bare call keeps the 64 cap` (`:291`)
3. `RF-2: legacy stale markers cannot evict the current-cycle marker or the fresh session` (`:322`)
4. `RF-2 repair: a corrupt roster reads as empty in the roster-aware normalizer; save loads drop orphan markers` (`:348`)

**Red evidence before the source change** (`./node_modules/.bin/tsx --test --test-name-pattern "RF-2" src/game/arenaTraining.test.ts`, tests 4 / pass 0 / fail 4):

- `AssertionError [ERR_ASSERTION]: every paid marker survives; none is evicted` actual `64`, expected `66` (`arenaTraining.test.ts:275`)
- `AssertionError [ERR_ASSERTION]: all 66 living markers, no orphans` (`:312`)
- `AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:` 64 ghost markers + the new slave vs `{pet, slave}` (`:337`)
- `AssertionError [ERR_ASSERTION]: a corrupt roster never throws and matches no marker` actual `{ 'slave:x': 2, 'beast:beast_molossian_hound': 3 }`, expected `{}` (`:357`)

**Save compatibility / repair.** `campaign.arenaTraining` is an existing optional `Record<string, number>`; no field or id changed. `normalizeCampaign` (via the wrapper) is the repair path: stale keys drop, valid cycles for living roster fighters stay, corrupt values (negative, NaN, strings, arrays, non-object) read as `{}`. Repair is covered by test 4 plus the normalizer test 2 and the pre-existing tests in `arenaTraining.test.ts` and `saveSystem*.test.ts`. `normalizeArenaTraining(raw)` without a campaign still caps at 64, so DOCS/source-pins that call it bare keep the documented legacy contract.

## 5. Save compatibility statement (all three findings)

- **New `CampaignState` fields:** none. `CampaignState` was not edited by SYSTEMS. No top-level field was added, so no new normalizer entry is required; the exhaustive normalizer registry in `saveSystem.ts` still type-checks.
- **Persisted ids renamed:** none. Fighter keys remain `<kind>:<id>` (`beast:`/`hybrid:` → `beast:`, `slave:`, `child:`, `spouse:`, `ally:`, `foe:`); `remains` ids, `raceCareers` keys, `cursusChampionship` keys, `arenaFallen` keys unchanged.
- **Old saves:** load unchanged; the only normalizer behaviour change is that `arenaTraining` is now cross-checked against the roster and drops orphan keys instead of truncating at 64 valid keys. `arenaTraining: undefined/null/array` still reads as `{}`.
- **Repair tests:** `RF-2 repair: a corrupt roster reads as empty in the roster-aware normalizer; save loads drop orphan markers` (`arenaTraining.test.ts:348`); existing save-system round-trip tests in the full suite also pass.

## 6. Documentation / parity hand-offs for DOCS (SYSTEMS did not edit these files)

Current code anchors (HEAD `ba28d8e` + SYSTEMS changes; line numbers after the edits):

| File | Anchor | What changed |
|---|---|---|
| `src/game/raceEngine.ts` | `:955` | `removeRacerEntity(campaign, entrant, cause?)`; optional cause defaults keep the old strings (`'decapitated at the Ludi Cursus'`, `'killed at the Ludi Cursus'`) |
| `src/game/raceEngine.ts` | `:1965-1970` | `hazardDeaths` loop calling `removeRacerEntity(settledRoster, hazardDead, 'killed by a hazard at the Ludi Cursus')` |
| `src/game/raceEngine.ts` | `:2002` | returned `state` spreads `...settledRoster` |
| `src/game/raceEngine.ts` | `:1073` | `decapitate` call unchanged, passes no cause |
| `src/game/strategyEngine.ts` | `:3722-3728` | `withFallenRemoved` loop in `applyArenaOutcomePost`, before `applyArenaWounds(withFallenRemoved, outcome)`; `withCareers` now follows at `:3730` |
| `src/game/strategyEngine.ts` | `:3747-3787` | new exported `removeFallenHouseFighter(campaign, fighterKey, cause = 'slain on the sand')` (line 3754) |
| `src/game/strategyEngine.ts` | `:3911-3924` | spectator branch untouched, cause `'slain in a spectacle fight on the sand'` |
| `src/game/arenaTraining.ts` | `:62-75` | `normalizeArenaTraining(value, campaign?)` roster-aware, no living-marker cap; bare call keeps `ARENA_TRAINING_LIMIT` = 64 |
| `src/game/arenaTraining.ts` | `:118-124` | `trainingCandidateKeys` |
| `src/game/arenaTraining.ts` | `:173-233` | `trainArenaFighter`; eviction block deleted, map built with `normalizeArenaTraining(campaign.arenaTraining, campaign)` at `:217` |
| `src/game/saveSystem.ts` | `:1145` | `arenaTraining: (value, raw) => normalizeArenaTraining(value, raw),` |

### 6.1 Parity source pins that must move (currently red in the full suite — all in `src/game/docParityRegistry.test.ts`, out of SYSTEMS scope)

1. **`arena-diplomacy-impressions`** — assertion at `docParityRegistry.test.ts:6927`, regex literal at `:6929`. Replace `applyArenaWounds\(settled, outcome\)` with `applyArenaWounds\(withFallenRemoved, outcome\)` inside the settlement-chain regex; the rest (`withWounds` → `withCareers` → `withRivals` → `withFallen` → `applyArenaDiplomacy`) still matches in order within the same character budgets (verified against the new source with a node regex check).
2. **`arena-wounds-sand-remembers`** — pin at `docParityRegistry.test.ts:7097`: `/applyArenaWounds\(settled, outcome\)/` → `/applyArenaWounds\(withFallenRemoved, outcome\)/`. (This row's other pins — `tickArenaWounds(afterCycle)`, `arenaWounds: (value) => normalizeArenaWounds(value)` — are unchanged and still pass.)
3. **`arena-training-yard`** — pin at `docParityRegistry.test.ts:7926`: `/arenaTraining: \(value\) => normalizeArenaTraining\(value\)/` → `/arenaTraining: \(value, raw\) => normalizeArenaTraining\(value, raw\)/`.
4. Registry notes mentioned in the contract (`docParityRegistry.test.ts:2512`, `:2569`) and the `docs.test.ts` Wave 86 check / `DOCUMENTATION.md` Wave 86 bullet are DOCS-owned; SYSTEMS changed neither file.

### 6.2 `doctrine/arena-breeding-gambling.md` — sentences that are now stale or need the new behaviour

- **`:475` (Training Yard — *Save* bullet):** currently "normalized by `normalizeArenaTraining` (non-negative integers, `64`-entry cap); old saves read as never trained." Needs: roster-aware normalizer — orphan keys drop, no length cap for living fighters (a Ludus of 66+ living fighters keeps every paid marker), a bare call without a campaign keeps the 64-entry cap, `saveSystem.ts` forwards the raw campaign, and `trainArenaFighter` no longer evicts the oldest cycle. Mention `ARENA_TRAINING_LIMIT` (`64`) is still the constant used by the bare/legacy call.
- **`:479` (Wall of Names opening sentence):** "when a house fighter falls, it leaves the roster" — now enforced on every arena card, not only spectator bouts. Add: `applyArenaOutcomePost` loops `outcome.arenaFighters` with `survived === false` through the exported idempotent `removeFallenHouseFighter(campaign, fighterKey, cause = 'slain on the sand')` before `applyArenaWounds`; it removes the pet/slave/heir/consort, clears `activePetId`/`activeSlaveId` (consort also `spouseState: null`) and queues one `remains` record with `cause: 'slain on the sand'`; repeat calls / the spectator branch's own removal are no-ops (same reference, one body); `ally:*`, `foe:*` and unknown keys are no-ops. The Wall snapshot, career bout/loss and the loadout/training/wound prune happen after removal and still work.
- **`:499` (Release on fall):** pruning text still true; add that the roster removal now precedes the careers/Wall snapshot chain (the Wall/career rows are built from `outcome.arenaFighters`, not from the roster, so the fallen fighter still gets its bout, byname and Wall row).
- **`:803` (race overlay interventions paragraph):** "Hazard maulings and overdose collapses remove a racer from that race only; **Decapitate** and **Familicide** remove the victim from the realm and queue every household victim for the **Libitinarius**…" — stale for hazard deaths. RF-3: each `hazardDead` entrant (alive === false in the settled race and not already eulogised) is now removed through `removeRacerEntity(settledRoster, hazardDead, 'killed by a hazard at the Ludi Cursus')`: a household slave/heir/consort/pet leaves the realm, its active slot is cleared, one `remains` record is queued with cause `'killed by a hazard at the Ludi Cursus'` (pet records keep `location: 'the circus track'`), and the eulogy is still written. Rival entrants leave the track only, with no remains record. Decapitation/familicide causes are unchanged (`'decapitated at the Ludi Cursus'`, `'killed at the Ludi Cursus'`). Overdose-collapse handling was not changed by this task — DOCS should re-word the sentence to separate hazard maulings from overdose or verify overdose in `raceEngine.ts` before keeping that clause.
- **`:821` (Cursus standings):** the standings rule is unchanged ("the fallen stays on the board with its points and can still be crowned"), but a hazard-killed champion now leaves the roster and keeps the championship slot only until a successor is nominated: `startRace` with the dead champion is refused (`… can no longer run. Nominate a successor before Round 2.`) and `nominateCursusChampion(campaign, livingKey)` succeeds. A living successor from `listRaceEntrants` is required for Round 2. Suggested doc sentence in §4 near the dead-rival replacement text.
- **Per contract D1–D6:** each finding described once in the guide (not duplicated across DOCUMENTATION.md and the guide), with the literal phrases the contract requires (canonical route matching + 512 cap parity row closure, the RF-3 cause string `'killed by a hazard at the Ludi Cursus'`, the RF-1 cause `'slain on the sand'` and `withFallenRemoved` pin, the roster-aware normalizer + `(value, raw)` wrapper, the V-1 wording fix and Wave 86 bullets). The values above are the exact code facts to quote.

## 7. Commands run and results

| Command | Exit | Evidence |
|---|---|---|
| `./node_modules/.bin/tsx --test --test-name-pattern "RF-3" src/game/raceEngine.test.ts` (pre-fix) | 1 | tests 5 / pass 0 / fail 5 (red assertions quoted in §2) |
| `./node_modules/.bin/tsx --test src/game/arenaRetinueDeath.test.ts` (pre-fix) | 1 | tests 5 / pass 0 / fail 5 (red assertions quoted in §3) |
| `./node_modules/.bin/tsx --test --test-name-pattern "RF-2" src/game/arenaTraining.test.ts` (pre-fix) | 1 | tests 4 / pass 0 / fail 4 (red assertions quoted in §4) |
| `./node_modules/.bin/tsx --test src/game/arenaRetinueDeath.test.ts src/game/arenaTraining.test.ts src/game/raceEngine.test.ts` (post-fix) | 0 | **tests 68 / pass 68 / fail 0** (per file: 5/5, 14/14, 49/49) |
| `npm run lint` (`./node_modules/.bin/tsc --noEmit`) | 0 | clean, no diagnostics |
| `npm test` (`tsx --test src/game/*.test.ts`) | 1 | **tests 2428 / pass 2424 / fail 4** — the 4 failures are the out-of-scope doc-parity source pins below; no production or logic test fails |

Full-suite failures after the change (all in `src/game/docParityRegistry.test.ts`, DOCS-owned, to be fixed by the DOCS task per contract D):

- `doc parity: arena-diplomacy-impressions` — `AssertionError: only graded arena outcomes move the relation ledger`, `docParityRegistry.test.ts:6927` (expects the old `applyArenaWounds(settled, outcome)` chain)
- `doc parity: arena-wounds-sand-remembers` — `The input did not match the regular expression /applyArenaWounds\(settled, outcome\)/`, `docParityRegistry.test.ts:7097` (listed twice by the runner — same pin)
- `doc parity: arena-training-yard` — `The input did not match the regular expression /arenaTraining: \(value\) => normalizeArenaTraining\(value\)/`, `docParityRegistry.test.ts:7926`

These four are not logic regressions: the new code makes the documented old pins false and the contract assigns moving them to DOCS. A node regex check confirmed the three replacement regexes in §6.1 match the new source, so the DOCS task can close them without further source changes. Baseline test count at contract time was 2376 (all passing); the current 2428 includes +11 net tests from SYSTEMS (12 new, 1 obsolete replaced) and tests added concurrently by other streams.

**Tree audit.** `git status --porcelain` shows many files modified by other streams (shared tree, including `saveSystem.ts` and `strategyEngine.ts` with unrelated pre-existing edits). SYSTEMS wrote only the eight paths listed at the top; no file in `server.ts`, `src/components/`, `src/App.tsx`, `docs/**` (except this log), `DOCUMENTATION.md`, `tests/e2e/`, `docParityRegistry.ts`, `docParityRegistry.test.ts` or `docs.test.ts`. No git state-changing command was run.

## 8. Remaining risks / notes for review

- The `npm test` exit code is 1 until DOCS moves the three pins in §6.1 (four test failures, all doc-parity rows). Everything else is green: 2424 other tests pass, including all 68 tests in the three touched/added files and the save-system suite.
- `stats` of other streams in the shared tree may change the full-suite count again; the SYSTEMS-owned test counts are 68/68 in the three files.
- The `applyArenaFallen`/`recordArenaCareers` flow still reads `outcome.arenaFighters`, not the roster, so the Wall/career snapshot is unchanged by the earlier removal; if a future change makes `recordArenaCareers` look up the roster it must use the reported name instead.
- RF-4 (arena gear/training/honour/wounds pruning & caps), RF-5, RF-6, RF-7 remain deferred by the contract and were not touched.

# Iteration 4 — Review round 2 (SYSTEMS): RF-1, RF-2 and RF-3 remain implemented to contract on the current bytes

- **Reviewer:** `reviewer` (t13, attempt `db3c9a9b-1986-4cd0-8a57-0c1f057a9b98`), independent of t3.
- **Reviewed task:** t3 — Implementation (SYSTEMS): accepted Iteration 4 arena/save findings.
- **Why a second round:** the round-1 SYSTEMS verdict (t7, `review-systems-r1.md`) was recorded before peer
  streams edited `src/game/strategyEngine.ts` and `src/game/saveSystem.ts`, and before DOCS repairs t11/t12
  changed guide paragraphs and parity pins. This report re-binds the same verdict to the bytes now in the tree.
- **Date / tree:** 2026-12-23 23:04–23:11 CET, HEAD `ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b` (unchanged;
  no commit), 184 `git status` entries. Read-only on product code: the only file written by this review is this
  report (probe scripts live under `/tmp/review-t13/`).
- **Read:** `01-rf-revalidation.md`, `02-iteration-contracts.md`, `impl-systems.md`, `04-ui.md`,
  `07-verification-report.md`, the current RF regions of `src/game/strategyEngine.ts`,
  `src/game/arenaTraining.ts`, `src/game/saveSystem.ts`, `src/game/raceEngine.ts`, and the RF tests
  (`arenaRetinueDeath.test.ts`, `arenaTraining.test.ts`, `raceEngine.test.ts`).

## Verdict: **pass** — no blocking findings; RF-1 / RF-2 / RF-3 are intact at the current lines and still
behave; focused RF suites, docs/parity suites and an independent engine probe pass on the current bytes

## 1. Current anchors (re-read in the working tree; line numbers as of this review)

| Finding | Behaviour | Current anchors |
|---|---|---|
| RF-3 | `resolveRace` sweeps each hazard-dead house racer through `removeRacerEntity(..., 'killed by a hazard at the Ludi Cursus')` and spreads `settledRoster` | `src/game/raceEngine.ts:955-976` (helper, optional `cause`, `rival:` skipped at `:958`, beast/hybrid `recordRemains` at `:966-971`), `:1962-1964` (`hazardDeaths`), `:1967-1970` (loop), `:2002` (`...settledRoster`); successor guard `nominateCursusChampion` `:708`, `:718`, `startRace` refusal `:809` |
| RF-1 | exported idempotent `removeFallenHouseFighter`; `applyArenaOutcomePost` loops `survived === false` reports into `withFallenRemoved` before `applyArenaWounds(withFallenRemoved, outcome)` | `src/game/strategyEngine.ts:3719-3728`, helper `:3754-3787` |
| RF-2 | roster-aware `normalizeArenaTraining(value, campaign?)`; bare call keeps the 64 cap; no eviction on training write; `saveSystem` wrapper forwards `(value, raw)` | `src/game/arenaTraining.ts:22`, `:62-75`, `:193`, `:217`; `src/game/saveSystem.ts:1151`, caller `:1390` |

The peer edits since round 1 only moved lines: the save wrapper is now at `saveSystem.ts:1151` (was `:1145`),
its caller at `:1390`, and the arena-training guard message at `:193` (was `:189`). The logic read in round 1 is
unchanged:
- `raceEngine.ts:1967-1970` — `let settledRoster: CampaignState = campaign; for (const hazardDead of hazardDeaths)
  settledRoster = removeRacerEntity(settledRoster, hazardDead, 'killed by a hazard at the Ludi Cursus');`
  with `...settledRoster` the first spread at `:2002`; `removeRacerEntity` still defaults to
  `'decapitated at the Ludi Cursus'` (beast/hybrid, location `'the circus track'`) and `'killed at the Ludi
  Cursus'` (child/spouse/slave) when `cause` is omitted, and skips `rival:*`.
- `strategyEngine.ts:3719-3727` — the `withFallenRemoved` loop over `outcome.arenaFighters`
  (`report && report.survived === false && typeof report.fighterKey === 'string'`), then `:3728`
  `const withWounds = applyArenaWounds(withFallenRemoved, outcome);`; the downstream ledger/Wall/career chain is
  unchanged. `removeFallenHouseFighter(campaign, fighterKey, cause = 'slain on the sand')` at `:3754` still
  handles beast/hybrid (`pets` filter, `activePetId` cleared only when matching, one `recordRemains` with
  `kind: 'other'`), slave (`consumeSentient(..., 'slave', cause)`), child (`'heir'`), spouse (plus
  `spouseState: null`), and returns the same campaign for unknown/ally/foe/malformed keys.
- `arenaTraining.ts:62` — `normalizeArenaTraining(value: unknown, campaign?: CampaignState)`: cap applies only
  `if (!owned && Object.keys(out).length >= ARENA_TRAINING_LIMIT) break;` (`:67`) and foreign keys are dropped
  `if (owned && !owned.has(key)) continue;` (`:71`); `:217` seeds from
  `normalizeArenaTraining(campaign.arenaTraining, campaign)` and writes `training[fighterKey] = campaign.cycle`
  with no eviction block; `:193` refuses a repeated same-cycle session with the same state reference.
  `saveSystem.ts:1151` is `arenaTraining: (value, raw) => normalizeArenaTraining(value, raw),` and `:1390`
  invokes every normalizer with `(cloned[key], cloned)`.

## 2. Fresh verification on the current bytes

### 2.1 Focused RF suites (exit 0)
`./node_modules/.bin/tsx --test src/game/arenaRetinueDeath.test.ts src/game/arenaTraining.test.ts src/game/raceEngine.test.ts`
→ **68 tests / 68 pass / 0 fail** (212.9 ms).
`--test-name-pattern "RF-"` on the same three suites → **14 tests / 14 pass / 0 fail**.
`./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts` → **180 tests / 180 pass /
0 fail** (the parity pins moved by t5/t11 still hold on this tree).

### 2.2 Independent engine probe — `/tmp/review-t13/probe.mts` (exit 0, **60 assertions**)
Written from scratch against the public APIs (`applyCombatOutcome`, `createCombatEncounter`,
`buildCombatOutcome`, `removeFallenHouseFighter`, `normalizeArenaTraining`, `arenaTrainingOptions`,
`trainArenaFighter`, `saveGameToSlot`/`loadGameFromSlot`, `startRace`, `resolveRace`, `interveneInRace`,
`proclaimCursusChampionship`, `nominateCursusChampion`, `listRaceEntrants`); not the implementer's tests.

- **RF-1 (pet, victory):** a real `gladiator_games` card with the pet at 0 HP reports `survived: false`; after
  `applyCombatOutcome` the pet is gone from `pets`, `activePetId === null`, the Wall key is present, the training
  marker is pruned, the loadout key is released, `arenaTrainingOptions` no longer offers it, a fresh card no
  longer fields it, boons are `ARENA_BOON_ZERO`, and exactly one remains exists with cause `'slain on the sand'`,
  kind `'other'`. `removeFallenHouseFighter(next, key) === next` (idempotent); ally/foe/malformed keys return the
  same reference.
- **RF-1 (slave, victory):** the active slave `Gannicus` falls: leaves `slaves`, `activeSlaveId === null`, Wall
  carved, one remains `kind: 'slave'`, cause `'slain on the sand'`; career row still recorded (ordering: removal
  before wounds does not lose the fatal bout).
- **RF-2:** bare `normalizeArenaTraining(value)` on a 70-marker map returns 64 keys; with the 70-roster campaign
  it returns all 70 and drops orphan markers. Training the 70th fighter writes the marker with no eviction and
  charges its cost; repeating is refused with the same state reference and the `already trained this cycle`
  message. A full-yard cycle (71 options = 70 slaves + the pet; each level 1 at 30 DA) charged exactly
  **2130 DA** (5000 → 2870), wrote 71 markers, did not move any earlier marker and left `slave_bulk_0` at cycle 4.
- **RF-2 save round-trip:** `saveGameToSlot` / `loadGameFromSlot` with an in-memory StorageLike reloads 71
  markers, 70 slaves and `dinarii` 2870, deep-equal to `normalizeCampaign` of the pre-save state.
- **RF-3:** the hazardous Cursus fixture kills the slow active slave by a hazard: removed from the roster,
  `activeSlaveId` cleared, `listRaceEntrants` no longer offers it, `startRace` on it is refused, exactly one
  remains with cause `'killed by a hazard at the Ludi Cursus'`, the eulogy is written, and `raceCareers` counts
  the fatal race (`races: 1, wins: 0`). The dead rival leaves no remains. Decapitation (no `cause`) keeps
  `'decapitated at the Ludi Cursus'`, removes the beast from `pets`, and a resolved race adds no second body.
- **RF-3 dead Cursus champion:** the proclaimed champion dies by a hazard in round 1 and leaves the roster;
  round 2 is refused with the literal `"<name> can no longer run. Nominate a successor before Round 2."`; a
  living successor is offered by `listRaceEntrants`, `nominateCursusChampion` accepts it, and the successor
  starts round 2 (`ok: true`).

### 2.3 Red proof (covering tests fail without the change)
The RF test files are unchanged since round 1: `src/game/arenaRetinueDeath.test.ts` mtime 21:43:00,
`src/game/arenaTraining.test.ts` 21:36:42, `src/game/raceEngine.test.ts` 21:40:06 (the source edits by peers
are 22:43:38 / 22:43:51 on `strategyEngine.ts` / `saveSystem.ts`, unrelated to the tests). Round 1's red proof
(`/tmp/review-t7/predict`, a copy with the team's RF hunks surgically reversed: **14 RF tests / 14 fail**) still
describes these identical test bytes; the probe above additionally re-exercised the behaviour end-to-end on the
current tree.

## 3. Save compatibility, scope and non-goals

- **Save compatibility:** the accepted fixes add no `CampaignState` field and rename no persisted id. The only
  API change is the optional second parameter of `normalizeArenaTraining` (bare call keeps the 64 cap for
  legacy arithmetic), and `saveSystem` now passes the raw object so current rosters above 64 keep their
  markers. The round-trip probe confirms `arenaTraining` survives save/load with roster-aware pruning (71
  markers), `dinarii`/`slaves` unchanged, and `normalizeCampaign` output equals the reloaded save. (Legacy v2
  load and legacy >64 maps were exercised by the t6 verification on the same code path and are untouched by the
  peer edits.)
- **Scope / non-goals:** t3's report lists only `strategyEngine.ts`, `arenaTraining.ts`, `saveSystem.ts`,
  `raceEngine.ts`, the three RF test files and its log; no dependency changes (`package.json`/lock clean), no
  UI (`src/components/**` untouched, UI task t4 was a documented no-op), no server edits, no docs edits by the
  implementer. Peer edits moved lines in the four source files but not the RF behaviour; t3's hunks at the
  current anchors read as reviewed above. HEAD is unchanged (`ba28d8e`) and nothing was committed.

## 4. Acceptance criteria

| Criterion | Result |
|---|---|
| Current source at HEAD ba28d8e still contains RF-1/RF-2/RF-3 behaviour, anchors checked against current line numbers | **passed** — §1 table re-read in the working tree |
| Fresh focused RF suites and an independent engine probe pass on current bytes | **passed** — 68/68 (14/14 RF-named), probe 60/60 assertions exit 0; docs/parity 180/180 |
| Report written with verdict pass only if no blocking findings | **passed** — this report; no blocking findings |

## 5. Observations (non-blocking)

- **N-1 (anchor drift)** — peer edits after round 1 moved the save wrapper `saveSystem.ts:1145 → :1151`, its
  caller `:1390`, and the arena-training refusal message `arenaTraining.ts:189 → :193`. Any citation to the
  round-1 report should use the lines in §1.
- **N-2 (probe fixture arithmetic)** — a full yard cycle offers 71 fighters (70 slaves + the pet) at 30 DA
  each = 2130 DA, not 70 × 30; my first probe expectation was wrong and was corrected in the probe, not in the
  product. The implementer's tests pin single-session costs (30 DA) and the 70th-session cost.
- **N-3 (red proof provenance)** — the fresh probe does not re-run the reversed-hunk copy; the red proof is
  round 1's, valid because the test files' mtimes predate the peer edits and are unchanged. The focused suites
  pass on the current bytes.
- **N-4 (docs repair)** — the t11 guide corrections and t12 docs review are outside t3; the guide now describes
  the former champion's standing-row reset and the familicide cause string accurately, and the parity suite
  (180 tests) passes on this tree.

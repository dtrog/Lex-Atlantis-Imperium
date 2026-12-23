# Iteration 4 — Review round 1 (SYSTEMS): t3 implements RF-1, RF-2 and RF-3 to the letter

- **Reviewer:** `reviewer` (t7, attempt `67623158-43c5-4d71-a170-9bee0f280252`), independent of t3.
- **Reviewed task:** t3 — Implementation (SYSTEMS): accepted Iteration 4 arena/save findings (the attempt report
  gives no attempt id; author `systems-engineer`).
- **Date / tree:** 2026-12-23 22:33–22:46 CET, HEAD `ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b` (unchanged
  before/after; no commit was made), shared working tree moving under parallel peer streams (95 → 99 status
  entries during the review). Read-only on product code: the only file written by this review is this report.
- **Read:** `01-rf-revalidation.md`, `02-iteration-contracts.md` (RF-1/RF-2/RF-3 accepted blocks, §5 ownership,
  §6 non-goals), `impl-systems.md` (= `03-systems.md`), `07-verification-report.md`, the working-tree diff of
  `src/game/strategyEngine.ts`, `src/game/arenaTraining.ts`, `src/game/saveSystem.ts`, `src/game/raceEngine.ts`
  and their tests (`arenaRetinueDeath.test.ts`, `arenaTraining.test.ts`, `raceEngine.test.ts`).

## Verdict: **pass** — every accepted finding is implemented to the contract's letter; covering tests are red
without the change; save compatibility and non-goals hold; no regression to arena/Cursus behaviour

No findings require revision. Observations O-1..O-5 are informational only.

## 1. What the contract obliges

`02-iteration-contracts.md`: three accepted P1 findings (RF-3, RF-1, RF-2) and four deferred (RF-4..RF-7, one
line each, not to be implemented). Accepted fixes are engine-state corrections with no new `CampaignState`
field, no renamed persisted id, no UI obligation, and no dependency or unrelated-refactor allowance.

| Finding | Contract fix (short) | Implemented at (current tree) |
|---|---|---|
| RF-3 | `resolveRace` removes each hazard-dead racer through `removeRacerEntity(campaign, entrant, 'killed by a hazard at the Ludi Cursus')` and spreads the settled roster | `src/game/raceEngine.ts:955`, `:1967-1970`, `:2002` |
| RF-1 | exported idempotent `removeFallenHouseFighter(campaign, fighterKey, cause = 'slain on the sand')`; `applyArenaOutcomePost` loops `outcome.arenaFighters` with `survived === false` before `applyArenaWounds` | `src/game/strategyEngine.ts:3719-3728`, `:3748-3790` |
| RF-2 | roster-aware `normalizeArenaTraining(value, campaign?)` (bare call keeps the 64 cap), `trainArenaFighter` never evicts, `saveSystem` forwards `(value, raw)` | `src/game/arenaTraining.ts:62-75`, `:118-124`, `:217`; `src/game/saveSystem.ts:1145` |

## 2. RF-3 — Ludi Cursus hazard deaths leave the roster

- `removeRacerEntity(campaign: CampaignState, entrant: RaceEntrant, cause?: string)` (`raceEngine.ts:955`) keeps
  the old defaults byte-identical (`'decapitated at the Ludi Cursus'` for beast/hybrid, `'killed at the Ludi
  Cursus'` for sentient targets) and still refuses `rival:` keys.
- `resolveRace` builds `let settledRoster: CampaignState = campaign;` and, for each `hazardDeaths` entry, calls
  `removeRacerEntity(settledRoster, hazardDead, 'killed by a hazard at the Ludi Cursus')` (`:1967-1970`); the
  returned state's first spread is `...settledRoster` (`:2002`), every other expression unchanged. The
  decapitate/familicide actions and the eulogy filter were not touched.
- Behaviour read and confirmed (cover tests + my probe): a hellhound-killed slave leaves `slaves`,
  `activeSlaveId` is cleared, `listRaceEntrants` no longer offers it, exactly one Libitinarius body with cause
  `'killed by a hazard at the Ludi Cursus'`, eulogy and `raceCareers` row stay, a second `startRace` is refused
  with the same state reference; the killed active pet leaves `pets`/`activePetId` with one body (`kind
  'other'`, location `'the circus track'`); rival deaths add no body; a decapitated pet keeps its own cause and
  no second body; a dead Cursus champion blocks Round 2 with `"… can no longer run. Nominate a successor before
  Round 2."` until `nominateCursusChampion` names a living entrant, and the settled championship object is not
  mutated.

## 3. RF-1 — a fallen house fighter leaves the roster

- `strategyEngine.ts:3719-3728`: after the ledger/season block, `withFallenRemoved` loops every
  `outcome.arenaFighters` report with `report && report.survived === false && typeof report.fighterKey ===
  'string'` and calls `removeFallenHouseFighter`; `applyArenaWounds(withFallenRemoved, outcome)` replaces the
  old `settled` argument; the downstream chain (`recordArenaCareers` → `recordArenaRivals` →
  `recordArenaFallen` → diplomacy → humiliation deed → `recordArenaSeasonBout`) is untouched.
- `strategyEngine.ts:3754`: exported pure helper, `cause = 'slain on the sand'` default. I read each branch:
  malformed/empty keys return the same reference; absent fighters return the same reference; `beast:`/`hybrid:`
  filters `pets`, clears `activePetId` only when it was the fallen id, and records `{name: pet.name || id,
  kind: 'other', cause}`; `slave:` uses `consumeSentient(campaign, id, 'slave', cause)`; `child:` uses
  `consumeSentient(..., 'heir', cause)`; `spouse:` requires `dynasty.spouseAgentId === id` and returns
  `{ ...consumeSentient(..., 'spouse', cause), spouseState: null }`; `ally:*`, `foe:*` and unknown kinds return
  the campaign. Because the spectator branch of `applyCombatOutcomeBase` already removed its own fighter, the
  loop is a no-op there — the implementer's T5 pins exactly one body from a spectator card.
- Not changed: `combatEngine.ts` (`survived: unit.hp > 0`), `arenaFallen.ts`, `arenaHonour.ts`,
  `arenaWounds.ts`, UI. Wall snapshot and career rows still read the outcome report, so the fatal bout still
  counts on the Wall (T1: wins 5, bouts 7, byname "the Crowd's Own"). My probe additionally exercised the two
  helper branches the implementer's tests do not: `child:<heir>` removes the heir with one `kind: 'heir'` body,
  and `spouse:<agentId>` clears `spouseAgentId` and `spouseState` with one `kind: 'spouse'` body.

## 4. RF-2 — no eviction at the training cap, no double charge

- `normalizeArenaTraining(value, campaign?)` (`arenaTraining.ts:62`): with no campaign it is validate-then-cap
  at `ARENA_TRAINING_LIMIT` (64) exactly as before; with a campaign `owned = trainingCandidateKeys(campaign)`
  (the keys `trainArenaFighter`/`arenaTrainingOptions` can actually train: active **tamed** beast, present
  consort, heirs, living slaves) and there is no length cap, orphan keys are dropped. `trainingCandidates` now
  guards `pets`, `autonomousAgents`, `dynasty.heirs`, `slaves` with `Array.isArray` (contract-requested), so a
  corrupt roster reads as empty instead of throwing.
- `trainArenaFighter` (`:217`): the eviction block is deleted; the map is built with
  `normalizeArenaTraining(campaign.arenaTraining, campaign)` and then writes the paid marker. Refusal paths
  (unknown fighter, already trained this cycle, short purse) are byte-identical, return `state: campaign` and
  are checked before any charge — so a repeat never charges again.
- `saveSystem.ts:1145` wrapper forwards `(value, raw)`; the call site `saveSystem.ts:1384` passes
  `CAMPAIGN_FIELD_NORMALIZERS[key](cloned[key], cloned)`, so `normalizeCampaign` gets the roster-aware pass.
- Behaviour read and confirmed: 66 trainable fighters (65 slaves + active hound) all train in one cycle for
  exactly 66 × 30 DA, 66 markers survive, a repeat is refused with the same state reference and no charge;
  70 slaves + hound (71) in my probe likewise yields 71 markers and 1,000,000 − 71 × 30; a bare normalizer call
  still caps at 64; 64 stale `slave:ghost_*` keys plus the current-cycle pet marker drop the ghosts, keep the
  pet marker and write the fresh session (map exactly two keys); a reload through `normalizeCampaign` keeps
  all living markers and drops `slave:ghost`; a corrupt roster (`pets: {}`, `slaves: {}`, …) returns `{}`.

## 5. Red proof — the covering tests fail without the change

Independent red copy at `/tmp/review-t7/predict` (not the working tree; product files untouched):

- `src/game/raceEngine.ts` and `src/game/arenaTraining.ts` restored to HEAD bytes (`git show
  HEAD:…`; both files were cold, so HEAD = pre-fix bytes).
- `src/game/strategyEngine.ts`: only the team hunks reversed — the `withFallenRemoved` loop replaced by
  `const withWounds = applyArenaWounds(settled, outcome);` and the `removeFallenHouseFighter` helper removed
  (peer-stream hunks in the same file left in place).
- `src/game/saveSystem.ts`: only the wrapper reversed to `arenaTraining: (value) =>
  normalizeArenaTraining(value),` (peer hunks left in place).

Command: `./node_modules/.bin/tsx --test --test-name-pattern "RF-" src/game/arenaRetinueDeath.test.ts
src/game/arenaTraining.test.ts src/game/raceEngine.test.ts` (cwd `/tmp/review-t7/predict`, node_modules
symlinked to the repo).

Result: **14 tests, 14 fail, exit 1** (5 RF-1, 4 RF-2, 5 RF-3). First failing assertion per test:

| Test | Failure on the pre-fix copy |
|---|---|
| RF-1 pet victory | `the fallen pet leaves pets` |
| RF-1 slave victory | `the fallen slave leaves slaves` |
| RF-1 pet defeat | `the fallen pet leaves pets on a defeat too` |
| RF-1 controls | `TypeError … strategyEngine.removeFallenHouseFighter is not a function` |
| RF-1 idempotence | `TypeError … strategyEngine.removeFallenHouseFighter is not a function` |
| RF-2 66-train cycle | `every paid marker survives; none is evicted` |
| RF-2 roster-aware normalizer | `all 66 living markers, no orphans` |
| RF-2 stale markers | `Expected values to be strictly deep-equal` (ghosts kept) |
| RF-2 repair | `a corrupt roster never throws and matches no marker` |
| RF-3 slave | `the dead slave leaves the roster` |
| RF-3 pet | `the dead pet leaves pets` |
| RF-3 controls | `slave:slave_slow was removed from the roster` |
| RF-3 decapitation regression | `the hazard-killed slave gets one body` |
| RF-3 Cursus champion | `the dead champion leaves the roster` |

This reproduces (independently of t6's `/tmp/i4-verify/prefix2`) that every covering test — including the
repair and control/regression tests — is red without the team hunks, and that the suite is not passing for an
unrelated reason.

## 6. Independent probes (fresh fixtures, not the implementer's tests)

`/tmp/review-t7/probe.ts` (run with the repo's `tsx`; exit 0, output `RF-1 probe OK`, `RF-2 probe OK`,
`RF-3 probe OK`, `save-compat probe OK`, `DONE`):

- **RF-1** — real `gladiator_games` victory built from `createCombatEncounter` with only the pet zeroed: pet
  leaves `pets`, `activePetId` → null, Wall key present, `arenaTraining` marker and `arenaWeaponLoadouts`
  entry released, exactly one remains `slain on the sand`, `removeFallenHouseFighter` on the settled campaign
  returns the same reference, `foe:1` returns the same reference, heir branch removes the heir with a
  `kind: 'heir'` body, spouse branch clears `spouseAgentId`/`spouseState` with a `kind: 'spouse'` body.
- **RF-2** — 70 slaves + active hound, 71 trainable: all train, 71 markers, charge exactly 71 × 30, repeat
  refused with the same state reference, `normalizeCampaign` after reload keeps 71 and drops `slave:ghost`,
  bare `normalizeArenaTraining` returns 64.
- **RF-3** — slow slave with `startRace(..., true)` + `resolveRace`: dead slave leaves `slaves`, active id
  cleared, not re-entered, one body with the hazard cause; dead rival names have no body; career row kept; a
  second `startRace` is refused with the same state reference.
- **Save compatibility** — a campaign object with `arenaTraining` deleted loads through `normalizeCampaign`
  with `arenaTraining: {}`; a map holding a living marker plus `slave:ghost` repairs to the living marker only.

## 7. Save compatibility

- **No new persisted field** from t3: `git diff HEAD -- src/game/types.ts` shows arena-related change only the
  pre-existing peer `arenaDestabilisation` field (unrelated to RF-1/2/3); no arena field added, no id renamed.
  `implementation log` §5 and `07-verification-report.md` agree (types.ts diff is peer-only).
- **Old saves load**: missing `arenaTraining` normalizes to `{}` (probe); legacy v2 record without arena
  fields loads (t6 `probe-save.ts`, report §4). The roster-aware normalizer's only load-time behaviour change
  is dropping markers whose fighter is no longer on the roster and not capping living markers — the
  contract's RF-2 semantics, with a repair test (`arenaTraining.test.ts:348`) plus my probe.
- **Repair test**: corrupt rosters read as empty in `normalizeArenaTraining(map, corrupt)` and
  `normalizeCampaign` drops orphan markers; both are red pre-fix (table above).
- **No persisted id renamed**: no key-prefix (`beast:`/`hybrid:`/`spouse:`/`child:`/`slave:`/`ally:`) or
  save-field name changed; `removeRacerEntity`/`removeFallenHouseFighter` consume the existing keys.
- Round-trip: t6 `probe-save.ts` reports deep-equal `normalizeCampaign`, remains/careers/lastRace/pets/
  activePetId preserved; 67 markers → 64 living after save/load (dead fighters' orphan markers pruned).

## 8. Scope, non-goals, regression

- **No new dependency**: `git diff HEAD --stat -- package.json package-lock.json bun.lock` is empty.
- **Nothing committed / no history rewrite**: `git log -1` is `ba28d8e` before and after; tree dirty as
  reported.
- **Scope of t3**: the team-attributable hunks are confined to `src/game/raceEngine.ts`, `arenaTraining.ts`,
  `strategyEngine.ts` (loop + helper only), `saveSystem.ts` (one wrapper line), and the three test files
  (`arenaRetinueDeath.test.ts` new; `arenaTraining.test.ts` — the obsolete eviction test replaced by the RF-2
  tests, existing tests intact; `raceEngine.test.ts` — appended RF-3 block only, `@@ -1622,3 +1622,185 @@`).
  Peer hunks in `strategyEngine.ts` (chancery veil / Madchen / apotheosis stage) and `saveSystem.ts`
  (chanceryVeils) are other streams, as are the other dirty paths in the shared tree.
- **No server/UI/docs edits by the implementer**: `git diff HEAD -- server.ts src/App.tsx
  src/components/PolityView.tsx` contains no RF-1/RF-2/RF-3 symbol (`removeFallenHouseFighter`,
  `normalizeArenaTraining`, hazard sweep) — grep count 0; docs/parity/DOCUMENTATION changes belong to t5 per
  `impl-docs.md`; `impl-systems.md` declares no edits under those paths.
- **No unrelated refactor**: `arenaTraining.ts` diff is RF-2 plus the contracted `Array.isArray` guards and
  `trainingCandidateKeys`; `raceEngine.ts` diff is the optional cause parameter and the hazard sweep; the
  `strategyEngine.ts` / `saveSystem.ts` hunks are the contracted blocks verbatim. Deferred RF-4..RF-7 were not
  implemented (no roster-aware pruning of gear/wounds/honour caps, no UI predicate changes).
- **Regression gates at review time** (current working tree): focused `arenaRetinueDeath.test.ts +
  arenaTraining.test.ts + raceEngine.test.ts` = **68/68 pass** (exit 0); full `npm test` = **2431 tests, 2431
  pass, 0 fail** (22.9 s, exit 0); `npm run lint` (`tsc --noEmit`) exit 0. t6's gates: build exit 0; targeted
  docs/parity 248/248; RF-named 14/14. Decapitation cause, spectator one-body behaviour, eulogy and career
  retention, Cursus succession and existing non-RF tests in the three suites all stay green.

## 9. Acceptance criteria

| Contract acceptance | Status | Evidence |
|---|---|---|
| Each accepted finding spot-checked by reading code and running the covering test (at least two sampled independently) | **pass** | All three: §2–§4 code anchors re-read; focused 68/68 at review time; fresh `/tmp/review-t7/probe.ts` for RF-1, RF-2, RF-3 (exit 0) |
| Tests would fail without the change | **pass** | §5 red copy `/tmp/review-t7/predict`: 14 RF tests, 14 fail, exit 1; first assertion per test tabulated |
| Save compatibility: fields optional/defaulted/repaired + repair test; old saves load; no id renamed | **pass** | §7: no new field; `{}` default / orphan-drop repair test (`arenaTraining.test.ts:348`) red pre-fix; old save probe OK; no id renamed |
| Non-goals: no new deps, no unrelated refactor, no server/UI/docs edits by implementer, nothing committed | **pass** | §8: dep diff empty; HEAD `ba28d8e` unchanged; team hunks confined to engine + tests; no RF symbol in server/App/PolityView diff; deferred findings untouched |

## 10. Observations (non-blocking, no fix required)

- **O-1 (cosmetic)** — `src/game/arenaTraining.test.ts:264` title says "65 living fighters" while the fixture
  is 65 slaves plus the active hound (the test itself asserts `keys.length === 66`); only the title is off by
  the hound.
- **O-2 (robustness note)** — `removeFallenHouseFighter`'s beast branch uses `campaign.pets?.find((p) => p.id
  === id)` without the `p &&` guard that `trainingCandidates` now has. It is only ever fed keys from
  `outcome.arenaFighters`, which `combatEngine` builds from `isLudusFighterKey`-gated player units, and pets
  are normalized on load, so a null list entry cannot reach it through any current caller. No action needed.
- **O-3 (semantics note)** — the roster-aware normalizer makes `arenaTraining` a self-cleaning cache on load:
  any marker whose fighter is not currently on the roster is dropped, and living markers are uncapped. That is
  the contracted RF-2 truth (and documented in the guide); future writers should not treat the map as a
  historical ledger.
- **O-4 (tree movement)** — the shared working tree gained four unrelated peer entries during the review
  (`arenaVerdictCamera*`, `chanceryVeil*`, `madchen*`, doctrine docs); the four reviewed engine files and the
  three test files were unchanged throughout, and the anchors above were re-collected after the test runs.
- **O-5 (documented boundary)** — the RF-3 sweep gives a hazard death with no existing eulogy (the
  dose-collapse racer) the hazard cause string. That asymmetry is pre-existing eulogy behaviour exposed by the
  sweep, recorded as the unresolved mismatch in `05-docs.md` and now stated in the guide; the contract fixes
  the product, not the wording of that boundary, so this is not a defect against t3.

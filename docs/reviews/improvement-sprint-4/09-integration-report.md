# 09 — Iteration 4 integration and sign-off

*Author: `architect` (t10, integration). No product code was written by this task; the only file written is this
report. Date: 2026-12-23 22:52–23:03 CET. Run-time HEAD: `ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b`
(unchanged before and after — the team made no commits, stashes or resets).*

## 0. Verdict

**SHIPPABLE as a working-tree change set; no open review findings; no commits by contract.**

- All three accepted P1 findings (RF-1, RF-2, RF-3) are implemented, independently probed, and red without the
  change. Contracts were not widened: RF-4..RF-7 stayed out.
- UI obligation was a contract-sanctioned **no-op** (t4 documented and justified it; t8 passed it).
- Docs and parity are closed: each accepted finding is documented once in `doctrine/arena-breeding-gambling.md`,
  the deferred Iteration 3 **canonical-route / 512-cap** parity row is extended and asserted, the V-1 wording
  nuance is fixed, and `DOCUMENTATION.md` carries the Wave 87 bullet above Wave 86.
- Reviews: SYSTEMS **pass** (t7), UI **pass** (t8), DOCS round 1 (t9) **needs_revision** with four findings
  (DOC-R1-1..4) → repaired by t11 → round 2 (t12) **pass**, no open findings. The three final surface verdicts
  are all pass; the history is recorded in §6, nothing was papered over.
- Gates on the final tree (22:53–22:56 CET): `npm run lint` exit 0, `npm test` **2460 / 2460 pass, 0 fail**
  exit 0, `npm run build` exit 0. Targeted RF suites 126/126, docs + parity 180/180, RF-named 14/14.
- **E2E tier-1 was attempted and is environment-blocked**: 7 of 126 tests executed, **7 FAIL, 0 PASS**, all on
  CDP/boot timeouts (WebSocket closures / `Runtime.evaluate` timeouts / `dataset.state === "playing"` never
  reached) — the same signature t6 observed. No E2E pass is claimed. Rerun on a quiet machine/CI before release.
- Residual, non-blocking: the tree is shared and still moving from peer streams (status count 175 → 184 during
  this task; peer eugenics/civic/madchen/chancery files only), `DOCUMENTATION.md` Wave 87 keeps its
  point-in-time "2430 tests" snapshot, and three deferred P2 findings (RF-4..RF-7) remain open by decision.

## 1. Final gate table (final combined tree, HEAD `ba28d8e`)

| # | Gate / command | Exit | Observed | Evidence |
|---|---|---|---|---|
| 1 | `npm run lint` (`tsc --noEmit`) | **0** | no diagnostics; 22:53:02 CET | `/tmp/i4-integ/lint.log` |
| 2 | `npm test` (`tsx --test src/game/*.test.ts`) | **0** | `tests 2460` / `pass 2460` / `fail 0` / `cancelled 0` / `skipped 0` / `todo 0`, 70513 ms; 22:54:13 CET | `/tmp/i4-integ/test.log` |
| 3 | `npm run build` | **0** | Vite build completed (tailwind plugin timing printed); 22:54:19 CET | `/tmp/i4-integ/build.log` |
| 4 | Targeted RF suites: `tsx --test src/game/arenaRetinueDeath.test.ts src/game/arenaTraining.test.ts src/game/raceEngine.test.ts src/game/cursusChampionship.test.ts src/game/arenaFallen.test.ts src/game/strategyEngine.test.ts` | **0** | `tests 126` / `pass 126` / `fail 0` | `/tmp/i4-integ/targeted-rf.log` |
| 5 | `tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts` | **0** | `tests 180` / `pass 180` / `fail 0` | `/tmp/i4-integ/targeted-docs.log` |
| 6 | `tsx --test --test-name-pattern "RF-" src/game/arenaRetinueDeath.test.ts src/game/arenaTraining.test.ts src/game/raceEngine.test.ts` | **0** | `tests 14` / `pass 14` / `fail 0` | in-session output |
| 7 | `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --swiftshader` | **not a pass** (environment) | 7/126 executed, 7 FAIL, 0 PASS; terminated at 23:01 after the timeout pattern repeated; no `E2E_EXIT` line | `/tmp/i4-integ/e2e.log` |

Test-count lineage (all at the same HEAD): contract time 2376/2376 → verification (t6) 2431/2431 → DOCS repair
(t11) 2457/2457 → **final integration 2460/2460**. The growth is peer-stream tests landing in the shared tree
(eugenics/civic/chancery); no team test was removed except the contract-sanctioned replacement of the old
"evicts the oldest cycle" test by the RF-2 tests.

### 1.1 E2E attempt detail (no pass claimed)

Launched 22:55:10 CET; log `/tmp/i4-integ/e2e.log`. The runner reported
`[E2E] Launching Lex-Atlantis: Imperium E2E Runner (tiers=1, swiftshader=true, build=false, tests=126)` and then:

| Test | Duration | Failure |
|---|---|---|
| T1-F1-01 | 69020 ms | `Test "T1-F1-01 Skirmish renders …" timed out after 35000ms` |
| T1-F1-02 | 51125 ms | `Expected document.body.dataset.state === "playing" (after 8000ms) [lastErr: CDP call timed out after 15000ms: Runtime.evaluate]` |
| T1-F1-03 | 32662 ms | same `dataset.state === "playing"` / `CDP call timed out` |
| T1-F1-04 | 38768 ms | `Expected UI buttons mounted (after 5000ms) [lastErr: CDP WebSocket closed while waiting for Runtime.evaluate (#10)]` |
| T1-F1-05 | 61059 ms | same UI-buttons / `CDP WebSocket closed` |
| T1-F2-01 | 81577 ms | `Test "T1-F2-01 Clicking Move …" timed out after 35000ms` |
| T1-F2-02 | 51640 ms | `Expected document.body.dataset.state === "playing" (after 8000ms) [lastErr: CDP call timed out after 15000ms: Runtime.evaluate]` |

This is the same transport/boot failure t6 recorded (`07-verification-report.md` §6, F5): the page never reaches
`playing` inside the harness's CDP budget on this machine, so no assertion about Iteration 4 behaviour was
evaluated. The background job was stopped deliberately (it would have spent ~1.5–2 h in pure timeouts); afterwards
no `run-e2e` or `--remote-debugging` Chrome process remained. The accepted findings carry **no UI obligation**
(t4 no-op), so the uncovered area is the UI no-op's browser rendering only, judged by code read + engine probes.

## 2. Accepted findings — before / after with anchors

All three were re-validated as STILL PRESENT on `ba28d8e` (t1, `01-rf-revalidation.md`) and contracted in
`02-iteration-contracts.md` §1. Red proof (t6, `/tmp/i4-verify/prefix2`, only the team hunks reversed): the 14
RF-named tests fail 14/14; on the final tree they pass 14/14.

### RF-1 · P1 · dead retinue fighter stayed in the roster — **FIXED, closed**

- **Before** (`ba28d8e`): `src/game/strategyEngine.ts` `applyArenaOutcomePost` carved the fall and recorded the
  career (`recordArenaFallen`, :3724) but removed the fighter only on the spectator branch (:3853-3890). On a
  regular Gladiator Games card (:3991-4012, :4103) a unit reported `survived:false` stayed in `pets`/`slaves`
  (and could stay `activePetId`/`activeSlaveId`), stayed offered by the Training Yard and could be fielded again —
  while the Wall already named it dead.
- **After**: `src/game/strategyEngine.ts:3719-3728` — `let withFallenRemoved: CampaignState = settled;` loops over
  `outcome.arenaFighters` where `survived === false && typeof fighterKey === 'string'` and calls the new exported
  `removeFallenHouseFighter(campaign, fighterKey, cause = 'slain on the sand')` (`:3754`); the chain then runs
  `applyArenaWounds(withFallenRemoved, outcome)` (`:3728`) and the rest unchanged. The helper is idempotent:
  beast/hybrid → removed from `pets`, `activePetId` cleared only if it was active, one remains record
  `{kind:'other', cause, location:'the marble'}`; slave/heir/spouse → `consumeSentient` with kind
  `slave`/`heir`/`spouse` (clears `activeSlaveId`; spouse branch also clears `spouseState`/`dynasty.spouseAgentId`);
  absent, malformed, `ally:*`, `foe:*` keys return the same campaign reference. Careers and the Wall still record
  the fall.
- **Covering tests**: new `src/game/arenaRetinueDeath.test.ts` (RF-1 tests, red without the change), plus the
  settlement-chain pins moved to `withFallenRemoved`/`applyArenaWounds(withFallenRemoved, outcome)` in
  `src/game/docParityRegistry.test.ts`. Independent probes `/tmp/i4-verify/probe-rf1.ts`,
  `probe-rf1-docs.ts` exit 0.
- **Save compatibility**: no new field; reuses `pets`/`slaves`/`activePetId`/`activeSlaveId`/`remains`/`arenaFallen`
  /`dynasty.spouseAgentId`/`spouseState`. No id renamed. Old saves load.
- **UI**: none (engine reads). **Docs**: `doctrine/arena-breeding-gambling.md:502` ("Fallen means off the roster
  (Iteration 4).") and `:506` save hygiene; `DOCUMENTATION.md:37`; `doctrine/gameplay-complete-guide.md:456`.
- **Effort S–M; risk**: low (spectator branch untouched; helper no-ops on non-house keys; idempotent).

### RF-2 · P1 · Training Yard 64-key cap double-charged — **FIXED, closed**

- **Before** (`ba28d8e`): `src/game/arenaTraining.ts` rejected a new marker at `ARENA_TRAINING_LIMIT` (64) only
  after deleting the oldest-cycle entry (:194-204, `:201`), and `normalizeArenaTraining` capped at 64. With a living
  roster above 64 (65 slaves + pet), training the 66th evicted a living fighter's same-cycle marker, which re-opened
  its training lock — the player could be charged again for the same fighter in the same cycle.
- **After**: `src/game/arenaTraining.ts:62` `normalizeArenaTraining(value, campaign?)`; bare call keeps the legacy
  validate-then-cap at 64, with a campaign it is roster-aware: `trainingCandidateKeys(campaign)` (`:118`) admits
  only keys the Yard can currently offer (active tamed beast, consort, heirs, living slaves) and **no length cap**
  drops a living marker; orphans drop. `trainArenaFighter` (`:217-218`) builds the map from the roster-aware
  normalizer and sets `training[fighterKey] = campaign.cycle`; the eviction block is gone.
  `src/game/saveSystem.ts:1151` forwards the raw campaign: `arenaTraining: (value, raw) => normalizeArenaTraining(value, raw),`.
  `ARENA_TRAINING_LIMIT` remains `64`.
- **Covering tests**: `src/game/arenaTraining.test.ts` RF-2 tests (66 trainable → 66 ok, 66 × 30 DA charged once
  each, 66 markers survive, repeat refused with the same state ref, reload keeps them, bare call still caps 64;
  red without the change) and the `arena-training-yard` parity assertions. `/tmp/i4-verify/probe-rf2.ts` exit 0.
- **Save compatibility**: no new field. Roster-aware repair on load is the contracted rule — dead fighters' orphan
  markers are pruned on save/load, living markers are kept uncapped; a legacy oversized map collapses to its living
  keys (`probe-save.ts` 82-key map → 1 living key; final 67 → 64 after three racers died).
- **UI**: none — `PolityView.tsx:6925` reads `arenaTrainingOptions(campaign)`; disabled state/reason come from
  `option.trainedThisCycle` / short purse (:6936-6941, :6953-6968), no local cap or price copy.
- **Docs**: `doctrine/arena-breeding-gambling.md:474` ("One session per fighter per cycle…") and the new
  "**No one is evicted for room (Iteration 4).**" paragraph; `DOCUMENTATION.md:37`; `doctrine/gameplay-complete-guide.md:454`.
- **Effort S–M; risk**: low–medium (load-time pruning semantics documented; old single-arg callers still cap 64).

### RF-3 · P1 · Ludi Cursus hazard deaths never left the roster — **FIXED, closed**

- **Before** (`ba28d8e`): `src/game/raceEngine.ts` eulogised hazard deaths and wrote `raceCareers`, but never called
  `removeRacerEntity` (used only at the decapitation path `:1073`). A racer killed by a hazard stayed in
  `slaves`/`pets` (possibly active), stayed in `listRaceEntrants` and could be entered again; a dead Cursus
  champion stayed the champion key and blocked or corrupted the next round.
- **After**: `src/game/raceEngine.ts:955` `removeRacerEntity(campaign, entrant, cause?)` with byte-identical
  defaults ('decapitated at the Ludi Cursus' beast/hybrid, 'killed at the Ludi Cursus' slave/heir/spouse) and a
  `rival:*` early return. In `resolveRace`, `hazardDeaths` (`:1962-1964`, alive === false and no existing eulogy)
  are swept at `:1967-1971`: `settledRoster = removeRacerEntity(settledRoster, hazardDead, 'killed by a hazard at the Ludi Cursus')`
  for each, and the returned state spreads `...settledRoster` (`:2002`). Effect: a hazard-killed house beast/slave/
  heir/spouse leaves the roster (and active id) with one Libitinarius record of the matching kind at
  `the circus track` (beast) or `the marble`, its eulogy and `raceCareers` row stay, the list and a new
  `startRace` refuse it, and a dead house champion keeps the title only until `nominateCursusChampion` picks a
  living successor (Round N is refused with "… can no longer run. Nominate a successor before Round N.").
  Rivals are skipped (no remains, standing row kept).
- **Covering tests**: `src/game/raceEngine.test.ts` RF-3 tests (red without the change) and the new parity row
  `arena-iteration-4-fallen-and-training`. `/tmp/i4-verify/probe-rf3.ts`, `probe-pet.ts`, `probe-career.ts`,
  `probe-dose.ts` exit 0.
- **Save compatibility**: no new field; reuses `remains`, `raceCareers`, `lastRace`, `cursusChampionship`.
- **UI**: none — `PolityView.tsx:794` `listRaceEntrants(campaign)`; `:875-886` champion/entrant/successor lists are
  engine reads; `:5947-5950` launch disabled unless a living selected entrant.
- **Docs**: `doctrine/arena-breeding-gambling.md:808` ("Hazard deaths leave the roster (Iteration 4)."), the
  Championship successor paragraph, and the dose-collapse boundary sentence; `DOCUMENTATION.md:37`;
  `doctrine/gameplay-complete-guide.md:454`.
- **Effort S; risk**: low; documented boundary — a dose-collapse writes no eulogy at the dose and is therefore
  swept with the hazard cause string (pre-existing eulogy asymmetry, product unchanged, docs truthful).

### UI — t4 documented no-op (contract-sanctioned, t8 pass)

`04-ui.md` ≡ `impl-ui.md`. No `src/components/**` or `src/App.tsx` edit belongs to Iteration 4. Re-read anchors
(`PolityView.tsx:6925,6936-6941,6595,6648,6821-6824,6983,794,875-886,5863,5872-5876,5947-5950`) show every
affected surface (Training Yard, Wall of Names, Roll of Honour, racing panel) reads the corrected engine values;
gating, labels, disabled reasons and shortcuts are unchanged; no engine constant is duplicated in the UI
(grep for `ARENA_TRAINING_LIMIT`, `.slice(0, 64)`, `removeFallenHouseFighter`, `normalizeArenaTraining`,
`'Iteration 4'`, `'killed by a hazard'` in `src/components` + `src/App.tsx` → no match on the current tree).

### Deferred / rejected / closed (stayed out — verified not implemented)

| ID | Sev | Decision | One-line reason |
|---|---|---|---|
| RF-4 Arena normalizer caps below production | P2 | deferred | Four-normalizer roster-aware pruning + cap policy (M); only the training member was needed for RF-2. `arenaGear.ts`/`arenaHonour.ts`/`arenaWounds.ts` are unmodified. |
| RF-5 Release-on-fall covers only arena falls | P2 | deferred | Needs a roster-wide purge at many exit points plus a Roll of Honour UI predicate; out of this UI-free iteration (`pruneDepartedFighterState` absent from team files). |
| RF-6 Rolled-off dead fighters re-advertise a live boon | P2 | deferred | Roll of Honour fallen predicate is a UI change whose form depends on RF-1/RF-5 removal semantics. |
| RF-7 Legacy `ally:bout_*` rows survive normalization | P2 | deferred | Independent legacy-save hygiene (S); no capacity this iteration and nothing accepted depends on it. |

`src/game/arenaGear.ts`, `arenaHonour.ts`, `arenaWounds.ts`, `arenaFallen.ts`, `arenaCallings.ts`,
`slaveEconomyEngine.ts` carry no team diff; `types.ts` and `PolityView.tsx` diffs are peer-only.

## 3. Docs and parity closure (t5 + t11, re-reviewed t12 pass)

- **RF-1/RF-2/RF-3 documented once each** in `doctrine/arena-breeding-gambling.md` (the arena's canonical guide):
  `:474` session-per-cycle, `:502` "Fallen means off the roster (Iteration 4).", `:506` save hygiene, `:808`
  "Hazard deaths leave the roster (Iteration 4)." + Championship successor + dose-collapse boundary. No stale
  "that race only" sentence remains (asserted by the new parity row).
- **`DOCUMENTATION.md`**: new Wave 87 bullet at `:37` directly above peer Wave 86 (`:38`; later peer Wave 88 was
  inserted above at `:36` — Wave 87 still above Wave 86 and the Wave 87 docs.test holds); Band III rows for
  `doctrine/arena-breeding-gambling.md` and `doctrine/ai-architecture-multi-llm-and-testing.md` extended; Wave 37–40
  narrative paragraphs and the Wave 39 summary bullet corrected; `doctrine/gameplay-complete-guide.md:454,456,458`
  made truthful.
- **Deferred Iteration 3 parity row — CLOSED**: `src/game/docParityRegistry.ts:195` `http-admission-limits`
  includes/note/ENGINE_CHECKS now cover `canonicalRoutePath` / `isLlmRoute` (case, optional trailing slash,
  query/fragment, absolute form, defensive duplicate slashes), the 18 paid routes (`LLM_ROUTES.size === 18`),
  general 60/min, LLM 12/min at 0.2/s, `MAX_TRACKED_KEYS = 512`, `RATE_LIMIT_IDLE_MS = 600000`, idle-sweep then
  least-recently-seen eviction. `src/game/docParityRegistry.test.ts:638-639` assert both constants and `:680-723`
  the fake-clock 512-cap block, including **victim identity** (v000 touched survives at 9 remaining; v001 is the
  evicted victim recreated fresh at 11) after t11's DOC-R1-4 repair. Independent engine probe
  `/tmp/i4-verify/probe-parity.ts` exit 0.
- **New row** `arena-iteration-4-fallen-and-training` (`docParityRegistry.ts:2543`, test `:725`) pins
  the RF-1 loop/default cause/`recordRemains`, the RF-3 sweep string/predicate, the `normalizeArenaTraining`
  signature, `ARENA_TRAINING_LIMIT = 64`, the `saveSystem` `(value, raw)` wrapper, the guide headings and the
  absence of the stale sentence. Settlement-chain pins moved to `withFallenRemoved` / `applyArenaWounds(withFallenRemoved, outcome)`.
  `arena-training-yard`, `arena-fallen-wall`, `arena-roll-of-honour` notes updated.
- **V-1 wording nuance fixed** in `doctrine/ai-architecture-multi-llm-and-testing.md:25`: only non-paid canonical
  paths stay general; `/api//chat` is charged as the LLM tier as defence in depth but "does not route the
  request".
- **`docs.test.ts:365`** new test "Wave 87 records the Iteration 4 arena/save fixes above Wave 86" (order,
  single bullet, required tokens and guide paragraphs). docs + parity suite 180/180 pass on the final tree.
- **DOC-R1 findings (all resolved in t11, confirmed by t12)**: DOC-R1-1 reused Championship standings row resets
  finishes to `[0,0,0]` (matches `raceEngine.ts:724-731`); DOC-R1-2 Decapitate/Familicide true causes
  (`raceEngine.ts:968-975, :1076-1086, :1108-1109`); DOC-R1-3 dead rival keeps its row and earlier points but
  scores 0 in the round it dies (fixed at guide `:808/:818/:822`, `DOCUMENTATION.md:253`,
  `doctrine/gameplay-complete-guide.md:454`); DOC-R1-4 fake-clock block now asserts victim identity.
- **Known doc imprecision left as snapshot (F2)**: the Wave 87 bullet says `npm test` 2430 tests pass — true when
  DOCS ran; the final tree is 2460/2460 because peers added tests. Not a contradiction of any mechanic; a
  timestamped snapshot.

## 4. Cross-surface coherence check

- **Accepted findings**: exactly three (RF-1, RF-2, RF-3), all present in code, tests, guide, DOCUMENTATION and
  parity row; described identically across surfaces (helper name, cause strings, `ARENA_TRAINING_LIMIT 64`,
  `(value, raw)` wrapper, `settledRoster` sweep, dose-collapse boundary).
- **Canonical/512 parity row**: registry includes ↔ `docParityRegistry.ts/.test.ts` assertions ↔ engine constants
  (`httpRateLimit.ts` 512 / 600000 / 18 routes / 60/1 / 12/0.2) ↔ guide sentence at
  `doctrine/ai-architecture-multi-llm-and-testing.md:25`; probe confirms. V-1 wording matches the engine.
- **Rejected/deferred stayed out**: no RF-4..7 code; those files unmodified by the team.
- **Tests not weakened**: no `.skip`/`.todo` added; the only removed test is the old 64-key eviction test the
  contract explicitly replaced; parity pins were moved to the new settlement order, not dropped; the final suite
  is green (2460/2460).
- **Docs vs code**: guide claims were probed, not just read (t6 §4, t12); the t11 corrections align the last
  drifting sentences with the engine.
- **No unrelated team changes**: team diff is 13 modified files + 1 new test file + logs (see §5); no
  `src/components/**`, `src/App.tsx`, `server.ts`, `docs/plans/living-arena/` team edits.

## 5. Tree audit

- **HEAD**: `ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b` at start and end; no commits, stashes or resets by the
  team. Contract time had HEAD as `b610914`/2376 tests in the brief; the actual tree was `ba28d8e` and is now
  2460 tests — recorded, not changed.
- **Status count**: 175 entries at 22:52 → 184 at 23:02 (shared tree still moving from peer streams); 133 modified
  tracked, 51 untracked, 0 deleted at report time. Growth is peer civic/madchen/eugenics/chancery/doctrine work
  (`docs/art/**`, `docs/gamedev-team/wave-87/88`, `doctrine/madchen-blood-rites.md`, `scripts/blender/eugenics_shroud.*`,
  `scripts/gimp/`, `src/game/{arenaVerdictCamera,chanceryVeil,characterTraits,madchenBloodRites,...}.ts`, screenshots,
  etc.).
- **Team-attributable paths** (`git diff --stat HEAD`, final tree):
  - `src/game/strategyEngine.ts` 106 lines, `src/game/arenaTraining.ts` 48, `src/game/raceEngine.ts` 18,
    `src/game/saveSystem.ts` 60 total — the team hunk is only the `arenaTraining` wrapper at `:1151`; the other
    lines are peer `chanceryVeils`/deeds work (co-existing, not ours).
  - Tests: `src/game/arenaTraining.test.ts` 133, `src/game/raceEngine.test.ts` +182,
    `src/game/docParityRegistry.ts` 28, `src/game/docParityRegistry.test.ts` 180, `src/game/docs.test.ts` 40,
    new `src/game/arenaRetinueDeath.test.ts`.
  - Docs: `DOCUMENTATION.md` 21, `doctrine/arena-breeding-gambling.md` 17,
    `doctrine/ai-architecture-multi-llm-and-testing.md` 2, `doctrine/gameplay-complete-guide.md` 12.
  - Logs (untracked; whole `docs/reviews/` is untracked): `docs/reviews/improvement-sprint-4/{01-rf-revalidation,02-iteration-contracts,03-systems=impl-systems,04-ui=impl-ui,05-docs=impl-docs,07-verification-report,review-systems-r1,review-ui-r1,review-docs-r1,review-docs-r2,09-integration-report}.md`.
    (There is no `06-*` log — the verifier named its report `07-verification-report.md`; F3's three duplicated
    `impl-*` copies are harmless and kept for traceability.)
- **Pre-existing / peer work intact**: peer `chanceryVeils` normalizer and `deeds` id backfill remain in
  `saveSystem.ts`; peer `bloodRites`/`spectacleVerdict` hunks in `strategyEngine.ts`; `types.ts` peer fields
  (`bloodRites`, `gender`, `spectacleVerdict`, `boutId`, `ChanceryVeilRecord`) present; `src/App.tsx` and the
  components diff are peer-only; full suite including peer tests is green.
- **Dependencies**: `git diff HEAD --stat -- package.json package-lock.json` is empty; no `bun.lock`; no new npm
  dependency. `.env`/localStorage keys unchanged. `dist/` was rewritten by the gate build (ignored output).
- **No team scratch in the repo**: all probes/logs are under `/tmp/i4-integ/` (and earlier `/tmp/i4-verify/`,
  `/tmp/i4docs/`, `/tmp/review-t7/`, `/tmp/rt4/`). Two peer scratch artifacts remain untracked
  (`.e2e-madchen-rites-handoff.json`, `tests/e2e/_debug_shroud.mjs`, plus ignored `.DS_Store`) — not Iteration 4's;
  the peer owner should clean them before any commit.

## 6. Review history (honest gate)

| Task | Surface | Round | Verdict | Notes |
|---|---|---|---|---|
| t7 | SYSTEMS (RF-1/2/3) | 1 | **pass** | Implemented to contract; red proof 14/14; observations O-1..O-5 informational (O-1 test title says 65 while fixture has 66 incl. hound; O-2 optional-chain note; O-3 `arenaTraining` is a self-cleaning cache; O-4 tree movement; O-5 dose-collapse cause). |
| t8 | UI no-op | 1 | **pass** | Sanctioned no-op verified justified; O-2 pre-existing a11y note (disabled button tooltip); O-4 E2E not run. |
| t9 | DOCS | 1 | **needs_revision** | DOC-R1-1 (medium, Championship successor parenthetical contradicted the engine), DOC-R1-2 (low, Familicide cause string), DOC-R1-3 (low, dead-rival wording), DOC-R1-4 (low, 512 fake-clock block named but did not assert the victim). |
| t11 | DOCS repair | — | completed | All four repaired in the four in-scope files; lint 0, 2457/2457, docs+parity 180/180. |
| t12 | DOCS | 2 | **pass** | All four resolved, no open findings; r1 table-row note corrected (`DOCUMENTATION.md` two peer Band III rows + two contracted rows; guides zero table-row changes). |

No review finding is open at sign-off. The t9 round-1 `needs_revision` was handled by the repair + re-review path,
not waived.

## 7. Residual risks

1. **E2E / real-browser UI is unverified** (7/126, 0 PASS, CDP/boot timeouts). No UI code changed, but the four
   read paths were not exercised in a browser here.
2. **`arenaTraining` is a self-cleaning cache** — on save/load, markers of fighters who died in the same cycle are
   pruned (observed 67 → 64); documented, no living fighter loses a marker.
3. **Dose-collapse cause string** — a collapsed racer gets no eulogy at the dose and is swept at settlement with
   `killed by a hazard at the Ludi Cursus` / `the marble`; pre-existing ledger asymmetry, documented.
4. **Orphan rows after RF-3** — a hazard-killed racer that had loadouts/wounds/career rows leaves orphan rows in
   those maps (invisible, reset on re-entry); RF-4/RF-5 deferred.
5. **Dead rival scoring** — keeps its row and earlier points, scores 0 in the round it dies (pre-existing).
6. **Wave 87 "2430 tests" snapshot** vs live 2460 (peer-added tests); and the shared tree keeps moving — peer code
   is only validated by the green full suite, not reviewed here.
7. **F3 duplicate logs** (`03/04/05` = `impl-*`) — harmless tidiness only.

## 8. Next-iteration recommendations (max 5)

1. **Rerun E2E tier-1 on a quiet machine/CI** (`E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --swiftshader`)
   and record a real browser pass; this iteration's only unverified area.
2. **RF-4**: make `normalizeArenaWeaponLoadouts`, `normalizeArenaWounds`, `normalizeArenaCareers` (and any fourth
   arena normalizer) roster-aware and raise their caps — the family RF-2 only half-shipped.
3. **RF-5 + RF-6 together** (one UI-contracted iteration): `pruneDepartedFighterState` at every exit point, and
   Roll of Honour `fallen = on wall OR not owned` using `isLudusFighterKey` (not `arenaLedger` for benched beasts).
4. **RF-7**: purge legacy `ally:bout_*` rows in the loader plus defensive reader skips.
5. **Dose-collapse boundary**: give the collapse its own eulogy/cause at the dose (or a distinct cause string) so
   the ledger stops calling an overdose a hazard death.

## 9. Definition of done — checklist

- [x] Accepted findings = 3 P1 (RF-1, RF-2, RF-3); all implemented, tested, red without the change, probed.
- [x] No new screen/subsystem; no finding accepted outside STILL PRESENT; RF-4..7 deferred with reasons and absent.
- [x] UI obligation explicit (none) and t4 no-op verified.
- [x] Docs: each finding once in the canonical guide; canonical/512 parity row closed; V-1 wording fixed;
      `DOCUMENTATION.md` rows current; `docs.test.ts` + `docParityRegistry.test.ts` green.
- [x] Disjoint ownership respected: SYSTEMS `src/game/**` (minus parity/doc tests), UI none, DOCS `docs/` +
      `DOCUMENTATION.md` + parity/doc tests; no scope collision by the team.
- [x] Non-goals: no new deps (package manifests unchanged), no commits (HEAD `ba28d8e`), no save-breaking change
      (no new field, legacy saves load), no unrelated refactor, no new screen, satire/tone preserved.
- [x] Gates on final tree: lint 0; test 2460/2460; build 0; targeted 126/126 and 180/180; RF-named 14/14.
- [x] E2E attempted honestly; environment-blocked recorded with exact failures; no pass claimed.
- [x] Reviews: SYSTEMS pass, UI pass, DOCS pass after one repair round; no open findings.
- [x] Tree audit: pre-existing work intact, every team path attributable, no team scratch, peer artifacts noted.
- [x] This report written; ten-line summary sent to the captain.

*final tree snapshot at 23:02 CET; HEAD `ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b`.*

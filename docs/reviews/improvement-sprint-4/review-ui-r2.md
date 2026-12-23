# Iteration 4 — Review round 2 (UI): the t4 no-op verdict re-bound to the current bytes

- **Reviewer:** `verifier` (t14, attempt `c981ed50-b005-4522-87db-2792cf0b7e55`), independent of t4.
- **Reviewed task:** t4 — Implementation (UI): Iteration 4 finding surfaces (if contracted), attempt
  `fb348a0a-72f6-4c76-9b89-35de795b0ccc`; author `ui-engineer`.
- **When / tree:** 2026-12-23 23:04–23:07 CET, HEAD `ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b` (unchanged, no
  commit), shared working tree. `git status --porcelain` was 184 entries when this review began and 185 when it
  ended: at 23:04:20 (after my start) a peer stream added `tests/e2e/arena-fatality.mjs` plus screenshots; no
  `src/components/**` or `src/App.tsx` file was modified during the review window (verified by
  `find … -newermt '2026-12-23 23:04:00'`). The tree is still moving from peer streams; the evidence below is a
  snapshot of the current bytes at 23:04–23:07.
- **Why a round 2:** round 1 (`review-ui-r1.md`, 22:35:50) passed t4's no-op, but peer streams subsequently edited
  UI files (PolityView 22:46:24, App.tsx 22:46:02, CombatArena3D 22:47:45, CampaignObjectivesPanel 22:41:54,
  worldSimulators 22:43:19, MadchenOperationsPanel 22:43:43, OfficePracticesPanel 22:51:08,
  ImperiumWorld3DView 23:00:42), engine files (strategyEngine 22:43:38, saveSystem 22:43:51) and the parity test
  (docParityRegistry.test.ts 22:47:47), and added many peer tests (suite grew 2431 → 2464). This review re-reads
  the contract and the affected surfaces on the **current** bytes. The only file written by t14 is this report.
- **Read:** `02-iteration-contracts.md` §3/§5 (unchanged, mtime 21:27:56), `impl-ui.md` = `04-ui.md`
  (byte-identical, unchanged since 22:01), `impl-systems.md`, `07-verification-report.md`, `review-ui-r1.md`,
  the current `git diff -- src/components src/App.tsx`, the current `PolityView.tsx`/`App.tsx` anchors, the
  current RF engine sites, and fresh gate/probe runs.

## Verdict: **pass** — the no-op is still contract-sanctioned, justified and side-effect free on the current tree

No blocking findings. No revision required. Round-1 line citations in the arena region have shifted (peer edits
inserted lines above them); §2 below supersedes them with the line numbers of the current bytes.

## 1. Contract is unchanged and still sanctions a no-op

- `02-iteration-contracts.md` §3 (mtime 21:27:56, untouched since t2): UI obligation **no / no / no** for
  RF-1/RF-2/RF-3; **"t4 must not edit `src/components/**` or `src/App.tsx`"**; write scope only
  `docs/reviews/improvement-sprint-4/04-ui.md`; the log must record checked anchors and the sentence
  "No UI change required — engine reads suffice". RF-5/RF-6 remain deferred and carry no Iteration 4 obligation.
- `04-ui.md` and `impl-ui.md` are still byte-identical and unchanged since t4 (22:01); they contain the required
  sentence and anchor tables. No new obligation was added by later peer edits to docs.

## 2. The engine-driven surfaces still make the consequences legible on the current bytes

All anchors below were re-read in the current `src/components/PolityView.tsx` (mtime 22:46:24).

| Surface | Current line(s) | Current code (abridged) | Consequence after RF-1/RF-2/RF-3 (engine probes re-run, §4) |
|---|---|---|---|
| Training Yard — trainees | `:6961` | `const trainees = arenaTrainingOptions(campaign);` | pure engine read of the living roster; no cap, no local counter |
| Training Yard — disabled + reason | `:6972-6973` | `const shortPurse = campaign.dinarii < option.cost;` / `const disabled = option.trainedThisCycle \|\| shortPurse;` | RF-2 at 66 fighters: every trained option has `trainedThisCycle: true`, so its button stays disabled; no second charge |
| Training Yard — button | `:6991`, `:7002` | `data-testid={\`arena-train-${option.fighterKey}\`}` … `option.trainedThisCycle ? 'Trained this cycle' : 'Train · … DA (+… XP)'` | text label communicates state (not colour-only); reason in `title`; no local cost/XP table |
| Roll-Call | `:6631`, `:6684` | `const ledger = arenaLedger(campaign);` … `{entry.trainedThisCycle && (…)}` | RF-1: fallen fighter drops out (ledger walks the living roster); RF-2: "trained this cycle" marker is the engine field, survives reload |
| Roll of Honour | `:6857-6858` (+ `:6858-6860` fallen map) | `const board = arenaLegendBoard(campaign);` `const fallenKeys = arenaFallenKeySet(campaign);` | boon/fallen styling is the engine set; the Wall snapshot recorded by `recordArenaFallen` is what shows as fallen |
| Wall of Names | `:7019` | `const fallen = campaign.arenaFallen ?? [];` | RF-1 still records the Wall entry while removing the fighter from the roster |
| Ludi Cursus — entrants | `:793` | `const raceEntrants = listRaceEntrants(campaign);` | RF-3: hazard-dead racers are removed from `listRaceEntrants`, so they disappear from all lists below |
| Champion eligibility / selection | `:870`, `:871-874`, `:874-875` | `championEligible = cursusActive && raceEntrants.some(e => e.key === cursusState.championKey)`; `selectableRaceEntrants` (champion-only in an active series); `selectedRaceEntrant = selectableRaceEntrants.find(…) ?? selectableRaceEntrants[0] ?? null` | dead champion → `championEligible` false; a stale selected key falls back to the first living entrant |
| Successor flow | `:876-878`, `:879-881` | `cursusSuccessors = cursusActive ? raceEntrants.filter(e => e.key !== championKey) : []`; `selectedSuccessorKey` falls back to the first successor | after a champion dies the living remainder is offered; the engine refuses a dead champion's `startRace` ("… can no longer run. Nominate a successor before Round N.") and accepts `nominateCursusChampion` |
| Race select / launch | `:5899`, `:5908`, `:5983` | empty state when `selectableRaceEntrants.length === 0`; `<select value={selectedRaceEntrant?.key ?? ''}>`; launch `disabled={!selectedRaceEntrant \|\| campaign.dinarii < 60 + raceWager \|\| (cursusActive && !championEligible)}` | only a living, engine-returned key can be selected/submitted; existing disabled rule untouched |

**These read paths were not altered by anybody since HEAD.** In the current diff of `PolityView.tsx`, no
changed line (`^[+-][^+-]`) matches `arenaTrainingOptions`, `trainedThisCycle`, `listRaceEntrants`,
`championEligible`, `selectedRaceEntrant`, `selectableRaceEntrants`, `cursusSuccessors`,
`selectedSuccessorKey`, `arenaLegendBoard`, `arenaFallenKeySet`, `arenaFallen`, `arena-train-`, `onStartRace` or
`onTrainArenaFighter`. The hunks that *did* change after round 1 are peer topics: W2-ECON-02 polity tick
(`polityManualSettled`, disabled "Step Citizens" button), heir trait standard (`heirFit`, "Trait Standard:
FIT/UNFIT"), and Mädchen First Blood copy (`madchenFirstBloodOpponent`, "Ludi Unterkind"). The only hunk near the
racer picker removes the old `autoSimulate` interval; the picker `useEffect` comment and the selection code
below it are untouched (context lines).

**No hard-coded Iteration 4 engine literals in the UI.** Grep over `src/components/` and `src/App.tsx` for
`ARENA_TRAINING_LIMIT`, `removeFallenHouseFighter`, `normalizeArenaTraining`, `Iteration 4`,
`killed by a hazard`, `slice(0, 64)`, `withFallenRemoved` → **no matches**. The only arena terms in the UI diffs
are pre-existing engine imports (`arenaTrainingOptions`, `listRaceEntrants`, `arenaLedger`, …) and peer copy.

**Gating and shortcuts unchanged on the current bytes.** `PolityView.tsx:1471` and `:1862`
(`canAccessStageFeature(campaign, 'polity_arena')`), `:5397` (Ludi Cursus tab), `:5471`, `:5510`, `:5606`
(`ludi_cursus`); `App.tsx:2159` M, `:2165` F5, `:2187` Esc, `:2224` P — all present; the current `App.tsx`
diff contains no `e.key ===` lines and no `canAccessStageFeature` changed lines appear in the PolityView diff.
Accessibility is unchanged: native `<button>`/`<select>` with text labels; no UI was added or restructured for
Iteration 4.

## 3. Peer UI diffs remain peer work; no Iteration 4 UI edits

- **Team-attributable UI edits: none.** t4's files remain only `04-ui.md` (22:01:07) and `impl-ui.md` (22:01:22).
  No component, `App.tsx`, engine hook or stylesheet was written for Iteration 4; no file under
  `src/components/**` or `src/App.tsx` carries an Iteration 4 symbol (§2).
- **What changed after round 1 is peer work.** `git diff --stat -- src/components src/App.tsx` on the current
  tree: 13 files, 763 insertions / 214 deletions (was 11 files, 448/78 at round 1). Added/changed files since r1:
  `CampaignObjectivesPanel.tsx` (new in the diff), `world3d/worldSimulators.ts`, `MadchenOperationsPanel.tsx`,
  `App.tsx`, `PolityView.tsx`, `CombatArena3D.tsx`, `OfficePracticesPanel.tsx`, `ImperiumWorld3DView.tsx`.
  Mtimes are all 22:41:54–23:00:42 (after t4 finished at 22:01:22), and the added-line keyword census across those
  files is peer-stream vocabulary: madchen (50+), verdict/camera (40+), eclipse/cathedral (30+), firstBlood /
  BloodRites, Chancery, `heirFit` / "Trait Standard", `polityManualSettled`, `spendArenaDestabilisation` — zero
  Iteration 4 engine symbols. No file is inside t4's window (≈21:48–22:01:22).
- **New peer artifacts during this review:** `tests/e2e/arena-fatality.mjs` (23:04:20 — header says "Real Chrome
  proof: the world real-time show is skinned high-res, clean-sand theatre is readable again, and choosing Slay
  plays a wind-up → strike …"), `docs/screenshots/arena-fatality-*.png`, `arena-show-clean-live.png`,
  `public/textures/eclipse_cathedral_front*.jpg`, `scripts/gimp/eclipse_cathedral_atlas.py`, `docs/art/*.json`,
  `docs/blender/eclipse_cathedral_manifest.json`, `artifacts/blender-cathedral/gimp_atlas2.log`. These are peer
  arena-show/eugenics/cathedral work, not Iteration 4 and not t4.
- **Engine sites that the UI reads are still the fixed ones** (verified, current bytes):
  `strategyEngine.ts:3722` `let withFallenRemoved: CampaignState = settled;`, `:3725`
  `withFallenRemoved = removeFallenHouseFighter(withFallenRemoved, report.fighterKey);`, `:3728`
  `const withWounds = applyArenaWounds(withFallenRemoved, outcome);`, helper exported at `:3754`;
  `arenaTraining.ts:22` `export const ARENA_TRAINING_LIMIT = 64;`, `:62` `normalizeArenaTraining(value,
  campaign?)`, `:173` `trainArenaFighter`; `saveSystem.ts:1151` `arenaTraining: (value, raw) =>
  normalizeArenaTraining(value, raw)`; `raceEngine.ts:1968-1969` hazard loop calling
  `removeRacerEntity(settledRoster, hazardDead, 'killed by a hazard at the Ludi Cursus')`. `arenaTraining.ts`
  and `raceEngine.ts` mtimes are still 21:41; `strategyEngine.ts`/`saveSystem.ts` were touched at 22:43 by a
  peer stream but retain the Iteration 4 code (and the RF tests/probes pass on these bytes, §4).
- No commit: HEAD `ba28d8e2d8a83f7765f87ee1c0d882ef7810f59b` before and after; `git reflog`/HEAD unchanged.

## 4. Gates and probes re-run on the current bytes (23:04–23:07 CET)

| Command | Exit | Observed on the current tree |
|---|---|---|
| `npm run lint` | **0** | `tsc --noEmit`, no diagnostics (`/tmp/i4-verify/r14-lint.log`) |
| `npm test` | **0** | `ℹ tests 2464` / `ℹ pass 2464` / `ℹ fail 0` / `ℹ cancelled 0` / `ℹ skipped 0`, duration 26934 ms (`/tmp/i4-verify/r14-test.log`). 2431 → 2464 = peer-added tests after round 1 (e.g. arenaFinisher, wave87PolityFaucet, eclipseCathedralAsset, viceEngine, spectacleInterventions, officePractices, saveSystem, polityEngine, …); the four team arena suites are unchanged. |
| `npm run build` | **0** | `✓ built in 2.37s` (`/tmp/i4-verify/r14-build.log`; only Vite's chunk-size advisory) |
| `tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts` | **0** | 180 tests / 180 pass / 0 fail (`/tmp/i4-verify/r14-docparity.log`) — docs/parity gates green after peer edits to the registry test |
| `tsx --test --test-name-pattern "RF-" src/game/arenaRetinueDeath.test.ts src/game/arenaTraining.test.ts src/game/raceEngine.test.ts` | **0** | 14 tests / 14 pass / 0 fail (`/tmp/i4-verify/r14-rf.log`) |

Independent probes from t6 re-run against the **current** engine bytes (all exit 0; logs
`/tmp/i4-verify/r14-probe-*.log`):

- `probe-rf1.ts` — "pre-fix roster held 25 pets and activePetId beast_molossian_hound; post-fix roster holds 24
  pets and activePetId null"; `probe-rf1-docs.ts` — "remains kind other at the marble; fatal bout counted on
  career (bouts 3, wins 2); Wall carved".
- `probe-rf2.ts` — "post-fix keys 66 dinarii 998020, bare cap 64" (no eviction, no double charge, repeat refused,
  markers survive reload).
- `probe-rf3.ts` — "hazard death removes racer from roster; hazard cause = killed by a hazard at the Ludi
  Cursus; champion successor flow reachable".
- `probe-save.ts` — save round-trip deep-equal to `normalizeCampaign` after 67 → 64 markers; legacy v2 load;
  "LEGACY oversized 82 markers on load → kept 1 keys beast:beast_molossian_hound; tamed beast still listed
  true".

So the surfaces in §2 still read behaviour that is actually in force on today's code: the Yard's
`trainedThisCycle` is truthful with no 64 cap (66 markers, 66×30 DA), fallen fighters leave the lists and gain
the Wall entry, and a hazard-killed champion is refused until a successor is nominated.

## 5. Findings and observations

**Blocking findings: none. Findings requiring revision: none.**

| ID | Severity | Observation | Action |
|---|---|---|---|
| R2-O1 | INFO | Current line numbers shifted after peer edits (e.g. Yard `:6925` → `:6961`, race entrants `:794` → `:793`, gates `:1476/:1869` → `:1471/:1862`, `:5361` → `:5397`, `:5435/:5474/:5570` → `:5471/:5510/:5606`); `impl-ui.md` still cites the 22:01 numbers, which was accurate for its own read. | None for t4; use the §2 table for any current line citation. |
| R2-O2 | INFO | The shared tree kept moving during this review: status 184 → 185 and new peer artifacts (`tests/e2e/arena-fatality.mjs`, screenshots, cathedral textures) appeared at 23:04–23:06 by peer streams; no `src/components/**` or `src/App.tsx` changed during the review window and none of the peer work is Iteration 4 UI. | Integrator keeps peer attribution; re-run gates at commit time. |
| R2-O3 | INFO (pre-existing) | Disabled "trained" reason is still only in `title` on a `disabled` button; the visible label "Trained this cycle" conveys the state. Block untouched by any stream. | Optional `aria-describedby` if the Yard is revisited (RF-4/5/6 UI work). |
| R2-O4 | INFO (residual risk) | No browser/E2E pass was produced by this review or t6 (t6's tier-1 attempt was environment-blocked: 7/126 executed, 0 PASS, CDP timeouts). A peer stream added `tests/e2e/arena-fatality.mjs` (real-Chrome proof for the arena show) but it is not run or claimed here. | Rerun E2E in a quiet/CI environment before release; not a t4 finding. |
| R2-O5 | INFO | `04-ui.md` ≡ `impl-ui.md` duplicate logs remain. | Harmless; integrator's call. |

## 6. Acceptance checklist (t14)

- [x] Current tree shows no team UI edits (t4's only files are `04-ui.md` / `impl-ui.md`; every UI file mtime is
      before SYSTEMS or after t4's log) and no hard-coded Iteration 4 engine literals in `src/components` or
      `src/App.tsx` (grep: no matches).
- [x] Existing engine-driven surfaces still make RF-1/RF-2/RF-3 legible on the current bytes: Yard
      (`:6961`, `:6972-6973`, `:6991`, `:7002`), Roll-Call (`:6631`, `:6684`), Roll of Honour (`:6857-6858`), Wall
      (`:7019`), entrants/champion/successor/launch (`:793`, `:870-881`, `:5899`, `:5908`, `:5983`); read paths
      untouched in the current diff; behaviour re-probed on today's engine (5/5 probes exit 0).
- [x] Gating/shortcuts intact (`PolityView:1471/:1862/:5397/:5471/:5510/:5606`; `App.tsx:2159/:2165/:2187/:2224`).
- [x] Peer UI diffs remain peer work (13 files, 763+/214−; mtimes 22:41–23:00; peer vocabulary; no Iteration 4
      symbols; new peer artifacts during review noted).
- [x] Gates re-run: lint 0, test 0 (2464/2464), build 0 (2.37 s); docs/parity 180/180; RF 14/14.
- [x] Report written only to `docs/reviews/improvement-sprint-4/review-ui-r2.md`; no product-code edits;
      HEAD `ba28d8e` unchanged.
- [ ] Not verified: real-browser rendering of the panels (R2-O4); live LLM endpoints (out of scope, not called).

**Verdict: pass** — t4's documented no-op remains contract-sanctioned, justified and side-effect free on the
current workspace bytes; no blocking findings.

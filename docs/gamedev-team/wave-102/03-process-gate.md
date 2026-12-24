# Wave 102 — Lane C report

Lane C · `w102-gate` · task-100 · W2-PROGRAMMER-101-01 · 2026-12-24 · HEAD `eba98ea` · worktree shared with four
in-flight Wave 102 lanes.

## Verdict

**PASS for the lane implementation; the integrated gate is red on peer-owned drift and must be re-run after the lead
refreshes the parity manifest.**

- Top finding: `wave:check` no longer certifies a fleet it never ran. Before this lane it printed PASS after the
  report checks and parity's token counts alone, so a red `npm test` and a `CASES` table whose rows had no callback
  could both pass. Now the gate runs the unit fleet and refuses PASS without a green TAP summary; parity binds every
  row name to the frozen `caseNames` index and every row to a registered runner.
- Gate change: `scripts/gamedev-wave.mjs:155` parses node:test TAP, `:174` judges green, `:324` runs the fleet under
  `--root`, `:381` records a red suite as an issue, `:453` adds `unit` to `--json`, and `:464` prints the unit line
  before parity.
- Parity change: `scripts/test-parity.mjs:137` finds top-level `test()` registrations, `:173` checks each row's
  callback shape, `:259` runs the checks, `:298-310` binds names by index, and `:319-335` requires one runner that
  iterates `CASES` and invokes `run()`. `summary` gains `caseRows/boundRows/runnableRows/runnerChecks`.
- Mutation proof: `scripts/test-parity-selftest.mjs` passes (exit 0) on five checks — clean fixture green
  (`actionGating.test.ts`, 22 rows / 22 bound / 22 runnable / 1 runner), deleted `test()` rejected, gutted `() => {}`
  row rejected, swapped row names rejected, `undefined` callback rejected.
- Docs: `docs/gamedev-team/README.md:73-74,82` and `.agents/skills/lex-gamedev-team/SKILL.md:136-150,168-177` describe
  both gates, the JSON fields, flags and selftest.
- Live check at 17:18: `node scripts/gamedev-wave.mjs --wave 101 --require-synthesis` returned **FAIL** honestly:
  report contract 16/16 clean with 2 issues, `unit: FAIL · files=262 tests=262 plan=262 pass=261 fail=1 cancelled=0
  skipped=0 todo=0`, `parity: FAIL · files=262 raw=25973/25804 lexical=25973/25804 nameChecks=2696 caseRows=2703
  boundRows=2692 runnableRows=2703 runners=262 missingFiles=0 extraFiles=0 problems=6`. Both issues are
  peer-owned/integration-state, not failures of the gate code (details under Findings).
- Scope kept: app code and test-fleet content untouched; `scripts/test-parity-manifest.json` was not edited; no timer
  sleeps changed; no commit made by this lane. Only doc written is this report.

## Evidence inspected

- `docs/gamedev-team/wave-101/00-synthesis.md:73-79` — Lane C brief: `wave:check` prints PASS over a red `npm test`,
  parity counts tokens rather than executed cases, `registeredCaseCount` was unused, no selftest existed. Acceptance:
  run or require the unit suite, PASS only over a green TAP summary, bind names to rows and registered runners,
  selftest fails deleted `test()` and gutted rows, historical waves pass, `npm run lint` exit 0.
- `team_task_get task-100` (revision 2) — allowed write scope: `scripts/gamedev-wave.mjs`, `scripts/test-parity.mjs`,
  new `scripts/test-parity-selftest.mjs`, `docs/gamedev-team/README.md`, `LEARNINGS.md`, this report; 150–260 lines
  with the frozen headings; verify commands listed.
- Pre-change `scripts/gamedev-wave.mjs:274-307` — the parity block ran `node scripts/test-parity.mjs --json` only; no
  unit runner, no TAP parsing, PASS derived from report issues plus parity exit code. A red unit suite left parity
  green because parity never executes tests.
- Pre-change `scripts/test-parity.mjs:127-152` — scanned `CASES` rows for their name literals and counted assertion
  calls; it never checked that row index *i* carried `caseNames[i]`, that the row's second element was a live
  callback, or that the file still registered a top-level `test()`. Token counts, name literals and entry count can
  all stay intact while execution is gutted.
- `scripts/gamedev-wave.mjs:155-190` (new) — `parseTapSummary(stdout)` reads anchored `#
  tests|pass|fail|cancelled|skipped|todo N` lines and a `1..N` plan line; returns null unless all are present.
  `tapIsGreen(tap, expectedFiles)` requires a TAP version line, `tests > 0`, `tests === expectedFiles`, `plan ===
  tests`, `pass === tests`, zero fail/cancelled/skipped/todo and no top-level `not ok`.
- `scripts/gamedev-wave.mjs:324-400` (new) — takes unit files from `root/src/game/*.test.ts`, spawns
  `root/node_modules/.bin/tsx --test --test-reporter=tap <files>` with cwd `root` (128 MB buffer, `FORCE_COLOR=0`,
  `NO_COLOR=1`), and builds `unit = { ran, ok, exitCode, summary }`. Failure issues include TAP counts, up to 8
  failing `not ok` lines and a stderr tail. Missing runner with a present fleet fails closed; `--unit` fails when
  fleet or runner is missing; `--no-unit` skips explicitly.
- `scripts/gamedev-wave.mjs:441-470` — JSON object gains `unit`; the text summary prints `unit: PASS|FAIL|FAIL (not
  run)|skipped (reason)` with `files/tests/plan/pass/fail/cancelled/skipped/todo` before the existing parity line.
- `scripts/test-parity.mjs:127-165` (new) — `declaredInFile` accepts `const/let/var/function` declarations in the same
  file; `registeredRunners` walks tokens at depth 0 for `test(` or `it(` (ignores method calls such as `.test(`) and
  returns the full call slices.
- `scripts/test-parity.mjs:173-252` (new) — `inspectRowRunner` accepts `['name', <non-empty arrow/function>]`, a
  same-file helper expression, or `helper('name')` when the helper is declared in the same file; rejects
  empty/missing/`undefined`/`null` callbacks, non-function second elements, unknown helpers and unrecognised row
  shapes with a named reason.
- `scripts/test-parity.mjs:259-381` — `checkParity(root = ROOT)` is exported for fixtures. Per file it checks
  raw/lexical assertions, consolidation marker, entry count, row-by-row name binding, each row's runner shape, exactly
  one registered top-level runner that loops `CASES` with a `run` callback and calls `run()`, and manifest name
  literals. Summary now carries `caseRows`, `boundRows`, `runnableRows`, `runnerChecks`; the stderr summary line
  appends `caseRows=… boundRows=… runnableRows=… runners=…`.
- `scripts/test-parity-selftest.mjs:40-106` — throwaway one-file fixtures under `os.tmpdir()` using a real manifest
  entry; prefers `src/game/actaDiurna.test.ts` when it is manifest-aligned, otherwise picks the first consolidated
  file that agrees (it selected `src/game/actionGating.test.ts` mid-wave). The repository is never modified; roots are
  removed in `finally`.
- `scripts/test-parity-selftest.mjs:109-205` — mutations: delete final top-level `test(`, splice the first row's
  callback to `() => {}` while preserving the original callback as an unreachable third tuple element, swap the first
  two row-name literals, replace the callback with `undefined`. `tokenChecksStillGreen` asserts the old count/name
  checks still pass for the first three, so only the Wave 102 bindings reject them.
- Live selftest run: `node scripts/test-parity-selftest.mjs` → exit 0, five PASS lines, final `test-parity-selftest:
  OK — clean fixture passes; deleted runner, gutted row, swapped names and removed callback all fail parity`. Evidence
  anchors: `scripts/test-parity-selftest.mjs:154,162,172,182,196`.
- Fixture probes of the unit gate with a temporary `--root`: green fake TAP printed `unit: PASS · files=1 tests=1
  plan=1 pass=1 fail=0 cancelled=0 skipped=0 todo=0`; red fake TAP produced `unit: FAIL` plus issue `unit: unit suite
  is not green (exit 1) — TAP tests=1/1 plan=1 pass=0 fail=1 …`; a present unit file without `node_modules/.bin/tsx`
  produced `FAIL (not run)` and the fail-closed issue; `--no-unit` printed `skipped (--no-unit)`. Probe root removed
  afterwards.
- Existing gate fixture suite: `./node_modules/.bin/tsx --test src/game/gamedevWaveGate.test.ts` → 1 registered test /
  18 cases pass, proving fixture roots with no unit fleet still validate their report contract and skip unit.
- Syntax and type checks: `node --check scripts/gamedev-wave.mjs` (and the other two scripts via their runs) exited 0;
  `npm run lint` (`tsc --noEmit`) exited 0 at 17:18.
- Structural historical gate check (`--require-synthesis --no-unit --no-parity`): waves **87, 91, 98, 101 PASS**;
  implementation-mode waves **97, 99, 100 with `--implementation --require-synthesis` PASS** (exit 0 each). These
  prove the report contract was not regressed; they intentionally skip the fleet-dependent steps measured separately
  below.
- Full new gate on wave 101 at 17:18: reports 16 checked, 0 missing, 2 issues (both the new unit and parity issues);
  only warning `01-redteam-and-testing.md: 63 lines (outside 150–250)`. Unit failing line: `not ok 227 -
  verdictMemory.test.ts — 12 cases`. Parity problem files: `actaDiurna.test.ts` (228 vs 218, rows renamed),
  `arenaPropaganda.test.ts` (102 vs 82, entries 7 vs 6), `arenaTrial.test.ts` (52 vs 49),
  `httpRateLimit.server.test.ts` (69 vs 10, entries 3 vs 2, new L1 row), `lifeSimEngine.test.ts` (286 vs 218, entries
  47 vs 43, new Ethical Debt row), `worldFirstOnboarding.test.ts` (41 vs 32, entries 5 vs 4, new spared-Trial row).
- Focused reproduction of the unit failure: `./node_modules/.bin/tsx --test src/game/verdictMemory.test.ts` exit 1 —
  case `trial verdicts stamp the memory too, while a refused trial slay leaves no trace`
  (`src/game/verdictMemory.test.ts:583,687`) deep-equals a settlement campaign that now carries an extra
  `propagandaBelief: { fear: 0, resentment: 2, trust: 0 }`, added by the in-flight verdict/belief lane. This lane did
  not edit that test or engine.
- Earlier full `npm test` during the lane (before further peer edits): 262 tests, 260 pass, 2 fail —
  `assetProvenance.test.ts` (1 of 7 cases) and `livingCast.test.ts` (1 of 8 cases); both are peer-owned GLB/cast
  rewrite residuals recorded in `docs/gamedev-team/wave-101/00-synthesis.md:105-108`, not fleet content touched here.
- `git status --porcelain` at report time shows peer edits to `src/game/*.test.ts`, `src/game/actaDiurna.ts`,
  `src/game/arenaTrial.test.ts`, `src/game/verdictClips.test.ts`, `src/game/familyRelationships.ts`,
  `src/game/lifeSimEngine.ts`, `src/game/strategyEngine.ts`, `src/game/wave43StrainsAndHumiliations.test.ts`,
  `src/components/CombatArena3D.tsx`; this lane's changed files are the three scripts, the two docs and this report.
- Docs inspected before editing: `docs/gamedev-team/README.md:73-74,82` (gate/parity bullets and after-the-wave
  checklist) and `.agents/skills/lex-gamedev-team/SKILL.md:134-161` (verification gates), then updated in place.

## Findings

1. **The old gate's PASS was not a test verdict.** `scripts/gamedev-wave.mjs` ran only the token-count parity checker,
   so a red unit suite (for example 259/262 tests in the brief) still produced `wave:check … PASS`. The new `unit`
   block executes every `src/game/*.test.ts` under `--root`, requires exit 0 and a complete green TAP summary, and
   records any shortfall in `issues`, which feeds `ok = issues.length === 0`. The gate therefore prints FAIL on the
   current red fleet and would not pass over missing, skipped, cancelled, todo or silently unrun tests.
2. **Token counting certified dead rows.** A `CASES` row could keep its name literal and assertions as unreachable
   data while its callback was `() => {}`; the final `test()` could be deleted; or two names could be swapped with the
   multiset intact. `checkParity` now binds row *i* to `caseNames[i]`, inspects the callback token range for an
   executable body, and requires one running `test()` loop that iterates `CASES` and calls `run()`. All 262 existing
   files satisfy the runner check (`runnerChecks=262`, `runnableRows=2703`), so the added rules do not reject
   legitimate fleet shapes.
3. **The selftest proves rejection, not just success.** Green-only tests cannot show a gate still fails bad input. The
   selftest asserts the old token checks remain green for the deleted-runner, gutted-row and swapped-name mutations
   and still sees the specific reason (`no registered top-level test() runner`, `row callback body is empty ({})`,
   `name does not bind to manifest caseNames`). A fourth check rejects `undefined` callbacks.
4. **Fail-closed choices.** A root with unit files but no `node_modules/.bin/tsx` fails with an actionable message
   rather than skipping; fixture roots without a unit fleet still skip, which keeps existing `gamedevWaveGate.test.ts`
   fixtures green. `--unit` requires both; `--no-unit` is the only explicit opt-out. Unit paths and the runner are
   resolved from `--root`, not from the gate's own checkout.
5. **Live integration state is red for peer-owned reasons; the gate is doing its job.** At 17:18 the full gate on wave
   101 failed on (a) `verdictMemory.test.ts`, whose expected campaign lacks the new `propagandaBelief` field from the
   in-flight trial-belief lane, and (b) six test files whose assertion counts, rows or names changed in this wave
   while `scripts/test-parity-manifest.json` remains the frozen pre-Wave-102 baseline. `boundRows=2692` of
   `caseRows=2703` reflects those in-flight renamed rows. This lane must not edit the manifest or peer tests.
6. **Historical report contracts still pass.** With fleet-dependent steps disabled, waves 87/91/98/101 and
   implementation-mode 97/99/100 all exit 0. Once peers settle, the lead's manifest refresh is the remaining unblocker
   for the strict "historical waves PASS with unit + parity" acceptance; running the strict gate seven times now would
   repeat the same shared-fleet failure and cannot produce a different verdict.
7. **Documentation and machine output match the code.** `--json` now includes `unit`; text output names the unit
   verdict and counts; README and SKILL.md state the TAP conditions, fail-closed behavior, flags, binding rules and
   selftest command. No app or production code path is affected.

## Wave-2 task

**W2-PROGRAMMER-103-01 — make the gate's unit run fast and selectable without weakening it.** The full gate now pays
the full unit-fleet wall time on every wave (about 36 s in this environment for 262 files) and repeats it for every
historical-wave validation. Add, in a later wave, a `--unit-filter <regex>` that is allowed to narrow the fleet only
when explicitly requested and is always recorded in `unit.summary.filtered: true` so a filtered PASS can never be
mistaken for the whole fleet; meanwhile keep the default whole-fleet run exactly as shipped. Acceptance: unfiltered
`wave:check` on a green root still reports `files=262`, a filtered run prints the filter and is rejected for
final-wave sign-off, and `tests/parity` selftest remains green. Files: `scripts/gamedev-wave.mjs`,
`docs/gamedev-team/README.md`, focused fixture cases in `src/game/gamedevWaveGate.test.ts`. Out of scope: test-fleet
edits, timer de-flake (W2-PROGRAMMER-101-02), manifest edits.

Follow-ups for this wave (not new work items): lead refreshes `scripts/test-parity-manifest.json` after all lanes
land; verdict-lane owner updates `src/game/verdictMemory.test.ts:613-697` for the new `propagandaBelief` settlement
field; cast/asset owner reconciles `assetProvenance.test.ts` and `livingCast.test.ts` with the rebuilt GLBs.

### Handoff checklist

- [ ] Lead: after the five lanes settle, refresh `scripts/test-parity-manifest.json` from the frozen new baseline —
  this lane did not and must not edit it.
- [ ] Lead: run `node scripts/test-parity.mjs --json`, then strict `node scripts/gamedev-wave.mjs --wave 101
  --require-synthesis` and the historical set; confirm `unit.ok: true`, `problems=0`, `boundRows===caseRows`,
  `runnableRows===caseRows`, `runners===files`.
- [ ] Verdict-lane owner: make `verdictMemory.test.ts` expect or isolate the new `propagandaBelief` field; do not
  change the gate to ignore a red unit.
- [ ] Asset/cast owner: reconcile `assetProvenance.test.ts` / `livingCast.test.ts` GLB expectations.
- [ ] Reviewer: run `node scripts/test-parity-selftest.mjs` after manifest refresh (expect 5 PASS) and confirm the
  selected clean target is the preferred `actaDiurna.test.ts` when aligned.

## Confidence

**High** on the gate mechanics: TAP parsing is strict about plan/count/zero-skip conditions, was probed with green,
red and missing-runner fake fixtures, and the current real fleet produced a truthful FAIL with exact counts. **High**
on the parity binding: every one of the 262 files passes the runner-shape rules, the mutation selftest covers the four
bypasses the brief names (plus `undefined`), and all fixture trees are temporary. **High** that the lane's own checks
do not regress: `npm run lint` exit 0, gate fixture suite pass, structural historical reports pass.

**Unverified in this lane:** a fully green strict `wave:check` with unit and parity on the integrated tree — blocked
by peer-owned in-flight test edits and the lead-only manifest refresh; `npm run build` and E2E were not run because no
app or E2E code changed. Full `npm test` did not pass at 17:17 (260/262; asset/cast peer residuals) and the unit
gate's 17:18 run had 1 failing test file (`verdictMemory.test.ts`). The selftest's choice of clean target is dynamic,
so after another lane renames rows it may select a different clean file; the clean pass line prints the chosen target.

**What would change the verdict:** a green integrated fleet that still yields `unit.ok: false`, a parity run with
`problems=0` where `boundRows`/`runnableRows` are below `caseRows` or `runners` below `files`, or a legitimate
consolidated file shape the new runner/callback rules reject. In that case fix the rule or the fixture — never refresh
the manifest to hide a red run.

Read-only boundary: no app code, test-fleet content, timer, git or manifest changes;
`scripts/test-parity-manifest.json` not edited; no commit made by this lane. Only doc written is this report
(`docs/gamedev-team/wave-102/03-process-gate.md`); the other writes are the four in-scope gate/docs files.

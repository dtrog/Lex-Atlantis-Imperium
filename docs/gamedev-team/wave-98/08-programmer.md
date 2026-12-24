# Wave 98 — Programmer Review

Seat 08 · Programmer. Snapshot read 2026-12-24 06:33–06:39 +01:00 at HEAD `e14e93d985c545f7b36413e2498ce67b5a6373d0` (`e14e93d`, committed 2026-12-24 05:38:57 +0100), Node v26.14.0; the working tree was already dirty (Wave-97 repairs plus an in-flight audio/skinnedCastAnimation stream). Read `src/game/*.test.ts`, the test-parity/consolidation tooling, `scripts/gamedev-wave.mjs`, the task-60 brief and the `lex-gamedev-team` skill first. Review only; the sole write is this file.

## Verdict

**PASS on the consolidated fleet as it stands — CONDITIONAL on the parity gate, because the gate that guards the fleet still certifies a suite that asserts nothing.**

- 261 files / 105,588 lines / 261 registered aggregate tests / 2,654 named CASES rows / 25,280 lexical assertions; `npm test` 261 pass, 0 fail, TAP 14.38 s; parity OK; `tsc --noEmit` exit 0. Every manifest `caseName` is present as a CASES row in its file (2,654/2,654, multiset equal, 0 duplicates) — the consolidation itself is intact.
- **Top finding, P1 — the parity gate measures token multiplicity, not executed coverage** (`scripts/test-parity.mjs:127-153`). It never reads the label of a CASES row, never checks a row body, and never checks that a `test()` runner exists; `registeredCaseCount` is never read. Fixture probe: emptying both callbacks after moving their assertions to a dead helper leaves `test:parity` OK and `npm test` 1/1 pass; deleting the `test()` call outright also leaves parity OK and Node reports the file as 1 test, 1 pass. Root cause: manifest names are matched against every string literal in the file (`literalValues`, `:51-62`), and Node counts an assertion-free file as a passing test.
- **Second, P2 — a defeat on a `verdict`-condition patron card costs and reads as defiance.** `/tmp/w98-seat08-probe/defeat-verdict.ts`: loyalty 40 → 36 (−4), `failed`, note "…asked for the spare thumb and it was refused" for a bout with `victory: false`. `arenaPatronage.ts:369` keys −4 only on `condition === 'verdict'`; `arenaSeason.ts:1353-1360` writes the refusal note for the same condition. Tests pin matching thumb, wrong thumb, and victory-with-no-thumb — not defeat.
- **Third, P2 — per-case timing is gone and one file is still the runtime tail.** 261 TAP duration rows replace 2,654; `httpRateLimit.server.test.ts` (3,813 ms, 2 cases) still boots `server.ts` twice (:136, :186); the top 5 files hold 9,605 ms of 26,110 ms summed per-file time.
- **What did not regress:** 0 duplicate CASES names, 0 missing rows, 0 tautology hits (`assert.ok(true)`, `assert.equal(true, true)`, literal self-equality); save normalisation for `arenaVerdictHistory` and `arenaSeason` is wired (`saveSystem.ts:1204`, `:1206`).
- **Relevance debt is smaller, same in kind:** 95 files (36.4 %) read source/docs at test time (43,805 lines, 228 reads); 33 import no engine under test (4,725 lines, 1,322 assertions, 123 cases); the three docParity files are 9,990 lines / 2,560 assertions (10.1 %) for 163 rows.

## Evidence inspected

- **Snapshot:** `git rev-parse HEAD` → `e14e93d985c545f7b36413e2498ce67b5a6373d0`; `git status --short` non-empty before any read (not my edits). `docs/gamedev-team/wave-98/` held no files at 06:33.
- **Commands read from `package.json`:** `test` = `tsx --test src/game/*.test.ts`; `test:parity` = `node scripts/test-parity.mjs --json`; `lint` = `tsc --noEmit`.
- **`npm test`** → exit 0; TAP `tests 261`, `pass 261`, `fail 0`, `cancelled 0`, `skipped 0`, `duration_ms 14380.66`; `/usr/bin/time` real 14.61 s, user 67.11 s, sys 13.95 s. Log `/tmp/w98-seat08-npm-test.txt`.
- **`npm run test:parity`** → exit 0: `files=261 raw=25280/25280 lexical=25280/25280 nameChecks=2654 missingFiles=0 extraFiles=0 problems=0`. Manifest `scripts/test-parity-manifest.json`: files 261, registeredCases 2635, raw 25280, lexical 25280, logicalCases 2654.
- **`npm run lint`** (`tsc --noEmit`) → exit 0, 1.82 s real.
- **`wc -l src/game/*.test.ts`** → 261 files, 105,588 lines. All 261 carry the `// @consolidated-by scripts/consolidate-tests.mjs` marker, exactly one line-start `test(`, and a `for (const [caseName, run] of CASES)` loop; 2,654 CASES rows in total.
- **Gate-parser audit (read-only):** tokenized all 261 files with `scripts/consolidate-tests.mjs` `tokenize` and located rows with the gate's own `casesEntries`: 2,654 rows, 0 null names, 0 duplicate names, manifest-vs-row multiset equal for 261/261 files (0 missing, 0 extra).
- **Static scan:** 95 files call `readFileSync`/`readFile` (228 calls, 43,805 lines, 41.4 %), 14 read `.md`; 1,808 `assert.match`; 2,831 `.includes(`; lexical `assert` tokens 25,280 (raw regex 25,282). 33 files (4,725 lines, 1,322 assertions, 123 cases) import no non-test relative module. Grep for `assert.ok(true`, `assert.equal(true, true)`, self-equality: 0.
- **Assertion placement:** 22,498 of 25,280 assertions (89.0 %) sit inside CASES entry token ranges. 173 rows in 6 files hold no direct assert token and assert through a same-file helper: docParityArena 61/61, docParityCivic 31/31, docParityWorld 71/71 (`parityCase` → `ENGINE_CHECKS`), firstBloodAftermath 3/11 (`runVerdictCase`), firstBloodThumb 4/6 (`runMatrixRow`), wave40StrainPhenotype 3/9 (`runProtocolCase`).
- **Per-file TAP durations** (261 rows, sum 26,110 ms; full list parsed from the TAP log): top ten below in "Runtime and attribution".
- **Read — gate tooling:** `scripts/test-parity.mjs` all 298 lines (`literalValues` :51-62, `casesEntries` :65-112, comparison loop :127-153); `scripts/consolidate-tests.mjs` :39/:139/:229/:246; `scripts/gamedev-wave.mjs` :25-95 roster, :95-200 report validation, parity hook around :228-262.
- **Read — patron verdict path:** `src/game/arenaPatronage.ts` :316-384 (`evaluatePatronRequest`, `patronRequestEffect`), `src/game/arenaSeason.ts` :1325-1370, `src/game/arenaSeason.test.ts` :1344-1459, `src/game/types.ts` :1249-1290, `docs/arena-breeding-gambling.md:629`, `src/game/saveSystem.ts` :1204-1206.
- **Read — baselines:** `docs/gamedev-team/wave-91/08-programmer.md`, the Wave-95 consolidation report, the wave-97 synthesis / close-out figures (261 files, 2,654 cases, 25,280 assertions, TAP ~14.05 s).
- **/tmp probes (never in repo):** `/tmp/w98-seat08-probe/defeat-verdict.ts`; `/tmp/w98-seat08-probe/parity-fixture/` = copies of both gate scripts + a 2-row, 4-assertion `src/game/sample.test.ts` + 4-assertion manifest.
- **Not run:** `npm run build`, E2E, any browser/WebGL session, production save round-trip. Files were sampled, not read line by line beyond the ones listed.

## Findings

| ID | Sev | Evidence | Impact / repro | Recommended fix |
| :-- | :--: | :-- | :-- | :-- |
| P-98-01 | **P1** | `scripts/test-parity.mjs:127-153` checks raw/lexical counts, marker, `casesEntries(tokens).length`, and that every `caseName` occurs among all string literals; row labels, row bodies and the runner are never checked; `registeredCaseCount` has 0 references in the script; no self-test exists. | Fixture matrix below: gutted callbacks and a deleted `test()` runner both still print PARITY OK, and `tsx --test` reports 1 test / 1 pass / 0 fail. A 25,280-token suite can be green with zero executed assertions. | W2-PROGRAMMER-98-01 below. |
| P-98-02 | **P2** | Probe output: `loyaltyBefore 40`, `loyaltyAfter 36`, `delta −4`, `status failed`, outcomeNote "Justiciar-Prime asked for the spare thumb and it was refused; no coin is paid and favor falls." for `victory: false`. `arenaPatronage.ts:369` sets failure favor from `condition === 'verdict'` alone; `arenaSeason.ts:1353-1360`. | A lost patron bout never reaches a thumb yet is priced and narrated as refusal. Docs :629 ("another thumb, or no thumb at all") are ambiguous about defeat; tests only pin victory-with-no-thumb (`arenaSeason.test.ts:1344-1459`). | Decide: refusal = victory with a thumb given that differs from the named one ⇒ −4 and the refusal note; a defeat ⇒ −2 and a plain failure note. Add a defeat-on-verdict-card test either way. |
| P-98-03 | **P2** | 261 TAP duration rows; `httpRateLimit.server.test.ts` 3,813 ms with `spawn(process.execPath, ['--import','tsx','server.ts'], …)` twice (:136, :186); aggregate `test(... {timeout:210000})` at :219. Top 5 files = 9,605 / 26,110 ms (36.8 %). | Per-case timing attribution lost after Wave-95; a slow case inside a file (and future regressions) hides behind one file row; two real boots still cost the tail. | Have the aggregate runner record per-row ms (opt-in env or tiny wrapper) and report the top rows; share one server boot in `before()`/`after()` — expected 3,813 → ≤ 2,500 ms in-suite, 11.5 s → ≤ 7 s standalone. |
| P-98-04 | **P2** | 33 pin-only files: 4,725 lines / 1,322 assertions / 123 cases with no non-test relative import; docParity family 9,990 lines / 2,560 assertions / 163 cases; 1,808 `assert.match` + 2,831 `.includes(`. | Guide/doc wording is the only subject under test in those rows; a reformat or prose edit can fail CI without a behaviour change. | Continue converting top registry rows to engine-value tables; keep doc pins only where the guide text is the contract. |
| P-98-05 | P3 | 22,498/25,280 assertions in CASES ranges; 173 rows assert only through helpers; `parityCase`/`runVerdictCase`/`runMatrixRow`/`runProtocolCase` bodies hold the assertions. | Not a defect — a warning for any hardening: a naive "every row has an assert token" rule would fail 173 valid rows. | In the W2 gate accept a direct assert **or** a same-file helper whose declaration contains one. |
| P-98-06 | P3 | No failures: 0 duplicate row names, 0 missing rows, 0 tautologies; `saveSystem.ts:1204` `arenaVerdictHistory: (value) => normalizeVerdictHistory(value)`, `:1206` `arenaSeason: (value) => normalizeArenaSeason(value)`; `arenaSeason.ts:286` drops `requiredVerdict` unless `condition === 'verdict'`. | Consolidation preserved coverage; Wave-96/97 fields survive save normalisation; a `verdict` row without `requiredVerdict` stays unmet (fail-closed). | Keep; do not prune. |

### Headline measurements

| Check | Value (06:33–06:39 snapshot) |
| :-- | :-- |
| Test files / lines | 261 / 105,588 |
| Registered aggregate tests / CASES rows / lexical assertions | 261 / 2,654 / 25,280 |
| `npm test` | 261 pass, 0 fail, TAP 14.38 s (`duration_ms 14380.66`), real 14.61 s |
| `npm run test:parity` | OK — `files=261 raw=25280/25280 lexical=25280/25280 nameChecks=2654 problems=0` |
| `npm run lint` | exit 0, 1.82 s |
| Manifest case names matched to live CASES row labels | 2,654 / 2,654 (0 duplicates, 0 mismatches) — measured by this seat, not by the gate |
| Manifest names the gate requires to be a CASES label | 0 — names only have to occur as a literal somewhere in the file |
| Runners (`test(` line-start) per file | 1 in 261/261; a `for … of CASES` loop in 261/261 |
| Assertions inside CASES entries | 22,498 / 25,280 = 89.0 % |
| Rows with no direct assert token | 173 in 6 files (all via same-file helpers) |
| Files reading source/docs at test time | 95 (36.4 %), 43,805 lines, 228 reads |
| Heaviest file / top-5 share of summed per-file time | httpRateLimit.server.test.ts 3,813 ms; 9,605 / 26,110 ms = 36.8 % |

### What the gate checks, and what it does not

| Gate step in `scripts/test-parity.mjs` | State on this tree | Catches a gutted suite? |
| :-- | :-- | :-- |
| File set equals manifest file set (:127-136) | 261 = 261 | only if a file is deleted |
| `// @consolidated-by …` marker present | 261/261 | no — marker survives any editing |
| Raw regex `assert.<m>(` count equals baseline raw | 25,280/25,280 | yes for deleted tokens; no for tokens moved to dead code |
| Lexical `assert` token count equals baseline lexical | 25,280/25,280 | same |
| Every `caseName` appears among all file string literals (:141-150) | 2,654/2,654 | no — renamed row plus a dead literal passes |
| `casesEntries(tokens).length` equals manifest logicalCases (:142) | 2,654 = 2,654 | only if a whole row disappears |
| Row label equals the manifest `caseName` | not checked | no |
| A row body reaches an assertion | not checked | no |
| `test(` registration exists and iterates `CASES` | not checked | no |
| `registeredCaseCount` compared with live registrations | unused (0 refs) | no |
| Gate has its own tests | none | n/a |

### The 173 helper-indirect rows (all currently valid)

| File (`src/game/…`) | Rows without a direct assert token / total | Indirection | Assertions live in |
| :-- | :--: | :-- | :-- |
| `docParityArena.test.ts` | 61 / 61 | `parityCase('<id>')` | `parityCase` :4563-4578 and `ENGINE_CHECKS` :197+ |
| `docParityCivic.test.ts` | 31 / 31 | `parityCase` | same pattern |
| `docParityWorld.test.ts` | 71 / 71 | `parityCase` | same pattern |
| `firstBloodAftermath.test.ts` | 3 / 11 | `runVerdictCase(...)` | helper at :107 |
| `firstBloodThumb.test.ts` | 4 / 6 | `runMatrixRow(MATRIX[i])` | helper at :102 |
| `wave40StrainPhenotype.test.ts` | 3 / 9 | `runProtocolCase(PROTOCOLS[i])` | helper at :104 |
| **Total** | **173 / 2,654** | | |

### Parity-gate probe matrix (fixture: 2 rows, 4 assertions, manifest logicalCases 2, caseNames 2)

| Fixture state | `node scripts/test-parity.mjs` | `tsx --test src/game/sample.test.ts` |
| :-- | :-- | :-- |
| pristine | PARITY OK — `files=1 raw=4/4 lexical=4/4 nameChecks=2 problems=0` | tests 1, pass 1, fail 0 |
| both callbacks emptied; row labels renamed `row A`/`row B`; original names + 4 assertions moved into never-called `orphanedChecks()` | PARITY OK — identical counters | tests 1, pass 1, fail 0 |
| `test(...)` call deleted entirely; CASES table left in place | PARITY OK | tests 1, pass 1, fail 0 (`✔ src/game/sample.test.ts`) |

Two mechanisms let this through: (1) `caseNames` are paired against `literalValues(tokens)` — every string literal in the whole file — rather than against the first element of each `casesEntries` row; (2) the manifest count of registered tests is never compared with live `test(` registrations, and even with no registration Node reports one passing test for the file. The same blind spot lets an assertion moved out of a callback into an uncalled helper still count, because `countAssertionCalls` tokenizes the whole file. A green `261/261` therefore means 261 files, not 2,654 cases.

### Runtime and attribution

| File (`src/game/…`, top 10 by TAP duration) | ms |
| :-- | --: |
| `httpRateLimit.server.test.ts` | 3,813 |
| `serverHost.test.ts` | 1,588 |
| `arenaVerdictCamera.test.ts` | 1,533 |
| `arenaImperator.test.ts` | 1,403 |
| `gamedevWaveGate.test.ts` | 1,268 |
| `arenaAtmosphere.test.ts` | 1,094 |
| `assetProvenance.test.ts` | 839 |
| `verdictClips.test.ts` | 617 |
| `saveSystem.test.ts` | 568 |
| `arenaAudio.test.ts` | 533 |

- Summed per-file TAP time 26,110 ms over 261 rows against 14,380 ms wall — parallelism hides the tail; the top 5 are 36.8 % of the sum, the top 10 about half.
- After consolidation a TAP row is a file, so per-case attribution is gone: `httpRateLimit.server.test.ts` shows 3,813 ms for both real-server cases together, and no row shows which logical case is slow or regressing.
- The failure path is still usable: the aggregate runner throws one error listing `"N of M case(s) failed in <file>"` plus one line per failing `caseName`, so a real assertion failure still names its case.

### Checks that held

- Manifest row names vs live CASES labels: 2,654/2,654 as a multiset, 0 mismatches, 0 duplicate labels, 0 null labels (my parser, using the gate's own `casesEntries`).
- Runners: one line-start `test(` and one `for (const [caseName, run] of CASES)` loop in each of 261 files; each aggregate test name carries the file and case count.
- Totals identical to the wave-97 close-out: 261 files, 2,654 named cases, raw = lexical = 25,280.
- No hits for `assert.ok(true`, `assert.equal(true, true)` or literal self-equality; raw regex 25,282 finds two more `assert`-shaped tokens than the lexical 25,280 count, so the lexical number is the stricter of the two.
- Save compatibility for the two newest fields: `normalizeVerdictHistory` at `saveSystem.ts:1204`, `normalizeArenaSeason` at `:1206`; the latter strips `requiredVerdict` from non-verdict rows (`arenaSeason.ts:286`), so legacy rows stay unmet rather than mispaying.

## Wave-2 task

### W2-PROGRAMMER-98-01 — Bind the parity gate to live CASES rows, reachable assertions and registered runners, and prove it with mutation fixtures

- **Goal:** make `scripts/test-parity.mjs` reject the three silent-pass states in the probe matrix while still accepting today's fleet unchanged (261 files, 2,654 rows, 25,280 assertions). No `src/game/*.test.ts`, engine or doc file is edited; the manifest's five existing baseline values stay unchanged.
- **Files:**
  - `scripts/test-parity.mjs` — (a) pair each manifest `caseName` against the first (string) element of each `casesEntries` row as a multiset per file; (b) require one line-start `test(` registration per file and that the registered body references `CASES` (new manifest field `consolidatedRunners: 261`); (c) every entry must contain a lexical `assert` token or call a same-file declared helper whose declaration tokens contain one (`parityCase`, `runVerdictCase`, `runMatrixRow`, `runProtocolCase` are the 173 legitimate indirect rows); emit counters `caseRowsBound`, `rowsWithoutReachableAssert`, `runners`.
  - `scripts/test-parity-selftest.mjs` (new) — builds 5 temp fixtures in `os.tmpdir()` from copies of the two gate scripts (pristine, moved-assertions/renamed-rows, runner-deleted, one assertion removed, one row label duplicated) and runs the gate in child processes; cleans up; exits 0 only if all behave.
  - `scripts/test-parity-manifest.json` — additive fields only (`consolidatedRunners: 261`; any reachable-assert counters); never refresh the five existing counts.
  - `package.json` — one new script, `"test:parity:self": "node scripts/test-parity-selftest.mjs"`.
- **Acceptance (commands from repo root; expected numbers from this snapshot):**
  1. `node scripts/test-parity.mjs --json` → exit 0, `ok: true`, `files=261`, raw and lexical both `25280/25280`, `nameChecks=2654`, `problems=0`, `caseRowsBound=2654`, `rowsWithoutReachableAssert=0`, `runners=261`. The five legacy manifest values still read 261 / 2,635 / 25,280 / 25,280 / 2,654.
  2. `npm run test:parity:self` → exit 0 with `self-check 5/5 mutations caught` (or equivalent one line); each of the 4 gate-relevant mutations exits the child gate non-zero and names the fixture file. Pristine fixture exits 0. No fixture path survives under `os.tmpdir()` after the run, and `git status --short` shows only the four task files.
  3. On today's tree the new checks pass without a filename allowlist: 2,654/2,654 row labels equal the manifest multiset, 261/261 runners present, `rowsWithoutReachableAssert=0`, with the 173 helper-indirect rows counted as resolved (not exempted by name).
  4. `npm test` → `tests 261`, `pass 261`, `fail 0`, `duration_ms` ≤ 15,500 (snapshot 14,380.66); `npm run test:parity` → exit 0 with the counters from item 1; `npm run lint` → exit 0.
  5. Regression proof inside the self-test: deleting one assertion from the fixture still fails the existing lexical-count check (guards against weakening the gate while adding checks).
  6. `git diff --stat` lists only `scripts/test-parity.mjs`, `scripts/test-parity-selftest.mjs`, `scripts/test-parity-manifest.json`, `package.json`.
- **Out of scope:** editing, reordering or deleting any `src/game/*.test.ts`; changing the 25,280 / 2,654 baseline; converting source pins to behavioural tests; adding per-case timing; sharing the HTTP server boot; any engine, doc or guide content.
- **Runner-up (if this slot is taken or a second task is opened):** **W2-PROGRAMMER-98-02 — settle and pin the verdict-card defeat penalty.** Choose −2 (ordinary failure) or −4 (the docs' "no thumb at all") for a `verdict`-condition patron card lost on the sand; change `patronRequestEffect` / the note in `arenaSeason.ts` to match; add a defeat-on-verdict-card case. Acceptance: probe case yields 40 → 38 with `failed` and a non-refusal note if −2 (current: 40 → 36 and "…was refused"); matching-thumb, wrong-thumb and victory-no-thumb tests unchanged; `npm test` 261 pass / 0 fail with the new case folded into `arenaSeason.test.ts` and the manifest refreshed to its new assertion total. Third in line: share the `httpRateLimit` server boot (3,813 → ≤ 2,500 ms in-suite).

## Confidence

- **High** on the counts and gate behaviour: 261 files / 105,588 lines / 2,654 rows / 25,280 assertions, TAP 261 pass 0 fail 14.38 s, parity counters, lint exit 0, the row-name multiset equality and the three fixture outcomes are all directly executed or parsed in this session and reproducible from the commands quoted.
- **High** on P-98-01 and P-98-02: both are reproduced, not inferred — the fixture matrix for the gate and the `/tmp/w98-seat08-probe/defeat-verdict.ts` output (loyalty 40 → 36) for the patron path.
- **Medium** on impact sizing: the 36.8 % top-5 share is one 8-core run with concurrent edits; a per-row timing collector and the HTTP boot saving are estimates, not implemented. "Reachable assertion" resolution is a design checked against the 173 indirect rows by token inspection, not a finished patch.
- **Unverified:**
  - No E2E, no browser/WebGL, no `npm run build`, no production save round-trip; `tsc --noEmit` and unit tests only.
  - Not every file was read line by line; the suite-wide view is scripted, so a given file flagged "static" could still assert something behavioural.
  - The patron-defiance penalty's intended design is not settled: Wave-97 docs say "no thumb at all" while the probe shows defeat gets the same −4; I did not see a Wave-97 test or design note that decides this for a lost bout.
  - Timing numbers are a single run on a busy machine (user 67.1 s > real 14.6 s); file-level rows are stable enough to name the tail, not to millisecond precision.
  - `docs/gamedev-team/wave-98/` siblings did not exist at read time; the findings are this seat's independent view, and the manifest / gate script were not edited.
  - The running `git status` dirty set was not attributed file-by-file; only the files I read are characterised here.

Only file written is this report. No app/tests/git changes.

# Wave 95 — 05 test consolidation: one CASES table per file, 2,601 registered cases → 258

**Seat:** test-consolidator · **Task:** task-48 (`W2-TEST-94-01`) · **Tree:** HEAD `a53b784` + dirty Wave-94 / Wave-95 work, no peer change reverted, no git commit · **Scope:** test files, converter, parity script/manifest, docs.

## Verdict

**PASS — W2-TEST-94-01 is implemented on the final Wave-95 tree: 258 test files register exactly 258 `npm test` cases (target ≤400), and all 2,620 original case names, 24,750 assertion call sites and 24,750 lexical assertion tokens are preserved.**

- Registered cases **2,601 → 258** (−2,343, −90.1%); test files **258 → 258**.
- Assertion call sites **24,750 → 24,750** by both the raw regex counter and the lexical token counter; parity is exact across the whole fleet.
- Original case names **2,620 / 2,620** present in their own file (manifest multiset check, `nameChecks=2620`).
- `npm test`: **tests 258, pass 258, fail 0, cancelled 0, skipped 0, exit 0**; TAP `duration_ms 13378.888667`, `/usr/bin/time -p` real **13.63 s**.
- `npm run lint` exit 0; `npm run build` exit 0 (`✓ built in 1.35s`; pre-existing >500 kB chunk-size warning); focused pilots + all eight hand-built tables **10 / 10 pass** in 1.71 s.
- Parity re-run: `node scripts/test-parity.mjs` → `files=258 raw=24750/24750 lexical=24750/24750 nameChecks=2620 missingFiles=0 extraFiles=0 problems=0` / `PARITY OK`.
- Nothing skipped, deleted or merged away by name; converter rerun is deterministic and `--write --all` now reports `no transform-eligible files remain`.

Acceptance criteria:

1. **pass — wholesale static conversion.** The 248 remaining mechanically eligible files were converted with `node scripts/consolidate-tests.mjs --write --all` into one marker + one typed `CASES: Array<[caseName: string, run: () => void | Promise<void>]>` table + one aggregate runner per file; all 2,405 logical cases and 21,611 assertion tokens in those files survive. The Wave-94 pilot runner's failure collection is unchanged, so a failing row reports `N of M case(s) failed in <file>` with `- <caseName>: <message>`.
2. **pass — dynamic tables.** Six dynamic-registration files hand-built as CASES tables (the five named by Wave 94 plus the new Wave-95 `firstBloodAftermath.test.ts`): `docParityArena` 61, `docParityCivic` 31, `docParityWorld` 71, `firstBloodThumb` 6, `firstBloodAftermath` 11, `wave40StrainPhenotype` 9 rows. Loop bodies moved verbatim into one runner per original iteration, selected by the same literal id / input; no assertion was added or dropped. `docParityRegistry.ts` is the existing helper module, not a test file.
3. **pass — timeout wrappers.** `httpRateLimit.server.test.ts` (2 rows, 10 assertions) and `serverHost.test.ts` (3 rows, one with a 90,000 ms timeout, 9 assertions) keep their `{ timeout }` semantics through a per-row `timeoutMs` third tuple field and a `Promise.race` guard that rejects with `case timed out after <N>ms` and clears its timer in `finally`; aggregate runner timeouts are 210,000 ms and 120,000 ms.
4. **pass — Wave-95 tests folded in.** The snapshot is post tasks 44–47: suite 2,574 → 2,601 before this seat; all **27** new Wave-95 tests (including `firstBloodAftermath`'s 11) are inside the 258 tables and their manifest rows.
5. **pass — exact parity evidence.** Repository manifest [test-parity-manifest.json](../../../scripts/test-parity-manifest.json) holds baseline totals and per-file `caseNames`, `logicalCaseCount`, `registeredCaseCount`, `assertCallsRaw`, `assertCallsLexical`; [test-parity.mjs](../../../scripts/test-parity.mjs) re-checks all of it from live source tokens. `--count` spot checks: `asceticEngine.test.ts` cases=1, 198=198; `docParityArena.test.ts` cases=1, 1243=1243; `httpRateLimit.server.test.ts` 10=10.
6. **pass — failure still names its case.** A temporary deliberate throw in `worldFirstOnboarding.test.ts` exited 1 with `1 of 4 case(s) failed in worldFirstOnboarding.test.ts:` and `- a clean new campaign opens the 3D city and the 2D trial is read-only: deliberate-parity-probe`; the file was then restored (sha256 prefix `7628915d919e` matched before/after).
7. **pass — docs updated.** Root [README.md](../../../README.md) now states 258 registered cases / 2,620 original cases / 24,750 assertions; this seat appended a Wave-95 row to [docs/gamedev-team/README.md](../README.md) and a Wave-95 section to [LEARNINGS.md](../LEARNINGS.md).

## Evidence inspected

- Read first: [Wave-94 report](../wave-94/09-test-consolidation.md) in full, [consolidate-tests.mjs](../../../scripts/consolidate-tests.mjs) in full, pilot tables in [asceticEngine.test.ts](../../../src/game/asceticEngine.test.ts) and [suspicionEscalation.test.ts](../../../src/game/suspicionEscalation.test.ts), [package.json](../../../package.json) test/lint scripts, and [gamedev-wave.mjs](../../../scripts/gamedev-wave.mjs) report-heading / placeholder / link / duplicate-title rules.
- Baseline (after Wave-95 tests, before this seat): `/tmp/before-npm-test.txt` and `/tmp/before-junit.xml` → **2,601 pass, 0 fail**, TAP `duration_ms 12348.4`, 258 files; `/tmp/scan-before.json` → 2,425 convertible cases, 24,750 raw = 24,750 lexical assertions, 248 eligible files.
- Final: `/tmp/final-npm-test.txt` → **tests 258, pass 258, fail 0, cancelled 0, skipped 0, unimplemented 0, duration_ms 13378.888667**, wall 13.63 s; `/tmp/focused-final2.txt` → 10 files / 10 tests pass / 0 fail, `duration_ms 1710.890334`, wall 1.82 s; `/tmp/parity-after.json` and `/tmp/scan-after.json` → 258 files, 258 line-start tests, 24,750 raw = 24,750 lexical assertions, `eligibleFiles: 0`.
- Build: `/tmp/final-build.txt` → `npm run build` exit 0, `✓ built in 1.35s`; the >500 kB chunk-size warning predates this seat (no bundle-affecting edit).
- Probe output: `/tmp/failure-probe-after.txt` → exit 1 and the named case line quoted above.

Before / after census:

| measure | before | after |
| --- | ---: | ---: |
| test files | 258 | 258 |
| registered `npm test` cases | 2,601 | **258** |
| original logical case names | 2,620 | 2,620 |
| assertion calls, raw regex | 24,750 | 24,750 |
| assertion calls, lexical tokens | 24,750 | 24,750 |
| full `npm test` pass / fail | 2,601 / 0 | **258 / 0** |
| TAP full-suite duration | 12,348.4 ms | 13,378.9 ms |

Per-mechanism breakdown (assertions are raw = lexical in every row):

| mechanism | files | logical cases | before registered | after registered | assertion tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| Wave-94 pilot CASES tables | 2 | 21 | 2 | 2 | 289 |
| mechanical static conversion | 248 | 2,405 | 2,405 | 248 | 21,611 |
| hand-built dynamic tables | 6 | 189 | 189 | 6 | 2,831 |
| timeout wrappers | 2 | 5 | 5 | 2 | 19 |
| **total** | **258** | **2,620** | **2,601** | **258** | **24,750** |

Hand-built / wrapped spot checks (manifest values, all rows present in the final suite):

| file | before registered | CASES rows | raw / lexical assertions |
| --- | ---: | ---: | ---: |
| `docParityArena.test.ts` | 61 | 61 | 1243 / 1243 |
| `docParityCivic.test.ts` | 31 | 31 | 917 / 917 |
| `docParityWorld.test.ts` | 71 | 71 | 400 / 400 |
| `firstBloodThumb.test.ts` | 6 | 6 | 51 / 51 |
| `firstBloodAftermath.test.ts` | 11 | 11 | 128 / 128 |
| `wave40StrainPhenotype.test.ts` | 9 | 9 | 92 / 92 |
| `httpRateLimit.server.test.ts` | 2 | 2 | 10 / 10 |
| `serverHost.test.ts` | 3 | 3 | 9 / 9 |

Mechanical spot checks (same manifest check): `officePracticesUi` 5 → 1, 127 = 127; `arenaAudio` 26 → 1, 224 = 224; `saveSystem` 43 → 1, 330 = 330; `worldFirstOnboarding` 4 → 1, 32 = 32; pilots `asceticEngine` 15 logical / 1 registered, 198 = 198 and `suspicionEscalation` 6 logical / 1 registered, 91 = 91.

## Findings

- **Callbacks must be copied verbatim, never re-indented.** The first wholesale run failed exactly one test in `officePracticesUi.test.ts`: the converter's `c.callbackSource.split('\n').join('\n  ')` added two spaces to every callback line, which also rewrote the contents of multi-line template literals (that case compares rendered panel indentation). Fix: reversed the injected two-space prefix on all 2,405 multi-line entries across the 248 files (deterministic inverse of the converter's transform) and changed `transformSource` to emit `` `  [${c.nameRaw}, ${c.callbackSource}],` `` with no whitespace rewrite. After the fix the focused `officePracticesUi` test passes and the full suite is green; this also prevents the same silent semantic change in future conversions.
- **Converter is deterministic and rerunnable.** `--write --all` scans every `src/game/*.test.ts`; with an explicit file list it only considers those files; with no arguments it processes all transform-eligible files and reports when none remain. It refuses files with blockers and exits non-zero for them unless in `--all` mode (where already-consolidated files are skipped). Re-running on this tree prints `--write --all: no transform-eligible files remain` and changes nothing; the two timeout files stay in `blockedFiles` by design because their top-level options are handled by the hand wrapper.
- **Parity has two independent counters.** The raw regex count (line-start assertion calls) and the lexical token count (template-literal/comment-aware) both equal 24,750 before and after. Per-file manifest baselines carry the original junit registered-case names (2,601 registered names) plus the pilot's 21 logical table names for a total `nameChecks=2620`; each name is matched as a literal token in its own file, and the files list must match the live `src/game/*.test.ts` census exactly (missingFiles=0, extraFiles=0).
- **Dynamic files keep their loop semantics without dynamic test registration.** Each iteration is now one row of the file's single CASES table and executes inside the shared try/catch collector; ids are still looked up from the original registry with the same explicit throw on a miss, and helper bodies are byte-verbatim copies of the original loop bodies. `docParityWorld` keeps its top-level uniqueness assertion before the table.
- **Timeout guards are preserved, not dropped.** The wrapper races each row against its per-row `timeoutMs` (or the aggregate timeout when absent), rejects with a message naming the duration, clears the timer after completion, and keeps the two files' original `{ timeout: 90_000 }` bounds at row level.
- **Runtime is honestly reported, not claimed as a win.** Final TAP duration is 13.38 s vs the 12.35 s baseline (shared tree, same 258 module files loaded, one runner per file). The win is registered-case count and parity, not wall time; no test body was shortened to chase timing.
- **No pruning was done.** No assertion-only removal was justified under the parity rule, and none was performed; coverage stays at 24,750 source assertion sites across 2,620 named cases.

Limits / unverified:

- The pre-conversion working-tree snapshot was not kept (the 248 files were converted in place in this session), so byte-level restoration after the indentation fix is guaranteed by the exact inverse-transform construction and confirmed by token parity + the green suite, not by an independent old/new whole-file diff. The changed converter now copies callbacks byte-for-byte, so future runs have direct parity.
- This seat did not run the 70-script E2E fleet (only unit tests, lint, build and parity); the animation peer's registered `ANIM-` 2/2 E2E remains the browser evidence for Wave 95. The parity script is not wired into `package.json` or CI (package.json was not edited in this task; proposed below).
- Wall-clock measurement is load-sensitive on this shared machine; only the registered-case target (258 ≤ 400) and exact assertion/name parity are claimed as deterministic.

## Wave-2 task

**W2-TEST-95-01 — wire the parity check into the standing verification gate.** Add a `test:parity` npm script that runs `node scripts/test-parity.mjs --json` and have the Wave/CI verification checklist fail when it exits non-zero. Acceptance on the current tree: no source/test changes are needed, the command exits 0 and prints `files=258 raw=24750/24750 lexical=24750/24750 nameChecks=2620 ... problems=0`; removing one CASES row or adding an unregistered `src/game/*.test.ts` makes it exit 1 with the affected file named. Files: `package.json`, the lead's verification script/checklist, this report's evidence line. Deliberately deferred here because `package.json` was outside the chosen edit set for task-48.

## Confidence

- **High** on the census and parity: the manifest is per-file, the token counters agree (24,750 = 24,750), `nameChecks=2620` over 258 files, the final `npm test` is 258/258 pass, and the zero-eligible rerun proves the converter settled. The failure probe shows a broken callback still surfaces its case name.
- **High** on the hand-built conversion and timeout guards: each focused file passes (10 files / 10 tests), their row counts equal the pre-existing junit counts, and all original literal case names and assertion tokens match the manifest; the new Wave-95 tests are inside those rows.
- **Medium** on behavior equivalence beyond what the suite and parity counters observe: no old/new byte snapshot of the 248 pre-fix files was saved, and the full E2E fleet was not rerun by this seat. The observed template-literal regression was the only detected semantic difference and is fixed at the converter, not masked in a test.

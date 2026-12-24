# Wave 94 — Test consolidation: design and two-file pilot

**Seat:** test-architect · **Task:** task-43 · **Tree:** `a53b784` + dirty Wave 94 edits (no commit, no peer work reverted).

## Verdict

**Pilot passed; wholesale application is advisable only as a staged Wave-2 — not as one blind mechanical run.**

- Two pilot files, 21 logical cases, now register **2** `node:test` cases (one per file).
- [asceticEngine.test.ts](../../../src/game/asceticEngine.test.ts): 15 cases → 1; [suspicionEscalation.test.ts](../../../src/game/suspicionEscalation.test.ts): 6 cases → 1.
- Registered suite total **2593 → 2574** (−19).
- Full `npm test` after: **tests 2574, pass 2574, fail 0, cancelled 0, skipped 0, exit 0**.
- `npm run lint`: exit 0.
- Focused `tsx --test` on both pilots: tests 2, pass 2, fail 0.
- Assertion parity is exact: 198 → 198 (`asceticEngine.test.ts`) and 91 → 91 (`suspicionEscalation.test.ts`), by both the raw regex count and the lexical token count; fleet total stays 24429.
- All 15 + 6 original case names remain in their files; all 21 callback bodies match their originals after trim/indent normalisation.
- Design: each file keeps its own module scope and gains a typed `CASES` table plus one runner test. Assertion text, case order, helpers and imports are untouched; failures name every failing case.
- Fleet ceiling: 257 files. The mechanical converter accepts 250 files; converting only those gives 250 + 183 = **433** registered cases, still above 400.
- Reaching ≤400 requires hand tables for **five dynamic-registration files**, giving about **260**; the three remaining `{ timeout }` registrations bring the all-files floor to **257**.

## Evidence inspected

- Baseline command: `npm test` → `tests 2593 / pass 2593 / fail 0 / skipped 0 / duration_ms 16594.610125`, exit 0.
  - Saved at `/tmp/wave94-test-architect/before.txt` and `/tmp/wave94-test-architect/before-junit.xml`.
- Post-pilot run → `tests 2574 / pass 2574 / fail 0 / skipped 0 / duration_ms 13428.51975`, exit 0.
  - Saved at `/tmp/wave94-test-architect/after.txt`.
- [package.json](../../../package.json) line 17 — `test` is `./node_modules/.bin/tsx --test src/game/*.test.ts`; `lint` is `./node_modules/.bin/tsc --noEmit`.
- Node v26.14.0; `tsconfig.json` target ES2022, `strict`.
- [consolidate-tests.mjs](../../../scripts/consolidate-tests.mjs) was read in full before and after edits; it supports `--scan [--json]`, `--count <files> [--json]`, a stdout preview, and `--write` restricted to the two-file allowlist.
- [gamedev-wave.mjs](../../../scripts/gamedev-wave.mjs) heading, placeholder, link and title-uniqueness rules were read; peer reports [01-ascetic.md](01-ascetic.md), [03-suspicion.md](03-suspicion.md), [04-dose.md](04-dose.md), [00-synthesis.md](00-synthesis.md) were read for conventions.
- Fleet census with `node scripts/consolidate-tests.mjs --scan --json` (before, saved `/tmp/wave94-test-architect/scan.json`):
  - 257 test files.
  - 2423 line-start `test(` calls.
  - 170 loop-registered cases.
  - **2593** registered (2423 + 170).
  - 24429 assertion calls under both the raw regex and the lexical token counter.
  - 180 async callbacks.
  - 93 files read source/docs at run time.
  - 0 `node:test` hook imports, 0 `describe`/`suite` imports, 0 test options in the 250 eligible files, 0 callback parameters, 0 `this` uses, 0 `test.skip`/`only`/pending modifiers, 0 mock API, 0 top-level `await`.
- Option-bearing files (2):
  - [httpRateLimit.server.test.ts](../../../src/game/httpRateLimit.server.test.ts) — 2 tests with `{ timeout: 90_000 }`.
  - [serverHost.test.ts](../../../src/game/serverHost.test.ts) — 3 tests, 1 with a timeout options object.
  - Their 5 registrations cannot use the mechanical path without losing the timeout.

### Refused files and current registrations

| File | Registrations | Why refused | Hand path |
| --- | ---: | --- | --- |
| [docParityArena.test.ts](../../../src/game/docParityArena.test.ts) | 61 | one `test()` inside a `for` over the registry | literal table built from registry |
| [docParityCivic.test.ts](../../../src/game/docParityCivic.test.ts) | 31 | same loop shape | literal table |
| [docParityWorld.test.ts](../../../src/game/docParityWorld.test.ts) | 71 | same loop shape | literal table |
| [firstBloodThumb.test.ts](../../../src/game/firstBloodThumb.test.ts) | 6 (2 static + 4 rows) | loop-generated names | hand table then mechanical |
| [wave40StrainPhenotype.test.ts](../../../src/game/wave40StrainPhenotype.test.ts) | 9 (6 static + 3 rows) | loop-generated names | hand table then mechanical |
| [httpRateLimit.server.test.ts](../../../src/game/httpRateLimit.server.test.ts) | 2 | options object + third arg | timeout on aggregate runner |
| [serverHost.test.ts](../../../src/game/serverHost.test.ts) | 3 (2 static + 1 options) | options object + third arg | timeout on aggregate runner |

- Blocked-file registrations before the pilot: 183 = 163 doc-parity + 6 `firstBloodThumb` + 9 `wave40StrainPhenotype` + 2 `httpRateLimit.server` + 3 `serverHost`.
- Eligible files carried 2410 registrations → 2410 + 183 = 2593.

### Pilot candidates

| File | Cases | Lines | Assertion calls | Notes |
| --- | ---: | ---: | ---: | --- |
| [asceticEngine.test.ts](../../../src/game/asceticEngine.test.ts) | 15 | 540 | 198 | equal 155, ok 12, match 18, deepEqual 10, doesNotMatch 2, notEqual 1; one async case reading files; React `renderToStaticMarkup` coverage; source-text pins |
| [suspicionEscalation.test.ts](../../../src/game/suspicionEscalation.test.ts) | 6 | 275 | 91 | equal 59, ok 28, deepEqual 3, notEqual 1; all sync |
| [saveSystem.test.ts](../../../src/game/saveSystem.test.ts) | 43 | 1776 | 330 | `canTransform=true`; scan found **no hooks** (the concern in the brief), but it is large and carries concurrent Wave-94 edits, so it was left for Wave 2 |

- Failure probe on a throwaway copy in `/tmp/wave94-test-architect/failure-probe/` (relative imports rewritten to absolute, one assertion flipped, one extra failing assertion injected):
  - exit 1; `tests 1 / fail 1`.
  - message began `Error: 2 of 6 case(s) failed in suspicionEscalation.test.ts:` and listed both failing case names.
  - The probe was never placed in the repository.

### Commands run

- `npm test` — before and after (numbers above).
- `npm run lint` — exit 0 (about 1.9 s).
- `./node_modules/.bin/tsx --test src/game/asceticEngine.test.ts src/game/suspicionEscalation.test.ts` — tests 2, pass 2, fail 0.
- `node scripts/consolidate-tests.mjs --scan [--json]`, `--count --json <pilot files>` before and after, preview and `--write <pilot files>`.
- `node scripts/gamedev-wave.mjs --wave 94 --implementation --require-synthesis --json` — exit 0, `ok: true`, issues 0, warnings 0, with this report at 213 lines.

### What was not run

- E2E suite (`tests/e2e/run-e2e.mjs`), `npm run build`, a dev/production server, or any browser check.
- Any change to the remaining 255 files; any hand conversion of the 5 dynamic or 2 option-bearing files.
- Any benchmark beyond the two single `npm test` duration samples.

## Findings

### F1 — Chosen design: per-file `CASES` table plus one runner test

- Rejected: merging files — breaks relative-path source pins and collides helper names across 250 modules; the 93 source-reading files make this the riskiest option.
- Rejected: dropping registrations or filtering — loses assertions.
- Rejected: deleting tests — not authorized.
- Keeping the transform inside each file preserves module scope, import/source paths, helper hoisting and top-level side-effect order.
- The script prepends `// @consolidated-by scripts/consolidate-tests.mjs` (line 1).
- It replaces the first test statement with the typed table: `src/game/asceticEngine.test.ts:55`, `src/game/suspicionEscalation.test.ts:60`.
- It appends the runner: `src/game/asceticEngine.test.ts:545`, `src/game/suspicionEscalation.test.ts:280`.

### F2 — Runner contract

- Each entry is `[caseName, callback]`; callbacks are copied verbatim apart from a two-space reindent, and `async` is preserved where present.
- The runner awaits every entry in original order and collects `{ caseName, error }`.
- If any failed it throws one `Error` whose first line is `<n> of <N> case(s) failed in <file>:`, followed by one `  - <case name>: <message>` line per failure, with the original errors attached as `cause`.
- It uses `throw new Error`, never `assert.fail`, so the assertion census does not change.
- All cases run even after a failure; the probe proved two failures are both reported in one line each.
- Probe output shape:

```
✖ suspicionEscalation.test.ts — 6 cases
ℹ tests 1 · pass 0 · fail 1
Error: 2 of 6 case(s) failed in suspicionEscalation.test.ts:
  - evaluateSuspicion opens an interrogation for a Damnatio exposure at turnover, without accrueImperialSuspicion: the strike is recorded
  - a resolved record without resolvedCycle round-trips through a save and is eligible again: second probe
```

### F3 — Trade-offs accepted for the pilot

- TAP sees one failing test per failing file, not N.
- Per-case pass timing and `--test-name-pattern` filtering by logical case name disappear; the file-level aggregate title remains.
- A hung case blocks its file's remaining cases.
- Cases already ran sequentially in one process per file, so module-state sharing was pre-existing.
- No hooks existed that the aggregation could break.

### F4 — Parity evidence

- `--count --json` before vs after:
  - ascetic cases 15 → 1, raw asserts 198 → 198, lexical 198 → 198.
  - suspicion 6 → 1, raw 91 → 91, lexical 91 → 91.
- Fleet raw and lexical totals were both 24429 before and after the pilot.
- Trim-normalised original callback bodies are found in the new files 15/15 and 6/6; every original case-name string is still present.
- Original files were copied to `/tmp/wave94-test-architect/before/` first; the pilot's diff is exactly the marker, the table, the runner and reindent.

### F5 — Why the fleet needs hand work

| Approach | Registered cases | Meets ≤400? |
| --- | ---: | --- |
| baseline | 2593 | no |
| pilot only (2 files → 2 cases) | 2574 | no |
| all 250 eligible → 1 each, 7 refused files unchanged | 433 | no |
| plus five dynamic files hand-converted | 260 | yes |
| plus two timeout files wrapped | 257 | yes |

- The 7 refused files are the 5 dynamic-registration files above plus the 2 timeout files.
- Mechanical conversion of all 250 eligible files would leave those 7 files registering 183 cases and produce **433** — not ≤400.
- Hand-converting the five dynamic files (178 registrations → 5 tables) gives 250 + 5 + 5 = **260**; also solving the timeout files (keep `{ timeout }` on the aggregate, or one runner per timeout group) gives **257**.
- Auto-converting the dynamic files is not offered: their test names come from a loop variable and the bodies read per-row data, so the table must be written deliberately.

### F6 — Scope relaxations made during the scan

- Top-level code between tests is not blocked: `node:test` runs callbacks only after the whole module body has evaluated, so keeping those declarations in place is order-equivalent.
- Trailing newline is not required for a final test statement.
- Member expressions such as `/chosen/i.test(after.markusBriefing)` are not mistaken for `test.after`.
- The scan's assert counters and line-start count agree with the measured run (2593 = 2423 + 170), which is the cross-check on these rules.

### F7 — Runtime and removals

- The duration sample moved 16.59 s → 13.43 s; this is one sample on a dirty tree and is not claimed as a speed-up.
- Collapsing TAP cases does not remove tsx startup cost (still one process per file); only reducing the file count would, and that was not attempted.
- The reason to consolidate is the registered-case budget and readable grouped failures, not a promise of wall-time savings.
- Nothing was removed: no assertion, case name, helper or file was deleted; duplicate pins were not pruned in this wave.

### F8 — Legacy-test removal: definition and guardrails

- Counting fewer TAP cases is not evidence that a test is legacy; the pilot is pure regrouping.
- A test qualifies for removal only when **all** of these hold:
  - no behavioural or assertion value: deleting it cannot flip any other test or observable contract, and it is not the only assertion of a production behaviour;
  - it is a duplicate pin: another remaining case asserts the same production value through the same path, recorded as a file:line pair;
  - or it is a source-text pin that a stronger behavioural assertion already supersedes (the string it greps is implied by a render/behaviour check that still runs).
- Explicitly not sufficient: another test happens to pass, a doc-parity test "looks redundant", slowness or flakiness, a duplicate-sounding name without line-level proof, or a nicer TAP counter.
- Procedure: cite the surviving assertion; remove one duplicate pin per change, outside a mechanical conversion batch; run the affected file and the full suite; record the census delta and both file:line pairs in the report.
- After a legitimate removal the assertion census drops by design; the 24429 parity rule applies only to the mechanical and pilot path, never to a pruning change.
- Any future pruning needs its own per-case proof and is out of scope for task-43.

## Wave-2 task

### W2-TEST-94-01 — Convert the remaining 255 test files with the per-file CASES runner, hand-writing five dynamic tables and two timeout wrappers

- **Scope:** the 255 remaining `src/game/*.test.ts` files only; no app code, no assertion deletion, no file merges.
- **Mechanical:** the 248 files that still pass `--scan` eligibility.
- **Hand:** the 5 dynamic files and the 2 timeout files named above.
- `saveSystem.test.ts` can take the mechanical path despite its size; convert it in its own verified batch.

#### Steps

1. Re-run `node scripts/consolidate-tests.mjs --scan --json` and record the baseline as `before` JSON; confirm 24429 raw assertion calls, 180 async callbacks and the same 7 hard files.
2. Add an explicit `--all` or an approved allowlist expansion to the script; do not silently widen the pilot allowlist.
3. Convert the 248 eligible files in small batches; after each batch run focused `tsx --test <batch files>`, `npm run lint`, and `--count --json` parity for the batch. Expect each file to report `cases=1`, the same raw/lexical assertion totals, and every original case name still present.
4. For the five dynamic files, replace each loop with a literal `CASES` table built from the same registry, keeping the template-literal names in entry position and the loop body per row.
5. For the two timeout files, put the timeout option on the aggregate runner (or keep one aggregated runner per timeout value) so the 90 s budget still applies.

#### Acceptance

- Full `npm test` exit 0 with **tests ≤ 400**, pass equal to tests, fail 0, skipped 0.
- `--scan` shows zero eligible files and no unexpected blockers.
- Fleet raw assertion census is 24429 (or any hand-table delta is itemised per file).
- Failure-naming probe repeated on one converted file per batch pattern.
- `npm run lint` exit 0.
- Every original case name is still literally present.
- Target after all 257 files: **257** registered cases.

#### Stop rule and estimate

- If a file's assertion count or case names do not match, restore that file from its saved copy only (never peer edits), record it as blocked, and continue.
- Do not declare the ≤400 target met until the five dynamic files are actually converted — the mechanical pass alone lands at 433.
- Script/batch work is small (248 non-interactive conversions); the hand work is five registry-to-table rewrites plus two timeout wrappers, roughly half a seat-day including full-suite and parity verification.

## Confidence

- **High** on the measured pilot result: both files pass focused and full suites, lint is clean, counts are 2593 → 2574 with 0 failures, assertion parity is 198/198 and 91/91 under two independent counters, and the failure probe names its cases.
- **High** on the fleet arithmetic: two independent censuses agree (2423 static + 170 dynamic = 2593; raw and lexical assertions both 24429 before and after).
- **Medium** on the 255-file outcome until the five dynamic tables and two timeout wrappers are actually written and the hand-edit parity is re-measured.
- **No claim** is made about wall-time improvement or about pruning any assertion.
- The tokenizer is a pragmatic lexer, not a TypeScript parser, but its scan agrees with observed registrations on all 257 files and refuses anything it cannot classify.

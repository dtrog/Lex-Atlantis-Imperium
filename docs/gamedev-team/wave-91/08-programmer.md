# Wave 91 — Programmer Review

Seat 08 · Programmer · owner of the unit-test suite audit (task-8).
Snapshot read 2026-12-24 00:56:54–00:58:30 +0100 at HEAD `38179203d3f2` (short `3817920`), Node v26.14.0. `src/game/*.test.ts` only; the frozen brief and `lex-gamedev-team` skill were read first.

## Verdict

**PASS on runtime, conditional on relevance — the suite is fast and green, but roughly a third of it is static text-pinning, not behavioural testing. The cost is maintenance, not wall time.**

- 251 test files, 94,509 lines, **2,544 tests, 2,544 pass, 0 fail**, 24.77 s in the TAP run (24.91 s `/usr/bin/time` real, 77.55 s user, 17.05 s sys, 338 MiB RSS). Brief baseline was 18.96 s.
- Per-test median **1.63 ms**, p90 21.25 ms; only 8 tests are ≥ 500 ms, but those 8 hold **40.4 %** of summed test time. Engine logic is cheap; two HTTP tests that boot the real server twice are the avoidable tail.
- **Top finding (P1):** 81 of 251 files (**37,961 lines = 40.2 %** of the suite, 842 tests) read `.ts/.tsx/.md` source text at test time and regex/substring-pin it: 1,577 `assert.match` and 2,642 `.includes` assertions, 335 of them negative pins. Reformatting source can break CI while a real behaviour bug passes.
- **Second (P1):** `docParityRegistry.test.ts` alone is **10,053 lines = 10.6 %** of the suite for 164 generated tests; 95.1 % of it is one hand-inlined `ENGINE_CHECKS` block. One registry row is duplicated (test `doc parity: arena-wounds-sand-remembers` runs twice), and 43 "check" bodies (1,040 lines) only assert doc text against source substrings.
- **Third (P2):** 171 distinct pinned patterns repeat across files (365 file-pattern pairs); 76 long doc literals repeat across registry ids; 169 files re-call `createInitialCampaign` (716 calls, 27 local factories).
- **Not broken:** 0 `assert.equal(x, x)` / `assert.ok(true)` tautologies; 130 test files sit beside a sibling engine (61,095 test lines vs 69,129 engine lines) and are the part worth keeping; the user-reported Mädchen first-blood crash area is a **coverage gap** (CombatArena3D is never executed by a test, only regex-pinned), not a claimed root cause here — seat 01 owns the repro.
- Plan: prune and consolidate relevance first (W2 task below: split registry, delete duplicate, table-drive pure pins), then runtime (share the HTTP server boot, merge micro-files). No test deleted without an assertion-multiset diff.

## Evidence inspected

- **Snapshot:** `git rev-parse HEAD` = `38179203d3f20be6d6b57b0c241f13b90b62723a`; `wc -l src/game/*.test.ts` = 251 files / 94,509 lines. `npm test` = `./node_modules/.bin/tsx --test src/game/*.test.ts` (package.json).
- **Full suite run:** `npm test` TAP: `# tests 2544`, `# pass 2544`, `# fail 0`, `# skipped 0`, `# duration_ms 24767.95`. `/usr/bin/time -l npm test`: real 24.91 s, user 77.55 s, sys 17.05 s, max RSS 353,763,328 B. TAP and timing kept in `/tmp/wave91-seat08/tap.txt`.
- **Per-test parse of all 2,544 TAP durations:** sum 38,552.6 ms, median 1.63 ms, p90 21.25 ms, p99 170.96 ms, max 2,889.36 ms; ≥ 500 ms: 8 tests, ≥ 100 ms: 46, ≥ 50 ms: 112, ≥ 1 ms: 1,607.
- **Standalone per-file run of all 251 files** (`/tmp/wave91-seat08/perfile.sh`, one `node --test`/`tsx --test` per file, 8 parallel): all rc 0; node-reported duration sum 189,856 ms; wall sum 268.7 s. Table in `/tmp/wave91-seat08/perfile.txt` (`file|tests|node_ms|wall_s`).
- **Static scan of all 251 files:** 24,038 `assert.*(` calls — 16,284 equal/deepEqual, 5,525 `assert.ok`, 1,921 `assert.match`, 308 other; 87 files use `readFile*` (250 calls); 81 files read source/doc text; 62 use literal `.ts/.tsx` paths; 11 read `.md`; 1,577 `assert.match(var, /regex/)`; 2,642 `assert.*(...includes(...))`; 335 negative `.includes` pins; 91 test names match source/pin/wire/declares/sync; 183 test names cite a Wave number; duplicate test names: 1 group; duplicated pinned literals: 171 patterns in ≥ 2 files (365 pairs); literal tautology regex: 0 hits.
- **Read in full or in large part:** `src/game/docParityRegistry.test.ts` lines 1–60, 430–500, 9,980–10,053; `src/game/docParityRegistry.ts` around :2403 and :2729–2790; `src/game/arenaVerdictFallen.test.ts` (all); headers of `src/game/arenaPlayability.test.ts`, `src/game/arenaSkeletalAction.test.ts`, `src/game/doctrineQuarantine.test.ts`, `src/game/madchenBloodRites.test.ts`, `src/game/combatEngine.test.ts:961`; `src/game/httpRateLimit.server.test.ts:120–200`; `src/game/serverHost.test.ts:60–98`. Not every one of the 94,509 lines was read line by line; bulk counts are scripted, spot findings were opened.
- **Looked at, no anomaly:** test names and durations for `docParityRegistry`, `arenaShow`, `arenaPlayability`, `saveSystem`, `raceEngine`, `arenaSeason`; `package.json`; gate script surface.
- **Not run:** E2E (`node tests/e2e/run-e2e.mjs`), `npm run build`, `tsc --noEmit`; no browser/WebGL check. git working tree untouched by me.
- **Concurrent drift noted:** at 01:00 the lead's own edits took `src/game/gamedevWaveGate.test.ts` from 221 → 259 lines and 11 → 12 tests (new Wave-91 roster test); suite total 94,509 → 94,547 lines, HEAD unchanged. All numbers in this report are the 00:57 snapshot, which is the state I measured; the W2 expectations allow for that +1 test.

## Findings

### Headline measurements

| Check | Value (00:57 snapshot) |
|---|---|
| Files / lines / tests | 251 / 94,509 / 2,544 (pass 2,544, fail 0) |
| Wall time (brief baseline) | 24.77 s TAP, 24.91 s real (18.96 s) |
| Summed per-test time | 38.55 s; median 1.63 ms; max 2,889.36 ms |
| Tests ≥ 500 ms / their share | 8 / 15.56 s = 40.4 % of summed test time |
| Files reading source text at test time | 81 (32.3 %), 37,961 lines (40.2 %), 842 tests (33.1 %) |
| `assert.match` / `.includes` assertions | 1,577 / 2,642 (335 negative `.includes` pins) |
| Largest test file | `docParityRegistry.test.ts` 10,053 lines (10.6 %) / 164 tests / 2.81 s |
| Duplicate test names | 1 (`doc parity: arena-wounds-sand-remembers`, × 2) |
| Pinned literals in > 1 file | 171 patterns / 365 file-pattern pairs |
| Tautology regex hits (`equal(x,x)`, `ok(true)`) | 0 / 0 |

### Per-file counts — top 15 by test count (of 251)

| File (under `src/game/`) | Tests | Lines |
|---|---|---|
| `docParityRegistry.test.ts` | 164 | 10,053 |
| `arenaShow.test.ts` | 67 | 3,631 |
| `raceEngine.test.ts` | 49 | 1,806 |
| `arenaSeason.test.ts` | 44 | 1,830 |
| `saveSystem.test.ts` | 42 | 1,747 |
| `spectacleInterventions.test.ts` | 34 | 1,037 |
| `lifeSimEngine.test.ts` | 33 | 715 |
| `strategyEngine.test.ts` | 31 | 994 |
| `viceEngine.test.ts` | 29 | 775 |
| `worldRites.test.ts` | 28 | 1,693 |
| `arenaDocParity.test.ts` | 28 | 1,447 |
| `characterProgression.test.ts` | 26 | 786 |
| `arenaAudio.test.ts` | 26 | 1,115 |
| `civicRoleEngine.test.ts` | 25 | 1,698 |
| `arenaPlayability.test.ts` | 25 | 1,110 |

### Per-file counts — top 15 by lines

| File (under `src/game/`) | Lines | Tests |
|---|---|---|
| `docParityRegistry.test.ts` | 10,053 | 164 |
| `arenaShow.test.ts` | 3,631 | 67 |
| `arenaSeason.test.ts` | 1,830 | 44 |
| `raceEngine.test.ts` | 1,806 | 49 |
| `saveSystem.test.ts` | 1,747 | 42 |
| `civicRoleEngine.test.ts` | 1,698 | 25 |
| `worldRites.test.ts` | 1,693 | 28 |
| `arenaDocParity.test.ts` | 1,447 | 28 |
| `arenaAudio.test.ts` | 1,115 | 26 |
| `arenaPlayability.test.ts` | 1,110 | 25 |
| `officePractices.test.ts` | 1,068 | 13 |
| `arenaCallings.test.ts` | 1,063 | 24 |
| `spectacleInterventions.test.ts` | 1,037 | 34 |
| `combatEngine.test.ts` | 1,011 | 20 |
| `strategyEngine.test.ts` | 994 | 31 |

### Hotspots — top 10 slowest files standalone (node-reported duration)

| File (under `src/game/`) | Tests | Standalone ms |
|---|---|---|
| `httpRateLimit.server.test.ts` | 2 | 11,506.7 |
| `arenaImperator.test.ts` | 8 | 8,045.4 |
| `serverHost.test.ts` | 3 | 7,397.7 |
| `arenaAtmosphere.test.ts` | 4 | 3,138.3 |
| `docParityRegistry.test.ts` | 164 | 2,810.6 |
| `arenaVerdictCamera.test.ts` | 9 | 2,384.6 |
| `demoWalkthrough.test.ts` | 4 | 1,653.7 |
| `gamedevWaveGate.test.ts` | 11 | 1,595.9 |
| `heirModels.test.ts` | 3 | 1,348.2 |
| `world3dSimulation.test.ts` | 17 | 1,343.1 |

### Pruning and optimisation plan — tiers (evidence-preserving)

| Tier | Action | Evidence | Expected delta | Gate |
|---|---|---|---|---|
| A0 | Merge the duplicate registry row, add id-uniqueness assertion | T-03 | −1 test, −14 lines | assertion multiset; 163 names |
| A1 | Split registry by guide domain, table-drive 43 pure-pin bodies | T-02 | largest 10,053 → ≈ 4,900; −430 lines | W2-PROGRAMMER-91-01 below |
| B1 | One shared server boot for the two HTTP rate-limit tests | T-04 | 11.5 s → ≤ 7 s standalone | same assertions; TAP count −0 |
| B2 | Merge the 51 files ≤ 100 lines into ~6 domain files | T-04 | ~45 fewer `tsx` starts, −2 to −3 s wall | test names unchanged |
| C1 | Retire 335 negative pins and proximity windows; replace invariant pins by render/behaviour tests | T-01 | −8,000 to −12,000 lines, 250–350 tests | per-file assertion diff, reviewer sign-off |
| D | Keep sibling-engine value tests | T-08 | 130 files, 61,095 lines unchanged | no change |

### T-01 (P1) — A third of the suite pins source text instead of behaviour

- 81 files / 37,961 lines / 842 tests read `.ts`, `.tsx` or `.md` at test time; 62 use literal `.ts/.tsx` paths. Failure mode is "reformatted source breaks CI" or, worse, passes while runtime behaviour regresses.
- 1,577 `assert.match(var, /regex/)` plus 2,642 `.includes` assertions over source text; 335 negative `.includes` pins keep superseded selectors alive (e.g. `assert.ok(!doc.includes('courtLedgerForNation'))` near the tail of `docParityRegistry.test.ts`).
- Worst offenders: `src/game/arenaPlayability.test.ts` (1,110 lines, 25 tests, 416 match/ok pins, zero engine imports; header admits "these are pinned at the source level"); `src/game/arenaVerdictFallen.test.ts` reads `CombatArena3D.tsx` (`:6`), slices with `arena.indexOf('attacker.defeatedAt = undefined')` (`:10`) and asserts a `[\s\S]{0,180}` window; `src/game/arenaSkeletalAction.test.ts` (34 lines, 2 tests) pins `skinnedAttacker[\s\S]{0,260}skeletalAttackLeadSeconds(`; `src/game/doctrineQuarantine.test.ts` (1 test) reads 17 engines.
- Relevance: the tests that pin `CombatArena3D.tsx`/Domus text never execute them; only 3 of 37 component-importing test files use `react-dom/server` (`vettingSpeechOverlayUi.test.ts`, `worldFirstOnboarding.test.ts`, `worldRites.test.ts`), and no test renders `CombatArena3D`.
- Recommendation: tier the pins. **Retire** negative pins and pure class-name/proximity windows; **replace** the handful of invariant-carrying pins with a render/behaviour assertion (the `renderToStaticMarkup` pattern already exists in `worldRites.test.ts`); **keep** source pins only where no execution harness exists, listed in one register. Est. −8,000 to −12,000 lines and 250–350 tests over several PRs, no coverage of values lost. This is W2 runner-up phase 2, not the first task.

### T-02 (P1) — `docParityRegistry.test.ts` is a 10,053-line monolith (95.1 % inline checks)

- 164 generated tests over 164 registry rows (163 unique ids), 2,810.6 ms standalone, 10.6 % of all suite lines. Lines 479–10,039 are `ENGINE_CHECKS` (9,561 lines); the runner loop is at the end, `source = (rel) => readFileSync(join(process.cwd(), rel), 'utf8')` at `:327`, `assertContractRestates` at `:472`.
- Assertions: 552 `assert.match`, 541 `assert.ok`, 1,770 equal/deepEqual; 353 `source()` calls. 129 of 163 check bodies call `source()`; **43 bodies have zero value assertions** (1,040 lines, 359 pins, 116 `source()` calls). Largest entries: 351 lines `arena-rivals-true-names`, 308 `office-practica-wave38-outcome-preview`, 265 `office-practica-wave34-docket-ledger`.
- Registry: `src/game/docParityRegistry.ts` is 3,083 lines / 164 rows / 14 docs. Coverage is concentrated: arena-breeding 64 rows, office-practica 38, arena-callings 21 = 123/164 (75 %). Check lines: office-practica 3,479; arena-breeding 3,063; arena-callings 1,755; everything else ≤ 481.
- Recommendation: split by guide domain — arena (84 checks, 4,818 lines), office-practica (38, 3,479), core (42, 1,262). This is W2 task below; the file is unreviewable as one diff and a doc wording edit touches many rows in one 10k-line file.

### T-03 (P1) — Duplicate registry row; append-only registry has no dedupe gate

- `src/game/docParityRegistry.ts:2403` and `:2729` are both `id: 'arena-wounds-sand-remembers'` (same doc `docs/arena-breeding-gambling.md`). TAP confirms exactly one duplicate test-name group across 2,544 tests: `doc parity: arena-wounds-sand-remembers` twice.
- The two rows carry different wordings (first: `'### The Sand Remembers — arena wounds (Wave 30)'`, `'at most \`2\` active wounds and takes at most one new wound per cycle'`; second: `'The Sand Remembers — arena wounds (Wave 30)'`, `'a fighter carries at most \`2\` active wounds and takes at most one new wound per cycle'`). Both pass because the guide now contains both sentences — the registry is append-only and silently accumulates maintenance.
- Recommendation: merge the distinct literals into the first row, delete rows :2729–2742, add `new Set(rows.map(r => r.id)).size === rows.length` to the parity test (or `docs.test.ts`). 1 dead test and 14 dead lines gone.

### T-04 (P1 runtime) — Only 8 slow tests matter, and one test file boots the server twice

- 8 tests ≥ 500 ms sum to 15,558.5 ms = 40.4 % of summed test time: 2,889.4 ms + 2,513.7 ms (`httpRateLimit.server.test.ts`, two tests); 2,834.2 ms (`arenaVerdictCamera.test.ts`); 1,903.2 ms (`arenaAtmosphere.test.ts`); 1,896.9 ms (`serverHost.test.ts`); 1,823.4 ms (`arenaImperator.test.ts`); 1,193.9 ms (arena framing sweep); 503.8 ms (arena spotlight). Everything else is ≤ 100 ms; median 1.63 ms.
- `src/game/httpRateLimit.server.test.ts` (215 lines, 2 tests) spawns `node --import tsx server.ts` at `:129` and again at `:184`; standalone 11,506.7 ms. `serverHost.test.ts` spawns once at `:85` (7,397.7 ms / 3 tests). These are real integration coverage — keep the assertions, share the boot.
- Runner-up W2: one `before()`/`after()` server boot for the two HTTP tests, expected 11.5 s → ≤ 7 s standalone and 5.4 s → ≤ 3 s in-suite. Geometry sweeps (arenaImperator 8.05 s, arenaAtmosphere 3.14 s, arenaVerdictCamera 2.38 s) are legitimate coverage; do not prune them first.
- Cheap structural win: 51 files are ≤ 100 lines (165 tests, 3,294 lines) and 111 files are ≤ 200 lines (495 tests); merging the smallest ~45 files into ~6 domain files removes ~45 `tsx` process startups (est. −2 to −3 s wall) with zero assertion loss. Secondary — the tail is the HTTP boot, not the process count.

### T-05 (P2) — Duplicated pins: one source edit, three or four test edits

- 171 distinct pinned patterns appear in > 1 file (365 file-pattern pairs). Examples: `assert.match(ui, /if \(acc < ARENA_SHOW_STEP_MS\) return;/)` at `src/game/arenaPlayability.test.ts:248`, `src/game/arenaDocParity.test.ts:589`, `src/game/docParityRegistry.test.ts:1257`; `hidden={!open}` at `src/game/wave29AsylumPreview.test.ts:303`, `src/game/wave38OutcomePreview.test.ts:676`, `src/game/wave34DocketLedger.test.ts:489`, `src/game/officePracticesUi.test.ts:99`; `law_mimetic_incursion` in 3 files.
- 76 doc literals ≥ 25 chars are shared by different registry ids (e.g. `## XVIII. Archival Provenance & Cross-References` in four rows; the `docs/arena-breeding-gambling.md` string repeats across 7 cross-link rows) — each guide move requires N row edits.
- Recommendation: one owner per pattern. Keep the behavioural test and let other files import the shared list or a `DOC_SHARED` constant; delete copies in the same PR. Fits naturally into the W2 split.

### T-06 (P2) — Fixtures rebuilt by hand; setup is verbose, not slow

- 169 files / 716 calls to `createInitialCampaign(`; only 27 local factories exist (14 `baseCampaign`, 8 `makeCampaign`, plus 5 one-offs). Largest builders: `arenaShow.test.ts` (67 tests / 3,631 lines = 54 lines per test), `civicRoleEngine.test.ts` (25 / 1,698 / 68), `worldRites.test.ts` (28 / 1,693 / 60), `officePractices.test.ts` (13 / 1,068 / 82).
- These are real assertions; the cost is edit surface when `CampaignState` changes. Recommendation (deferred): extract 3–4 shared fixture builders into a `src/game/testFixtures.ts` (not `*.test.ts`, so `npm test` does not pick it up); no behaviour change, no rush.

### T-07 (P2) — Append-only growth: wave-named pins keep old shapes alive

- 183 test names cite a Wave number; registry rows are appended per wave (`arena-wave31-cards`, `arena-wave32-demand-brackets`, `office-practica-wave34-docket-ledger`, …) and negative pins guard superseded selectors. 335 negative `.includes` assertions are the prime candidates for retirement; the register should move superseded wording to `note` rather than keeping both strings in the guide.
- Recommendation: in W2, after the split, add a one-line policy to the guide: a registry row is replaced when its wording is superseded; negatives are removed with the selector.

### T-08 — What is already sound (do not prune)

- 0 tautologies found; 2,544/2,544 pass; assertion density is real: 24,038 asserts over 2,544 tests (~9.4 per test).
- 130 test files sit beside a sibling engine (61,095 test lines vs 69,129 engine lines); pure engines have value tests (e.g. `madchenBloodRites.test.ts`, 5 tests, engine-level `applyCombatOutcome`/`recordMadchenArenaVictory`; `combatEngine.test.ts:961`, first blood). These are the suite's value core.
- `docs.test.ts` and the parity runner genuinely check guide coverage; the issue is formatting-window pins around them, not the presence of doc tests.

## Wave-2 task

### W2-PROGRAMMER-91-01 — Split the doc-parity monolith, delete its duplicate row, table-drive its 43 pure source-pin checks

- **Goal:** reduce the largest test file (10,053 lines, 10.6 % of the suite) to three guide-domain files with no file over 5,000 lines, preserve every unique registry id and doc literal, remove the duplicated `arena-wounds-sand-remembers` row and its duplicate test, convert the 43 value-free source-pin bodies to one data table run by one loop, and add a registry-id uniqueness assertion so a duplicate cannot return.
- **Files (disjoint from everything else):**
  - `src/game/docParityRegistry.test.ts` — delete after splitting into `src/game/docParityArena.test.ts` (84 checks: arena-breeding 63 + arena-callings 21), `src/game/docParityOffice.test.ts` (38), `src/game/docParityCore.test.ts` (42); each keeps the same runner loop, `source()`, `assertContractRestates`, and only its slice of `ENGINE_CHECKS`.
  - `src/game/docParityRegistry.ts` — merge the distinct `includes` entries of rows `:2403` and `:2729` into the first row, delete the second row (`:2729`–`:2742`), keep the shared `note`; add the uniqueness assertion.
- **Acceptance (commands and expected numbers; all from repo root):**
  1. `./node_modules/.bin/tsx --test src/game/docParityArena.test.ts src/game/docParityOffice.test.ts src/game/docParityCore.test.ts` → exit 0, TAP `# tests 163`, `# pass 163`, `# fail 0`, no duplicate subtest names (`grep '^# Subtest: doc parity:'` list piped to `sort | uniq -d` is empty).
  2. `grep -c "id: 'arena-wounds-sand-remembers'" src/game/docParityRegistry.ts` → `1`; registry lines ≤ 3,060 (from 3,083); the surviving row's `includes` contains every literal that either old row had (list all 15 in the PR note).
  3. The 43 pure-pin bodies total ≤ 650 lines (from 1,040) and still assert the same 359 pins (254 match + 105 ok) through one table loop; none of the 163 registry ids is dropped (`grep -c "^    id: '"` over registry = 163); the three split files are ≤ 4,900 / ≤ 3,600 / ≤ 1,400 lines (largest ≤ 5,000, was 10,053); total doc-parity family ≤ 12,700 lines (was 10,053 + 3,083 = 13,136).
  4. `npm test` → `# tests 2543` from this snapshot, `# pass 2543`, `# fail 0`, `# duration_ms` ≤ 24,800 (snapshot 24,768; brief baseline 18.96 s — re-measure on a quiet machine before and after and record both). If the concurrent Wave-91 gate test (+1) is in the tree, expected is `2,544`; never expect a lower count except the one duplicate removed.
  5. `npm run lint` → exit 0.
  6. Assertion-multiset diff: extract every `assert.match`/`assert.ok` literal with its message from the pre-change `docParityRegistry.test.ts` and from the three new files; the only missing entries are the literals unique to the deleted duplicate row (list them). All others must be retained.
  7. `git diff --stat` touches only the four files above (three new, one deleted, one modified).
- **Out of scope:** converting source pins to behavioural/render tests (T-01, runner-up phase 2), `arenaPlayability.test.ts` diet, HTTP rate-limit boot sharing, any engine/doc/guide content change, deleting any test beyond the one duplicate row.
- **Estimated effect:** largest file 10,053 → ≈ 4,900 lines (−51 %); 1 duplicate test removed (2,544 → 2,543); ≥ 430 lines net removed; runtime change < 0.1 s (`docParityRegistry` is 2.8 s of a 24.8 s parallel run and not the tail). Primary value is reviewability and stopping duplicate drift.
- **Risk / rollback:** pure move + delete + table refactor; one commit, `git revert` reverts it; proof is the identical 163 test names, the retained assertion multiset, and the two `npm test` runs.
- **Runner-up (do after, not in this task):** **W2-PROGRAMMER-91-02** — boot `server.ts` once in `src/game/httpRateLimit.server.test.ts` (spawns at `:129` and `:184`) with a shared `before()`/`after()`; expected 11.5 s → ≤ 7 s standalone, 5.4 s → ≤ 3 s in-suite. Then the bigger relevance job: `src/game/arenaPlayability.test.ts` (1,110 lines, 25 tests, 0 engine imports) → ~10 behavioural or `renderToStaticMarkup` tests, one assertion per real wiring invariant.

## Confidence

- **High** on the scripted counts: file/line/test counts, TAP pass/fail and duration, per-file standalone runtime, assertion-class counts, duplicate test-name group, duplicate registry ids, registry row/literal overlap, and that 81 files read source/doc text at test time. These are reproducible by rerunning the commands named above or re-deriving counts from the 00:57 snapshot files.
- **Medium** on the impact estimates (−8,000 to −12,000 lines if pins are retired; −2 to −3 s from merging micro-files; server-boot savings). They are arithmetic from the measured counts, not measured outcomes of an implemented change.
- **Unverified, stated plainly:**
  - No E2E run, no browser/WebGL, no `npm run build`, no `tsc`; only the unit suite was executed.
  - Not every file was read line by line: the 251-file view is scripted, and spot findings (registry, slow tests, pin examples) were read directly. A pin pattern I classified as "static" could assert something behavioural in a given file.
  - The user-reported Mädchen first-blood crash was not reproduced and its root cause was not investigated (seat 01 owns it); "CombatArena3D is only regex-pinned" is a coverage observation, not a causal claim.
  - Timings are one run on an 8-core machine with the lead editing files concurrently; user/sys CPU (77.55 s / 17.05 s) exceeds wall (24.91 s), so per-test ceilings are noisy in the 1–5 ms range.
  - The proposed three-way split was measured by mapping registry docs to check bodies, not compiled; line targets include an estimated 80-line harness per new file.
  - Drift: working tree changed during the audit (`gamedevWaveGate.test.ts` +38 lines / +1 test, SKILL, README, gate script); this report describes the 00:57 snapshot and notes the delta where it affects expectations.
  - `docs/gamedev-team/wave-91/` siblings were not reviewed; findings are the programmer seat's independent view.

Only file written is this report. No app/tests/git changes.

# Team Wave 93 — Test-fleet health: E2E watchdog, legacy retirement, unit audit, prune, speed (lead close-out)

**Verdict: complete — the harness now fails dead processes immediately instead of waiting out deadlines; 17 dead E2E capture scripts are gone; the 256-file unit fleet has a ranked, assertion-mapped pruning plan; six duplicated parity tests are retired with a 115/115 assertion map; the two worst unit hotspots are 5–8× faster.** Five owner reports; lead integration below. No commits made (HEAD `3817920` + working tree).

## Delivered

| Report | Owner | Task | Result |
| :--- | :--- | :--- | :--- |
| `01-e2e-watchdog.md` | e2e-watchdog | task-30 / W93-WATCHDOG-01 | **PASS** — typed `LivenessError` on Chrome exit / unexpected WS close / app server exit; every pending CDP call rejects at once; `AppDriver` exposes `fatalInfo`/`fatalPromise`/`onFatal`; runner races each attempt against the fatal signal, fails the in-flight test in the same turn, never retries after a dead process, ≤1 retry only for a non-fatal transient timeout on a live browser. Self-test 7 pass + 1 real-Chrome gated; with gate 8/8 (36.8 s). Real SIGKILL: child → in-flight rejection **3 ms**; WS close 0 ms; `waitFor(60 s)` 8 ms; server → `fatalPromise` 3 ms; Chrome SIGKILL → waitFor rejected 80 ms, relaunch+boot 7.1 s; injected kill into `run-e2e --filter=T1-F1-0[23]` → T1-F1-02 FAIL 659 ms (attempts 1, retried false), recovery 616 ms, next test PASS, exit 1; `--fail-fast` → 1.8 s total. Also fixes the orphaned `tsx` grandchild hang by killing the whole server process group. |
| `02-e2e-fleet-audit.md` | e2e-fleet | task-31 | **PASS** — 69 files classified in `tests/e2e/fleet-manifest.json`; removed 17 dead capture scripts (16 `.mjs` + `capture-wave22-crests.py` 93 lines), **4,278 lines**, zero callers; E2E fleet 84 → 69 `.mjs`; 6 registered suites keep 246 tests / 0 duplicate ids; 56 focused proofs + 5 harness modules kept; new `tests/e2e/README.md` (133 lines); fixed 7 broken arena-guide screenshot links, the bogus Mädchen direct-suite command and tier headers. `node --check` 69/69; `npm test` 2,574/2,574 at that point. |
| `03-unit-fleet-audit.md` | seat-08-programmer | task-32 | **CONDITIONAL PASS** — read-only audit of 256 files / 2,574 tests / 95,934 lines; 0 skipped, 0 tautologies, 0 duplicate titles; 86 source-pin files = 38,940 lines (40.6 %); 24,192 assertions. Ranked prunes: 6 duplicated `arenaDocParity` wave tests (115 asserts, 354 lines); `gamedevWaveGate.test.ts` roster-history tests (12 tests, 259 lines, ~2.1 s — relocate, don't delete); 21 dead-string negative pins; 43 `PURE_PINS`; keep `arenaPlayability.test.ts` + 31 zero-import pin files until a UI harness exists. Phases: 2,574 → 2,556 → 2,513 → ≤2,490; **ceiling 2,500 tests**. |
| `04-test-speed.md` | test-speed | task-33 | **PASS** — test-side only. Per-file 3-round A/B: `serverHost.test.ts` 5.67→0.67 s; `httpRateLimit.server.test.ts` 6.31→1.36 s (clear leaked 5 s stopServer escalation timer); `arenaImperator.test.ts` 1.27→0.70 s (512 full-scene raycasts → exact point-to-triangle; closer shot 0.59→0.03 s); `docParityWorld` 0.41→0.34 s / reads 991→433; `docParityCivic` 482→406 reads (no wall win claimed). Honest caveat: paired full-suite A/B at load 20–25 is noise-dominated; the real bottleneck is 256 `tsx` startups + total CPU. |
| `05-prune-arena-parity.md` | test-prune | task-34 / W2-PRUNE-93-01 | **PASS** — `arenaDocParity.test.ts` 28→22 tests, 1,447→1,091 lines; six duplicated wave-paragraph titles removed; **115/115** assertions mapped (W10 27, W11 29, W12 9, W18 24, W19 10, W26 16), 100 covered by surviving assertions, 15 carried into existing `ENGINE_CHECKS` in `docParityArena.test.ts` (4,493→4,576 lines; `sourceCache` kept); no new registry row, no helper removed, no production code. `arenaDocParity` 22/22, `docParityArena` 61/61. |

## Lead integration verification

- `npm run lint` — exit 0.
- `npm test` — **2,568 tests / 2,568 pass / 0 fail / 0 skipped** (TAP `duration_ms` 12,423.5; wall 12.62 s; load ~4). Down 6 from 2,574 by the legitimate duplicate merge only.
- `npm run build` — exit 0 (1.28 s; existing chunk-size warning only).
- `node --test tests/e2e/watchdog.test.mjs` — 7 pass, 1 skipped (real-Chrome gate).
- `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="T1-F1-01"` — **PASS** 4,716 ms (6.1 s total, exit 0); runner prints the new watchdog line ("fail on process/WS death immediately; per-test deadline is last-resort only; retry at most 1, never after a dead process").
- Owner-verified (not repeated by lead): real-Chrome watchdog gate 8/8; injected SIGKILL `run-e2e` proof; `node --check` 69/69; lighthouse-fleet unit runs; speed A/B rounds.
- `npm run --silent wave:check -- --wave 93 --implementation --require-synthesis --json` — PASS (5 reports, 0 missing, 0 issues, synthesis present). Lead removed the literal "todo" tokens in report 03's tautology rows that the gate's placeholder regex flagged.
- README wave-log row 93, LEARNINGS Wave 93 section, this synthesis = lead edits. `README.md` test-count sentence and `docs/art/madchen-arena-gameplay-proof.json:64` are still stale (see next queue).
- No commits. Another stream's changes remain untouched (working tree has 100+ entries incl. Wave 91/92/93).

## Accepted next queue (Wave 94 candidates)

- **W93-E2E-WATCHDOG-02** — wire remaining leaf scripts (`scripts/verb-smoke.mjs`, any direct `AppDriver.start`/`new CdpClient` callers) to the fatal API; add watchdog to CI. Caveat: full 246-test suite not run.
- **W93-E2E-02** — close 8 dangling refs in historical wave reports (or mark "(retired)"), update root README unit count to measured, annotate/fix `docs/art/madchen-arena-gameplay-proof.json:64`, decide retention for ~1.1 MB non-script `tests/e2e` artifacts (keep/archive rule).
- **W2-PRUNE-93-02** — relocate `gamedevWaveGate.test.ts` roster-history cases to a tooling runner (12 tests / 259 lines / ~2.1 s) or delete the 21 dead-string negative pins.
- **Phase 2 prune** — `PURE_PINS` doc-text rows (43) after source rows; **Phase 3** only after a UI render harness exists.
- **Runner-level suite experiment** — `--test-isolation=none` / merge small files on a quiet window (owner: lead/test owner; needs package.json or layout change; not measured); finish `docParityArena` registry-loop `readFileSync` → `source(entry.doc)`.
- **Wave 91 deferred queue** unchanged: W2-PSY-91A, W2-TYPE-PLAQUE-01, W2-AUDIO-16, W2-PK-91-01, W2-CRIME-ECON-91, W2-CHEM-ARENA-TOLERANCE-91, W2-ZERSETZUNG-91-01, W2-PROP-04, runners-up.

## Open / caveats

- Full 246-test E2E suite not run; only T1-F1-01 (lead) + the watchdog's own real-Chrome kill proof + the owner's filtered proof. Hardware GPU path unsampled.
- Server death fails the runner through its fatal race, not by rejecting a pure CDP evaluate; Windows kills without POSIX group semantics; deadlines still cover hung-but-alive processes.
- `city-story-truth.mjs` flake predates Wave 93 (CDP transport at load); the new watchdog should turn such a death into an immediate failure, not a timeout — untested for that script.
- A test-speed suite result during the transient overlap showed `docParityArena.test.ts:1292 Cannot find name 'doc'`; test-prune fixed it; final lint/tests green.
- No commits.

## Confidence

**High** on the watchdog self-test + real SIGKILL measurements, unit suite (2,568 pass), lint, build, gate, fleet `node --check` and the filtered tier-1 E2E. **Medium** on whole-E2E-suite regression (not run in full) and on suite-level wall improvement (noise-dominated A/B; per-file wins real). **Deferred** pruning phases are an audit plan, not delivered work.

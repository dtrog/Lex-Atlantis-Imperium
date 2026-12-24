# Wave 101 — Programmer Review

Seat 08 · Programmer. Read-only review, snapshot 2026-12-24 16:44:47–16:49:41 +01:00 at HEAD `67a6d28cddd40d360c726e5f4d0a8b1340ef41fc` (`67a6d28`, 2026-12-24 08:04:55 +0100), Node v26.14.0, tsx 4.23.15. The working tree was dirty before any read: 93 `git status --short` entries, including an in-flight `public/models/**` rebuild (`arena_lion_highres.glb` mtime 16:46:47) and uncommitted manifest/test edits. Read `package.json`, `scripts/gamedev-wave.mjs` (all 343 lines), `scripts/test-parity.mjs` (all 188 lines), the `lex-gamedev-team` skill, the Wave-98/100 Programmer material, the Wave-100 reports, and the files named below. The only write is this file.

## Verdict

**FAIL on the tree as it stands — the wave gate reports PASS for Wave 100 while the unit fleet is red (259 of 262 files pass, 3 fail).**

- `npm test` exits 1: TAP `tests 262`, `pass 259`, `fail 3`, `cancelled 0`, `skipped 0`, `duration_ms 63640.73`, real 65.11 s. Failing files: `src/game/assetProvenance.test.ts` (1 of 7 cases), `src/game/livingCast.test.ts` (1 of 8), `src/game/verdictClips.test.ts` (1 of 10). Re-running just those three files still fails all three.
- On the same tree `node scripts/gamedev-wave.mjs --wave 100 --implementation --require-synthesis` prints **PASS**, `5 report(s), 0 issue(s)`, parity `files=262 … problems=0`. `scripts/gamedev-wave.mjs:274-307` runs only `test-parity.mjs`; it never spawns the unit suite. `package.json:17` is the unit command (`tsx --test src/game/*.test.ts`) and nothing in the gate calls it.
- **Top finding, P1 — the gate certifies a fleet whose tests were never executed.** All three failures are asset/rig drift from uncommitted working-tree changes, not code regressions: the HEAD GLB blobs match their manifests, the working-tree GLBs do not. Details in P-101-03.
- **Carry-over, P1 — parity still checks token multiplicity, not executed cases.** The Wave-98 seat-08 finding (P-98-01, `docs/gamedev-team/wave-98/08-programmer.md`) and its proposed `W2-PROGRAMMER-98-01` left no trace: `scripts/test-parity.mjs:127-152` is unchanged in substance, `scripts/test-parity-selftest.mjs` does not exist, and the task id appears in no LEARNINGS or wave-99/100 document.
- **Healthy:** 262 files / 107,129 lines / 2,696 named CASES rows / 25,804 assertions at parity; 0 duplicate case names, 0 skipped or focused cases, every file has one `test(` registration and the `for (const [caseName, run] of CASES)` loop; `npm run lint` exit 0; `vite build` succeeds; the Wave-100 verdict dialog handlers read as correctly gated.

## Evidence inspected

- **Snapshot:** `git rev-parse HEAD` → `67a6d28…`; `git status --short` 93 entries before any read (94 at 16:49). `docs/gamedev-team/wave-101/` was empty at start; Wave-100 reports synced and untracked.
- **`npm test`** log `/tmp/w101-prog-npmtest.log`: exit 1, TAP totals above, failure text quoted in P-101-03. `/usr/bin/time` real 65.11 s, user 127.37 s, sys 27.87 s.
- **Targeted re-run** (`./node_modules/.bin/tsx --test src/game/assetProvenance.test.ts src/game/livingCast.test.ts src/game/verdictClips.test.ts`) at about 16:48 → same three failures (1 of 7, 1 of 8, 1 of 10).
- **Wave gate:** `node scripts/gamedev-wave.mjs --wave 100 --implementation --require-synthesis` → PASS, 5 report(s), 0 issue(s), parity `files=262 raw=25804/25804 lexical=25804/25804 nameChecks=2696 … problems=0`.
- **Parity:** `node scripts/test-parity.mjs` → 1.79 s, `PARITY OK`, summary line above. Manifest (working tree): files 262, registeredCases 2645, raw/lexical 25,804, logicalCases 2696; HEAD manifest was files 261, registeredCases 2635, raw 25,630, logicalCases 2686. New file `src/game/arenaActorAudio.test.ts`; `src/game/skinnedCastAnimation.test.ts` changed.
- **Lint:** `npm run lint` (`tsc --noEmit`) exit 0.
- **Client build:** `./node_modules/.bin/vite build --outDir /tmp/w101-prog-dist --emptyOutDir` → built in 5.92 s; one JS chunk; warning over 500 kB. Repo `dist/assets` holds the same hashes and sizes, so `dist/` is not stale.
- **Fleet census (own scan):** `ls src/game/*.test.ts` 262; `wc -l` total 107,129; node scan importing `tokenize` from `scripts/consolidate-tests.mjs:139` and `casesEntries` from `scripts/test-parity.mjs:65-112` → 2,696 cases, every file has a registration and loop, 0 duplicate case names, 0 missing runners. Largest files: docParityArena 4,665; arenaShow 3,721; docParityCivic 3,352; arenaSeason 2,082 lines.
- **TAP per-file durations parsed** (262 rows, 63.6 s wall, files run in parallel): arenaVerdictCamera 13,159 ms; arenaImperator 11,765; httpRateLimit.server 9,537; arenaAtmosphere 9,465; serverHost 4,043; gamedevWaveGate 3,560; then arenaShow 2,703, skinnedCastAnimation 1,634, saveSystem 1,491.
- **Server boots:** `spawn(process.execPath, ['--import','tsx','server.ts'], …)` at `src/game/httpRateLimit.server.test.ts:136` and `:186` (aggregate `test(… { timeout: 210000 } …)` at `:219`, per-case Promise.race watchdog `:222-240`); one at `src/game/serverHost.test.ts:90`. Only these two files register any timeout (grep `test(` with `{ timeout` over `src/game/*.test.ts`); the other 260 files have none. `server.ts:2779-2788` always calls `createViteServer({ server: { middlewareMode: true, … } })` in non-production even with `DISABLE_HMR=true`.
- **Timer sleeps read:** `src/game/voiceEngine.test.ts:471-490` (`watchdogMs: 15` at :474, `await tick(40)` at :482, `assert.equal(synth.spoken.length, 2, 'watchdog advanced the stuck queue')` at :483); helper `tick`/`waitFor` at :111-121. `src/game/musicEngine.test.ts:88`, `:129`, `:165`; `src/game/arenaAudio.test.ts:439`; `src/game/arenaActorAudio.test.ts:139`. Re-ran `voiceEngine.test.ts` three times in isolation: 20 cases pass each (229 ms, 258 ms, 252 ms).
- **Read — gate/parity tooling:** `scripts/gamedev-wave.mjs:84-106` (headings, anchor/unverified/footer/placeholder regexes), `:188-208` report contract, `:241-259` Wave-2 title de-dupe, `:274-307` parity hook; `scripts/test-parity.mjs:51-112` (`literalValues`, `casesEntries`), `:118-152` comparison loop, `:154-185` summary/exit; `scripts/consolidate-tests.mjs:39`, `:139`, `:229`, `:246`, `:508`.
- **Read — reports:** `docs/gamedev-team/README.md:63-73` (wave rows, gate/parity paragraph; line 73 still cites 261 files / 25,630), `docs/gamedev-team/wave-98/08-programmer.md` (160 lines), `docs/gamedev-team/wave-98/04-eugenicist-doctrine.md:34` (voiceEngine flake), `docs/gamedev-team/wave-98/00-synthesis.md:37`.
- **Read — Wave 100 input fix:** `src/components/CombatArena3D.tsx:1667`, `:1722`, `:1725`, `:5373-5387`, `:5393-5400`, `:5406-5447`, `:5453-5464`, `:7709-7717`; 17 keydown listener sites in `src/components` and `src/App.tsx` (incl. `App.tsx:603`, `:658`, `:2310`, `CombatArena3D.tsx:5385`, `:5445`).
- **Not run:** any browser/WebGL session, E2E suite, `smoke:verbs`, GPU/network profiling. `vite build` went to `/tmp/w101-prog-dist` only. Files were sampled, not read line by line beyond those listed. No app, test, script, manifest or git state was changed.

## Findings

| ID | Sev | Evidence | Impact / repro | Recommended fix |
| :-- | :--: | :-- | :-- | :-- |
| P-101-01 | **P1** | `npm test` exit 1, 259/262 pass, 3 fail; same tree: `gamedev-wave.mjs --wave 100 --implementation --require-synthesis` → PASS (parity only, `scripts/gamedev-wave.mjs:274-307`). | The report gate answers "are the reports/parity okay", not "is the fleet green". Wave 100 PASS is printed over a red suite. This seat's own review wave inherits the same blind spot. | W2-PROGRAMMER-101-01. |
| P-101-02 | **P1** | `scripts/test-parity.mjs:127-152`: raw and lexical counts must equal baseline, marker present, `casesEntries(...).length` equals logicalCases, every `caseName` merely occurs among any string literal in the file (`literalValues`). No check that a line-start `test(` exists, that a row label equals its manifest name, or that assertions are reachable. `registeredCaseCount` is unused. No `scripts/test-parity-selftest.mjs`; `W2-PROGRAMMER-98-01` absent from LEARNINGS and waves 99–100. | Carry-over of P-98-01: Wave-98's fixture matrix showed a deleted `test()` call and gutted row bodies still print PARITY OK while Node reports one passing test. 25,804 lexical tokens is not 25,804 executed assertions. | W2-PROGRAMMER-101-01 (same task). |
| P-101-03 | **P1** | `assetProvenance.test.ts:339`: `arena_lastbreath_manifest.json` `files[3].sourceRig.path` heir_female_rigged.glb sha256 expected `c1e604be…` actual `a637fb66…` (1,156,892 B); `living_cast_manifest.json` `assets[1].glb.path` arena_lion_highres.glb expected 276,944 B / `0dbfc3b0…` actual 796,312 B / `2411443c…`. `livingCast.test.ts:239` "arena_lion_highres byte count 796312 !== 276944". `verdictClips.test.ts:451` "heir_female last_breath cape.quaternion: first sample 0.0892 rad from defeat end". `git show HEAD:<glb> | shasum -a 256` matches the HEAD manifests for both GLBs. | Diffs, not logic: working-tree GLB rebuilds landed without updating `docs/blender/arena_lastbreath_manifest.json`, `docs/blender/living_cast_manifest.json` and the verdict-clip pose expectation. Committing the tree as-is leaves the fleet red. | Cast/animation owner lands GLBs + manifests + expectation together, then lead refreshes `scripts/test-parity-manifest.json` via the approved one-shot refresh; until then gate must not pass. |
| P-101-04 | **P2** | `scripts/test-parity.mjs:137-138` requires exact equality of raw/lexical assertion counts; `:118-121` flags extra files. Live: any added assertion or new `src/game/arenaActorAudio.test.ts` turns parity red until the committed manifest is regenerated; documented as lead-only at `docs/gamedev-team/LEARNINGS.md:347` and `:377`. | Coverage can only grow in a lead-shaped batch; a normal implementer cannot add one assertion without a gate failure. The manifest had to move twice in the current dirty tree (261→262 files, 25,630→25,804). | Not in W2 scope: decide a policy — either allow `--refresh-manifest` by lead only as today and keep the batch refresh in every wave checklist, or let parity compare `>=` for additive assertions while still rejecting deletions. |
| P-101-05 | **P2** | `voiceEngine.test.ts:482-483`: fixed `tick(40)` against a 15 ms watchdog; Wave 98 saw "watchdog advanced the stuck queue, 1 !== 2" once and the seat could not reproduce it; this run passes (also 3/3 in isolation). Fixed sleeps also at `musicEngine.test.ts:88` (160 ms for a 20 ms hold), `:129`, `:165`, and `arenaAudio.test.ts:439` (400 ms). | Wall-clock races: under CI load or a paused event loop the assertion can fire before the timer. These are the only known flaky shapes in the fleet and cost re-runs/wrong verdicts. | W2-PROGRAMMER-101-02 (runner-up below). |
| P-101-06 | **P2** | 3 server spawns per full run across 2 files: `httpRateLimit.server.test.ts:136`, `:186`, `serverHost.test.ts:90`; TAP 9,537 + 4,043 ms ≈ 13.6 s of 63.6 s wall. `server.ts:2779-2788` builds a Vite middleware server for every spawn even with `DISABLE_HMR=true`. 260 of 262 files register no timeout; the `httpRateLimit` Promise.race watchdog (`:222-240`) rejects the case but the child is only stopped in the case's own `finally`. | The 63.6 s wall is dominated by a few files and by Vite boot; a hung `--import tsx` spawn in any other file stalls the TAP run with no per-case bound. | Runner-up: merge `httpRateLimit`'s two cases onto one server boot (9.54 s → ~5 s), or allow a test env that skips `createViteServer`; on timeout kill the child before rejecting. |
| P-101-07 | **P2** | Temp build: single JS chunk `assets/index-SQZuvkc_.js` 3,880.17 kB / gzip 1,104.88 kB; CSS 190,337 B; one PNG 2,022,608 B; `/tmp/w101-prog-dist` totals 107 MB. `src/App.tsx:16` static `import { CombatArena3D }`; no `lazy(` in App.tsx; `vite.config.ts` has no `manualChunks`/`rollupOptions`. Repo `dist/assets` identical. | Every screen pays for three.js + the arena in the initial bundle; mobile/first paint cost is real and measurable, and no gate step watches bundle size. Not a Wave-101 regression. | After the red is cleared: `React.lazy` the 3D screens (or `manualChunks` a `three` vendor chunk) and add a byte-budget row to the build log; measure LCP before/after. |
| P-101-08 | P3 | `serverHost.test.ts:113-114` comment says "both server boots" though the file spawns once (`:90`; 2 pure host cases at `:81-86`). `docs/gamedev-team/README.md:73` quotes 261 files / 25,630 vs live 262 / 25,804. Two files build their test label by concatenation (`arenaPropaganda.test.ts:298`, `verdictMemory.test.ts:683`). | Stale wording only; no behaviour impact. | Fix the comment and the README figure in the next docs touch. |

### The three red cases, in detail

| Test file | Case count | Failing assertion | Expected | Actual in working tree | At HEAD |
| :-- | :--: | :-- | :-- | :-- | :-- |
| `src/game/assetProvenance.test.ts:339` | 7 | "scan covers every manifest found under docs/ and reports no fatal mismatch" (assert at `:169`) | heir_female_rigged.glb `c1e604be…` (1,156,892 B) and arena_lion_highres.glb 276,944 B / `0dbfc3b0…` | `a637fb66…`, 796,312 B / `2411443c…` | both GLB blobs hash to the manifest values |
| `src/game/livingCast.test.ts:239` | 8 | "the two new beast GLBs match the Blender manifest byte-for-byte" (helper `:97`) | arena_lion_highres 276,944 B | 796,312 B | matches |
| `src/game/verdictClips.test.ts:451` | 10 | "every verdict clip starts and ends on its rig's procedural defeat end pose and rises ≥0.25 rad during 0.15–0.80 s" (helper `:193`, `:441`) | heir_female `last_breath` cape end pose | first sample 0.0892 rad from defeat end | rig blob matches manifest; this case was not re-run at HEAD |

- `docs/blender/living_cast_manifest.json` is unmodified since 22 Dec; `docs/blender/arena_lastbreath_manifest.json` (modified 16:14) expects the old rig hash. So the GLBs moved, the documents of record did not.
- The failure text lists the mismatching manifest keys in full (`files[3].sourceRig.path`, `assets[1].glb.path`), so whoever lands the rebuild has an exact to-do list: re-measure both GLBs, rewrite the two manifests, re-capture the cape's end pose, then let the lead refresh parity once.

### Headline measurements

| Check | Value (16:44–16:49 snapshot) |
| :-- | :-- |
| `npm test` | exit 1 — 259 pass, 3 fail, 0 skipped, TAP 63.64 s, real 65.11 s |
| `gamedev-wave.mjs --wave 100 --implementation --require-synthesis` | **PASS** — 5 reports, 0 issues, parity OK |
| `npm run test:parity` | OK — files=262 raw=25804/25804 lexical=25804/25804 nameChecks=2696 problems=0 |
| `npm run lint` | exit 0 |
| `vite build` (to /tmp) | OK, 5.92 s; JS 3,880.17 kB / gzip 1,104.88 kB |
| Files / lines / CASES / lexical assertions | 262 / 107,129 / 2,696 / 25,804 |
| Manifest registeredCases (unused by the gate) | 2,645 (HEAD: 2,635) |
| Disk files not in manifest / manifest files missing | 0 / 0 |
| Duplicate CASES names / files without a runner or CASES loop | 0 / 0 |
| Instances of the three failing cases | 3 files: assetProvenance, livingCast, verdictClips |
| Server spawns per full run | 3 (2 files), ≈13.6 s of 63.6 s |
| Files registering a test timeout | 2 of 262 |

### What the gate did run, and what it did not

| Step | Script | Ran on this tree | Result | Would catch a red test? |
| :-- | :-- | :-- | :-- | :-- |
| Report contract | `gamedev-wave.mjs:194-271` | 5 Wave-100 reports | 0 issues | no |
| Assertion-count parity | `test-parity.mjs:127-152` | 262 files | OK | no — counts tokens |
| Case-row count + literal presence | `test-parity.mjs:142-150` | 2,696 names | OK | no |
| `npm test` | `package.json:17` | 262 files | **259/262, exit 1** | only when run — the gate never runs it |
| `tsc --noEmit` | `npm run lint` | project | exit 0 | not in gate |
| Client build | `vite build` | /tmp output | OK | not in gate |

### Carry-over from Wave 98, seat 08

| Wave-98 item | Wave-98 state | Wave-101 state |
| :-- | :-- | :-- |
| P-98-01 parity checks token counts, not executed cases | P1, fixture-proven | still true (`scripts/test-parity.mjs:127-152`); no runner/label check added |
| `W2-PROGRAMMER-98-01` parity hardening + selftest | proposed, 4 files | not implemented; `scripts/test-parity-selftest.mjs` absent; id not found in LEARNINGS or waves 99–100 |
| P-98-03 two `httpRateLimit` server boots | 3,813 ms in Wave 98 | still 2 boots at `:136`, `:186`; 9,537 ms TAP now (more cases + slower machine) |
| P-98-02 verdict-card defeat penalty | design question, P2 | not re-examined this wave; no claim here |
| Wave-98 counts | 261 files / 2,654 cases / 25,280 assertions | 262 / 2,696 / 25,804 (new arenaActorAudio file) |

### Runtime: the three server boots

| File / line | Boots | TAP ms | What it is |
| :-- | :--: | --: | :-- |
| `src/game/httpRateLimit.server.test.ts:136`, `:186` | 2 | 9,537 | two cases each spawn `tsx server.ts`; aggregate `test(... { timeout: 210000 })` at `:219` |
| `src/game/serverHost.test.ts:90` | 1 | 4,043 | one spawn case + two pure cases in one `test(... { timeout: 120000 })` at `:105` |
| All other 260 files | 0 | — | no `{ timeout }` registration; any hang waits on the runner's file guard only |

- Each spawn pays `createViteServer` in middleware mode (`server.ts:2779-2788`); `DISABLE_HMR=true` removes the HMR websocket, not the Vite server.
- 9,537 ms ÷ 2 ≈ 4.77 s per boot, consistent with `serverHost`'s 4.04 s for one. Three cases → about 13.6 s of the 63.6 s wall in two files.
- Other heavy files: arenaVerdictCamera 13,159 ms (16 cases), arenaImperator 11,765, arenaAtmosphere 9,465, gamedevWaveGate 3,560 (18). This run is one sample on a machine with concurrent edits (user 127 s > real 65 s).

### Checks that held

- Fleet shape: 262 files, all with one line-start `test(` and `for (const [caseName, run] of CASES)`; 2,696 CASES rows; 0 duplicate names; 0 `.skip/.todo/.only` in `src/game/*.test.ts`.
- Parity arithmetic is internally consistent: working manifest 262 files / 25,804 raw / 25,804 lexical / 2,696 logical / 2,645 registered; disk census has 0 missing and 0 extra.
- `npx tsc --noEmit` exit 0 on the dirty tree.
- The three red files fail on exact, reproducible values (byte counts 276,944 vs 796,312; sha mismatches; cape first sample 0.0892 rad) and the HEAD blobs hash to the manifest values per `git show` — asset drift, not a logic fault. The tests were not re-run at HEAD.
- Wave-100 verdict keyboard fix, static read: `verdictSheetOpen = arenaTheatre && arenaOverlay === 'verdict'` (`CombatArena3D.tsx:1725`) so the capture-phase Escape handler (`:5373-5387`) is live whenever the sheet is open; focus lands on the heading on open and after the fatality cinematic returns (`:5393-5400`); Tab/Shift+Tab wrap inside the sheet using live, visible, enabled controls only (`:5406-5447`); closing returns focus to the Verdict chip (`:5453-5464`); `role="dialog"`, `aria-modal`, `aria-labelledby` on the outcome region only while open (`:7709-7717`). Not browser-verified.

### What a PASS would need next wave

- `npm test` exit 0 with 262/262 pass on the committed tree (cast lane lands GLBs, both manifests and the cape pose expectation; lead refreshes parity once).
- The gate runs or requires the unit suite, so its PASS can only be printed over a green TAP summary (W2-PROGRAMMER-101-01).
- Parity binds case names to CASES row labels and requires a live runner per file, with a selftest that proves a deleted registration fails.
- Fixed timer sleeps replaced by condition polls, or their flake frequency recorded; the server-boot tail shared or bounded by a child-killing timeout.
- README figures and the `serverHost` comment refreshed so the written numbers match the gate output.

## Wave-2 task

### W2-PROGRAMMER-101-01 — Make `wave:check` run the unit fleet and make parity bind every case name to its row and a registered runner

- **Goal:** a wave gate can no longer print PASS while `npm test` is red, and `test:parity` can no longer print OK for a file whose `test(...)` registration was deleted or whose case names survive only as dead literals. Today's fleet must stay green at the same five baseline numbers.
- **Files:**
  - `scripts/gamedev-wave.mjs` — before the parity/summary step spawn `tsx --test src/game/*.test.ts` (the `package.json:17` command), default on with `--no-tests` opt-out mirroring `--no-parity`; add `unit: { ran, ok, exitCode, tests, pass, fail, durationMs }` to `--json`; on red, exit 1 and print the failing file names already present in the TAP output; leave the report contract untouched.
  - `scripts/test-parity.mjs` — compare each manifest `caseName` against the first element of the corresponding `casesEntries` row (multiset per file, not all string literals); require one line-start `test(` registration per file and a `for (const [caseName, run] of CASES)` loop; emit `caseRowsBound`, `runners` counters; keep the five existing baseline values compared exactly as today.
  - `scripts/test-parity-selftest.mjs` (new) and a `"test:parity:self"` script in `package.json` — temp fixtures: pristine, deleted registration, renamed rows with the old names left as dead literals, assertions moved into an uncalled helper, one assertion removed. Gate exits non-zero naming the fixture in each bad case; cleans up `os.tmpdir()`.
  - `src/game/gamedevWaveGate.test.ts` — cases for `unit` reporting (a red fixture produces exit 1 and file names; `--no-tests` skips it) and for the new parity counters; `scripts/test-parity-manifest.json` refreshed once by the lead for the new counters and the added cases only.
- **Acceptance:**
  1. On a green tree (after the asset lane lands): `node scripts/gamedev-wave.mjs --wave 100 --implementation --require-synthesis --json` → `ok: true`, parity OK, `unit.ok: true` with `tests=262, pass=262, fail=0`. On the tree as of this report (259/262) the same command must exit 1 with `unit.ok: false`, `fail: 3` and the names `assetProvenance.test.ts`, `livingCast.test.ts`, `verdictClips.test.ts`.
  2. `npm run test:parity` → exit 0; `files=262`, raw/lexical `25804/25804`, `nameChecks=2696`, `caseRowsBound=2696`, `runners=262`, `problems=0`.
  3. `npm run test:parity:self` → exit 0, 5/5 mutations caught; the deleted-registration fixture exits non-zero and names the fixture file. Re-running today's parity mutation (an assertion deleted from a copy) still fails the lexical-count check.
  4. `npm run lint` → exit 0; `npm test` outcome unchanged by this task (only `gamedevWaveGate.test.ts` gains cases); `git diff --stat` lists only the five task files plus the manifest and package.json.
  5. `--no-tests` still yields the old parity-only gate output and cannot be combined silently with `--require-synthesis` without a printed warning.
- **Out of scope:** fixing the three GLB/manifest red cases (cast-lane ownership, P-101-03); changing any of the five baseline counts; relaxing parity to `>=`; editing any other `src/game/*.test.ts`; replacing fixed timer sleeps; merging server boots; bundle splitting.
- **Runner-up (if this slot is taken):** **W2-PROGRAMMER-101-02 — Share one server boot and remove the fixed timer sleeps.** `httpRateLimit.server.test.ts` spawns twice (`:136`, `:186`); hold one `before()` server and run both cases against it (expect 9.54 s → ≤ 5.5 s). On timeout kill the child before rejecting (`:222-240`). Replace `voiceEngine.test.ts:482` `tick(40)` with a `waitFor(() => synth.spoken.length === 2, 500)` poll, and do the same for `musicEngine.test.ts:88`, `:129`, `:165` and `arenaAudio.test.ts:439`. Acceptance: `npm test` unchanged pass/fail; TAP durations show the saving; the voiceEngine case passes 20 consecutive runs; lint exit 0. Third in line: split the 3.88 MB main JS chunk.

## Confidence

- **High** on the red/green contradiction: `npm test` 259/262 exit 1, the three failure messages, the 16:48 re-run, the Wave-100 gate PASS, the parity counters and lint exit 0 were all executed or read directly in this session.
- **High** on the drift diagnosis: HEAD blob sha256 values match the HEAD manifests; the working-tree manifests/GLBs/expectation do not; the three failing assertions pin exact byte counts and a pose angle.
- **High** on the parity blind spot: `scripts/test-parity.mjs:127-152` never checks a runner, a row label, or reachability; I did not rebuild the Wave-98 fixture matrix, so the "deleted `test()` still passes" claim rests on Wave-98's reproduced probe plus this read of unchanged code.
- **Medium** on timing and bundle impact: TAP ms is one run on a busy machine with concurrent edits; the 4.77 s/boot split is arithmetic from 9,537 ms ÷ 2, not a micro-benchmark. The 3.88 MB single-chunk figure is real from `vite build` to /tmp; its user-facing cost was not measured in a browser.
- **Medium** on the Wave-100 keyboard read: source logic looks correct for Escape, focus placement, trap and return, but no DOM event was dispatched.

### Unverified

- No browser, no WebGL, no E2E suite, no `smoke:verbs`; the old "fatal error" E2E log line does not imply a live failure, and nothing here reproduces it.
- Did not run `npm test` a second full time, nor test the 3 red files against a clean `git worktree`; the HEAD-blob comparison stands in for that.
- Did not run the parity negative fixtures myself; that evidence is Wave-98's and the script read.
- Fixed-sleep flakiness is two observed events (Wave 98 once, none this run); frequency is unknown.
- Bundle sizes are minified/gzip bytes only — no load, parse or LCP measurement.
- Did not attribute every dirty `git status` entry file by file; only the files quoted here are characterised.

Only file written is this report. No app/tests/git changes.

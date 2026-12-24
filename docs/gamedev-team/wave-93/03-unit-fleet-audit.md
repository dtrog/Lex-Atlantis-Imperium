# Wave 93 — unit-fleet audit: legacy, duplicate and obsolete tests (seat 08, programmer)

**Auditor:** `seat-08-programmer` (task-32) · Wave 93 · HEAD `38179203d3f20be6d6b57b0c241f13b90b62723a` + uncommitted working tree · snapshot **2026-12-24 02:38:14 +0100** (Europe/Brussels).
**Writes:** this report only. No source, test, script or git writes. `src/game/*.test.ts` were hashed before the run and re-verified after it (256/256 unchanged) so every number below is one consistent snapshot.

## Verdict

**CONDITIONAL PASS — prune at test level, never at file level.** All 2,574 tests pass with 0 skips, 0 tautological same-value assertions and 0 duplicate titles, so nothing is "failing" or obviously dead. What remains is weight without new signal: the 163-row doc-parity registry and `arenaDocParity.test.ts` overlap by literal and by constant, `gamedevWaveGate.test.ts` spends 2.1 s pinning five superseded agent rosters, and ~21 assertions pin strings of code that no longer exists. **Phase 1 (18 tests, 613 lines, ~2.4 s standalone node time, zero unique assertions lost) is safe to schedule now**; 43 pure-pin rows and the source-pin files are real but riskier (they are today the only test of UI invariants) and must be replaced, not just removed. Target: **2,574 → 2,556 (Phase 1) → 2,513 (Phase 2) → ≤2,490 (Phase 3)**.

| Measure | Value |
| :--- | ---: |
| Test files / tests | 256 / 2,574 (pass 2,574 · fail 0 · skipped 0) |
| Test lines (`cat src/game/*.test.ts \| wc -l`) | 95,934 |
| `npm test` | `duration_ms 32,701.6`; `/usr/bin/time` 33.25 s real, 68.19 s user, 15.06 s sys, max RSS 385,531,904 B (under concurrent wave-93 edits; the brief's ~14 s was not reproduced on this loaded machine) |
| Test-time sum of the 2,574 spec durations | 57,687 ms · median 1.33 · p90 36.94 · p99 226.44 · max 4,732.31 |
| Slow tests | ≥2 s: 7 · ≥500 ms: 11 · ≥100 ms: 94 · ≥50 ms: 203 · ≥10 ms: 538 |
| Per-file standalone (256 runs, all exit 0) | 264,220 ms node-reported; 372.7 s wall across 5 workers (relative ranking only) |
| Source-pin files (`readFile*` of `.ts/.tsx/.md`) | 86 files · 38,940 lines (40.6 %) · 868 tests · 222 read calls |
| Doc-parity family (3 test files + registry) | 13,681 test lines + `docParityRegistry.ts` 3,058 lines; 163 ids over 14 docs = 61 + 31 + 71 tests |
| Pure-pin rows | 43 `PURE_PINS` entries, `src/game/docParityWorld.test.ts:1248-1817` (570 lines) |
| Assertions | 24,192 total: 16,579 equal/deep, 5,557 `ok`, 1,729 `match` (1,056 on source regexes) |
| Tautology scan (`assert.equal(x,x)`, `assert.ok(true)`) | 0 hits · duplicate static test titles 0 · `skip/only` modifiers and pending-test calls 0 |

## Evidence inspected

- **Snapshot & worktree.** `git rev-parse HEAD` → `38179203d3f20be6d6b57b0c241f13b90b62723a`; `git status --short` → 72 entries (wave-92/93 edits by other seats; I wrote none of them). `docs/gamedev-team/wave-93/` did not exist before this file; `docs/gamedev-team/wave-92/05-docparity-split.md` is the baseline for the split (163 ids, 3 files, largest 4,482 lines).
- **Whole-suite run.** `npm test > /tmp/wave93-seat08/tap.txt 2>&1` with the package script at `package.json:17` (`./node_modules/.bin/tsx --test src/game/*.test.ts`, default spec reporter). Parsed `ℹ tests 2574`, `ℹ pass 2574`, `ℹ fail 0`, `ℹ skipped 0`, `ℹ duration_ms 32701.6`. `/usr/bin/time -l npm test` → the 33.25 s / 385.5 MB row above.
- **Per-test durations.** Regex `^\s*✔ (.+) \(([\d.]+)ms\)$` over `tap.txt` → 2,574 values; sum/percentiles computed directly. Longest: 4,732.3 ms "the closer Imperator shot fills the frame in the centre with no occluding set piece" (`arenaVerdictCamera.test.ts`); 3,622.3 ms "H16: absolute-form request targets are charged the LLM tier and reach the chat handler"; 3,592.3 ms "stadium adds bounded camera-flash and sand-mote layers (full and low fidelity) without disposables leaks"; 3,253.5 ms "H12: the real server charges every alias to the LLM tier"; 2,361.2 ms "radius, clearance and framing hold over the whole arena: any mid, any heading, any line-up, 16:9 / 4:3 / 1:1"; 2,340.0 ms "the real server binds 127.0.0.1 with no HOST in its environment"; 2,144.6 ms "triggerImperatorReaction plays bounded, distinct beats and returns to idle".
- **Per-file census.** For each of the 256 files, one standalone `node_modules/.bin/tsx --test <file>` driven by `/tmp/wave93-seat08/one.sh` (5 parallel workers), capturing node-reported test count, spec time and `/usr/bin/time` wall → `/tmp/wave93-seat08/perfile.txt`, reproduced in the Appendix. `rc != 0` count: 0. 2,574 test count matches the whole-suite run. Lines from `wc -l` per file (95,934 total).
- **Static census.** Python over the 256 test sources: assertion kinds, `readFile*` uses, `.includes('…')` literals (≥20 chars, 1,521 distinct), literal negative includes, test titles, skip markers, local imports. `grep -cE "assert\.(ok|equal|strictEqual)\(\s*![A-Za-z_][A-Za-z0-9_.]*\.includes\(\s*'[^']{12,}'"` → 50 hits / 19 files. Tautology regex `assert.(equal|strictEqual|deepEqual|deepStrictEqual)(x, x)` → 0. All 2,404 statically named tests are unique.
- **Overlap.** Literal-level set diff of `.includes('…')` strings (len ≥ 4) in `src/game/arenaDocParity.test.ts` against the union of `arena-breeding-gambling.md` + `arena-callings.md` registry rows; plus identifier counts: `applyCombatOutcome` 4/0, `recordArenaSeasonBout` 6/0, `placeArenaShowLiveBet` 11/0, `SPECTACLE_GRADES` 4/0, `ARENA_STIPULATIONS` 4/3, `rivalShowcaseLaurels` 3/6 (arenaDocParity / docParityArena).
- **Files read (current bytes).** `package.json:17`; `src/game/arenaDocParity.test.ts` test names + bodies around lines 784–1168; `src/game/docParityArena.test.ts:993-1010`; registry id/doc map; `src/game/docParityWorld.test.ts:1248-1262, 1818-1853`; `src/game/gamedevWaveGate.test.ts:1-90` + titles; `src/game/docs.test.ts` titles; `src/game/arenaPlayability.test.ts:1-30, 387-398`; `docs/gamedev-team/wave-92/05-docparity-split.md`.
- **Render coverage check.** `grep -l "react-dom/server" src/game/*.test.ts` → 4 files (`progressionGuide`, `vettingSpeechOverlayUi`, `worldFirstOnboarding`, `worldRites`). No test renders `CombatArena3D`; the only test mentioning it imports it for a source/string pin (`heirModels.test.ts`).

## Findings

### F1 — The doc-parity split worked; one duplication seam remains: `arenaDocParity.test.ts` → `docParityArena.test.ts`

- After wave-92 the fleet is `docParityArena.test.ts` 4,482 L / 61 tests, `docParityCivic.test.ts` 3,282 L / 31 tests, `docParityWorld.test.ts` 1,859 L / 71 tests (61 + 31 + 71 = 163 ids), registry 3,058 L. No registry row lacks a check body.
- `arenaDocParity.test.ts` (1,447 L, 28 tests, 309 asserts, reads the arena guide + 9 sources) is now the only test outside the registry still mirroring the arena guide paragraph by paragraph. **51 of its 79 includes-literals already exist in the registry's arena rows** (20 exact, 30 as substrings). Overlap is concentrated in six late "Wave N paragraph" tests (hits/literals): line 784 Wave 10 **12/12**, 837 Wave 11 **22/27**, 902 Wave 12 **3/4**, 1065 Wave 18 **5/13**, 1127 Wave 19 **5/8**, 1168 Wave 26 favour **1/1**.
- The same values are asserted on both sides, not just mentioned. `arenaDocParity.test.ts:785-800` asserts `ARENA_SHOW_MOMENTUM_GAIN` `{ houseFall: 55, houseCombo: 15, enemyFallLoss: 25 }` and `ARENA_SHOW_SURGE`; `docParityArena.test.ts:993-1010` (`'arena-mob-momentum'`) asserts both again against the doc. Registry rows covering the six tests: `arena-mob-momentum`, `arena-mob-momentum-ui`, `arena-surge-atmosphere`, `arena-focus-mode`, `arena-imperial-court`, `arena-real-time-live-book`, `arena-callings-trade-subjects-ui`, `arena-quick-nav`, `race-favor-wave26`, `arena-real-time-show-ui-cadence`.
- **Do not delete the other 22 tests.** They are the behavioural core of arena parity: the first 16 tests call real engines (`applyCombatOutcome`, `recordArenaSeasonBout`, `placeArenaShowLiveBet`, `SPECTACLE_GRADES` appear 0 times in `docParityArena`), including card outcomes, stake clamps, purse formulas, spectacle grades, laurels and Live Book gating. Wave 14/15/16–22/26 fine-print/29/38 tests also have 0 literal overlap. Only the six above are prune candidates, and only after a per-assertion mapping (Wave 11 has 5 literals and Wave 18 has 8 not found in the registry).

### F2 — Process-history in the product suite: `gamedevWaveGate.test.ts` pins five superseded agent rosters

- 259 lines, 12 tests, **2,092.5 ms node / 2.50 s standalone** (7.3 % of standalone node time on the top-16 list) — the 16th slowest file in the fleet and not a single assertion is about game behaviour. It creates temp wave dirs and spawns `scripts/gamedev-wave.mjs --wave N` to assert the seat roster of waves 74/86/87/91: `CORE_SEATS` (10) → `EXPANDED_SEATS` (16) → `EXPANDED_74_SEATS` (18, adds `17-wicked-sadistic-machiavellian-gamers.md`, `18-psychiatrist.md`) → `ASSET_FORGE_SEAT = '19-asset-forge.md'` → `EXPANDED_87_SEATS` (19) → `CONSOLIDATED_91_SEATS = [...EXPANDED_SEATS]` (`gamedevWaveGate.test.ts:9-48`).
- Titles that encode history rather than contract: `:101` "wave 74 review waves require all eighteen seats and fail closed", `:120` "wave 87 review waves require the 19th asset-forge seat…", `:145` "wave 86 keeps its eighteen-seat roster…", `:158` "wave 91 consolidates the roster back to sixteen actors and keeps waves 87–90 at nineteen", `:222` "historical review waves keep their ten-seat roster", `:230` "legacy implementation waves keep present-file validation".
- Candidate: **relocate the file to the gate's own test runner** (for example `scripts/gamedev-wave.test.mjs` invoked by the gate owner) or collapse the six roster cases into a two-row fixture table; keep fail-closed / missing-Findings / synthesis-only / duplicate-Wave-2-title cases running wherever it lives. Move, do not erase working gate protection. Risk: low for product code, medium for gate confidence until the new runner is wired.

### F3 — 21 dead-string negative pins (assertions against code that was removed)

300 negative includes across 68 files; most are behavioural negatives that must stay (authority gates, never-persisted, secret scrubbing). 50 are literal `assert.ok(!x.includes('…'))`; ~21 of those are pure archaeology — delete the assertion only, the positive test of the replacement behaviour usually sits two lines above it.

| File:line | Dead literal | Evidence it is history |
| :--- | :--- | :--- |
| `src/game/arenaFinisher.test.ts:83,84,98` | `The sand claims its due` · `beat(0.05, () => {` · `humiliate · mock them` | messages "the old one-size wind-up line must be gone", "the old copy" |
| `src/game/cityChronicle.test.ts:184,185` | `no war abroad` · `no world map` | "must not deny the war/wider world again" |
| `src/game/civicAtmosphere.test.ts:38,47` | `world-ink-wash` · `.world-ink-wash` | "the softening ink-wash overlay is removed" |
| `src/game/deedCinematicWiring.test.ts:15` | `deedInitializedRef` | "the old last-id cursor must not remain" |
| `src/game/heirModels.test.ts:47` | `madchenVanguardLoader` | "the old static GLB loader must not hide the skinned heir_female" |
| `src/game/palaceStage.test.ts:47,53` | `plinthTex.repeat.set(2, 1.63);` · old brassMat block | superseded geometry/material literals |
| `src/game/ritualStageKit.test.ts:46` | `CinematicOverlay` | "no softening overlay" |
| `src/game/strategyEngine.test.ts:965` | `TECHNOLOGIES` | "the old every-unresearched-tech list is gone" |
| `src/game/livingCast.test.ts:214` · `src/game/raceEngine.test.ts:663` | `Humiliation &middot;` · `The roar carries them` | retired copy |
| `src/game/propagandaFeedback.test.ts:18` · `src/game/domusPets.test.ts:26` | `DOMESTIC_BROADCAST_COST` · `beast_caspian_panther` | old constant / old id |
| `src/game/docs.test.ts:393-395` | `trainArenaFighter\` oldest-cycle eviction at the cap` etc. | "superseded wording" (message says so) |

- **Keep** (behavioural, not legacy): `constitutionalCore.test.ts` `law_lex_ultima` gate cases (8), `llmFailoverRouter.test.ts` key-scrubbing cases, `docParityArena.test.ts:1217,1264,1265,2413,2414` ("never persisted", "never checks held office"), `docs.test.ts:330` markup sanity, all `law_mimetic_incursion` pins.
- Also history-only in `docs.test.ts`: `:365` "Wave 87 records the Iteration 4 arena/save fixes above Wave 86" (doc changelog ordering). `:143` ("exposed docs contain zero retired non-AP combat modes…") is a policy rule — keep.

### F4 — The large, riskier pool: source pins and pure pins (40.6 % of lines)

- 86 source-pin files hold 38,940 of 95,934 lines, 868 tests, 222 `readFile*` calls, 1,056 `assert.match` calls on source regexes and 2,596 `.includes(...)` assertions. This is where the suite's weight is, but most of it is currently the only guard for real invariants — quantify before touching.
- **43 `PURE_PINS` rows** (`src/game/docParityWorld.test.ts:1248-1817`, 570 lines, 43 tests) executed from the shared loop at `:1841-1853` over the whole 163-id registry (another file's domain included, e.g. `'arena-skill-point-cadence'` → `strategyEngine.ts /gladiatorWins % 2 === 0/`, `'arena-laurel-shower'` → `arenaEnvironment.ts /LAUREL_SHOWER_DURATION = 7/`, `'office-operations-definition'` → `polityEngine.ts /siegesWon/`). They assert regexes against source or against doc text; 43 tests / 570 lines for table data. Phase-2 candidate: retire doc-text-only rows (`docs/gameplay-complete-guide.md` 57, `DOCUMENTATION.md` 52, `docs/office-practica.md` 49, `docs/arena-breeding-gambling.md` 29 literals appear inside the table) and keep source regexes until engine behaviour tests exist.
- **`arenaPlayability.test.ts`** (1,110 L, 25 tests, 452 asserts, 251 `assert.match` regexes, 0 engine imports): its own header says "Wave 7 §4 — playability invariants that only exist in the UI layer. There is no component harness for CombatArena3D / App, so these are pinned at the source level". 32 files have zero local imports (4,982 lines) and are mostly UI text pins: `civicRolePanelUi` 315 L/144 asserts, `officePracticesUi` 266 L/127, `arenaCallingsUi` 247 L/114, `world3dOfficesUi` 135 L/83, `eugenicsCinematic` 135 L/76, `wave26FinePrintUi` 230 L/46, `wave24CareClarityUi` 86 L/15. **Pruning these without a harness zeroes real coverage** — Phase 3 only.
- **Duplicated literals:** 108 distinct `.includes` literals ≥20 chars appear in ≥2 test files (226 file-pattern pairs): `'hidden={!detailsOpen}'`, `'onEnterFinale={onEnterArenaFinale}'`, `'onStagePatron={onStageArenaPatron}'`, `'law_mimetic_incursion'`, `'showToast(res.message);'`, `"window.addEventListener('keydown', onKeyDown, true)"` (2×) etc. Richest sources: docParityArena 33, arenaCallingsUi 26, arenaDocParity 26, officePracticesUi 19, simpleTournamentUi 15, docParityCivic 13, wave34DocketLedger 12. A shared literal table/fixture can retire ~30–60 lines at low risk; that is housekeeping, not a coverage loss.

### F5 — Tautologies: none in the mechanical sense

`assert.equal(x, x)` / `assert.ok(true)` → 0; duplicate static titles → 0; `.skip` / `.only` / pending-test modifier calls → 0. The closest thing is doc-to-doc or doc-to-constant mirrors in `PURE_PINS` (counted under F4) where both sides are table literals. There is no bucket of fake-confidence tests to delete outright; the savings are duplication and history, not tautology.

### F6 — Runtime is file-startup bound, with a few real hot spots (optimisation, not pruning)

- One run: 32.7 s wall but only 57.7 s sum of test time across 2,574 tests (median 1.33 ms; 7 tests ≥2 s; 11 ≥500 ms; 94 ≥100 ms). Standalone, 256 tsx child processes cost 264.2 s node-reported for 372.7 s wall on 5 workers. Startup/import dominates; merging the **53 files of ≤100 lines** and deduplicating server boots is worth more than micro-trimming tests.
- Top standalone files (node ms / tests / wall): `httpRateLimit.server.test.ts` 13,543.6 / 2 / 14.41 s · `serverHost.test.ts` 11,206.7 / 3 / 11.64 s · `arenaImperator.test.ts` 8,828.3 / 8 / 9.13 s · `skinnedCastAnimation.test.ts` 3,938.5 / 6 / 4.68 s · `scene3dAnimation.test.ts` 3,108.5 / 13 / 3.52 s · `arenaVerdictCamera.test.ts` 2,854.1 / 9 / 3.17 s · `saveSystem.test.ts` 2,795.0 / 42 / 3.50 s · `docParityArena.test.ts` 2,549.9 / 61 / 3.10 s · `spectacleInterventions.test.ts` 2,517.5 / 34 / 3.48 s · `spectacleGrade.test.ts` 2,460.7 / 13 / 3.62 s · `wave43StrainsAndHumiliations.test.ts` 2,344.5 / 14 / 2.89 s · `slaveEconomyEngine.test.ts` 2,289.5 / 15 / 3.77 s · `world3dSimulation.test.ts` 2,257.7 / 17 / 2.87 s · `verdictClips.test.ts` 2,207.5 / 6 / 2.52 s · `gamedevWaveGate.test.ts` 2,092.5 / 12 / 2.50 s · `arenaAtmosphere.test.ts` 1,877.7 / 4 / 2.22 s · `docParityWorld.test.ts` 1,852.3 / 71 / 2.28 s · `docParityCivic.test.ts` 1,578.0 / 31 / 2.10 s · `arenaDocParity.test.ts` 1,075.9 / 28 / 1.32 s · `arenaPlayability.test.ts` 501.2 / 25 / 0.86 s · `docs.test.ts` 446.1 / 16 / 0.76 s.
- `httpRateLimit.server.test.ts` starts its real server twice (`:129`, `:184`; 2 tests, 13.5 s) and `serverHost.test.ts` starts one at `:85` (3 tests, 11.2 s). A shared boot helper should save well over 10 s standalone; this was Wave 91's runner-up and is still open.

### Ranked pruning list (file:line → test → why → evidence grep → risk → saving)

| # | Target | Why legacy / duplicate | Evidence grep | Risk | Saving |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | `src/game/arenaDocParity.test.ts:784,837,902,1065,1127,1168` (six tests listed in F1) | Wave 10/11/12/18/19/26 paragraph mirrors; same constants asserted by registry checks | `grep -n "Wave 10 Mob Momentum\|Wave 11 Focus\|Wave 12 Eight\|Wave 18 arena\|Wave 19 Arena\|Wave 26 Ludi Cursus" src/game/arenaDocParity.test.ts` → 6; `grep -n "'arena-mob-momentum'\|'arena-focus-mode'\|'arena-quick-nav'\|'race-favor-wave26'" src/game/docParityArena.test.ts` | Medium — map the 115 asserts first; carry any unique one into the matching registry check | 6 tests · 354 L · 115 asserts · ~0.3 s node |
| 2 | `src/game/gamedevWaveGate.test.ts` (whole file, **relocate**) | 5 superseded seat rosters (waves 74/86/87/91) and history titles; spawns the gate for every case | `grep -n "EXPANDED_74_SEATS\|ASSET_FORGE_SEAT\|CONSOLIDATED_91_SEATS\|historical review waves" src/game/gamedevWaveGate.test.ts` | Low for product, medium for gate if dropped without a new runner | 12 tests · 259 L · ~2.1 s node / 2.5 s wall |
| 3 | 21 dead-string pins in 12 files (table in F3) | assert removal of strings for code already gone | `grep -nE "must be gone\|must not remain\|the old .* gone\|the softening ink-wash overlay is removed" src/game/*.test.ts` | Low — delete assertion only; keep the positive replacement assertion | 21 asserts · ~21 L |
| 4 | `src/game/docParityWorld.test.ts:1248-1817` `PURE_PINS` (43 rows) | regex-vs-text table (doc-only rows especially) mirrors docs; 570 lines for pin data | `grep -n "PURE_PINS\|runPureCheck" src/game/docParityWorld.test.ts` → `:1248,:1818` | Medium — retire doc-text rows first; keep source regex rows until behaviour tests exist | 43 tests · 570 L · (part of 1.85 s) |
| 5 | `src/game/arenaPlayability.test.ts` + 31 other zero-local-import pin files (4,982 L) | source-only UI pins admitted "no component harness"; 251 regexes in one file | `sed -n '1,15p' src/game/arenaPlayability.test.ts`; `grep -c "assert.match" src/game/arenaPlayability.test.ts` → 251 | High today — replace with render/harness tests before pruning; Phase 3 | 25 tests · 1,110 L · 0.50 s (whole class 4,982 L) |
| 6 | 108 literals shared by ≥2 files (226 file-pattern pairs) | duplicate literal pins: `hidden={!detailsOpen}`, `onStagePatron={onStageArenaPatron}`, `law_mimetic_incursion`, `showToast(res.message);` … | `grep -nF "hidden={!detailsOpen}" src/game/*.test.ts` | Low — shared fixture/const; no assertion removed | ~30–60 L, ≤0.05 s |
| 7 | `httpRateLimit.server.test.ts:129,:184`, `serverHost.test.ts:85`; 53 files ≤100 L | repeated real server boots; process-per-file startup; runtime only, not pruning | `grep -n "spawn\|listen(\|createServer" src/game/httpRateLimit.server.test.ts src/game/serverHost.test.ts` | Low if helper is shared and tests stay separate | ~10–20 s standalone; merging small files 2–4 s wall (estimate) |

**Phase 1 total (rows 1–3):** −18 tests in `npm test` → **2,556**; −613 test lines; −136 assertions (115 duplicated + 21 dead), **zero unique behavioural assertions lost**. **Phase 2 (row 4):** −43 tests → **2,513**. **Phase 3 (row 5):** −25 tests → **≤2,490** once a UI harness exists. No file is proposed for whole deletion; `gamedevWaveGate.test.ts` moves.

### Proposed target count and safety rules

1. **Count target:** 2,574 → **2,556** after the Wave-2 task below → **2,513** after Phase 2 → **≤2,490** after Phase 3; hard ceiling **2,500** tests, re-checked each wave. Line target with the same steps: 95,934 → ~95,320 → ~94,750.
2. **Assertion-level equivalence, not literal overlap.** A delete needs a 1:1 table from every removed `assert.*` to a surviving assertion; a literal hit count is only the lead that makes a test a candidate.
3. **Move process tests, don't erase the process gate.** Behaviour-free agent-workflow/history tests leave `npm test` for the tool's own runner and stay executed there.
4. **Never delete a behavioural negative** (authority gates, key scrubbing, never-persisted invariants). Only negative pins whose literal names code that no longer exists (F3) qualify.
5. **Replace source pins before removing them.** No §4-style pin (UI invariant via regex) is dropped until a render/behaviour harness asserts the same invariant; until then only dedupe literals into one shared table.
6. **One file per PR, production untouched.** Run `npm test` (expect `tests` drop = declared count), `npm run lint`, standalone `tsx --test` for the touched file, and `git diff --stat`; snapshot the touched files' sha256 before/after. Revert is a single test-file commit.
7. **Documentation corpus stays allowed to be large:** keep the wave-92 rule (any doc-parity file ≤5,000 lines); do not split further, do not re-merge the three files.
8. **New tests:** behavioural first; a new source pin needs a one-line justification comment in the style of `arenaPlayability.test.ts:1-15`, and is counted against the ceiling.

### F7 — High-value missing coverage the pruning must not pretend to replace

- No unit test renders `CombatArena3D` (only 4 files use `react-dom/server`: `progressionGuide`, `vettingSpeechOverlayUi`, `worldFirstOnboarding`, `worldRites`; the lone mention of `CombatArena3D` in `heirModels.test.ts` is a source string pin). The "closer Imperator shot" test is geometry maths (`arenaVerdictCamera`), not a render. Before Phase 3, add one server-render-ish smoke or a pure-View harness for the arena overlay, plus the first-blood truth path behaviour test (the wave-92/93 e2e seat owns browser coverage; this is the unit-level gap).
- The 43 pure pins and 251 regexes in `arenaPlayability` are not duplicated coverage — they are the only unit coverage. Pruning them is a coverage cut unless each is replaced by a behavioural assertion. Say this out loud in the Wave-2 task below and in every later prune PR.

## Wave-2 task

### W2-PRUNE-93-01 — Retire the six duplicated wave-paragraph tests in `src/game/arenaDocParity.test.ts` after assertion mapping

- **Goal:** delete exactly the six tests at `src/game/arenaDocParity.test.ts:784,837,902,1065,1127,1168` (Wave 10 Mob Momentum, Wave 11 Focus on the Sand, Wave 12 Eight Callings, Wave 18 layout/PolityView, Wave 19 quick nav/accordion, Wave 26 Ludi Cursus favour) whose assertions duplicate `docParityArena.test.ts` registry checks; first prove a 1:1 assertion mapping and move any unique assertion into the matching `ENGINE_CHECKS` entry (or a new registry row) before deleting.
- **Files:** `src/game/arenaDocParity.test.ts` (delete the six tests and any helper only they call); `src/game/docParityArena.test.ts` only to carry an assertion that has no counterpart. No other file; no production code.
- **Method:** (1) record `HEAD`, `shasum` both files, and the 28 test titles; (2) for each of the six tests list every `assert.*`, then `grep -nF` the literal/identifier in `src/game/docParityArena.test.ts`; table the 115 asserts as `removed → surviving file:line`, moving anything unmatched first; (3) delete the six tests; (4) verify all 16 early behavioural tests + the other 6 non-duplicate wave tests still run.
- **Acceptance:** `npm test` → `ℹ tests 2568` / `pass 2568` / `fail 0` / `skipped 0`; the six titles `grep -c` → 0; `grep -c "^test(" src/game/arenaDocParity.test.ts` → 22; `wc -l src/game/arenaDocParity.test.ts` ≈ 1,093 (1,447 − 354 ± 5); standalone `tsx --test src/game/arenaDocParity.test.ts` → 22 pass; `npm run lint` exit 0; `git diff --stat` touches only these test files; mapping table with **115/115 asserts accounted for** (no unmapped assertion).
- **Estimate:** −354 lines, −6 tests, −115 duplicate asserts, ~−0.3 s node-time. **Risk:** medium (Wave 11: 5 literals and Wave 18: 8 literals not in the registry; hence the mapping gate). **Rollback:** revert the single test-file commit.
- **Out of scope:** the other 22 tests in `arenaDocParity.test.ts`; `arenaPlayability.test.ts`; `gamedevWaveGate.test.ts`; `docParityWorld.test.ts` `PURE_PINS`; `docParityRegistry.ts`; any `src/` production file.
- **Runner-up (queue next):** W2-PRUNE-93-02 — relocate `gamedevWaveGate.test.ts` roster-history cases out of `npm test` (12 tests / 259 lines / ~2.1 s) or delete the 21 dead-string negative pins from F3 (21 lines, low risk). Both are independent of W2-PRUNE-93-01 and must not be bundled with it.

## Confidence

- **High** on the census: every number comes from the current bytes (hashes stable across the run), the whole-suite spec parse agrees with per-file test counts (2,574), and the static scans are mechanical greps/regexes whose patterns are quoted above.
- **Medium-high** on the duplicate verdict for the six `arenaDocParity` tests: literal overlap is 12/12, 22/27, 3/4, 5/13, 5/8, 1/1 and constants are visibly re-asserted (`ARENA_SHOW_MOMENTUM_GAIN` / `ARENA_SHOW_SURGE` at `arenaDocParity.test.ts:785-800` and `docParityArena.test.ts:993-1010`), but the unmatched literals mean deletion is safe only behind the per-assertion mapping required by W2-PRUNE-93-01.
- **Medium** on absolute per-file timings: the per-file harvest ran 5 workers while other seats edited and ran their own commands; the machine was loaded (whole suite 32.7 s vs the brief's ~14 s). Use the ranking (HTTP server tests first, then arenaImperator, then animation/camera) rather than the absolute seconds; re-time on an idle tree before promising wall savings.
- **Low** on exact wall-time savings from pruning: suite time is dominated by 256 tsx child processes and module loading; removing 18 tests is mostly a line/maintenance win. The bigger runtime levers are the shared server boot and merging the 53 ≤100-line files (F6).
- **No production, test, script or git change was made by this audit; only this report was created.**

## Appendix — full per-file census (256 files: `tests · node-ms · lines`; standalone `tsx --test` runs, 5-worker harvest, all exit 0)

```text
actaDiurna.test.ts  17t  528ms  847L  actionGating.test.ts  22t  445ms  322L  aetherCycle.test.ts  4t  544ms  130L
aetherOverture.test.ts  3t  275ms  60L  aetherSanctuaryStory.test.ts  6t  491ms  464L  aiContext.test.ts  6t  398ms  146L
aiRouteContracts.test.ts  6t  171ms  112L  arenaAtmosphere.test.ts  4t  1878ms  271L  arenaAudio.test.ts  26t  657ms  1115L
arenaBarker.test.ts  9t  317ms  243L  arenaBoon.test.ts  6t  425ms  230L  arenaCallings.test.ts  24t  473ms  1063L
arenaCallingsUi.test.ts  4t  199ms  247L  arenaCareer.test.ts  5t  344ms  168L  arenaCircuitEngine.test.ts  12t  404ms  338L
arenaCleanSand.test.ts  8t  385ms  309L  arenaCrowdReaction.test.ts  3t  932ms  100L  arenaDemandSettlement.test.ts  7t  438ms  345L
arenaDiplomacy.test.ts  8t  448ms  220L  arenaDocParity.test.ts  28t  1076ms  1447L  arenaFallen.test.ts  12t  834ms  423L
arenaFinisher.test.ts  8t  176ms  147L  arenaFoes.test.ts  8t  584ms  363L  arenaGear.test.ts  13t  416ms  280L
arenaGearProps.test.ts  5t  570ms  102L  arenaGearShow.test.ts  7t  538ms  174L  arenaHonour.test.ts  10t  452ms  343L
arenaHumiliation.test.ts  3t  205ms  58L  arenaImperator.test.ts  8t  8828ms  635L  arenaLedger.test.ts  6t  420ms  245L
arenaOpeningTelemetry.test.ts  4t  532ms  147L  arenaPatronage.test.ts  14t  196ms  506L  arenaPlayability.test.ts  25t  501ms  1110L
arenaRetinueDeath.test.ts  5t  604ms  252L  arenaReturnFlow.test.ts  3t  195ms  43L  arenaRivals.test.ts  11t  481ms  383L
arenaRivalsTrueNames.test.ts  15t  624ms  831L  arenaSeason.test.ts  44t  1112ms  1830L  arenaSeasonIntegration.test.ts  9t  949ms  513L
arenaShow.test.ts  67t  1447ms  3631L  arenaSkeletalAction.test.ts  2t  845ms  33L  arenaStipulations.test.ts  12t  767ms  432L
arenaTraining.test.ts  14t  995ms  380L  arenaTrial.test.ts  4t  1000ms  121L  arenaVerdictCamera.test.ts  9t  2854ms  206L
arenaVerdictFallen.test.ts  4t  335ms  42L  arenaWager.test.ts  23t  906ms  549L  arenaWave3.test.ts  5t  1067ms  242L
arenaWoundProps.test.ts  3t  1240ms  91L  arenaWounds.test.ts  10t  962ms  257L  artwork.test.ts  3t  234ms  107L
artworkCatalog.test.ts  7t  392ms  130L  asceticEngine.test.ts  9t  929ms  309L  assetProvenance.test.ts  7t  1704ms  320L
asylumDischarge.test.ts  7t  691ms  357L  asylumTwinCare.test.ts  2t  598ms  124L  asylumWard.test.ts  4t  567ms  90L
atrocityDebt.test.ts  6t  972ms  139L  attributes.test.ts  6t  357ms  108L  audienceEngine.test.ts  6t  979ms  175L
audioEngine.test.ts  9t  541ms  425L  authorityLifeEngine.test.ts  5t  782ms  77L  balanceTuning.test.ts  9t  1218ms  355L
battleTheatre.test.ts  4t  288ms  78L  beastArenaEngine.test.ts  11t  830ms  204L  beastLabEngine.test.ts  18t  984ms  572L
benevolenceEngine.test.ts  11t  779ms  274L  bloodlineRegistry.test.ts  12t  841ms  652L  censusEngine.test.ts  15t  827ms  452L
championCourt.test.ts  6t  745ms  234L  chanceryScribeAsset.test.ts  1t  300ms  85L  chanceryStory.test.ts  7t  954ms  791L
chanceryVeil.test.ts  10t  1070ms  429L  characterGeneration.test.ts  3t  763ms  57L  characterProgression.test.ts  26t  1019ms  786L
characterTraits.test.ts  3t  814ms  44L  cinematicCast.test.ts  3t  210ms  50L  citadel3dSimulation.test.ts  4t  827ms  181L
cityChronicle.test.ts  8t  838ms  215L  civicAtmosphere.test.ts  5t  365ms  130L  civicCharacterAssets.test.ts  1t  457ms  46L
civicInstruments.test.ts  5t  876ms  147L  civicRoleEngine.test.ts  25t  1008ms  1698L  civicRolePanelUi.test.ts  8t  435ms  315L
civicRolesEngine.test.ts  7t  937ms  216L  combatAnimation.test.ts  10t  1040ms  451L  combatEngine.test.ts  20t  913ms  1027L
companionGuide.test.ts  9t  724ms  215L  companionLore.test.ts  14t  776ms  236L  constitutionalCore.test.ts  24t  1087ms  841L
corridorLedger.test.ts  17t  1070ms  590L  crowdDemand.test.ts  14t  1439ms  374L  crowdMoodDefensive.test.ts  5t  939ms  191L
crowdMoodEngine.test.ts  10t  1078ms  263L  culturaeEngine.test.ts  10t  863ms  218L  cursusChampionship.test.ts  15t  435ms  580L
cursusRedTeam.test.ts  7t  1024ms  275L  damnatioEngine.test.ts  13t  1042ms  305L  deedCinematic.test.ts  7t  433ms  141L
deedCinematicWiring.test.ts  4t  611ms  76L  deedLaundering.test.ts  9t  1102ms  191L  deedsEngine.test.ts  4t  1122ms  93L
demoWalkthrough.test.ts  4t  1875ms  172L  departments.test.ts  6t  456ms  75L  diceRoll.test.ts  2t  278ms  17L
diplomacyEngine.test.ts  20t  1146ms  421L  docParityArena.test.ts  61t  2550ms  4493L  docParityCivic.test.ts  31t  1578ms  3293L
docParityWorld.test.ts  71t  1852ms  1870L  docs.test.ts  16t  446ms  396L  doctrineFidelity.test.ts  6t  860ms  245L
doctrineQuarantine.test.ts  1t  297ms  41L  domusCeremony.test.ts  17t  930ms  664L  domusCeremonyWiring.test.ts  5t  343ms  136L
domusPets.test.ts  6t  976ms  131L  eclipseCathedralAsset.test.ts  4t  397ms  312L  endings.test.ts  8t  1101ms  93L
energyInfrastructure.test.ts  4t  1135ms  71L  envoyLetter.test.ts  10t  1046ms  270L  eugenicsCinematic.test.ts  4t  495ms  135L
eugenicsEngine.test.ts  6t  933ms  165L  eugenicsGeneticsEngine.test.ts  10t  861ms  246L  familyChat.test.ts  4t  869ms  65L
familyLifeEngine.test.ts  14t  868ms  478L  familyRelationship.test.ts  13t  863ms  304L  familySale.test.ts  6t  773ms  151L
fighterProgression.test.ts  9t  531ms  195L  financeEngine.test.ts  15t  692ms  422L  financeEngineFaucet.test.ts  5t  770ms  325L
firstBloodThumb.test.ts  6t  778ms  211L  gamedevWaveGate.test.ts  12t  2092ms  259L  gladiatorRewards.test.ts  7t  825ms  241L
heirModels.test.ts  3t  1754ms  54L  heirWardrobe.test.ts  3t  663ms  42L  httpRateLimit.server.test.ts  2t  13544ms  221L
httpRateLimit.test.ts  15t  418ms  325L  imperatorTemperament.test.ts  6t  804ms  112L  imperialDictates.test.ts  9t  423ms  163L
imperialMissionEngine.test.ts  9t  1031ms  160L  inbreeding.test.ts  3t  770ms  66L  infiltrationEngine.test.ts  4t  730ms  105L
infrastructureThreats.test.ts  18t  806ms  267L  inkOutlineBudget.test.ts  9t  931ms  581L  languageForgeEngine.test.ts  3t  668ms  103L
lifeSimEngine.test.ts  33t  913ms  679L  lineageLaws.test.ts  5t  212ms  58L  livingAtmosphere.test.ts  3t  897ms  105L
livingCast.test.ts  8t  1542ms  220L  livingWorldCharacters.test.ts  14t  1069ms  818L  livingWorldFavor.test.ts  8t  662ms  305L
livingWorldModel.test.ts  16t  814ms  576L  livingWorldMotion.test.ts  4t  1027ms  130L  livingWorldNations.test.ts  17t  1213ms  1080L
livingWorldSave.test.ts  16t  1019ms  804L  livingWorldWave2.test.ts  6t  950ms  388L  llmFailoverRouter.test.ts  10t  432ms  329L
llmReframe.test.ts  4t  413ms  71L  madchenBloodRites.test.ts  8t  975ms  335L  madchenEngine.test.ts  7t  656ms  145L
madchenOperations.test.ts  12t  1700ms  447L  madchenYardStory.test.ts  4t  1078ms  211L  magisterAsset.test.ts  1t  466ms  52L
maintenance.test.ts  4t  940ms  79L  marbleStory.test.ts  3t  1030ms  67L  markusLedger.test.ts  13t  1212ms  173L
markusTutorEngine.test.ts  14t  1043ms  234L  maximizeTradeRoutes.test.ts  2t  846ms  81L  missionPlannerEngine.test.ts  5t  845ms  149L
morality.test.ts  12t  875ms  194L  musicEngine.test.ts  8t  658ms  289L  newsEngine.test.ts  4t  1019ms  120L
nocturneStory.test.ts  7t  866ms  618L  nocturneTapsterAsset.test.ts  1t  375ms  55L  npcDisposition.test.ts  4t  697ms  62L
npcSentiment.test.ts  5t  774ms  125L  officePractices.test.ts  13t  1159ms  1068L  officePracticesUi.test.ts  5t  349ms  266L
operativeDirective.test.ts  7t  840ms  179L  operativeEngine.test.ts  19t  680ms  644L  overhaulAcceptance.test.ts  8t  893ms  751L
palaceStage.test.ts  2t  348ms  63L  playerRelevance.test.ts  4t  625ms  167L  polityEngine.test.ts  20t  903ms  641L
progressionGuide.test.ts  9t  1051ms  487L  progressionGuideLayers.test.ts  12t  719ms  340L  propagandaEngine.test.ts  21t  792ms  511L
propagandaFeedback.test.ts  2t  247ms  39L  psychwarEngine.test.ts  11t  648ms  259L  raceEngine.test.ts  49t  1066ms  1806L
raceSkeletal.test.ts  3t  1328ms  52L  redTeamOverhaul.test.ts  17t  1010ms  783L  religionEngine.test.ts  8t  794ms  214L
ritualStageKit.test.ts  5t  816ms  98L  rivalSchemes.test.ts  7t  816ms  230L  roleGating.test.ts  8t  712ms  240L
saveSystem.test.ts  42t  2795ms  1747L  scene3dAnimation.test.ts  13t  3109ms  1192L  serverHost.test.ts  3t  11207ms  104L
simpleTournamentUi.test.ts  4t  320ms  145L  singleFlightCache.test.ts  5t  1530ms  83L  skillTree.test.ts  5t  1835ms  75L
skinnedCastAnimation.test.ts  6t  3939ms  200L  skylineFacade.test.ts  3t  1081ms  81L  slaveEconomyEngine.test.ts  15t  2290ms  296L
spectacleGrade.test.ts  13t  2461ms  340L  spectacleInterventions.test.ts  34t  2517ms  1037L  spectatorGender.test.ts  2t  1873ms  25L
spouseDynamics.test.ts  21t  1747ms  443L  stateSecurityEngine.test.ts  11t  1202ms  205L  strategicCounselEngine.test.ts  7t  855ms  149L
strategyEngine.test.ts  31t  1012ms  994L  swarmEngine.test.ts  11t  932ms  340L  tavernEngine.test.ts  5t  740ms  119L
textureDecalAsset.test.ts  2t  304ms  96L  threeDisposal.test.ts  4t  860ms  103L  titheEngine.test.ts  5t  972ms  81L
torture3dScene.test.ts  8t  1159ms  285L  tortureEngine.test.ts  14t  991ms  387L  torturer.test.ts  4t  754ms  67L
undertakerEngine.test.ts  7t  919ms  114L  undertakerLifeEngine.test.ts  7t  692ms  172L  verdictClips.test.ts  6t  2207ms  278L
vettingSpeechOverlayUi.test.ts  9t  1179ms  535L  viceEngine.test.ts  29t  1367ms  775L  voiceEngine.test.ts  20t  762ms  760L
warProfessionEngine.test.ts  9t  1039ms  323L  wardReadback.test.ts  7t  1163ms  184L  wave18Balance.test.ts  9t  1354ms  476L
wave19FollowThrough.test.ts  5t  1138ms  182L  wave20SlaveFood.test.ts  6t  1014ms  120L  wave20SlaveFoodUi.test.ts  2t  558ms  49L
wave21RationPolicy.test.ts  17t  1284ms  282L  wave21RationPolicyUi.test.ts  5t  457ms  71L  wave22Balance.test.ts  11t  1423ms  609L
wave22GraphicsUi.test.ts  2t  849ms  42L  wave24CareClarityUi.test.ts  3t  473ms  86L  wave26FinePrint.test.ts  11t  1197ms  544L
wave26FinePrintUi.test.ts  4t  532ms  230L  wave29AsylumPreview.test.ts  8t  1244ms  334L  wave34DocketLedger.test.ts  7t  1336ms  526L
wave38OutcomePreview.test.ts  10t  1466ms  697L  wave40StrainPhenotype.test.ts  9t  1552ms  309L  wave42CourtLedger.test.ts  9t  752ms  495L
wave43StrainsAndHumiliations.test.ts  14t  2345ms  450L  wave44QuickLoad.test.ts  2t  825ms  31L  wave87PolityFaucet.test.ts  6t  1436ms  109L
wave90ReducedRationCost.test.ts  2t  1155ms  100L  world3dOfficesUi.test.ts  3t  583ms  135L  world3dSimulation.test.ts  17t  2258ms  606L
worldArchitect.test.ts  9t  939ms  393L  worldAudio.test.ts  2t  523ms  34L  worldFirstOnboarding.test.ts  4t  1570ms  124L
worldRites.test.ts  28t  1343ms  1693L  worldRitesMachine.test.ts  9t  409ms  331L  worldTexturePass.test.ts  4t  378ms  130L
worldTextures.test.ts  3t  550ms  138L
```

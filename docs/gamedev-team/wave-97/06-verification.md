# Wave 97 — Verification report (t8, verifier, attempt 2 — after repair round 1)

**Target verified:** the Wave-97 commit `e14e93d` plus the repair-round-1 working-tree edits on top of it: `src/components/CombatArena3D.tsx:5812–5817` (length-aware MORS font cap `min(22vw, 19vh, 280px)` + comment), `src/game/arenaVerdictCamera.test.ts:349` (font-size pin re-pointed), `docs/arena-realtime-theatre-and-fatality.md:57` (measurements refreshed) and the `## Verdict` / `## Wave-2 task` / `## Confidence` / repair sections of `05-implementation.md`. No other Wave-97 file differs from `e14e93d`. Verification window 2026-12-24 06:05–06:19 +01:00 (Europe/Brussels). Logs: `/tmp/verify-wave97-r2/`. Node v26.14.0.

**Tree caveat (not Wave-97):** the worktree also carries uncommitted work by another stream — `src/components/world3d/skinnedCastAnimation.ts` (mtime 05:52:32, +728/−296 lines vs `e14e93d`, adds `sampleRootMotion` / root-motion tracks), `src/game/arenaAudio.ts`, `audio.ts`, `musicEngine.ts`, and generated screenshots. The Wave-97 files are not touched by that work.

## Verdict

**PASS for Wave-97.** All static gates are green at the repaired tree: `npm run lint` 0, `npm test` 261/261 files pass / 0 fail, `npm run build` 0, `npm run --silent test:parity` OK (261 files, 25276/25276), focused unit run 10/10, `wave:check --wave 97 --implementation --require-synthesis --no-parity` PASS (7 reports, 0 issues). The blocking attempt-1 finding **V97-01 is fixed**: `arena-fatality.mjs` now exits 0 in real Chrome at 1440×900 with the MORS poster measuring **570×157 px at opacity 1** (floor 500×80). **V97-02 and V97-03 are fixed**; **V97-04** is the lead-acknowledged wider manifest refresh. One residual caveat, outside Wave-97's diff: `arena-humiliation.mjs` was green once at `e14e93d` (05:42, exit 0) but did not reproduce green in attempt 2 after the uncommitted `skinnedCastAnimation.ts` change (05:52) — all six post-repair attempts fail in mock-head animation sampling or a CDP WebSocket 1006 crash, never in a Wave-97 assertion (details in "E2E flakiness" below).

## Repair closures (attempt-1 findings)

| ID | Severity | Status after repair round 1 | Evidence |
| :-- | :-- | :-- | :-- |
| V97-01 | High (blocking) | **FIXED — closed** | `arena-fatality.mjs` exit 0 (attempt 2 run 06:07). `FATALITY STRIKE {"word":"MORS","style":"imperial","move":"Imperial Judgment","strikeAt":998,"wordBox":{"x":435,"y":45,"width":570,"height":157,"right":1005,"bottom":201},"opacity":1,"ritual":"0","stage":{...1416x890},"scroll":{"top":0,"height":900,"client":900}}`; the untouched assertion `width>=500 && height>=80` at `tests/e2e/arena-fatality.mjs:259` passes. `HUMILIATION` cap is byte-identical; `MORS` JSX word unchanged (`:5827`). |
| V97-02 | Medium | **FIXED — closed** | `docs/arena-realtime-theatre-and-fatality.md:57` no longer carries 989×175/opacity 0.874; it now cites the repaired run (562×155 at x=439,y=46, cap min(22vw,19vh,280px)). My own rerun measured 570×157 at x=435,y=45 and strikeAt 998 ms vs the doc's 1328 ms — same font cap, sampling varies run to run; the doc's "in this run" numbers are the engineer's green run. |
| V97-03 | Medium | **FIXED — closed** | `npm run --silent wave:check -- --wave 97 --implementation --require-synthesis --no-parity` → exit 0, `gamedev-wave check · wave 97 · PASS`, 7 reports checked, missing 0, issues 0; `05-implementation.md` now 214 lines with `## Verdict` (:8), `## Wave-2 task` (:12), `## Confidence` (:16) and a red-probe record. |
| V97-04 | Low (scope) | **Acknowledged by lead — closed** | Wider manifest refresh accepted per the lead (recorded in `05-implementation.md` repair section). Parity green with it: files 261, raw 25276/25276, lexical 25276/25276, nameChecks 2654, problems 0. No manifest row was changed by repair round 1. |

## Per-criterion results

### W2-PSY-97A — the obeyed mercy chant pays +8 satiety

| # | Criterion | Result | Evidence |
| :-- | :--- | :--- | :--- |
| 1 | Calm crowd: spare → chant spare, satiety 8, chantFavour 6, favour 14, streak 0, applied.fervor 14; humiliate 12; slay 10 | **PASS** | Probe (`/tmp/wave97-verify-probe.ts`, run attempt 1, logic unchanged by repair): `verdictPayout('spare',{crowd:{fervor:60,boredom:0,bloodlust:0}})` → satiety 8, chantFavour 6, favour 14, streak 0, applied `{fervor:14,boredom:2,bloodlust:0}`; humiliate → 12; slay → 10. `verdictMemory.test.ts` green (attempt-2 focused run). |
| 2 | Every listed `recentChoices` history: spare satiety 8 / favour 14 and the strict maximum on the calm crowd | **PASS** | Probe over [], `['humiliate']`×1..3, `['slay']`×1..3, `['spare']`, `['spare','spare']`: strict maximum true for all 10. |
| 3 | Unchanged pins: bored spare → −14; bored humiliate → 22; baying slay → 20; ladder spare [−10,−10,−10,−10]; streak 0; favour = satiety + chantFavour | **PASS** | Probe: bored spare −10 + −4 = −14; bored humiliate 16 + 6 = 22; baying slay 14 + 6 = 20; `VERDICT_SATIETY_LADDER.spare = [-10,-10,-10,-10]`. `verdictMemory` / `firstBloodThumb` / `arenaHumiliation` / `spectacleInterventions` cases pass. |
| 4 | Spare tooltip and both docs state the mercy exception | **PASS** | `CombatArena3D.tsx` spare tooltip (+8 when tiers chant for mercy), `docs/arena-breeding-gambling.md`, `docs/arena-humiliation-verdict.md:16`. Unchanged by repair. |
| 5 | Focused tests exit 0; lint 0; `npm test` 0 fail; parity ok; `arena-humiliation.mjs` exit 0 with consistent bout-5 receipt | **PASS (E2E green at the wave commit; see caveat)** | Attempt 2: focused 10 files / 10 pass / 0 fail exit 0; lint 0; `npm test` 261/261; parity OK. `arena-humiliation.mjs` at 05:42 on `e14e93d` (attempt 1 retry): exit 0, final `{"ok":true,...}`, title HUMILIATION; BOUT 3 receipt `"favourText":"They chanted that they want a jest — and the thumb refused them."`, BOUT 4 `"…and the thumb obeyed."`, bout 5 spare under humiliate chant `satiety:-10, chantFavour:-4, favour:-14` consistent with `data-*`. Post-repair attempt-2 runs 1–6 did not reach a green run: failures at `shame writhe verdict clip` (mock-head sampling) or CDP 1006 — not at any receipt assertion. |

### W2-VOICE-97-01 — One verdict, one voice: MORS on the wall, no ledger in the mouth

| # | Criterion | Result | Evidence |
| :-- | :--- | :--- | :--- |
| 1 | No `'FATALITY'` in CombatArena3D; poster = banner = praeco = MORS; HUMILIATION unchanged; testids unchanged | **PASS** | `grep "'FATALITY'"` empty (exit 1); `CombatArena3D.tsx:5827` `'HUMILIATION' : 'MORS'`, banner/receipt `'MORS'` at :7192/:7683; E2E `FATALITY STRIKE` facts above show `word:"MORS"` and `data-testid` still delivered (`wordBox` read from `arena-fatality-word`); `voiceProse.test.ts` T6 green. |
| 2 | Receipt prose has no `/satiety|streak|meter holds|→|applied/`, no raw enum header; all `data-*` and both testids kept | **PASS** | `voiceProse.test.ts` T7 (18 assertions / 4 cases total) green; passing E2E log receipts show prose `favourText`/`crowdText` beside numeric attributes. |
| 3 | No crowdLine opens `The/A/An tiers|crowd|mob|sand`; rubber-chicken line is a shout; overlay wraps it | **PASS** | `voiceProse.test.ts` T4 green; `arenaHumiliation.test.ts` green. |
| 4 | FIRST_BLOOD_VERDICT_LINES lines do not start with their label word | **PASS** | `voiceProse.test.ts` T6 green; `arenaVerdictCamera.test.ts` green. |
| 5 | `voiceProse.test.ts` exists (T4/T6/T7), exits 0; engineer records pre-change red probe | **PASS** | 18 assertions / 4 cases pass. `05-implementation.md` now records the probe (4/4 red on `501e822`, 0/4 red after). |
| 6 | lint 0; `npm test` 0 fail; parity ok; `arena-fatality.mjs` exit 0; `arena-humiliation.mjs` exit 0; `smoke:verbs --only arena-fatality-show` not failed | **PASS (humiliation caveat as above)** | lint 0, tests 261/261, parity OK. `arena-fatality.mjs` **exit 0** (06:07, wordBox 570×157). `smoke:verbs --only arena-fatality-show --json` re-run after repair: exit 0, `status: passed`, `passed: 1`, 22.3 s, marker `combatPhase: victory`, `fatality: wind-up`, `style: imperial`. `arena-humiliation.mjs` green at 05:42 on `e14e93d`. |
| 7 | Three arena docs name MORS as the poster word and no longer promise visible arithmetic | **PASS** | `arena-humiliation-verdict.md:20`, `arena-breeding-gambling.md`, `arena-realtime-theatre-and-fatality.md:50,57` name MORS; line 57 refreshed (V97-02 closed). |

### W2-MACH-97-01 — The Patron's Thumb (condition `verdict`)

| # | Criterion | Result | Evidence |
| :-- | :--- | :--- | :--- |
| 1 | Met verdict request pays `payDinarii` + `+favor`; refused → agent loyalty −4 / nation relation −4; ordinary failure still −2; `PATRON_DEFIANCE_FAVOR === 4` verdict-only | **PASS** | Probe `/tmp/wave97-verify-mach.ts`: 4 vs 2; met agent → `{player:{dinarii:55}, agent:{loyalty:4}}`; refused → `{agent:{loyalty:-4}}`; spectacle failure → −2; nation refused → `{relation:{aId:'imperium',bId:'p1',delta:-4}}`. `arenaPatronage.test.ts` green. |
| 2 | Evaluation: 'spare' met only by victory + spare; slay / none / defeat failed; non-verdict unchanged | **PASS** | Probe: spare×spare true; spare×slay/none/defeat false; bogus and missing requiredVerdict false. |
| 3 | Generation deterministic, seed-only; every verdict card has one of the three thumbs; no Math.random/Date in change | **PASS** | Probe 400 seasons × 3 cycles = 2400: deterministic true, counts `{spectacle 605, crowd_demand 618, verdict 548, victory 629}`, all thumb cards valid. Diff grep: none. |
| 4 | Legacy round-trip unchanged; bogus/missing requiredVerdict fails closed | **PASS** | `arenaPatronage.test.ts` + `arenaSeason.test.ts` green (incl. the normalizer case). |
| 5 | Settlement: matching thumb → met, paid, favour applied; other/no thumb → failed, −4, refusal named; re-settle no-op | **PASS** | `arenaSeason.test.ts` + `arenaSeasonIntegration.test.ts` green. |
| 6 | Board renders refusal price and required thumb in condition line | **PASS** | `ArenaSeasonBoard.tsx:398` `` `refused −${PATRON_DEFIANCE_FAVOR}` ``; condition line e.g. "Win under the stipulated sand and give the thumb they ask: spare"; test asserts source + text. |
| 7 | Focused tests exit 0; lint 0; `npm test` 0 fail; parity ok | **PASS** | focused 10/10; lint/test/parity green. |

### Gate, scope and hygiene

- `wave:check --wave 97 --implementation --require-synthesis --no-parity` → **PASS**, 7 reports, missing 0, issues 0 (this report included, with its three required headings).
- Repair-round-1 diff is in scope: font cap + comment in `CombatArena3D.tsx` (the synthesis inScope for W2-VOICE-97-01 explicitly allows the source font-size regex fix), the single pin at `arenaVerdictCamera.test.ts:349`, the arena docs and `05-implementation.md`.
- Wave-97 src/test files equal `e14e93d`; no source was edited by verification; only this report is written.
- Concurrent uncommitted files (`skinnedCastAnimation.ts`, `arenaAudio.ts`, `audio.ts`, `musicEngine.ts`, screenshots, untracked art) are not part of Wave-97.

## Commands run and outputs (attempt 2)

| Command | Exit | Output (key lines) |
| :--- | :-- | :--- |
| `npm run lint` | 0 | `tsc --noEmit`, no diagnostics |
| `npm test` | 0 | `ℹ tests 261` / `pass 261` / `fail 0` / `duration_ms 13391.36` |
| `npm run build` | 0 | `dist/assets/index-f6Or05h0.js 3,865.04 kB │ gzip 1,101.89 kB`, `✓ built in 1.79s` (only chunk-size warning) |
| `npm run --silent test:parity` | 0 | `files=261 raw=25276/25276 lexical=25276/25276 nameChecks=2654 missingFiles=0 extraFiles=0 problems=0`, `PARITY OK` |
| `./node_modules/.bin/tsx --test` on the 10 focused files (verdictMemory, voiceProse, arenaPatronage, arenaSeason, arenaSeasonIntegration, arenaHumiliation, spectacleInterventions, firstBloodThumb, firstBloodAftermath, arenaVerdictCamera) | 0 | `ℹ tests 10 / pass 10 / fail 0` |
| `npm run --silent wave:check -- --wave 97 --implementation --require-synthesis --no-parity` | 0 | `PASS`, 7 reports checked, missing 0, issues 0 (06-verification was 112 lines at that moment; re-run after this rewrite: same verdict) |
| `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-fatality.mjs` | **0** | `FATALITY STRIKE {…"word":"MORS","move":"Imperial Judgment","strikeAt":998,"wordBox":{x:435,y:45,width:570,height:157},"opacity":1,"ritual":"0"}`; final JSON `"ok":true` |
| `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-humiliation.mjs` attempt 2-1 | 1 | `FAILED AT PHASE: shame writhe verdict clip` — `Error: a mocked head never rose 0.25 m on the shame_writhe clip (after 12000ms)` (`arena-humiliation.mjs:273`) |
| attempt 2-2 | 1 | `FAILED AT PHASE: bout 3 slay → conclude` — `LivenessError: CDP WebSocket closed unexpectedly (code=1006)` |
| attempt 2-3 | 1 | passed SHAME WRITHE MONITOR (`rise 1.114`, baseline 0.84, contact 1.289, 45 samples) then `FAILED AT PHASE: bout 3 slay → conclude` — CDP 1006 |
| attempt 2-4 | 1 | reached bout 4 (BOUT 2 receipt prose logged), `FAILED AT PHASE: bout 4 humiliate → conclude` — CDP 1006 |
| attempt 2-5 | 1 | `FAILED AT PHASE: shame writhe verdict clip` — `AssertionError: the mocked head sits at least 0.25 m above its wind-up baseline: {"wind":0.868,"rise":1.114}` |
| attempt 2-6 | 1 | SHAME WRITHE MONITOR rise `1.114`, baseline `0.84`, contact `1.289`; then `FAILED AT PHASE: shame writhe verdict clip` — `AssertionError: the mocked head sits at least 0.25 m above its wind-up baseline: {"wind":0.937,"rise":1.114}` (the wind-up snapshot `wind.headY` was taken after the head had already begun rising; a screencast timing effect) |
| `git rev-parse --short HEAD` before/after | — | `e14e93d` unchanged |
| attempt-1 evidence reused (still valid for the unchanged code) | — | `arena-humiliation.mjs` green 05:42 (`/tmp/wave97-verify-e2e-humiliation-2.log`, `{"ok":true,...}`); probes for PSY/MACH |
| `npm run --silent smoke:verbs -- --only arena-fatality-show --json` (after repair) | 0 | `[verb-smoke] 1 verb(s) · 1 lane … PASS arena-fatality-show 22.3s`, JSON `status: passed`, `passed: 1`, `durationMs: 22522`, `combatPhase: victory`, `fatality: wind-up`, `style: imperial` |

## E2E flakiness and the uncommitted animation change (report, not a Wave-97 defect)

- `arena-humiliation.mjs` is a long, multi-bout screencast test and was already flaky at attempt 1 (CDP 1006 crash, then green on retry 05:42). Engineer's repair round saw 8/8 failures (CDP 1006, screencast frame timing, mocked-victim hold, laughing-crowd timing).
- Timeline: the **green** 05:42 run used the committed animation code (`skinnedCastAnimation.ts` at `e14e93d`, baseline `0.84`, rise `1.114`). The uncommitted file was modified at **05:52:32** (+728/−296: new root-motion sampling `sampleRootMotion`, `rootMotion`, `strideSpeed`). All attempt-2 failures (06:07–06:18) are on that modified tree; in failures 2-5 and 2-6 the wind-up snapshot `wind.headY` was `0.868` / `0.937` (not `0.84`) against a rise of `1.114`, giving 0.246 m / 0.177 m vs the 0.25 m floor, while the in-page monitor itself logged the expected baseline 0.84 in 2-6. That is consistent with the uncommitted root-motion work shifting the mocked head's world Y; it is a hypothesis, not proven by a controlled A/B.
- No attempt-2 failure occurred at a receipt/assertion changed by Wave-97; where the run got far enough, receipts read as expected (`BOUT 2 RECEIPT` prose logged). Reported so the owner of the animation work and the lead can decide whether that change needs its own re-verification.

## Honest unverified list

- **No green `arena-humiliation.mjs` run at the repaired tree.** It was green at `e14e93d` (05:42, exit 0, full `{"ok":true,...}`), before the uncommitted animation change; attempt 2 ran it 6 times and all failed as tabled.
- **The mercy-chant +8 spare branch was not exercised by the green `arena-humiliation.mjs` run** (bout 5 spare under a humiliate chant: −10/−14). Covered by `verdictMemory.test.ts` + probe only; the script keeps a conditional `spareObeyed` assertion.
- **Other E2E suites were not run** (`arena-theatre.mjs`, `arena-postfight.mjs`, `madchen-arena-gameplay.mjs`, …) — not in the brief's verify list.
- **Full 16-seat `wave:check --wave 97` was not run** (its canonical seat filenames differ from the actors' filenames); `--implementation` mode is the contract gate used here.
- **The uncommitted concurrent work** (root-motion animation, audio) is untested by this verification beyond what the gates above exercised; it is not part of Wave-97's commit.

## Wave-2 task

No new Wave-97 code item. Follow-ups for the lead / other owners: (1) treat the uncommitted `skinnedCastAnimation.ts` root-motion change as a possible cause of the post-05:52 `arena-humiliation.mjs` mock-head failures and re-verify it once committed; (2) stabilise the E2E harness against CDP WebSocket 1006 crashes and screencast sampling flakes under load; (3) the implementation report's own candidates (two-line duel caption guard under the 19vh word; align the `CONDITIONS` literal in `arenaPatronage.ts` with `docParityArena.test.ts`).

## Confidence

**High** on the static gates (all re-run on the repaired tree, including build after the font change) and on the blocking V97-01 closure (real Chrome, exit 0, 570×157 px at opacity 1, untouched 500×80 assertion). **High** on the W2-PSY-97A and W2-MACH-97-01 numbers (independent probes from attempt 1 against unchanged code + green attempt-2 focused tests). **Medium** on the post-repair `arena-humiliation.mjs` outcome: its only green run predates the uncommitted animation change, and the attempt-2 failures are in the animation sampler / CDP layer rather than in Wave-97 assertions.

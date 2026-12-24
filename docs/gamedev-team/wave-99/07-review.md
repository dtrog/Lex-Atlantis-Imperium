# Wave 99 — Review

**Reviewer:** w99-reviewer (outside reviewer, game-dev-lead hat) · **Shared tasks:** task-75 (Round 1), task-76 (Round 2) · **Tree:** HEAD `e14e93d`, 84 tracked files modified (3,448 insertions / 583 deletions) plus 61 untracked entries, no commit · **Round 1 window:** 2026-12-24 07:49–07:57 CET; **Round 2 window:** 07:58–08:00 CET (Europe/Brussels).

## Verdict

**PASS (Round 2 — final).**

Round 1 returned NEEDS REVISION on one blocking finding, R-01: the peer audio edit at `src/components/CombatArena3D.tsx:3503` (`arenaAudio.playArenaVisualEvent(ev, { includeMove: true })`) had left the source pin at `src/game/arenaPlayability.test.ts:423` stale, and `npm test` failed 260/261 three times (07:50, 07:52, 07:57). All nine Wave-99 items themselves were present, in scope, and otherwise green.

The lead repaired R-01, R-02, and R-03 at 07:55–07:56. I re-verified the repaired tree at 07:58–08:00: `npm run lint` exit 0; **`npm test` exit 0 — tests 261, pass 261, fail 0** (16,293 ms); `npm run test:parity` → `PARITY OK files=261 raw=25630/25630 lexical=25630/25630 nameChecks=2686 missingFiles=0 extraFiles=0 problems=0`; `node scripts/gamedev-wave.mjs --wave 99 --implementation --require-synthesis` → `PASS`, 7 reports checked, 0 missing, 0 issues, parity PASS. The pin at `arenaPlayability.test.ts:423` now asserts the options-bearing call, matching the source (source mtime 07:48:23, pin 07:55:36). R-02's five E2E scripts are guarded or deliberately rewritten and all pass `node --check` (static review only, not executed). R-03's README and synthesis now quote 25630/2686 and the 25276 baseline. R-04, R-06, and R-07 are accepted as non-blocking closeout items; R-05 remains the recorded browser-evidence limitation. **No blocking findings remain.**

## Findings

### R-01 — Blocking · severity High — `npm test` is red on the reviewed tree (source pin vs peer audio edit)

- **File:line:** `src/game/arenaPlayability.test.ts:423` (suite at `:1115-1129`); `src/components/CombatArena3D.tsx:3503`; `src/game/arenaAudio.ts:1991`.
- **Problem:** the only failing suite is `arenaPlayability.test.ts`, case "Wave 7 — 3D detail: hazards, player nameplates, action-camera default, audio wiring"; `assert.ok(arena.includes('arenaAudio.playArenaVisualEvent(ev)'))` is false because the current call passes a second argument. The new call is valid (`playArenaVisualEvent(event: unknown, opts?: ArenaVisualEventOptions)`) and `arenaAudio.test.ts` passes 28 cases. The file mtime is 07:48:23; `arenaPlayability.test.ts` is 04:14 and the verifier's 261/261 ran at 07:47. The edit belongs to the concurrent peer stream, not to any of the nine lane reports, but it is on the tree this wave would ship.
- **Required fix:** update the source pin at `arenaPlayability.test.ts:423` to the options-bearing call (or a tolerant regex, e.g. `/arenaAudio\.playArenaVisualEvent\(ev[),]/`), or have the peer stream land the matching test update; then re-run `npm test` on the final tree and record 261/261. No product logic change is required for this finding.
- **Round 2 status: CLOSED.** The pin at `src/game/arenaPlayability.test.ts:423` now reads `assert.ok(arena.includes('arenaAudio.playArenaVisualEvent(ev, { includeMove: true })'));` (mtime 07:55:36, one-line diff) and matches `CombatArena3D.tsx:3503`. My independent re-run at 07:58:41 gave exit 0, tests 261 / pass 261 / fail 0; `npm run lint` stayed exit 0.

### R-02 — Non-blocking · severity Medium — four E2E scripts still click the verdict chip unconditionally

- **File:line:** `tests/e2e/arena-animation-truth.mjs:564`, `tests/e2e/arena-postfight.mjs:83`, `tests/e2e/tier3-combinations.e2e.mjs:742`, `tests/e2e/verb-smoke-manifest.mjs:379`; product: `src/components/CombatArena3D.tsx:5555-5562` (auto-open) and `:6094-6096` (chip toggle with `aria-pressed`).
- **Problem:** the chip is now a toggle and the sheet auto-opens at terminal; a blind click closes the already-open sheet, so the following waits for `data-arena-overlay === 'verdict'` (`arena-animation-truth.mjs:565`, `arena-postfight.mjs:84`, `verb-smoke-manifest.mjs:380`) or the `combat-conclude` click (`tier3-combinations.e2e.mjs:744`) will fail. This is the lead's known residual, is not run by the wave gate, and was not exercised by the verifier.
- **Required fix:** guard each click on the overlay state the way `tests/e2e/arena-fatality.mjs:163` already does (`if data-arena-overlay !== 'verdict'`), or drop the click now that auto-open exists; run each script against a fresh build and record exit 0.
- **Round 2 status: CLOSED on static review.** `arena-animation-truth.mjs:566-570` and `verb-smoke-manifest.mjs:380-384` read `data-arena-overlay === 'verdict'` and click the chip only when false; `tier3-combinations.e2e.mjs:743-746` checks `!== 'verdict'` before clicking and still clicks `combat-conclude` unconditionally; `madchen-arena-gameplay.mjs:47` uses the same overlay guard and `:121` gates on `aria-pressed !== 'true'`; `arena-postfight.mjs` was rewritten (`:60-63` wait for auto-open, `:76` expects the "Close Verdict" chip label, `:88-106` close → `none` → chip reopen → `verdict` → close again). `arena-fatality.mjs:163` stays guarded; `arena-verdict-auto.mjs` and `madchen-blood-rites.mjs:41` already key off open state. A grep of all `tests/e2e/*.mjs` chip uses now finds no blind click outside those intentional close/reopen steps. `node --check` exits 0 on all seven scripts listed above. Not executed (R-05, Unverified).

### R-03 — Non-blocking · severity Low — stale parity numbers in the README and synthesis

- **File:line:** `docs/gamedev-team/README.md:70`; `docs/gamedev-team/wave-99/00-synthesis.md:31`; `scripts/test-parity-manifest.json:3-9`.
- **Problem:** README still advertises the one-liner `files=261 raw=25280/25280 … nameChecks=2654`, and the synthesis calls the pre-refresh manifest baseline 25280. HEAD's manifest was `assertCallsRaw/Lexical 25276` (the diff adds 354), and the refreshed manifest now prints `raw=25630/25630 lexical=25630/25630 nameChecks=2686` (`npm run test:parity`, exit 0). The refreshed manifest itself is consistent: files=261, registeredCases 2635 unchanged, logicalCases 2686, 13 per-file rows matching the added CASES (actaDiurna 17→19, financeEngine 15→20, gamedevWaveGate 12→18, verdictClips 9→10, etc.).
- **Required fix (lead closeout):** update the README one-liner to 25630/2686 and correct the synthesis baseline to 25276 (or state "pre-refresh manifest 25276, README legacy text 25280").
- **Round 2 status: CLOSED.** `docs/gamedev-team/README.md:70` now prints `files=261 raw=25630/25630 lexical=25630/25630 nameChecks=2686`; `docs/gamedev-team/wave-99/00-synthesis.md:31` now says baseline `25276 → 25630` and calls the earlier `25280/2654` one-liner stale.

### R-04 — Non-blocking · severity Low — upkeep "charge" vs "net balance" wording

- **File:line:** `src/game/financeEngine.ts:108-135`, `src/game/strategyEngine.ts:4769`, `src/components/PolityView.tsx:1941`, `docs/gameplay-complete-guide.md:83`.
- **Problem:** item 8's acceptance line "lowers `dinarii` by ≥ personalUpkeep" is not literally true of the net balance on the idle seed: gross inflow is 368 DA per cycle against the 300 DA charge, so the ledger is +68 net (c2 528; c41 8,126; c61 11,388; minimum 460). The charge itself is exactly 300, applied once at the tail of `advanceGlobalCycle`, floored at 0, and touches no debt, treasury, AMS, Dominance, or `polityTick`. Code, tests, and the guide sentence all describe the net correctly.
- **Required fix:** none in code; keep "charge" and "net change" separate in the closeout wording.
- **Round 2 status: accepted for closeout (no code change).** The lead's Round-2 message confirms the closeout will record charge-vs-net; the closeout document was not yet written when I checked.

### R-05 — Non-blocking · severity Low — browser evidence gaps for items 4 and 9

- **File:line:** `tests/e2e/arena-fatality.mjs:251,265`, `tests/e2e/arena-humiliation.mjs:341`, `tests/e2e/arena-verdict-auto.mjs:97-108`.
- **Problem:** the verifier's recorded runs are `acta-diurna.mjs` 2/2, `arena-verdict-auto.mjs --only=house` 2/2, `--only=patron` 2/3 when split, unmodified `arena-fatality.mjs` 0/3 and `arena-humiliation.mjs` 0/3 (Chrome CDP 1006, strike timeout, rise assertion). A full green run of the two unmodified scripts has never been observed for this wave. Defeat and trial auto-open and the trial-only slay wording are covered by source/unit checks, not by a browser run.
- **Required fix:** one quiet-host full run each of `arena-fatality.mjs` and `arena-humiliation.mjs` with exit 0 (after `npm run build`), or an explicit closeout acceptance of the CDP limitation; report the result either way.
- **Round 2 status: open, non-blocking residual.** The lead did not run the E2E scripts after the repairs and neither did I; the CDP limitation and the verifier's counts stand unchanged. The lead's closeout is expected to record this; it does not block PASS because the unit, lint, parity, and gate evidence for the nine items is green.

### R-06 — Non-blocking · severity Low — residual art: two pre-fix stills and one ring

- **File:line:** `docs/screenshots/arena-fatality-windup-live.png`, `docs/screenshots/arena-fatality-strike-settled-live.png`, `docs/screenshots/arena-lastbreath-rise-live.png`.
- **Problem:** the wind-up and strike-settled stills were not regenerated after the cape fix; the rise still was. Lane E reports (honestly, PARTIAL) a small gold ring under the red shaft near x≈1089, y≈567. The unit gate is green: `verdictClips.test.ts` 10/10, including cape world tilt ≤ 30° for both clips.
- **Required fix:** re-capture the two stills from the final build and log the ring as an art-refiner follow-up.
- **Round 2 status: accepted for closeout.** The lead's Round-2 message says the closeout will record the two pre-fix stills and the ring; the screenshots were not re-captured before this review.

### R-07 — Non-blocking · severity Low (observation) — auto-opened sheet has no focus management

- **File:line:** `src/components/CombatArena3D.tsx:5555-5562` (auto-open), `:5440-5442` (`role="dialog"`, `aria-modal="false"`, `aria-label`), `:5337-5348` (Escape closes the overlay only while `battleFullscreen`).
- **Problem:** the sheet is inserted into the DOM without moving focus into it, with no focus trap; keyboard users get no announcement of the auto-open. The prompt is correctly gated, but this is a live accessibility regression introduced by the auto-open design. Lane B itself proposes the fix below.
- **Required fix:** take the Wave-2 task under its proposed ID `W2-A11Y-99-01`; not required to pass W2-ONB-99-01.
- **Round 2 status: acknowledged, carried to Wave 2.** The lead's Round-2 message confirms the closeout will record R-07 and the `W2-A11Y-99-01` carry-over; the product code was not changed for it.

## Evidence inspected

- `docs/gamedev-team/wave-98/00-synthesis.md` (173 lines): the nine accepted briefs with inScope and acceptance. `docs/gamedev-team/wave-99/00-synthesis.md` (49), lane reports `01`–`05` (98/85/64/156/82 lines), `06-verification.md` (166). All carry the frozen headings, a `file:line` anchor, Unverified, a read-only footer, and a Wave-2 task over 80 chars; no uppercase marker word or unfilled phrase appears in 01–06 (the gate's own checks agree for the wave-98 corpus).
- **`npm run lint`** → Round 1: exit 0 (`tsc --noEmit`, no output). Round 2 (07:58:41): exit 0 again after the repairs.
- **`npm test`** → exit 1 three times, 07:50, 07:52, and 07:57: `tests 261 / pass 260 / fail 1`; only suite `arenaPlayability.test.ts` ("1 of 25 case(s) failed … Wave 7 — 3D detail"). Standalone re-run of that file: same single assertion at `:423`. Focused 19-suite command: 409 cases, 408 pass — actaDiurna 19, arenaPatronage 18, arenaPlayability 25 (1 fail), asceticEngine 18, financeEngine 20, gamedevWaveGate 18, lifeSimEngine 43, livingWorldModel 17, operativeEngine 20, propagandaEngine 24, rivalSchemes 7, saveSystem 43, spectacleInterventions 41, strategyEngine 31, verdictClips 10, verdictMemory 12, viceEngine 31, voiceProse 6, wave87PolityFaucet 6. **Round 2 (07:58:41–07:59:00, after the 07:55:36 pin update): exit 0 — `tests 261 / pass 261 / fail 0 / skipped 0 / duration_ms 16293.3`.**
- **`npm run test:parity`** → exit 0, `PARITY OK files=261 raw=25630/25630 lexical=25630/25630 nameChecks=2686 missingFiles=0 extraFiles=0 problems=0`. Manifest diff: +101/−69 lines, baseline `assertCallsRaw 25276 → 25630`, `logicalCases 2654 → 2686`, `registeredCases 2635` unchanged; per-file case rows match the added CASES. Round 2: identical output, exit 0.
- **Gates:** Round 1 — `node scripts/gamedev-wave.mjs --wave 99 --implementation --require-synthesis` → `PASS`, reports 6 checked / 0 missing / 0 issues, parity PASS; wave 98 `--require-synthesis` 16/0/0; wave 97 `--implementation --require-synthesis` 9/0/0; wave 91 `--require-synthesis` 16/0/0; wave 87 19/0/0. Round 2 (07:59) — wave 99 again `PASS`: 7 reports checked (`01`–`07`), 0 missing, 0 issues, parity PASS (exit 0).
- **Per-item acceptance check** (source anchors read, focused suites run, gate PASS; browser/E2E column is the verifier's recording, R-05):

  | # | Brief | Verdict | Basis I reproduced |
  |---|---|---|---|
  | 1 | W2-CRIME-ECON-98A | pass | `lifeSimEngine.ts:546-583,737`; `lifeSimEngine.test.ts` 43; `livingWorldModel.test.ts` 17; `wave87PolityFaucet.test.ts` 6 |
  | 2 | W2-ZERSETZUNG-98-01 | pass | `propagandaEngine.ts:408-425,569`; `saveSystem.ts:601`; `propagandaEngine.test.ts` 24; `operativeEngine.test.ts` 20 |
  | 3 | W2-LORE-98-01 | pass | `actaDiurna.ts:262-283,477,534-541`; `actaDiurna.test.ts` 19; `voiceProse.test.ts` 6 |
  | 4 | W2-ONB-99-01 | pass on code/unit | `CombatArena3D.tsx:5555-5562,5195-5205,6108-6109,7898-7899`; `arenaPlayability.test.ts` 25 (its one Round-1 failure was the Wave 7 audio-wiring pin, closed in Round 2); `arena-verdict-auto.mjs` house 2/2 (verifier); `arena-postfight.mjs` now expects auto-open (static) |
  | 5 | W2-PSY-98A | pass | `verdictMemory.ts:41-46,120-133`; `arenaPatronage.ts:428-447`; `verdictMemory.test.ts` 12; `arenaPatronage.test.ts` 18 |
  | 6 | W2-CHEM-EMPTY-CUP-98 | pass | `asceticEngine.ts:219-262,258,315`; `viceEngine.ts:504`; `spectacleInterventions.ts:346`; `asceticEngine.test.ts` 18; `spectacleInterventions.test.ts` 41 |
  | 7 | W2-HARNESS-REPORT-CONTRACT-01 | pass | `scripts/gamedev-wave.mjs:95-114,193-216,230-237`; `gamedevWaveGate.test.ts` 18 |
  | 8 | W2-ECON-98-01 | pass | `financeEngine.ts:108-135`; `strategyEngine.ts:4769`; `financeEngine.test.ts` 20; `strategyEngine.test.ts` 31 |
  | 9 | W2-LASTBREATH-CAPE-01 | pass on unit/artifacts | `verdictClips.test.ts` 10/10; five GLB + manifest rows; Blender not re-run; two stills stale (R-06) |

- **Round 1 → Round 2 closure check:**
  - **R-01 closed** — pin updated at 07:55:36 (`arenaPlayability.test.ts:423`), source unchanged at 07:48:23; my `npm test` 261/261 at 07:58:41–07:59:00, lint 0.
  - **R-02 closed on static review** — guards/rewrites in the five scripts, `node --check` exit 0 on them plus `arena-fatality.mjs` and `arena-verdict-auto.mjs`; no blind chip click remains in `tests/e2e/*.mjs` outside intentional close/reopen steps. E2E not executed.
  - **R-03 closed** — README one-liner 25630/2686, synthesis baseline 25276.
  - **R-04 / R-06 / R-07 accepted for the lead closeout** — wording, stills/ring, and `W2-A11Y-99-01`; no product change expected for the wave.
  - **R-05 open, non-blocking** — the browser limitation stands; the lead did not re-run E2E either.
- **Remaining closeout items for the lead (non-blocking):**
  1. Record R-04 ("300 DA charge, +68 DA net on the idle seed"), R-06 (two pre-fix stills, small ring), and R-05 (fatality/humiliation E2E not green) in the wave closeout.
  2. Carry `W2-A11Y-99-01` as the Wave-2 task; optionally fold the R-02 guarded clicks into any later E2E edit.
  3. Run one quiet-host `arena-fatality.mjs` and `arena-humiliation.mjs` sweep when the CDP flake allows, and report the result.
- **Scope:** `git diff -U0 -- src/components/PolityView.tsx` has exactly three hunks — `:6` import, `:1941` upkeep testid (lane D), `:3157` manipulate caption (lane A). `docs/gameplay-complete-guide.md` hunks at `:83` (lead wave-87 text + lane D upkeep paragraph), `:409` and `:478` (lane B). `verdictMemory.ts` and `arenaPatronage.ts` changes are pure selectors; no engine or payout rule moved for lane B. Round-1 note: `src/game/arenaPlayability.test.ts` was then unmodified and its pin was stale; in Round 2 it carries the one-line pin change at `:423` (mtime 07:55:36), matching the peer call.
- **Item anchors read on the current tree (not taken from reports):**
  - 1: `src/game/lifeSimEngine.ts:546-583` — guard `relationship.lastCoercedCycle === campaign.cycle`, `min(55, max(0, dinarii))` purse refusal, persuasion increment only in the success branch, cycle stamp written at `:737`; `src/game/livingWorld/model.ts:1176-1192` spreads the relationship; no `nextDinarii += 55` anywhere (only `nextDinarii += purse` at `:571`); caption at `PolityView.tsx:3157`.
  - 2: `src/game/propagandaEngine.ts:408-425` refuses the second `rival_faction` strike for the cycle returning the same state before the cost check; stamp `rivalStrikeCycle: campaign.cycle` at `:569`; `src/game/saveSystem.ts:601`; operative guard case at `operativeEngine.test.ts:615`.
  - 3: `src/game/actaDiurna.ts:262-283` `verdictActaFace`, `:477` face branch, `:534-541` belief sentence in the Veteran blurb; `src/game/propagandaEngine.ts:53-63` belief lines; `src/components/ImperiumWorld3DView.tsx:4354,8280,8901` `data-acta-face-lines`.
  - 4: `src/components/CombatArena3D.tsx:5555-5562` once-per-`loadEpoch:missionType:phase` auto-open for victory and defeat on every arena show; `:5195-5205` `verdictThumbDue`/`verdictGateTitle`; `:6108-6109` gold Return and `:7898-7899` `combat-conclude` disabled with the gate title; `:6094-6096` chip toggle.
  - 5: `src/game/verdictMemory.ts:41-46,120-133` `VERDICT_CHANT_LINES` (no digits) and pure `verdictChant(crowd, demand)`; `src/game/arenaPatronage.ts:428-447` `stagedPatronAsk`; `CombatArena3D.tsx:5937-5945,7258-7265` forecast in header and meter; `:5123-5126` staged ask keyed to the fought card.
  - 6: `src/game/asceticEngine.ts:219-262` `emptyCupBrokenThisCycle`/`voidEmptyCupOnDose`, `:258` broken-vow message, `:315` settle-before-stamp; callers `src/game/viceEngine.ts:504` and `src/game/spectacleInterventions.ts:346`.
  - 7: `scripts/gamedev-wave.mjs` diff — contract regex block `:95-114`, checks inside the expanded-wave branch `:193-216`, length warning `:230-237`, `gamedevWaveGate.test.ts` 18/18 (6 new rows).
  - 8: `src/game/financeEngine.ts:108-135` constant/`personalUpkeep`/`chargePersonalUpkeep`; single call `src/game/strategyEngine.ts:4769`; `PolityView.tsx:1941` `polity-household-upkeep`.
  - 9: `src/game/verdictClips.test.ts` 10/10; five GLB paths and manifest diff present in `git status`; I did not run Blender.
- **E2E scripts read, not run by me:**
  - Round 1: the four unconditional chip clicks (R-02) were read in context.
  - Round 2: the repaired chip handling was re-read in `arena-animation-truth.mjs:566-570`, `verb-smoke-manifest.mjs:380-384`, `tier3-combinations.e2e.mjs:743-746`, `madchen-arena-gameplay.mjs:47,121`, and `arena-postfight.mjs:60-106`.
  - `tests/e2e/arena-fatality.mjs:163`, `arena-verdict-auto.mjs:199,220` and `madchen-blood-rites.mjs:41` are guarded or intentional close/reopen steps.
  - `node --check` exits 0 for the five repaired scripts, `arena-fatality.mjs`, and `arena-verdict-auto.mjs` (run 07:58).
  - `acta-diurna.mjs` exists as the item-3 face/lines browser check; browser results quoted in R-05 are the verifier's recordings, not mine.
- **Review trail:** Round 1 (07:49–07:57): briefs and reports → `git diff --stat`, manifest diff, anchor reads → gates → lint → parity → `npm test` (07:50) → focused 19-suite run → `npm test` (07:52) → report drafted 07:54 → expanded, headings and forbidden-marker terms re-checked, `npm test` (07:57) still exit 1. The tree did not change under me between 07:50 and 07:57. Round 2 (07:58–08:00): read the pin, docs lines and E2E diffs → `node --check` ×7 → lint (07:58:41) → `npm test` 261/261 (07:58:41–07:59:00) → parity → gate (7 reports) → chip-guard survey across `tests/e2e/*.mjs` → report updated.
- **Tree state at review end:** `HEAD e14e93d`, no commit created. The only file I wrote is `docs/gamedev-team/wave-99/07-review.md`. Source mtimes at 07:59: pin 07:55:36, `CombatArena3D.tsx` 07:48:23, postfight 07:56:28.

## Wave-2 task

**W2-A11Y-99-01 — make the self-opening verdict sheet a real keyboard dialog.** Because `src/components/CombatArena3D.tsx:5555-5562` now opens the sheet without a click, give it a modal keyboard contract: on auto-open move focus into the sheet heading or first enabled thumb, trap Tab/Shift+Tab within the sheet, close on Escape only to the chip (returning focus there) without unlocking the thumb gate, and set `role="dialog"`, `aria-modal="true"`, and `aria-labelledby` pointing at an existing sheet heading. Files: `src/components/CombatArena3D.tsx` (sheet container around the overlay panel, auto-open effect, chip `:6094-6096`), `tests/e2e/arena-verdict-auto.mjs` (`--only=house` asserts focus, trap, Escape → chip → reopen, unchanged gate, no console errors), `docs/gameplay-complete-guide.md:409`. Acceptance: the house E2E passes, Return and `combat-conclude` stay disabled with the gate title until a thumb, `npm run lint` exit 0, `tsx --test src/game/voiceProse.test.ts` 6/6. Out of scope: no engine, payout, chant, favour or patron-selection change; optionally fold the R-02 guarded clicks into the same edit.

## Confidence

**High for a PASS on the current tree.** The nine items' code anchors, focused suites, lint, parity, and gates were checked by me in Round 1. Round 1's single blocking issue (R-01) was fixed by the lead and the complete suite, lint, parity, and the wave-99 gate were re-run by me in Round 2 at 07:58–08:00, all green. R-02 and R-03 were also closed on inspection. Confidence in the full browser story for items 4 and 9 (R-05) and in the E2E scripts having been executed after the repairs remains limited: those runs are not mine and were not repeated.

**Unverified:**

- No E2E script was run by me in either round: they rewrote tracked screenshots during the verifier's pass, and this task restricted writes to this report. The browser pass/fail numbers quoted for `arena-verdict-auto.mjs` etc. are the verifier's; the Round-2 E2E edits were verified by `node --check` and reading only.
- `npm run build` was not re-run (verifier reported exit 0); the production bundle was not inspected.
- The Blender generator and GLB re-export were not re-run; I read the manifest rows and the unit gate only.
- The verifier's bespoke probes were not duplicated; the item numbers I quote are asserted in the unit suites I ran or in the lane reports.
- Defeat auto-open, trial auto-open, and trial-only slay wording were not exercised in a browser; they rest on the effect/selectors at `CombatArena3D.tsx:5555-5562` and lane B's unit cases.
- The lead's closeout document for R-04/R-05/R-06/R-07 was not yet written when I checked; their acceptance rests on the lead's Round-2 message.
- Whether the peer's `includeMove: true` argument is desirable product behavior is out of this review's scope; it is type-correct and `arenaAudio.test.ts` passes.

## Round 2 — what changed since the 07:57 NEEDS REVISION verdict

- 07:55:36 — `src/game/arenaPlayability.test.ts:423` pin updated to the options-bearing call, matching `src/components/CombatArena3D.tsx:3503` (one-line diff); source untouched at 07:48:23.
- 07:55:53 — chip guards in `tests/e2e/arena-animation-truth.mjs`, `tests/e2e/verb-smoke-manifest.mjs`, `tests/e2e/tier3-combinations.e2e.mjs`, `tests/e2e/madchen-arena-gameplay.mjs`; 07:56:28 — `tests/e2e/arena-postfight.mjs` rewritten for auto-open, "Close Verdict" chip, close → `none` → reopen → `verdict` → close again (`git diff --stat` lines changed: animation-truth 7, verb-smoke 8, tier3 7, madchen 2, postfight 42, README 7).
- `docs/gamedev-team/README.md:70` → `files=261 raw=25630/25630 lexical=25630/25630 nameChecks=2686`; `docs/gamedev-team/wave-99/00-synthesis.md:31` → baseline `25276 → 25630`, earlier one-liner called stale.
- Reviewer re-runs at 07:58–08:00: `npm run lint` exit 0; `npm test` exit 0, tests 261 / pass 261 / fail 0 (duration 16,293 ms); `npm run test:parity` PARITY OK with the same counts; `node scripts/gamedev-wave.mjs --wave 99 --implementation --require-synthesis` PASS — 7 reports checked, 0 missing, 0 issues, parity PASS; `node --check` exit 0 on the seven scripts; grep of `tests/e2e/*.mjs` shows no remaining blind chip click.
- Verdict moved **NEEDS REVISION → PASS**. Remaining items R-04/R-05/R-06/R-07 are non-blocking and listed above for the lead closeout; `W2-A11Y-99-01` stands as the Wave-2 task.

Only files written is this report. No app/tests/git changes.

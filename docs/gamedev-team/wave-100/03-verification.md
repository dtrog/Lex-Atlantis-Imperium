# Wave 100 — Verification: "The Verdict Waits for the Keyboard"

**Author:** independent verifier (`w100-verifier`, task-79) · **Written:** 2026-12-24 (Europe/Brussels), 16:07–16:30.
**Tree:** HEAD `67a6d28cddd40d360c726e5f4d0a8b1340ef41fc`, branch `main`, 62 dirty entries (43 tracked files, +1870/−327). The lane scripts did not move during my runs: `tests/e2e/arena-fatality.mjs` sha256 `7379d93829ff…`, `tests/e2e/arena-humiliation.mjs` `3c181b57de32…`, `tests/e2e/arena-cinematic-wait.mjs` `c9d427062642…` (same prefixes lane B reports).
**Method:** read the synthesis and both lane reports; read the five changed files' diffs and the guide line; re-ran `npm run lint`, `npm test`, `node scripts/test-parity.mjs`, the Wave-100 gate and `node --check`; then ran the Chrome scripts serially, ONE Chrome at a time, `E2E_CHROME_NO_SANDBOX=1 CIVIC_E2E_BUILD=1` (fresh dist each run). I edited no app, test, manifest or git state; `/tmp` was read-only for the lane's negative probe.

## Verdict

**PASS for the two Wave-100 deliverables — no blocking defect in either lane's own change.** Lane A's keyboard dialog is implemented, unweakened, and green in both split modes (`--only=house` exit 0, `--only=patron` exit 0): focus lands on the sheet heading, Tab and Shift+Tab are trapped inside the sheet, Escape closes it and returns focus to the Verdict chip with the thumb gate still locked, reopening restores both, and the gate unlocks only after a thumb. Lane B's in-page sampler and recorded-baseline fix are in and `arena-fatality.mjs` went 2/2 green for me (streak 2; baseline 0.85 → rise 1.119/1.12 m; transitions complete), while the deferred-strike negative still exits 1 with `fatality strike never started (after 6500ms)`. Lint, parity, the gate and `node --check` are green.

**It is not a clean E2E green, and lane B's acceptance ("three consecutive greens per script") is unmet for a new reason, W100-01.** `arena-humiliation.mjs` is deterministically red on this tree, 0/2 for me, and *not* for Chrome liveness: both runs die at `tests/e2e/arena-humiliation.mjs:451` — `all three fallen arena opponents get one prop each, got [5 ids]`. The peer's in-flight `src/game/combatEngine.ts` adds two `gladiator_games` enemies (`enemy_praetorian`, `enemy_barbarian` at `:856`/`:880`), so a humiliate now dresses five fallen opponents (correct product behaviour, `src/game/spectacleInterventions.ts:1032`). The assertion is unchanged from HEAD; lane B never completed a humiliation run on the final code, so it never saw it. I record W100-01 as **blocking for the lane-B acceptance** and a peer-caused integration break, not a defect in either Wave-100 change: the fix is a roster adaptation of one test assertion, and neither lane's code should be revised.

Also not Wave-100 defects: `npm test` is 260/261 because the peer's `assetProvenance` digests are in flight, and the combined `arena-verdict-auto.mjs` mode is 0/2 for Chrome liveness (CDP 1006) with no product assertion failing.

| Deliverable | Own change | Acceptance |
| :-- | :-- | :-- |
| Lane A — W2-A11Y-99-01 | PASS: dialog semantics, focus, Tab trap, Escape→chip, gate lock, reopen, docs | split modes green 1/1 + 1/1; combined 0/2 CDP 1006 only |
| Lane B — W2-E2E-STABILITY-99 | PASS: sampler, baseline, rise still, negative proof | NOT MET: fatality 2/2 here (streak 2); humiliation 0/2 (W100-01) |

## Evidence inspected

### Documents and diffs
- `docs/gamedev-team/wave-100/00-synthesis.md` (69 lines), `01-verdict-dialog-a11y.md` (102), `02-e2e-stability.md` (86); Wave-99 `06-verification.md` for the verdict precedent.
- Diffs read in full: `src/components/CombatArena3D.tsx` (+160/−46, shared with the peer cast stream), `tests/e2e/arena-verdict-auto.mjs` (+104/−1), `tests/e2e/arena-fatality.mjs` (+256/−), `tests/e2e/arena-humiliation.mjs` (+204/−), new `tests/e2e/arena-cinematic-wait.mjs` (207 lines), `docs/gameplay-complete-guide.md:409`.
- A11Y anchors: `src/components/CombatArena3D.tsx:1531` (`VERDICT_SHEET_TITLE_ID = 'arena-verdict-sheet-title'`), dialog hunk around `:7640–7690` (role dialog, aria-modal, aria-labelledby, heading `data-verdict-sheet-heading` `:7683`, close button inside the sheet), focus-on-open and Tab-trap effects around `:5350–5410`, an Escape focus-return effect on `[arenaOverlay]`, and `arenaOverlayPanel` excluding `'verdict'`.
- No engine, payout, chant, favour, patron-selection or gate-semantics hunk in the Wave-100 part of the component diff; the remaining hunks are the peer cast stream. Guide line 409 carries exactly one appended sentence: the open verdict sheet is a modal dialog (`role="dialog"`, `aria-modal="true"`, `aria-labelledby` its heading) that takes focus on its heading at auto-open and on every reopen from the Verdict chip, traps Tab / Shift+Tab inside the sheet, and closes on Escape with focus returned to that chip, while the thumb gate stays locked until a thumb is recorded.
- Stability anchors: `arena-cinematic-wait.mjs:41` recorder, `:152` `waitCinematic`, `:187` `waitRiseFrame`; recorded-baseline reads `arena-fatality.mjs:95`, assertions `:261–262` and `arena-humiliation.mjs:358`; `strikeStage` is derived only from recorded transitions.

### Static gates I re-ran (16:08–16:09)
- `npm run lint` (`tsc --noEmit`): exit 0.
- `node --check` on the four changed `.mjs` files: all OK.
- `node scripts/test-parity.mjs`: exit 0 — `files=261 raw=25637/25637 lexical=25637/25637 nameChecks=2687 missingFiles=0 extraFiles=0 problems=0`.
- `node scripts/gamedev-wave.mjs --wave 100 --implementation --require-synthesis`: PASS, 2 reports, 0 issues, parity PASS (reports re-checked after this file landed: 3 checked, 0 issues).
- `npm test`: exit 1 — 261 tests, 260 pass, 1 fail (`assetProvenance`, W100-07).

### Chrome ledger (serial, one Chrome at a time; host 1-min load 6.4–25.2)

| Start | Command | Exit | s | Outcome |
| :-- | :--- | :-- | :-- | :--- |
| 16:09:09 | `arena-verdict-auto.mjs --only=house` | 0 | 53 | all HOUSE DIALOG asserts pass; `ok:true` |
| 16:10:05 | `arena-verdict-auto.mjs --only=patron` | 0 | 33 | ask + victory ask; `ok:true` |
| 16:10:39 | `arena-verdict-auto.mjs` (combined) | 1 | 36 | phase `patron: verdict auto-opens with the staged ask`; CDP 1006 |
| 16:11:20 | `arena-verdict-auto.mjs` (combined) | 1 | 37 | phase `patron: stage the card`; CDP 1006 in `Runtime.evaluate` |
| 16:12:06 | `arena-fatality.mjs` #1 | 0 | 39 | green: `158:wind-up 842:strike 2789:none`; rise 1.12 vs 0.85 |
| 16:12:47 | `arena-humiliation.mjs` #1 | 1 | 34 | phase `humiliation audio beat list`; `AssertionError` at `:451` |
| 16:14:35 | `arena-humiliation.mjs` #2 | 1 | 32 | same `AssertionError` at `:451`, five props in another order |
| 16:15:54 | `arena-fatality.mjs` #2 | 0 | 29 | green (streak 2): rise 1.119 vs baseline 0.85, crop ratio 0.2388, crimson 168 → 148 |

### Not re-run by me
- No five-bout humiliation attempt completed: both died at the first bout on W100-01, so the bout 2–5 / verdict-memory path is unverified by me.
- The `capture-at-rise` fallback branch was not exercised by any of my runs (all rose frames were screencast frames in-window).
- The deferred-strike negative was inspected from lane B's `/tmp` probe and log, not re-executed by me.

### A11Y assertions observed (split and both combined house phases)
- Dialog: `role:"dialog"`, `ariaModal:"true"`, `ariaLabelledBy:"arena-verdict-sheet-title"`, label "The Verdict", heading tabindex −1, active element an `h2` inside the sheet; thumbs, conclude and the close button all inside the sheet.
- Tab trap: order `arena-overlay-close → spectacle-verdict-spare → spectacle-verdict-slay → spectacle-verdict-humiliate → arena-overlay-close`; Shift+Tab from the close button → `spectacle-verdict-humiliate`.
- Escape: overlay none, active `arena-theatre-verdict-open`, gate `returnDisabled:true` with its "give the thumb" title, conclude not in the layout.
- Reopen from the chip: dialog restored, heading focused again, gate `concludeDisabled:true` with the gate title; the gate unlocks only after the spare thumb (`HOUSE THUMB UNLOCKS`).
- `clearErrorsAndAssertClean` at `arena-verdict-auto.mjs:469` passed in both split runs — no console/WebGL errors.
- Both combined house phases logged the same four HOUSE DIALOG records before the patron phase was killed by CDP 1006; no assertion failed there.

### Fatality / sampler evidence (my runs)
- `skinned eligible 11, applied 11, meshes 163, animators 11, bones 20`; `RISE FRAME source screencast inWindow true offsetMs 0 castStalled false`.
- Transitions recorded continuously: #1 `158:wind-up 842:strike 2789:none`, #2 complete list; baseline read 0.85, wind head 0.85, rise 1.12 (#1) / 1.119 (#2).
- Crimson rise/settled 104/159 (#1) and 168/148 (#2), cap ≤200; fall `defeat`; crowd `cheer`, beats complete.
- Screenshots my runs rewrote: the seven fatality shots (16:12:37–16:12:43, again from the second green at 16:16) and `arena-shame-writhe-live.png` (16:15:03, from the failed humiliation run). The other four humiliation shots remain 08:23:36–37.

### Negative proof
- `/tmp/w100b-negative/fatality-negative.mjs` differs from the final script only by absolute import paths, the shot directory, and the `getAttribute` map that turns `data-arena-fatality` `strike` into `wind-up`.
- `neg-run.log:9` says `FAILED AT PHASE: fatality strike`, then `Error: fatality strike never started (after 6500ms)`, exit 1 — with the rise still accepted, so the negative is the strike wait, not a crash.

### Scope and artifact accounting
- Out-of-scope: `git diff --name-only` has 18 tracked files outside the declared delivery paths plus `docs/screenshots` — peer cast work including `src/game/combatEngine.ts`, `src/components/world3d/livingCast.ts`, `skinnedCastAnimation.ts`, `src/game/arenaAudio.ts`, 3 rigged GLBs, 3 Blender scripts, 2 Blender manifests, `docs/living-cast-arena.md`, `docs/skeletal-cast-animation.md`, `docs/visuals/character_matrona_consort_preview.png`, and two `src/game` tests — plus untracked `public/models/verdict/*.glb`, `src/game/arenaActorAudio.ts`, `public/audio`, `scripts/animation`, `scripts/audio`, `docs/art/immersive-cast/*`.
- Placeholder-token scan across synthesis + the two lane reports: clean (the synthesis mentions the gate's own rule once, `00-synthesis.md:69`; no token in either report). None in this file.
- Diffstat matches the declared write scopes apart from the peer stream above.

## Findings

**W100-01 — `arena-humiliation.mjs` fails deterministically at `:451` against the peer's 5-opponent roster (blocking for lane-B acceptance; peer-caused).** Both my runs exit 1 at phase `humiliation audio beat list` with `AssertionError [ERR_ASSERTION]: all three fallen arena opponents get one prop each, got [five ids]` — the two orders differed, the count did not. `src/game/combatEngine.ts:856` and `:880` add `enemy_praetorian` (Praetoria Sentinel) and `enemy_barbarian` (Barbarian Warlord) for `missionType === 'gladiator_games'`; `spectacleInterventions.ts:1032` assigns one prop to every fallen enemy (`CombatArena3D.tsx:4093` "Humiliation dresses every fallen opponent"). The log shows `skinned eligible 11` (was 9) and five props. Everything before that assertion passed on the new sampler: wind baseline 0.85, rise 1.136 vs 0.85, transitions `125:wind-up 806:strike`, strike word HUMILIATION at 806, beats `riser,prop,laugh,razz,fall`. Required fix: key the prop count to the fallen enemies actually dressed (5) and adjust the "three-opponent card" wording at `:451–452` (uniqueness check stays), exactly as the fatality roster assert was adapted; then re-run for the 3-in-a-row.

**W100-02 — the fatality script carries two roster-driven assertion changes the lane B report does not mention (non-blocking, disclose).** `git diff tests/e2e/arena-fatality.mjs` replaces `assert.equal(live.models, 'citizen,executioner,hound,lion')` with a 7-model allow-list `SKINNED_CAST` + required `CORE_CAST` (5 models, present once) and lowers `live.meshes >= 140` to `>= 130` (observed 163). Both are defensible against the living-cast roster and still whitelist real skinned models, so I do not call it weakening; but the report's "no assertion weakening" should name the change (the code comment says "Living-cast roster (Wave 100 peer stream)").

**W100-03 — lane B acceptance not met and not currently reachable.** Lane B's own final-code ledger: fatality 4/12, streak 2, final streak 0; humiliation 0 completed attempts. Mine: fatality 2/2 (streak 2), humiliation 0/2 (W100-01). The "three consecutive greens per script" bar is therefore still open; I make no claim that it was reached.

**W100-04 — combined `arena-verdict-auto.mjs` 0/2, Chrome liveness only.** Both combined exits are `LivenessError: liveness: CDP WebSocket closed unexpectedly (code=1006)` in the patron phase (one in a `waitFor`, one in `Runtime.evaluate`), with the house phase complete (all four HOUSE DIALOG records) and no `AssertionError`. Split modes are 1/1 each. Same signature as V99-05 / lane A's 0/4 — already recorded as lane A's Wave-2 candidate.

**W100-05 — screenshots.** `arena-fatality-windup-live.png` and `arena-fatality-strike-settled-live.png` (plus five siblings) were regenerated by my green runs; the humiliation set is still stale from a green-run perspective (four files 08:23; `arena-shame-writhe-live.png` 16:15:03 from my failed run). No screenshot exists from a green humiliation run because there was none.

**W100-06 — peer stream in the same worktree.** The 18 tracked out-of-scope files plus the untracked cast/verdict assets (listed above) belong to the peer living-cast work; `combatEngine.ts` is the direct cause of W100-01 and the peer also edited `CombatArena3D.tsx` hunks beside lane A's. None was touched by the Wave-100 lanes; recorded, not fixed.

**W100-07 — unrelated red.** `npm test` 260/261: the one failure is `src/game/assetProvenance.test.ts` ("gate should pass on the current tree") — `public/models/matrona_consort.glb` expected 1000748 bytes / digest `0d4f47d1…`, actual 1000816 / `943622cd…`; `public/models/rigged/matrona_consort_rigged.glb` expected 1332216 / `a0f017d5…`, actual 1332292 / `87fa48cb…`. Peer GLB mtimes 16:04:39; out of scope, not fixed.

**W100-08 — report hygiene / consistency.** No placeholder tokens; the docs sentence is present at `docs/gameplay-complete-guide.md:409`. Lane A's reported 0/4 combined is consistent with my 0/2, and its split greens reproduce.

## Wave-2 task

**W2-HUMILIATION-ROSTER-100 — adapt the humiliation prop assertion to the living-cast roster, then re-earn the green.** In `tests/e2e/arena-humiliation.mjs:451-452`, replace the hard-coded `propIds.length === 3` and "three-opponent card" wording with a count keyed to the fallen enemies actually dressed (5 after the peer `combatEngine.ts` roster change), then re-run `E2E_CHROME_NO_SANDBOX=1 CIVIC_E2E_BUILD=1 node tests/e2e/arena-humiliation.mjs` until three consecutive greens are recorded. In the same round, have lane B disclose its fatality roster-adaptation assertions (`SKINNED_CAST`, `live.meshes >= 130`), exercise the `capture-at-rise` fallback in a real run, and settle the settled-crimson 296 px margin at `tests/e2e/arena-fatality.mjs:425` (lane A's W2-E2E-COMBINED-100 already covers the combined CDP 1006 flake).

## Confidence

**High** that lane A's dialog contract works: every required state was logged by my own runs, and the diff matches the required behaviour. **High** that the lane B sampler/baseline fix is the real change behind the greens: the recorded baseline is read from the product (`data-arena-verdict-head-baseline`), transitions are complete in logs, and the negative proof exits 1 exactly where the brief asked. **High** that W100-01 is a stale test assertion caused by the peer roster (the product behaviour matches its own comment and the 5-prop assignment is one-to-one with the 5 fallen). **Medium** that the Chrome liveness flake is only host load — not caused by either lane — but every failing log is CDP 1006/exit-0 mid-evaluate after the product assertions passed. **Unverified:** a three-in-a-row green for either script; the humiliation flow beyond the prop assertion on the final code (there is none); the `capture-at-rise` fallback branch in a real run; whether the peer stream will adapt the roster assertion itself; the cause of the Chrome liveness flake.

Read-only footer: no app/tests/git state was edited by hand — the only file I wrote is this report, and the E2E runs I started regenerated eight screenshots under `docs/screenshots/` (seven from a green fatality run, `arena-shame-writhe-live.png` from a failed humiliation run).

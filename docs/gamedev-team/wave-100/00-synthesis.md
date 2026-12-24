# Wave 100 — Synthesis: "The Verdict Waits for the Keyboard"

**Author:** lead · **Wave:** 100 — implementation follow-up of the two Wave-99 Wave-2 candidates · **Inputs:** `docs/gamedev-team/wave-99/07-review.md` (W2-A11Y-99-01), `docs/gamedev-team/wave-99/06-verification.md` (W2-E2E-STABILITY-99, V99-01..V99-07), `docs/gamedev-team/wave-99/08-lead-closeout.md`.
**Written:** 2026-12-24 (Europe/Brussels) after the Wave-99 close. **Scope:** this synthesis + dispatch; the lead makes no code change in this task.

## Decision

Wave 99 closed PASS with one reviewer candidate and one verifier candidate. Wave 100 **accepts both**, in two disjoint lanes, followed by independent verification and an outside review. It is an implementation wave (`--implementation`); no new sixteen-seat review opens this round, because Wave 99 already ran the full review → implement → validate cycle.

| Lane | Wave-2 item | Owner / shared task | Write scope |
| :-- | :--- | :--- | :--- |
| A | W2-A11Y-99-01 — verdict sheet keyboard dialog | w100-a11y / task-77 | `src/components/CombatArena3D.tsx`, `tests/e2e/arena-verdict-auto.mjs`, `docs/gameplay-complete-guide.md`, `docs/gamedev-team/wave-100/01-verdict-dialog-a11y.md` |
| B | W2-E2E-STABILITY-99 — arena E2E judges the product | w100-harness / task-78 | `tests/e2e/arena-fatality.mjs`, `tests/e2e/arena-humiliation.mjs`, optional `tests/e2e/arena-cinematic-wait.mjs`, `docs/screenshots/`, `docs/gamedev-team/wave-100/02-e2e-stability.md` |
| — | independent verification | w100-verifier / task-79 (blocked by 77, 78) | `docs/gamedev-team/wave-100/03-verification.md` |
| — | outside review | w100-reviewer / task-80 (blocked by 79) | `docs/gamedev-team/wave-100/04-review.md` |

**Manifest is lead-only.** Implementers must not edit `scripts/test-parity-manifest.json`; the lead refreshes the parity baseline once after both lanes land and before verification. Any new unit test file under `src/game/` must be named in the lane report.

## Lane A — W2-A11Y-99-01: the self-opening verdict sheet is a real keyboard dialog

**Problem (Wave 99 review, `07-review.md:115`).** `src/components/CombatArena3D.tsx:5432-5455` opens the verdict overlay panel (`data-testid="arena-overlay-panel"`) with `role="dialog"`, `aria-modal="false"` and `aria-label="The verdict"`; the Wave-99 auto-open effect (`:5553-5563`, `setArenaOverlay('verdict')`) puts it on screen at victory/defeat without moving focus, trapping Tab, or handling Escape. A keyboard or screen-reader player is left behind the dialog.

**Required behaviour.**

1. On verdict-sheet open — auto-open at victory/defeat **and** reopen from the chip — move focus into the sheet: the sheet heading (`tabIndex=-1`) or the first enabled thumb.
2. Trap Tab and Shift+Tab inside the sheet while it is open.
3. Escape closes the verdict sheet and returns focus to the Verdict chip (`data-testid="arena-theatre-verdict-open"`). The **thumb gate must not unlock**: Return and `combat-conclude` stay disabled with the gate title until a thumb is recorded. Reopening from the chip restores focus and the contract.
4. The verdict sheet carries `role="dialog"`, `aria-modal="true"` and `aria-labelledby` pointing at an existing sheet heading (give it an id). The other overlays (bets, humiliations, schemes) keep their current semantics.

**Files.** `src/components/CombatArena3D.tsx`, `tests/e2e/arena-verdict-auto.mjs` (extend `--only=house` with focus/Tab-trap/Escape → chip → reopen / unchanged-gate / no-console-error assertions; verify `--only=patron` and the combined no-`--only` run complete on the same terms as the split modes — V99-05), `docs/gameplay-complete-guide.md:409` (one sentence on the keyboard contract). An optional focused unit test under `src/game/` may be added if it pays; name it in the report.

**Acceptance.** `E2E_CHROME_NO_SANDBOX=1 CIVIC_E2E_BUILD=1 node tests/e2e/arena-verdict-auto.mjs --only=house` exit 0 with the new assertions; `--only=patron` and combined run recorded; `npm run lint` exit 0; `./node_modules/.bin/tsx --test src/game/voiceProse.test.ts` 6/6; full `npm test` 0 fail at lane close.

**Out of scope.** No engine, payout, chant, favour, patron-selection or gate-semantics change; no weakening of existing assertions; no edits to the fatality/humiliation scripts.

## Lane B — W2-E2E-STABILITY-99: the arena E2E judges the product, not the host

**Problem (Wave 99 verification, `06-verification.md:142-155`, V99-01..V99-03, V99-05).** Both arena scripts compare the post-rise head height with a `wind.headY` that may already be lifted, instead of the recorded baseline 0.84 (`V99-01`); a `wind-up → strike → none` transition that completes during PNG work is reported as "fatality strike never started" (`V99-02`); five-bout flows die at different late phases under load (`V99-03`); the combined `arena-verdict-auto.mjs` mode failed once while both split modes pass (`V99-05`).

**Required behaviour.**

1. **Continuous sampling:** `tests/e2e/arena-fatality.mjs` samples `data-arena-fatality` continuously (MutationObserver / rAF sampler) or reads a recorded stage transition, so a sequence that completes during screenshot work is no longer misread as "strike never started". A deliberately deferred / never-occurring strike must still fail — record that negative proof.
2. **Baseline:** compare the rise against the recorded baseline (`data-arena-verdict-head-baseline`, 0.84), not a possibly already-lifted `wind.headY`; apply the same fix to `tests/e2e/arena-humiliation.mjs:341`.
3. Regenerate the two stale screenshots `docs/screenshots/arena-fatality-windup-live.png` and `docs/screenshots/arena-fatality-strike-settled-live.png` from a green run (plus the other screenshots that run rewrites).
4. `tests/e2e/arena-verdict-auto.mjs` belongs to lane A; lane B records its combined-mode result and tells the lead / lane A if it still fails. No edits by lane B to that file.

**Files.** `tests/e2e/arena-fatality.mjs`, `tests/e2e/arena-humiliation.mjs`, optional `tests/e2e/arena-cinematic-wait.mjs` helper, `docs/screenshots/` (only run-regenerated files), report `docs/gamedev-team/wave-100/02-e2e-stability.md`.

**Acceptance.** Each of `arena-fatality.mjs` and `arena-humiliation.mjs` exits 0 **three consecutive times** on a loaded host (`E2E_CHROME_NO_SANDBOX=1`, `CIVIC_E2E_BUILD=1` for a fresh dist, run sequentially); a deliberately deferred strike is still detected; `node --check` on changed scripts; `npm run lint` exit 0; full `npm test` 0 fail at lane close. If Chrome CDP 1006 prevents three in a row, record the exact pass count and failure phase — do not claim a green run that did not happen.

**Out of scope.** No product-logic change, no assertion weakening, no manifest edits, no edits to `src/components` or engine files.

## Wording correction (V99-04)

Wave-99 item 8's acceptance is **"applies a deduction of `personalUpkeep` (300 DA)"**, not "lowers the net `dinarii` balance". On the idle seed gross inflow is 368 DA/cycle against the 300 DA charge, so the net balance rises +68/cycle; the charge itself is proven by the identity (`financeEngine.ts:108-135`, `strategyEngine.ts:4769`). The Wave-99 reports stay as written; this is the wording for future acceptance checks and the Wave-100 close-out.

## Verification / review sequence

1. Lanes A and B claim task-77 / task-78, implement, write their one report each, and complete the task.
2. Lead refreshes `scripts/test-parity-manifest.json` (if new assertions/tests moved a row), runs `npm run lint`, `npm test`, `node scripts/test-parity.mjs`, and the wave gate; then reassigns task-79 to `w100-verifier`.
3. Verifier re-runs independently (lint, tests, parity, gate, A11Y E2E, and the fatality/humiliation stability runs) and writes `03-verification.md`; a FAIL/needs-revision goes back to the owning lane.
4. Reviewer (`w100-reviewer`, task-80) checks the diff and re-runs; writes `04-review.md` PASS or NEEDS REVISION with numbered findings (R-01…). Blocking findings are repaired by the owning lane, then round 2.
5. Lead close-out: `05-lead-closeout.md`, README row 100, `LEARNINGS.md` Wave-100 section, final gate, final report. No commit unless the user asks.

## Known context / constraints

- Tree at open: HEAD `e14e93d` with the Wave-99 work and parallel streams' edits uncommitted (153 dirty entries at Wave-99 close); this wave adds to that, no commit.
- E2E is the real Chrome driver (`tests/e2e/app-driver.mjs`), run headless with `E2E_CHROME_NO_SANDBOX=1`; build the dist first with `CIVIC_E2E_BUILD=1` when `src/components` changed. E2E runs rewrite some tracked screenshots as a side effect — record them, do not panic.
- Reports must satisfy the gate (`--implementation`): `## Verdict`, `## Wave-2 task` (≥80 chars), `## Confidence`; no uppercase TODO/TBD/FIXME, no `{{…}}`. Full review-mode headings (`Evidence inspected`, `Findings`, H1, Unverified, read-only footer) are still good practice and expected here.

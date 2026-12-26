# Wave 147 — Synthesis: the stored digest follows the campaign

Lead-solo witness wave, 2026-12-25 (goal round 29). No seats were dispatched. It closes W2-ECON-146-01: after reopening cycle 3's digest, the same Chrome run advances once more to cycle 4 and asserts `lastCycleDigest` is replaced, the old digest is gone, and the reopen button names cycle 4.

## Verdict

**PASS** — `tests/e2e/jungen-ledger-digest-proof.mjs` 633 → 725 lines, exit 0, `WAVE146_REOPENED_DIGEST_OK` then `WAVE147_CYCLE_FOUR_DIGEST_OK`; cycle-4 digest screenshot at 20.0 s. No production source change.

## What landed

### The third settle in the same Chrome run (`tests/e2e/jungen-ledger-digest-proof.mjs:627–716`)

- After `WAVE146_REOPENED_DIGEST_OK`, `phase = 'third-settle'` clicks `[data-testid="hud-advance-cycle-btn"]` (no preflight), waits for a Seal-the-Ledger dialog containing "Cycle 4 Settled" and reads `DIGEST4_TEXT`: Denarii +317 DA, Imperial fiscus +3, Shadow treasury +41, Dominance +1%; "The shadow sends its bill: 40 DA of 40 DA heat; the street cools 20."; Octavius Vex: heat 40 DA billed, 40 DA charged, cooled 10.; Quintus Vex: heat 0 DA billed, 0 DA charged, cooled 10.; "The heaviest share … 40 DA charged of 40 DA billed."
- It asserts the cycle-3 lines are gone: no "25 DA for 1 session", no "50 DA of 50 DA heat", no "Cycle 3 Settled".
- Top-hit via `elementFromPoint` is clear; screenshot **`docs/screenshots/wave-147-cycle4-digest.png`** (1440×900, 165,192 B) at 20.0 s.
- Waits for the autosave: `cycle === 4`, `lastCycleDigest.cycle === 4`, `jungenCycleLedger.cycle === 4`; the stored cycle-4 notes include the new 40 DA share line; `aHeat 70`, `bHeat 20` (40 billed/40 charged/10 cooled, 0/0/10).
- Clicks Seal the Ledger; the Jungen ledger panel is still on screen and the button reads exactly **"Reopen the cycle 4 digest"** (not cycle 3). Clicking it opens a dialog whose text is string-equal to `digest4`; Seal closes it; `WAVE147_CYCLE_FOUR_DIGEST_OK`.
- Run: `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-ledger-digest-proof.mjs` → exit 0, `/tmp/wave147-proof1.log` (booted 9.2 s … reopened digest screenshot 19.0 s → third digest-open 19.6 s → cycle 4 screenshot 20.0 s → renamed button 20.2 s → marker).

### What changed

- `tests/e2e/jungen-ledger-digest-proof.mjs` 633 → 725 lines (new `SHOT_CYCLE4` at :28); new screenshot; no source change; no unit suite change; fleet count unchanged.

## Limits

- One seeded fixture, one Chrome launch: the last marker lands at ~20.2 s (boot without build 9.2 s). Inside the ~30 s BTM wall, with margin but not a lot.
- Only the current-cycle replacement is pinned by reading the reopened text; the stale-cycle hiding case stays the Wave 146 SSR unit case (`jungenDigest146.test.ts`).
- The reopened cycle-4 dialog is asserted by string equality; only the fresh cycle-4 digest is photographed. Only the autosave slot and the Seal button are used.

## Evidence inspected

- Anchors above; `/tmp/wave147-proof1.log` lines for `DIGEST4_TEXT`, `afterCycle3`, `renamed reopen button`, `WAVE147_CYCLE_FOUR_DIGEST_OK`; screenshot viewed.
- `npx tsc --noEmit` 0; `npm test` 311/311; `node scripts/test-parity.mjs` PARITY OK (311 files / 3321 cases / 32062 raw=lexical); `node --test tests/e2e/fleet-manifest.test.mjs` 3/3.

## Unverified

- Escape/backdrop close, a fourth cycle, a manual-slot cold load; 3D-stage chips (W2-HARNESS-123-01) and audio by ear.

## Wave-2 task

**W2-ECON-147-01 — Reload after the cycle-4 settle and prove the cycle-4 digest (40 DA, no fee line) still reopens from the ledger panel with its button text and notes intact.**

## Confidence

**High** — the fresh and reopened cycle-4 digest texts are string-equal and the stored state is asserted; **Medium** on repeatability at a ~20 s run.

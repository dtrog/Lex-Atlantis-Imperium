# Wave 213 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS** — W2-ZER-212-01 closed (the citizen reopens to the Junge after the cycle turns, browser-proven).

## What landed

- New focused proof `tests/e2e/zersetzung-symmetric-reopen-proof.mjs` (fleet 116/100). Seeds a Speculator office with two landed office Simple Sabotages on a citizen (cycle 1) and one graduated Junge heir; advances the cycle so the shared per-cycle cap resets, proves the Coerce & Crime panel reads `0/2` again, then orders the Junge Shadow Palette to strike the SAME citizen — it now LANDS (roll 0.4054 < 0.74, deterministic via `hashUnit`) instead of refusing, and writes a fresh `zers_junge_2_heir_212_agent_aurelia_2` record (targetKind `agent`, cycle 2) to the shared ledger.

## Evidence inspected

- `CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-symmetric-reopen-proof.mjs` EXIT 0 19.0 s (boot 9.9); marker `WAVE213_ZERSETZUNG_SYMMETRIC_REOPEN_PROOF_OK`; screenshots `wave-213-reopened-count.png` (249,653 B) and `wave-213-reopened-junge-strike.png` (279,644 B).
- `npm test` 318/318; `tsc --noEmit` 0; `node --test tests/e2e/fleet-manifest.test.mjs` 3/3.

## Unverified

- Only one target, one technique (`simple_sabotage`) and one cycle boundary (1→2) are browser-proven; the reverse direction (a Junge strike closing the office) and repeated cycles remain unit-tested.

## Wave-2 task

**W2-ZER-213-01 — browser-prove the second strike re-closes the reopened citizen: a second Shadow Palette Simple Sabotage in the SAME cycle 2 reads `2/2` and a third click is refused, then a further advance reopens her again.**

## Confidence

High.
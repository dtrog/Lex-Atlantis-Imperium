# Wave 214 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS** — W2-ZER-213-01 closed (the re-close `2/2` + refusal and the next-advance reopen, browser-proven).

## What landed

- New focused proof `tests/e2e/zersetzung-symmetric-reclose-proof.mjs` (295 lines, fleet 117/101). Seeds a Speculator office in cycle 2 with three shared-ledger records (one landed Junge cycle-2 strike + two office cycle-1 strikes) on a citizen and one graduated Junge; proves the second Shadow Palette Simple Sabotage LANDS (`1/2 → 2/2`, deterministic roll 0.4093), the third click is refused, and the advance to cycle 3 reopens the citizen to `0/2`.

## Evidence inspected

- `CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-symmetric-reclose-proof.mjs` EXIT 0 22.1 s (boot 10.6); marker `WAVE214_ZERSETZUNG_SYMMETRIC_RECLOSE_PROOF_OK`; screenshots `wave-214-reclosed-2of2.png`, `wave-214-refused-third.png`, `wave-214-reopened-cycle3.png`.
- `npm test` 318/318; `tsc --noEmit` 0; `node --test tests/e2e/fleet-manifest.test.mjs` 3/3.

## Unverified

- Only one target, one technique and one cycle boundary; the reverse direction (a Junge strike closing the office) and repeated cycles remain unit-tested.

## Wave-2 task

**W2-ZER-214-01 — browser-prove the office is closed by the Junge's two strikes: two landed Shadow Palette Simple Sabotages close the citizen to `2/2` in the office, an office Simple Sabotage is refused, then the next advance reopens it.**

## Confidence

High.

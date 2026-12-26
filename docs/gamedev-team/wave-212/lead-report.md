# Wave 212 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS** — W2-ZER-211-01 closed (the office and the Junge share one twice-a-cycle Zersetzung cap, browser-proven).

## What landed

- New focused proof `tests/e2e/zersetzung-symmetric-cap-proof.mjs` (fleet 115/99). Seeds a Speculator office with two landed office Simple Sabotages on a citizen (`targetKind: 'agent'`) and one graduated Junge · Elite heir, then proves both halves of the shared cap: the Coerce & Crime panel reads `2/2` with the Speculator edge line, and the Junge's Shadow Palette refuses a Zersetzung strike on the SAME citizen — "Aurelia-VII has already been worked 2 times this cycle — the school leaves a target in peace until the next cycle." — because the school now reads the shared `campaign.zersetzungRecords` ledger (the Wave 211 `zersetzungAttemptsThisCycle` fix), not only its own operations. A refused school strike writes no ledger record.

## Evidence inspected

- `CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-symmetric-cap-proof.mjs` EXIT 0 13.4 s (boot 10.8); marker `WAVE212_ZERSETZUNG_SYMMETRIC_CAP_PROOF_OK`; screenshot `wave-212-symmetric-cap-refused.png` (1440×900).
- `npm test` 318/318; `tsc --noEmit` 0; `node --test tests/e2e/fleet-manifest.test.mjs` 3/3.

## Unverified

- The next-cycle reopen (the citizen opens back to the Junge at `0/2` after the cycle advance) is unit-tested (`zersetzungSymmetricCap211.test.ts` case 5) but not yet browser-proven.

## Wave-2 task

**W2-ZER-212-01 — browser-prove the reopen: advance the cycle to 2 and the citizen reopens to the Junge (the Shadow Palette lands a fresh Simple Sabotage, `0/2` → `1/2`), while the office panel still reads the shared ledger.**

## Confidence

High.
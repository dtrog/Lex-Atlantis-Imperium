# Wave 212 — Synthesis: the shadow and the office share one twice-a-cycle cap, played in the browser

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS** — W2-ZER-211-01 closed. Two office Simple Sabotages now close a citizen to the Junge in the browser: the office panel reads `2/2`, and the Junge's Shadow Palette refuses a third strike on the same citizen with "the school leaves a target in peace until the next cycle" — the shared `campaign.zersetzungRecords` ledger is the single source of truth for both paths.

## What landed

- New focused proof `tests/e2e/zersetzung-symmetric-cap-proof.mjs` (fleet 115/99) — office `2/2` + Speculator edge line read, then the Junge Zersetzung strike refused on the same citizen, ledger unchanged.

## Limits

- One target, one technique (`simple_sabotage`), one direction (office → Junge); the reverse direction (Junge strikes close the office) and the next-cycle reopen are unit-tested but not browser-proven.

## Evidence inspected

- Proof EXIT 0 13.4 s; `npm test` 318/318; `tsc --noEmit` 0; fleet 3/3.

## Unverified

- Next-cycle reopen in the browser.

## Wave-2 task

**W2-ZER-212-01 — browser-prove the reopen: advance the cycle and the citizen opens back to the Junge at `0/2`.**

## Confidence

High.
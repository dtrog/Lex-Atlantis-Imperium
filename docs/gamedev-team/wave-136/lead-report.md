# Wave 136 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; the lead owns every file changed in this wave.*

## Verdict

**PASS — the shadow's short purse is now shared by bill, not by heir order.** `splitJungenHeatCharge` floors `purse * bill / total` per son and hands the leftover DA to the largest remainders; `settleJungenHeat` routes its `sons[]` shares through it.

## What landed

- `src/game/jungenEngine.ts:1031–1049` — `splitJungenHeatCharge(bills, charged)`: sanitise → floor shares → largest-remainder leftovers (ties to the earlier heir); whole DA, never above a bill, sum exactly `charged`.
- `src/game/jungenEngine.ts:1083–1090` — `sonBills` / `sonShares = splitJungenHeatCharge(sonBills, charged)`; the `leftToCharge` heir-order counter is gone; totals, dinarii, cooling and message unchanged.
- `src/game/jungenLedger135.test.ts:80–97` — short-purse pin re-derived: 30 DA over bills 60/10 → 26/4 (was 30/0).
- New `src/game/jungenHeatShare136.test.ts` — 10 cases: exact shares, ties, malformed input, sweep invariants (sum/cap/integer), 2-son and 3-son settles, zero-bill son, totals unchanged, source tokens.

## Evidence inspected

- `npx tsc --noEmit` → 0; focused jungenHeatShare136 10, jungenLedger135 9, jungenHeatBill 12, jungenLedger134 10, jungenEngine 11, jungenUi 13 pass; parity 307 files / 3291 cases / 31888 raw=lexical → `PARITY OK`; `npm test` 307/307; fleet-manifest 3 pass; build exit 0; gate exit 0.
- `src/game/jungenEngine.ts:1031–1049`, `:1083–1090`.

## Unverified

- No rendered browser page has shown the ledger block or the Acta fifth line (CDP 1006 wall, W2-HARNESS-123-01).

## Wave-2 task

**W2-ECON-136-01 — Put the per-son split in the Cycle Ledger Digest and the Acta Diurna as a named heaviest shareholder line, then browser-prove the ledger panel and the Acta fifth line in a rendered page.**

## Confidence

**High** on the helper arithmetic and settle wiring; **Medium** on the display side.

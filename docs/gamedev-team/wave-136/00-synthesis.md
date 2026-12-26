# Wave 136 — Synthesis: a fair share of the shadow's bill

Lead-solo implementation wave, 2026-12-25 (goal round 18). No seats were dispatched. The source is the first half of W2-ECON-135-01: Wave 135 split the charged heat purse son by son **in heir order** (the first son paid until the purse was empty). This wave shares a short purse in proportion to each son's bill.

## Verdict

**PASS** — `splitJungenHeatCharge` (a pure helper) allocates the charged DA by bill with largest-remainder rounding; `settleJungenHeat` routes its son shares through it and no longer carries a heir-order counter. 307/307 test files, parity 307 files / 3291 cases, tsc 0, gate exit 0.

## What landed

### The pure helper (`src/game/jungenEngine.ts:1031–1049`)

`splitJungenHeatCharge(bills: number[], charged: number): number[]`:

- sanitises: non-finite/negative bills and charge become 0, values floored to whole DA;
- `purse >= total` → each son is charged his whole bill; `total <= 0` or `purse <= 0` → zeros;
- otherwise floors `purse * bill / total` for every son, then hands the leftover DA one at a time to the largest `(purse * bill) % total` remainders (ties go to the earlier heir);
- shares are whole DA, never above a bill, always add up to `charged`.

### The settle (`src/game/jungenEngine.ts:1083–1084`, `:1089–1090`)

- `const sonBills = heirs.map((h, i) => (heats[i] > 0 ? jungeHeatBill(heats[i]) : 0));`
- `const sonShares = splitJungenHeatCharge(sonBills, charged);` and `const sonCharged = sonShares[i];` replace the old `leftToCharge` counter.
- The totals, the house `dinarii`, the cooling and the ledger message are unchanged: only who pays how much changes.
- A son under the free allowance keeps his zero-bill son line (`billed 0, charged 0, cooled 10`) — unchanged from Wave 135.

### Pins re-derived, suite added

- `src/game/jungenLedger135.test.ts` short-purse case renamed to "pro-rata by bill" and re-derived: 30 DA over bills 60/10 → `heir_a 26`, `heir_b 4` (was 30/0). 9 cases still pass.
- **New `src/game/jungenHeatShare136.test.ts` — 10 cases** (190 lines): exact shares (30→[26,4], 35→[30,5], 69→[59,10] where the last DA goes to b's larger remainder); tie-breaking ([10,10,10] at 1→[1,0,0], at 2→[1,1,0]); purse at/above total; malformed input → 0; a 0..total sweep over five bill vectors proving sum == charged and 0 ≤ share ≤ bill and integer; the two-son settle (30 → 26/4); a three-son short purse (bills 60/20/10, 30 DA → 20/7/3); the zero-bill son; totals/message/dinarii unchanged; source tokens (helper exported, settle calls it, no `leftToCharge` left).

## Limits

- Ties are settled by heir order, deterministically; that is the only place order still matters.
- No history: the ledger is one cycle only.
- No rendered browser witness for the ledger panel or the Acta line (CDP 1006 wall, W2-HARNESS-123-01); the Wave 135 display assertions stand at source/board level.
- The split is bookkeeping only: the house purse is still charged once, before the sons' shares are computed.

## Evidence inspected

- `src/game/jungenEngine.ts:1031–1049`, `:1062–1063`, `:1083–1090`; `src/game/jungenLedger135.test.ts:80–97`; `src/game/jungenHeatShare136.test.ts` (10 cases).
- `npx tsc --noEmit` → 0; focused jungenHeatShare136 10, jungenLedger135 9, jungenHeatBill 12, jungenLedger134 10, jungenEngine 11, jungenUi 13 pass; `/tmp/refresh-parity.mjs` → WROTE 307 files, cases 3291, 31888 raw=lexical → `PARITY OK`; `npm test` → 307 files / 307 pass / 0 fail (54.0 s); fleet-manifest 3 pass; `npm run build` exit 0.
- `node scripts/gamedev-wave.mjs --wave 136 --implementation --require-synthesis --json` → exit 0 after this file and `lead-report.md`.

## Unverified

- No rendered browser witness; no screenshot.
- The rounding taste (ties to the earlier heir) is an authored choice, not a doctrine line.

## Wave-2 task

**W2-ECON-136-01 — Put the per-son split in the Cycle Ledger Digest and the Acta Diurna as a named heaviest shareholder line, then browser-prove the ledger panel and the Acta fifth line in a rendered page.**

## Confidence

**High** on the helper's arithmetic (swept invariants) and the settle wiring. **Medium** on the display side, which still rests on source-level and board-builder assertions only.

# Wave 134 — Synthesis: the shadow sends its bill to the ledger

Lead-solo implementation wave, 2026-12-25 (goal round 16). No seats were dispatched. The source is W2-ECON-126-01: Wave 126 added the heat settlement and the psychiatrist's fee at cycle close, but `settleJungenHeat`'s message was discarded (`settleJungenHeat(...).state` in `strategyEngine`) and `buildCycleDigest` never read them. This wave gives both a place in the Cycle Ledger Digest the player actually reads: `campaign.jungenCycleLedger`.

## Verdict

**PASS** — `settleJungenHeat` and `treatJungeDarkness` now write a small, cycle-stamped ledger on the campaign, and `buildCycleDigest` prints the heat bill (`The shadow sends its bill: 60 DA of 60 DA heat; the street cools 10.`) and the psychiatrist's fee (`The family psychiatrist's fee: 25 DA for 1 session.`) in the digest notes for the matching cycle. Old saves normalize the ledger to null, so the save gate still passes. 305/305 test files, parity 305 files / 3272 cases, tsc 0, gate exit 0.

## What landed

### The ledger record (`src/game/types.ts`)

- `JungenCycleLedger` (:659): `{ cycle: number; heat?: { billed; charged; cooled } | null; psychiatrist?: { sessions; paid } | null }`; on `CampaignState` as `jungenCycleLedger?: JungenCycleLedger | null` (:4095), beside `familyPsychiatrist`.
- `cycle` is the digest's `after.cycle` — the cycle that has just opened. `settleJungenHeat` runs after the tick has already incremented `campaign.cycle` (`strategyEngine.ts:4691`; the settle call is at `:4845`).
- `heat` holds whole-house totals (all enrolled sons); `psychiatrist` holds the fees paid in that cycle.

### The engine (`src/game/jungenEngine.ts`)

- `jungenHeatLedgerLine(heat)` :964 — charged > 0: "The shadow sends its bill: {charged} DA of {billed} DA heat; the street cools {cooled}."; billed > 0 with an empty purse: "{billed} DA due, the purse is empty; heat cools {cooled}."; else "The heat cools {cooled} — no DA due."; non-finite/negative counts floor to 0.
- `jungenPsychiatristLedgerLine(entry)` :975 — "The family psychiatrist's fee: {paid} DA for {sessions} session(s)."; `sessions <= 0` → ''.
- `settleJungenHeat` :993 now carries forward the ledger of the same cycle (so a fee already filed this cycle survives) and writes `{ ...carried, cycle, heat: { billed, charged, cooled } }` (:1010–1014); the returned `message` is now `jungenHeatLedgerLine(...)` (:1024) — the same sentence the digest prints. A clean house still returns the same state by reference and writes nothing (:998).
- `treatJungeDarkness` :864 files the 25 DA fee under the cycle about to close (`treatCycle + 1`, :918): accumulates `{ sessions: +1, paid: +fee }` (:923) into `jungenCycleLedger.psychiatrist` (:931); refused treatments write nothing.

### The digest (`src/components/CycleLedgerDigest.tsx:114–119`)

- After the purge note, `buildCycleDigest` reads `after.jungenCycleLedger` and, only when `finite(shadowLedger.cycle) === finite(after.cycle)`, pushes `jungenHeatLedgerLine(shadowLedger.heat)` and — when `sessions > 0` — `jungenPsychiatristLedgerLine(shadowLedger.psychiatrist)`. A ledger from an older cycle is ignored.

### The save gate (`src/game/saveSystem.ts`)

- `CAMPAIGN_FIELD_NORMALIZERS.jungenCycleLedger` :994 → `normalizeJungenCycleLedger` :1597. Counts are floored non-negative, `charged <= billed`, and the cycle must be a non-negative finite number; no heat/psychiatrist parts or no valid cycle → **null**. A legacy save without a ledger therefore loads to `jungenCycleLedger: null` — the legacy-save gate asserts every campaign field is defined after normalization (`saveSystem.test.ts:390`), which is what turned the first 305-file run red.
- The ledger is optional history, so null is its "nothing happened yet" (where `familyPsychiatrist` returns an empty object for the same gate).

### Tests

- **New `src/game/jungenLedger134.test.ts` — 10 cases** (:76–:207): the two line helpers and the shared settle message, ledger fields after a bill, short purse, clean house (same reference), a cycle advance with the digest line present, a stale ledger not printed, the psychiatrist fee filed under the closing cycle and accumulated over two sessions, both lines in one digest, save round-trip (incl. normalizeCampaign; malformed entries capped; absent → null), and source assertions that the digest calls both helpers.
- The normalizer's null contract is pinned in the round-trip case alongside the legacy-save field guarantee.

## Limits

- **No rendered proof**: the digest lines are asserted in `buildCycleDigest` notes and read from the digest source; no browser page has displayed them (CDP 1006 wall, W2-HARNESS-123-01 still open).
- The ledger is one per campaign, not per son: heat is the sum billed/charged/cooled across all Juni.
- Only the cycle that matches `after.cycle` is printed; an older ledger is ignored (not cleared).
- No Acta Diurna line and no dedicated ledger panel: the ledger is visible only through the Cycle Ledger Digest notes.
- Nothing else reads the ledger; no scoring, AI or economy rule consumes it.

## Evidence inspected

- `src/game/types.ts:659`, `:4095`; `src/game/jungenEngine.ts:864`, `:918–931`, `:964`, `:975`, `:993–1026`; `src/components/CycleLedgerDigest.tsx:114–119`; `src/game/saveSystem.ts:994`, `:1597`; `src/game/jungenLedger134.test.ts:76–:207`.
- `npx tsc --noEmit` → 0; focused 6 suites jungenBelief128 9, jungenDarkness129 10, jungenEngine 11, jungenHeatBill 12, jungenLedger134 10, jungenUi 13; `/tmp/refresh-parity.mjs` → NEW FILE 10 cases, WROTE 305 files, 3272 cases, 31791 raw=lexical → `PARITY OK`; `npm test` → 305 files / 305 pass / 0 fail (55.2 s); fleet-manifest 3 pass; `npm run build` exit 0.
- `node scripts/gamedev-wave.mjs --wave 134 --implementation --require-synthesis --json` → exit 0 after this file and `lead-report.md` (no issues, no warnings).

## Unverified

- No rendered browser witness that the digest shows the bill after a real cycle advance; only the unit-level digest output.
- No screenshot; the line wording has not been read on screen by a player.

## Wave-2 task

**W2-ECON-134-01 — Show the Jungen ledger beyond the one cycle digest: an Acta Diurna shadow-ledger whisper and a readable per-son heat and psychiatrist bill panel, then prove the digest lines in a rendered browser page.**

## Confidence

**High** on the ledger arithmetic, cycle keying and the save-gate path. **Medium** on the rendered presentation: it is asserted through `buildCycleDigest` output only.

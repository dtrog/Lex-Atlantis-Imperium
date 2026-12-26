# Wave 137 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; the lead owns every file changed in this wave.*

## Verdict

**PASS — the shadow's heaviest shareholder is named.** `jungenLedgerShareLine` picks the son charged most and prints `The heaviest share of the shadow's bill: Octavius heir_a — 60 DA charged of 60 DA billed.` The Acta Diurna board carries it as its sixth line; the Cycle Ledger Digest prints one named line per son after the totals.

## What landed

- `src/game/jungenStory.ts:745–770` — new exported `jungenLedgerShareLine(campaign)`: same-cycle ledger only; skips fee-only sons; floors counts; largest charged then largest billed; tie keeps ledger order; heir name trimmed or falls back to the id; null when no son has a heat bill.
- `src/game/actaDiurna.ts:117`, `:517`, `:532`, `:546` — `ActaDiurnaBoard.jungenShareLine: string | null`, set from the helper and pushed as the sixth line after `jungenLedgerLine` (quiet/stale stays at 4).
- `src/components/CycleLedgerDigest.tsx:120–125` — after the totals and the fee, `for (const son of shadowLedger.sons ?? []) notes.push(jungenLedgerSonLine(son, heir?.name ?? son.heirId))`.
- New `src/game/jungenShare137.test.ts` — 10 cases (239 lines): names, short purse (26 of 60), tie rules, nulls, name fallback, malformed counts, digest order, stale-ledger silence, Acta sixth line, source tokens.
- `src/game/jungenLedger135.test.ts` — the Acta pin re-derived to six lines and `board.jungenShareLine === jungenLedgerShareLine(state)`.

## Evidence inspected

- `npx tsc --noEmit` → 0; focused jungenShare137 10, jungenLedger135 9, jungenLedger134 10, actaDiurna 25, jungenStory 16 pass; parity 308 files / 3301 cases / 31937 raw=lexical → `PARITY OK`; `npm test` 308/308; fleet-manifest 3 pass; build exit 0; gate exit 0.
- `src/game/jungenStory.ts:745–770`, `src/game/actaDiurna.ts:117`, `src/components/CycleLedgerDigest.tsx:120–125`.

## Unverified

- No rendered browser page has shown the digest's per-son notes or the Acta sixth line (CDP 1006 wall, W2-HARNESS-123-01).

## Wave-2 task

**W2-ECON-137-01 — Carry the heaviest shareholder onto the bronze Acta face and the Jungen ledger panel, then browser-prove the digest per-son lines and the sixth Acta line in a rendered page.**

## Confidence

**High** on the share-line helper and the digest wiring; **Medium** on the display side only.

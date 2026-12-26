# Wave 137 — Synthesis: the shadow's heaviest share is named

Lead-solo implementation wave, 2026-12-25 (goal round 19). No seats were dispatched. It closes the naming half of W2-ECON-136-01: Wave 136 shared a short heat purse by bill, but the split was visible only as raw `sons[]` figures. This wave names the heaviest payer on the Acta Diurna board and prints one digest line per son.

## Verdict

**PASS** — `jungenLedgerShareLine` names the son charged the most (tie → larger bill → earlier ledger entry); the Acta Diurna board carries it as a sixth line after the ledger line; `buildCycleDigest` prints one `jungenLedgerSonLine` note per son after the totals. 308/308 test files, parity 308 files / 3301 cases, tsc 0, gate exit 0.

## What landed

### The share-line helper (`src/game/jungenStory.ts:745–770`)

`jungenLedgerShareLine(campaign: CampaignState): string | null` returns
`The heaviest share of the shadow's bill: Octavius heir_a — 60 DA charged of 60 DA billed.` It:

- reads the ledger only when the object is present and `ledger.cycle === campaign.cycle` (a stale cycle yields null);
- skips sons without a heat bill (a fee-only son has no share); floors charged and billed and never goes below 0;
- picks the largest charged share, then the largest billed; a full tie keeps the earlier ledger entry;
- takes the name from the matching heir, trimmed, and falls back to the son id when the heir record or name is missing;
- returns null when no son carries a heat bill.

### The Acta Diurna sixth line (`src/game/actaDiurna.ts:117`, `:517`, `:532`, `:546`)

`ActaDiurnaBoard.jungenShareLine: string | null` is computed from `jungenLedgerShareLine(campaign)` and, when present, appended after `jungenLedgerLine` — line 6 after the four standing lines and the ledger line. No ledger or a stale cycle: no line, the board stays at four lines.

### Per-son digest notes (`src/components/CycleLedgerDigest.tsx:120–125`)

Inside the Wave 134 ledger block, after the total bill and the psychiatrist fee, the digest now iterates `shadowLedger.sons ?? []` and pushes `jungenLedgerSonLine(son, heir?.name ?? son.heirId)` — the same sentence the Jungen panel prints:
`Octavius heir_a: heat 60 DA billed, 60 DA charged, cooled 10.` Totals stay first, sons follow in ledger order, and a ledger from another cycle adds no son note.

### Suite and pins

- **New `src/game/jungenShare137.test.ts` — 10 cases** (239 lines): named heaviest share on a full purse; a short purse names 26 of 60; ties by billed then ledger order; the null cases; heir missing / blank-name fallback and trimming; NaN / negative counts; digest order (total → son a → son b) with the cooled 20 total; stale or absent ledger adds no son note; the Acta sixth line equals the helper and quiet / stale boards stay at four lines; source tokens for the digest loop, the Acta push and the exported helper.
- `src/game/jungenLedger135.test.ts` pin re-derived: the Acta case now reads `…fifth line and its heaviest share as the sixth`, asserts `lines.length === 6`, `lines[5] === board.jungenShareLine`, and that a quiet or stale board reports `jungenShareLine === null` with 4 lines.

## Limits

- The ledger is one cycle only; the share line appears only when the ledger cycle equals the campaign cycle.
- A fee-only son (psychiatrist session, no heat) is never named — the phrase is about the shadow's heat bill.
- No rendered browser witness: the Wave 132–136 browser wall (CDP 1006 / macOS BTM) is unchanged (W2-HARNESS-123-01); the board-builder and digest-notes assertions stand at unit level.
- The share line is text only; the Acta face is not restyled.

## Evidence inspected

- `src/game/jungenStory.ts:745–770`; `src/game/actaDiurna.ts:117`, `:517`, `:532`, `:546`; `src/components/CycleLedgerDigest.tsx:120–125`; `src/game/jungenShare137.test.ts` (10 cases); `src/game/jungenLedger135.test.ts` (9 cases).
- `npx tsc --noEmit` → 0; focused jungenShare137 10, jungenLedger135 9, jungenLedger134 10, actaDiurna 25, jungenStory 16 pass; `/tmp/refresh-parity.mjs` → WROTE 308 files, 3301 cases, 31937 raw=lexical → `PARITY OK`; `npm test` → 308 files / 308 pass / 0 fail (57.0 s); fleet-manifest 3 pass; `npm run build` exit 0.
- `node scripts/gamedev-wave.mjs --wave 137 --implementation --require-synthesis --json` → exit 0 after this file and `lead-report.md`.

## Unverified

- No rendered browser witness; no screenshot.
- The tie rule (earlier ledger entry) is an authored choice, not a doctrine line.

## Wave-2 task

**W2-ECON-137-01 — Carry the heaviest shareholder onto the bronze Acta face and the Jungen ledger panel, then browser-prove the digest per-son lines and the sixth Acta line in a rendered page.**

## Confidence

**High** on the helper, the board line and the digest notes (pinned by exact strings and a re-derived 135 pin). **Medium** on the display side, which still rests on source-level and board-builder assertions only.

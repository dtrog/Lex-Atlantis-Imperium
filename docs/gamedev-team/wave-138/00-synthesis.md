# Wave 138 — Synthesis: the heaviest share reaches the bronze and the panel

Lead-solo implementation wave, 2026-12-25 (goal round 20). No seats were dispatched. It closes the display half of W2-ECON-137-01: Wave 137 named the heaviest payer on the Acta Diurna board; this wave cuts that name into a fourth line of the bronze Acta face and prints it in the Jungen ledger panel.

## Verdict

**PASS** — `jungenLedgerShareSubject` is the one chooser behind the share text; `jungenLedgerShareFaceLine` gives it a face-sized voice; `actaDiurnaInscription` adds a fourth clipped line only when this cycle's ledger names a heaviest shareholder; `paintActaFace` switches to a compact four-line layout; the Jungen ledger panel prints the same sentence (`data-testid="jungen-ledger-share"`). 309/309 test files, parity 309 files / 3309 cases / 31991 raw=lexical, tsc 0, gate exit 0.

## What landed

### Shared chooser + face line (`src/game/jungenStory.ts:740–795`)

`JungenLedgerShareSubject` (`:740`) carries `{ heirId, name, charged, billed }`. `jungenLedgerShareSubject(campaign)` (`:753`) is the Wave 137 chooser lifted out of `jungenLedgerShareLine` (`:780`) unchanged: current-cycle ledger only, fee-only sons skipped, counts floored, largest charged then largest billed, tie keeps ledger order, heir name trimmed or the id. `jungenLedgerShareLine` now builds the identical sentence from the subject. New `jungenLedgerShareFaceLine` (`:791`) returns `HEAVIEST SHARE — Octavius heir_a: 60 DA charged of 60 DA` or null when no share is named.

### The fourth bronze line (`src/game/actaDiurna.ts:561`, `:633`, `:637`)

`actaDiurnaInscription` computes `shareFaceLine = jungenLedgerShareFaceLine(campaign)` and builds `[actLine, warLine, dispatchLine, ...(shareFaceLine ? [shareFaceLine] : [])]` through the same `clipActaHeadline(..., ACTA_FACE_LINE_MAX)` cut (56 chars). `key = lines.join('\n')`, so the share line moves the key and triggers the existing wet-brass re-etch. No ledger, a stale ledger or a fee-only ledger leaves the face at its three standing lines; the first three lines stay deep-equal to the ledgerless face. Interface and function docs now describe the optional fourth line.

### Four-line painter layout (`src/components/ImperiumWorld3DView.tsx:4347–4451`)

`paintActaFace` destructures `line4` and branches on `const four = lines.length > 3` (`:4350`). The three-line layout is untouched. With four lines the face steps up: line 1 30 px at y 106 (was 34/118), line 2 22 px at y 152 (25/178), line 3 20 px at y 196 (24/226), and the new line 4 is 600-weight 20→11 px in `#E0C08A` at y 240 (`:4441–4451`). The footer rule 276 and the crier's mark 300 are unchanged; every line keeps its own width-driven shrink loop. The stale "three lines" comment at `:8847` was corrected.

### The ledger panel (`src/components/JungenOperationsPanel.tsx:775`, `:820–823`)

`ledgerShareLine = shadowLedger ? jungenLedgerShareLine(campaign) : null` sits beside `ledgerTotals`. Inside the existing `data-testid="jungen-ledger"` drawer, after the totals block and before the per-son list, it renders as `<p data-testid="jungen-ledger-share">` in `#EAE1D0`. It is null when there is no current ledger. The jungenStory import at `:51` now reads `{ jungenLedgerShareLine, jungenShadowTier }`; the palette pin for that import line was re-derived.

### Suite and pins

- New `src/game/jungenShare138.test.ts` — 8 cases, 249 lines: the subject equals the share-line choices for a full and a short purse; heir-id fallback and tie order; face wording and its null cases; the fourth inscription line appears only for the current ledger (first three unchanged, key moves, stale stays 3); a long heir name clips at a word boundary to ≤56 and ends with an ellipsis, huge figures still fit; painter source tokens for both layouts; inscription and panel wiring tokens; SSR of the panel shows `jungen-ledger-share` for the current ledger only.
- `src/game/jungenPalette.test.ts` — the import pin for the panel expects the combined `jungenLedgerShareLine, jungenShadowTier` import.
- Existing actaDiurna pins (three lines where no ledger is set) stay green untouched.

## Limits

- No rendered browser witness: the four-line canvas drawing is pinned at source level only; no page, screenshot or glyph measurement (the macOS BTM / CDP 1006 wall, W2-HARNESS-123-01, is unchanged).
- The face line is clipped to 56 chars like all face lines. A long heir name can push the charged/billed figures off the face; the board line and the ledger panel still print the full sentence.
- The ledger panel line lives inside a closed `<details>` drawer, as the Wave 135 ledger block does.
- One cycle only: a stale ledger names no one; a fee-only son is never named (as Wave 137). The tie rule is the authored Wave 137 rule, not doctrine.

## Evidence inspected

- `src/game/jungenStory.ts:740–795`; `src/game/actaDiurna.ts:561`, `:633`, `:637`; `src/components/ImperiumWorld3DView.tsx:4347–4451`, `:8847`; `src/components/JungenOperationsPanel.tsx:51`, `:775`, `:820–823`; `src/game/jungenShare138.test.ts` (8 cases).
- `npx tsc --noEmit` → 0; focused jungenShare138 8, actaDiurna 25, jungenShare137 10, jungenLedger135 9, jungenUi 13, jungenStory 16, jungenPalette 13 pass; parity refresh → WROTE 309 files, 3309 cases, 31991 raw=lexical → `PARITY OK`; `npm test` → 309 files / 309 pass / 0 fail; fleet-manifest 3 pass; `npm run build` exit 0.
- `node scripts/gamedev-wave.mjs --wave 138 --implementation --require-synthesis --json` → exit 0 after this file and `lead-report.md`.

## Unverified

- The four-line layout has not been painted into a real canvas or looked at; type sizes and y positions are chosen from the existing three-line metrics and not measured in the face font.
- No screenshot of the panel or the face exists for this wave.

## Wave-2 task

**W2-ECON-138-01 — Witness the four-line bronze face paint and the Jungen ledger share line in a rendered browser page, and give the Cycle Ledger Digest a named heaviest-share note.**

## Confidence

**High** on the shared chooser, the face wording and the inscription branch (exact strings, null cases, first-three-line equality, key). **Medium** on the painter layout and the panel display, which rest on source-level and SSR assertions and have no rendered browser witness.

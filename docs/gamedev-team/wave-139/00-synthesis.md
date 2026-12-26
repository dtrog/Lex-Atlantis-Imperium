# Wave 139 — Synthesis: the digest names the heaviest share

Lead-solo implementation wave, 2026-12-25 (goal round 21). No seats were dispatched. It delivers the digest half of W2-ECON-138-01: after the bronze face and the ledger panel (Wave 138), the Cycle Ledger Digest now prints the same named-heaviest-share sentence the Acta Diurna board carries. It also lands the first rendered-browser witness for the digest note.

## Verdict

**PASS** — `buildCycleDigest` pushes `jungenLedgerShareLine(after)` after the per-son lines whenever the ledger is current; `jungenShare139.test.ts` adds 6 cases; 310/310 files, parity 310 files / 3315 cases / 32018 raw=lexical, tsc 0. A real Chrome render of the component (static SSR page with the built CSS, headless screenshot) shows the four ledger notes with the share line last: [docs/screenshots/wave-139-digest-heaviest-share.png](../../screenshots/wave-139-digest-heaviest-share.png).

## What landed

### The digest note (`src/components/CycleLedgerDigest.tsx:10`, `:127–130`)

After the per-son loop inside the Wave 134 ledger guard:

    const shareLine = jungenLedgerShareLine(after);
    if (shareLine) notes.push(shareLine);

It is the identical sentence the Acta board carries: `The heaviest share of the shadow's bill: Octavius heir_a — 60 DA charged of 60 DA billed.` Note order is otherwise unchanged: suspicion/chancery notes → bill → psychiatrist fee → per-son lines → heaviest share → the truncation note (only when more than 8 rows moved). Quiet, stale (another cycle) and fee-only ledgers push nothing — the same guard as the rest of the ledger block, plus the helper's own null.

### Suite (`src/game/jungenShare139.test.ts`, 180 lines, 6 cases)

- after a real `advanceGlobalCycle` of a two-son hot fixture (heats 100 / 50, 200 DA): the share sentence equals `actaDiurnaBoard(next).jungenShareLine`; it follows the bill and both son lines and is the last ledger note; digest cycle equals next cycle.
- a short purse after `settleJungenHeat` (30 DA): names `26 DA charged of 60 DA billed`, still the last note, the son line shows heir_b 4 DA charged.
- a tie keeps ledger order (heir_b first) and the share sentence appears exactly once.
- no ledger, a stale ledger, and a fee-only ledger (psychiatrist only) add no heaviest-share note; the fee-only digest still prints the fee line.
- an unpaid bill (zero charged) is still named: `0 DA charged of 60 DA billed`.
- source tokens: the import line, `const shareLine = jungenLedgerShareLine(after);`, the push after the sons loop, and the Wave 137 import pin intact.

### The rendered witness (`docs/screenshots/wave-139-digest-heaviest-share.png`, 104,630 bytes, 1280×900)

A two-son hot fixture (heir_a heat 100, heir_b heat 50, 200 DA) was advanced with the real `advanceGlobalCycle`; `buildCycleDigest(captureCycleSnapshot(state), next)` returned the four ledger notes. The real `CycleLedgerDigest` component was rendered with `react-dom/server.renderToStaticMarkup` into a temporary HTML page linked to the built `dist/assets/index-7g-6L274.css`, then screenshotted by the Chrome 159 CLI (`--headless=new --disable-gpu --no-sandbox --window-size=1280,900 --screenshot=...`; 1.7 s wall, inside the macOS BTM window). The image shows `CYCLE 2 SETTLED`, the four rows, the bill, both son lines, and the share line wrapping to two lines. A `--dump-dom` run also returned the sentence.

## Limits

- The witness is a static SSR page of the real component with the built CSS — not an AppDriver click-through and not hydrated. The `performAdvance` → `setCycleDigest` → overlay path in the live app was not driven; `Seal the Ledger` was not clicked.
- The four-line bronze Acta face was not painted in a browser this wave; Wave 138's source-only pin for it stands.
- When more than 8 rows moved, the digest's truncation note comes after the share line (the share is still the last ledger note).
- The share is printed only while `jungenCycleLedger.cycle === after.cycle`; stale and fee-only ledgers are silent (tested).
- A zero-charge son (empty purse) is still named with `0 DA charged`, as Wave 137's helper does (tested). The sentence duplicates the Acta line wording on purpose.

## Evidence inspected

- `src/components/CycleLedgerDigest.tsx:10`, `:127–130`; `src/game/jungenStory.ts:780–795`; `src/game/jungenShare139.test.ts` (6 cases).
- `npx tsc --noEmit` → 0; focused jungenShare139 6, jungenShare138 8, jungenShare137 10, jungenLedger135 9, jungenLedger134 10, actaDiurna 25 pass; parity refresh → NEW FILE `jungenShare139.test.ts` cases 6 raw 27 lexical 27, WROTE 310 files, 3315 cases, 32018 → `PARITY OK`; `npm test` → 310 files / 310 pass / 0 fail.
- Headless Chrome screenshot + `--dump-dom` returned `The heaviest share of the shadow's bill: Octavius heir_a — 60 DA charged of 60 DA billed.`
- `node scripts/gamedev-wave.mjs --wave 139 --implementation --require-synthesis --json` → exit 0 after this file and `lead-report.md`.

## Unverified

- No AppDriver / live-app end-to-end run: the digest share note is witnessed in a static SSR page only. The four-line face and the 3D citadel remain under the CDP 1006 wall (W2-HARNESS-123-01).
- Interactive behaviour (focus, Escape, the Seal the Ledger button) in the witness page was not exercised; the SSR markup has no hydration.

## Wave-2 task

**W2-ECON-139-01 — Render the four-line bronze Acta face in a real canvas and drive the digest share note through the live app's cycle advance, then screenshot both.**

## Confidence

**High** on the digest note and its six cases. **Medium** on the witness scope: it is a static SSR page of the real component, not a live-app run.

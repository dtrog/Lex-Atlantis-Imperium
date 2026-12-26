# Wave 169 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-168-01 closed.** The Overview ledger summary now says **`9 records · showing newest 8`** when more than eight records exist, instead of a bare `9 records`. `zersetzungLedgerCountLabel()` + `ZERSETZUNG_LEDGER_VISIBLE = 8` are shared by the summary and the slice. Unit test (6 cases) and updated live proof green; 314/314, tsc 0, parity OK, fleet 3/3.

## What landed

- `src/game/propagandaEngine.ts:235–245`: new `ZERSETZUNG_LEDGER_VISIBLE = 8` and `zersetzungLedgerCountLabel(total)` — unchanged wording ≤8, `N records · showing newest 8` at 9+.
- `src/components/PolityView.tsx:2292` calls the label; `:2296` slices by the shared constant; imports at `:75–77`.
- New `src/game/zersetzungLedger169.test.ts` (83 lines) — 6 cases covering the boundary, 9–30, degenerate counts and the JSX wiring.
- `tests/e2e/zersetzung-ledger-slice-proof.mjs` (225 lines) now asserts the new wording and that the bare ending is gone; screenshot `wave-169-ledger-slice-wording.png` (416,531 B); marker `WAVE169_ZERSETZUNG_LEDGER_WORDING_PROOF_OK`.
- `src/game/zersetzungOffice149.test.ts:236` updated to the shared constant; parity manifest refreshed (files=314, raw=32217).

## Evidence inspected

- `/tmp/wave169-proof2.log`: booted 13.1 s; seeded 14.1 (9 records); ledger slice 14.7 (summary `Zersetzung Ledger9 records · showing newest 8`, rows 8, visibleCycles 9→2); screenshot 15.2; marker 15.2; EXIT 0.
- `npm test` 314/314; `npm run lint` 0; parity files=314 raw=32217; fleet manifest 3/3; `wc -l` unit test 83, proof 225.
- Anchors: `propagandaEngine.ts:235–245`, `PolityView.tsx:2292,2296`, `zersetzungOffice149.test.ts:236`.

## Unverified

- The ≤8 live wording (unit only); ledgers > 9; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-169-01 — Browser-prove the eight-record boundary: with exactly eight records the ledger summary reads "8 records" with no slice note and all eight rows render; only at nine does it flip to "9 records · showing newest 8".**

## Confidence

**High** for the wording change and its nine-record proof; **Medium** for the unit-only boundary.

# Wave 169 — Synthesis: the ledger's count now names its eight-row slice

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-168-01 closed.** `zersetzungLedgerCountLabel(total)` in `src/game/propagandaEngine.ts` now returns **`9 records · showing newest 8`** once the record list exceeds the eight rows the Overview renders. At eight or fewer the wording is unchanged (`2 records`, `8 records`). The Polity ledger summary calls the helper and slices with the same shared **`ZERSETZUNG_LEDGER_VISIBLE = 8`**. New unit test `src/game/zersetzungLedger169.test.ts` (6 cases) and the updated Wave 168 ledger-slice proof pass on the live screen. 314/314 tests, tsc 0, parity OK, fleet 3/3.

## What landed

- `src/game/propagandaEngine.ts:235` — new `export const ZERSETZUNG_LEDGER_VISIBLE = 8`; `:237–245` — new `export function zersetzungLedgerCountLabel(total: number): string`: `1 record`, `2 records` … `8 records`; at 9+ `N records · showing newest 8`; negative, fractional and non-finite inputs degrade safely.
- `src/components/PolityView.tsx:2292` — the ledger summary now calls `{zersetzungLedgerCountLabel(campaign.zersetzungRecords!.length)}`; `:2296` — `slice(0, ZERSETZUNG_LEDGER_VISIBLE)`; both names imported at `:75–77`.
- New unit test `src/game/zersetzungLedger169.test.ts` (83 lines, 6 cases, consolidated marker): wording unchanged 0–8; 9/10/25 say `showing newest 8`; every count 9–30 names the slice; negative/fractional/NaN/Infinity; the Polity source calls the helper and shared constant and no longer has the old bare count; the ledger still requires records.
- `tests/e2e/zersetzung-ledger-slice-proof.mjs` (225 lines): assertions now require **`9 records · showing newest 8`** and reject the old bare ending; screenshot `docs/screenshots/wave-169-ledger-slice-wording.png` (416,531 B, 1440×900); closing marker `WAVE169_ZERSETZUNG_LEDGER_WORDING_PROOF_OK`; the wave-168 screenshot remains as history.
- Updated the one stale Wave 149 source expectation (`src/game/zersetzungOffice149.test.ts:236`): `slice(0, 8)` → `slice(0, ZERSETZUNG_LEDGER_VISIBLE)`.
- Parity manifest refreshed: files=314, raw=32217/32217, lexical=32217/32217, nameChecks=3344, problems=0. Fleet still 94 files / 78 focused; no new proof file.

## Limits

- Only the Overview ledger summary changed. Other zersetzung history limits (e.g. `ZERSETZUNG_LOG_LIMIT = 40`) are untouched.
- The browser run exercises nine records only; the ≤8 wording is unit-tested, not re-proven live in this wave.
- Seed records are synthetic; live-strike ordering and ledgers above nine records are not exercised.
- 3D-stage chips (W2-HARNESS-123-01) remain unverified.

## Evidence inspected

- `/tmp/wave169-proof2.log`: booted 13.1 s; seeded 14.1 s (records 9); ledger slice 14.7 s (`summary: Zersetzung Ledger9 records · showing newest 8`, rows 8, visibleCycles 9→2); screenshot 15.2 s; marker 15.2 s; EXIT 0.
- `npm test` 314/314 (0 fail); `npm run lint` 0; parity files=314 raw=32217; fleet manifest 3/3 (94 files / 78 focused); `wc -l` unit test 83, proof 225.
- Screenshot `wave-169-ledger-slice-wording.png`: the ledger header line reads “9 records · showing newest 8” above the 8 rendered rows.
- Anchors: `propagandaEngine.ts:235–245`; `PolityView.tsx:2292,2296`; `zersetzungLedger169.test.ts`; `zersetzungOffice149.test.ts:236`.

## Unverified

- The ≤8 live wording; ledgers above nine records; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-169-01 — Browser-prove the eight-record boundary: with exactly eight records the ledger summary reads "8 records" with no slice note and all eight rows render; only at nine does it flip to "9 records · showing newest 8".**

## Confidence

**High** for the helper, the summary wiring and the nine-record live wording; **Medium** for the ≤8 boundary because it is unit-tested, not browser-proven.

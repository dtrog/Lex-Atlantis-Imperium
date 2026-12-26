# Wave 159 — Synthesis: the Paranoid delusions summary reaches the Zersetzung Ledger

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-158-01 closed.** `tests/e2e/zersetzung-time-circle-proof.mjs` grows 305 → 358 lines: after the second Time Is a Circle the proof switches Polity → Overview, opens the Zersetzung Ledger and asserts both records and the disorder text. The ledger shows `2 records`: the newest row reads `Time Is a Circle — Octavius Vex (heir) · cycle 1` with the summary `Time Is a Circle against your kin Octavius Vex (psyche 68→36, Paranoid delusions). The Speculator's Commission adds +2 psyche.`; the older row carries the `psyche 100→68` summary. Screenshot `docs/screenshots/wave-159-zersetzung-ledger-disorder.png` (404,237 B, 1440×900). 313/313 tests, tsc 0, parity OK, fleet 3/3; no source change.

## What landed

- **Phase `overview-ledger`** (after the `-two.png` capture): click `[data-testid="polity-subtab-overview"]` → wait for `[data-testid="zersetzung-ledger"]` → open the `<details>` if closed → read rows `[data-testid^="zersetzung-record-"]`.
- Asserts: rows length 2; ledger text includes `2 record`; includes both exact summaries (`SUMMARY_ONE`, `SUMMARY_TWO`); every row names `Time Is a Circle`, `Octavius Vex (heir)` and `cycle 1`. Result: `summary: "Zersetzung Ledger2 records"`, rows 2, disorder true (`/tmp/wave159-proof1.log`).
- **Phase `ledger-shot`**: scroll the ledger to centre, `elementFromPoint` hit-test `clear`, then `docs/screenshots/wave-159-zersetzung-ledger-disorder.png` — Overview at 830 DA, cycle 1, ledger header `2 records`, both Time Is a Circle records; the first row carries `(psyche 68→36, Paranoid delusions)`.
- Marker `WAVE159_ZERSETZUNG_LEDGER_DISORDER_PROOF_OK`; EXIT 0 at 20.7 s (boot 15.0 s), `/tmp/wave159-proof1.log`.
- No change to `src/`, no unit-test file; the proof stays the same fleet entry (85 files / 69 focused).

## Limits

- Only the summary/detail text and the two rows are checked; the ledger caps at 8 records (`slice(0, 8)`) and overflow is not exercised.
- Only three of eleven office techniques are browser-proved now (Simple Sabotage, Intimidation, Time Is a Circle).
- The ledger proves the display; the disorder state itself was already asserted from the autosave in Wave 158.

## Evidence inspected

- `/tmp/wave159-proof1.log`: booted 15.0; seeded 16.1; lineage 16.7; screenshot zero 17.2; 1/2 17.3; after one 18.0; screenshot one 18.7; 2/2 18.7; after two 19.5; screenshot two 20.2; ledger 20.3 (`{"summary":"Zersetzung Ledger2 records","rows":2,"disorder":true}`); screenshot 20.7; marker 20.7.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191; fleet manifest 3/3 (85 files / 69 focused).
- Anchors: `PolityView.tsx:1655` subtab testid, `:2286` `zersetzung-ledger`, rows `zersetzung-record-<id>`; `propagandaEngine.ts:137` 30 psyche, `:128` 85 DA, `:325–330` `psycheDisorder`.

## Unverified

- The remaining eight techniques; the refusal toast for Time Is a Circle at 2/2; ledger overflow past 8 records; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-159-01 — Browser-prove Character Assassination: two clicks (90 DA each) read 2/2 and take the heir's psyche 100 → 80 → 60 into the inclusive Paranoia band.**

## Confidence

**High** for the ledger display of both Time Is a Circle records and the Paranoid delusions summary (real clicks, real Overview tab, screenshot); **Medium** for the remaining eight techniques.

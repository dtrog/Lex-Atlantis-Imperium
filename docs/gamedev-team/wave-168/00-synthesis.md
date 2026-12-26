# Wave 168 — Synthesis: the Zersetzung ledger counts nine records and renders its eight-row slice

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-167-01 closed.** A new AppDriver proof `tests/e2e/zersetzung-ledger-slice-proof.mjs` (222 lines) seeds nine Zersetzung records and opens Polity → Overview: the ledger summary reads **9 records**, yet `campaign.zersetzungRecords.slice(0, 8)` renders exactly **8 rows** — newest cycle 9 down to cycle 2 — and the oldest probe ("Ledger slice probe 8") is absent from the text. 313/313 tests, tsc 0, parity OK, fleet 3/3 (94 files / 78 focused); no source change.

## What landed

- New proof `tests/e2e/zersetzung-ledger-slice-proof.mjs` (222 lines), built from the Time Is a Circle proof: its boot/seed/helpers up to the seed-check, then new `overview` and `ledger-slice` phases.
- Seed: Speculator, heir_168 Octavius Vex, nine records `zers_168_0 … zers_168_8` (Time Is a Circle, cycle 9−i, summary `Ledger slice probe i — Time Is a Circle against your kin Octavius Vex (psyche 100−i→99−i).`), passed into `cdp.evaluate` as a `records` argument.
- Seed-check: 9 records autosaved. Overview → the `zersetzung-ledger` details opens → **rows 8**, summary `Zersetzung Ledger9 records`, visibleCycles `["9","8","7","6","5","4","3","2"]`, row i equals RECORDS[i].summary for i 0..7, row 0 cycle 9, row 7 cycle 2, `!ledger.text.includes('Ledger slice probe 8')`.
- Screenshot 1440×900: `docs/screenshots/wave-168-zersetzung-ledger-slice.png` (415,627 B), showing "9 records" and the top four rows with the list scrollbar.
- Run: EXIT 0 at 25.8 s (boot 23.3 s), `/tmp/wave168-proof2.log` → `WAVE168_ZERSETZUNG_LEDGER_SLICE_PROOF_OK`. A first run (EXIT 0, 19.4 s) left the autosave toast over the ledger; added `await dismissToast()` after the ledger wait and reran.
- Registration: fleet manifest gains `{file: zersetzung-ledger-slice-proof.mjs, kind: focused, group: civic-domus-dark-verbs}`; counts 93 → 94 total, 77 → 78 focused; `tests/e2e/README.md` counts, heading, group count and list updated; fleet manifest test 3/3.
- No `src/` change; no unit-test file changed.

## Limits

- The ledger summary reports the full array length (9 records) while the list is capped at 8 — this proof documents current behaviour, it does not change it (that is the Wave-2 task).
- The nine records are seeded, not earned by live strikes; live-order and cycles > 9 are not exercised.
- This run booted at 23.3 s and finished at 25.8 s — inside the ~30 s window but close (first run 19.4 s).
- 3D-stage chips (W2-HARNESS-123-01) remain unverified.

## Evidence inspected

- `/tmp/wave168-proof2.log`: booted 23.3; seeded 24.7 (`records: 9`); ledger slice 25.4 (`summary: Zersetzung Ledger9 records`, rows 8, visibleCycles 9→2); screenshot 25.8; marker 25.8.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191; fleet manifest 3/3 (94 files / 78 focused); `wc -l` proof 222.
- Anchors: `PolityView.tsx:2290` the full-length record count, `:2294` `campaign.zersetzungRecords!.slice(0, 8).map(…)`, `:2296–2300` the row markup; `types.ts:147–155` `ZersetzungRecord`.

## Unverified

- The next wording change (truncation honesty); ordering from live strikes; ledgers larger than nine records; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-168-01 — Make the ledger's truncation honest: when zersetzungRecords.length > 8 the Overview ledger summary must say "9 records · showing newest 8" instead of a bare "9 records", with a unit test and an updated Wave 168 proof.**

## Confidence

**High** for the slice, the count wording and the ordering (real Overview screen, 8 asserted rows, screenshot).

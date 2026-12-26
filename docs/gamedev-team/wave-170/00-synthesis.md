# Wave 170 — Synthesis: eight records stay eight — the ledger boundary holds

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-169-01 closed.** A new AppDriver proof `tests/e2e/zersetzung-ledger-boundary-proof.mjs` (225 lines) seeds **exactly eight** Zersetzung records and reads the Overview ledger: the summary is exactly **`Zersetzung Ledger8 records`** with no `showing newest` slice note, **8 rows** render, and the oldest record (**cycle 1**, `Ledger boundary probe 7`) is still inside the list. Wave 169's proof supplies the nine-record side (`9 records · showing newest 8`). 314/314 tests, tsc 0, parity OK, fleet 3/3 (95 files / 79 focused).

## What landed

- New proof `tests/e2e/zersetzung-ledger-boundary-proof.mjs` (225 lines), cloned from the Wave 169 ledger-slice proof: same boot, seed dialog, Polity → Overview opening.
- Seed: Speculator, heir_170 Octavius Vex, **eight** records `zers_170_0 … zers_170_7`, cycle `8 − i`, summary `Ledger boundary probe i — Time Is a Circle against your kin Octavius Vex (psyche 100−i→99−i).`
- Assertions: summary equality `Zersetzung Ledger8 records`; `!ledger.text.includes('showing newest')`; `!ledger.text.includes('9 records')`; **rows 8**; row i equals RECORDS[i].summary for all eight (no drops at the boundary); row 0 cycle 8; row 7 cycle 1; `ledger.text.includes('Ledger boundary probe 7')`; visibleCycles `8→1`.
- Screenshot 1440×900: `docs/screenshots/wave-170-ledger-eight-records.png` (416,998 B) — header line `8 records`, no slice note, rows 8 → 5 in view.
- Run: EXIT 0 at 21.8 s (boot 19.2 s), `/tmp/wave170-proof1.log` → `WAVE170_ZERSETZUNG_LEDGER_BOUNDARY_PROOF_OK`.
- Registration: fleet manifest gains `{file: zersetzung-ledger-boundary-proof.mjs, kind: focused, group: civic-domus-dark-verbs}`; counts 94 → 95 total, 78 → 79 focused; `tests/e2e/README.md` inventory, heading, group count (49) and list updated; fleet manifest test 3/3.
- No `src/` change; no unit-test change.

## Limits

- Only the ≤8 boundary is exercised live here; the nine-record flip is from Wave 169's proof (not re-run this round).
- The records are seeded, not landed by a live strike; the flip from eight to nine in one session is not exercised.
- This run booted at 19.2 s and finished at 21.8 s — inside the ~30 s Chrome BTM window but not fast.
- 3D-stage chips (W2-HARNESS-123-01) remain unverified.

## Evidence inspected

- `/tmp/wave170-proof1.log`: booted 19.2 s; seeded 20.5 s (records 8); ledger boundary 21.4 s (`summary: Zersetzung Ledger8 records`, rows 8, visibleCycles `8→1`); screenshot 21.8 s; marker 21.8 s; EXIT 0.
- `npm test` 314/314 (0 fail); `npm run lint` 0; parity files=314 raw=32217; fleet manifest 3/3 (95 files / 79 focused); `wc -l` proof 225.
- Screenshot `wave-170-ledger-eight-records.png`: the ledger header reads “8 records”, no slice note; top rows show cycles 8 → 5.
- Anchors: `PolityView.tsx:2292` label, `:2296` slice; `propagandaEngine.ts:235–245` `ZERSETZUNG_LEDGER_VISIBLE` / `zersetzungLedgerCountLabel`.

## Unverified

- The ≤8 live wording for counts below 8 (unit only); a live eight → nine flip; ledgers above nine records; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-170-01 — Browser-prove the ledger flip at the boundary: from the eight-record state (summary "8 records"), one landed Simple Sabotage in cycle 1 flips the summary to "9 records · showing newest 8" and pushes the oldest boundary probe out of the 8-row slice.**

## Confidence

**High** for the eight-record boundary rendering and wording (real Overview screen, exact summary equality, all 8 rows asserted); **Medium** for the nine side because it rests on Wave 169's separate run.

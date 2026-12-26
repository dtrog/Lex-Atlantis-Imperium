# Wave 171 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-170-01 closed.** Extended the boundary proof: from exactly eight records (summary `Zersetzung Ledger8 records`), one landed Simple Sabotage (45 DA, cycle 1) → count line 2/2, 9 records in the autosave, ledger summary **`Zersetzung Ledger9 records · showing newest 8`**, 8 rows, new record first, oldest probe 7 gone. 314/314, tsc 0, parity OK, fleet 3/3.

## What landed

- `tests/e2e/zersetzung-ledger-boundary-proof.mjs` 225 → 365 lines; flips after the WAVE170 marker on the same seed (heir_170 Octavius Vex, probes cycles 8→1).
- flip-lineage → House & Heirs → open heir details (count 1/2 before the strike); flip-strike clicks Simple Sabotage → count 2/2 → autosave 9 records: `zers_1_8` first (summary `Simple Sabotage against your kin Octavius Vex (psyche 100→90). The Speculator's Commission adds +2 psyche.`), `zers_170_7` last; psyche 90, affinity 20, mood Rebellious, dinarii 955.
- flip-ledger: summary exactly `Zersetzung Ledger9 records · showing newest 8`; rows 8; row 0 = new record; rows 1–7 = probes 0–6; visibleCycles [1,8,7,6,5,4,3,2]; probe 7 absent, probe 6 present.
- Screenshot `docs/screenshots/wave-171-ledger-eight-to-nine-flip.png` (429,617 B); EXIT 0 at 18.6 s (boot 14.5 s) → `WAVE171_ZERSETZUNG_LEDGER_FLIP_PROOF_OK`, `/tmp/wave171-proof1.log`.
- No `src/` change; fleet entry unchanged (95 total / 79 focused); fleet test 3/3.

## Evidence inspected

- `/tmp/wave171-proof1.log` lines: boundary 16.3 s; flip line 16.9 s (1/2); count 2/2; flip state 18.0 s (records 9, first zers_1_8, last zers_170_7, psyche 90, dinarii 955); flip ledger 18.2 s; screenshot 18.6 s; marker 18.6 s.
- `npm test` 314/314; `npm run lint` 0; parity OK; fleet 3/3; `wc -l` 365. Anchors: `propagandaEngine.ts:658,669,235–245`; `PolityView.tsx:2292,2296`.

## Unverified

- Other techniques/targets flipping the label; reload persistence of the flipped ledger; ledgers above nine; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-171-01 — Browser-prove the flipped ledger survives a reload: after the eight→nine flip, a fresh session (Load Autosave) still reads "9 records · showing newest 8", with the Simple Sabotage record first and boundary probe 7 still out of the slice.**

## Confidence

**High** for the flip; **Medium** for other technique/target coverage.

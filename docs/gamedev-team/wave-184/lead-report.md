# Wave 184 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-183-01 closed.** A fresh focused proof seeded at the Wave 183 end state (cycle 4, 14 records, count line 1/2, psyche 40, Paranoid delusions, affinity -80, 862 DA) lands a second Simple Sabotage: the count line reads 2/2, psyche 40 → 30 (still Paranoid delusions), a third click is refused, and the ledger flips to `Zersetzung Ledger15 records · showing newest 8`. 314/314, tsc 0, parity OK, fleet 3/3.

## What landed

- New focused proof `tests/e2e/zersetzung-cycle-four-cap-complete-proof.mjs` (447 lines): boot → Save → seed → Load Autosave → seed-check → Polity → Domus & Lineage → heir Zersetzung details → count 1/2 + Speculator edge → click Simple Sabotage → count 2/2 → autosave → screenshot → Overview ledger → screenshot → back to heir → third click → two-strikes toast → screenshot → marker.
- Second strike state: cycle 4, dinarii 817 (862 − 45), records 15, thisCycle 3, heirThisCycle 2, first `zers_4_14`, last `zers_170_7`, psyche 30, disorder `Paranoid delusions`, affinity -100, mood Rebellious.
- New summary: `Simple Sabotage against your kin Octavius Vex (psyche 40→30, Paranoid delusions). The Speculator's Commission adds +2 psyche.`
- Ledger: `Zersetzung Ledger15 records · showing newest 8`, 8 rows = new strike, 50→40, 60→50, 70→60, 80→70, 90→80, 100→90, boundary probe 0; cycles 4,4,3,3,2,2,1,8; probe 1 leaves the slice, probe 0 stays.
- Third click refused: toast names Octavius Vex and the two-strikes cap; dinarii 817, records 15, thisCycle 3, heirThisCycle 2, firstId `zers_4_14`, psyche 30, disorder Paranoid delusions, count still 2/2.
- Screenshots: wave-184-heir-count-2of2.png (515,727 B), wave-184-ledger-fifteen-records.png (441,092 B), wave-184-heir-third-refused.png (516,013 B). Fleet: 103 total / 87 focused; README 103 files, 87 focused, civic group 57. No src change.

## Evidence inspected

- /tmp/wave184-proof2.log EXIT 0 at 12.9 s (boot 8.9 s) → WAVE184_ZERSETZUNG_CYCLE_FOUR_CAP_COMPLETE_PROOF_OK: seeded 9.8; count before strike 10.4; flipped 10.4; deed 11.4; strike state 11.4; screenshot 11.8; strike ledger 12.0; screenshot 12.4; count before third click 12.5; refused 12.6; screenshot 12.9.
- npm test 314/314; npm run lint 0; parity OK (314 files / 32217); fleet-manifest.test 3/3; wc -l 447.

## Unverified

- The reload survival of the cycle-4 2/2 cap and the next cycle's reset; other targets or techniques; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-184-01 — Browser-prove the reloaded cycle-4 cap holds: after Quick Resume, the heir count line still reads 2/2, a further Simple Sabotage click is refused, and the ledger still reads "15 records · showing newest 8".**

## Confidence

**High** that the cycle-4 cap completes at 40 → 30 and the third click is refused; **Medium** for the broader loop because the seed is direct and one technique on one heir is exercised.

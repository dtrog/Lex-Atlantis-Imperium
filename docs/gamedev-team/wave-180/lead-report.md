# Wave 180 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-179-01 closed.** A fresh focused proof seeded at the Wave 179 end state (cycle 3, 12 records, 1/2, psyche 60, affinity -40, 908 DA) lands a second Simple Sabotage: count line 2/2, psyche 60 → 50 still in `Paranoia`, ledger `Zersetzung Ledger13 records · showing newest 8` with the new record first, and a third click is refused by the two-strikes toast without touching the autosave. 314/314, tsc 0, parity OK, fleet 3/3.

## What landed

- New focused proof `tests/e2e/zersetzung-cycle-three-cap-complete-proof.mjs` (429 lines): boot → seed → Load Autosave → seed-check → Polity → Domus & Lineage → heir Zersetzung details → count 1/2 + edge → click Simple Sabotage → count 2/2 → autosave record → deed skipped → state asserts → screenshot → Overview ledger asserts → screenshot → lineage again → third click refused → state unchanged → screenshot.
- After the second strike: records 13 (new `zers_3_12` first, `zers_170_7` last), thisCycle 3, heirThisCycle 2, psyche 50, disorder Paranoia, affinity -60, mood Rebellious, dinarii 863, count `Strikes this cycle: 2/2 — the next strike is refused until the next cycle.`
- New summary: `Simple Sabotage against your kin Octavius Vex (psyche 60→50, Paranoia). The Speculator's Commission adds +2 psyche.`
- Ledger rows: 60→50, 70→60, 80→70, 90→80, 100→90, probes 0..2 (cycles 3,3,2,2,1,8,7,6); probe 3 out, probe 2 in.
- Third click: toast `Octavius Vex has already been worked 2 times this cycle — the shadow leaves the target in peace until the next cycle.`, dinarii 863, records 13, thisCycle 3, heirThisCycle 2, psyche 50, disorder Paranoia, count 2/2 — unchanged.
- Screenshots: wave-180-heir-count-2of2.png (515,775 B), wave-180-ledger-thirteen-records.png (438,038 B), wave-180-heir-third-refused.png (516,096 B). Fleet: 100 total / 84 focused; README updated. No src change.

## Evidence inspected

- /tmp/wave180-proof1.log EXIT 0 at 12.8 s (boot 8.8 s) → WAVE180_ZERSETZUNG_CYCLE_THREE_CAP_COMPLETE_PROOF_OK: seeded 9.7; count before strike 10.2; 2/2 10.2; deed 11.3; strike state 11.3; screenshot 11.7; ledger 11.9; screenshot 12.3; count before third 12.5; refused 12.5; screenshot 12.8.
- npm test 314/314; npm run lint 0; parity OK (314 files / 32217); fleet-manifest.test 3/3; wc -l 429.
- Anchors: propagandaEngine.ts:187–197, :325–330, :602, :669; PolityView.tsx:2292, 2296; App.tsx:808–813.

## Unverified

- A reload after the completed cycle-3 cap; the cycle-4 reset; other targets or techniques; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-180-01 — Browser-prove the reloaded cycle-3 cap holds: after Quick Resume, the heir count line still reads 2/2, a further Simple Sabotage click is refused, and the ledger still reads "13 records · showing newest 8".**

## Confidence

**High** that the cycle-3 cap completes on the second strike and refuses the third; **Medium** for the broader loop because the seed is direct and only one target/technique is exercised.

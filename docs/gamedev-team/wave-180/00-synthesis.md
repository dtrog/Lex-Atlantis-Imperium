# Wave 180 — Synthesis: the cycle-3 cap completes

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-179-01 closed.** A fresh focused proof seeded at the Wave 179 end state (cycle 3, 12 records, 1/2, psyche 60, affinity -40, 908 DA) lands a second Simple Sabotage: the count line reads `Strikes this cycle: 2/2 — the next strike is refused until the next cycle.`, psyche 60 → 50 still in `Paranoia`, the ledger becomes `Zersetzung Ledger13 records · showing newest 8` with the new record first, and a third click is refused by the two-strikes toast. 314/314, tsc 0, parity OK, fleet 3/3.

## What landed

- New focused proof `tests/e2e/zersetzung-cycle-three-cap-complete-proof.mjs` (429 lines), seeded at the Wave 179 end state: cycle 3, 12 records (STRIKE3 zers_3_11, STRIKE2 zers_2_10, RESET_STRIKE zers_2_9, FLIP zers_1_8, probes 0..7 with probes 5 and 6 agent), thisCycle 2 (one heir strike + one agent probe), heirThisCycle 1, psyche 60, disorder Paranoia, affinity -40, mood Rebellious, 908 DA.
- A second landed Simple Sabotage (45 DA): count line 2/2 + the Speculator edge; psyche 60 → 50, disorder stays `Paranoia`; affinity -40 → -60; dinarii 908 → 863; records 12 → 13 (new `zers_3_12` first); thisCycle 3, heirThisCycle 2.
- New summary exactly: `Simple Sabotage against your kin Octavius Vex (psyche 60→50, Paranoia). The Speculator's Commission adds +2 psyche.`
- Ledger: `Zersetzung Ledger13 records · showing newest 8`, 8 rows = new 60→50 strike, 70→60, 80→70, 90→80, 100→90, then boundary probes 0..2; row cycles 3,3,2,2,1,8,7,6; probe 3 leaves the slice, probe 2 stays.
- Third click is refused: toast `Octavius Vex has already been worked 2 times this cycle — the shadow leaves the target in peace until the next cycle.`; dinarii 863, records 13, thisCycle 3, heirThisCycle 2, psyche 50, disorder Paranoia and count 2/2 are all unchanged.
- Screenshots: wave-180-heir-count-2of2.png (515,775 B), wave-180-ledger-thirteen-records.png (438,038 B), wave-180-heir-third-refused.png (516,096 B).
- Fleet registration: `zersetzung-cycle-three-cap-complete-proof.mjs` added (`civic-domus-dark-verbs`); counts 100 total / 84 focused; README 100 files, 84 focused proofs, civic group 54. No src change.

## Limits

- The seed reproduces the Wave 179 end state directly (cycle 3, 12 records, 1/2); it does not replay the earlier strike, reload or cycle-advance chain.
- One heir, one technique, one cycle. The reload after this cap and the cycle-4 reset are not yet exercised; 3D-stage chips remain unverified (W2-HARNESS-123-01).

## Evidence inspected

- /tmp/wave180-proof1.log EXIT 0 first try at 12.8 s (boot 8.8 s) → WAVE180_ZERSETZUNG_CYCLE_THREE_CAP_COMPLETE_PROOF_OK: seeded 9.7; count before strike 10.2; 2/2 10.2; deed 11.3; strike state 11.3; screenshot 11.7; ledger 11.9; screenshot 12.3; count before third 12.5; refused 12.5; screenshot 12.8.
- After-strike state: records 13, first zers_3_12, last zers_170_7, psyche 50, disorder Paranoia, affinity -60, dinarii 863, count 2/2, thisCycle 3, heirThisCycle 2.
- Refusal state is unchanged: dinarii 863, records 13, thisCycle 3, heirThisCycle 2, psyche 50, disorder Paranoia, count 2/2.
- npm test 314/314; npm run lint 0; parity OK (314 files / 32217); fleet-manifest.test 3/3; wc -l 429.
- Anchors: propagandaEngine.ts:187–197 (Speculator +2), :325–330 (psycheDisorder), :602 (summary template), :669 (record prepend); PolityView.tsx:2292, 2296; App.tsx:808–813 (toast 4200 ms).

## Unverified

- A reload after this completed cycle-3 cap; the cycle-4 reset; other techniques or targets; the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-180-01 — Browser-prove the reloaded cycle-3 cap holds: after Quick Resume, the heir count line still reads 2/2, a further Simple Sabotage click is refused, and the ledger still reads "13 records · showing newest 8".**

## Confidence

**High** that the cycle-3 cap completes with the second strike and refuses the third; **Medium** for the broader loop because the seed is direct and only one technique/target is exercised.

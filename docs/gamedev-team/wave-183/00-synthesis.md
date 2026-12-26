# Wave 183 — Synthesis: the cycle-4 reset reopens the strike at 50 → 40

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-182-01 closed.** A fresh focused proof seeded at the Wave 182 end state (cycle 4, 13 records, count line 0/2, psyche 50, Paranoia, affinity -60, 907 DA) lands one Simple Sabotage: the count line reads 1/2, psyche 50 → 40, the disorder deepens to Paranoid delusions, and the ledger flips to `Zersetzung Ledger14 records · showing newest 8`.

## What landed

- New focused proof `tests/e2e/zersetzung-cycle-four-strike-proof.mjs` (378 lines): boot → Save → seed → Load Autosave → seed-check → Polity → Domus & Lineage → heir Zersetzung details → count 0/2 + Speculator edge → click Simple Sabotage → count 1/2 → autosave → screenshot → Overview ledger → screenshot → marker.
- After the strike: cycle 4, dinarii 907 → 862, records 13 → 14, thisCycle 2, heirThisCycle 1, first `zers_4_13`, last `zers_170_7`, psyche 50 → 40, disorder `Paranoid delusions`, affinity -60 → -80, mood Rebellious, count `Strikes this cycle: 1/2 — 1 left this cycle.` + `Speculator's Commission: +2 psyche on this strike.`
- New summary: `Simple Sabotage against your kin Octavius Vex (psyche 50→40, Paranoid delusions). The Speculator's Commission adds +2 psyche.`
- Ledger: `Zersetzung Ledger14 records · showing newest 8`, 8 rows = new strike, 60→50, 70→60, 80→70, 90→80, 100→90, boundary probes 0..1; cycles 4,3,3,2,2,1,8,7; probe 2 leaves the slice, probe 1 stays.
- Screenshots: wave-183-heir-strike-cycle4.png (514,954 B), wave-183-ledger-fourteen-records.png (439,820 B).
- Fleet registration: `zersetzung-cycle-four-strike-proof.mjs` (civic-domus-dark-verbs); counts 102 total / 86 focused; README 102 files, 86 focused proofs, civic group 56. No src change.

## Limits

- The seed reproduces the Wave 182 end state directly (cycle 4, 13 records, 0/2); it does not replay the earlier strike chain.
- One heir, one technique, one cycle, one landed strike. The second cycle-4 strike (2/2) and third-click refusal are not yet exercised; 3D-stage chips remain unverified (W2-HARNESS-123-01).
- Boundary probe 4 remains an agent probe from Wave 182, so the cycle-4 count starts at 0 heir strikes.

## Evidence inspected

- /tmp/wave183-proof2.log EXIT 0 first try at 11.7 s (boot 8.2 s) → WAVE183_ZERSETZUNG_CYCLE_FOUR_STRIKE_PROOF_OK: seeded 9.1; count before strike 9.6; heir count flipped 9.6; deed after strike 10.7; strike state 10.7; screenshot 11.1; strike ledger 11.3; screenshot 11.7.
- Strike state: records 14, first zers_4_13, last zers_170_7, psyche 40, disorder Paranoid delusions, affinity -80, dinarii 862.
- Strike ledger: summary `Zersetzung Ledger14 records · showing newest 8`, rows 8, visibleCycles [4,3,3,2,2,1,8,7].
- npm test 314/314; npm run lint 0; parity OK (314 files / 32217); fleet-manifest.test 3/3; wc -l 378.

## Unverified

- The second cycle-4 strike (2/2, psyche 40 → 30) and the third-click refusal; other techniques or targets; the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-183-01 — Browser-prove the cycle-4 cap completes: from 1/2, a second landed Simple Sabotage reads 2/2, takes psyche 40 → 30 (still Paranoid delusions), a third click is refused, and the ledger flips to "15 records · showing newest 8".**

## Confidence

**High** that the cycle-4 reset reopens the heir strike and lands the Paranoid delusions band; **Medium** for the broader loop because the seed is direct and one technique on one heir is exercised.

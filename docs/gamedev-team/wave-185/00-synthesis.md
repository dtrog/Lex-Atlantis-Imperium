# Wave 185 — Synthesis: the reloaded cycle-4 cap holds after Quick Resume

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-184-01 closed.** A fresh focused proof seeded at the Wave 184 end state (cycle 4, 15 records, count line 2/2, psyche 30, Paranoid delusions, affinity -100, 817 DA) reloads through Quick Resume: the count line still reads `Strikes this cycle: 2/2 — the next strike is refused until the next cycle.` + Speculator edge, a further Simple Sabotage click is refused by the two-strikes toast, and the ledger still reads `Zersetzung Ledger15 records · showing newest 8`.

## What landed

- New focused proof `tests/e2e/zersetzung-cycle-four-reload-proof.mjs` (414 lines): boot → Save → seed → Load Autosave → seed-check → reload → Quick Resume → reloaded-state → reloaded-ledger → screenshot → reloaded-lineage → reloaded-heir-open → count 2/2 + edge → screenshot → reloaded-refused (toast) → screenshot → marker.
- Reloaded state: cycle 4, dinarii 817, records 15, thisCycle 3, heirThisCycle 2, first `zers_4_14`, last `zers_170_7`, first summary the 40→30 record, psyche 30, disorder `Paranoid delusions`, affinity -100, mood Rebellious.
- Ledger: `Zersetzung Ledger15 records · showing newest 8`, 8 rows = 40→30, 50→40, 60→50, 70→60, 80→70, 90→80, 100→90, boundary probe 0; cycles 4,4,3,3,2,2,1,8; probe 1 out, probe 0 in.
- Refusal: toast names Octavius Vex and the two-strikes cap; no state change (dinarii 817, records 15, thisCycle 3, heirThisCycle 2, firstId `zers_4_14`, psyche 30, disorder Paranoid delusions, count still 2/2).
- Screenshots: wave-185-heir-2of2-after-reload.png (515,421 B), wave-185-ledger-after-reload.png (435,759 B), wave-185-refused-after-reload.png (515,596 B).
- Fleet registration: `zersetzung-cycle-four-reload-proof.mjs` (civic-domus-dark-verbs); counts 104 total / 88 focused; README 104 files, 88 focused proofs, civic group 58. No src change.

## Limits

- The seed reproduces the Wave 184 end state directly (cycle 4, 15 records, 2/2); it does not replay the earlier strike chain.
- One heir, one technique, one reload path. The cycle-5 reset after this reload and other targets or techniques are not yet exercised; 3D-stage chips remain unverified (W2-HARNESS-123-01).

## Evidence inspected

- /tmp/wave185-proof1.log EXIT 0 at 15.4 s (boot 10.0 s) → WAVE185_ZERSETZUNG_CYCLE_FOUR_RELOAD_PROOF_OK: seeded 10.9; reloaded 11.6; reloaded state 12.2; reloaded ledger 14.1; screenshot 14.5; reloaded count line 14.6; screenshot 15.0; reloaded refusal 15.0; screenshot 15.4.
- Reloaded ledger: `Zersetzung Ledger15 records · showing newest 8`, rows 8, visibleCycles [4,4,3,3,2,2,1,8].
- npm test 314/314; npm run lint 0; parity OK (314 files / 32217); fleet-manifest.test 3/3; wc -l 414.

## Unverified

- The cycle-5 reset after this reload; other techniques or targets; the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-185-01 — Browser-prove the reloaded cycle-4 cap clears on the next cycle: advance from cycle 4 to 5, the heir count line reads 0/2 again, and the ledger still reads "15 records · showing newest 8".**

## Confidence

**High** that the reloaded cycle-4 cap holds after Quick Resume and the refusal costs nothing; **Medium** for the broader loop because the seed is direct and one technique on one heir is exercised.

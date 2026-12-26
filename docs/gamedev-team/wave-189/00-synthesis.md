# Wave 189 — Synthesis: the reloaded cycle-5 cap holds at Mental breakdown

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-188-01 closed.** After Quick Resume from the Wave 188 end state, the heir count line still reads `Strikes this cycle: 2/2 — the next strike is refused until the next cycle.` with the Speculator edge, a further Simple Sabotage click is refused by the two-strikes toast without touching the autosave, and the Overview ledger still reads `Zersetzung Ledger17 records · showing newest 8`.

## What landed

- New focused proof `tests/e2e/zersetzung-cycle-five-reload-proof.mjs` (428 lines), built from the cycle-4 reload proof; seeds cycle 5, 771 DA, 17 records (new STRIKE7_RECORD zers_5_15 30→20, STRIKE8_RECORD zers_5_16 20→10, then the cycle 4→1 chain and boundary probes), heir Octavius Vex psyche 10, disorder Mental breakdown, affinity −100, mood Rebellious, thisCycle 3, heirThisCycle 2.
- After Quick Resume: cycle 5, dinarii 771, records 17, thisCycle 3, heirThisCycle 2, firstId `zers_5_16` (20→10 summary), lastId `zers_170_7`, psyche 10, disorder Mental breakdown, affinity −100, mood Rebellious.
- Reloaded ledger: summary `Zersetzung Ledger17 records · showing newest 8`; 8 rows = 20→10, 30→20, 40→30, 50→40, 60→50, 70→60, 80→70, 90→80; cycles 5,5,4,4,3,3,2,2; all boundary probe text is out of the slice.
- Reloaded count line 2/2 + `Speculator's Commission: +2 psyche on this strike.`. A further Simple Sabotage click → two-strikes toast; autosave unchanged (dinarii 771, records 17, thisCycle 3, heirThisCycle 2, firstId zers_5_16, psyche 10, Mental breakdown, count 2/2).
- Registered `fleet-manifest.json` / `tests/e2e/README.md`: 107 total / 91 focused, Civic group 61. Screenshots: wave-189-heir-2of2-after-reload.png (515,377 B), wave-189-ledger-after-reload.png (436,623 B), wave-189-refused-after-reload.png (515,638 B).

## Limits

- The seed replays the Wave 188 end state directly; one heir, one technique, one reload path.
- Cycle 6 reset after this reload is not yet exercised; the asylum commitment at psyche 0 and 3D-stage chips remain unverified (W2-HARNESS-123-01).

## Evidence inspected

- /tmp/wave189-proof1.log EXIT 0 at 14.3 s (boot 9.0 s) → WAVE189_ZERSETZUNG_CYCLE_FIVE_RELOAD_PROOF_OK: seeded 10.0; reloaded 10.7; reloaded state 11.3; reloaded ledger 13.0; screenshot 13.4; reloaded count line 13.5; screenshot 13.9; reloaded refusal 13.9; screenshot 14.3.
- Reloaded state: {cycle:5, dinarii:771, records:17, first:'zers_5_16', last:'zers_170_7', psyche:10, disorder:'Mental breakdown', affinity:-100}; reloaded ledger rows 8, visibleCycles ['5','5','4','4','3','3','2','2'].
- npm test 314/314; npm run lint 0; parity OK (314 files / 32217); fleet-manifest.test 3/3; wc -l 428.

## Unverified

- Cycle 6 after the reload; psyche 0/asylum commitment; other targets/techniques; the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-189-01 — Browser-prove the reloaded cycle-5 cap clears on the next cycle: advance from cycle 5 to 6, the heir count line reads 0/2 again, and the ledger still reads "17 records · showing newest 8".**

## Confidence

**High** that the reloaded cycle-5 2/2 cap and ledger survive Quick Resume; **Medium** for the broader loop because the seed is direct and one heir/technique is exercised.

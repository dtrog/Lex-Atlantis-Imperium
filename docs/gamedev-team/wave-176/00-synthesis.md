# Wave 176 — Synthesis: the cycle-2 cap completes

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-175-01 closed.** One landed Simple Sabotage in cycle 2 takes the heir from 1/2 to 2/2: psyche 80 → 70, affinity 0 → -20, dinarii 954 → 909, records 11 (new zers_2_10 first), and a third click is refused by the two-strikes toast. 314/314, tsc 0, parity OK, fleet 3/3.

## What landed

- New focused proof `tests/e2e/zersetzung-cycle-two-cap-complete-proof.mjs` (401 lines), seeded directly in the exact Wave 175 end state: cycle 2, 10 records (`zers_2_9`, `zers_1_8`, probes 0..7), count line 1/2, psyche 80, affinity 0, 954 DA.
- Strike: count 2/2 with the Speculator edge; psyche 70; affinity -20; dinarii 909; records 11; thisCycle 3; heirThisCycle 2; summary `Simple Sabotage against your kin Octavius Vex (psyche 80→70). The Speculator's Commission adds +2 psyche.`
- Ledger: `Zersetzung Ledger11 records · showing newest 8`, 8 rows: new strike, 90→80 strike, 100→90 flip, probes 0–4; cycles `2,2,1,8,7,6,5,4`; probe 5 out.
- Refusal: third click → toast `Octavius Vex has already been worked 2 times this cycle — the shadow leaves the target in peace until the next cycle.`; dinarii 909, records 11, psyche 70, count 2/2 unchanged.
- Screenshots: wave-176-heir-count-2of2.png, wave-176-ledger-eleven-records.png, wave-176-heir-third-refused.png.
- Fleet: fleet-manifest.json 96 total / 80 focused; tests/e2e/README.md 96 files, 80 focused proofs, civic group 50. No src change.

## Limits

- A fresh proof seeds cycle 2 directly instead of replaying the 25.5 s Wave 175 ledger-boundary proof; the seeded shape is the exact autosave values asserted there.
- The proof covers one heir, one technique (Simple Sabotage), one cycle advance. Cycle 3, other techniques/targets, quick resume after this second strike and the 3D-stage chips remain unproven.

## Evidence inspected

- /tmp/wave176-proof1.log: EXIT 0 at 24.4 s (boot 19.5 s) → WAVE176_ZERSETZUNG_CYCLE_TWO_CAP_COMPLETE_PROOF_OK. seed 20.8; count 1/2 21.5; 2/2 21.6; state 22.6; screenshot 23.0; ledger 23.2; screenshot 23.7; refusal 23.9; screenshot 24.4.
- npm test 314/314; npm run lint 0; node scripts/test-parity.mjs files=314 raw=32217 PARITY OK; fleet-manifest.test 3/3; node --check 401 lines.
- Anchors: propagandaEngine.ts:172–180 (cycle strike counter), :235–245 (zersetzungLedgerCountLabel), :669 (prepend + slice); PolityView.tsx:2292,2296.

## Unverified

- Cycle 3 after the completed cap; other techniques or targets; quick resume after this second strike; the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-176-01 — Browser-prove the cycle-2 cap closes a reload: after Quick Resume, the heir count line still reads 2/2 and a further Simple Sabotage click is refused, while the eleven-record ledger still shows "11 records · showing newest 8".**

## Confidence

**High** for the cycle-2 cap completing; **Medium** for the broader Zersetzung loop (11/11 techniques browser-proved on the heir, cycles, targets).

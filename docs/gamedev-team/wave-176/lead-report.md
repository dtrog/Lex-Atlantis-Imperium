# Wave 176 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-175-01 closed.** A fresh proof seeded at the Wave 175 cycle-2 state (1/2, psyche 80, 954 DA) lands a second Simple Sabotage → 2/2, psyche 70, 909 DA, 11 records (new zers_2_10 first); a third click is refused by the two-strikes toast. 314/314, tsc 0, parity OK, fleet 3/3.

## What landed

- New focused proof `tests/e2e/zersetzung-cycle-two-cap-complete-proof.mjs` (401 lines), seeded directly in cycle 2 with the ten records the Wave 175 proof left behind (START_RECORDS = [zers_2_9, zers_1_8, probes 0..7]).
- Before the strike: count line `Strikes this cycle: 1/2 — 1 left this cycle.` with the Speculator edge, thisCycle 2, heirThisCycle 1, psyche 80, affinity 0, mood Rebellious.
- One Simple Sabotage (45 DA): count `Strikes this cycle: 2/2 — the next strike is refused until the next cycle.`, psyche 80 → 70, affinity 0 → -20, dinarii 954 → 909, records 10 → 11 (new `zers_2_10` first), thisCycle 3, heirThisCycle 2; summary `Simple Sabotage against your kin Octavius Vex (psyche 80→70). The Speculator's Commission adds +2 psyche.`
- Ledger: `Zersetzung Ledger11 records · showing newest 8`, 8 rows (new strike, 90→80 strike, 100→90 flip, probes 0–4), cycles `2,2,1,8,7,6,5,4`; probe 5 leaves the slice.
- Third click: toast "Octavius Vex has already been worked 2 times this cycle — the shadow leaves the target in peace until the next cycle."; dinarii 909, records 11, thisCycle 3, heirThisCycle 2, psyche 70, count line 2/2 unchanged.
- Screenshots `docs/screenshots/wave-176-heir-count-2of2.png` (515,762 B), `wave-176-ledger-eleven-records.png` (434,417 B), `wave-176-heir-third-refused.png` (515,951 B); EXIT 0 at 24.4 s (boot 19.5 s) → `WAVE176_ZERSETZUNG_CYCLE_TWO_CAP_COMPLETE_PROOF_OK`, `/tmp/wave176-proof1.log`.
- Registered in fleet-manifest.json + tests/e2e/README.md (96 files / 80 focused); no `src/` change.

## Evidence inspected

- `/tmp/wave176-proof1.log`: seeded 20.8 s; count before second strike 21.5 s; 2/2 21.6 s; strike two state 22.6 s; screenshot 23.0 s; ledger 23.2 s; ledger screenshot 23.7 s; third click refused 23.9 s; refused screenshot 24.4 s; marker 24.4 s.
- `npm test` 314/314; `npm run lint` 0; parity OK; fleet manifest test 3/3; `wc -l` 401. Anchors: `propagandaEngine.ts:172–180,235–245,669`; `PolityView.tsx:2292,2296`.

## Unverified

- Cycle 3 after the completed cap; other techniques / targets; quick resume after this second strike; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-176-01 — Browser-prove the cycle-2 cap closes a reload: after Quick Resume, the heir count line still reads 2/2 and a further Simple Sabotage click is refused, while the eleven-record ledger still shows "11 records · showing newest 8".**

## Confidence

**High** for the cycle-2 cap completing; **Medium** for broader coverage.

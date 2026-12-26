# Wave 196 — Synthesis: the cycle-7 care survives a reload

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict
**PASS — W2-ZERSETZUNG-195-01 closed.** After the cycle-7 second care, a third Quick Resume keeps every value: psyche 60, criminalRecord 0, lastCareCycle 7, psychState steady, ethicalScore 40, 198 DA, 18 records and one asylum inmate. The asylum card still reads `psyche 60 · Steady — no arena effect`, and REHABILITATE stays disabled with `Already received care this cycle.`.

## What landed
- Extended `tests/e2e/zersetzung-asylum-reload-proof.mjs` 870 → 938 lines with care7-reload, care7-reloaded-state, care7-reloaded-asylum and care7-reloaded-asylum-shot after the Wave 195 marker. New const SHOT_RECARED_RELOAD_196 = `wave-196-asylum-recare-after-reload.png`; final marker `WAVE196_ZERSETZUNG_ASYLUM_CYCLE_SEVEN_CARE_RELOAD_PROOF_OK`.
- After the reload: cycle 7, dinarii 198, records 18, ethicalScore 40, asylumCount 1; inmate psyche 60, criminalRecord 0, lastCareCycle 7, psychState steady, disorder Mental breakdown, committedCycle 6, hasSnapshot true, institutionalized true, enslaved false, tortured false.
- UI after the reload: data-psych-state steady, text `psyche 60 · Steady — no arena effect`, REHABILITATE disabled, title `Already received care this cycle.`.
- New screenshot (1440×900): `wave-196-asylum-recare-after-reload.png` 325,167 B. The rerun reset the earlier screenshot bytes slightly (wave-192 asylum 324,951 B; wave-193 325,031 / 328,860 B; wave-194 325,079 B; wave-195 324,825 B).

## Limits
- One seeded inmate, one cycle (7) and one reload path; no further care click is attempted after the reload (disabled state asserted), no cycle 8, no discharge, no other inmates, no 3D-stage chips.
- The reload follows the HUD advance and both prior cares inside the same proof.

## Evidence inspected
- `/tmp/wave196-proof1.log` EXIT 0 at 22.1 s (boot 8.7 s): seeded 9.6; care7 reload 21.2; care7 reloaded state 21.2; care7 reloaded ui 21.4; screenshot 22.1; marker 22.1.
- Log lines: care7 reloaded state `{cycle:7,dinarii:198,records:18,ethicalScore:40,psyche:60,criminalRecord:0,lastCareCycle:7,psychState:steady}`; care7 reloaded ui `{disabled:true,title:Already received care this cycle.,text:psyche 60 · Steady — no arena effect,psychState:steady}`.
- `npm test` 314/314; `npm run lint` 0; `node scripts/test-parity.mjs` PARITY OK (314 files / 32217); fleet-manifest.test 3/3; fleet unchanged 108 total / 92 focused; proof 938 lines.

## Unverified
- Cycle 8+, discharge (psychiatrist + steady + psyche ≥ 100), other inmates, 3D-stage chips.

## Wave-2 task
**W2-ZERSETZUNG-196-01 — Browser-prove the second care reopens again in cycle 8: advance 7 → 8, REHABILITATE is enabled again, and a third session takes psyche 60 → 90, criminalRecord stays 0, lastCareCycle 8, ethicalScore 40 → 42.**

## Confidence
High for the seeded cycle-7 care reload; medium for cycle 8+ and discharge.

# Wave 194 — Synthesis: care survives a reload

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict
**PASS — W2-ZERSETZUNG-193-01 closed.** After REHABILITATE in cycle 6, a second Quick Resume still reads psyche 30, criminalRecord 5, lastCareCycle 6, psychState steady, ethicalScore 38, 454 DA and 18 records. The card reads `psyche 30 · Steady — no arena effect`, and REHABILITATE stays disabled with the title `Already received care this cycle.`

## What landed
- Extended `tests/e2e/zersetzung-asylum-reload-proof.mjs` 631 → 699 lines with care-reload, care-reloaded-state, care-reloaded-asylum and care-reloaded-asylum-shot phases after the Wave 193 marker.
- After the second Quick Resume: cycle 6, dinarii 454, records 18, ethicalScore 38, asylumCount 1; inmate psyche 30, criminalRecord 5, lastCareCycle 6, psychState `steady`, disorder `Mental breakdown`, enslaved/tortured false, institutionalized true, committedCycle 6, heirSnapshot present.
- Reloaded asylum UI: REHABILITATE present, disabled true, title `Already received care this cycle.`, data-psych-state `steady`, card text `psyche 30 · Steady — no arena effect`.
- New screenshot (1440×900): `wave-194-asylum-care-after-reload.png` 325,013 B. Marker: `WAVE194_ZERSETZUNG_ASYLUM_CARE_RELOAD_PROOF_OK`.

## Limits
- One seeded inmate, one heir, cycle 6 only; no next-cycle care, discharge, or other inmates exercised.
- The proof re-seeds the Wave 191 end state and re-runs the Wave 192–193 phases before the new reload; the 3D-stage chips remain untested.

## Evidence inspected
- `/tmp/wave194-proof1.log` EXIT 0 at 18.3 s (boot 8.2 s): seeded 9.1; reloaded 10.2; reloaded state 10.8; reloaded ledger 12.8; care before 14.2; care after 15.3; care refusal 16.2; WAVE193 marker 16.9; reloaded after care 17.3; care reloaded state 17.3; care reloaded ui 17.6; screenshot 18.3; WAVE194 marker 18.3.
- Log lines: care reloaded state `{cycle:6,dinarii:454,records:18,ethicalScore:38,psyche:30,criminalRecord:5,lastCareCycle:6,psychState:steady}`; care reloaded ui `{disabled:true,title:Already received care this cycle.,text:psyche 30 · Steady — no arena effect,psychState:steady}`.
- `npm test` 314/314; `npm run lint` 0; `node scripts/test-parity.mjs` PARITY OK (314 files / 32217); fleet-manifest.test 3/3; fleet unchanged (same proof file) 108 total / 92 focused; proof 699 lines.
- The rerun rewrote Wave 192–193 screenshots: wave-192 439,389 / 542,183 / 324,974 B; wave-193 324,964 / 328,880 B.

## Unverified
- Next-cycle re-enable of care, the discharge ladder (psychiatrist, steady, psyche ≥ 100), other inmates, multiple reloads, 3D-stage chips.

## Wave-2 task
**W2-ZERSETZUNG-194-01 — Browser-prove care reopens on the next cycle: advance 6 → 7, REHABILITATE is enabled again, and a second session takes psyche 30 → 60, criminalRecord 5 → 0, lastCareCycle 7, ethicalScore 38 → 40.**

## Confidence
High for the seeded care → reload path; medium for next-cycle and discharge behaviour.

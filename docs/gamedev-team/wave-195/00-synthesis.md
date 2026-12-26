# Wave 195 — Synthesis: care reopens on the next cycle

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict
**PASS — W2-ZERSETZUNG-194-01 closed.** Advancing 6 → 7 through the HUD and the ledger digest reopens REHABILITATE on Octavius Vex: the cycle-7 card reads `psyche 30 · Steady — no arena effect` with the button enabled. A second session takes psyche 30 → 60, criminalRecord 5 → 0, lastCareCycle 7, ethicalScore 38 → 40 (dinarii 198 unchanged, 18 records unchanged), then disables with the already-cared title.

## What landed
- Extended `tests/e2e/zersetzung-asylum-reload-proof.mjs` 699 → 870 lines with advance-care-cycle, rec-the-cycle-card, rec-care and rec-care-shot phases after the Wave 194 marker.
- Cycle 7 after the digest: dinarii 454 → 198 (cycle settlement), ethicalScore 38, records 18, asylumCount 1, heirs 0; inmate psyche 30, criminalRecord 5, lastCareCycle 6, psychState steady, disorder Mental breakdown, committedCycle 6, heirSnapshot present.
- Cycle-7 UI: REHABILITATE enabled again (disabled false), card text `psyche 30 · Steady — no arena effect`.
- After the second care: psyche 60, criminalRecord 0, lastCareCycle 7, psychState steady, ethicalScore 40, dinarii 198, records 18, asylumCount 1, disorder Mental breakdown. Button disabled again, title `Already received care this cycle.`, text `psyche 60 · Steady — no arena effect`.
- New screenshot (1440×900): `wave-195-asylum-recare-cycle7.png` 324,828 B. Marker: `WAVE195_ZERSETZUNG_ASYLUM_RECARE_PROOF_OK`.

## Limits
- One seeded inmate and one further cycle (6 → 7); the cycle settlement moved dinarii 454 → 198 — unrelated to care and equal before and after the second session.
- No reload after the second care, no further cycles (8+), no discharge (psychiatrist + steady + psyche ≥ 100), no other inmates, no 3D-stage chips.

## Evidence inspected
- `/tmp/wave195-proof1.log` EXIT 0 at 21.4 s (boot 9.0 s): booted 9.0; seeded 9.9; reloaded 10.7; care before 14.2; care after 15.3; care refusal 16.2; reloaded after care 17.1; screenshot 18.0; WAVE194 marker 18.0; preflight false 18.4; digest 18.4; overlays 18.4 / 18.9; digest top clear 19.3; after cycle 7 state 19.6; care reopened ui 19.7; deed after second care 20.8; rec care after 20.8; screenshot 21.4; marker 21.4.
- Log lines: after cycle 7 state `{cycle:7,dinarii:198,ethicalScore:38,records:18,asylumCount:1,heirs:0,inmate:{psyche:30,criminalRecord:5,lastCareCycle:6,psychState:steady,disorder:Mental breakdown,committedCycle:6,hasSnapshot:true,institutionalized:true}}`; care reopened ui `{disabled:false,text:psyche 30 · Steady — no arena effect,psychState:steady}`; rec care after `{psyche:60,criminalRecord:0,lastCareCycle:7,psychState:steady,ethicalScore:40,dinarii:198,disabled:true,title:Already received care this cycle.}`.
- `npm test` 314/314; `npm run lint` 0; `node scripts/test-parity.mjs` PARITY OK (314 files / 32217); fleet-manifest.test 3/3; fleet unchanged 108 total / 92 focused; proof 870 lines.

## Unverified
- Reload after the cycle-7 care, cycles 8+, discharge, other inmates, 3D-stage chips.

## Wave-2 task
**W2-ZERSETZUNG-195-01 — Browser-prove the cycle-7 care survives a reload: after Quick Resume, the card still reads `psyche 60 · Steady — no arena effect` and REHABILITATE stays disabled with `Already received care this cycle.`**

## Confidence
High for the seeded 6 → 7 care reopen; medium for later cycles and discharge.

# Wave 196 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict
**PASS — W2-ZERSETZUNG-195-01 closed.** After the cycle-7 second care, a third Quick Resume keeps psyche 60, criminalRecord 0, lastCareCycle 7, psychState steady, ethicalScore 40, 198 DA and 18 records; the card reads `psyche 60 · Steady — no arena effect` and REHABILITATE stays disabled with `Already received care this cycle.`.

## What landed
- Extended `tests/e2e/zersetzung-asylum-reload-proof.mjs` 870 → 938 lines (care7-reload, care7-reloaded-state, care7-reloaded-asylum, care7-reloaded-asylum-shot).
- After Quick Resume: cycle 7, dinarii 198, records 18, ethicalScore 40, asylumCount 1; inmate psyche 60, criminalRecord 0, lastCareCycle 7, psychState steady, disorder Mental breakdown, committedCycle 6, hasSnapshot true.
- UI: card text `psyche 60 · Steady — no arena effect`, data-psych-state steady, REHABILITATE disabled, title `Already received care this cycle.`
- New screenshot: wave-196-asylum-recare-after-reload.png 325,167 B; marker WAVE196_ZERSETZUNG_ASYLUM_CYCLE_SEVEN_CARE_RELOAD_PROOF_OK.

## Evidence inspected
- `/tmp/wave196-proof1.log` EXIT 0 22.1 s (boot 8.7 s); care7 reload 21.2, care7 reloaded state 21.2, care7 reloaded ui 21.4, screenshot 22.1.
- `npm test` 314/314; `npm run lint` 0; parity OK; fleet manifest test 3/3; fleet unchanged 108/92; proof 938 lines.

## Unverified
- Cycle 8+, discharge, other inmates, 3D-stage chips.

## Wave-2 task
**W2-ZERSETZUNG-196-01 — Browser-prove the second care reopens again in cycle 8: advance 7 → 8, REHABILITATE is enabled again, and a third session takes psyche 60 → 90, criminalRecord stays 0, lastCareCycle 8, ethicalScore 40 → 42.**

## Confidence
High for this seeded cycle-7 care reload; medium for later cycles and discharge.

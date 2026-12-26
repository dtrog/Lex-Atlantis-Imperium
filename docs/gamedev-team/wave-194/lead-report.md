# Wave 194 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict
**PASS — W2-ZERSETZUNG-193-01 closed.** A second Quick Resume after REHABILITATE keeps psyche 30, criminalRecord 5, lastCareCycle 6, psychState steady and ethicalScore 38; the card reads `psyche 30 · Steady — no arena effect` and REHABILITATE stays disabled with its `Already received care this cycle.` title.

## What landed
- Extended `tests/e2e/zersetzung-asylum-reload-proof.mjs` 631 → 699 lines (care-reload, care-reloaded-state, care-reloaded-asylum, care-reloaded-asylum-shot).
- Second reload asserts the autosave: cycle 6, dinarii 454, records 18, ethicalScore 38, asylumCount 1, psyche 30, criminalRecord 5, lastCareCycle 6, psychState steady, disorder Mental breakdown, committedCycle 6, heirSnapshot true.
- DOM: button present and disabled, title `Already received care this cycle.`, text `psyche 30 · Steady — no arena effect`, data-psych-state steep; screenshot hit-tested clear.
- New screenshot: wave-194-asylum-care-after-reload.png 325,013 B; marker WAVE194_ZERSETZUNG_ASYLUM_CARE_RELOAD_PROOF_OK.

## Evidence inspected
- `/tmp/wave194-proof1.log` EXIT 0 18.3 s (boot 8.2 s); care reloaded state 17.3 and care reloaded ui 17.6.
- `npm test` 314/314; `npm run lint` 0; parity OK; fleet manifest test 3/3; fleet 108/92 unchanged.

## Unverified
- Next-cycle care, discharge, other inmates, 3D-stage chips.

## Wave-2 task
**W2-ZERSETZUNG-194-01 — Browser-prove care reopens on the next cycle: advance 6 → 7, REHABILITATE is enabled again, and a second session takes psyche 30 → 60, criminalRecord 5 → 0, lastCareCycle 7, ethicalScore 38 → 40.**

## Confidence
High for this seeded reload path; medium for next-cycle and discharge behaviour.

# Wave 193 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict
**PASS — W2-ZERSETZUNG-192-01 closed.** After Quick Resume, REHABILITATE on Octavius Vex takes psyche 0 → 30, criminalRecord 20 → 5, lastCareCycle 6 and ethicalScore 36 → 38; the button disables with `Already received care this cycle.` and a second (handler-level) call is refused with that toast.

## What landed
- Extended `tests/e2e/zersetzung-asylum-reload-proof.mjs` 461 → 631 lines (care-before, rehabilitate, rehabilitated-shot, care-refusal, care-refusal-shot; new shots wave-193-asylum-rehabilitated.png, wave-193-asylum-care-refused.png).
- Before: psyche 0, criminalRecord 20, lastCareCycle null, enabled button. After: psyche 30, criminalRecord 5, lastCareCycle 6, psychState steady, ethicalScore 36→38, 454 DA unchanged, 18 records unchanged; card text `psyche 30 · Steady — no arena effect` and disabled title confirmed in the DOM.
- Refusal: clicking the disabled control is blocked; invoking the same React onClick handler shows `Already received care this cycle.` and leaves the state untouched.
- New screenshots: wave-193-asylum-rehabilitated.png 325,034 B, wave-193-asylum-care-refused.png 328,858 B.

## Evidence inspected
- `/tmp/wave193-proof5.log` EXIT 0 16.1 s (boot 8.3 s) → `WAVE193_ZERSETZUNG_ASYLUM_CARE_PROOF_OK`.
- `npm test` 314/314; `npm run lint` 0; `node scripts/test-parity.mjs` PARITY OK; fleet manifest test 3/3.

## Unverified
- Discharge, later-cycle care, multiple reloads, 3D-stage chips.

## Wave-2 task
**W2-ZERSETZUNG-193-01 — Browser-prove care survives a reload: after REHABILITATE in cycle 6, Quick Resume still reads psyche 30, criminalRecord 5, lastCareCycle 6, `psyche 30 · Steady — no arena effect`, and REHABILITATE disabled with `Already received care this cycle.`**

## Confidence
High for this seeded care path; medium for other cycles.

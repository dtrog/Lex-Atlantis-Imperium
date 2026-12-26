# Wave 195 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict
**PASS — W2-ZERSETZUNG-194-01 closed.** Advancing 6 → 7 through the HUD and the digest reopens REHABILITATE on Octavius Vex in the Insane Asylum; a second session takes psyche 30 → 60, criminalRecord 5 → 0, lastCareCycle 7, ethicalScore 38 → 40, then disables with `Already received care this cycle.`

## What landed
- Extended `tests/e2e/zersetzung-asylum-reload-proof.mjs` 699 → 870 lines (advance-care-cycle, rec-the-cycle-card, rec-care, rec-care-shot).
- After the digest: cycle 7, dinarii 198, ethicalScore 38, records 18, asylumCount 1; inmate psyche 30, criminalRecord 5, lastCareCycle 6, psychState steady. REHABILITATE enabled again.
- After the second care: psyche 60, criminalRecord 0, lastCareCycle 7, psychState steady, ethicalScore 40, dinarii 198, records 18; card `psyche 60 · Steady — no arena effect`, button disabled, title `Already received care this cycle.`
- New screenshot: wave-195-asylum-recare-cycle7.png 324,828 B; marker WAVE195_ZERSETZUNG_ASYLUM_RECARE_PROOF_OK.

## Evidence inspected
- `/tmp/wave195-proof1.log` EXIT 0 21.4 s (boot 9.0 s); after cycle 7 state 19.6, care reopened ui 19.7, rec care after 20.8.
- `npm test` 314/314; `npm run lint` 0; parity OK; fleet manifest test 3/3; fleet unchanged 108/92.

## Unverified
- Reload after the cycle-7 care, cycles 8+, discharge, other inmates, 3D-stage chips.

## Wave-2 task
**W2-ZERSETZUNG-195-01 — Browser-prove the cycle-7 care survives a reload: after Quick Resume, the card still reads `psyche 60 · Steady — no arena effect` and REHABILITATE stays disabled with `Already received care this cycle.`**

## Confidence
High for this seeded 6 → 7 care reopen; medium for later cycles.

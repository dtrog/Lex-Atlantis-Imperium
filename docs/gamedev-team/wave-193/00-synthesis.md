# Wave 193 — Synthesis: the reloaded asylum row accepts care

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict
**PASS — W2-ZERSETZUNG-192-01 closed.** After Quick Resume the Insane Asylum card's REHABILITATE control works on `inmate_6_heir_170`: psyche 0 → 30, criminalRecord 20 → 5, lastCareCycle 6, psychState steady, ethicalScore 36 → 38; 454 DA and the 18-record ledger are unchanged. The button then disables with the title `Already received care this cycle.`, and the guard refuses with that toast.

## What landed
- Extended `tests/e2e/zersetzung-asylum-reload-proof.mjs` 461 → 631 lines with care-before, rehabilitate, rehabilitated-shot, care-refusal and care-refusal-shot phases after the Wave 192 marker (WAVE192 marker left in place).
- Before care: psyche 0, criminalRecord 20, ethicalScore 36, lastCareCycle null; REHABILITATE present and enabled; card reads `psyche 0 · Steady — no arena effect`.
- After clicking REHABILITATE: the mercy deed cinematic opens (`A VIRTUE IS RECORDED` · `MERCIFUL` · `REHABILITATED OCTAVIUS VEX BY CARE.`); `dismissDeed()` skips it.
- After care (autosave): psyche 30, criminalRecord 5, lastCareCycle 6, psychState `steady`, ethicalScore 38, dinarii 454, records 18, asylumCount 1, disorder still `Mental breakdown`, committedCycle 6, heirSnapshot intact. Card text `psyche 30 · Steady — no arena effect`; button disabled; title `Already received care this cycle.`
- Refusal: a native click on the disabled button is blocked and changes nothing. Invoking the same React onClick handler directly (via the `__reactProps$` handler) shows the toast `Already received care this cycle.` and leaves the autosave untouched (psyche 30, criminalRecord 5, lastCareCycle 6, ethicalScore 38, records 18).
- New screenshots (1440×900): `wave-193-asylum-rehabilitated.png` 325,034 B and `wave-193-asylum-care-refused.png` 328,858 B.

## Limits
- Direct seed of the Wave 191 end state; one inmate, one heir, one cycle.
- Discharge (needs psychiatrist, steady and psyche ≥ 100), a second care session in a later cycle, multiple reloads and the 3D-stage chips remain untested.

## Evidence inspected
- `/tmp/wave193-proof5.log` EXIT 0 at 16.1 s (boot 8.3 s) → `WAVE193_ZERSETZUNG_ASYLUM_CARE_PROOF_OK`: care before 13.4, deed skipped 14.5, care after 14.5, shot 15.1, care refusal 15.4, shot 16.1.
- Log lines: care before `{psyche:0,criminalRecord:20,ethicalScore:36,lastCareCycle:null,disabled:false}`; care after `{psyche:30,criminalRecord:5,lastCareCycle:6,psychState:steady,ethicalScore:38,dinarii:454,disabled:true,title:Already received care this cycle.}`; care refusal `{psyche:30,criminalRecord:5,lastCareCycle:6,disabled:true,toast:Already received care this cycle.}`.
- `npm test` 314/314; `npm run lint` 0; `node scripts/test-parity.mjs` PARITY OK (314 files / 32217); fleet-manifest.test 3/3; fleet unchanged 108 total / 92 focused; proof 631 lines.
- Re-run also rewrote the Wave 192 screenshots (now 439,259 / 542,183 / 324,958 B).

## Unverified
- Discharge route, later-cycle care, multiple reloads, other inmates/targets, 3D-stage chips.

## Wave-2 task
**W2-ZERSETZUNG-193-01 — Browser-prove care survives a reload: after REHABILITATE in cycle 6, Quick Resume still reads psyche 30, criminalRecord 5, lastCareCycle 6, `psyche 30 · Steady — no arena effect`, and REHABILITATE disabled with `Already received care this cycle.`**

## Confidence
High for the seeded care path and its single refusal; medium for other cycles and the discharge ladder.

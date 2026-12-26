# Wave 192 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict
**PASS — W2-ZERSETZUNG-191-01 closed.** After Quick Resume, House & Heirs shows 0 heirs, the Insane Asylum still lists Octavius Vex at psyche 0 (Mental breakdown), and the ledger still reads `Zersetzung Ledger18 records · showing newest 8`.

## What landed
- New proof `tests/e2e/zersetzung-asylum-reload-proof.mjs` (461 lines), registered focused (fleet 108 total / 92 focused).
- Seed = Wave 191 end state (cycle 6, 454 DA, 18 records, heir committed). Reload with `resetAndBoot('', { clearStorage: false })` → Quick Resume.
- Reloaded state: heirs 0, asylumCount 1, inmate `inmate_6_heir_170` psyche 0 / Mental breakdown / criminalRecord 20 / committedCycle 6 / heirSnapshot present; records 18, first `zers_6_17` (STRIKE9 summary), last `zers_170_7`.
- Ledger after reload: 8 rows STRIKE9…STRIKE2, cycle order 6,5,5,4,4,3,3,2, `18 records · showing newest 8`.
- Screenshots: `wave-192-ledger-after-reload.png`, `wave-192-house-no-heirs-after-reload.png`, `wave-192-asylum-after-reload.png`.

## Evidence inspected
- `/tmp/wave192-proof1.log` EXIT 0 14.2 s (boot 9.0 s) → `WAVE192_ZERSETZUNG_ASYLUM_RELOAD_PROOF_OK`.
- `npm test` 314/314; `npm run lint` 0; `node scripts/test-parity.mjs` PARITY OK; fleet manifest test 3/3.

## Unverified
- REHABILITATE / discharge / enslave after reload; multiple reloads; 3D-stage chips.

## Wave-2 task
**W2-ZERSETZUNG-192-01 — Browser-prove the reloaded asylum row accepts care: press REHABILITATE on Octavius Vex after Quick Resume, taking psyche 0 → 30, criminalRecord 20 → 5 and lastCareCycle 6; a second click in the same cycle is refused as already cared for.**

## Confidence
High for this seeded reload path; medium for other reload orders and targets.

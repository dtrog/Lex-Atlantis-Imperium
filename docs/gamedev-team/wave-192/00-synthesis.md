# Wave 192 — Synthesis: the Insane Asylum commitment survives a reload

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict
**PASS — W2-ZERSETZUNG-191-01 closed.** After Quick Resume from the Wave 191 end state the heir is still gone from House & Heirs (`0 Heirs`, no `domus-heir-card`, no count line), the Insane Asylum still lists Octavius Vex at psyche 0 with Mental breakdown, and the Overview ledger still reads `Zersetzung Ledger18 records · showing newest 8` with the break record first.

## What landed
- New focused proof `tests/e2e/zersetzung-asylum-reload-proof.mjs` (461 lines) seeds the Wave 191 end state directly: cycle 6, 454 DA, 18 records, `dynasty.heirs: []`, `asylumInmates: [inmate_6_heir_170]` (heirSnapshot intact), speculator office.
- Reload path: `driver.resetAndBoot('', { clearStorage: false })` → `Quick Resume` → `nav[aria-label="Campaign Theaters"]`.
- State after Quick Resume: cycle 6, dinarii 454, records 18, thisCycle 2, heirThisCycle 1, firstId `zers_6_17`, lastId `zers_170_7`, firstSummary `STRIKE9_SUMMARY`, heirs 0, asylumCount 1.
- Inmate after reload: id `inmate_6_heir_170`, name Octavius Vex, originKind `heir`, originId `heir_170`, psyche 0, disorder `Mental breakdown`, criminalRecord 20, institutionalized true, enslaved false, tortured false, committedCycle 6, hasSnapshot true (snapshotName Octavius Vex).
- Ledger after reload: `Zersetzung Ledger18 records · showing newest 8`, 8 rows = STRIKE9…STRIKE2, visibleCycles `6,5,5,4,4,3,3,2`, row 0 contains `committed to the Insane Asylum`, no boundary-probe text.
- House & Heirs after reload: 0 `domus-heir-card`, `No heirs inscribed yet…` shown, the heir's Zersetzung count line is gone.
- Insane Asylum after reload: heading `Insane Asylum (1)`, card text `psyche 0 · Steady — no arena effect`, `data-psych-state="steady"`, one inmate card, page text contains `Mental breakdown`.
- Screenshots (1440×900): `wave-192-ledger-after-reload.png` 439,192 B, `wave-192-house-no-heirs-after-reload.png` 542,183 B, `wave-192-asylum-after-reload.png` 324,966 B.

## Limits
- Direct seed of the Wave 191 end state; one heir, one reload path (Quick Resume), one technique history.
- The REHABILITATE / discharge route after a reload, a second reload after care, and the 3D-stage chips remain unverified.

## Evidence inspected
- `/tmp/wave192-proof1.log` EXIT 0 at 14.2 s (boot 9.0 s) → `WAVE192_ZERSETZUNG_ASYLUM_RELOAD_PROOF_OK`: seeded 9.9, reloaded 10.6, state 11.2, ledger 12.9, screenshots 13.3 / 13.6 / 14.2.
- Log assertions: ledger summary `Zersetzung Ledger18 records · showing newest 8`, rows 8, visibleCycles `[6,5,5,4,4,3,3,2]`; house `{heirCards:0,noHeirs:true,countLineGone:true}`; asylum `{heading:Insane Asylum (1), text:psyche 0 · Steady — no arena effect, psychState:steady, cards:1, hasMentalBreakdown:true}`.
- `npm test` 314/314; `npm run lint` 0; `node scripts/test-parity.mjs` PARITY OK (314 files / 32217); `node --test tests/e2e/fleet-manifest.test.mjs` 3/3.
- Fleet: `zersetzung-asylum-reload-proof.mjs` focused / civic-domus-dark-verbs → 108 total, 92 focused (Civic 62).

## Unverified
- REHABILITATE, discharge, enslave and the psychiatrist protocols after a reload; multiple reloads; other targets; 3D-stage chips.

## Wave-2 task
**W2-ZERSETZUNG-192-01 — Browser-prove the reloaded asylum row accepts care: press REHABILITATE on Octavius Vex after Quick Resume, taking psyche 0 → 30, criminalRecord 20 → 5 and lastCareCycle 6; a second click in the same cycle is refused as already cared for.**

## Confidence
High on the reload read path and the 18-record ledger wording; medium on generalisations — the proof is a focused, direct-seeded browser run, not a fresh play-through.

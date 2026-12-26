# Wave 191 — Synthesis: the cycle-6 strike breaks the heir into the Insane Asylum

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-190-01 closed.** From the cycle-6 0/2 count line, one landed Simple Sabotage takes Octavius Vex's psyche 10 → 0, writes the 18th record reading `committed to the Insane Asylum`, removes him from `dynasty.heirs` (House & Heirs shows 0 Heirs), commits `inmate_6_heir_170` (psyche 0, Mental breakdown) to the Insane Asylum, and flips the ledger to `Zersetzung Ledger18 records · showing newest 8`.

## What landed

- Extended `tests/e2e/zersetzung-cycle-five-reload-proof.mjs` 617 → 838 lines: STRIKE9_SUMMARY (10→0, Mental breakdown, committed to the Insane Asylum), SHOT_HEIR_BEFORE_BREAK `wave-191-heir-zero-cycle6.png`, SHOT_HOUSE_EMPTY `wave-191-house-no-heirs.png`, SHOT_ASYLUM `wave-191-asylum-commitment.png`, SHOT_LEDGER_BREAK `wave-191-ledger-after-break.png`, and phases break-lineage → break-strike → break-state → break-house → break-house-shot → break-asylum → break-asylum-shot → break-ledger → break-ledger-shot.
- Seed unchanged from Wave 190 (cycle 5 → reload → cycle 6 reset); the break runs from the cycle-6 0/2 count line + Speculator edge (511 → 454 DA after the 45 DA strike).
- After the strike: records 18 first `zers_6_17` last `zers_170_7`; thisCycle 2; heirThisCycle 1; dinarii 499 → 454; dynasty.heirs 0 (no `domus-heir-card`; `No heirs inscribed yet…`). Record summary: `Simple Sabotage against your kin Octavius Vex (psyche 10→0, Mental breakdown, committed to the Insane Asylum). The Speculator's Commission adds +2 psyche.`
- Insane Asylum (1) card under Citizens: `inmate_6_heir_170` — name Octavius Vex, originKind heir, originId heir_170, psyche 0, disorder Mental breakdown, criminalRecord 20, institutionalized true, enslaved false, tortured false, committedCycle 6, heirSnapshot present. `inmate-psych-state-inmate_6_heir_170` reads `psyche 0 · Steady — no arena effect` (data-psych-state `steady`).
- Ledger: `Zersetzung Ledger18 records · showing newest 8`; rows 10→0, 20→10, 30→20, 40→30, 50→40, 60→50, 70→60, 80→70; cycles 6,5,5,4,4,3,3,2; no boundary probe text.
- New screenshots (1440×900): wave-191-heir-zero-cycle6.png 515,280 B; wave-191-house-no-heirs.png 541,139 B; wave-191-asylum-commitment.png 325,124 B; wave-191-ledger-after-break.png 439,130 B.

## Limits

- Seed is the direct Wave 190 end state; one heir, one technique, one collapse path. The asylum discharge/REHABILITATE route, the reload of the broken state, and the 3D-stage chips (W2-HARNESS-123-01) remain untested.

## Evidence inspected

- /tmp/wave191-proof1.log EXIT 0 at 20.5 s (boot 8.9 s) → WAVE191_ZERSETZUNG_HEIR_BREAK_ASYLUM_PROOF_OK: seeded 9.8; reloaded 10.5; reloaded state 11.0; reloaded ledger 12.7; reloaded count 13.3; reloaded refusal 13.7; post cycle 16.3; cycle reset line 16.4; cycle ledger 17.0; break line 17.6; break deed 19.0; after break 19.0; house 19.0; asylum 19.6; break ledger 20.1; final shot 20.5.
- after break: {records:18, first:'zers_6_17', psyche:0, disorder:'Mental breakdown', heirs:0, dinarii:454}; house {heirCards:0, noHeirs:true}; asylum {heading:'Insane Asylum (1)', text:'psyche 0 · Steady — no arena effect', psychState:'steady'}; break ledger {summary:'Zersetzung Ledger18 records · showing newest 8', rows:8, visibleCycles:['6','5','5','4','4','3','3','2']}.
- npm test 314/314; npm run lint 0; parity OK (314 files / 32217); fleet-manifest.test 3/3; fleet unchanged 107 total / 91 focused, Civic 61; wc -l 838.

## Unverified

- Asylum discharge / rehabilitate; reload of the broken state; other techniques and targets; the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-191-01 — Browser-prove the asylum commitment survives a reload: after Quick Resume, House & Heirs still shows 0 heirs, the Insane Asylum still lists Octavius Vex at psyche 0 (Mental breakdown), and the ledger still reads "18 records · showing newest 8".**

## Confidence

**High** that the cycle-6 breaking strike removes the heir from the Domus, commits one asylum inmate, and writes the 18th record; **Medium** for the wider loop because the seed is direct and one heir/technique is exercised.

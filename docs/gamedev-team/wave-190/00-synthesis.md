# Wave 190 — Synthesis: the reloaded cycle-5 cap clears in cycle 6

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-189-01 closed.** The extended proof advances the reloaded cycle-5 cap through the HUD (digest → Seal the Ledger) to cycle 6. The heir count line reads `Strikes this cycle: 0/2 — 2 left this cycle.` with the Speculator edge, boundary probe 2 (cycle 6) is retargeted to the agent so `heirThisCycle` is 0, and the Overview ledger still reads `Zersetzung Ledger17 records · showing newest 8` (cycles 5,5,4,4,3,3,2,2).

## What landed

- Extended `tests/e2e/zersetzung-cycle-five-reload-proof.mjs` 428 → 617 lines: added CYCLE_SIX_AGENT + PROBES i===2 agent branch (summary 98→97), SHOT_HEIR_RESET wave-190-heir-count-reset-cycle6.png and SHOT_LEDGER_CYCLE6 wave-190-ledger-after-cycle6.png, and the HUD advance block (preflight → digest → Accept the Assignment → deed → Return to the Imperium → Seal the Ledger).
- Seed unchanged: cycle 5, 771 DA, 17 records, thisCycle 3, heirThisCycle 2, psyche 10, Mental breakdown, affinity −100, mood Rebellious.
- After the advance: cycle 6, records 17, thisCycle 1, heirThisCycle 0, firstId zers_5_16, psyche 10, Mental breakdown, affinity −100, cycleSix = [zers_170_2 agent Aurelia-VII]. dinarii fell 771 → 499 during the settlement (the screenshot shows a household event) — not asserted against the previous value.
- Count line 0/2 + `Speculator's Commission: +2 psyche on this strike.`; ledger summary `Zersetzung Ledger17 records · showing newest 8`, rows 20→10, 30→20, 40→30, 50→40, 60→50, 70→60, 80→70, 90→80, no boundary probe in text.
- New screenshots: wave-190-heir-count-reset-cycle6.png (515,173 B), wave-190-ledger-after-cycle6.png (455,045 B). Fleet unchanged (same proof file): 107 total / 91 focused, Civic 61.

## Limits

- The seed replays the Wave 188/189 end state directly; one heir, one technique, one reload+advance path.
- dinarii moved on the settlement (771 → 499); the proof no longer asserts it stays ≥ the pre-advance value. The cycle-6 strike, the asylum commitment at psyche 0 and the 3D-stage chips (W2-HARNESS-123-01) remain unverified.

## Evidence inspected

- /tmp/wave190-proof3.log EXIT 0 at 17.0 s (boot 8.6 s) → WAVE190_ZERSETZUNG_CYCLE_SIX_RESET_PROOF_OK: seeded 9.5; reloaded 10.2; reloaded state 10.7; reloaded ledger 12.4; reloaded count 13.0; reloaded refusal 13.4; preflight false 14.3; digest 14.3; Accept 14.3; deed 14.9; Return 15.2; digest top clear 15.6; post cycle 15.9; cycle reset line 16.1; screenshot 16.4; cycle ledger 16.6; screenshot 17.0.
- post cycle: {cycle:6, dinarii:499, records:17, thisCycle:1, heirThisCycle:0, psyche:10, disorder:'Mental breakdown', firstId:'zers_5_16', cycleSix:[{id:'zers_170_2', targetKind:'agent', targetName:'Aurelia-VII', techniqueId:'time_is_a_circle'}]}.
- npm test 314/314; npm run lint 0; parity OK (314 files / 32217); fleet-manifest.test 3/3; wc -l 617.

## Unverified

- The cycle-6 strike / asylum commitment at psyche 0; other targets/techniques; the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-190-01 — Browser-prove the cycle-6 strike reopens and breaks the heir: from 0/2, one landed Simple Sabotage takes Octavius Vex's psyche 10 → 0, commits him to the Insane Asylum (removed from House & Heirs), and the ledger flips to "18 records · showing newest 8".**

## Confidence

**High** that advancing from the reloaded cycle-5 cap clears the heir count and preserves the ledger; **Medium** for the broader loop because the seed is direct and one heir/technique is exercised.

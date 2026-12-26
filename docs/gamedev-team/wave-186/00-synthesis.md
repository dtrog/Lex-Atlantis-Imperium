# Wave 186 — Synthesis: the reloaded cycle-4 cap clears in cycle 5

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-185-01 closed.** The extended reload proof (415 → 605 lines) replays the reloaded 2/2 refusal, then advances the cycle 4 → 5 through the HUD, digest → Seal the Ledger: the heir count line reads `Strikes this cycle: 0/2 — 2 left this cycle.` with the Speculator edge again, while the ledger still reads `Zersetzung Ledger15 records · showing newest 8`.

## What landed

- Extended `tests/e2e/zersetzung-cycle-four-reload-proof.mjs` from 414 to 605 lines: after the WAVE185 marker it adds the HUD advance-cycle → digest → Accept the Assignment / Return to the Imperium → Seal the Ledger path, then the cycle-5 count-line and ledger checks (same shape as the Wave 182 extension).
- Boundary probe 3 (cycle 5) was retargeted to `agent_aurelia` (new `CYCLE_FIVE_AGENT`, summary 97→96) so it is not counted as a cycle-5 heir strike; it is outside the visible slice either way.
- After the advance: cycle 5, dinarii 861 (817 + 44), records 15, thisCycle 1, heirThisCycle 0, psyche 30, disorder Paranoid delusions, firstId `zers_4_14`; the only cycle-5 record is the agent probe `zers_170_3`.
- Count line: `Strikes this cycle: 0/2 — 2 left this cycle.` + `Speculator's Commission: +2 psyche on this strike.`
- Ledger: `Zersetzung Ledger15 records · showing newest 8`, 8 rows = 40→30, 50→40, 60→50, 70→60, 80→70, 90→80, 100→90, boundary probe 0; cycles 4,4,3,3,2,2,1,8; probe 1 out, probe 0 in.
- New screenshots: wave-186-heir-count-reset-cycle5.png (514,814 B), wave-186-ledger-after-cycle5.png (456,453 B).
- Fleet unchanged at 104 total / 88 focused (same registered proof file). No src change.

## Limits

- The seed still reproduces the Wave 184 end state directly (cycle 4, 15 records, 2/2); one heir, one technique, one cycle advance.
- The cycle-5 strike, cap and reload after the reset are not yet exercised; 3D-stage chips remain unverified (W2-HARNESS-123-01).

## Evidence inspected

- /tmp/wave186-proof1.log EXIT 0 at 17.2 s (boot 8.6 s) → WAVE186_ZERSETZUNG_CYCLE_FIVE_RESET_PROOF_OK: seeded 9.6; reloaded 10.3; reloaded state 10.8; reloaded ledger 12.5; reloaded count line 13.0; reloaded refusal 13.4; preflight false 14.4; digest 14.4; Accept 14.4; deed skipped 15.0; Return 15.3; digest top clear 15.7; after cycle 16.0; cycle reset line 16.2; screenshot 16.6; cycle ledger 16.7; screenshot 17.2.
- After cycle: {cycle:5, dinarii:861, records:15, thisCycle:1, heirThisCycle:0, psyche:30, disorder:'Paranoid delusions', firstId:'zers_4_14', cycleFive:[{id:'zers_170_3', targetKind:'agent', targetName:'Aurelia-VII', techniqueId:'time_is_a_circle'}]}.
- npm test 314/314; npm run lint 0; parity OK (314 files / 32217); fleet-manifest.test 3/3; wc -l 605.

## Unverified

- The cycle-5 strike and cap, the reload after that reset; other techniques or targets; the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-186-01 — Browser-prove the cycle-5 strike crosses into Mental breakdown: from 0/2, one landed Simple Sabotage reads 1/2, takes psyche 30 → 20, and the ledger flips to "16 records · showing newest 8".**

## Confidence

**High** that the reloaded cycle-4 cap clears in cycle 5 and the ledger is unchanged; **Medium** for the broader loop because the seed is direct and one technique on one heir is exercised.

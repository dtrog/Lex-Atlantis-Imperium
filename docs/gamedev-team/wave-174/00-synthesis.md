# Wave 174 — Synthesis: the cycle clears the heir’s Zersetzung cap

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-173-01 closed.** After the reloaded 2/2 refusal, the HUD cycle advance → ledger digest → Seal the Ledger rolls the campaign to cycle 2. The heir count line reads **`Strikes this cycle: 0/2 — 2 left this cycle.`** again with the Speculator edge, while the Overview ledger still reads **`Zersetzung Ledger9 records · showing newest 8`**: same 8 rows, Simple Sabotage first, row cycles `1,8,7,6,5,4,3,2`. 314/314 tests, tsc 0, parity OK, fleet 3/3 (95 files / 79 focused).

## What landed

- Extended `tests/e2e/zersetzung-ledger-boundary-proof.mjs` (525 → 715 lines) after the WAVE173 marker with the **cap-cycle-advance → cap-cycle-heir-reset → cap-cycle-ledger** phases.
- The advance is the real HUD path: `hud-advance-cycle-btn` → `Seal the Ledger` digest → `Accept the Assignment` → deed skip → `Return to the Imperium` → Seal. Cycle 2 state: dinarii 999, records 9, thisCycle 1 (the cycle-2 agent probe), **heirThisCycle 0**, psyche 90, firstId `zers_1_8`.
- `polity-subtab-lineage` → `domus-subtab-family` → open the heir Zersetzung details → count line `Strikes this cycle: 0/2 — 2 left this cycle.` + edge `Speculator's Commission: +2 psyche on this strike.`.
- Overview ledger after the cycle: summary exactly `Zersetzung Ledger9 records · showing newest 8`, 8 rows, row 0 includes the Simple Sabotage summary, rows 1–7 equal boundary probes 0–6, probe 7 absent, cycles unchanged.
- **Seed fix for a real game rule:** `zersetzungOfficeStrikesThisCycle` counts both cycle *and* target (`propagandaEngine.ts:172–180`). Boundary probe 6 (cycle 2) used to target the heir, so after the advance it would have read as a cycle-2 strike (count 1/2). Probe 6 is now an agent (`agent_aurelia` / `Aurelia-VII`, summary “against agent Aurelia-VII (psyche 94→93)”) and `postCycle.heirThisCycle` is asserted 0 while `thisCycle` is asserted 1. The cap after the cycle is read by the UI count line.
- Screenshots: `docs/screenshots/wave-174-heir-count-reset.png` (512,490 B, 1440×900), `docs/screenshots/wave-174-ledger-after-cycle.png` (424,271 B, 1440×900).
- Run: EXIT 0 at **24.3 s** (boot 15.4 s), `/tmp/wave174-proof3.log` → `WAVE174_ZERSETZUNG_CYCLE_CAP_RESET_PROOF_OK`; boundary, flip, reload and reloaded-cap phases all re-passed in the same run.
- No `src/` change; fleet entry unchanged (same proof file; 95 total / 79 focused); fleet manifest test 3/3.

## Limits

- One advance path (HUD button, digest), one target (the heir), one technique (Simple Sabotage).
- The cycle-2 boundary probe is an agent, not the heir — the ledger is a mix. Other target kinds (agent / slave) and other techniques after a cycle advance are not separately proved.
- The reset is proved by the count line; a fresh landed strike after the reset is the next task.
- 3D-stage chips (W2-HARNESS-123-01) remain unverified.

## Evidence inspected

- `/tmp/wave174-proof3.log`: booted 15.4; seeded 16.5; boundary 17.1; flip line 17.7; flip state 18.7; flip ledger 18.9; reloaded 19.6; reloaded line 20.4; reloaded refused 20.5; preflight false 21.4; digest open 21.4; deed 22.1; digest top clear 22.9; after cycle 23.1 (`{"cycle":2,"dinarii":999,"records":9,"thisCycle":1,"heirThisCycle":0,"psyche":90,"firstId":"zers_1_8"}`); cycle reset line 23.3; cycle ledger 23.9; screenshot 24.3; marker 24.3; EXIT 0.
- `npm test` 314/314; `npm run lint` 0; parity OK (314 files, 32217 raw); fleet manifest 3/3; `wc -l` proof 715.
- Screenshots viewed: cycle 2 count line 0/2 with edge (999 DA); the ledger reading 9 records · showing newest 8 with Simple Sabotage row 0.
- Anchors: `propagandaEngine.ts:172–180` cap filter, `:235–245` count label, `:669` prepend + slice; `PolityView.tsx:2292,2296`.

## Unverified

- Whether the cycle-2 0/2 is followed by a real landed strike and a 1/2 count (next task); whether cycle 3 clears the cap too; other techniques / targets after a cycle; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-174-01 — Browser-prove the reset cap is real: after cycle 2 reads 0/2, one landed Simple Sabotage takes Octavius Vex to 1/2 and psyche 90 → 80.**

## Confidence

**High** for the cycle clearing the heir count line and the nine-record ledger surviving the advance; **Medium** for broader coverage.

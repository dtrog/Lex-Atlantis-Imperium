# Wave 174 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-173-01 closed.** After the reloaded 2/2 refusal, the HUD cycle advance to cycle 2 returns the heir count line to 0/2 (with the Speculator edge) and leaves the Overview ledger at `Zersetzung Ledger9 records · showing newest 8` — 8 rows, Simple Sabotage row 0, cycles unchanged. 314/314, tsc 0, parity OK, fleet 3/3.

## What landed

- `tests/e2e/zersetzung-ledger-boundary-proof.mjs` 525 → 715 lines; new **cap-cycle-advance → cap-cycle-heir-reset → cap-cycle-ledger** phases after the WAVE173 marker.
- Cycle advance via `hud-advance-cycle-btn` → digest `Seal the Ledger` → `Accept the Assignment` → deed skip → `Return to the Imperium` → Seal. Post-cycle state: cycle 2, dinarii 999, records 9, thisCycle 1, heirThisCycle 0, psyche 90, firstId `zers_1_8`.
- Count line `Strikes this cycle: 0/2 — 2 left this cycle.` + edge `Speculator's Commission: +2 psyche on this strike.`; ledger summary `Zersetzung Ledger9 records · showing newest 8`, 8 rows, row 0 = the Simple Sabotage record, probes 0–6 in rows 1–7, probe 7 absent, cycles `1,8,7,6,5,4,3,2`.
- Seed fix: boundary probe 6 (cycle 2) now targets agent `agent_aurelia` / `Aurelia-VII` (not the heir), so the advance is not miscounted as a cycle-2 heir strike; `postCycle.heirThisCycle` asserted 0 and `thisCycle` 1.
- Screenshots `docs/screenshots/wave-174-heir-count-reset.png` (512,490 B) and `docs/screenshots/wave-174-ledger-after-cycle.png` (424,271 B); EXIT 0 at 24.3 s (boot 15.4 s) → `WAVE174_ZERSETZUNG_CYCLE_CAP_RESET_PROOF_OK`, `/tmp/wave174-proof3.log`.
- No `src/` change; fleet unchanged (95 total / 79 focused); fleet manifest test 3/3.

## Evidence inspected

- `/tmp/wave174-proof3.log`: boundary 17.1 s; flip state 18.7 s; reloaded 19.6 s; reloaded line 20.4 s; after cycle 23.1 s; cycle reset line 23.3 s; cycle ledger 23.9 s; screenshot 24.3 s; marker 24.3 s.
- `npm test` 314/314; `npm run lint` 0; parity OK; fleet 3/3; `wc -l` 715. Anchors: `propagandaEngine.ts:172–180,235–245,669`; `PolityView.tsx:2292,2296`.

## Unverified

- Whether a fresh strike after the 0/2 reset lands (next task); whether cycle 3 clears the cap too; other techniques / targets after a cycle; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-174-01 — Browser-prove the reset cap is real: after cycle 2 reads 0/2, one landed Simple Sabotage takes Octavius Vex to 1/2 and psyche 90 → 80.**

## Confidence

**High** for the cycle clearing the heir count line and the ledger surviving the advance; **Medium** for broader coverage.

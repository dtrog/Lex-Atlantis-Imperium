# Wave 178 — Synthesis: the reloaded cycle-2 cap clears on cycle 3

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-177-01 closed.** After Quick Resume in the reloaded Wave 177 state (cycle 2, 11 records, 2/2, psyche 70, affinity -20, 909 DA) the cycle is advanced 2 → 3: the heir count line reads `Strikes this cycle: 0/2 — 2 left this cycle.` + Speculator edge again, and the ledger still reads `Zersetzung Ledger11 records · showing newest 8` with the same eight rows (cycles 2,2,1,8,7,6,5,4). 314/314, tsc 0, parity OK, fleet 3/3.

## What landed

- New focused proof `tests/e2e/zersetzung-cycle-three-reset-proof.mjs` (408 lines), seeded at the Wave 177 end state: cycle 2, 11 records, thisCycle 3, heirThisCycle 2, psyche 70, affinity -20, mood Rebellious, 909 DA.
- **Seed correction:** probe 5 (`zers_170_5`, synthetic cycle 3) retargeted to the agent Aurelia-VII, the same precedent as probe 6 in Wave 174. As an heir record it would count as one cycle-3 heir strike (count 1/2 instead of 0/2). Probe 5 is outside the visible slice; the ledger rows/summary are unchanged.
- Flow: boot → seed → Load Autosave → seed-check → reload → Quick Resume → Polity → HUD → (no preflight) → digest → Accept the Assignment → deed → Return to the Imperium → Seal the Ledger → cycle 3.
- After the cycle: cycle 3, dinarii 953 (+44), records 11, thisCycle 1 (only the agent probe `zers_170_5`), heirThisCycle 0, psyche 70, firstId zers_2_10.
- Count line after: `Strikes this cycle: 0/2 — 2 left this cycle.` + edge. Ledger after: `Zersetzung Ledger11 records · showing newest 8`, rows 80→70, 90→80, 100→90, probes 0–4 (cycles 2,2,1,8,7,6,5,4); probe 5 out, probe 4 in.
- screenshots: wave-178-heir-count-reset-cycle3.png (514,522 B), wave-178-ledger-after-cycle3.png (449,095 B).
- Fleet: fleet-manifest 98 total / 82 focused; README 98 files, 82 focused proofs, civic group 52. No src change.

## Limits

- The run ends at 31.6 s (boot 17.9 s): past the nominal ~30 s Chrome BTM window. It passed; the next proof should be a short fresh seed.
- One seed field differs from Wave 177 (probe 5 retargeted to agent) for the reason above; one reload path, one heir, one technique. The cycle-3 cap itself is not yet exercised.

## Evidence inspected

- /tmp/wave178-proof2.log EXIT 0 → WAVE178_ZERSETZUNG_CYCLE_THREE_RESET_PROOF_OK: booted 17.9; seeded 19.1; reloaded 20.7; preflight false 28.1; digest open 28.1; overlay Accept the Assignment 28.1; deed 28.8; overlay Return to the Imperium 29.1; digest top clear 29.6; after cycle 29.9; cycle reset line 30.3; screenshot 30.8; cycle ledger 31.1; screenshot 31.6.
- /tmp/wave178-proof1.log EXIT 1: heirThisCycle 1 !== 0 at the cycle-3 assert — probe 5 was still an heir record; fixed by the retarget; rerun EXIT 0.
- npm test 314/314; npm run lint 0; parity OK; fleet-manifest.test 3/3; node --check 408 lines.
- Anchors: propagandaEngine.ts:172–180, :235–245, :669; PolityView.tsx:2292,2296.

## Unverified

- Cycle-3 cap after this reset; other techniques or targets; the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-178-01 — Browser-prove the cycle-3 cap starts fresh: after the cycle 3 reset, one landed Simple Sabotage reads 1/2, psyche 70 → 60 (Paranoia), and the ledger flips to "12 records · showing newest 8" with the new record first.**

## Confidence

**High** that cycle 3 clears the strike counter; **Medium** for the broader loop given the 31.6 s run.

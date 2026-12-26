# Wave 178 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-177-01 closed.** A fresh focused proof seeded at the reloaded Wave 177 end state (cycle 2, eleven records, 2/2, psyche 70, affinity -20, 909 DA) advances the cycle 2 → 3 through the HUD button, the cycle digest and Seal the Ledger: the heir count line reads 0/2 again with the Speculator edge, and the ledger still reads `Zersetzung Ledger11 records · showing newest 8` with the same eight rows. 314/314, tsc 0, parity OK, fleet 3/3.

## What landed

- New focused proof `tests/e2e/zersetzung-cycle-three-reset-proof.mjs` (408 lines), seeded at the Wave 177 end state: cycle 2, 11 records, thisCycle 3, heirThisCycle 2, psyche 70, affinity -20, mood Rebellious, 909 DA.
- **Seed change:** boundary probe 5 (`zers_170_5`, synthetic cycle 3) is retargeted to the agent Aurelia-VII, exactly as probe 6 was retargeted in Wave 174 for cycle 2. Left as an heir record its cycle 3 would count as a first cycle-3 strike and the count line would read 1/2. Probe 5 is outside the visible slice either way; the rows and the ledger summary are unchanged.
- Flow: boot → Save dialog → seed → Load Autosave → seed-check → reload (resetAndBoot('', {clearStorage: false}) → Quick Resume → nav) → Polity → `hud-advance-cycle-btn` → (no preflight) → digest → Accept the Assignment → deed skipped → Return to the Imperium → digest top clear → Seal the Ledger → cycle 3 in autosave.
- After the cycle: cycle 3, dinarii 953 (+44 cycle income), records 11, thisCycle 1 (only boundary probe 5, agent), heirThisCycle 0, psyche 70, firstId zers_2_10.
- Heir count line after cycle 3: `Strikes this cycle: 0/2 — 2 left this cycle.` + `Speculator's Commission: +2 psyche on this strike.` — screenshot wave-178-heir-count-reset-cycle3.png.
- Ledger after cycle 3: `Zersetzung Ledger11 records · showing newest 8`, 8 rows: 80→70, 90→80, 100→90, probes 0–4; cycles 2,2,1,8,7,6,5,4; probe 5 out, probe 4 in — screenshot wave-178-ledger-after-cycle3.png.

## Evidence inspected

- Successful run: `/tmp/wave178-proof2.log` EXIT 0 at 31.6 s (boot 17.9 s) → WAVE178_ZERSETZUNG_CYCLE_THREE_RESET_PROOF_OK. Timings: seeded 19.1; reloaded 20.7; preflight false 28.1; digest 28.1; Accept 28.1; deed 28.8; Return 29.1; digest top clear 29.6; after cycle 29.9; reset line 30.3; screenshot 30.8; ledger 31.1; screenshot 31.6.
- First run `/tmp/wave178-proof1.log` EXIT 1 at the cycle-3 assert (heirThisCycle 1 !== 0): the cause was probe 5 still being a cycle-3 heir record. Fixed by the probe-5 retarget (same precedent as wave 174 probe 6); rerun EXIT 0.
- `npm test` 314/314; `npm run lint` 0; parity OK (314 files / 32217); fleet manifest test 3/3; fleet 98 total / 82 focused.
- Anchors: propagandaEngine.ts:172–180 (cycle strike counter), :235–245, :669; PolityView.tsx:2292,2296; zersetzungResolver.ts:700–701 (Junge path, not used here).

## Unverified

- The cycle-3 cap after this reset is not yet exercised; other targets/techniques; 3D-stage chips (W2-HARNESS-123-01).
- The proof ran at 31.6 s (boot 17.9 s) — past the nominal ~30 s Chrome BTM window; it passed, but the next proof should be a fresh short seed.

## Wave-2 task

**W2-ZERSETZUNG-178-01 — Browser-prove the cycle-3 cap starts fresh: after the cycle 3 reset, one landed Simple Sabotage reads 1/2, psyche 70 → 60 (Paranoia), and the ledger flips to "12 records · showing newest 8" with the new record first.**

## Confidence

**High** that cycle 3 clears the strike counter; **Medium** for the broader loop given the 31.6 s run.

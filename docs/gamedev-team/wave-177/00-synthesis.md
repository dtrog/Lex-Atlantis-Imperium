# Wave 177 — Synthesis: the completed cycle-2 cap closes a reload

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-176-01 closed.** After Quick Resume the heir count line still reads 2/2 with the Speculator edge, a further Simple Sabotage click is refused by the two-strikes toast, and the ledger still shows `Zersetzung Ledger11 records · showing newest 8` with cycles 2,2,1,8,7,6,5,4. 314/314, tsc 0, parity OK, fleet 3/3.

## What landed

- New focused proof `tests/e2e/zersetzung-cycle-two-reload-proof.mjs` (368 lines), seeded at the Wave 176 end state: cycle 2, 11 records, thisCycle 3, heirThisCycle 2, psyche 70, affinity -20, 909 DA, mood Rebellious.
- Quick Resume (`driver.resetAndBoot('', { clearStorage: false })` → `Quick Resume` → `nav[aria-label="Campaign Theaters"]`): reloaded state keeps cycle 2, 909 DA, 11 records (`zers_2_10` first, `zers_170_7` last), psyche 70, affinity -20.
- Reloaded ledger: `Zersetzung Ledger11 records · showing newest 8`, 8 rows: 80→70, 90→80, 100→90, probes 0–4; probe 5 stays out; cycles `2,2,1,8,7,6,5,4`.
- Reloaded count line: 2/2 + Speculator edge. A further Simple Sabotage click is refused (`… has already been worked 2 times this cycle …`), leaving 909 DA, 11 records, thisCycle 3, heirThisCycle 2, psyche 70 unchanged.
- Screenshots: wave-177-heir-2of2-after-reload.png, wave-177-ledger-after-reload.png, wave-177-refused-after-reload.png.
- Fleet: fleet-manifest.json 97 total / 81 focused; tests/e2e/README.md 97 files, 81 focused proofs, civic group 51. No src change.

## Limits

- The proof seeds the post-176 state directly instead of replaying the 24.4 s Wave 176 proof; that seeded shape is the exact autosave values asserted there. One reload path, one heir, one technique.
- The run ends at 28.9 s (boot 20.2 s) — at the top of the ~30 s Chrome BTM window; the next proof should be a fresh, shorter proof seeded in cycle 2.

## Evidence inspected

- /tmp/wave177-proof1.log: EXIT 0 first try → WAVE177_ZERSETZUNG_CYCLE_TWO_RELOAD_PROOF_OK. booted 20.2; seeded 21.5; reloaded 22.6; reloaded state 23.8; reloaded ledger 27.2; screenshot 27.8; reloaded count line 28.0; screenshot 28.5; reloaded refusal 28.5; screenshot 28.9.
- npm test 314/314; npm run lint 0; node scripts/test-parity.mjs PARITY OK; fleet-manifest.test 3/3; node --check 368 lines.
- Anchors: propagandaEngine.ts:172–180 (cycle strike counter), :235–245 (zersetzungLedgerCountLabel), :669 (prepend + slice); PolityView.tsx:2292,2296.

## Unverified

- Cycle 3 after the completed cap; other techniques or targets; the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-177-01 — Browser-prove the reloaded cap clears on the next cycle: advance from cycle 2 to cycle 3, the heir count line reads 0/2 again, and the eleven-record ledger still shows "11 records · showing newest 8".**

## Confidence

**High** for the reload preserving the completed cap; **Medium** for the broader Zersetzung loop.

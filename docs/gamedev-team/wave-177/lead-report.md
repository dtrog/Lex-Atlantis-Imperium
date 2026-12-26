# Wave 177 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-176-01 closed.** A fresh proof seeded in the exact Wave 176 state (cycle 2, 11 records, 2/2, psyche 70, affinity -20, 909 DA) survives Quick Resume: the count line still reads 2/2 with the Speculator edge, a further Simple Sabotage click is refused, and the ledger still shows `Zersetzung Ledger11 records · showing newest 8`. 314/314, tsc 0, parity OK, fleet 3/3.

## What landed

- New focused proof `tests/e2e/zersetzung-cycle-two-reload-proof.mjs` (368 lines), seeded directly in the Wave 176 end state: cycle 2, 11 records (`zers_2_10`, `zers_2_9`, `zers_1_8`, probes 0..7), thisCycle 3, heirThisCycle 2, psyche 70, affinity -20, 909 DA, mood Rebellious.
- After Quick Resume (fresh session, same localStorage): cycle 2, 909 DA, 11 records, first `zers_2_10`, last `zers_170_7`, psyche 70, affinity -20 all survive.
- Count line after the reload: `Strikes this cycle: 2/2 — the next strike is refused until the next cycle.` with the Speculator edge; the count is unchanged by a further Simple Sabotage click, refused by the two-strikes toast; dinarii 909, records 11, thisCycle 3, heirThisCycle 2, psyche 70 all unchanged.
- Ledger after the reload: `Zersetzung Ledger11 records · showing newest 8`, 8 rows (80→70 strike, 90→80 strike, 100→90 flip, probes 0–4), cycles `2,2,1,8,7,6,5,4`; probe 5 stays out.
- Screenshots `docs/screenshots/wave-177-heir-2of2-after-reload.png` (515,568 B), `wave-177-ledger-after-reload.png` (429,428 B), `wave-177-refused-after-reload.png` (515,726 B); EXIT 0 at 28.9 s (boot 20.2 s) → `WAVE177_ZERSETZUNG_CYCLE_TWO_RELOAD_PROOF_OK`, `/tmp/wave177-proof1.log`.
- Registered in fleet-manifest.json + tests/e2e/README.md (97 files / 81 focused); no `src/` change.

## Evidence inspected

- `/tmp/wave177-proof1.log`: seeded 21.5 s; reloaded 22.6 s; reloaded state 23.8 s; reloaded ledger 27.2 s; ledger screenshot 27.8 s; reloaded count line 28.0 s; count screenshot 28.5 s; reloaded refusal 28.5 s; refusal screenshot 28.9 s; marker 28.9 s.
- `npm test` 314/314; `npm run lint` 0; parity OK; fleet manifest test 3/3; `wc -l` 368. Anchors: `propagandaEngine.ts:172–180,235–245,669`; `PolityView.tsx:2292,2296`.

## Unverified

- Cycle 3 after the completed cap; other techniques / targets; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-177-01 — Browser-prove the reloaded cap clears on the next cycle: advance from cycle 2 to cycle 3, the heir count line reads 0/2 again, and the eleven-record ledger still shows "11 records · showing newest 8".**

## Confidence

**High** for the reload preserving the completed cap; **Medium** for broader coverage.

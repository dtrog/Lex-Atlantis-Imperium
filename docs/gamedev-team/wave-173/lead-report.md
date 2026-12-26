# Wave 173 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-172-01 closed.** After Quick Resume, House & Heirs reads 2/2 with the Speculator edge; one further Simple Sabotage click is refused by the two-strikes toast (dinarii 955, 9 records, forTarget 2, psyche 90, firstId zers_1_8). 314/314, tsc 0, parity OK, fleet 3/3.

## What landed

- `tests/e2e/zersetzung-ledger-boundary-proof.mjs` 450 → 525 lines; new **reload-lineage → reload-heir-open → reload-refused → reload-refused-shot** phases after the WAVE172 marker.
- Count line after Quick Resume: `Strikes this cycle: 2/2 — the next strike is refused until the next cycle.` + edge `Speculator's Commission: +2 psyche on this strike.`
- Simple Sabotage click → `[role="status"]` toast “Octavius Vex has already been worked 2 times this cycle — the shadow leaves the target in peace until the next cycle.”; autosave unchanged: dinarii 955, records 9, forTarget 2, psyche 90, firstId zers_1_8, count still 2/2.
- Screenshot `docs/screenshots/wave-173-post-reload-cap-refused.png` (515,513 B); EXIT 0 at 21.8 s (boot 15.8 s) → `WAVE173_ZERSETZUNG_RELOAD_CAP_PROOF_OK`, `/tmp/wave173-proof1.log`.
- No `src/` change; fleet unchanged (95 total / 79 focused); fleet manifest test 3/3.

## Evidence inspected

- `/tmp/wave173-proof1.log`: boundary 17.6 s; flip state 19.3 s; flip ledger 19.5 s; reloaded 20.4 s; reloaded state 20.4 s; reloaded ledger 20.6 s; reloaded line 21.3 s; refusal toast 21.3 s; reloaded refused 21.3 s; screenshot 21.8 s; marker 21.8 s.
- `npm test` 314/314; `npm run lint` 0; parity OK; fleet 3/3; `wc -l` 525. Anchors: `propagandaEngine.ts:235–245,669`; `PolityView.tsx:2292,2296`; `App.tsx:808–813`.

## Unverified

- Whether a cycle advance after the reload clears the cap and keeps the nine-record ledger; other techniques / targets after a reload; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-173-01 — Browser-prove the reloaded cap is cleared by the cycle: after the refused strike, advance the cycle to 2 and the heir count line reads 0/2, while the ledger still reads “9 records · showing newest 8” with Simple Sabotage row 0.**

## Confidence

**High** for cap persistence across the reload; **Medium** for broader coverage.

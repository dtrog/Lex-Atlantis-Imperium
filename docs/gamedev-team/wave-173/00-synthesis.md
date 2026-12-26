# Wave 173 — Synthesis: the cap survives the reload

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-172-01 closed.** After Quick Resume, the heir count line still reads **`Strikes this cycle: 2/2 — the next strike is refused until the next cycle.`** with the Speculator edge. One further Simple Sabotage click raises the two-strikes toast (**“Octavius Vex has already been worked 2 times this cycle — the shadow leaves the target in peace until the next cycle.”**) and leaves the autosave untouched: dinarii 955, 9 records, forTarget 2, psyche 90, firstId `zers_1_8`. 314/314 tests, tsc 0, parity OK, fleet 3/3 (95 files / 79 focused).

## What landed

- Extended `tests/e2e/zersetzung-ledger-boundary-proof.mjs` (450 → 525 lines) after the WAVE172 marker with the **reload-lineage → reload-heir-open → reload-refused → reload-refused-shot** phases.
- After Quick Resume: `polity-subtab-lineage` → `domus-subtab-family` → open the `Zersetzung — Decompose Octavius Vex` summary → the count line equals COUNT_TWO and the edge line equals `Speculator's Commission: +2 psyche on this strike.`
- Clicked Simple Sabotage: waited for the `[role="status"]` toast naming the cap and the reset; asserted dinarii 955, records 9, forTarget 2, psyche 90, count still 2/2, firstId `zers_1_8` — a refused post-reload strike spends no DA and writes no record.
- Screenshot: `docs/screenshots/wave-173-post-reload-cap-refused.png` (515,513 B, 1440×900) — the toast above the heir panel, the 2/2 line, 955 DA, Affinity 20.
- Run: EXIT 0 at **21.8 s** (boot 15.8 s), `/tmp/wave173-proof1.log` → `WAVE173_ZERSETZUNG_RELOAD_CAP_PROOF_OK`; boundary (17.6 s), flip (18.3–19.5 s) and reload (20.4–21.1 s) phases re-passed in the same run.
- No `src/` change; fleet entry unchanged (same proof file; 95 total / 79 focused); fleet manifest test 3/3.

## Limits

- One reload path (Quick Resume), one target (the heir), one technique (Simple Sabotage).
- The cap for another technique, another target kind (agent / slave), or after a cycle advance is not part of this proof.
- 3D-stage chips (W2-HARNESS-123-01) remain unverified.

## Evidence inspected

- `/tmp/wave173-proof1.log`: booted 15.8; seeded 17.0; boundary 17.6; flip line 18.3; flip state 19.3; flip ledger 19.5; reloaded 20.4; reloaded state 20.4; reloaded ledger 20.6; reloaded line 21.3 (2/2 + edge); refusal toast 21.3; reloaded refused 21.3 (dinarii 955, records 9, forTarget 2, psyche 90); screenshot 21.8; marker 21.8; EXIT 0.
- `npm test` 314/314; `npm run lint` 0; parity OK (314 files, 32217 raw); fleet manifest 3/3; `wc -l` proof 525.
- Screenshot viewed: toast visible above the heir panel, count line 2/2, DA 955, Affinity 20.
- Anchors: `propagandaEngine.ts:235–245` count label, `:669` prepend + slice; `PolityView.tsx:2292,2296`; toast 4200 ms `App.tsx:808–813`.

## Unverified

- Whether a cycle advance after the reload clears the cap and keeps the nine-record ledger; other techniques / targets after a reload; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-173-01 — Browser-prove the reloaded cap is cleared by the cycle: after the refused strike, advance the cycle to 2 and the heir count line reads 0/2, while the ledger still reads “9 records · showing newest 8” with Simple Sabotage row 0.**

## Confidence

**High** for the cap surviving the reload (count-line equality, toast text, autosave re-read); **Medium** for broader coverage.

# Wave 171 — Synthesis: the ledger flips at nine — one landed strike pushes the oldest probe out

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-170-01 closed.** From the eight-record boundary state (summary `Zersetzung Ledger8 records`) one landed **Simple Sabotage** (45 DA, cycle 1) flips the Overview ledger to **`Zersetzung Ledger9 records · showing newest 8`**, keeps **8 rows**, puts the new Simple Sabotage record first, and drops the oldest boundary probe (`Ledger boundary probe 7`) from the slice. 314/314 tests, tsc 0, parity OK, fleet 3/3 (95 files / 79 focused).

## What landed

- Extended `tests/e2e/zersetzung-ledger-boundary-proof.mjs` (225 → 365 lines) after the WAVE170 marker; same seed (Speculator, heir_170 Octavius Vex, eight probes cycles 8→1, `dinarii` 1000).
- New phases: **flip-lineage** → House & Heirs → open `Zersetzung — Decompose Octavius Vex`: count line reads `Strikes this cycle: 1/2 — 1 left this cycle.` (the cycle-1 probe already counts) with the Speculator edge line; **flip-strike** clicks Simple Sabotage → count flips to `Strikes this cycle: 2/2 — the next strike is refused until the next cycle.`
- Autosave after the strike: **9 records**; record 0 is **`zers_1_8`** (cycle 1, `simple_sabotage`, heir) with summary `Simple Sabotage against your kin Octavius Vex (psyche 100→90). The Speculator's Commission adds +2 psyche.`; record 8 is the old oldest **`zers_170_7`**; psyche 100 → 90; affinity 40 → 20; mood Rebellious; dinarii 1000 → 955 (45 DA).
- **flip-ledger**: Overview summary is exactly `Zersetzung Ledger9 records · showing newest 8`; 8 rows; row 0 is the new Simple Sabotage record; rows 1–7 are probes 0–6; visibleCycles `[1,8,7,6,5,4,3,2]`; text has no `Ledger boundary probe 7` but still has probe 6.
- Screenshot: `docs/screenshots/wave-171-ledger-eight-to-nine-flip.png` (429,617 B, 1440×900) — 955 DA, `9 records · showing newest 8`, top row Simple Sabotage, then Time Is a Circle cycles 8, 7, 6.
- Run: EXIT 0 at **18.6 s** (boot 14.5 s), `/tmp/wave171-proof1.log` → `WAVE171_ZERSETZUNG_LEDGER_FLIP_PROOF_OK`; the Wave 170 boundary phase still passed in the same run (screenshot 418,458 B).
- No `src/` change. No new fleet entry (same proof file; fleet 95 total / 79 focused unchanged); fleet manifest test 3/3.

## Limits

- The flip is proved for **Simple Sabotage on an heir** in cycle 1; other techniques/targets share the same count label and slice but are not re-proved here.
- The new record is validated by the summary text and read order; the row ordering is array order (new records prepend, `propagandaEngine.ts:669`), not a sort by cycle.
- The proof is now 365 lines / ~19 s; slow boots can still push it toward the ~30 s Chrome BTM window.
- 3D-stage chips (W2-HARNESS-123-01) remain unverified.

## Evidence inspected

- `/tmp/wave171-proof1.log`: boundary 16.3 s (`Zersetzung Ledger8 records`, rows 8, cycles 8→1); flip line 16.9 s (1/2); count 2/2 16.9 s; flip state 18.0 s (records 9, first zers_1_8, last zers_170_7, psyche 90, dinarii 955); flip ledger 18.2 s (summary `Zersetzung Ledger9 records · showing newest 8`, rows 8, visibleCycles 1,8,7,6,5,4,3,2); screenshot 18.6 s; marker 18.6 s; EXIT 0.
- `npm test` 314/314; `npm run lint` 0; parity OK; fleet manifest 3/3; `wc -l` proof 365.
- Screenshot `wave-171-ledger-eight-to-nine-flip.png` viewed: header count 955 DA, ledger title and 9-record slice note, new top row, no probe 7.
- Anchors: `propagandaEngine.ts:658` record id, `:669` prepend + slice, `:235–245` count label; `PolityView.tsx:2292,2296`.

## Unverified

- The other techniques/targets flipping the same label; reload persistence of the flipped ledger; ledgers above nine records; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-171-01 — Browser-prove the flipped ledger survives a reload: after the eight→nine flip, a fresh session (Load Autosave) still reads "9 records · showing newest 8", with the Simple Sabotage record first and boundary probe 7 still out of the slice.**

## Confidence

**High** for the boundary flip (exact summary equality, row-by-row assertions, autosave record identity and cost); **Medium** for wider technique coverage.

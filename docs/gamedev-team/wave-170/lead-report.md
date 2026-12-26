# Wave 170 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-169-01 closed.** New `tests/e2e/zersetzung-ledger-boundary-proof.mjs` (225 lines) seeds **exactly eight** Zersetzung records: the Overview ledger summary is exactly "Zersetzung Ledger8 records" (no slice note), 8 rows render and the oldest (cycle 1) is visible. 314/314, tsc 0, parity OK, fleet 3/3 (95 files / 79 focused).

## What landed

- New proof cloned from the Wave 169 ledger-slice proof: eight records `zers_170_0..7`, cycles 8→1, summaries `Ledger boundary probe i — … (psyche 100−i→99−i).`
- Asserts: summary equality `Zersetzung Ledger8 records`; no `showing newest` and no `9 records`; rows 8; row i equals RECORDS[i].summary for i 0..7; row 0 cycle 8; row 7 cycle 1; `Ledger boundary probe 7` present; visibleCycles 8→1.
- Screenshot `docs/screenshots/wave-170-ledger-eight-records.png` (416,998 B); EXIT 0 at 21.8 s (boot 19.2 s), `/tmp/wave170-proof1.log` → `WAVE170_ZERSETZUNG_LEDGER_BOUNDARY_PROOF_OK`.
- Fleet: adds `{file: zersetzung-ledger-boundary-proof.mjs, kind: focused, group: civic-domus-dark-verbs}`; counts 95 / 79 focused; README updated; fleet test 3/3.
- No `src/` change; no unit-test change.

## Evidence inspected

- `/tmp/wave170-proof1.log`: booted 19.2; seeded 20.5 (records 8); ledger boundary 21.4 (summary `Zersetzung Ledger8 records`, rows 8, visibleCycles 8→1); screenshot 21.8; marker 21.8.
- `npm test` 314/314; `npm run lint` 0; parity files=314 raw=32217; fleet manifest 3/3; `wc -l` proof 225.
- Anchors: `PolityView.tsx:2292,2296`; `propagandaEngine.ts:235–245`.

## Unverified

- The ≤8 live wording below 8 (unit only); a live eight → nine flip; ledgers > 9; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-170-01 — Browser-prove the ledger flip at the boundary: from the eight-record state (summary "8 records"), one landed Simple Sabotage in cycle 1 flips the summary to "9 records · showing newest 8" and pushes the oldest boundary probe out of the 8-row slice.**

## Confidence

**High** for the boundary proof; **Medium** for the nine side (Wave 169's separate run).

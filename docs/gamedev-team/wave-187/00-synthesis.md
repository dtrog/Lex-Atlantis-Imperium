# Wave 187 — Synthesis: the cycle-5 strike crosses into Mental breakdown

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-186-01 closed.** A new focused proof, seeded at the Wave 186 end state (cycle 5, 15 records, count line 0/2, psyche 30), lands one Simple Sabotage: count line 1/2 with the Speculator edge, psyche 30 → 20 and the disorder becomes Mental breakdown, affinity stays clamped at −100, dinarii 861 → 816, records 15 → 16, and the ledger flips to `Zersetzung Ledger16 records · showing newest 8`.

## What landed

- New `tests/e2e/zersetzung-cycle-five-strike-proof.mjs` (396 lines), cloned from the cycle-4 strike proof: adds `STRIKE6_SUMMARY` (40→30), `STRIKE7_SUMMARY` (30→20, Mental breakdown), `STRIKE5_RECORD` (`zers_4_13`), `STRIKE6_RECORD` (`zers_4_14`), `CYCLE_FIVE_AGENT` and the probe-3 agent branch; `START_RECORDS` is the 15-record cycle-5 set.
- Seed: cycle 5, 861 DA, 15 records, thisCycle 1, heirThisCycle 0, psyche 30, disorder Paranoid delusions, affinity −100, mood Rebellious.
- After one Simple Sabotage (45 DA): count line `Strikes this cycle: 1/2 — 1 left this cycle.` + edge; new record `zers_5_15` first (summary names 30→20, Mental breakdown and the +2 Speculator edge); records 16, thisCycle 2, heirThisCycle 1; psyche 20, disorder Mental breakdown, affinity −100 (clamped), dinarii 816.
- Ledger after: `Zersetzung Ledger16 records · showing newest 8`; rows = the new strike, 40→30, 50→40, 60→50, 70→60, 80→70, 90→80, 100→90; cycles 5,4,4,3,3,2,2,1; boundary probe 0 leaves the slice.
- Registered in `fleet-manifest.json` / `tests/e2e/README.md`: 105 total / 89 focused, Civic group 59. New screenshots: wave-187-heir-strike-cycle5.png (515,032 B), wave-187-ledger-sixteen-records.png (441,874 B).

## Limits

- The seed replays the Wave 186 end state directly; one heir, one technique, one strike.
- The cycle-5 cap, the reload after this strike and the asylum commitment at psyche 0 are not exercised; 3D-stage chips remain unverified (W2-HARNESS-123-01).

## Evidence inspected

- /tmp/wave187-proof1.log EXIT 0 at 13.9 s (boot 10.2 s) → WAVE187_ZERSETZUNG_CYCLE_FIVE_STRIKE_PROOF_OK: seeded 11.2; count before strike 11.9; count flipped 1/2 11.9; deed skipped 12.9; strike state 12.9; screenshot 13.3; strike ledger 13.5; screenshot 13.9.
- Strike state: {cycle:5, dinarii:816, records:16, thisCycle:2, heirThisCycle:1, first:'zers_5_15', last:'zers_170_7', psyche:20, disorder:'Mental breakdown', affinity:-100}.
- npm test 314/314; npm run lint 0; parity OK (314 files / 32217); fleet-manifest.test 3/3; wc -l 396.

## Unverified

- The cycle-5 cap, reload, and sanity after a further strike; other techniques/targets; the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-187-01 — Browser-prove the cycle-5 cap completes at Mental breakdown: from 1/2, a second landed Simple Sabotage reads 2/2, takes psyche 20 → 10 (still Mental breakdown), a third click is refused, and the ledger flips to "17 records · showing newest 8".**

## Confidence

**High** that one cycle-5 Simple Sabotage lands at 1/2 with psyche 20 and Mental breakdown, with the ledger at 16 records; **Medium** for the broader loop because the seed is direct and one heir/technique is exercised.

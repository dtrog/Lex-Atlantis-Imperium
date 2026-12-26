# Wave 175 — Synthesis: the reset cap is real — the next strike lands

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-174-01 closed.** In cycle 2, after the heir count line reads **`Strikes this cycle: 0/2 — 2 left this cycle.`**, one landed Simple Sabotage takes it to **`Strikes this cycle: 1/2 — 1 left this cycle.`**. The heir's psyche drops **90 → 80**, dinarii **999 → 954**, records **9 → 10** (new `zers_2_9` first), affinity 0, mood Rebellious. The Overview ledger then reads **`Zersetzung Ledger10 records · showing newest 8`** with the new record row 0, the cycle-1 Simple Sabotage row 1, and cycles `2,1,8,7,6,5,4,3`. 314/314 tests, tsc 0, parity OK, fleet 3/3 (95 files / 79 focused).

## What landed

- Extended `tests/e2e/zersetzung-ledger-boundary-proof.mjs` (715 → 838 lines) after the WAVE174 marker with **after-cycle-lineage → after-cycle-strike → after-cycle-strike-state → after-cycle-strike-shot → after-cycle-strike-ledger**.
- Before the click: count line `Strikes this cycle: 0/2 — 2 left this cycle.` + edge `Speculator's Commission: +2 psyche on this strike.`; after the click: `Strikes this cycle: 1/2 — 1 left this cycle.`.
- Autosave after the strike: cycle 2, dinarii 954, records 10, thisCycle 2, heirThisCycle 1; first record `zers_2_9` (cycle 2, simple_sabotage, heir, Octavius Vex) with summary `Simple Sabotage against your kin Octavius Vex (psyche 90→80). The Speculator's Commission adds +2 psyche.`; last record still `zers_170_7`; psyche 80, affinity 0, mood Rebellious.
- Ledger after the strike: summary exactly `Zersetzung Ledger10 records · showing newest 8`, 8 rows, row 0 the new record, row 1 the cycle-1 Simple Sabotage record, rows 2–7 boundary probes 0–5; probe 6 leaves the slice; cycles `2,1,8,7,6,5,4,3`.
- Screenshot: `docs/screenshots/wave-175-heir-strike-after-reset.png` (512,363 B, 1440×900) — cycle 2, 954 DA, count line 1/2 with the Speculator edge, Affinity 0.
- Run: EXIT 0 at **25.5 s** (boot 14.5 s), `/tmp/wave175-proof1.log` → `WAVE175_ZERSETZUNG_RESET_STRIKE_PROOF_OK`; all earlier boundary/flip/reload/cycle phases re-passed in the same run.
- No `src/` change; fleet entry unchanged (same proof file; 95 total / 79 focused); fleet manifest test 3/3.

## Limits

- One target (the heir), one technique (Simple Sabotage), cycle 2, the reload path.
- The screenshot shows the count line and DA; psyche comes from the autosave (the Domus panel does not render it).
- Only the first strike after the reset: the second strike → 2/2 and the third refusal are not yet proved; cycle 3 is not covered.
- The boundary proof is now ~25.5 s — close to the ~30 s macOS Chrome BTM budget; the next extension should consider a fresh focused proof seeded in cycle 2.
- 3D-stage chips (W2-HARNESS-123-01) remain unverified.

## Evidence inspected

- `/tmp/wave175-proof1.log`: booted 14.5; seeded 15.6; boundary 16.3; cycle reset line 22.6; cycle ledger 23.2; line before reset strike 23.8; heir count flipped to 1/2 23.8; deed skipped 24.9; reset strike state 24.9 (`{"records":10,"first":"zers_2_9","psyche":80,"dinarii":954,"count":"Strikes this cycle: 1/2 — 1 left this cycle."}`); screenshot 25.3; after reset strike ledger 25.5; marker 25.5; EXIT 0.
- `npm test` 314/314 (0 fail); `npm run lint` 0; parity OK; fleet manifest 3/3; `wc -l` proof 838.
- Screenshot viewed: cycle 2 header, 954 DA, 1/2 count line + Speculator edge, Affinity 0.
- Anchors: `propagandaEngine.ts:172–180` cap filter, `:235–245` count label, `:669` prepend + slice; `PolityView.tsx:2292,2296`.

## Unverified

- Whether the second cycle-2 strike reaches 2/2 and the third is refused; what cycle 3 does; other techniques / targets; 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-175-01 — Browser-prove the cycle-2 cap completes: a second landed Simple Sabotage after the reset takes the heir to 2/2, psyche 80 → 70, and a third click is refused.**

## Confidence

**High** for the reset strike landing (count line, autosave state, ledger); **Medium** for broader coverage.

# Wave 151 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-150-01 closed.** The new AppDriver proof `tests/e2e/zersetzung-heir-slave-proof.mjs` (355 lines) reads the heir and slave Zersetzung count lines in the real Polity Domus: both start `0/2 — two left this cycle`, one landed Simple Sabotage flips each to `1/2 — one left`, and the ledger carries both records with the exact numbers (heir psyche 100 → 90; slave work 40 → 55, health 80 → 72; 45 DA each). 313/313 tests; tsc 0; parity OK; fleet 3/3; no source change.

## What landed

- `tests/e2e/zersetzung-heir-slave-proof.mjs` (355 lines), new: seeded Speculator heir Octavius Vex and slave Aelia the Bound → House & Heirs count `0/2` + Speculator edge → Simple Sabotage → count `1/2`, psyche 90, dinarii 955 → Servitude count `0/2` (no edge) → Simple Sabotage → count `1/2`, workRate 55, health 72, dinarii 910, two records → back to heir still `1/2` → `WAVE151_ZERSETZUNG_HEIR_SLAVE_PROOF_OK` at 15.5 s.
- Proof helper `dismissDeed()` (`:49`) waits for the `deed-cinematic-skip` control (armed after 1000 ms at `DeedCinematic3D.tsx:73`) and closes the 3D deed overlay before post-strike assertions; `driver.waitFor` callbacks pass constants via their args array (`:246`, `:255`).
- Screenshots: `docs/screenshots/wave-151-heir-count-zero.png`, `wave-151-heir-count-one.png`, `wave-151-slave-count-zero.png`, `wave-151-slave-count-one.png` (1440×900; 518,619 / 518,499 / 289,543 / 281,021 B).
- Fleet manifest: `zersetzung-heir-slave-proof.mjs` focused, group `civic-domus-dark-verbs`; total 82 / focused 66; tests/e2e/README.md inventory, heading and group list updated.

## Evidence inspected

- `/tmp/wave151-proof7.log`: EXIT 0; full run 15.5 s; the four screenshots written; `WAVE151_ZERSETZUNG_HEIR_SLAVE_PROOF_OK`.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191 lexical=32191; fleet manifest 3/3.
- Anchors: `PolityView.tsx:5186,5190,5625,5629`; `propagandaEngine.ts:204,221`; proof `:33–38,49,243–348`.

## Unverified

- Heir/slave cap refusal at 2/2 and the next-cycle reset to 0/2 (`W2-ZERSETZUNG-151-01`); the remaining ten techniques; the 3D-stage chips (`W2-HARNESS-123-01`).

## Wave-2 task

**W2-ZERSETZUNG-151-01 — Browser-prove the heir and slave at 2/2: a third strike is refused and the next cycle returns 0/2 (two left).**

## Confidence

**High** on the heir and slave count lines and the fresh 0/2 → 1/2 transition; **Medium** on the cap and cycle boundary until a browser proof reads them.

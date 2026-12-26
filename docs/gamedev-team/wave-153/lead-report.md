# Wave 153 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-152-01 closed.** `tests/e2e/zersetzung-cap-reset-proof.mjs` 442 → 517 lines adds phase `heir-restrike`: after the cycle-2 0/2 reset, one landed Simple Sabotage reads `1/2 — 1 left this cycle.`, psyche 80 → 70, dinarii 1044 → 999 and a fifth ledger record stamped cycle 2. 313/313 tests; tsc 0; parity OK; fleet 3/3; no source change.

## What landed

- `tests/e2e/zersetzung-cap-reset-proof.mjs` (517 lines), extended after the wave-152 reset checkpoint: back to House & Heirs → heir Zersetzung details (count still 0/2) → click Simple Sabotage → count flips to `1/2 — 1 left this cycle.` with the Speculator edge → autosave holds cycle 2, dinarii 999, total records 5, thisCycle 1, heirThisCycle 1, record `Simple Sabotage` / `targetKind: heir` / `targetName: Octavius Vex` / cycle 2 / summary `Simple Sabotage against your kin Octavius Vex (psyche 80→70). The Speculator's Commission adds +2 psyche.` → psyche 70, disorder null, affinity −20 → deed cinematic skipped → screenshot.
- `docs/screenshots/wave-153-heir-restrike.png` (512,322 B, 1440×900): cycle 2, DA 999, the 1/2 caption and the edge line; hit-tested before capture.
- Run: EXIT 0 at 16.8 s (boot 9.6 s), `/tmp/wave153-proof1.log`; prints `WAVE152_ZERSETZUNG_CAP_RESET_PROOF_OK` then `WAVE153_ZERSETZUNG_RESET_RESTRIKE_PROOF_OK`.
- Fleet entry unchanged (same file, focused, group `civic-domus-dark-verbs`, total 83 / focused 67); no unit-test file and no `src/` change.

## Evidence inspected

- `/tmp/wave153-proof1.log`: restrike count flipped 15.4, restrike state 16.1, deed skipped 16.4, screenshot 16.8, new marker 16.8; prior refusal/reset times unchanged.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191 lexical=32191; fleet manifest 3/3.
- Anchors: `propagandaEngine.ts:602` heir summary, `:564` psyche hit, `:325–330` `psycheDisorder`, `:130` cost 45 DA, `:204` count line, `:221` edge line; `PolityView.tsx:5186,5190`.

## Unverified

- The slave restrike after the reset; the other ten techniques; a single-run 0 → 1 → 2 → refused → reset → 1 walk; the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-153-01 — Browser-prove the slave's restrike after the reset: cycle 2 reads 0/2, one landed Simple Sabotage takes Aelia the Bound to 1/2, workRate 70 → 85 and health 64 → 56.**

## Confidence

**High** on the heir's post-reset strike (one real click, autosaved record, exact numbers, screenshot); **Medium** for the slave until its restrike is read.

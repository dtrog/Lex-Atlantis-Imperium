# Wave 154 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-153-01 closed.** `tests/e2e/zersetzung-cap-reset-proof.mjs` 517 → 597 lines adds phase `slave-restrike`: after the cycle-2 0/2 reset, one landed Simple Sabotage reads `1/2 — 1 left this cycle.` (no edge), workRate 70 → 85, health 64 → 56, dinarii 999 → 954 and a sixth ledger record stamped cycle 2. 313/313 tests; tsc 0; parity OK; fleet 3/3; no source change.

## What landed

- `tests/e2e/zersetzung-cap-reset-proof.mjs` (597 lines), extended after the Wave 153 `heir-restrike` checkpoint: Servitude → slave Zersetzung details (count still 0/2, no edge) → click Simple Sabotage → count flips to `1/2 — 1 left this cycle.` with no edge → autosave holds cycle 2, dinarii 954, total records 6, thisCycle 2, slaveThisCycle 1, record `Simple Sabotage` / `targetKind: slave` / `targetName: Aelia the Bound` / cycle 2 / summary `Simple Sabotage against slave Aelia the Bound (+15 work, -8 health).` → workRate 85, health 56 → deed cinematic skipped → screenshot.
- `docs/screenshots/wave-154-slave-restrike.png` (280,307 B, 1440×900): cycle 2, DA 954, HP 56, Work 85, the 1/2 caption and no edge line; hit-tested before capture.
- Run: EXIT 0 at 17.8 s (boot 9.2 s), `/tmp/wave154-proof1.log`; prints `WAVE152_ZERSETZUNG_CAP_RESET_PROOF_OK`, `WAVE153_ZERSETZUNG_RESET_RESTRIKE_PROOF_OK` then `WAVE154_ZERSETZUNG_SLAVE_RESTRIKE_PROOF_OK`.
- Fleet entry unchanged (same file, focused, group `civic-domus-dark-verbs`, total 83 / focused 67); no unit-test file and no `src/` change.

## Evidence inspected

- `/tmp/wave154-proof1.log`: slave restrike count flipped 16.5, slave restrike state 17.2 (`dinarii: 954`, `total: 6`, `thisCycle: 2`, `slaveThisCycle: 1`, `workRate: 85`, `health: 56`), deed skipped 17.5, screenshot 17.8, new marker 17.8; prior refusal/reset/heir-restrike times unchanged.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191 lexical=32191; fleet manifest 3/3.
- Anchors: `propagandaEngine.ts:638` slave summary, `:130` cost 45 DA, `:204` count line, `:221` edge line; `PolityView.tsx:5625,5629` slave count / edge.

## Unverified

- Whether the cycle-2 cap re-arms after the reset; the other ten techniques; a single-run 0 → 1 → 2 → refused → reset → 1 walk; the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-154-01 — Browser-prove the cap re-arms after the reset: the heir's second cycle-2 Simple Sabotage reads 2/2, psyche 70 → 60 (Paranoia), and a third click is refused.**

## Confidence

**High** on the slave's post-reset strike (one real click, autosaved record, exact numbers, screenshot); **Medium** that the cap re-arms until that refusal is read.

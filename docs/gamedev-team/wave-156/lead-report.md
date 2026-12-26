# Wave 156 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS — W2-ZERSETZUNG-155-01 closed.** `tests/e2e/zersetzung-cap-reset-proof.mjs` 712 → 822 lines adds phase `slave-recap`: from 1/2 the slave's second cycle-2 Simple Sabotage reads 2/2, takes workRate 85 → 100 and health 56 → 48, dinarii 909 → 864, and writes an eighth record. A third click is refused by toast without changing anything. 313/313 tests; tsc 0; parity OK; fleet 3/3; no source change.

## What landed

- `tests/e2e/zersetzung-cap-reset-proof.mjs` (822 lines), extended after the Wave 155 `heir-recap` checkpoint: Servitude → Aelia the Bound details 1/2, no edge → click Simple Sabotage → count flips to 2/2 → autosave holds cycle 2, dinarii 864, total 8, thisCycle 4, slaveThisCycle 2, record `Simple Sabotage` / `targetKind: slave` / cycle 2 / summary `Simple Sabotage against slave Aelia the Bound (+15 work, -8 health).` → workRate 100, health 48 → deed skipped → screenshot → third click → refusal toast → state unchanged (864 DA, total 8, thisCycle 4, workRate 100, health 48, caption 2/2) → screenshot.
- `docs/screenshots/wave-156-slave-cap-rearmed.png` (281,524 B, 1440×900): cycle 2, DA 864, HP 48, Work 100, 2/2 caption.
- `docs/screenshots/wave-156-slave-refused-again.png` (293,024 B, 1440×900): the refusal toast over the 2/2 caption.
- Run: EXIT 0 at 34.0 s (boot 20.7 s), `/tmp/wave156-proof1.log`; prints `WAVE152_…` through `WAVE155_…` then `WAVE156_ZERSETZUNG_SLAVE_REARMED_CAP_PROOF_OK`.
- Fleet entry unchanged (same file, focused, group `civic-domus-dark-verbs`, total 83 / focused 67); no unit-test file and no `src/` change.

## Evidence inspected

- `/tmp/wave156-proof1.log`: slave recap count flipped 32.2, slave recap state 32.9, deed skipped 33.2, screenshot 33.6, recap refusal 33.6, screenshot 34.0, new marker 34.0; earlier phases still pass.
- `npm test` 313/313; `npm run lint` 0; parity files=313 raw=32191 lexical=32191; fleet manifest 3/3.
- Anchors: `propagandaEngine.ts:638` slave summary, `:635` workRate/health clamps, `:130` cost 45 DA, `:204` count line, `:221` edge line (null for slave), `:166` cap 2.

## Unverified

- The other ten office techniques; a single-run clean walk (seeded first 2/2); the 3D-stage chips (W2-HARNESS-123-01); repeatability on a slow boot (34.0 s run, boot 20.7 s).

## Wave-2 task

**W2-ZERSETZUNG-156-01 — Browser-prove a second office technique: with the heir at 0/2, one Intimidation click reads 1/2, takes psyche 100 → 88 and 50 DA, and a second reads 2/2, psyche 88 → 76.**

## Confidence

**High** on the slave's re-armed cap and refusal (real clicks, autosaved record, exact numbers, two screenshots); **Medium** for the other ten techniques and for repeatability of this now long proof.

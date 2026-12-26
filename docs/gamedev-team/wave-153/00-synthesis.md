# Wave 153 — Synthesis: the reset reopens the strike

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-152-01 closed.** `tests/e2e/zersetzung-cap-reset-proof.mjs` (442 → 517 lines) now spends the cycle-2 reset: after the heir's count reads `0/2 — 2 left this cycle.`, one landed Simple Sabotage flips it to `1/2 — 1 left this cycle.`, takes psyche 80 → 70 and dinarii 1044 → 999, and writes a fifth record stamped cycle 2. 313/313 tests, parity OK, tsc 0, fleet 3/3; no engine change.

## What landed

### The post-reset strike (phase `heir-restrike`)

- After the cycle-2 reset screenshots the proof returns to House & Heirs (`domus-subtab-family`), opens Octavius Vex's Zersetzung `details`, confirms the caption is still `Strikes this cycle: 0/2 — 2 left this cycle.`, and clicks Simple Sabotage.
- The caption flips to `Strikes this cycle: 1/2 — 1 left this cycle.`; the Speculator edge reads `Speculator's Commission: +2 psyche on this strike.` still.
- Autosaved campaign (cycle 2): dinarii 999 (1044 − 45), total records 5 (`thisCycle` 1, `heirThisCycle` 1); the new record is `Simple Sabotage`, `targetKind: heir`, `targetName: Octavius Vex`, cycle 2, summary `Simple Sabotage against your kin Octavius Vex (psyche 80→70). The Speculator's Commission adds +2 psyche.`.
- Heir state: psyche 80 → 70, `disorder` null (70 is above the paranoia threshold of 60); affinity 0 → −20, mood Rebellious.
- The 3D deed cinematic opens and is skipped with the existing `dismissDeed()`; the hit-tested screenshot is `docs/screenshots/wave-153-heir-restrike.png` (512,322 B, 1440×900) showing cycle 2, DA 999, the 1/2 caption and the edge line.
- Run: `CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-cap-reset-proof.mjs` → EXIT 0 at 16.8 s (boot 9.6 s), log `/tmp/wave153-proof1.log`; the proof prints the old `WAVE152_ZERSETZUNG_CAP_RESET_PROOF_OK` checkpoint and then `WAVE153_ZERSETZUNG_RESET_RESTRIKE_PROOF_OK`.
- The 2/2 refusal and 0/2 reset phases are unchanged and still pass; the previous six wave-152 screenshots were re-rendered from the same flow.
- Fleet manifest entry unchanged (same proof file, still focused, group `civic-domus-dark-verbs`); no unit-test file changed; no `src/` file changed.

## Limits

- Only Simple Sabotage is exercised; the other ten office techniques are untouched.
- The post-reset strike is proven for the heir only; the slave's restrike after the reset is not yet read in a browser.
- The cap path is seeded at 2/2, not reached through two fresh clicks in the same run (Wave 151 proves 0 → 1 for both targets; this proof proves the cap refusal and the reset spend).
- No pixel diff; the screenshot and asserted text are the witness. 3D-stage chips (W2-HARNESS-123-01) unchanged.

## Evidence inspected

- `/tmp/wave153-proof1.log`: EXIT 0; boot 9.6 s, after cycle 14.7, heir reset 14.7, slave reset 15.0, `WAVE152_ZERSETZUNG_CAP_RESET_PROOF_OK` 15.4, restrike count flipped 15.4, restrike state 16.1 (`count: 1/2 — 1 left this cycle.`, `dinarii: 999`, `total: 5`, `psyche: 70`), deed skipped 16.4, screenshot 16.8, `WAVE153_ZERSETZUNG_RESET_RESTRIKE_PROOF_OK` 16.8.
- `npm test` 313/313 pass (`/tmp/wave153-unit.log`); `npm run lint` (tsc --noEmit) 0; `node scripts/test-parity.mjs` files=313 raw=32191 lexical=32191, PARITY OK; fleet manifest test 3/3.
- Anchors: `src/game/propagandaEngine.ts:602` heir summary text, `:564` psyche hit, `:325–330` `psycheDisorder` thresholds (70 → null), `:130` Simple Sabotage cost 45 DA, `:204` count line, `:221` edge line; `src/components/PolityView.tsx:5186,5190`; proof phase `heir-restrike` after the wave-152 `WAVE152_ZERSETZUNG_CAP_RESET_PROOF_OK` checkpoint.
- Screenshot sizes from `ls -la`: `wave-153-heir-restrike.png` 512,322 B; the six wave-152 shots range 280,303–519,362 B (all 1440×900).

## Unverified

- The slave restrike after the reset; the other ten techniques; a single-run 0 → 1 → 2 → refused → reset → 1 walk; the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-153-01 — Browser-prove the slave's restrike after the reset: cycle 2 reads 0/2, one landed Simple Sabotage takes Aelia the Bound to 1/2, workRate 70 → 85 and health 64 → 56.**

## Confidence

**High** that the cycle-2 reset count is spendable again for the heir (one real click, autosaved record, exact numbers, screenshot); **Medium** for the slave until its restrike is read in a browser.

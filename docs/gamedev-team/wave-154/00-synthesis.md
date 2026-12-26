# Wave 154 — Synthesis: the slave's reset is spendable too

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-153-01 closed.** `tests/e2e/zersetzung-cap-reset-proof.mjs` (517 → 597 lines) now spends the slave's cycle-2 reset: after `0/2 — 2 left this cycle.` (no edge), one landed Simple Sabotage flips Aelia the Bound to `1/2 — 1 left this cycle.`, workRate 70 → 85, health 64 → 56, dinarii 999 → 954, and writes a sixth record stamped cycle 2. 313/313 tests, parity OK, tsc 0, fleet 3/3; no engine change.

## What landed

### The post-reset slave strike (phase `slave-restrike`)

- After the Wave 153 `heir-restrike` checkpoint the proof switches to Servitude (`domus-subtab-servitude`), opens Aelia the Bound's Zersetzung `details`, and confirms the caption is still `Strikes this cycle: 0/2 — 2 left this cycle.` with no Speculator edge element.
- Simple Sabotage is clicked for the slave; the caption flips to `Strikes this cycle: 1/2 — 1 left this cycle.` and the edge stays absent (`zersetzung-edge-<id>` is null).
- Autosaved campaign (cycle 2): dinarii 954 (999 − 45), total records 6 (`thisCycle` 2, `slaveThisCycle` 1); the new record is `Simple Sabotage`, `targetKind: slave`, `targetName: Aelia the Bound`, cycle 2, summary `Simple Sabotage against slave Aelia the Bound (+15 work, -8 health).`.
- Slave state: workRate 70 → 85, health 64 → 56 (both moves are the fixed +15 / −8 of the slave branch).
- The deed cinematic opens and is skipped with the existing `dismissDeed()`; the hit-tested screenshot is `docs/screenshots/wave-154-slave-restrike.png` (280,307 B, 1440×900) showing cycle 2, DA 954, HP 56, Work 85 and the 1/2 caption.
- Run: `CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-cap-reset-proof.mjs` → EXIT 0 at 17.8 s (boot 9.2 s), log `/tmp/wave154-proof1.log`; the proof prints `WAVE152_ZERSETZUNG_CAP_RESET_PROOF_OK`, `WAVE153_ZERSETZUNG_RESET_RESTRIKE_PROOF_OK` and then `WAVE154_ZERSETZUNG_SLAVE_RESTRIKE_PROOF_OK`.
- The 2/2 refusal, 0/2 reset and heir-restrike phases are unchanged and still pass; the six wave-152 screenshots and the wave-153 shot were re-rendered from the same flow (sizes 280,312–519,424 B).
- Fleet manifest entry unchanged (same proof file, still focused, group `civic-domus-dark-verbs`); no unit-test file changed; no `src/` file changed.

## Limits

- Only Simple Sabotage is exercised; the other ten office techniques are untouched.
- Only one post-reset strike per target is proven; whether the cycle-2 cap re-arms after the reset is not yet read in a browser.
- The cap path is seeded at 2/2, not reached through two fresh clicks in the same run (Wave 151 proves 0 → 1 for both targets; this proof proves the cap refusal, the reset and one post-reset strike for each target).
- No pixel diff; the screenshot and asserted text are the witness. 3D-stage chips (W2-HARNESS-123-01) unchanged.

## Evidence inspected

- `/tmp/wave154-proof1.log`: EXIT 0; boot 9.2 s, heir restrike 15.7, heir restrike screenshot 16.4, slave restrike count flipped 16.5, slave restrike state 17.2 (`count: 1/2 — 1 left this cycle.`, `dinarii: 954`, `total: 6`, `thisCycle: 2`, `slaveThisCycle: 1`, `workRate: 85`, `health: 56`), deed skipped 17.5, screenshot 17.8, `WAVE154_ZERSETZUNG_SLAVE_RESTRIKE_PROOF_OK` 17.8.
- `npm test` 313/313 pass (`/tmp/wave154-unit.log`); `npm run lint` (tsc --noEmit) 0; `node scripts/test-parity.mjs` files=313 raw=32191 lexical=32191, PARITY OK; fleet manifest test 3/3.
- Anchors: `src/game/propagandaEngine.ts:638` slave summary text, `:564` psyche hit (not used on the slave branch), `:130` Simple Sabotage cost 45 DA, `:204` count line, `:221` edge line; `src/components/PolityView.tsx:5625,5629` slave count / edge; proof phase `slave-restrike` after the Wave 153 checkpoint.
- Screenshot sizes from `ls -la`: `wave-154-slave-restrike.png` 280,307 B; `wave-153-heir-restrike.png` 512,385 B; the six wave-152 shots range 280,312–519,424 B (all 1440×900).

## Unverified

- Whether the cycle-2 cap re-arms after the reset; the other ten techniques; a single-run 0 → 1 → 2 → refused → reset → 1 walk; the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-154-01 — Browser-prove the cap re-arms after the reset: the heir's second cycle-2 Simple Sabotage reads 2/2, psyche 70 → 60 (Paranoia), and a third click is refused.**

## Confidence

**High** that the slave's cycle-2 reset count is spendable again (one real click, autosaved record, exact numbers, screenshot); **Medium** that the cycle-2 cap re-arms until that refusal is read in a browser.

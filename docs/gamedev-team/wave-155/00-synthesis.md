# Wave 155 — Synthesis: the cap re-arms in cycle 2

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-154-01 closed.** `tests/e2e/zersetzung-cap-reset-proof.mjs` (597 → 712 lines) now spends the reset a second time and re-arms the cap: the heir's second cycle-2 Simple Sabotage reads `2/2 — the next strike is refused until the next cycle.`, psyche 70 → 60 with the `Paranoia` disorder, dinarii 954 → 909, and a seventh record. A third click is refused by toast and changes nothing. 313/313 tests, parity OK, tsc 0, fleet 3/3; no engine change.

## What landed

### The re-armed cap (phase `heir-recap`)

- After the Wave 154 `slave-restrike` checkpoint the proof returns to House & Heirs (`domus-subtab-family`), opens Octavius Vex's Zersetzung `details`, and confirms the caption is `Strikes this cycle: 1/2 — 1 left this cycle.` with the Speculator edge line still present.
- One Simple Sabotage click flips the caption to `Strikes this cycle: 2/2 — the next strike is refused until the next cycle.`; the autosaved campaign (cycle 2) holds dinarii 909 (954 − 45), total records 7, `thisCycle` 3, `heirThisCycle` 2; the new record is `Simple Sabotage`, `targetKind: heir`, `targetName: Octavius Vex`, cycle 2, summary `Simple Sabotage against your kin Octavius Vex (psyche 70→60, Paranoia). The Speculator's Commission adds +2 psyche.`.
- Heir state: psyche 70 → 60 (the `≤60` row of `psycheDisorder` → `Paranoia`), affinity −20 → −40, mood Rebellious.
- The deed cinematic is skipped with the existing `dismissDeed()`; the hit-tested screenshot is `docs/screenshots/wave-155-heir-cap-rearmed.png` (513,336 B, 1440×900) showing cycle 2, DA 909, the 2/2 caption with the edge and Affinity −40. The Domus heir card does not render a live heir's `disorder` label (only asylum inmates at `PolityView.tsx:2983` and the 3D line at `ImperiumWorld3DView.tsx:10464–10465` do), so `Paranoia` is asserted from the autosaved campaign, not the screenshot.
- A third Simple Sabotage click returns the existing refusal toast `Octavius Vex has already been worked 2 times this cycle — the shadow leaves the target in peace until the next cycle.`; state is unchanged: dinarii 909, total 7, thisCycle 3, psyche 60, disorder Paranoia, caption 2/2. Screenshot `docs/screenshots/wave-155-heir-refused-again.png` (513,642 B, 1440×900) shows the toast over the 2/2 caption.
- Run: `CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-cap-reset-proof.mjs` → EXIT 0 at 19.9 s (boot 9.4 s), log `/tmp/wave155-proof1.log`; the proof prints `WAVE152_…`, `WAVE153_…`, `WAVE154_…` and then `WAVE155_ZERSETZUNG_REARMED_CAP_PROOF_OK`.
- All earlier phases are unchanged and still pass; the six wave-152, wave-153 and wave-154 screenshots were re-rendered from the same flow.
- Fleet manifest entry unchanged (same proof file, focused, group `civic-domus-dark-verbs`); no unit-test file changed; no `src/` file changed.

## Limits

- Only Simple Sabotage is exercised; the other ten office techniques are untouched.
- The slave's cycle-2 cap has not been re-armed to 2/2 after its restrike (it reads 1/2).
- The first 2/2 cap is seeded; the re-armed 2/2 is reached by real clicks in this run.
- `Paranoia` is only asserted from the autosaved campaign; the Domus heir card does not display a live heir's disorder.
- No pixel diff; the screenshot and asserted text are the witness. 3D-stage chips (W2-HARNESS-123-01) unchanged.

## Evidence inspected

- `/tmp/wave155-proof1.log`: EXIT 0; boot 9.4 s, heir recap count flipped 18.1, heir recap state 18.8 (`count: 2/2`, `dinarii: 909`, `total: 7`, `thisCycle: 3`, `heirThisCycle: 2`, `psyche: 60`, `disorder: Paranoia`, `affinity: -40`), deed skipped 19.1, screenshot 19.5, recap refusal 19.5 (`dinarii: 909`, `total: 7`, `thisCycle: 3`, `psyche: 60`, `disorder: Paranoia`), screenshot 19.9, `WAVE155_ZERSETZUNG_REARMED_CAP_PROOF_OK` 19.9.
- `npm test` 313/313 pass (`/tmp/wave155-unit.log`); `npm run lint` (tsc --noEmit) 0; `node scripts/test-parity.mjs` files=313 raw=32191 lexical=32191, PARITY OK; fleet manifest test 3/3.
- Anchors: `src/game/propagandaEngine.ts:325–330` `psycheDisorder` (≤60 → Paranoia), `:602` heir summary text, `:564` psyche hit (8 base +2 Speculator), `:130` Simple Sabotage cost 45 DA, `:204` count line, `:221` edge line.
- Screenshot sizes from `ls -la`: `wave-155-heir-cap-rearmed.png` 513,336 B; `wave-155-heir-refused-again.png` 513,642 B; earlier run shots range 280,304–519,336 B (all 1440×900).

## Unverified

- The slave's cycle-2 cap re-arming after its restrike; the other ten techniques; whether a live heir's Paranoia is surfaced in the Domus UI; a single-run 0 → 1 → 2 → refused → reset → 1 → 2 → refused walk; the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-155-01 — Browser-prove the slave's cycle-2 cap re-arms too: after 1/2, a second Simple Sabotage reads 2/2, workRate 85 → 100, health 56 → 48, and a third click is refused.**

## Confidence

**High** that the heir's cycle-2 cap re-arms and its refusal hold (real clicks, autosaved record, exact numbers, two screenshots); **Medium** for the slave until its cap is re-armed in a browser.

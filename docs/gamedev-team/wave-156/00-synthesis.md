# Wave 156 — Synthesis: the slave's cap re-arms in cycle 2

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS — W2-ZERSETZUNG-155-01 closed.** `tests/e2e/zersetzung-cap-reset-proof.mjs` (712 → 822 lines) adds phase `slave-recap`: after the Wave 155 checkpoint the slave reads `1/2 — 1 left this cycle.`; a second cycle-2 Simple Sabotage reads `2/2 — the next strike is refused until the next cycle.`, takes workRate 85 → 100 and health 56 → 48, dinarii 909 → 864, and writes an eighth record. A third click is refused by toast and changes nothing. 313/313 tests, parity OK, tsc 0, fleet 3/3; no engine change.

## What landed

### The slave's re-armed cap (phase `slave-recap`)

- After the Wave 155 `heir-recap` checkpoint the proof returns to Servitude (`domus-subtab-servitude`), opens Aelia the Bound's Zersetzung `details`, and confirms the caption is `Strikes this cycle: 1/2 — 1 left this cycle.` with no Speculator edge line.
- One Simple Sabotage click flips the caption to `Strikes this cycle: 2/2 — the next strike is refused until the next cycle.`; the autosaved campaign (cycle 2) holds dinarii 864 (909 − 45), total records 8, `thisCycle` 4, `slaveThisCycle` 2; the new record is `Simple Sabotage`, `targetKind: slave`, `targetName: Aelia the Bound`, cycle 2, summary `Simple Sabotage against slave Aelia the Bound (+15 work, -8 health).`.
- Slave state: workRate 85 → 100 (clamped), health 56 → 48.
- The deed cinematic is skipped with the existing `dismissDeed()`; the hit-tested screenshot is `docs/screenshots/wave-156-slave-cap-rearmed.png` (281,524 B, 1440×900) showing cycle 2, DA 864, HP 48, Work 100 and the 2/2 caption.
- A third Simple Sabotage click returns the existing refusal toast `Aelia the Bound has already been worked 2 times this cycle — the shadow leaves the target in peace until the next cycle.`; state is unchanged: dinarii 864, total 8, thisCycle 4, workRate 100, health 48. Screenshot `docs/screenshots/wave-156-slave-refused-again.png` (293,024 B, 1440×900) shows the toast over the 2/2 caption.
- Run: `CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-cap-reset-proof.mjs` → EXIT 0 at 34.0 s (boot 20.7 s), log `/tmp/wave156-proof1.log`; the proof prints `WAVE152_…` through `WAVE155_…` and then `WAVE156_ZERSETZUNG_SLAVE_REARMED_CAP_PROOF_OK`.
- All earlier phases are unchanged and still pass; the earlier screenshots were re-rendered from the same flow.
- Fleet manifest entry unchanged (same proof file, focused, group `civic-domus-dark-verbs`); no unit-test file changed; no `src/` file changed.

## Limits

- Only Simple Sabotage is exercised; the other ten techniques are untouched.
- The initial 2/2 cap is seeded; the re-armed 2/2 is reached by real clicks in this run.
- Runtime: this run took 34.0 s because boot was 20.7 s (typical 9.2–9.6 s); that exceeds the ~25 s budget and the ~30 s macOS Chrome BTM window seen earlier. On a normal boot the same proof lands near 23 s. A rerun may be needed on a slow boot.
- No pixel diff; the screenshot and asserted text are the witness. 3D-stage chips (W2-HARNESS-123-01) unchanged.

## Evidence inspected

- `/tmp/wave156-proof1.log`: EXIT 0; boot 20.7 s, seeded 21.8, lineage 22.5; slave recap count flipped 32.2, slave recap state 32.9 (`count: 2/2`, `dinarii: 864`, `total: 8`, `thisCycle: 4`, `slaveThisCycle: 2`, `workRate: 100`, `health: 48`), deed skipped 33.2, screenshot 33.6, recap refusal 33.6 (`dinarii: 864`, `total: 8`, `thisCycle: 4`, `workRate: 100`, `health: 48`), screenshot 34.0, `WAVE156_ZERSETZUNG_SLAVE_REARMED_CAP_PROOF_OK` 34.0.
- `npm test` 313/313 pass (`/tmp/wave156-unit.log`); `npm run lint` (tsc --noEmit) 0; `node scripts/test-parity.mjs` files=313 raw=32191 lexical=32191, PARITY OK; fleet manifest test 3/3.
- Anchors: `src/game/propagandaEngine.ts:638` slave summary, `:635` workRate +15 / health −8 clamps, `:130` Simple Sabotage cost 45 DA, `:204` count line, `:221` edge line returns null for slave, `:166` cap 2.
- Screenshot sizes from `ls -l`: `wave-156-slave-cap-rearmed.png` 281,524 B; `wave-156-slave-refused-again.png` 293,024 B (both 1440×900).

## Unverified

- The other ten office techniques' hits and costs; a single-run clean walk 0 → 1 → 2 → refused → reset → 1 → 2 → refused (the first 2/2 is seeded); the 3D-stage chips (W2-HARNESS-123-01).

## Wave-2 task

**W2-ZERSETZUNG-156-01 — Browser-prove a second office technique: with the heir at 0/2, one Intimidation click reads 1/2, takes psyche 100 → 88 and 50 DA, and a second reads 2/2, psyche 88 → 76.**

## Confidence

**High** that the slave's cycle-2 cap re-arms and its refusal hold (real clicks, autosaved record, exact numbers, two screenshots); **Medium** on repeatability of this now long proof because the 34.0 s run exceeded the observed BTM window on a slow boot.

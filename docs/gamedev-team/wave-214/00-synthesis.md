# Wave 214 — Synthesis: the shared Zersetzung cap re-closes and reopens, played in the browser

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS** — W2-ZER-213-01 closed. The symmetric twice-a-cycle cap holds end-to-end: a second Shadow Palette Simple Sabotage re-closes the reopened citizen (`1/2 → 2/2`), a third click is refused, and the next advance reopens her to `0/2` again.

## What landed

- New focused proof `tests/e2e/zersetzung-symmetric-reclose-proof.mjs` (295 lines, fleet 117/101). Seeds a Speculator office in cycle 2 with three shared-ledger records (one landed Junge cycle-2 strike + two office cycle-1 strikes) on a citizen and one graduated Junge heir; then proves the full re-close: Coerce & Crime reads `1/2`, a second Shadow Palette Simple Sabotage LANDS (hash-seeded roll 0.4093 < 0.74) to `2/2`, a third click is refused ("the school leaves a target in peace until the next cycle."), and a further advance to cycle 3 reopens the citizen to `0/2`.

## Limits

- One target, one technique (`simple_sabotage`), one cycle boundary (2→3). The second strike lands only because the deterministic roll (`2|heir_212|agent_aurelia|zersetzung|simple_sabotage|1` → 0.4093) falls under the 0.74 chance; the cycle-3 first strike rolls 0.9336 and would slip, so a landed strike is not asserted there.

## Evidence inspected

- Proof EXIT 0 22.1 s (boot 10.6); marker `WAVE214_ZERSETZUNG_SYMMETRIC_RECLOSE_PROOF_OK`; screenshots `wave-214-reclosed-2of2.png` (278,535 B), `wave-214-refused-third.png` (280,065 B), `wave-214-reopened-cycle3.png` (240,471 B).
- `npm test` 318/318; `tsc --noEmit` 0; `node --test tests/e2e/fleet-manifest.test.mjs` 3/3.

## Unverified

- The reverse direction (two Junge strikes closing the office) and repeated cycles remain unit-tested only.

## Wave-2 task

**W2-ZER-214-01 — browser-prove the office is closed by the Junge's two strikes: with two landed Shadow Palette Simple Sabotages on a citizen in cycle 2, the Coerce & Crime panel reads `2/2` and an office Simple Sabotage is refused, then the next advance reopens the office too.**

## Confidence

High.

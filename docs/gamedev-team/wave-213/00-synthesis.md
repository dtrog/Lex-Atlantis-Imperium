# Wave 213 — Synthesis: the citizen reopens to the Junge after the cycle turns, played in the browser

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS** — W2-ZER-212-01 closed. The shared twice-a-cycle Zersetzung cap resets with the cycle: two office Simple Sabotages close a citizen in cycle 1, the advance reopens her to `0/2`, and the Junge Shadow Palette then lands a fresh strike (`0/2 → 1/2`) that writes a new `zers_junge_2_*` record to the shared ledger.

## What landed

- New focused proof `tests/e2e/zersetzung-symmetric-reopen-proof.mjs` (fleet 116/100): advance 1→2, office reads `0/2` + edge line, then the Junge lands a deterministic `simple_sabotage` on the same citizen (records 2→3, `thisCycle` 1).

## Limits

- One target, one technique, one cycle boundary; the Junge strike is deterministic only because the hash-seeded roll (`2|heir_212|agent_aurelia|zersetzung|simple_sabotage|0` → 0.4054) falls under the 0.74 chance.

## Evidence inspected

- Proof EXIT 0 19.0 s; `npm test` 318/318; `tsc --noEmit` 0; fleet 3/3.

## Unverified

- The re-close within cycle 2 (`1/2 → 2/2` + refusal) and repeated cycles.

## Wave-2 task

**W2-ZER-213-01 — browser-prove the second strike re-closes the reopened citizen (`2/2` + refusal) and the next advance reopens her again.**

## Confidence

High.
# Wave 215 — Lead-solo implementation report

*Read with `00-synthesis.md` in this directory. No seats were dispatched; lead solo only.*

## Verdict

**PASS** — W2-ZER-214-01 closed (the reverse direction: two landed Junge Shadow Palette strikes close the office at `2/2`, the office Simple Sabotage is refused, and the next advance reopens it to `0/2`).

## What landed

- New focused proof `tests/e2e/zersetzung-office-closed-by-junge-proof.mjs` (245 lines, fleet 118/102). Seeds a Speculator office in cycle 2 with two landed Junge Simple Sabotages on `agent_aurelia` and one graduated Junge `heir_215`; proves Coerce & Crime reads `2/2` with the Speculator edge line, the office Simple Sabotage is refused with no new record, and the advance to cycle 3 reopens the office to `0/2`.
- Bookkeeping: `tests/e2e/fleet-manifest.json` total 118 / focused 102 (new entry focused, group `civic-domus-dark-verbs`, before `zersetzung-office-proof.mjs`); `tests/e2e/README.md` counts, heading and group list (72 civic) match.

## Evidence inspected

- Proof EXIT 0 15.1 s; marker `WAVE215_ZERSETZUNG_OFFICE_CLOSED_BY_JUNGE_PROOF_OK`; screenshots `wave-215-office-2of2.png` (250,630 B), `wave-215-office-refused.png` (241,516 B), `wave-215-office-reopened-cycle3.png` (424,611 B).
- `npm test` 318/318; `tsc --noEmit` 0; `node --test tests/e2e/fleet-manifest.test.mjs` 3/3; gate exit 0 (ok true, issues [], warnings []).
- `docs/gamedev-team/README.md` row 215 and the Wave 215 LEARNINGS section append this evidence.

## Unverified

- Only one target, one technique and one cycle boundary; the mixed cap (one office strike + one Junge strike) and repeated cycles remain unit-tested.

## Wave-2 task

**W2-ZER-215-01 — browser-prove the mixed cap: one office Simple Sabotage + one landed Shadow Palette strike in the same cycle reach the shared 2/2, and a third strike from either the office or the Junge is refused.**

## Confidence

High.

# Wave 215 — Synthesis: the office closes under the Junge's two strikes, played in the browser

*Lead-solo implementation wave. No seats were dispatched; read with `lead-report.md`.*

## Verdict

**PASS** — W2-ZER-214-01 closed. The reverse direction of the shared twice-a-cycle cap holds end-to-end: two landed Shadow Palette Simple Sabotages close the office too — the Coerce & Crime panel reads `2/2`, an office Simple Sabotage is refused, and the next advance reopens the office to `0/2`.

## What landed

- New focused proof `tests/e2e/zersetzung-office-closed-by-junge-proof.mjs` (245 lines, fleet 118/102). Seeds a Speculator office in cycle 2 with two landed Junge Shadow Palette Simple Sabotages on `agent_aurelia` (two cycle-2 `zersetzungRecords`, `targetKind: 'agent'`) and one graduated Junge heir `heir_215`; then proves the reverse direction: the Coerce & Crime count reads "Strikes this cycle: 2/2 — the next strike is refused until the next cycle." with the Speculator edge line, an office Simple Sabotage is refused ("has already been worked 2 times this cycle" / "the shadow leaves the target in peace until the next cycle.") with no new record and dinarii still ≥ 1000, and a further advance to cycle 3 reopens the office to `0/2`.
- `tests/e2e/fleet-manifest.json` registers the proof (focused, `civic-domus-dark-verbs`); `tests/e2e/README.md` follows at 118 files / 102 focused (72 civic).

## Limits

- The two Junge strikes are seeded as landed ledger records rather than played click-by-click; the proof covers the office's read of them, its refusal and the reopen. One target, one technique (`simple_sabotage`), one cycle boundary (2→3).

## Evidence inspected

- Proof EXIT 0 15.1 s; marker `WAVE215_ZERSETZUNG_OFFICE_CLOSED_BY_JUNGE_PROOF_OK`; screenshots `wave-215-office-2of2.png` (250,630 B), `wave-215-office-refused.png` (241,516 B), `wave-215-office-reopened-cycle3.png` (424,611 B).
- `npm test` 318/318; `tsc --noEmit` 0; `node --test tests/e2e/fleet-manifest.test.mjs` 3/3.

## Unverified

- Repeated cycles and other techniques remain unit-tested only; the mixed cap (one office Simple Sabotage + one landed Shadow Palette strike in the same cycle) is not browser-proven.

## Wave-2 task

**W2-ZER-215-01 — browser-prove the mixed cap: one office Simple Sabotage + one landed Shadow Palette strike in the same cycle reach the shared 2/2, and a third strike from either the office or the Junge is refused.**

## Confidence

High.

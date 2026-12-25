# Wave 114 — Synthesis: Everyone Is Fair Game

## Verdict
PASS. Three lanes landed in parallel: **A — Jungen fair game** (`jungeTargetOps.ts`, everyone fair game, darkness-seeded roll, Elite-gated strikes), **B — Mädchen fair game** (`madchenExecutions.ts`, any target, bloodlust-gated strike table), **C — the simplified strike UI** (`SchoolStrikePanel.tsx`, one shared silhouette for both schools). Lead integrated: bridge re-pointed to the real exports, `00-design.md` gated, parity manifest refreshed (278 files · 2901 cases · 28090 assertions).

## What shipped
- `src/game/jungeTargetOps.ts` + `jungeFairGame.test.ts` (14 cases): `jungeTargetList`, `rollJungeDarkness` (seeded 6–12, enrolment-gated), `jungeStrike` with `JUNGE_STRIKE_METHOD_TABLE` (assassinate/zersetzung/torture/humiliate, graduated-Elite-gated); failure leaves heat+14, residue+5, no deed.
- `src/game/madchenExecutions.ts` + `madchenFairGame.test.ts` (14 cases): `madchenTargetList` (citizens, beasts/pets, other heirs, the consort — hidden once a runaway, never double-listed — and the hired family psychiatrist), `madchenStrike` with `MADCHEN_STRIKE_METHOD_TABLE` (humiliate 25 DA Δ10 heat4 eth−6 · zersetzung 50/60 Δ20 heat6 eth−8 belief fear+5 resentment+10 · torture 75/80 Δ25 heat10 eth−15 · assassinate 95/120 Δ40 heat20 eth−25); all through the existing ledgers; the executor is never her own target.
- `src/components/SchoolStrikePanel.tsx`: one target roster, four method buttons, Elite-gated per school, plain result line, Jungen darkness die; MadchenOperationsPanel compact card (bloodlust + die + status) with the ladder and executions collapsed in `<details>`; JungenOperationsPanel same silhouette; PolityView/App optional props `onMadchenStrike` / `onJungeStrike` / `onRollJungeDarkness`.

## Deferred / follow-ups
- `W2-SCHOOL-UI-114-01`: the stale E2E "Feed the ledger" click must move to the new hunger ledger testid when the E2E fleet stabilises.
- No 3D stage, no new save fields.

## Confidence
Medium-high: 28 new unit cases green; full suite 278/278; parity OK. The new panels have no browser E2E yet.

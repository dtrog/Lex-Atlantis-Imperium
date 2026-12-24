# Wave 94 — Crime: Coercion draws from the victim's purse, once per citizen per cycle

**Seat:** crime-fix · **Task:** W2-CRIME-ECON-91 (task-36) · **Tree:** `a53b784` + dirty Wave 94 edits (report re-verified anchors; no commit, no peer work reverted).

## Verdict

**Fixed.** Ruthless Extortion and Pickpocket Purse no longer print DA: each payout is drawn from the target's own `dinarii` (capped at 115 / 80 DA), each citizen can be coerced at most once per cycle, a dry purse refuses before any ethics/affinity/debt change, and pickpocket difficulty now scales with the victim's cunning (`60 + cunning * 6`) while the Stealth/Thievery point is granted only on success. All 8 new tests pass; full `npm test` is 2,582 pass / 0 fail.

## Evidence inspected

- `docs/gamedev-team/wave-91/12-crime-economics.md` §CE91-01, §CE91-02, §Wave-2 task W2-CRIME-ECON-91 (lines 61–138).
- Current tree anchors (re-verified; line numbers are post-fix):
  - `src/game/types.ts:333-340` — `CitizenRelationship`; added `lastCoercedCycle?: number` at `:339`.
  - `src/game/saveSystem.ts:715-729` — relationship normalisation; optional stamp preserved only when a finite number (`:724-728`), so legacy saves without it load unchanged.
  - `src/game/lifeSimEngine.ts:467-735` — `interactWithCitizen`: pickpocket branch `:586-624`, extort branch `:625-648`, agent purse/relationship write-back `:710-720`, culturae extortion text `:732`; marriage relationship rebuild `:1019-1030` now spreads `...a.relationship` so a wedding cannot clear the stamp.
  - `src/components/PolityView.tsx:3176` (pickpocket caption) and `:3187` (extort caption).
  - `src/game/lifeSimEngine.test.ts:683-845`, `src/game/saveSystem.test.ts:1749-1776`.
- Pre-fix anchors confirmed: `lifeSimEngine.ts` extort was `nextDinarii += 115` with no source/cooldown (line 607), pickpocket had constant difficulty 52/72 and `stealthThievery += 1` before the roll (lines 588–590). `grep -n "nextDinarii += 115" src/game/lifeSimEngine.ts` now returns no match.
- Weak-roll profile confirmed by probe: arbitrator, `statSeed: 4`, `traitIds: []` → cunning 3, agility 3, stealthThievery 2 → power 38 (`38 < 60 + 7*6 = 102` for `agent_aurelia`).
- Commands run: `./node_modules/.bin/tsx --test src/game/lifeSimEngine.test.ts src/game/saveSystem.test.ts`; `npm test`; `npm run lint`.

## Findings

- **CE91-01 (extortion faucet) closed.** `lifeSimEngine.ts:625-648`: first checks `agent.relationship.lastCoercedCycle === campaign.cycle` and returns `{ state: campaign, success: false }` with summary “already been preyed on this cycle” and zero state change; then computes `tribute = Math.min(115, Math.max(0, agent.dinarii))` and returns `success: false` on an empty purse **before** touching ethics, affinity, debt, stats or the shadow/tyranny axes. On success it adds `tribute` to the player, stamps `campaign.cycle`, applies the existing −30 affinity / −24 ethics / +2 debt / +1 `manipulationsPulled` consequences, and debits the same amount from the target's `dinarii` at `:719`. The Exemplum Infamiae chronicle summary now quotes the actual take (`:732`) rather than a flat 115.
- **CE91-02 (pickpocket certainty) closed.** `lifeSimEngine.ts:586-624`: same once-per-cycle refusal and dry-purse refusal before any consequence; `difficulty = 60 + (agent.stats?.cunning ?? 5) * 6` (`:606`); `nextSkills.stealthThievery += 1` moved inside the success branch (`:612`). Success takes `min(80, agent.dinarii)` and debits it; a caught attempt applies the unchanged −16 ethics / −26 affinity / +2 debt / up-to-45 DA fine, leaves the victim's purse and `theftsPulled` untouched, grants no Stealth, and still consumes that citizen's coercion for the cycle (the stamp is written for any non-refused attempt).
- **Save compatibility.** `lastCoercedCycle` is optional and only written when defined; `saveSystem.ts:724-728` keeps a finite value (round-trips through a save slot) and drops non-finite/corrupt values, and a legacy relationship with no field stays field-free (so `undefined !== campaign.cycle` allows the first coercion).
- **UI copy.** `PolityView.tsx:3176` now reads “CUN+THF · up to 80 DA, once per cycle · -16 Ethics”; `:3187` reads “Pure Evil · up to 115 DA, once per cycle · -24 Ethics”. No other UI changes.
- **Notes / residuals.** (1) `src/game/livingWorld/model.ts:1189-1197` rebuilds `relationship` with only its four legacy fields, so an arena effect applied to a coerced citizen could erase `lastCoercedCycle` and allow a second coercion that cycle — pre-existing rebuild, outside this task's write scope. (2) The once-per-cycle cap still permits up to 21 × 115 = 2,415 DA/cycle across the starting roster, but every denarius now comes from a finite victim purse; this is the intended ceiling of W2-CRIME-ECON-91. (3) `npm run lint` at verification time exited 1 only with two errors in a peer's untracked `src/game/suspicionEscalation.test.ts` (`:63` TS18048 `'struck.state.damnatio' is possibly 'undefined'`, `:268` TS2322 `Type 'string' is not assignable to type 'number'`); none of the changed crime files produced a type error. (4) No guide-doc edits were needed (no test asserts a flat-payout guide line); only this report was added under `docs/`.

## Wave-2 task

**W2-CRIME-ECON-91 — implemented as specified.**

Files changed:
- `src/game/types.ts` (+`lastCoercedCycle?: number` on `CitizenRelationship`).
- `src/game/saveSystem.ts` (finite-stamp preservation in relationship normalisation).
- `src/game/lifeSimEngine.ts` (pickpocket/extort once-per-cycle guard, purse-sourced capped payouts with matching debit, dry-purse refusal, cunning-scaled pickpocket difficulty, success-only Stealth gain, actual-amount summaries/chronicle, marriage rebuild spread).
- `src/game/lifeSimEngine.test.ts` (7 new tests, lines 683–845: 40→+40/purse 0; 300→+115/debit 115; pickpocket 80/30 cap and debit with success-only Stealth; extort once-per-cycle refusal `deepEqual` + cycle+1 allowed; pickpocket once-per-cycle refusal `deepEqual` + cycle+1 allowed; dry-purse no-op for both; weakest default roll power 38 fails and keeps stealthThievery; victim-cunning difficulty boundary 72 vs 90 and caught-attempt costs).
- `src/game/saveSystem.test.ts` (1 new test: legacy absent field, stamped round-trip through `saveGameToSlot`/`loadGameFromSlot`, corrupt values dropped).
- `src/components/PolityView.tsx` (captions only, lines 3176 and 3187).
- `docs/gamedev-team/wave-94/02-crime.md` (this report).

Acceptance evidence:
1. Targeted `tsx --test src/game/lifeSimEngine.test.ts src/game/saveSystem.test.ts` → **tests 83, pass 83, fail 0**.
2. Extort with purse 40 → player +40, victim 0; purse 300 → player +115, victim 185; purge covers 0, 40, 300; pickpocket covers 30 and 300.
3. Same-cycle second extort and second pickpocket both return `success:false`, summary matches `/already been preyed on this cycle/`, and `assert.deepEqual(second.state, first.state)`; `cycle + 1` allows the same citizen again for both actions.
4. Dry purse (0) for both actions: `res.state === campaign`, `ethicalScore`, `alignment.ethicalDebt`, player `dinarii`, target `affinity` and `dinarii` all unchanged, no `lastCoercedCycle` stamp.
5. Arbitrator `statSeed: 4`, no traits → power 38 asserted; first pickpocket returns `success:false`, `civicSkills.stealthThievery` unchanged, `theftsPulled` unchanged, victim purse unchanged; failure does stamp the cycle.
6. `grep -n "nextDinarii += 115" src/game/lifeSimEngine.ts` → no match.
7. Full `npm test` → **tests 2,582, pass 2,582, fail 0, skipped 0, unimplemented 0** (Wave-93 baseline 2,568 + my 8 new tests + 6 tests added concurrently by peer seats in the same workspace). Duration 12,975 ms.
8. `npm run lint` → 2 errors, both in peer-owned untracked `src/game/suspicionEscalation.test.ts` (see Findings); 0 errors attributable to this task's files. A scoped `tsc --noEmit` with only that in-flight peer test excluded (temporary config, removed afterwards) exits **0**, so the rest of the workspace including every crime change is type-clean.

Out of scope left untouched: CE91-03 ethics laundering, doctrine/prices, `viceEngine.ts`, lab/heir/Mädchen economics, new screens or save fields beyond `lastCoercedCycle`.

## Confidence

**High** — every acceptance item is covered by a deterministic pure-TS test that ran in the full suite (2,582/2,582), the arithmetic is direct (`Math.min` caps and matching debit in one returned state), and the removed `nextDinarii += 115` was grepped. **Medium** on UI — captions were changed as text only and verified by source read, not in a running browser. **Not claimed:** a clean workspace-wide `tsc` run (blocked by the peer's in-flight `suspicionEscalation.test.ts`), or any balance conclusion beyond the bounded per-cycle ceiling noted above.

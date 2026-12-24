# Wave 94 — Suspicion: one authoritative, repeatable interrogation threshold

**Seat:** suspicion-fix · **Task:** W2-ZERSETZUNG-91-01 (task-37) · **Tree:** `a53b784` + dirty Wave 94 edits; no commit, no peer work reverted.

## Verdict

**Fixed.** `evaluateSuspicion(campaign)` is now the single threshold authority: called at the end of `accrueImperialSuspicion` and at the end of every turnover after the Damnatio/Veil/Census tail, it opens an interrogation at `imperialSuspicion >= 100` only when no case is open and any previous resolved case has served `SUSPICION_GRACE_CYCLES` (`3`) cycles. `resolveInterrogation` stamps `resolvedCycle` on both Confess and Resist, `triggerInterrogation` may replace a resolved record, and an old resolved save without the stamp loads unchanged and is eligible immediately. The first interrogation and its consequences are otherwise untouched. Final verification numbers are in §Confidence.

## Evidence inspected

- `docs/gamedev-team/wave-91/14-zersetzung-officer.md` §Findings Z-01/Z-02 and §Wave-2 task W2-ZERSETZUNG-91-01 (lines 106–134).
- Pre-fix anchors: `src/game/strategyEngine.ts:1374–1485` — `accrueImperialSuspicion` had the only threshold check (`if (nextSuspicion >= 100 && !state.interrogation) return triggerInterrogation(state)`); `triggerInterrogation` began `if (campaign.interrogation) return campaign`; `resolveInterrogation` set only `resolved: true`; `advanceGlobalCycle` ended after `reconcileAsceticVow(syncApotheosisStage(stepCensus(decayMadchenHeat(stepChanceryVeils(stepDamnatio(stepMarkusLedger(cycled)))))))` with no suspicion evaluation.
- Direct-writer path confirmed: `src/game/damnatioEngine.ts:287–311` `stepDamnatio` → `exposeRecord` raises `imperialSuspicion` by `DAMNATIO_EXPOSURE_SUSPICION` (`12`) at `exposesOnCycle`; it never opens an interrogation.
- `src/game/playerRelevance.ts:57` — `agenda_interrogation` is offered only when `campaign.interrogation && !campaign.interrogation.resolved`.
- Post-fix anchors: `src/game/strategyEngine.ts:1375` `SUSPICION_GRACE_CYCLES`, `:1385–1401` `evaluateSuspicion`, `:1416` accrue call, `:1420–1435` `triggerInterrogation`, `:1446` resolve stamp, `:4694–4696` end-of-cycle call; `src/game/types.ts:355–359` `InterrogationState.resolvedCycle?: number`; `src/game/saveSystem.ts:989–1002` interrogation normaliser.
- Docs: `docs/zersetzung-and-propaganda.md:213`; `docs/feature-overview-good-and-evil.md:118`.
- New focused suite `src/game/suspicionEscalation.test.ts` (6 tests, 275 lines); sibling baseline `src/game/characterProgression.test.ts:448–452` re-run green.

## Findings

- **Z-01 (the threshold was not authoritative) closed.** `evaluateSuspicion` (`strategyEngine.ts:1385–1401`) is called by `accrueImperialSuspicion` (`:1416`) and at the end of `advanceGlobalCycle` (`:4694–4696`), after `stepDamnatio`, `stepChanceryVeils`, `stepCensus` and the rest of the tail have settled. Covert and other direct writers that bring suspicion to `100` therefore open the existing interrogation without calling `accrueImperialSuspicion`.
- **Z-02 (a resolved record blocked every later interrogation) closed.** The open-case guard is now `if (campaign.interrogation && !campaign.interrogation.resolved) return campaign`, and a resolved record is eligible again once `campaign.cycle - resolvedCycle >= SUSPICION_GRACE_CYCLES`. Grace boundary used: resolved at cycle X → turnovers into X+1 and X+2 keep the resolved record; the turnover into X+3 opens a fresh unresolved case. A `confess` that clears suspicion to `0` leaves nothing to reopen while suspicion stays below `100`.
- **Deterministic id.** A fresh case takes `interrogation_${campaign.cycle}` instead of `Date.now()`, so a cycle's case is stable and a reopened case on a later cycle has a new id. Existing id shape (`interrogation_…`) and every charge/interrogator/fine/ethics/heir/agent/lineageLaw branch are unchanged.
- **Save compatibility.** `resolvedCycle` is optional, finite-number-only, and preserved by the `interrogation` normaliser; non-finite/corrupt stamps are dropped. A legacy `{ resolved: true }` record without `resolvedCycle` loads, keeps `resolved: true`, is treated as having already served its grace (eligible immediately at `100`), and does not throw. No other save field was added.
- **Docs are gameplay.** One sentence was added at `docs/zersetzung-and-propaganda.md:213` (the `Vol. IX` Imperial Interrogation bullet) and one paragraph at `docs/feature-overview-good-and-evil.md:118` (§5 Interrogation & the Dungeon); `docs/gameplay-complete-guide.md` has no direct Imperial Interrogation paragraph and was left to the lead/doc pass.
- **Scope.** No balance number, price, technique, guard, UI block, Zersetzung brand calculation, `stateControlSuppression`, confession/resist penalty or Z-03/Z-04 runner-up was changed. The diff touches only `strategyEngine.ts`, `types.ts`, `saveSystem.ts`, the new test, the two docs and this report.
- **Concurrency.** `crime-fix` was editing `types.ts`/`saveSystem.ts` simultaneously; both sides' hunks are present in the final diff (`CitizenRelationship.lastCoercedCycle` and `InterrogationState.resolvedCycle`). Transient mid-run failures in `asceticEngine.test.ts` / `progressionGuide.test.ts` / `voiceEngine.test.ts` belonged to a peer's in-progress edits or a timing flake (`voiceEngine.test.ts` passes 20/20 standalone); they are not reproduced in the final run below.

## Wave-2 task

**W2-ZERSETZUNG-91-01 — implemented as specified.** Acceptance evidence:

1. **Focused suite** — `src/game/suspicionEscalation.test.ts`, 6 tests, all pass. Covers: (a) a due Damnatio exposure (`imperialSuspicion: 88` + `DAMNATIO_EXPOSURE_SUSPICION` at `exposesOnCycle`) raises suspicion to `100` with no interrogation after `stepDamnatio`, then `evaluateSuspicion` and `advanceGlobalCycle` each open an unresolved interrogation; a campaign set directly to `100` opens at turnover — neither calls `accrueImperialSuspicion`; (b) `accrueImperialSuspicion(60)` + `(40)` opens, `resist` yields `resolved: true` and suspicion `100`, two turnovers stay resolved, the third opens a fresh unresolved id, the second interrogation's Resist/Confess applies the normal effects, and `confess` to `0` opens nothing across five further turnovers; (c) first interrogation charges/interrogator/fines/ethics/alignment/heirs/lineageLaws are asserted against fixed expected values, and `getUrgentAgendaItems` shows `agenda_interrogation` only while unresolved; save-roundtrip of a legacy resolved record and of a stamped/corrupt value.
2. **Related suites unchanged** — `characterProgression.test.ts`, `stateSecurityEngine.test.ts`, `damnatioEngine.test.ts`, `chanceryVeil.test.ts`, `propagandaEngine.test.ts`, `saveSystem.test.ts`: 124 tests, 124 pass, 0 fail.
3. **Final gate** — see §Confidence for the exact full-suite, lint and diff-check counts.
4. **Save compatibility** — asserted in the focused suite (legacy record without `resolvedCycle`, new record with `resolvedCycle: 10`, corrupt `'ten'`) via `normalizeCampaign` and a `saveGameToSlot` → `loadGameFromSlot` memory-storage round-trip.
5. **Behavioural proof** — the Damnatio-exposure turnover test and the resist → grace → second-interrogation test do not call `accrueImperialSuspicion` on the direct-writer path.
6. **Diff scope** — `strategyEngine.ts`, `types.ts`, `saveSystem.ts` (plus the concurrent crime-fix hunks there), `suspicionEscalation.test.ts`, `docs/zersetzung-and-propaganda.md`, `docs/feature-overview-good-and-evil.md`, this report.

## Confidence

- **Tests (final run):** `npm test` → exit 0, tests `2593`, pass `2593`, fail `0`, cancelled `0`, skipped `0`, unimplemented `0`, suites `0`, duration `18251.17 ms`. That is the Wave-93 baseline `2,568` plus `25` new Wave-94 tests across the four seats, including this task's `6`.
- **Focused:** `./node_modules/.bin/tsx --test src/game/suspicionEscalation.test.ts` → 6 tests, 6 pass, 0 fail.
- **Lint:** `npm run lint` (`tsc --noEmit`) → exit 0, no errors.
- **Whitespace:** `git diff --check` → exit 0 (clean) at the final gate.
- **Not verified (residual):** no browser/E2E run (no UI changed); the `PolityView.tsx` interrogation block was not edited; grace is a unit-tested cycle count, not a live playthrough. A legacy resolved record without `resolvedCycle` is eligible immediately rather than after a fresh three-cycle wait, matching the task's "resolved this cycle minus the grace" rule.

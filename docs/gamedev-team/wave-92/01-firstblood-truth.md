# Wave 92 — 01 firstblood-truth (W2-RED-91-01: truthful first-blood Thumb)

**Owner handle:** firstblood-truth · **Shared task:** task-20 · **Baseline HEAD:** 3817920 · **Date:** 2026-12-24

## Verdict

**PASS** for W2-RED-91-01. A victorious Mädchen bout now kills the male Unterkind **only** when
`outcome.spectacleVerdict === 'slay'`. Spare, humiliate and a missing verdict leave him in
`campaign.unterkind`, write no remains record and write no execution kill deed; First Blood still
seals on the victory (`firstBloodCycle` set, bloodlust +22 for the eligible male Unterkind bout),
`humiliations` ticks only for `humiliate`, `fatalities` only for `slay`, and the briefing no longer
claims a kill for a non-lethal Thumb.

Files changed (only these three; no commit):

- `src/game/strategyEngine.ts` — Mädchen victory block of `applyCombatOutcomeBase` only (comment + briefing wording included).
- `src/game/firstBloodThumb.test.ts` — NEW, 6 focused settlement tests.
- `docs/gamedev-team/wave-92/01-firstblood-truth.md` — this report.

## Evidence inspected

- Spec: `docs/gamedev-team/wave-91/01-redteam-and-testing.md:152–165` (W2-RED-91-01); `docs/gamedev-team/wave-92/00-synthesis.md`.
- Rule source: `docs/madchen-blood-rites.md:19` ("A spare does not advance the rite: it is a victory but no fatality or humiliation tick"); ladder table lines 9–16.
- Pre-fix code: `src/game/strategyEngine.ts:3828–3911` (Mädchen fighter branch of `applyCombatOutcomeBase`).
- Helpers (read-only): `src/game/madchenBloodRites.ts` — `madchenBloodRiteRecord` (~:67–77), `recordMadchenBloodRiteBout` (~:166, fatalities :176, humiliations :177); `src/game/madchenOperations.ts` — `MADCHEN_FIRST_BLOOD_GAIN = 22`, `MADCHEN_VICTORY_GAIN = 8` (:15–16), `recordMadchenArenaVictory` (:102–135); `src/game/madchenEngine.ts` — `graduateMadchenIfReady` (:148–153); `src/game/undertakerEngine.ts` — `recordRemains` (:19–33); `src/game/deedsEngine.ts` — `recordDeed` (:37–59); `src/game/spectacleInterventions.ts:792–910` (verdict card; `slay` queues its own remains at :868).
- Tests read: `src/game/madchenBloodRites.test.ts:1–190` (not edited); `src/game/combatEngine.test.ts:367–441` and `:961–1008` (not edited); `src/game/madchenOperations.test.ts` (Mädchen first-blood show); `src/game/censusEngine.test.ts:356–366`.
- Runtime: `git status --short` before/after; `git diff src/game/strategyEngine.ts`.

## Findings

1. **Root cause (pre-fix).** The Mädchen victory branch unconditionally ran
   `filter(u => u.id !== victim.id)` on `campaign.unterkind`, `recordRemains(...)` and
   `recordDeed('execution', "… took her first kill — … died on the sand.")` on every victory; it
   never read `outcome.spectacleVerdict`. The same branch also built `killWord = 'her first kill'` /
   `'another kill'` and said "lies on the sand" regardless of Thumb. So a spare or humiliation
   killed the boy on the ledger even though the verdict card said "No blood is spilled".
2. **Fix (`src/game/strategyEngine.ts`).**
   - `const slain = outcome.spectacleVerdict === 'slay'` (:3860).
   - Roster removal gated: `slain && victim ? {...campaign, unterkind: filter(...)} : campaign` (:3861–3863).
   - `recordRemains(...)` gated by `if (slain)` (:3868–3874).
   - `recordDeed(next, 'execution', ...)` gated by `if (slain)` (:3876–3882).
   - `grantFighterXp`, `recordMadchenArenaVictory(next, heirKey, { firstBloodEligible })` (:3889),
     `recordMadchenBloodRiteBout(next, heirKey, outcome.spectacleVerdict, boutId)` (:3892) and
     `graduateMadchenIfReady` remain on every victory. `recordMadchenBloodRiteBout` already ticks
     `fatalities` only for `slay` and `humiliations` only for `humiliate`; First Blood is derived
     from `firstBloodCycle`, so it still seals for spare/humiliate/missing verdict.
   - Briefing is verdict-aware (:3905–3935): slay keeps "took her first kill — X lies on the sand";
     spare → "X lives, spared"; humiliate → "the crowd mocks X; no blood is spilled"; missing →
     "no Thumb is given — X lives"; later rites say "after a humiliation / a spare / the victory /
     another kill" instead of always "kill". Updated the now-false comments ("A spare is still a kill").
3. **New tests — `src/game/firstBloodThumb.test.ts` (6 tests, node:test via tsx).** Each case uses a
   real `createCombatEncounter(...unterkind_practice; fighter madchen, heir_blade; victim male
   unterkind 'blood_male_thumb')` → `buildCombatOutcome` → `applyCombatOutcome` on a seeded campaign.
   - 4-row matrix (`spare`, `humiliate`, `undefined`, `slay`): asserts `firstBloodCycle === before.cycle`,
     `completed === 1`, `fatalities` (1 only slay), `humiliations` (1 only humiliate), roster
     (`[]` for slay, `[victimId]` otherwise), remains (exactly 1 with cause / 0 otherwise), deeds
     (1 execution with "took her first kill — <name> died on the sand" / `[]` otherwise), briefing
     truth (no `/kill|died|lies on the sand/` for non-slay; `/lives|no blood is spilled/`), XP > 0 and
     purse paid on all four.
   - "a spare or humiliation after a first kill adds no second remains, deed or fatality": slay then
     spare then humiliate — roster keeps each live boy, remains stays 1, deeds stay 1, fatalities 1,
     humiliations 1.
   - Fallback victim (`arena_unterkind_orphan`, never on the roll): slay queues remains+deed and seals
     First Blood; spare queues none and still seals First Blood.
4. **Checks actually run.**
   - `./node_modules/.bin/tsx --test src/game/firstBloodThumb.test.ts src/game/madchenBloodRites.test.ts src/game/madchenOperations.test.ts src/game/madchenEngine.test.ts` → **tests 30, pass 30, fail 0**, 393 ms. My file alone: **tests 6, pass 6, fail 0**.
   - `npm run lint` (`./node_modules/.bin/tsc --noEmit`) → **exit 0**, no output.
   - `npm test` (full) → **tests 2556, pass 2553, fail 3**, ~20.15 s, exit 1. Failures:
     - `src/game/combatEngine.test.ts:367` "the player's Mädchen fights an Unterkind as a first-kill spectacle" — fails at `:437` (`AssertionError: the Unterkind victim is removed from the roster — 1 !== 0`), and would also fail at `:441` (`/first kill/i`). The test sets `const won = { ...state, phase: 'victory' }` **without** `spectacleVerdict`, so under the new contract the boy stays, no remains, no killing briefing. **Stale test for the old kill-always assumption; outside my write scope.**
     - `src/game/combatEngine.test.ts:961` "a Mädchen can take her first blood against an arena-supplied Unterkind" — fails at `:1006–1008` ("the body is queued for the Libitinarius", no verdict set). Same stale assumption, outside my scope.
     - `src/game/censusEngine.test.ts:360` "T13 emergence: the assessor sees embezzlement and patriotic investment" — `embezzled.ok` is `false`. Peer-owned: `src/game/financeEngine.ts` now refuses `transferToPersonal` when `imperialDebt > 0`/ethics floor (W2-ECON-91-01, finance-faucet); unrelated to this task.
   - I did not edit `combatEngine.test.ts` or `censusEngine.test.ts`; neither file is in task-20's write scope.
5. **Residual risks / observations.**
   - Real UI slay path: `spectacleVerdict(campaign, combat, 'slay')` in `src/game/spectacleInterventions.ts:868–875` already queues a remains record before `applyCombatOutcome` runs, so a slay initiated from the verdict card can still end with **two** remains records for the victim (pre-existing double-write, unchanged here). Non-lethal Thumbs add none from either place.
   - `recordMadchenArenaVictory` (`src/game/madchenOperations.ts:102–135`) still writes the helper briefing "tastes her first blood on the sand" (immediately overwritten by the settlement briefing) and sets `firstBloodCycle` independent of verdict — consistent with "First Blood still seals on victory"; not edited (outside scope).
   - No browser/E2E verification was performed for this task (unit + typecheck only). Verdict-card copy in `spectacleInterventions.ts` was not modified.

## Wave-2 task

**W2-RED-91-01-FOLLOWUP — retire the two stale missing-verdict tests in `src/game/combatEngine.test.ts`.**
Goal: make the full suite green under the truthful Thumb contract. Files: `src/game/combatEngine.test.ts`
only. Change `:367–441` ("the player's Mädchen fights an Unterkind as a first-kill spectacle") and
`:961–1008` to the new truth — either set `spectacleVerdict: 'slay'` on the `won` state where the test
intends to exercise the lethal verdict, and/or assert that with **no** verdict the Unterkind remains in
`campaign.unterkind` with no remains and no execution deed. Acceptance: `npm test` → 0 failures
(excluding peers' in-flight finance regression), focused combatEngine tests pass. Out of scope:
`strategyEngine.ts` semantics (already fixed). Runner-up (separate owner, `spectacleInterventions.ts`):
dedupe the slay remains double-write so one slay queues exactly one body.

## Confidence

**High** that the Mädchen first-blood settlement now matches W2-RED-91-01 (code path read line by line, six behavioural tests on real combat outcomes pass, lint clean). **Medium** on full-suite green because 3 tests fail in this workspace state: two are the stale `combatEngine.test.ts` assertions this very contract change invalidates (both outside task-20's scope and reported above), one is a peer's in-flight finance-engine regression. **Unverified:** end-to-end browser flow, and the exact remains count after a real verdict-card slay (double-write risk noted above).

Only files written by this task: `src/game/strategyEngine.ts`, `src/game/firstBloodThumb.test.ts`, `docs/gamedev-team/wave-92/01-firstblood-truth.md`. No commit.

---

## Follow-up (task-28) — stale `combatEngine.test.ts` assertions retired

Owner handle: firstblood-truth · shared task: task-28 · scope: `src/game/combatEngine.test.ts` + this note only.

- `src/game/combatEngine.test.ts:367` ("the player's Mädchen fights an Unterkind as a first-kill spectacle") now models the Thumb explicitly: `won = { ...state, phase: 'victory', spectacleVerdict: 'slay' }`, asserts `outcome.spectacleVerdict === 'slay'` rides along, and keeps the kill/remains/XP/purse/briefing assertions. Added a spare-keeps block in the same test: a `spectacleVerdict: 'spare'` victory leaves `unterkind_k` on `campaign.unterkind`, queues no remains, still sets `firstBloodCycle === campaign.cycle`, and the briefing does not match `/first kill|lies on the sand/i`.
- `src/game/combatEngine.test.ts:961` ("a Mädchen can take her first blood against an arena-supplied Unterkind") now sets `spectacleVerdict: 'slay'` on its victory state, so the arena-supplied fallback victim still queues one remains record.
- `src/game/strategyEngine.ts` unchanged in this follow-up.
- Checks: `./node_modules/.bin/tsx --test src/game/combatEngine.test.ts src/game/firstBloodThumb.test.ts` → **tests 26, pass 26, fail 0** (353.7 ms). `npm run lint` → **exit 0**. Full `npm test` → **tests 2559, pass 2556, fail 3** (19.1 s): only peer-owned in-flight failures remain — `src/game/progressionGuideLayers.test.ts` "a graduate is not sent back to the camps; the Domus Hub takes the next step" and two `W2-VERDICT-CONTACT-01` tests in `src/game/scene3dAnimation.test.ts`. The earlier census T13 failure is gone (passes now). No commit.

# Wave 114 Lane B — Mädchen Fair Game (Everyone Is Fair Game)

## Verdict

PASS. The Mädchen strike ladder is live: any face in Atlantis — citizen, beast, pet, her
own blood, the consort, even the hired family psychiatrist — is fair game, gated only by
her hunger.

- **Target roster widened.** `madchenTargetList(campaign, heirId)` returns the executor's
  full fair-game roster: every `autonomousAgents` citizen plus the four rotating forum
  faces, wild beasts and pets (`pets` by `origin`), every other heir, the consort
  (`dynasty.spouseName`/`spouseState`, hidden once runaway), and the hired family
  psychiatrist. She is never her own target, and the consort appears once — under her own
  name, not double-listed as a citizen.
- **One method table.** `MADCHEN_STRIKE_METHOD_TABLE` in `madchenOperations.ts` defines
  `assassinate | zersetzung | torture | humiliate` with per-method DA cost, chance,
  bloodlust delta, heat, notoriety, ethics and deed — one method per rung of the existing
  bloodlust ladder: Humiliate (Hungry, 25), Zersetzung (Thirsting, 50), Torture (Ravenous,
  75), Assassinate (Berserk, 95).
- **Hunger gates kept.** `madchenStrike` refuses below the method's rung with an in-world
  message (`Assassinate is Berserk work: she holds 94/100 bloodlust, and the berserk
  hunger wakes at 95. Let her hunger rise.`) and the state reference is returned untouched.
- **Effects only through existing ledgers.** Bloodlust satiation and the 80-heat lock
  (`madchenOperations`), hell notoriety (`madchenHell`), `recordDeed` per method kind,
  `ethicalScore` deltas, `consumeSentient` for kills (heirs, the consort), pet-roster and
  active-pet cleanup for beasts/pets, Polity-roster removal for citizen agents, the
  `familyPsychiatrist` post for the alienist, and `propagandaBelief` (fear +5, resentment
  +10) for Zersetzung only. Failure books flat heat (+14), a 5-point bloodlust residue and
  the lost coin — no deed, no notoriety, no ethics.
- **No saveSystem change.** The strike writes nothing new to persistence — every effect
  lands in existing fields — so the shared `saveSystem.ts` (the `jungen` block of which
  Lane A owns today) was not touched. No normalizer entry needed.
- **Legacy ladder untouched.** Every export pinned by `madchenExecutions.test.ts` and
  `madchenOperations.test.ts` (`MADCHEN_EXECUTION_CLASSES`, `madchenExecutionTargets`,
  `performMadchenExecution`, `performMadchenOperation`, `performMadchenFamilicide`, …) is
  unchanged; the legacy covert panel keeps working while Lane C wires the new strike UI.

Evidence: `npm run lint` — zero errors in any file this lane changed (the only two files
with TS errors, `src/game/jungeTargetOps.ts` and `src/game/jungeFairGame.test.ts`, are
Lane A's in-flight edits); `./node_modules/.bin/tsx --test src/game/madchenFairGame.test.ts`
— 14/14 cases pass; regression suites `madchenOperations`, `madchenExecutions`,
`madchenHell`, `familyPsychiatrist` — 4/4 pass.

## Wave-2 task

W2-MADCHEN-STRIKE-114-01 — Atlantis Mädchen Strike UI: collapse the covert-panel blocks
into one fair-game strike desk that reads `madchenTargetList` and calls `madchenStrike`
with the method palette from `MADCHEN_STRIKE_METHOD_TABLE`, gated per rung, and surface
the in-world hunger refusals (retain every E2E testid or update the E2E expectations in
the same change).

## Confidence

High (0.9). Every effect flows through the pre-existing ledgers verified by the pinned
suites, the hunger ladder is unchanged, and the new tests exercise each kill path
(heir, consort, pet, beast, citizen agent, rotating forum face, psychiatrist), both
non-lethal methods, every rung gate, and the failure/refusal branches. Residual risk is
integration-only: the strike carries no action-gating or war-table entries yet — that is
Lane C's wiring, which will also decide whether E2E testids move.

## Changed files

- `src/game/madchenOperations.ts` — added `MadchenStrikeMethod`,
  `MADCHEN_STRIKE_METHOD_TABLE`, `madchenStrikeMethodDef`, `madchenStrikeTier` (all
  existing exports untouched).
- `src/game/madchenExecutions.ts` — added `MadchenStrikeTargetKind`,
  `MadchenStrikeTargetEntry`, `madchenTargetList`, `MadchenStrikeOutcome`,
  `MadchenStrikeResult`, `madchenStrike` and internal kill/message helpers (all existing
  exports untouched).
- `src/game/madchenFairGame.test.ts` — new: 14 CASES-format cases covering the table
  pins, the widened roster, the hunger rungs, all kill paths, both non-lethal methods and
  the refusal branches.
- `docs/gamedev-team/wave-114/02-madchen-fair-game.md` — this report.

# Wave 103 — Synthesis: Mädchen, Assassin & Mercenary Legend

**Verdict:** five implementation lanes landed and pass their focused gates; the six expansions are engine-complete. The lead has wired the three cross-lane hooks and the panel gating; the two arena/launcher surfaces (public family execution + non-Unterkind opponent-request) are deliberately carried as Wave-2 tasks because they require the coordinated `CombatArena3D.tsx` / `App.tsx` / `combatEngine.ts` pass the lanes were told not to touch.

## What shipped

| Lane | Expansions | Files | Verdict |
|---|---|---|---|
| A · progression | E1 discipline tree, E5 legend ladder | `madchenTraining.ts` (new), `madchenEngine.ts`, `warProfessionEngine.ts`, `fighterProgression.ts` | PASS |
| B · ops & hell | E2 four extra ops + notoriety/reprisal engine | `madchenOperations.ts`, `madchenHell.ts` (new) | PASS |
| E · keeper | E6 full-time psychiatrist, tiered outbursts | `madchenKeeper.ts` (new), `officePractices.ts`, `asylumWard.ts`, `strategyEngine.ts` | PASS |
| C · family executions | E3 covert + spectacle | `madchenOperations.ts`, `familyRelationships.ts`, `spouseDynamics.ts`, `spectacleInterventions.ts` | PASS |
| D · opponent-request | E4 demand-opponent ladder | `madchenArenaRequest.ts` (new), `madchenBloodRites.ts` | PASS |

## Lead integration (this wave)

- `src/game/madchenOperations.ts` — `decayMadchenHeat` now uses `madchenLegendHeatDecay(campaign, heir.id, MADCHEN_HEAT_DECAY_PER_CYCLE)` so the E5 legend ladder slows heat decay by rank; the op readiness chance now adds `madchenSilenceOpChanceBonus(heir)` (E1 silence discipline).
- `src/game/strategyEngine.ts` — the cycle step now runs `stepMadchenHell(stepMadchenKeeper(cycled))`, so notoriety reprisals fire every cycle after the keeper pass.
- `src/components/MadchenOperationsPanel.tsx` — only the first unsealed rung renders its refusal line (`madchen-op-reason-*`), keeping the W2-ONBOARD-01 "one blocked rung, one reason" contract intact with the now-7-rung ladder.
- `src/game/madchenHell.test.ts` — added the consolidation marker so parity accepts the new file.
- `scripts/test-parity-manifest.json` — refreshed (lead-only): `files` 262→266, `assertCallsRaw/Lexical` 26059→27090, `logicalCases` 2708→2778; 12 changed rows + 4 new rows captured.

## Verification (lead run at integration)

- `npm run lint` → exit 0.
- `node scripts/test-parity.mjs` → PARITY OK (266 files, 27090/27090 raw, 27090/27090 lexical, 2778 nameChecks, 0 missing, 0 extra, 0 problems).
- `npm run build` → exit 0 (✓ built in 1.74s).
- `npm test` → 265/266; the single failure is `assetProvenance.test.ts` (`assets.jovia.riggedGlb.path` / `staticGlb.path` / `preview.path` provenance manifest missing entries) — peer immersive-cast GLB work in the shared tree, unrelated to Wave 103. Not a Wave 103 regression; the lanes each recorded it as a pre-existing peer red.

## Deferred (Wave-2, lead-owned launcher wiring)

- **E4 opponent launcher** (`W2-MADCHEN-OPPONENT-01`): `requestMadchenOpponent` is engine-complete and tested, but `createCombatEncounter` only special-cases the Unterkind victim shape; captives/beasts/pets/named-rivals/"anything" need `App.launchSpectatorBout` + `combatEngine.createCombatEncounter` to build the requested opponent by category + name, plus a "Demand opponent" card on the Mädchen panel. Pet/rival side-effects (pet removal, arenaRivals reputation) are out of scope there too.
- **E3 spectacle launcher**: `performMadchenFamilicide` and `createMadchenFamilicideCombat`/`settleMadchenFamilicideSpectacle` are engine-complete and tested, but no "Family execution (public)" CTA calls them yet; wire `familyExecutionTargets(campaign)` → `createMadchenFamilicideCombat` → `startArenaShow`, and show the `familicide` card target + gate reason + "Public execution" receipt.
- **Keeper UI**: `madchenKeeper.ts` is wired into the cycle and the ward board line; a staff/fund control surface is not yet in the Mädchen panel.

## Files

`docs/gamedev-team/wave-103/00-design.md` (frozen spec), `01-progression.md`, `02-ops-hell.md`, `03-keeper.md`, `04-family-executions.md`, `05-opponent-request.md`; this synthesis. No commit; peer work (immersive cast GLBs, `assets.jovia.*`, arena audio) untouched.

## Confidence

High on engine completeness and the lead hooks (each is exercised by focused tests); medium on the deferred launcher surfaces, which are documented, not hidden. `assetProvenance.test.ts` remains red on the peer's jovia provenance manifest and is recorded as external to this wave.

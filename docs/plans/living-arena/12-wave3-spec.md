# 12 · Wave 3 Spec — The Crowd Has Demands

Wave 1 made the arena a show; Wave 2 put money on it and gave the world more voices. Wave 3 gives
every arena bout a **live crowd objective** and gives the player an **arena memory**: titles, a
persistent bout ledger, and a visible career in the Amphitheatrum.

Everything deterministic, save-safe, documented, test-covered. No new dependencies/theater/LLM.

---

## 1. Crowd demands — one live objective per arena bout

At encounter creation for `gladiator_games` (sovereign and spectator), generate one demand from the
card, the crowd record and the cycle. The HUD shows it; the verdict card pays or shames it.

Kinds and evaluation (evaluated against the terminal `CombatState`):

| Kind | Label | Met when |
| :--- | :--- | :--- |
| `first_blood` | "First Blood" | `enemiesDefeated >= 1 && turn <= 3` |
| `butcher` | "The Butcher's Toll" | `enemiesDefeated >= 2` |
| `showman` | "Give Them a Show" | `combosTriggered >= 1` |
| `beast` | "Loose the Beast" | any unit id starts with `beast_unleashed_` |
| `swift_doom` | "Swift Doom" | `phase === 'victory' && turn <= 5` |

Rewards are deterministic from the demand: `rewardDinarii` 30–80, `rewardFervor` 6–12,
`rewardFame` 2–4, `failureBoredom` 4–8. A met demand pays once at settlement; a failed one adds
boredom only. No demand on non-arena missions, and a legacy `CombatState` without one behaves exactly
as today.

Types:

```ts
export type CrowdDemandKind = 'first_blood' | 'butcher' | 'showman' | 'beast' | 'swift_doom';
export interface CrowdDemand {
  id: string; kind: CrowdDemandKind; label: string; line: string;
  rewardDinarii: number; rewardFervor: number; rewardFame: number; failureBoredom: number;
}
// CombatState: crowdDemand?: CrowdDemand;
// CombatOutcome: crowdDemandMet?: boolean; crowdDemandBonus?: number;
```

New `src/game/crowdDemand.ts`:

```ts
export function createCrowdDemand(campaign: CampaignState, combat: CombatState): CrowdDemand;
export function evaluateCrowdDemand(combat: CombatState): { met: boolean; progress: string };
export function crowdDemandPayout(demand: CrowdDemand, met: boolean):
  { dinarii: number; fervor: number; fame: number; boredom: number };
```

Deterministic seed from `cycle + tournamentsHeld + nationId + kind index` (no `Math.random`).
`createCombatEncounter` sets `crowdDemand` for `gladiator_games`; `buildCombatOutcome` attaches
`crowdDemandMet` and `crowdDemandBonus`.

UI in `CombatArena3D`: a demand banner (label, line, live progress, reward) and a verdict line
(`MET`/`FAILED` + bonus). Test ids: `crowd-demand`, `crowd-demand-label`, `crowd-demand-progress`,
`crowd-demand-result`.

## 2. Arena memory — titles and the bout ledger

`ArenaRecord` gains a capped ledger of the last six arena bouts, and a derived title ladder.

```ts
export interface ArenaBoutRecord {
  cycle: number;
  label: string;              // 'gladiator_games' | spectator category id
  victory: boolean;
  spectacle: number;          // 0-100
  grade: SpectacleGradeId | null;
  purse: number;              // paid base purse (before circuit/demand bonuses)
  crowdDemandMet: boolean;
}
// ArenaRecord: lastBouts?: ArenaBoutRecord[];
```

`normalizeArenaRecord` returns `Required<ArenaRecord>`, so `lastBouts` must default to `[]`, sanitize
each row (finite numbers, valid grade/kind strings, cap 6).

New `src/game/arenaCareer.ts`:

```ts
export const ARENA_TITLES: ReadonlyArray<{ minFame: number; minWins: number; title: string }>;
export function arenaTitle(record: ArenaRecord | null | undefined): string;
export function recentBouts(record: ArenaRecord | null | undefined, limit?: number): ArenaBoutRecord[];
export function nextArenaMilestone(record: ArenaRecord | null | undefined): string | null;
```

Title ladder default: `Sand-Rookie` (start) → `Crowd's Darling` (fame ≥ 20 or wins ≥ 3) →
`Champion of the Sands` (fame ≥ 40 or streak ≥ 3) → `Pride of the Amphitheatre` (fame ≥ 65) →
`Legend of Atlantis` (fame ≥ 85 and wins ≥ 10). Deterministic, first matching row wins (highest
threshold order).

`applyArenaOutcomePost` (strategyEngine) appends one bout on every arena outcome (newest first,
cap 6) and pays the met demand's dinarii/fervor/fame (or failure boredom) exactly once. No change to
fixed purses, circuit bonus, demand evaluation, or spectator lethality.

UI in `CombatArena3D`: a compact career strip (title, fame, streak, last three results) in the
pre-fight and verdict areas. Test ids: `arena-career`, `arena-career-title`, `arena-career-bouts`.

## 3. Ownership

| Writer | Files |
| :--- | :--- |
| schema-dev | `src/game/types.ts`, `src/game/arenaCircuitEngine.ts` (normalizeArenaRecord only), new `src/game/arenaWave3.test.ts` seed cases |
| arena-dev | `src/game/crowdDemand.ts`, `crowdDemand.test.ts`, `src/game/arenaCareer.ts`, `arenaCareer.test.ts`, `src/game/combatEngine.ts` (encounter/outcome only), `src/components/CombatArena3D.tsx`, `docs/arena-breeding-gambling.md` |
| integrator | `src/game/strategyEngine.ts` (`applyArenaOutcomePost` only), its test file, `docs/gameplay-complete-guide.md` pointer if needed |
| docs-dev | `DOCUMENTATION.md` row/scope, `src/game/docParityRegistry.ts` + `.test.ts` for the title/demand tuples, `docs/feature-overview-good-and-evil.md` |

No App.tsx changes are expected (the arena component already receives `campaign` and `combat`).

## 4. Acceptance

- `createCrowdDemand` is deterministic for identical inputs, returns only valid kinds/rewards, and
  `createCombatEncounter` sets it only for `gladiator_games`.
- `evaluateCrowdDemand` matches the table at boundaries (turn 3/4, 5/6, kills 1/2, combos 0/1).
- A met demand pays its dinarii/fervor/fame exactly once at settlement; a failed one adds boredom and
  no coin; legacy states without a demand are unchanged.
- `normalizeArenaRecord` backfills `lastBouts: []`, sanitizes corrupt rows, caps at 6, and old saves
  load.
- `applyArenaOutcomePost` appends exactly one ledger row per arena outcome (victory and defeat) and
  never double-pays the demand across a re-run.
- `arenaTitle`/`nextArenaMilestone` are deterministic and the UI shows the title, fame, streak, and
  recent results without throwing on legacy records.
- Tests flat in `src/game/`; `npm run lint`, `npm test`, `npm run build` green; arena docs and parity
  rows updated.

# 20 · Wave 8 — Arena Spectacle Pass 2: Director Camera, Blood on Sand & Fight Plans

> Second polish pass after the real-time pivot. Goal: make every arena show look
> and feel more alive, more cinematic, and more interactive **without** adding
> turn-based control or changing base payouts. Build on the Wave 7 engine (`arenaShow.ts`),
> `CombatArena3D.tsx`, `scene3d/arenaEnvironment.ts`, and `scene3d/combatVfx3d.ts`.

## 0. Types (already added to `src/game/types.ts`)

- `ArenaShowPlanId = 'balanced' | 'ferocity' | 'discipline' | 'spectacle'`
- `ArenaShowRuntime.plan?: ArenaShowPlanId` — absent on old runtimes means
  `balanced`.

## 1. Gameplay — Fight Plan (`src/game/arenaShow.ts` + UI)

Add a pre-first-fall Fight Plan choice (default `balanced`) that changes how
the house auto-fights. The player never takes direct control. A plan may be
changed any time while the show is live, not finished, phase `'player'`, and
`liveMarket.round === 0` (before the first fall). After the first fall the plan
is sealed.

### Engine API

```ts
export interface ArenaShowPlanInfo {
  id: ArenaShowPlanId;
  label: string;
  effectLine: string;
}
export const ARENA_SHOW_PLANS: readonly ArenaShowPlanInfo[];
export const ARENA_SHOW_PLAN_DEFAULTS: {
  ferocityOutgoing: 1.22;
  ferocityIncoming: 1.12;
  disciplineIncoming: 0.80;
  disciplineAttackRate: 0.92; // multiplier on attack speed (interval ÷ rate)
  spectacleAttackRate: 1.12;
  spectaclePowerStrikeShift: 1; // specialEvery reduced by 1, minimum 2
};
export function arenaShowPlanOf(combat: CombatState): ArenaShowPlanId;
export function setArenaShowPlan(
  combat: CombatState,
  plan: ArenaShowPlanId
): { ok: boolean; combat: CombatState; message: string };
```

- Labels/copy:
  - `balanced` — "Balanced", "No modifiers. The house fights as drilled."
  - `ferocity` — "Ferocity", "+22% house damage; the house takes +12% damage."
  - `discipline` — "Discipline", "The house takes −20% damage; −8% attack speed."
  - `spectacle` — "Spectacle", "+12% house attack speed; power strikes come one attack sooner (minimum every 2)."
- `startArenaShow` initializes `plan: 'balanced'`. Existing old runtimes
  without `plan` read as `balanced` (`arenaShowPlanOf`) and never throw.
- `setArenaShowPlan` validates the plan literal, live show (phase `'player'`,
  not finished), and `liveMarket.round === 0`. Same plan → unchanged combat,
  `ok:true`. Invalid plan / sealed window / not an arenaShow → `ok:false`,
  unchanged combat, readable message. On a real change, set `runtime.plan`,
  append a short log line, do not alter anything else. It needs no campaign
  input.
- **Engine application** (continuous for any plan change before first fall):
  - Outgoing strike damage (base attack scheduling): if attacker faction is
    house (`player`) and plan `ferocity`, multiply by 1.22.
  - Incoming strike/hazard/overload-splash damage to a house unit: plan
    `ferocity` ×1.12; plan `discipline` ×0.80. Enemy damage untouched.
  - House attack interval (and cooldown): discipline interval ÷ 0.92 (i.e.
    ~8.7% slower); spectacle interval ÷ 1.12 (~10.7% faster). Enemy unchanged.
    These stack multiplicatively with `hasteMs`/team buffs.
  - Power-strike cadence: for house attackers only, plan `spectacle` reduces
    the effective `specialEvery` by 1 with a floor of 2 (humanoids 4→3,
    beasts/casters 3→2). Enemy cadence unchanged.
  - Damage/price base formulas, hazard damage, combo multipliers, minimum 3
    damage, stipends, purses, grades and live odds formulas are unchanged.
- Plan selection is **not** a paid intervention; no ledger entry.
- Unit tests (in `arenaShow.test.ts`): catalog + labels, defaults match,
  start sets balanced, old runtime w/o plan reads balanced, setter gating
  (before/after first fall, finished, invalid, missing runtime), same-plan
  no-op, each plan's outgoing/incoming/attack-rate/power-strike effect pinned
  to exact values, stacking with team buff/haste, no effect on enemy cadence,
  determinism and save round-trip (plan persists, legacy missing plan works).

### UI — Fight Plan panel (`CombatArena3D.tsx` + `App.tsx`)

- Add prop `onSetArenaShowPlan?: (plan: ArenaShowPlanId) => void`. `App` adds
  `handleSetArenaShowPlan`: call `setArenaShowPlan(combatRef.current, plan)`,
  commit the new combat to ref+state/`setCombat`, toast `res.message` when
  useful, optionally play `arenaAudio.playArenaCue('buff_chime')`. Keep the
  stable callback pattern like the live-book handler. No campaign change.
- Panel `data-testid="arena-fight-plan"` (when `combat.arenaShow` exists),
  with `data-plan={arenaShowPlanOf(combat)}`, visible near the top of the
  show UI before/alongside the wager/live book. Title:
  **"Fight Plan — how shall the house fight?"** Four real buttons:
  - `arena-plan-balanced`, `arena-plan-ferocity`, `arena-plan-discipline`,
    `arena-plan-spectacle`
  - each shows label + effectLine, `data-plan-id`, `aria-pressed` for the
    current plan, disabled with a clear `title` reason once the first fall
    has sealed it (`liveMarket.round > 0` or finished), and calls
    `onSetArenaShowPlan?.(id)`.
  - Keep the existing show layout scrollable; compact (4 chips/buttons, short
    effect text under the active one or in titles).
- The locked state after the first fall must remain visible (selected plan
  highlighted, disabled with reason "The first fall has sealed the plan.").
- App handler must not use turn-based functions; no button triggers an attack,
  move or End Turn.

## 2. Graphics — Living Spectacle

### 2.1 Action Director Camera (`CombatArena3D.tsx`, UI owner)

The `Action` camera is no longer static. When an `arenaShow` is live and the
active preset is `action`, track the living fighters:

- Add a ref `directorFollowRef` (initialized true when an arenaShow mounts
  with preset `action`). The existing OrbitControls `start` listener must set
  it false so the player can drag freely; selecting the Action preset again
  sets it true (and sets `cameraAnimating = true`). Other presets set it
  false. When the user has dragged away, never fight their camera.
- After each combat/unit update while `directorFollowRef.current` is true and
  `arenaShow` is live, compute the centroid and horizontal spread of living
  fighters (grid coordinates → world via `gridToWorld`). Set
  `ctx.desiredTarget` to the centroid at chest height (~1.0) and
  `ctx.desiredCamPos` to the centroid plus a side-on offset that grows mildly
  with spread (roughly distance 8–12 world units, height 4–6), and a modest
  FOV. The existing render loop already lerps camera position/target/FOV.
  Use gentle constants so the camera breathes; do not snap or jitter, and keep
  orbit controls enabled. Under reduced motion, still keep tracking stable
  (smaller / slower moves) but never break framing. When the show ends, keep
  the current framing or settle on the arena; no endless chase of dead units.
- The initial preset logic stays: real-time shows default to Action; saved
  presets in localStorage v2 still win if close/overhead/cinematic; old v1
  prefs are still ignored.
- Source tests in `arenaPlayability.test.ts` pin the director ref, the
  drag-disables-follow behavior, and the setter on Action selection.

### 2.2 Blood on the sand + persistent VFX (`scene3d/combatVfx3d.ts`, visuals owner)

Add to `CombatVfxManager` a persistent blood decal pool:

```ts
export interface BloodPoolOptions { position: Vec3Input; scale?: number; }
// method on CombatVfxManager:
spawnBloodPool(options: BloodPoolOptions): void;
```

- Creates a flat, dark-red blood splat/pool mesh on the sand (y just above the
  sand, `depthWrite`/polygon offset to avoid z-fighting, additive or alpha
  blended as appropriate) with a small procedural canvas texture or layered
  circles; deterministic shape variation by pool index. Cap at **16** pools,
  recycling oldest. They persist for the whole show (do not expire with timed
  VFX), and are all disposed by `dispose()`; guard against NaN/throwing canvas
  contexts. Add tests to `src/game/scene3dAnimation.test.ts` or a new colocated
  test verifying spawn/cap/persistence/dispose and invalid input safety.
- `CombatArena3D` calls `vfx.spawnBloodPool` on `defeat` events (at the fallen
  actor's world position, scale 0.8–1.25 by damage or beast size) and on
  heavy hits (`isAoE` or damage ≥ 14) with a smaller scale. Also keep existing
  blood mist. Use only the API above so UI and VFX owners can work in parallel.
- Add a subtle persistent lean toward "weapons used": if the current attack
  event metadata (`isRanged`, `attackStyle`) is available, retain it; no
  regression to melee/ranged choreography.

### 2.3 Living crowd & atmosphere (`scene3d/arenaEnvironment.ts`, visuals owner)

Make the stands visibly alive during a show:

- **Crowd camera flashes:** add a bounded set of bright, brief white/gold
  camera-flash sprites among the crowd (e.g. ~24 full / ~12 low-fidelity),
  deterministically seeded from the existing seat list; each flickers on an
  independent cycle, longer/more frequent with `crowdFervor` (the stadium
  already receives `setCrowdFervor` from the live crowd meter). Use
  additive/basic materials, no per-frame allocations, no new lights, and
  clean disposal via the existing arena handle.
- **Atmosphere:** add one restrained layer of drifting sand/dust motes or
  spark motes above the sand (a small `THREE.Points` cloud, ~40–80 points,
  slower under `reducedMotion`, low-fidelity half count), with no per-frame
  garbage. Keep draw calls/objects bounded and skip entirely on low fidelity
  if needed.
- Optionally make braziers flicker light more dynamically with crowd fervor.
  Whatever you add must stay within the scene's existing light budget and
  dispose cleanly (the arena already disposes via the handle).
- Keep `ArenaStadiumHandle.update(dt, elapsed)` and `dispose()` signatures.
  Export at least one pure helper for flash/spark intensity if useful for
  tests; add a small test (`arenaAtmosphere.test.ts` or existing
  scene3dAnimation tests) that doesn't need a real WebGL context.
- Software-WebGL fidelity must not regress (respect `lowFidelity`, cap counts).

## 3. Optional polish inside UI ownership

- If cheap and safe, add a **Save** button to the show header
  (`data-testid="spectacle-save"`) wired to the existing App Save modal so the
  player isn't forced to use F5 while a fixed overlay is open. Keep it
  optional; do not break existing header tests. If skipped, report it.
- Do not redesign/remove the existing wager, live book, rail or banners.

## 4. Ownership / workflow

- `p2-engine`: `src/game/arenaShow.ts`, `arenaShow.test.ts`. No other source.
- `p2-visuals`: `src/components/scene3d/arenaEnvironment.ts`,
  `src/components/scene3d/combatVfx3d.ts`, and new/updated tests. No UI.
- `p2-ui`: `src/App.tsx`, `src/components/CombatArena3D.tsx`,
  `src/game/arenaPlayability.test.ts`, `arenaOpeningTelemetry.test.ts` only if
  needed. Imports the engine constants/setter and the VFX method per contract.
- `p2-docs`: owner docs + parity registry/tests after code lands.
- `p2-e2e`: `tests/e2e/living-arena.e2e.mjs`, affected arena tier tests, and
  `run-e2e.mjs` only if needed. Add browser assertions for Fight Plan
  selection/locking, action-camera tracking if feasible, and re-run LA-*.

## 5. Verification

- `npm run lint`, `npm test` (expect all existing + new passing), `npm run build`.
- `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --swiftshader --filter="LA-"`
  → 6/6 or 7/7 if a new LA is added. Add a focused Fight Plan browser check
  (select a plan before first fall, assert `arena-fight-plan` data-plan and
  autosave runtime.plan; after first fall buttons disabled with the sealed
  reason, or use injected terminal).
- A screenshot (`docs/screenshots/arena-realtime-show.png`) should be
  refreshed after visuals land if feasible.
- Independent review after code lands; fix any confirmed defects.

## 6. Out of scope

- No new turn-based arena controls, no new fighter commands, no changes to
  base purses/odds/grade bands, no new dispatch kinds, no external assets or
  network audio. No changes to non-arena combat behavior.

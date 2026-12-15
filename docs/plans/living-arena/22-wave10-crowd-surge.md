# 22 · Wave 10 — Crowd Surge & the Closer Imperial Court

> Fourth arena pass. Make the mob's favour mechanically exciting: house falls
> and combos build **Mob Momentum**, and at 100 it erupts into an 8-second
> **Crowd Surge** that speeds and strengthens the house. At the same time, bring
> the Imperator, his Praetorian guards and the court into a closer, brighter
> hero shot. Preserve all Wave 7-9 behavior, settlement, save compatibility,
> studio tests and docs.

## 0. Types (already added to `src/game/types.ts`)

`ArenaShowRuntime` gains three optional fields:

```ts
momentum?: number;    // 0..100+ accumulated; 100 triggers a surge
surgeUntilMs?: number; // absolute show time the current Crowd Surge ends
surgeCount?: number;   // how many surges this show has fired
```

Absent fields on old runtimes mean `0` (never throws). `startArenaShow` initializes
all three to `0`.

## 1. Gameplay — Mob Momentum & Crowd Surge (`arenaShow.ts`)

Add exported constants:

```ts
export const ARENA_SHOW_MOMENTUM_GAIN = {
  houseFall: 55,      // an enemy falls (any cause, incl. hazard/intervention)
  houseCombo: 15,     // a house attacker detonates an elemental combo
  enemyFallLoss: 25,  // a house fighter falls
} as const;
export const ARENA_SHOW_SURGE = {
  threshold: 100,
  durationMs: 8000,
  damageMultiplier: 1.15,
  attackRateMultiplier: 1.15,
  moveSpeedMultiplier: 1.10,
} as const;
export interface ArenaShowMomentumView {
  momentum: number;        // 0..99 after any surge subtraction, clamped
  surgeActive: boolean;
  surgeRemainingMs: number; // 0 when inactive
  surgeCount: number;
}
export function arenaShowMomentumOf(combat: CombatState): ArenaShowMomentumView;
```

### Momentum rules

- Every fall of an **enemy** fighter adds `houseFall` (55); every **house**
  fighter's fall subtracts `enemyFallLoss` (25), clamped at 0. This applies to
  any death source: strike, splash, hazard, sabotage or overdose (use the same
  `handleDeath` path). The final killing blow also counts; a surge triggered on
  the final blow is harmless because the show ends.
- Every **house** attacker's detonated elemental **combo** adds `houseCombo`
  (15). Enemy combos add nothing. Splash-only hits do not add again; one combo
  event = one gain.
- After each gain/loss, while `momentum >= threshold (100)`:
  - subtract 100 (keep any carry-over, then clamp to a finite integer >=0);
  - set `surgeUntilMs = Math.max(current surgeUntilMs || 0, now) + durationMs`
    (an already active surge is extended by 8 s);
  - increment `surgeCount`;
  - push a message: **`The mob is on its feet — CROWD SURGE! The house fights on the roar.`**
    and a `combo`-tone log line naming Crowd Surge (capped logs as usual).
  - Potential for a multi-trigger batch (e.g. +55 then another +55) must resolve
    all thresholds, not just once.
- While `now < surgeUntilMs` the **house only** gets:
  - outgoing strike damage × `damageMultiplier` (1.15) — applied at strike
    scheduling with the other outgoing multipliers (Fight Plan, team buffs);
  - attack rate × `attackRateMultiplier` (1.15) — interval/cooldown ÷ 1.15 with
    other rate modifiers multiplicatively;
  - move speed × `moveSpeedMultiplier` (1.10) — stacks with other movement
    buffs multiplicatively.
  Enemy damage/rate/speed unchanged. Fixed hazard ticks, Overload splash 8 and
  base armor/minimum-3 math are unchanged. Surge buffs expire exactly at
  `elapsedMs >= surgeUntilMs` and stack multiplicatively with Fight Plan,
  `hasteMs`, laurels and chant.
- `arenaShowMomentumOf(combat)` is total on missing/finished/corrupt runtime:
  finite non-negative integer momentum, boolean `surgeActive` = live &&
  `elapsedMs < surgeUntilMs`, remaining = max(0, surgeUntilMs - elapsedMs) (0
  when inactive), finite non-negative surgeCount. Absent fields read as zero.
- The existing `ArenaShowAdvanceResult.messages` carries the surge message.
  App already shows/toasts messages.
- **Balance test updates:** default demo shows may now end sooner or trigger a
  surge mid-fight. Update deterministic tests that pin exact elapsed/outcomes
  (arenaShow, demoWalkthrough, arena integration) to the new behavior; never
  remove the surge to make old tests pass.

### Engine tests to add (in `arenaShow.test.ts`)

- Constants exact; start sets fields to 0; old runtime missing them behaves as
  zero and `arenaShowMomentumOf` is safe.
- +55 per enemy fall including hazard, splash and intervention kills; −25 per
  house fall clamped at 0; +15 for house combos only; no double-count.
- 100 triggers surge (carry-over kept), sets/extents `surgeUntilMs`, increments
  `surgeCount`, logs/message exact; two gains in one batch resolve both.
- Surge multipliers exact for house outgoing damage / attack rate / move speed,
  stacking with Ferocity/Discipline/Spectacle, haste, laurels & chant; enemy
  unaffected; expiry at `elapsedMs >= surgeUntilMs`; hazard/splash unchanged.
- Save/JSON round-trip with surge fields and legacy no-field runtimes.

## 2. Graphics — Closer & Brighter Imperial Court (`arenaEnvironment.ts`, visuals owner)

- **Closer Imperator anchor.** Tune `ARENA_CAMERA_ANCHORS.imperator` so the
  Imperator and both guards are clearly readable in the main stage (and inset):
  start from `position: [0, 8.6, -3.6]`, `target: [0, 7.25, -14.0]`, `fov: 36`;
  adjust only if the raycast/framing tests require it. Camera must stay inside
  the bowl, outside all geometry, and above the sand with no near-plane/near-
  object clipping. Both guards and the Imperator should fill more of the frame
  than before; the far crowd and box canopy remain visible. The inset uses
  the same anchor automatically.
- **Brighter box spotlight.** Increase the present-state baseline intensity of
  the existing `arena_box_spot` from 120 to 165 (keep reaction pulse; absent
  stays dim around 42-48) and keep the widened 0.68 rad cone. No new lights.
  Keep the Imperator/gold/red colors readable (if needed, slightly brighten
  the box floor trim via existing material, but do not alter crowd/sky/whole
  arena lighting globally).
- Keep the `arenaImperator.test.ts` raycast/NDC framing assertions in sync
  with the new anchor (the Imperator should project closer to centre and/or
  larger; guards inside frame). Update `ARENA_CAMERA_ANCHORS` docs/parity pins.
- No change to PiP shape/size (284×152 / aspect 284:152) or visibility thresholds.

## 3. UI — Momentum & Surge feedback (`CombatArena3D.tsx`, UI owner)

- Import `ARENA_SHOW_MOMENTUM_GAIN`, `ARENA_SHOW_SURGE`, `arenaShowMomentumOf`.
- Add a compact **Mob Momentum** strip inside the show (e.g. between fighter
  rail and controls, or inside the top briefing stack):
  - `data-testid="arena-momentum"`, `data-momentum={view.momentum}`,
    `data-surge={view.surgeActive}`, `data-surge-count={view.surgeCount}`.
  - Label **"THE MOB'S MOMENTUM"**, a 0–100 bar (`width = momentum%`), numeric
    value, and status copy:
    - inactive: e.g. `House falls +55 · combos +15 · house falls cost 25`
      (use constants, not hard-coded text where practical).
    - active: **`CROWD SURGE ACTIVE — {ceil(surgeRemainingMs/1000)}s`** with a
      vivid gold/red style and brief effect readout
      `House +15% damage · +15% attack speed · +10% move`.
  - Visible whenever `combat.arenaShow` exists (including finished shows; on a
    finished show show "The sand has settled" copy and no active countdown).
  - Survives dedicated Imperator/Crowd shots (it is outside the stage, not one
    of the hidden stage HUD overlays); does not cover the 3D stage.
- Add a stage overlay `data-testid="arena-crowd-surge"` shown only while
  `view.surgeActive && !stageHudHidden` (Action/Close/Top/Cinematic stage
  views; hide in dedicated Imperator/Crowd clean shots with the other HUD):
  centered near the top of the 3D stage, text **`CROWD SURGE`** plus the
  remaining seconds or icon, `pointer-events-none`, gold glow, reduced-
  motion-safe (no essential animation; use existing `motion-safe`/no animation).
  It must not block the card bill/crowd meter/barker at normal sizes; e.g.
  place around top-28 or as a compact pill above center, or alternate corner.
  Keep z-index below controls/modals.
- **Surge beat effect:** add a ref holding the last seen `surgeCount`. On a
  change where the new count is greater than the previous (and the show is
  still live), trigger once:
  - `arenaAudio.playArenaCrowd('cheer')` and optionally
    `arenaAudio.playArenaCue('war_horn')` (guarded)
  - `sceneRef.current?.stadium.triggerImperatorReaction?.('awe')` (guarded)
  - no duplicate trigger on mount/reload (initialize ref from current count).
  Do not react to lower counts. This is additive to existing audio/reaction
  hooks.
- Keep the engine visible through `arena-momentum` even when the stage HUD is
  hidden; update `arenaPlayability` source tests for momentum strip, surge
  overlay gating, helper imports, and the once-per-increase effect.

## 4. Docs, tests, verification

- Docs: owner guide `docs/arena-breeding-gambling.md` gets a "Crowd Surge & the
  Mob's Momentum" subsection (constants, trigger/carry-over, stack/expiry,
  UI testids/labels, surge beat); update Imperator anchor numbers/intensity
  wherever listed, gameplay guide + DOCUMENTATION summaries as needed.
  Parity registry rows + engine checks for momentum constants, surge
  multipliers/duration/threshold, `arenaShowMomentumOf`, UI hooks/testids and
  new camera anchors/box spotlight value. Keep docs tests green.
- Verification: `npm run lint`, `npm test`, `npm run build`; LA-* browser proof
  on final build (7/7 or 8/8, add one focused assertion that
  `arena-momentum` renders with numeric data and that live-book/seal paths
  still work; ideally trigger a quick fall and observe momentum increase or
  surge). Refresh `docs/screenshots/arena-realtime-show.png` and
  `arena-imperial-box.png` with the closer, brighter Imperator view and
  momentum strip visible.
- Independent read-only review after implementation: verify momentum gain/loss
  hooks cover all death paths, threshold/carry-over, multipliers excluding
  enemies/hazards/splash, legacy/save safety, closer camera convergence/no
  clipping, spotlight budget, UI testids and once-only surge cue, docs/parity.

## 5. Ownership

- `p4-engine`: `src/game/arenaShow.ts`, `src/game/arenaShow.test.ts`,
  `src/game/demoWalkthrough.test.ts` only if new deterministic timings require
  updating its assertions (prefer no demo source changes).
- `p4-visuals`: `src/components/scene3d/arenaEnvironment.ts`,
  `src/game/arenaImperator.test.ts` (and `arenaAtmosphere.test.ts` if needed).
- `p4-ui`: `src/components/CombatArena3D.tsx`, `src/game/arenaPlayability.test.ts`.
- `p4-docs`: docs + `docParityRegistry.ts` / tests / `arenaDocParity.test.ts`.
- `p4-e2e`: `tests/e2e/living-arena.e2e.mjs` (+ tier tests only if needed),
  refreshed screenshots.
- No edits to `docs/plans/**` other than this file. No new assets/dependencies.

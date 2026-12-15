# 24 · Wave 13 — Calling Privileges: Rank Boons on the Sand

> Make the Four Callings' standing ranks mechanically real. Staging a calling's
> own spectacle passes that calling id into the existing arena launch, which
> applies a rank-tier **Boon** to the player's living units before
> `startArenaShow`. Boons are calling-specific and scale at Journeyman / Master
> / Grandmaster. No new arena category, engine, or saved field is added.

## 1. Pure model (`src/game/arenaCallings.ts`)

Exports:

```ts
export const ARENA_CALLING_BOON_PER_TIER = 0.08;       // +8% per tier
export const ARENA_CALLING_PSYCH_SHIELD_PER_TIER = 8;  // +8 shield per tier
export interface ArenaCallingBoon { tier: 0 | 1 | 2 | 3; label: string; detail: string; }
export function arenaCallingBoonTier(standing: number): 0 | 1 | 2 | 3;
export function arenaCallingBoon(id: ArenaCallingId, standing: number): ArenaCallingBoon;
export function applyArenaCallingBoon(
  combat: CombatState,
  campaign: CampaignState,
  id: ArenaCallingId
): CombatState;
```

- Tier thresholds mirror the existing ranks: **0 = below 30**, **1 = 30–59**
  Journeyman, **2 = 60–84** Master, **3 = 85+** Grandmaster. Corrupt standing
  clamps 0–100.
- `arenaCallingBoon` labels/details:
  - **breeder — Bloodline Pride:** house (player-faction) living units get
    `+8% max HP` per tier (rounded bonus on original max HP) in the show. Tier 0
    detail: `Unlocks at Journeyman (30 standing): house +8% max HP.`
  - **slaver — Desperation of the Chain:** house living units get
    `+8% attack` per tier (rounded bonus). Tier 0 text mirrors the pattern.
  - **beastmaster — Pack Fury:** house living units get both `+8% max HP` and
    `+8% attack` per tier; tier 0 text mentions both.
  - **psychiatrist — Nerves of Steel:** house living units get
    `+8 starting shield` per tier (8/16/24), additive after existing shield.
  - For tier > 0, detail e.g. `House +16% max HP in this show.` or
    `House +16 starting shield in this show.` Use the actual percent/number.
- `applyArenaCallingBoon(combat, campaign, id)` reads standing through
  `arenaCallingProgressOf`; tier 0 or no units returns `combat` unchanged.
  Otherwise returns a new `CombatState` with a new `units` array:
  - only `unit.faction === 'player'` and **living** units (`hp > 0`) are
    changed; enemies, dead units and all other fields are untouched;
  - HP boons increase both `maxHp` and `hp` by the rounded bonus (capped at the
    new maxHp); attack boons add the rounded bonus; shields add 8×tier;
  - targeted stats are sanitised to finite non-negative numbers (HP/attack/
    shield >= 0) even when the rounded bonus is zero; unrelated/non-targeted
    fields are preserved exactly. Never mutate the input combat or its units.
- Add `boon: ArenaCallingBoon` to `ArenaCallingOffer` (top-level). Populate on
  both the early stage-gate return and the final return using the current
  progress standing. It is derived, never stored.
- `arenaCallingOffer`'s `spectacle` availability rules are otherwise unchanged.

## 2. Integration (`src/App.tsx`)

- Extend the internal launch callbacks with optional trailing calling args:
  - `launchSpectatorBout(category, calling?: ArenaCallingId)`
  - `launchOwnFighterBout(category, fighterId?, calling?: ArenaCallingId)`
  - Existing prop signatures in `PolityView` can stay `(...) => void | boolean`
    (extra internal optional args do not change call sites).
- Immediately after `const encounter = createCombatEncounter(...)`, if
  `calling` was provided apply `applyArenaCallingBoon(encounter, campaign,
  calling)` and pass the resulting combat to `startArenaShow` (do this in both
  launch callbacks). Normal arena buttons and other callers pass no calling and
  get unchanged stats.
- `stageArenaCalling(id)` must pass the calling into the launch path:
  - breeder → `launchSpectatorBout('monstrum_match', id)`
  - psychiatrist → `launchSpectatorBout('ludi_asyli', id)`
  - beastmaster → `launchOwnFighterBout('beast_venatio', undefined, id)`
  - slaver → `launchOwnFighterBout('slave_ludus', offer.spectacle.assetId, id)`
  - Recording standing still happens only after the launch returns true.
- The boon uses the pre-record standing (the rank at staging time), because
  `recordArenaCallingSpectacle` runs after the launch. A show that raises you to
  the next rank applies the new tier on your next spectacle.

## 3. UI (`ArenaCallingsPanel.tsx`)

- Under the spectacle detail line show the boon:
  ```tsx
  <div data-testid={`arena-calling-boon-${offer.id}`}
       data-boon-tier={offer.boon.tier}
       className="font-mono-num text-[8px] leading-snug text-[#C89B54]">
    <strong>{offer.boon.label}</strong> — {offer.boon.detail}
  </div>
  ```
  (or equivalent classes). Always visible, including tier 0 (it is then an
  unlock hint). Keep the existing Purse/Lethal badge and buttons.
- The spectacle button `title` should include the boon text as well (e.g.
  `${spectacle.detail} Purse ... DA. Lethal card. ${offer.boon.label}: ${offer.boon.detail}`).

## 4. Tests

- `arenaCallings.test.ts`: tier boundaries (0/29/30/59/60/84/85/100/corrupt),
  labels/details for every calling and tier, tier 0 details, and
  `applyArenaCallingBoon`:
  - below threshold → exact same combat reference/units;
  - each calling at standings 30/60/85 gives the expected HP/attack/shield
    deltas (e.g. 100 HP base → 108/116/124; 20 attack → 22/23/25; shield 0 →
    8/16/24; beastmaster gets both);
  - enemy and dead player units untouched; input not mutated; hp capped at
    maxHp; non-finite stats safe; other combat fields preserved.
- `arenaCallingsUi.test.ts`: boon testid/data-boon-tier/label/detail rendered;
  button title includes boon; App imports/applies `applyArenaCallingBoon` in
  both launch callbacks before `startArenaShow`; `stageArenaCalling` passes
  calling into all four launch calls with the right arguments.
- Docs/parity suites stay green.

## 5. Docs

- Add a **Rank Privileges — Boons on the Sand** section to
  `docs/arena-callings.md` with the tier table and boon definitions,
  duration=single staged show, player-living-units-only rule, pre-record
  standing, no save field, integration point.
- Cross-link in arena/gameplay guides + DOCUMENTATION; add parity rows/checks
  for constants, tier boundaries, boon text/application and App wiring.

## 6. Verification

- `npm run lint`, `npm test`, `npm run build`.
- Extend the browser proof (LA-11 or a short test) to seed slaver standing at
  least 30, assert the boon text/tier in the panel, launch the Slaver spectacle
  and verify from the autosave that the player unit's attack was boosted by
  the expected rounded bonus (or at least > unboosted fixture baseline), while
  the enemy unit is unchanged. Keep Chrome's ~32 s lifetime in mind.
- Independent read-only review of tier math, application timing/scope
  (player/living only, no enemy/dead), launch callbacks (no calling → unchanged),
  UI boon display/tooltip, docs and tests.

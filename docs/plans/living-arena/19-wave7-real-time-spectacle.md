# 19 · Wave 7 — One Show on the Sand: Real-Time Auto-Spectacle

> Binding implementation contract for the user's pivot after Wave 6. The
> amphitheatre has ONE 3D battle style: a real-time, auto-resolved show. The
> player does not command fighters in the arena. They watch themself and/or
> whoever they sent to the sand, meddle with interventions, and gamble before
> and during the show. Turn-based AP combat remains only for non-amphitheatre
> missions (siege, assassination, brawl, vetting). Richer 3D presentation and
> layered procedural sound are part of this slice.

## 0. Shared runtime types (already in `src/game/types.ts`)

Do not rename. All are optional/legacy-safe; `CombatState` remains the durable
carrier so existing saves, wagers, crowd demands, grades, season cards and
settlement keep working.

- `ArenaShowSide = 'house' | 'enemy'`
- `ArenaShowAttackStyle = 'slash' | 'thrust' | 'cleave' | 'slam' | 'claw' | 'bite' | 'bolt' | 'cast'`
- `ArenaShowFighterState` — per-unit live state (`cooldownMs`,
  `attackIntervalMs`, `moveSpeed`, `attackRange`, `attackStyle`,
  `specialElement`, `specialEvery`, `attacksMade`, `targetId`, `stunnedMs`,
  `hasteMs`, `damageMultiplier`, `weaponLabel`).
- `ArenaShowPendingStrike` — telegraphed hit (`id`, `dueAtMs`, `attackerId`,
  `targetId`, `fromX`, `fromY`, `targetX`, `targetY`, `element`, `style`,
  `isRanged`, `isHeavy`, `isSpecial`, `damage`, `label`).
- `ArenaShowHazard` — burning oil (`id`, `kind:'burning_oil'`, `x`, `y`,
  `radius`, `nextTickAtMs`, `expiresAtMs` where 0 = lasts until finish,
  `damage`).
- `ArenaShowLiveBet` — `{ id, round, side, amount, odds, settled, won?, payout? }`.
- `ArenaShowLiveMarket` — `{ round, lastFallSide?, lastFallCycle? }`.
- `ArenaShowTeamBuff` — `{ kind: 'laurels' | 'chant', expiresAtMs }`.
- `ArenaShowRuntime` — `version:1`, `elapsedMs`, `finished`, `sequence`,
  `fighters`, `pendingStrikes`, `hazards`, `liveBets`, `liveMarket`,
  `teamBuff?`, `lastFall?`, `liveWinnings`.
- `CombatState.arenaShow?: ArenaShowRuntime` — present on every amphitheatre
  card after `startArenaShow`.

The Wave 6 types and systems are kept unless explicitly changed here: Ludus
Magni, rivals, patrons, stipulations, crowd demand, grades, pre-fight wager
money, living-world effects and docs. All `gladiator_games` cards (house,
retinue spectator, ridicule, own-fighter, Champion's Court, patron, finale)
must enter the same real-time engine and use the same presentation.

## 1. `src/game/arenaShow.ts` — deterministic real-time engine

Create this module + `src/game/arenaShow.test.ts`. It may import existing pure
helpers (`resolveElementalCombo`, `COMBAT_ABILITIES`, `WAGER_LIMITS`,
`hashString32`, etc.). No React/Three/DOM, no `Math.random`, `Date`, timers or
network. Total on partial/legacy input. Export at least:

```ts
export const ARENA_SHOW_STEP_MS = 50;
export const ARENA_SHOW_LIVE_BET_STAKES = [25, 50, 100, 250] as const;
export const ARENA_SHOW_LIVE_BET_OPEN_CAP = 4;
export const ARENA_SHOW_TEAM_BUFF_MS = 12000;
export function startArenaShow(combat: CombatState, campaign: CampaignState): CombatState;
export function isArenaShowLive(combat: CombatState | null | undefined): boolean;
export interface ArenaShowAdvanceResult {
  campaign: CampaignState;
  combat: CombatState;
  events: CombatVisualEvent[];
  messages: string[];
}
export function advanceArenaShow(
  campaign: CampaignState,
  combat: CombatState,
  dtMs: number
): ArenaShowAdvanceResult;
export interface ArenaShowOdds {
  house: number;
  enemy: number;
  housePower: number;
  enemyPower: number;
}
export function liveBookOdds(combat: CombatState): ArenaShowOdds;
export function placeArenaShowLiveBet(
  campaign: CampaignState,
  combat: CombatState,
  side: ArenaShowSide,
  amount: number
): { ok: boolean; campaign: CampaignState; combat: CombatState; message: string; odds: number; payout: number };
export function refundArenaShowBets(
  campaign: CampaignState,
  combat: CombatState
): { campaign: CampaignState; combat: CombatState; refunded: number };
```

### 1.1 `startArenaShow`

- Idempotent: if `combat.arenaShow` already exists, or `combat.phase` is not
  `'player'`, or either side has no living unit, return `combat` unchanged.
- Set `spectacle: true`, `turn: 1` (pre-fight wager gate), reset
  `combosTriggered = 0`, `enemiesDefeated = 0`, `lastActionEvents = []` and
  `lastActionSeq = 0` if needed. Keep `spectator`, `spectatorBout`,
  `arenaWager`, `crowdDemand`, `arenaOpponent`, `arenaStipulation`,
  `arenaSeasonCard`, `livingWorldChallengeId`, `spectacleVerdict`,
  `spectacleMobBought` and all existing units/stats untouched.
- Place living units in deterministic side formations as **floating-point**
  grid coordinates in x∈[0.35, 4.65], y∈[0.35, 3.65]: sort each side by
  original y then x then id; `y = 0.65 + (i + 0.5) * (2.7 / n)`, house
  `x = 0.65 + (i % 2) * 0.55`, enemy `x = 4.35 - (i % 2) * 0.55`. Face each side
  toward the other. Dead units stay dead.
- Build a runtime for every living unit with the heuristics in §1.2.
- If `arenaStipulation === 'burning_sand'`, add one `burning_oil` hazard for
  every `oil_trench` tile (sorted y,x): radius `0.72`, `nextTickAtMs =
  900 + i*137`, `expiresAtMs = 0`, `damage = 5`, id
  `show_hazard_oil_${x}_${y}`. No hazards otherwise.
- `arenaShow = { version:1, elapsedMs:0, finished:false, sequence:0, fighters,
  pendingStrikes:[], hazards, liveBets:[], liveMarket:{round:0,
  lastFallSide:null,lastFallCycle:0}, teamBuff:null, lastFall:null,
  liveWinnings:0 }`. Add one start log line (capped 14 logs) and return the new
  `CombatState` without mutating the input.

### 1.2 Fighter heuristics (deterministic, human-readable)

- Beast detection: `unit.beastArchetype`, id prefix `pet_`, or name/role
  keywords lion/wolf/hound/panther/beast/venatio/fowl/cockerel. Beast:
  `attackStyle 'claw'` (bites can use `label`), range `0.95`, interval
  `950`, speed `2.1`, `specialEvery 3`, `specialElement 'physical'` (or an
  existing ability element), `weaponLabel` from `beastArchetype` (e.g.
  `Fangs & Barding`, `Claws & Barding`).
- Humanoids by `visualArchetype` / id / companion archetype:
  - `retiarius` → `thrust`, range 1.45, interval 1200, speed 1.55, weapon
    `Energy Trident`; `murmillo` → `slash`, 1.05, 1100, 1.35, `Gladius &
    Scutum`; `praetorian` → `slash`, 1.05, 1200, 1.30, `Gladius & Scutum`;
    `barbarian_warlord` → `cleave`, 1.15, 1350, 1.25, `Barbed Axe`;
    `barbarian_raider` → `slash`, 1.05, 1150, 1.5, `Barbed Axe`;
    `sovereign` / hero → `slash`, 1.05, 1050, 1.5, `Gladius & Scutum`;
    `infiltrator` → `thrust`, 1.35, 1150, 1.65, `Stiletto`;
    `examinator` → `cleave`, 1.2, 1300, 1.2, `Poleaxe`; `sentinel` /
    default → `slash`, 1.05, 1200, 1.3, `Gladius & Scutum`; `justiciar` →
    `cleave`, 1.2, 1300, 1.25, `Poleaxe`; `logician` → `cast`, range 2.15,
    interval 1450, speed 1.2, `Gilded Staff`.
  - If `visualArchetype` is absent but the unit has damaging `abilityIds`, a
    ranged/cast ability (range ≥ 2) selects `cast`/2.15/1450/1.2; otherwise
    `slash` defaults. `attackStyle` must only use the eight union values.
- `specialElement`: first non-physical element in the unit's damaging
  `abilityIds` (`COMBAT_ABILITIES`), else for known casters
  (`logician`→`volt`, `examinator`→`volt`, else `physical`).
  `specialEvery` = 4 for humanoids, 3 for beasts/casters. `attacksMade = 0`,
  `targetId = null`, `stunnedMs = 0`, `hasteMs = 0`,
  `damageMultiplier = 1`, `cooldownMs = 0`.

### 1.3 `advanceArenaShow` — fixed-step simulation

- Invalid/zero/negative `dtMs` or absent/finished runtime or terminal phase →
  unchanged, no events. Cap a single call at 2000 ms and run substeps of
  `ARENA_SHOW_STEP_MS` (50 ms; final partial step allowed). `advanceArenaShow`
  never mutates its inputs.
- Before stepping, lazily create missing `fighters[unit.id]` for any living
  unit not in the map (e.g. a beast unleashed by an intervention), and clamp
  its x/y into the field. Drop pending strikes whose attacker or target is
  missing/dead.
- **Now / timers:** `arenaShow.elapsedMs += step`. Remove hazards past
  `expiresAtMs` when non-zero. Expire `teamBuff` when `now > expiresAtMs`.
  Decrement `cooldownMs`, `stunnedMs`, `hasteMs` (never below 0).
- **Resolve due strikes** (ascending `dueAtMs`, then id):
  - Target still alive? Apply to shield then HP. Compute
    `combo = resolveElementalCombo(target.prime, strike.element)`.
    `finalDamage = round(strike.damage * (combo?.multiplier ?? 1))` (heavy
    multiplier was already included when scheduled). Absorb with target
    shield; subtract rest from HP. If `combo.comboId === 'superconduct'`,
    set runtime.stunnedMs = max(current, 1200). If `overload`, splash 8
    damage to other living enemies within 0.9 grid units of the target (same
    shield-then-HP rule; emit hit events, resolve any deaths).
  - Emit `hit` event: `unitId = target.id`, `targetUnitId = target.id`,
    `fromX/fromY` = strike origin, `toX/toY` = target's current grid coords,
    `element = strike.element`, `damage = finalDamage` (total, before shield),
    `shieldDamage = absorbed`, `label = strike.label`, `isAoE = strike.isHeavy`,
    `defeated = becameDead`, `appliedPrime` only when no combo and an
    elemental prime is applied. If combo: consume `target.prime = null`,
    increment `combat.combosTriggered`, emit `combo` event (unitId attacker,
    targetUnitId target, comboId, element, coordinates, label=combo.name,
    fromX/Y and toX/Y). Else if elemental strike: set target.prime to
    pyro→oiled, cryo→frosted, volt→charged, aether/void→corrupted.
    Physical strikes do not apply primes. Clear `target.prime` on death.
  - A living target whose HP reaches 0 emits `defeat` (unitId = target.id,
    element, toX/Y target coords). Enemy deaths increment
    `combat.enemiesDefeated`. Call **fall resolution** (§1.5) for every death
    including hazard/splash deaths. Log heavy/combo/kill entries (newest first,
    cap 14 logs).
  - **Hazard ticks:** for each live hazard where `now >= nextTickAtMs`, set
    `nextTickAtMs = now + 900` (or next multiple > now) and apply
    `hazard.damage` (shield-then-HP) to every living unit within `hazard.radius`
    (Euclidean). Emit hit events with attacker-less origin at hazard x/y,
    element `pyro`, label `Burning oil`; emit defeat/fall for deaths. A hazard
    tick that ends the show stops further simulation.
- **Fighter update (for each living unit, deterministic unit order):**
  - Pick the nearest living enemy as target (distance tie → lower HP → id)
    when the old target is null/dead. Face toward the target (x comparison).
    If stunned (>0 ms) it does not move or attack.
  - Compute speed/attack bonuses from `hasteMs > 0` (+15%) and team buffs
    (house only): `laurels` = +15% outgoing damage and +15% move speed;
    `chant` = +20% attack speed (shorter interval/cooldown) and +15% move
    speed. These stack multiplicatively.
  - If within `attackRange` of the target:
    - If cooldown ≤ 0, start an attack: `attacksMade += 1`; special is
      `attacksMade % specialEvery === 0` (or caster basic). `element = special
      ? specialElement : 'physical'`. `isHeavy = special`. Base damage =
      `attacker.attack * (special ? 1.5 : 1) * damageMultiplier * buffs`
      `* (0.92 + 0.16 * deterministicJitter)` then armour mitigation
      `Math.max(3, round(raw - target.armor * 0.8))`. The deterministic jitter
      hashes attacker id + attacksMade + cycle (local FNV is fine). Schedule
      `ArenaShowPendingStrike` at `now + (isRanged ? 360 : 220) + (special ?
      70 : 0)` with unique id from the runtime sequence, origin coords,
      target id, targetX/Y at launch. Set cooldown =
      `attackIntervalMs * (special ? 1.35 : 1)` (haste/buffs may shorten it).
      Emit `attack` event immediately: unitId attacker, targetUnitId target,
      fromX/Y, toX/Y target's current coords, element, label =
      `${attacksMade} ${weaponLabel} ${style}${special ? ' — power strike' : ''}`,
      isAoE = special. Do not emit a move event every tick.
    - Else stop and wait (may still drift slightly for separation).
  - Otherwise move toward the target: direction normalized; step =
    `moveSpeed * dtSeconds * buffs`; add a soft separation push from other
    living units within 0.7 grid units (clamped); clamp x/y to the field.
  - No two living units should settle on the exact same coordinates; tests
    assert separation after movement.
- **Finish check** after each substep: zero living enemies → phase `'victory'`;
  zero living house units → phase `'defeat'`. When terminal: set
  `arenaShow.finished = true`, clear pending strikes and team buff, refund
  any unsettled live bets to campaign (they can only exist if a show ended
  without a fall), set `combat.turn = 1 + floor(elapsedMs / 8000)` if larger,
  add a result log. Stop stepping.
- **Event envelope:** accumulate all generated events across this call. If
  any, increment `combat.lastActionSeq` once, assign that seq to all events in
  this batch, deterministic ids `show_${seq}_${i}`, `stepIndex = i`, set
  `combat.lastActionEvents = events`, and return them in `events`. Update
  `lastActionSeq`/`lastActionEvents` on the returned combat even when no
  events? If none, leave unchanged. `combat.phase`/unit/HP/log updates must
  always be returned.
- Every returned campaign/combat value stays finite. Same inputs + same dt
  produce deep-equal output. Tests: no-op/invalid inputs, start formation and
  hazards, automatic damage and kill without any player input, no-AP/controls
  dependence, elemental combo and stun, ranged vs melee styles, beast
  heuristics, separation/bounds, determinism, multi-step cap, replay/once-only
  kills, both endings, hazard deaths, team buffs, live-bet payout and
  refund, new-beast lazy runtime, legacy state without arenaShow inert.

### 1.4 Finish and settlement compatibility

- `CombatState.phase` ends `'victory'` or `'defeat'`; `buildCombatOutcome`
  (already handles `spectacle`, `crowdDemand`, arena metadata) then works
  unchanged. Do not change base purses/odds/grade formulas.
- A house card keeps `spectator` falsy (existing sovereign gladiator rewards),
  while own/ridicule cards keep `spectatorBout` + `spectator: true`. The
  existing App conclusion path handles both; no double settlement.
- `combat.turn` counts ~8-second show turns so `gradeBout`'s long-show penalty
  and `swift_doom` (`turn <= 5`) have meaningful real-time semantics.

### 1.5 Live book — "who takes the next fall?"

- `liveBookOdds(combat)` uses living units only:
  `power(side) = Σ over living fighters (hp + 3*attack + 2*armor)`; values are
  finite and clamped ≥0. `house = round2(clamp(0.75 + enemyPower /
  max(1, housePower), 1.15, 4.50))`; `enemy = round2(clamp(0.75 + housePower /
  max(1, enemyPower), 1.15, 4.50))`. (House side pays when the next fighter to
  fall is an enemy; enemy side pays when the next fall is a house fighter.)
- `placeArenaShowLiveBet` gates: live arenaShow, phase `'player'`, runtime not
  finished; side house/enemy; whole amount; 25 ≤ amount ≤ 500 (reuse
  `WAGER_LIMITS.min/max`); amount ≤ `floor(campaign.dinarii * 0.25)`; fewer
  than `ARENA_SHOW_LIVE_BET_OPEN_CAP` (4) unsettled live bets. Lock current
  odds, deduct stake once from `campaign.dinarii`, add
  `{id:'livebet_<seq>', round: liveMarket.round, side, amount, odds,
  settled:false}`; prune settled history to the newest 24; return
  `ok:true`, `payout:round(amount*odds)`, readable message. On any gate
  failure return ok:false and unchanged inputs.
- **Fall resolution**: when a fighter falls, resolve all unsettled bets for
  the current `liveMarket.round`: a bet on side `house` wins if the fallen
  unit is an enemy; side `enemy` wins if the fallen unit is a house fighter.
  Winning payout = `round(amount*odds)` added to `campaign.dinarii`; mark
  every bet settled with `won` and `payout`; add total winnings to
  `liveWinnings`; push a message (e.g. `The fall pays your live ticket: +42
  DA.` or `Your live ticket is lost.`). Then
  `liveMarket = { round: old round + 1, lastFallSide: house|enemy (the winning
  side), lastFallCycle: combat.turn }`, `lastFall = {side, victimId,
  victimName, cycle: combat.turn}`. All falls count, including the final blow
  and hazard kills. Payouts happen exactly once and even when the final fall
  ends the show.
- `refundArenaShowBets` refunds every unsettled bet's amount once, marks
  settled `won:false, payout:amount`, returns refunded total. Advance calls
  it only if the show ends with unsettled bets.

## 2. Intervention plumbing for house shows

`src/game/spectacleInterventions.ts` currently refuses anything without
`combat.spectatorBout`. Extend it so a live `combat.arenaShow` (including a
house card with no `spectatorBout`) is a valid spectacle:

- Guards in `spectacleDose`, `spectacleSabotage`,
  `spectacleInterventionAvailable`, `spectacleUnleashBeast`,
  `spectacleBuyMob` (and any shared guard) accept
  `Boolean(combat.spectatorBout || combat.arenaShow)`.
- Dose/sabotage target the first living house fighter when there is no
  `spectatorBout` (prefer the `hero` unit, then the first living player unit).
  Fighter identity for cost/addiction/remains uses the existing
  `spectatorBout.fighter` when present, otherwise a synthetic house fighter
  `{ kind: 'player', id: <unit.id>, name: <unit.name> }` (extend helper types
  safely; avoid new campaign fields).
- Dose/sabotage still change the live `CombatUnit` stats and campaign costs
  exactly as today — the real-time engine reads those unit stats live.
- `spectacleBuyMob` (`laurels`/`chant`) additionally sets
  `combat.arenaShow.teamBuff = { kind, expiresAtMs: elapsedMs +
  ARENA_SHOW_TEAM_BUFF_MS }` when `arenaShow` exists, so the live show
  visibly gains the buff for 12 s. Keep all existing cost/ledger/mob guards
  and old tests intact.
- Newly added units (unleashed beasts, etc.) are picked up by the engine's
  lazy runtime. Preserve the old once-per-bout guards.

## 3. Audio — much more sound

Own `src/game/audio.ts` (may extend; keep existing methods/public
`audioEngine` behaviour), new `src/game/arenaAudio.ts` and
`src/game/arenaAudio.test.ts` (pure cue/facade tests). Use Web Audio
procedurally, no external assets/network:

- A new `arenaAudio` facade (or exported methods) with:
  `unlock()`, `startArenaAmbience(intensity: number)`,
  `setArenaAmbience(intensity: number)`, `stopArenaAmbience()`,
  `playArenaCue(cue: ArenaSfxCue)`, `playArenaVisualEvent(event, opts?)`,
  `playArenaHorn('start' | 'victory' | 'defeat')`,
  `playArenaCrowd('cheer' | 'gasp' | 'boo' | 'murmur')`,
  `playArenaIntervention(kind)`, `playArenaBet(kind: 'stake' | 'win' | 'lose')`,
  `stopArenaAudio()`.
- At least these distinct procedural cues: sword/weapon whoosh, heavy swing,
  blade clash, shield block, flesh/armor impact, trident thrust, poleaxe
  cleave, beast claw/bite, beast roar, projectile/cast, elem combo boom,
  knockout drum, laugh/gasp/cheer crowd reactions, coin stake/win/lose,
  intervention dose/sabotage/unleash/rally, war horn, victory fanfare, defeat
  drone, brazier fire swell. Implement with oscillators, filtered noise
  buffers, envelopes and short delays — no generated files.
- Pure catalog/mapping for tests, e.g. `ARENA_SFX_CUES` and
  `cueForArenaVisualEvent(event): ArenaSfxCue[]`, so `arenaAudio.test.ts` can
  verify event kinds/labels map to sensible cues and never throw on corrupt
  events. `playArenaVisualEvent` must be safe when `AudioContext` is missing
  or muted and must never throw into React. It should respect the existing
  mute (`audioEngine.isMuted()` or equivalent) and resume the context inside
  user-gesture launch actions.
- Crowd ambience: a looping filtered-noise murmur bed whose gain/swell scales
  with the supplied 0..1 intensity; safe repeated start/stop; no leaks;
  exposed `setArenaAmbience` for the live crowd meter.
- Wire in UI (see §4.4): horn at show start, event cues per real-time visual
  event, crowd bed driven by `stadiumFervor(crowd)` while an arena show lives,
  cheer/gasp on ends and knockouts, intervention/ledger cues and live-bet
  cues. Do not spam giant volumes; overlapping FX must stay bounded.

## 4. UI / App integration

### 4.1 Every arena card becomes a real-time show

In `src/App.tsx`, import `startArenaShow` from `arenaShow`. All arena launch
paths — `launchCombatMission` when missionType is `gladiator_games`,
`launchSpectatorArena`, `launchSpectatorBout`, `launchOwnFighterBout`,
`launchWorldArenaChallenge`, and `launchArenaSeasonCard` — after building and
shaping the CombatState (stipulation → rival/champion branding → metadata)
must call `startArenaShow(ready, campaign)` and set that as `combat`, NOT
`executeNpcAlliesTurn`. Keep old NPC-ally turn execution for non-arena
missions. Every arena launch clears `boutEvents`/`spectacleLedger` and opens
theater `combat`; the old "Enter the Amphitheatrum Sands (3D AP Combat)" CTA
remains but should be renamed in the Polity arena UI to a real-time wording
(optional UI text).

### 4.2 Tick loop (App + CombatArena3D)

- App adds `handleArenaShowTick(dtMs)` using synchronous refs for latest
  campaign/combat so repeated rAF calls never read stale state. It calls
  `advanceArenaShow(campaignRef.current, combatRef.current, dtMs)`, commits
  changed campaign/combat, appends `events` to `boutEvents` (cap 60), shows
  returned messages as toasts (dedupe/limit to the latest message if many),
  and never calls the old turn functions. Keep `useState` refs synced on each
  render. Pass a stable callback prop `onArenaShowTick` to CombatArena3D.
- CombatArena3D runs a `requestAnimationFrame` accumulator only while
  `combat.arenaShow` exists, `combat.phase === 'player'`, and not paused,
  intro-covering, or hold. Accumulate real elapsed time × speed (1×/2×),
  dispatch 50 ms show steps, max 4 steps/frame. It must stop when terminal or
  unmounted. The old spectator auto-end-turn timer MUST NOT run for
  `combat.arenaShow` states (keep it only as legacy fallback for old cards).
- `spectacleIntro` (1.2 s title card; skipped for reduced motion) still delays
  the show start, as does pause/finisher hold. Pause/Resume must hold the
  real-time sim, not just old timers. The arena pre-fight wager dock stays
  open until the first fall (`arenaShow.fallCount` / `liveMarket.round === 0`)
  instead of closing on a nonexistent player turn.
- `App` should ignore turn hotkeys for all arena shows (Space etc. never end
  turns). Old non-arena tactical Space shortcuts stay as they are.

### 4.3 CombatArena3D real-time show presentation

- Add `onPlaceArenaShowLiveBet?: (side: 'house'|'enemy', amount:number)=>void`
  and `onArenaShowTick?: (dtMs:number)=>void` props (keep existing props).
- Give the root test-friendly data: `data-arena-show={combat.arenaShow ? 'live'
  : 'none'}`, `data-arena-elapsed={Math.round(combat.arenaShow?.elapsedMs ?? 0)}`.
- Treat any `combat.arenaShow` as a show even when `spectatorBout` is absent:
  use the show header (no "End Turn" button, no tactical bar), a sensible
  title/price line (`House card` / rival / purse), and result copy for house
  shows. Keep all existing testids (spectacle-pause, spectacle-speed,
  crowd-meter, barker-box, etc.) and all Wave 6 banners.
- While a house/arena show is live: hide AP/ability/move controls entirely
  (already hidden for `combat.spectacle`; also ensure no top bar with End Turn
  slips through, and gate 3D tile/actor click commands out of spectacle
  shows). The player is a spectator.
- Add **fighter rail** (`arena-fighter-rail`) with a card per living/dead unit
  (`arena-fighter-card`, data-unit-id, data-side, data-hp, data-max-hp):
  portrait/icon, name, `weaponLabel`, HP bar, status (`FALLEN`), visually
  distinct house/enemy accents. This is the "recognizable characters and
  weapons" HUD rail; place above the 3D stage or overlay compactly.
- Add **live book panel** (`arena-live-book`) visible while `arenaShow` is
  live or terminal (market hidden/disabled after finish). It shows current
  round, house/enemy odds from `liveBookOdds`, selected stake from
  `ARENA_SHOW_LIVE_BET_STAKES`, selected side, quote (stake → total return /
  profit), place button (`arena-live-book-place`, disabled + title reason
  when gated), and current live bets (`arena-live-bet` rows with
  data-side/amount/odds/settled/won/payout + readable status). Required
  testids: `arena-live-book`, `arena-live-side-house`,
  `arena-live-side-enemy`, `arena-live-amount-25|50|100|250`,
  `arena-live-book-place`, `arena-live-bet`. Suggested compact copy:
  "The Live Book — who takes the next fall?"
- Interventions (already in the view) must work for house shows. Use a
  sensible lead fighter name instead of `spectatorBout?.fighter.name` in the
  Dose label. Show the leader's name, current HP and weapon in the rail.
- **3D detail:** add hazard visuals for `arenaShow.hazards` (glowing
  burning-oil discs/rings at grid positions, pulsing subtly; dispose on
  cleanup); add player-side nameplates above actors (mirroring enemy
  nameplates) so heroes/rivals/allies are recognizable in the bowl; make the
  default arena show camera cinematic if saved prefs say tactical (keep user
  choice for spectacle presets). Add screen shake/fervor spikes on hazard
  ticks and combos through existing event logic. Keep the existing event VFX
  pipeline for attack/hit/combo/defeat/heal/shield; map real-time events into
  it. Do not break WebGL cleanup or existing render tests.
- **Sound wiring:** use `arenaAudio` from §3 — start ambience/horn on a live
  arena show, update ambience from crowd meter, play cues for new real-time
  visual events, play crowd reaction and horn on victory/defeat, playback
  cues on intervention ledger growth and live-bet placement, and stop
  ambience/cleanup on unmount. Respect reduced motion for shake (not sound).
  Guard all audio calls so headless browsers with no AudioContext never throw.
- Keep the Wave 6 short-screen scroll layout, pause authority, wager quote /
  verdict projection, and telemetry persistence. Remove or leave unused the
  old turn-based inspect-first/target-preview logic for arena shows (it may
  remain for non-arena missions).

### 4.4 PolityView / Arena copy

- Update the Arena tab's primary CTA copy from "Enter the Amphitheatrum Sands
  (3D AP Combat)" to real-time spectacle wording (e.g. "Send the House to the
  Sand — Watch the Real-Time Show"); keep `data-testid="arena-gladiator-games-btn"`.
  Update the header/description that still promises AP control; keep existing
  launch buttons/cards. A separate persistent "On the sand now" indicator is
  optional. No need to change ArenaSeasonBoard.

## 5. Tests and docs

- `arenaShow.test.ts` per §1.3/§1.5 (aim 25+ focused tests).
- `arenaAudio.test.ts` pure tests for cue mapping/catalog/facade no-op safety.
- Update source-structure tests: `arenaPlayability.test.ts` (turn-based
  inspect-first assertions may be replaced by real-time show assertions:
  no manual arena control, tick loop, live book, hazards, audio wiring),
  `arenaOpeningTelemetry.test.ts` (launch shape now startArenaShow instead of
  executeNpcAlliesTurn for arena cards; keep non-arena launcher tests),
  `arenaDocParity`/`docParityRegistry` for new real-time numbers
  (ARENA_SHOW_LIVE_BET...; 12s buff, 50ms step, etc.).
- Update E2E (`tests/e2e/living-arena.e2e.mjs`) to the new reality: LA-01
  launches a real-time show, asserts no `combat-end-turn`/AP controls,
  `arena-live-book`, `arena-fighter-rail`, clock/auto progression, wager dock;
  add a live-bet placement test (stake → ticket appears, treasury/quote
  consistent, market changes/refunds safe). Fix the LA-04/05 device-metric
  wait issue (wait for `innerWidth === 375`). LA-03 (champion banner) and
  LA-02 (dispatch) stay. Update any turn-based arena E2E tests in
  `tier1-features.e2e.mjs` etc. that directly assert End Turn/AP in
  `gladiator_games` to the new watch-only behavior, or clearly report
  remaining obsolete tests so the verifier can handle them. Do not weaken
  non-arena combat coverage.
- Update player docs: `docs/arena-breeding-gambling.md` is the owner: remove
  all "3D AP arena" claims for the Amphitheatrum, describe the single
  real-time show style, watch-only auto-battle, the live book, interventions,
  richer presentation/audio, how house/own-fighter cards still use existing
  rewards, and that AP tactical combat now lives only outside the arena.
  Update `DOCUMENTATION.md`, `docs/gameplay-complete-guide.md`,
  `docs/feature-overview-good-and-evil.md`, `README.md` if it mentions 3D AP
  arena, and `docs/living-world-dispatches.md` where challenges are described.
  Add parity pins for new numbers. Keep docs tests green.
- Final gates: `npm run lint`, `npm test`, `npm run build`, LA-* browser tests
  plus key arena visual regression(s), and an independent read-only review.

## 6. Out of scope / preserve

- Do not turn non-arena missions into real-time. Do not add new 3D asset files
  or network/external audio samples. Do not change pre-fight wager odds,
  spectacle grade bands or base purse formulas. Do not add new dispatch kinds
  or LLM/server changes. Do not regress Wave 6 save/living-world settlement.

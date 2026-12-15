# 18 · Wave 6 — Ludus Magni: The Patron Season

> Implementation contract for the approved Wave 6 pass. The arena already has
> single-bout spectacle (crowd, demands, wagers, grades, Champion's Court). This
> wave adds meaning *between* bouts: a recurring arena season of named rivals,
> named patrons, stipulations and world consequences — plus targeted fixes to
> the way the show plays on small screens, with keyboard/touch, and across a
> mid-bout reload.

## 0. Shared types (already in `src/game/types.ts`)

Do not rename these public types. New fields are optional on persisted state.

- `ArenaStipulationId = 'burning_sand' | 'beast_gate' | 'no_quarter'`
- `ArenaRivalStyleId = 'murmillo' | 'retiarius' | 'praetorian' | 'barbarian_warlord'`
- `RivalChampion` — career fields (`bouts`, `wins`, `bestSpectacle`, `titles`) plus
  season fields (`seasonBouts`, `seasonWins`, `seasonLaurels`, `showcaseCycle`,
  `lastShowcaseLine`) and identity (`id`, `agentId`, `name`, `epithet`, `nationId`,
  `nationName`, `styleId`).
- `ArenaPatronRequest` — named patron (`patronKind`, `patronId`, `patronName`,
  `patronLabel`), the rival headlining the card (`rivalId`), `stipulationId`,
  condition (`victory | spectacle | crowd_demand`, `minSpectacle`), `payDinarii`,
  `favor`, `status` (`open | staged | met | failed | lapsed`), `outcomeNote`.
  `cycle` is the posting cycle and `expiresCycle = cycle`.
- `ArenaSeasonFinale` — `rivalId`, `stipulationId`, `offeredCycle`, `expiresCycle`.
- `ArenaSeasonCard` — copied to `CombatState`/`CombatOutcome`:
  `{ seasonIndex, kind: 'patron' | 'finale', patronRequestId?, rivalId? }`.
- `ArenaOpponent` — copied to `CombatState`/`CombatOutcome` and used by the HUD:
  `{ rivalId, name, epithet, styleId, nationId, nationName, finale }`.
- `ArenaSeasonState` — `version: 1`, `seasonIndex`, `phase` (`programme | finale | closed`),
  `startCycle`, `lastStepCycle`, `laurels`, `playerSeasonWins`, `rivals`,
  `patronRequests`, `finale`, `lastResult`, `lastSeason`, `honours`.
- `ArenaSeasonRecap`, `ArenaSeasonResult`, `ArenaSeasonHonour`.
- `CombatState` additions: `arenaOpponent?`, `arenaStipulation?`, `arenaSeasonCard?`,
  `boutEvents?`, `spectacleLedger?`.
- `CombatOutcome` additions: `arenaOpponent?`, `arenaStipulation?`, `arenaSeasonCard?`.
- `ArenaBoutRecord` additions: `opponentRivalId?`, `opponentName?`, `stipulationId?`.
- `CampaignState.arenaSeason?: ArenaSeasonState`.

`src/game/saveSystem.ts` currently contains a Wave 6 placeholder normalizer for
`arenaSeason`; the integrator must replace it with `normalizeArenaSeason` from
`arenaSeason.ts`.

## 1. Pure engines and public API

All four modules live in `src/game/`, are deterministic (no `Math.random`, clock
or network), total on partial/corrupt inputs, and have colocated tests
`src/game/<module>.test.ts` picked up by `npm test`. Import shared hashing helpers
from `livingWorld/model.ts` (`hashString32`, `roll01`) or use local hashing —
input → identical output is the requirement.

### 1.1 `arenaStipulations.ts`

```ts
export interface ArenaStipulationInfo {
  id: ArenaStipulationId;
  label: string;
  effectLine: string;
  stipendDinarii: number;
}
export const ARENA_STIPULATIONS: readonly ArenaStipulationInfo[];
export function arenaStipulationById(id: ArenaStipulationId | null | undefined): ArenaStipulationInfo | null;
export function applyArenaStipulation(combat: CombatState, id: ArenaStipulationId): CombatState;
export function arenaStipulationStipend(id: ArenaStipulationId | null | undefined, victory: boolean): number;
```

| id | label | effectLine | stipend |
| :--- | :--- | :--- | ---: |
| `burning_sand` | The Burning Sand | Three dry lanes become oil trenches. | 25 |
| `beast_gate` | The Beast Gate | A wild arena wolf joins the other side. | 35 |
| `no_quarter` | No Quarter | Every enemy enters the sand with +2 attack. | 30 |

- `applyArenaStipulation` is idempotent. If `combat.arenaStipulation` is already
  set (same or different), return `combat` unchanged; otherwise apply once and
  set `arenaStipulation = id`.
- **Burning Sand**: scan tiles by `y` ascending then `x` ascending; convert the
  first three `stone` tiles with `x >= 2` not occupied by any unit into
  `oil_trench`. If fewer exist, convert what exists. Set the marker even if 0
  converted.
- **Beast Gate**: append exactly one enemy `CombatUnit` with id
  `arena_stipulation_wolf`, name `Stipulated Arena Wolf`, `faction: 'enemy'`,
  `roleTag: 'Stipulation Beast'`, `archetype: 'enforcer'`,
  `beastArchetype: 'dire_wolf'`, 52 HP, 15 attack, 2 armor, 2 AP, move range 3,
  `abilityIds: []`, facing left. Choose a free tile by scanning `y` ascending then
  `x` ascending, skipping occupied tiles and tiles within Manhattan distance 1 of
  any living player unit. If no legal tile exists, do not add a unit but still
  set the marker. Do not duplicate a wolf if that id already exists.
- **No Quarter**: add +2 attack to every living enemy (no other stat changes).
- A non-`gladiator_games` combat may still be passed; the function only shapes
  tiles/units and sets the marker. Legacy combats without the marker are inert.
- `arenaStipulationStipend(id, victory)` returns the catalog stipend on a win,
  otherwise 0; unknown ids return 0.

### 1.2 `arenaRivals.ts`

```ts
export const RIVAL_COUNT = 4;
export function buildRivalRoster(campaign: CampaignState): RivalChampion[];
export function opponentFromRival(rival: RivalChampion, finale: boolean): ArenaOpponent;
export function brandGladiatorRival(combat: CombatState, rival: RivalChampion, finale?: boolean): CombatState;
export function simulateRivalShowcase(rival: RivalChampion, campaign: CampaignState, cycle: number): RivalChampion;
export function rivalShowcaseLaurels(win: boolean, spectacle: number): number;
export const FINALE_RIVAL_BOOST: { hpMultiplier: number; attack: number };
```

- **Roster**: exactly 4 distinct rival entries. Prefer up to four named
  `autonomousAgents` sorted by `combatXp` desc, `combatLevel` desc, `id` asc;
  fill any shortfall from deterministic generated names/epithets. Stable rival
  ids: linked citizens use a stable id derived from the agent id; generated
  rivals use a slot id (`rival_house_1`…). Assign the four style rigs
  round-robin (`murmillo`, `retiarius`, `praetorian`, `barbarian_warlord`) and
  nations round-robin from `campaign.nations` (null/`The Free Sands` if none).
  New rivals start at zero. Unknown/finite-number sanitizing is handled by the
  season normalizer.
- **Branding**: `brandGladiatorRival` selects the strongest living enemy using
  the same score as `challengerChampionOf` (`hp + 2×attack + armor`). If there
  is no living enemy, or `combat.arenaOpponent?.rivalId === rival.id`, return
  the combat unchanged. Otherwise brand that unit once:
  apply `CHAMPION_BOOST` from `championCourt.ts` (+20% max HP rounded up, +2
  attack, +1 armor), set `name = rival.name`, `roleTag` append
  `Rival Champion`, and `visualArchetype = rival.styleId` when the rival is
  humanoid. For a finale also apply `FINALE_RIVAL_BOOST` once: +10% max HP
  (rounded up) and +1 attack. Set `combat.arenaOpponent = opponentFromRival(rival, finale)`.
  Preserve the unit id. It must not stack when an already-branded card is
  re-entered; App always brands a fresh encounter.
  `FINALE_RIVAL_BOOST = { hpMultiplier: 1.1, attack: 1 }`.
- **Showcase**: `simulateRivalShowcase` is guarded by `rival.showcaseCycle`:
  if it is already `>= cycle`, return the rival unchanged. Otherwise simulate
  one deterministic showcase (hash of rival id, season fields, cycle), update
  career and season W/L/bouts, bestSpectacle, seasonLaurels and
  `showcaseCycle = cycle`, `lastShowcaseLine` (a short in-world line naming the
  rival and result). Rival showcase laurels: win = `3 + (spectacle >= 80 ? 1 : 0)`;
  loss = `spectacle >= 60 ? 1 : 0`. Use a deterministic spectacle 0–100 and
  opponent label.
- Rivals keep career fields across seasons; the season engine resets only the
  season counters when opening a new season.

### 1.3 `arenaPatronage.ts`

```ts
export const PATRON_REQUEST_LIMIT = 4;
export const PATRON_SUCCESS_FAVOR = 4;
export const PATRON_FAILURE_FAVOR = 2;
export const PATRON_PAY_RANGE = { min: 40, max: 90 };
export function generatePatronRequests(
  campaign: CampaignState,
  seasonIndex: number,
  cycle: number,
  rivals: readonly RivalChampion[]
): ArenaPatronRequest[];
export function evaluatePatronRequest(
  request: ArenaPatronRequest,
  outcome: Pick<CombatOutcome, 'victory' | 'spectacle' | 'crowdDemandMet'>
): boolean;
export function patronRequestEffect(
  request: ArenaPatronRequest,
  met: boolean
): WorldEffectDelta;
export function lapsePatronRequestEffect(request: ArenaPatronRequest): WorldEffectDelta;
export function patronRequestConditionLine(request: ArenaPatronRequest): string;
```

- Generate up to two requests per programme cycle: **one agent patron** chosen
  deterministically from `campaign.autonomousAgents` (if any) and **one nation
  patron** chosen deterministically from `campaign.nations` (if any). Keep the
  two distinct; avoid repeating the same patron from the immediately previous
  agent/nation request when another candidate exists.
- Each request is headlined by one rival from `rivals` (requires a non-empty
  roster; rotate so the two requests use distinct rivals and all four rivals
  appear over a season). Use deterministic seeds from seasonIndex, cycle,
  patron kind and the patron/rival ids.
- Each request draws a `stipulationId` from the three, a condition from
  `['victory', 'spectacle', 'crowd_demand']`, and:
  - `minSpectacle`: for `spectacle`, one of 60/65/70 deterministically; otherwise 0.
  - `payDinarii`: integer in 40–90 inclusive.
  - `favor`: `PATRON_SUCCESS_FAVOR`.
  - `cycle`, `expiresCycle = cycle`, `status: 'open'`, `outcomeNote: ''`.
  - `id = arena_patron_s${seasonIndex}_c${cycle}_${patronKind}` (unique; if an
    identical id already exists, add a numeric suffix or return no duplicate).
- Condition evaluation (all require a victory):
  - `victory`: `outcome.victory`
  - `spectacle`: `outcome.victory && outcome.spectacle >= request.minSpectacle`
  - `crowd_demand`: `outcome.victory && outcome.crowdDemandMet === true`
- `patronRequestEffect(request, true)` → `player.dinarii += payDinarii` and the
  favor applied to the patron: agent `agent.loyalty += favor`; nation
  `relation { aId: 'imperium', bId: patronId, delta: favor }`.
  On `false` → no coin, the same favor target loses `PATRON_FAILURE_FAVOR` (2).
  Use the constants `WORLD_PLAYER_ACTOR_ID` and existing `WorldEffectDelta` fields.
- `lapsePatronRequestEffect` is the no-pay failure effect (−2 favor).
- `patronRequestConditionLine` returns readable copy, e.g.
  `Win under The Burning Sand with spectacle 65+` or
  `Win under The Beast Gate and satisfy the mob's demand`.

### 1.4 `arenaSeason.ts`

```ts
export const ARENA_SEASON_PROGRAMME_CYCLES = 3;
export const ARENA_SEASON_RIVAL_COUNT = 4;
export const ARENA_SEASON_CHAMPION_PURSE = 150;
export const ARENA_SEASON_RUNNER_UP_PURSE = 60;
export const ARENA_SEASON_CHAMPION_FERVOR = 10;
export const ARENA_SEASON_RUNNER_UP_FERVOR = 2;
export const ARENA_SEASON_FORFEIT_FERVOR = -5;
export const ARENA_SEASON_HONOUR_CAP = 6;

export function normalizeArenaSeason(value: unknown): ArenaSeasonState | undefined;
export function openArenaSeason(campaign: CampaignState): {
  ok: boolean; campaign: CampaignState; message: string;
};
export function stepArenaSeason(campaign: CampaignState): CampaignState;
export interface ArenaSeasonLaunch {
  seasonIndex: number;
  kind: 'patron' | 'finale';
  requestId?: string;
  rivalId: string;
  stipulationId: ArenaStipulationId;
  opponent: ArenaOpponent;
  card: ArenaSeasonCard;
}
export function stageArenaSeasonCard(
  campaign: CampaignState,
  target: { kind: 'patron'; requestId: string } | { kind: 'finale' }
): { ok: boolean; campaign: CampaignState; launch?: ArenaSeasonLaunch; message: string };
export function recordArenaSeasonBout(campaign: CampaignState, outcome: CombatOutcome): CampaignState;
export function arenaSeasonStandings(state: ArenaSeasonState): Array<{
  rank: number; id: string; name: string; laurels: number; wins: number; isPlayer: boolean;
}>;
export interface ArenaSeasonNextAction {
  kind: 'open' | 'stage_patron' | 'enter_finale' | 'wait' | 'closed';
  label: string;
  detail: string;
  requestId?: string;
}
export function arenaSeasonNextAction(campaign: CampaignState): ArenaSeasonNextAction;
export function arenaSeasonFinaleRival(campaign: CampaignState): RivalChampion | null;
```

**Lifecycle / timeline** (all cycle comparisons are finite integer cycles):

- `openArenaSeason` is allowed at `deriveProgressionStage(campaign) >= 'magistrate'`
  and only when no active state exists (no `arenaSeason` or a closed one that
  the step will recycle). `ok:false` below stage and when a live season exists.
  Use `seasonIndex = (previousSeason?.seasonIndex ?? 0) + 1`; `startCycle = cycle`;
  `phase = 'programme'`; `lastStepCycle = cycle`; player laurels/wins = 0.
  Build rivals on the first ever open; on every later open retain the roster
  and career fields but reset `seasonBouts`, `seasonWins`, `seasonLaurels`,
  `showcaseCycle = 0`, `lastShowcaseLine` and carry titles forward (cap 8 titles
  per rival). Run one showcase round for `cycle` for all four rivals and create
  the two patron requests for `cycle`.
- `stepArenaSeason` runs once per `advanceGlobalCycle` (next to
  `stepArenaDemand`). Below `magistrate` it returns the campaign unchanged. With
  no state it opens season 1 at the current cycle. Guard any repeat call for
  the same cycle with `lastStepCycle >= cycle`. In programme:
  - On the next two cycles after `startCycle` (C+1, C+2): lapse any `open` or
    `staged` requests whose `expiresCycle < cycle` with
    `lapsePatronRequestEffect` (no pay, −2 favor, `status='lapsed'`, note), apply
    it exactly once; simulate the new cycle showcase for every rival; generate
    fresh requests for the new cycle.
  - At `cycle >= startCycle + 3`: lapse remaining open/staged requests, do not
    run another showcase. Rank the player against the four rivals by
    `seasonLaurels` desc, then `seasonWins` desc, then the player before rivals,
    then roster order. Top two qualify. If qualified → `phase='finale'`,
    `finale = { rivalId: highest-ranked rival, stipulationId: deterministic one
    of three, offeredCycle: cycle, expiresCycle: cycle }`, and a recap
    (`lastResult`) explaining the Grand Munus. If not qualified → close as a
    non-qualifier immediately (no purse/fervor; record `lastSeason` with
    `qualified:false`, crown the top rival's season title, `phase='closed'`).
    Set `lastStepCycle = cycle` in either case.
  - In `finale`: while `cycle <= expiresCycle`, do nothing if already stepped
    this cycle; at `cycle > expiresCycle` the offered card is forfeited. Close
    as a forfeit: `forfeited:true`, no title/purse, arena crowdFervor −5 via
    `applyWorldEffects`, top rival gets the season title, phase `closed`, then
    open the next season immediately in the same step and mark its
    `lastStepCycle = cycle` (its showcase round 1 and requests are created for
    the new cycle). A finale bout settled in `recordArenaSeasonBout` closes the
    season immediately; the next step opens the next season.
  - In `closed`: the next step opens the next season at the current cycle.
- **Walkover guard**: if `stepArenaSeason` is called twice with the same cycle,
  return identical state (no double showcases, requests, lapses, or payouts).
- **`stageArenaSeasonCard`**: only at `magistrate`+, with an active season.
  - Patron target: request exists in this season, `status==='open'`, season
    `phase==='programme'`, cycle <= expiresCycle. Flip request to `staged`,
    resolve its rival (must exist) and return launch `{kind:'patron',
    requestId, rivalId, stipulationId, opponent: opponentFromRival(rival,false),
    card:{seasonIndex,kind:'patron',patronRequestId,rivalId}}`. On any failure
    return `ok:false` and the unchanged campaign with a readable reason.
  - Finale target: `phase==='finale'`, finale exists, `cycle <= expiresCycle`,
    rival exists. Return the same shape with `kind:'finale'`, no requestId,
    opponent `opponentFromRival(rival,true)` and card
    `{seasonIndex,kind:'finale',rivalId}`. (No extra season-level 'staged'
    marker is required; combat holds the card, and a repeat after settlement
    sees phase `closed`.)
- **`recordArenaSeasonBout(campaign, outcome)`** runs after the existing arena
  post-processing, once per settled arena card, for `missionType==='gladiator_games'`
  and **not** `spectator`/`spectatorBout`/`cinematic` cards:
  - If no state or below magistrate, return the campaign unchanged.
  - Update a rival's career/season W-L if `outcome.arenaOpponent.rivalId`
    identifies a rival: bouts+1, wins+1 when the rival won (player lost),
    seasonBouts+1, seasonWins+1 on rival win, bestSpectacle = max. Do not add
    laurels to rivals for player-card appearances.
  - A victory under a stipulation pays its stipend once via
    `applyWorldEffects` (`player.dinarii += stipend`). Record the stipend in the
    recap detail. No stipend on defeat.
  - **Programme player laurels** (sovereign `gladiator_games` cards while
    `phase==='programme'`): win **3**; a Good-or-better grade **+1** (grade id
    `good|magnificent|legendary`; fall back to numeric spectacle ≥ 60 when no
    grade object); met crowd demand **+1**; patron request met **+1**; a
    Magnificent-or-better defeat **+1** (spectacle ≥ 80 or grade
    `magnificent|legendary`). `playerSeasonWins` increments on a win.
  - A staged patron request (`outcome.arenaSeasonCard?.kind==='patron'`) is
    settled by `evaluatePatronRequest`: update `status` to `met` or `failed`,
    write an `outcomeNote`, apply `patronRequestEffect` (pay + favor on met;
    no pay, −2 favor on failed) and add the +1 patron laurel only when met.
    If its status is already met/failed/lapsed, do not pay or update again.
  - A finale card (`kind==='finale'`) while `phase==='finale'` settles the
    season once:
    - win: champion title `Ludus Magnus, Season {n}`; purse **150 DA**; arena
      fervor **+10**; rival's home nation pair standing **+3**; rival's linked
      citizen loyalty **−2**.
    - loss: runner-up honour `Runner-up, Ludus Magnus Season {n}`; purse **60 DA**;
      arena fervor **+2**; rival's home nation pair standing **−3**; rival's
      linked citizen loyalty **+2**.
    - Apply every campaign/ledger change through `applyWorldEffects` with
      `DEFAULT_LIVING_WORLD_DEPS` (seed relations/bonds first when empty via
      `seedNationRelations`/`seedCharacterBonds` so the first season write does
      not suppress normal world seeding). Cap honours at 6 (newest first),
      crown the rival's season title when the player is not champion, clear
      `finale`, set `phase='closed'`, set `lastSeason` and a `lastResult`
      recap. A second call must not pay or add honours again.
  - Regular non-season `gladiator_games` wins during a programme still earn
    player laurels; they are the free-card path. Cards after `phase==='closed'`
    earn no laurels until the next season opens.
  - All pay/laurel/status changes are finite-safe; never NaN. Arrays capped:
    rivals 4, active requests ≤4 (keep at most 8 requests incl. resolved in a
    season), honours 6, titles 8 per rival.

### 1.5 `normalizeArenaSeason`

Total, never throws, never applies effects, idempotent. Invalid/missing input →
`undefined`. A valid object is repaired:

- `version: 1`, finite integer `seasonIndex ≥ 1`, `startCycle`/`lastStepCycle ≥ 0`,
  `phase` in the three literals else `programme`.
- `laurels`, `playerSeasonWins` finite non-negative integers.
- `rivals`: array, max 4, unique ids, only valid style ids, all fields finite,
  strings coerced safely, arrays capped; unusable entries dropped. If fewer than
  4 valid rivals and the season is otherwise active, engine selectors still work
  (do not synthesize here).
- `patronRequests`: array, max 8, unique ids, valid kind/condition/status/
  stipulation, require non-empty patron/rival ids and finite cycle/expiry/
  minSpectacle/pay/favor (clamp pay 40–90, favor 1–10, minSpectacle 0–100,
  finite non-negative). Drop unusable entries. Requests that reference no
  current rival are allowed only if they are resolved/lapsed; drop dangling
  live requests.
- `finale`: valid object or null; bad rival/stipulation → null; clamp cycles.
- `lastResult`/`lastSeason`: valid optional objects with finite/string fields
  (repair strings/numbers) or null.
- `honours`: array capped 6 newest-first, valid seasonIndex/title/cycle/champion.
- Unknown extra fields stripped.

## 2. Integration points

### 2.1 `combatEngine.ts`

- `createCombatEncounter` needs nothing mandatory for season cards; App applies
  the stipulation and branding immediately after creation, before the opening
  ally turn. `buildCombatOutcome` must copy `arenaOpponent`, `arenaStipulation`
  and `arenaSeasonCard` from `CombatState` onto `CombatOutcome` when present.
- No change to existing base purse, combo, crowd demand, circuit, loot or
  material formulas. Stipends are paid by `recordArenaSeasonBout`.

### 2.2 `strategyEngine.ts`

- At the end of `applyArenaOutcomePost` (after the `lastBouts` row is computed
  and before returning), call
  `recordArenaSeasonBout(result, { ...outcome, arenaOpponent: ..., arenaStipulation: ..., arenaSeasonCard: ... })`
  / or pass through the outcome already carrying those fields. Extend the
  `ArenaBoutRecord` row with `opponentRivalId`, `opponentName`,
  `stipulationId` from `outcome`. The recorder must see the campaign after
  circuit/demand/ledger updates so payouts compose; it returns the final
  campaign.
- In `advanceGlobalCycle`, call `stepArenaSeason` once. Recommended placement:
  directly after `stepArenaDemand(...)` inside the composed expression so a new
  showcase/request sees the new cycle and the Chancery tail audits the result.
  Do not call it before `stepLivingWorld` in a way that suppresses living-world
  seeding; the season engine seeds ledgers before its own writes.
- `normalizeBoutRecord` in `arenaCircuitEngine.ts` must preserve the three new
  optional bout fields (only if valid strings/stipulation id; otherwise omit).

### 2.3 `saveSystem.ts`

- Import `normalizeArenaSeason` and replace the placeholder:
  `arenaSeason: (value) => normalizeArenaSeason(value)`.
- `CombatState` is deep-cloned without field normalization; every new field is
  optional and guarded at read sites. Add round-trip tests through the real
  save/load functions (localStorage archive encode/decode) proving season state
  and combat season fields survive, and legacy saves without them still load.

## 3. UI contract

### 3.1 `ArenaSeasonBoard.tsx` (single new component; mount at top of Arena tab)

Props should stay small: `campaign`, `onOpenArenaSeason: () => void`,
`onStagePatron: (requestId: string) => void`, `onEnterFinale: () => void`.
Use pure selectors/engine reads only; never mutate campaign during render.

Required `data-testid` hooks and behavior:

- `arena-season-board` always mounted in the Arena tab (magistrate+). When
  `campaign.arenaSeason` is absent show the **Proclaim the Ludus Magni**
  button (`arena-open-season`) with a one-line promise.
- `arena-season-header` shows season number, phase/round (`Round N of 3`),
  player laurels/rank and the next-step sentence.
- `arena-rival-row-<rival.id>` for each rival: name, epithet, nation, style,
  W–L, season laurels, last showcase line; highlight the finale opponent.
  Include `data-laurels`, `data-wins`.
- `arena-patron-card` for each current request (at least open/staged, show last
  two resolved/lapsed): patron name/kind-label, condition line, rival name,
  stipulation label, stipend, pay, favor, expiry. Button
  `arena-patron-stage` with `data-request-id`, disabled with a `title` reason
  when not stageable; text `Stage the patron's card`. On click calls
  `onStagePatron(request.id)`.
- `arena-finale-btn` only while a finale is offered: names the rival,
  stipulation and purse/risk; calls `onEnterFinale`. When finale is active and
  not yet offered, show `arena-finale-reason` with the qualification sentence.
  If not qualified, no finale button, show the reason.
- `arena-laurels` live value; `arena-season-recap` from `lastResult`;
  `arena-season-honours` for honours; `arena-pending-finale` while closed with a
  "next season opens next cycle" note.
- Accessible real buttons, focus-visible styling, no horizontal overflow at
  390px; keep the board compact (collapsible detail allowed) so existing launch
  buttons remain reachable.

### 3.2 `PolityView.tsx`

- Add props `onOpenArenaSeason`, `onStageArenaPatron(requestId)`,
  `onEnterArenaFinale` (or one combined callback set matching App).
- Mount `<ArenaSeasonBoard …/>` at the top of the Arena tab's left column
  (before/above the existing art or after the intro, but above existing
  launch buttons). Keep all existing launch buttons/testids (`arena-gladiator-games-btn`,
  `arena-spectator-btn`, `arena-bout-*`, `arena-own-bout-*`) unchanged.
- Do not create an alternate Arena tab; reuse the current sub-tab.

### 3.3 `App.tsx`

- New handler `handleOpenArenaSeason`: call `openArenaSeason(campaign)`; on ok
  setCampaign(res.campaign) + toast; no combat.
- New handler `handleStageArenaPatron(requestId)`: call
  `stageArenaSeasonCard(campaign,{kind:'patron',requestId})`; on ok
  setCampaign(res.campaign), then launch a real `gladiator_games` encounter:
  `createCombatEncounter(nation, 'gladiator_games', res.campaign, {})` using the
  rival's linked nation when available else a resolved nation; apply
  `applyArenaStipulation(encounter, launch.stipulationId)`, then
  `brandGladiatorRival(pre, rival, false)`, then
  `set { ...pre, arenaSeasonCard: launch.card, arenaOpponent: launch.opponent }`.
  Clear `boutEvents`/`spectacleLedger`, run the opening ally turn on that
  fully-shaped state, set combat card fields on the result (in case the ally
  turn returns a new object), set theater combat. Check `canLaunchCombatMission`
  unless demoActive; if gated, do not flip the request to staged.
- `handleEnterArenaFinale`: same pattern with
  `stageArenaSeasonCard(campaign,{kind:'finale'})` and `finale=true` branding.
- Look up rival from the launch (`launch.rivalId`) in the engine state; expose a
  helper like `arenaRivalById(campaign, id)` from `arenaSeason.ts` or use
  `launch.opponent` directly and brand by finding the rival in the state.
  The App must brand/apply exactly once before the opening ally turn.
- Keep existing challenge/regular/spectator launch paths intact.

### 3.4 `CombatArena3D.tsx`

- Show an **arena-stipulation-banner** containing `arenaStipulationById(combat.arenaStipulation)`
  label/effect/stipend while the card has a stipulation.
- Show an **arena-rival-banner** naming `combat.arenaOpponent.name`, epithet,
  nation and `Grand Munus` when `finale`, with `data-rival-id`, `data-finale`.
  It should be visible in both normal and spectacle cards; avoid covering the
  3D stage (banner above the viewport or compact HUD).
- Barker can mention the rival/stipulation once when `arenaOpponent`/
  `arenaStipulation` are present (optional; no new engine dependency needed if
  done in UI).

## 4. Playability fixes (same pass)

All changes local to `CombatArena3D.tsx` / `App.tsx`; keep e2e testids stable.

1. **Short-screen spectacle layout.** The fixed spectacle root must scroll
   vertically on short/narrow screens (`overflow-y-auto`, dynamic viewport
   aware, safe-area padding) rather than clipping the arena/intervention/verdict
   and conclude CTA. The 3D stage keeps a usable minimum height; the main
   content must not force overflow hidden. Verify the conclude CTA can be
   scrolled into view at 375×667 and 844×390.
2. **Authoritative pause.** Do not restore `paused: true` from localStorage for
   a new bout (persist only speed/camera), and never let the global Space
   handler end a turn in a `combat.spectacle` card or while focus is on an
   interactive control (`button`, `a`, `input`, `textarea`, `select`,
   `[contenteditable]`). Pause/resume must reliably hold the auto-play timer and
   skip the pause button's own Space activation.
3. **Wager clarity + verdict.** In the wager dock show total return and profit
   explicitly (`stake → payout total return (profit)`), keep the placed ticket
   visible, and in the verdict/result surface show the pre-fight wager's
   outcome (WON/LOST, stake, payout, net) using a pure helper if one is added
   (do not change odds/payout math). The wager must not disappear from the
   ceremony just because settlement happens on conclude.
4. **Touch/keyboard target inspection.** Preserve desktop mouse hover+click
   immediate attacks. On coarse pointers (or keyboard focus), first selecting
   an enemy should pin the existing attack preview (damage/combo/high ground/
   flank/estimated HP) without executing; a second activation/Strike commits.
   Show a preview even with one enemy. Do not break the existing enemy click
   behavior used by headless mouse e2e; gate inspect-first on pointer coarse or
   an explicit focus/selection path.
5. **Mid-bout telemetry persistence.** Store the same capped `boutEvents` and
   `spectacleLedger` arrays on `CombatState` whenever they update so autosave /
   F5 includes them; hydrate both from the loaded combat in
   `applyLoadedPayload` (fall back to `[]` for legacy payloads), so the crowd
   story, barker feed, finale/grade and wager projection survive a reload.
   Keep arrays capped (App already caps; verify) and avoid render/setState
   loops. A reloaded bout must grade the same as before.

## 5. Tests and verification (must be green)

- New unit suites: `arenaStipulations.test.ts`, `arenaRivals.test.ts`,
  `arenaPatronage.test.ts`, `arenaSeason.test.ts`; at minimum cover every
  exported function, determinism, idempotence, normalization of garbage,
  legacy-missing season, full programme→qualification→finale→next-season
  lifecycle, not-qualified and forfeit paths, once-only payouts/world effects,
  patron met/failed/lapsed, stipends, rival branding/stat deltas, save
  round-trip through real save APIs, and a combined
  `createCombatEncounter → applyArenaStipulation → brandGladiatorRival →
  buildCombatOutcome → applyCombatOutcome` integration.
- Update source-structure/parity tests if needed:
  `arenaOpeningTelemetry.test.ts`, `docParityRegistry.test.ts`,
  `arenaDocParity.test.ts`, `saveSystem.test.ts`, `livingWorldSave.test.ts`.
- E2E (`tests/e2e/living-arena.e2e.mjs`, register LA-04+ only if needed):
  after build, using terminal-victory save injection or real interactions,
  prove the board renders, staging launches a real stipulated/rival card with
  banners, and a finale/verdict flow updates the board. Keep LA-01..03 green.
- Commands: `npm run lint`, `npm test`, `npm run build`; browser proof
  `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --swiftshader --filter="LA-"`.

## 6. Docs (owner docs must match shipped behavior)

- `docs/arena-breeding-gambling.md`: add "Ludus Magni — the Patron Season"
  section after Champion's Court with lifecycle, rival roster/showcase, laurel
  table, patron conditions/pay/favor/lapse, stipulations + stipends, finale
  rewards/world effects.
- `docs/living-world-dispatches.md`: short "the arena writes back" note linking
  the arena owner guide.
- `docs/gameplay-complete-guide.md`, `docs/feature-overview-good-and-evil.md`:
  compact entries.
- `DOCUMENTATION.md`: arena row/contract paragraph + new test suite names.
- `src/game/docParityRegistry.ts` (+ test): pin any numbers duplicated in docs
  (3 programme cycles, 4 rivals, top two, stipends, laurel table, pay range,
  finale purses, success/failure favor).
- Do not edit `docs/plans/**` for docs parity; it is not player-facing.

## 7. Off-limits / preserve

- No new dispatch kinds, no changes to `WORLD_LIMITS` or `applyWorldEffects`
  contract, no LLM/server changes, no new 3D assets. Existing wager odds,
  spectacle grade bands, purse formulas, Champion's Court stakes, and world
  dispatch caps stay unchanged.
- Do not remove or rename existing arena testids/launch paths.

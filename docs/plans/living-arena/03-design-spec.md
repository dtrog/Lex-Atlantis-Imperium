# 03 · Design Spec — Living Arena Sprint (Barker's Box + Living World)

> **Status:** BUILD-READY. Two feature implementers (`arena-dev`, `world-dev`) + one integrator (`integrator`).
> **Scope of this document:** exact types, engine signatures, UI props, integration hunks, test plan, docs plan, risks.
> It is the single authority for the sprint; the three audits in this directory are evidence, not instructions.
> **Naming:** `A` = arena feature, `W` = living-world feature, `I` = integration task. Every task below is
> assigned to exactly one writer.
>
> Verdict line on the audits: both are accurate on structure; four claims needed correction before
> the build could start — see **Appendix A**.

---

## 1. Player promise

1. **A bout is a show.** A crackling *praeco* names the first blood, sneers at a lull and sells the
   execution; the mob's fervour, boredom and bloodlust move on a visible meter that actually drives
   the 3D crowd; the throne hands down a **spectacle grade** that pays a graded purse (up to +35 %),
   raises **arena fame**, and is read out on a verdict card *before* the card is banked.
2. **The sovereign's hand.** Three new showman verbs sit beside dose/sabotage: **unleash a beast**,
   **buy the mob**, and **the thumbs verdict (spare / slay)**. Each has a visible cost, a real
   consequence, and can be used once per bout.
3. **You choose the shot.** Camera presets, pause and 1×/2× finally exist in the only mode that opens
   on the cinematic camera, and the title card no longer eats the first exchange.
4. **The world has a cast.** Nations and named citizens now *initiate*: a tribute demand, a border
   raid by a named culprit, two foreign powers going to war, a citizen petition, a feud, and a
   champion calling you onto the sand. One drawer answers them, every answer has a cost, and the
   consequences chain — a war severs trade routes, a refused tribute makes the next raid likelier, a
   refused challenge lowers crowd fervour, and a challenge can launch a real arena bout.
5. **Nothing regresses.** Old saves load, the demo walkthrough still runs untouched, spectator
   lethality and the card toll table are unchanged, and every number shown on screen is the number
   the engine pays.

---

## 2. Scope — MVP vs deferred

### 2.1 In scope (build this sprint)

| # | Feature | Origin | Owner |
| :-- | :--- | :--- | :--- |
| A1 | **Barker's Box** — deterministic beat detection + speaker-coloured feed + Chronicle collapse | arena audit P1 | `arena-dev` |
| A2 | **Crowd lite** — derived `BoutCrowd` (fervor / boredom / bloodlust / verdict) folded from the bout's event stream; drives the stadium | P2 (derived only) | `arena-dev` |
| A3 | **The Verdict** — `SpectacleGrade` (grade, ×1.00–×1.35 purse, fame, fervor/boredom deltas, Imperator line) + verdict card + settlement consumption | P3 core | `arena-dev` (+ `integrator` wiring) |
| A4 | **Show controls** — camera presets in the spectacle header, pause/resume, 1×/2×, intro no longer gates the first beat, finisher *hold* (no dolly/audio) | P6 + P5-lite | `arena-dev` |
| A5 | **Three interventions** — `spectacleUnleashBeast`, `spectacleBuyMob`, `spectacleVerdict` | P4 | `arena-dev` (+ `integrator` handlers) |
| W1 | **Living-world core** — one optional container, one `WorldDispatch` union, declarative effects, closed command set, single idempotent resolver, caps, deterministic ids/seq, normalizer | world audit §6 | `world-dev` |
| W2 | **Nation MVP** — N1 tribute demand, N2 border raid with a named culprit, N5 inter-nation war (pair relations + route severance + one standing mission) | N1/N2/N5 | `world-dev` |
| W3 | **Character MVP** — C1 citizen petition, C2 rivalry bond, C6 arena challenge | C1/C2/C6 | `world-dev` |
| W4 | **One inbox** — `WorldDispatchInbox` drawer + HUD badge | world audit §8 | `world-dev` (+ `integrator` mount) |

**P4 fits one implementer:** all three verbs follow the existing
`(campaign, combat) → {campaign, combat, ok, message}` shape of `src/game/spectacleInterventions.ts`,
reuse its cost/supply plumbing, and add ≈180 lines. `arena-dev` therefore owns A1–A5: **11 files, of
which 5 are production code** (3 new engine modules, 1 engine edit, 1 component), 4 are colocated
tests, 2 are arena docs. **No central file.** If the lead enforces ≤8 files, the day-0 merge is
`crowdMoodEngine.ts` + `arenaBarker.ts` → one `arenaSpectacle.ts` (they already share
`BoutNarrativeInput` and both fold the same event stream) with one merged test file, which lands at 9.

**W1–W4 fit one implementer** because the whole feature is one container: `world-dev` owns **10 files**
(4 production modules incl. the cycle step, 1 component, 4 colocated tests, 1 new guide) and touches no
central engine. Their only interface with the rest of the game is `types.ts` (integrator) plus two
`App.tsx` handlers (integrator).

### 2.2 Deferred (do not build this sprint)

| Deferred | Why | Where it would land |
| :--- | :--- | :--- |
| P5 **camera dolly / slow-mo / new audio cues** | needs `src/game/audio.ts` edits, new E2E timing surface, and a `SceneCtx` camera director; the *hold + banner* delivers 70 % of the feel at 10 % of the risk | next sprint, `arena-dev` |
| P7 **`lastArenaBout` recap + named rival in the hub** | new `CampaignState` field + `PolityView.tsx` (5,349 lines, second-worst merge site) | next sprint |
| **Arena betting** | `raceEngine` already owns the wager surface and its doc parity | rejected (arena audit App. A.1) |
| **Crowd damage modifiers** | breaks `computeAttackPreview` exact-value tests and the balance suite | rejected outright |
| **`arenaFame` readout in the Arena hub** | needs `PolityView.tsx`; verdict card already shows the fame total | optional one-liner, `integrator`, not acceptance-gated |
| N3 alliance offer, N4 espionage accusation, N6 embassy ladder | widen the MVP to 4–5 nation verbs and need `LeaderScandal` writes | next sprint |
| C3 favour called, C4 scandal/blackmail, C5 defection plot | need `owedFavors`/deeds/agent-removal plumbing (roster cleanup) | next sprint |
| `peace_offer` dispatch, `NationRelation.tradeOpen`/`embassyLevel`, faction leaders as characters | N5 ships a 3-cycle deterministic auto-peace instead; leaders need a faction→nation bridge | next sprint |
| `record_deed` command, cycle-digest dispatch lines, 3D map pins | moral-ledger churn + `CycleLedgerDigest` internals; inbox history already names the consequence | next sprint |
| Persisting the intervention ledger / barker feed | optional `CombatState` arrays are a corruption vector; a mid-bout reload degrades gracefully (see §7.6) | only if a resume-mid-beat requirement appears |

---

## 3. Shared living-world model

### 3.1 One container, one record

`CampaignState` gains **exactly one** optional field:

```ts
livingWorld?: LivingWorldState;
```

`LivingWorldState` (defined in `src/game/types.ts`, §4.2):

```ts
interface LivingWorldState {
  version: 1;                       // literal, never bumped this sprint
  seq: number;                      // monotonic; persisted so ids replay identically
  dispatches: WorldDispatch[];      // status 'pending' | 'accepted'; cap 8
  history: WorldDispatch[];         // status 'resolved' | 'lapsed'; newest first; cap 20
  relations: NationRelation[];      // cap 64
  bonds: CharacterBond[];           // cap 32
  lastStepCycle: number;            // cycle of the last step that ran
}
```

`WorldDispatch` is **one discriminated union** over `kind` (6 members) sharing one base. Every
dispatch carries: `id`, `cycle`, `expiresCycle`, `seq`, `source`, `kind`, `actorId`, `actorName`,
`title`, `body`, `participants`, `responses` (2–4), `status`, `chosenResponseId`, `resolvedCycle`,
`consequenceNote`, `chainId`, `linkedMissionId`, `linkedRouteIds`, `seed`, plus a kind-specific
`payload`.

### 3.2 Declarative `WorldEffectDelta` and the closed `WorldCommand` set

Effects are **data**, applied by one resolver. Commands are the only side-effecting verbs and are
executed inside that resolver:

```ts
type WorldCommand =
  | { kind: 'set_trade_route'; nationId: string; active: boolean }   // every player route touching that nation
  | { kind: 'issue_standing_mission'; nationId: string }             // exactly one, via the injected builder
  | { kind: 'launch_arena_bout'; challengeId: string; category: ArenaCategory };
```

Three commands. No `record_deed`, no route creation, no agent removal, no nation stance flipping
beyond `NationEffectDelta.stance`.

### 3.3 Determinism and ids

1. **No `Math.random()`, no `Date.now()`** anywhere in `src/game/livingWorld/**`.
2. A local `hashString32(s)` (FNV-1a) + `roll01(seed)` live in `livingWorld/model.ts` so the module
   graph is strictly `livingWorld/* → ../types` (type-only) and `→ ./model`. No central-engine
   imports (§3.7).
3. `seed = hashString32(`${kind}|${cycle}|${seq}|${actorKey}`)` — `actorKey` is the nation id, the
   agent id, or the sorted pair key. Each planner draws **its own** roll from this seed; there is no
   shared `Rng` object, so planner order cannot change planner output.
4. `dispatch.id = ` `wd_${cycle}_${seq}_${kind}`` (stable, unique, human-readable in tests/logs).
5. `seq` increments **only when a dispatch is created** and is persisted. Same campaign + same seq ⇒
   byte-identical dispatch.
6. Text is deterministic templates with `{actor}` / `{nation}` / `{amount}` slots, indexed by
   `roll01(seed) % pool.length`. No LLM, no network.

### 3.4 Caps, expiry, budget

| Constant | Value | Enforcement |
| :--- | :-- | :--- |
| `MAX_PENDING` | 3 | planners skip when `count(status='pending') >= 3` |
| `MAX_ACTIVE_TOTAL` | 8 | push then `dispatches.slice(-8)` (oldest lapses into history first) |
| `MAX_HISTORY` | 20 | newest-first, `slice(0, 20)` |
| `MAX_RELATIONS` | 64 | 10 nations + the player ⇒ 55 pairs max, headroom |
| `MAX_BONDS` | 32 | seeded set only |
| `DISPATCH_TTL_CYCLES` | 2 | `expiresCycle = cycle + 2` |
| `DISPATCHES_PER_CYCLE` | 1 nation + 1 character | fixed planner order: nation, then character |

Lapse is never free and never a treasury seizure: one `LAPSE_EFFECTS[kind]` delta
(`relation −5`, `agent loyalty −3`, `arena crowdFervor −5`, `imperialSuspicion +2` for a landed war),
applied **once**, then the dispatch moves to `history` with `status: 'lapsed'`.

### 3.5 What prevents double application

1. **Atomicity.** Effects and the dispatch `status`/`chosenResponseId` are written into the *same*
   `CampaignState` object in one pure call. `saveSystem` persists that whole object atomically, so a
   crash either loses both or keeps both. There is no window in which effects survive and the status
   does not.
2. **Resolver guard.** `respondToWorldDispatch` refuses unless `status === 'pending'`; after
   resolution `status` is `'resolved'` (or `'accepted'` for C6) and `chosenResponseId` is set. A
   second click returns `{ ok: false }` and the *unchanged* campaign.
3. **Single resolver.** `applyWorldEffects(state, delta)` is the only writer of `dinarii`,
   `dominance`, `nations[].stability`, `relations`, `bonds`, `agents`, `arenaRecord.crowdFervor`.
   UI code never computes a consequence.
4. **Accept-then-launch (C6).** The response only marks `status: 'accepted'`; the bout is launched by
   `App.tsx`. `settleArenaChallenge` requires `status === 'accepted' && resolvedCycle === null` and
   sets `resolvedCycle`, so a second settlement is a no-op. If the player abandons the bout, the
   accepted dispatch **lapses at expiry** and pays the refuse-tier penalty — never a free win.
5. **Linked follow-ups are new records.** A chain (`chainId`) creates a *new* dispatch or mission with
   its own id; it never re-applies the parent's delta. `linkedMissionId` is written only after the
   mission actually exists.
6. **Vanished targets no-op.** A command whose target (agent, route, plant) no longer exists returns
   the state unchanged and records `consequenceNote: '…the order found nothing to act on.'`.

### 3.6 One relation ledger, including the player

`NationRelation.pairKey` is `${a}|${b}` with ids sorted and the player represented by the literal
`'imperium'`. So both the player↔nation standing (N1/N2/N5 reputations) and nation↔nation war live in
one array, and **`NationState` is not touched** (no changes to the existing `nations` normalizer).

### 3.7 Import direction (cannot cycle)

```
types.ts                      (interfaces only; imports nothing new)
  ↑ type-only
livingWorld/model.ts          (hash, EMPTY, ensure, normalize, applyEffects, commands, resolver, selectors)
  ↑
livingWorld/step.ts           (expiry + planners + caps)
livingWorld/nationAgency.ts   (N1/N2/N5 planners)
livingWorld/characterAgency.ts(C1/C2/C6 planners, reads npcDisposition archetypes)
saveSystem.ts  → livingWorld/model.ts        (normalizeLivingWorld)
strategyEngine.ts → livingWorld/step.ts      (stepLivingWorld) — runtime edge, one direction
App.tsx        → livingWorld/model.ts        (respondToWorldDispatch, selectors)
```

`livingWorld/*` imports only `./model`, `../types` (type-only) and `../npcDisposition`. It imports
**no** engine that imports it, so `strategyEngine → livingWorld` is acyclic. `npcDisposition` imports
only `./types`. Stage is **passed in** (`deps.stage`), so `livingWorld` never imports
`progressionGuide`/`actionGating`.

---

## 4. Exact schema additions for `src/game/types.ts`

All of the following are added **by `integrator` in the first commit** (`types-first` milestone), so
both feature devs code against stable shapes. Each block states optionality and default.

### 4.1 `CampaignState` — one field

```ts
/**
 * The living world: nation and character dispatches, pair relations and bonds.
 * Absent on saves written before this sprint — every reader goes through
 * `ensureLivingWorld` / `activeWorldDispatches`.
 */
livingWorld?: LivingWorldState;
```
Default: `createInitialCampaign` sets `livingWorld: createEmptyLivingWorld()` (pristine value with
`seq: 0`, empty arrays, `lastStepCycle: 0`). **This makes `saveSystem.test.ts:395-399` canonical-key
parity pass without editing the test**, because the registry row always returns an object.

### 4.2 Living-world types (all required fields unless marked `?`)

```ts
export const WORLD_PLAYER_ACTOR_ID = 'imperium';

export type WorldDispatchSource = 'nation' | 'character';
export type WorldDispatchStatus = 'pending' | 'accepted' | 'resolved' | 'lapsed';
export type WorldDispatchKind =
  | 'tribute_demand' | 'border_raid' | 'inter_nation_war'
  | 'npc_petition' | 'npc_rivalry' | 'arena_challenge';

export interface WorldParticipant {
  kind: 'nation' | 'agent';
  id: string;
  name: string;
  role: 'actor' | 'target' | 'third_party';
}

export interface WorldEffectDelta {
  nation?: {
    nationId: string;
    stance?: NationStance;
    stability?: number;        // delta, clamped 0..100 on apply
    regulatoryGrip?: number;   // delta, clamped 0..100
  };
  player?: {
    dinarii?: number;                  // delta (may be negative), clamped >= 0 on apply
    dominance?: number;                // delta, clamped 0..100
    oppositionPower?: number;          // delta, clamped 0..100
    ethicalScore?: number;             // delta, clamped -100..100
    tyranny?: number;                  // delta on alignment.tyranny
    shadow?: number;                   // delta on alignment.shadow
    imperialSuspicion?: number;        // delta, clamped 0..100
    energyStockpile?: number;          // delta, clamped >= 0
    fortifiedCycles?: number;          // SET (never delta) on infrastructureFortifiedCycles
  };
  agent?: {
    agentId: string;
    loyalty?: number;   // delta, clamped 0..100
    affinity?: number;  // delta on relationship.affinity, clamped -100..100
    psyche?: number;    // delta, clamped 0..100
    favors?: number;    // delta on relationship.owedFavors, clamped >= 0
  };
  arena?: { crowdFervor?: number };   // delta, clamped 0..100
  relation?: {
    aId: string;
    bId: string;
    delta?: number;
    casusBelli?: string | null;   // SET
    declareWar?: boolean;         // sets atWarWith/warSinceCycle on both pair keys
    declarePeace?: boolean;       // clears atWarWith on both pair keys
  };
  bond?: { aId: string; bId: string; delta: number };  // clamped -100..100
  commands?: WorldCommand[];
}

export type WorldCommand =
  | { kind: 'set_trade_route'; nationId: string; active: boolean }
  | { kind: 'issue_standing_mission'; nationId: string }
  | { kind: 'launch_arena_bout'; challengeId: string; category: ArenaCategory };

export interface WorldResponse {
  id: string;                    // unique inside the dispatch: 'pay' | 'refuse' | 'counter' | …
  label: string;
  hint: string;                  // player-facing one-liner: cost + headline effect
  requiresDinarii: number;       // 0 when free; validated at resolve time, never at render time
  effects: WorldEffectDelta;
  outcomeText: string;           // appended to briefing-free history + toast
}

export interface WorldDispatchBase {
  id: string;                       // `wd_${cycle}_${seq}_${kind}`
  cycle: number;
  expiresCycle: number;             // cycle + 2
  seq: number;
  source: WorldDispatchSource;
  actorId: string;
  actorName: string;
  title: string;
  body: string;
  participants: WorldParticipant[];
  responses: WorldResponse[];       // 2..4, never empty
  status: WorldDispatchStatus;
  chosenResponseId: string | null;
  resolvedCycle: number | null;
  consequenceNote: string | null;
  chainId: string | null;           // the dispatch that caused this one
  linkedMissionId: string | null;
  linkedRouteIds: string[];
  seed: number;
}

export interface TributeDemandPayload { nationId: string; amountDinarii: number; }
export interface BorderRaidPayload {
  nationId: string;
  targetKind: 'power_plant' | 'data_sanctuary';
  targetId: string | null;
  energyLoss: number;
}
export interface InterNationWarPayload { aggressorId: string; defenderId: string; warId: string; }
export interface CitizenPetitionPayload {
  agentId: string;
  petitionKind: 'stipend' | 'patronage' | 'mercy' | 'denounce';
  amountDinarii: number;
  targetId: string | null;
}
export interface RivalryPayload { aId: string; bId: string; ask: 'demote' | 'expose' | 'sabotage_mission'; }
export interface ArenaChallengePayload {
  challengerAgentId: string | null;
  challengerName: string;
  target: 'player' | 'heir' | 'spouse';
  stakes: 'crowd_favour' | 'purse' | 'honour';
  category: ArenaCategory;
}

export type WorldDispatch =
  | (WorldDispatchBase & { kind: 'tribute_demand'; payload: TributeDemandPayload })
  | (WorldDispatchBase & { kind: 'border_raid'; payload: BorderRaidPayload })
  | (WorldDispatchBase & { kind: 'inter_nation_war'; payload: InterNationWarPayload })
  | (WorldDispatchBase & { kind: 'npc_petition'; payload: CitizenPetitionPayload })
  | (WorldDispatchBase & { kind: 'npc_rivalry'; payload: RivalryPayload })
  | (WorldDispatchBase & { kind: 'arena_challenge'; payload: ArenaChallengePayload });

export interface NationRelation {
  pairKey: string;                 // `${a}|${b}`, ids sorted, player = 'imperium'
  value: number;                   // -100..100
  casusBelli: string | null;
  atWarWith: string | null;        // nation id or null; meaningful for nation↔nation only
  warSinceCycle: number | null;
  lastEventCycle: number;
}

export interface CharacterBond {
  pairKey: string;                 // sorted agent ids
  value: number;                   // -100..100
  lastCycle: number;
}

export interface LivingWorldState {
  version: 1;
  seq: number;
  dispatches: WorldDispatch[];
  history: WorldDispatch[];
  relations: NationRelation[];
  bonds: CharacterBond[];
  lastStepCycle: number;
}

/** What App receives when a response must hand control back to a theater. */
export interface WorldArenaLaunch {
  challengeId: string;
  nationId: string;
  category: ArenaCategory;
  challengerName: string;
}

export interface WorldDispatchResult {
  ok: boolean;
  state: CampaignState;
  message: string;
  launch?: WorldArenaLaunch;
}
```

### 4.3 Arena types

```ts
export type BoutCrowdVerdictId = 'baying' | 'roaring' | 'watchful' | 'restless' | 'bored';

export interface BoutCrowd {
  fervor: number;          // 0..100
  boredom: number;         // 0..100
  bloodlust: number;       // 0..100
  peakFervor: number;      // 0..100 high-water mark
  verdict: BoutCrowdVerdictId;
}

export type SpectacleGradeId = 'damnatio' | 'mediocre' | 'good' | 'magnificent' | 'legendary';

export interface SpectacleGrade {
  spectacle: number;          // 0..100
  grade: SpectacleGradeId;
  label: string;              // 'Damnatio' | 'Mediocre' | 'Good' | 'Magnificent' | 'Legendary'
  latinLabel: string;         // 'DAMNATIO' | 'MEDIOCRIS' | 'BONA' | 'MAGNIFICA' | 'LEGENDARIA'
  purseMultiplier: number;    // 1.00 | 1.10 | 1.20 | 1.28 | 1.35
  bonusDinarii: number;       // round(purse * (multiplier - 1)); 0 on defeat
  fervorDelta: number;        // settlement crowd-fervor delta
  fameDelta: number;          // arenaFame delta
  boredomDelta: number;       // arenaRecord.crowdBoredom delta
  verdict: BoutCrowdVerdictId;
  verdictLine: string;
  imperatorLine: string;
  crowd: BoutCrowd;
}

export type SpectacleInterventionKind =
  | 'dose_alcohol' | 'dose_soma' | 'dose_nectar' | 'dose_dust'
  | 'sabotage_chemical' | 'sabotage_alcohol' | 'sabotage_comfort'
  | 'unleash_beast' | 'buy_mob';

export interface SpectacleInterventionEntry {
  kind: SpectacleInterventionKind;
  turn: number;
  cost: number;      // DA spent (0 for vice supply)
  note: string;      // engine message, shown in the dock and fed to the barker
}

/** One shared input for the three arena narrative engines. */
export interface BoutNarrativeInput {
  combat: CombatState;
  campaign: CampaignState;
  events: readonly CombatVisualEvent[];
  interventions: readonly SpectacleInterventionEntry[];
  card?: SpectatorBout;
}
```

### 4.4 `ArenaRecord` — one optional field

```ts
  /** 0-100: durable fame of your games (distinct from fickle crowdFervor). */
  arenaFame?: number;
```
**Mandatory knock-on:** `normalizeArenaRecord` (`src/game/arenaCircuitEngine.ts`) returns
`Required<ArenaRecord>`, so it **must** gain `arenaFame: counter(record?.arenaFame, 100)` in the same
change or `npm run lint` fails. That file is `integrator`-owned (one-line edit). `saveSystem.ts:1006`
already routes through it — no other normalizer change. Legacy saves read `arenaFame = 0`.

### 4.5 `CombatOutcome` — two optional, transient fields

`CombatOutcome` is never serialized (built in `handleConcludeCombat`, discarded), so these are
save-inert:

```ts
  /** Graded show quality 0-100 for arena cards; absent on legacy/non-arena outcomes. */
  spectacle?: number;
  /** The full grade computed ONCE in App; its numbers are what settlement pays. */
  spectacleGrade?: SpectacleGrade;
```

### 4.6 `CombatState` — two optional fields

`CombatState` is saved verbatim and `isValidCombatState` validates only six fields, so both are
tolerated by old/new saves; every reader must validate:

```ts
  /** The sovereign's thumbs, once per bout; survives a mid-bout save so it cannot be spent twice. */
  spectacleVerdict?: 'spare' | 'slay';
  /** Living-world arena challenge this bout settles (C6). */
  livingWorldChallengeId?: string;
```
Neither is set by `combatEngine`; `App.tsx`/`spectacleInterventions.ts` set them. Readers:
`combat.spectacleVerdict === 'spare' || === 'slay'`, and
`typeof combat.livingWorldChallengeId === 'string' && combat.livingWorldChallengeId.length > 0`.

### 4.7 `saveSystem.ts` — exactly one row

```ts
  livingWorld: (value) => normalizeLivingWorld(value),
```
plus `import { normalizeLivingWorld } from './livingWorld/model';`.

`normalizeLivingWorld(value: unknown): LivingWorldState` is pure and **total** (a throw here bricks
every save). Rules:

1. Non-object / `null` / array ⇒ `createEmptyLivingWorld()`.
2. `version` forced to `1`; `seq` = finite int ≥ 0; `lastStepCycle` = finite int ≥ 0.
3. `dispatches`/`history`: drop non-objects, drop unknown `kind`/`source`/`status` per the unions,
   drop a dispatch with `responses.length < 2` (clamped to 4 max), drop duplicate ids (first wins),
   coerce every numeric field through `finiteOr(0)` and clamp (`cycle ≥ 1`, `expiresCycle ≥ cycle`,
   `seed` uint32), rebuild `pairKey`-bearing fields elsewhere, re-cap arrays
   (`dispatches` 8 newest, `history` 20 newest).
4. `relations`: valid `pairKey` (`a|b`, ids sorted, `a === 'imperium' || b === 'imperium'` allowed),
   `value` clamped −100..100, de-duped by `pairKey`, cap 64.
5. `bonds`: valid sorted `pairKey`, `value` clamped −100..100, de-duped, cap 32.
6. Never infer or apply effects during normalization; a repair is not a replay.

**No migration, no `SAVE_SCHEMA_VERSION` bump.** An absent field loads as `undefined` and every reader
calls `ensureLivingWorld(campaign)`.

---

## 5. Engine APIs (exact signatures)

### 5.1 New arena files (`arena-dev`)

**`src/game/arenaBarker.ts`**

```ts
export type BarkerSpeaker = 'praeco' | 'crowd' | 'imperator';
export type BarkerBeatKind =
  | 'card_open' | 'first_blood' | 'big_hit' | 'combo' | 'near_death' | 'comeback'
  | 'lull' | 'kill' | 'finisher' | 'mercy' | 'mercy_refused' | 'card_close';

export interface BarkerBeat {
  id: string;              // `barker_${turn}_${seq}_${kind}` — stable React key
  kind: BarkerBeatKind;
  speaker: BarkerSpeaker;
  turn: number;
  seq: number;
  text: string;
  priority: number;        // 0 card_open … 10 finisher
}

/** Pure fold of the bout's event stream into ordered beats. One pass, no state. */
export function deriveBoutBeats(input: BoutNarrativeInput): BarkerBeat[];

/** Curated feed: beat selection + line selection + no-adjacent-repeat + cap. */
export function barkerLines(input: BoutNarrativeInput, opts?: { maxLines?: number }): BarkerBeat[];

/** The 4 lines the panel shows (last N of the feed). */
export const VISIBLE_BARKER_LINES = 4;
```

Behaviour: one beat per rule fired, fold order = `events` order (turn, `seq`); `card_open` is
synthetic at index 0, `card_close` synthetic when `phase` is terminal. Line pick:
`pool[hashString32(`${card}|${kind}|${seq}`) % pool.length]` with ≥3 lines per (kind, speaker) and
speakers rotated by `hashString32(kind) % 24 < 8 ? 'praeco' : …` such that `crowd` speaks on
`lull`/`kill`/`mercy`, `imperator` only on `card_close`. `lull` at most once per 2 turns; a beat whose
`kind` equals the previous emitted beat's kind is dropped (except `kill`/`finisher`, which may follow
one another). `maxLines` truncates by *lowest priority first*, preserving order.

**`src/game/crowdMoodEngine.ts`**

```ts
export const INITIAL_CROWD: Readonly<BoutCrowd>;                       // {35,0,0,35,'watchful'}
export function createCrowd(campaign: CampaignState, card?: SpectatorBout): BoutCrowd;
export function stepCrowd(crowd: BoutCrowd, event: CombatVisualEvent, ctx: { card?: SpectatorBout }): BoutCrowd;
export function deriveCrowd(input: BoutNarrativeInput): BoutCrowd;    // createCrowd then fold events
export function crowdAfterIntervention(crowd: BoutCrowd, kind: SpectacleInterventionKind): BoutCrowd;
export function crowdVerdict(crowd: BoutCrowd): { id: BoutCrowdVerdictId; label: string; line: string };
export function stadiumFervor(crowd: BoutCrowd): number;               // 0..1, for arenaEnvironment
```

Rules (integer-ish, every output clamped 0..100, `peakFervor = max(peak, fervor)`):

| Signal | Fervor | Boredom | Bloodlust |
| :--- | :-- | :-- | :-- |
| `hit` with `damage > 0` | `+2 + min(6, floor(damage/5))` | `−1` | — |
| `hit` with `isFlank`/`isAoE` | `+2` | `−1` | — |
| `combo` | `+6` | `−4` | `+2` |
| `defeat` | `+12` | `−8` | `+10` |
| `heal`/`shield` | `−1` | `+1` | — |
| `move`/`attack` (no damage) | `−1` | `+2` | — |
| a turn with no damaging event | `−4` | `+6` | `−1` |
| intervention `unleash_beast` | `+12` | `−4` | `+4` |
| intervention `buy_mob` | `+18` | `−6` | — |
| `combat.spectacleVerdict === 'slay'` | `+14` | `−4` | `+6` |
| `combat.spectacleVerdict === 'spare'` | `−10` | `+2` | `−8` |

`createCrowd`: `fervor = clamp(25 + floor((campaign.arenaRecord?.crowdFervor ?? 0) / 4), 0, 100)`,
`boredom = clamp(campaign.arenaRecord?.crowdBoredom ?? 0, 0, 100)`. Verdict bands, in order:
`baying` if `fervor ≥ 75 && bloodlust ≥ 50`; `roaring` if `fervor ≥ 55`; `bored` if `boredom ≥ 60`;
`restless` if `boredom ≥ 40`; else `watchful`. `stadiumFervor = clamp(0.25 + 0.75 * (0.6*fervor/100 +
0.4*bloodlust/100), 0, 1)`.

**`src/game/spectacleGrade.ts`**

```ts
export const SPECTACLE_GRADES: ReadonlyArray<{
  id: SpectacleGradeId; label: string; latinLabel: string;
  min: number; max: number; purseMultiplier: number;
  fameDelta: number; fervorDelta: number;
}>;
export function gradeForSpectacle(spectacle: number): Pick<SpectacleGrade,
  'spectacle' | 'grade' | 'label' | 'latinLabel' | 'purseMultiplier'>;
export function gradeBout(input: BoutNarrativeInput): SpectacleGrade;
```

`gradeBout` computes the base purse **itself** (`buildCombatOutcome(input.combat, input.campaign)
.dinariiEarned`) so the card and settlement cannot disagree. Inputs:
`turnsTaken = input.combat.turn`, `enemiesDefeated = input.combat.enemiesDefeated`,
`combos = input.combat.combosTriggered`, `victory = input.combat.phase === 'victory'`, and
`spectacleGearBonus` (read-only, never a damage modifier):

```ts
const weapon = input.card
  ? arenaWeaponForFighter(input.campaign, input.card.fighter.kind, input.card.fighter.id)
  : undefined;
const spectacleGearBonus = Math.min(8, Math.floor((weapon?.spectacleBonus ?? 0) / 4)); // 0..8
```

`arenaWeaponForFighter` / `ArenaWeaponDef.spectacleBonus` are existing exports of
`src/game/arenaGear.ts` (verified), so `spectacleGrade.ts` → `arenaGear.ts` is a one-way edge. Then:

```ts
legacy   = min(100, 30 + combos * 8)
weighted = clamp(round(
             20
           + min(25, enemiesDefeated * 10)
           + min(20, peakFervor / 5)
           + min(15, bloodlust / 6)
           + min(10, interventions.length * 2)
           + (spectacleGearBonus ? 8 : 0)
           + (verdict === 'slay' ? 6 : 0)
           - (turnsTaken > 12 ? 6 : 0)), 0, 100)
spectacle = victory ? clamp(max(legacy, weighted), 0, 100) : clamp(min(legacy, weighted), 0, 100)
```
Bands (inclusive): `damnatio 0–39 ×1.00`, `mediocre 40–59 ×1.10`, `good 60–79 ×1.20`,
`magnificent 80–91 ×1.28`, `legendary 92–100 ×1.35`. `bonusDinarii = victory ?
round(purse * (multiplier - 1)) : 0` — therefore **≤ 35 %** by construction. `fameDelta` =
`2/4/6/8/10`; `fervorDelta` = `−6/−2/+4/+8/+12`; `boredomDelta` =
`clamp((turnsTaken > 12 ? 6 : 0) + (spectacle < 45 ? 8 : 0) - (spectacle >= 80 ? 10 : 4), -10, 12)`.
`imperatorLine` chosen from a 3×5 table (mood × grade) via `getImperatorMood(campaign.imperatorWickedness)`;
a benevolent throne is disgusted by `legendary` blood, a sadistic one sneers at `damnatio`.

**`src/game/spectacleInterventions.ts` (edit — keep every existing export untouched)**

```ts
export const SPECTACLE_INTERVENTION_COSTS = {
  unleash_wolf: 180, unleash_lion: 220, unleash_chimera: 300,
  mob_laurels: 150, mob_chant: 250,
} as const;

export function spectacleUnleashBeast(campaign: CampaignState, combat: CombatState,
  beast: 'wolf' | 'lion' | 'chimera'): SpectacleInterventionResult;
export function spectacleBuyMob(campaign: CampaignState, combat: CombatState,
  kind: 'laurels' | 'chant'): SpectacleInterventionResult;
export function spectacleVerdict(campaign: CampaignState, combat: CombatState,
  choice: 'spare' | 'slay'): SpectacleInterventionResult;

export function interventionUsed(ledger: readonly SpectacleInterventionEntry[],
  kind: SpectacleInterventionKind): boolean;
export function spectacleInterventionAvailable(campaign: CampaignState, combat: CombatState,
  ledger: readonly SpectacleInterventionEntry[], kind: SpectacleInterventionKind):
  { available: boolean; reason: string | null; cost: number };
```

Behaviour:
- **Unleash** — cost from the table, `imperialSuspicion +3`, `ethicalScore −4`, once per bout,
  non-terminal phase. Spawns one hostile `CombatUnit` on the first free tile (sorted by `y`,`x`) that
  is not orthogonally adjacent to a player-faction unit: `wolf` 64 HP/15 atk/2 armor,
  `lion` 88/19/3, `chimera` 120/23/5; `visualArchetype` reuses `'dire_wolf'` / `'arena_lion'` (chimera =
  `'arena_lion'` + `beastColors.scale: 1.5`) so no new rig is required. Id
  `beast_unleashed_${turn}_${beast}`. No free tile ⇒ `ok: false` with a deterministic message.
- **Buy mob** — `laurels` 150 DA: `ethicalScore +4`; `chant` 250 DA: `imperialSuspicion +2` and `+1`
  current AP on the first living player-faction unit (`ap = min(maxAp, ap + 1)`). Each once per bout
  (crowd deltas are applied by `crowdMoodEngine`, not here).
- **Verdict** — `phase === 'victory'` only, once per bout (`combat.spectacleVerdict` guard).
  `slay`: `ethicalScore −6`, `alignment.tyranny +3`, `combat.spectacleVerdict = 'slay'`,
  `recordRemains(campaign, { name: <first defeated enemy name>, kind: 'other', cause: 'slain by the
  sovereign's thumbs on the sand' })`. `spare`: `ethicalScore +4`, `dominance −2`, `imperialSuspicion
  −4` **unless** `getImperatorMood(campaign.imperatorWickedness) === 'sadistic'` (then no relief and a
  threat line). Never touches `combat.phase`.

### 5.2 New living-world files (`world-dev`)

**`src/game/livingWorld/model.ts`**

```ts
export function hashString32(value: string): number;        // FNV-1a, uint32
export function roll01(seed: number): number;               // 0..0.9999

export function createEmptyLivingWorld(): LivingWorldState;
export function ensureLivingWorld(campaign: CampaignState): LivingWorldState;
export function normalizeLivingWorld(value: unknown): LivingWorldState;

export function worldPairKey(aId: string, bId: string): string;   // sorted, 'imperium' allowed
export function nationRelationValue(state: LivingWorldState, aId: string, bId: string): number;
export function characterBondValue(state: LivingWorldState, aId: string, bId: string): number;

export function applyWorldEffects(campaign: CampaignState, delta: WorldEffectDelta,
  deps: LivingWorldDeps, note: string): CampaignState;   // clamps, applies commands, total

export function respondToWorldDispatch(campaign: CampaignState, dispatchId: string,
  responseId: string, deps: LivingWorldDeps): WorldDispatchResult;
export function worldResponseAvailability(campaign: CampaignState, dispatch: WorldDispatch,
  responseId: string): { available: boolean; reason: string | null };

export function settleArenaChallenge(campaign: CampaignState, challengeId: string,
  result: { won: boolean; spectacle: number }): CampaignState;

// selectors (pure, no mutation)
export function activeWorldDispatches(campaign: CampaignState): WorldDispatch[];   // pending first, then accepted
export function pendingWorldDispatchCount(campaign: CampaignState): number;
export function worldDispatchById(campaign: CampaignState, id: string): WorldDispatch | null;
export function recentWorldConsequences(campaign: CampaignState, limit?: number): WorldDispatch[];
```

`LivingWorldDeps` is **required** by both `stepLivingWorld` and `respondToWorldDispatch` (deps exist
so the core never imports a central engine). Callers build it inline; tests pass a stub:

```ts
export interface LivingWorldDeps {
  /** ISO stage supplied by strategyEngine (never read from the persisted field). */
  stage: ProgressionStage;
  /** Builds exactly one standing mission for a nation; returns null when illegal. */
  createStandingMission: (nationId: string, cycle: number) => StandingMission | null;
}
export const DEFAULT_LIVING_WORLD_DEPS: LivingWorldDeps;  // stage 'hegemon', builder returns null
```

`respondToWorldDispatch` order: build/accept `deps` → find dispatch → guard `status === 'pending'` →
`worldResponseAvailability` (returns `{ok:false, message: reason}`) → `applyWorldEffects` → mark
`status: 'resolved'` (or `'accepted'` when the effects contain `launch_arena_bout`),
`chosenResponseId`, `resolvedCycle = campaign.cycle`, `consequenceNote` → move to history if resolved.
For the launch case it stays in `dispatches` and returns
`launch: { challengeId: dispatch.id, nationId: campaign.nations[0].id, category: payload.category,
challengerName: payload.challengerName }`.

`issue_standing_mission` (N2 `retaliate`) is the one command that needs a builder, hence the required
deps: with `DEFAULT_LIVING_WORLD_DEPS` it silently no-ops, which is what unit tests that do not care
about missions get.

**`src/game/livingWorld/nationAgency.ts`**

```ts
export function seedNationRelations(campaign: CampaignState): CampaignState;          // idempotent
export function planNationDispatch(args: {
  campaign: CampaignState; seq: number; stage: ProgressionStage;
}): WorldDispatch | null;            // N1 → N2 → N5, first eligible wins
export function stepNationRelations(campaign: CampaignState): CampaignState;          // drift + auto-peace
export const NATION_DISPATCH_LOGIC: Record<'tribute_demand' | 'border_raid' | 'inter_nation_war',
  WorldEffectDelta>;                  // LAPSE_EFFECTS source for these kinds
```

- **N1 tribute_demand** — pool: `stance === 'hostile' || (stance === 'neutral' && tradeValue ≥ 120)`,
  `stability ≥ 55`, no pending tribute from that nation. Pick by `roll01` over the pool sorted by
  `garrisonPower * 100 + tradeValue` desc. `amountDinarii = clamp(round(tradeValue * 0.6), 60, 180)`.
  Responses: `pay` (requires amount; relation +12, stability +4, dominance −1) · `refuse` (relation
  −15, stability −6, `casusBelli: 'unpaid_tribute'`, opposition +3) · `counter` (requires amount/2;
  relation +4, shadow +2).
- **N2 border_raid** — requires `hostileCount ≥ 1` and `roll01 < min(0.6, 0.30 + 0.06 * hostileCount)`.
  Culprit: hostile nation with the highest `garrisonPower` (tie → lowest player relation).
  `targetKind: 'power_plant'` with the oldest unsabotaged plant id, else `'data_sanctuary'` /
  `targetId: null`. `energyLoss = 12 + 6 * garrisonPower`. Responses: `retaliate` (relation −20,
  stability −8, command `issue_standing_mission siege`) · `fortify_and_demand` (requires 120; relation
  +2, `player.fortifiedCycles: 6`) · `negotiate` (requires 80; relation +10, stability +3, opposition
  +1) · `ignore` (energyStockpile −energyLoss, dominance −1, opposition +2).
- **N5 inter_nation_war** — `seedNationRelations` first. Eligible pair: `atWarWith === null`,
  relation `≤ −20`, and no `inter_nation_war` in history within 4 cycles; probability
  `roll01 < 0.35 + min(0.25, hostileCount * 0.05)`. Aggressor = higher `garrisonPower` (tie → sorted
  id). `warId = ` `war_${aggressor}_${defender}_${cycle}`. Responses: `back_aggressor` (requires 80;
  aggressor relation +20, defender relation −25 and stability −5, command
  `set_trade_route defender false`) · `back_defender` (requires 80; defender +20, aggressor −25,
  command `set_trade_route aggressor false`) · `mediate` (requires 120; both +8, dominance −2,
  `declarePeace`) · `sell_arms` (+80 dinarii, both −5, shadow +5). Declaration applies
  `relation.declareWar` on both pair keys; `stepNationRelations` drifts war pairs (`stability −2`
  each, relation −3) and **auto-peaces after 3 cycles** (`declarePeace`, stability −3 each, relation
  +10, `set_trade_route` true for both nations).
  Seeding: for each unordered pair, `value = clamp((sameMoralStance ? 25 : -10) + (bothHostile ? -30 :
  0) + (oneAlliedOneHostile ? -20 : 0), -100, 100)`; de-duped by `pairKey`, cap 64.

**`src/game/livingWorld/characterAgency.ts`**

```ts
export function seedCharacterBonds(campaign: CampaignState): CampaignState;           // idempotent
export function planCharacterDispatch(args: {
  campaign: CampaignState; seq: number; stage: ProgressionStage;
}): WorldDispatch | null;            // C1 → C2 → C6
export const CHARACTER_DISPATCH_LOGIC: Record<'npc_petition' | 'npc_rivalry' | 'arena_challenge',
  WorldEffectDelta>;
```

- **C1 npc_petition** — `state.stage` ≥ `citizen`; pool = `campaign.autonomousAgents` sorted by id,
  excluding any agent with a pending petition or a petition in history within 3 cycles. Pick by
  `roll01`. Archetype → kind via `archetypeForAgent` (`npcDisposition`): `sycophant → stipend`,
  `reformist → patronage`, `clerk → patronage`, `denouncer → denounce`, `grieving_parent → mercy`,
  default `stipend`. `amountDinarii = clamp(40 + agent.loyalty, 60, 140)`. Responses: `grant`
  (requires amount; affinity +18, loyalty +10, ethicalScore +4) · `refuse` (affinity −12, loyalty −8,
  psyche −3) · `exploit` (dominance +2, shadow +4, affinity −20).
- **C2 npc_rivalry** — `seedCharacterBonds` first; eligible bond `≤ −20` with no pending rivalry for
  the pair within 3 cycles, and one agent with `relationship.affinity < 30 || loyalty < 60` (the audit's
  `ambition ≥ 55` is not implementable: `AutonomousAgent.ambition` is a **string** — see App. A).
  `ask` = `['demote','expose','sabotage_mission'][seed % 3]`. Responses: `back_a` (A loyalty +10,
  affinity +8; B loyalty −12, psyche −4; bond −15) · `mediate` (requires 50; both loyalty +4, bond
  +10, ethicalScore +3) · `ignore` (bond −8, both loyalty −2).
  Bond seeding: pair `sortedAgents[i]` with `sortedAgents[(i + 3) % n]` for the 3 lowest-hash agents;
  `value = -25 - (hashString32(pairKey) % 30)`; cap 32.
- **C6 arena_challenge** — `stage` ≥ `magistrate`; `(campaign.arenaRecord?.crowdFervor ?? 0) ≥ 40 ||
  (campaign.arenaRecord?.streak ?? 0) ≥ 2`; no `arena_challenge` in history within 4 cycles.
  Champion: highest `combatXp` agent, else the lowest-hash agent; `challengerName` = that name.
  `category` = `['beast_venatio','slave_ludus','child_ludus','spouse_arena'][seed % 4]`, `target`
  `'player'` for the first two, else `'heir'`/`'spouse'`. Responses: `accept` (no cost; command
  `launch_arena_bout`; no state effect until settlement) · `appoint_champion` (requires 80; arena
  `crowdFervor −5`, dominance +1, dinarii +60 deterministically — no arena-engine import) · `refuse`
  (arena `crowdFervor −10`, imperialSuspicion +4, dominance −2).
  `settleArenaChallenge`: guard `status === 'accepted' && resolvedCycle === null`; `won` →
  dominance +2, champion loyalty +6, arena `crowdFervor +6`; `lost` → dominance −2, loyalty −4,
  `crowdFervor −4`; then `status: 'resolved'`, `resolvedCycle`, `consequenceNote`.

**`src/game/livingWorld/step.ts`**

```ts
export function stepLivingWorld(campaign: CampaignState, deps: LivingWorldDeps): CampaignState;
```
Order, pure and total: (1) `ensureLivingWorld`; (2) `seedNationRelations` + `seedCharacterBonds` if
their arrays are empty; (3) expire (`expiresCycle <= campaign.cycle`) with lapse effects; (4)
`stepNationRelations` drift + auto-peace; (5) `planNationDispatch` when `pending < 3` and
`activeTotal < 8`; (6) `planCharacterDispatch` under the same caps; (7) push created dispatches,
increment `seq` once per creation, set `lastStepCycle = campaign.cycle`, enforce caps. **It never
writes `markusBriefing`** (keeps existing string assertions in `gladiatorRewards.test.ts` /
`strategyEngine.test.ts` green; the inbox is the surface).

---

## 6. UI

### 6.1 `CombatArena3D` additions (`arena-dev`) — every prop optional, backward compatible

```ts
export interface CombatArena3DProps {
  // …unchanged required props (combat, campaign, onExecuteMove, onExecuteAbility, onEndTurn,
  //   onConcludeCombat, onSpectacleDose, onSpectacleSabotage) …
  /** Accumulated bout event stream, oldest first (App state). Absent ⇒ features stay dark. */
  boutEvents?: CombatVisualEvent[];
  /** Interventions already applied this bout, newest last. */
  spectacleLedger?: SpectacleInterventionEntry[];
  /** Grade computed ONCE by App; single source of truth for the verdict card. */
  grade?: SpectacleGrade | null;
  onSpectacleUnleashBeast?: (beast: 'wolf' | 'lion' | 'chimera') => void;
  onSpectacleBuyMob?: (kind: 'laurels' | 'chant') => void;
  onSpectacleVerdict?: (choice: 'spare' | 'slay') => void;
}
```

- **Barker's Box** panel (right of the bill on ≥md, bottom sheet on narrow): last
  `VISIBLE_BARKER_LINES` of `barkerLines({combat, campaign, events: boutEvents ?? [], interventions:
  spectacleLedger ?? [], card: combat.spectatorBout})`. Speaker-coloured left rule (`praeco` gold,
  `crowd` cyan, `imperator` crimson). The raw log stays mounted but collapsed behind a *Chronicle*
  toggle; keep `data-testid="spectacle-log-entry"` in the DOM.
- **Crowd meter**: `deriveCrowd(...)` → three bars + verdict word + mob quote. It **drives the
  stadium**: replace the ad-hoc `baseFervor` formula with `stadiumFervor(crowd)`; keep the transient
  `fervorBoost` clap on hits. `[0,1]` contract preserved.
- **Verdict card** replaces the static result panel when `grade && phase` is terminal: grade seal,
  spectacle bar, `BASE ×1.28 = +52 DA`, `Fervor +8 · Fame +6 (+34)`, verdict line, Imperator line,
  then the existing `combat-conclude` button (same id, same handler).
- **Show controls** in the spectacle header (extract one `CameraPresetBar` used by both headers; do
  not duplicate markup): `Tactical | Close | Top | Cinematic`, `Pause/Resume`, `1×/2×`. Local React
  state, persisted to `localStorage['lex_atlantis_arena_prefs_v1']` (`{paused, speed, preset}`),
  default `{running, 1, cinematic}`. Auto-play effect predicate becomes
  `combat.spectator && combat.phase === 'player' && !paused && !introVisible && !holdActive`, beat =
  `(combat.spectacle ? 1700 : 1900) / speed`. **The card must still resolve unattended.**
- **Intervention dock** three rows with the cost printed on every button: *Dose own* (existing),
  *Sabotage theirs* (existing), *Shape the show* (unleash ×3, mob ×2, thumbs ×2 with the reason in
  `title` when unavailable and the thumbs row only visible at `phase === 'victory'`).
- **Finisher hold**: when a processed event has `kind === 'defeat'`, set `holdUntil` (ref) to
  `elapsed + 1.2s` and show `finisher-banner` for 1.2 s; skip the hold and the banner motion entirely
  when `prefersReducedMotion()` (`src/components/scene3d/actorAnimator.ts:123`) or `SceneCtx.isSoftwareGl`.
  No camera dolly, no audio this sprint. `combat-conclude` must stay reachable within 1.6 s.

New test hooks: `barker-line` (+`data-beat`, `data-speaker`), `crowd-meter` (+`data-fervor`,
`data-boredom`, `data-bloodlust`, `data-verdict`), `spectacle-verdict` (+`data-grade`,
`data-spectacle`, `data-purse-bonus`), `spectacle-unleash-wolf|lion|chimera`,
`spectacle-mob-laurels|chant`, `spectacle-verdict-spare|slay`, `spectacle-pause`, `spectacle-speed`,
`camera-preset-<id>`, `finisher-banner`.

### 6.2 `src/components/WorldDispatchInbox.tsx` (`world-dev`) — one drawer, no new theater

```ts
export interface WorldDispatchInboxProps {
  open: boolean;
  dispatches: WorldDispatch[];           // activeWorldDispatches(campaign)
  campaign: CampaignState;               // read-only, for availability/affordability hints
  onResolve: (dispatchId: string, responseId: string) => void;
  onEnterSand: (dispatchId: string) => void;
  onClose: () => void;
}
```

- Right-hand drawer (`fixed inset-y-0 right-0 z-[60]`, `max-w-md`), backdrop click closes; **not a
  modal** — the cycle can still be advanced behind it.
- Sections/tabs: **Nations** (`source === 'nation'`) and **Court** (`source === 'character'`), each
  with a count; a card per dispatch: title, actor name + role, body, `expiresCycle` warning
  (`data-expiring` when `expiresCycle - campaign.cycle <= 1`), 2–4 response buttons using
  `worldResponseAvailability` (disabled + reason) and printing `requiresDinarii` when `> 0`.
  `arena_challenge` cards get an extra **Enter the sand** button (`onEnterSand`).
- Empty state: "No dispatch awaits the throne." Expired/lapsed state: a collapsed *Yesterday's
  dispatches* list of `recentWorldConsequences(campaign, 5)` with `consequenceNote`. Legacy state:
  `dispatches.length === 0` and no `campaign.livingWorld` ⇒ same empty state (no crash, no warning).
- Hooks: `world-inbox`, `world-dispatch-card`, `world-dispatch-response-<id>`,
  `world-dispatch-tab-nation`, `world-dispatch-tab-character`, `world-dispatch-empty`,
  `world-inbox-close`, `world-dispatch-enter-sand`.

Mount: `integrator` adds `<WorldDispatchInbox … />` beside `<CycleLedgerDigest>` (`App.tsx:3157`) and a
HUD button next to `hud-advance-cycle-btn` (`App.tsx:1456-1469`):
`hud-world-inbox-btn`, badge = `pendingWorldDispatchCount(campaign)`, visible only when
`deriveProgressionStage(campaign) !== 'vetting'` and `!demoActive`.

---

## 7. Integration contract (`integrator`) — exact insertion points

### 7.1 `types.ts` + `saveSystem.ts` + `arenaCircuitEngine.ts` (commit 1, `types-first`)

1. Add every shape from §4 to `src/game/types.ts` (interfaces only; no imports).
2. `src/game/saveSystem.ts`: import `normalizeLivingWorld` and add the single registry row
   `livingWorld: (value) => normalizeLivingWorld(value),` inside `CAMPAIGN_FIELD_NORMALIZERS`.
3. `src/game/arenaCircuitEngine.ts`: `arenaFame: counter(record?.arenaFame, 100),` inside
   `normalizeArenaRecord`.
4. `src/game/strategyEngine.ts` — `createInitialCampaign`: `livingWorld: createEmptyLivingWorld(),`.
5. Gate: `npm run lint` + `npm test` green **before** feature devs merge anything.

### 7.2 `advanceGlobalCycle` — the exact insertion (`strategyEngine.ts`)

Current tail (verified, `strategyEngine.ts:3790-3820`):

```ts
const cycled = stepMarkusTutor(stepStateSecurity( … stepInfrastructureThreats(withEnding) … ));
…
return syncApotheosisStage(stepCensus(stepDamnatio(stepMarkusLedger(cycled))));
```

Change **only** the `cycled` binding:

```ts
import { stepLivingWorld } from './livingWorld/step';
…
const cycled = stepLivingWorld(
  stepMarkusTutor(stepStateSecurity( … unchanged … )),
  {
    stage: deriveProgressionStage(withMood),
    createStandingMission: (nationId, cycle) => {
      const nation = withMood.nations.find((n) => n.id === nationId);
      return nation ? (generateStandingMissions([nation], cycle, 1)[0] ?? null) : null;
    },
  }
);
```

Why exactly here (and why it is load-bearing):
- **After** `applyEndingState` (`withEnding` is innermost): a dispatch can never flip a terminal
  ending in the same cycle; its consequences land next cycle.
- **After** every life-sim step, including `stepArenaDemand`, so C6 sees this cycle's active demand
  and C1 sees this cycle's household mood.
- **Before** the Chancery tail (`stepMarkusLedger → stepDamnatio → stepCensus → syncApotheosisStage`),
  which therefore audits the post-dispatch realm, exactly as the comment at `:3811-3819` requires.
- One line added, one import, no reordering of existing steps.

`generateStandingMissions` is exported from the same file (verified `strategyEngine.ts:235`) — no new
module edge.

### 7.3 `applyArenaOutcomePost` (arena settlement, `strategyEngine.ts`)

Inside the existing `if (outcome.victory)` block, replace the hardcoded spectacle/fervor with the
graded values and add the purse bonus + fame + boredom **after** the base settlement:

```ts
const legacy = Math.min(100, 30 + (outcome.combosTriggered ?? 0) * 8);
const grade = outcome.spectacleGrade;
const displaySpectacle = Math.max(legacy, clamp(outcome.spectacle ?? legacy, 0, 100));
// victory credit (graded when present, legacy otherwise):
const fervor = grade ? grade.fervorDelta : (outcome.combosTriggered ?? 0) * 2 + 4;
// purse bonus: appended once, only when graded (legacy fixtures pay exactly BOUT_PURSES):
dinarii: next.dinarii + (grade?.bonusDinarii ?? 0),
arenaRecord: {
  ...rec,
  crowdFervor: clamp(rec.crowdFervor + (outcome.victory ? fervor : 0), 0, 100),
  spectacleHigh: Math.max(rec.spectacleHigh, displaySpectacle),
  arenaFame: clamp((rec.arenaFame ?? 0) + (grade?.fameDelta ?? 0), 0, 100),
  crowdBoredom: clamp((rec.crowdBoredom ?? 0) + (grade?.boredomDelta ?? 0), 0, 100),
},
```
and pass `displaySpectacle` (not the raw legacy value) into `evaluateArenaDemand`. Add the bonus
**only** when `outcome.victory` and `grade` exists. `buildCombatOutcome` stays untouched.

### 7.4 `App.tsx` — handlers and state (one writer, three commits if needed)

**State:** `const [boutEvents, setBoutEvents] = useState<CombatVisualEvent[]>([]);`,
`const [spectacleLedger, setSpectacleLedger] = useState<SpectacleInterventionEntry[]>([]);`,
`const [worldInboxOpen, setWorldInboxOpen] = useState(false);`.

1. **Event accumulation.** `appendBoutEvents(next: CombatState)` =
   `setBoutEvents((prev) => [...prev, ...(next.lastActionEvents ?? [])].slice(-60))`. Call it in
   `onExecuteMove`, `onExecuteAbility`, and in `handleEndCombatTurn` for **both** staged results
   (`afterEnemy` and `executeNpcAlliesTurn(...)`). Reset to `[]` in every arena/combat launcher
   (`launchCombatMission`, `launchSpectatorArena`, `launchSpectatorBout`, `launchOwnFighterBout`,
   `launchWorldArenaChallenge`) and in `handleConcludeCombat`.
2. **Grade memo** (never recomputed elsewhere):
   ```ts
   const spectacleGrade = useMemo(
     () => (combat && combat.missionType === 'gladiator_games'
       ? gradeBout({ combat, campaign, events: boutEvents, interventions: spectacleLedger,
                     card: combat.spectatorBout })
       : null),
     [combat, campaign, boutEvents, spectacleLedger]
   );
   ```
   Pass `grade={spectacleGrade}`, `boutEvents={boutEvents}`, `spectacleLedger={spectacleLedger}` to
   `<CombatArena3D …>` (`App.tsx:2787`).
3. **Intervention handlers** mirror `handleSpectacleDose`/`handleSpectacleSabotage`
   (`App.tsx:1008-1038`), e.g.
   ```ts
   const handleUnleashBeast = useCallback((beast: 'wolf'|'lion'|'chimera') => {
     if (!combat) return;
     const res = spectacleUnleashBeast(campaign, combat, beast);
     if (!res.ok) { showToast(res.message); return; }
     audioEngine.playSealStamp();
     setCampaign(res.campaign); setCombat(res.combat);
     setSpectacleLedger((prev) => [...prev, interventionEntry('unleash_beast', combat.turn,
       SPECTACLE_INTERVENTION_COSTS[`unleash_${beast}`], res.message)]);
     showToast(res.message);
   }, [combat, campaign, showToast]);
   ```
   `handleBuyMob` and `handleVerdict` are the same shape; `handleSpectacleDose/Sabotage` additionally
   push their ledger entries (numbers unchanged).
4. **Verdict before settlement.** The verdict card lives in `CombatArena3D` and blocks nothing; the
   thumbs handler is the only way to set it, so the card always renders after the choice.
5. **`handleConcludeCombat`** (`App.tsx:970-1006`):
   ```ts
   const outcome = buildCombatOutcome(combat, campaign);
   const graded = spectacleGrade
     ? { ...outcome, spectacle: spectacleGrade.spectacle, spectacleGrade }
     : outcome;
   let next = applyCombatOutcome(campaign, graded);
   if (combat.livingWorldChallengeId) {
     next = settleArenaChallenge(next, combat.livingWorldChallengeId,
       { won: outcome.victory, spectacle: graded.spectacle ?? 0 });
   }
   // prisoner capture / battleSummary unchanged — dinariiEarned is a diff, so it now includes the bonus
   ```
   `BattleSummary` is **not** modified (its props are shared with war missions; the dinarii diff
   already reports the graded purse).
6. **Living-world handlers**:
   ```ts
   const resolveDispatch = useCallback((dispatchId: string, responseId: string) => {
     const res = respondToWorldDispatch(campaign, dispatchId, responseId, {
       stage: progressionStage,
       createStandingMission: (nationId, cycle) => {
         const nation = campaign.nations.find((n) => n.id === nationId);
         return nation ? (generateStandingMissions([nation], cycle, 1)[0] ?? null) : null;
       },
     });
     if (!res.ok) { showToast(res.message); return; }
     audioEngine.playSealStamp();
     setCampaign(res.state);
     showToast(res.message);
     if (res.launch) launchWorldArenaChallenge(res.launch);
   }, [campaign, progressionStage, showToast, launchWorldArenaChallenge]);
   ```
   New `App.tsx` imports: `generateStandingMissions` (from `./game/strategyEngine`),
   `respondToWorldDispatch`, `settleArenaChallenge`, `activeWorldDispatches`,
   `pendingWorldDispatchCount` (living-world model), `gradeBout`, and the three
   `spectacle*` verbs + `SPECTACLE_INTERVENTION_COSTS`.
   `launchWorldArenaChallenge({ challengeId, nationId, category })` mirrors `launchCombatMission`
   (stage gate via `canLaunchCombatMission`, `createCombatEncounter(nation, 'gladiator_games',
   campaign, {})`, `setCombat({ ...executeNpcAlliesTurn(encounter, campaign),
   livingWorldChallengeId: challengeId })`, `setTheater('combat')`, reset `boutEvents`/ledger).
   `onEnterSand` re-launches from an `accepted` challenge (never re-resolves the dispatch).
7. **Drawer + badge** (§6.2). Show the badge only when `deriveProgressionStage(campaign) !==
   'vetting'` and not `demoActive`.
8. **Load/autosave.** `applyLoadedPayload` (`App.tsx:509-522`) additionally resets `boutEvents` and
   `spectacleLedger` (they are transient and not in the save payload). Nothing else: `livingWorld`
   and `combat.spectacleVerdict`/`livingWorldChallengeId` are inside the persisted objects.

### 7.5 What must NOT change

1. Spectator lethality: no new death paths, the six-card toll table untouched, `recordRemains` only
   for the P4 `slay` thumbs (which never changes *who* died).
2. Demand evaluation thresholds: the floor stays `minSpectacle ≤ 30`; only the *input* becomes
   `max(legacy, graded)`.
3. The demo walkthrough (`demoWalkthrough.ts`): no edits, no auto-opening drawer/badge during demo.
4. Return-theater logic in `handleConcludeCombat` (`vetting_duel | brawl | gladiator_games → polity`,
   else `wartable`).
5. `buildCombatOutcome`, `computeAttackPreview`, `executeAbility` damage math, `createCombatEncounter`.
6. Existing `data-testid` hooks, nav labels, `progression-stage-badge`, `spectator` auto-play (must
   resolve without input), `markusBriefing` strings written by the arena settlement.

### 7.6 Explicit degradation (documented, not a bug)

| Interruption | Behaviour |
| :--- | :--- |
| Reload mid-bout | `boutEvents`/`spectacleLedger` reset ⇒ the barker restarts, the crowd re-opens from `arenaRecord`, grade loses intervention credit. Costs already paid stay paid. |
| `spectacleVerdict` already set | Survives in `CombatState`; the thumbs cannot be spent twice. |
| `livingWorldChallengeId` set, bout abandoned | Dispatch stays `accepted`; lapses at `expiresCycle` with the refuse-tier penalty. |
| `campaign.livingWorld` absent (old save) | `ensureLivingWorld` ⇒ empty container; inbox shows the empty state. |

---

## 8. File ownership map — exactly one writer per file

| File | Writer | Change |
| :--- | :--- | :--- |
| `src/game/arenaBarker.ts` | `arena-dev` | **NEW** beats + lines |
| `src/game/crowdMoodEngine.ts` | `arena-dev` | **NEW** crowd fold + verdict + stadium mapping |
| `src/game/spectacleGrade.ts` | `arena-dev` | **NEW** grade bands, purse, fame, deltas |
| `src/game/spectacleInterventions.ts` | `arena-dev` | EDIT: 3 verbs, costs, availability, ledger helpers |
| `src/game/arenaBarker.test.ts` | `arena-dev` | **NEW** |
| `src/game/crowdMoodEngine.test.ts` | `arena-dev` | **NEW** |
| `src/game/spectacleGrade.test.ts` | `arena-dev` | **NEW** |
| `src/game/spectacleInterventions.test.ts` | `arena-dev` | EDIT: new cases appended |
| `src/components/CombatArena3D.tsx` | `arena-dev` | EDIT: barker, meter, verdict card, controls, finisher hold, dock |
| `docs/arena-breeding-gambling.md` | `arena-dev` | EDIT: presentation, grades, verbs, camera claim |
| `src/game/arenaDocParity.test.ts` | `arena-dev` | EDIT: grade-table parity |
| `src/game/livingWorld/model.ts` | `world-dev` | **NEW** core |
| `src/game/livingWorld/step.ts` | `world-dev` | **NEW** cycle step |
| `src/game/livingWorld/nationAgency.ts` | `world-dev` | **NEW** N1/N2/N5 |
| `src/game/livingWorld/characterAgency.ts` | `world-dev` | **NEW** C1/C2/C6 |
| `src/game/livingWorldModel.test.ts` | `world-dev` | **NEW** (flat: the runner glob is `src/game/*.test.ts`) |
| `src/game/livingWorldNations.test.ts` | `world-dev` | **NEW** |
| `src/game/livingWorldCharacters.test.ts` | `world-dev` | **NEW** |
| `src/game/livingWorldSave.test.ts` | `world-dev` | **NEW** |
| `src/components/WorldDispatchInbox.tsx` | `world-dev` | **NEW** |
| `docs/living-world-dispatches.md` | `world-dev` | **NEW** guide |
| `src/game/types.ts` | `integrator` | **frozen** after commit 1 |
| `src/game/saveSystem.ts` | `integrator` | 1 row + import |
| `src/game/arenaCircuitEngine.ts` | `integrator` | 1 line (`arenaFame`) |
| `src/game/strategyEngine.ts` | `integrator` | 4 hunks (initial field, step, arena grading, deps) |
| `src/App.tsx` | `integrator` | wiring only |
| `docs/gameplay-complete-guide.md` | `integrator` | §III pointer + §VIII bullet |
| `docs/feature-overview-good-and-evil.md` | `integrator` | feature-ledger rows |
| `DOCUMENTATION.md` | `integrator` | guide row + stage clauses |
| `src/game/docParityRegistry.ts` | `integrator` | rows for quoted numbers |
| `package.json` | — | **no change** (tests stay flat) |

**Hard rule:** a feature dev who needs a `types.ts` change messages `integrator` with a one-line diff;
they never open a central file. `boutEvents`/ledger are App state, so `arena-dev` needs only its props.

---

## 9. Acceptance criteria (testable)

### 9.1 Arena

| # | Criterion | Test |
| :-- | :--- | :--- |
| A-1 | Barker lines are derived only from structured events; identical `(combat, campaign, events, ledger, card)` ⇒ byte-identical feed across runs and across `structuredClone`. | `arenaBarker.test.ts` |
| A-2 | No two adjacent lines share `kind` or `text`; `first_blood` fires once per bout; `lull` only on a damage-free turn and at most once per 2 turns; `kill` precedes `card_close`; `finisher` requires the target below 20 % HP. | `arenaBarker.test.ts` |
| A-3 | A legacy `CombatState` with no `lastActionEvents` yields `[card_open]` and never throws. | `arenaBarker.test.ts` |
| A-4 | `deriveCrowd` is a single fold: the result at event prefix *n* equals the incremental `stepCrowd` at *n*; all three meters stay in `[0,100]`, `peakFervor ≥ fervor`, and `stadiumFervor ∈ [0,1]`. | `crowdMoodEngine.test.ts` |
| A-5 | Verdict bands match §5.1 at their boundaries (74/75, 54/55, 39/40, 59/60) and bloodlust gates `baying`. | `crowdMoodEngine.test.ts` |
| A-6 | Grade bands match the doc table at 39/40/59/60/79/80/91/92. | `spectacleGrade.test.ts` + `arenaDocParity.test.ts` |
| A-7 | On a victory with 0 combos the graded spectacle is **≥ 30** (demand floor preserved) and `spectacle = max(legacy, weighted)`. | `spectacleGrade.test.ts` |
| A-8 | `bonusDinarii = round(purse × (mult − 1))` and is **≤ 0.35 × purse**; `0` on defeat. | `spectacleGrade.test.ts` |
| A-9 | A synthetic `CombatOutcome` **without** `spectacleGrade` pays exactly the fixed `BOUT_PURSES` and credits legacy fervor — every existing parity test stays green. | `arenaDocParity.test.ts` (unchanged rows) |
| A-10 | Verdict card renders before settlement with `data-grade`/`data-spectacle`/`data-purse-bonus`, and `combat-conclude` is reachable within 1.6 s. | E2E smoke |
| A-11 | Each intervention enforces cost, once-per-bout, phase, and a deterministic refusal message; `chant` clamps AP at `maxAp`; `unleash` spawns one `faction:'enemy'` unit with an id that never collides with `enemy_*`. | `spectacleInterventions.test.ts` |
| A-12 | `verdict` refuses before `phase === 'victory'`, refuses a second time, never mutates `combat.phase`, and `spare` grants no suspicion relief under a sadistic Imperator. | `spectacleInterventions.test.ts` |
| A-13 | Finisher hold ≤ 1.2 s and is skipped entirely under `prefersReducedMotion()` or software WebGL. | component review + E2E smoke |
| A-14 | Camera/pause/speed live in the spectacle header; auto-play still resolves a card with zero input. | E2E smoke |

### 9.2 Living world

| # | Criterion | Test |
| :-- | :--- | :--- |
| W-1 | Two `stepLivingWorld` calls on identical campaigns (same `seq`) produce deep-equal `livingWorld`. | `livingWorldModel.test.ts` |
| W-2 | At most one nation + one character dispatch per cycle; `MAX_PENDING`/`MAX_ACTIVE_TOTAL`/`MAX_HISTORY` hold; `seq` advances only on creation. | `livingWorldModel.test.ts` |
| W-3 | N1/N2/N5 and C1/C2/C6 each generate only when their stage gate and eligibility hold (no nation dispatch at `citizen`; no C6 before `magistrate`). | `livingWorldNations/Characters.test.ts` |
| W-4 | Every dispatch has 2–4 responses; `worldResponseAvailability` blocks an unaffordable reply; `respondToWorldDispatch` rejects it *and* returns the unchanged campaign. | `livingWorldModel.test.ts` |
| W-5 | Each response applies its delta exactly once: a second identical call returns `ok:false` and a state deep-equal to the first result. | `livingWorldModel.test.ts` |
| W-6 | N5 war severs **exactly** the player routes touching both belligerents unless a side is backed, and backing a side keeps that side's route active. | `livingWorldNations.test.ts` |
| W-7 | Unanswered dispatches lapse at `expiresCycle` with the lapse delta applied once, land in history, and never touch `dinarii`. | `livingWorldModel.test.ts` |
| W-8 | C6 `accept` returns exactly one `launch` intent, marks `status:'accepted'`; `settleArenaChallenge` twice settles once; an accepted challenge that expires pays the refuse-tier penalty once. | `livingWorldCharacters.test.ts` |
| W-9 | C2 bond math: `back_a` shifts both agents by the documented deltas and the bond by −15; a missing agent makes the dispatch lapse without a throw. | `livingWorldCharacters.test.ts` |
| W-10 | Old save without `livingWorld` loads; `normalizeLivingWorld` is total on `null`/`[]`/`'x'`/NaN-bearing objects, drops unknown kinds, de-dupes ids, clamps every number, and is idempotent. | `livingWorldSave.test.ts` |
| W-11 | `createInitialCampaign` contains a pristine `livingWorld`, so `saveSystem.test.ts` canonical-key parity passes with no test edit; a save/load round-trip is deep-equal. | `livingWorldSave.test.ts` |
| W-12 | No NaN reaches `dinarii`, `dominance`, `relations[].value`, `bonds[].value`, `arenaRecord.crowdFervor` after any response, lapse, or corrupt-save load. | `livingWorldModel.test.ts`, `livingWorldSave.test.ts` |
| W-13 | `stepLivingWorld` runs after `applyEndingState`: a dispatch resolved in cycle *n* cannot change `endingReached` in cycle *n*. | `livingWorldModel.test.ts` (`advanceGlobalCycle` fixture) |
| W-14 | The inbox mounts as a drawer, opens from the HUD badge, resolves a card, and shows the empty/legacy state; no new theater appears in `nav-tab-*`. | E2E smoke |

---

## 10. Test plan (exact files)

All new unit tests are **flat** in `src/game/` because `package.json` runs
`tsx --test src/game/*.test.ts` — a test inside `src/game/livingWorld/` would silently never run
(verified). No `package.json` change.

| File | Status | Must contain |
| :--- | :--- | :--- |
| `src/game/arenaBarker.test.ts` | NEW | A-1…A-3; ordering; cap/priority truncation |
| `src/game/crowdMoodEngine.test.ts` | NEW | A-4, A-5; intervention deltas; corrupt-event no-throw |
| `src/game/spectacleGrade.test.ts` | NEW | A-6…A-8; legacy fallback; determinism |
| `src/game/spectacleInterventions.test.ts` | EDIT | A-11, A-12 appended; existing dose/sabotage cases untouched |
| `src/game/arenaDocParity.test.ts` | EDIT | parse the new **Spectacle Grades** table and assert every row against `SPECTACLE_GRADES`; assert the prose still says cards pay `paid` in the Card Outcomes table |
| `src/game/livingWorldModel.test.ts` | NEW | W-1, W-2, W-4, W-5, W-7, W-12, W-13 |
| `src/game/livingWorldNations.test.ts` | NEW | W-3 (nation half), W-6; N1 determinism/affordability/`casusBelli`; N2 single mission emission; N5 seeding/cooldown/mediate/auto-peace |
| `src/game/livingWorldCharacters.test.ts` | NEW | W-3 (character half), W-8, W-9; C1 archetype mapping; C6 refuse penalty |
| `src/game/livingWorldSave.test.ts` | NEW | W-10, W-11; `normalizeCampaign` round-trip; unknown-kind drop |
| `src/game/saveSystem.test.ts` | **no change** | parity holds because the initial campaign carries a pristine container |
| `src/game/combatEngine.test.ts`, `arenaCircuitEngine.test.ts`, `gladiatorRewards.test.ts`, `docParityRegistry.test.ts`, `docs.test.ts` | **must stay green unchanged** | regression gate |

**Doc-parity updates (`arena-dev`):** `docs/arena-breeding-gambling.md` gains a table whose header
text is **`Spectacle Grades`** (do not use "Card outcome" — `tableRows()` matches on header text) with
columns `Grade | Spectacle | Purse multiplier | Fame | Fervor` and rows matching `SPECTACLE_GRADES`
exactly; `arenaDocParity.test.ts` parses it and compares to `gradeForSpectacle`. The existing **Card
Outcomes** table keeps the literal `paid` cells (`arenaDocParity.test.ts:126` compares
`purseCell === 'paid'`), so the multiplier is documented in prose, not in a new column.

**Verification commands (implementers):**

```bash
npm run lint
./node_modules/.bin/tsx --test src/game/arenaBarker.test.ts src/game/crowdMoodEngine.test.ts \
  src/game/spectacleGrade.test.ts src/game/spectacleInterventions.test.ts
./node_modules/.bin/tsx --test src/game/livingWorldModel.test.ts src/game/livingWorldNations.test.ts \
  src/game/livingWorldCharacters.test.ts src/game/livingWorldSave.test.ts
npm test
node tests/e2e/run-e2e.mjs --tier=2 --filter="arena|Gladiator|Arena|Dispatch" --swiftshader --json=tmp/e2e-arena.json
```

**E2E smoke expectations** (one filtered tier, ≈2–4 min): every existing arena test still passes; a
Beast Hunt spectacle shows ≥1 `[data-testid="barker-line"]` and a `[data-testid="crowd-meter"]`; the
verdict card `[data-testid="spectacle-verdict"]` exists before `combat-conclude`; at `magistrate`,
`[data-testid="hud-world-inbox-btn"]` opens `[data-testid="world-inbox"]` with at least one
`world-dispatch-card` and 2–4 `world-dispatch-response-*` buttons. No new E2E file this sprint
(deferred: adding assertions to `tests/e2e/arena-visual-capture.mjs` and one dispatch tier test).

---

## 11. Docs plan ("docs are gameplay")

| # | Document | Owner | Change |
| :-- | :--- | :--- | :--- |
| D-1 | `docs/arena-breeding-gambling.md` | `arena-dev` | §II.1 **Battle Presentation**: name the *praeco*, the beat set, the finisher hold + reduced-motion fallback. §II.1 **"The Amphitheatrum Bowl & the Sovereign's Hand"**: make the camera claim true (presets now in the spectacle HUD), add pause/1×/2×, add the three new verbs with costs/cooldowns in a table. **Card Outcomes** prose: "fixed purse × grade multiplier (×1.00–×1.35, capped +35 %)". New **Spectacle Grades** table. Demand paragraph: victory credits `max(30 + 8 × combos, graded spectacle)` so the `≤ 30` floor still passes. Document `arenaFame` and `arenaRecord.crowdBoredom` semantics (currently unused/undocumented). |
| D-2 | `docs/living-world-dispatches.md` | `world-dev` | **NEW guide**: one H1, no images, no `$$`/LaTeX, no retired names, links only to existing guides. Contents: the six dispatch kinds, the response economy, the caps/expiry/lapse rule, relation & bond ledgers, the inbox, what chains (war → routes, refuse → raid bias, challenge → bout), determinism and save-safety. Every quoted number must be the engine's constant. |
| D-3 | `docs/gameplay-complete-guide.md` | `integrator` | §III (**Council Theater & Imperial Audience Hall**) a ~4-sentence "Living World Dispatches" pointer linking D-2; §VIII (**Global War Table**) one bullet for nation dispatches / foreign wars. **No duplicated numbers** — link to D-2. |
| D-4 | `docs/feature-overview-good-and-evil.md` | `integrator` | §II feature-ledger rows: nation dispatches, character dispatches, arena spectacle grade. Link to D-1/D-2 and avoid quoting numbers (the ethical tuples there are pinned by `docs.test.ts`). |
| D-5 | `DOCUMENTATION.md` | `integrator` | §II Archive Band II row for `docs/living-world-dispatches.md` (the `docs.test.ts` directory assertion **requires** it); one clause in the §III Stage 3 bullet (Arena: praeco, crowd mood, grade, thumbs) and Stage 2/3 (dispatches from `citizen`/`magistrate`). |
| D-6 | `src/game/docParityRegistry.ts` | `integrator` | One row per duplicated volatile tuple: `arena-spectacle-grades` (doc D-1, owner `src/game/spectacleGrade.ts`), `arena-intervention-costs` (owner `src/game/spectacleInterventions.ts`), `living-world-caps` if D-2 and D-3 both quote 3/8/20/2 (otherwise link instead). |
| D-7 | `src/game/arenaDocParity.test.ts` | `arena-dev` | The **Spectacle Grades** parse + comparison (§10). |
| D-8 | `DOCUMENTATION.md` §IV contract sentence | `integrator` | Append the new registry row ids to the list it names. |

Docs obligations that will fail `npm test` if forgotten: the `docs.test.ts` directory row for D-2, one
H1 per exposed doc, no `$$`, every `docs/*.md` reference must exist, no self-links, and the numeric
tuple list (our changes touch none of the pinned tuples — the lethal-spectacle tuple, Divus ladder and
Skill Point cadence keep their literals; if the verdict-card `slay` tuple is ever written into
`DOCUMENTATION.md`, add a registry row instead).

---

## 12. Risk register, rollback and cut order

| # | Risk | Likelihood / impact | Mitigation |
| :-- | :--- | :--- | :--- |
| R1 | **`App.tsx` wiring is the critical path**: ~10 hunks (event accumulation, ledger, grade memo, 4 handlers, challenge launch/settle, drawer, badge, load reset) in a 3.4 k-line single-writer file shared with a 5.3 k-line `PolityView`. | High / High | Three sequential integration commits, each green (`types-first`; living world; arena grading). Only `integrator` opens the file. Everything else is a component/engine file. |
| R2 | **Save-shape drift** (`CAMPAIGN_FIELD_NORMALIZERS` is `Record<keyof CampaignState, …>`; `normalizeArenaRecord` returns `Required<ArenaRecord>`). | Medium / High (bricks saves) | Commit 1 lands types + both normalizer rows + `createInitialCampaign` together; `npm test` gate before feature merges; `normalizeLivingWorld` total-by-construction with a corrupt-input test. |
| R3 | **Ordering regression in `advanceGlobalCycle`** (ending / Chancery invariants). | Medium / High | One wrapper around the existing `stepMarkusTutor(...)` binding; a test asserts an ending cannot move in the same cycle; no other step reordered. |
| R4 | **Arena purse / doc parity break** (`arenaDocParity.test.ts:126` expects exactly the fixed purse; `gladiatorRewards.test.ts:216` expects the 30 floor). | Medium / High | Grade fields are optional; settlement adds the bonus only when `spectacleGrade` exists; `spectacle = max(legacy, weighted)`; new doc table instead of a new column in the pinned table. |
| R5 | **Auto-play / timing regressions** in E2E (spectacle must resolve unattended; `combat-conclude` reachability). | Medium / Medium | Timer predicate adds `&& !paused && !intro && !holdActive` with `paused` defaulting to running; hold ≤ 1.2 s; software-GL and reduced-motion skip both hold and dolly. |
| R6 | **Determinism drift** (module-level counters, `Math.random` in a graded path). | Low / High | `hashString32`/`roll01` only; no `arenaEnvironment` RNG feeds a number; `undertakerEngine.recordRemains` keeps its module counter (existing wart) so tests assert remains **count/name/cause**, never the id. |
| R7 | **E2E stage-unlock trick breaks** (`app-driver.mjs` edits saved campaign JSON and relies on normalization/office closure/nav labels). | Low / High (every tier) | No new required campaign field, no nav label changes, no new auto-opening modal; the drawer is opt-in; `progression-stage-badge`/`nav-tab-*` untouched. |
| R8 | **Two writers on `docs/arena-breeding-gambling.md`** (arena numbers + C6) | Low / Medium | `arena-dev` is the sole writer of D-1; `world-dev`'s C6 section lives in D-2 and links to D-1 without quoting numbers. |
| R9 | **Scope creep** — the audits' 12 dispatch kinds and 8 proposals. | High / Medium | §2.2 lists every deferred item by name; a dispatch kind not in §4.2 does not exist this sprint (normalizer drops it). |

**Rollback / cut order** (cut from the bottom; stop at the first red gate):
1. Interventions A5 (`spectacleUnleashBeast`/`BuyMob`/`Verdict`) → **costs 2 h**, `spectacleGrade` then
   ignores verdict/intervention credit, and `CombatState.spectacleVerdict` becomes dead but harmless.
2. Finisher hold A4-lite.
3. C6 arena challenge W3-C6 → accept/launch/settle plumbing is the only combat-adjacent wiring; the
   other five dispatch kinds stand alone.
4. N5 inter-nation war → keeps N1/N2 (relations still seeded, unused).
5. God forbid: crowd meter A2 → the barker and grade still ship (grade falls back to `legacy` if
   `deriveCrowd` is stubbed at `INITIAL_CROWD`), but do **not** ship the barker without the panel.
6. Never cut: the `types.ts`/`saveSystem` normalizer commit, the barker, the grade, the inbox.

---

## 13. Out of scope and open decisions

### 13.1 Out of scope (unchanged by this sprint)

Betting on bouts; crowd damage modifiers; any change to `computeAttackPreview`/`executeAbility` damage;
new theaters, sub-tabs, or routes; new dependencies; LLM/network calls; `combatEngine.ts` edits;
`createCombatEncounter` options; `PolityView.tsx` edits; the demo walkthrough; `package.json`;
`SAVE_SCHEMA_VERSION`; nation economy simulation; per-nation LLM dialogue; real-time 3D agents on the
map; `docs/plans/**` registration in `DOCUMENTATION.md` (nested, outside `docs.test.ts`).

### 13.2 Open decisions — each has a committed default (no critical-path TBDs)

| # | Decision | Default taken |
| :-- | :--- | :--- |
| 1 | Crowd affects damage? | **No.** Settlement + visuals only (audit Q1). |
| 2 | Grade applies to ridicule cards? | **Yes, one formula, capped +35 %** (Q2). |
| 3 | Is `arenaFame` a new meter? | **Yes**, `ArenaRecord.arenaFame` 0–100, distinct from `crowdFervor` (Q3). |
| 4 | Does `spare` buy suspicion relief? | **Only under a non-sadistic Imperator** (Q4). |
| 5 | Barker volume | **Curated feed, 4 visible lines, no adjacent repeat** (Q5). |
| 6 | Persist pause/speed? | **`localStorage` only**, never campaign state (Q6). |
| 7 | Verdict card before or after settlement? | **Before**, in the arena; `BattleSummary` untouched (Q7). |
| 8 | Can the mob kill outside the toll table? | **Never** (Q8). |
| 9 | When do dispatches start? | Nations at `magistrate`, characters at `citizen`, C6 at `magistrate` (audit Q1). |
| 10 | Expiry penalty | Lapse delta per kind, **never a treasury seizure** (audit Q3). |
| 11 | Can a dispatch set an ending? | **No**; effects land next cycle (§7.2). |
| 12 | Deterministic text or LLM? | **Deterministic templates**; LLM rewrite is a later, optional flavour layer. |
| 13 | Opt-out toggle? | **No toggle**; let it lapse. |
| 14 | Schema bump? | **No**; optional field + normalizer row only. |
| 15 | Anonymous `stepInfrastructureThreats` vs N2 | **Both run this sprint** (deferred conflict resolution): N2 names a culprit, the anonymous threat keeps its existing cadence. Superseding it is next sprint's call — deleting it now would silently lower difficulty. |
| 16 | Where do test files live? | **Flat `src/game/*.test.ts`**; no `package.json` change. |
| 17 | Do dispatches appear in the Cycle Digest? | **Not this sprint**; inbox history + `consequenceNote` is the surface. |
| 18 | Does the inbox auto-open? | **No** — badge only. A modal takeover would break the E2E boot chain and the demo. |

---

## Appendix A — audit corrections verified against the code

| Claim | Verified reality | Spec consequence |
| :--- | :--- | :--- |
| Audit 02 §C2: "one has `ambition ≥ 55`" | `AutonomousAgent.ambition` is `string \| undefined` (`types.ts:1352`), not numeric | C2 uses `affinity < 30 \|\| loyalty < 60` instead (§5.2) |
| Audit 02 Appendix: tests may live in `src/game/livingWorld/*.test.ts` | `package.json` script is `tsx --test src/game/*.test.ts` (no recursion) | all five new living-world tests are flat (§10) |
| Audit 01 P2: "`normalizeArenaRecord` is `Required<ArenaRecord>`" | confirmed (`arenaCircuitEngine.ts:284-298`) | `arenaFame` must be added there or lint fails (§4.4) |
| Audit 01 §5.3: `App` computes the grade | `handleConcludeCombat` is at `App.tsx:970-1006` and rebuilds the outcome itself | the grade memo keys on `[combat, campaign, boutEvents, spectacleLedger]` and the same `buildCombatOutcome` inputs, so card and purse agree (§7.4) |
| Arena audit P1: "beats from the existing event stream" | `CombatState.lastActionEvents` holds **only the last action**, not the bout | the stream is accumulated in `App` (`boutEvents`, cap 60) and passed to the component; the three engines stay pure over it (§6.1, §7.4) |
| `hashString` "already imported by spectacleInterventions" | true — from `beastLabEngine.ts:27`; `npcDisposition`'s copy is **not** exported | livingWorld ships its own 10-line `hashString32`/`roll01` so the module graph stays `livingWorld → types` only (§3.7) |
| Audit 02 §6.1: `LivingWorldState` in `livingWorld/types.ts` with a type-only two-way import | workable but unnecessary | every shared interface is defined **directly in `types.ts`**, so `livingWorld` imports types only and `types.ts` imports nothing (§4) |
| `arenaRecord` is always present | `createInitialCampaign` does **not** set it (only `gladiatorWins: 0`); `saveSystem` normalizes it to an object | living-world arena deltas spread a local 4-field default when absent; no arena-engine import (§5.2) |
| Audit 02 §3 matrix "no `NationRelation`" | confirmed; `TradeRoute.active` is the only route switch, and `advanceGlobalCycle` never re-activates a route | N5 severs *and* its auto-peace restores via `set_trade_route` commands (§5.2) |

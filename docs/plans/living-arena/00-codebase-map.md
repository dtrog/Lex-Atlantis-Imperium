# 00 · Codebase Map & Playability Baseline — Living Arena Sprint

> **STATUS: PARTIAL / IN PROGRESS** — saved at a user-requested pause checkpoint.
> Verified content below is derived from reading the repo and from a full lint/test/build run.
> Sections flagged **IN PROGRESS** are placeholders with the gaps named, not finished analysis.
> Owner: cartographer (task t1). Do not treat this file as a green light to skip the flagged reads.
>
> Safe to add: this file lives under `docs/plans/living-arena/`. The docs-parity tests only scan
> **top-level** `docs/*.md` (`src/game/docs.test.ts:7-14` uses a non-recursive `readdirSync`), so a
> nested plan file does **not** need a row in `DOCUMENTATION.md` and does not trip `npm test`.

---

## 0. Checkpoint status

| Area | State |
| :--- | :--- |
| `CLAUDE.md`, `README.md`, `DOCUMENTATION.md`, docs map | Read |
| `src/App.tsx` state, router, stage gating, combat handlers, cycle advance | Read |
| `src/game/types.ts` (screen/theater/stage, CombatState, CampaignState, ArenaRecord) | Read |
| `src/game/strategyEngine.ts` — `advanceGlobalCycle`, `applyCombatOutcome` chain | Read |
| `src/game/combatEngine.ts` — encounter creation, turns, outcome | Read |
| `src/game/saveSystem.ts` — versioning, normalizers, migrations, payloads | Read |
| `src/game/progressionGuide.ts` / `actionGating.ts` — stage gates | Read |
| `docs.test.ts` / `docParityRegistry.ts` — doc parity contract | Read |
| E2E harness (`run-e2e.mjs`, `app-driver.mjs`, `cdp-client.mjs`) | Read (not executed) |
| Baseline commands (`lint`, `test`, `build`) | **Run — pass** |
| `CombatArena3D.tsx` — spectacle/crowd presentation | Read (runtime path, not full 3,030 lines) |
| `ImperiumWorld3DView.tsx` — 3D world, software-GL throttle | Skimmed |
| `WarTableView.tsx`, `CouncilView.tsx` | **IN PROGRESS** — only prop surfaces and mounts read |
| `world3d/worldSimulators.ts`, `scene3d/arenaEnvironment.ts` | Skimmed (public API only) |
| Existing nation/NPC agency audit for sprint goal #2 | **IN PROGRESS** — see §5.1 gaps |
| 5 friction points with line evidence | Done (§10) |
| E2E suite actually executed | **Not run** — only unit/build baseline; E2E costs minutes and the pause landed first |

**Remaining work to finish this map:** deep read of `WarTableView`/`CouncilView` (props + what they
mutate), an audit of existing nation/named-character agency engines (`operativeEngine`,
`diplomacyEngine`, `newsEngine`, `npcDisposition`, `npcSentiment`, `autonomousAgents`) for sprint
goal #2, and one E2E tier run (`--tier=3 --swiftshader`) to record real E2E pass counts.

---

## 1. How to run and verify

All commands from repo root. Node 20+, deps already installed (`node_modules` present).

| Command | What it does | Baseline |
| :--- | :--- | :--- |
| `npm run dev` / `npm start` | Express + Vite middleware on port 3000 (`server.ts` via `tsx`, no compile step) | not started (task forbids long-lived server) |
| `npm run lint` | `tsc --noEmit` over client + server + engines | **PASS, exit 0, 0.76 s** |
| `npm test` | `tsx --test src/game/*.test.ts` (node:test) | **PASS 958/958, 0 fail, 3.78 s** (`real 3.96 s`), 100 test files |
| `npm run build` | `vite build` → `dist/` (+ copies `src/assets`) | **PASS, 0.87 s**, 162 modules, JS 2,529.58 kB (gzip 709.50 kB), CSS 120.17 kB (gzip 22.27 kB), chunk-size warning only; `dist/` = 125 MB because assets are copied |
| Single unit test | `./node_modules/.bin/tsx --test src/game/combatEngine.test.ts` | — |
| Filter by test name | add `--test-name-pattern "flanking"` | — |
| E2E, one tier | `node tests/e2e/run-e2e.mjs --tier=3 --swiftshader` | not run |
| E2E, focused | `node tests/e2e/run-e2e.mjs --tier=2 --filter=arena --swiftshader --json=tmp/e2e.json` | not run |
| E2E with rebuild | append `--build` | not run |

**Unit-test naming contract:** only `src/game/*.test.ts` is collected. A test placed in
`src/game/foo/bar.test.ts` or `src/components/*.test.ts` silently never runs.

**What is safe to run concurrently**
- `npm run lint`, `npm test`, and a single `npm run build` are independent readers and can run in
  parallel (all were run sequentially for timing; they do not share writable state except `dist/`).
- **Do not** run two builds at once: `vite build` writes `dist/`, and `dist/src/assets` is a
  recursive copy (`vite.config.ts:18-32`). Concurrent builds can interleave the copy.
- **Do not** run `run-e2e.mjs --build` concurrently with `npm run build`: the driver shells out to
  `npm run build` itself (`app-driver.mjs:72-84`).
- E2E uses an **ephemeral port** (`app-driver.mjs:86-99`) and its own headless Chrome, so it does not
  fight a dev server on 3000 — but it is CPU-heavy and WebGL tests can time out when a build or
  another Chrome is saturating the machine.
- `npm run dev` on 3000 collides with a second dev server; nothing else uses 3000.

**Concurrency note for agents:** `src/components/PolityView.tsx` (5,349 lines) and `src/App.tsx`
(3,419 lines) are the two most likely merge-conflict sites in this repo. Two agents editing
`App.tsx` in the same window will overwrite each other; the team should treat `App.tsx` as a
single-writer file (see §9).

---

## 2. Architecture map

### 2.1 Process shape
- **One server, two hats.** `server.ts` (2,582 lines, ~118 KB) holds every `/api/*` route, the
  multi-LLM failover plumbing, rate limiting, and (dev) Vite middleware / (prod) static `dist/`.
  21 API routes + SPA catch-all `app.get('*')`. Key routes: `/api/chat`, `/api/audience`,
  `/api/docs`, `/api/architect-propose`, `/api/swarm-deliberate`, `/api/llm-config`,
  `/api/geopolitics-news`, `/api/vetting-questions`.
- **Client never holds keys.** Provider selection goes through `GET/POST /api/llm-config`; all LLM
  calls fail over through `src/game/llmFailoverRouter.ts`; refusals are re-framed by
  `src/game/llmReframe.ts` with a deterministic "Oblivious Oracle" fallback.
- **Determinism boundary:** every strategic/fiscal/combat rule is plain TypeScript under
  `src/game/`, zero React imports. LLM text is flavour, never a numeric authority.

### 2.2 Client state ownership — `src/App.tsx`
`App` is the campaign shell. It owns, in `useState`:
- `screen: GameScreen` (`'title' | 'customize' | 'playing' | 'paused' | 'gameover'`) — `types.ts:1`,
  state at `App.tsx:359`.
- `theater: ActiveTheater` — `types.ts:10-19` (`polity | world3d | wartable | combat | council |
  codex | skills | armory`), state at `App.tsx:360`.
- `campaign: CampaignState` — `types.ts:2092`, initialized from
  `createInitialCampaign(DEFAULT_PROFILE)` at `App.tsx:361` (`DEFAULT_PROFILE` at `App.tsx:276-283`).
- `combat: CombatState | null` — `types.ts:1570-1606`, state at `App.tsx:371`.
- `extraLaws: ImperialLaw[]` and `generatedMissions` — LLM-authored additions persisted alongside
  the campaign (`App.tsx:402-403`).
- Plus ~40 UI-only modal/ceremony flags (`ritePrompt`, `cycleDigest`, `cyclePreflight`,
  `battleSummary`, `imperator...`, demo-walkthrough state).

**Rule:** screens and views are pure props-in / callbacks-out. `App` applies engine functions to
`campaign`/`combat` and passes the results down. Views never own campaign state.

### 2.3 Theater router and stage gating
Two orthogonal gates:

1. **Stage (progression).** `deriveProgressionStage(campaign)` (`progressionGuide.ts:132-176`)
   computes `vetting → citizen → magistrate → domus → hegemon` from *live state* — vetting
   completion, highest held office rank, dominance, cycle, spouse/heirs/courtship. It deliberately
   never trusts the persisted `campaign.progressionStage` field.
2. **Theater access.** `getAllowedTheatersForStage(stage, hasActiveCombat)`
   (`progressionGuide.ts:178-198`) is the single source of the nav:
   - `vetting` → `polity, codex`
   - `citizen` → `polity, skills, armory, codex`
   - `magistrate`/`domus`/`hegemon` → `polity, world3d, wartable, council, codex, skills, armory`
   - `combat` is appended **only** when `Boolean(combat)` is true.

   Sub-tabs are gated separately (`getAllowedPolitySubTabsForStage`, `progressionGuide.ts:220-234`):
   `vetting` → none; `citizen` → overview/citizens/offices/chronicle; `magistrate` adds `arena`;
   `domus` adds `lineage`; `hegemon` adds `swarm` and `culturae`.

**Enforcement points**
- Nav is built from `allowedTheaters` (`App.tsx:1203`, nav at `1418-1430`) — stage-locked surfaces
  are omitted from the DOM, not merely disabled.
- A clamping effect forces the player back to `polity` if the current theater becomes illegal
  (`App.tsx:450-454`), e.g. after a stage change or a load.
- Every combat launch passes `canLaunchCombatMission` (`actionGating.ts:147-181`) unless the demo
  walkthrough is running: a vetting duel is always allowed; at `vetting` nothing else is; a brawl
  is always allowed once citizen; at `citizen`, arena/siege/assassination are locked until
  `highestHeldRank ≥ 2` or 26% dominance.
- Feature-level gate: `canAccessStageFeature` (`progressionGuide.ts:236+`) — used for
  `advance_cycle` (`App.tsx:1456`) and stage-gated actions in `actionGating.ts`.

**Render switch** (all in `App.tsx` `main`): `polity` 1483, `world3d` 2520, `wartable` 2534,
`combat` 2786, `council` 2846, `codex` 2960, `skills` 2993, `armory` 3003. Overlays mount at the
end: `BattleSummary` 3179, save modal 3115, rite/cycle overlays earlier.

### 2.4 One-engine-per-domain layout (`src/game/`, 185 files, 100 with tests)
| Domain | Engine | Notes |
| :--- | :--- | :--- |
| Campaign core, economy, laws, cycle | `strategyEngine.ts` (3,820) | `createInitialCampaign`, `advanceGlobalCycle`, `applyCombatOutcome`, ~80 action reducers |
| Tactical combat | `combatEngine.ts` (3,019) | encounter creation, AP turns, combos, outcome |
| Polity / offices / autonomous citizens | `polityEngine.ts` (2,319) | `stepAutonomousPolity` runs inside the cycle |
| Life sim / family / household | `lifeSimEngine.ts` (2,181) | spouse, heirs, slaves, market |
| Save/load + repair | `saveSystem.ts` (1,789) | versioning, normalizers, migrations |
| Swarms | `swarmEngine.ts` (1,734) | BFT consensus + overwatch |
| Arena circuit / Imperator demand | `arenaCircuitEngine.ts` (424) | `stepArenaDemand`, `evaluateArenaDemand` |
| Spectacle interventions | `spectacleInterventions.ts` (268) | dose/sabotage during a card |
| Diplomacy / foreign ops | `diplomacyEngine.ts` (584) | tech, infiltration, coups |
| Named NPC disposition | `npcDisposition.ts`, `npcSentiment.ts`, `operativeEngine.ts` | small, pure |
| Shared shapes | `types.ts` (2,460) | every persisted interface |
| Demo walkthrough | `demoWalkthrough.ts` (2,098) | 24-step deterministic showcase |

UI counterparts: `src/components/` (55 entries). Biggest: `PolityView` 5,349, `CombatArena3D` 3,030,
`ImperiumWorld3DView` 2,387, `WarTableView` 1,707, `CouncilView` 1,702. 3D layers are split into
canvas components + plain-TS simulators under `components/world3d/` (1,045) and `components/scene3d/`
(`rigFactory` 2,006, `actorAnimator` 2,345, `combatVfx3d` 1,494, `arenaEnvironment` 2,035).

**Where new work belongs**
- New rules/numbers → new pure module in `src/game/` + colocated `*.test.ts`.
- New screen/panel → `src/components/`, mounted by `App.tsx` behind a theater or modal flag.
- Save-shape change → `types.ts` + `saveSystem.ts` normalizer row (+ migration only if it cannot be
  inferred by normalization).
- Docs → the owning guide in `docs/` + a row in `DOCUMENTATION.md` + a doc-parity row if numbers
  are duplicated.

---

## 3. State and save model

### 3.1 Persistence surface
- **Where:** `localStorage`. Archive key `lex_atlantis_imperium_slots_v2`; legacy autosave key
  `lex_atlantis_imperium_save_v2`; 6 manual slots + `autosave` (`saveSystem.ts:35-38`).
- **Schema:** `SAVE_SCHEMA_VERSION = 3`, `MIN_SUPPORTED_SAVE_VERSION = 1`
  (`saveSystem.ts:51-53`). A save is an envelope: `{ version, savedAt, label, campaign, combat,
  theater, extraLaws }` (`saveSystem.ts:61`).
- **API:** `saveGameToSlot`, `loadGameFromSlot`, `loadMostRecentSave`, `deleteSaveSlot`,
  `serializeSaveForExport`, `parseImportedSaveJson` (`saveSystem.ts:1663-1789`), plus
  `[F5]` quicksave to `slot_1` (`App.tsx:1060-1069`).

### 3.2 Autosave / flush behavior
- Debounced **700 ms** after any change to `campaign`, `combat`, `theater`, `extraLaws`, but only
  while `screen === 'playing'` (`App.tsx:470-491`).
- The pending write is flushed on `pagehide` and on `visibilitychange → hidden`
  (`App.tsx:495-507`) through `autosaveFlushRef`.
- A quota/unavailable-storage failure surfaces a toast instead of vanishing
  (`App.tsx:475-479`).
- Loading rebuilds UI state in one place: `applyLoadedPayload` sets campaign, combat,
  `theater = payload.combat ? 'combat' : payload.theater`, laws, screen (`App.tsx:509-522`).
- `createSavePayload` always normalizes before writing and only stores a `combat` that passes
  `isValidCombatState` (`saveSystem.ts:1494-1511`). Summary headers are rebuilt from the payload on
  read, so a stale slot header can never disagree with its body (`saveSystem.ts:1511-1550`).

### 3.3 Repair approach — `normalizeCampaign`
- **Registry-driven.** `CAMPAIGN_FIELD_NORMALIZERS` is typed
  `Record<keyof CampaignState, normalizer>` (`saveSystem.ts:375`). Adding a field to
  `CampaignState` **without** adding a normalizer row is a TypeScript error — this is the intended
  gate, and `npm run lint` will fail.
- Each normalizer coerces type and bounds: `finiteNumber`, `booleanOr`, `stringArray`,
  `objectArray`, `numberRecord`, per-domain mappers (e.g. `nations` repairs stance/moralStance/
  resource against `INITIAL_NATION_BY_ID`, `saveSystem.ts:406-440`).
- `normalizeCampaign` walks the registry, then applies **cross-field repairs**
  (`saveSystem.ts:1159-1256`):
  - swarm/agent roster reconciliation (`enrichAgentsWithSpecializations`);
  - `customImperialLaws` fallback from `extraLaws`;
  - **Trial of Spirit legality:** `vetting.completed` is re-derived from `duelWon` + every docket
    inquiry id; a forged/emptied docket resets to vetting (`1185-1203`);
  - office closure: `activeAuthorityGrant` must match a live offered/accepted mission and an
    unexpired cycle; forged office branches are pruned (`1208-1253`);
  - `progressionStage` is always recomputed, never trusted (`1254`).
- **Structural gate** for "this JSON is loadable at all" is deliberately minimal:
  `profile.name`, a non-empty `nations[]` with ids, and `dynasty` (`saveSystem.ts:1271-1287`).
  Anything else is backfilled. Do not tighten this gate to require new fields — it would brick
  older saves.
- **Canonical-key assertion:** `saveSystem.test.ts:395-399` asserts the normalized campaign has the
  same keys as a normalized `createInitialCampaign`, and that no key is `undefined`. Any new field
  must therefore appear in both the initial campaign and the normalizer registry.

### 3.4 Old-save compatibility rules
1. **Prefer defaults/repair over migrations.** `SAVE_MIGRATIONS` (`saveSystem.ts:1308-1337`) has just
   two steps (v1 bare campaign → v2 envelope; v2 → v3 stamp). Add a migration only for changes
   normalization cannot infer (renames, semantic reinterpretation), and bump
   `SAVE_SCHEMA_VERSION`.
2. `detectSaveVersion` treats a bare `CampaignState` as v1, an envelope as v2 when unstamped
   (`saveSystem.ts:1344-1354`).
3. Unknown enum values must fall back to a legal member (stance, resource, office, theater) — see
   `VALID_NATION_STANCES`, `VALID_THEATERS` (`saveSystem.ts:1356`).
4. `CombatState` validation is permissive on purpose: `isValidCombatState` checks only
   width/height/turn/tiles/units/logs (`saveSystem.ts:113-124`). New `CombatState` fields will load
   but are **not repaired** — either extend that validator or make every consumer defensive.
5. A save that claims a stage/office/authority it did not earn must be demoted, not rejected
   (the vetting/office repair above).

---

## 4. Combat lifecycle

### 4.1 Launch (App.tsx)
Five entrypoints, all funnel into `createCombatEncounter` and end with
`executeNpcAlliesTurn` + `setTheater('combat')`:
- `launchCombatMission(nationId, missionType, bonusDinarii?, swarmId?)` — `App.tsx:790-810`
  (vetting duel, brawl, gladiator games, siege, assassination, swarm-deployed).
- `launchSpectatorArena()` — `App.tsx:812-828`: `{ spectator: true }`, the retinue fights without
  the sovereign.
- `launchSpectatorBout(category)` — `App.tsx:830-909`: involuntary fighter cards
  (`ludi_asyli`, `captivi_arena`, `unterkind_practice`, `poultry_spectacle`, `monstrum_match`).
  Picks the fighter from rosters, shows a toast if none is available.
- `launchOwnFighterBout(category, fighterId?)` — `App.tsx:911-955`: `beast_venatio`,
  `child_ludus`, `spouse_arena`, `slave_ludus`.
- Generated mission from Council: `onLaunchGeneratedMission` → `launchCombatMission`
  (`App.tsx:2864-2866`).

All launches are stage-gated by `canLaunchCombatMission` (`App.tsx:793, 814, 833, 914`) unless the
demo walkthrough is active.

### 4.2 Encounter creation — `combatEngine.createCombatEncounter` (`combatEngine.ts:548-1985`)
Inputs: `nation`, `missionType`, `campaign`, `options { swarmId, bonusDinarii, spectator,
spectatorBout }`. It:
1. derives hero bonuses from role/office/skills/equipment (`getHeroCombatBonuses`, `:145-189`);
2. builds a 6×5 terrain map per mission type (`GRID_WIDTH/HEIGHT`, `:130-131`);
3. places `hero` (player) and `companion` (player, `controller: 'npc'`);
4. builds enemies per mission type (vetting: Examinator-III 58 HP/13 atk + Automaton 36 HP/11 atk,
   `:633-677`);
5. attaches beasts, swarm deployment, ally support, logs, advice;
6. returns `CombatState` with `phase` decided by the encounter, `spectator`, `spectatorBout`,
   `spectacle: Boolean(options?.spectatorBout)` (`:1978-1981`), then computes `advice`
   (`analyzeTacticalBoard`, `:1983`).

**Important:** `spectacle` is a *presentation* flag set only for ridicule/own-fighter spectacles —
not the normal "Gladiator Games" card and not the sovereign-watched spectator arena. There is **no
crowd state in `CombatState`** (see §5.2 implication).

### 4.3 Turns
- **Player phase** (`phase: 'player'`): `executeMove` (`:2061`), `executeAbility` (`:2126`),
  `activateCompanionGuidance` (`:1987`), `triggerSwarmOverwatch` (`:2760`). Ability AP cost is
  checked (`:2137`); AP max is `min(6, 2 + floor(level/3))` (`:583`), so a level-1 sovereign has
  **2 AP** (a 1-AP carbine shot + one move).
- **End turn** (`App.tsx:957-968`): `executeEnemyTurn(combat, companionId)` (`:2554`); if that leaves
  `phase === 'defeat'`, the defeat is stored and the turn stops. Otherwise
  `executeNpcAlliesTurn(afterEnemy, campaign)` (`:2473`) runs the autonomous companion/spouse/heir/
  beast/swarm actions at the start of the new player phase.
- **Spectator cards** have no player unit; `CombatArena3D` drives the loop itself — it calls
  `onEndTurn` on a timer (`1700 ms` spectacle / `1900 ms` otherwise) while the phase is not
  terminal (`CombatArena3D.tsx:925-937`).
- **Terminal phases** are `'victory' | 'defeat'` (`types.ts:1574`); the arena exposes a single
  "Conclude" action (`CombatArena3D.tsx:2319-2330`, spectacle variant `2503-2521`).

### 4.4 Outcome — `buildCombatOutcome` (`combatEngine.ts:2949-3018`)
Pure read of the finished `CombatState` + campaign: `victory` from phase, `turnsTaken`,
`combosTriggered`, `enemiesDefeated`, `regulatorsAssassinated`, XP (0 for spectacles, 120 +
30/combo on victory), purse (`BOUT_PURSES` for spectator cards `:2925`, 230 siege/games, 190
assassination, +35/combo, + commissioned bonus, + arena circuit bonus), deterministic rare loot
(`(cycle + combos + kills) % unownedPool`), materials, and the `spectator`/`spectatorBout` echo.

### 4.5 Settlement — `applyCombatOutcome` (`strategyEngine.ts:2905-2907`)
Composed as `settleWarProfessionContracts(applyArenaOutcomePost(applyCombatOutcomeBase(...)))`.
- `applyCombatOutcomeBase` (`:3042`): consumes recon handoffs, grants fighter XP, and branches:
  regular victory/defeat (dominance, XP, loot, prisoners, nation effects) vs spectator settlement
  (no throne XP/loot; purse + crowd approval + fighter rewards) with lethal ridicule-card branches
  (Mädchen first kill, roster removal, remains queue, ethical/tyranny/shadow deltas).
- `applyArenaOutcomePost` (`:2984-3040`): for `gladiator_games` or any spectator card, advances the
  arena circuit (`advanceArenaCircuit`) and — **on victory only** — adds
  `spectacle = min(100, 30 + combos*8)` and `crowdFervor += combos*2 + 4`, then judges the
  Imperator's demand via `evaluateArenaDemand`.
- `settleWarProfessionContracts` closes deployed professional contracts.

### 4.6 Return to theater
`handleConcludeCombat` (`App.tsx:970-1006`): builds outcome → `applyCombatOutcome` → optional
`capturePrisoner` for siege/assassination/brawl wins → diff XP/DA/level/skill points/AP → set
`battleSummary` → `setCombat(null)` → `setTheater(returnTheater)` where
`vetting_duel | brawl | gladiator_games → 'polity'`, everything else `'wartable'`
(`App.tsx:978-983`). `BattleSummary` (`components/BattleSummary.tsx`) renders the result and
dismisses (`App.tsx:3179-3188`).

---

## 5. Cycle pipeline

`advanceGlobalCycle(campaign)` (`strategyEngine.ts:3657-3820`) is one deterministic increment.
Call chain in the app: `advanceCycle` (`App.tsx:607-619`) may open a **preflight** modal if an
atrocity debt is due or tyranny ≥ 25; otherwise `performAdvance` (`App.tsx:596-603`) snapshots the
campaign (`captureCycleSnapshot`), runs the pipeline, stores the result, and builds a
`CycleDigest` diff for the ledger.

### 5.1 Ordering (verified, top to bottom)
1. **Trade routes** — recomputed gross/tax/net; a route is severed if **either** endpoint is
   hostile (`:3663-3683`).
2. **Market prices** — deterministic wave from cycle, hostile count, routes, laws (`:3685-3692`).
3. **Rival factions** — `+3` influence unless disenfranchised/stigmatized (`:3694-3697`).
4. **Standing missions** — preserve unresolved news-linked missions, top up to 2, cap 6
   (`:3699-3718`).
5. **News expiry** — unresolved events lapse (`:3719-3722`).
6. **Dynasty** — heirs age +1; a new family argument may open on even cycles (`:3723-3729`).
7. **Briefing** — base Markov line (`:3730`).
8. `stepChildMisbehavior` (`:3733`).
9. `autoProgressFiveYearPlans` (`:3734`).
10. **Suspicion** — tyranny ≥ 25 accrues `+10` (`:3737-3740`).
11. **Inner polity composition** (`:3742`), outermost→innermost:
    `stepOperatives( stepLegioHunger( stepImperialFinance( stepSlaveEconomy(
    decayAetherHoarding( chargeAetherUpkeep( accrueEnergy( stepAutonomousPolity(...) ) ) ) ) ) ) )`
    applied over `withSuspicion`.
12. **Dominance cap** — idle gain limited by `idleDominanceAllowance` (2 below 50, 1 below 75,
    0 at/above 75) (`:3741-3753`).
13. **Opposition** — eased 25% toward `computeOppositionIndex`, minus state-control suppression
    (`:3757-3763`).
14. **Atrocity debts** — `settleAtrocityDebt` then `applyMaintenance`; notices appended to the
    briefing (`:3766-3777`).
15. **Voice lines** — public mood + NPC disposition (`:3779-3788`).
16. **Ending evaluation** — `applyEndingState` (`:3789`).
17. **Outer life-sim composition** (`:3790-3810`), outermost→innermost:
    `stepMarkusTutor( stepStateSecurity( stepUndertakerLife( stepMadchenTraining(
    stepWarProfessions( stepVice( stepTavern( stepAuthorityLife( stepFamilyLife(
    stepArenaDemand( stepImperialMissions( stepImperatorTemperament( stepSpouseDynamics(
    stepInfrastructureThreats(...) ) ) ) ) ) ) ) ) ) ) ) ) )`
18. **Chancery tail** — `syncApotheosisStage(stepCensus(stepDamnatio(stepMarkusLedger(cycled))))`
    (`:3819`).

### 5.2 Fragile points for new per-cycle steps
- **The composed inner expressions are order-sensitive.** Adding a step in the wrong place changes
  whether it sees this cycle's prices/suspicion/ending. The code comments the critical invariants:
  - The ending is evaluated at step 16 and the Chancery tail explicitly runs **after** it so a levy,
    exposure or audit can never alter a resolved ending and a throw in one helper cannot lose the
    whole cycle (`:3811-3819`). Preserve that.
  - The dominance cap (12) is applied *after* the polity composite and only clamps idle gain; a step
    that awards dominance intentionally (deeds) must sit outside that clamp or must be counted as a
    deed.
  - `stepArenaDemand` is stage-guarded (`arenaCircuitEngine.ts:322-326`): it no-ops in
    `vetting`/`citizen`.
- **New steps must be pure and total.** They receive a `CampaignState` and return one; a throw in a
  helper must not lose the cycle (see comment above), so guard non-finite inputs (repo convention:
  `finiteNumber`, `clamp`, `normalizeArenaRecord`).
- **`campaign` is treated as immutable.** `advanceGlobalCycle` spreads rather than mutates; note
  that App snapshots **before** the call because some nested engine helpers can mutate nested
  objects (`App.tsx:594-598`).
- **No per-nation/per-character agenda step exists today.** The cycle moves nations only indirectly
  (autonomous-agent mission targets in `stepAutonomousPolity`, news deltas, war declarations from
  player actions). Foreign nations do not take their own actions and named characters do not act on
  each other. That is the gap sprint goal #2 must fill — **IN PROGRESS** (existing
  `operativeEngine`/`diplomacyEngine`/`npcDisposition`/`npcSentiment`/`newsEngine` API audit not yet
  written up).
- **`stepArenaDemand` is the closest existing precedent** for a new arena-crowd cycle step: it is
  stage-guarded, deterministic (`seed = cycle*733 + wickedness*31 + tournamentsHeld*17`,
  `arenaCircuitEngine.ts:258-259`), and writes its consequence into both state and
  `markusBriefing`.

### 5.3 Implication for sprint goal #1 (crowd spectacle)
Current crowd model is split and thin:
- Renderer-side: `arenaEnvironment.setCrowdFervor(0..1)` drives crowd bob/sway/banner amplitude
  (`arenaEnvironment.ts:1855-1876, 1963-1965`), set from `combat.spectacle ? 0.85 : 0.45` plus a
  hit/kill boost (`CombatArena3D.tsx:1058, 1082, 1181-1184, 1356-1362`).
- Persistence-side: `campaign.arenaRecord.crowdFervor` (0-100, `types.ts:857-871`) moves only on
  settlement: `+combos*2+4` on victory (`strategyEngine.ts:2993-3005`), `-4` when a demand lapses
  (`arenaCircuitEngine.ts:342`), plus demand rewards, race spectacle, and Mädchen graduation.
- **Nothing records how the crowd felt during the bout** (no momentum, no boos/cheers events, no
  mid-fight approval), and `CombatState` carries no crowd field. A "crowd spectacle" sprint needs an
  explicit decision: renderer-local only, or a new pure crowd model persisted through
  `CombatState` → `CombatOutcome` → `CampaignState`, with save normalization and doc parity.

---

## 6. Docs-as-gameplay and doc-parity tests

### 6.1 The contract
`DOCUMENTATION.md` + `docs/*.md` are rendered in-game from `/api/docs` (Codex → Guide & Reference,
`DocsBrowserView` / `DocMarkdown`). They are feature specs, not commentary. When a mechanic changes,
the matching guide plus the completeness directory must change in the same commit.

### 6.2 Which docs to update
| Change | Owning doc | Also update |
| :--- | :--- | :--- |
| Arena cards, purses, spectacle, Mädchen, chariot | `docs/arena-breeding-gambling.md` | `DOCUMENTATION.md` III, `docs/gameplay-complete-guide.md`, `docs/feature-overview-good-and-evil.md` if the ethical tuple moves |
| Combat rules, cover/flanking, elemental combos | `docs/zersetzung-and-propaganda.md` | `docs/gameplay-complete-guide.md` |
| Foreign nations, Zersetzung, war, propaganda | `docs/zersetzung-and-propaganda.md` | `docs/finance-engine.md` if costs/treasury |
| Cycle pipeline, economy, laws | `docs/finance-engine.md` | `docs/gameplay-complete-guide.md` |
| Court/audience/Council | `docs/gameplay-complete-guide.md` | `docs/feature-overview-good-and-evil.md` |
| New guide file | its own `docs/*.md` | **must** add a row to `DOCUMENTATION.md` §II and a link that exists |

### 6.3 How the tests read numbers out of markdown
- `src/game/docs.test.ts`:
  - `getAllDocPaths` = `DOCUMENTATION.md`, `README.md`, and **non-recursive** `docs/*.md`
    (`:7-14`). A `docs/plans/**` file is out of scope of the parity suite.
  - every `docs/*.md` must be referenced as `docs/<file>` in `DOCUMENTATION.md` (`:17-33`), and
    every referenced file must exist (`:35+`);
  - one H1 per exposed doc; local artwork paths must exist; every asset in `src/assets/images/` is
    non-empty and embedded in `docs/artwork-gallery.md` (`:93-110`);
  - no repeated satire disclaimers or self-links (`:111-140`);
  - **forbidden retired names** (`TacticalCombatView`, `ArenaTournament3D`, `arenaTournamentEngine`,
    `enterArenaCompetition`, `runBeastBout`, `sendToFight`, …) and Mermaid syntax rules — no
    `subgraph`, header must be `flowchart TD|TB|LR|RL` (`:143-181`);
  - numeric parity for duplicated tuples: it string-matches normalized lines (dashes, commas and
    backticks stripped, `:243-245`) — e.g. the lethal-spectacle tuple must exist with
    `-2 Dominance / -8 Ethical / +4 Tyranny` in four docs (`:246-263`), the Divus cost ladder in
    four docs (`:264-278`), and more (`:279+`).
- `src/game/docParityRegistry.ts` + `docParityRegistry.test.ts`: a machine-readable registry of one
  row per duplicated volatile tuple — `{ id, doc, patterns?, includes?, owner, note }`
  (`docParityRegistry.ts:8-23`). The test walks each row and asserts the guide still contains the
  pattern/string while the owner engine file is the source of truth. **Add a row whenever a new
  volatile number is repeated in a guide.**

**Practical rule:** if a mechanic's numbers appear in a guide, either link to the owner doc rather
than repeating the number, or add a parity row. Rebalancing only the engine will fail `npm test`.

---

## 7. E2E harness

### 7.1 What it drives
`node tests/e2e/run-e2e.mjs` registers test cases from five modules and runs them against the **real
app**:
- `tier1-features.e2e.mjs` — 80 tests, `tier2-boundaries.e2e.mjs` — 85,
  `tier3-combinations.e2e.mjs` — 19, `tier4-scenarios.e2e.mjs` — 8,
  `overhaul-playthrough.e2e.mjs` — 6. **≈198 tests total.**
- Tracks: `baseline_interaction` 76, `r2_world3d_anim` 41, `r1_tactical_anim` 40,
  `r2_citadel_anim` 21, `r3_integration` 14, `overhaul_playthrough` 5.
- Flags: `--tier=1|2|3|4` (comma-separated), `--filter=<regex>` matched against
  `id feature track name`, `--swiftshader`, `--build`, `--json=<path>`
  (`run-e2e.mjs:17-51`). Args are strict: an unknown flag throws.

### 7.2 Boot path
`AppDriver.start` (`app-driver.mjs:72-150`):
1. runs `npm run build` if `--build` or `dist/index.html` is missing;
2. allocates a free ephemeral port, spawns `node_modules/.bin/tsx server.ts` with
   `NODE_ENV=production` and `PORT`;
3. polls `/` for up to 15 s, failing fast if the server exits;
4. launches headless Chrome over CDP (`cdp-client.mjs:181-198`): `--headless=new`,
   `--remote-debugging-port=0`, `--use-angle=swiftshader` + related flags when `--swiftshader`.
   Chrome binary defaults to `/Applications/Google Chrome.app/...` and can be overridden with
   `CHROME_BIN` (`cdp-client.mjs:12`).

`resetAndBoot(urlQuery='?autostart=1', { clearStorage, reducedMotion, unlockStage })`
(`app-driver.mjs:183-282`) clears storage, sets reduced motion, and then
`dismissStartupModalsAndUnlockTheaters(targetStage)` (`:282-419`) fast-forwards progression by:
saving to slot 1 → **editing the saved campaign JSON in localStorage** (vetting completed, office
ids, dominance) → clicking Load → deleting the temporary slot. This is a fragile coupling: any
change to save normalization, office closure rules, or the nav labels can break every E2E tier.

### 7.3 Failure modes
- Per-test timeout **35 s** (`run-e2e.mjs:99`); CDP closed/timeout errors trigger one browser
  relaunch and a retry (`:124-133`).
- Browser is recycled every **15 tests** or **6 WebGL tests** (`:111-115`) to avoid renderer
  exhaustion.
- WebGL under software rendering is slow; `--swiftshader` is mandatory on GPU-less machines, and
  world3d/citadel animation tests are the usual flakes.
- Tests reach into the DOM by `data-testid` (`combat-arena-3d`, `combat-tile-x-y`,
  `progression-stage-badge[data-stage]`, `vetting-inquiry-*`, `nav-tab-*`), so renaming or removing
  those hooks breaks E2E even when the feature works.
- The driver assumes startup modals can be dismissed by button text ("Accept the Assignment",
  "Return to the Imperium", "Acknowledge & Close"); new auto-opening modals must either reuse those
  labels or be added to the dismiss chain.

---

## 8. Feature-add checklist

### (a) A pure engine + tests
1. Create `src/game/<domain>Engine.ts` with no React/JSX imports and no `window`/`localStorage`.
2. Export pure functions `(state, ...args) => state` (or a `{ ok, message, state }` result for
   actions that can be refused) — follow `applyDamnatio`/`censusEngine`/`arenaCircuitEngine`.
3. Determinism: derive rolls from campaign fields (`cycle`, counters, tags), not `Math.random()`.
   Seeded pattern in repo: `roll01(seed)` with `seed = cycle*733 + ...`
   (`arenaCircuitEngine.ts:258-259`).
4. Total functions: clamp/guard non-finite numbers (`finiteNumber`, `clamp`, `normalizeX`).
5. Add `src/game/<domain>Engine.test.ts` — `npm test` only collects `src/game/*.test.ts`.
   Cover: happy path, refusal path, determinism (same input → same output), and a corrupt-input
   case (NaN/null/forged) proving no throw and no money printer.
6. If the engine changes docs-visible numbers, update the owning guide and add a
   `docParityRegistry` row.

### (b) A panel mounted by App.tsx
1. Create `src/components/<Panel>.tsx` as props-in / callbacks-out; no campaign mutation inside.
2. Import it in `App.tsx` and mount behind `theater === ...` or a modal flag.
3. Wire callbacks to engine calls in `App.tsx`, e.g.
   `onFoo={(x) => setCampaign((prev) => foo(prev, x))}` (pattern used throughout `WarTableView`
   wiring at `App.tsx:2534+`).
4. If it is a new theater, add it to `ActiveTheater` (`types.ts:10-19`), to
   `getAllowedTheatersForStage` (`progressionGuide.ts:178-198`), and to `theaterLabels`
   (`App.tsx:1204-1213`). Otherwise it can be a sub-tab: extend `PolitySubTabId` and
   `getAllowedPolitySubTabsForStage` (`progressionGuide.ts:220-234`), and mount inside
   `PolityView`.
5. Add `data-testid` hooks for E2E; keep existing ones stable.
6. Gate actions with `canPerformAction`/`canLaunchCombatMission` where the UI could otherwise
   bypass a stage/office rule.

### (c) An optional `CampaignState` field with save normalization
1. Add the field to `CampaignState` in `src/game/types.ts` (mark optional or give a default).
2. Add it to `createInitialCampaign` in `strategyEngine.ts` so new games have it.
3. Add a row to `CAMPAIGN_FIELD_NORMALIZERS` (`saveSystem.ts:375`) — TypeScript will force this.
   Use `finiteNumber`/`booleanOr`/`objectArray`/a dedicated normalizer that clamps bounds and
   rejects forged shapes.
4. If the field is a collection of records, write a `normalizeXRecord` that repairs each entry
   (see `normalizeArenaRecord`, `normalizeStandingMission`).
5. Run `npm test` — `saveSystem.test.ts:395-399` will assert key parity and no `undefined`.
6. Add a migration only if normalization cannot infer old semantics; bump
   `SAVE_SCHEMA_VERSION` (`saveSystem.ts:51`) and append to `SAVE_MIGRATIONS`.
7. If `CombatState` gains a field instead, remember `isValidCombatState` (`saveSystem.ts:113`) does
   not repair it — decide whether to extend the validator or defend at every read.

### (d) A cycle step
1. Write `stepX(campaign): CampaignState` in the owning engine (pure, total, deterministic).
2. Insert it in `advanceGlobalCycle` (`strategyEngine.ts:3657-3820`) at the **correct stage** of the
   pipeline (see §5.1/§5.2). Default safe placement is inside the outer life-sim composition
   *after* `applyEndingState` (step 17) and *before* the Chancery tail, unless the step must
   influence the ending.
3. Do not place a step that can change ending inputs after step 16; the commentary at `:3811-3819`
   is a hard invariant.
4. Guard for stage if the feature is stage-gated (see `stepArenaDemand`,
   `arenaCircuitEngine.ts:322-326`).
5. Append a one-line consequence to `markusBriefing` so the player sees it in the Cycle Digest
   (pattern used by `stepArenaDemand`, `settleAtrocityDebt`).
6. Add unit tests asserting order-sensitive behaviour (e.g. "a levy this cycle cannot alter a
   resolved ending") and idempotence/no-throw on corrupt state.
7. If a new bar/levy is introduced, update `docs/finance-engine.md` and the parity registry.

---

## 9. Risk register

| # | Risk | Evidence | Mitigation |
| :--- | :--- | :--- | :--- |
| 1 | **`App.tsx` is a single-writer file** (3,419 lines, one `campaign`, ~40 UI flags, all handlers) | `App.tsx:306-1200`, handler wiring through `:3400` | Serialize edits; batch with `apply_patch`; do not run two agents on `App.tsx` concurrently; prefer adding a component + one mount hunk |
| 2 | **Huge-file edit hazards**: `PolityView.tsx` 5,349, `CombatArena3D.tsx` 3,030, `strategyEngine.ts` 3,820, `combatEngine.ts` 3,019 | `wc -l` | Edit by unique anchor with context; never rewrite whole files; `apply_patch` checks hunks before applying |
| 3 | **Save-shape drift bricks saves** | `saveSystem.test.ts:395-399`; `CAMPAIGN_FIELD_NORMALIZERS` typed `Record<keyof CampaignState,...>` (`saveSystem.ts:375`) | Add initial value + normalizer together; run `npm test` before handing off |
| 4 | **Software-WebGL throttle / E2E flake** | detection `worldSimulators.ts:63-101`, throttle `ImperiumWorld3DView.tsx:98-104, 1681-1695`; E2E recycle `run-e2e.mjs:111-115` | Use `--swiftshader`; keep per-frame work cheap; don't add unbounded actors; test world3d changes with a focused `--filter` |
| 5 | **Reduced motion** | `CombatArena3D.tsx:1055`, `CitadelScene3D.tsx:1001/1076`, `CharacterCustomizer.tsx:72-73` | New animation must scale by `prefersReducedMotion()` (repo uses 0.25–0.45 multipliers, not zero) |
| 6 | **Path contains `:`** (`Lex-Atlantis:-Imperium`) | `vite.config.ts:39-50` `fs.strict:false` | Never tighten `fs.strict`; never use the colon path in a shell glob without quoting |
| 7 | **HMR disabled by `DISABLE_HMR`** (AI Studio) | `vite.config.ts:45-49` | Do not edit that block; expect manual reloads during agent edits |
| 8 | **`dist/` is written by build and is 125 MB** | `vite.config.ts:18-32`; baseline build | Don't commit `dist/`; don't run parallel builds; E2E `--build` rebuilds |
| 9 | **Bundle is one 2.5 MB chunk** | build output warning | Prefer small additions; do not add new heavy dependency without a plan |
| 10 | **Docs tests are strict and version-pinned** | `docs.test.ts:143-181` forbidden names, Mermaid rules; `:241+` numeric tuples | Update docs in the same change; run `npm test`; add parity rows for duplicated numbers |
| 11 | **E2E unlocks stage by editing localStorage save JSON** | `app-driver.mjs:333-404` | Any change to normalization/office closure/nav labels can break all E2E tiers; keep `progression-stage-badge` and nav labels stable |
| 12 | **`CombatState` validation is shallow** | `isValidCombatState` checks 6 fields (`saveSystem.ts:113-124`) | New combat fields need defensive reads or validator extension |
| 13 | **`advanceGlobalCycle` ordering invariants** | comments `strategyEngine.ts:3811-3819`; ending at `:3789` | Insert steps only at documented safe points; add order tests |
| 14 | **8,546 lines of 3D scene code** (`rigFactory` 2,006, `actorAnimator` 2,345) | `wc -l src/components/scene3d` | Reuse existing rigs/VFX APIs; don't fork animations; check `disposeSceneResources` on unmount |

---

## 10. Playability baseline — how a new player starts, and 5 friction points

### 10.1 Cold start (verified)
1. `?autostart=1` skips the title (`App.tsx:307-308, 359`); otherwise `TitleScreen` shows
   **Enter Imperium** (`TitleScreen.tsx:66-76`), **Customize Citizen**, **Load Ledger**, **Watch Demo
   & Test**, and Quick Resume when a save exists.
2. **Enter Imperium** → `startNewCampaign(DEFAULT_PROFILE)` (`App.tsx:1154` →
   `App.tsx:621-631`) → canned citizen "Valerius Corvus", arbitrator, sentinel companion, aquila
   sigil, traits `ascetic_jurist` + `silver_tongued` (`App.tsx:276-283`). Enter/Space on the title
   does the same (`App.tsx:1046-1050`).
3. Screen becomes `playing`, theater `polity`, stage `vetting`. The nav shows only
   **Vetting — Trial of Spirit** and **Codex** (`progressionGuide.ts:184-186`; labels
   `App.tsx:1204-1213`).
4. The Trial panel asks 4 doctrinal inquiries (`PolityView.tsx:831-992`) and then the Regula Octava
   3D duel (`vetting-duel-cta`, `PolityView.tsx:975-983`).
5. Winning the duel + all inquiries completes vetting; `progressionStage` becomes `citizen`, which
   unlocks Skills/Armory and — for the first time — **Advance Cycle** (`progressionGuide.ts:247-256`,
   HUD button `App.tsx:1456-1469`).
6. Citizenship progression: apply for Vetting Agent (Rank 2, 20% dominance, 80 DA) → `magistrate`
   → Arena/War Table/Council/3D Imperium; courtship/marriage/heirs → `domus`; rank 4+ or 45%
   dominance → `hegemon`.

### 10.2 Five friction points (with evidence)
1. **The primary CTA silently picks a character for you.** "Enter Imperium" starts the canned
   default profile; customization is a secondary button and the only hint is a small line
   ("Starts with a default citizen — Customize Citizen to choose traits, lineage, and moral
   compass."). Evidence: `TitleScreen.tsx:66-76` vs `:78-85`, `App.tsx:1154`,
   `App.tsx:276-283`; keyboard start at `App.tsx:1046-1050`.
2. **Stage 1 is a hard wall with no time-based escape.** During `vetting` only `polity` and `codex`
   exist, no Polity sub-tabs exist, and `advance_cycle` is gated to `citizen` — a player who
   cannot beat the duel cannot earn, spend, or advance; there is no alternative route.
   Evidence: `progressionGuide.ts:178-198` (theaters), `:220-224` (no sub-tabs), `:250-256`
   (`advance_cycle` requires citizen), HUD gate `App.tsx:1456`.
3. **The mandatory duel is a 2-enemy fight on 2 AP with no retry affordance.** Level-1 hero max AP is
   `min(6, 2 + floor(level/3))` = 2, and the vetting encounter fields 58 HP / 13 atk + 36 HP / 11 atk
   enemies. A defeat stores `phase: 'defeat'` and returns to `polity`; the player must find the CTA
   again. Evidence: `combatEngine.ts:582-607` (AP), `:633-677` (enemies),
   `App.tsx:957-968` (defeat path), `PolityView.tsx:975-983` (re-entry CTA).
4. **The richest spectacle content is unreachable when the player first sees the Arena.** Spectator
   and own-fighter cards need roster bodies (prisoners, asylum inmates, slaves, tamed beasts, a
   spouse/heir); at `magistrate` a fresh save usually has none, so the launch handler just toasts
   "No one from that roster is available for the sand." The Arena sub-tab itself only unlocks at
   `magistrate` (`actionGating.ts:174-179`; SubTab gate `progressionGuide.ts:226-227`), and the
   handlers bail with a toast at `App.tsx:887-890` and `App.tsx:941-944`.
5. **Leaving a battle is a click, not a shortcut, and the keyboard has no binding for it.** After
   victory/defeat the arena shows a single Conclude action (`CombatArena3D.tsx:2319-2330`;
   spectacle variant `2503-2521`) while the documented hotkeys cover only `1-4`, `Space`, `M`, `P`,
   `Esc` (`DOCUMENTATION.md` §III controls table). `Space` ends the turn (`App.tsx:1110-1116`), not
   the battle, and `Esc` opens pause rather than concluding. A player can sit in a finished battle
   unsure how to bank the result.

**Bonus (6th):** autosave only runs while `screen === 'playing'` with a 700 ms debounce
(`App.tsx:470-491`); pausing or reaching the title disables the effect, and the pending write is only
rescued by `pagehide`/`visibilitychange` (`App.tsx:495-507`). A crash in pause can lose the last
sub-second change.

---

## 11. What feature agents would get wrong without this map

1. **Add a `CampaignState` field and expect it to persist** — `npm run lint` will fail until the
   typed `CAMPAIGN_FIELD_NORMALIZERS` registry gets a row, and `saveSystem.test.ts` asserts key
   parity with `createInitialCampaign`.
2. **Assume a crowd model already exists in combat.** It does not: `CombatState` has no crowd field;
   `spectacle` is a presentation boolean; `crowdFervor` lives on `campaign.arenaRecord` and moves
   only at settlement. Building "crowd spectacle" on the renderer's `setCrowdFervor` alone produces
   no persistent consequence and no testable state.
3. **Insert a cycle step anywhere in `advanceGlobalCycle`.** The ending is evaluated before the
   Chancery tail; placing a levy/purge/audit before it can silently change endings, and ordering
   inside the two large compositions is load-bearing.
4. **Add a guide or change mechanics numbers without doc parity.** Forbidden retired names, Mermaid
   syntax, the `DOCUMENTATION.md` directory row, and the numeric tuple assertions in `docs.test.ts`
   will fail `npm test` — and the Codex renders these files in-game, so stale numbers are player-facing.
5. **Edit `App.tsx` concurrently with another agent.** It is the single owner of `campaign`,
   `combat`, `theater`, and every handler; two writers overwrite each other silently.
6. **Rename E2E `data-testid` hooks or nav labels.** The E2E tiers and the stage-unlock trick
   (`progression-stage-badge[data-stage]`, `nav-tab-*`, `vetting-inquiry-*`) depend on them; the
   harness edits saved campaign JSON to fast-forward, so save-rule changes can break every tier.
7. **Trust `campaign.progressionStage`.** Gates always derive the stage from live state; a new gate
   that reads the persisted field can be bypassed by a hand-edited save.

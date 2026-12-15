# 00 · Codebase Map & Baseline — Living Arena Sprint (CURRENT STATE, Wave 38)

> **STATUS: CURRENT** — refreshed 2026-12-15 against the working tree at HEAD ~`89ecc4a`
> (Waves 1–38 shipped; other sprints added asylum cards, crowd arms, victory tableau, demand
> brackets, racing careers, office dockets). Short and accurate beats long and stale: this file
> describes what exists **now**, not the Dec-13 starting point. Prior-wave design notes live in
> the numbered files beside this one (`01`–`40`).
>
> Safe to edit this file: it is under `docs/plans/living-arena/`, and the docs-parity tests scan only
> **top-level** `docs/*.md` (`src/game/docs.test.ts:7-14`, non-recursive `readdirSync`), so it needs
> no row in `DOCUMENTATION.md` and does not affect `npm test`.

---

## 1. How to run and verify

| Command | What it does | Fresh baseline (this tree) |
| :--- | :--- | :--- |
| `npm run dev` / `npm start` | Express + Vite on port 3000; busy port auto-advances up to 40; multiple instances can share the machine | not started |
| `npm run lint` | `tsc --noEmit` (client + server + engines) | **PASS, exit 0, 1.28 s** |
| `npm test` | `tsx --test src/game/*.test.ts` | **PASS 1765/1765, 0 fail, 9.33 s** (`real 9.58 s`), **157 test files** |
| `npm run build` | `vite build` → `dist/` + copies `src/assets` | **PASS, 1.49 s**; 196 modules; JS 2,945.79 kB (gzip 829.08), CSS 133.98 kB (gzip 24.17); `built in 791ms`; chunk-size warning only |
| Single test | `./node_modules/.bin/tsx --test src/game/arenaShow.test.ts` | — |
| Name filter | add `--test-name-pattern "..."` | — |
| E2E one tier | `node tests/e2e/run-e2e.mjs --tier=1 --swiftshader` | not run |
| Living-arena smoke | `node tests/e2e/run-e2e.mjs --tier=1 --filter="LA-" --swiftshader` | not run |
| Sandboxed hosts | prefix `E2E_CHROME_NO_SANDBOX=1` (adds `--no-sandbox`, `--disable-setuid-sandbox`, `--disable-gpu-sandbox`, `--disable-dev-shm-usage`; `cdp-client.mjs:185-188`). Opt-in only | — |

**E2E inventory (counted by importing the register functions): 239 tests**
- Tiers: T1 **121**, T2 **85**, T3 **20**, T4 **13**.
- Tracks: `baseline_interaction` 76, `r1_tactical_anim` 40, `r2_world3d_anim` 41,
  `r2_citadel_anim` 21, `r3_integration` 15, `overhaul_playthrough` 5, `living_arena` 41.
- Living arena = `tests/e2e/living-arena.e2e.mjs`, ids `LA-01`…`LA-41`, track `living_arena`, tier 1.

**Concurrency:** `lint`, `test`, and one `build` can run in parallel. Never run two builds at once
(both write `dist/` and recursively copy `src/assets`, `vite.config.ts:18-32`); never run
`run-e2e.mjs --build` alongside `npm run build` (the driver builds itself). E2E uses an ephemeral
port, so it coexists with a dev server, but it is CPU-heavy under SwiftShader.

**Naming contract:** only `src/game/*.test.ts` is collected by `npm test`. A test elsewhere never runs.

---

## 2. Architecture map

### 2.1 Process
- **One server, two hats:** `server.ts` (2,648 lines) — all `/api/*` routes, multi-LLM failover,
  rate limiting, Vite middleware in dev / static `dist/` in prod. Keep it one file.
- Client holds no keys; provider selection via `GET/POST /api/llm-config`; failover through
  `src/game/llmFailoverRouter.ts`; refusal recovery `src/game/llmReframe.ts`.
- **Determinism boundary:** every rule is plain TS under `src/game/` with no React imports. LLM text
  is flavour, never a numeric authority.

### 2.2 `src/App.tsx` (4,318 lines) — campaign shell and single owner of state
State (useState) at: `screen` **445**, `theater` **446**, `campaign` **447** (from
`createInitialCampaign(DEFAULT_PROFILE)`; `DEFAULT_PROFILE` at **322**), `combat` **457**,
`battleSummary` **410**, `extraLaws`/`generatedMissions`. ~40 modal/ceremony flags.
`campaignRef`/`combatRef` mirror the state for the real-time arena loop (see §4).

Screens & theaters: `GameScreen = title | customize | playing | paused | gameover`;
`ActiveTheater = polity | world3d | wartable | combat | council | codex | skills | armory`
(`types.ts:1-19`). Render switch in `App.tsx`: `polity` **2315**, `world3d` **3389**,
`wartable` **3412**, `combat` **3664**, `council` **3736**, `codex` **3850**, `skills` **3883**,
`armory` **3893**; overlays: `BattleSummary` **4079**, `WorldDispatchInbox` **4049**.

### 2.3 Stage gating (unchanged mechanism)
- `deriveProgressionStage(campaign)` (`progressionGuide.ts:132-176`) computes
  `vetting → citizen → magistrate → domus → hegemon` from live state; never trusts the persisted
  `progressionStage`.
- `getAllowedTheatersForStage` (`progressionGuide.ts:178-198`): vetting → `polity, codex`;
  citizen → `polity, skills, armory, codex`; magistrate+ → adds `world3d, wartable, council`;
  `combat` appended only while `Boolean(combat)`.
- `getAllowedPolitySubTabsForStage` (`:220-234`): vetting none; citizen overview/citizens/offices/
  chronicle; magistrate adds arena; domus adds lineage; hegemon adds swarm and culturae.
- `canAccessStageFeature` (`:236+`) gates HUD actions — `advance_cycle` requires citizen
  (`:250-256`); HUD button gated at `App.tsx:2288-2291`, stage badge `App.tsx:2281`.
- `canLaunchCombatMission` (`actionGating.ts:147-181`) gates every combat launch unless the demo
  walkthrough is active: vetting duel always allowed; at vetting nothing else; brawl once citizen;
  siege/assassin/arena need magistrate-era rank (≥2) or 26% dominance.
- Enforcement: nav built from `allowedTheaters` (`App.tsx:2002`); a clamping effect sends the
  player back to `polity` when the current theater becomes illegal.

### 2.4 Engine layout (`src/game/`, 266 top-level entries, 157 test files)
Domain owners: `strategyEngine.ts` (4,045 — campaign core, cycle, `applyCombatOutcome`),
`combatEngine.ts` (3,281 — encounter/turn engine for non-arena missions + shared combat shapes),
`polityEngine.ts`, `lifeSimEngine.ts`, `swarmEngine.ts`, `saveSystem.ts` (1,841), `types.ts`,
`diplomacyEngine.ts`, `arenaShow.ts` (1,817 — real-time arena show), `livingWorld/` (4 files,
4,028 lines — see §5), and the arena family in §3.
UI: `src/components/` — biggest `PolityView.tsx` **5,963**, `CombatArena3D.tsx` **5,672**,
`ImperiumWorld3DView.tsx`, `WarTableView.tsx`, `CouncilView.tsx`; 3D simulators under
`components/world3d/` and `components/scene3d/` (rigs, actor animator, VFX, arena environment).

**Where new work belongs:** rules → new pure module in `src/game/` + colocated `*.test.ts`;
screen/panel → `src/components/` mounted by `App.tsx`; save-shape → `types.ts` + `saveSystem.ts`
normalizer; docs → owning guide in `docs/` + `DOCUMENTATION.md` row + parity row when numbers are
duplicated.

---

## 3. Arena engines (current inventory) and how they hook together

### 3.1 Engine files
| Engine | Lines | Role |
| :--- | ---: | :--- |
| `arenaShow.ts` | 1,817 | Real-time arena show: `startArenaShow` (644), `advanceArenaShow` (837), `setArenaShowPlan` (198), `arenaShowPlanOf` (184), `isArenaShowLive` (788), `liveBookOdds` (814), `placeArenaShowLiveBet` (1687), `refundArenaShowBets` (1784), momentum (`arenaShowMomentumOf`, 95). Constants `ARENA_SHOW_STEP_MS = 50`, `ARENA_SHOW_MAX_ADVANCE_MS = 2000`, plans, surge, damage scale 0.2. |
| `arenaWager.ts` | 387 | `settleArenaWager` — purse settles once from `combat.arenaWager`; refunds on cancel. |
| `crowdMoodEngine.ts` | 308 | **`createCrowd(campaign, card?, combat?)` (115)**, `stepCrowd` (161), `crowdAfterIntervention` (233), `deriveCrowd` (265), `crowdVerdict` (295), `stadiumFervor` (305). The live crowd meter (`BoutCrowd`: fervor/boredom/bloodlust/peakFervor/verdict). |
| `crowdDemand.ts` | 291 | `createCrowdDemand(campaign, combat)` (133) and `evaluateCrowdDemand`; one live demand per arena card, set on the encounter. |
| `spectacleGrade.ts` | 236 | `gradeBout` — grades a finished card (spectacle, grade, fervor/fame/boredom deltas, bonus purse). |
| `arenaCircuitEngine.ts` | 527 | `stepArenaDemand` (cycle step), `evaluateArenaDemand`, `advanceArenaCircuit`, `normalizeArenaRecord`. |
| `arenaGear.ts` | 428 | Arena Armory gear (spectacle/humiliation rigs), fitted summary for crowd seed. |
| `arenaWounds.ts` | 352 | Persistent wounds + Medicus (`activeArenaWounds`, treatment). |
| `arenaCareer.ts` | 103 | Roll of Honour: career ledger (`recordArenaCareers`). |
| `arenaRivals.ts` | 303 | Rivals' Dossier: enemy champions remembered (`recordArenaRivals`). |
| `arenaTraining.ts` | 204 | Training Yard: invest coin in the Ludus roster. |
| `arenaFallen.ts` | 106 | Wall of Names (`recordArenaFallen`; `ARENA_FALLEN_FERVOR_CAP`). |
| `arenaHonour.ts` | 401 | Honours / roll-of-honour helpers. |
| `arenaSeason.ts` | 1,491 | Ludus Magni season, stipends, patron purses, season bouts (`recordArenaSeasonBout`). |
| `arenaDiplomacy.ts` | 476 | `applyArenaDiplomacy` — graded cards move living-world relations for attending envoys (W25). |
| `arenaBarker.ts` | 459 | Arena barker lines/narrative. |
| `arenaStipulations.ts` | 210 | Stipulations (`burning_sand`, `beast_gate`, `no_quarter`). |
| `arenaFoes.ts` | 267 | Opponent generation. |
| `arenaPatronage.ts` | 368 | Patronage / patron purses. |
| `championCourt.ts` | 120 | Champion's Court. |
| `arenaCallings.ts` | 1,098 | Arena callings (arena-callings doc). |
| `arenaAudio.ts` | — | Crowd/arena audio cues. |
| `spectacleInterventions.ts` | 796 | Mid-card interventions (`spectacleDose`, `spectacleSabotage`) — fed into the crowd via `crowdAfterIntervention`. |

### 3.2 Real-time combat lifecycle (current)
1. **Launch** (`App.tsx`): `launchCombatMission` **977**, `launchSpectatorArena` **1014**, the
   spectator/own-fighter bout launchers (~**1040–1260**), and living-world challenge launch at
   **1317** (`{ ...branded, livingWorldChallengeId: launch.challengeId }`). Each gates with
   `canLaunchCombatMission`, calls `createCombatEncounter(nation, missionType, campaign, options)`,
   then **`startArenaShow(encounter, campaign)`** for arena cards and sets `theater = 'combat'`
   (arenas at App **1005, 1035, 1174, 1236, 1325, 1396**).
2. **Encounter** (`combatEngine.createCombatEncounter`): builds hero/companion/enemies/tiles;
   `state.spectacle = Boolean(options?.spectatorBout)`; for `gladiator_games` sets
   `state.crowdDemand = createCrowdDemand(campaign, state)` (combatEngine ~**2160**).
3. **Show loop**: `CombatArena3D` runs a rAF accumulator and calls `onArenaShowTickRef` every
   **50 ms** step (`CombatArena3D.tsx:1460-1478`; prop wired at `App.tsx:3720`). App's
   **`handleArenaShowTick` (App.tsx:1508)** reads synchronous `campaignRef`/`combatRef`, calls
   **`advanceArenaShow(campaign, combat, dtMs)`** inside try/catch, writes refs, then setState.
   Non-arena missions (siege, assassination, brawl, vetting) still use the original turn-based AP
   flow: `handleEndCombatTurn` (App **1460**, early-returns for `combat.arenaShow`),
   `executeMove`/`executeAbility`, `executeEnemyTurn`, `executeNpcAlliesTurn`.
4. **Live speech/crowd in the view**: `CombatArena3D` derives `crowd = deriveCrowd(narrativeInput)`
   (`:1379`) → `stadiumFervor(crowd)` (`:1382`, `:2300`) drives `arenaEnvironment.setCrowdFervor`.
   Live bets view at `:3404`/`:4164`; `onSetArenaShowPlan` wired `App.tsx:3722`.
5. **Grade**: App `spectacleGrade = useMemo(... gradeBout ...)` at **App.tsx:605**, passed into
   `CombatArena3D` as `grade` (**App 3729**).
6. **Conclude** — **`handleConcludeCombat` (App.tsx:1604-1663)**: `buildCombatOutcome(combat,
   campaign)`; if graded, `graded = { ...outcome, spectacle: spectacleGrade.spectacle, spectacleGrade }`
   (**1609**); `applyCombatOutcome(campaign, graded)`; if `combat.livingWorldChallengeId` →
   `settleArenaChallenge` (**1626**); if `combat.arenaWager` → `settleArenaWager` (**1637**, pays
   once, adds wager payout to the summary diff, returns `wagerMessage`); `capturePrisoner` for
   siege/assassination/brawl wins; diff XP/DA/level; `setBattleSummary`; clear combat; return to
   `polity` (vetting_duel/brawl/gladiator_games) or `wartable`. `BattleSummary` at App **4079**.
   Arena UI exposes Conclude at `CombatArena3D.tsx:3756`, `:5108`; text "The Crowd Roars — …".

### 3.3 Outcome settlement hook order — `applyCombatOutcome` (`strategyEngine.ts:3040-3041`)
`applyCombatOutcome = settleWarProfessionContracts(applyArenaOutcomePost(applyCombatOutcomeBase(campaign, outcome), outcome), outcome)`

`applyCombatOutcomeBase`: consumes recon handoffs, grants fighter XP, then regular vs spectator
settlement (lethal ridicule-card branches remove fighters, queue remains, apply ethical/tyranny/
shadow deltas; no throne XP/loot for spectacles).

`applyArenaOutcomePost` (runs only when `missionType === 'gladiator_games' || spectator === true`)
applies, in order:
1. `arenaRecord = advanceArenaCircuit(arenaRecord, victory ? 1 : 0)`.
2. Victory block: legacy `spectacle = min(100, 30 + combos*8)`; graded `spectacleGrade` adds
   `bonusDinarii` to `dinarii`, `fervorDelta` to `crowdFervor`, `fameDelta` to `arenaFame`,
   `boredomDelta` to `crowdBoredom`; `spectacleHigh = max(legacy, graded)`.
3. Imperator demand: `evaluateArenaDemand(next, category, spectacle, playerTags)` — on match:
   reward DA, suspicion delta, clear demand, fervor, `demandsFulfilled++`.
4. **Wave 3 crowd demand + bout ledger:** `crowdDemandPayout(outcome.crowdDemand,
   Boolean(outcome.crowdDemandMet))` pays DA/fervor/fame (or boredom only on fail); appends one
   `ArenaBoutRecord` to `arenaRecord.lastBouts` (capped `ARENA_BOUT_LEDGER_CAP`); increments
   `humiliations` when `outcome.gear.humiliation`.
5. **Wave 30** `applyArenaWounds(settled, outcome)` — persistent wounds/Medicus.
6. **Wave 33** `recordArenaCareers(...)` — Roll of Honour.
7. **Wave 36** `recordArenaRivals(...)` — Rivals' Dossier.
8. **Wave 38** `recordArenaFallen(...)` — Wall of Names.
9. **Wave 25** `applyArenaDiplomacy(...)` only when `outcome.spectacleGrade` is present.
10. `recordArenaSeasonBout(...)` — Ludus Magni season last, so it sees post-circuit/post-demand state.
Then `settleWarProfessionContracts` closes deployed professional contracts.

### 3.4 Crowd pipeline — how `createCrowd` is fed
`crowdMoodEngine.createCrowd(campaign, card?, combat?)` (`:115`) seats the crowd from:
`campaign.arenaRecord.crowdFervor` (fervor = 25 + fervor/4) and `crowdBoredom`; the card's
`CARD_BOREDOM`/`CARD_BLOODLUST`; **Wave 38** `arenaFallenFervor(campaign)` (Wall of Names, +1 per
name, capped by `ARENA_FALLEN_FERVOR_CAP`); **Wave 28** `arenaGearSummaryForCombat` (comical gear
+fervor/−boredom, humiliation +bloodlust, infamy bonus); **Wave 35** `arenaBoonSummaryForCombat`
(byname boons add capped fervor/bloodlust). `stepCrowd` folds each structured event;
`deriveCrowd` is a strict single fold over events so reloads re-derive the same meter;
`crowdAfterIntervention` handles mid-card interventions; `stadiumFervor` maps `BoutCrowd` to the
0–1 value the 3D stadium consumes.

`crowdDemand.ts` is the separate **live demand** (`combat.crowdDemand`, set once at encounter
creation for `gladiator_games`): its `crowdDemandMet` is evaluated when the bout is graded and its
payout happens in step 4 above.

### 3.5 Armory / arena panels in `PolityView.tsx` (Arena sub-tab, later part of the file)
Section starts ~**5259** ("Arena Armory — Spectacle & Humiliation Gear"); fitted-gear summary
`data-testid="arena-armory-fitted"` (~**5341**); Wounds & Medicus ~**5380** (`arena-wound-list`);
Roll of Honour ~**5430**; Rivals' Dossier ~**5473** (`arena-rivals`); Training Yard ~**5508**
(`arena-training`); **Wall of Names ~5566** (`arena-fallen`, per-name chips
`arena-fallen-<fighterKey>`); Menagerie ~**5612** (`arena-menagerie`). Other arena controls in the
same view: `arena-gladiator-games-btn`, `arena-spectator-btn`, bout cards
(`arena-bout-*`, `arena-own-bout-*`), `arena-circuit-details`, `arena-gallery-details`,
`arena-roll-of-honour`, `arena-season-mount`, `arena-quick-nav`. Handlers are passed from App
(e.g. `onTreatArenaWounds` at `PolityView.tsx:459`; wounds helpers imported ~85-94).

---

## 4. State and save model

- **Storage:** localStorage; archive `lex_atlantis_imperium_slots_v2`; legacy
  `lex_atlantis_imperium_save_v2`; 6 manual slots + `autosave`; `[F5]` → `slot_1`.
- **Schema:** `SAVE_SCHEMA_VERSION = 3` (`saveSystem.ts:62`). Envelope `{ version, savedAt, label,
  campaign, combat, theater, extraLaws }`; `createSavePayload` normalizes before writing and only
  stores a `combat` passing `isValidCombatState` (shallow: width/height/turn/tiles/units/logs).
- **Autosave:** debounced 700 ms on campaign/combat/theater/extraLaws change while
  `screen === 'playing'`; pending write flushed on `pagehide`/`visibilitychange → hidden`; quota
  failure surfaces a toast. `applyLoadedPayload` restores campaign/combat/theater/laws in one place.
  `autosaveFlushRef` at `App.tsx:633`.
- **Repair:** `CAMPAIGN_FIELD_NORMALIZERS` is typed `Record<keyof CampaignState, normalizer>`
  (`saveSystem.ts:386`) — adding a `CampaignState` field without a row is a **TypeScript error**.
  `normalizeCampaign` walks the registry then applies cross-field repairs: roster reconciliation,
  `customImperialLaws` fallback, Trial-of-Spirit legality (vetting reset when forged), office
  closure (`activeAuthorityGrant` must match a live mission and unexpired cycle), and always
  recomputes `progressionStage`. Structural gate `isValidCampaignState` is deliberately minimal
  (`profile.name`, non-empty `nations[]` with ids, `dynasty`).
- **Canonical keys test:** `saveSystem.test.ts` asserts normalized campaign keys == normalized
  `createInitialCampaign` keys and none undefined.
- **Waves additions persist through normalizers**, e.g. `livingWorld: (value) => normalizeLivingWorld(value)`
  (`saveSystem.ts:1043`); `normalizeArenaFallen` for the optional `arenaFallen` field; arena record
  fields (`arenaFame`, `crowdBoredom`, `lastBouts`, …) via the arena-record normalizer.
- **CombatState** (types.ts ~2280-2420) now carries optional arena runtime: `crowdDemand` (~2290),
  `arenaFighters` (~2294), `arenaOpponent` (~2298), `arenaStipulation` (~2299),
  `livingWorldChallengeId` (2395), `arenaWager` (2400), `arenaShow` (2413), and
  `CampaignState.spectacleGrade` (2280) / `CampaignState.livingWorld` (3173). Optional combat
  fields are **not** repaired by `isValidCombatState` — every consumer must be defensive.
- **Old-save rules:** prefer defaults/normalization; add a `SAVE_MIGRATIONS` step and bump the
  schema only when normalization cannot infer semantics; unknown enums fall back to legal members;
  forged progression/office claims are demoted, not rejected.

---

## 5. Living world (the "world alive" engine)

Folder `src/game/livingWorld/`:
- **`model.ts` (1,625 lines):** `LivingWorldState` (`types.ts:1612-1620`: `version: 1, seq,
  dispatches, history, relations, bonds, lastStepCycle`), `createEmptyLivingWorld` (240),
  `ensureLivingWorld` (257), `normalizeLivingWorld` (346), `activeWorldDispatches` (285),
  `pendingWorldDispatchCount` (298), `respondToWorldDispatch` (1346), `worldResponseAvailability`
  (1467), `settleArenaChallenge` (1498), `recentWorldConsequences` (1550), `applyWorldEffects`
  (1044), rolls `hashString32`/`roll01`/`poolIndex`/`pickFromPool`, `worldDispatchId`/seed (898-905),
  stage helpers `worldStageAtLeast` (926), `LivingWorldDeps` (934) + `DEFAULT_LIVING_WORLD_DEPS`.
- **`nationAgency.ts` (1,094):** `planNationDispatch` (138), `seedNationRelations` (162),
  `applyWarDeclaration` (749), `isNationTradeBlockedByWar` (858), `isTradeRouteBlockedByWar` (876).
- **`characterAgency.ts` (989):** `planCharacterDispatch` (202), `seedCharacterBonds` (227),
  `stepCharacterBonds` (829), `CHARACTER_DISPATCH_LOGIC` (852).
- **`step.ts` (320):** **`stepLivingWorld(campaign, deps)` (49)** — the per-cycle driver. Order:
  ensure container → seed pair ledgers → expire unanswered dispatches (lapse notes + effects) →
  `stepNationRelations` + `stepCharacterBonds` (autonomous drift) → at most one **nation** dispatch
  then one **character** dispatch → cap/enforce active limit → bookkeeping.
- **Dispatch kinds** (`types.ts:1419-1428`): `tribute_demand`, `border_raid`, `inter_nation_war`,
  `npc_petition`, `npc_rivalry`, `arena_challenge`, `alliance_offer`, `npc_scandal`,
  `envoy_letter`. `WorldDispatchResult` carries optional `launch: WorldArenaLaunch` for
  `arena_challenge`.
- **UI/wiring:** `src/components/WorldDispatchInbox.tsx`; mounted in `App.tsx` at **4049**
  (`dispatches={activeWorldDispatches(campaign)}`, count via `pendingWorldDispatchCount` at
  **2000**). Response handler calls `respondToWorldDispatch(campaign, dispatchId, responseId,
  livingWorldDeps)` at `App.tsx:1425`; an arena challenge launches at `App.tsx:1317` and settles
  through `settleArenaChallenge` in `handleConcludeCombat` (1626).
- **Docs:** `docs/living-world-dispatches.md`.
- **Cycle position:** `stepLivingWorld` is the **outermost** step of the outer life-sim
  composition — it runs after `applyEndingState` and the life-sim steps, and before the Chancery
  tail (`syncApotheosisStage(stepCensus(stepDamnatio(stepMarkusLedger(cycled))))`). It therefore
  sees this cycle's mood/demand but cannot alter a resolved ending. Keep that placement.

---

## 6. Cycle pipeline (current shape of `advanceGlobalCycle`, `strategyEngine.ts:3885+`)

1. `refreshTradeRoutes(campaign)` (extracted helper; hostiles sever either endpoint) → resources/prices.
2. Market prices (deterministic wave), rival factions (+3 influence), preserved + fresh standing
   missions (cap 6), news expiry, dynasty (heirs age, family argument), briefing line.
3. `stepChildMisbehavior` → `autoProgressFiveYearPlans` → suspicion (tyranny ≥ 25 → +10).
4. Inner polity composition: `stepOperatives(stepLegioHunger(stepImperialFinance(stepSlaveEconomy(
   decayAetherHoarding(chargeAetherUpkeep(accrueEnergy(stepAutonomousPolity(...))))))))` →
   dominance idle cap (`idleDominanceAllowance`) → opposition easing − state-control suppression →
   `settleAtrocityDebt` + `applyMaintenance` → mood/disposition lines → `applyEndingState`.
5. Outer life-sim composition, outermost → innermost:
   **`stepLivingWorld( stepMarkusTutor( stepStateSecurity( stepUndertakerLife( stepMadchenTraining(
   stepWarProfessions( stepVice( stepTavern( stepAuthorityLife( stepFamilyLife( stepArenaSeason(
   stepArenaDemand( stepImperialMissions( stepImperatorTemperament( stepSpouseDynamics(
   stepInfrastructureThreats(withEnding) ) ) ) ) ) ) ) ) ) ) ) ) ) )`**
   Note **`stepArenaSeason`** (new) now wraps `stepArenaDemand`.
6. Chancery tail (last, after the ending): `syncApotheosisStage(stepCensus(stepDamnatio(
   stepMarkusLedger(cycled))))`.

**Fragile points:** the composed expressions are order-sensitive; the ending is evaluated before
the tail so levies/exposures/audits cannot change a resolved ending and one helper's throw cannot
lose the cycle — preserve that. Dominance cap only limits *idle* gain; deed awards must sit outside
it or count as deeds. New steps must be pure, total, deterministic (no `Math.random`), stage-guarded
where the feature is stage-gated (`stepArenaDemand` no-ops before magistrate), and append a
consequence line to `markusBriefing` so the Cycle Digest shows it. App snapshots **before**
`advanceGlobalCycle` because helpers may mutate nested objects (`performAdvance` App 777,
`advanceCycle` preflight App 788).

---

## 7. Docs-as-gameplay and parity

- Top-level guides now: `ai-architecture-multi-llm-and-testing`, `arena-breeding-gambling`,
  **`arena-callings`**, `artwork-gallery`, `eugenics-doctrine`, `family-relationships`,
  `feature-overview-good-and-evil`, `finance-engine`, `gameplay-complete-guide`,
  **`living-world-dispatches`**, `lore-doctrine-and-culture`, **`office-practica`**,
  `pets-and-beasts`, `servitude-and-the-slaver`, `zersetzung-and-propaganda` (15 guides).
  `DOCUMENTATION.md` is 183 lines. Every top-level guide must be listed in its directory.
- `docs.test.ts` (356 lines): non-recursive scan; H1 uniqueness; artwork paths; every asset in
  `src/assets/images/` embedded in `docs/artwork-gallery.md`; no repeated disclaimers/self-links;
  forbidden retired names (`TacticalCombatView`, `ArenaTournament3D`, `arenaTournamentEngine`,
  `enterArenaCompetition`, `runBeastBout`, `sendToFight`, …); Mermaid rules (no `subgraph`,
  `flowchart TD|TB|LR|RL` header); numeric tuple parity for duplicated constants.
- `docParityRegistry.ts` is now **2,803 lines** and `arenaDocParity.test.ts` **1,447 lines** — the
  arena/living-world numbers (crowd demand, gear, byname boons, Wall of Names +5 cap, wagers, etc.)
  are pinned there. **When changing any number repeated in a guide, update the guide AND the
  registry row; when adding a new guide, add the `DOCUMENTATION.md` row; rebalance only in the
  engine and `npm test` will fail.**
- Arena owner doc: `docs/arena-breeding-gambling.md` — one real-time auto-resolved 3D show style
  (`arenaShow.ts`; no player AP/turns). AP turn-based combat now only for non-arena missions.

---

## 8. E2E harness

- Runner `tests/e2e/run-e2e.mjs`: registers T1–T4 + overhaul + **`living-arena.e2e.mjs`**
  (`registerLivingArena`); args `--tier=1|2|3|4[,…]`, `--filter=<regex>` (matched against
  `id feature track name`; use `--filter="LA-"`), `--swiftshader`, `--build`, `--json=<path>`;
  unknown args throw.
- `AppDriver.start` (`app-driver.mjs:72-150`): builds if `--build` or `dist/index.html` missing;
  allocates an ephemeral port; spawns `tsx server.ts` with `NODE_ENV=production`; polls `/` 15 s;
  launches headless Chrome via CDP (`cdp-client.mjs:181+`; binary from `CHROME_BIN`, default
  `/Applications/Google Chrome.app/...`; `--use-angle=swiftshader` flags with `--swiftshader`).
- Timeouts: default **35 s**; `living_arena` track **75 s** (`run-e2e.mjs:106-112`). Browser
  recycling: every 15 tests / 6 WebGL tests, and **every living-arena test gets a fresh browser**
  (`livingArenaTestsSinceRecycle >= 1`) because a live WebGL arena render loop degrades SwiftShader
  for later tests. CDP close/timeout triggers one relaunch + retry.
- Stage fast-forward: `resetAndBoot('?autostart=1', { clearStorage, reducedMotion, unlockStage })`
  → `dismissStartupModalsAndUnlockTheaters` (`app-driver.mjs:282-419`) saves to slot 1, **edits the
  saved campaign JSON in localStorage** (vetting completed, office ids, dominance), clicks Load,
  then deletes the temp slot. Fragile: save-normalization, office-closure, or nav-label changes can
  break every tier. Tests rely on `data-testid` hooks (`combat-arena-3d`, `progression-stage-badge`
  `data-stage`, nav labels, `vetting-inquiry-*`, `arena-*`, etc.) and modal button labels
  ("Accept the Assignment", "Return to the Imperium", "Acknowledge & Close").
- **Known verification status (from captain, not yet re-run here):** `LA-37` (Wave 36 rivals
  dossier) and `LA-40` (Wave 38 Wall of Names) are **written but unverified**; `LA-39` (Wave 37
  Training Yard) **passed on a quiet host**. Treat these as the outstanding E2E gaps.
- Harness was **not run** for this baseline (costly under SwiftShader); only its source was read.

---

## 9. Feature-add checklist (concrete)

**(a) Pure engine + tests:** new file `src/game/<domain>Engine.ts`, no React/window; pure
`(state, …) => state` or `{ ok, message, state }`; deterministic seeds from campaign fields
(`roll01(seed)` style); clamp/guard non-finite; test file `src/game/<domain>Engine.test.ts`
(happy, refusal, determinism, corrupt input). Update docs + parity row if numbers are visible.

**(b) Panel mounted by App:** `src/components/<Panel>.tsx` props-in/callbacks-out; import and mount
in `App.tsx` (theater branch, sub-tab, or modal); wire `onX => setCampaign(prev => engine(prev, x))`;
new theater requires `ActiveTheater` union + `getAllowedTheatersForStage` + `theaterLabels`; new
Polity sub-tab requires `PolitySubTabId` + `getAllowedPolitySubTabsForStage`; add `data-testid`s;
gate actions with `canPerformAction`/`canLaunchCombatMission`.

**(c) CampaignState field with save normalization:** add to `CampaignState` (`types.ts`); add to
`createInitialCampaign`; add a row to `CAMPAIGN_FIELD_NORMALIZERS` (`saveSystem.ts:386`, tsc forces
it) with clamping/repair (write a `normalizeX` for record collections); run `npm test`
(canonical-key assertion); migration only if semantics can't be inferred (then bump
`SAVE_SCHEMA_VERSION`). CombatState fields: `isValidCombatState` won't repair them — defend reads.
Recent precedent: `arenaFallen` optional field + `normalizeArenaFallen` + `arenaFallenFervor` in
`createCrowd`.

**(d) Cycle step:** `stepX(campaign)` pure/total; insert in `advanceGlobalCycle` at the right stage
(§6); default safe spot is inside the outer life-sim composition after `applyEndingState` and before
the Chancery tail (e.g. alongside `stepArenaSeason`/`stepLivingWorld`); never after the ending if it
could change ending inputs; stage-guard; append to `markusBriefing`; add order-sensitive unit tests.

---

## 10. Risk register (current)

| # | Risk | Evidence |
| :--- | :--- | :--- |
| 1 | **`App.tsx` single-writer** (4,318 lines, all state/handlers) — concurrent edits clobber | state 445-457; arena loop 1508; conclude 1604 |
| 2 | **Huge-file edit hazards:** `PolityView 5,963`, `CombatArena3D 5,672`, `strategyEngine 4,045`, `combatEngine 3,281` | `wc -l` |
| 3 | **Save-shape drift bricks saves** — typed normalizer registry + canonical-key test | `saveSystem.ts:386`; `saveSystem.test.ts` |
| 4 | **Outcome hook order is load-bearing** — `applyArenaOutcomePost` waves must stay ordered (season last; diplomacy only when graded) | `strategyEngine.ts:3040-3041` and body |
| 5 | **Real-time arena loop uses refs**, not state — a tick must read `campaignRef/combatRef`, write refs before setState, never re-run stale state | `App.tsx:1508+`; `CombatArena3D.tsx:1460-1478` |
| 6 | **Software-WebGL throttle / E2E flake** — LA tests need fresh browser + 75 s; SwiftShader slow | `run-e2e.mjs:106-135`; `worldSimulators.ts` helpers; `ImperiumWorld3DView.tsx` |
| 7 | **Reduced motion** must scale animations (`prefersReducedMotion`, multipliers 0.25–0.45) | CombatArena3D, CitadelScene3D, CharacterCustomizer |
| 8 | **Path contains `:`** — keep `fs.strict:false`; quote paths | `vite.config.ts:39-50` |
| 9 | **HMR disabled by `DISABLE_HMR`** — don't touch that block | `vite.config.ts:45-49` |
| 10 | **Docs-parity strict:** forbidden retired names, Mermaid rules, directory rows, numeric tuples in `docParityRegistry` (2,803 lines) / `arenaDocParity.test.ts` | `docs.test.ts`; `docParityRegistry.ts` |
| 11 | **E2E unlocks stage by editing localStorage save JSON** | `app-driver.mjs:333-404` |
| 12 | **Bundle 2.95 MB single chunk** (gzip 829 kB) | build output warning |
| 13 | **Optional CombatState fields unvalidated** — `isValidCombatState` shallow | `saveSystem.ts` |
| 14 | **Cycle ordering invariants** — ending before Chancery tail; living world outermost of outer comp | §6 |

---

## 11. Playability baseline

Cold start: `?autostart=1` skips title; otherwise TitleScreen. **Enter Imperium** →
`startNewCampaign(DEFAULT_PROFILE)` (`App.tsx:1952`; DEFAULT_PROFILE at `App.tsx:322`) → stage
`vetting`, only `polity` + `codex` nav. Trial of Spirit: 4 inquiries + Regula Octava 3D AP duel
(`PolityView.tsx:899+`, duel CTA `:1040`). After vetting verdict, stage `citizen` unlocks
skills/armory and Advance Cycle; office application → `magistrate` (Arena/War Table/Council/3D
Imperium); courtship/marriage/heirs → `domus`; rank 4+/45% dominance → `hegemon`.

Five friction points (verified against current tree):
1. **Primary CTA skips customization**: "Enter Imperium" starts canned Valerius Corvus
   (`TitleScreen.tsx:71`, `App.tsx:1952`, `DEFAULT_PROFILE` `App.tsx:322`); Customize Citizen is
   secondary (`TitleScreen.tsx:79`; hint `:111`).
2. **Stage 1 hard wall**: during vetting only polity/codex/the zero sub-tabs exist and
   `advance_cycle` is gated to citizen (`progressionGuide.ts:178-198, 220-234, 250-256`;
   HUD gate `App.tsx:2288-2291`) — a stuck player cannot earn or advance.
3. **Mandatory duel is a 2-enemy fight on 2 AP**: level-1 `heroMaxAp = min(6, 2+floor(level/3))`
   (`combatEngine.ts:596`) vs `enemy_proctor` (650) + `enemy_aspirant` (673); a defeat just returns
   to polity and the player must find the CTA again (`PolityView.tsx:1040`).
4. **Spectacle content unreachable early**: Arena sub-tab and arena cards unlock at `magistrate`
   (`actionGating.ts:147-181`; sub-tabs `progressionGuide.ts:226`); fresh saves often have no
   prisoners/asylum inmates/slaves/beasts, so launches just toast "No one from that roster is
   available for the sand." (`App.tsx:1148`, `:1218`).
5. **Leaving a finished bout is a click, not a hotkey**: the arena shows Conclude
   (`CombatArena3D.tsx:3756`, `:5108`) while documented bindings cover only 1-4, Space, M, P, Esc;
   Space ends the turn, Esc pauses. Real-time shows still need an explicit conclude to bank the
   grade/wager/challenge settlement (`App.tsx:1604`).

(Bonus) Autosave only runs while `screen === 'playing'` with 700 ms debounce; pending writes are
rescued only by `pagehide`/`visibilitychange`.

---

## 12. Outstanding gaps / what's left

- **E2E not executed here**: counts above come from importing the register functions; `LA-37`
  (Wave 36 rivals) and `LA-40` (Wave 38 Wall of Names) are written but unverified; `LA-39`
  (Wave 37 Training Yard) passed on a quiet host. Next step for whoever resumes E2E:
  `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="LA-(37|39|40)" --swiftshader`.
- Working tree has in-flight changes (office dockets / x), so line numbers may drift slightly;
  function names are the stable anchors.
- Living-world agency details (exact dispatch effect tables) live in `docs/living-world-dispatches.md`
  and the `livingWorld/*.test.ts` suite; this map covers files and hooks, not every table row.

# Living World Audit — Nation & Character Agency

**Sprint:** Living Arena (Lex Atlantis: Imperium)
**Task:** t3 — audit nation and character agency, propose the living-world build
**Owner:** world-scout (living-world auditor)
**Status:** COMPLETE (read-only audit; no game source, tests or save files modified)
**Companion doc:** [`00-codebase-map.md`](./00-codebase-map.md) — verified pipeline order, App.tsx state ownership, save-compat contract, combat launch surface.

> **Verdict in one line:** the world is a *stage*, not a *cast*. Nations are stat blocks the player
> pushes; rival leaders never move; named citizens execute generic missions but never want anything
> from the player; and the only world-initiated events are either anonymous sabotage or an optional
> LLM news feed. There is no record of who did what to whom, so consequences cannot chain.

This document is an audit plus a file-level build plan. It does not authorize code changes by
itself; §8 is the recommended cut and §7 is the containment contract that keeps feature agents out
of `App.tsx`, `types.ts`, `saveSystem.ts` and `strategyEngine.ts`.

---

## 0. Executive summary

1. **Nations only change when the player acts.** Every `stance` transition in the repository is
   reached from a player-triggered engine: `declareAlliance` (`strategyEngine.ts:508`),
   `declareWar` (`:537`), `spreadDoctrine` (`diplomacyEngine.ts:501`), `overthrowGovernment`
   (`:464`), plus religion/infiltration/psychwar/beast-legion conversions. The per-cycle pipeline
   (`strategyEngine.ts:3657-3820`) touches nations only through trade-route recomputation
   (`:3663`), rival drift (`:3694`) and mission-target damage from the player's own agents
   (`polityEngine.ts:1806`). There is no nation decision loop.
2. **There is no relation record between nations.** `NationState` (`types.ts:1635`) carries stance
   only *toward the player*. Two foreign nations cannot be at war, allied, or trade-restricted with
   each other; `TradeRoute` (`types.ts:1707`) has no diplomatic precondition beyond the player's own
   stance at either endpoint (`strategyEngine.ts:3670-3680`).
3. **Named characters have behaviour but no agenda.** `npcDisposition.ts` maps each agent to a fixed
   archetype by id hash (`:160`), derives one of seven reactions from the throne's moral register
   (`:174`), and at most contributes a **briefing sentence every fifth cycle** (`:189`).
   `npcSentiment.ts:29/77` likewise returns a mood line, not a decision. `owedFavors`
   (`types.ts:307`) is written and displayed but almost never spent as an obligation.
4. **The two closest precedents prove the pattern is buildable.** `stepArenaDemand`
   (`arenaCircuitEngine.ts:322`) is a deterministic, stage-guarded, per-cycle demand with
   fulfilment/failure consequences; `HouseholdEvent`/`SpouseState.demand`
   (`familyLifeEngine.ts:96/486`, `spouseDynamics.ts:132/151/208/258`) is a 2-4-choice dispatch
   with affinity/ethics/treasury consequences. Neither has ever been generalised beyond the house.
5. **The only world-initiated event is outsourced.** `WarTableView` auto-ingests LLM-parsed news
   every three cycles (`WarTableView.tsx:149-170` → `/api/geopolitics-news/auto`,
   `server.ts:1337`), and unresolved events silently lapse (`strategyEngine.ts:3720`). Without an
   LLM key there is no foreign initiative at all; `stepInfrastructureThreats`
   (`infrastructureThreats.ts:20`) is the sole deterministic attack, and it is anonymous, has no
   culprit, and no response beyond fortifying (`:69`).
6. **Recommendation:** one optional `livingWorld` container holding a shared `WorldDispatch` record
   plus `NationRelation` and `CharacterBond` ledgers, stepped once per cycle after the existing
   composition, fed by two pure engines (nations, characters), surfaced by one inbox panel. MVP =
   3 nation actions + 3 character actions + the shared model. Cut and ownership in §8.

---

## 1. Current-state inventory

### 1.1 The cycle pipeline (where world state actually moves)

Verified ordering (cross-checked against `00-codebase-map.md` §5.1; line numbers in
`src/game/strategyEngine.ts` unless stated):

| # | Step | Effect on world | Initiated by |
| :-- | :--- | :--- | :--- |
| 1 | Trade routes `:3663-3683` | Recomputes gross/tax/net; a route is severed if **either** endpoint is hostile | Player's stance changes only |
| 2 | Market prices `:3685-3692` | Prices move from cycle, hostile count, route count, laws | System (cosmetic economy) |
| 3 | Rival factions `:3694-3697` | `+3` influence unless disenfranchised/stigmatized | System (no action) |
| 4 | Standing missions `:3699-3718` | Preserves news-linked missions, tops up to 2 (cap 6) | System (player-facing contracts) |
| 5 | News expiry `:3719-3722` | Unresolved events lapse silently | System |
| 6 | Dynasty `:3723-3729` | Heirs age; a family argument may open on even cycles | System / household |
| 7 | Suspicion `:3737-3740` | Tyranny ≥ 25 adds +10 | System |
| 8 | Inner polity `:3742` | `stepAutonomousPolity` → agent mission progress, target-nation grip/stability loss, chronicle | Player's agents |
| 9 | Dominance cap `:3741-3753` | Idle gain tapered (2/1/0) | System |
| 10 | Opposition `:3757-3763` | Eased toward the derived index | System |
| 11 | Atrocity debt + maintenance `:3766-3777` | Typed reprisals, standing good works | Player's past acts |
| 12 | Voice lines `:3779-3788` | Public mood + NPC disposition sentences in the briefing | System (display only) |
| 13 | Ending `:3789` | Evaluates terminal/milestone endings | System |
| 14 | Outer life-sim `:3790-3810` | Household, spouse, imperial missions, arena demand, infrastructure threat, Markt/tavern/vice, undertaker, census tail | Mixed (player + system) |
| 15 | Chancery tail `:3819` | Levy/purge/audit after ending | System |

**Key structural fact:** there is **no step in this pipeline where a foreign nation or a named
character independently chooses an action toward the player or another actor**. Every nation mutation
is a parameter of a player command; every character mutation is either the player's direct
interaction or a generic mission that doesn't remember who it hurt.

### 1.2 Nations — what exists, what is static

**State (`types.ts:1635-1661`):** `id, name, capital, lat/lng, mapX/mapY, stance, regulatoryGrip
(0-100), stability (0-100), garrisonPower (1-5), regulatorName, regulatorAlive, primaryResource,
tradeValue, loreSummary`, plus optional `leaderTitle, leaderProfile, doctrineSpread, moralStance,
infiltration`.

What changes over time, and only through the player:

| Field | Change mechanism | Citation |
| :--- | :--- | :--- |
| `stance` | Alliance / war / doctrine conversion / coup / religion / infiltration / psychwar / beast-legion | `strategyEngine.ts:508,537`; `diplomacyEngine.ts:464,501`; `infiltrationEngine.ts:112`; `religionEngine.ts:176`; `psychwarEngine.ts:340`; `beastLabEngine.ts:730,856` |
| `regulatoryGrip`, `stability` | Shadow schemes, sabotage, data-centre corruption, spy missions, agent/swarm missions, news deltas, player's own legio | `strategyEngine.ts:556`; `diplomacyEngine.ts:403,431`; `polityEngine.ts:1846-1860`; `swarmEngine.ts:1037`; `strategyEngine.ts:3502` |
| `garrisonPower` | Only drops when a shadow scheme pushes stability below 40 | `strategyEngine.ts:577-580` |
| `regulatorAlive` | Only set false by coup or by a completed assassination mission | `diplomacyEngine.ts:485`; `strategyEngine.ts:3403` |
| `tradeValue` | **Never changes after `data.ts:467`** | static |
| `infiltration`, `doctrineSpread` | Player spy/doctrine actions | `infiltrationEngine.ts:42`; `diplomacyEngine.ts:529` |

**Static or invisible:**

- **No nation initiative.** No function chooses a nation action from nation state. `advanceGlobalCycle`
  never writes `stance`. A hostile nation with 5-star garrison and 90 grip does nothing to the player
  until the player declares war.
- **No nation-vs-nation relations.** No pair record, no casus belli, no foreign war, no alliance
  between NPCs. The player is the only diplomatic actor in the world.
- **No diplomacy UI surface beyond one dossier.** `WarTableView` exposes actions (alliance `:1637`,
  war `:1646`, espionage `:1600-1650`, trade `:1660-1700`), but there is no "what did this nation do
  to us / to its neighbours" record.
- **`regulatorName` is a name with no behaviour.** A dead regulator is never replaced (no
  succession), and a living regulator never reacts.
- **Subjugation is a flat annuity, not a relationship:** `IMPERIAL_TRIBUTE_PER_SUBJUGATION = 40`
  (`financeEngine.ts:65`, applied `:318`), with no demand, unrest, or revolt.
- **The only automatic nation damage is anonymous:** `stepInfrastructureThreats`
  (`infrastructureThreats.ts:20-67`) invents "enemy saboteurs" with no nation attached. The player
  cannot identify, retaliate against, or negotiate with the culprit.

### 1.3 Rival factions — statistics with a name

**State (`types.ts:1673-1684`):** `id, name, leaderName, leaderTitle, baseNationId, influence
(0-100), disenfranchised, stigmatizedSuffix, ideology, scandal` (`LeaderScandal` at `:1663`, with
`discovered` and `leveraged: none|blackmailed|exposed|imprisoned`).

- **The only autonomous movement is `+3`/cycle influence** (`strategyEngine.ts:3694-3697`), which
  saturates at 100 and is pure pressure on the Opposition index. The faction never *does* anything.
- **Scandals are inert until the player digs.** `uncoverRivalScandal` (`strategyEngine.ts:2425`) and
  `leverageRivalScandal` (`:2461`) are player-only. Nothing ever discovers or leaks a scandal on its
  own; a `LeaderScandal` can sit undiscovered for the whole campaign.
- **Leaders never react.** `leaderName` drives a portrait and a card; there is no leader action,
  demand, offer, insult, or retaliation.
- **No faction-to-faction or faction-to-nation behaviour.** `baseNationId` is only used to attribute
  influence loss (`strategyEngine.ts:583-585`).

### 1.4 Named characters (autonomous agents) — busy, but not agentic

**State (`types.ts:1317-1358`):** name, role, office, status, location, energy, loyalty, dinarii,
ethicalScore, currentActivity, `activeMission` (`:1121`), completedMissions, `relationship`
(`:304`), psyche/disorder, combat XP/level, persona/history, family fields, ambition, vices,
alcoholism/drug addiction.

- **They run missions, but the missions are the player's.** `stepAutonomousPolity`
  (`polityEngine.ts:1806-1960`) advances `activeMission.progress` by a deterministic step, and on
  completion damages a target nation (`-6 grip, -5 stability` for destabilize/recon,
  `:1846-1858`), pays the player, and self-assigns a follow-up (`:1881`). A hostile or allied nation
  is treated identically.
- **Disposition is a sentence, not a decision.** `archetypeForAgent` (`npcDisposition.ts:160`) hashes
  the agent id, so an agent's archetype never changes. `computeDispositionReaction` (`:174`) returns
  a reaction *kind*, but the only consumer is `dispositionLine` (`:189`), which returns one string
  every fifth cycle. No loyalty, mission, or relationship is written.
- **Sentiment is a sentence too.** `computePublicMood` (`npcSentiment.ts:29`) derives trust/fear/
  resentment from regime numbers; `publicMoodLine` (`:77`) returns one line on a slow cadence. No
  state is persisted.
- **`owedFavors` is a dead letter.** It is initialized (`polityEngine.ts:886,933`), incremented by
  the player's own generosity (`lifeSimEngine.ts:972`), displayed (`PolityView.tsx:2131`), and used
  in exactly two places: a BFT vote tie-break (`swarmEngine.ts:635`) and a Zersetzung eligibility
  check (`polityEngine.ts:1522`). No NPC ever *calls in* a favour.
- **Interaction is player-initiated only.** `interactWithCitizen` (`lifeSimEngine.ts:454`) offers
  converse/donate/aid/swear-bond/manipulate/brawl/pickpocket/extort. The NPC never opens the
  conversation.
- **Agent-to-agent bonds do not exist.** `SwarmMentionGraph` (`swarmEngine.ts:493-568`) is a
  *display* graph derived from comms messages; there is no persisted bond, feud, alliance, or
  rivalry between two named agents. `activeMission.partnerAgentId` (`types.ts:1129`) is a temporary
  progress buff (`polityEngine.ts:1822-1823`), not a relationship.

### 1.5 Household, spouse, dynasty — the one place characters initiate

This is the strongest existing precedent and the shape to copy.

- **Spouse demand:** `stepSpouseDynamics` (`spouseDynamics.ts:132`) rolls a demand when grievance ≥
  25 (`:151`); `rollDemand` (`:66`) chooses status/money/eliminate-heirs/child/slave. The player
  responds with `satisfySpouseDemand` (`:208`) or `defySpouseDemand` (`:258`), each with state
  consequences.
- **Household events:** `generateHouseholdEvent` (`familyLifeEngine.ts:236`) emits one unresolved
  event every other cycle (`:229`); `resolveHouseholdEvent` (`:486`) applies the chosen
  `FamilyArgumentChoice` (`types.ts:410`) to dinarii, ethics, affinity, psyche, addiction, and goal
  progress (`familyLifeEngine.ts:507-585`). This is exactly a dispatch + 2-4 responses + effects.
- **What it lacks:** the event is confined to the house. It never names a nation, a rival, or a
  civic agent, never touches `nations`/`rivalFactions`, and never creates a standing mission or an
  arena bout. Its speaker is the spouse/heir, not a political actor.

### 1.6 Arena and imperial missions — deterministic initiative, player-only choice

- **Imperator arena demand:** `generateArenaDemand` (`arenaCircuitEngine.ts:254`) is deterministic
  (seed `cycle*733 + wickedness*31 + tournamentsHeld*17`, `:258-259`), mood-driven, stage-guarded
  (`:325-326`), and has success/failure consequences (purse, fervour, suspicion)
  `evaluateArenaDemand` (`:371`). It is the closest thing to a world actor asking the player for
  something — but the actor is the Imperator (a throne, not a nation or NPC), and the demand never
  interacts with a named character.
- **Imperial missions:** `issueImperialMission` (`imperialMissionEngine.ts:336`) triggers only when
  the threat score is ≥ 28 and no mission is active; `stepImperialMissions` (`:438`) resolves or
  fails it. Accept/decline are the only responses (`:345/:356`), and the mission is issued by the
  Imperator/Markus, not by a nation or a named rival.
- **Standing missions** (`strategyEngine.ts:235`) are contracts generated from the nation list and
  rotation, not from any actor's intent.

### 1.7 The news wire — the only foreign initiative, and it is optional

- Auto-ingest once per 3-cycle window from the client: `WarTableView.tsx:149-170` calls
  `POST /api/geopolitics-news/auto`; the server parses live RSS via an LLM (`server.ts:1189-1349`).
- `applyGeopoliticalNewsEvents` (`strategyEngine.ts:3490`) stamps polarity/expiry, applies grip and
  stability deltas to the target nation, and can attach a `linkedMission`. `resolveNewsCounterAction`
  (`:3560`) is the player's single response button.
- **Failure mode:** no LLM key → no events → no world motion. Events also expire silently
  (`:3720`), and the response is a binary "counter/exploit" button with fixed costs, not a choice
  among conflicting interests.
- **Invisible:** the event's `sources` and `parsedAt` are stored but the actor behind the headline is
  never a nation with a memory; the same nation can be hit repeatedly with no relationship change.

### 1.8 Where the player can respond today

| Surface | Player action | Responds to | Citation |
| :--- | :--- | :--- | :--- |
| War Table nation dossier | alliance, war, shadow scheme, spy, sabotage, doctrine, coup, trade, aid, raid | A nation the player selected | `WarTableView.tsx:1637-1700`; `strategyEngine.ts:508-636`; `diplomacyEngine.ts:327-544` |
| War Table news wire | counter/exploit one event | An LLM headline | `WarTableView.tsx:483-530`; `strategyEngine.ts:3560` |
| Council audience | one petition per cycle to one of five seats | The player's own agenda | `CouncilView.tsx:194,301`; `audienceEngine.ts:56,321` |
| Council politics | uncover/leverage a faction scandal, draft law, dictate | A rival faction the player selected | `CouncilView.tsx:60-68`; `strategyEngine.ts:2425,2461` |
| Polity citizens | converse/donate/aid/bond/manipulate/brawl/steal/extort | A citizen the player selected | `lifeSimEngine.ts:454` |
| Polity chronicle | read agent missions and votes | Player's own agents | `polityEngine.ts:1806-1960` |
| Household | resolve one event / fulfil or defy a spouse demand | Spouse or heir | `familyLifeEngine.ts:486`; `spouseDynamics.ts:208,258` |
| Arena | fulfil/ignore an Imperator demand | The throne | `arenaCircuitEngine.ts:322,371` |
| Imperial mission | accept/decline | The Imperator / Markus | `imperialMissionEngine.ts:345,356` |

**No surface exists where a nation or a named character initiates something the player must answer.**
The closest is the spouse demand and the arena demand, both confined to the household/throne.

### 1.9 Static / invisible points (concise list)

1. `NationState.stance` has no autonomous transition; the cycle never writes it (`strategyEngine.ts:3657-3820`).
2. `NationState.tradeValue` is read-only data (`data.ts:467`).
3. No `NationRelation` / pair record exists anywhere in `CampaignState` (`types.ts:2092-2310`).
4. `RivalFaction.influence` only drifts `+3` (`strategyEngine.ts:3694`); leaders have no actions.
5. `LeaderScandal.discovered` is only set by a player spy action (`strategyEngine.ts:2425`).
6. `AutonomousAgent.relationship.owedFavors` is never called in by an NPC (`swarmEngine.ts:635`, `polityEngine.ts:1522` are the only reads).
7. `npcDisposition`/`npcSentiment` write no state — they return strings (`npcDisposition.ts:189`; `npcSentiment.ts:77`).
8. No persisted bond between two named agents; `SwarmMentionGraph` is display-only (`swarmEngine.ts:493`).
9. Household events never reference `nations`, `rivalFactions`, `standingMissions`, or the arena (`familyLifeEngine.ts:236-485`).
10. Deterministic world harm is anonymous (`infrastructureThreats.ts:20-67`).
11. News events are LLM-gated and lapse silently (`WarTableView.tsx:149-170`; `strategyEngine.ts:3720`).
12. The 3D world is ambient only: citizen patrol/crowd pose functions (`worldSimulators.ts:844,1002`) read the campaign for flavour but never write it.

---

## 2. Static-vs-reactive matrix

Legend: **S** = static (no state change over time), **R** = reactive only (changes when the player
acts), **I** = initiative (the actor initiates), **P** = partial.

| Relationship | Who initiates today | What changes | Player response | Persistence | Visibility | Verdict |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Nation → player** | Nobody. `stepInfrastructureThreats` invents anonymous saboteurs | Player resources/energy, `markusBriefing` | Fortify only | None (no culprit) | Briefing sentence | **S** (no named initiator) |
| **Nation → nation** | Nobody | Nothing. No pair record | None | None | None | **S** |
| **Nation → player (diplomatic)** | Player only | `stance`, grip, stability, trade | Alliance/war/scheme/spy | Yes (`NationState`) | War Table dossier | **R** |
| **Player → nation** | Player | Stance, grip, stability, doctrine, regulator | — | Yes | Dossier + briefing | **R** |
| **Character (civic agent) → player** | Player only (`interactWithCitizen`) | Affinity, favors, mission progress | Converse/donate/aid/bond/extort | Yes (`relationship`) | Polity citizen card | **R** |
| **Character → character** | Nobody | Nothing persisted. `partnerAgentId` only buffs progress | None | None (temporary id only) | Chronicle sentence | **S** |
| **Character → world** | Player's agents | Target nation grip/stability, faction influence, treasury | Indirect (mission auto-run) | Yes, but no actor memory | Chronicle + numbers | **P** (effect without intent) |
| **World → character** | Nobody | Nothing. Disposition/sentiment are derived, not stored | None | No | Briefing line every 5 cycles | **S** |
| **Household → player** | Spouse/heir | Grievance, demand, affinity, addiction, goals | Satisfy/defy event choices | Yes (`spouseState`, `familyLifeEvent`) | Domus panel + briefing | **I** (the one live precedent) |
| **Imperator → player** | Throne | Demands, missions, suspicion | Fulfil/ignore/accept/decline | Yes | Arena/Council | **I** (limited to throne) |
| **News → player** | LLM feed | Grip/stability, missions | Counter/exploit | Event only, expires | War Table news wire | **P** (optional, LLM-gated) |

**Reading:** the matrix has exactly two "I" rows, and both are inside the palace (household and
throne). The entire foreign world is "S" or "R". The sprint goal is to move at least the
nation→player, nation→nation, character→player, and character→character rows to "I" with persisted
memory.

---

## 3. Top 8 missing-agency gaps (ranked by player impact / effort / risk)

Scores 1-5; rank is by impact first, then effort (lower is better), then risk (lower is better).
Impact = how much the gap blocks the sprint fantasy; effort = expected implementer-days; risk =
chance of save/UI/balance regressions.

| # | Gap | Impact | Effort | Risk | Why it matters | Primary files |
| :-- | :--- | :--: | :--: | :--: | :--- | :--- |
| 1 | **No nation-initiated action toward the player** (tribute, ultimatum, raid, accusation) | 5 | 3 | 3 | The world cannot demand an answer, so the player never feels governed by foreign intent. This is the sprint's core. | `strategyEngine.ts:3657`; `types.ts:1635`; new engine |
| 2 | **No nation-to-nation relation or war** | 5 | 4 | 4 | Without pair relations, every nation action is a one-off and cannot chain (A attacks B → trade route dies → player picks a side). | new engine; `types.ts:1707` |
| 3 | **Named civic agents never initiate; disposition is display-only** | 5 | 3 | 2 | The cast is the game's best asset (persona, ambition, vices, psyche) and it never asks anything of the player. | `npcDisposition.ts:160-210`; `polityEngine.ts:1806`; `lifeSimEngine.ts:454` |
| 4 | **Rival leaders are inert; scandals are player-only** | 4 | 2 | 2 | Four named antagonists with ideology and scandal exist and never act, leak, or retaliate. Cheap, high flavour. | `types.ts:1663-1684`; `strategyEngine.ts:2425`; `WarTableView.tsx` |
| 5 | **`owedFavors` is a dead stat; NPCs never call in favours** | 4 | 2 | 1 | The relationship economy has no obligation side; generosity has no later claim. Cheapest possible "the world acts on you". | `types.ts:304-309`; `swarmEngine.ts:635`; `polityEngine.ts:1522` |
| 6 | **No NPC-NPC bond that evolves** | 4 | 3 | 3 | Rivalries/friendships between named agents are the substrate for feuds, plots, defections, and arena challenges. | `swarmEngine.ts:493` (display only); `types.ts:1317` |
| 7 | **Consequences are single-step and anonymous** (no culprit, no memory, no chain) | 4 | 3 | 3 | Even existing damage (`stepInfrastructureThreats`, agent missions) cannot be traced to an actor, so it cannot escalate or be answered. | `infrastructureThreats.ts:20`; `polityEngine.ts:1846` |
| 8 | **World events are LLM-gated or expire silently** | 3 | 2 | 2 | Deterministic play has no storyteller; the same headline can hit a nation repeatedly with no relationship change. | `WarTableView.tsx:149`; `strategyEngine.ts:3490`; `server.ts:1337` |

**Deliberate non-gaps** (do not build): a full economy simulation of each nation, per-nation LLM
dialogue, real-time 3D agents on the map. They add cost without adding answerable intent.

---

## 4. Nation proposals

All proposals use the shared dispatch model in §6. Each entry gives: state shape, pure API, player
responses and consequences, UI, save compatibility, tests, docs, and files. Numeric constants are
*tunable defaults*; they must be centralized in the engine and, if quoted in a guide, registered in
`docParityRegistry.ts`.

### N1 — Tribute Demand (`tribute_demand`)

**Fantasy:** a confident foreign power bills the Imperium for "security of the trade corridor" and
expects payment before the next cycle.

**Trigger / eligibility:** at least one non-subjugated nation with `stability ≥ 55` and
(`stance === 'hostile'` or (`stance === 'neutral'` and `tradeValue ≥ 120`)); stage ≥ `magistrate`;
no tribute dispatch already pending from that nation. Deterministic pick weighted by
`garrisonPower × tradeValue`, salted by cycle.

**State shape:** uses `WorldDispatch` (§6) with `source:'nation'`, `kind:'tribute_demand'`,
`actorId: nationId`, and `payload: { amountDinarii: number; alternative: 'close_route' | 'open_route' }`.
A resolved response writes `NationRelation.value` and may add `casusBelli` when refused.

**Pure API:**
```ts
// src/game/livingWorld/nationAgency.ts
export function planTributeDemand(
  campaign: CampaignState,
  rng: Rng
): WorldDispatch | null;
```
Called by `planNationDispatches(campaign, seq)` in the same file; no mutation.

**Player responses (3):**

| Response | Cost | Nation effect | Player effect | Chain |
| :--- | :--- | :--- | :--- | :--- |
| `pay` | `amountDinarii` (scales with `tradeValue`, e.g. 60-180) | `stability +4`, relation `+12` | `dominance -1` (seen as bought peace) | Route to that nation stays open |
| `refuse` | 0 | `stability -6`, relation `-15`, `casusBelli = 'unpaid_tribute'` | `opposition +3` (foreign contempt) | Next cycle border-raid bias +1 tier |
| `counter_offer` | `amountDinarii / 2` | relation `+4` | `dinarii -half`, `shadow +2` | Opens an embassy flag (`embassyLevel` 1) |

**Consequences:** relation is the persistent memory; refused tribute raises the probability of N2
next cycle for that nation. All effects clamped and finite.

**UI:** inbox card with nation portrait/leader name, amount, and 3 buttons; the chosen response's
`outcomeText` is appended to `markusBriefing` and `WorldDispatch.history`.

**Save compatibility:** new optional `livingWorld` field; absent in old saves → empty. The dispatch
record is plain JSON numbers/strings. No schema bump required if the field is optional (see §6.4).

**Tests:** `nationAgency.test.ts` — generation determinism (same seed → same dispatch); no dispatch
before `magistrate`; `pay` debits exactly the amount and refuses when unaffordable; `refuse` sets
`casusBelli`; relation clamps; expiry lapses without applying the response.

**Docs:** `docs/gameplay-complete-guide.md` §III (a new "Living World Dispatches" subsection) and
`docs/feature-overview-good-and-evil.md` §10 (diplomacy row). Register any quoted constants in
`docParityRegistry.ts`.

**Files:** `src/game/livingWorld/nationAgency.ts`, `nationActions.ts`, `nationAgency.test.ts`;
shared `livingWorld/model.ts` (§6). No edits to `types.ts` except the single field added by the
integrator.

---

### N2 — Border Raid with a Named Culprit (`border_raid`)

**Fantasy:** a hostile nation's "deniable" operators burn a power plant or breach a data sanctuary —
and this time they sign their work.

**Trigger / eligibility:** `hostileCount ≥ 1`; stage ≥ `magistrate`; pick the hostile nation with
the highest `garrisonPower` (tie-break by lowest relation). Deterministic probability gate, e.g.
`rng() < 0.35 + 0.05 × hostileCount`, capped. Prefer to replace/augment
`stepInfrastructureThreats` rather than run both; see §8 conflict note.

**State shape:** `WorldDispatch` with `kind:'border_raid'`, `payload: { targetKind:
'power_plant' | 'data_sanctuary'; targetId?: string; energyLoss: number; escalation: number }`.

**Pure API:**
```ts
export function planBorderRaid(campaign: CampaignState, rng: Rng): WorldDispatch | null;
```

**Player responses (4):**

| Response | Cost | Effect | Chain |
| :--- | :--- | :--- | :--- |
| `retaliate` | 0 | nation `stability -8`, relation `-20`; `recordDeed('harsh_punishment')`? (avoid) | Emits `issue_standing_mission` (siege/assassination) against the raider, once |
| `fortify_and_demand` | 120 DA | player `infrastructureFortifiedCycles = 6`; nation relation `+2` | No mission; sets `casusBelli` if already hostile |
| `negotiate` | 80 DA | relation `+10`, nation `stability +3` | `opposition +1`; ends the raid chain |
| `ignore` | 0 | energy `-energyLoss`, `dominance -1` | `opposition +2`; next raid probability +0.1 |

**Consequences:** the culprit is named in the dispatch (`actorName`), so the player can finally
retaliate against a specific nation; the `retaliate` chain is the first cross-link to a standing
mission.

**UI:** card with "who burned it" + target, and a link to the War Table dossier; `retaliate`
response's emitted mission appears in the existing standing-missions list (no new UI).

**Save compatibility:** same container; `targetId` is validated at resolution (a destroyed/absent
plant fails safe to energy loss).

**Tests:** deterministic raid target; `retaliate` emits exactly one mission even if resolved twice
(idempotency key); `ignore` never drives energy below 0; expiry lapses with a smaller penalty than
`ignore`.

**Docs:** guide §VIII (War Table) and §III; feature overview §10.

**Files:** `nationAgency.ts`, `nationActions.ts`, `nationAgency.test.ts`; optionally deprecate the
anonymous branch of `infrastructureThreats.ts` in the same PR (integrator decision).

---

### N3 — Alliance Offer with a Condition (`alliance_offer`)

**Fantasy:** a neutral power will sign the Atlantean Pact — if the Imperium stops trading with its
rival, repeals a law, or pays a dowry. The offer is a decision, not a button.

**Trigger / eligibility:** `stance === 'neutral'`; `relation` above a floor (e.g. ≥ 20) or
`doctrineSpread ≥ 25`; stage ≥ `magistrate`; no pending offer from that nation. The condition is
chosen deterministically from: `close_route_to_rival`, `repeal_law` (an enacted law they dislike),
`tribute` (DA), or `denounce_faction` (a rival faction based in another nation).

**State shape:** `WorldDispatch` `kind:'alliance_offer'`, `payload: { condition:
'close_route' | 'repeal_law' | 'tribute' | 'denounce'; conditionTargetId?: string; tributeAmount?:
number; expiresCycle }`. Accepting transitions `stance` to `allied` and opens a relation record.

**Pure API:**
```ts
export function planAllianceOffer(campaign: CampaignState, rng: Rng): WorldDispatch | null;
```

**Player responses (3):**

| Response | Requirement | Effect | Chain |
| :--- | :--- | :--- | :--- |
| `accept` | condition satisfiable; for `tribute`, DA available | `stance:'allied'`; relation `+25`; `tradeValue +10`; `doctrineSpread +5` | Emits `open_trade_route` command (only if a partner route is legal) |
| `decline` | — | relation `-10`; nation `stability +2` (defiance respected) | May bias the nation toward N4 next |
| `counter` | 60 DA | relation `+8`; condition softened (e.g. half tribute) | No alliance this cycle; offer may return |

**Consequences:** this is where `NationRelation` pays off; accepting a condition that harms a third
nation lowers *that* nation's relation and can trigger N5 (its retaliation). The condition must be
checked against live state at resolution, not at generation.

**UI:** card shows the condition in plain language and a "what this costs X" line; accepting a
condition that severs a route shows the route name.

**Save compatibility:** the condition is a string + optional id; resolution re-validates. No new
top-level fields.

**Tests:** accept only when the condition is currently satisfiable; accepting does not duplicate an
existing alliance; closing a route marks exactly the matching `TradeRoute.active=false`; counter
never grants the alliance.

**Docs:** guide §III/§VIII; feature overview §10; finance guide if route closure affects yield.

**Files:** `nationAgency.ts`, `nationActions.ts`, `nationAgency.test.ts`.

---

### N4 — Espionage Accusation & Sanctions (`espionage_accusation`)

**Fantasy:** a foreign regulator publicly accuses the Imperium of running sleeper cells and slaps
sanctions on a corridor. The player must deny, pay, or expose the accuser's own scandal.

**Trigger / eligibility:** a nation with `infiltration ≥ 20` **or** any player `sleeperCells` planted
in it; `relation` below a threshold; stage ≥ `magistrate`. The accusation names the actual
`sleeperCell` id when one exists, so the fiction is grounded in player state.

**State shape:** `WorldDispatch` `kind:'espionage_accusation'`, `payload: { cellId?: string;
sanctionRouteId?: string; compensation: number }`. Resolution can sever a route via command and/or
set `LeaderScandal.discovered` on the *accuser's* faction if the player counter-exposes.

**Pure API:**
```ts
export function planEspionageAccusation(campaign: CampaignState, rng: Rng): WorldDispatch | null;
```

**Player responses (4):**

| Response | Requirement | Effect | Chain |
| :--- | :--- | :--- | :--- |
| `deny` | — | relation `-8`; nation `regulatoryGrip +5`; player `suspicion +4` | Sanctions: sever `sanctionRouteId` |
| `compensate` | 100-160 DA | relation `+15`; sanctions lifted; `shadow +2` | Cell remains planted |
| `expose_accuser` | a discovered scandal on that faction | relation `-20`; faction `influence -15`; player `dominance +3` | Emits `record_deed`? (use existing deed) |
| `sacrifice_cell` | cell exists | cell burned; relation `+10`; player loses the asset | Removes the cell |

**Consequences:** finally gives `LeaderScandal` a use and makes sleeper cells a liability as well as
an asset. Sanctions affect trade yield next cycle through the existing route economics.

**UI:** card shows the accused cell (if any) and the sanctioned route; `expose_accuser` is disabled
with a reason when no discovered scandal exists.

**Save compatibility:** `cellId`/`routeId` re-validated; stale ids no-op safely.

**Tests:** accusation only when a cell/infiltration exists; `sacrifice_cell` removes exactly one
cell; sanctions sever one route and the next cycle's yield reflects it; `expose_accuser` requires
`scandal.discovered`.

**Docs:** guide §III/§VIII; `docs/zersetzung-and-propaganda.md` if sanctions interact with
propaganda.

**Files:** `nationAgency.ts`, `nationActions.ts`, `nationAgency.test.ts`; reads
`strategyEngine.ts` state only (no edits).

---

### N5 — Inter-Nation War & Peace (`inter_nation_war` / `peace_offer`)

**Fantasy:** two foreign powers go to war. The Imperium can back one, mediate, sell arms, or close
its corridors — and the war changes routes, prices, and the missions available.

**Trigger / eligibility:** at least two non-subjugated nations with `relation` below -20 (or one
`hostile` and one `neutral` at low relation); stage ≥ `magistrate`; a cooldown (e.g. no pair war in
the last 4 cycles). If no relation record exists yet, seed pair relations deterministically from
`moralStance` compatibility and trade overlap. The aggressor is the higher `garrisonPower`; the
defender is the lower `stability`. Peace offers are generated when a war pair has persisted ≥ 3
cycles or a combatant's stability ≤ 25.

**State shape:** `NationRelation` gains `atWarWith: string | null`, `warSinceCycle`,
`tradeOpen: boolean`, `embassyLevel: 0-3`. Dispatch `kind:'inter_nation_war'`,
`payload: { aggressorId; defenderId; warId }`, or `kind:'peace_offer'` with `payload: { warId;
terms: 'white_peace' | 'tribute' | 'client_state' }`.

**Pure API:**
```ts
export function planInterNationWar(campaign: CampaignState, rng: Rng): WorldDispatch | null;
export function stepNationRelations(campaign: CampaignState): CampaignState; // passive drift
export function settleWarPair(campaign: CampaignState, warId: string, outcome: WarOutcome): CampaignState;
```

**Player responses (4) for war:**

| Response | Cost | Effect | Chain |
| :--- | :--- | :--- | :--- |
| `back_aggressor` | 80 DA + `shadow +3` | aggressor relation `+20`; defender relation `-25`; defender `stability -5` | Opens/keeps a route with aggressor; defender adds `casusBelli` |
| `back_defender` | 80 DA | defender relation `+20`; aggressor relation `-25` | Emits a defensive standing mission |
| `mediate` | 120 DA + `dominance -2` | both relations `+8`; war ends if both stability ≥ 30 | `peace_offer` next cycle with `white_peace` |
| `sell_arms` | 0 | `dinarii +60-120`; both relations `-5`; `shadow +5` | Prices for `promethium` spike next cycle |

**Consequences:** war severs **both** nations' routes with each other and with the player unless a
side is backed. The player's own `TradeRoute` records are toggled by command, not by editing
`strategyEngine`. Peace terms can create a `client_state` (allied or subjugated) or tribute.

**UI:** War Table gains a small "Foreign Wars" strip (inside the new inbox panel is acceptable for
MVP) listing the pair, sides, and the four responses; a war pair is also visible on the nation
dossier as "at war with X".

**Save compatibility:** `NationRelation` is inside `livingWorld`, so `NationState` is untouched and
the `saveSystem.ts:399` nations normalizer does not change. `warId` is derived from the pair +
start cycle, so it is stable across saves.

**Tests:** pair relations seed deterministically; a war severs only the pair's routes plus the
player's routes with both sides unless backed; backing one side keeps that side's route; peace
settles once (idempotent); no war before `magistrate`; a war pair cannot re-declare in the cooldown.

**Docs:** guide §VIII (War Table) + §III; finance guide (route severance); feature overview §10.

**Files:** `nationAgency.ts`, `nationActions.ts`, `nationRelations.ts` (drift + war settlement),
`nationAgency.test.ts`, `nationRelations.test.ts`.

---

### N6 — Embassy Ladder (`embassy_ladder`) — stretch

A slow, persistent relationship track (`embassyLevel 0-3`) that gates N1/N3/N5 and unlocks
"ambassador" flavour. Not in the MVP cut; it is the natural second sprint because it turns isolated
dispatches into a relationship the player can invest in.

---

## 5. Character proposals

All use `WorldDispatch` (§6) with `source:'character'`. Selection reads `npcDisposition`
(archetype + throne register) and `autonomousAgents[].relationship/ambition/loyalty/psyche`, but
**writes** only through the dispatch resolution.

### C1 — Citizen Petition (`npc_petition`)

**Fantasy:** a named citizen — the sycophant, the reformist, the clerk — asks the throne for
something concrete: an office, a stipend, a patron, a place for their kin.

**Trigger / eligibility:** one agent chosen deterministically from the civic roster, weighted by
(`ambition ≥ 60`) + (`affinity < 30`) + (`owedFavors > 0`); stage ≥ `citizen`; no petition pending
from that agent for 3 cycles. The petition kind is drawn from the archetype: sycophant → stipend;
reformist → office/law; clerk → audit/patronage; denouncer → action against a rival; grieving parent
→ mercy for a prisoner. This makes archetypes *mean* something without changing them.

**State shape:** `WorldDispatch` `kind:'npc_petition'`, `payload: { petitionKind:
'stipend' | 'office' | 'patronage' | 'mercy' | 'denounce'; amountDinarii?: number; targetId?:
string }`.

**Pure API:**
```ts
export function planCitizenPetition(campaign: CampaignState, rng: Rng): WorldDispatch | null;
```

**Player responses (3):**

| Response | Cost | Effect | Chain |
| :--- | :--- | :--- | :--- |
| `grant` | `amountDinarii` or office eligibility | affinity `+18`, loyalty `+10`, `ethical +4` | For `office`, sets `relationship.lastInteraction`; no office is granted without `polityEngine` eligibility (validator returns a reason) |
| `refuse` | 0 | affinity `-12`, loyalty `-8`, psyche `-3` | Raises that agent's plot/defection weight next cycle (C5) |
| `exploit` | 0 | `dominance +2`, `shadow +4`, affinity `-20` | Records a deed via existing `recordDeed` if the engine is allowed (optional) |

**Consequences:** makes the disposition layer legible; refusal is a real risk because it feeds C5.
No new top-level state; all writes go to the existing agent (`relationship`, `loyalty`, `psyche`).

**UI:** inbox card with the agent portrait (`characterPortraits`) and their spoken line; grant is
disabled with the reason when the treasury/office gate fails.

**Save compatibility:** new container only; agent ids re-validated at resolution (an agent removed
by a Markus purge no-ops safely).

**Tests:** deterministic agent/kind selection; grant debits and clamps; refuse lowers loyalty but
never below 0; expired petition applies no effects; an unknown agent id lapses.

**Docs:** guide §III (Council) + `docs/family-relationships.md`? The citizen layer is described in
the gameplay guide; keep it to one doc to avoid doc-owner conflicts.

**Files:** `src/game/livingWorld/characterAgency.ts`, `characterActions.ts`,
`characterAgency.test.ts`; reads `npcDisposition.ts` (no edits).

---

### C2 — Rivalry / Feud (`npc_rivalry`)

**Fantasy:** two named citizens hate each other. One comes to the throne to ruin the other; backing
a side has consequences that outlive the scene.

**Trigger / eligibility:** two agents whose `CharacterBond.value` is below -20 (seeded from
opposing archetypes, e.g. denouncer vs reformist, or from a contested mission target); at least one
of them has `ambition ≥ 55`; stage ≥ `citizen`; no pending feud dispatch for the pair in 3 cycles.

**State shape:** `WorldDispatch` `kind:'npc_rivalry'`, `payload: { aId; bId; ask: 'demote' |
'expose' | 'sabotage_mission' }`. Resolution writes `CharacterBond` and both agents' loyalty/
psyche.

**Pure API:**
```ts
export function planRivalry(campaign: CampaignState, rng: Rng): WorldDispatch | null;
```

**Player responses (3):**

| Response | Cost | Effect | Chain |
| :--- | :--- | :--- | :--- |
| `back_a` | 0 | A loyalty `+10`, affinity `+8`; B loyalty `-12`, psyche `-4`; bond `-15` | B's active mission progress `-20` if `sabotage_mission` |
| `mediate` | 50 DA | both loyalty `+4`, bond `+10`, `ethical +3` | Ends the feud chain for 5 cycles |
| `ignore` | 0 | bond `-8`; both loyalty `-2` | Raises the chance of an arena challenge (C6) or a defection (C5) |

**Consequences:** the first persisted NPC-NPC relationship; it is the substrate for C5/C6 and gives
the chronicle something true to report.

**UI:** card shows both portraits and the ask; a "who is this?" tooltip explains the bond label.

**Save compatibility:** `CharacterBond` lives in `livingWorld`; agent pair ids re-validated.

**Tests:** bond seeding is deterministic; backing A shifts exactly both agents; mediate cannot be
spammed (cooldown); a pair with a missing agent lapses; bond clamps [-100,100].

**Docs:** guide §III; optionally `docs/family-relationships.md` if the feud touches the household.

**Files:** `characterAgency.ts`, `characterActions.ts`, `characterAgency.test.ts`.

---

### C3 — Favour Called (`favor_called`)

**Fantasy:** someone the sovereign once helped now asks for a return — a prisoner released, a kin
sponsored, a debt forgiven. Generosity becomes a claim.

**Trigger / eligibility:** any agent with `owedFavors > 0`; stage ≥ `citizen`; no pending favour
from that agent. The ask is tied to live state: a prisoner in `campaign.prisoners`, a slave in
`campaign.slaves`, a treasury sum, or an arena slot for a kin.

**State shape:** `WorldDispatch` `kind:'favor_called'`, `payload: { favorKind: 'release_prisoner' |
'manumit_slave' | 'stipend' | 'arena_slot'; targetId?; amountDinarii? }`.

**Pure API:**
```ts
export function planFavorCalled(campaign: CampaignState, rng: Rng): WorldDispatch | null;
```

**Player responses (3):**

| Response | Requirement | Effect | Chain |
| :--- | :--- | :--- | :--- |
| `honour` | the target exists | `owedFavors -1`; affinity `+15`; loyalty `+8`; for `release_prisoner`, removes the prisoner and `ethical +3` | Clears the obligation |
| `buy_out` | `amountDinarii` | `owedFavors -1`; affinity `+4`; `shadow +2` | Clears the obligation |
| `refuse` | — | `owedFavors` stays; affinity `-10`; loyalty `-5` | The favour may return with a harder ask |

**Consequences:** finally spends the dead `owedFavors` stat and makes the player's past generosity
legible. No new top-level state.

**UI:** card states the favour and the exact target ("release Marcia's brother, Prisoner #12");
`honour` disabled with a reason if the target no longer exists.

**Save compatibility:** target ids re-validated at resolution; stale targets lapse.

**Tests:** only agents with favours > 0 generate; honour clears exactly one favour and the target;
buy-out refuses when unaffordable; refuse leaves the favour count intact.

**Docs:** guide §III.

**Files:** `characterAgency.ts`, `characterActions.ts`, `characterAgency.test.ts`.

---

### C4 — Scandal / Blackmail (`npc_scandal`)

**Fantasy:** a clerk with a ledger, or a denouncer with a witness, knows what the throne did. They
want silence money or an office — or they will talk.

**Trigger / eligibility:** the campaign has a recent negative deed (`campaign.deeds`,
`clearedStigmaDeeds`, `notoriety ≥ 20`) and an agent with `archetype` denouncer/clerk and
`loyalty < 60`; stage ≥ `magistrate`; cooldown 5 cycles. The scandal references the actual deed kind.

**State shape:** `WorldDispatch` `kind:'npc_scandal'`, `payload: { deedKind: DeedKind; demand:
'silence_money' | 'office' | 'retract'; amountDinarii }`.

**Pure API:**
```ts
export function planScandal(campaign: CampaignState, rng: Rng): WorldDispatch | null;
```

**Player responses (3):**

| Response | Cost | Effect | Chain |
| :--- | :--- | :--- | :--- |
| `pay_silence` | `amountDinarii` | loyalty `+6`, `suspicion +2` | Clears the risk |
| `silence_them` | 0 | `shadow +8`, `suspicion +8`, `ethical -6`; agent loyalty `-15`, psyche `-8` | Records a deed (existing `recordDeed`) if available; high risk of C5 |
| `let_it_break` | 0 | `opposition +8`, `dominance -3`, `ethical +2` | No deed; the scandal becomes public in the briefing |

**Consequences:** ties the moral ledger to a named accuser; makes `shadow`/`suspicion` choices
matter in a scene, not just a number.

**UI:** card quotes the deed and names the agent; `silence_them` carries a visible risk hint.

**Save compatibility:** deed kind is a string from an existing enum; unknown kinds lapse.

**Tests:** only when a qualifying deed exists; each response applies its tuple; `let_it_break`
never removes the deed; idempotent resolution.

**Docs:** guide §III; `docs/feature-overview-good-and-evil.md` §I if the ethical tuple is quoted.

**Files:** `characterAgency.ts`, `characterActions.ts`, `characterAgency.test.ts`.

---

### C5 — Defection Plot (`defection_plot`)

**Fantasy:** a passed-over agent with ambition and a foreign patron plans to leave with what they
know. The player can purge, pardon, or let them go — and a nation may be waiting for them.

**Trigger / eligibility:** agent with `loyalty ≤ 30`, `ambition ≥ 60`, and a nation with
`infiltration ≥ 25` (or the agent's `role` matching a nation's `primaryResource`); stage ≥
`magistrate`; not the spouse (the spouse has its own runaway logic, `spouseDynamics.ts:157`).

**State shape:** `WorldDispatch` `kind:'defection_plot'`, `payload: { agentId; toNationId;
intelValue: number }`. Resolution can remove the agent (`autonomousAgents` filter), transfer
`intelValue` to the nation (`regulatoryGrip +`, `infiltration +`), and write the nation relation.

**Pure API:**
```ts
export function planDefection(campaign: CampaignState, rng: Rng): WorldDispatch | null;
```

**Player responses (3):**

| Response | Cost | Effect | Chain |
| :--- | :--- | :--- | :--- |
| `purge` | 0 | agent removed; other agents' loyalty `+2` (fear), `tyranny +5`, `ethical -4` | Records a deed; may trigger a faction scandal |
| `pardon` | 60 DA | loyalty `+20`, affinity `+15`, `ethical +4` | Clears the plot; the nation relation `-5` |
| `let_go` | 0 | agent removed; nation `infiltration +10`, `regulatoryGrip +5`; relation `-10` | Emits an espionage accusation (N4) next cycle |

**Consequences:** the cleanest cross-link between a character and a nation; makes loyalty a real
risk rather than a number.

**UI:** card names the agent and the patron nation; `pardon` shows the cost; `let_go` warns about
the intel loss.

**Save compatibility:** agent/nation ids re-validated; removing an agent must also clear
`dynasty.spouseAgentId` if it somehow targets a spouse (guard) and any `swarm.memberAgentIds`
reference (mirror `markusLedger` purge behaviour).

**Tests:** never targets the spouse; purge removes exactly one agent and cleans swarm membership;
pardon restores loyalty and cannot exceed 100; let_go raises nation infiltration; idempotency.

**Docs:** guide §III; `polityEngine.ts` purge doc cross-link.

**Files:** `characterAgency.ts`, `characterActions.ts`, `characterAgency.test.ts`.

---

### C6 — Arena Challenge (`arena_challenge`)

**Fantasy:** a named champion — a citizen-gladiator, a rival's protégé, or a denouncer with a
crowd — calls the sovereign (or the sovereign's heir/spouse) onto the sand. The crowd expects an
answer.

**Trigger / eligibility:** stage ≥ `magistrate` (arena is stage 3 per `stepArenaDemand` guard,
`arenaCircuitEngine.ts:325`); `arenaRecord.crowdFervor ≥ 40` or `streak ≥ 2`; a named agent with
`combatXp`/`combatLevel` or a rival faction leader as champion; cooldown 4 cycles. This is the
sprint's bridge to crowd spectacle.

**State shape:** `WorldDispatch` `kind:'arena_challenge'`, `payload: { challengerAgentId?:
string; challengerName: string; target: 'player' | 'heir' | 'spouse'; stakes:
'crowd_favour' | 'purse' | 'honour'; category: ArenaCategory; chainId?: string }`. It does not
mutate `arenaRecord` until the bout settles.

**Pure API:**
```ts
export function planArenaChallenge(campaign: CampaignState, rng: Rng): WorldDispatch | null;
export function settleArenaChallenge(
  campaign: CampaignState,
  challengeId: string,
  result: { won: boolean; spectacle: number }
): CampaignState;
```

**Player responses (3):**

| Response | Requirement | Effect | Chain |
| :--- | :--- | :--- | :--- |
| `accept` | — | Marks dispatch `accepted`; App launches a `gladiator_games` encounter via the existing `launchCombatMission` (`App.tsx:790`) | On settlement: `arenaRecord` wins/streak/fervour via `advanceArenaCircuit`; challenger loyalty/psyche |
| `appoint_champion` | 80 DA | `crowdFervor -5` (the sovereign hides), `dominance +1` | Resolves deterministically from champion stats + disposition (no combat launch) |
| `refuse` | — | `crowdFervor -10`, `suspicion +4`, `dominance -2` | The crowd remembers; next challenge sooner |

**Consequences:** connects a named character to the arena economy without duplicating
`stepArenaDemand`; the crowd's reaction is written through the existing `arenaRecord` fields only.

**UI:** card in the inbox with challenger portrait and stakes; `accept` shows a "Enter the sand"
button that calls the existing launcher. **No new combat plumbing in the MVP:** the bout is a normal
`gladiator_games` encounter; the challenger's name is carried in the dispatch/briefing, and
settlement uses the existing combat conclusion. A true named-enemy combatant is a stretch owned by
the combat agent (it requires a `createCombatEncounter` option, `combatEngine.ts:548`).

**Save compatibility:** `chainId` lets settlement find the dispatch after a save/load; if the bout
is abandoned, the challenge lapses at expiry with the `refuse` penalty (never a free win).

**Tests:** no challenge before `magistrate`; accept marks exactly one accepted dispatch; settlement
is idempotent (settling twice does not double-count wins); refuse applies the crowd penalty;
appoint resolves without a `CombatState`.

**Docs:** `docs/arena-breeding-gambling.md` (crowd/demand section) + guide §VII; the arena doc is
doc-parity-tested, so any quoted number must be registered.

**Files:** `characterAgency.ts`, `characterActions.ts`, `arenaChallenge.ts`,
`characterAgency.test.ts`; **no** edits to `combatEngine.ts` in the MVP.

---

## 6. Shared model recommendation

### 6.1 One optional container, one dispatch record

Do **not** add two parallel state trees. Both engines need the same lifecycle (create → pending →
respond → expire → archive), the same caps, the same deterministic ids, and the same UI. Use:

```ts
// src/game/livingWorld/types.ts  (new file; imports only type-only symbols from ../types)
export type WorldDispatchSource = 'nation' | 'character';
export type WorldDispatchStatus = 'pending' | 'accepted' | 'resolved' | 'lapsed';

export type WorldDispatchKind =
  // nations
  | 'tribute_demand' | 'border_raid' | 'alliance_offer'
  | 'espionage_accusation' | 'inter_nation_war' | 'peace_offer'
  // characters
  | 'npc_petition' | 'npc_rivalry' | 'favor_called'
  | 'npc_scandal' | 'defection_plot' | 'arena_challenge';

export interface WorldEffectDelta {
  nation?: {
    nationId: string;
    stance?: NationStance;
    stability?: number;
    regulatoryGrip?: number;
    tradeValue?: number;
    infiltration?: number;
    doctrineSpread?: number;
  };
  player?: {
    dinarii?: number;
    dominance?: number;
    oppositionPower?: number;
    ethicalScore?: number;
    tyranny?: number;
    shadow?: number;
    suspicion?: number;
    energy?: number;
  };
  actor?: {
    agentId: string;
    loyalty?: number;
    affinity?: number;
    psyche?: number;
    favors?: number;
    loyaltyToOthers?: number;
  };
  relation?: { pairKey: string; delta: number; casusBelli?: string | null };
  commands?: WorldCommand[];
}

export type WorldCommand =
  | { kind: 'sever_trade_route'; routeId?: string; nationId?: string }
  | { kind: 'open_trade_route'; fromNationId: string; toNationId: string }
  | { kind: 'issue_standing_mission'; nationId: string; missionType?: MissionType }
  | { kind: 'mark_defection'; agentId: string; toNationId: string }
  | { kind: 'record_bond'; aId: string; bId: string; delta: number; label: string }
  | { kind: 'launch_arena_bout'; challengeId: string; category: ArenaCategory }
  | { kind: 'record_deed'; deed: DeedKind; note: string };

export interface WorldResponse {
  id: string;                 // unique within the dispatch: 'pay' | 'refuse' | 'counter' | ...
  label: string;
  hint: string;               // one-line cost/effect preview
  requiresDinarii?: number;
  requiresOffice?: DoctrinalOfficeId;
  effects: WorldEffectDelta;
  outcomeText: string;
}

export interface WorldDispatch {
  id: string;                 // deterministic: `wd_${cycle}_${seq}_${kind}_${actorKey}`
  cycle: number;
  expiresCycle: number;       // cycle + DISPATCH_TTL_CYCLES
  source: WorldDispatchSource;
  kind: WorldDispatchKind;
  actorId: string;            // nation id, agent id, or pair key
  actorName: string;
  targetNationId?: string;
  targetAgentId?: string;
  headline: string;
  body: string;
  clauseRef: string;
  urgency: 'low' | 'normal' | 'high';
  responses: WorldResponse[]; // 2..4, never empty
  status: WorldDispatchStatus;
  resolvedCycle?: number;
  chosenResponseId?: string;
  consequenceNote?: string;
  linkedNewsEventId?: string;
  linkedMissionId?: string;
  linkedDemandId?: string;
  seedSalt: number;
}

export interface NationRelation {
  pairKey: string;            // `${a}|${b}` with ids sorted
  value: number;              // -100..100
  casusBelli?: string | null;
  atWarWith?: string | null;
  warSinceCycle?: number;
  tradeOpen?: boolean;
  embassyLevel?: 0 | 1 | 2 | 3;
  lastEventCycle?: number;
}

export interface CharacterBond {
  pairKey: string;            // sorted agent ids
  value: number;              // -100..100
  label: 'Feud' | 'Rival' | 'Ally' | 'Confidant' | 'Kin';
  lastCycle: number;
  history?: string[];         // cap 3
}

export interface LivingWorldState {
  version: 1;
  seq: number;                // monotonic; persisted for deterministic ids
  dispatches: WorldDispatch[]; // pending/accepted, cap 8
  history: WorldDispatch[];    // resolved/lapsed, newest first, cap 20
  relations: NationRelation[]; // cap 45 (10 nations => 45 pairs)
  bonds: CharacterBond[];      // cap 32
  lastStepCycle: number;
}
```

`CampaignState` gains exactly one optional field:

```ts
livingWorld?: LivingWorldState;
```

A type-only cycle is safe: `livingWorld/types.ts` uses `import type { ... } from '../types'`, which
is erased at runtime, while `types.ts` uses `import type { LivingWorldState } from
'./livingWorld/types'`. Do not add runtime imports in either direction.

### 6.2 Caps, expiry and generation budget

| Constant | Default | Rationale |
| :--- | :--- | :--- |
| `MAX_PENDING` | 3 | One decision in front of the player at a time plus a queue; more becomes a second job. |
| `MAX_ACTIVE_TOTAL` | 8 | Hard cap on the array so a save never grows unbounded. |
| `MAX_HISTORY` | 20 | Enough for a chronicle/inbox log, small enough for localStorage. |
| `MAX_RELATIONS` | 45 | `n=10` nations ⇒ 45 unordered pairs. |
| `MAX_BONDS` | 32 | Enough for civic rivalries without O(n²) growth. |
| `DISPATCH_TTL_CYCLES` | 2 | Two cycles to answer; then lapse with a mild consequence. |
| `DISPATCHES_PER_CYCLE` | 1 nation + 1 character | Deterministic, bounded, testable. |

Lapse is **not** free but must never brick a run: apply the smaller of the response penalties (e.g.
`relation -5`, `loyalty -3`) and never a treasury seizure the player didn't see.

### 6.3 Deterministic seeding and ids

- No `Math.random`, no `Date.now` in persisted ids. Use `mulberry32` (exported from
  `lifeSimEngine.ts:249`, already the repo standard) with
  `seed = hash32(cycle * 7919 + seq * 131 + hashString(actorKey) + seedSalt)`; a local FNV-1a
  `hashString` is already the convention (`npcDisposition.ts:158-165`).
- `seq` lives in `LivingWorldState` and increments only when a dispatch is created, so the same
  campaign + same sequence replays identically.
- One engine call per cycle, one dispatch per source per cycle: the step is a pure function
  `stepLivingWorld(campaign) → campaign`, and `planNationDispatches` / `planCharacterDispatches`
  are pure inspectors of the current campaign.

### 6.4 Save compatibility and normalizer

- The field is optional, so an old save without `livingWorld` loads as `undefined`; every reader
  uses `campaign.livingWorld ?? EMPTY_LIVING_WORLD`. No schema bump is required for the field
  itself.
- **But** the `saveSystem.ts:375` registry is exhaustive: `Record<keyof CampaignState,
  CampaignFieldNormalizer>`. Adding the field is a compile error until the integrator adds one row:
  `livingWorld: (value) => normalizeLivingWorld(value)`. This is the single mandatory
  `saveSystem.ts` edit. `normalizeLivingWorld` lives in `livingWorld/normalize.ts`:
  - drops non-objects and unknown `kind`/`source` values;
  - clamps every numeric field and every relation/bond value;
  - de-dupes `id`s, keeps the newest `MAX_ACTIVE_TOTAL`/`MAX_HISTORY`;
  - drops a dispatch whose `responses` is empty;
  - rebuilds `pairKey` from sorted ids;
  - returns `EMPTY_LIVING_WORLD` on garbage.
- Do not persist resolved effects separately; the dispatch + history is the audit trail.
- `normalizeLivingWorld` must be pure and total; a throw here would brick every save.

### 6.5 Cross-links (the point of one container)

| Cross-link | Where it lives | Example |
| :--- | :--- | :--- |
| A nation demands a named NPC | `WorldDispatch` with `kind:'espionage_accusation'` or a `tribute_demand` response that adds `targetAgentId` | N4 exposes a cell; C5's defection gives the nation the NPC |
| A character defects | `WorldCommand: mark_defection` + `CharacterBond` | C5 `let_go` → N4 next cycle |
| A plot causes an arena bout | `WorldCommand: launch_arena_bout` + `chainId` | C6 accept → `launchCombatMission` → settlement |
| A nation war severs trade | `WorldCommand: sever_trade_route` | N5 war → both routes die |
| A character's favour releases a prisoner | dispatch payload + `WorldCommand` | C3 `honour` |
| An arena demand and a character challenge collide | `linkedDemandId` on the challenge; do not create a second demand | C6 checks `imperatorArenaDemand` and defers if one is active |

**Hard invariants:**
1. A dispatch is resolved **once** (`status !== 'pending'` guard + `chosenResponseId`).
2. Commands are applied inside the single resolver, never by UI code.
3. Cross-linked follow-ups are *new dispatches or missions* with their own ids, not mutations
   applied twice.
4. `linkedMissionId` is set only after the mission is actually created.
5. A command that needs a live target (`agent`, `route`, `plant`) no-ops if the target vanished.

---

## 7. Integration points and containment

### 7.1 `advanceGlobalCycle` (exact)

`strategyEngine.ts:3657-3820` is the pipeline; `00-codebase-map.md` §5.1 has the verified order.
The safe insertion for the living world is **after the outer life-sim composition and before the
Chancery tail**:

```ts
// strategyEngine.ts:3811-3819 (current tail)
return syncApotheosisStage(stepCensus(stepDamnatio(stepMarkusLedger(cycled))));
```

becomes

```ts
return syncApotheosisStage(
  stepCensus(stepDamnatio(stepMarkusLedger(stepLivingWorld(cycled))))
);
```

Why there:
- It runs after `applyEndingState` (`:3789`), so an MVP dispatch cannot flip a terminal ending in
  the same cycle (the design default: a dispatch may set up an ending next cycle, never resolve one).
- It runs after household/spouse/arena/imperial steps, so a character dispatch sees the same cycle's
  household mood and an arena challenge sees `stepArenaDemand`'s active demand.
- It runs before the Chancery tail, so Levy/Purge/Census see the post-dispatch state.
- It is inside the cycle, so the next cycle's ending, markets, and missions see the consequences.

**Containment:** feature agents do **not** edit `strategyEngine.ts`. The integrator adds one
`import` and this one call. If the integrator wants zero `strategyEngine` churn during parallel
work, stage it in `App.tsx` first (see 7.2) and move it into the pipeline in the final wiring
commit.

### 7.2 `App.tsx` (exact)

| Anchor | Current code | Wiring change |
| :--- | :--- | :--- |
| `App.tsx:596-603` `performAdvance` | `const next = advanceGlobalCycle(campaign); setCampaign(next); setCycleDigest(...)` | If not yet in the pipeline: `const next = stepLivingWorld(advanceGlobalCycle(campaign));`. This is the zero-`strategyEngine` staging point. |
| `App.tsx:3157` `CycleLedgerDigest` | overlay near the end of the playing shell | Mount `<WorldDispatchInbox campaign={campaign} onResolve={...} onEnterArena={...} />` next to it (one JSX line). |
| `App.tsx:787-810` `launchCombatMission` | standard mission launcher | Reuse it for C6 `accept`; **do not** add a new combat path in the MVP. |
| `App.tsx:970-1006` `handleConcludeCombat` | builds outcome → `applyCombatOutcome` | MVP: no edit. A named-challenger settlement is a stretch; if added, call `settleArenaChallenge` here, once. |
| `App.tsx:2521/2535/2847` theater mounts | world3d / wartable / council | No changes in the MVP; the inbox is global, not per-theater. |

Response handler shape (one `useCallback`, integrator-owned):

```ts
const resolveDispatch = useCallback((dispatchId: string, responseId: string) => {
  setCampaign((prev) => {
    const res = resolveWorldDispatch(prev, dispatchId, responseId);
    if (res.message) showToast(res.message);
    return res.state;
  });
}, [showToast]);
```

`resolveWorldDispatch` returns `{ state, message, launch?: { kind: 'arena_bout'; challengeId;
category } }`; if `launch` is present, App calls `launchCombatMission(nationId, 'gladiator_games')`
(the nation id comes from the dispatch or defaults to `campaign.nations[0]`, matching the existing
arena launchers).

### 7.3 Containment strategy (never edit the four shared files)

**Frozen shared files (integrator-only):**

| File | Why frozen | Allowed edit |
| :--- | :--- | :--- |
| `src/App.tsx` | 3,419 lines; concurrent edits overwrite each other (`00-codebase-map.md` concurrency note) | One wiring commit: import, `performAdvance` chain, one JSX mount, one `resolveDispatch` callback. |
| `src/game/types.ts` | Every engine and the save normalizer depend on it; adding a field forces a `saveSystem` row | One `import type` + one optional `livingWorld?: LivingWorldState` field. |
| `src/game/saveSystem.ts` | Exhaustive normalizer registry; a missed row is a compile error and a bricked save | One registry row + (if needed) a migration note. |
| `src/game/strategyEngine.ts` | Order-sensitive 3,820-line pipeline; the ending/Chancery invariants are commented | One import + one `stepLivingWorld` call in the tail. |

**Feature-agent ownership (disjoint):**

- Nations implementer: `src/game/livingWorld/nationAgency.ts`, `nationActions.ts`,
  `nationRelations.ts`, `nationAgency.test.ts`, `nationRelations.test.ts`.
- Characters implementer: `src/game/livingWorld/characterAgency.ts`, `characterActions.ts`,
  `arenaChallenge.ts`, `characterAgency.test.ts`.
- Shared core (one owner, frozen at sprint start): `src/game/livingWorld/types.ts`, `model.ts`,
  `step.ts`, `normalize.ts`, `step.test.ts`.
- UI (one owner): `src/components/livingWorld/WorldDispatchInbox.tsx`,
  `WorldDispatchCard.tsx`, `WorldDispatchPanel.test.tsx` (if the repo adds component tests; unit
  tests are `src/game/*.test.ts` only).

**Rules:**
1. No feature agent imports React into `src/game/**`; no component mutates `campaign`.
2. No feature agent adds a top-level `CampaignState` field. All new state goes inside
   `LivingWorldState`.
3. No feature agent edits `saveSystem.ts`, `types.ts`, `App.tsx`, or `strategyEngine.ts`; request
   the change from the integrator with a one-line diff.
4. Freeze `livingWorld/types.ts` + `model.ts` after the first hour; changes go through the model
   owner and are announced in the team thread.
5. The integrator runs `npm run lint` and `npm test` after merging the wiring commit, and reviews
   the full diff (`git diff --stat`) before sign-off.
6. Docs: one owner per file. The living-world guide updates go to `docs/gameplay-complete-guide.md`
   and `docs/feature-overview-good-and-evil.md`; the arena doc only if C6 quotes a number.

### 7.4 Integration risks and mitigations

| Risk | Mitigation |
| :--- | :--- |
| Save normalizer compile error blocks everyone | Integrator lands the `livingWorld` field + normalizer row **first**, before feature engines import it. |
| Pipeline order changes an ending | MVP dispatches never call `applyEndingState`; effects are visible next cycle. |
| Dispatch spam / briefing flooding | `MAX_PENDING=3`, one per source per cycle, one-line `consequenceNote`, inbox not modal. |
| Double consequence via cross-link | Idempotent resolver + `status`/`chosenResponseId` guard; follow-ups are new records. |
| `App.tsx` merge conflict with the combat/crowd agent | Only the integrator touches App; C6 reuses `launchCombatMission` and adds no combat code. |
| `stepInfrastructureThreats` and N2 both fire | Pick one: N2 supersedes the anonymous branch; keep `fortifyInfrastructure` as the response. |
| Doc-parity test fails | `docs/plans/**` is outside `docs.test.ts`; guide numbers must be registered in `docParityRegistry.ts` or avoided. |
| RNG divergence between engines | One `Rng` per `stepLivingWorld`, passed to both planners in a fixed order (nations then characters). |

---

## 8. Recommended MVP for two implementers

### 8.1 Scope (one sprint, two implementers + one integrator)

**Shared core (freeze first, ~0.5 day):**
`livingWorld/types.ts`, `model.ts` (`applyEffects`, `resolveWorldDispatch`, caps, seeding),
`step.ts` (`stepLivingWorld`), `normalize.ts`, `step.test.ts`.

**Nations (implementer A):**
N1 Tribute Demand, N2 Border Raid, N5 Inter-Nation War (pair relations + route severance + one
standing mission). N3/N4/N6 are stretch.

**Characters (implementer B):**
C1 Citizen Petition, C2 Rivalry (bonds), C6 Arena Challenge (reuses the existing arena launcher).
C3/C4/C5 are stretch.

**UI (implementer B or a third):**
`WorldDispatchInbox` + `WorldDispatchCard`; 2-4 response buttons, cost/requirement hints, disabled
reasons, one card at a time on narrow screens.

**Integrator (captain/third):**
`types.ts` field, `saveSystem.ts` normalizer row, `strategyEngine.ts` one-line step (or App staging),
`App.tsx` wiring, docs (`gameplay-complete-guide.md` §III/§VIII, `feature-overview-good-and-evil.md`
§10), `docParityRegistry.ts` entry if any number is quoted, `npm run lint`, `npm test`,
`git diff` review.

### 8.2 Build order (dependency-safe)

1. Integrator: `livingWorld` field + normalizer row + `normalizeLivingWorld` stub + a green build.
2. Model owner: `types.ts`/`model.ts`/`step.ts` + determinism/save tests; announce freeze.
3. In parallel: A builds `nationAgency` against the frozen model; B builds `characterAgency`.
4. UI owner: inbox against the frozen model (mock dispatch fixtures until engines land).
5. Integrator: pipeline/App wiring + one end-to-end demo (advance two cycles, answer a tribute and a
   petition, see the consequence in the next digest).
6. Docs + `npm run lint` + `npm test` + doc-parity (if applicable) + final diff review.

### 8.3 Acceptance criteria (MVP)

- Advancing one cycle on a `magistrate` campaign deterministically yields at most one nation and
  one character dispatch, identical across reloads and across a saved/loaded campaign.
- Each dispatch has 2-4 responses; every response applies its documented effect exactly once;
  unaffordable/illegal responses are disabled with a reason and rejected by the engine.
- Unanswered dispatches lapse after 2 cycles with the mild penalty, never a treasury seizure.
- A war severs exactly the pair's routes and the player's routes with both sides unless the player
  backs one; backing a side keeps that side's route.
- An arena challenge acceptance launches the existing `gladiator_games` flow; refusing applies the
  crowd penalty; no new combat code.
- Old saves (no `livingWorld`) load and play; `normalizeCampaign` round-trips; no unknown-kind
  dispatch survives.
- `npm run lint` and `npm test` pass; the docs describe the feature and the completeness table is
  updated.

### 8.4 Cross-feature conflicts to avoid

| Other feature | Conflict | Rule |
| :--- | :--- | :--- |
| Crowd-spectacle agent (sprint goal #1) | Both may want a per-cycle arena step and `arenaRecord` writes | C6 reads `imperatorArenaDemand`/`arenaRecord` but writes only via `advanceArenaCircuit`; do not add a second demand generator. |
| Combat agent | Named challenger needs `createCombatEncounter` options | MVP does not touch combat; a named enemy is a stretch owned by the combat agent. |
| Nation-dossier/UI agent | Both may want a War Table panel | Inbox is a separate global component; do not edit `WarTableView` for MVP. |
| Save agent | Both may add `CampaignState` fields | All state in `livingWorld`; only the integrator edits `types.ts`/`saveSystem.ts`. |
| LLM/news agent | News events and nation dispatches can double-hit a nation | N4 may reference `linkedNewsEventId` but must not resolve the same event twice; news remains its own track. |
| 3D world agent | Wants dispatches on the map | Expose pure selectors (`pendingDispatches(campaign)`) and let the 3D view read; never mutate. |

---

## 9. Open questions for the designer (with recommended defaults)

| # | Question | Recommended default | Why |
| :-- | :--- | :--- | :--- |
| 1 | When do nations start acting? | Nation dispatches from `magistrate` (stage 3); character petitions from `citizen` (stage 2). | Matches the War Table/arena stage gates; no overwhelming a new sovereign. |
| 2 | How many pending decisions? | 3 pending, 1 nation + 1 character per cycle. | Keeps the inbox a scene, not a queue. |
| 3 | What happens on expiry? | Mild penalty (relation/loyalty −5, no treasury loss), archived in history. | Ignoring mail must not brick a run, but must have a cost. |
| 4 | Can a dispatch trigger an ending? | No in the MVP; effects are felt next cycle. | Avoids the `applyEndingState` ordering trap (`strategyEngine.ts:3789`). |
| 5 | Deterministic text or LLM? | Deterministic templates with `{actor}`, `{nation}`, `{amount}` slots; optional server-side LLM rewrite later, never required for effects. | The repo's engines are LLM-free by architecture (`CLAUDE.md`); determinism is testable. |
| 6 | Should rival faction leaders be characters? | Yes, in the second cut; MVP uses civic agents and nations only. | Rival leaders need a faction→nation bridge that would widen the MVP. |
| 7 | Should the player be able to opt out? | No toggle; use `defer` (one cycle) if needed, or let it lapse. | A toggle hides the feature the sprint is building. |
| 8 | Save schema bump? | No bump for the optional field; add the normalizer row. Bump only if a later cut changes existing field semantics. | `SAVE_SCHEMA_VERSION` is for unrecoverable shape changes (`saveSystem.ts:41-53`). |
| 9 | Difficulty scaling? | Nation pressure scales with `dominance` and `hostileCount` (a successful Imperium attracts attention). | Gives the mid-game teeth without a new difficulty menu. |
| 10 | What about the existing anonymous infrastructure attacks? | Supersede them with N2 in the same PR; keep `fortifyInfrastructure` as a response. | Two sabotage systems would double-dip and confuse the player. |
| 11 | Should dispatches appear in the cycle digest? | Add one `notes` line per resolved/lapsed dispatch to `CycleDigest` via a selector, not by editing `CycleLedgerDigest` internals if avoidable. | The digest already reports what moved; dispatches are "what was asked". |
| 12 | Cross-link to the census/damnatio? | Out of scope for the MVP; a `record_deed` command is enough. | Avoid widening the Chancery tail. |

---

## Appendix A — File inventory and line map (verified)

| Concern | File | Lines / symbols |
| :--- | :--- | :--- |
| `NationState`, `NationStance` | `src/game/types.ts` | `:50`, `:1635-1661` |
| `RivalFaction`, `LeaderScandal` | `src/game/types.ts` | `:1663-1684` |
| `TradeRoute` | `src/game/types.ts` | `:1707-1716` |
| `AutonomousAgent`, mission | `src/game/types.ts` | `:1317-1358`, `:1121-1131` |
| `CitizenRelationship` | `src/game/types.ts` | `:304-309` |
| `HouseholdEvent`, `FamilyArgumentChoice` | `src/game/types.ts` | `:410-465` |
| `SpouseState`, `SpouseDemand` | `src/game/types.ts` | `:919-958` |
| `GeopoliticalNewsEvent` | `src/game/types.ts` | `:2393-2418` |
| `CampaignState` | `src/game/types.ts` | `:2092-2310` |
| Cycle pipeline | `src/game/strategyEngine.ts` | `:3657-3820` (order in `00-codebase-map.md` §5.1) |
| Standing missions | `src/game/strategyEngine.ts` | `:235-306` |
| Alliance / war / shadow scheme | `src/game/strategyEngine.ts` | `:508`, `:537`, `:556` |
| Scandal uncover/leverage | `src/game/strategyEngine.ts` | `:2425`, `:2461` |
| News apply/counter | `src/game/strategyEngine.ts` | `:3490`, `:3560` |
| Tech/energy/covert | `src/game/diplomacyEngine.ts` | `:327-544` |
| Autonomous polity | `src/game/polityEngine.ts` | `:1806-1960` |
| Disposition / sentiment | `src/game/npcDisposition.ts`, `src/game/npcSentiment.ts` | `:160/174/189`, `:29/77` |
| Household | `src/game/familyLifeEngine.ts` | `:96`, `:236`, `:486` |
| Spouse demands | `src/game/spouseDynamics.ts` | `:66`, `:132`, `:151`, `:208`, `:258` |
| Agent interaction | `src/game/lifeSimEngine.ts` | `:454` |
| Arena demand | `src/game/arenaCircuitEngine.ts` | `:254`, `:322`, `:371` |
| Imperial missions | `src/game/imperialMissionEngine.ts` | `:336`, `:438` |
| Audience | `src/game/audienceEngine.ts` | `:56`, `:169`, `:321` |
| Swarm mention graph / sim | `src/game/swarmEngine.ts` | `:493`, `:1162` |
| Anonymous infra attacks | `src/game/infrastructureThreats.ts` | `:20`, `:69` |
| Subjugation tribute | `src/game/financeEngine.ts` | `:65`, `:318` |
| Save version / normalizers | `src/game/saveSystem.ts` | `:43`, `:375`, `:399`, `:680` |
| Stage/action gates | `src/game/actionGating.ts` | `:84`, `:113` |
| Doc parity registry | `src/game/docParityRegistry.ts` | `:26+` |
| War Table UI | `src/components/WarTableView.tsx` | `:149-170`, `:483-530`, `:1637-1700` |
| Council UI | `src/components/CouncilView.tsx` | `:194`, `:301`, `:441` |
| World 3D ambience | `src/components/world3d/worldSimulators.ts` | `:844`, `:1002` |
| App cycle / views / combat | `src/App.tsx` | `:596-603`, `:970-1006`, `:2521/2535/2847`, `:3157` |
| Nation/faction data | `src/game/data.ts` | `:467`, `:686` |

## Appendix B — Test matrix (MVP)

| Test file | Cases |
| :--- | :--- |
| `src/game/livingWorld/step.test.ts` | two runs of `stepLivingWorld` on the same campaign produce deep-equal dispatches; one nation + one character max per cycle; caps hold; lapse applies the mild penalty exactly once; no dispatch before stage gate; `seq` advances only on creation. |
| `src/game/livingWorld/normalize.test.ts` | missing field → empty; garbage → empty; unknown `kind` dropped; duplicate ids de-duped; numbers clamped; `normalizeCampaign` round-trip on an old fixture. |
| `src/game/livingWorld/nationAgency.test.ts` | N1 determinism + affordability; N2 single mission emission + idempotency; N5 pair seeding, route severance, backing a side, peace settlement, cooldown. |
| `src/game/livingWorld/characterAgency.test.ts` | C1 archetype→petition mapping + refusal effect; C2 bond math + cooldown; C6 stage gate + accept marks one dispatch + refuse crowd penalty + settlement idempotent. |
| `src/game/livingWorld/model.test.ts` | `applyEffects` clamps every field; commands are single-shot; a missing target no-ops; `record_deed` is optional and guarded. |

Run: `npm test` (`tsx --test src/game/*.test.ts`; colocated tests under `src/game/livingWorld/` are
not picked up by the root glob — either keep the tests in `src/game/livingWorld.test.ts` files or
add the directory to the test script; **decision for the integrator**, see open question 13
below).

> **Open question 13 (test discovery):** `package.json` runs `tsx --test src/game/*.test.ts`, which
> does **not** recurse into `src/game/livingWorld/`. Recommended default: put the tests at
> `src/game/livingWorld.test.ts`, `livingWorldNations.test.ts`, `livingWorldCharacters.test.ts`
> (flat, matching the existing convention) **or** update the script to
> `tsx --test "src/game/**/*.test.ts"`. Do not leave tests in a directory the runner ignores.

## Appendix C — Docs updates (for the implementation PR)

| Document | Update |
| :--- | :--- |
| `docs/gameplay-complete-guide.md` | New "Living World Dispatches" subsection in §III (Council/Court) and a row in §VIII (War Table) for nation actions, relations, and war. |
| `docs/feature-overview-good-and-evil.md` | §10 (Diplomacy, Tech & Dynasty): nation and character dispatches with their ethical/pragmatic axes. |
| `docs/arena-breeding-gambling.md` | Only if C6 quotes arena numbers; register them in `docParityRegistry.ts`. |
| `DOCUMENTATION.md` | Completeness table row for the new engine + guide link (required by `docs.test.ts`). |
| `docs/plans/living-arena/02-living-world-audit.md` | This file (planning only; not rendered in-game, outside the parity suite). |

---

*End of audit. No game source, tests, or save files were modified. The only file written is this
plan.*

# Peaceful Mind — Conciliatory Behaviour & Gameplay Expansion

> Prepared by the **Peaceful-Mind Architect** seat. Remit: design the peaceful / conciliatory layer
> and, above all, model how **peaceful NPCs and a peace-oriented Imperator actually behave** — the
> mediator, the healer, the builder, the reformer, the objector, the envoy — **and the risks of
> peace**: naïveté, complacency, elite defection, and being eaten by predators.
>
> Method: every claim below was read from the live tree. Citations are real `file:line`. Anything I
> could not verify from source is labelled `UNVERIFIED`. This document is **read-only**: it proposes
> a new deterministic engine (`src/game/concordEngine.ts`) and edits to a handful of existing ones;
> it changes nothing itself.
>
> Cross-references use the brief's section letters: **§A** = peaceful NPC archetypes, **§B** = the
> peaceful Imperator, **§C** = gameplay expansions, **§D** = behaviour legibility (the Fides ledger).

---

## Verdict

**Peace is not modelled at all — it is the interval between wars.** The code can punish a wicked
sovereign and reward a charitable click, but no actor in this game can *decide* to be merciful, *pay*
for it, *be trusted* for it, or *be eaten alive* for it.

Six load-bearing facts:

1. **There is no way to make peace.** `NationStance` already contains `'neutral'`
   (`src/game/types.ts:43`) and the starting roster uses it (`src/game/data.ts:440`), but **no
   transition function anywhere writes it** — a hostile nation can never be returned to it. Every
   stance transition is a
   deterioration (`declareWar` → `hostile`, `src/game/strategyEngine.ts:501-511`), a *conversion*
   (`allied` at 100 doctrine spread — `src/game/diplomacyEngine.ts:486-493`,
   `src/game/religionEngine.ts:96-110`, `src/game/infiltrationEngine.ts:100-110`), or a *conquest*
   (`subjugated` — `src/game/diplomacyEngine.ts:446-465`, `src/game/psychwarEngine.ts:337`,
   `src/game/strategyEngine.ts:2906`). Once a war starts, the only exits are conversion or
   subjugation. **Peace is not a verb in this codebase.**
2. **The conciliator has no lever.** The entire negotiation vocabulary is eight `ThreatApproach`
   values (`src/game/strategicCounselEngine.ts:12-20`) and five `MissionType` values
   (`src/game/types.ts:45`). Not one is aid, mediation, truce, or summit; counsel's
   `missionType` is hard-limited to `siege | assassination | sabotage`
   (`src/game/strategicCounselEngine.ts:29`). Even the Council of Ethics audience — the "gentle"
   authority — can only commission a **`brawl`** (`src/game/audienceEngine.ts:213-218`). The
   auto-generated standing missions are one siege and two assassinations, and they target *neutral*
   nations as readily as hostile ones (`src/game/strategyEngine.ts:209-268`, pool at `:218-221`).
3. **Peaceful NPCs are set dressing with a decay timer.** The Council of Ethics "mediator" exists as
   a swarm specialty (`morum_mediator`, `src/game/swarmEngine.ts:48-56`), its civic activity is a
   flavour string ("Mediating a Codex Morum §M.9 dispute…", `src/game/polityEngine.ts:1534-1536`),
   and the missions it actually runs are `law_draft`/`audit`, whose mechanical effect is to **reduce
   rival influence** (`src/game/polityEngine.ts:1703-1730`). `AutonomousMissionKind`
   (`src/game/types.ts:833-839`) has no build/heal/mediate/aid verb — only `destabilize`,
   `trade_convoy`, `law_draft`, `audit`, `vetting_recruit`, `recon`.
4. **The benevolent Imperator is a negative filter, not a behaviour.** `imperatorWickedness` is read
   in six engine sites — slave-raid verdict (`src/game/strategyEngine.ts:1629-1684`), arena demand
   (`src/game/arenaCircuitEngine.ts:246-257`), arena commentary
   (`src/game/imperatorTemperament.ts:118-140`), vice suppression (`src/game/viceEngine.ts:21-22`,
   `:46-47`), tavern consumption (`src/game/tavernEngine.ts:25`), and free-text plan approval
   (`src/game/missionPlannerEngine.ts:246-262`). **Every read answers the same question: how does the
   throne react to the player's cruelty?** Not one answers what the throne *does* about a hostile
   neighbour, a famine, an elite feud, or an atrocity it is asked to bless. Drift is one-directional:
   `hostileCount * 1.5` hardens the ruler (`src/game/imperatorTemperament.ts:47-48`); nothing makes a
   sovereign gentler except the player's own ethical score (`:56`).
5. **Peace has no win-state.** There are six endings (`src/game/types.ts:765-771`) and three victory
   milestones (`src/game/data.ts:1292-1360`): dominance 100, shadow syndicate, perpetual dynasty. The
   only route to the top metric is 100 % dominance, whose upkeep is charged **per point of dominance**
   (`src/game/financeEngine.ts:26-46`), and which runs through subjugation. There is no concord
   milestone; a game that ends in mercy has no end-state to end in.
6. **Mercy is unreadable.** `moralStance` — the one field that says a nation is *good* or *evil* — has
   exactly one consumer in the whole tree: an alliance discount (`src/game/benevolenceEngine.ts:144-147`).
   Nations have no opinion of you beyond `regulatoryGrip`, `stability`, and `doctrineSpread`
   (`src/game/types.ts:1372-1399`). Nothing a conciliator does is *seen* by anyone as either
   trustworthy or exploitable, which means peace cannot be a strategy — only a moral badge.

**One line:** the game knows how to charge you for being wicked; it has no idea how to charge you for
being kind, and therefore cannot let peace be clever.

---

## Current peace-behaviour modelling

### 1. The seven benevolent actions, and what actually reads them

All in `src/game/benevolenceEngine.ts`; none is office-gated (`src/game/actionGating.ts:12-47`
contains **zero** benevolent action ids).

| Action | `file:line` | What it moves | What reads it back |
| :--- | :--- | :--- | :--- |
| `abolishEugenics` | `benevolenceEngine.ts:14-25` | `ethicalScore +12`, heir `eugenicsStatus` | nothing — idempotent, free |
| `emancipateSlaves` | `benevolenceEngine.ts:28-41` | `ethicalScore`, `symbiosis`, `dominance` | nothing |
| `democratizeSociety` | `benevolenceEngine.ts:44-58` | `stateControl −25`, `ethicalScore +10` | nothing — repeatable |
| `humanitarianAid` | `benevolenceEngine.ts:61-87` | target `stability +10`, `doctrineSpread +8` | `moralStance` of the *receiver* is never consulted |
| `healPsyche` | `benevolenceEngine.ts:90-114` | target `psyche`, clears `disorder` | no caller in the UI |
| `rehabilitateInmate` | `benevolenceEngine.ts:117-133` | `psyche +30`, `criminalRecord −15` | only the Psychiatrist operative |
| `proposeAlliance` | `benevolenceEngine.ts:136-167` | `stance: 'allied'`, `grip −20` | no betrayal, no obligation, no defence pact |

A conciliator therefore can spend money and click virtue, but **cannot lose anything he has not
already chosen to click away**. Peace costs no *position*.

### 2. Where the throne's temperament is read (and what it decides)

| Read site | Decision it drives | Does it model *peace*? |
| :--- | :--- | :--- |
| `strategyEngine.ts:1629-1684` `imperatorRaidReaction` | Sadistic applauds a raid (+45 DA), benevolent **fines** you (−60 DA, +12 suspicion) | No — reactive veto |
| `arenaCircuitEngine.ts:246-257` `generateArenaDemand` | Benevolent throne imposes demands only 45 % of cycles; demand is "A Games the People Can Bear" (`:219-233`) | Closest thing to a peace preference in the game |
| `imperatorTemperament.ts:118-140` `arenaCommentary` | Benevolent turns away from monstrosity | Flavour |
| `viceEngine.ts:21-22, 46-47` | Benevolent throne: heat −4/cycle, dealers −2/cycle, no comfort district | Suppression pass on an evil system |
| `tavernEngine.ts:25` | Benevolent crown drinks 10 % less | Flavour |
| `missionPlannerEngine.ts:246-262` | Benevolent approves plans with `moralScore ≥ 15`, disapproves ≤ −15 | Judges *your* plan; issues none |
| `components/ImperatorDispositionPanel.tsx:47-49` | Surfaces the above as "Benevolent Reformer" | Legibility of a filter |

Note the modelling wrinkle that blocks a coherent conciliator: the same number is seeded from the
player's own profile (`imperatorTemperament.ts:29-34`) — so it is *your* sovereign's character — yet it
is also used to fine you from above (`strategyEngine.ts:1652-1661`) and to gate deification, which
requires `currentOfficeId === 'imperator'` (`religionEngine.ts:58-60`). The game has not decided
whether the Imperator is your conscience or your superior, and a peace behaviour set needs that
decided. **Design decision taken in §B: treat it as the throne's own character — your character.**

### 3. What the world does to a conciliator (the automatic drifts)

| Pressure | Source | Effect on the merciful |
| :--- | :--- | :--- |
| Elite drift | `strategyEngine.ts:3157-3160` | Every non-disenfranchised faction gains **+3 influence/cycle, forever** — `oppositionPower` is the mean influence (`:143-149`). Peace never disenfranchises, so peace always drifts toward high opposition. |
| War is free | `strategyEngine.ts:3131-3132` | A trade route survives if only *one* end is hostile — aggression is cheap. |
| Infrastructure attacks | `infrastructureThreats.ts:20-58` | 40 % chance of sabotage per threatened cycle; fortification is Scientist-gated and costs 120 DA. |
| Faction regrowth | `strategyEngine.ts:2681-2702` | Resolving a narrative choice with opposition can *grow* factions. |
| No de-escalation | grep of every `stance:` write (see Verdict §1) | A hostile nation can only become `allied` or `subjugated`. |

### 4. What is missing (the design gap in one table)

| A peace layer needs… | …and today there is |
| :--- | :--- |
| A verb to end a war | Nothing writes `'neutral'` |
| A cost for kindness | Only DA, never position, never deterrence |
| A reader of your kindness | `moralStance` read once, for a discount |
| A peaceful NPC with agency | Flavour strings + destabilisation missions |
| A failure mode for peace | None — betrayal, exploitation and naïveté do not exist |
| An ending for concord | None (`types.ts:765-771`) |
| A peaceful mission/approach | None (`strategicCounselEngine.ts:12-20`, `types.ts:45`) |

---

## Peaceful NPC archetypes

### The peace-mind model (shared by all ten)

A peaceful NPC is not a mood; it is a small state machine with **agency, a price, and a break point**.
Implementable without new subsystems by extending `AutonomousAgent` (`src/game/types.ts:1106-1146` —
it already carries `loyalty`, `energy`, `ethicalScore`, `persona`, `roleAlignment` at `:1143`) and
`RivalFaction` (`src/game/types.ts:1410-1423` — `influence`, `ideology`, `disenfranchised`).

| Field | Range | Function |
| :--- | :--- | :--- |
| `empathy · patience · trust · courage · naïveté · resolve` | 0–100 each | Static disposition vector. Decides *how* the NPC responds, and how fast it breaks. |
| `confidence` | 0–100 | "Does the sovereign's word mean anything?" Read from the **Fides ledger** (§D). A high-confidence pacifist will petition you; a low-confidence one stops asking and starts organising. |
| `disillusion` | 0–100 | The pressure gauge. Raised by each betrayal you commit (cruelty, broken truce, broken promise), lowered by reform, prosperity, and being *heard*. **At 100 the NPC radicalises** — it flips from a peace asset to an opposition asset with the same name and history attached. |
| `agency` | 1 action/cycle | A peaceful NPC **acts without being clicked**: petition, refuse, strike, mediate, shelter, defect. This is the whole point — peace must have agents, not decorations. |
| `readByPredators` | derived | Every peaceful NPC is also a signal. A high-`confidence` pacifist in your court is *evidence of softness* to an evil nation (§D). |

**Three rates** make them legible: `disillusion` rises with your cruelty, falls with your reform;
`confidence` rises with honoured promises (Fides), falls when a predator extorts you successfully; and
`radicalisation` is a one-way threshold, not a slider.

Disposition legend — **E**mpathy, **P**atience, **T**rust, **C**ourage, **N**aïveté, **R**esolve.

### Cast at a glance

| # | Name | Role | E | P | T | C | N | R | Effort |
| :-- | :--- | :--- | :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| 1 | **Aurelia Concordia-VII** | Mediator (Council of Ethics) | 88 | 92 | 70 | 54 | 60 | 68 | M |
| 2 | **Tiro Aqua** | Builder / civic engineer | 74 | 80 | 66 | 62 | 40 | 74 | M |
| 3 | **Cassia Veritas** | Reformist senator | 70 | 84 | 58 | 82 | 28 | 86 | M |
| 4 | **Publius Quietus** | Conscientious objector | 82 | 62 | 60 | 76 | 44 | 90 | M |
| 5 | **Envoy Nila Rao** | Foreign envoy (Vedic Accord) | 76 | 90 | 72 | 58 | 34 | 80 | M |
| 6 | **Sister Aequitas** | Priest of Concord | 90 | 78 | 64 | 50 | 72 | 60 | S |
| 7 | **Livia Laterna** | Refugee & asylum warden | 92 | 70 | 84 | 46 | 66 | 58 | M |
| 8 | **Zhu-Lin, "the Balance Sheet"** | Merchant peacemaker | 58 | 86 | 74 | 44 | 38 | 78 | M |
| 9 | **Gaius Medicus** | Physician / healer | 94 | 74 | 68 | 52 | 56 | 64 | S |
| 10 | **Chorus Viduarum** | Artists / mourners | 86 | 66 | 76 | 40 | 48 | 72 | S |

All ten live in one new deterministic module, `src/game/concordEngine.ts`, in the shape of
`benevolenceEngine.ts`: pure functions, `(campaign, …) => { state, ok, message }`, no React, no LLM,
save-tolerant via optional fields.

---

### 1. Aurelia Concordia-VII — the Morum Mediator

**Role:** mediator — the Council of Ethics officer who negotiates between factions before they reach
the Senate floor. **Lives:** `autonomousAgents`, role `consiliarius_ethicorum`, specialised as
`morum_mediator` (`src/game/swarmEngine.ts:48-56`); ambient flavour at
`src/game/polityEngine.ts:1534-1536`.

**Disposition:** E 88 · P 92 · T 70 · C 54 · N 60 · R 68.

**Triggers:** two rival factions both above 30 influence (`types.ts:1410-1423`); a newly
`disenfranchised` faction; a `deeds` entry of kind `harsh_punishment`; `confidence ≥ 55`; any cycle
where `oppositionPower` rose by more than 4.

**Reaction matrix**

| Stimulus | Response |
| :--- | :--- |
| **War** | Opens a back-channel to the hostile nation within one cycle; loyalty −12; petitions you to declare a truce (`imperialSuspicion +2` if you refuse). |
| **Cruelty** | `disillusion +14` per torture/slave-raid/humiliation deed; publicly records the act in `polityChronicle`/`culturaeEntries` — she is your witness. |
| **Reform** | `confidence +8`, `disillusion −10`; spends her agency to shepherd the law through (`oppositionPower −3`). |
| **Prosperity** | Warmer but wary: `confidence +2`; if `imperialTreasury` > 2 000 she warns that plenty buys agreement, not trust. |
| **Betrayal** | If you use Zersetzung (`applyZersetzung`) on a faction she is mid-mediation with, `disillusion +35` and she requests an audience to resign. |

**Voice:** "Sovereign, both houses are right, which is why both are dangerous. Let me write the
sentence they will each believe they dictated." / "I am not asking you to be weak. I am asking you to
be slow."

**Break point (radicalisation):** at `disillusion ≥ 100` she becomes **Aurelia the Accuser** — a new
`rivalFactions` entry with `ideology: 'Concord, by law'`, `influence` 35, and a public record of every
mercy you refused. She is not evil; she is *your own reform movement, armed with your own speeches*.

**Effect on the polity:** `oppositionPower` −2 to −5 per successful mediation; converts elite drift
(`strategyEngine.ts:3157-3160`) into a slower drift; on radicalisation, converts to +6 opposition and
a faction that cannot be bought, only answered.

**Where:** new `concordEngine.ts: mediateFeud(campaign, factionAId, factionBId)` — cost 90 DA + one
cycle; reads/writes `rivalFactions[].influence`, `polityChronicle` (`polityEngine.ts:1096-1181`),
`culturaeEntries` (`culturaeEngine.ts:100-110`). Add `'mediate'` to `AutonomousMissionKind`
(`types.ts:833-839`) and give `morum_mediator` its own mission template in
`polityEngine.ts:1576-1700` (the per-role mission table).

**Effort:** M (no new type; it is a mission kind + a resolution branch + chronicle text).

---

### 2. Tiro Aqua — the Cistern-Keeper

**Role:** builder / civic engineer — aqueducts, baths, the ward hospital. **Lives:** nowhere yet;
the nearest slot is `powerPlants` (`types.ts:1773`) and the upkeep pattern in
`financeEngine.ts:26-46`.

**Disposition:** E 74 · P 80 · T 66 · C 62 · N 40 · R 74.

**Triggers:** any `foodStockpile` below 60 (`types.ts:1780`); any cycle with `slaves` dying of
starvation (the starvation branch of `slaveEconomyEngine.ts:179-207`); a decree of `democratizeSociety`;
`confidence ≥ 45`.

**Reaction matrix**

| Stimulus | Response |
| :--- | :--- |
| **War** | Conscripts his own work-gangs for field latrines; loyalty −6, but `foodStockpile +10` (he will not let soldiers drink filth). |
| **Cruelty** | `disillusion +9`; refuses to build for the arena and says so in the chronicle. |
| **Reform** | `confidence +6`, offers the next project at −25 % cost (he trusts a sovereign who is *systematically* kind). |
| **Prosperity** | Asks for a bigger aqueduct — a demand, not a gift: `imperialTreasury −20/cycle`. |
| **Betrayal** | If the maintenance is cut while he is mid-build, `disillusion +25` and the half-built works become a **public ruin**: `oppositionPower +4`, `dominance −1`. |

**Voice:** "Water does not care who is Imperator. That is why the aqueduct is the only honest
monument in this city." / "Pay the masons, sovereign, or the ward will remember the smell of it."

**Break point:** at 100 he does not radicalise into an enemy — he **emigrates**, taking his engineers
to the Vedic Accord: permanent `−1` to all future civic-work effects and a `culturaeEntries` lament.

**Effect on the polity:** creates a **standing charge** (`imperialTreasury −12/cycle` while the works
stand, via the `imperialUpkeep` pattern, `financeEngine.ts:36-46`); in exchange `oppositionPower −1/cycle`
and a buffer against the starvation branch of `slaveEconomyEngine.ts:193-203`. Cut the charge and the
buffer inverts into unrest.

**Where:** new `concordEngine.ts: commissionCivicWorks(campaign, kind: 'aqueduct'|'hospital'|'baths')`
and `stepCivicWorks(campaign)` called from `advanceGlobalCycle` beside `stepInfrastructureThreats`
(`strategyEngine.ts:3219-3229`); reuse `imperialUpkeep`'s shape, add a `civicWorks` array to
`CampaignState` (optional, save-repaired like `powerPlants` in `saveSystem.ts:468-476`).

**Effort:** M.

---

### 3. Cassia Veritas — the Reformist Senator

**Role:** reformist senator. **Lives:** as a `rivalFactions` entry with `ideology: 'Reform by statute'`
(`types.ts:1410-1423`); her law-drafting slot is `draftImperialLaw` (`strategyEngine.ts:2538`) and
`draftTargetedCustomLaw` (`:2456`).

**Disposition:** E 70 · P 84 · T 58 · C 82 · N 28 · R 86.

**Triggers:** `ethicalScore ≥ +20`; any enacted law with `tyrannyDelta > 0`; a `stateControl` above 40
(`types.ts:1784`); a fresh `stigma` applied to a rival (`computeBrands`, `deedsEngine.ts:68-76`).

**Reaction matrix**

| Stimulus | Response |
| :--- | :--- |
| **War** | Votes against the war openly; `oppositionPower +2` immediately, but −8 if you win the war — she is *accountable*, not pacifist. |
| **Cruelty** | `disillusion +18`; begins drafting a *repeal* (there is none today — `strategyEngine.ts:2538-2560` is append-only, so this is a real gap she exposes). |
| **Reform** | `confidence +12`; her `influence` **drops** (she is satisfied) — a satisfied reformer is cheaper than any coercion the player owns. |
| **Prosperity** | Demands the surplus be spent on the commons: `imperialTreasury −80` or `disillusion +8`. |
| **Betrayal** | If you buy her with a bribe (`bribeSpouse`-style patronage) she becomes corrupt: `ideology` flips to `'Access'`, and the *next* reform costs 2× as much. |

**Voice:** "You may rule by decree. You cannot *govern* by it — decrees do not sit on juries." / "I am
not your opposition, Sovereign. I am the part of your own law that you have not yet broken."

**Break point:** at `disillusion ≥ 100` she leaves the Senate for the temple of Concord and becomes
**Cassia the Martyr** — a `disenfranchised` faction with `influence` frozen low but a permanent
`+4 oppositionPower` aura while your tyranny axis is high. Killing her (`ACCUSATION_CHARGES`,
`strategyEngine.ts:1396`) sets `ethicalScore −25` and every other peaceful NPC's `disillusion +30`:
peaceful NPCs watch each other.

**Effect on the polity:** she is the **conversion channel** from dominance to legitimacy — the
reformer's law is the only way the conciliator reaches the game's top metric
(`dominance`, charged per point at `financeEngine.ts:38-45`) without a siege.

**Where:** `concordEngine.ts: petitionReform(campaign)` — reduces `rivalFactions` influence and enacts
a reform statute at half cost when `ethicalScore ≥ 20`; radicalisation handled by
`stepPeaceNPCs(campaign)` each cycle (new function called from `advanceGlobalCycle`).

**Effort:** M.

---

### 4. Publius Quietus — the Conscientious Objector

**Role:** conscientious objector — a decorated legionary who will not put down a city that has
surrendered. **Lives:** as an `autonomousAgents` citizen with role `civis_gladiator`
(`polityEngine.ts:1558-1561`) and `roleAlignment: 'benevolent'` (`types.ts:1143`); the nearest
combat slot is `activeAllySupport` (`types.ts:1825`).

**Disposition:** E 82 · P 62 · T 60 · C 76 · N 44 · R 90.

**Triggers:** any `declareWar` (`strategyEngine.ts:501`); any siege resolved with
`missionType: 'siege'`; any `barbarianConventionsProgress` increase (`strategyEngine.ts:1867-1875`).

**Reaction matrix**

| Stimulus | Response |
| :--- | :--- |
| **War** | **Refuses the order.** The first war after his induction is delayed one cycle (the gate fires; you may overrule at `imperialSuspicion +6`, `oppositionPower +3`). This is the game's first *internal* check on `declareWar` — today there is none. |
| **Cruelty** | `disillusion +20`; lays down his arms publicly, which `deedsEngine.ts:85-96` reads as a failed "conversation" and the chronicle records as a scandal. |
| **Reform** | `confidence +10`; re-enlists and becomes a **defensive** asset (+1 `activeAllySupport` in defensive battles only). |
| **Prosperity** | Unmoved (`confidence +0`); "a full purse is not a just war." |
| **Betrayal** | If you promise not to sack a city and then sack it, he defects to the hostile nation: `nations[].garrisonPower +1`, `imperialSuspicion +10`. |

**Voice:** "I will hold a wall until I die. I will not hold a torch to a nursery." / "You asked for
discipline. This *is* discipline, my lord."

**Break point:** he does not become a traitor easily — he is the most *stable* archetype, because his
resolve (90) is high and his naïveté low. When he does break, it is terminal and public: a
`rivalFactions` entry named "The Quiet Cohort" whose influence cannot be bought down by patronage,
only by an amnesty.

**Effect on the polity:** a live moral constraint on the only two aggressive verbs in the game
(`declareWar`, siege). The player feels peace as *resistance*, not as absence.

**Where:** `concordEngine.ts: orderRefusalCheck(campaign, action)` invoked from `declareWar` before
the state change at `strategyEngine.ts:501-511`; add an `objection` field to `AutonomousAgent` and a
resolution branch in the agent tick (`polityEngine.ts:1669-1781`).

**Effort:** M.

---

### 5. Envoy Nila Rao — the Foreign Envoy

**Role:** foreign envoy; legate of the Vedic Federated Accord, whose leader profile already exists
(`data.ts:577-580`, Prime Custodian Ananya Rao — the game's most articulate principled interlocutor).
**Lives:** the nation roster (`data.ts:557-580`, `moralStance: 'good'`) and the audience system
(`audienceEngine.ts:55-136`), with the `EnvoyDrawer` chat surface.

**Disposition:** E 76 · P 90 · T 72 · C 58 · N 34 · R 80.

**Triggers:** `momentum` — her arrival is gated on the **Fides ledger** (§D): she visits when your fides
with the Accord ≥ 55; she publicly withdraws when it drops below 25. Any `humanitarianAid`
(`benevolenceEngine.ts:61-87`) raises it; any `sabotageFacility`/`overthrowGovernment`
(`diplomacyEngine.ts:371-466`) against *any* nation lowers it (she reads the precedent, not just the
target).

**Reaction matrix**

| Stimulus | Response |
| :--- | :--- |
| **War** | Recalls to Delhi; the Accord's `stance` drifts `allied → neutral`; `doctrineSpread −15`. |
| **Cruelty** | `disillusion +16`; votes against you in any summit, publicly, in writing. |
| **Reform** | `confidence +10`; opens the summit track (§C6) and brings a third nation to the table. |
| **Prosperity** | Will not trade principle for coin — but will trade *access* for verified conduct. |
| **Betrayal** | A treaty signed and broken makes her the Accord's **war-hawk**: `regulatoryGrip +8`, `garrisonPower +1`, and a `newsEvent` that names you. |

**Voice:** "We will not be your client. We may yet be your friend, which is a different and more
expensive thing." / "Your envoys quote your law at us. We have read it. That is why we ask about your
prisons."

**Break point:** unlike the others she does not "radicalise" — the *nation* radicalises. At
`disillusion ≥ 80` the Accord becomes the **first good nation to arm against a conciliator**, which is
the peace layer's most painful failure state: your own ethics were not enough.

**Effect on the polity:** she is the **legibility NPC** — the one who tells the player out loud what
the Fides number means, and the one whose presence makes soft power feel like a real alliance network
(and a real hostage risk).

**Where:** new `'consilium_concordiae'` authority in `AUDIENCE_AUTHORITIES`
(`audienceEngine.ts:55-136`) and a matching branch in `buildFallbackAudienceOutcome`
(`:142-276`); `stepPeaceNPCs` drives her arrival/departure. `NationState.fides` is optional and
defaults to 50 (see §D).

**Effort:** M.

---

### 6. Sister Aequitas — the Priest of Concord

**Role:** priest of concord — keeper of a non-imperial creed that blesses treaties instead of
conquests. **Lives:** `religionEngine.ts` — the faith ladder `faithTier` (`:12-18`), the state-religion
gate (`:21-48`), and `faithLevel` (`types.ts:1791`). She is explicitly the **anti-deification**
path: `declareImperatorGod` requires the throne (`:58-60`) and charges `tyranny +8` (`:66`).

**Disposition:** E 90 · P 78 · T 64 · C 50 · N 72 · R 60.

**Triggers:** `religionDeclared` and *not* `imperatorGod`; `faithLevel ≥ 20`; a war declared while the
faith is established; any `declareImperatorGod` attempt.

**Reaction matrix**

| Stimulus | Response |
| :--- | :--- |
| **War** | Declares the war ritually impious: `faithLevel −6`, but `ethicalScore +2` (she blesses the soldiers, not the war). |
| **Cruelty** | `disillusion +12`; opens the temple as a sanctuary for prisoners (`prisoners`, `types.ts:89-98`) — a free asylum you did not authorise. |
| **Reform** | `confidence +9`, **faith rises for the right reason**: `faithLevel +5` with `ethicalScore ≥ 20` (the only faith source that is not coercion). |
| **Prosperity** | Distrustful of plenty; demands alms (`dinarii −60/cycle`) as the price of her blessing. |
| **Betrayal** | If you deify yourself she denounces the cult in the Basilica: `faithLevel −20`, `oppositionPower +5`, and a `culturaeEntries` schism entry (`culturaeEngine.ts:100-110`). |

**Voice:** "Gods are cheap, Sovereign. Concord is expensive — it requires that you lose sometimes." /
"Kneel if you like. The treaty is the prayer that counts."

**Break point:** she does not radicalise; she **schisms**. A rival creed forms inside your religion
(`faithLevel` splits), which is a theological civil war rather than a rebellion — the church becomes
the opposition.

**Effect on the polity:** makes `faithLevel` a **peace resource** instead of a dominance trophy; the
first route to a "Concord" epilogue that does not need `dominance ≥ 100`.

**Where:** `concordEngine.ts: concordRight(campaign)` and `stepConcordFaith(campaign)`, wired to
`faithTier`/`faithLevel`; new faith source in `step…` called from `advanceGlobalCycle`
(`strategyEngine.ts:3219-3229`).

**Effort:** S (mostly reads/writes existing `faithLevel`).

---

### 7. Livia Laterna — the Refugee & Asylum Warden

**Role:** refugee who became the warden of the Sixth Ward's asylum. **Lives:** `asylumInmates`
(`types.ts:131-144`) and the rehabilitation branch of `benevolenceEngine.ts:117-133`; the food
economy of `slaveEconomyEngine.ts:179-207`.

**Disposition:** E 92 · P 70 · T 84 · C 46 · N 66 · R 58.

**Triggers:** any `prisoners` captured (`types.ts:89-98`); any `slaves` bought; a hostile nation's
`stability ≤ 30` (a wave of refugees); `foodStockpile ≥ 80`.

**Reaction matrix**

| Stimulus | Response |
| :--- | :--- |
| **War** | Opens the ward to the displaced: `foodStockpile −15/cycle`, `oppositionPower −2` (the poor love her), `imperialSuspicion +3` (the court hates her). |
| **Cruelty** | `disillusion +22`; **hides the next prisoner** you sentence — a direct, small act of defiance with no numbers on it until you notice. |
| **Reform** | `confidence +8`; begins processing inmates into `autonomousAgents` (real integration, each with a `persona`, `polityEngine.ts:1918-2030`). |
| **Prosperity** | Asks for housing, not charity: `dinarii −120` builds a wing that pays back as `oppositionPower −1/cycle`. |
| **Betrayal** | If you enslave the people she sheltered (`conductSlaveRaid`, `strategyEngine.ts:1692`), `disillusion +40` and she leaks the act to a good nation: `nations[].fides −25`. |

**Voice:** "They came with nothing and you gave them a number. We are trying to give them a name." /
"Charity is what you give when you cannot give justice. I'll take either, but I will keep counting."

**Break point:** at 100 she does not fight; she **emigrates with the ward** — the asylum empties
(`asylumInmates` → 0), and the empty ward becomes a permanent `oppositionPower +3` symbol.

**Effect on the polity:** makes **refuge** a real mechanic: a population that costs food and housing
now, and later becomes citizens, agents, or infiltrators (a predator's plants — see §D).

**Where:** `concordEngine.ts: openRefuge(campaign, nationId)`; writes `foodStockpile`,
`imperialTreasury`, `asylumInmates`, and (on the risk branch) `nations[].infiltration`
(`types.ts:1398`) — the predator uses your mercy as a delivery mechanism.

**Effort:** M.

---

### 8. Zhu-Lin, "the Balance Sheet" — the Merchant Peacemaker

**Role:** merchant peacemaker; factor of the Pacific lanes, who profits from peace and says so.
**Lives:** `tradeRoutes` (`types.ts:1445-1454`), `computeRouteEconomics`
(`strategyEngine.ts:2268-2283`), `establishTradeRoute` (`:2285-2334`).

**Disposition:** E 58 · P 86 · T 74 · C 44 · N 38 · R 78.

**Triggers:** any `tradeRoutes` count below 3; two nations whose `tradeValue` is high and whose
`stance` is hostile to each other; a corridor blocked by war (`strategyEngine.ts:3131-3132`).

**Reaction matrix**

| Stimulus | Response |
| :--- | :--- |
| **War** | Reroutes through a third power: routes −1, but cash +40 DA (he does not stop trading, he stops *trusting*). |
| **Cruelty** | `disillusion +8`; prices you harder (corridor `grossYield −10 %`) — cruelty is bad for margins. |
| **Reform** | `confidence +9`; opens a **peace corridor** through hostile space (§C9), which is his whole fantasy. |
| **Prosperity** | `confidence +4`; proposes a joint venture: `dinarii −200` now for `tradeMultiplier` (+law bonus path, `strategyEngine.ts:116-126`) for 5 cycles. |
| **Betrayal** | If you seize a corridor (`sabotageFacility` on an ally, `diplomacyEngine.ts:371-396`), he closes the lanes: `dinarii −` from all routes for 2 cycles and every nation's fides −5. |

**Voice:** "You cannot tariff a grudge, Sovereign, and you cannot ship through one. Let me build a
bridge and charge you both a toll." / "I am the only man in this room who loses money when you are
righteous. Consider what that means about your margins."

**Break point:** he never radicalises — capitalists defect to whoever pays. At 100 he becomes a
**double agent of the market**: half his yields flow to a rival, discoverable only if you audit
(`computeRouteEconomics` shows a *net* shortfall with no explanation — an elegant, legible "something
is wrong" signal).

**Effect on the polity:** gives the conciliator an economy that runs on **peace itself** — routes
through hostile space that only a trusted sovereign can open.

**Where:** `concordEngine.ts: openPeaceCorridor(campaign, aId, bId)` — an `establishTradeRoute`
variant that grants `stability +4` to both ends and requires `fides ≥ 60` on both; risk branch on
`fides` collapse. Reuses `computeRouteEconomics`.

**Effort:** M.

---

### 9. Gaius Medicus — the Physician

**Role:** healer — physician and (in the good path) psychiatrist. **Lives:** `healPsyche`
(`benevolenceEngine.ts:90-114` — which today has **no UI caller**) and the `psychiatrist` operative
archetype (`operativeEngine.ts:36`), whose conduct already follows alignment
(`operativeEngine.ts:176-183`).

**Disposition:** E 94 · P 74 · T 68 · C 52 · N 56 · R 64.

**Triggers:** any `asylumInmates` with `psyche < 40` (`types.ts:131-138`); any `autonomousAgents` with
`psyche < 40` (`types.ts:1127-1129`); a Zersetzung record (`zersetzungRecords`, `types.ts:1783`).

**Reaction matrix**

| Stimulus | Response |
| :--- | :--- |
| **War** | Treats the wounded without permission: `foodStockpile −5`, `dominance −0` — he will not fight and will not leave. |
| **Cruelty** | `disillusion +25` (the highest of the cast); **refuses to certify a torture** — the interrogation still happens, but the court's records show no physician's signature, which raises `imperialSuspicion`. |
| **Reform** | `confidence +11`; *volunteers* to treat citizenry: `oppositionPower −1/cycle` while funded. |
| **Prosperity** | Asks for a public hospital wing (cost 300 DA), not a stipend. |
| **Betrayal** | If you order him to weaponise a psychotherapy (`tortureInmate`, `psychwarEngine.ts`), `disillusion +45` — the single largest betrayal in the cast. |

**Voice:** "I have no interest in whether they are guilty. I am interested in whether they are
breathing." / "You may break a mind. I will simply be there to bill you for the repair."

**Break point:** he resigns via a *public medical report* — `culturaeEntries` + `imperialSuspicion +8`;
he does not join the opposition, which somehow hurts more.

**Effect on the polity:** makes mercy *medical and legible*: healed psyches feed `ethicalScore` and
reduce the `asylumInmates` drain, and his refusal is a documented act the player sees in the chronicle.

**Where:** `concordEngine.ts: healCitizen(campaign, targetId, kind)` wrapping `healPsyche`, plus a
healer branch in `stepPeaceNPCs`; give `healPsyche` a caller in `PolityView.tsx` (the existing gap).

**Effort:** S.

---

### 10. The Widows' Chorus — the Artists

**Role:** artists — a collective of mourners and satirists who compose the *civic* sound of peace.
**Lives:** `musicEngine.ts` (nine screen moods, `:5-14`; no civic/festival mood) and
`culturaeEngine.ts:100-110` (`appendCulturaeEvent`).

**Disposition:** E 86 · P 66 · T 76 · C 40 · N 48 · R 72.

**Triggers:** a `ludi`/tournament (`resolveTournamentRound`,
`arenaTournamentEngine.ts:1026`), a peace treaty, a festival, any
`ethicalScore` swing; `culturaeEntries` count < 12.

**Reaction matrix**

| Stimulus | Response |
| :--- | :--- |
| **War** | Writes a lament: `morale`-line in `polityChronicle`, `ethicalScore +1` (grief is honest), `crowdFervor −3` (`arenaRecord`, `types.ts:654`). |
| **Cruelty** | `disillusion +15`; turns satire *on you*: a `Nota Satirica` culturae entry (`culturaeEngine.ts` category list) that is permanent. |
| **Reform** | `confidence +8`; composes a civic anthem that adds a **temporary `symbiosis +2/cycle`**. |
| **Prosperity** | Wants a subsidy, not a fee (patronage): `dinarii −40/cycle`; cut it and `disillusion +10`. |
| **Betrayal** | If you suppress them (book-burning/stigma, `propagandaEngine.ts`), they scatter — and the songs survive anyway: `oppositionPower +3` permanently. |

**Voice:** "You asked for a victory song. We wrote what the mothers sing instead — shall we perform
it?" / "A crowd that can mourn does not need to howl."

**Break point:** at 100 they go underground and produce the **counter-anthem** — a `musicEngine` mood
('lament') used in the polity screen while your `oppositionPower` is high. Peaceful resistance with
a real audio consequence.

**Effect on the polity:** makes peace **audible** — one of the cheapest ways to teach the player that
a conciliator's city sounds different.

**Where:** `concordEngine.ts: patroniseArts(campaign)`; extend `MusicMood` (`musicEngine.ts:5-14`) with
`'concord'` and `'lament'`, mapped in `App.tsx:340`/`:387`; `appendCulturaeEvent` for the artefacts.

**Effort:** S.

---

### Failure modes the cast forces into the design

| Failure | Carrier | What the player feels |
| :--- | :--- | :--- |
| **Naïveté** | Aequitas, Laterna, Cassia | "I trusted them and they were not ready for it." |
| **Complacency** | Aqua, Zhu-Lin | "The peace was so profitable that I did not notice the army." |
| **Elite defection** | Cassia, Quietus | "My best people became my opposition, and they were *right*." |
| **Moral exhaustion** | Gaius, Aurelia | "Every mercy cost me a meeting, and I am tired." |
| **Weaponised mercy** | Laterna (infiltration), Zhu-Lin (double agent) | "The predators used my kindness as a delivery system." |
| **Radicalised peace** | Aurelia, Cassia | "I made a pacifist. I made a soldier of them." |

---

## The peaceful Imperator

### Temperament profile: two axes, one risk

The existing `imperatorWickedness` (`imperatorTemperament.ts:5-14`) measures *how much the throne
enjoys cruelty*. A conciliator needs a second axis and, above all, a **risk axis**. Derive all four
from existing state, so nothing new is persisted except one optional field:

| Trait | Formula | Meaning |
| :--- | :--- | :--- |
| **Clemency** | `-imperatorWickedness` | How much the throne prefers the open hand. |
| **Patience** | `clamp(30 + ethicalScore/3 + enactedLawIds.length*2 - hostileCount*6, 0, 100)` | How long the conciliator waits before deterring. |
| **Deterrence** | `clamp(dominance*0.5 + wonderWeapons.length*8 + (infrastructureFortifiedCycles>0?10:0) + alliedCount*5 + barbarianConventionsProgress*0.1, 0, 100)` | What predators actually see. |
| **Naïveté** *(the risk axis)* | `clamp(clemency*0.6 + (100-deterrence)*0.4 - betrayalsSuffered*12 - tribunalCount*8, 0, 100)` | How cheaply a predator can buy your trust and then spend it. |

Derivation sites: `ethicalScore`/`hostileCount` (`types.ts:1737`, `:1690`), `enactedLawIds`,
`wonderWeapons`, `infrastructureFortifiedCycles` (all on `CampaignState`), `barbarianConventionsProgress`
(`:1808`). `betrayalsSuffered` and `tribunalCount` are counted from `deeds` (`deedsEngine.ts:37-60`) —
e.g. `mercy` deeds that later returned as a hostile `stance` — so the field is derived, not stored.
`UNVERIFIED`: the exact balance constants; they are design targets to tune in `concordEngine.test.ts`.

**The key design statement:** *Naïveté is the cost of peace.* A warlike throne has no naïveté and no
friends; a saintly one has many friends and is one clever predator away from ruin. The player should be
able to see, in one panel, that their own kindness is now a liability — and decide whether to spend
some fides on a fleet.

### Behaviour matrix: the dilemmas of peace

| Dilemma | Conciliator's instinct | What the code does today | Designed behaviour | Where |
| :--- | :--- | :--- | :--- | :--- |
| **A hostile neighbour tests you** (border probe, tribute demand) | Talk, buy time, build a defensive pact | `declareWar` or nothing (`strategyEngine.ts:501-511`); no response short of conversion/ conquest; `newsEvent` can only be answered with damage (`missionPlannerEngine.ts:396-430`) | Three legal answers: **concede** (fides +6, dominance −2, they return in 3 cycles — `naïveté +4`); **negotiate** (cost 120 DA, needs `fides ≥ 50`, they withdraw, +3 suspicion "weak"); **deter** (fortify — `fortifyInfrastructure`, `infrastructureThreats.ts:58-80`; fides −4, they back off) | new `concordEngine.ts: answerProbe(campaign, nationId, stance)`; extend `GeopoliticalNewsEvent` counter-actions (`types.ts:1952-1989`) |
| **Your generals want glory** | Redirect them to civic glory (ludi, roads, the frontier) | The only use for a general is `conductSlaveRaid` (`strategyEngine.ts:1692`) or a siege; refusal has no cost or reward | Refuse a war request → `dominance −2`, `imperialSuspicion +4`, **but** the requesting general's `influence` falls and a *martial* rival faction forms; award them a triumph instead → cost 300 DA + civic festival, `crowdFervor +10`, no war | `strategyEngine.ts:501` pre-hook; festival in `arenaTournamentEngine.ts` (new `holdCivicGames`) |
| **Your elites resent reform** | Buy them off / split them / outlast them | `rivalFactions` grow +3/cycle unconditionally (`strategyEngine.ts:3157-3160`); `oppositionPower` is their mean (`:143-149`) | Reform enacts a **standing charge** on the treasury (the elites' rents are being cancelled) and spawns a reactionary faction (like `Tabulae Novae`); mediation (`mediateFeud`) buys back 2–5 opposition per cycle at 90 DA | `concordEngine.ts: mediateFeud` + `draftImperialLaw` (`strategyEngine.ts:2538`) |
| **A famine demands aid** | Send grain now, accept a permanent obligation | `foodStockpile` only feeds slaves (`slaveEconomyEngine.ts:179-207`); `humanitarianAid` costs 100 DA and touches no food | Aid costs **real food** (`foodStockpile −30`) plus DA; immediate `stability +10` and fides +8; delayed: the receiving nation re-arms and its `garrisonPower` +1 in 5 cycles unless you bind it with a mutual-defence pact; your own commons resent the export if `foodStockpile < 40` afterwards (`oppositionPower +3`) | `benevolenceEngine.ts:61-87` rewrite; pact in `concordEngine.ts` |
| **Your mercy is betrayed** (the tragedy of the merciful) | Mercy again — or never again | Nothing exists: no NPC can betray a lenient sovereign, because no preference was ever formed | A spared nation/enemy returns as a predator if `naïveté` high; the throne then chooses: **mercy again** (`ethicalScore +8`, `disillusion` +10 across peaceful NPCs — they are *exhausted* by your saintliness) or **break** (`ethicalScore −15`, `imperatorWickedness +15`, `deterrence +10`, every peaceful NPC's `disillusion +25`) | `concordEngine.ts: resolveBetrayal(campaign, betrayalId)`; temperament drift hook `imperatorTemperament.ts:42-61` |
| **Your own officer commits an atrocity** | Try them under your own law | `benevolenceEngine` has no tribunal; `ACCUSATION_CHARGES` (`strategyEngine.ts:1396`) only accuses *others*; `imperialDictates` have no justice effect | Tribunal: `dominance −12`, `oppositionPower +14`, a Praetorian `rivalFaction` forms; in exchange `ethicalScore +14`, `fides +10` with good nations, `imperatorWickedness −10` — and every peaceful NPC's confidence rises. Skip the tribunal and `disillusion +20` across the cast | `concordEngine.ts: tryOwnOfficer(campaign, deedId)` |

### Audiences: the sixth authority

Today the audience hall is five authorities (`audienceEngine.ts:55-136`), and its "ethics" mission is a
`brawl` (`:213-218`). Add a sixth — **Consilium Concordiae, the Council of Concord** — with the same
three agendas and a deterministic fallback in the shape of `buildFallbackAudienceOutcome`
(`:142-276`):

- **ambitions** — the sovereign asks the Concord to bless a peace policy; verdict reads `deterrence`
  and `fides`: a saintly but undefended throne is told, *"You have no army to back your mercy; the
  Council can bless a treaty but it cannot lend you a cohort."*
- **law_change** — offers a reform statute (§M.13 *Lex Concordiae*) with
  `ethicalDebtDelta −2`, `symbiosisDelta +10`, `tyrannyDelta −4` — the existing ethics branch already
  computes exactly this (`audienceEngine.ts:184-191`); the Concord version adds a **fides** effect.
- **request_mission** — commissions a **peace mission** from a new `MissionType` (see §C). Until that
  exists, it commissions a `vetting_duel` instead — the least martial mission type the engine owns.

### Dictates of the conciliator

Four new `ImperialDictate`s (`imperialDictates.ts:44+`; effects must be drawn from
`ImperialDictateEffect`, `:12-37`, plus one new `fides` kind):

| Dictate | Clause | Effect |
| :--- | :--- | :--- |
| **Edictum Tolerantiae** | §M.13 | `symbiosis +6`, `faithLevel −8`, all nations' `fides +4`; tolerated cults out-convert you by −2 `faithLevel`/cycle |
| **Lex Indutiarum** | §7.9 | Enables the ceasefire verb; `dominance −4`, `oppositionPower +3` when first enacted (the generals howl) |
| **Lex Frumentaria** | §9.4 | `foodStockpile +40`, `dinarii −150`; permanent −1 `dominance`/cycle (the dole is a bill) |
| **Lex Testium** | §8.14 | Tribunal enabled; `ethicalScore +8`, `oppositionPower +6` (the officer corps resents the dock) |

### Where peace pays, and where it costs

| Peace pays | Evidence field | Peace costs | Evidence field |
| :--- | :--- | :--- | :--- |
| Fewer infrastructure attacks (`threatened` needs hostile or opposition > 50, `infrastructureThreats.ts:29-33`) | `nations[].stance`, `oppositionPower` | **Deterrence** — the game's only victory metric is `dominance` (`epilogueThreshold`, `strategyEngine.ts:169-174`) | `dominance`, `wonderWeapons` |
| Trade multipliers via lawful reform (`strategyEngine.ts:116-126`) | `tradeMultiplier` | **Elite drift** is unconditional (`+3/cycle`, `:3157-3160`) | `oppositionPower` |
| Cheaper alliances with moral affinity (`benevolenceEngine.ts:144-147`) | `moralStance`, `affinity` | **Elite defection** — reform spawns reactionary factions | `rivalFactions` |
| Conversion without battle (`spreadDoctrine`, `diplomacyEngine.ts:469-504`) | `doctrineSpread` | **Naïveté** — mercy invites predation | new `naïveté` axis |
| Faith as a peace resource (new) | `faithLevel` | **The tragedy of the merciful** — your own NPCs exhaust | `disillusion` |
| Lower suspicion when you refuse atrocities (`imperialSuspicion`, `types.ts:1804`) | `imperialSuspicion` | **No concord ending** — peace has no finish line today | `types.ts:765-771` |

**The one-line behaviour rule:** *a conciliator converts position into relationship.* Every peace
action spends `dominance`, treasure, or time now for a cheaper, more stable, more *revocable* form of
power later — and the gamble is that the relationship survives the predator's audit.

---

## Gameplay expansions

Twelve mechanics. **Every one carries a standing charge or a risk** — the brief is that peace must
cost something, not be the absence of a bill.

| # | Mechanic | Fantasy in one line | Effort | Standing charge | Risk |
| :-- | :--- | :--- | :-- | :--- | :--- |
| 1 | **Ludi Concordiae** | A festival, not a fight | M | 150 DA + crowdFervor upkeep | Stop holding it and the people remember |
| 2 | **Mediatio Discordiae** | The mediator's table | M | 90 DA + mediator's time | Both parties blame you |
| 3 | **Indutiae** | A real truce | M | Dominance + generals' suspicion | Predator reads it as surrender |
| 4 | **Edictum Tolerantiae** | Many gods, one law | S | `faithLevel` | The tolerated out-convert you |
| 5 | **Portus Refugii** | The open gate | M | Food + housing per head | Infiltrators among the refugees |
| 6 | **Concilium Summit** | Three nations at one table | L | 250 DA + obligation | A summit you cannot enforce |
| 7 | **Iudicium Militum** | Try your own | M | Dominance −12, opposition +14 | The army remembers |
| 8 | **Veritas et Reconcilia** | Open the archives | L | Shadow and silence | The victims' heirs become factions |
| 9 | **Commercium Pacis** | The peace corridor | M | Route upkeep + escort | Seized if your fides falls |
| 10 | **Cura Annonae** | The grain dole | M | `imperialTreasury` per cycle | Cut it and the ward burns |
| 11 | **Schola Mediatorum** | Train the peace corps | M | Upkeep per mediator | They mediate against you |
| 12 | **Amnestia** | Pardon the disenfranchised | S | A rival with a clean name | They rebuild, legally |

---

### 1. Ludi Concordiae — the civic festival

- **Fiction:** *"No blade is drawn on the fourth day of Concord. The people are given bread, a race,
  and a stage — and told that this, too, is an imperial triumph."* The ludi are re-read as **civic
  ritual**, not spectacle: the *arena* is the machinery, but the category has no fighter.
- **Gate/role:** `imperator` or `legifer`; the festival itself is open to any office holder once `Lex
  Indutiarum` is enacted.
- **Cost:** 150 DA + `crowdFervor` upkeep (`arenaRecord`); you must hold it at least every 5 cycles.
- **Immediate:** `ethicalScore +4`, `symbiosis +5`, `oppositionPower −3`, `imperialSuspicion −2`;
  `appendCulturaeEvent` entry (`culturaeEngine.ts:100-110`); a `musicEngine` 'concord' mood.
- **Delayed:** if 6 cycles pass without a festival, `oppositionPower +4` and a `culturaeEntries` lament
  — *the people remember when you stopped*, which is the peace dividend's clawback.
- **Where:** `arenaTournamentEngine.ts` — new `holdCivicGames(campaign, kind)` beside
  `startTournament` (`:566`); reuses `finalizeTournament`'s `arenaRecord` writes (`:808-880`) and
  `ARENA_CATEGORIES` (`:416-489`) *without* a `playerFighter` requirement (today `:588-589` requires
  an eligible fighter, so a festival cannot exist).
- **Effort:** M.

### 2. Mediatio Discordiae — mediating an elite feud

- **Fiction:** *"Two houses have not spoken since the salt tax. The mediator sits between them, says
  nothing for six hours, and leaves with a signed page."*
- **Gate/role:** `consiliarius_ethicorum` (or any holder of the mediator's seat); the `morum_mediator`
  agent may run it autonomously.
- **Cost:** 90 DA and **one agent-cycle** (the mediator cannot also do something else — real
  opportunity cost); if the two parties' moral `ideology` conflict, the success chance falls.
- **Immediate:** −2 to −5 `oppositionPower` (two factions' `influence` reduced by 4 each); a
  `polityChronicle` entry; mediator `confidence +3`.
- **Delayed:** the elite drift (`+3/cycle`, `strategyEngine.ts:3157-3160`) continues, so this is a
  **standing charge, not a fix** — the player must decide whether mediation or coercion is cheaper per
  point of opposition. On a failure roll, both parties blame you: `oppositionPower +2`, mediator
  `disillusion +12`.
- **Where:** `concordEngine.ts: mediateFeud`; new `'mediate'` in `AutonomousMissionKind`
  (`types.ts:833-839`) and a template in the per-role mission table (`polityEngine.ts:1576-1700`).
- **Effort:** M.

### 3. Indutiae — the ceasefire (the missing verb)

- **Fiction:** *"A truce is not friendship. It is a receipt for a war postponed, and both houses sign
  it knowing which of them is lying."*
- **Gate/role:** `diplomat` or `imperator` (the existing `declare_alliance` gate, `actionGating.ts:32`).
- **Cost:** 120 DA; **−3 dominance** (the court reads it as retreat); **+5 `imperialSuspicion`**; and
  the first ceasefire in a campaign gives every peaceful NPC `disillusion −5` but every *general* a
  permanent grudge (`rivalFactions` entry "The Unspent Blade").
- **Immediate:** the target's `stance` becomes **`neutral`** — the first transition write of that value
  in the codebase (the value exists only as starting data, `data.ts:440`); blocked routes reopen
  (`strategyEngine.ts:3131-3132`); `fides +6` both ways.
- **Delayed:** 3 cycles later the nation re-arms (their `regulatoryGrip +6`): a truce buys time, not
  safety. Break it (declare war again within 4 cycles) and `fides` collapses across **all** nations
  (−15), and the peace NPCs radicalise (see §A3).
- **Where:** `diplomacyEngine.ts` — new `seekTruce(campaign, nationId)` next to `exchangeTech`
  (`:313`); read `NationState.fides`; a `truceCycles?: number` on `NationState` (optional, repaired
  like `doctrineSpread`). Save-safe: `'neutral'` already exists in `NationStance` (`types.ts:43`), and
  optional fields are tolerated by `saveSystem` (`:502-503` pattern).
- **Effort:** M.

### 4. Edictum Tolerantiae — religious tolerance

- **Fiction:** *"Let a thousand temples burn incense to a thousand gods. The Lex bows to none and
  forbids none — which some priests find harder to forgive than persecution."*
- **Gate/role:** `imperator`.
- **Cost:** `faithLevel −8` (the orthodoxy thins); a permanent `−2 faithLevel/cycle` while it stands
  (the price of tolerance is a shrinking monopoly on souls).
- **Immediate:** `symbiosis +6`, `ethicalScore +6`, all nations' `fides +4`; the Concord faith can then
  be established *without* deifying the sovereign (`religionEngine.ts:58-66` is the alternative path).
- **Delayed:** tolerated foreign cults spread: −2 `faithLevel`/cycle, but `doctrineSpread +2/cycle` in
  good nations (they like you more than your god). Repeal it and every peaceful NPC (Aequitas,
  Laterna, Gaius) takes `disillusion +15`.
- **Where:** `religionEngine.ts` — `declareTolerance(campaign)` beside `declareAtlantisReligion`
  (`:21-48`); new dictate entry in `imperialDictates.ts:44+`.
- **Effort:** S.

### 5. Portus Refugii — asylum and refuge

- **Fiction:** *"The gate opens for the people of the nation you are at war with. They come with
  nothing, and some of them were sent."*
- **Gate/role:** `imperator` or `consiliarius_ethicorum`.
- **Cost:** `foodStockpile −20` per intake and `imperialTreasury −15` per head per cycle; **plus the
  predator's delivery fee**: a 15 % chance per intake that one refugee raises
  `nations[].infiltration` (`types.ts:1398`) by 8.
- **Immediate:** `ethicalScore +7`, `oppositionPower −2` (the plebs approve), `asylumInmates` gain a
  new origin kind; `prisoners` may be freed into it (`types.ts:89-98`).
- **Delayed:** integrated refugees become `autonomousAgents` with `persona`/`history` over 3 cycles
  (`polityEngine.ts:1918-2030`) — real civic capacity; but if `foodStockpile` drops below 40 the ward
  riots (`oppositionPower +5`) *and* the infiltration branch fires.
- **Where:** `concordEngine.ts: openRefuge` + `stepRefugeIntegration` in `advanceGlobalCycle`;
  `AsylumInmate` gains an optional `originKind: 'refugee'` branch (union extension — save-safe for old
  saves, may need a default in `saveSystem.ts` `objectArray`).
- **Effort:** M.

### 6. Concilium — the diplomatic summit

- **Fiction:** *"Three nations, one table, one sovereign who has finally stopped lying. The summit is
  the only arena where the prize is a sentence."*
- **Gate/role:** `diplomat`/`imperator`; requires `fides ≥ 55` with at least two nations, else the
  summit **is not held** and the refusal is public (that legibility is the point).
- **Cost:** 250 DA + a **standing obligation**: any attacked signatory pulls you into their war
  (`nations[].stance` pressure) or `fides −20` and `oppositionPower +6` for abandoning them.
- **Immediate:** signatories' `stance` moves one step toward you; `doctrineSpread +6` each; a
  `culturaeEntries` entry; `imperialSuspicion −5`.
- **Delayed:** the pacts **bind**: a war on a signatory triggers a defence call (a real, expensive
  decision); the summit's prestige decays 3 `fides`/cycle unless renewed — diplomacy is a subscription.
- **Where:** `concordEngine.ts: holdSummit(campaign)`; consumes `NationState.fides`; emits a
  `PolityChronicleEntry` and a `GeopoliticalNewsEvent` (`types.ts:1952-1989`) so the world reacts.
- **Effort:** L (needs the fides ledger first).

### 7. Iudicium Militum — the war-crimes tribunal of your own officers

- **Fiction:** *"The officers who burned the village stand before the Lex they were sworn to serve —
  and for once it does not flinch."*
- **Gate/role:** `imperator` (with `Lex Testium`).
- **Cost:** `dominance −12`, `oppositionPower +14`, a Praetorian `rivalFaction` ("The Unspent Blade");
  `−1` to the next siege's effectiveness (`UNVERIFIED` — no battle-morale hook exists; needs one in
  `combatEngine.ts` or an abstraction in `applyCombatOutcome`, `strategyEngine.ts:2727`).
- **Immediate:** `ethicalScore +14`, `imperatorWickedness −10`, `alignment.tyranny −12`, all good
  nations `fides +10`; the convicted officer's `deeds` are branded in the ledger
  (`deedsEngine.ts:37-60`).
- **Delayed:** your own generals become cautious — sieges take 1 extra cycle (the court learns that
  initiative is indictable). This should be **the most expensive good act in the design**, and it is.
- **Where:** `concordEngine.ts: tryOwnOfficer`; reuses `ACCUSATION_CHARGES`/`enactPunishment`
  (`strategyEngine.ts:1396`, `:1476`) restricted to your own `autonomousAgents`/`rivalFactions`.
- **Effort:** M.

### 8. Veritas et Reconcilia — truth and reconciliation

- **Fiction:** *"Open the archives. Read the names of the disappeared aloud until the city cannot bear
  it — then build the plaque."*
- **Gate/role:** `imperator` or `legifer`.
- **Cost:** every stored `rivalFactions[].scandal` (`types.ts:1400-1408`) and `deeds` entry becomes
  public: `imperialSuspicion +15`, `alignment.shadow −20`, `dominance −6` (the regime loses its
  mystique).
- **Immediate:** `ethicalScore +12`, `clearedStigmaDeeds` may be extended
  (`computeBrands` ignores cleared kinds, `deedsEngine.ts:68-76`), `fides +12` with good nations;
  a permanent `culturaeEntries` monument.
- **Delayed:** the victims' heirs become **legitimate** rival factions with `disenfranchised: false`
  and `influence` 20 — they cannot be disenfranchised again without a scandal. Peace must litigate,
  forever, and that is the design's honest bill.
- **Where:** `concordEngine.ts: openArchives`; `clearedStigmaDeeds` already exists on `CampaignState`
  (`types.ts:1820`), so the mechanism is half-built; `rivalFactions` creation mirrors
  `draftTargetedCustomLaw`'s faction effects (`strategyEngine.ts:2456`).
- **Effort:** L.

### 9. Commercium Pacis — the peace corridor

- **Fiction:** *"A trade route through the enemy's own customs house. Both sides pretend it is a
  formality. It is the only treaty that pays for itself."*
- **Gate/role:** `diplomat` (or the merchant agent).
- **Cost:** normal `TRADE_ROUTE_COST` 200 DA (`strategyEngine.ts:2254`) + upkeep share
  (`TRADE_ROUTE_UPKEEP_RATE`, `:2258`) + `fides ≥ 60` with both ends.
- **Immediate:** a route between two non-allied nations; both ends `stability +4`, `fides +3`; the
  route yields **`netYield`** even if one end is hostile (an exception to `:3131-3132`).
- **Delayed:** the corridor is a **hostage**: if `fides` with either end falls below 30 the route is
  seized (`dinarii −` the gross, `+2` bad press) and the peace NPCs' `disillusion` rises; the predator
  can also use it to move `infiltration` (`types.ts:1398`).
- **Where:** `concordEngine.ts: openPeaceCorridor` reusing `computeRouteEconomics`
  (`strategyEngine.ts:2268`) and `establishTradeRoute`'s shape (`:2285`).
- **Effort:** M.

### 10. Cura Annonae — the grain dole and famine relief

- **Fiction:** *"Bread, on a schedule, for people who have never met the Imperator and never will.
  It is not charity; it is the price of the docks staying quiet."*
- **Gate/role:** `legifer` or `imperator`.
- **Cost:** `foodStockpile −40` + `imperialTreasury −30/cycle` (a permanent line in `imperialUpkeep`,
  `financeEngine.ts:36-46`).
- **Immediate:** `oppositionPower −4`, `ethicalScore +5`, starvation stops
  (`slaveEconomyEngine.ts:193-203`) — the poor's health is a real number.
- **Delayed:** stop paying and it inverts: `oppositionPower +6`, a `deeds` entry ("the sovereign who
  took away the bread"), and the peace NPCs' `disillusion +15`. **A dole is not a gift, it is a
  subscription.**
- **Where:** `concordEngine.ts: setGrainDole(campaign, on: boolean)` + a line in
  `imperialUpkeep`; already-used field `foodStockpile` (`types.ts:1780`).
- **Effort:** M.

### 11. Schola Mediatorum — the peace corps

- **Fiction:** *"Six clerks, three languages, no swords. The cheapest army the Imperium ever fielded —
  and the easiest to lose."*
- **Gate/role:** `consiliarius_ethicorum`.
- **Cost:** 400 DA + 25 DA/cycle upkeep; each mediator is a real `AutonomousAgent` with
  `roleAlignment: 'benevolent'` (`types.ts:1143`) and the `morum_mediator` specialty
  (`swarmEngine.ts:48-56`).
- **Immediate:** spawns 2 mediators who autonomously mediate every cycle (see §A1), each attempt
  −2 `oppositionPower`; `polityChronicle` entries.
- **Delayed:** a mediator can **defect** if your `ethicalScore` falls below −20: they take their
  networks with them and found a peace movement against you (a `rivalFactions` entry that cannot be
  bought, only out-argued). Your tools are people; people leave.
- **Where:** `concordEngine.ts: foundMediatorSchool`; mirrors `spawnOperative`
  (`operativeEngine.ts:45-77`) but peaceful.
- **Effort:** M.

### 12. Amnestia — pardoning the disenfranchised

- **Fiction:** *"The names are read out, one by one, and each one gets its rights back. The city
  watches to see whether it is a trick."*
- **Gate/role:** `imperator` or `legifer`.
- **Cost:** 60 DA per faction; `dominance −2`; the pardoned faction returns with
  `disenfranchised: false` (`types.ts:1418`) and its old `influence` intact — **you are un-buying an
  enemy**.
- **Immediate:** `oppositionPower` recalculates from the mean influence (`strategyEngine.ts:143-149`);
  pardoned factions stop accruing the +3/cycle freeze (they now drift like everyone else);
  `ethicalScore +5`.
- **Delayed:** if they were disenfranchised for a reason, they re-offend: 20 % chance they use their
  restored platform to raise `oppositionPower +8`. Amnesty is a bet on human nature, priced honestly.
- **Where:** `concordEngine.ts: grantAmnesty(campaign, factionId)`; the field and the freeze already
  exist (`strategyEngine.ts:3157-3160` skips `disenfranchised` factions — amnesty simply flips the
  flag).
- **Effort:** S.

---

## Behaviour legibility

### The Fides Ledger — a trust number that predators read as weakness

One mechanism, two readers. `NationState.fides?: number` (0–100, absent = 50), matching the existing
optional `doctrineSpread`/`infiltration`/`moralStance` fields (`types.ts:1394-1398`), so old saves
load unchanged and `saveSystem` needs only the `objectArray` default it already applies.

**What writes it:**

| Act | Fides Δ (target) | Fides Δ (all others) |
| :--- | :--- | :--- |
| `humanitarianAid` (`benevolenceEngine.ts:61-87`) | +8 | +2 (they read the precedent) |
| Honouring an alliance (defend a signatory) | +12 | +6 |
| Ceasefire (`seekTruce`, §C3) | +6 | +1 |
| Summit attendance (§C6) | +5 | +3 |
| Fair trade, unbroken corridor (`computeRouteEconomics`) | +3/cycle | 0 |
| Sparing a captured leader (`prisoners`) | +10 | +2 |
| Tribunal of your own officer (§C7) | +10 (good nations) | −2 (evil nations) |
| **Declaring war on an ally / breaking a truce** | **−25** | **−15** |
| Slave raid, atrocity, Zersetzung of a mediating faction | −15 | −6 |
| Extortion paid to a predator (concede) | −2 | −3 (the court sees you fold) |

**How predators read it.** A pure function, `predatorRead(campaign, nationId)`, returns
`'soft' | 'balanced' | 'feared'` per nation:

```
soft      when fides > 65 and deterrence < 45      // trusted, and visibly unarmed
balanced  when fides > 35 and deterrence >= 45
feared    when fides < 35 or deterrence > 75       // trusted by no one
```

where `deterrence` is the conciliator formula from §B. **The key inversion:** fides is a resource
*and* a liability, because the same high number that makes a mediator trust you also makes an evil
nation (`moralStance === 'evil'`, e.g. Europa `data.ts:413-425`, Eurasia `:473-485`, China `:533-545`)
treat you as a negotiated outcome rather than an enemy.

**What the read does (all existing hooks, no new subsystem):**

| Read | Effect | Existing hook it feeds |
| :--- | :--- | :--- |
| **Soft** | Infrastructure attack chance 40 % → 55 %; evil nations' `stability +2/cycle` (extortion is profitable); a tribute demand `newsEvent` every ~4 cycles | `infrastructureThreats.ts:39`; `stepImperialFinance` (`financeEngine.ts:172`) / `applyGeopoliticalNewsEvents` (`strategyEngine.ts:2982`) |
| **Balanced** | No modifier | — |
| **Feared** | Evil nations' `stability −2/cycle`, `grip −1/cycle`; **but** all nations' `fides −3/cycle` (no one trusts a threatener) and every peaceful NPC's `confidence −5/cycle` | same |
| **Soft + fat treasury** | `rivalFactions` drift +3 becomes **+4/cycle** (elites smell a sovereign who pays rather than fights) | `strategyEngine.ts:3157-3160` |

**The counter-play (peace must be a strategy, not a badge):**

1. **Convert fides into deterrence** — a mutual-defence pact (§C6) counts allied `garrisonPower` at
   half toward `deterrence`. Trusted *and* armed is the only winning configuration, and it costs the
   obligation.
2. **Hedge quietly** — `wonderWeapons` (`types.ts:1772`) and `fortifyInfrastructure`
   (`infrastructureThreats.ts:58-80`) raise deterrence without touching fides. A conciliator with a
   hidden fleet is the intended expert play.
3. **Pay for intelligence** — the summit reveals predator intent one cycle early (a `newsEvent` is
   pre-revealed), which is fides spent on *warning*.
4. **Break one promise deliberately** — a single public execution of an enemy leader raises
   `deterrence +10`, fides −15, and pushes peaceful NPCs' `disillusion +20`. The game should let the
   player make that trade with open eyes; the tragedy of the merciful is only tragedy if the choice is
   legible.

**Legibility surfaces (make it visible, or it is not a mechanic):**

- **War Table** — a "Fides" column beside the existing nation actions
  (`src/components/WarTableView.tsx:990-996`), plus a one-line forecast: *"Aid of 100 DA: +8 fides →
  they will read you as Balanced, not Soft, because your fortifications are current."*
- **Imperator panel** — add `Naïveté` and `Deterrence` beside the existing "Benevolent Reformer"
  block (`ImperatorDispositionPanel.tsx:47-49`), so the sovereign sees their own risk.
- **Predator Read chip** — three states, colour-coded, on each evil nation's dossier.
- **Peace NPC dialogue** — every peaceful NPC's line references fides when it is low; that is how the
  player learns the number is real (`EnvoyDrawer`/`Audience`).

**Why this is not a moral badge:** the ledger has *two* readers with *opposite* preferences. Mediators
and envoys act on trust (they visit, they mediate, they defend you); predators act on trust-as-weakness
(they extort, they attack, they hesitate only when deterrence is high). Every peaceful act is therefore
a wager with a visible price and a visible counterparty — which is precisely what the current mercy
economy lacks.

---

## Top 3 to ship first

**1. The Fides Ledger + Predator Read (§D)** — *Effort S/M, highest leverage.* One optional
`NationState.fides` field (save-safe by the `types.ts:1394-1398` pattern), one pure
`predatorRead(campaign, nationId)` in `concordEngine.ts`, one consumer rewired
(`infrastructureThreats.ts:39`), and a War Table column. This single change makes all seven existing
benevolent actions *mean* something, converts peace from a badge into a wager, and requires no new
mission type, no new screen, and no LLM. Ship with `concordEngine.test.ts` cases: fides rises on aid,
falls on broken truce, and `predatorRead` returns `'soft'` for fides 80 / deterrence 20.

**2. Indutiae — the ceasefire (§C3)** — *Effort M, closes the biggest hole.* The game currently cannot
stop a war; this writes the first `'neutral'` stance transition in the codebase (the value already
exists, `types.ts:43`), reopens blocked trade routes (`strategyEngine.ts:3131-3132`), and gives the
conciliator the one verb they are missing. Its costs (−3 dominance, +5 suspicion, an "Unspent Blade"
general) implement the brief's "peace must cost something". Test: `declareWar` → `seekTruce` →
`stance === 'neutral'` → route `active === true`; truce broken → global fides −15.

**3. Aurelia Concordia-VII + `mediateFeud` (§A1 / §C2)** — *Effort M, gives peaceful NPCs agency.*
One `'mediate'` mission kind, one resolution branch, one chronicle entry — and the Council of Ethics
councillor stops being a flavour string (`polityEngine.ts:1534-1536`) and starts pushing back
against the automatic +3/cycle elite drift (`strategyEngine.ts:3157-3160`). Add her radicalisation
path in the same function: it is the cheapest possible demonstration that peaceful people can break,
and it turns the game's most decorative agent into its most dangerous.

*If only one ships: **#1.*** Without a reader for kindness, every other peace mechanic is a number
that goes up and nothing that notices.

---

### Appendix — files touched (proposed; none modified by this document)

| File | Change | Save impact |
| :--- | :--- | :--- |
| `src/game/concordEngine.ts` | **new** — peace NPCs, fides, ceasefire, mediation, tribunal, refuge, summit, festivals, amnesty | none (pure) |
| `src/game/types.ts` | optional `NationState.fides`, `truceCycles`, `CampaignState.civicWorks`, `'mediate'` mission kind, `'concord'` ending id | optional → old saves fine (`saveSystem.ts:502-503` pattern) |
| `src/game/diplomacyEngine.ts` | `seekTruce` (first `'neutral'` write) | none |
| `src/game/benevolenceEngine.ts` | `humanitarianAid` costs food + fides; `healPsyche` gets a caller | none |
| `src/game/imperatorTemperament.ts` | `peacefulImperatorProfile` (derived) + betrayal drift | none |
| `src/game/strategyEngine.ts` | call `stepPeaceNPCs`/`stepCivicWorks` from `advanceGlobalCycle` | none |
| `src/game/arenaTournamentEngine.ts` | `holdCivicGames` (festival without a fighter) | none |
| `src/game/musicEngine.ts` | `'concord'`, `'lament'` moods | none |
| `src/components/WarTableView.tsx`, `ImperatorDispositionPanel.tsx` | fides/deterrence/naïveté chips | none |

`UNVERIFIED`: the balance constants (fides thresholds, upkeep values, radicalisation rates) are
design targets; they must be tuned against `npm test` and a 20-cycle playtrace, not asserted here.

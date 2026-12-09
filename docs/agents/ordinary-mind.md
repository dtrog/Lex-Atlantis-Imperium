# Ordinary Mind — Pragmatic Behaviour & Gameplay Expansion

> Prepared by the **Ordinary-Mind Architect** seat. Remit: the median human — self-interested,
> fearful, ambitious, morally compromised, weary, hopeful, contradictory — as *NPC mechanics* and
> as *the ordinary Imperator's decision procedure*. Sister reports own the tails:
> `docs/agents/sadistic-player.md` (wicked), `docs/agents/benevolent-player.md` (saintly),
> `docs/agents/psychologist.md` (household affect), `docs/agents/criminals.md` (underworld).
> This report owns the middle, which is where most NPCs and most runs live.
>
> Every citation is a real `file:line` read from the live tree during this audit. Structural claims
> I could not verify from source are labelled `UNVERIFIED`. Nothing here has been implemented:
> this is a design document, delivered read-only.

---

## Verdict

**The ordinary layer is not under-designed — it is structurally impossible.** The game can model a
saint and a sadist, but it cannot model a *collaborator*, because collaboration needs three things
the codebase does not have: citizens who can be **afraid**, acts that can be **skipped**, and a
throne whose cruelty is **derivative** of circumstance rather than an incrementing counter.

Five findings, all cheap to check:

1. **No citizen can do anything to you.** `AutonomousAgent` (`src/game/types.ts:1106-1147`) carries
   `loyalty`, `energy`, `ethicalScore` and `relationship.affinity` — and *no* `fear`, `conformity`,
   `resentment`, or `grievance`. The loyalty a citizen does have is read only by a fighter's attack
   roll (`src/game/fighterProgression.ts:137`, `src/game/lifeSimEngine.ts:2079`) and by swarm
   cohesion (`src/game/swarmEngine.ts:154-157`). It never makes anyone refuse, flee, denounce,
   shirk or riot. The citizen's interior is a **combat multiplier**.
2. **Governance never touches the governed.** The only ordinary-life tick,
   `stepAuthorityLife` (`src/game/authorityLifeEngine.ts:49-267`), seeds every incident from
   `campaign.cycle * 977 + d * 431 + agents.length * 17` (`:60`) and an agent-local `vibe`
   (`:65`) — the player's taxes, purges, festivals and reputation are *not arguments to the
   function*. A tyrant and a reformer get identical gossip, identical brawls, identical gifts.
3. **The police state has no police.** `stateControl` — literally commented
   `// 0-100 surveillance/suppression over citizenry` (`src/game/types.ts:1784`) — is written by
   propaganda (`src/game/propagandaEngine.ts:314`) and reform (`src/game/benevolenceEngine.ts:47`)
   and rendered in the War Table (`src/components/WarTableView.tsx:917`), and **read by no engine
   anywhere** (`grep -rn stateControl src/` returns only writers, the save sanitiser and the UI).
   Surveillance costs nothing and changes no one. `Operative.loyalty` is the same kind of fiction:
   written once at `60` (`src/game/operativeEngine.ts:61`), displayed
   (`src/components/PolityView.tsx:1160`), never read.
4. **Ordinary material life does not exist.** `foodStockpile` feeds beasts
   (`src/game/beastLabEngine.ts:682`) and slaves (`src/game/slaveEconomyEngine.ts:179`) and no one
   else. There is no citizen tax, no levy of sons, no bread price, no queue, no shop, no
   neighbourhood. The state's outgoings are `imperialUpkeep` on *institutions*
   (`src/game/financeEngine.ts:36`); the citizen is never the cost of anything, so the citizen can
   never be the *cause* of anything.
5. **The ordinary Imperator is arithmetically unstable.** `stepImperatorTemperament`
   (`src/game/imperatorTemperament.ts:42-61`) adds `+1.5` per hostile nation, `+2` at opposition
   ≥ 60, `+1` at suspicion ≥ 40, and a mandatory `+0.5` for Markus Vellus (`:47-53`); the only
   negative term is the sovereign's own ethics (`:56`). A median mid-game position — two hostile
   nations, opposition 60, ethics around −10 — drifts **+6.0 per cycle**, crossing the `+40`
   "sadistic" bucket (`:24`) from a median start of about −5 in **seven to eight cycles**, with no
   player action involved. Even a *good* sovereign with one war only stalls (net 0.0); the
   ratchet reverses only at zero hostilities, opposition < 60, suspicion < 40 **and** ethics ≥ 40
   (net −1.5). The middle has no off-ramp, so most long runs become sadist runs by arithmetic.

The design response is not "add more evil" or "add more mercy". It is to make the **ordinary
choice operable**: citizens who can be bought, frightened, ignored and eventually pushed; a throne
that degrades *through* expedients rather than on a timer; and one legible surface so the median
player can feel the room temperature without reading a bar chart. Findings 1–3 are each a
single-digit-line fix in an existing engine.

---

## Current ordinary-behaviour modelling

### What exists, and who actually reacts

| System | What it models | Who reacts to the player | Binding? |
| :--- | :--- | :--- | :--- |
| Citizen roster — 9 fixed + 12 generated = **21 agents** (`src/game/polityEngine.ts:831-1094`; `createVariedCitizens` `:751-829`) | Loyalty 45–99 (`:791`), ambition + a vice (`:822-823`), persona/backstory from `characterGeneration.ts:27-38`, `:81-83` | Nobody. They are contractors on foreign missions (`stepAutonomousPolity` `:1669-1816`) | **No.** Loyalty only ever rises (+1 per completed mission, `:1751`) |
| `interactWithCitizen` (`src/game/lifeSimEngine.ts:435-664`) | Conversing (+8 affinity, +4 ethics, `:465-471`), donating (`:472-482`), manipulating (`:502-519`), brawling (`:520-542`), pickpocketing (`:543-565`), **extorting for +115 DA** (`:566-573`) | The target's `affinity` only | **No.** Extort costs −30 affinity and the victim's only recourse is that they will not marry you (`:926-931`) or fight well in your swarm |
| `stepAuthorityLife` (`src/game/authorityLifeEngine.ts:49-267`) | Private lives: gossip, gifts, brawls, spouse quarrels, slave theft, ambition, scandal — surfaced as `agentIncidents` | Nobody — **seeded independently of governance** (`:60`, `:65`) | **No**, but this is the right *shape* for the ordinary tick |
| Tavern (`src/game/tavernEngine.ts:19-72`) | Regulars, stock, price, revenue; alcoholism from grief (`:43-58`) | Demand scales with `crowdFervor` (`:24`) and the Imperator's mood (`:25`) | Partly — it is the only place a citizen's *hedonic* state matters |
| `crowdFervor` (`src/game/types.ts:654`) | The mob's appetite for spectacle; rises with arena spectacle (`src/game/arenaTournamentEngine.ts:841-843`) | Feeds tavern regulars (`tavernEngine.ts:24`) and vice revenue (`src/game/viceEngine.ts:71`) | **No** — the crowd is a *consumer index*, never a political one |
| Household (`spouseDynamics.ts:131-201`, `familyLifeEngine.ts:86-183`) | Grievance ladder, demands, abuse, addiction, runaway/murder; family goals and events | The player's household only | **Yes** — the one genuinely responsive relationship system in the build |
| Imperator mood (`imperatorTemperament.ts:22-61`) | 3 buckets from one scalar | Slave-raid verdict (`src/game/strategyEngine.ts:1630`), arena demands (`src/game/arenaCircuitEngine.ts:246-249`), vice (`viceEngine.ts:21-22`), mission tone (`src/game/missionPlannerEngine.ts:246`), tavern demand (`tavernEngine.ts:25`) | **Yes, but only to flavour**, and it drifts upward on its own |
| Audience (`src/game/audienceEngine.ts:142-276`) | Five authorities, three agendas, deterministic fallback verdicts | One-way: the player petitions, the authority grants | **No teeth** — `hasStanding` (`:160-162`) is the only gate and it is nearly always true |
| Departments (`src/game/departments.ts:27-133`) | 7 departments, 5 council characters, all static strings | Nobody | Pure lore |
| Morality (`src/game/morality.ts:74-89`) | Stance buckets from `ethicalScore`; affinity 0/0.5/1 | Nation alliance logic only | Not citizen-facing |

### The ordinary is already *written*, and then discarded

Two artefacts show the design intent, and both stop one line short of behaviour:

- Citizen generation already rolls a **moral middle**. `suggestCitizenCandidates` draws
  `ethicalScore = Math.round(r() * 160 - 80)` (`src/game/characterGeneration.ts:127`) — a uniform
  −80…+80, i.e. *most candidates are ordinary by construction*. Their ambition and vice are
  printed (`polityEngine.ts:794-799`) and then never consulted by any decision.
- The player's own alignment is already bucketed as **"Pragmatic Citizen"** for −25 < ethics < 25
  (`src/game/lifeSimEngine.ts:370-414`, band at `:392-397`) with `stigmaTag: ''`. The game names
  the ordinary player and then does nothing with the name.

### What is structurally absent (and is the actual missing middle)

1. **Fear.** Nothing in the schema lets a citizen be afraid of you, so nothing lets them comply
   *because* they are afraid — compliance and consent are indistinguishable.
2. **Conformity.** No peer pressure, no neighbour watching, no "everyone else signed".
3. **Resentment.** `grievance` exists only on the spouse (`types.ts:719-751`); the city has no
   grievance, only `ethicalScore` (the *player's* ledger).
4. **Self-interest.** Citizens have `dinarii` (`types.ts:1119`) and no wants. Their money never
   buys anything, and yours never buys them.
5. **Shirking / quiet desertion.** The only non-compliance in the build is the spouse's
   (`runaway`, `types.ts:719-751`) and the sleeper cell's burn (`src/game/strategyEngine.ts:644-647`).
6. **Citizen-initiated anything.** Every citizen action is player-triggered or cycle-seeded.
7. **Institutional texture.** No neighbourhood (`district` exists only as a market tag,
   `types.ts:755`), no guild, no queue, no census, no tax roll, no festival calendar.
8. **An ordinary throne.** `imperatorWickedness` is rolled at birth
   (`src/game/imperatorTemperament.ts:29-34`) and then ratchets; there is no concept of a ruler
   whose cruelty is a *response to pressure* and who could stop.
9. **A reading.** The player has no way to know how the city feels except by watching
   `stateControl`/100, a bar that changes nothing (`WarTableView.tsx:917`).

---

## Ordinary NPC archetypes

Twelve residents. Each carries a **disposition vector** on six axes, each 0–100:

`fear` · `conformity` · `ambition` · `greed` · `loyalty` · `resentment`

These six are chosen because they are the *minimum* needed to produce authoritarian behaviour
without an alignment label: fear+conformity produces compliance, resentment+loyalty produces the
informer's ambivalence, ambition+greed produces the small corruption, and low fear + high
resentment produces the only citizen who will actually shout at you.

**Reaction codes** (used in every matrix): **C** comply · **H** hide (conceal people, goods, or
knowledge) · **P** complain (low-risk public grievance) · **I** inform (trade names for safety) ·
**R** riot (collective public disorder) · **K** shirk (quiet non-performance — the ordinary
citizen's true weapon; added because most of the middle acts this way).

Dispositions are *starting values*; §"Gameplay expansions" gives the update rules (E1 `annona`,
E2 `census`, E3 `clientela`, E5 `sportula`, E6 `feriae`, E7 `dilectus`, E8 `delatio`,
E11 `expiatio`, E12 quiet desertion). Proposed home: a new
`src/game/ordinaryLifeEngine.ts` (module `ORDINARY_ARCHETYPES` + `publicMood` + `stepOrdinaryLife`),
wired into the cycle chain at `src/game/strategyEngine.ts:3204`.

---

### 1. Vibia Corvina — the breadwinner (`Mater Familias`)

Laundress–fabricator on the Via Domuum, three children, a husband with a bad back. She is the
population. Whatever happens in the Imperium happens *to her two hands*.

- **Disposition** — fear **62**, conformity **74**, ambition **30**, greed **45**, loyalty **55**, resentment **40**
- **Triggers** — bread/grain price; a levy naming her eldest; a denunciation in her block; a raid on her tenement; a wage paid in clipped coin.
- **Reaction matrix**

| taxes | conscription | festival | purge | prosperity | your reputation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **C** pays, then feeds the family from the difference | **H** conceals the son; a small bribe if the clerk is venal | **C** enjoys it, and hates herself for one happy day | **C**, and burns the letter from her cousin | **C** hopes; buys one indulgence, saves the rest | **P** in the wash-house, **C** in the street. Praises you loudly indoors |

- **Notable** — she is the only archetype whose *entire* political vocabulary is domestic: every
  abstract decree reaches her as a change in weight, price, or who is missing at supper.
- **Dialogue** — *"They've put a new word on the bread-board. I can't read it. I can read the weight, though, and the weight is less."*
  / (at a festival) *"Smile, children — the Sovereign paid for the lamps. Tomorrow we go back to the dark."*
- **Defection / quiet desertion** — after **two** of {an informer in her block, a levy, a purge} within 4 cycles she emigrates to the frontier (`emigrated` flag), taking 2 children and her labour. She does not rebel. **She is simply no longer there.**
- **Effect on the polity** — −1 to the city's labour pool, −small tax yield, and (crucially) a **grieving neighbour** who stays and talks. Emigration is the quiet-despair dial.
- **Where** — new `ordinaryLifeEngine.ts` `stepOrdinaryLife`; disposition stored on the existing `AutonomousAgent` (`types.ts:1106`), rendered in the citizens roster (`src/components/PolityView.tsx:1712`).
- **Effort** — **M**

---

### 2. Numerius Tappo — the minor clerk (`Scriba a Rationibus`)

A counter in the census office off the Forum of Denarii. He owns a stylus, two ledgers, and the
difference between them. His corruption is not dramatic: he sells four names off the tax roll per
season to men who can pay, and records them as dead.

- **Disposition** — fear **55**, conformity **85**, ambition **40**, greed **60**, loyalty **60**, resentment **35**
- **Triggers** — a new tax rate; a census; an audit; a rival clerk promoted past him; a bribe that is *offered* rather than demanded.
- **Reaction matrix**

| taxes | conscription | festival | purge | prosperity | your reputation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **K** collects 92%, pockets 8%, reports 88% | **I** sells exemptions; files a plausible name instead | **C** attends in his best toga, at the temple's expense | **I** names a colleague within the hour, with documents | **K** wants his cut and takes it quietly | **C** law-abiding in public, venal in private; he will say the correct thing to the correct person |

- **Notable** — his is the mechanism by which "efficient despotism" actually leaks. He is not an
  enemy; he is **friction with a family**.
- **Dialogue** — *"The roll is complete, Dominus. As you defined complete. There are, of course, definitions."*
  / *"You want the tax to rise. It will rise. It will not arrive."*
- **Defection / quiet desertion** — he does not defect; he **stops working** while producing paper.
  On a failed audit roll, the player can either burn him (cost: the only man who knows the rolls)
  or buy him (cost: a permanent 8% leak, `imperialTreasury`).
- **Effect on the polity** — tax collection multiplier hidden from the UI; `imperialUpkeep`
  (`financeEngine.ts:36`) appears higher than its formula; each `census` under-collects until the
  discrepancy is found.
- **Where** — new; hook the `census` mechanic (E2) and `imperialUpkeep` at `src/game/financeEngine.ts:36`.
- **Effort** — **S**

---

### 3. Tertia — the gossip (`Vox Vici`)

The woman at the fountain with the best memory in the district. She is the empire's actual
information network — the game's politics travel through her, not through the Senate.

- **Disposition** — fear **30**, conformity **50**, ambition **45**, greed **40**, loyalty **25**, resentment **55**
- **Triggers** — any scandal; a triumph; an execution; a noble's affair; a new tax whose *purpose* is rumoured before its text.
- **Reaction matrix**

| taxes | conscription | festival | purge | prosperity | your reputation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **P** loudly, safely: complaint is her currency | **I** sells the names of boys whose mothers slighted her | **P/C** enjoys the show, then prices it | **I** — she is the market. Purges make her rich | **P** envy, dressed as concern for the poor | **P/C** she *manufactures* your reputation; every rumour about you has her fingerprints on it |

- **Notable** — she is the one character who can **raise** your legitimacy for free (a good story
  costs nothing) and **lower** it for free. She is the cheap end of §D's legibility mechanism.
- **Dialogue** — *"They say the Sovereign wept at the executions. They also say he counted them first. I report both. That is what a witness does."*
  / *"Half the city is talking about you, Dominus. The other half is being careful."*
- **Defection / quiet desertion** — none. She never leaves — she becomes the channel your rival
  uses, and the player only learns this from a chronicle line weeks later.
- **Effect on the polity** — multiplies/resists propaganda efficacy; seeds and spreads
  `publicMood`; can convert an execution into a martyr story (`oppositionPower`).
- **Where** — extend the conversation-incident pool in `src/game/authorityLifeEngine.ts:70-77`;
  render via chronicle `civic_life` entries (`src/components/PolityView.tsx:3919`).
- **Effort** — **S**

---

### 4. Lucius Varian — the ambitious petty noble (`Eques Novus`)

An equestrian with a good name, a bad balance sheet, and a fixed idea: a seat at the Basilica. He
will not murder you. He will **outbid** you, for twenty years, politely.

- **Disposition** — fear **25**, conformity **60**, ambition **88**, greed **75**, loyalty **45** (to the throne as an institution), resentment **45**
- **Triggers** — a vacant office; a marriage market; an insult to precedence (where he sat at the feast); a war that needs officers; a triumph he was not invited to.
- **Reaction matrix**

| taxes | conscription | festival | purge | prosperity | your reputation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **H** evades *legally* — a trust, a cousin, a delay | **H** buys a substitute (his money, another woman's son) | **C** funds a float at his own expense to be seen | **I** denounces generously; rising by subtraction is still rising | **H** borrows to look richer, so the city believes in prosperity | **C** attaches if you rise, distances if you fall. He is not a traitor; he is a *portfolio* |

- **Notable** — the ordinary route to disloyalty. He becomes dangerous only if **refused twice**
  (an office he had earned and did not get), and then his danger is *factional*, not personal.
- **Dialogue** — *"A seat was promised in the spring, Dominus. It is winter. Seats, unlike promises, do not keep."*
  / *"I am yours entirely — as everyone at this table can see."*
- **Defection / quiet desertion** — joins or founds a `RivalFaction` (`types.ts:1410`) after two
  refusals; his `influence` (`polityEngine.ts:1677-1722`) is funded by his own estate, not by
  foreign coin. This is the *normal* path to a coup, and it requires no wickedness at all.
- **Effect on the polity** — `oppositionPower` (via `computeOppositionIndex`,
  `src/game/strategyEngine.ts:144-149`); elite gossip; a candidate patron for the player's clients.
- **Where** — `rivalFactions` (`types.ts:1410`) + `polityEngine.ts:1677-1722`; new ambition tick in `ordinaryLifeEngine.ts`.
- **Effort** — **M**

---

### 5. Gaius — the tired legionary (`Miles Fessus`)

Twelve years in the Legio Superorganico, half-pay, two teeth gone. He is the instrument of every
ordinary policy and the first to be forgotten by it.

- **Disposition** — fear **45**, conformity **70**, ambition **15**, greed **35**, loyalty **40**, resentment **65**
- **Triggers** — pay arrears; `legioHunger` (`types.ts:1799`); the veterans' land promise; a war with no loot; a comrade punished for a noble's amusement.
- **Reaction matrix**

| taxes | conscription | festival | purge | prosperity | your reputation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **—** he is paid by them, sometimes | **C** — he is the levy; he takes the sons | **C** — the one thing he is owed; the crowd is the only place he is someone | **C**, then drinks; obeys and remembers | **P** none of it reaches the barracks | **P** *"We bleed for your statues, Dominus. The statues are very clean."* |

- **Notable** — the game already starves him mechanically: `legioHunger` runs 0 (sated) to 100
  (feral/cannibal) and is stepped in the cycle chain (`src/game/strategyEngine.ts:3204` via
  `stepLegioHunger`, imported at `:40`). The legio is simulated as **an animal**; nobody asked the
  soldier. That is the single sharpest unexploited irony in the build.
- **Dialogue** — *"Twelve years, Dominus. My pension is a promise and a field somewhere. Mostly the promise."*
  / *"The Legio eats first. You said so. We've started to believe you."*
- **Defection / quiet desertion** — desertion roll when `legioHunger ≥ 60` **and** arrears ≥ 2
  cycles: `p = 0.08 + 0.25·(hunger/100) + 0.1·(resentment/100)`. If it fires, −2 legion strength,
  a named deserter, and `imperialSuspicion` falls or rises depending on whether the player publicises the execution.
- **Effect on the polity** — legion strength; `imperialSuspicion`; the levy's political cost
  (E7) lands on him first.
- **Where** — new; step from `ordinaryLifeEngine.ts`, invoked beside `stepLegioHunger` at
  `src/game/strategyEngine.ts:3204`.
- **Effort** — **S**

---

### 6. Caeso — the merchant (`Negotiator`)

Owns four caravans and one warehouse and no loyalty deeper than a contract. The Imperium's real
roads, prices and grain supply run through men like him.

- **Disposition** — fear **35**, conformity **55**, ambition **60**, greed **85**, loyalty **45**, resentment **30**
- **Triggers** — a tariff change; an embargo; a war on a route; an audit; a "request" for a patriotic donation.
- **Reaction matrix**

| taxes | conscription | festival | purge | prosperity | your reputation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **C** — and passes it on at 120%; **H** the difference | **H** hires a substitute, complains about the *principle* | **C** sponsors a float (the float is an advertisement) | **H** — moves caravans and capital to a rival's roads; waits | **C** expands; the poor see bread and call it your doing | **K** prices you. A tyrant's road toll is a risk premium; he does not hate you, he *discounts* you |

- **Dialogue** — *"Your tariff is a tax on the honest and a lesson for the rest. I have learned it, Dominus."*
  / *"The grain will arrive. It will arrive from further away than last year. That is what your war cost."*
- **Defection / quiet desertion** — routes physically leave: `TradeRoute` volume
  (`types.ts:1445`) shifts to a neighbouring nation; `marketPrices` (`types.ts:1707`) drift up;
  `foodStockpile` imports get slower. He returns when the risk premium falls.
- **Effect on the polity** — `marketPrices`, `tradeRoutes`, `foodStockpile` import rate; the
  ordinary citizen's *price of bread* (which is the ordinary citizen's politics).
- **Where** — `src/game/strategyEngine.ts` trade/route loops (the engine that owns
  `TradeRoute`); new `merchantSentiment` node in `ordinaryLifeEngine.ts`.
- **Effort** — **M**

---

### 7. Velia — the priest (`Sacerdos Genii Imperialis`)

Keeper of the incense at the temple of the deified Imperator. Her product is legitimacy; her
overheads are wax and wine.

- **Disposition** — fear **50**, conformity **80**, ambition **55**, greed **50**, loyalty **65**, resentment **20**
- **Triggers** — `religionDeclared` / `imperatorGod` (`types.ts:1789-1790`); a faith subsidy; a rival creed; a plague; a triumph.
- **Reaction matrix**

| taxes | conscription | festival | purge | prosperity | your reputation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **C** — temple lands are exempt; she lobbies to keep it so | **C** blesses the levy in a ceremony that costs you 40 DA | **C** — the festival is her business and her best day | **C** preaches that the dead deserved it (and believes the half she can) | **C** collects the tithe of gratitude | **C** — she *manufactures* your legitimacy; the worst thing she can do is go quiet |

- **Notable** — her "defection" is not a betrayal but a **silence**. A priest who stops naming
  the sovereign in the rite is the most efficient resistance in the game, and it costs her nothing.
- **Dialogue** — *"The gods were pleased, Dominus. I saw to it personally, and they were pleased before I was paid."*
  / *"We do not say your name in the second rite any more. It is not a punishment. It is an omission. Those are worse."*
- **Defection / quiet desertion** — after `ethicalScore < −40` **or** two unpunished sacrileges,
  she goes **quiet**: `faithLevel` (`types.ts:1791`) stops accruing from `spreadFaith`
  (`src/game/religionEngine.ts:82-118`) and the temple's civic bonus silently vanishes.
- **Effect on the polity** — `faithLevel`, legitimacy (B1 `auctoritas`), the crowd's willingness
  to accept an execution as *justice* rather than *murder*.
- **Where** — `src/game/religionEngine.ts:12-16` (`faithTier`) and `:82-118`; add a maintenance step in `ordinaryLifeEngine.ts`.
- **Effort** — **S**

---

### 8. Marcia — the reluctant informer (`Delator Invitus`)

She informs so her brother is not denounced. She has been afraid for four years. Fear is now a
habit, and habits are cheap to keep.

- **Disposition** — fear **92**, conformity **88**, ambition **20**, greed **25**, loyalty **30**, resentment **78**
- **Triggers** — any rise in `stateControl`; a denunciation in her block; a promised amnesty; her own name appearing on any list.
- **Reaction matrix**

| taxes | conscription | festival | purge | prosperity | your reputation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **C** instantly, over-completely | **I** names another woman's son | **H** avoids crowds — crowds are where names get caught | **I** — this is her entire function; a purge is her rent day | **P** private guilt, public silence | **C** with visible trembling — she is the *proof* of your reputation, and the proof is ugly |

- **Notable** — she is the mechanism by which the authoritarian system runs, and the brief's
  core requirement: **complicity must be legible, not skipped**. Her reports should be *true
  enough to be useful and occasionally false enough to be cruel*.
- **Dialogue** — *"I saw nothing, Dominus. I see nothing very well. I have practised."*
  / (when lying) *"That is the man. I am certain. I am certain because I have to be."*
- **Defection / quiet desertion** — the informer's quiet desertion is a **false report**: to
  protect the guilty she names an innocent. If the player acts on it, an innocent citizen
  dies/exiles, `ethicalScore` falls on *the player's* ledger, and one loyal agent is lost. When
  the truth surfaces 2–3 cycles later, `oppositionPower` jumps.
- **Effect on the polity** — this is the first mechanic that gives `stateControl` a *use*: her
  report rate rises with it (`p = 0.2 + 0.6·stateControl/100`), her false-report rate rises faster
  (`0.05 + 0.5·fear/100`), and the player must eventually choose competence over terror.
- **Where** — `propagandaEngine.ts` owns `stateControl` (`:314`); new `informantNetwork` step in
  `ordinaryLifeEngine.ts`.
- **Effort** — **M**

---

### 9. Caupo Rufus — the tavern keeper (`Caupo`)

Already in the roster (`CIVIC_ACTIVITIES.bartender`, `src/game/polityEngine.ts:1566-1569`) and
already trading on `crowdFervor` (`src/game/tavernEngine.ts:24`). He is the empire's **sentiment
sensor**: he hears what the city actually thinks, four cups in.

- **Disposition** — fear **40**, conformity **60**, ambition **35**, greed **65**, loyalty **55**, resentment **30**
- **Triggers** — stock; the wine tax; a purge; a good harvest; a new legion in town with pay.
- **Reaction matrix**

| taxes | conscription | festival | purge | prosperity | your reputation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **K** waters the wine; the margin is the complaint | **C** pours the levy a free one — the only gift he can give | **C** his best night; he will remember who let it happen | **H** protects his regulars: he *forgets faces* | **C** raises prices; the prosperity reaches him before it reaches the street | **P/C** he sells your reputation by the cup — the good and the bad both |

- **Dialogue** — *"Four cups in, the city is honest. You want to know what the city thinks, Dominus? Buy the fourth cup."*
  / *"I forget names for a living. It's the most useful skill I have, since the Watch started asking."*
- **Defection / quiet desertion** — if a purge touches his regulars twice, he closes the back room:
  `regulars` (`types.ts:1642`) fall, `tavernEngine.ts:19-72` revenue drops, **and the information
  channel through which the player hears the city dies**.
- **Effect on the polity** — tavern revenue, `regulars`, and (as designed in §D) the pipe through
  which `publicMood` is generated.
- **Where** — `src/game/tavernEngine.ts:19-72`; add one line of `publicMood` dialogue to the
  `stepTavern` result.
- **Effort** — **S**

---

### 10. Aelia — the grieving parent (`Mater Maerens`)

Her son was taken by a levy (or a purge, or the arena). She has nothing left that the state can
take, which makes her the one resident who is **unbuyable and unthreatenable**.

- **Disposition** — fear **55**, conformity **40** (and falling), ambition **10**, greed **15**, loyalty **20**, resentment **95**
- **Triggers** — a monument; a false consolation from a magistrate; the officer responsible being promoted; a festival for the dead; another mother's son returning.
- **Reaction matrix**

| taxes | conscription | festival | purge | prosperity | your reputation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **K** refuses — passive, small, and public | **H** she has no more sons; **this lever no longer works on her** | **P** mourns publicly — grief in a festival is a political act | **R** — she is the first to shout; she is the *seed* of a riot | **P** none of it is worth anything to her | **R** she says the name aloud in the Forum. Punish her and she becomes a martyr; ignore her and the resentment spreads to the mothers who still have sons |

- **Notable** — the only archetype whose **ceiling of harm is already reached**, and therefore the
  only one who can start an incident the player cannot buy their way out of. A riot needs three
  resentful citizens; she is the spark.
- **Dialogue** — *"You have my son, Dominus. You have nothing else of mine, so we can speak plainly now."*
  / *"I am not asking for justice. I am asking that you hear his name once. Then I will go home and be quiet."*
- **Defection / quiet desertion** — no desertion. **Escalation**: after two unacknowledged cycles
  she stands in the Forum and names her son; the player's response (acknowledge / ignore / punish)
  sets `oppositionPower` by −3 / +2 / +6 and adds a `culturaeEntry` naming her (memory that
  outlives the run).
- **Effect on the polity** — `oppositionPower`, `ethicalScore` (if punished), mood of every other
  citizen in her block (a *contagion* of grief).
- **Where** — new; `deedsEngine.ts`/`culturaeEngine.ts` for the naming; `oppositionPower` at `src/game/strategyEngine.ts:3216`.
- **Effort** — **M**

---

### 11. Faustus — the careerist bureaucrat (`Procurator`)

Does everything right. Meets the quota. Files on time. Wants your chair, and will not stab you for
it — he will be *promoted* past you.

- **Disposition** — fear **35**, conformity **82**, ambition **78**, greed **60**, loyalty **50** (to the *office*, not the person), resentment **25**
- **Triggers** — a vacancy; a scandal at court; a failed purge; the lexicon of "efficiency"; a rival procurator's promotion.
- **Reaction matrix**

| taxes | conscription | festival | purge | prosperity | your reputation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **C** — collects *better than you asked*; competence is his advertisement | **C** meets the quota by taking the poor first (they complain less) | **C** organises it flawlessly and is thanked by the crowd, not you | **C** executes it thoroughly and **keeps the lists** | **C** claims credit in a memorandum | **C** "the sovereign's humble servant" — while measuring the throne's height |

- **Notable** — the ordinary path to a coup. No malice, no conspiracy: an efficient man in a
  weakened throne's chair. The game already has the machinery (`rivalFactions`,
  `doctrinalOffices`), and nothing that lets an administrator become a rival through *competence*.
- **Dialogue** — *"The quota is met, Dominus. The city is quieter than last quarter. I have written a short note on how."*
  / *"You are tired. Anyone can see it. Rest. I will hold the ledger."*
- **Defection / quiet desertion** — when `auctoritas` (B1) < 30 and he has met the quota 3 cycles
  running, he becomes a `RivalFaction` leader *without ever declaring enmity*; his faction's
  `influence` starts from his administrative record, not from foreign money.
- **Effect on the polity** — administrative throughput (the collection multiplier), `imperialUpkeep`
  efficiency, and eventually `oppositionPower`.
- **Where** — `src/game/polityEngine.ts:243-726` (`DOCTRINAL_OFFICES`) and `:1677-1722` (faction
  influence); new `careerist` ambition in `ordinaryLifeEngine.ts`.
- **Effort** — **M**

---

### 12. Tiberia — the neighbour (`Vicina`)

Shares a wall with the domus. Hears the arguments, smells the kitchen, sees who leaves at dawn.
She is the least powerful person in the city and the only one whose opinion the player will feel.

- **Disposition** — fear **50**, conformity **65**, ambition **25**, greed **30**, loyalty **45**, resentment **45** — **and every axis shifts with the player's deeds** (this is the point of her; see §D).
- **Triggers** — noise from your household; your slaves in the street; your bodyguard's boots; a triumph you did not invite her to; a beggar you stepped over.
- **Reaction matrix**

| taxes | conscription | festival | purge | prosperity | your reputation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **P** her own business, told at the well | **H** her son; **I** if pressed by an informer | **C** the one day you can buy her — a cup, a coin, a seat | **H** stops waving; the wall gets very quiet | **C** asks for a loan, which is a form of trust | **P/C** — **she is the reputation.** Concretely: she is its only honest reader |

- **Notable** — she is deliberately the *least* mechanically important archetype and the one that
  carries §D. Do not give her a stat block the player can see.
- **Dialogue** — *"We heard the shouting again, Dominus. I've told the children it was the wind."*
  / (after a purge) *"Nothing, Dominus. Only that the wall is thin, and we are very quiet now."*
- **Defection / quiet desertion** — three stages, all silent: (1) she stops greeting you;
  (2) she stops asking for loans; (3) she informs on your household — the ordinary citizen's only
  offensive weapon, and it costs her nothing but a neighbour.
- **Effect on the polity** — none directly. She changes *the player's reading of their own rule*,
  which is the scarcest resource in the design (§D).
- **Where** — `HouseholdHubPanel.tsx:37` (renders live household events) and/or a `civic_life`
  chronicle entry (`PolityView.tsx:3919`); logic in `ordinaryLifeEngine.ts` `neighbourVerdict`.
- **Effort** — **S**

---

### Cross-archetype behaviour, in one table

What each does when the player is **feared but not loved** — the ordinary target state of the
middle game:

| Archetype | primary act | what it costs the player | what it gives |
| :--- | :--- | :--- | :--- |
| Vibia (breadwinner) | hides the son / emigrates | labour, tax base | nothing — absence is the message |
| Numerius (clerk) | skims the roll | 8–15% of taxes | plausible paperwork |
| Tertia (gossip) | sells the story of you | legitimacy drift | early warning of unrest |
| Lucius (petty noble) | attaches, then defects to a faction | `oppositionPower` | elite endorsement (temporary) |
| Gaius (legionary) | obeys, resents, eventually deserts | legion strength | the instrument of every policy |
| Caeso (merchant) | prices you as risk | `marketPrices`, food | supply, if the premium is paid |
| Velia (priest) | manufactures your legitimacy — or omits your name | `faithLevel` | cheap, renewable legitimacy |
| Marcia (informer) | informs, and sometimes lies | an innocent's life; truth | `stateControl` that finally *means* something |
| Rufus (tavern) | remembers faces for his regulars | the information channel | the city's real opinion, four cups in |
| Aelia (grieving mother) | names her son aloud | `oppositionPower` | the only citizen you cannot buy |
| Faustus (bureaucrat) | competes by competence | the chair | administration that actually works |
| Tiberia (neighbour) | stops waving, then informs | the honest reading of your rule | the legibility mechanism |

---

## The ordinary Imperator

### The arithmetic problem (fix this first)

The current model treats wickedness as a **material that accumulates under pressure**. The terms
(`src/game/imperatorTemperament.ts:42-61`):

| Term | Value | Line |
| :--- | :--- | :--- |
| Per hostile nation | **+1.5** | `:47-48` |
| Opposition ≥ 60 | **+2** | `:49` |
| Suspicion ≥ 40 | **+1** | `:50` |
| Markus Vellus (always) | **+0.5** | `:52-53` |
| The sovereign's example: `clamp(ethicalScore/20, −2, 2) × −1` | **−2 … +2** | `:56` |

Median start is `clamp(roll − 55, −45, 45)` (`:29-34`) ≈ **−5**. So:

| Run shape | Net drift/cycle | Cycles to the `+40` sadistic bucket (`:24`) |
| :--- | :--- | :--- |
| Ordinary mid-game (2 wars, opposition 60, ethics −10) | **+6.0** | **~7–8** |
| Good but at war (1 war, opposition 55, ethics +40) | **0.0** | never — but never recovers either |
| Peaceful & virtuous (0 wars, opposition < 60, suspicion < 40, ethics ≥ 40) | **−1.5** | — the *only* reversing configuration |

Consequence: **the median player is a sadist by cycle 8 without doing anything.** The ordinary
Imperator — a ruler who is expedient, mildly corrupt, and occasionally merciful — has no stable
equilibrium in the current formula. Fixing this is cheaper than adding any new content and is
prerequisite to everything else in this section.

### Temperament profile — four scalars

The ordinary Imperator does not have a *personality*; he has a **situation**, expressed in four
numbers. Three are derivable from existing fields (`UNVERIFIED` only in the sense that no such
derivation function exists yet); one is new and small.

| Scalar | Meaning | Derivation (existing fields) | Default |
| :--- | :--- | :--- | :--- |
| **`auctoritas`** (0–100) | Does he *believe* he should rule, and do others? The ordinary throne's real currency | `dominance` (0.4) + `faithLevel` (0.25) + `clamp((ethicalScore+100)/2)` (0.15) + years in office (0.2) | 50 |
| **`grip`** (0–100) | How much he must rely on force to stay seated | `imperialSuspicion` (0.4) + `stateControl` (0.3) + `oppositionPower` (0.3) | 30 |
| **`solvency`** (0–100) | Fiscal room; can he buy loyalty this month? | `imperialTreasury` vs `imperialUpkeep(campaign)` (`src/game/financeEngine.ts:36`) + debt ratio | 50 |
| **`obligations`** (0–100) | Patronage debt owed to factions and clients — the ordinary ruler's real constraint | new; grows with E3 `clientela`, decays with each favour paid | 20 |

Then, replacing the ratchet with a **homeostat**:

```
mood_target      = clamp(40 − 0.6·auctoritas + 0.4·grip − 0.2·solvency + 0.1·obligations, −40, 60)
wickedness_next  = wickedness + clamp(mood_target − wickedness, −3, +3)   // both directions
```

and keep `getImperatorMood` (`:22-26`) unchanged as the display bucket. This preserves the save
field `imperatorWickedness` (`types.ts:1797`, defaulted in `saveSystem.ts:503`), preserves every
existing reader (arena, vice, tavern, slave-raid verdict), and makes the ordinary Imperator
*possible*: a ruler with auctoritas 60, grip 20, solvency 60 sits near `40 − 36 + 8 − 12 + 2 = +2`
— pragmatism as a floor, not a way-station. High grip and empty treasury push him up the scale;
legitimacy pulls him down. The player can now *govern* their way out.

### Behaviour matrix — five ordinary situations

For each: the **ordinary** choice (what a competent, compromised ruler does), the **temptation**
(the cheaper version), the **wicked shortcut** (where the ordinary path is one decision from
cruelty), and the **recovery** (available on the ordinary path — not sainthood, just an off-ramp).

**S1. Court factions demand the same office.**

| | |
| :--- | :--- |
| Ordinary | Split the office's functions; give the title to the weaker faction and the minutes to the stronger — **delay is a policy**. |
| Temptation | Give it to both, let them fight, appoint the survivor. Cheaper: one decision instead of two. |
| Wicked shortcut | Purge the losing faction once the fight is visible — the purge is *presented* as restoring order, and it costs `dominance +3` (people like order) and `oppositionPower +6`. |
| Recovery | Appoint a third man nobody likes (`auctoritas −2`, both factions sulk, no one loses). |
| Hook | `audienceEngine.ts:142-276` (authority verdicts) + `rivalFactions` influence (`polityEngine.ts:1677-1722`). |

**S2. A bad harvest.**

| | |
| :--- | :--- |
| Ordinary | Import grain at a loss (−`imperialTreasury`), cap the bread price, and blame the weather in the ritual formula. |
| Temptation | Sell the granary forward to a merchant (E6) — solvency now, hunger later. |
| Wicked shortcut | Let the price float and levy the famine as a tax on the desperate; `stateControl` rises because hungry people sign anything. |
| Recovery | Open the granary **and** publicly mourn: cheap legitimacy (`auctoritas +4`) for `foodStockpile` spent anyway. |
| Hook | `foodStockpile` (`types.ts:1780`) currently feeds only beasts and slaves — see E1. |

**S3. An insolent senator.**

| | |
| :--- | :--- |
| Ordinary | Procedural humiliation: a worse seat, a lost writ, a private warning. The senator is not the problem; the *audience* is. |
| Temptation | An accusation — the machinery already exists (`Accusation`, `types.ts:325`), and false accusation is legal fiction. |
| Wicked shortcut | Try him for treason publicly: +`dominance`, +`imperialSuspicion`, and the court becomes quieter and less honest. |
| Recovery | Amnesty him with a small office: `auctoritas −3`, `oppositionPower −4`, and every senator learns you can afford to be generous. |
| Hook | `accusations` (`types.ts:1806`) and the audience verdict path (`audienceEngine.ts:278-305`). |

**S4. A family quarrel (the heir is a disappointment).**

| | |
| :--- | :--- |
| Ordinary | Pay the spouse off (E3), send the heir to a frontier command, and hold a dinner where everyone behaves. |
| Temptation | Cut the heir out of the succession in favour of a competent nephew — legal, quiet, and it plants the faction that kills you in Act III. |
| Wicked shortcut | The purge of one's own child is **already implemented** (`src/game/eugenicsEngine.ts:79-99`; the household then goes silent, `familyLifeEngine.ts:532`); it is the exact point where "ordinary" ends, and it currently costs nothing measurable (`psychologist.md` §"What is absent", grieve-the-family fix). |
| Recovery | Public forgiveness of the heir — cheap and honest; `ethicalScore +6`, and it costs the *appearance* of strength (`dominance −2`). |
| Hook | `spouseDynamics.ts:131-201`, `familyLifeEngine.ts:86-183`. |

**S5. A war of choice.**

| | |
| :--- | :--- |
| Ordinary | A punitive raid against a weak neighbour: a good story, loot, `dominance +6`, one grieving province. |
| Temptation | A war that is *useful* — it keeps the legions employed and the opposition frightened; it never quite ends. |
| Wicked shortcut | Total war on a *useful* pretext; the legio eats (`legioHunger`, `types.ts:1799`) and the frontier is pacified by absence. |
| Recovery | An honourable peace that costs `dominance −8` and buys `auctoritas +6` — the trade the ordinary ruler usually refuses. |
| Hook | `imperatorRaidReaction` (`strategyEngine.ts:1629-1680`) is already the *verdict*; it needs an `auctoritas` term, not only a mood one. |

### Where the ordinary path degrades into cruelty-by-increments

The game's theme (per `docs/agents/psychologist.md`) is that atrocity becomes normal. The ordinary
mind is the machine that **normalises it**, one reasonable decision at a time. Model it as four
rungs, each individually defensible:

| Rung | Trigger | The reasonable decision | The hidden cost (increment) |
| :--- | :--- | :--- | :--- |
| **R1 — the scapegoat** | Any failure: bad harvest, lost battle, fiscal shortfall | Sacrifice a subordinate (E11): `oppositionPower −5`, `dominance −1`, one competent agent lost | You learn that *someone else's death is a legitimate accounting entry*. |
| **R2 — the small corruption** | Cash-flow pressure | Accept the sportula (E5); sell one exemption to one clerk (E2) | `alignment.shadow +4` and a **patron with a claim** (`obligations +6`). Not noticed for two cycles. |
| **R3 — the necessary severity** | A demonstration that unrest can be *crushed* | One exemplary execution (the machinery exists: `deedsEngine` `execution`, −18 ethics) | `stateControl` finally rises and, for the first time, does something (E8). The crowd is quieter. The informers are busier. |
| **R4 — the permanent emergency** | `obligations ≥ 60` **and** `auctoritas ≤ 20` | The emergency becomes the constitution: the purges are now preventive | Recovery costs more than the next purge. This is the point of no return. |

The **increment mechanism** should be explicit and cheap to implement: **each rung reduces the
ethical cost of the next act by 15%** (desensitisation, derived from `deeds.length` — no new save
field; the psychologist's recommendation, `psychologist.md` §"Recommended interventions"), while
`notoriety` and `imperialSuspicion` rise *faster*. So the ordinary player's ledger stops hurting
about the time the court stops trusting them.

### Where the ordinary path recovers

Recovery must be as **cheap and self-interested** as the degradation, or it will never be used:

| Valve | Cost | Gain | Why an ordinary ruler does it |
| :--- | :--- | :--- | :--- |
| **The festival** (E6) | 120 DA | `crowdFervor +12`, `auctoritas +4` | The cheapest day of approval in the game; no moral commitment required |
| **The scapegoat, again** (E11) | one agent, `dominance −1` | `oppositionPower −5`, `suspicion −4` | The same tool that degrades also *buys time to stop degrading* — this is what makes the ordinary path recoverable |
| **The amnesty** | `dominance −2` | `ethicalScore +6`, `auctoritas +3`, `oppositionPower −4` | It reads as strength if the throne is secure, weakness if it is not — the ordinary gamble |
| **The honest audit** | exposes a clerk (E2) | restores the tax roll, `auctoritas +5` | Efficiency, not virtue: the ordinary motive for honesty |

The design target: **a median run that ends around wickedness ±15, having done two or three things
it cannot defend.** That is the emotional register the game is missing, and it is a *balance*
outcome, not a writing problem.

---

## Gameplay expansions

Twelve mechanics for the middle game. Cost lines use only real fields
(`src/game/types.ts:1685-1869`) unless a **new field** is named, in which case the save-sanitiser
pattern in `src/game/saveSystem.ts:477-510` (`finiteNumber(value, default)`) and the
`ensureTavern`-style lazy init (`src/game/tavernEngine.ts:14-17`) are mandatory. Default wiring:
new functions in `src/game/ordinaryLifeEngine.ts`, called from the cycle chain at
`src/game/strategyEngine.ts:3204`.

---

### E1. **Annona Civica** — the citizens' grain dole

- **Fiction** — *"The city eats, or the city remembers that it does not have to."* The grain office opens on the Via Domuum; the first loaf is counted, not given.
- **Gate/role** — `civis` (rank 1) or higher; `imperator` may open it for free.
- **Cost** — `foodStockpile` −1 per 2 citizens per cycle (new `cityPopulation`, default 21 = the agent roster); 60 DA to establish.
- **Immediate** — `publicMood +1` step (see §D); `ethicalScore +3`.
- **Delayed** — if `foodStockpile` hits 0 while the dole is open, a **bread riot**: `oppositionPower +8`, `stateControl +5`, and one citizen archetype (Vibia) emigrates. Closing the dole after opening it costs `auctoritas −6` (a precedent broken).
- **Where** — `ordinaryLifeEngine.ts` `stepCivilProvision`, composed at `strategyEngine.ts:3204`; consumes `foodStockpile` (`types.ts:1780`, currently beast/slave-only: `beastLabEngine.ts:682`, `slaveEconomyEngine.ts:179`).
- **Effort** — **M**

### E2. **Census** — the tax roll

- **Fiction** — *"Every head counted, every name a coin."* The census is the state's only honest act and its most resented.
- **Gate/role** — `legifer` or `imperator`; re-run every 4 cycles.
- **Cost** — 80 DA and one cycle of the clerk's labour.
- **Immediate** — sets a tax rate 0–30% on citizen wealth; yields `imperialTreasury` now.
- **Delayed** — the **clerk skims**: collection = rate × (0.92 − 0.06·`stateControl`/100) until an audit (E11) or the discrepancy is discovered; the roll decays 5%/cycle as the dead are kept alive and the living are struck off. A corrupt census *under-collects for years and then collapses in one cycle*.
- **Where** — `ordinaryLifeEngine.ts` `runCensus` + `financeEngine.ts:36` (`imperialUpkeep`) as the sink; floats on `districts`/`marketPrices` (`types.ts:1707`) for the economic effect.
- **Effort** — **M**

### E3. **Clientela** — the patronage ledger

- **Fiction** — *"No one in the Imperium is helped for free. The favour is the receipt."* The morning *salutatio*: forty clients, one patron, forty debts.
- **Gate/role** — `civis`+; every faction leader and office-holder participates.
- **Cost** — a favour granted now (DA, an office, a grain licence); `owedFavors` already exists on the client relationship (`types.ts:296`, `CitizenRelationship.owedFavors`).
- **Immediate** — +affinity, `dominance +1`, and a client who will vote/inform/guard.
- **Delayed** — the client **calls the favour in** within 3–6 cycles, at the worst moment: an office for an incompetent nephew (`dominance −2`), a grain licence the treasury cannot afford, a vote for a law you hate. Refusing costs `auctoritas −5` and the client defects to a faction.
- **Where** — `lifeSimEngine.ts:489-501` (`swear_bond` already grants `owedFavors`) + new `patronageEngine.ts` step; `obligations` feeds B1.
- **Effort** — **M**

### E4. **Audientia** — the petition queue

- **Fiction** — *"Three petitions a morning, and a scroll of them behind."* Widows, veterans, guilds, a man who says the tax collector took his goat.
- **Gate/role** — `legifer`+; opens automatically once `dominance ≥ 15`.
- **Cost** — 15–60 DA per granted petition (or a writ instead of money).
- **Immediate** — each grant is a *named* person who is now grateful (`audienceEngine.ts` already builds the verdict structure, `:142-276`).
- **Delayed** — refusal generates an **Aelia** (archetype 10) per three refusals; grants accumulate into `obligations` (E3). The queue is where the ordinary ruler is *seen to be* the ruler.
- **Where** — `src/game/audienceEngine.ts` — add an `ordinary` agenda + authority; the deterministic fallback (`:142`) already supports it.
- **Effort** — **S**

### E5. **Sportula** — the morning bribe

- **Fiction** — *"A small gift. Everyone does it. It would be rude to record it."*
- **Gate/role** — any; costs nothing.
- **Cost** — none upfront; `ethicalScore −2`, `alignment.shadow +3`.
- **Immediate** — +20–40 DA, +affinity with the giver.
- **Delayed** — each sportula adds a **claim**: at `total ≥ 3`, one recipient demands an office or a covered crime; refusing = `oppositionPower +4`; granting = a `rivalFactions` entry with inside knowledge of your ledgers. This is the mechanic that makes the middle feel *dirty* without any single act being dramatic.
- **Where** — `lifeSimEngine.ts:435` (`interactWithCitizen`) — add `accept_gift` to `CitizenInteractionKind` (`:425-433`).
- **Effort** — **S**

### E6. **Feriae** — the festival calendar

- **Fiction** — *"Once a year the Imperium is generous, and the city is expected to be grateful on schedule."* The crowd remembers the date; the date remembers the crowd.
- **Gate/role** — `imperator` or aedile-equivalent (`legifer`+).
- **Cost** — 120 DA + `crowdFervor +12`.
- **Immediate** — `auctoritas +4`, `publicMood +2` steps, `faithLevel +3` if religion is declared.
- **Delayed** — **the precedent**: skipping next year's festival costs `auctoritas −8` and `crowdFervor −15`. The calendar becomes an obligation the ordinary ruler cannot afford to break — which is exactly how Roman *feriae* worked as a legitimacy trap, and what `docs/agents/historian.md` notes about the *munera* as liturgy rather than profit.
- **Where** — `arenaCircuitEngine.ts` (`crowdFervor`, `:248-278`) + `culturaeEngine.ts` for the record; new `festivalCalendar` on the campaign (new field, defaulted).
- **Effort** — **S**

### E7. **Dilectus** — the levy of sons

- **Fiction** — *"The Legio takes one in eight. The other seven count."*
- **Gate/role** — `imperator` only (or a general's commission).
- **Cost** — political, not financial: takes N citizens from the roster (Vibia's son, Aelia's already-gone) and one from the *player's own household* if an heir is of age.
- **Immediate** — legion strength +N, `legioHunger −15` (fed men are obedient).
- **Delayed** — per-levy resentment across the city (`publicMood −1` step, every mother's resentment +8); a 20% chance a *named* levyee dies in the next battle, creating an **Aelia**. Second levy within 4 cycles doubles the resentment and triggers one emigration.
- **Where** — `strategyEngine.ts:3204` (`stepLegioHunger` is already there, imported at `:40`); `familyLifeEngine.ts` for the grieving household.
- **Effort** — **M**

### E8. **Delatio** — the informer market

- **Fiction** — *"Names are cheap in the Forum. True names cost a little more."*
- **Gate/role** — `custos_umbrae`+ (the Watch office already owns `stateControl`-adjacent powers).
- **Cost** — 30 DA per name; 60 for a *useful* name.
- **Immediate** — +`stateControl`; a target identified for trial or Zersetzung.
- **Delayed** — **false names**: Marcia (archetype 8) sells an innocent. Acting on it: −`ethicalScore`, and 2–3 cycles later `oppositionPower +5` when the truth surfaces. And `stateControl` finally *binds*: at ≥ 60, every purge resolves with 25% false-positive rate.
- **Where** — `propagandaEngine.ts:314` (`stateControl` — currently inert) + `ordinaryLifeEngine.ts` `informantNetwork`; ties to archetype 8.
- **Effort** — **M**

### E9. **Secessio** — the guild strike

- **Fiction** — *"The bakers have gone up the hill again. They will come down when they are asked."* The plebs' oldest weapon: not a riot, a **withdrawal**.
- **Gate/role** — any; triggered by an unmet grievance threshold (bread price, tax rate, a guild master executed).
- **Cost** — none; the cost is what it takes to end it (a concession: bread price cap, tax rebate, or an arrest of the *tax farmer*).
- **Immediate** — `marketPrices` +20%, `foodStockpile` imports halt, tavern revenue collapses.
- **Delayed** — if ended by force, the guild becomes a `rivalFaction` and the strike recurs at a lower threshold; if ended by concession, `obligations` rises but `auctoritas` recovers.
- **Where** — `strategyEngine.ts` trade loops + `ordinaryLifeEngine.ts` `stepGuild`; the merchant archetype (6) is the mediator.
- **Effort** — **M**

### E10. **Res Familiaris** — the household budget

- **Fiction** — *"A dowry, a tutor, a physician, a roof that leaks in the same place every winter."* Mundane stakes: the sovereignty of the world cannot fix a leaking roof.
- **Gate/role** — married or with heirs; n/a for the unmarried.
- **Cost** — 40–150 DA per cycle, itemised: tutor, physician, dowry fund, repairs.
- **Immediate** — funded items give small affinity/heir-stat gains.
- **Delayed** — **underfunded mundane things fester**: a missed physician raises a child's illness risk, an unpaid tutor leaves the heir under levelled at majority, a leaking roof raises `spouseState.grievance` (`spouseDynamics.ts:145`). This is the cheapest way to make the middle game feel *lived in*.
- **Where** — `familyLifeEngine.ts:86-183` (`stepFamilyLife` already steps goals and addiction) + a new budget block; `HouseholdHubPanel.tsx` renders live events.
- **Effort** — **S**

### E11. **Expiatio** — the scapegoat

- **Fiction** — *"It was the prefect. The throne was deceived. The prefect has been dealt with."*
- **Gate/role** — any; the more authoritarian the run, the cheaper it gets.
- **Cost** — one `AutonomousAgent` (preferably the one with the highest `loyalty` — and that is the point), `dominance −1`.
- **Immediate** — `oppositionPower −5`, `imperialSuspicion −4`, `publicMood` improves by one step.
- **Delayed** — every surviving agent loses `loyalty −6` (`UNVERIFIED` behavioural reading; the field exists at `types.ts:1118`); the next scapegoat is 25% harder to find because the competent ones keep their heads down. Recursively cheaper and recursively emptier — the ordinary ruler's signature sin.
- **Where** — `accusations` (`types.ts:1806`, `:325`) and `getOfficeDef` (`polityEngine.ts:726`); new `sacrificeMinister` in `ordinaryLifeEngine.ts`.
- **Effort** — **S**

### E12. **Quiet desertion** — the citizen leaves

- **Fiction** — *"No trial, no sentence. One morning the room is empty and the rent is unpaid."* The four ordinary exits: the frontier, the countryside, the legion, the sea.
- **Gate/role** — automatic; triggered by `publicMood` at the resentful tone for ≥ 2 cycles, plus any *cause* (levy, purge, famine).
- **Cost** — none to the player, which is why it is the strongest feedback: it happens *to* them.
- **Immediate** — one named citizen leaves; `publicMood` worsens by one step (the neighbours see the cart).
- **Delayed** — `cityPopulation −1` → E1 dole cheaper but tax base smaller; if the leaver was an `AutonomousAgent` the player loses their mission pipeline (`polityEngine.ts:1669-1816`) without a single notification. If five leave, the district is a *memory*: a chronicle entry that names them.
- **Where** — `ordinaryLifeEngine.ts` `stepMigration`; the `agentIncidents`/chronicle surface (`PolityView.tsx:3919`).
- **Effort** — **M**

---

### Fiction contract (one paragraph, mandatory)

These mechanics model **complicity, informers, scapegoats and the small corruptions of daily rule**
as *fiction*: the object of the satire is the machinery that makes ordinary people do these things,
not a technique that works in a real institution. No entry here describes a real transferable
method. Where an archetype's behaviour (Marcia's false denunciation, Numerius's rolled-back
ledger) resembles a real practice, the game should name it as **the regime's crime**, in the
chronicle's own Latin-flavoured voice, and never present it as an effective tactic. This follows
the framing already adopted in `docs/agents/psychologist.md` §"Fiction-vs-how-to boundary".

---

## Behaviour legibility

### The problem with the current surface

The player's only civic reading is `stateControl/100` in the War Table (`WarTableView.tsx:917`) —
a **bar that changes nothing** (§Verdict finding 3) — plus ambient `crowdFervor` inside the arena.
Both are numbers; neither is a *person*. The design brief (and the project's own psychology
thesis) says the median player should learn how the city feels **the way a ruler actually learns
it: from one person's face, one omission, one silence.**

### The mechanism — **One Neighbour, One Line**

A single named neighbour (Tiberia, archetype 12) speaks **one line per cycle**, in the household
panel (`HouseholdHubPanel.tsx:37`) or as one `civic_life` chronicle entry
(`PolityView.tsx:3919`). The line is generated from a **derived, never-persisted** `PublicMood`, and
it always cites **one concrete cause** from the last three cycles. No number is ever shown.

**Derivation** (`ordinaryLifeEngine.ts` `publicMood(campaign)`, pure function, no save field):

```
fear       = 0.5·stateControl + 0.3·imperialSuspicion + 0.2·grip
love       = 0.4·auctoritas + 0.3·(faithLevel/100) + 0.3·(crowdFervor/100)
resentment = 0.4·(1 − foodStockpile/cityNeed) + 0.3·taxRate + 0.3·(recentHarms/3)
tone       = argmax over {love, fear, resentment, indifference}
cause      = the most recent qualifying event from deeds / culturaeEntries / newsAutoBriefing
```

(`grip` / `auctoritas` are §B's derived scalars; `taxRate` is set by E2 and `cityNeed` by E1;
`recentHarms` counts hostile acts from `deeds` in the last 3 cycles. The whole function is pure —
no new save field, no schema change.)

Four tones, each with a **mechanical consequence** (so the reading is not decoration):

| Tone | Condition | The line | Consequence (invisible, per cycle) |
| :--- | :--- | :--- | :--- |
| **Loved** | love dominant | *"The corner has bread again, Dominus. My mother says you did that. She's probably right."* | +1 loyalty drift across the roster; `stateControl` decays 2; one fewer random incident |
| **Feared** | fear dominant | *"No one says your name in the street, Dominus. That is not the same as no one talking."* | Compliance is total: tax yield +5%, informers active, but **nothing true is ever reported** (all `agentIncidents` become flattering `conversation` draws — the *silence* of a cowed city) |
| **Resented** | resentment dominant | *"We heard about the executions. The well-head is where people talk now, so I go to the other well."* | +1 desertion chance (E12), 20% chance of a guild grievance (E9), a levy this cycle doubles its resentment |
| **Indifferent** | none dominant | *"Nothing, Dominus. Quiet week. The tax collector came, and then the week went on."* | tax leakage +5%, no emission of true mood — **the most dangerous tone: a city that does not care enough to hate you is a city that will not warn you** |

**The silence variant** (the strongest feedback, and the cheapest): after a purge or a familicide,
Tiberia does **not appear for two cycles**. An absent line in a panel the player has learned to
read is louder than any statistic, and it needs no new data — just a `houseSilenceUntilCycle`
counter derived from the last deed (the psychologist's recommendation, `psychologist.md`
§"Recommended interventions", reused).

**Why this and not a stat dump:** it satisfies the four requirements of the brief — the NPCs
*remember* (the cause is cited by name), *judge* (the tone is derived from what the player
actually did), give *feedback* (the line is chosen and the mechanical consequence fires), and they
do it **without exposing a single number**. The `stateControl` bar should be *demoted* behind this
line, not beside it, or the player will optimise the bar and ignore the person.

---

## Top 3 to ship first

1. **Give the 21 existing citizens an interior and a lever — `OrdinaryDisposition` + one coercive
   pass (`E5` sportula, `E8` delatio, `E11` expiatio, `E12` quiet desertion).**
   New fields on `AutonomousAgent` (`src/game/types.ts:1106-1147`): the six-axis vector, defaulted
   in the save sanitiser (`saveSystem.ts:377` pattern, `finiteNumber(value, 50)`); update rules in
   `stepOrdinaryLife`, composed into `src/game/strategyEngine.ts:3204`; render in the citizens
   roster (`PolityView.tsx:1712`). **This is the whole missing middle in one step** and it turns
   three currently-decorative fields (`loyalty`, `stateControl`, `Operative.loyalty`) into causes.
   Effort **M**, risk low, and it is the only change here that makes every other entry possible.

2. **Ship the neighbour — `publicMood` + `neighbourVerdict`, one line per cycle (§D).**
   Pure function, no save field, one render point (`HouseholdHubPanel.tsx:37`, or a `civic_life`
   entry at `PolityView.tsx:3919`). It is the cheapest possible source of median-game feeling:
   zero new systems, one sentence that cites the player's last act, and an invisible consequence
   that makes "feared" *mechanically* different from "loved". Effort **S**. Do this in the same
   PR as (1) or the citizen interior will be invisible.

3. **Turn the throne's ratchet into a homeostat — `auctoritas` / `grip` / `solvency` /
   `obligations` and a two-directional drift in `stepImperatorTemperament` (`src/game/imperatorTemperament.ts:42-61`).**
   Keep `imperatorWickedness` and every existing reader; add the four derived scalars as pure
   functions plus one `mood_target`, and clamp the step to ±3 in **both** directions. This is the
   change that lets an ordinary Imperator exist at all (median drift falls from +6.0 to a value
   that *responds to government*), it fixes the "conveyor to sadism" documented in §Verdict
   finding 5, and it is a handful of lines in one file. Effort **S**. It also gives §B's whole
   design something to attach to, and gives `stateControl` and `faithLevel` their first real
   consumers.

---

*Read-only audit. No source files were modified; the only file written is this one. Every claim
above is traceable to the cited `file:line`; the derivations in §B/§D are proposals, not existing
code, and are labelled accordingly.*

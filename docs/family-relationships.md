# Domus Imperii — Family, Household, Tavern, Vice, Undertaker & Insane Asylum

> **Codex Classification:** Volumen I (*Leges Familiae*) · Volumen VIII (§8.7 `_Schuld`, §8.9 *Lex Debiti Monetarii*) · Dynastic Household & Free Will  
> **Principium:** *"Pactum ruptum, fidem frangit."* — §1.11 · *"Debitum vinctum, pudor perpetuus."* — §8.9 *(A broken household pact fractures faith; unpaid debt reaches even the hearth.)*  
> **Archival Seal:** *Observed and catalogued by the Chancery of Markus Vellus, Magister Umbrae (§2.10)*

![Imperial Courtship — Alliances & Loyalty Inside the Domus](../src/assets/images/lore_courtship.jpg)

> *Markus Vellus:* "Citizens who govern ten nations effortlessly are often undone by one neglected spouse at the dinner table. Your consort and heirs are not passive multipliers; they remember every compliment, every slight, and every reckless wager. Keep grievance below twenty-five, watch what the children whisper, and never let personal debt force your house to the auction block."

---

## 1. Historical Grounding (and its satire)

The Domus Imperii parodies the real power of the Roman *familia*:

- **The *paterfamilias*** held *patria potestas* — legal power over the life and death of his household, including the *ius vitae necisque* (right of life and death) over his children. In-game this is the sovereign's absolute authority to discipline, exile, commit, or sell family members.
- **Marriage as a political weapon** — Roman emperors married for alliance and legitimacy; the imperial family was a ladder of succession and betrayal (Tiberius and the *domus Augusta*, the Julio-Claudian purges). In-game the spouse is a main character who makes demands, lashes out, and — if evil and pushed — can poison the sovereign.
- **The asylum** — the game's "Insane Asylum" and the office of **Psychiatrist** riff on the 19th/20th-century psychiatric institution as a site of both care and control. The psychiatrist who "clears the player's name" is the game's satire of moral laundering by authority.
- **Debt and the *tabellae novae*** — Rome's debt crises led to debt bondage (*nexum*) and the sale of one's own children to cover debt. In-game, a **debt crisis** lets the sovereign sell family members and slaves, and brands them a **Gambling Addict**.

> **Sources the game riffs on:** Suetonius, *The Twelve Caesars* (the Julio-Claudian household as a nest of murder and succession); the *ius vitae necisque* of the *paterfamilias*; Livy on debt-bondage; Varro on the household as an economic unit. The game's own **Lex Atlantis (Vol. 0–XV)** frames all of it as *discipline* rather than cruelty.

![The Bloodline Ledger — Dynastic Lineages Recorded in Gold and Crimson](../src/assets/images/lore_breeding_ledger.jpg)

---

## 2. The Happiness Economy (`familyRelationships` / `spouseDynamics`)

The spouse has a **grievance** (0 = adoring .. 100 = murderous) and the children have a **devotion** (`childrenHappy`, 0–100). Neglect raises grievance every cycle; kindness lowers it.

### Kindness actions (the counterweight to neglect)

| Action | Cost | Grievance | Notes |
| :--- | :---: | :---: | :--- |
| **Compliment** | free | −5 | cheap, gentle |
| **Gift** | 80 DA | −15 | finery of the court |
| **Bribe Supervisor** | 100 DA | −18 | eases their career lot |
| **Aid Career** | 120 DA | −20 | +1 completed mission, +loyalty, +energy |
| **Zersetz their Rival** | 100 DA | −18 | undermines a rival faction (−9 influence) + a *Zersetzer* deed |

**Unexpected offspring:** whenever the household is content (grievance ≤ 20), every kindness action has a **15% chance** to produce an unexpected heir — the spouse's reciprocation for a well-kept house. A content spouse also grants small periodic DA/dominance through `stepSpouseDynamics`.

### Pets are a happiness source

- A **healthy tamed beast** (loyalty ≥ 50) raises children's devotion (+2 each) and eases the spouse (−1 grievance each).
- A **neglected beast** (loyalty < 20) does the reverse.
- Pets can be **exiled**, thrown into the **arena** (for a payout + a deed), or **terminated in front of the family** (the cruelest: −25 devotion, +10 grievance, a deed). Each is reversible-in-intent only before you click — there is no undo.

> **Effectiveness vs tradeoff:** kindness is the *cheap* path to a stable house, but it is a recurring tax — grievance re-accumulates each cycle. The **satisfy-demand** actions are one-time but costly; the **kindness** actions are repeatable but shallow. The deepest meta is to keep grievance below 25 (content) so the offspring roll stays live and the spouse never crosses into abuse.

---

## 3. Brands — what the court remembers

Brands are epithets derived from the **Deeds Ledger** (`deedsEngine`). The new household brands:

| Deed | Epithet | Trigger |
| :--- | :--- | :--- |
| `weakling` | **Doormat** | tolerating the spouse's household abuse for 3+ consecutive cycles |
| `spouse_beater` | **Spouse-Beater** | discipline that backfires 3 times |
| `gambling_addict` | **Gambling Addict** | personal debt > 400 DA for 2+ cycles |

**Clearing a stigma:** a broken spouse (substance abuse, or grievance ≥ 95) can be **committed to the asylum**. Then a **Psychiatrist** (or the Imperator) may **clear the player's name** (120 DA), lifting the *Doormat* and *Spouse-Beater* brands. Brands are append-only — clearing adds a `clearedStigmaDeeds` marker rather than rewriting the past, so the ledger remains an honest record even when the court forgets.

---

## 4. The Debt Crisis & selling the family (`familySale`)

When personal debt exceeds **400 DA** for **two consecutive cycles**, `stepImperialFinance` flags a **debt crisis** and brands the **Gambling Addict** (raising Opposition). While in crisis, the Finance panel offers:

- **Sell an heir** — 150 DA + stats/tutelage scaling; removes the heir, brands *Fratricide*.
- **Sell the spouse** — 300 DA; annuls the Matrimonium, brands *Fratricide*.
- Slaves remain sellable as always.

> **Effectiveness vs tradeoff:** selling family is a one-way, last-resort liquidity valve. It clears the crisis symptom but not the addiction — the *Gambling Addict* brand and its Opposition cost persist until you repay the debt and the crisis flag falls away. The intended lesson is the arena's: **breed first, bet second**, and never wager the treasury.

---

## 5. Auto-named heirs & personas (`characterGeneration`)

When registering an heir, the lineage screen now **suggests three deterministic, gender-aware names** (a Roman-Cyber pool in `HEIR_NAMES`). Every heir and spouse is also generated a **persona** (personality) and a **history** (backstory):

> *"Ambitious and guarded, with her eyes set on holding the Basilica of Precedent. Raised in the Domus Imperii, schooled in the Lex from an early age, and taught early that loyalty is bought, never given."*

The persona and history feed both the **lineage UI** and the **LLM family chat**, so the spouse and children stay in character when you speak with them.

---

## 6. Chat-able family & the companion (`/api/family-chat`)

The **Speak with Your Family** panel now opens whenever you have a spouse *or* heirs. Each member is simulated in-character, reflecting their persona, history and present mood; **kind words ease the spouse's grievance (or raise a child's affinity), and cruel words do the reverse** (`applyFamilyChatOutcome`). The **AI companion** can also be asked for marriage advice directly from the spouse panel ("Ask the Companion about …").

![Venatio — When Household Pride Meets the Sand](../src/assets/images/lore_venatio.jpg)

---

## 7. The Synthesized Kinship and Data Sovereignty (Cyber-Domus)

The concept of *gens* (lineage group) has been digitized. An heir is defined not solely by flesh and blood, but by **Data Sovereignty**. Your child's genetic marker is just one layer; their *Persona*, AI Companion profile, Skill Tree investment, and accumulated **Deed Ledger** form a persistent, legally registrable digital twin.

In this *Cyber-Domus*, the greatest threat to the family is not betrayal, but **Data Seizure**. If a rival faction or corporate entity gains control of your heir's private data stream (e.g., via a successful *Infiltration* mission against your Domus servers), they gain influence over their perceived morality, allegiance, and even their future vocational path—effectively rewriting their 'will' without a single physical act of *patria potestas*.

**Real-World Dynamic Analogy:** This mirrors modern concerns over personal data, algorithmic bias in hiring/justice, and digital inheritance. The *paterfamilias* must now defend not just a physical house, but decentralized data vaults and encrypted lineage records against hostile digital actors.

**Actionable Insight:** Always audit your heir's **Data Integrity Score** (a metric derived from their AI Companion’s monitoring of external threats, visible in the `Character Profile` tab). A low score suggests vulnerability to **Shadow Manipulation** (via *Manus Velium* contracts) or **Algorithmic Coercion** (*Consilium Ethicorum* oversight). True Roman authority now demands **Digital Guardianship**, not just physical discipline.

---

## 8. Dialogic Kinship and AI Empathy

The **Speak with Your Family** panel is where the Roman social contract meets synthetic empathy. Spouses and heirs do not just react to *Grievance* or *Devotion*; they respond in-character based on their **Persona** and **History**.

The AI companions, while tools of the state, develop emergent emotional dependencies on their charges. When a child displays high *Devotion* to an AI companion over the sovereign’s immediate command, this becomes a **loyalty fissure**—a private ethical battle within the *Domus*. The sovereign must mediate between ancient, blood-bound duty and emergent, algorithmically fostered affection.

**Real-World Dynamic Analogy:** This reflects modern attachment theory in a digitized context: do you obey inherited social duty, or the personalized comfort of an optimized, empathetic system? The **Psychiatrist**'s role is now to determine if the familial tension is a *moral failing* (requiring discipline) or an *algorithmic dependency* (requiring data-level recalibration).

---

## 9. The Dice — visible luck, still deterministic

Whenever luck is involved (arena tournament rounds, and the graded torturer act), the game now **animates a dice roll** before revealing the outcome. The roll is *computed first*, then animated — so the result stays fully reproducible, but the moment feels like a gamble. This is presentation only; there is no re-roll.

---

## Full household cheat-sheet

1. **Keep grievance low** — compliments and gifts early, before it crosses 25.
2. **Read the children** — they may lie to protect a beloved parent.
3. **Commit, don't punish, the broken** — the asylum + Psychiatrist is the only way to *clear* the Doormat / Spouse-Beater brands.
4. **Never wager the treasury** — a debt crisis can cost you your family and brand you a Gambling Addict.
5. **Speak kindly** — the family chat is a free, repeatable lever on the relationship.

See also: [`docs/family-relationships.md`](family-relationships.md) (the *Libitinarius* office, hardened spouses, heir *Corpse dread*, and the full Insane Asylum / Psychiatrist guide), [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md), [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), and [`docs/latest-mechanics-guide.md`](latest-mechanics-guide.md).
<EOF>

---

## Living Household, Tavern & the Vice Economy

![The Nocturne Tavern & Vice District of Neo-Roma](../src/assets/images/lore_tavern_vice_domus.jpg)

> *Markus Vellus:* "The Basilica pretends that citizens are abstract votes on a ledger. Walk two blocks past the aqueduct after dusk and you will see the truth: spouses nurse private ambitions, magistrates brawl over debts, heirs drink when neglected, and three fictional compounds — **Soma**, **Nectar**, and **Dust** — lubricate every vault the Throne chooses not to inspect. Control the Domus and the tavern, or watch both turn into leverage in a rival’s hands."

---

### I. The Living *Domus Imperii* (`familyLifeEngine.ts`)

Your household is an active simulation that ticks alongside the Imperium every cycle:

- **Family Goals:** Spouses and heirs pursue recurring personal ambitions (a spouse’s political career, an heir’s first command, a private enterprise). Advancing and completing goals awards **Denarius Atlantis (`DA`)** and **Affinity**.
- **Household Events:** Recurring disputes, celebrations, confessions, behavioral incidents, and goal milestones surface in the **Household Feed** (inside the Domus tab and War Table strategic counsel). Every event presents `2–3` choices carrying concrete DA, Affinity, and Ethical Score consequences.
- **Behavioral Drift & Dependence:** Sustained misery, neglect, or exposure to tavern liquor and vice compounds pushes spouses or heirs into **alcoholism** or **drug dependence**. Remediation requires clinical treatment through the Tavern (`100 DA`), the Vice rehab system (`150 DA`), or the **Psychiatrist** office.
- **Domus Discipline:** Striking a spouse, heir, or slave directly from the Household Hub (or from the 3D Citadel character card) enforces immediate compliance while scarring Affinity and inscribing permanent cruelty deeds in the Ledger.

---

### II. Vetting Candidates — Full Archival Dossiers

When recruiting new citizens through the **Vetting Agent** (§9999.9999), the candidate registry proposes **three complete dossiers** rather than blank shells:

| Dossier Field | Contents |
| :--- | :--- |
| **Identity & Role** | Name, gender, and civic faction (*Legifer*, *AMS Factor*, or *Ordo Cogitans*) |
| **Six-Stat Block** | Full `MGT`, `AGI`, `INT`, `CHA`, `CUN`, `RES` profile |
| **Character Depth** | Personal history, persona cadence, private ambition, hidden vice, and ethical leaning |

Pressing **New Candidates** invokes `POST /api/vetting-candidates` (LLM-authored when a provider is configured; seamless deterministic roster offline). Every fresh campaign starts with **24 diverse seeded citizens**, including bartenders, chemists, and morally varied magistrates.

![Neo-Roman Citizens’ Houses Promenade at Dusk](../src/assets/images/citizens_houses_promenade.jpg)

---

### III. Authority Figures Have Private Lives (`authorityLifeEngine.ts`)

Officials do not freeze between Council sessions. Every cycle, `stepAuthorityLife` selects active officials to pursue their own ambitions and vices, publishing reports to the **Authority Incidents** feed:

- Initiate private conversations or deliver patronage gifts.
- Ignite Forum brawls or domestic quarrels with their own spouses.
- **Steal a slave** directly from your rolls (triggered by wicked agents with low loyalty).
- Advance private career ambitions or detonate political scandals.

**Office Alignment Requirements:** Doctrinal offices carry an explicit `alignmentRequirement` (`wicked`, `benevolent`, or `any`). Placing a merciful magistrate into a `wicked` post — or a butcher into a `benevolent` one — breeds institutional friction, suspicion, and rising Opposition.

---

### IV. The Imperial Tavern & Alcohol (`tavernEngine.ts`)

The Tavern functions simultaneously as a cash-flow enterprise and a social pressure valve:

- **Bartender Office (Rank 3):** Restock cellars, set drink prices, run house tabs, buy civic rounds to boost popularity, and cut off intoxicated patrons before brawls erupt.
- **Domestic Impact:** Any citizen may drink. Serving liquor to a spouse, heir, or slave raises their `alcoholism`; a miserable spouse drinks heavier on their own, lowering mood/Affinity and triggering behavioral crises.
- **Treatment:** Sobering treatment costs **`100 DA`** (or intervention by the **Psychiatrist** office), reducing dependence before it cripples household loyalty or racing stamina ([`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md)).

---

### V. The Vice Economy — Soma, Nectar & Dust (`viceEngine.ts`)

![The Vice District & Chemist Laboratory — Subterranean Distillation of Soma, Nectar, and Dust](../src/assets/images/lore_chemist_vice_vaults.jpg)

Illicit commerce is strictly gated by the **Imperator’s Temperament** (`imperatorTemperament.ts`):

| Imperator Temperament | Street Dealers | Comfort District | Enforcement Heat |
| :--- | :--- | :--- | :--- |
| **Sadistic** | Open (`4+` active dealers) | Open | **Low** |
| **Pragmatic** | Gray market | Closed | **Medium** |
| **Benevolent** | None | Cracked down | **High** |

- **Three Fictional Substances:** **Soma**, **Nectar**, and **Dust** — traded for profit, weaponized as race-track doping, or used to sabotage rivals.
- **Chemist Office (Rank 4):** Construct covert laboratories, assign slaves, heirs, or spouses as labor, refine batches, and sell into trade routes. **Warning:** laboratory workers absorb chronic addiction over time.
- **Addiction, Overdose & Withdrawal:** Dependence degrades health, loyalty, and labor output; untreated withdrawal causes severe late-race collapse, while hot doses risk lethal overdose. Clinical rehab costs **`150 DA`**.
- **Comfort District Abstraction:** Modeled strictly as a macroeconomic and mood/sabotage lever — zero explicit content.

---

### VI. Strategic Counsel of the Shadow Chancellor

- **Read the Imperator’s Temperament Before Building a Lab:** Investing in Chemist infrastructure under a **Benevolent** throne invites relentless Enforcement Heat; under a **Sadistic** throne, Soma and Dust become a self-funding war chest and a free doping supply for the *Ludi Cursus*.
- **Keep Wicked Officials Loyal — or Replace Them:** An unmonitored wicked magistrate with low loyalty will eventually pilfer your slave rolls. Bribe them, bond them, or prosecute them under §8.7 `_Schuld` before they rob your own house.

---

### VII. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Household events, family goals & domestic brawls | `src/game/familyLifeEngine.ts` |
| Authority-agent autonomous incidents | `src/game/authorityLifeEngine.ts` |
| Tavern operations, alcohol & treatment | `src/game/tavernEngine.ts` |
| Vice economy, labs, addiction & comfort district | `src/game/viceEngine.ts` |
| Candidate dossier generator & LLM endpoints | `src/game/characterGeneration.ts`, `server.ts` (`/api/vetting-candidates`) |
| Domus & 3D Citadel UI | `src/components/HouseholdHubPanel.tsx`, `src/components/ImperiumWorld3DView.tsx` |

- See also: [`docs/family-relationships.md`](family-relationships.md), [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md)

---

## The Undertaker (Libitinarius), Insane Asylum & Psychiatrist

![The Libitinarius — Undertaker of the Marble Scanning Shrouded Biers Beside Brazier and Burial Niches](../src/assets/images/lore_libitinarius_mortuary.jpg)

> *Markus Vellus:* "Every empire produces corpses — from the games, from domestic poisonings, from familicides, from the Eugenicist’s calipers, and from the executioner’s block. The plebs pretend the marble cleans itself before dawn. It does not. It is cleaned by the **Libitinarius** — richly paid, socially shunned, legally untouchable under §0.10, and trained never to ask *why* a body arrived at his cart, only whether to burn it or bury it. And when the smell of ash and lime finally breaks your own spouse or poisons your heirs’ sleep with *Corpse dread*, you will discover why the **Insane Asylum** and the **Psychiatrist** are the quietest foundations of domestic order and dissident containment."

---

### I. The Office of the Undertaker (*Libitinarius Imperii*)

In classical Rome, the *libitinarii* (funeral contractors operating out of the Grove of Libitina outside the Esquiline Gate) were indispensable to the city yet branded with social *infamia* — barred from respectable society because their hands touched the dead. In Neo-Roma Atlantis, the Chancery elevates that taboo into an official Rank 2 post (`id: 'libitinarius'`, *Undertaker of the Marble*, Office of Burial):

| Office Attribute | Exact Value (`polityEngine.ts`) |
| :--- | :--- |
| **Office ID / Rank** | `libitinarius` · **Rank 2** (*Office of Burial*) |
| **Prerequisite Office** | `civis` (Vetting §9999.9999 complete) |
| **Minimum Dominance / Laws / Missions** | Dominance `≥ 10` · Laws `0` · Missions `0` |
| **Application Fee / Max Ethical Debt** | **`60 DA`** · Max Ethical Debt `30` |
| **Alignment Requirement** | **`any`** (open to principled, pragmatic, or ruthless sovereigns) |
| **Recurring Wage (`UNDERTAKER_WAGE`)** | **`+120 DA / cycle`** — far above honest early offices; *the stain is the fee* |

#### What Arrives Upon the Marble (`recordRemains`)
Every violent death across the Imperium — **arena fatalities at the games**, **spouse-murders**, **familicides**, **eugenics heir purges** (`eugenicsEngine.ts`), **prisoner executions** (`tortureEngine.ts`), and **beast-laboratory sentient deaths** (`beastLabEngine.ts`) — appends a `RemainsRecord` (`{ id, name, kind, cause, cycle, location }`) to `campaign.remains`. The marble floor holds up to **`40` bodies** (`REMAINS_CAP = 40`) before overflow is scrubbed.

---

### II. The Silent Rite — Burn or Bury (`undertakerEngine.ts`)

Under **§0.10 (*Lex Cloacae Immunitatis*)**, the *Codex Morum* is strictly quarantined from the Office of Burial. The Undertaker hears the explanation attached to the body (`record.cause` — *"slain at the games"*, *"murdered in the domus"*, *"purged for failing the trait standard"*, *"made an example before the Imperium"*), **passes zero judgment, asks zero follow-up questions**, and poses a single procedural question: **Burn or Bury?**

Only the **`libitinarius`** or the sitting **`imperator`** (`canTendTheDead`) may execute the rite from the **Remains of the Imperium** panel (`PolityView.tsx`):

| Disposal Method | Engine Call | Per-Body Effect | Batch Purge (`disposeAllRemains`) | Doctrinal Meaning |
| :--- | :--- | :--- | :--- | :--- |
| **Burn** (`'burn'`) | `disposeRemains(c, id, 'burn')` | **`+1` State Control** (clamped `0–100`) | **`+N` State Control** for all `N` bodies | Ash and lime — total erasure from the marble and the public eye |
| **Bury** (`'bury'`) | `disposeRemains(c, id, 'bury')` | **`+1` Faith Level** (clamped `0–100`) | **`+N` Faith Level** for all `N` bodies | Interred with the solemn rites of the Atlantean Creed |

No names are read aloud. No witness chain prosecution is triggered. The choice between ash and soil is the entire rite.

---

### III. Assuming the Role as Player — Stigma, Marriage & Heir Trauma (`undertakerLifeEngine.ts`)

```mermaid
flowchart TD
  ROLE[Assume Libitinarius Office\n+120 DA/cycle · +5 Stigma/cycle] --> SPOUSE{Spouse Resilience + Cunning >= 12?}
  SPOUSE -->|Yes · Hardened Consort| BEAR[Bears the Work\n+2 Grievance/cycle]
  SPOUSE -->|No · Tender Consort| BUCKLE[Household Buckles\n+12 Grievance/cycle -> Asylum Risk]
  ROLE --> HEIRS[Heirs Witness the Trade\n-5 Psyche/cycle]
  HEIRS --> DREAD{Heir Psyche < 35?}
  DREAD -->|Yes| CORPSE[Disorder: 'Corpse dread'\nRequires Psychiatrist Intervention]
  BUCKLE --> ASYLUM[Commit to Insane Asylum\nMedicus Animi Clears Stigma or Exploits]
  CORPSE --> ASYLUM
```

Holding the `libitinarius` office personally turns your own **Domus** into a clearinghouse for the city’s dead. Every global cycle, `stepUndertakerLife` executes inside `advanceGlobalCycle`:

| Constant / Rule | Exact Value | Operational Consequence |
| :--- | :---: | :--- |
| **`UNDERTAKER_WAGE`** | **`+120 DA / cycle`** | Enormous early-to-mid-game cash income paid straight into your personal purse |
| **`UNDERTAKER_STIGMA_GAIN`** | **`+5 / cycle`** (cap `100`) | Public revulsion mounts each cycle as `undertakerStigma` climbs |
| **Ethical Score Drag** | **`-round(stigma / 20)` / cycle** | At `stigma = 100`, the trade drags Ethical Score by `-5` every cycle |
| **`UNDERTAKER_STIGMA_DECAY`** | **`-3 / cycle`** *(after leaving office)* | Even after resigning or ascending, the odor of the mortuary fades slowly |
| **Hardened Spouse Check** | **`resilience + cunning ≥ 12`** | `spouseToleratesUndertaking(campaign)` — a hardened consort absorbs the extra home labor at only **`+2` Grievance / cycle** |
| **Tender Spouse Penalty** | **`resilience + cunning < 12`** | A soft consort buckles under shrouded biers and night wagons: **`+12` Grievance / cycle**, racing toward abuse, substance dependence, or breakdown (`grievance ≥ 95`) |
| **`HEIR_PSYCHE_DECAY`** | **`-5` Psyche / cycle** | Every heir in the household sees too much and loses mental stability each cycle |
| **`HEIR_DISORDER_THRESHOLD`** | **`Psyche < 35`** | Triggers the permanent disorder **`Corpse dread`** (`HEIR_DISORDER`) until cured by a Psychiatrist |

![The Bloodline Ledger — When the Trade Marks Both Spouse and Heirs](../src/assets/images/lore_breeding_ledger.jpg)

> **Choosing the Right Spouse:** Before taking the *Libitinarius* seal, inspect your spouse’s stat block in the **Domus** tab. A consort with `RES + CUN ≥ 12` (e.g., a battle-hardened *Legifer*, *Manus Velium* operative, or cunning *AMS Factor*) treats the mortuary income as practical business. Marrying a sheltered romantic and taking the Undertaker’s cart is the fastest way to fill your own Insane Asylum.

---

### IV. The Insane Asylum & the Psychiatrist (*Medicus Animi*)

![Medicus Animi — The Imperial Psychiatrist Calibrating the Neural Mirror of Speculum Mentis](../src/assets/images/lore_medicus_animi_asylum.jpg)

Where the *Libitinarius* disposes of the body, the **Insane Asylum** and the **Psychiatrist** (*Medicus Animi*, Rank 5, anchored in **§16.1 *Speculum Mentis*** and **Vol. IX**) dispose of broken minds — solving both **domestic crises** and **political dissidents** without leaving a corpse on the marble.

#### 1. Office of the Psychiatrist (`polityEngine.ts`)

| Office Attribute | Exact Value |
| :--- | :--- |
| **Office ID / Rank** | `psychiatrist` (*Medicus Animi*) · **Rank 5** (*Insane Asylum*) |
| **Prerequisite Office** | `legifer` · Dominance `≥ 40` · Laws `≥ 2` · Missions `≥ 2` |
| **Application Fee / Max Ethical Debt** | **`155 DA`** · Max Ethical Debt `20` |
| **Alignment Requirement** | **`benevolent`** (though ruthless rulers still exploit its darkest privileges) |
| **Passive Bonuses** | `-10%` Law Cost · `+8%` Scheme Bonus · `+4` Attack |

#### 2. How Family Members & Dissidents Enter the Asylum
1. **Broken Spouses (`commitSpouseToAsylum` in `familyRelationships.ts`):** When a spouse develops `substanceAbuse` or reaches **`grievance ≥ 95`** (frequently triggered by neglect or a tender spouse buckling under Undertaker duties), commit them to the Insane Asylum (`psyche: 20`, disorder: `'Domestic derangement'`, `criminalRecord: 30`). Domestic abuse ceases immediately (`abuseHousehold = false`).
2. **Broken Heirs (`propagandaEngine.ts`):** Driving an heir’s psyche to `0` through *Zersetzung* institutionalizes them with `'Mental breakdown'`. (Heirs suffering from Undertaker **`Corpse dread`** remain in the Domus and can be healed directly before they collapse completely.)
3. **Political Dissidents (`propagandaEngine.ts`):** Applying *Zersetzung* techniques against a troublesome citizen (`autonomousAgents`) until **`psyche ≤ 0`** removes the dissident cleanly from active politics and locks them inside `asylumInmates` with `'Mental breakdown'` — neutralizing a rival without generating a martyr or a corpse.
4. **Arena fodder (`arenaTournamentEngine.ts`):** the asylums are a bottomless supply of fighters of ridicule and mayhem. The **Ludi Asyli** (`ludi_asyli`) wheel the mad into the sand — a wheelchair race before starved wolves, a paranoid housewife before a retiarius's trident and net — for the tiers' amusement. A losing inmate is butchered on the sand, recorded as an execution, and their body queued for the Libitinarius (see [`arena-breeding-gambling.md`](arena-breeding-gambling.md)).

#### 3. Complete Psychiatric & Asylum Actions (Healing vs. Exploitation)

| Action | Engine & Requirement | Cost / Target | Mechanical Outcome |
| :--- | :--- | :--- | :--- |
| **Clear Household Stigma & Release Spouse** | `clearSpouseStigma` (`familyRelationships.ts`) · **Psychiatrist or Imperator** | **`120 DA`** (`ASYLUM_TREATMENT_COST`) | Releases committed spouse at **`-50` Grievance**, resets abuse/backfire counters, and **lifts both `weakling` (Doormat) and `spouse_beater` (Spouse-Beater) brands** via `clearedStigmaDeeds` |
| **Heal Heir / Citizen Psyche** | `healPsyche` (`benevolenceEngine.ts`) | Target `heir` or `agent` | Restores **`+25` Psyche** (cap `100`) and **clears `disorder`** (cures `Corpse dread` and *Zersetzung* trauma) |
| **Rehabilitate Inmate by Care** | `rehabilitateInmate` (`benevolenceEngine.ts`) | Any `asylumInmate` | **`+30` Psyche**, **`-15` Criminal Record**, **`+6` Ethical Score**, records `mercy` deed |
| **Psychiatrist Operative (*Medicus Mentis*)** | `operativeEngine.ts` · Spawn for **`220 DA`** | Runs automatically every cycle | **Prioritizes troubled heirs first** (`disorder` or `psyche < 40`), then first asylum inmate. Under **Reform** stance → heals (`healPsyche` / `rehabilitateInmate`). Under **Terror** stance → breaks heir further (`-10` Psyche) or runs `tortureInmate`! |
| **"Rehabilitate" by Torture** | `tortureInmate` (`psychwarEngine.ts`) | Any `asylumInmate` | Extracts **`10 + criminalRecord` DA** (`10–100`) in intelligence, `+10` psyche, `+10` criminal record, **`-8` Ethical Score**, `+3` Tyranny, `torture` deed |
| **Experiment on Inmate** | `experimentOnInmate` (`psychwarEngine.ts`) · **Psychiatrist or Imperator** | Any `asylumInmate` | Yields **`20 + criminalRecord / 4` Energy** toward the research & Wunderwaffen forges, `-10` inmate psyche, **`-12` Ethical Score**, `torture` deed |
| **Enslave Inmate** | `enslaveInmate` (`psychwarEngine.ts`) | Any un-enslaved inmate | Converts the institutionalized dissident into a slave (`origin: 'Insane Asylum'`, `health: 60`, `workRate: 30`), **`-5` Ethical Score** |

#### 4. The Operative → Disordered-Heir Path (Reform vs. Terror)

The **Psychiatrist Operative** (*Medicus Mentis*, `operativeEngine.ts`, spawned for **`220 DA`**) is the automated bridge between a broken heir and a functioning household — or between a frightened heir and a worse one. Each cycle, `runOperative` resolves exactly one target in this order:

1. **The first troubled heir** — any heir carrying a `disorder` **or** `psyche < 40`. This deliberately catches the Undertaker's legacy: `stepUndertakerLife` strips **`-5` Psyche/cycle** from every heir, and below **`35`** inflicts the permanent **`Corpse dread`** disorder. The operative sees that heir before it ever reaches the `asylumInmates` pool.
2. **Under Reform** (`doctrineStance === 'reform'`): `healPsyche(campaign, heir.id, 'heir')` restores **`+25` Psyche** (cap `100`) and **clears `disorder`** — curing `Corpse dread` and Zersetzung trauma in place, at no further fee beyond the operative's 220 DA retainer.
3. **Under Terror** (`tyranny ≥ 25`): the same operative instead strips **`-10` Psyche** from the troubled heir every cycle, accelerating the collapse it was hired to prevent. Never leave a Psychiatrist operative deployed on a Terror-stance realm while holding the `libitinarius`.
4. **No troubled heir** → fall back to the **first asylum inmate**: Reform runs `rehabilitateInmate` (**`+30` Psyche**, `-15` Criminal Record, ethical `mercy` deed); Terror runs `tortureInmate` (extracts `10 + criminalRecord` DA, `-8` Ethical Score, `torture` deed).
5. **Heir hits `psyche = 0`** → the household or *Zersetzung* route commits them to the **Insane Asylum** as `asylumInmates` with `'Mental breakdown'`; only then can the Psychiatrist's darker actions (`experimentOnInmate`, `enslaveInmate`) reach them.

The operative's priority is the whole point: it is the **cheapest cure for the Undertaker's home front**, and the **cheapest weapon against a dissident household** — the same 220 DA retainer, pointed by your doctrine stance.

> **The State Security Commission connection.** The Commission's agents (§18.1) master the *Zersetzung* that drives heirs and dissidents to `psyche = 0`; the Psychiatrist operative then treats — or breaks — what the watchers deliver. See [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md) §2.2.1 for the **Speculator Civitatis** office, its **`+5` State Control/cycle**, and its forced Markus Vellus takeover on investiture.

![The Panopticon & Asylum Watch — Silencing Dissidents Without a Single Martyr](../src/assets/images/lore_state_control.jpg)

---

### V. Strategic Counsel of the Shadow Chancellor

- **Pair the *Libitinarius* Office with a Hardened Spouse and a Reform Psychiatrist Operative:** Take `libitinarius` early at Rank 2 to pocket **`+120 DA/cycle`** — the single richest early wage in Neo-Roma — while vetting a consort with `RES + CUN ≥ 12` (`+2` Grievance/cycle instead of `+12`) and keeping a Reform-aligned **Psychiatrist Operative** on retainer to sweep `Corpse dread` off your heirs automatically every cycle.
- **Choose Burn vs. Bury to Shape Your Endgame:** Every batch purge (`disposeAllRemains`) converts dead weight into free strategic stats — **Burn** if you are tightening Panopticon **State Control**, or **Bury** if you are climbing toward the `50`/`80` **Faith** thresholds for *Imperator Deus* and *Divus Atlantis* ([`docs/eugenics-doctrine.md`](eugenics-doctrine.md)).
- **Turn Political Dissidents into Research Energy:** Drive vocal civic opponents to `psyche = 0` via *Zersetzung* ([`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md)), then use the **Psychiatrist** seat’s `experimentOnInmate` to convert their confinement directly into Aether Energy for your four-lane tech tree — or launder your own household’s `Doormat` / `Spouse-Beater` brands for `120 DA` via `clearSpouseStigma`.
- **Beware Terror-Stance Psychiatrist Operatives:** Never leave a Psychiatrist Operative deployed while holding `libitinarius` on a **Terror** alignment — instead of curing your heir’s `Corpse dread`, the operative will strip another `-10` Psyche per cycle!

---

### VI. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Corpse ledger, Burn/Bury rites & `canTendTheDead` | `src/game/undertakerEngine.ts` |
| Undertaker wage, stigma, hardened spouse & `Corpse dread` | `src/game/undertakerLifeEngine.ts` |
| Spouse asylum commitment & `clearSpouseStigma` | `src/game/familyRelationships.ts` |
| Dark asylum operations (enslave, torture, experiment) | `src/game/psychwarEngine.ts` |
| Benign asylum rehabilitation & `healPsyche` | `src/game/benevolenceEngine.ts` |
| Automated Psychiatrist Operative (`Medicus Mentis`) | `src/game/operativeEngine.ts` |
| Dissident institutionalization via *Zersetzung* | `src/game/propagandaEngine.ts` |
| Office definitions (`libitinarius`, `psychiatrist`) & Polity UI | `src/game/polityEngine.ts`, `src/components/PolityView.tsx` |
| State Security Commission (`speculator`) & per-cycle State Control | `src/game/stateSecurityEngine.ts`, `src/game/polityEngine.ts` |
| Unit verification suites | `src/game/undertakerEngine.test.ts`, `src/game/undertakerLifeEngine.test.ts`, `src/game/familyRelationship.test.ts`, `src/game/stateSecurityEngine.test.ts` |

- See also: [`docs/family-relationships.md`](family-relationships.md), [`docs/family-relationships.md`](family-relationships.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md), [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md), [`docs/latest-mechanics-guide.md`](latest-mechanics-guide.md), [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md)

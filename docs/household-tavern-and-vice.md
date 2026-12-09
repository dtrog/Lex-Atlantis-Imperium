# The Living Household, Tavern & Vice Economy

> **Codex Classification:** Volumen I (*Leges Familiae*) · Volumen IV (*Civitas*) · Domestic Order, Authority Ambitions & Shadow Commerce  
> **Principium:** *"Subiectio ex actu, non ex verbo."* — §0.12 *Lex Obscura Subiectio* *(Subjection is read from behavior, never from polite speeches.)*  
> **Archival Seal:** *Observed and logged by the Chancery of Markus Vellus, Magister Umbrae (§2.10)*

![The Nocturne Tavern & Vice District of Neo-Roma](../src/assets/images/lore_tavern_vice_domus.jpg)

> *Markus Vellus:* "The Basilica pretends that citizens are abstract votes on a ledger. Walk two blocks past the aqueduct after dusk and you will see the truth: spouses nurse private ambitions, magistrates brawl over debts, heirs drink when neglected, and three fictional compounds — **Soma**, **Nectar**, and **Dust** — lubricate every vault the Throne chooses not to inspect. Control the Domus and the tavern, or watch both turn into leverage in a rival’s hands."

---

## I. The Living *Domus Imperii* (`familyLifeEngine.ts`)

Your household is an active simulation that ticks alongside the Imperium every cycle:

- **Family Goals:** Spouses and heirs pursue recurring personal ambitions (a spouse’s political career, an heir’s first command, a private enterprise). Advancing and completing goals awards **Denarius Atlantis (`DA`)** and **Affinity**.
- **Household Events:** Recurring disputes, celebrations, confessions, behavioral incidents, and goal milestones surface in the **Household Feed** (inside the Domus tab and War Table strategic counsel). Every event presents `2–3` choices carrying concrete DA, Affinity, and Ethical Score consequences.
- **Behavioral Drift & Dependence:** Sustained misery, neglect, or exposure to tavern liquor and vice compounds pushes spouses or heirs into **alcoholism** or **drug dependence**. Remediation requires clinical treatment through the Tavern (`100 DA`), the Vice rehab system (`150 DA`), or the **Psychiatrist** office.
- **Domus Discipline:** Striking a spouse, heir, or slave directly from the Household Hub (or from the 3D Citadel character card) enforces immediate compliance while scarring Affinity and inscribing permanent cruelty deeds in the Ledger.

---

## II. Vetting Candidates — Full Archival Dossiers

When recruiting new citizens through the **Vetting Agent** (§9999.9999), the candidate registry proposes **three complete dossiers** rather than blank shells:

| Dossier Field | Contents |
| :--- | :--- |
| **Identity & Role** | Name, gender, and civic faction (*Legifer*, *AMS Factor*, or *Ordo Cogitans*) |
| **Six-Stat Block** | Full `MGT`, `AGI`, `INT`, `CHA`, `CUN`, `RES` profile |
| **Character Depth** | Personal history, persona cadence, private ambition, hidden vice, and ethical leaning |

Pressing **New Candidates** invokes `POST /api/vetting-candidates` (LLM-authored when a provider is configured; seamless deterministic roster offline). Every fresh campaign starts with **24 diverse seeded citizens**, including bartenders, chemists, and morally varied magistrates.

![Neo-Roman Citizens’ Houses Promenade at Dusk](../src/assets/images/citizens_houses_promenade.jpg)

---

## III. Authority Figures Have Private Lives (`authorityLifeEngine.ts`)

Officials do not freeze between Council sessions. Every cycle, `stepAuthorityLife` selects active officials to pursue their own ambitions and vices, publishing reports to the **Authority Incidents** feed:

- Initiate private conversations or deliver patronage gifts.
- Ignite Forum brawls or domestic quarrels with their own spouses.
- **Steal a slave** directly from your rolls (triggered by wicked agents with low loyalty).
- Advance private career ambitions or detonate political scandals.

**Office Alignment Requirements:** Doctrinal offices carry an explicit `alignmentRequirement` (`wicked`, `benevolent`, or `any`). Placing a merciful magistrate into a `wicked` post — or a butcher into a `benevolent` one — breeds institutional friction, suspicion, and rising Opposition.

---

## IV. The Imperial Tavern & Alcohol (`tavernEngine.ts`)

The Tavern functions simultaneously as a cash-flow enterprise and a social pressure valve:

- **Bartender Office (Rank 3):** Restock cellars, set drink prices, run house tabs, buy civic rounds to boost popularity, and cut off intoxicated patrons before brawls erupt.
- **Domestic Impact:** Any citizen may drink. Serving liquor to a spouse, heir, or slave raises their `alcoholism`; a miserable spouse drinks heavier on their own, lowering mood/Affinity and triggering behavioral crises.
- **Treatment:** Sobering treatment costs **`100 DA`** (or intervention by the **Psychiatrist** office), reducing dependence before it cripples household loyalty or racing stamina ([`docs/tournament-circuit-and-racing.md`](tournament-circuit-and-racing.md)).

---

## V. The Vice Economy — Soma, Nectar & Dust (`viceEngine.ts`)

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

## VI. Strategic Counsel of the Shadow Chancellor

- **Read the Imperator’s Temperament Before Building a Lab:** Investing in Chemist infrastructure under a **Benevolent** throne invites relentless Enforcement Heat; under a **Sadistic** throne, Soma and Dust become a self-funding war chest and a free doping supply for the *Ludi Cursus*.
- **Keep Wicked Officials Loyal — or Replace Them:** An unmonitored wicked magistrate with low loyalty will eventually pilfer your slave rolls. Bribe them, bond them, or prosecute them under §8.7 `_Schuld` before they rob your own house.

---

## VII. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Household events, family goals & domestic brawls | `src/game/familyLifeEngine.ts` |
| Authority-agent autonomous incidents | `src/game/authorityLifeEngine.ts` |
| Tavern operations, alcohol & treatment | `src/game/tavernEngine.ts` |
| Vice economy, labs, addiction & comfort district | `src/game/viceEngine.ts` |
| Candidate dossier generator & LLM endpoints | `src/game/characterGeneration.ts`, `server.ts` (`/api/vetting-candidates`) |
| Domus & 3D Citadel UI | `src/components/HouseholdHubPanel.tsx`, `src/components/ImperiumWorld3DView.tsx` |

- See also: [`docs/family-relationships.md`](family-relationships.md), [`docs/tournament-circuit-and-racing.md`](tournament-circuit-and-racing.md), [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md)

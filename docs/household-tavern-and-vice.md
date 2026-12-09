# The Living Household, Tavern & Vice Economy

This guide covers the systems that make the Imperium feel inhabited: a household
with recurring events and goals, vetting candidates with real dossiers, authority
agents who act on their own ambitions and vices, the tavern, and the vice economy.

## 1. A living household

The Domus is not a one-off argument generator. It tracks:

- **Family goals** — a spouse's career, an heir's first command, a private ambition.
  Goals advance each cycle and pay DA + affinity on completion.
- **Household events** — disputes, celebrations, confessions, behaviours and goal
  events. Each event has 2–3 choices with real costs, affinity and ethical effects.
- **Behaviours** — misery, neglect and vice can push a spouse or heir into
  alcoholism or drug dependence; treatment is available through the tavern and
  the Psychiatrist.
- **Domus discipline** — strike a spouse, heir or slave from the household hub
  (and from the 3D citadel card). These actions record deeds and damage affinity.

The **Household Feed** sits in the Domus tab and in the War Table's strategic
counsel flow.

## 2. Vetting candidates

The Vetting Agent proposes **three full candidates**, not a blank name field:

- name and gender
- a full six-stat block
- role (Legifer / AMS Factor / Ordo Cogitans)
- persona, history, ambition, vice and ethical leaning

The **New Candidates** button calls `POST /api/vetting-candidates`. With a
configured LLM the server generates the dossiers; without one it returns a
deterministic roster. A new campaign already seeds a much larger and more varied
citizenry (24 citizens, including bartenders, chemists and morally varied
officials).

## 3. Authority figures are people

Every official has a household, ambition and vices. Each cycle `stepAuthorityLife`
lets a small number of them act:

- start a conversation or bring a gift
- brawl in the Forum or quarrel with a spouse
- steal a slave from your rolls (wicked agents, low loyalty)
- advance a private ambition or create a scandal

Results appear in the **Authority Incidents** feed. Offices also carry an
**alignmentRequirement** (`wicked`, `benevolent`, `any`): a wicked office
expects a cruel holder, a benevolent office a merciful one. Conflicting holders
draw suspicion and opposition.

## 4. The tavern and alcohol

The **Tavern** is both a business and a pressure valve:

- **Bartender** office: restock, set prices, run tabs, buy rounds and cut off
  patrons.
- Any citizen can drink. Serving a spouse, heir or slave raises their
  `alcoholism`; a miserable spouse drinks more.
- Alcoholism lowers mood/affinity and can trigger household behaviour events.
- Treatment (100 DA, or the Psychiatrist) reduces dependence.

## 5. The vice economy

Availability is a direct function of the Imperator's temperament:

| Imperator | Dealers | Comfort district | Heat |
| :--- | :--- | :--- | :--- |
| **Sadistic** | Open (4+) | Open | Low |
| **Pragmatic** | Gray market | Closed | Medium |
| **Benevolent** | None | Cracked down | High |

- Fictional substances: **Soma**, **Nectar**, **Dust**.
- **Chemist** office: build a drug lab, assign slaves/heirs/spouse, refine and
  sell. Labs poison their workers with addiction.
- Trade routes and bribes modulate supply and heat.
- Addiction and withdrawal affect slaves, heirs and spouses; overdose and
  withdrawal damage health, loyalty and work rate. Treatment (150 DA) reduces
  addiction.
- The comfort district is modelled as an economy/mood lever only — no explicit
  content.

## 6. Code map

| Concern | File |
| :--- | :--- |
| Household events, goals, brawls | `src/game/familyLifeEngine.ts` |
| Authority-agent behaviours | `src/game/authorityLifeEngine.ts` |
| Tavern, alcohol, treatment | `src/game/tavernEngine.ts` |
| Vice, drugs, labs, addiction | `src/game/viceEngine.ts` |
| Candidate generation | `src/game/characterGeneration.ts`, `src/game/polityEngine.ts` |
| LLM vetting endpoints | `server.ts` (`/api/vetting-candidates`, `/api/vetting-questions`) |
| Domus UI | `src/components/HouseholdHubPanel.tsx`, `src/components/PolityView.tsx` |
| 3D citadel actions | `src/components/ImperiumWorld3DView.tsx` |

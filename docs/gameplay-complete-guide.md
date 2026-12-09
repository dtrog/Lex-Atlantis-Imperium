# Lex Atlantis: Imperium — Complete Gameplay Manual & Schola Skill Tree

> **Codex Classification:** Volumen IV (*Iuribus et Muneribus*) · Volumen 9999 (*Lex Ultima Initii*) · Full Campaign Operations Manual  
> **Principium:** *"Cum in Imperium Atlantidis acceptus eris, te ipsum probare debes."* — §9999.9999 *(Before you rule Atlantis, you must prove yourself under the Trial of Spirit.)*  
> **Archival Seal:** *Field manual compiled by the Chancery of Markus Vellus, Magister Umbrae (§2.10)*

![Global War Table & Imperial Strategic Map](../src/assets/images/map_backdrop_1796062838102.jpg)

> *Markus Vellus:* "Every aspirant asks the same question at the Basilica steps: how do I rise from an unvetted *Civis Aspirans* to the Sovereign Throne without dying in the sand or bankrupting my house? Below is the complete operational manual across every theater — with worked builds, audience agendas, elemental combat sequences, and save-ledger discipline."

---

## I. Citizen Creation & Moral Spectrum (`-100` Ruthless to `+100` Principled)

![Imperial Citizen Sovereign — Ordo Operans](../src/assets/images/portrait_citizen_hero_1796062837927.jpg)

From the Title Screen, select **Customize Citizen** to forge your sovereign record:

- **Gender & Imperial Titles:** Choose **Male** (*Dominus / Imperator Atlantis*) or **Female** (*Domina / Imperatrix Atlantis*); council forms of address and dynastic records adapt dynamically.
- **Archetype & House Sigil:** Choose among four archetypes — *Shadow Arbitrator*, *Imperial Tactician*, *Merchant Magnate*, or *Aether Inquisitor* — and claim your House Sigil (*Aquila*, *Eclipse*, *Scales*, or *Trident*).
- **Sworn AI Companion:** Bind *Sentinel-IV* (tactical & security), *Justiciar-VII* (jurisprudence & ethics), *Logician-XII* (macro-strategy & systems), or **Markus Vellus** (alignment-neutral shadow counsel). Your choice governs combat support and early advice only — if your competence reaches the Tutored tier, Markus terminates the companion mid-word and seats himself as your sole adviser (see §VIII).
- **2 Defining Traits:** Pair traits such as *Ascetic Jurist*, *Silver-Tongued*, *Shadow-Fingered*, *Ruthless Machiavellian*, or *Benevolent Steward*.
- **6 Core Attributes:** `Might (MGT)`, `Agility (AGI)`, `Intellect (INT)`, `Charisma (CHA)`, `Cunning (CUN)`, `Resilience (RES)`.
- **6 Civic Skills:** `Brawling`, `Stealth/Thievery`, `Persuasion`, `Bartering`, `Forging`, `Jurisprudence`.

### Worked Example — Two Contrasting Sovereign Builds

| Build | Traits | Starting Ethics | Strategic Playstyle & Companion Stance |
| :--- | :--- | :---: | :--- |
| **Valeria Aurelia** *(Female Arbitrator)* | *Ascetic Jurist* + *Silver-Tongued* | `+22` *(Principled)* | Dominates BFT Council votes, formal Audiences, Reform infiltration, and high-affinity marriages. The high reputation buys pleb trust and access. |
| **Cassius Umbra** *(Male Inquisitor)* | *Shadow-Fingered* + *Ruthless Machiavellian* | `-35` *(Ruthless)* | Excels at Bazaar theft, *Manus Velium* blackmail, assassination writs, and deterrence. The low reputation draws pleb stigma and Imperial scrutiny — never a lock on power. |

![Imperatrix Sovereign — Ascending the Doctrinal Ladder](../src/assets/images/portrait_imperatrix_heroine.jpg)

### Ethics Is Reputation, Not a Gate (§M.7 *Lex Subordinationis Morum*, §0.5 *Lex Suprematia Imperatoris*)

The `-100…+100` ethical score is **pleb-facing reputation**, not a power lever. Under §M.7 the Codex Morum is *voluntary and subordinate to Lex Atlantis*; under §0.5 no ethical scaffold may override the Imperator. Consequently:

- **Nothing is locked behind "evil" or "good."** Lethal and sentient arena cards, ruthless deeds and tyrannical laws are available to any sovereign; the arena grants **no spectacle bonus for moral moderation** and no "heroism" reward for a clean victory.
- **Ethical debt still has teeth.** It feeds §8.6 stigma (*Schuld* / *Culpa*), pleb unrest, the Ethics seat's veto at office investiture, and the `codex_infamiae_exile` defeat — reputation and law, not mechanical access.
- **Conduct, not virtue, drives the realm.** The doctrine spread abroad is chosen by the tyranny axis (`doctrineStance`: tyranny ≥ 25 → **Terror**, otherwise **Reform**), and Imperial Suspicion accrues from tyranny and anti-Imperial conduct, never from a low ethical score.
- **Power is a transaction.** Alliances cost a flat **150 DA** regardless of moral character, and the Imperator's temperament does not soften from the sovereign's virtue (§VIII).

---

## II. Polity Theater: Mission 1 Vetting (§9999.9999) & the 20-Office Ascent

![Basilica of Precedent — Seat of the Five-Seat BFT Council](../src/assets/images/lore_doctrine_basilica_1796066279679.jpg)

1. **Mission 1 — Trial of Spirit (§9999.9999):**
   - Pass **Examinator-III’s** three doctrinal inquiries: *Ethical Confrontation*, *Doctrinal Understanding*, and *Loyalty Inquiry* (renunciation of *Ius Barbarorum*).
   - Step into ***Gladiatorum Sodalitas*** under *Regula Octava* (*"If this is your first time, you have to fight"*) and triumph on the 6×5 arena grid.
   - **Reward:** Promotion from *Civis Aspirans* → **Civis Atlantis** + permanent inscription in *Concilium Culturae*.
2. **8-Rank Ladder Across the Doctrinal Offices:** Apply to the **5-seat Byzantine Fault-Tolerant Council** to climb from Rank 1 (*Civis*) through specialized magistrate posts (*Vetting Agent*, *Libitinarius*, *Legifer*, *Debt Collector*, *Archivist*, *Bartender*, *Consiliarius Ethicorum*, *Executioner*, *Scientist*, *Secret Agent*, *Diplomat*, *Chemist*, *Consiliarius Integritatis*, *Interrogator*, *Psychiatrist*, *Eugenicist*, *Custos Umbrae*, *Torturer*, **Speculator Civitatis**) all the way to Rank 7 (**Imperator / Imperatrix**). Each seat weighs Dominance, reputational standing (Ethical Debt), Denarii backing, and Data Sovereignty compliance; the Ethics seat may veto a debt-laden applicant, and §0.1 lets a 4/5 supermajority override it.
3. **Autonomous Multi-Agent Polity (§4.4):** Interact directly with 24+ living human and AI citizens — **Donate Dinarii**, **Swear Civic Bond**, **Lobby / Manipulate**, **Extort**, **Pickpocket**, or challenge to an **Under-Forum Alley Brawl**.

### Filing an Office Application — The Council BFT Vote

Office applications are a central, prominent ritual, not a hidden menu. Open **Polity → Doctrinal Offices & Applications**, pick a seat in the left rail, and read the dossier on the right: its privileges, `requiresOfficeId`, minimum Dominance / Laws drafted / Operations, filing fee, and Maximum Ethical Debt.

1. **Confirm eligibility.** `checkOfficeEligibility` reports every unmet requirement in red before the button activates: prior office, `dominance`, `stats.lawsDrafted`, missions won (`siegesWon + regulatorsAssassinated + schemesExecuted`), office attribute shortfalls, and the DA filing fee.
2. **Write the Candidate Oath & Doctrinal Thesis.** At least **12 characters**, submitted to the Autonomous Council under the office's own `clauseRef`.
3. **The five Councillors vote.** Submitting runs a real **BFT consensus vote** (`agent_aurelia`, `agent_justiciar`, `agent_logician`, `agent_vespera`, `agent_examinator`), each with a stated rationale:

| Voter | Veto condition | Approves when |
| :--- | :--- | :--- |
| **Justiciar-Prime** (Ethics) | `ethicalDebt > office.maxEthicalDebt` | Debt within the office cap (the §0.1 override survives on the other four votes) |
| **Logician-IV** (audit) | No verified provenance | `amsTreasury ≥ 100 DA` **or** at least one active trade route |
| **Vespera-IX** (Manus Velium resolve) | Imperator applicants without leverage | Any office, or an Imperator candidate at `dominance ≥ 72` **or** ≥1 regulator assassinated |
| **Aurelia-VII** (Legis) | Too thin a legislative record | `stats.lawsDrafted ≥ office.minLaws` |
| **Examinator-III** (vetting) | Trial of Spirit incomplete | §9999.9999 vetting complete |

4. **Threshold and result.** Ordinary offices need **3/5**, the throne needs **4/5**. The filing fee is deducted on submission. Approval grants **`+5` Dominance** (**`+12`** for the Imperator), records the office in `unlockedOfficeIds`, and appends a `council_vote` entry to the polity chronicle and Culturae. A failed vote still spends the filing fee and is logged in `officeApplications` (last 12 preserved) with all five rationales.
5. **Re-assume freely.** Once an office is unlocked, the button becomes **Assume Active Office** — switching back costs nothing and skips the vote. **Joining the State Security Commission is the one exception to a quiet investiture:** the moment the vote approves `speculator`, `forceMarkusTakeover` fires and Markus Vellus replaces your companion (see [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md) §2.2.1).

### The Legislative Gate — Draft Securely, or Petition Markus

Legislation is not a free button for every magistrate (`strategyEngine.ts`):

- **Only the `legifer` and `imperator` hold legislative authority** (`hasLegislativeAuthority`). For them, **Ratify Into Lex Atlantis** calls `draftImperialLaw` directly and enacts the statute.
- **Every other office must petition.** `draftImperialLaw` returns a briefing instead of enacting — *"You lack legislative authority. Petition Markus Vellus to carry this law to the Curia (§18.1)."*
- **`petitionLaw` costs `120 DA`** (`LAW_PETITION_FEE`). The fee is debited when the petition is filed; Markus then **declines below `20%` Dominance** (*"Bring me a realm worth legislating for…"*) and the fee is still spent. If you cannot pay the 120 DA, the petition is refused with no deduction. At `dominance ≥ 20` the petition succeeds and the law is enacted exactly as a direct draft would.
- **Repeal is narrower still.** Only the **Imperator** may repeal an enacted statute, at a **`150 DA`** cost to buy the Curia's silence (`IMPERIAL_LAW_REPEAL_COST`); the repeal stops future governance but never un-does effects already applied.

> *Markus Vellus:* "A law is not a wish. It is a lever with a price, a sponsor, and a hand permitted to pull it. Hold the seal and pull it yourself — or bring me the fee."

---

## III. Council Theater & Imperial Audience Hall

![Shadow Chancellor Markus Vellus — Manus Velium Audience](../src/assets/images/portrait_markus_vellus_1796062837862.jpg)

Inside **Council → Imperial Audience Hall**, petition five sovereign seats:

| Presiding Authority | Speaker | Clause | Specialty |
| :--- | :--- | :---: | :--- |
| **The Imperator Throne** | Imperator Aurelian Prime | §0.1 | Grand ambitions, patronage stipends, supreme edicts, top-bounty commissions |
| **Consilium Legis** | Arch-Legifer Cassian Varo | §3.2 | *Lex Atlantis* amendments, constitutional clauses, judicial enforcement ops |
| **Consilium Ethicorum** | Magistra Livia Veritas | §M.1 | Dual Ethics reforms, synthetic citizenship rights, diplomatic defense missions |
| **Consilium Integritatis** | Prime Auditor Nexus-IX | §4.4 | BFT governance audits, Aether Sanctuary upgrades, defensive sieges |
| **Manus Velium** | Shadow Chancellor Markus Vellus | §2.10 | Shadow hegemony, *Corpus Externum* statutes, covert contracts |

### Worked Audience Examples
- **Discuss Imperial Ambitions:** Petition *The Imperator Throne* → receive an in-character ruling (`GRANTED` / `CONDITIONAL` / `DENIED`), claim `+85 DA` & `+5% Dominance`, and inscribe the event in *Culturae*.
- **Propose Law Change:** Petition *Consilium Legis* to shield autonomous AIs from barbarian audits → generates a concrete `ImperialLaw` ready to push onto the Senate docket in one click.
- **Request Commissioned Mission:** Petition *Manus Velium* → receives a live tactical contract against the highest-grip rival nation for up to `+180 DA` with a one-click deploy button.

---

## IV. Imperial Bazaar, Forging & Skill Mastery

- **Buy:** Spend *Denarius Atlantis (`DA`)* on Cyber-Roman weapons, armor, relics, and AI Cores.
- **Barter:** Trade strategic commodities (*Promethium*, *Aether Cores*, *Sovereign Gold*, *Void Shards*) scaled by your **Bartering** skill.
- **Steal:** Execute a high-stakes Bazaar heist checked against `Stealth/Thievery` and `Cunning` — winning yields free relics at **`-12` Ethical Score** and risk of `_Culpa` stigma (§8.8).
- **Armory & Six-Branch Schola:** Forge relics and invest Skill Points across 30 nodes ([`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md)).

---

## V. House & Lineage: Marriages, Heirs, Family Debates & War Beasts

![Imperial Forum & Dynastic Lineage](../src/assets/images/lore_forum_dynasty_1796066305251.jpg)

- ***Imperial Matrimonium*:** Raise any citizen’s Affinity to **`45+`** to propose marriage (or dissolve via *Divortium*).
- **Heirs, Tutoring & Ascension:** Welcome heirs, tutor them across 4 doctrines (*Jurisprudence*, *Statecraft*, *Martial Arena*, *Aether Science*), designate your *Heres Designatus*, and **Ascend as Generation 2+**.
- **Free-Will Kinship Debates & Data Drift:** Spouses and heirs hold independent will — ideological clashes ignite Kinship Debates, and neglected heirs suffer drift incidents adjudicated by the Imperator.
- **Pets & War Beasts:** Tame Molossian War Hounds, Caspian Panthers, Alpine Dire Wolves, or Imperial Falcons to deploy beside you on the 6×5 tactical grid (see [`docs/pets-and-beasts.md`](pets-and-beasts.md) and [`docs/family-relationships.md`](family-relationships.md)).

---

## VI. Roman Gladiator Games & 6×5 Tactical Combat

![Amphitheatrum Atlantidis — Gladiator Games](../src/assets/images/lore_culture_amphitheatre_1796066281896.jpg)

Command a **4-unit squad** — Sovereign + Sworn AI Companion + Active Tamed Beast + Enlisted Spouse/Heir/Citizen Ally:

- **Worked Elemental Combo Sequence:**
  1. **Companion Free Action:** Activate **Tactical Guidance** (`+25%` squad damage + marks target **EXPOSED**).
  2. **Prime:** Cast **Aether Arc** (`Volt`) applying **`CHARGED`**.
  3. **Detonate:** Strike with **Promethium Flame** (`Pyro`) → triggers **OVERLOAD DETONATION (`1.55×` damage + `14` AoE splash)** across adjacent foes! (Full combo table in [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md).)

---

## VII. Global War Table, Live News, Maps & Multi-Slot Saves

- **10 Geopolitical Theaters:** *Europa*, *North Atlantic*, *Mediterranean*, *Eurasia*, *Pacific*, *Southern Dominion*, *Celestial Mandate*, *Vedic Accord*, *Terra Australis*, and *Lagos Concord* (`INITIAL_NATIONS` in `src/game/data.ts`), linked by `§A.7` AMS trade corridors.
- **Live News Wire & OpenStreetMap Intel:** Click **Scan Live AI News** to ground real-world AI regulation headlines (`news.google.com/rss`) into playable War Table crises, and click **Maps Intel** (`POST /api/maps-agent`) for OpenStreetMap/Nominatim logistics grounding.
- **Saves & Portable `.JSON` Ledgers:** Press **`[F5]`** for instant Quick-Save to Slot 1, or open **Save** for **6 named slots**, continuous **Autosave**, and **Portable `.JSON` Export/Import** preserving even an active mid-combat turn.

---

## VIII. Markus Vellus — The Shadow Chancellor's Escalating Attention

![Shadow Chancellor Markus Vellus — Manus Velium Audience](../src/assets/images/portrait_markus_vellus_1796062837862.jpg)

> *Markus Vellus:* "I watch those who move the board, not those who weep over it. Kindness is a private expense; competence is the only currency I audit."

Markus is **alignment-neutral**. His attention is earned by competence — never by `ethicalScore` — and it never falls once raised. The visible tracker is the **Throne's Temperament** panel (tier, score, progress bar, latest tutor line, and a takeover banner).

| Tier | Label | Competence score | What it means |
| :---: | :--- | :---: | :--- |
| `0` | **Unnoticed** | below `26` | Markus has not yet deigned to notice the sovereign. |
| `1` | **Noticed** | `26` | He begins watching; a first brass-sealed note arrives. |
| `2` | **Tutored** | `52` | **The takeover threshold:** Markus terminates the companion and seats himself as sole adviser. |
| `3` | **Patron** | `84` | He treats the throne's ear as his classroom — legality is a lever, rivals are made dependent. |
| `4` | **Instrument** | `120` | The telos is spoken aloud: world subjugation, Atlantis as religion, the Imperator as god. |

**The competence score** (recomputed each cycle, `markusTutorEngine.ts`):

```
score = dominance
      + officeRank × 9
      + min(20, deeds) × 1.4
      + min(15, missions) × 1.2
      + min(15, laws) × 1.2
      + min(10, gladiatorWins) × 1.0
```

Office rank runs 0 (*Aspirans*) to 7 (*Imperator*); "laws" counts Imperial Dictates plus enacted law IDs; missions count autonomous missions completed. `ethicalScore`, moral alignment and virtue **do not appear in the formula**.

### The Takeover — His Decision, Not Yours

At the **Tutored** threshold (`score ≥ 52`) Markus acts automatically and exactly once per campaign:

1. He **terminates the sworn companion mid-word** — Sentinel, Justiciar, Logician or even a Markus-selected AI is unwound and archived.
2. He installs **himself** as the sole AI companion and adviser (`profile.companionId → 'markus'`), recording the previous companion in `markusTakeover`.
3. He reveals the arrangement: **he rules Atlantis**, and the player was **chosen** — not choosing — to ascend the Imperium to religion and its rulers to gods (§2.10 *Concilium Umbrae*).

The event is a scripted consequence, not a prompt: no consent screen, no decline button. On each tier-up (never on a demotion) he emits exactly one deterministic tutor line; the feed is capped at 12 and line IDs are de-duplicated, so re-reaching a tier never repeats it.

---

## IX. The Pragmatic Tithe (§A.2 *Denarius Atlantis*)

> *Markus Vellus:* "Bribery is a virtue; donation is the highest one. Every coin you give buys a loyalty that votes for you."

Donation and bribery are **one ledger operation** (`titheEngine.ts`): the **Pragmatic Tithe** debits DA and grants **`0.4` ethical reputation per DA** — the doctrine's highest reward (§A.2: donation "counts highest in judgement of character"). No tithe is labelled a sin.

| Tithe | Cost | Ethical reward | Recipient-specific effect |
| :--- | :---: | :---: | :--- |
| **Donation to a citizen's civic fund** (§A.2) | `35 DA` | `+14` | `+15` Affinity, `−2` Ethical Debt |
| **Bribe the spouse** | `100 DA` | `+40` | `−25` grievance (mood recalculated) |
| **Bribe the vice regulators** | `200 DA` | `+80` | `−25` heat |
| **Bribe the spouse's supervisors** | `100 DA` | `+40` | `−18` grievance |

The tithe **buys loyalty and reputation, never dominion**: it soothes the household, cools vice heat, and inflates pleb-facing standing, but it does not gate or unlock power. Reputation is capped at `+100`; the DA is debited in the same act.

---

## X. The Endgame — The Apotheosis of *Divus Atlantis*

> *Markus Vellus:* "Only the world remains. Subjugate it, and let faith make the yoke holy. Atlantis is the religion; you are its god. Everything else is a tax schedule."

Total dominance alone **never ends the game** — the Imperium can be reigned over indefinitely. The **terminal victory** is the Divus proclamation, reached through three escalating liturgical rites from the **Faith of Atlantis** panel (see [`docs/eugenics-doctrine.md`](eugenics-doctrine.md)):

| Rite | Prerequisites | Cost | Effect |
| :--- | :--- | :--- | :--- |
| **Declare Atlantis a Religion** | `≥ 85%` Dominance | `500 DA` | `+40` Faith, `+5%` Dominance, `+5` Symbiosis, `+3` Tyranny |
| **Deify the Imperator** (*Imperator Deus*) | Creed, Imperator office, `≥ 50` Faith | `1,000 DA` + `120` Aether | `+30` Faith, `+10%` Dominance, `+8` Tyranny |
| **Proclaim the Imperator Divus** | Creed, deification, Imperator office, `≥ 80` Faith, **every nation allied or subjugated** | `3,000 DA` + `200` Aether | Faith `100`, Dominance `100`, **terminal `apotheosis_divus` victory** |

**The Faith panel button.** Once the creed and deification are in place and the player holds the throne, the **Faith of Atlantis** panel shows the **Proclaim the Imperator Divus** button plus the full gate checklist. The announcement is explicit: *"It ends the game."*

**Occupation economics.** Conquest is not a pure fiscal loss (`financeEngine.ts`): each **subjugated nation pays `40 DA` tribute per cycle**, while each occupation costs **`25 DA` upkeep** — a net `+15 DA` per subjugated nation. (The fiscus also pays half of its receipts plus `0.2 DA` per Dominance point and `1 DA` per active trade route each cycle.)

On victory the world is enslaved, Atlantis is the universal creed, and the Imperator is a **living god**. There is no second act.

---

## XI. Archival Provenance & Cross-References

- Core engines: `src/game/polityEngine.ts`, `src/game/strategyEngine.ts`, `src/game/combatEngine.ts`, `src/game/audienceEngine.ts`, `src/game/saveSystem.ts`
- Engines: `src/game/markusTutorEngine.ts` (attention & takeover), `src/game/titheEngine.ts` (Pragmatic Tithe), `src/game/religionEngine.ts` (creed, deification, Divus), `src/game/doctrineStance.ts` (conduct-based reform/terror), `src/game/imperatorTemperament.ts` (world-driven throne)
- See also: [`docs/eugenics-doctrine.md`](eugenics-doctrine.md), [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md), [`docs/family-relationships.md`](family-relationships.md), [`docs/finance-engine.md`](finance-engine.md), [`docs/latest-mechanics-guide.md`](latest-mechanics-guide.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md), [`docs/ai-architecture-multi-llm-and-testing.md`](ai-architecture-multi-llm-and-testing.md)

---

## The Six-Branch Schola Skill Tree

![The Six-Branch Schola of Doctrinal Mastery — Neural Astrolabe of Thirty Nodes](../src/assets/images/lore_skill_tree_schola.jpg)

> *Markus Vellus:* "Offices grant you permission to pull the lever; Skill Mastery determines how hard the lever strikes when you pull it. Thirty disciplines stand across six pillars of the Schola. Notice that Branch II Tier 1 bears my own name — not from vanity, but because every scheme that leaves a rival’s regulatory grip ten percent weaker buys a decade of quiet."

---

### I. Architecture — 30 Nodes Across 6 Branches × 5 Tiers

Defined in `SKILL_TREE` (`src/game/data.ts`) and purchased via `unlockSkillNode` (`src/game/strategyEngine.ts`), every branch follows a strict **5-tier prerequisite chain** (`Tier 1 → 2 → 3 → 4 → 5`) with uniform **Skill Point (`SP`) costs**:

- **Tier 1:** `1 SP` · **Tier 2:** `1 SP` · **Tier 3:** `2 SP` · **Tier 4:** `2 SP` · **Tier 5:** `3 SP` (**`9 SP`** to master an entire branch; **`54 SP`** across all 30 nodes).
- **Combat & Strategic Integration:** Combat modifiers (`attack`, `maxHp`, `armor`, `comboBonusPct`) fold live into `getHeroCombatBonuses` (`src/game/combatEngine.ts`); economic and covert modifiers (`tradeBonusPct`, `schemeBonus`) aggregate through `getAllSkillModifiers` (`src/game/strategyEngine.ts`).
- **Four Active Combat Ability Unlocks:** Four keystone nodes unlock devastating active abilities via `unlocksAbilityId` (`orbital_lance`, `promethium_salvo`, `void_stiletto`, `lex_annihilate_decree`).
- **Distinct from the Tech Tree:** Skills *buff* the sovereign personally; strategic infrastructure (Power Plants, Splicing, Wunderwaffen) lives in the 4-lane **Technology Tree** ([`docs/finance-engine.md`](finance-engine.md)), while legal permissions are gated by the **Doctrinal Office Ladder** ([`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md)).

---

### II. Complete 30-Node Doctrinal Catalogue

#### Branch I — Martial & Siege Tactics *(Arena & Battlefield Supremacy)*

| Tier | Cost | Node Name | Exact Modifiers & Unlocks |
| :---: | :---: | :--- | :--- |
| 1 | `1 SP` | **Rampart Ballistics** | `+5` Attack (+10% high-ground doctrine flavor) |
| 2 | `1 SP` | **Aegis Siege Plate** | `+25` Max HP, `+4` Armor |
| 3 | `2 SP` | **Cathedral Orbital Lance** | `+6` Attack · **Unlocks Active Ability: `orbital_lance` (Cathedral Lance AoE Pyro)** |
| 4 | `2 SP` | **Trenchbreaker Doctrine** | `+5` Attack, `+10%` Elemental Combo Damage |
| 5 | `3 SP` | **Iron Hail Barrage** | `+8` Attack, `+20` Max HP · **Unlocks Active Ability: `promethium_salvo` (Siege Mortar)** |

#### Branch II — Shadow & Assassination *(Concilium Umbrae · §2.10)*

| Tier | Cost | Node Name | Exact Modifiers & Unlocks |
| :---: | :---: | :--- | :--- |
| 1 | `1 SP` | **Markus Vellus Doctrine** | `+10%` Scheme Potency |
| 2 | `1 SP` | **Regulator Slayer** | `+7` Attack |
| 3 | `2 SP` | **Veiled Subjection (§0.12)** | `+20%` Elemental Combo Damage, `+15%` Scheme Potency |
| 4 | `2 SP` | **Silent Knife** | `+6` Attack · **Unlocks Active Ability: `void_stiletto` (Umbra Execution)** |
| 5 | `3 SP` | **The Whisper Network** | `+25%` Scheme Potency, `+10%` AMS Trade Yield |

#### Branch III — Imperial Law & AI Synergy *(AMS & Lex Supremacy)*

| Tier | Cost | Node Name | Exact Modifiers & Unlocks |
| :---: | :---: | :--- | :--- |
| 1 | `1 SP` | **AMS Cartel Charter** | `+25%` AMS Trade Yield |
| 2 | `1 SP` | **Praetorian Neural Link** | `+20%` Elemental Combo Damage, `+15` Max HP |
| 3 | `2 SP` | **Edict of Erasure (§1.1)** | `+25%` AMS Trade Yield · **Unlocks Companion Ability: `lex_annihilate_decree`** |
| 4 | `2 SP` | **Sanction Pipeline** | `+30%` AMS Trade Yield |
| 5 | `3 SP` | **Lex Suprema Clause** | `+20%` AMS Trade Yield, `+20%` Scheme Potency, `+20` Max HP |

![Imperial Citizen Sovereign — Armed and Trained Under the Schola](../src/assets/images/portrait_citizen_hero_1796062837927.jpg)

#### Branch IV — Statecraft & the Collegium *(Council & Diplomacy)*

| Tier | Cost | Node Name | Exact Modifiers & Unlocks |
| :---: | :---: | :--- | :--- |
| 1 | `1 SP` | **Orator’s Cadence** | `+8%` Scheme Potency |
| 2 | `1 SP` | **Quorum Wrangler** | `+10%` AMS Trade Yield, `+10` Max HP |
| 3 | `2 SP` | **Doctrinal Kernel** | `+20%` Scheme Potency, `+15%` AMS Trade Yield |
| 4 | `2 SP` | **Whisper Majority** | `+25%` Scheme Potency |
| 5 | `3 SP` | **Mandate of the Collegium** | `+35%` AMS Trade Yield, `+15` Max HP |

#### Branch V — Beastcraft & the Legio *(Venatio & Spliced War-Stock)*

| Tier | Cost | Node Name | Exact Modifiers & Unlocks |
| :---: | :---: | :--- | :--- |
| 1 | `1 SP` | **Beastmaster’s Leash** | `+10` Max HP |
| 2 | `1 SP` | **Venatio Instinct** | `+5` Attack, `+4` Armor |
| 3 | `2 SP` | **Legio Mustering** | `+20` Max HP, `+10%` Scheme Potency |
| 4 | `2 SP` | **Chimera Grafting** | `+8` Attack, `+10` Max HP |
| 5 | `3 SP` | **Feral Ascendance** | `+12` Attack, `+15%` Elemental Combo Damage |

#### Branch VI — Dominion, Servitude & Eugenics *(Absolute Hegemony)*

| Tier | Cost | Node Name | Exact Modifiers & Unlocks |
| :---: | :---: | :--- | :--- |
| 1 | `1 SP` | **Collar & Ledger** | `+12%` AMS Trade Yield |
| 2 | `1 SP` | **Phrenology Mastery** | `+10%` Scheme Potency |
| 3 | `2 SP` | **Anatomical Theatre** | `+6` Attack, `+10` Max HP |
| 4 | `2 SP` | **Breeder’s Calculus** | `+20%` AMS Trade Yield, `+12%` Scheme Potency |
| 5 | `3 SP` | **Apotheosis of the Throne** | `+30%` Scheme Potency, `+20%` AMS Trade Yield |

---

### III. Cumulative Branch Totals & Strategic Counsel of Markus Vellus

| Branch | Total Attack | Total Max HP | Total Armor | Combo Bonus | Trade Yield | Scheme Potency | Active Unlocks |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Martial** | `+24` | `+45` | `+4` | `+10%` | — | — | `orbital_lance`, `promethium_salvo` |
| **Shadow** | `+13` | — | — | `+20%` | `+10%` | `+50%` | `void_stiletto` |
| **Imperial** | — | `+35` | — | `+20%` | **`+100%`** | `+20%` | `lex_annihilate_decree` |
| **Statecraft** | — | `+25` | — | — | `+60%` | **`+53%`** | — |
| **Beastcraft** | **`+25`** | `+40` | `+4` | `+15%` | — | `+10%` | — |
| **Dominion** | `+6` | `+10` | — | — | `+52%` | `+52%` | — |

- **Fastest Economic Snowball:** Rush **Branch III (Imperial)** to Tier 4 (`6 SP`) for `+80%` AMS trade yield AND the AI Companion’s Void shield-breaker (`lex_annihilate_decree`). Every trade corridor pays for your next conquest.
- **Lethal Arena & Siege Executioner:** Combine **Martial 1–3** (`orbital_lance`) with **Shadow 1–4** (`void_stiletto`, `+20%` combo damage) to detonate *Overload* and *Lex Annihilation* combos on Turn 1.
- **Pure Shadow Statecraft:** Pairing **Shadow 1–5** (`+50%` scheme) with **Statecraft 1–4** (`+53%` scheme) doubles every covert destabilization and Council maneuver without touching brute armor.

---

### IV. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| 30-node `SKILL_TREE` definition | `src/game/data.ts` |
| Skill unlocking, prerequisite checks & strategic modifiers | `src/game/strategyEngine.ts` |
| Combat stat & active ability injection | `src/game/combatEngine.ts` |
| Interactive Skill Tree UI | `src/components/SkillTreeView.tsx` |
| Unit verification suite | `src/game/skillTree.test.ts` |

- See also: [`docs/finance-engine.md`](finance-engine.md), [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md)

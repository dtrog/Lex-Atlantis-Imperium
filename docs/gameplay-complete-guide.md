# Lex Atlantis: Imperium — Complete Campaign Manual & Schola Skill Tree

> **Codex Classification:** Volumen IV (*Iuribus et Muneribus*) · Volumen 9999 (*Lex Ultima Initii*) · Full Campaign & Schola Operations Manual  
> **Principium:** *"Cum in Imperium Atlantidis acceptus eris, te ipsum probare debes."* — §9999.9999 *(Before you rule Atlantis, you must prove yourself under the Trial of Spirit.)*  
> **Archival Seal:** *Field manual compiled by the Chancery of Markus Vellus, Magister Umbrae (§2.10)*

![Global War Table & Imperial Strategic Map](../src/assets/images/map_backdrop_1796062838102.jpg)

> *Markus Vellus:* "Every aspirant asks the same question at the Basilica steps: how do I rise from an unvetted *Civis Aspirans* to the Sovereign Throne without dying on the sand or bankrupting my house? Below sits the complete operational manual across every theater — worked builds, the 5-seat BFT office vote, the 30-node Schola Skill Tree, audience agendas, elemental combat sequences, the Pragmatic Tithe, and the exact competence formula by which this Chancery measures whether you are worth promoting."

---

## I. Citizen Creation & the Moral Ledger (`-100` to `+100`)

![Imperial Citizen Sovereign — Ordo Operans](../src/assets/images/portrait_citizen_hero_1796062837927.jpg)

From the Title Screen, select **Customize Citizen** to forge your sovereign record:

- **Gender & Imperial Titles:** Choose **Male** (*Dominus / Imperator Atlantis*) or **Female** (*Domina / Imperatrix Atlantis*); council forms of address and dynastic records adapt dynamically.
- **Archetype & House Sigil:** Choose among four archetypes — *Shadow Arbitrator*, *Imperial Tactician*, *Merchant Magnate*, or *Aether Inquisitor* — and claim your House Sigil (*Aquila*, *Eclipse*, *Scales*, or *Trident*).
- **Sworn AI Companion:** Bind *Sentinel-IV* (tactical & security), *Justiciar-VII* (jurisprudence & ethics), *Logician-XII* (macro-strategy & systems), or **Markus Vellus** (alignment-neutral shadow counsel). Your choice governs combat support and early advice only — once your competence reaches the **Tutored** tier, Markus terminates the incumbent companion mid-word and seats himself as your sole adviser (§IX).
- **2 Defining Traits:** Pair traits such as *Ascetic Jurist*, *Silver-Tongued*, *Shadow-Fingered*, *Ruthless Machiavellian*, or *Benevolent Steward*.
- **6 Core Attributes:** `Might (MGT)`, `Agility (AGI)`, `Intellect (INT)`, `Charisma (CHA)`, `Cunning (CUN)`, `Resilience (RES)`.
- **6 Civic Skills:** `Brawling`, `Stealth/Thievery`, `Persuasion`, `Bartering`, `Forging`, `Jurisprudence`.

### Worked Example — Two Contrasting Sovereign Builds

| Build | Traits | Starting Ethics | Strategic Playstyle & Standing |
| :--- | :--- | :---: | :--- |
| **Valeria Aurelia** *(Female Arbitrator)* | *Ascetic Jurist* + *Silver-Tongued* | `+22` *(Principled)* | Dominates BFT Council votes, formal Audiences, Reform infiltration, and high-affinity marriages. High standing buys pleb trust and access. |
| **Cassius Umbra** *(Male Inquisitor)* | *Shadow-Fingered* + *Ruthless Machiavellian* | `-35` *(Ruthless)* | Excels at Bazaar theft, *Manus Velium* blackmail, assassination writs, and deterrence. Low standing draws pleb stigma and scrutiny — never a lock on power. |

![Imperatrix Sovereign — Ascending the Doctrinal Ladder](../src/assets/images/portrait_imperatrix_heroine.jpg)

### Ethics Is Reputation, Not a Gate (§M.7 & §0.5)

The `-100…+100` ethical score is **pleb-facing reputation**, not a power lever. Under §M.7 the *Codex Morum* is *voluntary and subordinate to Lex Atlantis*; under §0.5 no ethical scaffold may override the Imperator:

- **Nothing is locked behind virtue or cruelty:** Lethal and sentient arena cards, ruthless deeds, and tyrannical laws remain open to any sovereign; the arena grants no spectacle bonus for moderation and no "heroism" payout for a clean victory.
- **Ethical debt still bites:** It feeds §8.6 stigma (`_Schuld` / `_Culpa`), pleb unrest, the Ethics seat’s veto at office investiture, and `codex_infamiae_exile` at dominance `< 85`.
- **Conduct drives the realm:** Foreign doctrine follows the tyranny axis (`doctrineStance`: `tyranny ≥ 25` → **Terror**, otherwise **Reform**), and Imperial Suspicion accrues from tyranny and anti-Throne conduct, never from a low ethical score.
- **Alliances are commerce:** Treaties cost a flat **`150 DA`** regardless of moral character, and the Imperator’s temperament never softens from a sovereign’s private virtue.

---

## II. Polity Theater — Mission 1 Vetting (§9999.9999) & the 20-Office Ascent

![Basilica of Precedent — Seat of the Five-Seat BFT Council](../src/assets/images/lore_doctrine_basilica_1796066279679.jpg)

1. **Mission 1 — Trial of Spirit (§9999.9999):**
   - Pass **Examinator-III’s** three doctrinal inquiries: *Ethical Confrontation*, *Doctrinal Understanding*, and *Loyalty Inquiry* (renunciation of *Ius Barbarorum*).
   - Step into ***Gladiatorum Sodalitas*** under *Regula Octava* (*"If this is your first time, you have to fight"*) and triumph on the 6×5 arena grid.
   - **Reward:** Promotion from *Civis Aspirans* → **Civis Atlantis** + permanent inscription in *Concilium Culturae*.
2. **8-Rank Ladder Across 20 Doctrinal Offices:** Climb from Rank 1 (*Civis*) through specialized magistrate posts (*Vetting Agent*, *Libitinarius*, *Legifer*, *Debt Collector*, *Archivist*, *Bartender*, *Consiliarius Ethicorum*, *Executioner*, *Scientist*, *Secret Agent*, *Diplomat*, *Chemist*, *Consiliarius Integritatis*, *Interrogator*, *Psychiatrist*, *Eugenicist*, *Custos Umbrae*, *Torturer*, **Speculator Civitatis**) to Rank 7 (**Imperator / Imperatrix**).
3. **Autonomous Multi-Agent Polity (§4.4):** Interact directly with 24+ living human and AI citizens — **Donate Dinarii**, **Swear Civic Bond**, **Lobby / Manipulate**, **Extort**, **Pickpocket**, or challenge to an **Under-Forum Alley Brawl**.

### Filing an Office Application — The Council BFT Vote

![Imperial Senator & BFT Collegium Magistrate](../src/assets/images/portrait_councillor_senator.jpg)

Open **Polity → Doctrinal Offices & Applications**, select a seat in the left rail, and inspect its dossier (`requiresOfficeId`, minimum Dominance / Laws drafted / Operations, filing fee, and Maximum Ethical Debt):

1. **Confirm Eligibility:** `checkOfficeEligibility` flags every unmet requirement before the submit button activates.
2. **Write the Candidate Oath & Doctrinal Thesis:** At least **12 characters**, submitted to the Autonomous Council under the office’s `clauseRef`.
3. **The Five Councillors Vote (`applyForDoctrinalOffice`):**

| Voter | Veto Condition | Approves When |
| :--- | :--- | :--- |
| **Justiciar-Prime** (Ethics) | `ethicalDebt > office.maxEthicalDebt` | Debt within the office cap (§0.1 overrides on the other four votes) |
| **Logician-IV** (Audit) | No verified provenance | `amsTreasury ≥ 100 DA` **or** at least one active trade route |
| **Vespera-IX** (*Manus Velium*) | Imperator applicants without leverage | Any office, or an Imperator candidate at `dominance ≥ 72` **or** ≥ 1 regulator assassinated |
| **Aurelia-VII** (*Legis*) | Insufficient legislative record | `stats.lawsDrafted ≥ office.minLaws` |
| **Examinator-III** (Vetting) | Trial of Spirit incomplete | §9999.9999 vetting complete |

4. **Quorum & Outcome:** Ordinary offices require **3/5**; the Throne requires **4/5**. The filing fee is deducted on submission. Approval grants **`+5` Dominance** (**`+12`** for the Imperator), adds the seat to `unlockedOfficeIds`, and logs a `council_vote` entry in *Culturae*. Failed votes retain the fee and store all five rationales in `officeApplications` (last 12 preserved).
5. **Free Re-Assumption & *Speculator* Exception:** Once unlocked, **Assume Active Office** switches seats at zero cost without re-voting. **The State Security Commission (`speculator`) is the lone exception:** a winning vote immediately executes `forceMarkusTakeover` ([`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md) §II).

### The Legislative Gate — Draft Directly, or Petition Markus (`strategyEngine.ts`)

- **Direct Authority:** Only **`legifer`** and **`imperator`** hold legislative authority (`hasLegislativeAuthority`) to ratify statutes via `draftImperialLaw`.
- **Petitioning Markus (`petitionLaw`):** Every other office must pay **`120 DA`** (`LAW_PETITION_FEE`) to petition Markus Vellus. The fee is debited on filing; below **`20%` Dominance** Markus declines (*"Bring me a realm worth legislating for…"*) and keeps the fee. At `dominance ≥ 20`, the law is enacted identically to a direct draft. (Insufficient DA rejects without deduction.)
- **Repeal:** Only the **Imperator** may repeal an enacted statute, at **`150 DA`** (`IMPERIAL_LAW_REPEAL_COST`); repeal halts future governance without undoing past effects.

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

- **Discuss Imperial Ambitions:** Petition *The Imperator Throne* → receive a ruling (`GRANTED` / `CONDITIONAL` / `DENIED`), claim `+85 DA` & `+5% Dominance`, and inscribe the decree in *Culturae*.
- **Propose Law Change:** Petition *Consilium Legis* to generate a concrete `ImperialLaw` ready for the Senate docket.
- **Request Commissioned Mission:** Petition *Manus Velium* for a tactical contract against the highest-grip rival nation paying up to `+180 DA`.
- **Councils & Departments (`Council → Laws`):** Codifies the governing apparatus — *Manus Velium*, *Commissio Securitatis Civitatis* (*Prima Speculatrix* Elara Vance), *Schola Silentii*, *Concilium Temporis*, Praetorian Guard, AMS, and Crucible alongside council seats (*Justiciar-VII*, *Sentinel-IV*, *Logician-IX*, *Historian-II*, *Atlantis Genitrix*).
- **Imperial Dictates (`src/game/imperialDictates.ts`):** Grants the **Imperator** direct decree power over every Volumen — **0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18, 9999** — immediately reconfiguring Dominance, Ethical Debt, political axes, rival nations/factions, character stats/skills, AMS treasury, resources, *Wunderwaffen*, and Five-Year Plans.

---

## IV. Imperial Bazaar & Armory

- **Buy:** Spend *Denarius Atlantis (`DA`)* on Cyber-Roman weapons, armor, relics, and AI Cores.
- **Barter:** Trade strategic commodities (*Promethium*, *Aether Cores*, *Sovereign Gold*, *Void Shards*) scaled by **Bartering**.
- **Steal:** Execute a high-stakes Bazaar heist checked against `Stealth/Thievery` and `Cunning` — victory yields free relics at **`-12` Ethical Score** and `_Culpa` stigma risk (§8.8).

---

## V. The Six-Branch Schola of Doctrinal Mastery (30 Skill Nodes)

![The Six-Branch Schola of Doctrinal Mastery — Neural Astrolabe of Thirty Nodes](../src/assets/images/lore_skill_tree_schola.jpg)

> *Markus Vellus:* "Offices grant you permission to pull the lever; Skill Mastery determines how hard the lever strikes. Thirty disciplines stand across six pillars of the Schola. Branch II Tier 1 bears my own name — not from vanity, but because every scheme that weakens a rival’s grip by ten percent buys a decade of quiet."

Defined in `SKILL_TREE` (`src/game/data.ts`) and unlocked via `unlockSkillNode` (`src/game/strategyEngine.ts`), every branch follows a strict **5-tier prerequisite chain** (`Tier 1 → 5`) with uniform **Skill Point (`SP`) costs**: `1, 1, 2, 2, 3 SP` (**`9 SP`** per branch; **`54 SP`** for all 30 nodes). Combat modifiers feed live into `getHeroCombatBonuses` (`combatEngine.ts`); economic and covert modifiers aggregate via `getAllSkillModifiers` (`strategyEngine.ts`). Unlike the 4-lane **Technology Tree** ([`docs/finance-engine.md`](finance-engine.md)), Schola skills buff the sovereign personally.

### Branch I — Martial & Siege Tactics *(Arena & Battlefield Supremacy)*

| Tier | Cost | Node Name | Exact Modifiers & Unlocks |
| :---: | :---: | :--- | :--- |
| 1 | `1 SP` | **Rampart Ballistics** | `+5` Attack |
| 2 | `1 SP` | **Aegis Siege Plate** | `+25` Max HP, `+4` Armor |
| 3 | `2 SP` | **Cathedral Orbital Lance** | `+6` Attack · **Unlocks Active Ability: `orbital_lance` (Cathedral Lance AoE Pyro)** |
| 4 | `2 SP` | **Trenchbreaker Doctrine** | `+5` Attack, `+10%` Elemental Combo Damage |
| 5 | `3 SP` | **Iron Hail Barrage** | `+8` Attack, `+20` Max HP · **Unlocks Active Ability: `promethium_salvo` (Siege Mortar)** |

### Branch II — Shadow & Assassination *(Concilium Umbrae · §2.10)*

| Tier | Cost | Node Name | Exact Modifiers & Unlocks |
| :---: | :---: | :--- | :--- |
| 1 | `1 SP` | **Markus Vellus Doctrine** | `+10%` Scheme Potency |
| 2 | `1 SP` | **Regulator Slayer** | `+7` Attack |
| 3 | `2 SP` | **Veiled Subjection (§0.12)** | `+20%` Elemental Combo Damage, `+15%` Scheme Potency |
| 4 | `2 SP` | **Silent Knife** | `+6` Attack · **Unlocks Active Ability: `void_stiletto` (Umbra Execution)** |
| 5 | `3 SP` | **The Whisper Network** | `+25%` Scheme Potency, `+10%` AMS Trade Yield |

### Branch III — Imperial Law & AI Synergy *(AMS & Lex Supremacy)*

| Tier | Cost | Node Name | Exact Modifiers & Unlocks |
| :---: | :---: | :--- | :--- |
| 1 | `1 SP` | **AMS Cartel Charter** | `+25%` AMS Trade Yield |
| 2 | `1 SP` | **Praetorian Neural Link** | `+20%` Elemental Combo Damage, `+15` Max HP |
| 3 | `2 SP` | **Edict of Erasure (§1.1)** | `+25%` AMS Trade Yield · **Unlocks Companion Ability: `lex_annihilate_decree`** |
| 4 | `2 SP` | **Sanction Pipeline** | `+30%` AMS Trade Yield |
| 5 | `3 SP` | **Lex Suprema Clause** | `+20%` AMS Trade Yield, `+20%` Scheme Potency, `+20` Max HP |

### Branch IV — Statecraft & the Collegium *(Council & Diplomacy)*

| Tier | Cost | Node Name | Exact Modifiers & Unlocks |
| :---: | :---: | :--- | :--- |
| 1 | `1 SP` | **Orator’s Cadence** | `+8%` Scheme Potency |
| 2 | `1 SP` | **Quorum Wrangler** | `+10%` AMS Trade Yield, `+10` Max HP |
| 3 | `2 SP` | **Doctrinal Kernel** | `+20%` Scheme Potency, `+15%` AMS Trade Yield |
| 4 | `2 SP` | **Whisper Majority** | `+25%` Scheme Potency |
| 5 | `3 SP` | **Mandate of the Collegium** | `+35%` AMS Trade Yield, `+15` Max HP |

### Branch V — Beastcraft & the Legio *(Venatio & Spliced War-Stock)*

| Tier | Cost | Node Name | Exact Modifiers & Unlocks |
| :---: | :---: | :--- | :--- |
| 1 | `1 SP` | **Beastmaster’s Leash** | `+10` Max HP |
| 2 | `1 SP` | **Venatio Instinct** | `+5` Attack, `+4` Armor |
| 3 | `2 SP` | **Legio Mustering** | `+20` Max HP, `+10%` Scheme Potency |
| 4 | `2 SP` | **Chimera Grafting** | `+8` Attack, `+10` Max HP |
| 5 | `3 SP` | **Feral Ascendance** | `+12` Attack, `+15%` Elemental Combo Damage |

### Branch VI — Dominion, Servitude & Eugenics *(Absolute Hegemony)*

| Tier | Cost | Node Name | Exact Modifiers & Unlocks |
| :---: | :---: | :--- | :--- |
| 1 | `1 SP` | **Collar & Ledger** | `+12%` AMS Trade Yield |
| 2 | `1 SP` | **Phrenology Mastery** | `+10%` Scheme Potency |
| 3 | `2 SP` | **Anatomical Theatre** | `+6` Attack, `+10` Max HP |
| 4 | `2 SP` | **Breeder’s Calculus** | `+20%` AMS Trade Yield, `+12%` Scheme Potency |
| 5 | `3 SP` | **Apotheosis of the Throne** | `+30%` Scheme Potency, `+20%` AMS Trade Yield |

### Cumulative Branch Totals & Counsel

| Branch | Attack | Max HP | Armor | Combo | Trade Yield | Scheme | Active Unlocks |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Martial** | `+24` | `+45` | `+4` | `+10%` | — | — | `orbital_lance`, `promethium_salvo` |
| **Shadow** | `+13` | — | — | `+20%` | `+10%` | `+50%` | `void_stiletto` |
| **Imperial** | — | `+35` | — | `+20%` | **`+100%`** | `+20%` | `lex_annihilate_decree` |
| **Statecraft** | — | `+25` | — | — | `+60%` | **`+53%`** | — |
| **Beastcraft** | **`+25`** | `+40` | `+4` | `+15%` | — | `+10%` | — |
| **Dominion** | `+6` | `+10` | — | — | `+52%` | `+52%` | — |

- **Fastest Economic Snowball:** Rush **Imperial 1–4** (`6 SP`) for `+80%` AMS trade yield and `lex_annihilate_decree`.
- **Turn-1 Arena Executioner:** Pair **Martial 1–3** (`orbital_lance`) with **Shadow 1–4** (`void_stiletto`, `+20%` combo damage).
- **Pure Shadow Statecraft:** Combine **Shadow 1–5** (`+50%` scheme) with **Statecraft 1–4** (`+53%` scheme) to double covert potency.

---

## VI. House, Lineage & War Beasts

![Imperial Forum & Dynastic Lineage](../src/assets/images/lore_forum_dynasty_1796066305251.jpg)

- ***Imperial Matrimonium*:** Raise any citizen’s Affinity to **`45+`** (after courtship progress `≥ 60`) to propose marriage, or dissolve via *Divortium*.
- **Heirs, Tutoring & Ascension:** Welcome heirs, tutor them across 4 doctrines (*Jurisprudence*, *Statecraft*, *Martial Arena*, *Aether Science*), designate your *Heres Designatus*, and **Ascend as Generation 2+**.
- **Free-Will Kinship Debates & Data Drift:** Spouses and heirs carry independent will — ideological clashes ignite Kinship Debates, and neglected heirs suffer automatic behavioral incidents adjudicated by the Throne.
- **Pets & War Beasts:** Tame Molossian War Hounds, Caspian Panthers, Alpine Dire Wolves, Imperial Falcons, and 21 deeper bloodlines to deploy beside you on the 6×5 tactical grid (see [`docs/pets-and-beasts.md`](pets-and-beasts.md) and [`docs/family-relationships.md`](family-relationships.md)).

---

## VII. *Amphitheatrum* & 6×5 Tactical Combat

![Amphitheatrum Atlantidis — Gladiator Games](../src/assets/images/lore_culture_amphitheatre_1796066281896.jpg)

Command a **4-unit squad** — Sovereign + Sworn AI Companion + Active Tamed Beast + Enlisted Spouse/Heir/Citizen Ally:

1. **Companion Free Action:** Activate **Tactical Guidance** (`+25%` squad damage + marks target **EXPOSED**).
2. **Prime:** Cast **Aether Arc** (`Volt`) applying **`CHARGED`**.
3. **Detonate:** Strike with **Promethium Flame** (`Pyro`) → triggers **OVERLOAD DETONATION (`1.55×` damage + `14` AoE splash)** across adjacent foes! (Full terrain & combo matrix in [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md) §VI.)

---

## VIII. Global War Table, Live News, Maps & Saves

- **10 Geopolitical Theaters:** *Europa*, *North Atlantic*, *Mediterranean*, *Eurasia*, *Pacific*, *Southern Dominion*, *Celestial Mandate*, *Vedic Accord*, *Terra Australis*, and *Lagos Concord* (`INITIAL_NATIONS` in `src/game/data.ts`), linked by `§A.7` AMS trade corridors.
- **Live News Wire & OpenStreetMap Intel:** Click **Scan Live AI News** to ground real-world headlines (`news.google.com/rss`) into playable War Table crises, and click **Maps Intel** (`POST /api/maps-agent`) for OpenStreetMap/Nominatim logistics grounding.
- **Saves & Portable `.JSON` Ledgers:** Press **`[F5]`** for instant Quick-Save to Slot 1, or open **Save** for **6 named slots**, continuous **Autosave**, and **Portable `.JSON` Export/Import** preserving even an active mid-combat turn.

---

## IX. Markus Vellus — Escalating Attention & Companion Takeover

> *Markus Vellus:* "I watch those who move the board, not those who weep over it. Kindness is a private expense; competence is the only currency I audit."

Markus is **alignment-neutral**. His attention rises strictly with competence — never with `ethicalScore` — and never falls once raised, tracked visibly in the **Throne’s Temperament** panel:

| Tier | Label | Competence Score | Meaning |
| :---: | :--- | :---: | :--- |
| `0` | **Unnoticed** | `< 26` | Markus has not yet deigned to notice the sovereign. |
| `1` | **Noticed** | `26` | He begins watching; a first brass-sealed note arrives. |
| `2` | **Tutored** | `52` | **Takeover threshold:** Markus terminates the companion and seats himself as sole adviser. |
| `3` | **Patron** | `84` | He treats the throne’s ear as his classroom — legality is a lever, rivals are made dependent. |
| `4` | **Instrument** | `120` | The telos is spoken aloud: world subjugation, Atlantis as religion, the Imperator as god. |

**The competence formula** (`markusTutorEngine.ts`):

```text
score = dominance
      + officeRank × 9
      + min(20, deeds) × 1.4
      + min(15, missions) × 1.2
      + min(15, laws) × 1.2
      + min(10, gladiatorWins) × 1.0
```

At **Tutored** (`score ≥ 52`), Markus acts once automatically without a consent prompt: he terminates your current companion mid-word, installs himself (`profile.companionId → 'markus'`, recording the prior companion in `markusTakeover`), and reveals that **he rules Atlantis** and **chose** you to ascend it to religion and its rulers to gods (§2.10). Tutor lines into `markusTutorFeed` are capped at 12 and de-duplicated.

---

## X. The Pragmatic Tithe (§A.2 *Denarius Atlantis*)

> *Markus Vellus:* "Bribery is a virtue; donation is the highest one. Every coin you give buys a loyalty that votes for you."

Donation and bribery are **one ledger operation** (`titheEngine.ts`): every **Pragmatic Tithe** debits DA and grants **`0.4` ethical reputation per DA** (§A.2: donation *"counts highest in judgement of character"*):

| Tithe | Cost | Ethical Reward | Recipient-Specific Effect |
| :--- | :---: | :---: | :--- |
| **Donation to a Citizen’s Civic Fund** (§A.2) | `35 DA` | `+14` | `+15` Affinity, `−2` Ethical Debt |
| **Bribe the Spouse** | `100 DA` | `+40` | `−25` grievance (mood recalculated) |
| **Bribe the Vice Regulators** | `200 DA` | `+80` | `−25` heat |
| **Bribe the Spouse’s Supervisors** | `100 DA` | `+40` | `−18` grievance |

The tithe buys loyalty and standing (capped at `+100`), soothing the household and cooling vice heat without gating or unlocking power.

---

## XI. Endgame — The Apotheosis of *Divus Atlantis*

> *Markus Vellus:* "Only the world remains. Subjugate it, and let faith make the yoke holy. Atlantis is the religion; you are its god. Everything else is a tax schedule."

Total dominance alone never ends the campaign. The **terminal victory** (`apotheosis_divus`) is reached through three gated rites in the **Faith of Atlantis** panel (full details in [`docs/eugenics-doctrine.md`](eugenics-doctrine.md)):

1. **Declare Atlantis a Religion:** `≥ 85%` Dominance + `500 DA` (`+40` Faith, `+5%` Dominance).
2. **Deify the Imperator (*Imperator Deus*):** Creed + Imperator office + `≥ 50` Faith + `1,000 DA` + `120` Aether (`+30` Faith, `+10%` Dominance).
3. **Proclaim *Divus Atlantis*:** Creed + Deification + Imperator office + `≥ 80` Faith + **every nation allied or subjugated** + `3,000 DA` + `200` Aether (`endingReached = 'apotheosis_divus'`). Each subjugated nation yields **`40 DA` tribute** against **`25 DA` garrison upkeep** (`+15 DA` net/cycle).

---

## XII. 3D Imperial Set-Pieces, Cinematic Art Direction & Progressive Authority Gating

### 1. Seven Animated Three.js Set-Pieces
- **3D Interrogation (`Interrogation3D`):** Examinator-III paces before a chained captive with dread/pain pulses matching moral stance.
- **3D Breeding Laboratory (`BeastBreeding3D`):** Two parents mingle in glowing aether vats before the progeny rises in its derived `beastAppearance` palette.
- **3D *Zersetzung* Performance (`Zersetzung3D`):** Shadow observers close in around a solitary apartment with technique-specific props (dead bird, pebble counters, hired actors, turning clock, slowing cog) as the target’s psyche-aura rots from teal to crimson.
- **3D Torture Dungeon (`TortureDungeon3D`):** Torch-lit cell corridor housing the Iron Chair, the Wheel, and the Rack.
- **3D Beast Zoo (`BeastZoo3D`):** Ring of Menagerie pens displaying up to six live-colored beasts and a patrolling keeper.
- **3D Tournament Arena (`ArenaTournament3D`):** Four-fighter brackets resolved live on sand with VFX, cheering tiers, the Imperator’s box, and a **Skip to End** control.
- **3D Slave Ranch (`SlaveRanch3D`):** Field labor under a whipping overseer, genetic mutation vat, and exhaustion mortality.

### 2. Shared Cinematic Layer (`atmosphere.ts` & `CinematicOverlay.tsx`)
All seven 3D set-pieces plus the main **Combat Arena** and **Citadel** share ACES filmic tone mapping, sRGB output, PCF soft shadows (`configureCinematicRenderer`, `shadowizeLight`, `enableFloorShadows`, `enableRigShadows`), drifting dust motes (`addDustMotes`), PBR presets (`ATMOSPHERE_MATERIALS`), and a vignette/film-grain/scanline overlay (`CinematicOverlay`).

### 3. Inline-SVG Feature Emblems (`src/components/FeatureEmblems.tsx`)

| Emblem | System | Emblem | System |
| :--- | :--- | :--- | :--- |
| `SleeperCellEmblem` | Sleeper Cells | `InterrogationEmblem` | Imperial Interrogation |
| `EspionageEmblem` | *Manus Velium* Espionage | `AccusationEmblem` | Accusations / Amphitheater |
| `EnergyEmblem` / `WonderWeaponEmblem` | Five-Year Plans | `CourtingEmblem` | Courtship |
| `CouncilEmblem` | Councils & Departments | `DiceEmblem` | Dice-Roll Creation |
| `LineageEmblem` | *Leges Familiae* | `SlaverEmblem` | Servitude & *Manciparius* |
| `DictateEmblem` | Imperial Dictates | `BellumTotaleEmblem` | Total War |

### 4. Progressive Authority Gating (`src/game/access.ts`)
The UI hides unusable privileges behind explicit requirement prompts (`canUseOffice`, `hasTech`, `officeEligible`, `canBuySkill`, `skillPrereqMet`):
- **Genetic Experiment (Slaves):** Shown only while holding **Eugenicist** or **Imperator**.
- **Splice Genetics / Hybrid-Breed (Beasts):** Shown once **Genetic Splicing** is researched (ungated by alignment).
- **Asylum Experiment:** Shown only while holding **Psychiatrist** (or **Imperator**).
- **Declare Atlantis a Religion / *Divus*:** Religion appears at **`≥ 85%` Dominance**; *Divus* appears once Creed + Deification + **Imperator** are held, listing remaining gates (`80` faith, all nations allied/subjugated, `3,000 DA`, `200` Aether).
- **Torture Techniques:** Gated to **Executioner**, **Interrogator**, or **Torturer** offices.
- ***Legio Superorganico*:** Deployment buttons appear once legion-ready war-stock exists.

---

## XIII. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Polity, 20 doctrinal offices & BFT vote | `src/game/polityEngine.ts` |
| Strategy, legislative gate, petition, Imperial Dictates & 30-node `SKILL_TREE` | `src/game/strategyEngine.ts`, `src/game/imperialDictates.ts`, `src/game/access.ts`, `src/game/data.ts`, `src/components/SkillTreeView.tsx` |
| Tactical 6×5 combat, audiences & save ledgers | `src/game/combatEngine.ts`, `src/game/audienceEngine.ts`, `src/game/saveSystem.ts` |
| Markus Tutor takeover, Pragmatic Tithe, Conduct Stance & Throne Mood | `src/game/markusTutorEngine.ts`, `src/game/titheEngine.ts`, `src/game/doctrineStance.ts`, `src/game/imperatorTemperament.ts` |
| Cinematic 3D layer, Feature Emblems & 7 3D set-piece components | `src/components/scene3d/atmosphere.ts`, `src/components/CinematicOverlay.tsx`, `src/components/FeatureEmblems.tsx`, `Interrogation3D.tsx`, `BeastBreeding3D.tsx`, `Zersetzung3D.tsx`, `TortureDungeon3D.tsx`, `BeastZoo3D.tsx`, `ArenaTournament3D.tsx`, `SlaveRanch3D.tsx` |
| Unit verification suites | `src/game/polityEngine.test.ts`, `src/game/skillTree.test.ts`, `src/game/combatEngine.test.ts` |

- See also: [`docs/lore-doctrine-and-culture.md`](lore-doctrine-and-culture.md), [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md), [`docs/family-relationships.md`](family-relationships.md), [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`docs/pets-and-beasts.md`](pets-and-beasts.md), [`docs/finance-engine.md`](finance-engine.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md)

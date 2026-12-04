# Complete Gameplay Manual & Illustrated Walkthrough Examples

![Global War Table & Imperial Strategic Map](../src/assets/images/map_backdrop_1796062838102.jpg)

This manual covers every playable theater, economy mechanic, audience system, family simulation, combat rule, and save/load workflow in **Lex Atlantis: Imperium**, complete with worked gameplay examples.

---

## 1. Citizen Creation & Moral Spectrum (`-100` Evil to `+100` Good)

![Imperial Citizen Sovereign](../src/assets/images/portrait_citizen_hero_1796062837927.jpg)

From the Title Screen, click **Customize Citizen** to forge your sovereign identity:

- **Gender & Titles:** Choose **Male** (*Dominus / Imperator Atlantis*) or **Female** (*Domina / Imperatrix Atlantis*). Titles, council forms of address, and dynasty records dynamically match your choice.
- **Archetype & House Sigil:** Select one of four archetypes — *Shadow Arbitrator*, *Imperial Tactician*, *Merchant Magnate*, or *Aether Inquisitor* — and claim a heraldic House Sigil (*Aquila*, *Eclipse*, *Scales*, or *Trident*).
- **Sworn AI Companion:** Bind *Sentinel-IV* (tactical & security), *Justiciar-VII* (jurisprudence & ethics), or *Logician-XII* (macro-strategy & systems).
- **2 Defining Traits:** Combine traits such as *Ascetic Jurist*, *Silver-Tongued*, *Shadow-Fingered*, *Ruthless Machiavellian*, or *Benevolent Steward*.
- **6 Core Attributes:** `Might (MGT)`, `Agility (AGI)`, `Intellect (INT)`, `Charisma (CHA)`, `Cunning (CUN)`, `Resilience (RES)`.
- **6 Civic Skills:** `Brawling`, `Stealth/Thievery`, `Persuasion`, `Bartering`, `Forging`, `Jurisprudence`.

### Worked Example — Two Contrasting Builds
| Build | Traits | Starting Ethics | Playstyle & AI Companion Stance |
| :--- | :--- | :--- | :--- |
| **Valeria Aurelia** *(Female Arbitrator)* | *Ascetic Jurist* + *Silver-Tongued* | `+22` (Principled) | Excels in BFT Council votes, formal Audiences, diplomacy, and high-affinity marriages. Companion motivates honorable sovereignty. |
| **Cassius Umbra** *(Male Inquisitor)* | *Shadow-Fingered* + *Ruthless Machiavellian* | `-35` (Ruthless) | Excels in Bazaar theft, Manus Velium blackmail, assassination writs, and intimidation. Companion encourages calculated ruthlessness without lecturing. |

---

## 2. Polity Theater: Mission 1 Vetting (`§9999.9999`) & the 8-Rank Ascent

![Basilica of Precedent — Doctrinal Offices](../src/assets/images/lore_doctrine_basilica_1796066279679.jpg)

Every campaign opens in the **Polity** theater across six visually illustrated Neo-Roman districts:

1. **Mission 1 — Trial of Spirit (`§9999.9999`):**
   - Answer **Examinator-III’s** 3 doctrinal inquiries (Ethical Confrontation, Doctrinal Understanding, Loyalty Inquiry).
   - Step into **Gladiatorum Sodalitas** under *Regula Octava* ("If this is your first time, you have to fight") and win your initiation bout.
   - **Reward:** Promotion from *Civis Aspirans* → **Civis Atlantis** + permanent deed recorded in *Concilium Culturae*.
2. **The 8-Rank Ascent (5-Seat BFT Council Elections):**
   - Petition the 5-seat autonomous AI Council to climb the original eight-rung ascent:
     `Civis Aspirans` → `Civis Atlantis` → `Vetting Agent` → `Legifer` → `Consiliarius Ethicorum` → `Consiliarius Integritatis` → `Custos Umbrae` → **Imperator / Imperatrix Atlantis**.
   - Each seat weighs your Dominance, Ethical Alignment, Denarii backing, and your sworn oath statement in a Byzantine Fault-Tolerant supermajority vote.
   - **Beyond the ascent:** the full ladder (`DOCTRINAL_OFFICES` in `src/game/polityEngine.ts`) defines **18 doctrinal offices**. Alongside the main climb sit specialist branches — *Executioner*, *Interrogator*, *Torturer*, *Debt Collector*, *Scientist*, *Secret Agent*, *Archivist*, *Diplomat*, *Psychiatrist*, and *Eugenicist* — each unlocked by its own prerequisite office and required for that office's gated actions.
3. **Autonomous Multi-Agent Polity (`§4.4 Lex Cooperationis`):**
   - Click **Advance Polity Tick** (or toggle Auto-Simulate) to watch autonomous human and AI citizens execute real missions, forge alliances, trade, and log events in the Polity Chronicle.
   - Interact with any citizen directly: **Donate Dinarii**, **Swear Civic Bond**, **Lobby / Manipulate**, **Extort**, **Pickpocket**, or **Challenge to Under-Forum Alley Brawl**.
   - If `_Schuld` or `_Culpa` accumulates, perform the **Purgatio Ritual** to cleanse ethical stigma.

---

## 3. Council Theater & Imperial Audience Hall

![Shadow Chancellor Markus Vellus](../src/assets/images/portrait_markus_vellus_1796062837862.jpg)

Inside **Council → Imperial Audience Hall**, you can formally petition **5 Imperial Authorities**:

| Presiding Authority | Speaker | Clause | Specialty |
| :--- | :--- | :--- | :--- |
| **The Imperator Throne** | Imperator Aurelian Prime | `§0.1` | Grand ambitions, patronage stipends, supreme edicts, and top-bounty commissions |
| **Consilium Legis** | Arch-Legifer Cassian Varo | `§3.2` | Lex Atlantis law amendments, constitutional clauses, judicial enforcement ops |
| **Consilium Ethicorum** | Magistra Livia Veritas | `§M.11` | Dual Ethics reforms, synthetic citizenship rights, diplomatic defense missions |
| **Consilium Integritatis** | Prime Auditor Nexus-IX | `§4.4` | BFT governance audits, Aether Sanctuary upgrades, defensive siege commissions |
| **Manus Velium** | Shadow Chancellor Markus Vellus | `§13.6` | Shadow hegemony, veiled Corpus Externum laws, covert assassination contracts |

### Three Audience Agendas — Worked Example
1. **Discuss Imperial Ambitions:** Petition *The Imperator Throne* for patronage → Receive an in-character ruling (`GRANTED` / `CONDITIONAL` / `DENIED`), claim `+85 Dinarii` & `+5% Dominance`, and inscribe the audience in Culturae.
2. **Propose Law Change:** Petition *Consilium Legis* to shield autonomous AIs from foreign audits → Generates a concrete **`ImperialLaw`** (e.g., *§16.4 Imperial Amendment of Sovereign Leverage*) that you place directly onto the Senate legislative docket with 1 click!
3. **Request Mission:** Petition *Manus Velium* for a covert contract → Issues a playable **Commissioned Mission** targeting the highest-grip rival nation with up to `+180` bonus Dinarii, complete with a **Deploy Directly into Commissioned Mission** button!

---

## 4. Imperial Bazaar, Forging & Skill Tree

- **Buy:** Spend *Denarius Atlantis (DA)* on Cyber-Roman weapons, armor, relics, and AI Cores.
- **Barter:** Trade raw strategic resources (*Promethium*, *Aether Cores*, *Sovereign Gold*, *Void Shards*) using your **Bartering** skill.
- **Steal:** Attempt a high-stakes stealth heist checked against your **Stealth/Thievery** and **Cunning** stats—succeeding yields free relic gear at the cost of Ethical Score (`-12`) and potential `_Culpa`.
- **Forge & Skill Tree:** Craft masterwork relics in the Armory and invest Skill Points across Jurisprudence, Shadowcraft, and Martial trees.

---

## 5. House & Lineage: Marriages, Heirs, Family Debates & War Beasts

![Imperial Forum & Dynastic House](../src/assets/images/lore_forum_dynasty_1796066305251.jpg)

Open **Polity → House & Lineage** to build a multi-generational dynasty:

- **Imperial Matrimonium:** Raise any citizen’s Affinity to **`45+`** via civic interactions, then propose marriage (or dissolve via *Divortium*).
- **Heirs & Tutoring:** Welcome children into your house, tutor them across 4 doctrines (*Jurisprudence*, *Statecraft*, *Martial Arena*, *Aether Science*), designate your *Heres Designatus*, and **Ascend as Generation 2+** to inherit house prestige and continue the lineage!
- **Free-Will Family & Real-Life Arguments:** Ask your spouse or adult child to accompany you into battle. Because they possess autonomous free will, high-affinity allies enthusiastically join your combat squad—while ideological or ethical clashes cause refusals and ignite **household debates** over *Politics*, *Money*, *Morality*, or *Mission Risk* that you must mediate through branching choices.
- **Children Misbehave on Their Own:** Heirs act by character and upbringing — a rebellious, neglected child of a cruel house will stray, while devoted, well-tutored children of a principled sovereign rarely do. Misbehavior opens a **Child Misbehavior** incident: as **Imperator** you alone decree (forgive, discipline, tutor, or punish publicly); below the throne, the **Imperator dictates a sentence** you may reason against, bribe, or obey (even harsher than ordered).
- **Pets & Wild Beasts:** Adopt or tame a **Molossian War Hound**, **Caspian Arena Panther**, **Alpine Dire Wolf**, or **Imperial Hunting Falcon** to deploy beside you on the tactical battlefield.

---

## 6. Roman Gladiator Games & 6×5 Tactical Combat

![Amphitheatrum Atlantidis — Roman Gladiator Games](../src/assets/images/lore_culture_amphitheatre_1796066281896.jpg)

Launch **Polity → Gladiator Games** (*Amphitheatrum Atlantidis*) or any **War Table / Commissioned Mission** to command a turn-based 6×5 battlefield:

- **Full 4-Unit Squad:** Your Citizen Hero + Sworn AI Companion + Active Tamed Wild Beast + Enlisted Free-Will Spouse/Child/Citizen Ally!
- **Terrain & Positioning:** Seize **High Ground Ramparts** (`+25%` damage, `+1` range), duck behind **Cathedral Ruins** (`-30%` ranged damage), trap foes in **Promethium Oil Trenches** (`OILED`), and flank adjacent to allies (`+35%` Flanking Strike).
- **Worked Elemental Combo Example:**
  1. Turn 1: Your **AI Companion** activates **Tactical Guidance** (free action: `+25%` squad damage + marks the *Caspian Arena Lion* as **EXPOSED**).
  2. Turn 1: Hero casts **Aether Arc** (`Volt`) applying `CHARGED` to the Lion.
  3. Turn 1: Tamed Panther or Hero strikes with **Promethium Flame** (`Pyro`) → Detonates **OVERLOAD DETONATION (`1.55×` damage + `14` AoE splash)** across adjacent gladiators!

---

## 7. Global War Table, Live Geopolitical News & Save/Load Ledger

- **10 Geopolitical Theaters:** Manage diplomacy, trade corridors (`§A.7` 5% tax to the AMS Treasury), alliances, shadow schemes, and sieges across *Europa*, *North Atlantic*, *Mediterranean*, *Eurasia*, *Pacific*, *Southern Dominion*, *Celestial Mandate (China)*, *Vedic Accord (India)*, *Terra Australis (Australia)*, and *Lagos Concord (Nigeria)* — ten nations in `INITIAL_NATIONS` (`src/game/data.ts`).
- **Live Geopolitical News Parsing:** Click **Scan Live AI News** to ground real-world AI regulation headlines via the model-agnostic RSS news wire (`news.google.com/rss`) into fictional theater crises, then deploy imperial countermeasures to slash enemy Regulatory Grip.
- **OpenStreetMap Strategic Intel:** Click any nation’s **Maps Intel** button (or open `Envoy → Maps Intel`) for real-world port, capital, and logistics corridor grounding via OpenStreetMap (Nominatim) + your active LLM (`POST /api/maps-agent`).
- **Multi-Slot Save & Load System:** Press **`[F5]`** for instant Quick-Save to Slot 1, or click **Save** (Top HUD / Pause Menu / Title Screen `Load Ledger`) to manage **6 named slots**, continuous **Autosave**, and **Portable `.JSON` Export/Import** that preserves everything—even an active mid-combat turn!

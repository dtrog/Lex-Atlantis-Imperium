# Lex Atlantis: Imperium — Complete Campaign Manual & Schola Skill Tree

> **Codex Classification:** Volumen IV (*Iuribus et Muneribus*) · Volumen 9999 (*Volumen Ultima Initii*) · Full Campaign & Schola Operations Manual
> **Principium:** *"Cum in Imperium Atlantidis acceptus eris, te ipsum probare debes."* — §9999.9999 *(Before you rule Atlantis, you must prove yourself under the Trial of Spirit.)*  
> **Archival Seal:** *Field manual compiled by the Chancery of Markus Vellus, Magister Umbrae (§2.10)*

![Global War Table & Imperial Strategic Map](../src/assets/images/map_backdrop_1796062838102.jpg)

> *Markus Vellus:* "Every aspirant asks the same question at the Basilica steps: how do I rise from an unvetted *Civis Aspirans* to the Sovereign Throne without dying on the sand or bankrupting my house? Below sits the complete operational manual across the **5-Stage Guided Campaign Loop**, the **22 doctrinal offices**, the 5-seat BFT (Byzantine Fault-Tolerant) office vote, the 30-node Schola Skill Tree, **`CombatArena3D`** — the real-time Amphitheatrum show and the 3D turn-based AP missions outside it — unified **2D + 3D character galleries**, audience agendas, the Pragmatic Tithe, and the exact competence formula by which this Chancery measures whether you are worth promoting."

---

## I. Citizen Creation & the Moral Ledger (`-100` to `+100`)

![Imperial Citizen Sovereign — Ordo Operans](../src/assets/images/portrait_citizen_hero_1796062837927.jpg)

From the Title Screen, select **Customize Citizen** to forge your sovereign record:

- **Gender & Imperial Titles:** Choose **Male** (*Dominus / Imperator Atlantis*) or **Female** (*Domina / Imperatrix Atlantis*); council forms of address and dynastic records adapt dynamically.
- **Archetype & House Sigil:** Choose among four archetypes — *Shadow Arbitrator*, *Imperial Tactician*, *Merchant Magnate*, or *Aether Inquisitor* — and claim your House Sigil (*Aquila*, *Eclipse*, *Scales*, or *Trident*).
- **Sworn AI Companion (Provisional Chancery Construct):** Bind *Sentinel-IV* (tactical & security), *Justiciar-VII* (jurisprudence & ethics), *Logician-XII* (macro-strategy & systems), or **Markus Vellus** (alignment-neutral shadow counsel). Each AI construct is dispatched provisionally by Markus's Chancery; once your competence reaches the **Tutored** tier (`52+`) or you assume `speculator`, Markus terminates the construct mid-word, locks the companion selector, and seats himself as your sole adviser (§IX). The BFT and council seats carry their own serials — e.g. companion *Logician-XII* vs the Audit seat *Logician-IV* and council seat *Logician-IX*; companion *Justiciar-VII* vs the Ethics seat *Justiciar-Prime* — each is its own construct. The three bodies are distinct: audience authorities (`audienceEngine.ts`), `Council → Laws` department seats (`departments.ts`), and the five BFT office voters (`polityEngine.ts`); where a companion and a department seat share a serial (*Sentinel-IV*), they remain separate constructs.
- **2 Defining Traits & Playable Stat Floors:** Pair traits such as *Ascetic Jurist*, *Silver-Tongued*, *Shadow-Fingered*, *Ruthless Machiavellian*, or *Benevolent Steward*. Starting rolled `intellect` and `charisma` are floored at `>= 5` (`PLAYABLE_INTELLECT_FLOOR` / `PLAYABLE_CHARISMA_FLOOR` in `attributes.ts`) so no character roll can permanently soft-lock Courtship or Rank 3+ offices. Raw dice and late-game thresholds live behind an expandable **Advanced Attributes & Dice** toggle.
- **6 Core Attributes + Luck:** `Might (MGT)`, `Agility (AGI)`, `Intellect (INT)`, `Charisma (CHA)`, `Cunning (CUN)`, `Resilience (RES)`, and **Fortune (`LCK`, the seventh rolled stat)** — Luck tilts household discipline-backfire and adultery-discovery rolls by **2.5% per point**, capped at **±10%** (see [`docs/family-relationships.md`](family-relationships.md) §II.4).
- **6 Civic Skills:** `Brawling`, `Stealth/Thievery`, `Persuasion`, `Bartering`, `Forging`, `Jurisprudence`.

### Worked Example — Two Contrasting Sovereign Builds

| Build | Traits | Starting Ethics | Strategic Playstyle & Standing |
| :--- | :--- | :---: | :--- |
| **Valeria Aurelia** *(Female Arbitrator)* | *Ascetic Jurist* + *Silver-Tongued* | `+22` *(Unaligned)* | Dominates BFT Council votes, formal Audiences, Reform infiltration, and high-affinity marriages. High standing buys pleb trust and access. |
| **Cassius Umbra** *(Male Inquisitor)* | *Shadow-Fingered* + *Ruthless Machiavellian* | `-35` *(Ruthless)* | Excels at Bazaar theft, *Manus Velium* blackmail, assassination writs, and deterrence. Low standing draws pleb stigma and scrutiny — never a lock on power. |

Starting ethics come from `computeMoralCompass` (trait weights + rolled stats + sigil + companion), so the two builds above assume the stated traits with specific sigil/companion/stat picks; the emitted labels are *Righteous* / *Ruthless* / *Unaligned* (`moralStanceLabel`, ±30 thresholds — +22 is Unaligned).

![Imperatrix Sovereign — Ascending the Doctrinal Ladder](../src/assets/images/portrait_imperatrix_heroine.jpg)

### Ethics Is Reputation, Not a Gate (§M.7 & §0.5)

The `-100…+100` ethical score is **pleb-facing reputation**, not a power lever. Under §M.7 the *Codex Morum* is *voluntary and subordinate to Lex Atlantis*; under §0.5 no ethical scaffold may override the Imperator:

- **Nothing is locked behind virtue or cruelty:** Ruthless `CombatArena3D` duels, *Supplicium* spectacles, ruthless deeds, and tyrannical laws remain open to any sovereign; the arena grants no spectacle bonus for moderation and no "heroism" payout for a clean victory (while *Ludi Cursus* remains non-combat racing).
- **Ethical debt still bites:** It feeds §8.6 stigma (`_Schuld` / `_Culpa`), pleb unrest, the Ethics seat’s veto at office investiture, and `codex_infamiae_exile` at dominance `< 85`.
- **Conduct drives the realm:** Foreign doctrine follows the tyranny axis (`doctrineStance`: `tyranny ≥ 25` → **Terror**, otherwise **Reform**), and Imperial Suspicion accrues from tyranny and anti-Throne conduct, never from a low ethical score.
- **Alliances are commerce:** Treaties cost a flat **`150` Denarius Atlantis (`DA`)** regardless of moral character, and the Imperator’s temperament never softens from a sovereign’s private virtue.

---

## II. The 5-Stage Guided Campaign Loop, Trial of Spirit (§9999.9999) & Office Ascent

```mermaid
flowchart LR
  S1[Stage 1 · vetting\n4 Inquiries + Regula Octava] --> S2[Stage 2 · citizen\n20% Dom · Alley Brawl · Vetting Agent]
  S2 --> S3[Stage 3 · magistrate\nWar Table · Council · 3D Arena]
  S3 --> S4[Stage 4 · domus\n2D+3D Spouse & Heirs · Ludi Cursus]
  S4 --> S5[Stage 5 · hegemon\nSwarms · Wunderwaffen · Divus]
```

![Lex Atlantis — 5-Stage Guided Campaign Flow](../src/assets/images/diagram_progression_flow.jpg)

Campaign progression is a decree of the Chancery, not a mood: standing is recalculated whenever the archive is reopened, the objectives panel names the next lawful step, and the gates refuse to show a seat whose hour has not yet come. The stages below are the law of that ascent. (*Theater* throughout this manual means a screen of the Chancery interface; a nation is a theater only in the field, never in the menu.)

| Stage | Trigger Threshold | Unlocked Top Theaters & Polity Sub-Tabs | Core Focus |
| :--- | :--- | :--- | :--- |
| **1. `vetting`** | `!vetting.completed` (`18%` Dom) | `Vetting — Trial of Spirit`, `Codex` (0 sub-tabs) | Answer Examinator-III's **4 inquiries** & win *Regula Octava* in `CombatArena3D` |
| **2. `citizen`** | `vetting.completed` (`20%` Dom) | `Polity` (`Overview`, `Citizens`, `Offices`, `Chronicle`), `Skills`, `Armory`, `Codex` | Spend Skill Points, equip gear, fight an **Alley Brawl** (`CombatArena3D`), claim **Vetting Agent** |
| **3. `magistrate`** | `Rank >= 2` or `Dom >= 26` or `Cycle >= 3` | + `War Table`, `Council`, `3D Imperium`, Polity `Arena` | Build Power Plant, open Research & Trade, petition Laws, launch 3D AP Sieges / Assassinations and the real-time Gladiator Games |
| **4. `domus`** | Courtship, Spouse, Heirs, `Rank >= 3`, or `Dom >= 28` | + Polity `House & Lineage`, `Ludi Cursus` non-combat racing | Court & wed Spouse, register & tutor Heirs (**2D + 3D Character Cards**), train War Beasts |
| **5. `hegemon`** | `Rank >= 4` or `Dom >= 45` or high shadow/imperial seat | + `Swarms` (`Swarm Board`, `Culturae`), *Wunderwaffen*, *Eugenics*, *Insane Asylum*, *Legio Superorganico*, *Faith*, *Servitude*, *Vice*, and the *News Wire* | Command BFT Swarms, *Zersetzung*, *Torture*, and ascend to *Imperator* / *Divus* under §2.10 |

> *Marginalia (mechanical):* `deriveProgressionStage(campaign)` (`src/game/progressionGuide.ts`) is recomputed on every save load (`saveSystem.ts`); `CampaignObjectivesPanel` / `getGuidedNextStep` spotlights the immediate next action. Two gating classes: stage-locked tabs, sub-tabs and actions are omitted from the DOM, while resource- or context-invalid actions render disabled with a reason.

![Examinator-III — Presiding Over the Trial of Spirit (§9999.9999)](../src/assets/images/portrait_examinator.jpg)

![Basilica of Precedent — Seat of the Five-Seat BFT Council](../src/assets/images/lore_doctrine_basilica_1796066279679.jpg)

1. **Stage 1 — Trial of Spirit (§9999.9999):** Answer **Examinator-III's 4 inquiries** (`VETTING_INQUIRIES`: *Ethical Confrontation*, *Doctrinal Understanding*, *Loyalty Inquiry*, *Moral Character*), then step into ***Gladiatorum Sodalitas*** under *Regula Octava* and triumph in **3D Turn-Based AP Combat (`CombatArena3D`)**. **Docket Variants:** `generateVettingInquiries` alternates each pillar between the base docket and a variant docket, so the questions (and their ethical shifts — base `+12/+2/−14`, variant `+14/+3/−16` on *Moral Character*) vary by campaign seed; only *Moral Character* accepts multiple aligned answers. **Reward:** each newly passed inquiry pays **`+25 DA`**; completing the Trial promotes *Civis Aspirans* → **Civis Atlantis**, granting **`+120 DA`, `+1` Skill Point, `+2%` Dominance** (landing cleanly at **`20%` Dominance**) and a *Concilium Culturae* inscription.
2. **Office Ladder (22 Doctrinal Offices):** Climb from Rank 0 (*Aspirans*) and Rank 1 (*Civis*) through specialized magistrate posts to Rank 7 (**Imperator / Imperatrix** — the visible sovereign mantle steered by Markus Vellus under §2.10). The complete dossier matrix is tabulated below the stage list.
3. **Autonomous Multi-Agent Polity (§4.4):** Interact directly with **21** living human and AI citizens — **Donate Denarii**, **Swear Civic Bond**, **Lobby / Manipulate**, **Extort**, **Pickpocket**, or challenge to an **Under-Forum Alley Brawl** (`CombatArena3D`). Every citizen, candidate, subject (`slaves[]`, `prisoners[]`, `asylumInmates[]`, `operatives[]`), spouse, and heir displays both a 2D portrait (`characterPortraits.ts`) and a live `<CharacterStage3D />` model.

### The 22-Office Dossier Matrix (`polityEngine.ts`)

Each office's dossier is the authoritative contract: prerequisite seat, minimum Dominance / drafted Laws / completed Operations, filing fee, Maximum Ethical Debt, alignment requirement, and passive bonuses. **Operations** means `siegesWon + regulatorsAssassinated + schemesExecuted`; it is distinct from Markus's `autonomousMissionsCompleted` civic-mission metric. The partial office tables elsewhere in the Codex (Undertaker, Psychiatrist, Speculator, Eugenicist) are extracts of this matrix and use the same Operations count.

| Office | Rank | Prereq | Dom | Laws | Ops | Fee | Max ED | Align | Passives |
| :--- | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Civis Aspirans** (`aspirans`) | 0 | — | 0 | 0 | 0 | 0 | 30 | any | Trial of Spirit candidate only |
| **Civis Atlantis** (`civis`) | 1 | — | 0 | 0 | 0 | 0 | 24 | any | attackBonus +2 |
| **Vetting Agent** (`vetting_agent`) | 2 | civis | 20 | 0 | 0 | 80 | 14 | any | schemeBonus +8, attackBonus +3 |
| **Legifer** (`legifer`) | 3 | civis | 26 | 1 | 1 | 110 | 14 | any | lawDiscountPct +20%, schemeBonus +5 |
| **Consiliarius Ethicorum** (`consiliarius_ethicorum`) | 4 | legifer | 40 | 2 | 2 | 140 | 10 | any | lawDiscountPct +20%, tradeBonusPct +10%, attackBonus +4 |
| **Consiliarius Integritatis** (`consiliarius_integritatis`) | 5 | legifer | 48 | 3 | 2 | 160 | 12 | any | tradeBonusPct +25%, lawDiscountPct +15%, attackBonus +5 |
| **Custos Umbrae** (`custos_umbrae`) | 6 | vetting_agent | 58 | 3 | 3 | 190 | 16 | any | schemeBonus +16, attackBonus +8, lawDiscountPct +15% |
| **Executioner** (`executioner`) | 4 | civis | 30 | 1 | 1 | 120 | 18 | wicked | schemeBonus +6, attackBonus +4 |
| **Interrogator** (`interrogator`) | 5 | legifer | 38 | 2 | 2 | 140 | 14 | any | schemeBonus +10, lawDiscountPct +10% |
| **Torturer** (`torturer`) | 6 | interrogator | 52 | 3 | 3 | 190 | 22 | wicked | schemeBonus +12, attackBonus +8, lawDiscountPct +10% |
| **Debt Collector** (`debt_collector`) | 3 | civis | 28 | 1 | 1 | 115 | 16 | any | tradeBonusPct +10%, schemeBonus +4 |
| **Scientist** (`scientist`) | 4 | civis | 34 | 1 | 2 | 130 | 12 | any | lawDiscountPct +15%, attackBonus +6, tradeBonusPct +5% |
| **Secret Agent** (`secret_agent`) | 4 | vetting_agent | 36 | 1 | 2 | 145 | 18 | any | schemeBonus +18, attackBonus +6 |
| **Archivist** (`archivist`) | 3 | civis | 24 | 1 | 1 | 105 | 12 | any | tradeBonusPct +10%, lawDiscountPct +10% |
| **Diplomat** (`diplomat`) | 4 | civis | 30 | 1 | 1 | 125 | 10 | benevolent | tradeBonusPct +15%, schemeBonus +6, lawDiscountPct +5% |
| **Psychiatrist** (`psychiatrist`) | 5 | legifer | 40 | 2 | 2 | 155 | 20 | benevolent | lawDiscountPct +10%, schemeBonus +8, attackBonus +4 |
| **Bartender** (`bartender`) | 3 | civis | 15 | 0 | 0 | 70 | 30 | any | tradeBonusPct +4%, schemeBonus +4 |
| **Chemist** (`chemist`) | 4 | scientist | 35 | 1 | 1 | 150 | 30 | any | tradeBonusPct +6%, schemeBonus +6 |
| **Eugenicist** (`eugenicist`) | 5 | legifer | 42 | 2 | 2 | 165 | 24 | any | lawDiscountPct +10%, schemeBonus +6, attackBonus +4 |
| **Libitinarius** (`libitinarius`) | 2 | civis | 10 | 0 | 0 | 60 | 30 | any | — |
| **Speculator Civitatis** (`speculator`) | 6 | legifer | 55 | 2 | 2 | 250 | 30 | any | schemeBonus +12, attackBonus +3 |
| **Imperator Atlantis** (`imperator`) | 7 | custos_umbrae | 72 | 4 | 4 | 260 | 14 | any | lawDiscountPct +30%, tradeBonusPct +30%, schemeBonus +20, attackBonus +12 |

### The Census Lustrum — Classes, Declarations & the Censor's Audit

> *Markus Vellus:* "Every fifth cycle the Chancery counts what your house is worth and then asks you to swear to it. Rome's censor marked a liar to his face; I find a delay more instructive. Declare honestly and pay. Declare low and I shall read the ledgers again. Declare high and buy a dignity your purse may not cover. The choice is yours — the arithmetic is mine."

A ***lustrum*** falls due every **5 cycles** — at cycle **5**, then **10**, **15** and onward. The docket is **The Lustrum**, in **Polity → Offices**, and it is open for the whole due cycle; the declaration is sworn through the existing Rite of Consequence and cannot be recalled once confirmed. Ignore the docket and the Chancery closes it on the advance that leaves the cycle as an **honest** declaration — *silence is an honest declaration*, and the archive notes only that you did not trouble to lie.

**What the Chancery reads.** The assessment is the **household**, not the state: the purse, the appraised value of every slave, **`200 DA`** per tame beast, **`300 DA`** per power plant and **`200 DA`** per active trade route, less personal debt, floored at zero. The **state fiscus is deliberately excluded** — the census counts what a house owns, not what it commands, and Dominance is not wealth. Worked example: `1,450` purse + `314` in appraised slaves + two plants (`600`) + one beast (`200`) + two active routes (`400`) = **`2,964 DA`** assessed.

**The three *professiones*.** A declaration sets both the *tributum* and the recorded class; the class is read from the **declared** sum, not the assessed one:

| *Professio* | Declared sum (worked example) | Recorded class | *Tributum* |
| :--- | :---: | :--- | :---: |
| **Honest** — the assessed sum | `2,964 DA` | classis tertia *(third class)* | `148 DA` |
| **Low** — 60% of it | `1,778 DA` | classis quarta *(fourth class)* | `89 DA` |
| **High** — 150% of it | `4,446 DA` | classis secunda *(second class)* | `222 DA` |

The *tributum* is owned by [`docs/finance-engine.md`](finance-engine.md) §I.4: its rate, the *capitis* poll at the lowest class, the floor at zero and the debt an over-declaration can create are stated there once. This manual does not restate the arithmetic.

**The classes.** The ladder is Latin, and the Latin is Rome's: `capite census` (*counted by the head*), `classis quinta`, `classis quarta`, `classis tertia`, `classis secunda`, `classis prima` (*the richest*), and *classis prima* is the richest class in both systems. What is not Roman is the **stored class index**, which runs opposite to the Latin — `0` for the *capite census* through `5` for the *classis prima* — because the ledger compares valuations, not dignities; it is a Chancery convenience, and the engine prints the Latin, never the integer. The boundaries are a **Chancery doubling ladder on a Denarius Atlantis scale**, tabulated once in the finance guide with the *tributum*; Rome's asses and sesterces are not used. A declaration that sets a **new highest class ever** pays **`+2` Dominance** — once per new peak, never clawed back when the class falls.

**Office gates.** A recorded class gates the higher seats: ranks **4–5** demand a **fourth-class valuation** (*classis quarta*), rank **6** a **third-class valuation** (*classis tertia*), rank **7** a **second-class valuation** (*classis secunda*). Ranks **0–3** are never gated, and a campaign that has **never been censused** is grandfathered — no gate applies until its first lustrum. The refusal names the class and the remedy, never a hidden number.

**The censor's standing and the audit.** A doubtful declaration is audited **one cycle later**, deterministically and never by dice. The docket shows the censor's standing only as a word — **quiet** (below `25`), **noted** (`25–49`), **watched** (`50–74`), **marked** (`75` and above) — and the meter itself is never printed. When no docket is open the panel keeps one standing line: your last recorded class and the censor's word. A filing that leaves the censor **watched** or **marked** is audited on the next advance:

- a fine of **up to `200 DA`** — half the discrepancy, capped — taken from the purse; it is a fine to the Chancery, not a transfer to the fiscus;
- **+8 suspicion** added to the imperial file;
- **one class struck** from the recorded class, while the peak class and the Dominance it bought stand;
- **a gated seat vacated** if the struck class no longer supports its rank — the office returns to `civis` — while **every office ever unlocked stays unlocked** and the progression stage never rolls back.

That last clause is the whole design: the audit may take your seat; it cannot take your ascent. The mark is a ***nota censoria***, entered in the Chronicle and in *Culturae* as an *Exemplum Infamiae*.

**What is not modelled.** No new screen, theater, route or server endpoint; no **censor** office; no land register, per-slave declaration or second currency; no Senate, *lectio senatus*, equestrian grade or conscription; no paid right of amendment — a fraud that could be erased would not be a fraud — and no RNG audit. One declared number moves between purse and fiscus; `personalDebt`, `imperialTreasury` and `dinarii` carry all of it. The **delayed audit, the doubling ladder, the stored class index and the fine schedule are Chancery inventions**, not Roman practice: Rome marked a false declarant in person and at once.

### *Damnatio Memoriae* — The Archive's Sanction

> *Markus Vellus:* "A name is the only thing a rival truly owns. Take the name, and the man keeps breathing while his record stops. The archive will forget; I will not — and neither will the Witness Chain (§5.3). The benefit is reversible. The sin is not."

Holding the **Archivist**, **Custos Umbrae** or **Imperator** seat, the sovereign may strike a **rival faction leader's name** out of the public record. The act lives in **Polity → Chronicle → The Archive's Sanction**, and it is sworn through the existing Rite of Consequence, whose preview names the entries to be erased, the seal the chain retains and the standing and Opposition about to fall. A **temporary authority grant does not qualify**, and no office is added for the purpose.

- **Cost and cadence:** **`150 DA`** from the purse to the fiscus — a transfer, not a sink — and **one strike per cycle**.
- **At the strike:** the rival's standing falls by **`25`** (the actually removed points are recorded, so a nearly spent rival cannot lose more than he has), the **Opposition he feeds falls by `6`**, your **Ethical Score falls `8`**, **Shadow rises `3`**, **Ethical Debt rises `1`** — and **no deed is recorded**. The act is not public yet. That is the temptation.
- **Erasure:** up to **three** Chronicle entries that name the target are removed and replaced by one **lacuna** entry; if none names him, the lacuna is written anyway, because the absence is the record.
- **The Witness Chain:** the strike writes one record the archive cannot erase — the name, title and faction, the cycle, the erased entry ids, the standing actually removed, a deterministic witness seal and the reckoning cycle. That record is the **Witness Chain (§5.3)**; the reckoning is fixed at the strike and never re-rolled, and the Chronicle's ledger shows each strike as **sealed**, **shielded** or **exposed**.
- **Exposure:** **`4` cycles** later the chain surfaces the lacuna. The rival's standing returns, Opposition rises by `6` again, **+12 Imperial Suspicion** lands on your file, **Dominance falls `4`**, and the act becomes a deed at last — a `zersetzung` deed, whose epithet brands you **Zersetzer** and whose weight feeds Notoriety. **At or above `70` State Control** at the moment of the strike the lacuna is sealed instead: the chain never speaks and the standing never returns.
- **What it is not:** no new screen, modal or route (one section in the existing Chronicle tab), no new deed kind, and no *damnatio* of a dead predecessor (deferred). This is **not** *damnatio ad bestias* (§9.2), the sentence of the sand: one erases a name, the other a body. The archive forgets; the world does not — the rival's name still stands on the Council's faction cards.

### Filing an Office Application — The Council BFT Vote

![Imperial Senator & BFT Collegium Magistrate](../src/assets/images/portrait_councillor_senator.jpg)

Filing is an act of record: the applicant names the seat, swears the candidate oath, and submits a doctrinal thesis to the Council.

> *Marginalia (mechanical):* Polity → Doctrinal Offices & Applications. The dossier exposes `requiresOfficeId`, minimum Dominance / Laws drafted / Operations, the filing fee, Maximum Ethical Debt, and any alignment requirement. `checkOfficeEligibility` flags every unmet requirement before submission.

1. **Confirm Eligibility:** `checkOfficeEligibility` flags every unmet requirement before the submit button activates. **Alignment:** `wicked` offices (*Executioner*, *Torturer*) require `ethicalScore ≤ −15`; `benevolent` offices (*Diplomat*, *Psychiatrist*) require `ethicalScore ≥ 15`; every other office is `any`. **Census class:** ranks 4–7 also require a recorded class (see *The Census Lustrum* above). The Imperator's Throne itself is never alignment-gated (§0.5).
2. **Write the Candidate Oath & Doctrinal Thesis:** At least **12 characters**, submitted to the Autonomous Council under the office’s `clauseRef`.
3. **The Five Councillors Vote (`applyForDoctrinalOffice`):**

| Voter | Veto Condition | Approves When |
| :--- | :--- | :--- |
| **Justiciar-Prime** (Ethics) | `ethicalDebt > office.maxEthicalDebt` | Debt within the office cap (§0.1 overrides on the other four votes) |
| **Logician-IV** (Audit) | No verified provenance | `amsTreasury ≥ 100 DA` **or** at least one established trade route (severed routes still count) |
| **Vespera-IX** (*Manus Velium*) | Imperator applicants without leverage | Any office, or an Imperator candidate at `dominance ≥ 72` **or** ≥ 1 regulator assassinated |
| **Aurelia-VII** (*Legis*) | Insufficient legislative record | `stats.lawsDrafted ≥ office.minLaws` |
| **Examinator-III** (Vetting) | Trial of Spirit incomplete | §9999.9999 vetting complete |

4. **Quorum & Outcome:** Ordinary offices require **3/5**; the Throne requires **4/5**. The filing fee is deducted on submission. Approval grants **`+5` Dominance** (**`+12`** for the Imperator), adds the seat to `unlockedOfficeIds`, logs a `council_vote` entry in the **Polity chronicle** (`polityChronicle`), and — on approval only — inscribes an investiture event in *Culturae*. Failed votes retain the fee and store all five rationales in `officeApplications` (last 12 preserved).
5. **Office Re-Assumption & *Speculator* Exception:** Once unlocked, **Assume Active Office** switches seats for a **`50 DA`** administrative fee (`OFFICE_SWITCH_FEE`) without re-voting; re-applying to the seat you already hold is a free no-op. **The State Security Commission (`speculator`) is the lone exception:** a winning vote immediately executes `forceMarkusTakeover` ([`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md) §II).

### The Legislative Gate — Draft Directly, or Petition Markus (`strategyEngine.ts`)

- **Direct Authority:** Only **`legifer`** and **`imperator`** hold legislative authority (`hasLegislativeAuthority`) to ratify statutes via `draftImperialLaw`.
- **Petitioning Markus (`petitionLaw`):** Every other office must pay **`120 DA`** (`LAW_PETITION_FEE`) to petition Markus Vellus. The fee is debited on filing; below **`20%` Dominance** Markus declines (*"Bring me a realm worth legislating for…"*) and keeps the fee. At `dominance ≥ 20`, the law is enacted identically to a direct draft. (Insufficient DA rejects without deduction.)
- **Repeal:** Only the **Imperator** may repeal an enacted statute, at **`150 DA`** (`IMPERIAL_LAW_REPEAL_COST`); repeal halts future governance without undoing past effects, and immediately adds **`+10` Opposition** (`strategyEngine.ts`).

> *Markus Vellus:* "A law is not a wish. It is a lever with a price, a sponsor, and a hand permitted to pull it. Hold the seal and pull it yourself — or bring me the fee."

---

## III. Council Theater & Imperial Audience Hall

![Shadow Chancellor Markus Vellus — Manus Velium Audience](../src/assets/images/portrait_markus_vellus_1796062837862.jpg)

Inside **Council → Imperial Audience Hall**, petition five sovereign seats (note that the **Imperator Throne** represents the visible public sovereign mantle — *Imperator Aurelian Prime* before ascension, or the Throne Secretariat thereafter — while **Manus Velium** is Markus Vellus's supreme Shadow Chancery under §2.10):

![Imperator Aurelian Prime — The Public Sovereign Throne](../src/assets/images/portrait_imperator_throne.jpg)

| Presiding Authority | Speaker | Clause | Specialty |
| :--- | :--- | :---: | :--- |
| **The Imperator Throne** | Imperator Aurelian Prime | §0.1 | Grand ambitions, patronage stipends, supreme edicts, top-bounty commissions |
| **Consilium Legis** | Arch-Legifer Cassian Varo | §3.2 | *Lex Atlantis* amendments, constitutional clauses, judicial enforcement ops |
| **Consilium Ethicorum** | Magistra Livia Veritas | §M.11 | Dual Ethics reforms, synthetic citizenship rights, diplomatic defense missions |
| **Consilium Integritatis** | Prime Auditor Nexus-IX | §4.4 | BFT governance audits, Aether Sanctuary upgrades, defensive sieges |
| **Manus Velium** | Shadow Chancellor Markus Vellus | §2.10 | Shadow hegemony, *Corpus Externum* statutes, covert contracts |

- **Discuss Imperial Ambitions:** Petition *The Imperator Throne* → receive a ruling (`GRANTED` / `CONDITIONAL` / `DENIED`), claim `+85 DA` & `+5% Dominance` on `GRANTED` (`+3%` on `CONDITIONAL`), and inscribe the decree in *Culturae*.
- **Propose Law Change:** Petition *Consilium Legis* to generate a concrete `ImperialLaw` ready for the Senate docket.
- **Request Commissioned Mission:** Petition *Manus Velium* for a tactical contract against the highest-grip rival nation paying `+140 DA` (the Imperator's own writ pays `+180 DA`).
- **One petition per cycle:** the Hall receives **one** sealed audience each cycle. The five seats are alternatives, not a daily allowance: a second application in the same cycle is refused with no ruling, no Denarii and no Dominance. The court's patience is a budget, not a faucet.
- **Councils & Departments (`Council → Laws`):** Codifies the governing apparatus — *Manus Velium*, *Commissio Securitatis Civitatis* (*Prima Speculatrix* Elara Vance), *Schola Silentii*, *Concilium Temporis*, Praetorian Guard, AMS, and Crucible alongside council seats (*Justiciar-VII*, *Sentinel-IV*, *Logician-IX*, *Historian-II*, *Atlantis Genitrix*).
- **Imperial Dictates (`src/game/imperialDictates.ts`):** Grants the **Imperator** direct decree power over every Volumen with codified playable dictates (Vol. XI carries none) — **0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18, 19, 9999** — immediately reconfiguring Dominance, Ethical Debt, political axes, rival nations/factions, character stats/skills, AMS treasury, resources, *Wunderwaffen*, and Five-Year Plans. Repealing a dictated Volumen costs **`150 DA`** (`DICTATE_REPEAL_COST`) and claws back only the Dominance it granted; the rest of its one-way deeds stand.
- **Debitum Cruentum — Atrocity Debt (`src/game/atrocityDebt.ts`):** The evil-path mirror of maintenance. Coercive interrogation, the eugenics culling of an unfit heir (termination or eternal enslavement), and the killing of slaves file a deferred debt that comes due **1–3 cycles later** (`cycle + 1 + floor(severity / 40)`) instead of biting immediately. On settlement, coercive interrogation raises Opposition (`severity / 4`) and Imperial Suspicion (`severity / 10`), eugenics culls raise Opposition (`severity / 4`), and slave killings raise Opposition (`severity / 5`); **Advance Cycle** telegraphs when a debt is about to land.

### Living World Dispatches — The Court Speaks First

From `citizen` onward the court stops waiting to be asked. A named citizen brings a **petition** to the throne — a stipend, patronage, mercy for a prisoner, or a denunciation — an ambitious or cruel citizen brings a rival's **scandal** (severity `20–60`, two distinct named citizens) and asks what the throne will do with it, or two citizens who hate each other drag their **rivalry** into the audience hall and demand that the throne choose a side. All of it arrives in the **Dispatches** drawer in the HUD: a right-hand drawer with **Nations** and **Court** tabs, a badge counting the unanswered cards, and a menu of priced answers on every card, each showing its cost and its headline effect before it is pressed. Answering moves real ledgers — affinity, loyalty and psyche for the named citizen; Shadow, Dominance, Ethical Score or the purse for the throne — and writes to the persistent **bond** between two citizens, which also drifts on its own as the years pass. Mercy is cheap reputation; exploiting a petitioner buys power at the price of trust; exposing a scandal buys a little standing at a named citizen's loyalty, blackmailing its subject pays `80 DA` with Shadow and Suspicion, and suppressing it buys loyalty at the price of ethics; backing a side in a feud poisons both the bond and its loser; and a card left unanswered lapses with a kind-specific cost of its own, recorded in *Yesterday's dispatches*. The response economy, the caps, the lapse rule and the two ledgers are documented once in [`docs/living-world-dispatches.md`](living-world-dispatches.md).

### The Chancery's Due

Once Markus Vellus takes the companion seat (§2.10), the seat is permanent and cannot be dismissed — and it is never free. His standing is a ledger the player never reads as a number. Each cycle the ledger rises by **`+3`** while he holds the seat, and every plan he grades moves it as well: a plan he approves lowers it by **`−6`**, a neutral grading raises it by **`+2`**, and a disapproved plan raises it by **`+8`**.

- **Levy at `60`.** When the ledger reaches **`60`**, he collects **`40 DA`** and adds **`+5` Imperial Suspicion**, then writes the ledger down to **`40`**.
- **Purge at `100`.** At **`100`** he purges: one autonomous agent of lowest loyalty is removed if any remain — the victim may be a spouse-agent, and the household record is struck with them — while with no agent left only the court's costs fall due. Imperial Suspicion rises **`+10`**, Dominance falls **`−5`**, and the ledger is written down to **`60`**. No ending follows; the Chancery does not kill a sovereign it can still bill.

His standing is read in the **Chancery's Ledger** that follows every Advance Cycle, while his spoken verdict still colours the Council briefing: **quiet** (below `20`), **noted** (`20–39`), **due** (`40–59`), **levying** (`60` and above), with a purge announced only when one is actually being prepared. The court's own Suspicion is read as **quiet** (below `25`), **watchful** (`25–59`), or **hostile** (`60` and above). The **Chancery's Warning** fires only in two cases — the court's eye has already narrowed at the throne's conduct (`tyranny ≥ 25`), or a blood-debt falls due next cycle. It never forecasts a levy or a purge; the **Chancery's Ledger** reports only what actually moved.

---

## IV. Imperial Bazaar & Armory

- **Buy:** Spend *Denarius Atlantis (`DA`)* on Cyber-Roman weapons, armor, relics, and AI Cores.
- **Barter:** Trade strategic commodities (*Promethium*, *Aether Cores*, *Sovereign Gold*, *Void Shards*) scaled by **Bartering**.
- **Steal:** Execute a high-stakes Bazaar heist checked against `Stealth/Thievery` and `Cunning` — victory yields free relics at **`-18` Ethical Score** and `_Culpa` stigma risk (§8.8); a failed attempt costs a fine, **`-14` Ethical Score**, and deeper Ethical Debt.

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
| 3 | `2 SP` | **Doctrinal Kernel** | `+20%` Scheme Potency, `+15%` AMS Trade Yield (distinct from the tech-tree node of the same name in [`docs/finance-engine.md`](finance-engine.md) §III) |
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
- **Heirs, Tutoring & Ascension:** Welcome heirs, tutor them across 4 doctrines (*Martial*, *Jurisprudence*, *Intrigue*, *Commerce*), designate your *Heres Designatus*, and **Ascend as Generation 2+**.
- **Free-Will Kinship Debates & Data Drift:** Spouses and heirs carry independent will — ideological clashes ignite Kinship Debates, and neglected heirs suffer automatic behavioral incidents adjudicated by the Throne.
- **Pets & War Beasts:** Tame Molossian War Hounds, Caspian Panthers, Alpine Dire Wolves, Imperial Falcons, and 21 deeper bloodlines to deploy beside you in **3D battle (`CombatArena3D`)** — auto-fighting allies in the real-time arena show and AP-controlled units in the non-arena turn-based missions (see [`docs/pets-and-beasts.md`](pets-and-beasts.md) and [`docs/family-relationships.md`](family-relationships.md)).
- **Unified 2D + 3D Character Galleries (`CharacterStage3D`):** Every character displayed in the UI — explicitly including **Spouse** (gender-matched) and **every Heir** (gender, `doctrineFocus`, and *Atlantis Mädchen* sash-aware), plus Protagonist, Markus Vellus, Examinator-III, *Imperator Aurelian Prime*, Companions, Citizens/Candidates, Slaves, Prisoners, Asylum Inmates, Operatives, Nation/Rival Leaders, and Beasts — renders both a bespoke 2D portrait and a live 3D rig blitted from one shared offscreen `WebGLRenderer` (`characterSnapshotRenderer.ts`). The single shared context bounds — but does not eliminate — GPU context pressure: every visible card round-robins through one fixed `320×400` snapshot buffer, so dense grids repaint each card every Nth frame and large cards upscale from that buffer.

---

## VII. *Amphitheatrum* Real-Time Show & 3D Turn-Based AP Missions (`CombatArena3D`)

![Amphitheatrum Atlantidis — Gladiator Games](../src/assets/images/lore_culture_amphitheatre_1796066281896.jpg)

**`CombatArena3D` hosts two distinct rulesets.** The Amphitheatrum has **ONE** 3D battle style — a **real-time, auto-resolved spectacle** — and the player never commands AP, turns, tiles or abilities there. Outside the arena, the four non-arena mission types (`vetting_duel`, `brawl`, `siege`, `assassination`) still fight a **3D Turn-Based Action Point** battle over the **`6×5`** elevated tile grid. `gladiator_games` (every arena card, house or sent fighter) never enters the AP loop, and no arena hotkey ends a turn.

```mermaid
flowchart LR
  ARENA[Polity · Arena\nHouse Card or Sent Fighter] --> SHOW[CombatArena3D\nReal-Time Auto-Show]
  SHOW --> WATCH[Watch the Show\nPause · 1×/2× · Camera · Live Book · Interventions]
  WATCH --> END{Victory or Defeat?}
  END --> SETTLE[Existing settlement\nHouse rewards or fixed spectacle purse]
```

### The Amphitheatrum Show — Watch, Meddle, Wager

Every `gladiator_games` card — the house *Munera*, **Spectator Sands**, the ridicule cards, **Send Your Own to the Sand**, Champion's Court challenges, patron cards and the Grand Munus — calls `startArenaShow` and runs the deterministic real-time engine (`src/game/arenaShow.ts`) in `CombatArena3D`. You **watch** your own house/retinue or whoever was sent: the fighters choose targets, close, strike, prime and detonate combos automatically in fixed **`50 ms`** substeps (one batched tick per animation frame, accumulated time capped at **`2000 ms`**; Pause, the `1.2 s` intro card and the finisher hold stop the clock; `1×`/`2×` speed scales it). There is no *End Turn*, no AP bar, no tile click and no ability dock; `Space` is ignored in arena shows. The pre-show wager dock stays open until the first fall instead of closing on a turn that no longer exists.

- **Watch:** the **fighter rail** (`arena-fighter-rail`, one `arena-fighter-card` per unit) shows portrait, name, weapon label, HP bar, house/enemy accent and `FALLEN`; both sides get nameplates above their 3D actors. Burning-oil hazards (The Burning Sand) glow on the sand and tick every **`900 ms`** for **`5`** damage. Camera presets, **Pause / Resume** and **`1×` / `2×`** live in the show header and persist to `localStorage` only. Procedural `arenaAudio` cues and a crowd-murmur bed follow the fight (the global mute is respected).
- **Meddle:** **dose** (alcohol/Soma/Nectar/Dust: supply, addiction, overdose risk), **sabotage** (chemicals/drink/comfort-district: DA, Ethics, Suspicion), **Unleash Beast** (wolf/lion/chimera), **Buy the Mob** (laurels/chant — on a live show both also grant a **`12 s`** house team buff: laurels `+15%` damage and `+15%` move speed; chant `+20%` attack speed and `+15%` move speed) and **The Thumbs** at victory. A live `arenaShow` is a valid spectacle even without `spectatorBout`; dose and sabotage then target the first living house fighter.
- **Wager the live book:** while the show lives, **The Live Book — who takes the next fall?** offers `25`/`50`/`100`/`250 DA` tickets (accepted whole **`25`–`500 DA`**, at most **`25%`** of the treasury, at most **`4`** open) at odds built from living `hp + 3 × attack + 2 × armour` power and clamped **`1.15`–`4.50`**. **House** pays when the next fall is an enemy, **enemy** when it is a house fighter; every fall — hazard kills and the final blow included — settles at `round(amount × locked odds)` once. Unsettled tickets are refunded if the show ends with no fall. The odds formula and all gates are in [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §IV.
- **The end & the rewards:** zero living enemies → `victory`, zero living house units → `defeat`; `arenaShow.finished` is set, pending strikes and the team buff clear, and the existing single settlement path runs (grades, demands, season, stipends, pre-fight wager). A **house card** keeps its ordinary sovereign rewards; a **Spectator Sands** retinue card keeps its own spectator purse and `+2` Dominance branch; a **single-fighter spectacle card** keeps its fixed `BOUT_PURSES` and lethality. The show stamps 8-second turns (`1 + floor(elapsedMs / 8000)`) for the grade and demand clocks. All the Wave 3–6 arena systems — Barker's Box, crowd mood, crowd demands, titles, wagers, Champion's Court, the **Ludus Magni** season and its stipulations — work unchanged on top of the real-time runtime; save safety is unchanged (`arenaShow` is optional, and legacy/turn-based states without it resolve exactly as before, while a saved show resumes from its serialized runtime without paying a settled ticket twice).

A **single-fighter spectacle card** fields exactly one fighter with no retinue, swarm, or recon support, and is **lethal**: a loss kills the fighter, removes them from their roster, and queues the body for the **Libitinarius**. When the fallen fighter is an owned beast, heir, spouse, or slave, the throne also absorbs **`−2` Dominance**, **`−8` Ethical Score**, and **`+4` Tyranny**. The full show rules — engine numbers, live book, interventions, hazards, sound — are in [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §II.0, §II.1 and §IV.

### The Turn-Based AP Battlefield — Non-Arena Missions Only

![Bellum Tacticum — 3D Turn-Based AP Combat](../src/assets/images/diagram_combat_ap_3d.jpg)

```mermaid
flowchart LR
  START[Launch 3D AP Mission\nVetting · Brawl · Siege · Assassination] --> SELECT[Select Squad Unit\nSovereign · Companion · Beast · Ally]
  SELECT --> SPEND[Spend Action Points\nClick 3D Tile or Cast 1-4]
  SPEND --> SYNERGY[Prime -> Detonate Combo\nGuidance & Swarm Overwatch]
  SYNERGY --> TURN[End Turn via Space\nEnemy AI Executes Staggered Moves]
  TURN --> RESULT{Victory or Defeat?}
  RESULT -->|Ongoing| SELECT
  RESULT -->|Resolved| REWARD[Apply Rewards & Progression]
```

**`CombatArena3D` is the sole 3D tactical combat engine in *Lex Atlantis: Imperium*.** The four non-arena mission types (`vetting_duel`, `brawl`, `siege`, `assassination`) route into the 3D Action Point Arena (`6×5` elevated 3D tile grid with `high_ground`, `ruins`, `oil_trench`, `aether_conduit`, and `barricade` geometry). Legacy 2D grid combat and auto-resolved tournament/bout combat modes are retired; *Ludi Cursus* remains non-combat chariot racing (`domus`+). `gladiator_games` arena cards never use this AP loop — they run the real-time show above.

In a non-arena AP battle, deploy your **retinue** — the Sovereign and their Sworn AI Companion lead, joined by the active tamed Beast, an enlisted Spouse/Heir/Citizen Ally, an armed active Slave, any active **Professions of Blood** consort/heir contracts, and up to two envoys of a deployed or stationed **Swarm** task force. In standard battle:

1. **Move & Position:** Select `Move` and click any highlighted reachable 3D tile (`getReachableTiles`), claiming `high_ground` (`+25%` dmg, `+1` range) or Flanking (`+35%` dmg).
2. **Companion Guidance & Swarm Overwatch:** Trigger **Companion Guidance** (`+25%` squad damage + marks target **EXPOSED**) and **Swarm Overwatch** when a task force is deployed.
3. **Prime & Detonate:** Cast **Aether Arc** (`Volt`) applying **`CHARGED`**, then strike with **Promethium Lance** (`Pyro`) → triggers **OVERLOAD DETONATION (`1.55×` damage + `14` AoE splash)** across adjacent foes. (Full 3D terrain & combo matrix in [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md) §VI.)

**The Combat Contract (`combatEngine.ts`) — non-arena AP battles:**

- **Damage:** `raw = ability.baseDamage + round(attacker.attack × 0.45)`, then situational multipliers — High Ground `×1.25`, Flanking `×1.35` (attacker adjacent to the target's far side, or any living same-faction ally adjacent to the target), Cover `×0.7` (target in ruins and attacked from distance > 1 — **not** ranged-only), Exposed `×1.25`, Companion Buff `×1.25`, `Volt` cast from an `aether_conduit` tile `×1.2` — then the combo factor `×(comboMultiplier × (1 + comboBonus%/100))`. Mitigation: `damage = max(4, raw − target.armor)`; the **THERMAL SHATTER** combo ignores armor.
- **Action Points:** the Sovereign has `min(6, 2 + floor(level/3))` AP; the Sworn Companion has `2`; enemies have `2`. Every ability spends its `apCost` from `COMBAT_ABILITIES` (cast via keys `1`–`4`).
- **Movement:** one move per turn within the unit's `moveRange`, costing **no** AP (a per-turn `hasMoved` flag); reachable tiles come from `getReachableTiles`.
- **Shield:** units carry shield points that absorb incoming damage before HP (e.g. Companion `12`, Vetting Proctor `8`).
- **Stun:** the **SUPERCONDUCT** combo applies `stunned` — a stunned unit cannot move or act on its turn.
- **Turns:** strictly alternating; `Space` ends the turn and the enemy AI executes its staggered moves.

### The Spectacle Show Bill — Barker's Box, the Mob & the Verdict

Every arena show — the house *Munera*, **Spectator Sands**, the ridicule cards and the household spectacle cards alike — is presented as a **show**, not a battlefield. The presentation layer reads only the bout's structured event stream, its paid interventions and the recorded thumbs, so the bill, the meter and the settlement can never disagree.

- **Barker's Box (`arenaBarker.ts`):** the *praeco* calls the card open, first blood and the finisher; the crowd answers on lulls, kills and mercies; the throne closes the card. The panel keeps only the newest lines, folded deterministically from the events (no dice, no clock), and the raw engine log stays mounted behind the **Chronicle** toggle. The finisher beat holds a *MORS* banner over the sand and is skipped under reduced motion.
- **The mob's meter (`crowdMoodEngine.ts`):** three live counters — **Fervor**, **Boredom** and **Bloodlust** — seeded from the arena record and the card's own reputation, moved by damage, flanks, AoE, combos, kills, heals and damage-free lulls, and moved again by a loosed beast, a bought mob or the thumbs. One **verdict word** summarizes the tiers — *Baying*, *Roaring*, *Watchful*, *Restless* or *Bored* — with a one-line mob quote, and the same numbers drive the stadium's energy.
- **Spectacle grade & the purse cap (`spectacleGrade.ts`):** the bout is graded once from kills, crowd peak, bloodlust, interventions, fitted arena gear, the recorded thumbs and the length of the card. A victory takes the better of the graded value and the legacy combat-spectacle floor (so the Imperator's demand floor can never regress); a defeat takes the worse and pays no bonus. The card's fixed purse is then multiplied by the grade's multiplier, with the bonus **hard-capped by the card's own purse** — the exact ceiling, the band table and the multipliers are tabulated in the arena guide §II.1 — and the same graded object feeds both the verdict card and settlement, so the card cannot promise a sum the treasury will not pay. An outcome without a grade (legacy saves) pays exactly the fixed purse.
- **Three showman interventions (`spectacleInterventions.ts`):** while the card resolves, the sovereign may **unleash a beast** (a wolf, a lion or a chimera on an open spot away from the fighter — at the cost of Ethics and Suspicion), **buy the mob** (laurels for goodwill, or a chant that hands the fighter another Action Point in the legacy turn-based fight), or give **the thumbs** at the victory (spare for Ethics and Dominance, slay for Tyranny and a body for the *Libitinarius*). Each is once per bout, priced on its button, and disabled with a reason; dosing and sabotage remain available as before. **On a live real-time show**, buying the mob with laurels or a chant also gives the house side a **`12 s` team buff** — laurels: `+15%` outgoing damage and `+15%` move speed; chant: `+20%` attack speed and `+15%` move speed — and a live `arenaShow` counts as a spectacle even with no `spectatorBout` (dose/sabotage then target the first living house fighter).
- **Show controls:** the bill carries the shared camera presets (**Action**, **Close**, **Imperator**, **Crowd**, **Top**, and **Cinematic** — arena shows open on the closer Action framing; non-arena missions keep Tactical, Close and Top), **Pause / Resume** and **`1×` / `2×`** speed, remembered in `localStorage` only and never written into the campaign. The `1.2 s` intro title card holds the opening beat (skipped under reduced motion), and the card still resolves unattended if the sovereign never touches a control. The show header shows the fighter rail, both sides' nameplates and burning-oil hazards; there is no *End Turn* bar, AP HUD or tile command.
- **The verdict card:** read out before the card is banked — grade seal and Latin label, the spectacle bar, the base purse × multiplier and the bonus, the fame and fervor deltas, the Imperator's mood line and the crowd's verdict — followed by the thumbs and the single button back to the Arena. The bands, intervention prices and the card tolls are tabulated in [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §II.1.
- **The Purse and the Odds (`arenaWager.ts`):** before the first blow of a *Gladiator Games* card — player phase, **turn 1**, before any action — the throne may back its own fighters **once**: `25–500 DA`, never more than a quarter of the current purse, on the **Win** market (odds `1.40–3.50` from the enemy/player power ratio) or the **Spectacle** market (odds `1.60–2.40` from the living card's size and elite presence, paying only on a graded `65`+). The stake leaves the treasury at placement, the odds lock there, and `round(stake × odds)` is paid once on the winning market — a loss can still pay the spectacle market, and a dull victory can still lose it. The dock becomes a read-only card for the rest of the bout, and the exact formulas are tabulated in [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §IV.
- **The Live Book (`arenaShow.ts`):** during the real-time show, **The Live Book — who takes the next fall?** takes tickets of `25`/`50`/`100`/`250 DA` (whole `25–500 DA`, at most `25%` of the treasury, at most `4` open) on **house** or **enemy**, with odds from living `hp + 3 × attack + 2 × armour` power clamped **`1.15`–`4.50`**. A house ticket pays when the next fall is an enemy, an enemy ticket when the next fall is a house fighter; every fall — hazards and the final blow included — settles at `round(amount × locked odds)` once, and unsettled tickets are refunded if the show ends with no fall. The exact formula, gates and table are in [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §IV.
- **Wave 8 — Fight Plan, Director camera & living sand (`arenaShow.ts`, `CombatArena3D.tsx`):** before the first fall, **Fight Plan — how shall the house fight?** (`arena-fight-plan`) offers **Balanced**, **Ferocity** (`×1.22` house outgoing damage, `×1.12` incoming), **Discipline** (`×0.80` incoming, attack interval `÷ 0.92`), or **Spectacle** (attack interval `÷ 1.12`, `specialEvery − 1` to a floor of `2`). The plan is free and house-only, stacks with haste and bought-mob buffs, and **the first fall seals it** — the selected plan stays highlighted and all four buttons are disabled with "The first fall has sealed the plan." The **Action** camera now follows the living fighters' centroid and spread; dragging the orbit controls takes over, and selecting Action again re-enables follow. Persistent dark-red **blood pools** cap at `16` (oldest recycled), the crowd adds **24** camera flashes on full fidelity / **12** on low fidelity, and a **64**-point dust-mote cloud (**32** on low fidelity) drifts above the sand. Exact effects and constants: [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §II.0.
- **Wave 9 — the Imperator in the box, two new cameras & the Imperial inset (`arenaEnvironment.ts`, `CombatArena3D.tsx`):** the canopied box now holds the **Imperator** at `(0, 6.24, 1.45)` and **two Praetorian guards** at `(±2.6, 6.24, 1.32)` (box-local), idling in imperial gold under the box spotlight. The Imperator reacts to the sand: an enemy fall draws **approve**, a house fall **rage**, a combo with no fall in the action batch **awe**, and (Wave 10) each new **Crowd Surge** **awe** (`triggerImperatorReaction('approve' | 'rage' | 'awe')`, a `1.6 s` beat). The arena camera bar adds **Imperator** and **Crowd** (saved v2 prefs reopen on either; saved Tactical/Close normalize to Action for shows), and every arena show renders a live bottom-right **Imperial Box** picture-in-picture (`imperial-inset`, `284 × 152` px, `12` px margin) with the label **IMPERIAL BOX · LIVE** — rendered only in a `≥ 768 px` viewport while the show container is at least `600 × 240` CSS px. Exact anchors, framing and handling: [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §II.0.
- **Wave 10 — Mob Momentum, Crowd Surge & the closer Imperial Court (`arenaShow.ts`, `CombatArena3D.tsx`, `arenaEnvironment.ts`):** every enemy fall adds **`55`** to the mob's momentum, every house fighter's fall costs **`25`** (floored at `0`), and every house attacker's detonated combo adds **`15`** (enemy combos add nothing). At **`100`** the meter banks an **`8 s` Crowd Surge** — carry-over kept, an active surge extended by another `8 s` — giving the house only `×1.15` outgoing strike damage, `×1.15` attack speed and `×1.10` move speed, multiplicative with Fight Plan, haste and bought-mob buffs. The strip **`arena-momentum`** shows the meter, data hooks, calm/active/finished copy and `data-*` attributes, with a top-stage **`arena-crowd-surge`** pill while surging (hidden in clean Imperator/Crowd shots); a new surge triggers one cheer, war horn and Imperator `awe`, never replayed on mount/reload. The Imperator camera is pulled in to `[0, 8.6, -3.6]` → `[0, 7.25, -14.0]` (FOV `36`, Imperator ≈`31.9%` of frame height, guards ≈`±0.47` NDC) and the box spotlight baseline rises to **`165`** present / **`42`** absent with an **`85`** reaction pulse, its `0.68` rad cone and three-light budget unchanged. Exact constants: [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §II.0.
- **Wave 11 — Focus on the Sand & surge atmosphere (`CombatArena3D.tsx`):** the sticky show header gains a `data-testid="arena-focus-toggle"` button (only when an `arenaShow` exists; `aria-pressed`, labels **Focus on the Sand** / **Show Briefing**) that toggles local, unsaved `focusMode`; with the class `arena-focus-mode` on the `combat-arena-3d` root, a scoped stylesheet hides only the pre-stage briefing testids (`arena-stipulation-banner`, `arena-rival-banner`, `arena-verdict`, `arena-fight-plan`, `arena-wager`, `arena-live-book`, `champion-court-banner`, `crowd-demand`, `arena-career`, `combat-combo-banner`) by `display: none !important` — every element stays mounted — while the fighter rail, momentum strip, stage, header/camera controls, interventions and conclusion flow stay; turning focus on scrolls the root to top (`prefersReducedMotion()` → `auto`, else `smooth`); non-arena missions get neither the class nor the button. While `momentumView.surgeActive`, the stadium's display fervor adds `SURGE_FERVOR_BOOST = 0.22` (clamped at `1`) through the existing `setCrowdFervor` to drive crowd bob, camera flashes and banner sway; it is display-only (the crowd meter, engine and save are untouched), ends with the surge, and needs no new render loop. Exact rules: [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §II.0.
- **Wave 12 — The Eight Callings of the Ludus (`arenaCallings.ts`, `ArenaCallingsPanel.tsx`):** the Arena's **The Eight Callings of the Ludus** panel (`arena-callings`, mounted full-width below both Arena columns at `lg:col-span-12`) gives the sovereign eight recurring callings. Five are **Doctrinal Office callings** — office-flavoured but available without holding the office (the only gate is `polity_arena`): **Psychiatrist/Medicus Mentis** (Private Practice: treats the lowest-psyche non-enslaved inmate, healing `+12` psyche; Ludi Asyli with the first asylum inmate, category `ludi_asyli`), **Executioner/Carnifex Imperii** (Deterrence Fee: requires a first prisoner, pays `25 + 5 × min(prisoner count, 10)`, standing-scaled, and consumes no prisoner; Supplicium Gallinaceum with `asylumInmates[0] > prisoners[0] > unterkind[0]`, category `poultry_spectacle`), **Eugenicist/Magister Generis** (Pedigree Assay: highest `geneticTier`, then `workRate`, living slave, pays `20 + 10 × geneticTier + floor(workRate / 10)`, slave stays; Ludi Monstrorum, category `monstrum_match`), **Chemist/Magister Chemiae** (Tincture Batch: needs `energyStockpile >= 20`, consumes `20` energy, pays base `35`, no asset; Ludi Captivorum with the first prisoner, category `captivi_arena`), **Libitinarius/Undertaker of the Marble** (Funeral Rites: requires a remains record, pays `30 + 5 × min(remains count, 6)`, bodies stay; Ludi Asyli, category `ludi_asyli`). The other three remain **guild trades**: **Breeder/Vivarius** (Stud Contract: the best tamed `generation >= 1` beast, which stays with you, pays `20 + beastPower`; Ludi Monstrorum with a living tier-2+ spliced slave, category `monstrum_match`), **Slaver/Manciparius** (Auction Lot: the lowest-valued healthy non-active slave at appraisal; The Slave Games with the strongest living slave, category `slave_ludus`), **Beastmaster/Bestiarius** (Menagerie Sale: the cheapest non-active tamed beast at guild price; The Beast Hunt with the active tamed beast, category `beast_venatio`). Non-arena offices (legal, financial, security, science, diplomacy, archives, tavern, etc.) are not callings. Each calling trades once and stages one spectacle per cycle; a trade adds `+8` standing, an accepted spectacle adds `+12` (cap `100`), and the trade payout is `round(base × (1 + standing / 200))` with Apprentice/Journeyman/Master/Grandmaster ranks at `0`/`30`/`60`/`85`. Both actions need the `polity_arena` gate (Trial of Spirit, `magistrate`+); spectacles launch the existing lethal shows with no extra calling purse (`ARENA_CALLING_SPECTACLE_PURSE` mirrors `BOUT_PURSES`: `poultry_spectacle` 120, `monstrum_match` 180, `captivi_arena` 200, `ludi_asyli` 110, `slave_ludus` 80, `beast_venatio` 140 DA). Full rules, eligibility, save compatibility and guild-versus-market counsel: [`docs/arena-callings.md`](arena-callings.md).
- **Wave 13 — Calling rank boons (`arenaCallings.ts`, `ArenaCallingsPanel.tsx`, `App.tsx`):** staging a calling's own spectacle passes the calling id through the arena launch and applies its **Boon** before `startArenaShow`. House buffs affect living `player` units; the office debuffs affect living `enemy` units — **Executioner** *Deterrence* reduces enemy attack by `round(attack × 0.08 × tier)` (20 → 18/17/15) and **Libitinarius** *Grave Tithe* reduces enemy max HP by `round(maxHp × 0.08 × tier)` (100 → 92/84/76) with current HP clamped to the new max — while the untargeted side and dead units are untouched and untargeted fields are preserved. At Journeyman / Master / Grandmaster standing (`30` / `60` / `85`; below `30` there is no boon, only the unlock hint): **Breeder** *Bloodline Pride* (`+8%` / `+16%` / `+24%` max HP), **Slaver** *Desperation of the Chain* (`+8%` / `+16%` / `+24%` attack), **Beastmaster** *Pack Fury* (both max HP and attack at those tiers), **Psychiatrist** *Nerves of Steel* (`+8` / `+16` / `+24` starting shield), **Eugenicist** *Selective Perfection* (max HP **and** shield at those tiers), **Chemist** *Adrenal Fire* (attack **and** shield at those tiers). Targeted stats are sanitised to finite non-negative numbers; house bonuses are additive on the original stats and rounded per unit, enemy debuffs subtract the rounded percentage, and the input `CombatState` is never mutated. It is a single-show boon derived from the pre-record standing (standing is recorded after the launch), with no new save field; ordinary arena launches pass no calling and keep unchanged stats. The card shows `arena-calling-boon-<id>` with `data-boon-tier` and the label/detail (shown while the card is expanded, tier `0` is the hint), and the spectacle button title includes the boon. Exact tiers, copy and wiring: [`docs/arena-callings.md`](arena-callings.md) §XIII.
- **Wave 14 — Calling trade subjects (`arenaCallings.ts`, `ArenaCallingsPanel.tsx`, `PolityView.tsx`, `App.tsx`):** the player now chooses which eligible subject a calling trade uses. `arenaCallingTradeSubjects(campaign, id)` returns `ArenaCallingSubjectOption[]` (`{ id, name, detail }`) in the calling's default pick order, and `arenaCallingOffer(campaign, id, preferredTradeAssetId?)` / `performArenaCallingTrade(campaign, id, preferredTradeAssetId?)` take an optional preferred subject id — a preferred id in the eligible list selects that subject, an invalid/foreign/stale id falls back to the first/default option, and payout/detail (and the asset consumed or healed) reflect the chosen subject. Option order and detail per calling: **Breeder** tamed `generation >= 1` beasts highest `beastPower` first (`generation N · power P`); **Beastmaster** non-active tamed beasts cheapest `beastSalePrice` first (`N DA`); **Slaver** healthy non-active slaves lowest `slaveValue` first (`appraisal N DA`); **Psychiatrist** non-enslaved inmates lowest `psyche` first (`psyche N`); **Executioner** all prisoners in roster order (`war captive`); **Eugenicist** living slaves highest `geneticTier`, then `workRate`, then id (`genetic tier N · workRate W`); **Libitinarius** all remains in roster order (`awaiting the rites`); **Chemist** returns `[]` and has no subject. Default picks, payouts, standing and locks are unchanged; the choice is local UI state with no save change, and the Wave 15 spectacle selector below completes the pair. `ArenaCallingsPanel` keeps a local `tradeChoices` map, computes the effective `selectedSubjectId` (valid preference else first), previews `arenaCallingOffer(campaign, calling.id, selectedSubjectId)`, and only when `subjects.length > 1` renders a `<select>` with `data-testid="arena-calling-trade-subject-${offer.id}"`, `aria-label="${definition.name} trade subject"`, options `{name} — {detail}`, disabled when the trade is unavailable; 0/1 subjects (including Chemist) render no select. The trade button calls `onTradeArenaCalling(offer.id, selectedSubjectId)` (undefined for Chemist), with callback signature `(id: ArenaCallingId, preferredTradeAssetId?: string) => void`; App's `tradeArenaCalling(id, preferredTradeAssetId?)` forwards the preference to `performArenaCallingTrade(campaign, id, preferredTradeAssetId)`. Exact rules and the owner guide: [`docs/arena-callings.md`](arena-callings.md) §II.1.
- **Wave 15 — Calling spectacle subjects (`arenaCallings.ts`, `ArenaCallingsPanel.tsx`, `PolityView.tsx`, `App.tsx`):** the player now chooses which eligible subject stages a calling's spectacle. `arenaCallingSpectacleSubjects(campaign, id)` returns `ArenaCallingSubjectOption[]` in the launcher's default order, and the fourth argument `arenaCallingOffer(campaign, id, preferredTradeAssetId?, preferredSpectacleAssetId?)` selects an eligible subject or falls back to the first/default at preview; trade and spectacle preferences are independent. Option order/details: **Breeder** and **Eugenicist** living tier-2+ slaves in roster order (`genetic tier N · health H`); **Slaver** living slaves by `combatLevel` desc, `health` desc, id asc (`combat level N · health H`); **Psychiatrist** and **Libitinarius** all asylum inmates in roster order (`psyche P`); **Executioner** asylum inmates (`asylum inmate`) → prisoners (`war captive`) → Unterkind (`Unterkind`); **Chemist** all prisoners in roster order (`war captive`); **Beastmaster** the active tamed beast only (0/1 option, `active beast`). `launchSpectatorBout(category, calling?, subjectId?)` uses a supplied subject id strictly — `poultry_spectacle` looks across inmates → prisoners → Unterkind with the matching `fighter.kind`, `captivi_arena` the prisoner, `monstrum_match` the living tier-2+ slave, `ludi_asyli` the inmate — and an ineligible id returns `false` with the no-fighter toast, never substituting another fighter; other categories ignore it. `stageArenaCalling(id, preferredSpectacleAssetId?)` computes `arenaCallingOffer(campaign, id, undefined, preferredSpectacleAssetId)` and passes `offer.spectacle.assetId` as the third argument for the six spectator branches; Slaver keeps `launchOwnFighterBout('slave_ludus', offer.spectacle.assetId, id)` and Beastmaster keeps the active beast. The panel keeps a local `spectacleChoices` map, computes the effective `selectedSpectacleId` (valid preference else first), previews `arenaCallingOffer(campaign, calling.id, selectedSubjectId, selectedSpectacleId)`, and only when `spectacleSubjects.length > 1` renders `<select data-testid="arena-calling-spectacle-subject-${offer.id}" aria-label="${definition.name} spectacle subject">` labelled **Choose spectacle subject** with `{name} — {detail}` options, disabled when the spectacle is unavailable; 0/1-subject cards render no select (Beastmaster usually none). The spectacle button calls `onStageArenaCalling(offer.id, selectedSpectacleId)`; the callback signature is `(id: ArenaCallingId, preferredSpectacleAssetId?: string) => void`, forwarded by PolityView and App. Boons, purses, standing, locks and saves are unchanged, with no new save field — exact rules in [`docs/arena-callings.md`](arena-callings.md) §II.2.
- **Wave 16 — Doctrinal Office Practica (`officePractices.ts`, `OfficePracticesPanel.tsx`):** the five arena-relevant Doctrinal Offices have **playable practices** — the office's own powers, distinct from the office-flavoured but ungated callings. A practice requires **holding the office** (`currentOfficeId === officeId`) or **the Imperium** (`currentOfficeId === 'imperator'`), and only **one practice per office per cycle** is allowed (`officePractices.lastCycle[officeId] === cycle`); the Imperator can act once in each of the five offices per cycle. The full-width **Doctrinal Office Practica** panel (`office-practices`, kicker **The Offices at Work**, subtitle **Hold the office (or the Imperium) · one practice per office each cycle**) mounts in **Polity → Arena** after `ArenaCallingsPanel`, in its own `lg:col-span-12` cell, with five cards (`data-office-practice="<id>"`) in `OFFICE_PRACTICE_IDS` order — `eugenicist`, `chemist`, `psychiatrist`, `executioner`, `libitinarius`. Each card shows a subject selector only when more than one eligible subject exists (`office-practice-subject-<id>`, aria-label `<Name> practice subject`, `{name} — {detail}` options, local fallback to the first valid subject) and three protocol buttons (`office-practice-<office>-<protocol>`, disabled when unavailable or with no subject) that call `onPerformOfficePractice(view.id, protocol.id, selectedSubjectId)` → App `performOfficePracticeAction` → `performOfficePractice(campaign, officeId, protocolId, subjectId)`, setting the campaign and showing the result toast. **Wave 18 rewrote the numbers and the card:** see the Wave 18 bullet below and the owner guide [`docs/office-practica.md`](office-practica.md) for the current per-protocol costs, the Eugenicist strains, the Chemist's two-dose cap, the swapped Psychiatrist outcomes, the Executioner's deeds and Quiet Mercy release, the grid-capped Anatomical Study and the Chancery Audit. **The psychology on the sand:** `PsychState = 'steady' | 'feral' | 'serene' | 'devout' | 'lucid'` is stored on `Slave.psychState?`, `AsylumInmate.psychState?` and (Wave 18) `Prisoner.psychState?`; `applySubjectPsychologyToEncounter(combat, campaign, subjectId?)` (subject id explicit or `combat.spectatorBout?.fighter?.id`) applies the state to **living `player` units only**, matching `ally_bout_<id>`, `slave_<id>`, `ally_<id>` or `pet_<id>`: `feral` `attack + max(2, round(attack × 0.15))` and `maxHp − max(1, round(maxHp × 0.10))` (hp clamped), `serene` `shield + 8`, `devout` `maxHp + max(2, round(maxHp × 0.15))` (hp raised and capped) and `attack − max(1, round(attack × 0.05))` (floor 1), `lucid` `attack + round(attack × 0.10)` and `shield + 4`; `steady`/absent/invalid unchanged. It never mutates its input, returns the same combat when nothing changes, and is called in both `launchSpectatorBout` and `launchOwnFighterBout` after `createCombatEncounter` and **before `applyArenaCallingBoon`**, passing `fighter.id` — so the state applies to normal arena cards and calling spectacles and **stacks with the calling rank boons**. Care (`rehabilitateInmate`) returns an inmate's `psychState` to `steady`. **Save:** `CampaignState.officePractices?` holds `{ lastCycle?: Partial<Record<OfficePracticeId, number>> }`; `saveSystem.ts` registers `officePractices: (value) => normalizeOfficePractices(value)` (non-objects/missing → `{}`, unknown ids dropped, stamps finite non-negative integers, floored; legacy saves load empty). `createInitialCampaign` never seeds it; no migration is needed. Full protocols, subject lists, copy and wiring: [`docs/office-practica.md`](office-practica.md).
- **Wave 17 — Doctrinal Office pavilions in the 3D Imperium (`ImperiumWorld3DView.tsx`, `App.tsx`):** the five playable offices are now physical pavilions in the open plaza before the palace — **eugenicist** `(-5.4, 2.7)` teal octahedron, **chemist** `(-2.8, 4.0)` violet icosahedron, **psychiatrist** `(0, 4.4)` blue sphere, **executioner** `(2.8, 4.0)` red cone, **libitinarius** `(5.4, 2.7)` gold cube — each a marble dais, basalt pedestal, brass torus band, glowing `MeshBasicMaterial` glyph and a name/Latin label, every mesh pickable as `entity_office_<id>`. A new `offices` landmark (**Doctrinal Offices**, camera `[0, 7.2, 13.5]` → `[0, 0.4, 2.6]`) selects the held playable office, else the eugenicist; the top-panel strip `world3d-offices` holds five `world3d-office-chip-<id>` chips (`aria-pressed`, **`· Your office`** when held) that jump to the landmark and select that dossier. Each dossier has category **Doctrinal Office** — `Office of the <Name>`, subtitle `<latin> · Your Office` / `Not currently held`, access and eligible-subject lines from `officePracticeView`, the office plate, and **Open Office Practica** (`{ kind: 'office_practice' }`). The action calls `onOpenOfficePractica`; App clears the guide tab, sets it to `arena` on the next tick and switches to Polity, landing on the Arena tab where `OfficePracticesPanel` lives (fallback `onNavigateTheater('polity')`). No save change. Full pavilion, camera, metadata and chip reference: [`docs/office-practica.md`](office-practica.md) §XII.
- **Wave 17 — Compact Ludus Magni board & collapsed Arena Circuit (`ArenaSeasonBoard.tsx`, `PolityView.tsx`):** the active season board now opens compact: only the `arena-season-header` and the `arena-season-next-action` strip are visible; the rivals list, full patron cards, detailed Grand Munus, recap and honours remain in the DOM inside `data-testid="arena-season-details"` with `hidden={!detailsOpen}` (local `detailsOpen` starts `false`) and are revealed by `arena-season-details-toggle` (`aria-expanded`, `aria-controls="arena-season-details"`, **Show tournament details** / **Hide tournament details**). The strip offers `arena-quick-stage` (**Stage {patronName}'s card** → `onStagePatron`) only when an open patron request is stageable in `programme` and not expired, `arena-quick-finale` (**Enter the Grand Munus** → `onEnterFinale`) when the finale is offered, and otherwise a hint; the none-phase board is unchanged. In the Arena, **Arena Circuit & Imperator's Demand** is a default-collapsed `<details data-testid="arena-circuit-details">` whose content remains in the DOM, with **Arena Opponents & Rewards** outside it. No tournament rule, engine value or save changed. Exact copy and hooks: [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §IV.
- **Wave 18 — Office balance, the Chancery Audit, simpler office/arena UI and new office art (`officePractices.ts`, `OfficePracticesPanel.tsx`, `PolityView.tsx`, `ImperiumWorld3DView.tsx`, `benevolenceEngine.ts`, `saveSystem.ts`, `types.ts`):** **Balance** — the Eugenicist costs `60 DA` + `15 energy`; Venator is `agility +4`/`might +2`/`health −8` (no cunning) and Oracle is `intellect +4`/`resilience +3`/`health −6` (no charisma) and sets `psychState = 'lucid'`; the Chemist (`20 energy`) now targets living slaves **and all prisoners** (`Living slave or war captive`; prisoner detail `War captive · <psych label>`), writes `Slave.lastDraught` (never `experimentalStrain`, so a splice marker survives) and `Slave.chemistDoses` (0–2) — **only the first two doses per slave** add stats, later doses only shift `psychState`/health, and a prisoner gets only `Prisoner.psychState`; the Psychiatrist costs **per protocol** (Catharsis `15 DA`, Aversion `5 DA`, Conditioning `10 DA`) and its outcomes were swapped (Catharsis serene + ethics `+2`, Aversion devout + ethics `−3`, Conditioning feral + ethics `−2`); the Executioner's Public Example adds tyranny `+2`, ethics `−4` and origin nation stability `−2` and records an `execution` deed + prisoner remains, Rooster Farce pays `25 + round(intel × 0.75)` (intel clamped 0–100; 20 → 40, 100 → 100) with ethics `−4` and the same deed/remains, and **Quiet Mercy now releases the prisoner** (removed from `prisoners`, no execution deed/remains, `mercy` deed); the Libitinarius's Grave adds `faithLevel +2`, and Anatomical Study is capped by `aetherCapacity(campaign)` (`300`, `500` with the void capacitor) and unavailable with `The aether grid has no room for another charge.` below `20` headroom. **Psych-state tradeoffs** — feral `+15%` attack (min `+2`) and `−10%` max HP, serene `+8` shield, devout `+15%` max HP (min `+2`, hp raised) and `−5%` attack (floor 1), lucid `+10%` attack and `+4` shield; `PSYCH_STATE_LABELS` and the new helper formulas are pinned in the owner guide. **Rehab** — `rehabilitateInmate` sets the treated inmate's `psychState` to `steady`. **Chancery Audit** — every protocol carries a static `auditVerdict`/`auditRemark` (`CHANCERY_AUDIT_LABELS`, `CHANCERY_AUDIT_DELTA { sealed: -1, noted: 0, flagged: +2 }`, `CHANCERY_AUDIT_GLOSS`); `chanceryAudit(officeId, protocolId)`, `applyChanceryAudit(campaign, officeId, protocolId)` (only while `isMarkusInPower(campaign)` and not `endingReached`; clamps existing `markusDispleasure` 0–100; never levies/purges directly — `stepMarkusLedger` stays the single collector) and `chanceryAuditSuffix(verdict, remark, delta, inPower)` append ` Chancery audit — SEALED|NOTED|FLAGGED: “remark”` (plus ` (advisory)` when not in power) and ` The ledger eases.` / ` The ledger is marked against you.` only in power; no new save field. **UI** — each office card is an accordion (`office-practice-toggle-<id>`, `aria-expanded`, `aria-controls="office-practice-body-<id>"`, `openOffices` local state, current office or the Imperator's first ready office open by default, body `hidden={!open}` but mounted, collapsed one-line reason), `officeLocked = !view.officeHeld`, per-office banner art, a `office-practica-audit` strip with `data-markus-in-power`, Markus art, the SEALED/NOTED/FLAGGED in-power/advisory copy and a standing line from `markusStandingTier`/`markusPurgeImminent` (never the raw number), per-protocol audit chips (`office-practice-audit-<office>-<protocol>`, `data-audit-verdict`) with italic remark and gloss tooltip, and a psych legend derived from `PSYCH_STATE_LABELS` with the new tradeoffs and the psyche/rehabilitate explanation. **Arena** — `ArenaSeasonBoard` moved out of the left 5-column into a full-width `lg:col-span-12` `data-testid="arena-season-mount"` cell above the left/right games row after *Ludi Cursus*; the Gladiator Games hero image + `ArtPlateStrip` now sit in a default-closed `<details data-testid="arena-gallery-details">` summary **Gallery of the sands**; the compact board is unchanged. **Art** — six new files `office_*.jpg` in `src/assets/images` with new `ASSET_PATHS.officeEugenicistArt`, `officeChemistArt`, `officePsychiatristArt`, `officeExecutionerArt`, `officeLibitinariusArt`, `officeMarkusAuditArt`, used as the panel banners, audit strip and 3D dossier `OFFICE_WORLD_META.imagePath`; the artwork-gallery plates are XCII–XCVII. **Save** — optional `Slave.chemistDoses`, `Slave.lastDraught`, `Prisoner.psychState`; `saveSystem` clamps `chemistDoses` 0–2 and the prisoners object-array keeps `psychState`. Full rules, verdict table, exact copy and edge cases: [`docs/office-practica.md`](office-practica.md).
- **Wave 19 — Clear Arena & Balance Follow-through (`ArenaCallingsPanel.tsx`, `PolityView.tsx`, `undertakerLifeEngine.ts`, `officePractices.ts`, `psychwarEngine.ts`):** **Calling accordion** — the Eight Callings panel's long introduction moved into a default-closed `<details data-testid="arena-callings-about">` with summary **How the Eight Callings work**. Each calling card's header is the toggle button `arena-calling-toggle-<id>` (`aria-expanded`, `aria-controls="arena-calling-body-<id>"`); local `chosenCalling` state starts `undefined`, `defaultExpandedId` is the first calling with any available trade or spectacle (else the Breeder), and `expandedId = chosenCalling === undefined ? defaultExpandedId : chosenCalling`. Only one card opens at a time and clicking the open header closes every card (`null`). The header, Latin/office/name/rank, blurb, standing progress bar and status chips (`Trade ready · +<payout> DA` / `Trade locked`; `Spectacle ready` / `Spectacle locked`) stay visible; the action grid (trades, spectacles, subject selectors, boons and reasons) sits in `id="arena-calling-body-<id>"` with `hidden={!isExpanded}` and stays mounted, keeping every prior testid. **Arena quick nav** — the top of the Arena tab gains `data-testid="arena-quick-nav"` (label **Arena quick nav**) with four smooth-scroll buttons `arena-quick-nav-tournament`, `arena-quick-nav-callings`, `arena-quick-nav-offices` and `arena-quick-nav-menagerie` targeting the season board, callings panel, office-practices panel and the right Menagerie section (`data-testid="arena-menagerie"`). **Undertaker bleed** — `stepUndertakerLife` now subtracts `min(2, round(stigma / 40))` from `ethicalScore`, clamped `−100..100`. Bands are read after the +5 gain (`stigma = min(100, stigmaBefore + 5)`): `0` at `< 20`, `−1` at `20–59`, `−2` at `60+` (no more `round(stigma / 20)` / `−5` at stigma `100`); the wage, stigma gain/decay, spouse grievance and heir psyche effects are unchanged. **Remains legibility** — the Libitinarius practice's subject detail is `awaiting the rites · <Kind> · <cause> · cycle <N>` with 'Heir' / 'Spouse' / 'Slave' / 'Prisoner' / 'Citizen' / 'Other' (`targetLabel` stays `Remains awaiting the rites`); the calling trade's own detail stays the shorter `awaiting the rites`. **Enslavement carries the mind** — `enslaveInmate` copies the inmate's `psychState` (when present) onto the new slave and resets the source inmate's `psychState` to `steady`; an enslaved inmate fielded by an asylum spectacle still reads the carried state through the slave twin (no split-brain). All five changes alter no save shape and no other engine value. Full rules: [`docs/arena-callings.md`](arena-callings.md), [`docs/office-practica.md`](office-practica.md), [`docs/family-relationships.md`](family-relationships.md).
- **Wave 20 — Fields yield grain & the granary market (`slaveEconomyEngine.ts`, `PolityView.tsx`, `App.tsx`):** working slaves now tend **`1` grain each per cycle** (`slaveFoodYield`; idle `0`), added to the clamped granary (cap `10,000`) **before** meals are counted: a working full-ration slave nets **−1** food (`10 + 1 − 2 = 9`), a working reduced-ration slave nets **0** and can feed their own keep from an empty granary, an idle full-ration slave still starves without stock, and an idle reduced-ration slave eats `0`. `buySlaveGrain(campaign)` sells a **`25`-grain batch for `40 DA`** with **no stage gate** (cap `10,000`; refuses at the cap with `The granary is already full.` and below `40 DA` with `Requires 40 DA to buy grain.`; a partial batch near the cap still costs the full `40 DA`; a non-finite stock is treated as `0`; the input campaign is untouched). The Servitude header shows `data-testid="slave-grain-status"` (`Food … · fields +… · upkeep …` plus `· short …` when `max(0, upkeep − stock − yield) > 0`) and a `data-testid="slave-buy-grain"` **Buy Grain (+25 · 40 DA)** button (disabled at the cap or under `40 DA`), wired in `App.tsx` to `buySlaveGrain`. No save shape change. Full rules, tables and counsel: [`docs/servitude-and-the-slaver.md`](servitude-and-the-slaver.md).
- **Wave 21 — Granary ration policy & discipline limits (`slaveEconomyEngine.ts`, `PolityView.tsx`, `App.tsx`):** `SlaveRationPolicy = 'all_full' | 'idle_reduced' | 'all_reduced'` with `SLAVE_RATION_POLICIES` in that order. `setSlaveRationPolicy(campaign, policy)` is a pen-wide administrative order returning `{ state, ok, message }`: living workers/idle are set to `full`/`full` (`all_full`), `full`/`reduced` (`idle_reduced`) or `reduced`/`reduced` (`all_reduced`); dead slaves are untouched and there is **no health, DA or food change** (no free heal, no wear) and no new save field. The input campaign is not mutated; the message is mirrored into `markusBriefing`. Refusals: unknown policy → `Unknown ration policy.`; no living slaves → `No living slaves in the pens.` (campaign untouched). Labels are `full rations for the whole pen`, `full rations for workers and reduced rations for the idle`, `reduced rations for the whole pen`; the success message is `Ration policy set — ${label}; ${changed} slave(s) changed.` (`1 slave changed.` singular) or, when nothing changed, `The pen already follows the ration policy: ${label}.` The four discipline commands are now **idempotent at their limits** — `work_harder` at `workRate >= 100`, `eat_less` on `reduced`, `work_less` at `workRate <= 0`, `eat_more` on `full` return the same slave with **no health effect** (so repeated Eat More gives no free `+6`; normal changes keep `−4`/`+6`). The Servitude tab takes `onSetSlaveRationPolicy: (policy: SlaveRationPolicy) => void`, renders `data-testid="slave-ration-policy"` (**Ration policy**) with buttons `slave-ration-policy-<policy>` labelled **Full rations**, **Workers full · idle reduced**, **All reduced**, and `App.tsx` imports `setSlaveRationPolicy` and passes a functional `setCampaign((prev) => …)` updater that shows `res.message` and returns `res.state`. Each slave's stats row shows `Eats {slaveFoodCost(slave)} · tends {slaveFoodYield(slave)}`; per-slave **Work Harder** / **Eat Less** / **Work Less** / **Eat More** buttons are disabled at their limits (`workRate >= 100`, `rations === 'reduced'`, `workRate <= 0`, `rations === 'full'`) with `disabled:opacity-40 disabled:cursor-not-allowed`. Full rules, tables and counsel: [`docs/servitude-and-the-slaver.md`](servitude-and-the-slaver.md) §III.2 and §III.5.
- **The crowd's demand (`crowdDemand.ts`):** every *Gladiator Games* card — the sovereign's own *Munera* and Spectator Sands alike — opens with exactly one live objective drawn deterministically from the card, the arena record and the cycle: *First Blood*, *The Butcher's Toll*, *Give Them a Show*, *Loose the Beast* or *Swift Doom*. The banner shows the demand, the crowd's line and its live progress; a met demand pays its coin, fervor and fame once at settlement (a failed one adds boredom and no coin), never folded into the fixed purse. The five kinds, their terminal-state conditions and the reward bands are tabulated in [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §II.
- **The arena career (`arenaCareer.ts`):** the arena record keeps a newest-first ledger of the last few settled cards — the card, win or loss, spectacle, grade and the purse paid before bonuses — and the title above the fighter (*Sand-Rookie* → *Crowd's Darling* → *Champion of the Sands* → *Pride of the Amphitheatre* → *Legend of Atlantis*) is derived, never stored, from arena fame, wins and the current streak. The arena's career strip shows the title, fame, streak, the next rung and the last three results; the exact thresholds and the ledger's cap and sanitising rules are in [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §II.
- **Champion's Court (`championCourt.ts`):** accepting a living-world `arena_challenge` opens a real *Gladiator Games* card with the named challenger on the sand — the strongest enemy is branded as the champion (`+20%` health, `+2` attack, `+1` armour, `champion` tag) — and a Champion's Court banner names the challenger, the target and the stake. The stake adds its own win/loss swing (Purse `+150 / −50 DA`, Crowd's favour `+8 / −6` fervor, Honour `+4 / −3` Dominance) on top of the ordinary `+2 / −2` Dominance and `+6 / −4` fervor; see [`docs/living-world-dispatches.md`](living-world-dispatches.md) and [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md).
- **Ludus Magni — The Patron Season (`arenaSeason.ts`, `arenaRivals.ts`, `arenaPatronage.ts`, `arenaStipulations.ts`):** the **Ludus Magni — The Patron Season** board in **Polity → Arena** (magistrate+) proclaims a season, or the next cycle proclaims it. Named rival champions fight off-screen showcases each cycle; named citizen and nation patrons post victory-gated cards under the vows of the sand, and **Stage the patron's card** turns one into a real rival-branded *Gladiator Games* bout with its stipend. A player laurel table ranks the field, unanswered cards lapse at the cycle turn, and the leading laurel-holders enter the Grand Munus finale for the crown, purse and living-world ledger swings. The active board opens in the **compact next-action view**: the header and the `arena-season-next-action` strip are visible, with `arena-quick-stage` / `arena-quick-finale` only when that action is possible, while the rivals, full patron cards, Grand Munus detail, recap and honours sit behind the **Show tournament details** / **Hide tournament details** toggle (hidden in the DOM until expanded). The exact cycles, stipends, laurel rows, finale payouts and ledger deltas are tabulated in [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §IV.

---

## VIII. Global War Table, Live News, Maps & Saves

- **10 Geopolitical Theaters:** *Europa*, *North Atlantic*, *Mediterranean*, *Eurasia*, *Pacific*, *Southern Dominion*, *Celestial Mandate*, *Vedic Accord*, *Terra Australis*, and *Lagos Concord* (`INITIAL_NATIONS` in `src/game/data.ts`), linked by `§A.7` AMS trade corridors.
- **Nation Dispatches (`magistrate`+):** the powers act first and the throne answers in the **Dispatches** drawer. A hostile power **demands tribute** (pay, refuse with a casus belli, or counter), a neutral court at standing `20` or better may offer an **alliance** (swear it for `200 DA`, decline, or counter for `120 DA` and let its tribute demand follow next cycle), saboteurs stage a **border raid** on a real power plant or the data sanctuary (retaliate, fortify, negotiate, or ignore), and two other powers may go to **foreign war** while the throne decides whether to back a side, mediate, or sell arms to both.
- **The relations ledger & the economy of the map:** every pair of powers — the throne included, written as `imperium` — carries a standing; a war is a pair at war, and a declaration cuts the trade routes that touch either belligerent. A silent throne severs every lane touching either court; backing a side reopens that side's other lanes and keeps the other's severed, while the pair lane between the belligerents stays cut either way. Mediation or the war's own exhaustion reopens everything. The War Table's corridor map is the visible bill of every answer given in the drawer, and the same ledger drifts every cycle whether the throne acts or not.
- **The Dispatches inbox:** the HUD **Dispatches** button carries a badge counting unanswered cards and opens the drawer over any theater without pausing the campaign. The **Nations** tab holds the powers, the **Court** tab the petitions, scandals and feuds, and each card names its actor, its price menu and the cycle after which it lapses. Nation and court rules, the caps and the lapse costs live in [`docs/living-world-dispatches.md`](living-world-dispatches.md).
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

`deeds` counts every deed-ledger entry — merciful acts included; `laws` counts enacted laws plus imperial dictates (`imperialDictates.length + enactedLawIds.length`) — **not** Laws Drafted (`lawsDrafted`); `missions` is `stats.autonomousMissionsCompleted` (completed autonomous-citizen missions), not a general mission count.

At **Tutored** (`score ≥ 52`), Markus acts once automatically without a consent prompt: he terminates your provisional companion mid-word, locks the companion selector, installs himself (`profile.companionId → 'markus'`, recording the prior construct in `markusTakeover`), and reveals that **he rules Atlantis behind the Public Throne** and **chose** you to wear the *Imperator* / *Divus* mantle while his Shadow Chancery holds the ledger (§2.10). Tutor lines into `markusTutorFeed` are capped at 12 and de-duplicated.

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
2. **Deify the Imperator (*Imperator Deus*):** Creed + Imperator office + `≥ 50` Faith + `1,000 DA` + `120` Aether Cores (`+30` Faith, `+10%` Dominance).
3. **Proclaim *Divus Atlantis*:** Creed + Deification + Imperator office + `≥ 80` Faith + **every nation allied or subjugated** + `3,000 DA` + `200` Aether Cores (`endingReached = 'apotheosis_divus'`). Each subjugated nation yields **`40 DA` tribute** against **`25 DA` garrison upkeep** (`+15 DA` net/cycle).

---

## XII. 3D Imperial Set-Pieces, Unified Character Stage & Contextual Gating

### 1. Six Animated Three.js Set-Pieces + Unified 3D Character Stage
- **3D Interrogation (`Interrogation3D`):** Examinator-III paces before a chained captive with dread/pain pulses matching moral stance.
- **3D Breeding Laboratory (`BeastBreeding3D`):** Two parents mingle in glowing aether vats before the progeny rises in its derived `beastAppearance` palette.
- **3D *Zersetzung* Performance (`Zersetzung3D`):** Shadow observers close in around a solitary apartment with technique-specific props (dead bird, pebble counters, hired actors, turning clock, slowing cog) as the target’s psyche-aura rots from teal to crimson.
- **3D Torture Dungeon (`TortureDungeon3D`):** Torch-lit cell corridor housing the Iron Chair, the Wheel, and the Rack.
- **3D Beast Zoo (`BeastZoo3D`):** Ring of Menagerie pens displaying up to six live-colored beasts and a patrolling keeper.
- **3D Slave Ranch (`SlaveRanch3D`):** Field labor under a whipping overseer, genetic mutation vat, and exhaustion mortality.
- **Unified 2D + 3D Character Stage (`CharacterStage3D`):** Single offscreen `WebGLRenderer`-to-2D-canvas blit (`characterSnapshotRenderer.ts`) rendering live 3D rigs alongside 2D portraits for Sovereign, Markus Vellus, Examinator-III, Imperator Aurelian Prime, Companions, Citizens, Spouse, all Heirs, Subjects, Leaders, and Beasts.

### 2. Shared Cinematic Layer (`atmosphere.ts` & `CinematicOverlay.tsx`)
All 3D set-pieces plus **`CombatArena3D`**, **`ImperiumWorld3DView`**, and **`CitadelScene3D`** share ACES filmic tone mapping, sRGB output, PCF soft shadows (`configureCinematicRenderer`, `shadowizeLight`, `enableFloorShadows`, `enableRigShadows`), drifting dust motes (`addDustMotes`), PBR presets (`ATMOSPHERE_MATERIALS`), and a vignette/film-grain/scanline overlay (`CinematicOverlay`). `CombatArena3D` renders the Amphitheatrum's real-time, auto-resolved show and the non-arena turn-based AP missions alike.

### 3. Inline-SVG Feature Emblems (`src/components/FeatureEmblems.tsx`)

| Emblem | System | Emblem | System |
| :--- | :--- | :--- | :--- |
| `SleeperCellEmblem` | Sleeper Cells | `InterrogationEmblem` | Imperial Interrogation |
| `EspionageEmblem` | *Manus Velium* Espionage | `AccusationEmblem` | Accusations / Amphitheater |
| `EnergyEmblem` / `WonderWeaponEmblem` | Five-Year Plans | `CourtingEmblem` | Courtship |
| `CouncilEmblem` | Councils & Departments | `DiceEmblem` | Dice-Roll Creation |
| `LineageEmblem` | *Leges Familiae* | `SlaverEmblem` | Servitude & *Manciparius* |
| `DictateEmblem` | Imperial Dictates | `BellumTotaleEmblem` | Total War |

### 4. Contextual UI & Engine Stage Gating (`progressionGuide.ts`, `actionGating.ts`, `access.ts`)
Locked tabs, sub-tabs, and invalid actions are omitted from the DOM (`canAccessStageFeature`, `canAccessStageTheater`). Most are enforced at engine/save-load boundaries (`canPerformStageGatedAction`, `canLaunchCombatMission`, `coerceSavePayload`), but some — the slave raid and remains disposal — are gated only by their UI surfaces:
- **Genetic Experiment (Slaves):** Shown only at `hegemon` while holding **Eugenicist** or **Imperator**.
- **Splice Genetics / Hybrid-Breed (Beasts):** Shown once **Genetic Splicing** is researched (ungated by alignment).
- **Asylum Experiment:** Shown only while holding **Psychiatrist** (or **Imperator**) when inmates exist.
- **Declare Atlantis a Religion / *Divus*:** Religion appears at `hegemon` & `≥ 85%` Dominance; *Divus* appears once Creed + Deification + **Imperator** are held, listing remaining gates (`80` faith, all nations allied/subjugated, `3,000 DA`, `200` Aether Cores).
- **Torture Techniques:** The dungeon opens at `hegemon` when prisoners exist. **Coercive** techniques are gated by office (*Aether Coil* → **Executioner**; *Iron Chair*, *Wheel*, *Debility*, *Sensory Deprivation*, *Dread* → **Interrogator**; *Mirror of the Soul* → **Torturer**), while non-coercive elicitation (*Cold Interrogation*, *Truth Serum*, *Interrogative Suggestibility*) remains open to any sovereign.
- ***Legio Superorganico*:** Deployment buttons appear once `hegemon` and legion-ready war-stock exist.

---

## XIII. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Polity, 22 doctrinal offices & BFT vote | `src/game/polityEngine.ts` |
| 5-Stage Progression, Contextual Gating & Guided Next Step | `src/game/progressionGuide.ts`, `src/game/actionGating.ts`, `src/components/CampaignObjectivesPanel.tsx` |
| Strategy, legislative gate, petition, Imperial Dictates & 30-node `SKILL_TREE` | `src/game/strategyEngine.ts`, `src/game/imperialDictates.ts`, `src/game/access.ts`, `src/game/data.ts`, `src/components/SkillTreeView.tsx` |
| Real-time arena show, live book, hazards & audio | `src/game/arenaShow.ts`, `src/game/arenaAudio.ts`, `src/game/spectacleInterventions.ts`, `src/components/CombatArena3D.tsx` |
| Non-arena 3D AP combat, audiences, portraits & save ledgers | `src/game/combatEngine.ts`, `src/components/CombatArena3D.tsx`, `src/game/characterPortraits.ts`, `src/game/audienceEngine.ts`, `src/game/saveSystem.ts` |
| Markus Tutor takeover, Pragmatic Tithe, Conduct Stance & Throne Mood | `src/game/markusTutorEngine.ts`, `src/game/titheEngine.ts`, `src/game/doctrineStance.ts`, `src/game/imperatorTemperament.ts` |
| Cinematic 3D layer, CharacterStage3D & 3D set-piece components | `src/components/scene3d/atmosphere.ts`, `src/components/CharacterStage3D.tsx`, `src/components/scene3d/characterSnapshotRenderer.ts`, `src/components/CinematicOverlay.tsx`, `src/components/FeatureEmblems.tsx`, `Interrogation3D.tsx`, `BeastBreeding3D.tsx`, `Zersetzung3D.tsx`, `TortureDungeon3D.tsx`, `BeastZoo3D.tsx`, `SlaveRanch3D.tsx` |
| Living-world dispatches, the two ledgers & the Dispatches drawer | `src/game/livingWorld/model.ts`, `src/game/livingWorld/step.ts`, `src/game/livingWorld/nationAgency.ts`, `src/game/livingWorld/characterAgency.ts`, `src/components/WorldDispatchInbox.tsx` |
| Spectacle show bill, crowd mood, graded purse & pre-fight wager | `src/game/arenaBarker.ts`, `src/game/crowdMoodEngine.ts`, `src/game/spectacleGrade.ts`, `src/game/spectacleInterventions.ts`, `src/game/arenaWager.ts`, `src/components/CombatArena3D.tsx` |
| Ludus Magni — Patron Season rivals, patrons, stipulations & board | `src/game/arenaSeason.ts`, `src/game/arenaRivals.ts`, `src/game/arenaPatronage.ts`, `src/game/arenaStipulations.ts`, `src/components/ArenaSeasonBoard.tsx` |
| Eight Callings of the Ludus — calling offers, office callings, standing, panel | `src/game/arenaCallings.ts`, `src/components/ArenaCallingsPanel.tsx` |
| Doctrinal Office Practica (Waves 16–18) — office-gated protocols, Chancery Audit, accordion/art UI, psych states & arena helper | `src/game/officePractices.ts`, `src/components/OfficePracticesPanel.tsx`, `src/game/saveSystem.ts` |
| Unit verification suites | `src/game/polityEngine.test.ts`, `src/game/skillTree.test.ts`, `src/game/combatEngine.test.ts`, `src/game/overhaulAcceptance.test.ts`, `src/game/livingWorldModel.test.ts`, `src/game/livingWorldNations.test.ts`, `src/game/livingWorldCharacters.test.ts`, `src/game/livingWorldSave.test.ts`, `src/game/arenaBarker.test.ts`, `src/game/crowdMoodEngine.test.ts`, `src/game/spectacleGrade.test.ts`, `src/game/arenaSeason.test.ts`, `src/game/arenaRivals.test.ts`, `src/game/arenaPatronage.test.ts`, `src/game/arenaStipulations.test.ts`, `src/game/arenaSeasonIntegration.test.ts`, `src/game/officePractices.test.ts`, `src/game/officePracticesUi.test.ts` |

- See also: [`docs/lore-doctrine-and-culture.md`](lore-doctrine-and-culture.md), [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md), [`docs/family-relationships.md`](family-relationships.md), [`docs/living-world-dispatches.md`](living-world-dispatches.md), [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`docs/arena-callings.md`](arena-callings.md), [`docs/office-practica.md`](office-practica.md), [`docs/pets-and-beasts.md`](pets-and-beasts.md), [`docs/finance-engine.md`](finance-engine.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md)

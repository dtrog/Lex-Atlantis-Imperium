# Domus Imperii — Family, Household, Tavern, Vice, Undertaker & Insane Asylum

> **Codex Classification:** Volumen I (*Leges Familiae*) · Volumen VIII (§8.7 `_Schuld`, §8.9 *Lex Debiti Monetarii*) · Volumen XVI (§16.1 *Speculum Mentis*)  
> **Principium:** *"Pactum ruptum, fidem frangit."* — §1.11 · *"Debitum vinctum, pudor perpetuus."* — §8.9 *(A broken household pact fractures faith; unpaid debt reaches even the hearth.)*  
> **Archival Seal:** *Observed and catalogued by the Chancery of Markus Vellus, Magister Umbrae (§2.10)*

![Imperial Courtship — Alliances & Loyalty Inside the Domus](../src/assets/images/lore_courtship.jpg)

> *Markus Vellus:* "Magistrates who govern ten nations effortlessly are often undone by one neglected spouse at the dinner table. Your consort and heirs are not passive multipliers; they remember every compliment, every slight, and every reckless wager. Keep grievance at twenty for kindness and never let it near twenty-five, where violence and flight begin, watch what the children whisper, control the tavern and the vice vaults, and understand when the **Libitinarius** or **Medicus Animi** must step across your threshold to sweep away ash, stigma, and broken minds."

---

## I. *Patria Potestas* & the Sovereign Hearth

In classical Rome, the *paterfamilias* wielded *patria potestas* — including *ius vitae necisque*, the sovereign right of life, death, discipline, and disposal over his entire house. Neo-Roma Atlantis elevates that authority into codified imperial law (**Volumen I *Leges Familiae***):

- **Absolute Domestic Prerogative:** The sovereign commands marriage, heir tutoring, discipline, exile, asylum commitment, and crisis liquidation under **§1.1–§1.16** as constitutional discipline rather than private whim.
- **Dynastic Politics:** Following the Julio-Claudian *domus Augusta*, marriage is an instrument of alliance and succession. Your consort advances personal demands, reacts to neglect, and — if pushed to murderous grievance — may poison the sovereign.
- **Debt Bondage (*Nexum*) Perfected:** Where ancient Rome abolished *nexum*, Atlantis preserves personal liability under **§8.9**: a sovereign trapped in Debt Crisis may liquidate heirs and slaves to satisfy creditors, wearing the **Gambling Addict** brand before the Forum.
- **Clinical Laundering of Infamy:** Through the **Insane Asylum** and the Rank 5 **Psychiatrist (*Medicus Animi*)**, the Imperium supplies both genuine neural care and sovereign reputation laundering — turning broken minds into silence, research energy, or a spotless ledger.

![The Bloodline Ledger — Dynastic Lineages Recorded in Gold and Crimson](../src/assets/images/lore_breeding_ledger.jpg)

---

## II. The Domestic Ledger, 2D+3D Gallery & Succession (`domus` Stage)

```mermaid
flowchart LR
  COURT[Courtship >= 60\nAffinity >= 45] --> WED[Seal Matrimonium\nUnlocks Domus & Lineage]
  WED --> CARDS[2D + 3D Character Cards\nSpouse & Every Heir]
  CARDS --> HEIR[Tutor Heirs · 4 Doctrines\nMartial · Jurisprudence · Intrigue · Commerce]
  HEIR --> SUCC[Designate Heir & Ascend\nGeneration 2+ Continuity]
```

![Domus Imperii — Characters, Dynasty & 2D+3D Stage](../src/assets/images/diagram_domus_dynasty.jpg)

### 0. Unlocking `domus` & Unified 2D + 3D Spouse & Heir Galleries (`CharacterStage3D`)
The **House & Lineage** workspace unlocks cleanly at Stage 4 (`domus`: active Courtship, Marriage, Heirs, Rank ≥ 3, or Dominance ≥ 28%). Contextually invalid buttons — such as `Welcome Heir` before marriage, or `Dose`/`Serve`/`Strike` actions for absent family members or missing Drug Labs — are hidden from the DOM until their preconditions exist.

Succession is designation-gated: once a **Heres Designatus** exists, `ascendAsHeir` refuses every other heir; a legacy lineage with no designation still passes the mantle, so older saves keep their succession path. On ascension the heir's inherited Fortune (`LCK`) carries into the new sovereign; a legacy heir without a Luck value falls back to the neutral `6`.

Every member of the *Domus Imperii* renders **both** a bespoke 2D portrait (`getCharacterPortrait`) and a live 3D rig (`<CharacterStage3D />` powered by one shared offscreen `WebGLRenderer`-to-2D-canvas blit in `characterSnapshotRenderer.ts`):

| Member | 2D Illustration (`ASSET_PATHS`) | 3D Rig Differentiation (`rigFactory.ts`) |
| :--- | :--- | :--- |
| **Patrician Consort (Female / Male)** | `portrait_spouse_female.jpg` · `portrait_spouse_male.jpg` | Gender-accurate diadem + crimson-gold stola vs. patrician toga + laurel, plus mood rim lighting (`content` gold → `vengeful` crimson) |
| **Imperial Heirs (Son / Daughter / Doctrine)** | `portrait_heir_son.jpg` · `portrait_heir_daughter.jpg` · `portrait_heir_martial.jpg` · `portrait_heir_scholar.jpg` | Differentiated by `gender`, `doctrineFocus` (*Martial* sword+plume, *Jurisprudence* scroll+laurel, *Intrigue* staff+void halo, *Commerce* gold trim), and *Atlantis Mädchen* crimson-gold sash |

![Patrician Consort (Female) — Domina of the Domus Imperii](../src/assets/images/portrait_spouse_female.jpg)

![Patrician Consort (Male) — Dominus of the Domus Imperii](../src/assets/images/portrait_spouse_male.jpg)

![Imperial Heir — Patrician Son](../src/assets/images/portrait_heir_son.jpg)

![Imperial Heir — Patrician Daughter & Atlantis Mädchen](../src/assets/images/portrait_heir_daughter.jpg)

### 1. The Happiness Economy (`familyRelationships.ts` / `spouseDynamics`)
Your spouse tracks **grievance** (`0` = adoring … `100` = murderous), and your children track **devotion** (`childrenHappy`, `0–100`). Neglect raises grievance each cycle by the drift `+(4 + (evil ? 4 : 0) + (pendingDemand ? 3 : 0))` — where `evil` means **the spouse agent's own `ethicalScore < -20`** (not the sovereign's) and `pendingDemand` an unfulfilled consort demand — plus a pet modifier (negative when a healthy tamed beast soothes the house, positive when the menagerie is neglected); measured kindness lowers it:

| Action | Cost | Grievance | Notes |
| :--- | :---: | :---: | :--- |
| **Compliment** | Free | `−5` | Cheap, repeatable reassurance |
| **Gift** | `80 DA` | `−15` | Finery of the court |
| **Bribe Supervisor** | `100 DA` | `−18` | Eases their career lot (and triggers §A.2 Pragmatic Tithe) |
| **Aid Career** | `120 DA` | `−20` | `+1` completed mission, `+6` loyalty, `+10` energy (`familyRelationships.ts`) |
| **Zersetz Their Rival** | `100 DA` | `−18` | Undermines a rival faction (`−9` influence) + a *Zersetzer* deed |

**Household Action Contracts (`lifeSimEngine.ts` / `spouseDynamics.ts`):**

| Action | Cost | Effect |
| :--- | :---: | :--- |
| **Tutor Heir** (`tutorHeir`) | `75 DA` | Capped at **3 tiers**; each grants **`+2`** to the heir’s `potentialStats` (**`+1`** more with §1.13 Successor Guardianship), **`+1`** to the current doctrine stat, and **`+4`** Ethical Score |
| **Discipline Spouse** (`disciplineSpouse`) | Free | Backfire chance **20%** (**50%** at grievance ≥ `70`); success `−30` grievance, backfire `+18` grievance; Luck tilts the roll; the **third** backfire brands `spouse_beater` |

**Unexpected Offspring:** Whenever the household is content after the action (`grievance ≤ 20`), every kindness action carries a **15% chance** to produce an unexpected heir — the spouse’s reciprocation for an orderly house. At most **one unexpected heir is born per cycle**, so free, repeatable compliments cannot farm an unbounded nursery; the newborn is auto-named from the gender-aware `HEIR_NAMES` pool. The usual **`50 DA`** lineage-registry endowment (`welcomeHeir`) still applies, so a purse below `50 DA` leaves the roll fruitless. A content spouse also yields periodic DA and Dominance: on every third cycle the living household tick (`stepFamilyLife`) credits **`+20 DA`** and **`+1` Dominance** while grievance stays **`≤ 20`**.

**Tradeoff Counsel:** Kindness is the inexpensive path to domestic peace, yet grievance re-accumulates every cycle. Satisfying explicit demands is costly once, while kindness is repeatable. Keep post-action grievance at **20 or less** so offspring rolls remain active and the consort never turns violent.

**The secret affair has three endings, and the chamber names the one the engine rolled:** *hidden* (`UNSEEN`), *caught* (`CAUGHT`, `+40` grievance), or — when the spouse's own `ethicalScore < −20` and the 35% poison exposure lands — **poisoned** (`POISONED`, `murderedBySpouse: true`; the rite becomes `The Poisoned Bed` and beat III is `III · THE POISON`, "the sovereign does not rise from the bed"). `attemptAdultery` returns the structured `outcome`, `ceremonyForAdultery` and `domusCeremonyCopy` stage it verbatim (never relabelling a poisoning as a discovery), and the ledger prints a `THE HOUSE: POISONED` row. The wager prompt tells you the poison risk before you seal it. After the chamber's first one-second beat, **Escape** or the **Skip the rite** button leaves the rest of the chamber (and the following Deed Cinema, likewise `data-deed-skip`) behind; the campaign is not paused behind either stage.

### 2. Pets & Household Morale
- A **healthy tamed beast** (`loyalty ≥ 50`) raises children’s devotion (`+2` each) and eases the spouse (`−1` grievance each), capped at **`+12` devotion / `−8` grievance** across the menagerie.
- A **neglected beast** (`loyalty < 20`) reverses both modifiers under the same caps.
- Pets can be **exiled**, sent to the **arena** (payout + deed), or **terminated before the family** (`−25` devotion, `+10` grievance, permanent deed). Every disposition is final.

### 3. Auto-Named Heirs, Personas & Family Chat (`/api/family-chat`)
When registering an heir, the lineage screen suggests **three deterministic, gender-aware names** from `HEIR_NAMES` (`characterGeneration.ts`), alongside a synthesized **persona** and **history**:

> *"Ambitious and guarded, with her eyes set on holding the Basilica of Precedent. Raised in the Domus Imperii, schooled in the Lex from an early age, and taught early that loyalty is bought, never given."*

The **Speak with Your Family** panel opens whenever you hold a spouse or heirs. Each member speaks in character from their persona, history, and mood: **kind words ease grievance or raise affinity, and cruel words do the reverse** (`applyFamilyChatOutcome`). You may also consult your **AI Companion** directly from the spouse panel for domestic strategy.

**Wave 105 — the heir card answers back.** The children now share the spouse's three levers in the Domus heir card: **Praise** (`+4` affinity, free), **Bribe** (`60 DA`, `+15`) and **Gift** (`150 DA`, `+30`), `data-testid` `heir-compliment-<id>` / `heir-bribe-<id>` / `heir-gift-<id>`. Every lift re-reads the child's free-will mood from the affinity bands the rest of the game already uses — **75+ Devoted, 45+ Harmonious, 20+ Restless, below 20 Rebellious** — and sets `willingToJoinMission` at `affinity ≥ 35` (`heirInteractions.ts`). The **Speak with Your Family** LLM conversation now moves the child's mood as well as their affinity: `applyFamilyChatOutcome` hands the child's delta to `applyHeirChatOutcome`, so a warm talk can carry a Rebellious child into Harmonious. Refusals (unknown heir, not enough DA) leave the campaign untouched and show the engine's reason.
**Wave 107 — the family psychiatrist (`Medicus Familiae`).** The Domus gains a paid household post. Engage one at quality 1–5 for `6 / 14 / 26 / 40 / 60 DA` a cycle (the same ladder as the Mädchen's keeper), then ask for **one session per patient per cycle**: the consort (grievance `− (4 + 4 × quality)`, mood re-read), an offspring (`psyche + (4 + 4 × quality)` to 100, affinity `+ quality`, `autonomyMood` re-read), or an enrolled Mädchen (bloodlust `− (4 + 3 × quality)`, heat `− quality`). The stipend is charged at cycle settle by `stepFamilyPsychiatrist`, and a purse that cannot cover it lets the post lapse. UI: `FamilyPsychiatristPanel` in the Domus family subtab (`family-psychiatrist-panel`, `family-psychiatrist-hire-1..5`, `family-psychiatrist-intervene-<targetId>`). Engine: `src/game/familyPsychiatrist.ts`; the save carries `familyPsychiatrist?: FamilyPsychiatristState | null` through `normalizeFamilyPsychiatrist`. Tests: `src/game/familyPsychiatrist.test.ts` (9 cases).

### 4. Seven-Stat Registry, Courtship, Automatic Misbehavior & *Leges Familiae*
- **Seven-Stat & Gender Registry:** Every citizen, councillor, spouse, heir, and vetting candidate carries a seven-stat profile (`MGT/AGI/INT/CHA/CUN/RES/LCK`) and `♀/♂`; legacy records without Luck read as the neutral `6`. The vetting dossier and character customizer render all seven, while compact Polity cards abbreviate the listing. Starting stats roll via **⟳ Roll Dice** and evolve on level-up.
- **Fortune (`LCK`):** Luck `6` is the neutral baseline; each point above or below tilts the deterministic discipline-backfire and adultery-discovery rolls by **2.5%**, capped at **±10%**. Deterministic vetting candidates roll their own Fortune in the `3–9` band; a model-generated dossier that omits Luck falls back to the neutral `6`. A welcomed heir inherits Fortune as the clamped, rounded average of both parents' Luck (missing legacy values default to `6`). Arena combat and *Ludi Cursus* race dice do not read Fortune — it tilts household discipline-backfire and adultery-discovery rolls only.
- **Courtship (`60` progress / `45` Affinity Thresholds) & Disputes:** Genuine courtship requires **chat**, **gifts (`40 DA`)**, and **moral-alignment compatibility** before signing a *Matrimonium* pact; `courtAgent` also scales with `computePersuasionStrength` (Intellect + Charisma + Persuasion). Three distinct paths handle prose:
  - **Household arguments** (`resolveFamilyArgumentByChat`, the dispute panel): `affinityDelta = empathy + persuasion` from `computePersuasionStrength` — the UI states plainly that Intellect & Charisma decide the outcome.
  - **Speak with Your Family** (`applyFamilyChatOutcome`): keyword-warmth deltas from warm/cold word lists (`−15…+15`) or LLM-provided deltas; no stat scaling.
  - **Child-misbehavior bargaining** (`childPersuasion`): `Charisma × 3 + Cunning × 2`, not `computePersuasionStrength`.
- **Automatic Child Misbehavior:** Driven organically by character (mood, affinity, tutoring neglect, psyche, traits) and parental tyranny/cruelty. Each cycle the most troubled heir may stray automatically: **as public Imperator, you decree the household sentence** directly without petitioning Aurelian Prime (while Markus Vellus's Shadow Chancery watches the ledger under §2.10); below the Throne, you answer the Throne's sentence via persuasion, bribery, or compliance.
- ***Leges Familiae* (Vol. I Dictates):** Enacting **§1.3** halts new heirs while **§1.13** accelerates tutoring across the dynasty. **§1.14 Triple Judgment** and **§1.2 Lineage Abolishment** are currently **doctrinal declarations only**: successor designation and the eugenics lineage purge do not enforce them yet (`lineageLaws.ts` says so in their effect text).

---

## III. Living Household Events, Vetting Dossiers & Officials’ Private Lives

### 1. The Living *Domus Imperii* (`familyLifeEngine.ts`)
Your household ticks alongside the Imperium every global cycle:
- **Family Goals:** Spouses and heirs pursue personal ambitions (political office, first command, private enterprise). Completing goals awards **Denarius Atlantis (`DA`)** and **Affinity**.
- **Household Events:** Disputes, celebrations, confessions, and incidents appear in the **Household Feed** with `2–3` choices carrying concrete DA, Affinity, and Ethical Score consequences.
- **Behavioral Drift & Dependence:** Sustained neglect or exposure to tavern liquor and vice compounds pushes spouses or heirs into **alcoholism** or **drug dependence**, curable via Tavern treatment (`100 DA`, `treatAlcoholism`) or Vice rehab (`150 DA`, `treatDrugAddiction`) — the **Psychiatrist** treats psyche and disorder, not addiction. Each cycle the living household tick adds `+3` alcoholism from tavern access to a neglected spouse (`grievance ≥ 55`) plus a `+1` baseline that applies even without a tavern (`+4` total with one), and `+2` drug dependence when the Comfort District is open **while the spouse is also neglected (`grievance ≥ 55`)**; a neglected heir (`affinity < 20`, or a miserable spouse) adds `+1` alcoholism when a tavern exists and `+1` drug dependence while the Comfort District is open. Resolving a behaviour event applies its shift to the speaker — spouse or heir alike: treatment `−6` alcoholism and `−6` drug dependence, harsh discipline `−5 / −5`, and indulgence `+4` alcoholism / `+5` drug dependence. Treatment buttons for both the spouse and the most dependent heir sit in the Household Hub's Tavern and Vice sections.
- **Domus Discipline:** Striking a spouse, heir, or slave from the Household Hub (or the Household Hub panel's discipline card) enforces immediate obedience while scarring Affinity and inscribing permanent cruelty deeds.

### 2. Vetting Candidates — Full Archival Dossiers
Recruiting citizens through the **Vetting Agent** (§9999.9999) presents **three complete dossiers** via `POST /api/vetting-candidates` (with seamless deterministic parity offline). Every fresh campaign starts with **21 seeded citizens** — 12 varied and 9 fixed — including bartenders, chemists, and magistrates:

| Dossier Field | Contents |
| :--- | :--- |
| **Identity & Role** | Name, gender, and civic role (*Legifer*, *AMS Factor* merchant, or *Ordo Cogitans* gladiator) |
| **Seven-Stat Block** | Full `MGT`, `AGI`, `INT`, `CHA`, `CUN`, `RES`, `LCK` profile |
| **Character Depth** | Personal history, persona cadence, private ambition, hidden vice, and ethical leaning |

![Neo-Roman Citizens’ Houses Promenade at Dusk](../src/assets/images/citizens_houses_promenade.jpg)

### 3. Authority Figures Have Private Lives (`authorityLifeEngine.ts`)
Officials do not freeze between Council sessions. Every cycle, `stepAuthorityLife` selects active officials to pursue private ambitions and vices in the **Authority Incidents** feed: initiating private conversations or patronage gifts, igniting Forum brawls or domestic quarrels, **stealing a slave** directly from your rolls (wicked agents only), or detonating political scandals.

**Office Alignment Requirements:** `alignmentRequirement` (`wicked`, `benevolent`, or `any`) is enforced at application and resumption. A **wicked** office (Executioner, Torturer) requires `ethicalScore ≤ −15`; a **benevolent** office (Diplomat, Psychiatrist) requires `ethicalScore ≥ 15`; otherwise the application is refused with the office's alignment warning. The remaining filing and BFT-vote requirements are listed in [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md).

### 4. Court Presence — Petitions, Scandals, Feuds & Challenges (`livingWorld/`)
Once the campaign reaches `citizen`, the household's name stands in the audience hall whether the sovereign attends or not. Four **court dispatches** arrive in the **Dispatches** drawer and reach straight into the *Domus Imperii*:

- **Petition (C1):** a named citizen asks for a stipend, patronage, mercy for a prisoner, or the denunciation of a rival. Granting it spends DA and buys affinity, loyalty and reputation; refusing wounds affinity, loyalty and psyche; exploiting the petitioner trades affinity for Dominance and Shadow. A mercy petition names the first man in the cells, so the prison ledger and the household ledger meet.
- **Scandal (C3):** from `citizen`, an ambitious or cruel citizen brings a rival's documented shame to the throne — severity `20–60`, two distinct named citizens, one story at a time. Exposing it in the forum lifts Opposition `+4` and Ethical Score `+2` while costing the target `12` loyalty and the bond `10`; blackmailing the subject pays `80 DA` with `+4` Shadow and `+3` Imperial Suspicion and costs the target `8` loyalty; suppressing it buys `+10` loyalty and `+8` bond for `-2` Ethical Score and `+2` Opposition. A scandal left unanswered stains both names by `2` loyalty each.
- **Rivalry (C2):** two named citizens hate each other and one brings the feud to the throne. Backing a side lifts one and wounds the other, ordering peace spends DA to warm the bond, and exposing the feud to the court buys Shadow at both houses' expense. The persistent **bond** ledger keeps the grudge and lets it soften on its own over the years.
- **Arena challenge (C6):** at `magistrate` and above, and only while the crowd is hot, a champion may name **the heir**, **the consort**, or the sovereign for a card. Accepting opens a real 3D *Gladiator Games* bout fought with the throne's retinue; appointing a substitute cools the crowd and spends DA; refusing cools it further, raises suspicion and costs Dominance. The docket's named card labels the challenge — the household name it carries is political weight, not a cinematic spectacle bill. A spouse or heir named there is a household member first and a stat block second.

None of this replaces the household tick: grievance, devotion, affinity and the *Domus* ledger still move as before, and the same drawer carries the nation cards. The response economy, the caps, the lapse costs and the two ledgers are documented in [`docs/living-world-dispatches.md`](living-world-dispatches.md), and the sand those challenges open is in [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md).

---

## IV. Household Brands, Debt Crisis & Selling the House

![Venatio — When Household Pride Meets the Sand](../src/assets/images/lore_venatio.jpg)

### 1. Court Stigma Brands (`deedsEngine.ts`)

| Deed | Epithet | Trigger |
| :--- | :--- | :--- |
| `weakling` | **Doormat** | Tolerating household abuse from a spouse for `3+` consecutive cycles |
| `spouse_beater` | **Spouse-Beater** | Domestic discipline that backfires `3` times, or a direct strike from the Household Hub |
| `gambling_addict` | **Gambling Addict** | Personal debt `> 400 DA` for `2+` consecutive cycles |

Brands are append-only on the ledger. A broken spouse (`substanceAbuse` or `grievance ≥ 95`) may be committed to the **Insane Asylum**; a **Psychiatrist** or **Imperator** can then clear the sovereign’s name (`120 DA` via `clearSpouseStigma`), snapshotting the ids of the `weakling` and `spouse_beater` deeds already on the ledger (`clearedDeedIds`) so the **Doormat** and **Spouse-Beater** brands are lifted from public standing (§VIII). The snapshot covers only those deeds: a later `weakling` or `spouse_beater` is a new id, and its brand and Notoriety weight return in full. Legacy `clearedStigmaDeeds` saves migrate once at load.

### 2. The Debt Crisis & Selling the Family (`familySale`)
When personal debt exceeds **`400 DA`** for **two consecutive cycles**, `stepImperialFinance` flags a **debt crisis** and inscribes **Gambling Addict** (raising Opposition). While in crisis, the Finance panel unlocks emergency liquidation:

- **Sell an Heir:** `150 + round((might + intellect) × 4) + tutoringLevel × 40` DA (`familySale.ts`); removes the heir, brands *Fratricide*, and drops any asylum record.
- **Sell the Spouse:** flat **`300 DA`**; annuls the *Matrimonium*, brands *Fratricide*.
- **Sell Slaves:** Standard market liquidation remains open.

Selling family is a one-way liquidity valve and is always optional. Any asylum record for the sold family member is removed along with them, so no orphaned inmate lingers on the ledger. The Debt Crisis gate is enforced in the engine (`sellFamilyMember` refuses outside a crisis) and rendered by the Finance panel from the same predicate. Repayment can end the debt crisis, but the append-only **Gambling Addict** deed and its Notoriety remain. Wagers themselves require available cash; the crisis begins with explicit borrowing, not with a bet slipping below zero.

Every destructive household act — killing a slave, selling an heir or spouse, terminating an unfit heir, purging the unfit lineage, or dosing a family member — is sealed through the **Rite of Consequence**, which names who departs and prices the act before the confirmation is given.

---

## V. Cyber-Domus Data Sovereignty, Dialogic Kinship & Deterministic Dice

- **Digital Lineage & Data Integrity:** In Neo-Roma, *gens* (lineage) is anchored in **Data Sovereignty**. An heir’s genetic profile pairs with their *Persona*, AI Companion telemetry, Skill Tree investment, and **Deed Ledger** to form a legally registered digital twin. (**Lore only:** there is no Domus-server infiltration, heir loyalty-fissure, or Data Integrity Score mechanic in the current build — the living systems are heir affinity, psyche, tutoring, and the deed ledger.)
- **Dialogic Kinship & Synthetic Attachment:** (**Lore only**) When a child displays greater *Devotion* toward an AI companion than toward the sovereign’s decree, a **loyalty fissure** opens inside the *Domus*. The **Psychiatrist** adjudicates whether the rupture stems from household neglect or algorithmic dependency requiring neural recalibration.
- **Deterministic Dice Presentation:** Whenever chance enters a **household discipline check or the secret affair**, the UI animates a dice roll **after** the deterministic engine computes the result (graded torture verdicts do not use the overlay) — preserving full reproducibility while visualizing the stakes.

---

## VI. The Imperial Tavern & the Vice Economy (Soma, Nectar & Dust)

![The Nocturne Tavern & Vice District of Neo-Roma](../src/assets/images/lore_tavern_vice_domus.jpg)

> *Markus Vellus:* "The Basilica pretends that citizens are abstract votes on a ledger. Walk two blocks past the aqueduct after dusk and you will see the truth: spouses nurse private ambitions, magistrates brawl over debts, heirs drink when neglected, and three controlled compounds — **Soma**, **Nectar**, and **Dust** — lubricate every vault the Throne chooses not to inspect. Control the Domus and the tavern, or watch both become leverage in a rival’s hands."

### 1. The Imperial Tavern & Alcohol (`tavernEngine.ts`)
- **Bartender Office (Rank 3):** Restock cellars (`buyTavernStock`), set drink prices (`setDrinkPrice`), serve drinks, buy civic rounds to boost popularity (`buyRound`), and treat alcoholism (`treatAlcoholism`); the current build has **no** tab ledger or patron cut-off mechanic.
- **Domestic Impact:** Serving liquor to a spouse, heir, or slave raises `alcoholism`; a miserable spouse drinks on their own, degrading Affinity and provoking crises.
- **Sobering Treatment:** Costs **`100 DA`** via `treatAlcoholism`, restoring household stability and *Ludi Cursus* stamina ([`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md)).

### 2. The Vice Economy — Soma, Nectar & Dust (`viceEngine.ts`)

![The Vice District & Chemist Laboratory — Subterranean Distillation of Soma, Nectar, and Dust](../src/assets/images/lore_chemist_vice_vaults.jpg)

Illicit commerce is governed directly by the **Imperator’s Temperament** (`imperatorTemperament.ts`):

| Imperator Temperament | Street Dealers | Comfort District | Enforcement Heat |
| :--- | :--- | :--- | :--- |
| **Sadistic** | Open (`4+` active dealers) | Open | **Low** |
| **Pragmatic** | Gray market | Closed | **Medium** |
| **Benevolent** | None | Cracked down | **High** |

- **Three Controlled Compounds:** **Soma**, **Nectar**, and **Dust** — refined for export profit, race-track doping, or rival sabotage.
- **Chemist Office (Rank 4):** Build covert laboratories and assign slaves, heirs, or spouses as labor to refine batches for trade routes. Each lab is staffed independently from the Household Hub: select the lab, then an explicit worker (a worker may serve only one lab; re-assigning moves them), or use **Auto-Assign** to cycle through unassigned slaves/heirs. Dead or sold workers are pruned automatically. Lab workers absorb chronic addiction over time.
- **Addiction & Race Fatigue:** Addiction drains health (lab workers lose `2` health per cycle) and compounds race risk — an overdose can end the racer's run without deleting the household member — but it does **not** erode loyalty or labor output in the current build. Clinical rehab (`treatDrugAddiction`) costs **`150 DA`**; tavern treatment (`treatAlcoholism`) costs **`100 DA`**.
- **Comfort District:** Modeled strictly as a macroeconomic and mood/sabotage lever.
- **The sovereign's own habit (Wave 22):** **Vice & Labs** now lets the Imperator take a dose himself. `Take Soma` / `Take Nectar` open the same Rite of Consequence preview (`Ethical standing −2`, `Substance stock −1`, `Your dependence +8`) and apply `consumeSubstance(..., 'player')`; no household ceremony is staged. `Your habit N/100` reads `viceState.playerAddiction`; `viceState.playerWithdrawal` (save default `0`) is the physical streak — each cycle `+3` without a dealer supply, `−1` while one exists — and from withdrawal 1 the Aether grid pays `max(1, round(addiction / 20))` energy per cycle (`withdrawal 3/100 · Aether grid −1 energy this cycle`). `Treat Your Own Addiction (150 DA)` calls `treatDrugAddiction('player')` and clears both habit and withdrawal; taking a dose resets withdrawal. Lab-worker addiction still follows the existing rules above.

---

## VII. The Undertaker (*Libitinarius Imperii*) — Wage, Burn/Bury & Stigma

![The Libitinarius — Undertaker of the Marble Scanning Shrouded Biers Beside Brazier and Burial Niches](../src/assets/images/lore_libitinarius_mortuary.jpg)

> *Markus Vellus:* "Every empire produces corpses — from the games, from domestic poisonings, from familicides, from the Eugenicist’s calipers, and from the executioner’s block. The plebs pretend the marble cleans itself before dawn. It does not. It is cleaned by the **Libitinarius** — richly paid, socially shunned, legally untouchable under §0.10, and trained never to ask *why* a body arrived at his cart, only whether to burn it or bury it."

### 1. Office of the Undertaker (`polityEngine.ts`)
In Neo-Roma Atlantis, the *libitinarii* of classical Rome are elevated into an official Rank 2 post (`id: 'libitinarius'`, *Undertaker of the Marble*, Office of Burial):

| Office Attribute | Exact Value (`polityEngine.ts` dossier · `undertakerLifeEngine.ts` wage) |
| :--- | :--- |
| **Office ID / Rank** | `libitinarius` · **Rank 2** (*Office of Burial*) |
| **Prerequisite Office** | `civis` (Vetting §9999.9999 complete) |
| **Minimum Dominance / Laws / Missions** | Dominance `≥ 10` · Laws `0` · Missions `0` |
| **Application Fee / Max Ethical Debt** | **`60 DA`** · Max Ethical Debt `30` |
| **Alignment Requirement** | **`any`** (open to all sovereigns) |
| **Recurring Wage (`UNDERTAKER_WAGE`)** | **`+120 DA / cycle`** — far above honest early offices; *the stain is the fee* |

**What Arrives Upon the Marble (`recordRemains`):** Every violent death — **arena fatalities**, **familicides**, **eugenics heir purges** (`eugenicsEngine.ts`), **prisoner executions** (`tortureEngine.ts`), and **beast-lab sentient deaths** (`beastLabEngine.ts`) — appends a `RemainsRecord` (a **spouse-murder** is a terminal campaign ending and does not queue a body) (`{ id, name, kind, cause, cycle, location }`) to `campaign.remains` (capacity **`40` bodies**, `REMAINS_CAP = 40`).

### 2. The Silent Rite — Burn or Bury (`undertakerEngine.ts`)
Under **§0.10 (*Lex Cloacae Immunitatis*)**, the *Codex Morum* is quarantined from the Office of Burial. The Undertaker reads the cause, **passes zero judgment**, and executes one rite from **Remains of the Imperium** (`canTendTheDead` requires `libitinarius` or `imperator`):

| Disposal Method | Engine Call | Per-Body Effect | Batch Purge (`disposeAllRemains`) | Doctrinal Meaning |
| :--- | :--- | :--- | :--- | :--- |
| **Burn** (`'burn'`) | `disposeRemains(c, id, 'burn')` | **`+1` State Control** (`0–100`) | **`+N` State Control** for all `N` bodies | Ash and lime — total erasure from public memory |
| **Bury** (`'bury'`) | `disposeRemains(c, id, 'bury')` | **`+1` Faith Level** (`0–100`) | **`+N` Faith Level** for all `N` bodies | Interred with the solemn rites of the Atlantean Creed |

**Wave 16 — the Libitinarius's playable funeral practice (Wave 18: faith & the grid; Wave 19: legible remains).** Beside the `disposeRemains` rites above, the office gains a **once-per-cycle office practice** in Polity → Arena's **Doctrinal Office Practica** panel, gated on holding `libitinarius` (or the Imperium). It costs `0` (`0 DA` · `0` energy), targets any remains record and **consumes** it. From Wave 19 the remains subject detail reads **`awaiting the rites · <Kind> · <cause> · cycle <N>`** (kind label `Heir` / `Spouse` / `Slave` / `Prisoner` / `Citizen` / `Other`, the recorded cause, and the cycle recorded), while the target label stays `Remains awaiting the rites`. The protocols: **Pyre** (`pyre`) gives `ethicalScore +3` and `dominance +1`; **Grave** (`grave`) gives `ethicalScore +2`, **`faithLevel +2`** (clamped `0–100`) and `imperatorArenaFavor +2` (clamped `−100..200`); **Anatomical Study** (`study`) gives `energyStockpile +20` **capped by `aetherCapacity(campaign)`** (`300`, or `500` with the void capacitor), `ethicalScore −2` and `alignment.shadow +1`, and is unavailable — `The aether grid has no room for another charge.` — when the grid has less than `20` headroom (Pyre and Grave stay available). This practice is separate from burn/bury — the office's calling trade keeps its bodies, the practice spends one — and full rules, the panel and the save field are in [`docs/office-practica.md`](office-practica.md).

### 3. Domestic Cost of the Trade — Stigma, Spouse & Heir Trauma (`undertakerLifeEngine.ts`)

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

| Constant / Rule | Exact Value | Operational Consequence |
| :--- | :---: | :--- |
| **`UNDERTAKER_WAGE`** | **`+120 DA / cycle`** | Rich early-game income paid straight into your personal purse |
| **`UNDERTAKER_STIGMA_GAIN`** | **`+5 / cycle`** (cap `100`) | Public revulsion mounts each cycle as `undertakerStigma` climbs |
| **Ethical Score Drag** | **`-min(2, round(stigma / 40))` / cycle** | Bands are read after the +5 gain (`stigma = min(100, stigmaBefore + 5)`): `0` at `< 20`; `−1` at `20–59`; `−2` at `60+` — at `stigma = 100`, drags Ethical Score by `−2` each cycle (clamped `−100..100`) |
| **`UNDERTAKER_STIGMA_DECAY`** | **`−3 / cycle`** *(after leaving)* | The odor of the mortuary fades slowly even after resignation |
| **Hardened Spouse Check** | **`resilience + cunning ≥ 12`** | `spouseToleratesUndertaking`: hardened consort bears the trade at **`+2` Grievance / cycle** |
| **Tender Spouse Penalty** | **`resilience + cunning < 12`** | Sheltered consort buckles at **`+12` Grievance / cycle** toward abuse, addiction, or breakdown (`grievance ≥ 95`) |
| **`HEIR_PSYCHE_DECAY`** | **`−5` Psyche / cycle** | Heirs lose mental stability witnessing night wagons |
| **`HEIR_DISORDER_THRESHOLD`** | **`Psyche < 35`** | Inflicts permanent **`Corpse dread`** (`HEIR_DISORDER`) until healed |

> **Choosing the Consort:** Before taking the *Libitinarius* seal, check your spouse’s stat block. A consort with `RES + CUN ≥ 12` treats mortuary coin as statecraft; marrying a tender romantic while driving the Undertaker’s cart fills your own Asylum.

---

## VIII. The Insane Asylum & Psychiatrist (*Medicus Animi*)

![Medicus Animi — The Imperial Psychiatrist Calibrating the Neural Mirror of Speculum Mentis](../src/assets/images/lore_medicus_animi_asylum.jpg)

Where the *Libitinarius* disposes of the body, the **Insane Asylum** and **Psychiatrist** (*Medicus Animi*, Rank 5, anchored in **§16.1 *Speculum Mentis*** and **Vol. IX**) dispose of fractured minds — resolving domestic crises and neutralizing political dissidents without a single martyr.

### 1. Office of the Psychiatrist (`polityEngine.ts`)

| Office Attribute | Exact Value |
| :--- | :--- |
| **Office ID / Rank** | `psychiatrist` (*Medicus Animi*) · **Rank 5** (*Insane Asylum*) |
| **Prerequisite Office** | `legifer` · Dominance `≥ 40` · Laws `≥ 2` · Operations `≥ 2` |
| **Application Fee / Max Ethical Debt** | **`155 DA`** · Max Ethical Debt `20` |
| **Alignment Requirement** | **`benevolent`** (though iron sovereigns exploit its darkest privileges) |
| **Passive Bonuses** | `−10%` Law Cost · `+8%` Scheme Bonus · `+4` Attack |

### 2. Four Paths Into the Asylum
1. **Broken Spouses (`commitSpouseToAsylum`):** Spouses with `substanceAbuse` or **`grievance ≥ 95`** are committed (`psyche: 20`, disorder: `'Domestic derangement'`, `criminalRecord: 30`), halting domestic abuse immediately.
2. **Broken Heirs (`propagandaEngine.ts`):** Driving an heir to `psyche = 0` via *Zersetzung* institutionalizes them with `'Mental breakdown'`. (Heirs with **`Corpse dread`** remain in the Domus and can be healed before full collapse.)
3. **Political Dissidents (`propagandaEngine.ts`):** Applying *Zersetzung* against vocal citizens (`autonomousAgents`) until **`psyche ≤ 0`** locks them inside `asylumInmates` cleanly without martyrdom.
4. **Arena Fodder (*Ludi Asyli*):** Under *Leges Familiae* and Vol. IX, institutionalized dissidents can be condemned to the Amphitheatrum tiers as *Ludi Asyli* spectacle (`CombatArena3D`). Fallen inmates queue directly for the *Libitinarius* ([`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md)).

### 3. Psychiatric & Asylum Operations (Healing vs. Exploitation)

| Action | Engine & Requirement | Cost / Target | Mechanical Outcome |
| :--- | :--- | :--- | :--- |
| **Clear Household Stigma & Release Spouse** | `clearSpouseStigma` · **Psychiatrist or Imperator** | **`120 DA`** (`ASYLUM_TREATMENT_COST`) | Releases spouse at **`−50` Grievance**, resets abuse/backfire counters, and lifts **`weakling` (Doormat)** and **`spouse_beater` (Spouse-Beater)** by snapshotting the ids of those deeds already on the ledger into `clearedDeedIds` (a later deed is branded anew; legacy `clearedStigmaDeeds` migrates at load) |
| **Heal Heir / Citizen Psyche** | `healPsyche` (`benevolenceEngine.ts`) | `heir` or `agent` | Restores **`+25` Psyche** (cap `100`) and clears `disorder` (`Corpse dread`, *Zersetzung* trauma) |
| **Rehabilitate Inmate by Care** | `rehabilitateInmate` (`benevolenceEngine.ts`) | `asylumInmate`; once per inmate per cycle (`lastCareCycle`) | **`+30` Psyche**, **`−15` Criminal Record**, **`+2` Ethical Score** (Wave 24; was `+6`), `psychState` → **`steady`** (and, for an enslaved patient, the **`slave_asylum_<id>`** twin too — Wave 31), `lastCareCycle = campaign.cycle`, `mercy` deed; a same-cycle repeat is refused with `Already received care this cycle.` and returns the campaign unchanged |
| **Psychiatrist Operative (*Medicus Mentis* — the operative-grade field title; the office itself is *Medicus Animi*)** | `operativeEngine.ts` · Spawn **`220 DA`** | Automated every cycle | **Prioritizes troubled heirs first** (`disorder` or `psyche < 40`), then first inmate. **Reform** heals; **Terror** breaks heirs (`−10` Psyche) or tortures inmates |
| **"Rehabilitate" by Torture** | `tortureInmate` (`psychwarEngine.ts`) · **Psychiatrist or Imperator** | `asylumInmate` | Extracts **`10 + criminalRecord` DA** (`10–100`) intel, `+10` psyche, `+10` criminal record, **`−8` Ethical Score**, `+3` Tyranny, `torture` deed |
| **Experiment on Inmate** | `experimentOnInmate` · **Psychiatrist or Imperator** | `asylumInmate` | Yields **`20 + criminalRecord / 4` Energy** for research/Wunderwaffen, `−10` psyche, **`−12` Ethical Score**, `torture` deed |
| **Enslave Inmate** | `enslaveInmate` (`psychwarEngine.ts`) · **Torturer or Imperator** | Un-enslaved inmate | Converts dissident into slave (`origin: 'Insane Asylum'`, `health: 60`, `workRate: 30`), **`−5` Ethical Score**; Wave 19 copies the inmate's `psychState` (when present) onto the new slave and resets the source inmate's `psychState` to `steady` — no split-brain; `stateOf` resolves an enslaved inmate id to the `slave_asylum_<id>` twin, so Ludi Asyli still reads the carried state through the slave twin |

**Wave 16 — the Psychiatrist's playable protocols (rebalanced Wave 18).** The office gains a **once-per-cycle office practice** in Polity → Arena's **Doctrinal Office Practica** panel, gated on holding `psychiatrist` (or the Imperium), with **per-protocol prices**: Catharsis `15 DA`, Aversion Therapy `5 DA`, Conditioning `10 DA`. It targets a **non-enslaved** asylum inmate (detail `Psyche P · <label>`) and writes `AsylumInmate.psychState`: **Catharsis** (`catharsis`) `psyche +20` (cap `100`), `criminalRecord −10` (floor `0`), ethics `+2`, state `serene`; **Aversion Therapy** (`aversion`) `psyche −15` (floor `0`), ethics `−3`, state `devout`; **Conditioning** (`conditioning`) `psyche −5` (floor `0`), ethics `−2`, state `feral` (the outcomes swap Aversion and Conditioning from Wave 16). The state is not cosmetic: `applySubjectPsychologyToEncounter` applies the fighter's psych state to living player units in the arena (`serene` `+8` shield, `feral` `+15%` attack min `+2` and `−10%` max HP, `devout` `+15%` max HP min `+2` and `−5%` attack, `lucid` `+10%` attack and `+4` shield), stacking with calling rank boons. **Care** (`rehabilitateInmate`) sets the treated inmate's `psychState` to `steady` — psyche no longer retains conditioning. Full rules and the arena helper: [`docs/office-practica.md`](office-practica.md); the calling tie-in (Private Practice / Ludi Asyli) stays in [`docs/arena-callings.md`](arena-callings.md).

**Wave 24 — care is once per cycle and pays `+2` Ethical Score.** `rehabilitateInmate` now reads the optional **`AsylumInmate.lastCareCycle?: number`** and refuses a repeat in the same cycle with the exact **`Already received care this cycle.`** — returning the **unchanged campaign** (`ok: false`, same `state`), with no deed, no ethics, no psyche change and no new stamp. A successful care stamps **`lastCareCycle = campaign.cycle`** and keeps **`+30` Psyche** (cap `100`), **`−15` Criminal Record** (floor `0`), **`psychState = 'steady'`**, the **`mercy` deed** (`Rehabilitated <name> by care.`) and the briefing `${inmate.name} was healed by care, not cruelty. Their psyche recovers toward wholeness and their arena condition returns to steady.`; its **Ethical Score gain drops from `+6` to `+2`** (clamped `−100..100`). The **next cycle** reopens care, and a legacy inmate with no `lastCareCycle` is eligible immediately. In **Polity → Citizens → Insane Asylum** the Rehabilitate button carries the per-inmate test id **`data-testid="inmate-rehabilitate-${inmate.id}"`**, is `disabled` with the classes `opacity-40 cursor-not-allowed` and the title `Already received care this cycle.` while `inmate.lastCareCycle === campaign.cycle`, and keeps its `onClick={() => onRehabilitateInmate(inmate.id)}` callback; the engine re-checks the cap. Full contract: [`docs/office-practica.md`](office-practica.md) §XIII; the interrogation side of the wave (Aether Coil) is in [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md) §II.5.

**Wave 31 — care reaches the twin.** On an enslaved inmate, care used to steady only the ward row while `stateOf` read the `slave_asylum_<id>` twin: the toast promised steady and the sand still fielded the old condition. `rehabilitateInmate` now also writes **`psychState: 'steady'`** and the same **`lastCareCycle: campaign.cycle`** stamp onto that twin (new optional **`Slave.lastCareCycle?: number`**). The card label, the Psychiatrist calling selector and the arena statline therefore agree with the care briefing. Everything else about care — the once-per-cycle cap, `+2` Ethical Score, `psyche +30`, `criminalRecord −15`, the `mercy` deed and the briefing — is unchanged, and a legacy twin with no carried state is steadied on the next care. Full contract: [`docs/office-practica.md`](office-practica.md) §XX. **Proof:** `src/game/asylumTwinCare.test.ts` and `tests/e2e/asylum-twin-care.mjs` (label flips feral → steady, twin stamped in the autosave archive, save → reload persistence; `docs/screenshots/asylum-twin-care-live.png`).

**Wave 29 — the asylum card names the effective condition.** Each inmate's Polity → Citizens → Insane Asylum card now prints `psyche {inmate.psyche} · {psychStateLabel(psychState)}` on the line carrying `data-testid="inmate-psych-state-<id>"` (template literal `inmate-psych-state-${inmate.id}`) and `data-psych-state={psychState}`, where `const psychState = stateOf(campaign, inmate.id);` (`officePractices.ts`) resolves the **effective** state rather than the raw `inmate.psychState`. `stateOf` checks the slave with that id first, and for an **enslaved** inmate follows the `slave_asylum_<id>` twin when the twin carries a `psychState` (Wave 19 moved the condition there and cleared the inmate record to `steady`), falling back to the inmate's own field; unknown/absent reads `steady`. So an enslaved inmate whose record says `steady` but whose twin slave is `feral` prints `psyche 50 · Feral — +15% attack (min +2), −10% max HP` with `data-psych-state="feral"`, and `psychStateLabel` prints the full canonical label with its effect summary. Display-only — `psyche`, `psychState`, care, launches and saves are untouched. The Psychiatrist's practice card previews the same effective state's Ludi Asyli statline (`office-psych-arena-preview`): see [`docs/office-practica.md`](office-practica.md) §XV.

**Wave 30 — the ward lets go.** A patient who is whole can now leave the asylum. `dischargeInmate(campaign, inmateId)` (`benevolenceEngine.ts`) removes the `asylumInmates` record only when all three hold: the inmate is **not enslaved**, `psyche >= DISCHARGE_PSYCHE_MIN` (`100`), and their **effective** condition is `steady`. Anything else is refused with the campaign returned unchanged and a named reason — `… is enslaved — the ward cannot discharge a patient whose body the house owns.`, `… is not yet whole: psyche 99/100. Only a patient made whole (100) may be discharged.` or `… is feral, not steady — restore their condition before discharge.` A discharge returns the person to their origin roster: an heir (`originKind: 'heir'`, matched on `originId`) to `dynasty.heirs` with `psyche: 100`, `disorder: null` and `psychState: 'steady'` under the same id; the spouse to `spouseState` (`committedToAsylum: false`, `psychState: 'steady'`) and their autonomous agent; anyone else (citizen, rival, citizenry, an unmatched spouse) to `autonomousAgents` at `psychState: 'steady'`, rebuilding a minimal civic agent when the id no longer exists. Every discharge records a `mercy` deed (`Discharged <name> from the Insane Asylum.`) and a briefing, and adds **no save field** — the destination roster is the record. The Polity → Citizens → Insane Asylum card shows the gold **Discharge** button (`inmate-discharge-<id>`) only for a non-enslaved patient at `psyche 100 · Steady`; the Psychiatrist's Ludi Asyli spectacle list drops the id as soon as the record is gone, and the returned heir is visible in the Domus roster the same cycle. **Proof:** `src/game/asylumDischarge.test.ts` (4 tests: heir return, refusals, legacy records, citizen/spouse return) and `tests/e2e/asylum-discharge.mjs` (button gating, spectacle list before/after, heir in the household, save → reload persistence; `docs/screenshots/asylum-discharge-live.png`).

**Wave 89 — the same mind comes back.** The ward now keeps the whole record. `AsylumInmate.heirSnapshot?: DynastyHeir` is captured at both heir commitment sites — the Zersetzung collapse branch in `propagandaEngine.ts` and the Psychiatrist operative's collapse literal in `operativeEngine.ts` — and `dischargeInmate` restores it (preferring it over a stale roster copy and over the legacy defaults rebuild) with only the condition cured: `psyche: 100`, `disorder: null`, `psychState: 'steady'`. Gender, age, stats, traits, persona, combat XP, Mädchen, designation and known habits all survive admission → care → discharge: **full record restored**, not rebuilt. Inmates with no snapshot keep the old minimal rebuild. The optional field round-trips through `normalizeCampaign` unchanged (no migration). **Proof:** `src/game/asylumDischarge.test.ts` (Zersetzung collapse → care ×4 → discharge; legacy rebuild) and `src/game/saveSystem.test.ts` (save round-trip).

### 4. The Operative → Disordered-Heir Path (Reform vs. Terror)
Each cycle, the **Psychiatrist Operative** (`220 DA` one-time spawn) resolves one target in strict order:
1. **First troubled heir** (`disorder` or `psyche < 40`) — catching Undertaker `Corpse dread` (`-5` Psyche/cycle, threshold `< 35`) before institutionalization.
2. **Under Reform (`tyranny < 25`):** Calls `healPsyche` (`+25` Psyche, clears `disorder`) automatically at zero extra fee.
3. **Under Terror (`tyranny ≥ 25`):** Strips **`−10` Psyche/cycle**, accelerating collapse until `psyche = 0` commits the heir into `asylumInmates` — the heir leaves the Domus roster and is committed once.
4. **No troubled heir:** Falls back to the first asylum inmate (`rehabilitateInmate` under Reform; `tortureInmate` under Terror). Under Reform the operative uses the same care cap, so if the first inmate was already cared for this cycle the call is refused, the campaign is unchanged and the operative's `lastResult` carries `Already received care this cycle.` (Wave 24).

> **Operative Autonomy:** A spawned operative embodies its own office for its autonomous run. The Interrogator may use office-gated KUBARK techniques, the Zersetzer may run Zersetzung, and the Psychiatrist may heal or torture regardless of which doctrinal seat the sovereign currently holds.

> **Stage Gate:** The Insane Asylum browse panel (Polity → Citizens) is stage-gated to `hegemon`; a broken spouse can still be committed from the Household panel regardless of stage.

> **The State Security Commission Bridge:** The Commission’s *Zersetzung* operations (§18.1) drive dissidents and heirs to `psyche = 0`, feeding the Asylum directly; see [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md) §II for the **Speculator Civitatis** office (`+5` State Control/cycle and forced Markus Vellus takeover on investiture).

![The Panopticon & Asylum Watch — Silencing Dissidents Without a Single Martyr](../src/assets/images/lore_state_control.jpg)

---

## IX. Strategic Counsel of the Shadow Chancellor

- **Keep Post-Action Grievance at 20 or Less:** Early compliments, gifts, and family chat keep unexpected heir rolls alive, prevent domestic sabotage or asylum collapse, and collect the content-spouse stipend (**`+20 DA`** and **`+1` Dominance** every third cycle). The 15% offspring roll is capped at one birth per cycle, so do not spam free compliments. (The **25** in the opening counsel is the danger line — grievance that high invites poisonings and flight; **20** is the kindness-cadence line that keeps offspring rolls and the stipend active.)
- **Pair *Libitinarius* With a Hardened Consort & Reform Operative:** Claim `libitinarius` at Rank 2 for **`+120 DA/cycle`**, wed a consort with `RES + CUN ≥ 12` (`+2` Grievance/cycle instead of `+12`), and keep a Reform-stance Psychiatrist Operative on retainer (`220 DA`) to sweep `Corpse dread` off your heirs automatically — never leave it active on a Terror stance while holding the Undertaker’s cart.
- **Shape Your Endgame With Burn vs. Bury:** Use batch `disposeAllRemains` to convert bodies into **State Control** (Burn) or **Faith** (Bury) toward *Imperator Deus* and *Divus Atlantis*.
- **Read the Throne Before Building Vice Labs:** Chemist laboratories thrive under a **Sadistic** Imperator and draw relentless heat under a **Benevolent** one; keep wicked officials loyal or prosecute them under §8.7 before they pilfer your slave pens.
- **Convert Dissidents Into Research Energy:** Decompose vocal opponents to `psyche = 0` via *Zersetzung*, then extract Energy via `experimentOnInmate` — and pay `120 DA` via `clearSpouseStigma` whenever you need to wash **Doormat** or **Spouse-Beater** off your public record.

---

## X. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Happiness, courtship, brands, asylum release & family chat | `src/game/familyRelationships.ts`, `src/game/characterGeneration.ts` |
| Living household goals, events & authority private lives | `src/game/familyLifeEngine.ts`, `src/game/authorityLifeEngine.ts` |
| Crisis liquidation (`familySale`) & deterministic dice | `src/game/familySale.ts`, `src/game/financeEngine.ts` |
| Tavern, alcohol & Vice economy (Soma, Nectar, Dust) | `src/game/tavernEngine.ts`, `src/game/viceEngine.ts` |
| Undertaker corpse ledger, wage, stigma & `Corpse dread` | `src/game/undertakerEngine.ts`, `src/game/undertakerLifeEngine.ts` |
| Dark asylum operations, care healing & Psychiatrist Operative | `src/game/psychwarEngine.ts`, `src/game/benevolenceEngine.ts`, `src/game/operativeEngine.ts` |
| Deterministic dice presentation | `src/game/diceRoll.ts`, `src/components/DiceRollOverlay.tsx` |
| Domus, Polity & 2D+3D Character Stage UI | `src/components/HouseholdHubPanel.tsx`, `src/components/PolityView.tsx`, `src/components/CharacterStage3D.tsx`, `src/components/ImperiumWorld3DView.tsx` |
| Courtship, marriage & family chat | `src/game/lifeSimEngine.ts`, `src/game/spouseDynamics.ts` |
| Court dispatches, the bond ledger & heir/consort challenges | `src/game/livingWorld/characterAgency.ts`, `src/game/livingWorld/model.ts`, `src/components/WorldDispatchInbox.tsx` |
| Wave 16 office practices — Libitinarius funeral protocols, Psychiatrist protocols & psych states | `src/game/officePractices.ts`, `src/components/OfficePracticesPanel.tsx`, [`docs/office-practica.md`](office-practica.md) |
| Wave 29 asylum card effective state line (`psyche {inmate.psyche} · {psychStateLabel(psychState)}`, `inmate-psych-state-<id>`, `data-psych-state`, `stateOf`) | `src/components/PolityView.tsx`, `src/game/officePractices.ts`, [`docs/office-practica.md`](office-practica.md) §XV |
| Unit verification suites | `src/game/familyRelationship.test.ts`, `src/game/familyLifeEngine.test.ts`, `src/game/madchenEngine.test.ts`, `src/game/operativeEngine.test.ts`, `src/game/familySale.test.ts`, `src/game/lineageLaws.test.ts`, `src/game/characterGeneration.test.ts`, `src/game/undertakerEngine.test.ts`, `src/game/undertakerLifeEngine.test.ts`, `src/game/stateSecurityEngine.test.ts`, `src/game/officePractices.test.ts`, `src/game/wave29AsylumPreview.test.ts` |

- See also: [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md), [`docs/living-world-dispatches.md`](living-world-dispatches.md), [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`docs/office-practica.md`](office-practica.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md), [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md)

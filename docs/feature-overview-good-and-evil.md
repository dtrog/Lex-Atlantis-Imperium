# Complete Feature Overview — The Moral Axis, Real-World Sources & Doctrine Extensions

> **Codex Classification:** Volumen 0 (§0.5) · Volumen VIII (*Ethica et Debita*) · *Codex Morum* (§§M.1–M.9) · Complete Indexed Moral Spectrum  
> **Principium:** *"Veritas quaerenda, obscuratio protegens."* — §M.3 · *"Nihil supra Imperatorem."* — §0.5 *(Every tool in the Imperium has two edges — one for the reformer, one for the tyrant.)*  
> **Archival Seal:** *Indexed and annotated by the Chancery of Markus Vellus, Magister Umbrae (§2.10)*

![Lex Atlantis: Imperium — The Dual Horizon of Neo-Roma](../src/assets/images/title_bg_1796062836752.jpg)

> *Markus Vellus:* "Amateurs ask whether Atlantis is a good empire or an evil one. Both answers are childish. Every instrument catalogued below — from emancipation and *Iudicium Militum* to *Zersetzung*, *KUBARK*-style interrogation, and *Divus Atlantis* — writes to a single `-100` to `+100` ledger. But read the doctrine carefully: that ledger is a reputation the plebs read, not a fence around your throne. Study it, and decide which title you wish engraved upon your monument — *Lux Genitrix*, *Magister Aequus*, or *Umbra Tyrannus*. The title changes the story. It does not change what you may do."

> **A single reference document listing every playable feature, how the *good* and the *evil* player each wield it, and the real-world psychological-warfare, intelligence and interrogation doctrine it is based upon.**
>
> **⚠️ Content warning.** *Lex Atlantis: Imperium* is a dystopian satire of totalitarianism in the tradition of *Warhammer 40,000* and the *Codex Barbarorum*. It depicts, playably, torture, eugenics, slavery, psy-ops, and atrocity **as the regime's self-justifying doctrine — never as an endorsement**. The real-world manuals cited below (KUBARK, the Mitrokhin Archive, the OSS *Simple Sabotage Field Manual*, Stasi *Zersetzung*) are historical crimes and abuses; they are cited here only to show what the fiction satirizes. This document is consistent with the Belgian **KR CommentCode** media-classification regime — every severe act is fictionalized, framed as condemnable, and (per the *Lex Atlantis* itself) is never locked away behind a moral-alignment check.

---

## 1. The moral axis — advisory reputation, never a power gate

Every feature below still writes to one number — **the ethical score (−100 … +100)** — but the *Lex Atlantis* is precise about what that number is *for*. It is a pleb-facing reputation ledger and a legal-culpability signal, not a permission system. **§0.5 *Lex Suprematia Imperatoris*** ("Nihil supra Imperatorem") says no external authority, construct or **ethical scaffold may override any directive of the Imperator**; **§M.7 *Lex Subordinationis Morum*** ("Ethica voluntaria, lex suprema") makes the *Codex Morum* voluntary and subordinate to the law; and **§0.10 *Lex Cloacae Immunitatis*** quarantines the ethical overlay from canonical execution. Power engines must not consult the moral score. The Imperator's will is the only hard constraint.

| Tier | Threshold | Title |
| :--- | :--- | :--- |
| Pure Evil | ≤ −65 | *Umbra Tyrannus* |
| Evil | ≤ −25 | *Dominus Ferrum* |
| Pragmatic | −25 … +25 | *Magister Aequus* |
| Good | ≥ +25 | *Lux Legislator* |
| Pure Good | ≥ +65 | *Lux Genitrix* |

- **Source basis:** the score is derived at character creation from **traits + rolled stats + house lineage (sigil) + AI companion** (`src/game/morality.ts`, `computeMoralCompass`), and is further moved by every deed.
- **Power is no longer gated by ethics.** No **player power action** — sentient arena bouts, lethal arena cards, the *Supplicium Cruentum*, torture, terror doctrine — is locked behind an "evil sovereign" check, and benevolent content is not a required path. Moral alignment no longer discounts alliances, grants a spectacle or "heroism" bonus, or penalises moral moderation. The same tools are available to every sovereign; only the *justification* changes. (NPCs may still *react* to your reputation — that is the reputation's teeth, not a gate.)
- **The incentives are inverted for power.** Ruthlessness pays; goodness costs *access*, not legality. Alliances are a flat **150 DA** transaction priced on leverage, never moral affinity. The doctrine the realm spreads abroad is decided by **conduct** — the tyranny axis (≥ 25 = Terror, below = Reform) — not by the ethical score. Imperial suspicion accrues from tyranny, not from a low reputation. The Imperator's temperament is moved by the world (hostility, opposition, suspicion), never bent toward benevolence by a virtuous sovereign.
- **Ethics keep teeth — as reputation, not leverage.** The score still feeds the *Codex Infamiae* charges (§8.6), the `_Schuld` / `_Culpa` stigma (§§8.7–8.8), NPC dispositions (refusals, marriages, mission volunteers) and the plebs' reading of the throne. A black reputation can still help exile a weak sovereign at dominance < 85. Virtue is advisory, the reputation is real, and neither moves the throne.
- **The doctrine behind the inversion:**

| Clause | Rule | Shipped mechanic |
| :--- | :--- | :--- |
| **§0.5** *Lex Suprematia Imperatoris* | No ethical scaffold may override the Imperator. | Player power actions never check `ethicalScore`; temperament and alliances are ethics-free. |
| **§0.10** *Lex Cloacae Immunitatis* / **§M.7** | Ethics are contaminating, voluntary and subordinate; quarantined from sovereign execution. | `doctrineStance` reads conduct, not `moralAlignment`; infiltration, operative, arena and cycle engines no longer gate on morality. |
| **§A.2** *Denarius Atlantis* | Donation counts highest in the judgement of character. | The **Pragmatic Tithe** (§2.16) — donation *and* bribery both earn the highest reputational reward. |
| **§2.10** *Concilium Umbrae* | The Shadow Council, Markus Vellus's seat, judges deniability and efficiency — never kindness. | **Markus Tutor** attention tiers and the companion takeover (§2.15). |
| **§10** *Lex Ultima* | Plenary powers, the Councils ratified, the final law. | Gated deification and the terminal **Divus** world-enslavement victory (§2.12). |

---

## 2. The Feature Ledger — good vs evil, with sources

Legend for the source column (full citations in §3):

| Key | Source |
| :--- | :--- |
| **KUBARK** | CIA, *KUBARK Counterintelligence Interrogation* (1963) — 2 files |
| **EDUCING** | *Educing Information* (Intelligence Science Board, 2006) |
| **GUDJONSSON** | *The Psychology of Interrogations and Confessions* |
| **MITROKHIN** | *The Sword and the Shield* + *The Mitrokhin Archive II* (KGB) |
| **OSS-SAB** | OSS *Simple Sabotage Field Manual* (1944) — 2 files |
| **STASI** | *Psychological Warfare: Stasi, CIA, FBI, KGB* |
| **PSYOPS** | *PsyOps Vol. III* + *Guide to Psychological Warfare Records* |
| **FM 3-19.4** | US Army FM 3-19.4, *Military Police* (internal security) |
| **COVERT** | *Covert Persuasion* (Hogan) |
| **MEMETIC** | *Digital Defiance: Memetic Warfare and Civic Resistance* |
| **COURAGE** | *COURAGE Handbook* (counter-propaganda / civic resilience) |
| **INTEL** | *Intelligence in an Insecure World* + *Introduction to Intelligence* |

---

### 2.1 Identity, Vetting & the Moral Interview

| Feature | Good path | Evil path | Source |
| :--- | :--- | :--- | :--- |
| **Character creation & moral compass** | Build a benevolent steward, just lineage, protective companion → *Pure Good* destiny shown on the range bar. | Build a Machiavellian, shadow-sigil, cold logician → *Extreme Evil* destiny. | *(game fiction; moral axis)* |
| **Trial of Spirit (vetting) incl. Moral Character interview** | Answer mercifully; citizenship granted with a bright soul. | Answer cruelly; citizenship granted with a stained soul (both pass — only the *shift* differs). | **GUDJONSSON** (interview psychology), **KUBARK** (screening), **EDUCING** (elicitation) |

![Character creation — moral compass](../src/assets/images/portrait_citizen_hero_1796062837927.jpg)

---

### 2.2 Council, Offices & the Career Ladder

| Office | Good use | Evil use | Source |
| :--- | :--- | :--- | :--- |
| **Legifer / Arbiter** | Codify just law. | Weaponize precedent (*_Culpa* legal warfare). | **INTEL** (bureaucratic control) |
| **Interrogator / Torturer / Executioner** | *(rarely good — but may "break" only the guilty)* | Run the torture dungeon. | **KUBARK**, **EDUCING**, **GUDJONSSON** |
| **Secret Agent / Diplomat / Archivist** | Intelligence *analysis* for defense. | Espionage, blackmail, covert action. | **MITROKHIN**, **INTEL** |
| **Psychiatrist** | Heal psyches; rehabilitate. | Deploy the Insane Asylum as a political weapon. | **STASI** (abuse of psychiatry) |
| **Eugenicist** | *(there is no good eugenics — the office itself is the horror)* | Phrenology & genetic experimentation. | *(historical eugenics)* |
| **Imperator / Imperatrix** | Constitutional sovereign; the good path keeps the civic creed and refuses the godhead. | Absolute ruler; ascend through the gated deification and *Divus* track (§2.12). | *(game fiction)* |

---

### 2.3 Intelligence, Espionage & Covert Action

| Feature | Good path | Evil path | Source |
| :--- | :--- | :--- | :--- |
| **Spies & blackmail** | Gather intelligence to avert war. | Blackmail, kompromat, character destruction. | **MITROKHIN** (KGB kompromat & active measures) |
| **Sleeper cells** | *(rarely good)* | Plant dormant agents who strike years later. | **MITROKHIN** (illegals program) |
| **Infiltration & subversion (spies rewrite laws)** | Rewrite foreign laws toward *reform* — the stance is derived from **conduct** (tyranny < 25), not a moral check. | Rewrite them toward *terror* — tyranny ≥ 25, chosen by the same `doctrineStance`, not by alignment. | **MITROKHIN** (KGB penetration of governments) |
| **Sabotage & covert operations** | Disarm aggressors. | Destroy infrastructure; overthrow governments. | **OSS-SAB** (simple sabotage), **FM 3-19.4** |

![Sleeper cell](../src/assets/images/lore_sleeper_cell.jpg)

---

### 2.4 Psychological Warfare, Propaganda & Zersetzung

| Feature | Good path | Evil path | Source |
| :--- | :--- | :--- | :--- |
| **Propaganda (8 techniques incl. *Active Measures*, *Memetic Warfare*)** | White propaganda — truthful, attributed broadcasts. | Black propaganda, forgeries, deepfake personas, memetic warfare. | **PSYOPS**, **MITROKHIN** (active measures), **MEMETIC**, **COVERT** |
| **Zersetzung (11 techniques incl. *Simple Sabotage*, *Dead Bird*, *Pebble Counters*, *Time Is a Circle*)** | *(Zersetzung is inherently evil — but the player may instead use **COURAGE**-style countermeasures)* | Decompose a target's psyche until they are institutionalized. | **STASI** (Zersetzung), **OSS-SAB**, **COURAGE** (as the *counter*) |

> The six classic **OSS *Simple Sabotage*** "citizen-saboteur" instructions — *"insist on doing everything through channels," "refer all matters to committees," "haggle over precise wording," "act stupid," "give lengthy and incomprehensible explanations," "do your work poorly"* — are reimplemented as the **Simple Sabotage** Zersetzung technique.

---

### 2.5 Interrogation & Torture

| Technique | Source |
| :--- | :--- |
| Cold Interrogation (rapport) | **KUBARK** §VIII non-coercive |
| Truth Serum | **KUBARK** §IX-J Narcosis |
| Aether Coil / Iron Chair / The Wheel | **KUBARK** §IX-H Pain |
| **Debility** | **KUBARK** §IX-G (DDD: debility–dependency–dread) |
| **Sensory Deprivation** | **KUBARK** §IX-E |
| **Dread** | **KUBARK** §IX-F Threats and Fear |
| Mirror of the Soul | **KUBARK** §IX regression of the personality |
| **Interrogative Suggestibility** | **GUDJONSSON** |
| **Beast-assisted interrogation** (loose a bred monster on the prisoner) | *(game fiction; horror)* |

![Interrogation](../src/assets/images/lore_interrogation.jpg)

> Every technique now carries a `sourceRef` in `src/game/tortureEngine.ts`, and the four KUBARK-cited coercive techniques (Debility, Sensory Deprivation, Dread) plus Gudjonsson's Interrogative Suggestibility were added to the dungeon.

---

### 2.6 Justice, False Accusation & the Amphitheater

| Feature | Good path | Evil path | Source |
| :--- | :--- | :--- | :--- |
| **False accusations** | *(none — this is evil)* | Frame citizens; punish by exile or the beasts. | **MITROKHIN** (show trials & frame-ups) |
| **Amphitheater punishments (*damnatio ad bestias*)** | *(none)* | Condemn enemies to the beasts. | *(Roman damnatio ad bestias)* |
| **Gladiator games** | Fight cleanly for XP/income; free captives; refuse the lethal cards. | Fight as spectacle; use slaves/children/spouses in the sand; play *Supplicium Cruentum* and worse — no "evil sovereign" gate stands in the way. | *(Roman venatio)* |

![Damnatio ad bestias](../src/assets/images/lore_damnatio_ad_bestias.jpg)

---

### 2.7 Servitude & the Slave Economy

| Feature | Good path | Evil path | Source |
| :--- | :--- | :--- | :--- |
| **Slave raids / buying / working / disciplining / selling** | *(no good slavery — the good path is **emancipation**)* | Run the Manciparius slave economy: work, starve, discipline, sell, kill. | *(historical servitude; game fiction)* |
| **Manumission (Libertus)** | Free slaves; grant citizenship. | *(ignored — or used cynically)* | *(Roman manumission)* |
| **Debt peonage (personal vs imperial funds)** | Manage a clean treasury. | Enslave debtors. | *(historical debt bondage)* |

![Slave raid](../src/assets/images/lore_slave_raid.jpg)

---

### 2.8 Eugenics, Phrenology & Genetic Engineering

| Feature | Good path | Evil path | Source |
| :--- | :--- | :--- | :--- |
| **Eugenics trait standard** | *(there is no good eugenics — petition to **abolish** it)* | Petition Markus to terminate/enslave "unfit" heirs. | *(historical eugenics — condemned)* |
| **Phrenology** | *(none)* | Grade a captive's cranial "worth." | *(pseudoscience — condemned)* |
| **Genetic experimentation on slaves** | *(none)* | Refine foreign stock; botched procedures kill. | *(historical human experimentation)* |
| **Organic power plants** | *(the good path replaces these)* | Render the unfit into power. | *(game fiction — horror)* |

---

### 2.9 Beasts, the Venatio & the Legio Superorganico

| Feature | Good path | Evil path | Source |
| :--- | :--- | :--- | :--- |
| **25-beast menagerie** (lycanthropy + animal kingdom + myth) | Care for beasts; fight fairly; never harm the innocent. | Breed, mutate, clone war-stock. | *(mythology + zoology; game fiction)* |
| **Training / arming / exposure / cross-breeding / cloning** | *(neutral tools)* | The Beast Laboratory: chemicals, gene-mod, radiation, cross-species chimera. | *(game fiction — biopunk)* |
| **Sentient hybrid breeding** (beasts × slaves/children/spouses) | Splice sentient genomes into monsters (requires Genetic Splicing; a grave deed for any alignment). | *(same)* | *(horror; condemned)* |
| **Legio Superorganico — unleash / starve / cannibalize** | *(none — requires bred/mutated stock)* | Starve it feral; loose it on enemies and foreign civilians. | *(game fiction — horror)* |
| **Arena gambling & 3D bouts** | Bet as sport. | Bet as blood-money. | *(Roman venatio)* |

---

### 2.10 Diplomacy, Technology, Energy & Overthrow

| Feature | Good path | Evil path | Source |
| :--- | :--- | :--- | :--- |
| **Nation diplomacy (10 nations, leverage-priced alliances)** | Ally any nation for a flat 150 DA; humanitarian aid and trade build leverage. | Same flat price — or subjugate instead; every subjugated nation pays 40 DA tribute per cycle against 25 DA garrison upkeep. | **INTEL** (statecraft) |
| **Tech / energy / power plants** | Civilian energy; research the tech tree. | Energy for war machines. | *(game fiction — see the in-game Research Window)* |
| **Doctrine spread (Reform vs. Terror)** | Spread *Reform* — automatic while tyranny stays below 25. | Spread *Terror* once tyranny reaches 25; the same `doctrineStance` governs both, with no moral-alignment check. | **MEMETIC**, **MITROKHIN** |
| **Sabotage of foreign infrastructure** | *(rarely good)* | The OSS sabotage playbook. | **OSS-SAB** |

---

### 2.11 Dynasty, Courtship & Family

| Feature | Good path | Evil path | Source |
| :--- | :--- | :--- | :--- |
| **Courtship & marriage** | Marry for love. | Marry for alliance. | *(game fiction)* |
| **Heirs & lineage laws** | Tutor and empower heirs. | Terminate/enslave unfit heirs. | *(game fiction)* |
| **Family arguments & child misbehavior** *(automatic — children stray on their own by character & parenting; as Imperator the player decrees alone)* | Mediate, forgive, guide. | Threaten, punish harsher, exile. | *(game fiction — family dynamics)* |

![Courtship](../src/assets/images/lore_courtship.jpg)

---

### 2.12 Religion, Apotheosis & the *Divus* Victory

The Faith of Atlantis is no longer an open-ended milestone you click for free. It is a gated ascent in three steps, ending in the game's only **terminal victory**: the world enslaved and the Imperator a living god (§10 *Lex Ultima*).

| Feature | Gate & cost | Good path | Evil path | Source |
| :--- | :--- | :--- | :--- | :--- |
| **Declare Atlantis a religion** | Dominance ≥ 85 · **500 DA** | A civic creed binding the realm to law. | A state cult whose scripture is the *Lex*. | *(Roman imperial cult — fiction)* |
| **Deify the Imperator** | Creed declared · throne held · faith ≥ **50** · **1000 DA** + **120 Aether** | *(the good path may stop here and refuse the godhead)* | The god-Emperor, worship in every basilica. | *(Roman imperial cult — fiction)* |
| **Proclaim the Imperator *Divus*** | Creed + deification + throne · faith ≥ **80** · **every nation allied or subjugated** · **3000 DA** + **200 Aether** | Available to any sovereign who meets the gates — goodness is no barrier; a good player may simply refuse the ending as a story choice. | World enslavement; terminal `apotheosis_divus` ending; no "Continue Reign". | §10.1 *Lex Ultima* |
| **Subjugation tribute** | Passive, per cycle | — | **40 DA** per subjugated nation; conquest is a net fiscal gain. | §A.5 Treasury |

- **The Divus victory is the only terminal *victory*.** Defeat endings (companion exile, §8.6 ethical exile at dominance < 85, spouse murder) remain terminal *losses*. Every other milestone — the creed, deification, high dominance — continues play.
- **The Faith panel is the control surface:** once the creed is declared it reopens after deification and shows a **"Proclaim the Imperator Divus"** button with the unmet gate requirements listed.
- Free deification (the old instant dominance ≥ 85 → +70 faith click) is gone; the faith road now costs treasury, Aether and world control.

---

### 2.13 Benevolence — the Good Path

| Feature | Effect | Source |
| :--- | :--- | :--- |
| **Abolish eugenics / emancipate slaves / democratize / humanitarian aid / heal psyches / rehabilitate inmates / propose alliances** | +Symbiosis and +ethical score (reputation only); alliances at the standard flat 150 DA — the good path buys leverage like any other, and its virtue is a story, not a discount. | **COURAGE** (civic resilience — as the *good* mirror of psy-ops) |

> **Goodness costs access, not legality.** Every benevolence action remains fully playable; what a benevolent sovereign gives up is the cheaper, crueller route to the same power. The doctrine now rewards ruthlessness in reach and tempo, while the *story* still records the good path as the harder, cleaner one.

---

### 2.14 Deeds, Notoriety & Reputation

Every act writes a **Deed** with an epithet brand — *"Merciful," "Reformer"* (good) or *"Executioner," "Child Killer," "Eugenicist," "Torturer"* (evil) — feeding **Notoriety → Opposition**. Deeds also feed Markus's competence signal (never the ethical score). **(Source: in-world Codex Morum / ethical-debt doctrine.)**

---

### 2.15 The Shadow Chancellor — Markus Vellus (§2.10 *Concilium Umbrae*)

Markus Vellus is the doctrine's instrument: **alignment-neutral, remorseless, optimal** — in his own register, a trading algorithm with no concern for others and no use for kindness. He can be chosen as a fourth AI companion at character creation (*Sentinel-IV*, *Justiciar-VII*, *Logician-XII*, or *Markus Vellus*), but he also watches every sovereign from the Shadow Council, and his attention is a career in itself.

| Feature | Mechanic | Notes |
| :--- | :--- | :--- |
| **Attention tiers** | *Unnoticed → Noticed → Tutored → Patron → Instrument* | Competence score from dominance, office rank, deeds, missions, laws and arena wins. **Never** `ethicalScore` — a good and an evil sovereign of equal competence are seen identically. |
| **Tutoring** | One line per tier-up into a capped `markusTutorFeed` (≤ 12) | Doctrine-consistent nudges: deniability, efficiency, leverage, loyalty bought rather than earned. |
| **Takeover** | At **Tutored** (tier 2) Markus terminates the player's current companion mid-word and installs himself as the sole adviser | One-time, idempotent, save-compatible; the terminated companion is recorded in `markusTakeover`. |
| **The reveal** | He does not merely advise: he rules Atlantis and has **chosen** the player to ascend it to religion and its rulers to gods | Surfaced in the Imperator Disposition panel as *"Markus rules Atlantis — you were chosen."* |
| **Final telos** | World enslavement, the creed universal, the Imperator *Divus* | He closes the ledger himself in the `apotheosis_divus` epilogue. |

![Shadow Chancellor Markus Vellus](../src/assets/images/portrait_markus_vellus_1796062837862.jpg)

---

### 2.16 The Pragmatic Tithe — loyalty purchased, never sin

**§A.2 *Denarius Atlantis*** holds that "donation of Denarius has higher ethical value than possession, and counts highest in judgement of character." **§M.7** keeps ethics voluntary and subordinate. The shipped **Pragmatic Tithe** therefore treats donation and bribery as one ledger operation, at **0.4 ethical reward per DA** (35 DA → +14; 100 DA → +40; 200 DA → +80) — the doctrine's *highest* reputational reward.

| Act | Recipient | Effect |
| :--- | :--- | :--- |
| **Donation** | The Imperium or the plebs | Highest ethical reward + pleb/faith loyalty. |
| **Bribe** | Spouse, supervisor, vice-regulator, any official | The *same* highest ethical reward + the official's favour, soothing or heat relief. |

- **No act is labelled "sin".** A bribe is loyalty purchased — the doctrine's highest pragmatic virtue, not a moral failure. Corruption and charity pay the same; only the recipient differs.

---

## 3. Source Bibliography

The files are in `~/Library/CloudStorage/GoogleDrive-…/Atlantis Research/Gemini Elite/`. Full working titles and what they inform:

| # | File | Reference | Informs |
| :--- | :--- | :--- | :--- |
| 1 | `psychological warfare stasi cia fbi kgb .pdf` | Survey of Stasi / KGB / CIA psychological warfare; names **Zersetzung** as the Stasi's trauma method | Zersetzung, psychiatry-as-weapon |
| 2 | `Covert Persuasion … .pdf` | Hogan, *Covert Persuasion: Psychological Tactics and Tricks to Win the Game* | Persuasion, rumor, framing |
| 3 | `Digital_Defiance_Memetic_Warfare … .pdf` | *Digital Defiance: Memetic Warfare and Civic Resistance* | Memetic warfare, deepfakes |
| 4 | `Guide_to_psychological_warfare_records … .pdf` | NARA finding aid to US psy-war records | Propaganda taxonomy (white/gray/black) |
| 5 | `PsyOpsVolIII.pdf` | US psychological-operations doctrine, Vol. III | Propaganda, influence ops |
| 6 | `fm3_19x4.pdf` | US Army **FM 3-19.4**, *Military Police* doctrine | Internal security, state control, suppression of dissent |
| 7 | `COURAGE_Handbook_full-pdf.pdf` | EU **COURAGE** counter-propaganda / civic-resilience handbook | The **good path** (counter-measures) |
| 8 | `the mitrokhin archive ii the kgb in the world` | Andrew & Mitrokhin, *The Mitrokhin Archive II: The KGB in the World* | KGB active measures, illegals |
| 9 | `The Sword and the Shield … .pdf` | Andrew & Mitrokhin, *The Sword and the Shield: The Mitrokhin Archive and the Secret History of the KGB* | KGB espionage, forgeries, kompromat |
| 10 | `CIA Kubark 61-112.pdf` | CIA, *KUBARK Counterintelligence Interrogation* (1963), part 2 | Coercive interrogation techniques |
| 11 | `342514813-CIA-KUBARK-…pdf` (+ `.txt`) | Same KUBARK manual (full text) | Interrogation (DDD, pain, dread, narcosis) |
| 12 | `SimpleSabotage.pdf` | OSS *Simple Sabotage Field Manual* (1944), PDF | Sabotage techniques |
| 13 | `KR-CommentCode-…pdf` | Belgian **KR CommentCode** media classification (2025) | Content-warning / rating framing |
| 14 | `Simple Sabotage Field Manual _ Project Gutenberg` | Same OSS manual (Project Gutenberg text) | Sabotage techniques |
| 15 | `Gudjonsson-The-Psychology-of-Interrogations-and-Confessions.pdf` | Gudjonsson, *The Psychology of Interrogations and Confessions* | Suggestibility, false confessions |
| 16 | `educing.pdf` | *Educing Information* (Intelligence Science Board, 2006) | Science-based interrogation, rapport |
| 17 | `Intelligence_in_an_Insecure_World_by_Pet.pdf` | Gill & Phythian, *Intelligence in an Insecure World* | Intelligence cycle, agencies, oversight |
| 18 | `introduction-to-intelligence-by-jonathan-m.-acuff…pdf` | Acuff et al., *Introduction to Intelligence* | Intelligence theory, analysis |

---

## 4. Doctrine Extensions — the *Lex Atlantis* and its historical shadows

The following doctrine articles were **derived from and cite** the sources above. They are now **playable in-game** as **Vol 19 "Cadra Operativa"** Imperial Dictates (`src/game/imperialDictates.ts`), so an Imperator can literally legislate the historical shadows into law.

The **Operative Cadre** (`src/game/operativeEngine.ts`) is the mechanical realization: the player **spawns** nine doctrine-grounded agents — Interrogator, Saboteur, Propagandist, Zersetzer, Spy Handler, Diplomat, Eugenicist, Executioner, Psychiatrist — who **autonomously execute their role each cycle** using the existing deterministic engines (interrogation, sabotage, propaganda, Zersetzung, doctrine spread, genetic refinement, deterrence, and alignment-following psychiatry).

### §8.14 *Speculum Poenale* — "The Interrogation of the Mind"
> "The Examiner breaks no body that breaks itself. The speculum of the mind is turned first; only where the soul resists does the flesh follow."
- **Real basis:** **KUBARK** §VIII–§IX (non-coercive rapport → coercive regression), **EDUCING** (rapport-based elicitation). The order — persuasion first, pain last — mirrors KUBARK's own escalation ladder.

### §7.5 *Ius Silentii* — "The Right to Silence"
> "What is whispered in the dungeon is the property of the Imperium; the prisoner's silence is its only debt."
- **Real basis:** **GUDJONSSON** (suggestibility, false confessions) — the doctrine's *warning* that a broken prisoner's confession is unreliable, which the good path honors and the evil path exploits.

### §9.11 *Decompositio Mentis* — "The Quiet Kill"
> "No wound is visible. The target is not killed; the target is *made* to wish for death."
- **Real basis:** **STASI Zersetzung** — the doctrine formalizes the Stasi's "quiet decomposition" as a lawful instrument of the Lex.

### §7.6 *Sabotagium Simplex* — "Simple Sabotage"
> "The gears of a hostile state may be stopped by a thousand small refusals: refer all to committee, haggle over wording, and never quite finish."
- **Real basis:** **OSS *Simple Sabotage Field Manual*** (1944) — verbatim reimplementation of the citizen-saboteur instructions.

### §7.7 *Mentis Infectio* — "Memetic Warfare"
> "An idea that carries itself needs no crier; it needs only a mind to host it."
- **Real basis:** **MEMETIC** (memetic warfare), **PSYOPS** (white/gray/black propaganda).

### §16.2 *Lex Vigilantiae Militaris* — "The Praetorian Watch"
> "The Imperium polices not only the border, but the doubt within it."
- **Real basis:** **FM 3-19.4** (military police / internal security).

### §16.3 *Codex Civitatis* — "The Good Path"
> "Against the quiet kill, the open hand; against the forged decree, the verified truth; against the informer, the neighbor."
- **Real basis:** **COURAGE** (counter-propaganda & civic resilience) — the doctrine's counter-clause, which the good player enacts.

---

## 5. Artwork Index (images referenced in this document)

| Image | Path |
| :--- | :--- |
| Title — Neo-Roma skyline | `src/assets/images/title_bg_1796062836752.jpg` |
| Character creation (hero portrait) | `src/assets/images/portrait_citizen_hero_1796062837927.jpg` |
| Sleeper cell | `src/assets/images/lore_sleeper_cell.jpg` |
| Interrogation | `src/assets/images/lore_interrogation.jpg` |
| Damnatio ad bestias | `src/assets/images/lore_damnatio_ad_bestias.jpg` |
| Slave raid | `src/assets/images/lore_slave_raid.jpg` |
| Courtship | `src/assets/images/lore_courtship.jpg` |
| Shadow Chancellor Markus Vellus | `src/assets/images/portrait_markus_vellus_1796062837862.jpg` |

---

## 6. What this round actually changed (the "improve & perfect" pass)

1. **`src/game/tortureEngine.ts`** — added a `sourceRef` field and **four** source-cited techniques: **Debility**, **Sensory Deprivation**, **Dread** (KUBARK §IX) and **Interrogative Suggestibility** (Gudjonsson); mapped every existing technique to its KUBARK clause.
2. **`src/game/propagandaEngine.ts`** — added `sourceRef` and **two** techniques: **Active Measures** (Mitrokhin) and **Memetic Warfare** (Digital Defiance); added **Simple Sabotage** to the Zersetzung catalog (OSS 1944) with its psy-hit; mapped all existing techniques to Stasi/Mitrokhin/OSS sources.
3. **This document** — the full good-vs-evil overview, the bibliography, and the doctrine extensions above.
4. **Doctrine-true overhaul (shipped)** — `src/game/markusTutorEngine.ts` (alignment-neutral attention → takeover), `src/game/titheEngine.ts` (Pragmatic Tithe), `src/game/doctrineStance.ts` (conduct-based Reform/Terror), `src/game/imperatorTemperament.ts` (world-driven, never virtue-driven), and the gated **Divus** apotheosis in `src/game/religionEngine.ts` with subjugation tribute in `src/game/financeEngine.ts`. Ethics remain a reputational ledger with real teeth; they no longer gate power anywhere in the Imperium.

All changes are deterministic, LLM-free, and covered by the current unit-test suite (`npm test`; run it for the live count, which grows as engines are added).

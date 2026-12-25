# The Moral Spectrum, Clemency & Iron Registers — *Codex Morum* (§§M.1–M.11)

> **Codex Classification:** Volumen 0 (§0.5) · Volumen VIII (*Ethica et Debita*) · *Codex Morum* (§§M.1–M.11) · Complete Moral Ledger  
> **Principium:** *"Veritas quaerenda, obscuratio protegens."* — §M.3 · *"Nihil supra Imperatorem."* — §0.5 *(Every instrument in the Imperium has two edges — one for the reformer, one for the tyrant.)*  
> **Archival Seal:** *Indexed and annotated by the Chancery of Markus Vellus, Magister Umbrae (§2.10)*

![Lex Atlantis: Imperium — The Dual Horizon of Neo-Roma](../src/assets/images/title_bg_1796062836752.jpg)

> *Markus Vellus:* "Amateurs ask whether Atlantis is a good empire or a cruel one. Both answers betray small minds. Every instrument catalogued below — from emancipation and *Iudicium Militum* to *Zersetzung*, *KUBARK*-grade interrogation, and *Divus Atlantis* — writes to one moral record: explicit effects move Ethical Score (`-100` to `+100`), while inscribed deeds drive Notoriety. Read the doctrine carefully: that record is a reputation the plebs inspect, never a fence around your throne. Study both registers, and decide which stance you wish carved beneath your statue — *Righteous*, *Unaligned*, or *Ruthless*. The stance changes the chronicle. It never restricts what you may command."

---

## I. The Moral Ledger — Advisory Reputation; Limited Office-Eligibility Gates

The game keeps distinct moral records. **Ethical Score (`-100` … `+100`)** is public reputation changed only by explicit engine effects. **Deeds** instead carry an ethical weight: negative weights build **Notoriety**, which feeds derived Global Opposition; recording a deed does not by itself change Ethical Score or Tyranny. *Lex Atlantis* is exact about what either figure governs: neither is a universal permission check. **§0.5 (*Lex Suprematia Imperatoris*)** forbids an external ethical scaffold from overriding the Imperator; **§M.7** subordinates the *Codex Morum* to supreme law; and **§0.10** quarantines ethics from the exercise of sovereign power.

| Stance | Threshold | Label |
| :--- | :---: | :--- |
| Ruthless | `≤ -30` | *Ruthless* |
| Unaligned | `-29 … +29` | *Unaligned* |
| Righteous | `≥ +30` | *Righteous* |

(`moralAlignment` + `moralStanceLabel` in `src/game/morality.ts`; thresholds ±30.) A separate axis, **Symbiosis**, measures the consensual attachment between throne and citizenry: clemency and reform actions raise it. Stored Symbiosis is not universally clamped to `0–100`, although individual consumers may clamp their readings. The separate companion-motivation classification **Principled Sovereign** requires `ethicalScore ≥ 25`, `symbiosis ≥ tyranny`, and `shadow < symbiosis + 6`; it is neither a fourth `moralStanceLabel` nor a Markus Tutor competence tier.

- **Origin & Evolution:** Initialized at citizen creation from **traits + rolled stats + house lineage (sigil) + AI companion** (`src/game/morality.ts`, `computeMoralCompass`) and changed thereafter by explicit action effects. Deed weight separately accumulates as Notoriety.
- **Power Is Never Gated by Ethics:** No sovereign power act — real-time 3D arena shows, 3D AP missions outside the arena, *Supplicium* executions, tamed war-beasts deployed into `CombatArena3D`, torture, or terror doctrine — is locked behind an alignment floor, and benevolence is never forced. Alignment grants no alliance discount, no arena "heroism" payout, and no moderation bonus. **Office investiture has an alignment-based eligibility requirement:** `wicked` seats (*Executioner*, *Torturer*) require `ethicalScore ≤ −15`, `benevolent` seats (*Diplomat*, *Psychiatrist*) require `≥ 15`, and every other office — including the Imperator's Throne — is `any` (§0.5).
- **Incentives Reward Leverage:** Ruthlessness moves quickly; clemency purchases trust at a recurring fiscal price. Alliances cost a flat **`150 DA`** priced on leverage, never sentiment. Foreign doctrine follows **conduct** (`tyranny ≥ 25` spreads *Terror*, otherwise *Reform*), never `ethicalScore`. Imperial Suspicion accrues from tyranny and anti-Throne conduct, and the Imperator’s temperament shifts solely from world pressure — never softened by a sovereign’s private virtue.
- **Reputational Teeth:** The score still feeds *Codex Infamiae* charges (§8.6), `_Schuld` / `_Culpa` stigma (§§8.7–8.8), the NPC disposition register (how named archetypes — sycophant, spymaster, denouncer — speak back to a wicked or benevolent throne in the briefing), and the Justiciar-Prime's Ethics veto. That veto triggers when `ethicalDebt > office.maxEthicalDebt`; caps vary by office (see the [office dossier and BFT rules](gameplay-complete-guide.md)). A lone Ethics veto is overridden once the other four voters reach 3 approvals; the Imperator's Throne alone requires 4/5. Re-assuming an unlocked office costs `50 DA`, bypasses a new vote, and still checks alignment. At dominance `< 85` with `ethicalDebt ≥ 24`, black infamy can still trigger `codex_infamiae_exile`.

| Clause | Rule | Engine Enforcement |
| :--- | :--- | :--- |
| **§0.5** *Lex Suprematia Imperatoris* | No ethical scaffold may override the Imperator | Power actions never consult `ethicalScore`; alliances and temperament remain ethics-free |
| **§0.10** *Lex Cloacae Immunitatis* / **§M.7** | Ethics are voluntary, subordinate, and quarantined from execution | `doctrineStance` reads conduct (`tyranny`), not `moralAlignment` |
| **§A.2** *Denarius Atlantis* | Donation outranks possession in judgement of character | **Pragmatic Tithe** (`titheEngine.ts`): alms and bribes both grant `round(0.4 × DA)` Ethical Score, capped at `+100` |
| **§2.10** *Concilium Umbrae* | The Shadow Council measures deniability and competence | **Markus Tutor** attention tiers & companion takeover (`markusTutorEngine.ts`) |
| **§10** *Lex Ultima* | Plenary powers, Councils ratified, final law | Gated deification and terminal **Divus** world apotheosis (`religionEngine.ts`) |

---

## II. Complete Imperial Feature Ledger — Clemency vs. Iron Registers

Every playable instrument of the Imperium, showing its **Clemency Register (*Codex Morum*)**, its **Iron Register (*Lex Ultima*)**, and its intelligence-doctrine pedigree (full citations in §V):

| Key | Foreign Intelligence Precedent |
| :--- | :--- |
| **KUBARK** | CIA, *KUBARK Counterintelligence Interrogation* (1963) |
| **EDUCING** | *Educing Information* (Intelligence Science Board, 2006) |
| **GUDJONSSON** | *The Psychology of Interrogations and Confessions* |
| **MITROKHIN** | *The Sword and the Shield* + *The Mitrokhin Archive II* |
| **OSS-SAB** | OSS *Simple Sabotage Field Manual* (1944) |
| **STASI** | *Psychological Warfare: Stasi, CIA, FBI, KGB* |
| **PSYOPS** | *PsyOps Vol. III* + *Guide to Psychological Warfare Records* |
| **FM 3-19.4** | US Army FM 3-19.4, *Military Police* |
| **COVERT** | *Covert Persuasion* (Hogan) |
| **MEMETIC** | *Digital Defiance: Memetic Warfare and Civic Resistance* |
| **COURAGE** | *COURAGE Handbook* (counter-propaganda / civic resilience) |
| **INTEL** | *Intelligence in an Insecure World* + *Introduction to Intelligence* |

### 1. Identity, Vetting & the Trial of Spirit

| Feature | Clemency Register | Iron Register | Precedent |
| :--- | :--- | :--- | :--- |
| **Citizen Forging & Moral Compass** | Forge a principled jurist, balanced lineage, and protective AI companion → *Righteous* stance | Forge a shadow-sigil Machiavellian tactician → *Ruthless* stance | *Lex Atlantis* §9999.9999 |
| **Moral Character inquiry within the Trial of Spirit (§9999.9999)** | Answer the Moral Character examinators mercifully; keep unstained standing | Answer ruthlessly; bear a hardened record | **GUDJONSSON**, **KUBARK**, **EDUCING** |

Merciful, balanced, and ruthless moral rulings all pass this inquiry with different Ethical Score shifts; doctrinally misaligned answers elsewhere in the Trial fail. **Civis Atlantis** citizenship additionally requires every active inquiry and victory in the **Regula Octava** duel.

![Imperial Citizen Sovereign — Forged Under the Moral Compass](../src/assets/images/portrait_citizen_hero_1796062837927.jpg)

### 2. Council, Offices & the Doctrinal Ladder

| Office | Clemency Application | Iron Application | Precedent |
| :--- | :--- | :--- | :--- |
| **Legifer** | Codify protective statutes and civic order | Weaponize precedent and `_Culpa` legal warfare | **INTEL** |
| **Interrogator / Executioner / Torturer** | Break only proven traitors under judicial writ | Command the dungeon and broadcast foreign dread | **KUBARK**, **EDUCING**, **GUDJONSSON** |
| **Secret Agent / Diplomat / Archivist** | Intelligence analysis and treaty leverage | Espionage, kompromat, and covert extortion | **MITROKHIN**, **INTEL** |
| **Psychiatrist (*Medicus Animi*)** | Heal disordered psyches; rehabilitate asylum wards | Deploy the Insane Asylum to silence dissidents and extract research energy | **STASI** |
| **Eugenicist (*Magister Generis*)** | *(Sovereigns of Clemency petition to abolish the standard via `abolishEugenics`)* | Enforce phrenology grading, trait standards, and stock refinement | Vol. I (§§1.2–1.3) |
| **Imperator / Imperatrix Atlantis** | Constitutional sovereign keeping the civic creed (steered behind the veil by **Markus Vellus**, `§2.10 Concilium Umbrae`) | Public god-monarch ascending through *Imperator Deus* to *Divus* — the mantle's true holder still steered behind the veil (§2.10) | **§0.1**, **§2.10**, **§10.1** |

### 3. Intelligence, Espionage & Covert Subversion

| Feature | Clemency Application | Iron Application | Precedent |
| :--- | :--- | :--- | :--- |
| **Spies & Blackmail** | Gather intelligence to disarm hostile plots | Harvest kompromat, extort coin, and ruin rivals | **MITROKHIN** |
| **Sleeper Cells** | Hold dormant watch over frontier blocs | Activate sabotage and terror strikes inside foreign capitals | **MITROKHIN** |
| **Foreign Law Infiltration** | Rewrite barbarian codes toward **Atlantean Reform** (`tyranny < 25`) | Rewrite them toward **Atlantean Terror** (`tyranny ≥ 25`) | **MITROKHIN** |
| **Infrastructure Sabotage** | Disable hostile military grids without mass slaughter | Shatter foreign compute centers and overthrow cabinets | **OSS-SAB**, **FM 3-19.4** |

![Sleeper Cell Activation — Hidden Operatives Beneath Foreign Capitals](../src/assets/images/lore_sleeper_cell.jpg)

### 4. Psychological Warfare, Propaganda & *Zersetzung*

| Feature | Clemency Application | Iron Application | Precedent |
| :--- | :--- | :--- | :--- |
| **Propaganda (8 Techniques)** | White propaganda — truthful, attributed broadcasts building civic unity | Black propaganda, deepfake personas, active measures, and memetic warfare | **PSYOPS**, **MITROKHIN**, **MEMETIC**, **COVERT** |
| **Zersetzung (11 Techniques)** | Counteract hostile psy-ops through **COURAGE**-style civic resilience | Decompose a target’s standing and psyche into the Insane Asylum | **STASI**, **OSS-SAB**, **COURAGE** |

> Three of the six classic **OSS *Simple Sabotage*** directives — *"refer all matters to committees," "haggle over precise wording,"* and (approximated as) *"never quite finish"* for *"do your work poorly"* — stand codified inside `src/game/propagandaEngine.ts` as the **Simple Sabotage** *Zersetzung* technique; the other three (*"insist on doing everything through channels," "act stupid," "give lengthy and incomprehensible explanations"*) remain doctrine lore.

### 5. Interrogation & the Dungeon (`src/game/tortureEngine.ts`)

| Technique | Codified Precedent (`sourceRef`) |
| :--- | :--- |
| Cold Interrogation (rapport) | **KUBARK** §VIII non-coercive elicitation |
| Truth Serum | **KUBARK** §IX-J Narcosis |
| Aether Coil | **KUBARK** §IX-G Debility / §IX-H Pain |
| Iron Chair / The Wheel | **KUBARK** §IX-H Pain |
| **Debility** | **KUBARK** §IX-G (DDD: debility–dependency–dread) |
| **Sensory Deprivation** | **KUBARK** §IX-E |
| **Dread** | **KUBARK** §IX-F Threats and Fear |
| Mirror of the Soul | **KUBARK** §IX Regression of personality |
| **Interrogative Suggestibility** | **GUDJONSSON** |
| **Beast-Assisted Interrogation** | Bred/mutated Menagerie beast loosed on the captive |

**Wave 24 — the Aether Coil doubles its yield.** The **Aether Coil** (`aether_coil` in `TORTURE_TECHNIQUES`, `src/game/tortureEngine.ts`) rises from `infoYield: 1.0` to **`infoYield: 2.0`** while staying **coercive**, **Executioner**-gated (or Imperator) with `deterrence: 30`, `ethicalCost: 12`, the coercive half-yield discount, the deferred Atrocity Debt (severity `infoValue`) and the `torture` deed. `interrogatePrisoner` computes `intel = round(clamp(infoValue, 0, 100) × infoYield)` and `reward = round(intel × 2 × officeBonus × (coercive ? 0.5 : 1))`, so the coil pays **`40 DA` at intel `20`** and **`200 DA` at intel `100`** (was `20`/`100`), against the non-coercive **Truth Serum**'s `32`/`160` (`infoYield: 0.8`). The Executioner gate, ethics, deterrence, debt and deed are unchanged; the rest of the dungeon table is untouched. The companion Wave 24 care and office changes are in [`docs/office-practica.md`](office-practica.md) §XIII.

**The interrogation threshold is one gate.** `evaluateSuspicion(campaign)` in `src/game/strategyEngine.ts` opens the Imperial Interrogation whenever suspicion reaches `100` — from `accrueImperialSuspicion` or at the end of a turnover after the Damnatio, Chancery-veil and Census steps — provided no case is open and any previous resolved case is at least `SUSPICION_GRACE_CYCLES` (`3`) cycles old; `resolveInterrogation` stamps `resolvedCycle` on both Confess and Resist, `triggerInterrogation` may replace a resolved record, and legacy resolved saves without the stamp load and are eligible again.

![The Interrogation Chamber — Codified Elicitation & Coercive Precision](../src/assets/images/lore_interrogation.jpg)

### 6. Justice, Accusations & the Amphitheatrum

| Feature | Clemency Application | Iron Application | Precedent |
| :--- | :--- | :--- | :--- |
| **False Accusations** | Reserved for genuine treason (§9.2) | Frame rivals for exile or arena execution | **MITROKHIN** |
| ***Damnatio ad Bestias*** | Unused by merciful magistrates | Cast condemned foes to the Amphitheatrum beasts | Roman *damnatio ad bestias* |
| **Real-Time Arena Show & *Supplicium* (`CombatArena3D`)** | Watch your house or retinue fight an honorable, auto-resolved 3D show in `CombatArena3D` — no AP, no turns; pause/speed/camera, intervene, and bet the Live Book (plus non-combat *Ludi Cursus* chariot racing; auto-resolved tournaments are retired; turn-based AP battle belongs to non-arena missions) | Stage *Ludi Asyli*, *Ludi Captivorum*, *Ludi Unterkind*, *Supplicium Gallinaceum*, and the household *Venatio*, *Ludi Pueriles*, *Consort's Duel*, and *Ludi Servorum* cards inside the same real-time show (with *Ludi Cursus* remaining non-combat chariot racing; auto-resolved tournaments are retired) | Roman *munera* & *venatio* |
| **Court Arena Challenges** | Accept the champion's call and answer it on the sand yourself, or appoint a substitute and keep the throne's blood in the box | Refuse the sand: the mob's ardour cools, suspicion climbs, and the court calls it caution | Roman *munera* |
| **Purse & the Odds (pre-fight wagers)** | Back the **Win** market — a clean card pays at `1.40–3.50`, a quarter of the purse at most | Back the **Spectacle** market — the purse lands only on a graded `65`+ show, and a loss can still pay it | Roman *munera* |
| **The Live Book** | Wager on who takes the next fall — `25`/`50`/`100`/`250 DA` tickets at transparent odds, house against enemy | Ride the odds round by round and risk a quarter of the treasury on the next body to drop | Roman *munera* |
| **The Spectacle Verdict** | A clean card, a good show, mercy at the thumbs and a crowd that roars for a sovereign worth watching | The *praeco* selling blood, the mob wined with laurels, and the thumbs turning down over a body bound for the *Libitinarius* | Roman *munera* & *venatio* |
| **The Crowd's Demands** | Answer the mob on the card's own terms — an early clean kill, a swift finish, a beast given its due | Stack bodies, loose borrowed beasts and buy the tiers to force the objective through, boredom and all | Roman *munera* |
| **Arena Titles & the Bout Ledger** | Climb from *Sand-Rookie* to *Legend of Atlantis* on honest arena fame and wins, every settled card kept in the ledger | Chase the next rung on spectacle alone, with a bored mob and a ledger that remembers each shame | Roman *munera* |
| **Champion's Court** | Answer a citizen's arena challenge on the sand — the named champion is branded into the strongest enemy, and the declared stake (purse, crowd's favour, honour) is paid by the result | Duck the challenge and lose the crowd's favour — or take the field only when the stakes favour the house | Roman *munera* |
| **The World in the Stands** | Seat foreign envoys at every graded card and let a triumph (`+6` standing) or a brave loss (`−2`) move their courts through the living-world ledger | Let a disgrace (`−5`) or a dull win (`−1`) cool the courts that came to watch you | Roman *munera* & foreign diplomacy |
| **The Envoys Answer** | Answer the envoy's letter after a graded card — take the gift, promise better, accept condolences, appease a disgrace | Press for more than courtesy allows and let the court leave colder; leave the letter unanswered and lose `3` standing | Roman *munera* & foreign diplomacy |
| **Arena Armory — Worn & Seen** | Fit spectacle and humiliation gear to a beast, slave, consort or heir and see it on the 3D gladiator; comical gear warms the crowd, humiliation rigs add bloodlust and the humiliation ledger, and every fielded unit's gear feeds the grade | Cut killing power for a bigger show; leave the gear unfitted and the crowd has nothing to laugh at | Roman *munera* |
| **The Sand Remembers — Wounds & the Medicus** | Let a winning arena card leave a persistent wound on a surviving gladiator — bandaged arm, cracked ribs, gored shoulder, splinted leg, eye patch — visible on the 3D rig and biting their next attack and HP; treat them at the Armory for `30 DA` per wound | Leave wounds to heal over `2–5` cycles; a wounded fighter may give away a bout or die on the sand | Roman *munera* & gladiator medicine |
| **The Roll of Honour — Careers & Bynames** | Win arena cards and watch your fighters earn a career (bouts, wins, streaks) and a byname — the Crowd's Own after five wins, the Unbroken after three straight, the Veteran, the Shamed in humiliation gear, the Laughing-Stock, the Scarred, the Blooded — shown on the arena rail and ranked in the Armory's Roll of Honour | Fight in comical or humiliating gear and wear the mob's laughter as your name; a fall resets the streak and a wound outranks the Blooded | Roman *munera* & the gladiator's legend |
| **Bynames With Teeth — Epithet Boons** | Turn a byname into a real edge: the Unbroken hits `+2` attack, the Veteran carries `+4` max HP, the Crowd's Own opens the show with `+6` fervor and `+3` spectacle, the Shamed adds `+4` spectacle and `+3` bloodlust, the Scarred, the Laughing-Stock and the Blooded each bring their own small boon — see the line on the Roll of Honour chip | Only the current byname applies — a wound can upstage the Blooded, humiliation gear overrides combat titles, and a fighter with no byname gets nothing | Roman *munera* & the weight of a name |
| **The Rivals' Dossier — Champions of the Sand** | Face the named enemy champions again and again: the Murmillo Arena Champion, the Retiarius Trident-Master, the Caspian Arena Lion earn their own records and bynames — the Unfallen, the Blooded, the House-Breaker, the Scourge of the House, the Fallen — and their byname boon (`+3`/`+2`/`+4` max HP/`+1` attack) follows them onto the sand; the Armory's Rivals' Dossier ranks them | Lose five times to the Murmillo and it becomes the Scourge of the House with `+3` attack; beat a rival and it is marked the Fallen until it wins again | Roman *munera* & the enemy's legend |
| **The Champions' True Names — One Identity per Rival** | The Rivals' Dossier records a champion, not a spelling: display aliases resolve to one canonical rival (`Murmillo Champion` → Murmillo Arena Champion, `The Retiarius` → Retiarius Trident-Master, `Wild Caspian Lion` → Caspian Arena Lion), only champions are reported in `arenaFoes`, duplicate namesakes on a card count once (any survivor saves the rival), and alias-merged saves keep the `64` strongest rivals by wins → bouts → best streak → last bout cycle | A branded Champion's Court or Ludus Magni rival still earns its own record under its final name, while starved wolves, cockerels, captives and cadets never reach the dossier; a corrupt crowd event is skipped instead of crashing the show | Roman *munera* & the herald's true roll |
| **The Training Yard — XP for Coin** | Drill the active beast, consort, heirs and living slaves in the Armory: `30 DA` (+10 per level) buys `+40` combat XP, level-ups grant `+3` attack and `+3` max HP, and each fighter can train once per cycle | Spend coin on a fighter who is near a level, and remember the same fighter cannot be drilled again until the cycle turns | Roman *ludus* training & progression |
| **The Wall of Names — The Fallen of the Ludus** | When a gladiator falls on the sand, its name, byname, career record and fall cycle are carved into the Armory's wall — and every carved name lends the house `+1` opening fervor (cap `5`) | A name can only be carved by a real loss; dead fighters never return, but the wall keeps paying them forward | Roman *munera* & the memorial wall |
| **The Ludus Roll-Call — One Roster, One Line** | Read every living fighter in one Armory line — name, byname and boon, fitted gear, wounds, `Lv N · XP/next XP`, `W/B`, trained-this-cycle — then strip a rig with `Strip`, while the dead leave the ledgers: gear, wounds and training released, Roll of Honour marked `fallen` with the wall's snapshot byname and no live boon | A fallen fighter stops haunting the ledgers; a humiliation rig can finally come off without buying a replacement; ridicule victims never reach the wall | Roman *ludus* roll-call & the arena's living roster |
| **The Clean Sand — Only the Ludus Is Named** | Ridicule victims fielded as `ally_bout_<id>` are stage props, not house fighters: only roster-backed keys (owned pet, consort, heir, slave) enter `outcome.arenaFighters`, so victims never earn careers, wounds, Wall names or opening fervor. Rival byname boons apply once at show start to the final named unit, after branding | A branded Champion's Court challenger keeps only its own name's boon and the stock Murmillo's dossier keeps its own bouts; a fallen slave or beast still earns its scar and wall name | Roman *ludus* attribution & clean sand |
| **Ludus Magni — The Patron Season** | Proclaim the season on the **Polity → Arena** board and answer named citizens' and nations' patron cards under the vows of the sand; climb the laurel table to the Grand Munus | Let the patron cards lapse and the offered Grand Munus forfeit, paying the favor and fervor of silence — the rivals and their courts remember | Roman *ludus* & *munus* |

**Spectacle lethality:** A single-fighter spectacle card — a ridicule card (*Ludi Asyli*, *Ludi Captivorum*, *Ludi Unterkind*, *Supplicium Gallinaceum*) or an owned beast, heir (*Ludi Pueriles*), spouse, or slave champion — fields one fighter with no retinue or swarm support. A loss kills the fighter: roster removal, a body queued for the **Libitinarius**, and, for an owned beast, heir, spouse, or slave, **`−2` Dominance**, **`−8` Ethical Score**, and **`+4` Tyranny**.

The Amphitheatrum has **one** 3D battle style: a real-time, auto-resolved spectacle in which you watch your own house/retinue or whoever was sent and **never command AP or turns** (full rules, `50 ms` step, hazards, fighter rail, sound and the Live Book in [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §II.0 and §IV). The show itself is judged: a *praeco*'s **Barker's Box**, a live crowd meter with its own verdict word, and a **spectacle grade** that multiplies the card's purse are documented in §II.1; the mob's one live demand per card, the derived title ladder and the bout ledger are §II of the same guide; the sovereign's own one-wager purse on the sand and the during-show Live Book ("who takes the next fall?") are §IV of the same guide. Turn-based AP combat remains only for non-arena missions. The court challenge whose docket can name your own heir or consort is documented in [`docs/living-world-dispatches.md`](living-world-dispatches.md). Between bouts, the **Ludus Magni — The Patron Season** runs named rivals, named patrons, stipulations and a Grand Munus finale on the **Polity → Arena** board — and writes its favor and finale swings into the same living-world ledgers ([`docs/living-world-dispatches.md`](living-world-dispatches.md)); the season rules are in [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §IV.

![Damnatio ad Bestias — Sentence Executed Upon the Arena Sand](../src/assets/images/lore_damnatio_ad_bestias.jpg)

### 7. Servitude & the *Manciparius* Ledger

| Feature | Clemency Application | Iron Application | Precedent |
| :--- | :--- | :--- | :--- |
| **Slave Raids, Labor & Auction** | Emancipate captives into *Libertus* citizens (`emancipateSlaves`) | Run the *Manciparius* labor, ration, and auction economy | Vol. IV (§4.2) & Vol. VII (§7.4) |
| **Manumission (*Libertus*)** | Grant full citizenship (§4.1) or wed under *Matrimonium* (§4.4) | Keep labor pens stocked for five-year plans and *Supplicium* arena spectacles | Roman manumission |
| **Debt Peonage** | Keep personal and state ledgers above crisis thresholds | Sell debtors and family members to clear crisis arrears | Roman *nexum* |

![Imperial Frontier Slave Raid — Supplying the Pens of Manciparius-V](../src/assets/images/lore_slave_raid.jpg)

### 8. Eugenics, Phrenology & Genetic Engineering

| Feature | Clemency Application | Iron Application | Precedent |
| :--- | :--- | :--- | :--- |
| **Eugenics Trait Standard** | Abolish the trait standard via `abolishEugenics` (`+12` Ethics) | Enforce trait selection; terminate, enslave, or brand unfit heirs `UNTERKIND` | Vol. I (§§1.2–1.3) |
| **Phrenology & Gene-Vats** | Leave skulls unmeasured | Grade captive crania; refine foreign stock in the laboratory | *Bureau of Heredity* |
| **Organic Power Plants** | Rely on Aether Coils and Singularity Spires | Render unfit stock into thermal light for the grid | *Vivarium Imperii* |

### 9. Menagerie, *Venatio* & *Legio Superorganico*

| Feature | Clemency Application | Iron Application | Precedent |
| :--- | :--- | :--- | :--- |
| **25-Beast Menagerie** | Tame, train, and fight beasts cleanly | Breed, mutate, clone, and splice war-stock | Classic, Animal, Lycan & Myth bloodlines |
| **The Keeper's Ledger — the Menagerie Simplified** | Each of the 25 beast cards shows one primary action (`Adopt / Tame`, `Deploy in 3D Battle`, `Active 3D Combat Companion`) and, once tamed, one `Manage` disclosure (single-open, collapsed by default) opening three tidy groups — **Train & Gear**, **War-Stock**, **The House's Justice** — with every old action, cost and rule intact; the 3D Zoo and both portraits stay | Fewer buttons on screen means less chance of a stray experiment, splice or exile: open the beast's `Manage` drawer before reaching for a strain or a sale | Roman *familia* & the steward's ledger |
| **Sentient Hybrid Breeding** | Accessible once **Genetic Splicing** is researched (always inscribes a grave deed) | Splice beast × slave/heir/spouse into chimeric shock-stock | *Vivarium Imperii* |
| ***Legio Superorganico*** | Hold beasts for defense | Starve the legion feral and unleash it on foreign capitals | Vol. XIV (*Anima Imperii*) |

### 10. Diplomacy, Tech & Dynasty

| Feature | Clemency Application | Iron Application | Precedent |
| :--- | :--- | :--- | :--- |
| **10-Nation Diplomacy** | Ally any nation for **`150 DA`**; build stability with Humanitarian Aid | Ally at **`150 DA`** or subjugate for **`+40 DA`** cycle tribute (`-25 DA` upkeep) | **INTEL** |
| **Doctrine Spread** | Export **Reform** (`tyranny < 25`) | Export **Terror** (`tyranny ≥ 25`) + **OSS-SAB** infrastructure sabotage | **MEMETIC**, **MITROKHIN**, **OSS-SAB** |
| **Courtship, Heirs & Misbehavior** | Marry for affinity; mediate and forgive automatic heir disputes | Marry for leverage; punish harshly, disinherit, or enlist into *Professions of Blood* | **Vol. I** (*Leges Familiae*) |
| **Nation Dispatches (tribute, alliance, raid, foreign war)** | Pay the tribute, swear the pact, settle the raid, mediate the war, keep the lanes open | Refuse the tribute, decline or counter the offer until its court hardens, retaliate in kind, back the aggressor, sell arms to both courts | **INTEL**, **MITROKHIN** |
| **Alliance Offer (dispatch)** | Swear the pact for **`200 DA`** — the court turns `allied`, standing `+15`, Opposition `-3` | Decline (`-8` standing, their court `-2` stability) or counter for **`120 DA`** and hand them a tribute demand next cycle | **INTEL** |
| **Court Petitions, Scandals & Feuds (bond ledger)** | Grant the stipend, show mercy, suppress a story, order peace between feuding houses | Exploit the petitioner, expose the scandal in the forum, blackmail its subject, expose the feud to the court, back the side that owes you | **MITROKHIN** |
| **Court Scandal (dispatch)** | Expose the story — Opposition `+4`, Ethical Score `+2`, the target `-12` loyalty | Blackmail the subject (`+80 DA`, `+4` Shadow, `+3` Suspicion); suppressing it trades ethics for the target's `+10` loyalty | **MITROKHIN** |
| **Dynastic Court Presence** | A house seen at court: petitions heard, feuds settled, the heir spared the sand | A house feared at court: feuds sold for leverage, the consort or heir named in a challenge | **Vol. I** (*Leges Familiae*) |

![Imperial Courtship — Alliances & Loyalty Inside the Domus](../src/assets/images/lore_courtship.jpg)

The living world answers back: nations and named citizens file their own business into the **Dispatches** drawer, every answer has its price and its consequence, and the relation and bond ledgers remember. The eight dispatch kinds (four from the nations, four from the court), their answer menus, the caps and the lapse rule are documented in [`docs/living-world-dispatches.md`](living-world-dispatches.md).

### 11. Apotheosis, Markus Vellus & the Pragmatic Tithe

- **Apotheosis of *Divus Atlantis*:** A three-gate ascent (*Spread the Faith* supports but does not gate) that requires the **Imperator** office: **Religion** at `≥ 85%` Dominance / `500 DA` → ***Imperator Deus*** at `≥ 50` Faith / `1,000 DA` + `120` Aether → ***Divus*** at `≥ 80` Faith, every nation allied or subjugated, `3,000 DA` + `200` Aether, yielding the terminal `apotheosis_divus` victory (see [`docs/eugenics-doctrine.md`](eugenics-doctrine.md)). Any sovereign who meets the gates may proclaim *Divus* — or refuse the final step as a matter of principle.
- **Markus Vellus’s Attention (`markusTutorEngine.ts`):** Markus tracks competence (`Unnoticed → Noticed → Tutored → Patron → Instrument`), never `ethicalScore`. At **Tutored** (`score ≥ 52`), he terminates your sworn companion mid-word and seats himself as sole adviser (see [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md) §IX).
- **The Pragmatic Tithe (`titheEngine.ts`):** Under **§A.2**, donation and bribery are one unified ledger operation yielding **`0.4` ethical score per `DA`** (`35 DA` civic donation → `+14`; `100 DA` spouse/supervisor bribe → `+40`; `200 DA` vice-regulator bribe → `+80`).
- **Deeds & Brands (`deedsEngine.ts`):** Actions that explicitly call `recordDeed` write an epithet (*"Merciful," "Reformer"* vs. *"Executioner," "Child Killer," "Eugenicist," "Torturer"*). Only negative deed weights increase Notoriety (`0–100`); benevolent deeds do not reduce it. Deed weight feeds derived Global Opposition: zero with no rival factions, otherwise average rival-faction influence plus `round(notoriety / 4)`, clamped to `0–100`, which persistent `oppositionPower` then eases 25% toward before State Control suppression.

![Shadow Chancellor Markus Vellus — Keeper of the Competence Ledger](../src/assets/images/portrait_markus_vellus_1796062837862.jpg)

---

## III. The Benevolence Engine & *Codex Morum* (§§M.1–M.11)

![Purgatio & the Charter of Clemency — Broken Chains on the Basilica Steps](../src/assets/images/lore_benevolence_emancipation.jpg)

> *Markus Vellus:* "I hold no sentimental affection for mercy, nor any prejudice against it. Understand what *Codex Morum* actually is: §M.7 (*Lex Subordinationis Morum*) explicitly places voluntary ethics beneath the supreme law of the Imperator. Yet a sovereign who frees slaves, opens the Councils, and puts his own officers on trial buys something rarer than gold — voluntary obedience. Just remember that some virtues carry a recurring invoice on the maintenance ledger."

### 1. Doctrinal Foundation — Permissible Clemency
- **§8.5 (*Lex Tolerantiae Limitata*):** Ethical dissent and reform are tolerated **within** constitutional unity.
- **§8.6 (*Lex Debiti Ethici* — *Purgatio*):** The playable ritual costs **`60 DA`**, grants **`+22` Ethical Score**, and removes **`5` Ethical Debt**. Monetary debt is a separate ledger and does not gate this ritual.
- **§§M.1–M.11 (*Codex Morum*):** Governs civic courtesy (§M.1), proportional fairness (§M.2), protective obfuscation (§M.3), humility in power (§M.4), stewardship (§M.5), citizen-led mediation (§M.9), ironic dissent (§M.10), and dual ethics (§M.11). §M.7 (subordination to supreme law) is defined in §I above; §§M.6 and M.8 are cited by the *Codex Morum* as clauses but carry no enumerated rule in this corpus.

### 2. All Nine Benevolent Actions (`src/game/benevolenceEngine.ts`)

Unlike iron rule — which pays up front in blood and bills later in Atrocity Debt — clemency raises Ethical Score and Symbiosis immediately. Clemency has no single cost model; only emancipation, democratization, and humanitarian aid add recurring upkeep via `maintenance.ts`:

| Action | Function | Prerequisites & Upfront Cost | Immediate Effects | Ongoing Upkeep / Other Consequences |
| :--- | :--- | :--- | :--- | :--- |
| **Abolish Eugenics** | `abolishEugenics` | `eugenicsPolicy.active === true` | Deactivates trait standard; marks **all heirs `fit`**; **`+12` Ethical Score** | Surrenders phrenology selection bonuses |
| **Emancipate Slaves** | `emancipateSlaves` | `slaves.length > 0` | Frees all `N` slaves; **`+4×N` Ethical Score**; **`+2×N` Symbiosis**; **`+2%` Dominance**; `mercy` deed | **`10 × N` DA/cycle** welfare integration upkeep |
| **Democratize Society** | `democratizeSociety` | `stateControl ≥ 25`, **`150 DA`** | **`-25` State Control**; **`+10` Ethical Score**; **`-8` Tyranny**; **`+8` Symbiosis**; `reform` deed | **`25 DA/cycle`** Open Councils upkeep |
| **Humanitarian Aid** | `humanitarianAid` | **`100 DA`**, valid nation | **`+8` Ethical Score**; **`+6` Symbiosis**; target **`+10` Stability**, **`+8` Doctrine Spread**; `charity` deed | **`10 DA/cycle`** foreign relief upkeep |
| **Heal Psyche** | `healPsyche` | Target `agent` or `heir` | **`+25` Psyche** (capped 100); clears `disorder` (reverses *Zersetzung*) | Preserves loyal councilors and household heirs |
| **Rehabilitate Inmate** | `rehabilitateInmate` | Inmate in Asylum; once per inmate per cycle (`lastCareCycle`) | **`+30` Psyche**; **`-15` Criminal Record**; **`+2` Ethical Score** (Wave 24; was `+6`); `psychState` → **`steady`**; `lastCareCycle = campaign.cycle`; `mercy` deed. A same-cycle repeat is refused with `Already received care this cycle.` and returns the campaign unchanged | Restores institutionalized citizens; the next cycle reopens care |
| **Iudicium Militum** | `tryOwnOfficers` | None | **`+14` Ethical Score**; **`-6` Tyranny**; **`+10` Symbiosis**; `reform` deed | **Expensive virtue:** **`-12%` Dominance**, **`+14%` Opposition** |
| **Amnestia (Pardon)** | `pardonPrisoners` | `prisoners.length > 0` | Empties all prisons; **`+8` Ethical Score**; `mercy` deed | **`-6%` Dominance**, **`+8%` Opposition** as elites mutter |
| **Propose Alliance** | `proposeAlliance` | **`150 DA`**, non-allied/non-subjugated nation | Nation becomes **`allied`**; **`+2%` Dominance**; target **`-20` Regulatory Grip** | Priced strictly on leverage (§0.5 / §7.4), never sentiment |

**Funding clemency:** upfront costs are paid from the sovereign's personal purse (`dinarii`); recurring upkeep is charged to `imperialTreasury` each cycle. A funded cycle resets that obligation's `missedCycles`; the first missed cycle adds no Opposition, but from the second onward each unfunded obligation adds `5 + missedCycles` Opposition per cycle, and the obligation stays in the ledger until funded.

![Libertus — The Freed Citizen Stepping into the Forum](../src/assets/images/lore_libertus.jpg)

### 3. Strategic Counsel on Clemency & Leverage
- **Budget Before Emancipating:** Freeing 12 slaves in one stroke floods your ledger with `+48` Ethical Score — and locks in `120 DA/cycle` of integration welfare. Secure AMS trade corridors (§A.7) first so clemency does not bankrupt the imperial treasury.
- **Time *Iudicium Militum* Carefully:** Putting your own officers on trial costs `-12%` Dominance and adds `+14%` Opposition. Never convene it while Threat Level is **Strained** or **Critical**.
- **Pair Clemency with Reform Infiltration:** Keeping `tyranny < 25` sets `doctrineStance` to **Atlantean Reform** (`doctrineStance.ts`), raising target stability (`+4` / `+5`) while converting foreign publics to your alliance at `100` Doctrine Spread.

### 4. Debitum Cruentum — The Shadow Ledger of Vice (`atrocityDebt.ts`)
Clemency pays a recurring upkeep every cycle; cruelty pays later, all at once. Four wired acts deposit a **deferred Atrocity Debt** in addition to their immediate effects (Ethical Score, Tyranny, and/or Shadow): coercive-flagged techniques in `interrogatePrisoner`, `beastInterrogation`, the **eugenics culling of an unfit heir** (termination or eternal enslavement), and `killSlave`. Severity clamps to `0–100`: coercive interrogation uses the prisoner's `infoValue`; beast interrogation uses `infoValue + 15` when the beast is bred or mutated; heir termination deposits `60` and eternal enslavement `70`; and slave killing `35`. Each debt comes due after `1 + floor(severity / 40)` cycles (one to three): coercive and beast interrogation settle as **Opposition** (`round(severity / 4)`) plus **Imperial Suspicion** (`round(severity / 10)`), eugenics culls as **Opposition** (`round(severity / 4)`), and slave killings as **Opposition** (`round(severity / 5)`). The Chancery keeps no receipt: the wronged remember on their own schedule, and the **Advance Cycle** telegraph warns when a debt is about to land. This is the iron-path mirror of maintenance — vice is not free, merely financed. This queued **Atrocity Debt** (`campaign.atrocityDebts`) is a separate field from the capital-E **Ethical Debt** (`alignment.ethicalDebt`) consumed by *Purgatio*.

---

## IV. Vol. XIX *Cadra Operativa* — Historical Shadows Codified Into Law

Codified as **Vol. XIX Imperial Dictates** (`src/game/imperialDictates.ts`), each applied directly by the Imperator as a law. Separately, the nine-role **Operative Cadre** (`src/game/operativeEngine.ts`) is recruited for DA, and each recruited operative performs its role once per cycle:

- **§8.14 *Speculum Poenale* ("The Interrogation of the Mind"):** *"The Examiner breaks no body that breaks itself. The speculum of the mind is turned first; only where the soul resists does the flesh follow."* (**KUBARK** §VIII–§IX, **EDUCING**).
- **§19.4 *Ius Silentii* ("The Right to Silence"):** *"What is whispered in the dungeon is the property of the Imperium; the prisoner's silence is its only debt."* (**GUDJONSSON** — unreliable coerced confessions: respected by clemency, exploited by iron).
- **§9.11 *Decompositio Mentis* ("The Quiet Kill"):** *"No wound is visible. The target is not killed; the target is made to wish for death."* (**STASI Zersetzung**).
- **§19.2 *Sabotagium Simplex* ("Simple Sabotage"):** *"The gears of a hostile state may be stopped by a thousand small refusals: refer all to committee, haggle over wording, and never quite finish."* (**OSS *Simple Sabotage Field Manual***).
- **§19.3 *Mentis Infectio* ("Memetic Warfare"):** *"An idea that carries itself needs no crier; it needs only a mind to host it."* (**MEMETIC**, **PSYOPS**).
- **§16.2 *Lex Vigilantiae Militaris* ("The Praetorian Watch"):** *"The Imperium polices not only the border, but the doubt within it."* (**FM 3-19.4**).
- **§16.3 *Codex Civitatis* ("The Open Hand"):** *"Against the quiet kill, the open hand; against the forged decree, the verified truth; against the informer, the neighbor."* (**COURAGE**).

---

## V. The Chancery’s Restricted Foreign Intelligence Archive

Every historical intelligence, psychological-warfare, and civic-resilience manual studied by the Chancery of Markus Vellus in formulating *Lex Atlantis*:

| # | Archival Manuscript | Reference | Imperial System Informed |
| :---: | :--- | :--- | :--- |
| 1 | `psychological warfare stasi cia fbi kgb .pdf` | Survey of Stasi / KGB / CIA psychological warfare | *Zersetzung*, psychiatry-as-weapon |
| 2 | `Covert Persuasion … .pdf` | Hogan, *Covert Persuasion: Psychological Tactics and Tricks to Win the Game* | Persuasion, rumor, framing |
| 3 | `Digital_Defiance_Memetic_Warfare … .pdf` | *Digital Defiance: Memetic Warfare and Civic Resistance* | Memetic warfare, deepfakes |
| 4 | `Guide_to_psychological_warfare_records … .pdf` | NARA finding aid to US psy-war records | Propaganda taxonomy (white/gray/black) |
| 5 | `PsyOpsVolIII.pdf` | US psychological-operations doctrine, Vol. III | Propaganda, influence ops |
| 6 | `fm3_19x4.pdf` | US Army **FM 3-19.4**, *Military Police* doctrine | Internal security, State Control |
| 7 | `COURAGE_Handbook_full-pdf.pdf` | EU **COURAGE** counter-propaganda / civic-resilience handbook | Clemency counter-measures |
| 8 | `the mitrokhin archive ii the kgb in the world` | Andrew & Mitrokhin, *The Mitrokhin Archive II: The KGB in the World* | Active measures, sleeper illegals |
| 9 | `The Sword and the Shield … .pdf` | Andrew & Mitrokhin, *The Sword and the Shield* | Espionage, forgeries, kompromat |
| 10 | `CIA Kubark 61-112.pdf` | CIA, *KUBARK Counterintelligence Interrogation* (1963), Part 2 | Coercive interrogation techniques |
| 11 | `342514813-CIA-KUBARK-…pdf` (+ `.txt`) | CIA *KUBARK Counterintelligence Interrogation* (full text) | Interrogation (DDD, pain, dread, narcosis) |
| 12 | `SimpleSabotage.pdf` | OSS *Simple Sabotage Field Manual* (1944) | Sabotage techniques |
| 13 | `KR-CommentCode-…pdf` | Belgian **KR CommentCode** classification regime (2025) | Classification & archival taxonomy |
| 14 | `Simple Sabotage Field Manual _ Project Gutenberg` | OSS *Simple Sabotage Field Manual* (text) | Sabotage directives |
| 15 | `Gudjonsson-The-Psychology-of-Interrogations-and-Confessions.pdf` | Guðjónsson, *The Psychology of Interrogations and Confessions* | Suggestibility, false confessions |
| 16 | `educing.pdf` | *Educing Information* (Intelligence Science Board, 2006) | Rapport-based elicitation |
| 17 | `Intelligence_in_an_Insecure_World_by_Pet.pdf` | Gill & Phythian, *Intelligence in an Insecure World* | Intelligence cycle, agencies, oversight |
| 18 | `introduction-to-intelligence-by-jonathan-m.-acuff…pdf` | Acuff et al., *Introduction to Intelligence* | Intelligence theory, analysis |

---

## VI. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Moral compass, ethics & deeds reputation | `src/game/morality.ts`, `src/game/moralCompass.ts`, `src/game/deedsEngine.ts` |
| Clemency & reform operations | `src/game/benevolenceEngine.ts`, `src/game/maintenance.ts` |
| Conduct-driven doctrine & Pragmatic Tithe | `src/game/doctrineStance.ts`, `src/game/titheEngine.ts` |
| Vol. XIX Dictates, Operatives & Interrogation | `src/game/imperialDictates.ts`, `src/game/operativeEngine.ts`, `src/game/tortureEngine.ts` |
| Unit verification suites | `src/game/benevolenceEngine.test.ts`, `src/game/doctrineQuarantine.test.ts` |

- See also: [`docs/lore-doctrine-and-culture.md`](lore-doctrine-and-culture.md), [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md), [`docs/servitude-and-the-slaver.md`](servitude-and-the-slaver.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md), [`docs/finance-engine.md`](finance-engine.md)

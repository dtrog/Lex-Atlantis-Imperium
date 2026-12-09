# The Tournament Circuit & the *Ludi Cursus*

> **Codex Classification:** Volumen 9999 (*Regulae Gladiatorum Sodalitas*) · Volumen XIV (*Anima Imperii*) · Blood-Sport Spectacle & Circuit Economy  
> **Principium:** *"Atlantidem intrando, pugnare debes."* — §9999.9999 *Lex Ultima Initii* *(Entering Atlantis, you must fight — and the crowd will wager on the outcome.)*  
> **Archival Seal:** *Compiled by the Chancery of Markus Vellus, Magister Umbrae (§2.10), Patron of the Imperial Box*

![The Ludi Cursus — Five Cyber-Lit Lanes of the Imperial Circus Maximus](../src/assets/images/lore_ludi_cursus_racing.jpg)

> *Markus Vellus:* "Bread keeps the plebs quiet; blood and shifting odds keep them devoted. The Amphitheatrum runs two distinct engines of spectacle: the four-fighter **Fighting Circuit** and the five-lane **Ludi Cursus**. Master the interplay of phenotype mutations, live odds, tactical dosing, and track hazards — and remember that a bored crowd slashes the purse faster than any tax collector."

---

## I. The Fighting Circuit (`arenaTournamentEngine.ts`, `arenaCircuitEngine.ts`)

The Amphitheatrum stages deterministic **4-fighter elimination brackets** across beast, hybrid, child, spouse, slave, monstrosity, and lethal cards. Each card publishes an entry fee, base purse, spectacle rating, and live Imperator demand:

- **Bracket Flow:** Select a card and entrant, arm them with arena weapons or humiliation gear, pay the entry fee, and resolve round-by-round in 3D (`ArenaTournament3D.tsx`) or fast-resolve to the purse ledger.
- **Spectacle, Cruelty & Mood Alignment:** Weapons, genetic mutations, humiliation gear, and lethal finishes feed the **Spectacle Score**. The Imperator’s live temperament (`sadistic`, `pragmatic`, `benevolent`) governs which outcomes earn bonus favor and purse multipliers.
- **Live Bracket Wagering:** Place a primary wager on your own entrant before the horn, plus in-bracket **win** and **spectacle** side bets on any fighter. Odds derive dynamically from bracket power ratings and settle automatically on card close.
- **Crowd Boredom & Win Streaks:** Safe, low-spectacle cards inflate **Crowd Boredom** and cut future purses; sustained win streaks multiply payouts, while high-spectacle cards immediately reset the mob’s patience.

![Gladiator Duel Spectacle on the Sand of Amphitheatrum Atlantidis](../src/assets/images/gladiator_duel_spectacle.jpg)

---

## II. The *Ludi Cursus* — Five-Lane Beast & Household Race (`raceEngine.ts`)

Five racers, five cyan-etched lanes, one finish line (`RaceTrack3D.tsx`). Any tamed beast, spliced hybrid, heir, spouse, or slave may be entered onto the sand.

### 1. Entrant Phenotypes, Breeding & Stats
Every racer carries six live attributes — **Speed**, **Stamina**, **Comedy**, **Humiliation**, **Hunger**, and **Fatness** — shaped by lineage, rations, barding, fear, and genetics:

| Stock / Entrant Type | Mechanical & 3D Visual Behavior |
| :--- | :--- |
| **Radioactive Stock** | Luminescent glow; burst speed bonus, faster stamina burn |
| **Genetic Stock** | Scaled-up 3D rig; superior raw power and stride |
| **Cross-Bred / Sentient Hybrids** | Manifest horns and lion mane; high spectacle value |
| **Inbred Stock** | Smaller rig, unlucky rolls, elevated **Comedy** score |
| **Blighted Stock** | Desaturated coat and speed penalty |
| **Monstrous Generation** | Enlarged silhouette and crimson eyes; massive crowd fervor |
| **Heirs** | Driven by Agility, tutoring, and fear (a crying heir sprints early, then fades) |
| **Spouses** | Driven by Agility and grievance (fearful consorts sprint faster with lower stamina) |
| **Slaves** | Driven by Agility, health, and rations (starving slaves sprint then collapse; overfed slaves crawl to thunderous crowd laughter) |
| **Armored Beasts** | Barding trades raw speed for extended late-lap stamina |

### 2. Wagering & Live Shifting Odds
- **Opening Wager:** Back your own entrant before the gates drop for placement + purse payout.
- **Five Live Side-Bet Markets:** Place mid-race bets on **Win**, **Place**, **Spectacle**, **Last Place** (most humiliated), and **First Blood** (first entrant dragged from the track).
- **Dynamic Odds:** Odds recalculate in real time from field speed, humiliation, comedy, and active hazards — allowing a calculating sovereign to manipulate the track *after* locking favorable odds.

### 3. Doping, Alcohol & Overdose Risk
- **Tavern Alcohol:** Boosts **Speed**, **Comedy**, and **Humiliation** while draining **Stamina** and raising `alcoholism`.
- **Soma / Nectar / Dust:** Drawn from your vice inventory (`viceEngine.ts`); grants sharp speed or comedy spikes at the cost of heavy stamina drain and growing `addiction`.
- **Stacking & Withdrawal:** Repeated doses compound **Overdose Risk** — a hot dose causes the entrant to collapse frothing on the sand. Entrants arriving in withdrawal fade drastically in the final stretch unless re-dosed or treated (`tavernEngine.ts` / `viceEngine.ts`).

### 4. Rival Sabotage (Mid-Race)
Target any rival lane (self-sabotage is blocked by the engine):
- **Chemicals:** Steep Speed and Stamina loss; high suspicion.
- **Alcohol:** Milder speed loss; massive Comedy and Humiliation spike.
- **Comfort District Distraction:** Public shame and lane stall (available only while the district is open or dealers `> 0`).

### 5. Track Hazards (3D Actors Loose on the Sand)

![The Ludi Cursus Track Hazards — Chimeric War-Beasts, Cyber-Hounds and Circling Ravens Under an Eclipsed Sky](../src/assets/images/lore_ludi_cursus_hazards.jpg)

Six distinct hazards can be unleashed mid-race, each rendered as a bespoke 3D actor with live commentary, fear-speed bursts, ethical/suspicion cost, and Imperator score gain:

| Hazard | 3D Actor | Track Behavior |
| :--- | :--- | :--- |
| **Starving Hellhound** | Gaunt war-hound | Harries and chews the slowest racer |
| **Mauling Beast** | Maned arena lion | Requires fewer bites to drag an entrant off the sand |
| **Breeding Beast** | Horned cross-breed | Catches the back-marker for massive Comedy & Humiliation |
| **Angry Spouse** | Furious consort | Storms the track and targets your consort directly |
| **Ravens** | Circling flock | Pecks the race leader (disruption over lethality) |
| **Cannibals** | Pack of raiders | Pursues the trailing entrant; the slowest does not finish |

### 6. Direct Sovereign Track Interventions
Intervene personally against any lane from the race overlay:
- **Aid / Nourish / Motivate:** Restores speed, stamina, and Ethical Score — pleases a **Benevolent** Imperator and bores a **Sadistic** one.
- **Beat / Humiliate:** Injects fear-speed, comedy, and shame at an ethical cost.
- **Enter Track:** The sovereign steps directly onto the sand for a dramatic speed surge.
- **Decapitate / Familicide:** Eliminates a racer or entire line with permanent deeds, suspicion, massive spectacle, and a one-line post-race eulogy.

![Venatio — Coin and Blood Upon the Marble](../src/assets/images/lore_venatio.jpg)

---

## III. Imperator Scoring, Persistent Records & Design Guardrails

- **Throne Reaction & Arena Favor:** Every race opens with the Imperator’s live mood locked in. At the finish, the final score blends placement, spectacle, cruelty, mercy, and hazards — permanently nudging the **Arena Favor** gauge in the Throne panel.
- **Persistent Circuit Ledger:** Tracks total races held/won, spectacle record, crowd fervor, humiliations, familicides, win streak, and crowd boredom across saves.
- **Satirical Guardrails:** All events are fictional satire using abstract 3D VFX rather than graphic gore; the comfort district is purely an economic/mood lever; races and tournaments launch strictly on player action and never execute on hidden timers.

---

## IV. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Racing engine, odds, dosing, sabotage & hazards | `src/game/raceEngine.ts` |
| 3D Race Track stage & overlay | `src/components/raceStage.ts`, `src/components/RaceTrack3D.tsx` |
| Fighting bracket & circuit engines | `src/game/arenaTournamentEngine.ts`, `src/game/arenaCircuitEngine.ts` |
| 3D Fighting Arena views | `src/components/ArenaTournament3D.tsx`, `src/components/BeastArenaBout3D.tsx`, `src/components/arenaStage.ts` |
| Phenotype mutations & 3D rigs | `src/game/beastLabEngine.ts`, `src/components/scene3d/rigFactory.ts` |
| Unit verification suites | `src/game/arenaTournamentEngine.test.ts`, `src/game/arenaCircuitEngine.test.ts` |

- See also: [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`docs/pets-and-beasts.md`](pets-and-beasts.md), [`docs/household-tavern-and-vice.md`](household-tavern-and-vice.md)

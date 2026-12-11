# The Amphitheatre Economy — 3D AP Gladiator Games, Professions of Blood, *Atlantis Mädchen* & *Ludi Cursus*

> **Codex Classification:** Volumen 9999 (*Volumen Ultima Initii*) · Volumen XIV (*Anima Imperii*) · Spectacle, Genetics & Chariot Racing
> **Principium:** *"Atlantidem intrando, pugnare debes."* — §9999.9999 *(Coin, genetics, and tactical blood on the 3D Arena sand.)*
> **Archival Seal:** *Audited by the Chancery of Markus Vellus, Magister Umbrae (§2.10), Patron of the Imperial Box*

![Venatio — Coin and Blood Upon the Marble](../src/assets/images/lore_venatio.jpg)

> *Markus Vellus:* "Auto-resolved brackets belong to idle clerks; in Neo-Roma, every clash of steel is commanded personally in **3D Turn-Based AP Combat (`CombatArena3D`)**. Step onto the elevated sand beside your AI Companion, tamed War Beast, and enlisted Spouse or Heir, spend every Action Point deliberately, and when the blood dries, open the non-combat **Ludi Cursus** lanes at `domus`."

---

## I. Precedent of the Sand — AP-Only 3D Combat & Non-Combat Racing

Under **Lex Atlantis**, all arena fighting is **3D Turn-Based AP Combat (`CombatArena3D`)** — non-AP auto-resolved tournament brackets and instant-roll bouts are retired:

- **The *Munera* (3D AP *Gladiator Games*):** Enter `gladiator_games` in **Polity → Arena** (`magistrate`+). Lead your core 4-unit squad (Hero · Companion · Beast · Ally) — reinforced by an armed active slave, contracted professionals, and up to two swarm envoys — across 30 3D tiles (`high_ground`, `ruins`, `oil_trench`, `aether_conduit`, `barricade`), earn purses, XP, *Promethium*, and **`gladiatorWins`** (which directly fulfills `first_arena` progression). The sovereign alone is directly controlled; companions and retinue spend their own Action Points each turn.
- **The *Venatio* (Beast Allies in 3D Combat):** Tamed war-stock and spliced hybrids deploy directly as AP-controlled squad allies inside `CombatArena3D` ([`docs/pets-and-beasts.md`](pets-and-beasts.md)).
- ***Supplicium* & *Damnatio ad Bestias*:** Doctrinal spectacle cards and condemnation lore (*Supplicium Gallinaceum*, *Ludi Asyli*, *Ludi Monstrorum*, *Ludi Unterkind*) feed the Amphitheatrum economy, *Crowd Fervor*, and *Libitinarius* remains ledgers under **§0.5**.
- **The *Ludi Cursus* (Non-Combat Chariot Racing):** Five-lane 3D racing (`RaceTrack3D.tsx` + `raceEngine.ts`) gated to **`domus` / `hegemon`** stages — pure track wagering, doping, sabotage, and hazards with zero combat.

![Amphitheatrum Atlantidis — Blood, Neon and the Roar of the Crowd](../src/assets/images/lore_culture_amphitheatre_1796066281896.jpg)

---

## II. *Gladiator Games* (`CombatArena3D`) & Imperator Demands

![Arena Gladiator Opponent — Murmillo and Retiarius Challengers](../src/assets/images/portrait_enemy_gladiator.jpg)

```mermaid
flowchart LR
  ARENA[Polity · Arena\nGladiator Games CTA] --> LAUNCH[CombatArena3D\n3D AP Combat Engine]
  LAUNCH --> SQUAD[Core 4-Unit Squad + retinue\nHero · Companion · Beast · Ally]
  SQUAD --> AP[Spend AP & Detonate Combos\nClick 3D Tiles · Keys 1-4 · Space]
  AP --> OUTCOME[Victory: Purse + XP + gladiatorWins\nSatisfies first_arena & Demands]
```

### 1. Squad Deployment & Rewards (`combatEngine.ts`)

- **Launch Gate:** Unlocked at Stage 3 (`magistrate`+) via **Polity → Arena → Enter Gladiator Games** (`missionType: 'gladiator_games'`).
- **Spectator Sands (Watch Without Fighting):** **Polity → Arena → "Watch the Sands — Retinue Fights Without You"** launches a spectator `gladiator_games` engagement — the sovereign stays in the stands while the beast, slave fighter, battle ally, and enlisted professionals resolve every turn themselves in `CombatArena3D`, exactly like watching a *Ludi Cursus* race. The throne earns no personal XP, loot, or materials; the fighters keep their XP, contracts settle, and victory still counts toward `gladiatorWins`. Until at least one fighter is ready (tamed beast, battle ally, enlisted consort/heir, or slave) the button stays `disabled` — an exception to the corpus's usual DOM-omission rule, because the card itself remains visible so the player can see what it offers.
- **Ridicule Bouts (Send Someone Else to the Sand):** Four lethal spectator cards throw an involuntary fighter onto the sand — resolved as a **cinematic spectacle** in `CombatArena3D` (`spectacle` mode: no tactical grid, no AP HUD, no ability dock — the fighters clash and fall on their own like a *Ludi Cursus* race replay):
  - ***Ludi Asyli* (purse 110 DA):** the first institutionalized asylum inmate faces two starved wolves and a retiarius.
  - ***Ludi Captivorum* (purse 200 DA):** the first war captive is handed a blade against a Barbarian Champion, a Rival Captive, and the Executioner.
  - ***Ludi Unterkind* (purse 60 DA):** if a daughter is enrolled in the **Atlantis Mädchen**, *your* Mädchen takes the sand for her **first kill** against the first branded UNTERKIND orphan — she earns combat XP and the purse, and the child dies. Without a Mädchen, the Unterkind is the one thrown to the sand against a Mädchen cadet and a retiarius trident-master.
  - ***Supplicium Gallinaceum* (purse 120 DA):** the first available condemned body (asylum inmate, then war captive, then Unterkind) is dressed in feathers and staked out among two starved cockerels and a battle-fed rooster. The oldest humiliation on the sand — and still lethal.
  - These cards are **lethal**: if the fighter falls, they are removed from the realm's roster and their body queues for the **Libitinarius** (`recordRemains`), costing **`−16` Ethical Score**, **`+6` Tyranny**, and **`+3` Shadow**; a survivor still stains the throne (**`−8`** Ethical, **`+4`** Tyranny; a Mädchen's kill: **`−6`/`+3`**) while the purse is paid. No sovereign XP, loot, or materials either way. Dominance moves with the crowd: **`+2`** on a Mädchen kill, **`+2`** on a survivor card, and **`+1`** on a ridicule death (the crowd's bloodlust is fed). A Mädchen who *loses* her *Ludi Unterkind* card is the exception to the general owned-fighter tuple: she costs **`−16` Ethical Score**, **`+6` Tyranny**, **`+3` Shadow**, and no Dominance.
- **Spectacle Fights (Send Your Own to the Sand):** **Polity → Arena → "Spectacle Fights — Send Your Own to the Sand"** launches a **lethal** cinematic spectacle where a fighter from your own household — a tamed beast, your spouse, an heir, or a slave — takes the sand in `CombatArena3D` `spectacle` mode (no tactical grid, no AP HUD), resolved turn-by-turn like the races:
  - ***The Beast Hunt · Venatio* (purse 140 DA):** your active tamed beast faces two wild beasts (a starved arena wolf and a wild Caspian lion).
  - ***The Child's Trial · Ludi Pueriles* (purse 90 DA):** your heir faces a wild Caspian lion.
  - ***The Consort's Duel* (purse 160 DA):** your spouse faces a Retiarius gladiator.
  - ***The Slave Games · Ludi Servorum* (purse 80 DA):** a slave faces a Murmillo champion.
  - These are **lethal**: a loss kills the fighter — they are removed from the realm's roster (a spouse's grievance dies with her) and their body queues for the **Libitinarius** (`recordRemains`), costing **`−2` Dominance**, **`−8` Ethical Score**, and **`+4` Tyranny**; a win pays the purse, `+2` Dominance, and `−4` Ethical Score while the fighter keeps their combat XP.
  - **The Amphitheatrum Bowl & the Sovereign's Hand:** the spectacle renders inside tiered grandstands with an instanced, bobbing crowd and the Imperator's box; the fallen body stays on the sand at the end. While the fight resolves, the sovereign may still intervene as at the track — **dose** the fighter with alcohol or a vice substance (Soma / Nectar / Dust, consuming supply and building addiction, with an overdose risk) or **sabotage** the opponent with chemicals, drink, or a comfort-district distraction (DA cost, `−Ethical Score`, `+Imperial Suspicion`).
- **True 3D Rigs & Portraits:** Every combatant renders both a 2D portrait (`getCharacterPortrait`) and a distinct 3D rig (`sovereign`, `markus`/`sentinel`/`justiciar`/`logician`, `murmillo`, `retiarius`, `arena_lion` / `household_hound` / `panther` / `dire_wolf` with `beastAppearance` mutations, `spouse`, `heir`).
- **Tactical Resolution:** Move across reachable 3D tiles, chain elemental primes (`oiled`, `frosted`, `charged`, `corrupted`), invoke **Companion Guidance**, and trigger **Swarm Overwatch** when a task force is deployed.
- **Standard *Gladiator Games* Rewards:** Victory pays a purse of `dinariiEarned + 85` with the circuit bonus applied, where `dinariiEarned = 230 + 35 × combosTriggered + commissionedBonus`; XP is `120 + 30 × combosTriggered`. A win also grants **`+5` Dominance**, **`+2` Brawling**, **`+1` `gladiatorWins`**, and a Skill Point on every even-numbered win. (Spectacle cards pay their fixed `BOUT_PURSES` instead — see §II.1.)

### 2. Imperator Demands, Temperament & Humiliation Lore (`imperatorTemperament.ts`)

- **Imperator Demands:** `imperatorWickedness` (`-100` benevolent … `+100` sadistic) drifts from world pressure, not private virtue. A sadistic throne issues arena demands; fulfilling them pays the listed DA purse and cools Imperial Suspicion.
- **Demand Brackets & Circuit Ranks:** Once the Arena opens at Stage 3, every demand names a bracket the cinematic arena can actually field — the **Beast Hunt**, the **Slave Games**, the **Captive Games**, or **any** card — plus a spectacle floor reachable by a cinematic victory. Win that card and the **Imperator's Purse** is paid, crowd fervour rises, and suspicion cools; ignore the demand until it expires and suspicion grows. Every arena victory also advances the circuit (`Ludi Infima → Ludi Media → Ludi Summa → Ludi Imperiales`): ranks arrive at **3 / 8 / 15** wins and grant **10% / 20% / 35%** purse bonuses (`arenaCircuitEngine.ts`); higher ranks unlock premium armory stock (see §III).
- **Humiliation & *Supplicium* Lore:** Items such as `rubber_chicken` (*Ceremonial Rubber Chicken*), `man_dress`, `pacifier_scepter`, `diaper_of_shame`, and `pram_of_the_fallen` remain part of the Amphitheatrum spectacle canon alongside *Supplicium Gallinaceum* (the condemned man dressed in feathers against a battle-fed rooster), *Ludi Asyli*, and *Ludi Unterkind* — inscribing spectacle records and feeding fallen remains to the *Libitinarius*.

![The Gladiator and the Chicken — The Easy Win Sold to the Tiers](../src/assets/images/lore_poultry_humiliation_gladiator.jpg)

![The Man and the Chicken — Supplicium Gallinaceum](../src/assets/images/lore_poultry_humiliation_rooster.jpg)

![The Pram and the Rooster — Total Humiliation on the Sand](../src/assets/images/lore_poultry_humiliation_pram.jpg)

![The Bloodline Ledger — Phenotype & Inbreeding Registry](../src/assets/images/lore_breeding_ledger.jpg)

---

## III. Fighter Preparation, War Beasts & Arena Spectacle

![Imperial Arena Lion — Cyber-Barded War-Stock of the Sand](../src/assets/images/portrait_beast_lion.jpg)

Beast acquisition, training, breeding, cross-breeding, splicing, cloning, exposure, costs, stat caps, and 3D AP squad deployment are owned by [`docs/pets-and-beasts.md`](pets-and-beasts.md). Training and splicing your active tamed beast directly strengthens your 3D squad in `CombatArena3D`.

### Arena Armory & Fighter Loadouts (`arenaGear.ts`)

Money buys an edge on the sand as well as a joke at its expense. **Polity → Arena → Arena Armory** sells permanent arena weapons and humiliation rigs; purchases are recorded in `arenaArmory` and fitted per fighter through `equipArenaWeapon` (loadout keys `${kind}:${id}`, e.g. `beast:beast_molossian_hound`).

| Gear | Cost | Effect |
| :--- | ---: | :--- |
| **Arena Gladius** | `80 DA` | `+8` attack, `+2` spectacle |
| **Weighted Caestus** | `90 DA` | `+7` attack, `+4` spectacle |
| **Retiarius Trident & Net** | `110 DA` | `+6` attack, `+6` spectacle |
| **Dacian Falx** | `130 DA` | `+12` attack, `+5` spectacle |
| **Venatio Goad** | `90 DA` | `+5` attack, `+8` spectacle |
| **Laurel of the Dominator** | `180 DA` | `+10` attack, `+10` spectacle · requires circuit tier 2 |
| **Ceremonial Rubber Chicken** | `40 DA` | `+18` spectacle, comical |
| **The Man-Dress** | `50 DA` | `+16` spectacle, comical |
| **Pacifier Scepter** | `60 DA` | `−2` attack, `+22` spectacle, comical, humiliation |
| **Diaper of Imperial Shame** | `70 DA` | `−3` attack, `+26` spectacle, comical, humiliation |
| **Gilded Pram of the Fallen** | `140 DA` | `−4` attack, `+30` spectacle, comical, humiliation · requires circuit tier 1 |
| **Obedience Collar** | `100 DA` | `+3` attack, `+12` spectacle, humiliation |
| **Crown of Thorns** | `120 DA` | `+2` attack, `+14` spectacle, humiliation |
| **Gilded Manacles** | `110 DA` | `+1` attack, `+16` spectacle, humiliation |

- **Combat & spectacle:** a fighter's fitted `attackBonus` (positive or negative) is applied to their unit in `CombatArena3D` — including own-roster spectacle cards, the active beast, an armed slave, a battle ally, and contracted professionals — while `spectacleBonus` is a market/comedy value, not bonus damage. The humiliation rigs (pacifier, diaper, pram) trade killing power for the crowd's contempt; the collar, crown, and manacles add a little steel along with the shame. A beast fitting applies whether the same animal enters as `beast:<id>` or `hybrid:<id>`.
- **Ludi Cursus:** `attackBonus` becomes raw pace and `spectacleBonus` becomes comedy, while any `humiliation` gear adds `20` humiliation (and comical tags feed the **Comedy** market). The negative-attack humiliation rigs (pacifier, diaper, pram) slow a racer; the positive-attack rigs (collar `+3`, crown `+2`, manacles `+1`) speed it up while adding humiliation.

![The Imperial Menagerie — War-Stock Behind Iron](../src/assets/images/lore_menagerie.jpg)

---

## IV. Gambling & Economics — *Ludi Cursus* & Safe Wagers

- **Non-Combat Track Betting:** All active wagering in the Amphitheatrum centers on the five-lane ***Ludi Cursus*** (`raceEngine.ts`, §VII below), with opening bets and five live track markets (`Win`, `Place`, `Spectacle`, `Last Place`, `First Blood`).
- **No Betting-Created Debt:** Wagers require available cash and cannot themselves create debt. Explicit borrowing is separate ([`docs/finance-engine.md`](finance-engine.md)); repayment ends a debt crisis but never erases an existing `Gambling Addict` deed.

![The Manciparius — Supplying the Arena & Pens](../src/assets/images/lore_manciparius.jpg)

---

## V. The Mercenary & the Gladiator — *Professions of Blood* (`warProfessionEngine.ts`)

> *Markus Vellus:* "Every empire needs killers — and the honest ones are never conscripted. They come for the pay. The **Gladiator** sells death-or-glory to the roaring tiers; the **Mercenary** sells it to a war they do not own. Atlantis does not discriminate — not between gender, nor age, nor species, nor sanctity. It asks only one question: *do you want the coin?*"

### 1. Two Trades, One Unbroken Continuum

| Era | The Mercenary (*Mercennarius*) | The Gladiator (*Gladiator / Gladiatrix*) |
| :--- | :--- | :--- |
| **Classical Rome** | Hired *mercennarius* and *foederatus*, marching for silver without swearing civic piety | The *gladiator* and *gladiatrix* of the *ludus*, fighting for purse, laurel, and the *rudis* |
| **Modern Century** | Private military contractor of proxy wars and deniable extraction | Broadcast blood-sport prizefighter and underground circuit champion |
| **Cyberpunk (Neo-Roma)** | Frontier contract killer and autonomous wetwork specialist | Holo-arena star of *Gladiatorum Sodalitas* inside `CombatArena3D` |

![The Gladiators of the Amphitheatrum — Gladiatrix, Murmillo, Youth Initiate & Cyber-Hound](../src/assets/images/lore_gladiators_professions.jpg)

### 2. Assuming the Trade — Enlistment & AP Arena Resolution

From **Polity → Arena / Professions of Blood** (`takeUpWarProfession` in `src/game/warProfessionEngine.ts`, unlocked at Stage 3 (`magistrate`+)):

- **Sovereign (`targetKind: 'player'`), Consort (`'spouse'`), or Any Heir (`'heir'`):** Enlist into **Mercenary** or **Gladiator** standing (`starting bloodlust = 25`, idle gain **`+8 / cycle`** up to `100`). Per-fight contract pay is **`90 DA`** (Mercenary) or **`70 DA`** (Gladiator), stored as `payPerFight`.
- **AP-Only Combat Execution:** Instant auto-resolved fight buttons are retired; enlisted fighters deploy directly into **`CombatArena3D`** (`gladiator_games` / `siege` / `assassination`) where every strike is resolved turn-by-turn with Action Points.
- **The Slipped Leash (`bloodlust >= 100`):** Leaving an enlisted professional idle until `bloodlust = 100` logs Markus Vellus's readiness briefing (`stepWarProfessions`) and points the fighter at a 3D AP contract — the contract itself is launched from **Polity → Arena** (the enlisted-fighter card) and resolves in `CombatArena3D`. Bloodlust stays at `100` until the fighter deploys; no bout, reward, injury, or death is auto-resolved.

![A Duel of Spectacle — Blood on the Sand](../src/assets/images/gladiator_duel_spectacle.jpg)

![The Sentient Arena and the Marble Blood-Sites](../src/assets/images/lore_sentient_arena.jpg)

---

## VI. The *Atlantis Mädchen* & the Training Camps (`madchenEngine.ts`)

![The Mercenaries & the Atlantis Mädchen — Deceptive Innocence Above Rain-Slicked Neo-Roma](../src/assets/images/lore_mercenaries_atlantis_madchen.jpg)

> *Markus Vellus (§2.10 Memoranda on Asymmetric Personnel):* "A towering murmillo announces his lethality from forty paces; every fool raises his guard. Send a child — better still, a poised young girl of noble posture — and the enemy’s own instincts disarm him before the first stroke. Innocence and beauty are her shield of deception; her total indifference to her opponent’s pleas and to her own bloodline turns underestimation into imperial spectacle. Send your daughter the moment she shows grit. The sand does not wait for a girl to grow up."

### 1. Potential — The Test of Grit

The camps admit **girls only**, and only those who pass the **Test of Grit** (`might + agility + resilience ≥ 14`). Enrolled daughters receive the **crimson-gold *Atlantis Mädchen* sash & crest** on their 3D `<CharacterStage3D />` rig (`madchenEnrolled`) and dedicated daughter/Mädchen portrait.

### 2. The Four-Cycle Camps & Elite Graduation

![The Atlantis Mädchen — Tournament Cadre on the Arena Sand](../src/assets/images/lore_atlantis_madchen_arena.jpg)

Enrolling a daughter (`enrollInMadchen`) sends her into the camps (`stepMadchenTraining` runs each global cycle, capping `combatLevel` at **`6`**):

| Cycle | Camp Drill & Outcome |
| :---: | :--- |
| **1–3** | **`+1 Combat Level` per cycle** — footwork, blade economy, crowd timing (`Atlantis Mädchen camp N/4`) |
| **4** | **`+1 Combat Level` and Graduation** (`Atlantis Mädchen · elite`) |

**Graduate Modifiers:**

- **Graduation Purse:** each graduate pays **`+30 DA`** and **`+5` Glory** when she finishes the camps — *per graduate*, so several daughters finishing in the same cycle each pay their own reward (`stepMadchenTraining`; Glory is credited as arena crowd favour).
- **Professional Circuit Bonus:** a graduated Mädchen deployed on a professional contract additionally earns **`+30 DA`** and **`+5` Glory** when the contract settles — on victory and defeat alike (`settleWarProfessionContracts`).
- **`+8` Fighting Power** to her arena and 3D combat stats.
- **`8%` Lethality Rating** (versus `15%` for ordinary consorts/heirs) — a descriptive figure from `fighterProgression.fighterLethality`; lower is better, and the rating has no runtime consumer (lethal outcomes follow the card rules, not this stat).

![The Atlantis Mädchen — Frontier Vanguard Overlooking Neo-Roma](../src/assets/images/lore_atlantis_madchen_vanguard.jpg)

- **Governing Clauses:** **§2.10** (Chancery oversight), **§0.5** (unrestricted sovereign command), **§A.1** (service priced in coin and glory).

---

## VII. The *Ludi Cursus* — Non-Combat Five-Lane Beast & Household Race (`raceEngine.ts`)

![The Ludi Cursus — Five Cyber-Lit Lanes of the Imperial Circus Maximus](../src/assets/images/lore_ludi_cursus_racing.jpg)

**`Ludi Cursus` is strictly non-combat chariot/track racing**, gated to **Stage 4 (`domus`) and Stage 5 (`hegemon`)** in **Polity → Arena**. Five racers, five cyan-etched lanes, one finish line (`RaceTrack3D.tsx`): any tamed beast, spliced hybrid, heir, spouse, or slave may enter the track.

### 1. Entrant Phenotypes, Breeding & Stats

Every racer tracks **Speed**, **Stamina**, **Comedy**, **Humiliation**, **Hunger**, and **Fatness**:

| Stock / Entrant Type | Mechanical & 3D Visual Behavior |
| :--- | :--- |
| **Radioactive Stock** | Luminescent glow; burst speed bonus, faster stamina burn |
| **Genetic Stock** | Scaled-up 3D rig; superior raw power and stride |
| **Cross-Bred / Sentient Hybrids** | Manifest horns and lion mane; high spectacle value |
| **Inbred Stock** | Smaller rig, unlucky rolls, elevated **Comedy** score |
| **Blighted Stock** | Desaturated coat and speed penalty |
| **Monstrous Generation** | Enlarged silhouette and crimson eyes; massive crowd fervor |
| **Heirs** | Driven by Agility, tutoring, and fear (crying heirs sprint early, then fade) |
| **Spouses** | Driven by Agility and grievance (fearful consorts sprint faster with lower stamina) |
| **Slaves** | Driven by Agility, health, and rations (starving slaves lose pace late; overfed slaves crawl to laughter) |
| **Armored Beasts** | Barding trades raw speed for extended late-lap stamina |

### 2. Wagering, Doping & Mid-Race Sabotage

- **Opening Wager & Five Live Markets:** Back your entrant before the horn, plus mid-race bets on **Win**, **Place**, **Spectacle**, **Last Place** (most humiliated), and **First Blood** (engine id `first_casualty`; first entrant dragged from the track). Odds are deterministic (`raceEngine.ts`), with `base = 2.2 − (speed − avgSpeed) / 60` and `hazards = race.hazards.length`:

| Market | Formula |
| :--- | :--- |
| Win | `max(1.3, base)` |
| Place | `max(1.1, base × 0.62)` |
| Last Place | `max(1.5, 3.4 − humiliation / 50 + comedy / 400)` |
| First Blood | `max(1.6, 4.6 − hazards × 0.7)` |
| Spectacle | `max(1.2, 1.6 + comedy / 200)` |

`payout = round(stake × raw odds)` at placement (stored odds are rounded to two decimals; settlement recomputes from the stored odds). The race entry fee is **`60 DA`**, stakes clamp to **`10–1000 DA`**, and the winner's purse is **`300 + 40 × prior races won`** DA. **Fortune (`LCK`) does not enter these odds** — Luck shapes household discipline-backfire and adultery-discovery rolls only.

- **Doping, Alcohol & Race Endurance:** Tavern alcohol boosts Speed, Comedy, and Humiliation while draining Stamina (`alcoholism`); **Soma / Nectar / Dust** (`viceEngine.ts`) spike Speed or Comedy while building `addiction`. Overdose risk is deterministic: `base (Dust 30 / Soma 18 / Nectar 12 / Alcohol 6) + (doses − 1) × 15 + withdrawal × 0.1`; an overdose that collapses the racer drags them out of the race. A spectacle dose that fells the fighter (HP reaches `0`) ends the card immediately in defeat.
- **Rival Sabotage (Target Any Rival Lane):** **Chemicals** (steep Speed/Stamina loss, high suspicion), **Alcohol** (huge Comedy/Humiliation spike), or **Comfort District Distraction** (public shame and lane stall while dealers `> 0` or district open).

### 3. Six 3D Track Hazards & Direct Interventions

![The Ludi Cursus Track Hazards — Chimeric War-Beasts, Cyber-Hounds and Circling Ravens Under an Eclipsed Sky](../src/assets/images/lore_ludi_cursus_hazards.jpg)

| Hazard | 3D Actor | Track Behavior |
| :--- | :--- | :--- |
| **Starving Hellhound** | Gaunt war-hound | Harries and chews the slowest racer |
| **Mauling Beast** | Maned arena lion | Needs fewer bites to drag an entrant off the sand |
| **Breeding Beast** | Horned cross-breed | Catches the back-marker for massive Comedy & Humiliation |
| **Angry Spouse** | Furious consort | Storms the track and targets your consort directly |
| **Ravens** | Circling flock | Pecks the race leader (disruption over lethality) |
| **Cannibal Pack** | Pack of raiders | Pursues the trailing entrant; the slowest does not finish |

From the race overlay, the sovereign may intervene personally: **Aid / Nourish / Motivate**, **Beat / Humiliate**, **Enter Track**, or **Decapitate / Familicide** — persisting in the **Circuit Ledger** alongside **Arena Favor**. Hazard maulings and overdose collapses remove a racer from that race only; **Decapitate** and **Familicide** remove the victim from the realm and queue every body for the **Libitinarius**.

---

## VIII. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Unified 3D Turn-Based AP Combat & Gladiator Games | `src/game/combatEngine.ts`, `src/components/CombatArena3D.tsx` |
| Imperator temperament, demands & circuit ranks | `src/game/imperatorTemperament.ts`, `src/game/arenaCircuitEngine.ts` |
| Arena weapons, loadouts & circuit-tier gear | `src/game/arenaGear.ts` |
| Spectacle dosing, sabotage & overdose | `src/game/spectacleInterventions.ts` |
| Non-combat five-lane *Ludi Cursus* racing, doping & hazards | `src/game/raceEngine.ts`, `src/components/RaceTrack3D.tsx`, `src/components/raceStage.ts` |
| Professions of Blood, bloodlust & *Atlantis Mädchen* camps | `src/game/warProfessionEngine.ts`, `src/game/madchenEngine.ts` |
| Beast genetics, breeding & splicing | `src/game/beastLabEngine.ts`, `src/game/beastArenaEngine.ts` |
| Unit verification suites | `src/game/combatEngine.test.ts`, `src/game/raceEngine.test.ts`, `src/game/warProfessionEngine.test.ts`, `src/game/madchenEngine.test.ts` |

- See also: [`docs/pets-and-beasts.md`](pets-and-beasts.md), [`docs/family-relationships.md`](family-relationships.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md), [`docs/finance-engine.md`](finance-engine.md), [`docs/artwork-gallery.md`](artwork-gallery.md)

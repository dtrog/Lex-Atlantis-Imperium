# The Amphitheatre Economy — 3D AP Gladiator Games, Professions of Blood, *Atlantis Mädchen* & *Ludi Cursus*

> **Codex Classification:** Volumen 9999 (*Volumen Ultima Initii*) · Volumen XIV (*Anima Imperii*) · Spectacle, Genetics & Chariot Racing
> **Principium:** *"Atlantidem intrando, pugnare debes."* — §9999.9999 *(Coin, genetics, and tactical blood on the 3D Arena sand.)*
> **Archival Seal:** *Audited by the Chancery of Markus Vellus, Magister Umbrae (§2.10), Patron of the Imperial Box*

![Venatio — Coin and Blood Upon the Marble](../src/assets/images/lore_venatio.jpg)

> *Markus Vellus:* "Auto-resolved brackets belong to idle clerks; in Neo-Roma, every clash of steel is commanded personally in **3D Turn-Based AP Combat (`CombatArena3D`)**. Step onto the elevated sand beside your AI Companion, tamed War Beast, and enlisted Spouse or Heir, spend every Action Point deliberately, and when the blood dries, open the non-combat **Ludi Cursus** lanes at `domus`."

---

## I. Precedent of the Sand — AP-Only 3D Combat & Non-Combat Racing

Under **Lex Atlantis**, all *tactical* arena fighting is **3D Turn-Based AP Combat (`CombatArena3D`)** — non-AP auto-resolved tournament brackets and instant-roll bouts are retired. Two arena modes play out without the sovereign's commands — **Spectator Sands** and the **cinematic spectacle cards** (§II.1) — but both still resolve turn by turn inside `CombatArena3D`, never as an instant roll:

- **The *Munera* (3D AP *Gladiator Games*):** Enter `gladiator_games` in **Polity → Arena** (`magistrate`+). Lead your core 4-unit squad (Hero · Companion · Beast · Ally) — reinforced by an armed active slave, contracted professionals, and up to two swarm envoys — across 30 3D tiles (`high_ground`, `ruins`, `oil_trench`, `aether_conduit`, `barricade`), earn purses, XP, *Promethium*, and **`gladiatorWins`** (which directly fulfills `first_arena` progression). The sovereign alone is directly controlled; companions and retinue spend their own Action Points each turn.
- **The *Venatio* (Beast Allies in 3D Combat):** Tamed war-stock and spliced hybrids deploy directly as AP-controlled squad allies inside `CombatArena3D` ([`docs/pets-and-beasts.md`](pets-and-beasts.md)).
- ***Supplicium* & *Damnatio ad Bestias*:** Doctrinal spectacle cards (*Supplicium Gallinaceum*, *Ludi Asyli*, *Ludi Monstrorum*, *Ludi Unterkind*) feed the Amphitheatrum economy, *Crowd Fervor*, and *Libitinarius* remains ledgers under **§0.5**.
- **The *Ludi Cursus* (Non-Combat Chariot Racing):** Five-lane 3D racing (`RaceTrack3D.tsx` + `raceEngine.ts`) gated in **Polity → Arena** to **`domus` / `hegemon`** stages (the gate lives in the Arena view; `raceEngine.ts` itself does not check the stage) — track wagering, doping, sabotage, and hazards, with no squad combat.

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

**The Stagecraft of the Bowl.** Every bout opens inside the rebuilt *Amphitheatrum Atlantidis*: a six-tier *cavea* of lathed stone seats over a segmented podium wall, wrapped by a pointed-arch arcade and a red velarium canopy, with two rows of crimson banners and pennants swaying above the mob. Four arched gates bore into the seating bank — an iron portcullis and gilded framing mark the main gate, flanked by two fluted gold columns, architrave, crown and dentils. The Imperator's canopied box with its gilded throne overlooks the sand from the far wall, and a gothic cathedral cluster — nave, twin towers, three spires, cross finials, lit lancets, flying buttresses and rose window — rises behind the arcade. Overhead a clouded sky dome carries a blood-red annular eclipse inside an additive corona; on the sand a cyan holographic seal and four tilted rune rings turn in alternating directions while bronze tripod braziers throw flames, rising embers and warm point light. The instanced crowd (over a thousand seated silhouettes, thinned to a few hundred with shadows and detail reduced on the software-WebGL path) bobs in per-seat phase, faster and higher as **Crowd Fervor** rises.

**Battle Presentation.** Every combatant carries the mesh its HUD badge names — gladius and scutum, energy trident, poleaxe, barbed axe, law scroll, gilded staff — while beasts fight with claws, fangs and barding. Strikes choose choreography from the ability and the equipped weapon: sword slash or high chop, trident thrust, axe/poleaxe cleave, staff/scroll cast, beast claw or bite, a two-strike combo for chained visual events, and a two-handed slam for AoE. The deferred clash beat samples the weapon tip mid-swing: blade on blade throws two-tone sparks and a shockwave ring, a lunge kicks sand dust, blood mists in spectacle or on a lethal hit, a shield absorb braces into a `block` pose with a cyan ward-glyph pulse, and the fallen drop into a death fall with dust and blood at the body. Crowd fervor tracks the fight, impacts give the camera a micro-shake (unless reduced motion is requested), and a victory fires the stadium pulse — holo rings and seal flare, banners whip, and an ember burst rises from the sand.

### 1. Squad Deployment & Rewards (`combatEngine.ts`)

- **Launch Gate:** Unlocked at Stage 3 (`magistrate`+) via **Polity → Arena → Enter Gladiator Games** (`missionType: 'gladiator_games'`).
- **Spectator Sands (Watch Without Fighting):** **Polity → Arena → "Watch the Sands — Retinue Fights Without You"** launches a spectator `gladiator_games` engagement — the sovereign stays in the stands while the beast, slave fighter, battle ally, and enlisted professionals resolve every turn themselves in `CombatArena3D`, exactly like watching a *Ludi Cursus* race. The throne earns no personal XP, loot, or materials; the fighters keep their XP, contracts settle, and a victory still pays the purse with **`+2` Dominance**, **`+1` `gladiatorWins`**, and one circuit win (§II.2). The button stays visible but `disabled` until at least one fighter is ready (tamed beast, battle ally, enlisted consort/heir, or slave).
- **Ridicule Bouts (Send Someone Else to the Sand):** Five lethal spectator cards throw an involuntary fighter onto the sand — resolved as a **cinematic spectacle** in `CombatArena3D` (`spectacle` mode: no tactical grid, no AP HUD, no ability dock — the fighters clash and fall on their own like a *Ludi Cursus* race replay):
  - ***Ludi Asyli* (purse 110 DA):** the first institutionalized asylum inmate faces two starved wolves and a retiarius.
  - ***Ludi Captivorum* (purse 200 DA):** the first war captive is handed a blade against a Barbarian Champion, a Rival Captive, and the Executioner.
  - ***Ludi Unterkind* (purse 60 DA):** if a daughter is enrolled in the **Atlantis Mädchen**, *your* Mädchen takes the sand for her **first kill** against the first branded UNTERKIND orphan — if no Unterkind is currently branded, the arena supplies one for her first blood. She earns combat XP and the purse, and the child dies. Without a Mädchen, the Unterkind is the one thrown to the sand against a Mädchen cadet and a retiarius trident-master.
  - ***Supplicium Gallinaceum* (purse 120 DA):** the first available condemned body (asylum inmate, then war captive, then Unterkind) is dressed in feathers and staked out among two starved cockerels and a battle-fed rooster. The oldest humiliation on the sand — and still lethal.
  - ***Ludi Monstrorum* (purse 180 DA):** a tier-2+ spliced slave from your own stock is loosed against a chimeric arena horror. The crowd pays for monstrosity; a loss removes the slave and queues the body for the *Libitinarius*.
  - These cards are **lethal**: if the fighter falls, they are removed from the realm's roster and their body queues for the **Libitinarius** (`recordRemains`). A ridicule death or a Mädchen's kill records an `execution` deed; a survivor records a `harsh_punishment` deed. The throne's toll for every outcome is in the **Card Outcomes** table below.
- **Spectacle Fights (Send Your Own to the Sand):** **Polity → Arena → "Spectacle Fights — Send Your Own to the Sand"** launches a **lethal** cinematic spectacle where a fighter from your own household — a tamed beast, your spouse, an heir, or a slave — takes the sand in `CombatArena3D` `spectacle` mode (no tactical grid, no AP HUD), resolved turn-by-turn like the races:
  - ***The Beast Hunt · Venatio* (purse 140 DA):** your active tamed beast faces two wild beasts (a starved arena wolf and a wild Caspian lion).
  - ***The Child's Trial · Ludi Pueriles* (purse 90 DA):** your heir faces a wild Caspian lion.
  - ***The Consort's Duel* (purse 160 DA):** your spouse faces a Retiarius gladiator.
  - ***The Slave Games · Ludi Servorum* (purse 80 DA):** a slave faces a Murmillo champion.
  - These are **lethal**: a loss kills the fighter — they are removed from the realm's roster (a spouse's grievance dies with her) and their body queues for the **Libitinarius** (`recordRemains`); a winner keeps their combat XP. The toll is in the **Card Outcomes** table below.
  - **The Amphitheatrum Bowl & the Sovereign's Hand:** the duel plays out under the full stagecraft above — the arcaded cavea, banners, braziers, eclipse sky, holographic sand ritual and the Imperator's box all in frame. Spectacle bouts open on the wide *Cinematic* camera, and the show header now carries the camera presets (`Tactical`, `Close`, `Top`, `Cinematic`), **Pause / Resume** and **`1×` / `2×`** speed — saved to `localStorage` only, never to the campaign. The title card no longer eats the first exchange, and the card still resolves unattended if the sovereign never touches a control. The crowd reacts to every clash — its meter drives the stadium — and the fallen body stays on the sand at the end. While the fight resolves, the sovereign may still intervene as at the track — **dose** the fighter with alcohol or a vice substance (Soma / Nectar / Dust, consuming supply and building addiction, with an overdose risk), **sabotage** the opponent with chemicals, drink, or a comfort-district distraction (DA cost, `−Ethical Score`, `+Imperial Suspicion`), or **shape the show** with the three new showman verbs.

### The Mob Has a Mood — Fervor, Boredom & Bloodlust

The tiers are a live meter, not a backdrop. Three counters ride the sand, each `0–100`:

| Counter | Rises on | Falls on |
| :--- | :--- | :--- |
| **Fervor** | damage, flanks, AoE, combos, kills, a loosed beast, a bought mob | healing, movement, damage-free turns |
| **Boredom** | movement, healing, damage-free exchanges | combos, kills, interventions |
| **Bloodlust** | combos, kills, a loosed beast, the thumbs-down | the thumbs-up |

The meter opens from the arena record (`25 + crowdFervor / 4` fervor, the durable `crowdBoredom`), and the card itself seeds a little bloodlust: a *Monstrorum* opens at `+14`, a *Venatio* at `+12`, a slave card at `+8`, a Mädchen card at `+6`, while the rooster farce opens `+2` and already `+6` bored. A damage-free exchange is a lull (`−4` fervor, `+6` boredom, `−1` bloodlust); a lone move is milder (`−1` / `+2`). The verdict bands, in order: **Baying** (fervor `≥ 75` and bloodlust `≥ 50`), **Roaring** (fervor `≥ 55`), **Bored** (boredom `≥ 60`), **Restless** (boredom `≥ 40`), otherwise **Watchful**. The stadium's energy is `0.25 + 0.75 × (0.6 × fervor/100 + 0.4 × bloodlust/100)`, so the picture and the meter always agree.

### The Crowd Has Demands — One Live Objective per Bout

Every ***Gladiator Games*** card — the sovereign's own *Munera* and **Spectator Sands** alike — opens with exactly one demand from the mob (`src/game/crowdDemand.ts`). The arena's demand banner shows the demand, its line, its live progress and its reward; the verdict/ceremony card judges it when the sand settles. Non-arena missions never carry one, and a legacy `CombatState` without a demand behaves exactly as before.

| Demand | The mob wants | Met when |
| :--- | :--- | :--- |
| **First Blood** (`first_blood`) | an early kill | `enemiesDefeated ≥ 1` and `turn ≤ 3` |
| **The Butcher's Toll** (`butcher`) | a body count | `enemiesDefeated ≥ 2` |
| **Give Them a Show** (`showman`) | elemental spectacle | `combosTriggered ≥ 1` |
| **Loose the Beast** (`beast`) | teeth, not steel | any unit id starts with `beast_unleashed_` (only a spectacle card can draw this demand; a tamed `pet_` does not count) |
| **Swift Doom** (`swift_doom`) | a fast finish | `phase === 'victory'` and `turn ≤ 5` |

The demand is deterministic — `createCrowdDemand` hashes the cycle, the arena record (`tournamentsHeld`, `tournamentsWon`, `arenaFame`, `crowdFervor`, `streak`), the nation, the card's own category, whether a beast is already on the sand and the spectator flag; it never calls `Math.random` or `Date.now`. The kind is biased toward what the card can deliver: *Loose the Beast* is drawn only on a spectacle card (the one place a beast can actually be loosed), a beast already on the sand makes it likelier, a spectator card tilts to *Give Them a Show*, an untested house is asked for *First Blood*, and a proven favourite for *Swift Doom*. Identical inputs always draw the identical demand, id `crowd_demand_<cycle>_<kind>`.

Rewards are bounded and deterministic from the same seed: **`30–80 DA`**, **`6–12` crowd fervor**, **`2–4` arena fame**, and a failed demand adds **`4–8` boredom** instead of paying anything. A met demand pays its dinarii/fervor/fame once at settlement on top of the base purse — the reported `crowdDemandBonus` is never folded into `dinariiEarned` — while a failed demand pays no coin and only the boredom.

### Arena Memory — Titles & the Bout Ledger

The mob remembers the last six settled arena cards. `arenaRecord.lastBouts` is a newest-first ledger (`src/game/arenaCareer.ts`): each row carries the `cycle`, the `label` (`gladiator_games` or the spectator category id), `victory`, `spectacle` `0–100`, the `grade`, the `purse` paid before circuit/demand bonuses, and `crowdDemandMet`. The ledger is capped at **six** rows, sanitized on load (unusable rows are dropped, numbers clamped), and backfilled to `[]` on a legacy save — old saves load unchanged.

The title above the fighter's name is **derived**, never stored, from durable arena fame, wins and the current streak. The highest matching rung wins; an absent or legacy record reads as **Sand-Rookie**.

| Title | Earned at |
| :--- | :--- |
| **Sand-Rookie** | the start — everything below the next rung |
| **Crowd's Darling** | `20` arena fame **or** `3` wins |
| **Champion of the Sands** | `40` arena fame **or** a `3`-bout win streak |
| **Pride of the Amphitheatre** | `65` arena fame |
| **Legend of Atlantis** | `85` arena fame **and** `10` wins |

`nextArenaMilestone` names the next rung in the same numbers (`Next: Crowd's Darling — 20 arena fame or 3 wins.`); the HUD career strip (`arena-career`) shows the current title, fame, streak and the **last three** bouts — each mapped through the card's `BOUT_TITLES` title when it is a spectator category, otherwise **Gladiator Games** — with win/loss, grade and spectacle.

### The Sovereign's Showman Verbs

| Verb | Cost | Effect | Limit |
| :--- | ---: | :--- | :--- |
| **Unleash Beast** — wolf / lion / chimera | `180 / 220 / 300 DA` | one hostile beast on an open tile not adjacent to your fighter (`64/15/2`, `88/19/3`, `120/23/5` HP/attack/armor), `+12` fervor, `+4` bloodlust, `+3` Imperial Suspicion, `−4` Ethical Score | once per bout |
| **Buy the Mob** — laurels | `150 DA` | `+18` fervor, `+4` Ethical Score | once per bout |
| **Buy the Mob** — chant | `250 DA` | `+1` AP for your first living fighter (clamped at `maxAp`), `+2` Imperial Suspicion, and the live crowd meter rises (`+18` fervour) | once per bout |
| **The Thumbs** — spare | free | `+4` Ethics, `−2` Dominance, `−4` Imperial Suspicion — **no suspicion relief under a sadistic Imperator**; the crowd cools (`−10` fervor, `−8` bloodlust) | once per bout, at victory only |
| **The Thumbs** — slay | free | `−6` Ethics, `+3` Tyranny, the fallen body is queued for the *Libitinarius*, and the crowd heats (`+14` fervor, `+6` bloodlust) | once per bout, at victory only |

The thumbs never change *who* died — the sand already decided that — and they never change the combat phase. Every cost is printed on its button, and a disabled button explains itself in its tooltip.

**Card Outcomes (`applyCombatOutcome`, `strategyEngine.ts`):** no spectacle card grants the sovereign XP, loot, or materials. A won card pays its fixed purse **multiplied by its spectacle grade** (×1.00–×1.35, a cap of **`+35 %`**) and counts as one circuit win (§II.2) but adds no `gladiatorWins`. The graded bonus is paid only when the outcome carries a `spectacleGrade`; a legacy outcome without one pays exactly the fixed purse below (and credits the legacy `2 × combos + 4` fervor).

| Card outcome | Purse | Dominance | Ethical Score | Tyranny | Shadow |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Ridicule card — fighter dies | — | `+1` | `−16` | `+6` | `+3` |
| Ridicule card — fighter survives | paid | `+2` | `−8` | `+4` | — |
| *Ludi Unterkind* — your Mädchen kills | paid | `+2` | `−6` | `+3` | — |
| *Ludi Unterkind* — your Mädchen falls | — | — | `−16` | `+6` | `+3` |
| Own fighter (beast, heir, spouse, slave) dies | — | `−2` | `−8` | `+4` | — |
| Own fighter wins | paid | `+2` | `−4` | — | — |

### Spectacle Grades

The verdict card is read out **before** the card is banked: grade seal, spectacle bar, the purse multiplication and the fame/fervor deltas. The numbers on the card are the numbers settlement pays — the grade is computed once from the bout's event stream, its crowd peak and the sovereign's interventions.

| Spectacle Grades | Spectacle | Purse multiplier | Fame | Fervor |
| :--- | :---: | :---: | :---: | :---: |
| **Damnatio** | `0–39` | `×1.00` | `+2` | `−6` |
| **Mediocre** | `40–59` | `×1.10` | `+4` | `−2` |
| **Good** | `60–79` | `×1.20` | `+6` | `+4` |
| **Magnificent** | `80–91` | `×1.28` | `+8` | `+8` |
| **Legendary** | `92–100` | `×1.35` | `+10` | `+12` |

`spectacle = max(30 + 8 × combos, graded)` on a victory, so the legacy floor and the Imperator demand floor can never regress; a defeat takes the *worse* of the two and pays no bonus, and its card reads **zero** fame, fervor and boredom because settlement credits none of them on a loss (the grade and verdict line still judge the losing show). `bonusDinarii = round(purse × (multiplier − 1))`, never above `35 %` of the purse. `arenaFame` (`0–100`) is the durable fame of your games — distinct from the fickle `crowdFervor` — while `arenaRecord.crowdBoredom` is how tired the mob is of safe cards; the verdict settles both on a victory.

- **True 3D Rigs & Portraits:** Every combatant renders both a 2D portrait (`getCharacterPortrait`) and a distinct 3D rig (`sovereign`, `markus`/`sentinel`/`justiciar`/`logician`, `murmillo`, `retiarius`, `arena_lion` / `household_hound` / `panther` / `dire_wolf` with `beastAppearance` mutations, `spouse`, `heir`).
- **Tactical Resolution:** Move across reachable 3D tiles, chain elemental primes (`oiled`, `frosted`, `charged`, `corrupted`), invoke **Companion Guidance**, and trigger **Swarm Overwatch** when a task force is deployed.
- **Standard *Gladiator Games* Rewards:** Victory pays a purse of `dinariiEarned + 85` with the circuit bonus applied, where `dinariiEarned = 230 + 35 × combosTriggered + commissionedBonus`; XP is `120 + 30 × combosTriggered`. A win also grants **`+5` Dominance**, **`+2` Brawling**, **`+1` `gladiatorWins`**, and a Skill Point on every victory whose pre-win `gladiatorWins` counter is even (wins 1, 3, 5, …). (Spectacle cards pay their fixed `BOUT_PURSES` instead — see the card lists and **Card Outcomes** above.)

### 2. Imperator Demands, Temperament & Humiliation Lore (`imperatorTemperament.ts`)

- **Imperator Demands:** `imperatorWickedness` (`-100` benevolent … `+100` sadistic) drifts from world pressure, not private virtue. Every temperament issues arena demands — a benevolent throne only occasionally and never a monstrous one, a sadistic throne monstrous or humiliating ones (`arenaCircuitEngine.ts`). Fulfilling a demand pays the listed DA purse and cools Imperial Suspicion.
- **Demand Brackets & Circuit Ranks:** Once the Arena opens at Stage 3, every demand names a bracket the cinematic arena can actually field — the **Beast Hunt**, the **Slave Games**, the **Captive Games**, or **any** card — plus a spectacle floor of at most **`30`**. Every arena victory credits `max(30 + 8 × combos, graded spectacle)` spectacle (the `30` floor still holds), so **any victory in the named bracket fulfils the demand**; a standard 3D *Gladiator Games* victory is judged as a **Beast Hunt**. The demand's flavour text (a gilded pram, an inbred colossus) describes the spectacle the throne wants but is not checked against the fighter. Win that card and the **Imperator's Purse** is paid, crowd fervour rises, and suspicion cools. A demand stands through the cycle it is issued and the next; still unanswered after that, it expires and suspicion grows. Every arena victory — 3D, Spectator Sands, or cinematic card — also advances the circuit (`Ludi Infima → Ludi Media → Ludi Summa → Ludi Imperiales`): ranks arrive at **3 / 8 / 15** wins and grant **10% / 20% / 35%** purse bonuses (`arenaCircuitEngine.ts`); higher ranks unlock premium armory stock (see §III). *Ludi Cursus* races never advance the circuit.
- **Humiliation & *Supplicium* Lore:** Items such as `rubber_chicken` (*Ceremonial Rubber Chicken*), `man_dress`, `pacifier_scepter`, `diaper_of_shame`, and `pram_of_the_fallen` remain part of the Amphitheatrum spectacle canon alongside *Supplicium Gallinaceum* (the condemned man dressed in feathers against a battle-fed rooster), *Ludi Asyli*, and *Ludi Unterkind* — inscribing spectacle records and feeding fallen remains to the *Libitinarius*.

![The Gladiator and the Chicken — The Easy Win Sold to the Tiers](../src/assets/images/lore_poultry_humiliation_gladiator.jpg)

![The Man and the Chicken — Supplicium Gallinaceum](../src/assets/images/lore_poultry_humiliation_rooster.jpg)

![The Pram and the Rooster — Total Humiliation on the Sand](../src/assets/images/lore_poultry_humiliation_pram.jpg)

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

## IV. Gambling & Economics — *Ludi Cursus* & Cash-Only Wagers

- **Track Betting:** Track money rides on the five-lane ***Ludi Cursus*** (`raceEngine.ts`), with an opening wager and five live track markets — stakes, odds, payouts, and settlement rules are in §VII.2. The arena's other wager is the sovereign's own pre-fight purse on a ***Gladiator Games*** card, below.
- **Odds Lock at Placement:** a bet's odds are fixed the moment it is placed. Interventions, doses, sabotage, and hazards that follow are not re-priced — the sovereign who bets and then reaches onto the track is betting on their own hand.
- **No Betting-Created Debt:** Wagers require available cash and cannot themselves create debt. Explicit borrowing is separate ([`docs/finance-engine.md`](finance-engine.md)); repayment ends a debt crisis but never erases an existing `Gambling Addict` deed.

### The Purse and the Odds — *the sovereign's own pre-fight wager*

On the player's **first turn** of a ***Gladiator Games*** card (`gladiator_games`), the throne may back its own fighters once (`src/game/arenaWager.ts`). The opening ally exchange auto-resolves before the player can click, so the live dock keys on the player phase of turn 1 (not on a literal zero action counter); once a purse is staked the same panel stays as a read-only placed card for the rest of the bout. The wager is stored on the combat state, so a mid-bout save can neither place nor settle it twice.

- **Two markets:** **Win** pays when the bout ends in victory. **Spectacle** pays when the final grade's `spectacle >= 65` — a loss can still pay the spectacle market, and a dull victory can still lose it.
- **Stakes:** whole DA only, from **`25`** to **`500`**, and never more than **`25%`** of the current purse — the cap is `floor(campaign.dinarii × 0.25)`. The stake is deducted immediately; a losing market keeps it.
- **Win odds:** `clamp(0.80 + 0.70 × ratio, 1.40, 3.50)`, where `ratio = enemyPower / max(1, playerPower)` and each side's power is the sum of `hp + attack + armor` over living units (`hp > 0`); dead units, missing stats and `NaN` count as `0`.
- **Spectacle odds:** `clamp(1.60 + 0.15 × (livingEnemies − 1) + 0.45 × elite, 1.60, 2.40)`, where `elite` is `1` when any living enemy's role tag names an elite presence (`elite`, `chief`, `arbiter`, `executioner`, or `warlord`), otherwise `0`.
- **Payout:** `round(stake × locked odds)` into the treasury on the winning market and nowhere else; the wager is marked settled once, so a reload cannot pay it twice.

Odds are rounded to two decimals at computation, and the numbers shown in the dock are exactly the numbers settlement pays.

### Champion's Court — living-world challenges (`championCourt.ts`)

An accepted `arena_challenge` dispatch opens a real *Gladiator Games* card. The living world names the challenger: **the strongest living enemy on the card is branded as the named champion** — `+20%` health, `+2` attack, `+1` armour and the `champion` role tag — preserving the unit's id, and the arena shows a Champion's Court banner naming the challenger, the called-out target (*the sovereign*, *your heir*, or *your consort*) and the stake. Branding is idempotent and a card with no living enemy is left untouched.

The declared stake adds its own win/loss swing on top of the ordinary challenge settlement (which is `+2` Dominance and `+6` fervor for a win, `−2` Dominance and `−4` fervor for a loss):

| Stake | Win | Loss |
| :--- | :--- | :--- |
| **Purse** | `+150 DA` | `−50 DA` (dinarii never below `0`) |
| **Crowd's favour** | `+8` fervor | `−6` fervor |
| **Honour** | `+4` Dominance | `−3` Dominance |

The stake swing is applied exactly once by `settleArenaChallenge`; a second settlement is a no-op.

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

### 1. Entrant Phenotypes & Stats

Breeding itself is owned by [`docs/pets-and-beasts.md`](pets-and-beasts.md); this table shows only how bred stock runs. Every racer tracks **Speed**, **Stamina**, **Comedy**, **Humiliation**, **Hunger**, and **Fatness**:

| Stock / Entrant Type | Mechanical & 3D Visual Behavior |
| :--- | :--- |
| **Radioactive Stock** | Luminescent glow; burst speed bonus, faster stamina burn |
| **Genetic Stock** | Scaled-up 3D rig; superior raw power and stride |
| **Cross-Bred / Sentient Hybrids** | Manifest horns and lion mane; high spectacle value |
| **Inbred Stock** (`generation ≥ 2`) | Smaller rig; `−4` Speed (partly offset by the `+2` Speed and `+2` Stamina every generation adds) and `+10` **Comedy** |
| **Blighted Stock** | Desaturated coat and speed penalty |
| **Monstrous Generation** (`generation ≥ 3`) | Enlarged silhouette and crimson eyes; `+6` Speed (cancelling the inbred `−4`), `+4` Stamina, and a further `+10` **Comedy** |
| **Heirs** | Driven by Agility, tutoring, and fear (crying heirs sprint early, then fade) |
| **Spouses** | Driven by Agility and grievance (fearful consorts sprint faster with lower stamina) |
| **Slaves** | Driven by Agility, health, and rations (starving slaves lose pace late; overfed slaves crawl to laughter) |
| **Armored Beasts** | Barding trades raw speed for extended late-lap stamina |

![The Bloodline Ledger — Phenotype & Inbreeding Registry](../src/assets/images/lore_breeding_ledger.jpg)

### 2. Wagering, Doping & Mid-Race Sabotage

- **Opening Wager & Five Live Markets:** Back your entrant before the horn, plus mid-race bets on **Win**, **Place**, **Spectacle**, **Last Place** (most humiliated), and **First Blood** (engine id `first_casualty`; first entrant dragged from the track). Odds are deterministic (`raceEngine.ts`), with `base = 2.2 − (speed − avgSpeed) / 60` and `hazards = race.hazards.length`:

| Market | Odds | Pays if |
| :--- | :--- | :--- |
| Win | `max(1.3, base)` | the entrant finishes first |
| Place | `max(1.1, base × 0.62)` | the entrant finishes in the top three surviving racers |
| Last Place | `max(1.5, 3.4 − humiliation / 50 + comedy / 400)` | the entrant is the most humiliated at the finish, ranked by `humiliation + comedy / 2` |
| First Blood | `max(1.6, 4.6 − hazards × 0.7)` | the entrant is the race's first casualty |
| Spectacle | `max(1.2, 1.6 + comedy / 200)` | the entrant ends the race with `humiliation ≥ 40` |

`payout = round(stake × raw odds)` at placement (stored odds are rounded to two decimals; settlement recomputes from the stored odds). The race entry fee is **`60 DA`**. The opening wager clamps to **`10–1000 DA`** and is paid up front with the fee; each mid-race bet clamps to **`10–500 DA`**. The purse base is **`300 + 40 × prior races won`** DA. A win pays **`round((purse + 250 + 2 × spectacle + 2 × wager) × boredomPenalty × (1 + streakBonus))`**, where `boredomPenalty = 1 − min(0.3, 0.05 × crowd boredom)` and `streakBonus = min(0.25, 0.05 × win streak)`; a loss pays only **`min(2 × spectacle, 59)`** DA, always below the entry fee. Crowd boredom rises by `1` after every race with spectacle under `40` and resets to `0` after spectacle of `70` or more. **Fortune (`LCK`) does not enter these odds** — Luck shapes household discipline-backfire and adultery-discovery rolls only.

- **Doping, Alcohol & Race Endurance:** Tavern alcohol boosts Speed, Comedy, and Humiliation while draining Stamina (`alcoholism`); **Soma / Nectar / Dust** (`viceEngine.ts`) spike Speed or Comedy while building `addiction`. Overdose risk is deterministic: `base (Dust 30 / Soma 18 / Nectar 12 / Alcohol 6) + (doses − 1) × 15 + withdrawal × 0.1`. An overdose collapses the racer — dragging them out of the race — when it is their second or later dose, their Stamina is `≤ 20`, or their withdrawal is `≥ 50`; otherwise they run on, rattled. A spectacle dose that fells the fighter (HP reaches `0`) ends the card immediately in defeat.
- **Rival Sabotage (Target Any Rival Lane):** **Chemicals** (`120 DA`; `−14` Speed, `−18` Stamina, `+6` Comedy, `+5` Humiliation, `−5` Ethical Score, `+3` Imperial Suspicion), **Alcohol** (`120 DA`; `−8` Speed, `−10` Stamina, `+14` Comedy, `+12` Humiliation, `−2` Ethical Score, `+1` Imperial Suspicion), or **Comfort District Distraction** (`150 DA`; `−10` Speed, `−12` Stamina, `+10` Comedy, `+18` Humiliation, `−3` Ethical Score, `+2` Imperial Suspicion; public shame and a lane stall, available while dealers `> 0` or the district is open).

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

From the race overlay, the sovereign may intervene personally: **Aid / Nourish / Motivate**, **Beat / Humiliate**, **Enter Track**, or **Decapitate / Familicide** — persisting in the **race ledger** (`raceRecord`) alongside **Arena Favor**. The race ledger is separate from the arena circuit rank (§II.2). Hazard maulings and overdose collapses remove a racer from that race only; **Decapitate** and **Familicide** remove the victim from the realm and queue every household victim for the **Libitinarius** (rival entrants simply leave the track, with no remains record).

---

## VIII. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Unified 3D Turn-Based AP Combat & Gladiator Games | `src/game/combatEngine.ts`, `src/components/CombatArena3D.tsx` |
| Imperator temperament, demands & circuit ranks | `src/game/imperatorTemperament.ts`, `src/game/arenaCircuitEngine.ts` |
| Arena weapons, loadouts & circuit-tier gear | `src/game/arenaGear.ts` |
| Spectacle dosing, sabotage & overdose | `src/game/spectacleInterventions.ts` |
| Barker's Box (praeco beats & curated lines) | `src/game/arenaBarker.ts` |
| Crowd mood fold, verdict bands & stadium fervor | `src/game/crowdMoodEngine.ts` |
| Spectacle grade, graded purse & fame | `src/game/spectacleGrade.ts` |
| Live crowd demands (Wave 3), payout & progress | `src/game/crowdDemand.ts` |
| Arena titles, next milestone & the bout ledger | `src/game/arenaCareer.ts`, `src/game/arenaCircuitEngine.ts` |
| Non-combat five-lane *Ludi Cursus* racing, doping & hazards | `src/game/raceEngine.ts`, `src/components/RaceTrack3D.tsx`, `src/components/raceStage.ts` |
| Professions of Blood, bloodlust & *Atlantis Mädchen* camps | `src/game/warProfessionEngine.ts`, `src/game/madchenEngine.ts` |
| Beast genetics, breeding & splicing | `src/game/beastLabEngine.ts`, `src/game/beastArenaEngine.ts` |
| Unit verification suites | `src/game/combatEngine.test.ts`, `src/game/raceEngine.test.ts`, `src/game/warProfessionEngine.test.ts`, `src/game/madchenEngine.test.ts`, `src/game/arenaBarker.test.ts`, `src/game/crowdMoodEngine.test.ts`, `src/game/spectacleGrade.test.ts`, `src/game/spectacleInterventions.test.ts`, `src/game/crowdDemand.test.ts`, `src/game/arenaCareer.test.ts`, `src/game/arenaWave3.test.ts` |

- See also: [`docs/pets-and-beasts.md`](pets-and-beasts.md), [`docs/family-relationships.md`](family-relationships.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md), [`docs/finance-engine.md`](finance-engine.md), [`docs/artwork-gallery.md`](artwork-gallery.md)

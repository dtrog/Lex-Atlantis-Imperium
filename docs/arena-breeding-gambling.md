# The Amphitheatre Economy — Tournaments, Breeding, Gambling, Professions of Blood & *Ludi Cursus*

> **Codex Classification:** Volumen 9999 (*Regulae Gladiatorum Sodalitas*) · Volumen XIV (*Anima Imperii*) · Spectacle, Genetics & Expected Value  
> **Principium:** *"Atlantidem intrando, pugnare debes."* — §9999.9999 *(Coin, genetics, and spectacle are a single ledger on the sand.)*  
> **Archival Seal:** *Audited by the Chancery of Markus Vellus, Magister Umbrae (§2.10), Patron of the Imperial Box*

![Venatio — Coin and Blood Upon the Marble](../src/assets/images/lore_venatio.jpg)

> *Markus Vellus:* "Amateurs wager on luck and end up selling their own children to clear a debt crisis (§8.9). Professionals calculate expected value before the gate lifts: train, splice, match the Imperator’s live demand, read `estimateTournament`, enlist the **Professions of Blood**, send gifted daughters to the **Atlantis Mädchen** camps before puberty, and command the five-lane **Ludi Cursus** so spectacle pays even when the sand runs red."

---

## I. Precedent of the Sand — Rome Perfected in Aether

Where classical Rome staged blood-sport by guesswork and grain subsidies, the **Amphitheatrum Atlantidis** elevates four ancestral institutions into deterministic, data-audited statecraft under **Lex Atlantis**:

- **The *Munera* (Gladiatorial Combat):** State-sponsored duels that manufacture **Crowd Fervor** — converted directly by the Imperium into political legitimacy and purse multipliers.
- **The *Venatio* (Beast Hunt):** Old Rome’s continent-spanning animal trade reborn as the **Menagerie → Venatio** pipeline: tame, train, splice, and wager on war-stock.
- **The *Damnatio ad Bestias*:** Condemning slaves, asylum inmates, prisoners of war, disgraced spouses, and heirs to the beasts under **§0.5 (*Lex Suprematia Imperatoris*)** — no ethical scaffold stands between the sovereign and any card on the slate.
- **Imperial Bookmaking & the *Ludi Cursus*:** Citizens wagered recklessly on chariots and gladiators; in Atlantis, the house is always the Imperium, odds recalculate live, and the wise sovereign breeds first and wagers second.

![Amphitheatrum Atlantidis — Blood, Neon and the Roar of the Crowd](../src/assets/images/lore_culture_amphitheatre_1796066281896.jpg)

---

## II. The Fighting Circuit, Demands & Suppliers of Ruin

The Amphitheatrum runs deterministic **4-fighter single-elimination brackets** (`arenaTournamentEngine.ts`, `arenaCircuitEngine.ts`) across **twelve sanctioned cards**:

| Tournament | Category | Entrants | Entry | Purse | Notes |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **Venatio** | `beast_venatio` | Tamed beasts | `50` | `200` | The bread-and-butter beast fight |
| **Spectaculum Hybridum** | `hybrid_spectacle` | Cross-bred / spliced hybrids | `80` | `400` | High-risk, high-reward freak spectacle |
| **Ludi Pueriles** | `child_ludus` | Heirs (children) | `60` | `300` | Brutal, non-lethal |
| **Arena Coniugalis** | `spouse_arena` | Your spouse | `70` | `350` | The consort, blooded |
| **Ludi Serviles** | `slave_ludus` | Enslaved fighters | `40` | `180` | Cheap volume |
| **Ludi Monstrorum** | `monstrum_match` | Cross-bred beasts + Tier 2+ spliced slaves | `120` | `550` | Requires **Monstrum Forge**; the grand freak show |
| **Supplicium Servile** | `pram_spectacle` | Slave in humiliation gear vs. starved beast | `90` | `450` | **Lethal**; requires humiliation gear (§0.5: any sovereign may stage it) |
| **Supplicium Gallinaceum** | `poultry_spectacle` | Condemned man vs. a single rooster | `25` | `90` | **Lethal**; sold as an "easy win" — loss is total humiliation and death |
| **Ludi Asyli** | `ludi_asyli` | Asylum inmates vs. wolves / a retiarius | `30` | `110` | **Lethal**; wheelchairs before starved wolves, paranoid housewife before trident & net |
| **Ludi Captivorum** | `captivi_arena` | War captives (and their families) | `45` | `200` | **Lethal**; involuntary gladiators not yet butchered on the field |
| **Ludi Unterkind** | `unterkind_practice` | Eugenics-rejected orphans branded `UNTERKIND` | `20` | `60` | **Lethal**; the *Atlantis Mädchen* practise their first kills upon them |
| **Supplicium Cruentum** | `cruelty_match` | Child vs. starved beast | `100` | `500` | **Lethal**; open to any sovereign (§0.5) |

### 1. Bracket Mechanics, Wagering & Crowd Boredom
- **Opponent Generation & Odds:** CPU entrants roll at **`0.72–1.32×` your fighter’s power**. Per-bout win probability is `playerPower / (playerPower + opponentPower)`, clamped **`8–92%`**, seeded deterministically by cycle + IDs (reloading cannot alter fate). Resolve round-by-round in 3D (`ArenaTournament3D.tsx`) or fast-resolve directly to the ledger.
- **Primary Wager & Live Side-Bets:** Place a primary wager (`10–1,000 DA`) plus in-bracket **win** and **spectacle** side-bets on any fighter. **Win** pays `purse + spectacle×4 + wager×2 + circuit + demand`. **Loss** still pays `spectacle×2 + circuit` (plus a farce fee `25 + spectacle/2` when wearing humiliation gear).
- **Crowd Boredom & Win Streaks:** Safe, low-spectacle cards inflate **Crowd Boredom** and slash future purses; sustained win streaks multiply payouts, while high-spectacle cards immediately reset the mob’s patience.

### 2. Circuit Ranks, Imperator Demands & Humiliation Cards
- **Circuit Ranks:** *Ludi Infima → Media → Summa → Imperiales* add **`0 / 10 / 20 / 35%`** purse bonuses and gate elite arena arms.
- **Imperator Demands & Temperament (`imperatorTemperament.ts`):** `imperatorWickedness` (`-100` benevolent … `+100` sadistic) is rolled at campaign start and drifted each cycle strictly by the **world state** (hostility, opposition `≥ 60`, suspicion `≥ 40`, and Markus’s counsel push toward sadism; total peace drifts toward mercy — private sovereign virtue never softens the Throne). Each cycle the Throne publishes a live demand: a **sadistic** Imperator demands `monstrous` horrors, `humiliated` pram fighters, or blood cards; a **benevolent** throne demands non-lethal glory. During 3D arena bouts, the crowd and Imperator shout live mood-reactive commentary. Fulfilling demands pays the Imperator’s Purse and lowers suspicion; ignoring them raises suspicion and drains Crowd Fervor.
- **Humiliation Gear & Pram Card (`pram_spectacle`):** `pacifier_scepter`, `diaper_of_shame`, `pram_of_the_fallen` (Gilded Pram of the Fallen), `shock_collar` (Obedience Collar), `thorn_crown`, and `gilded_manacles` trade combat power for spectacle (`+20`), domestic grievance, and `arena_humiliation` deeds. Losing the Pram Card removes the slave and records an execution.
- **The Chicken Card (`poultry_spectacle`):** *Supplicium Gallinaceum* — a condemned man dressed in a chicken suit and strapped into a pram faces a single battle-fed rooster (`0.35–0.85×` the man’s power); see **§II.3** below for the full three-stage humiliation arc and exact mechanics.
- **Spliced Slaves & Persistent Ledger:** The Eugenicist’s genetic experiments raise a slave’s `geneticTier` (`0–3`); Tier `2+` slaves qualify for *Ludi Monstrorum* with `spliced` / `monstrous` tags. All demand and humiliation tallies persist in `arenaRecord`.

### 3. *Supplicium Gallinaceum* — The Man Dressed as a Chicken & the Rooster

> *Markus Vellus:* "The mob grows bored of equal duels. Give them an armored *murmillo* or a condemned slave stuffed into feathers and a pram against one barnyard rooster — promise the tiers an easy win, then watch the bird leap for the throat while the Imperator laughs from the marble box."

*Supplicium Gallinaceum* (`poultry_spectacle`) is the Amphitheatrum’s signature inter-species humiliation card, unfolding across three visual and doctrinal stages:

1. **The Promised Easy Win:** Even a fully armored cyber-Roman *murmillo* — or a condemned slave — is sent onto the sand against a single rooster so the crowd is promised an effortless slaughter.
2. **The Man Dressed as a Chicken:** To sharpen the ridicule, the condemned man is forced into a stitched, feathered chicken suit clutching a squealing **Ceremonial Rubber Chicken** (`rubber_chicken`) before a battle-fed rooster.
3. **The Pram & Total Humiliation:** At the card’s peak depravity, the chicken-suited man is strapped into a wheeled pram with a pacifier in his mouth while the rooster springs through the dust to claw him to death for the Imperator and the roaring tiers.

![The Gladiator and the Chicken — The Easy Win Sold to the Tiers](../src/assets/images/lore_poultry_humiliation_gladiator.jpg)

![The Man and the Chicken — Supplicium Gallinaceum](../src/assets/images/lore_poultry_humiliation_rooster.jpg)

![The Pram and the Rooster — Total Humiliation on the Sand](../src/assets/images/lore_poultry_humiliation_pram.jpg)

- **Sanction & Economics (§0.5):** **Lethal** and open to any sovereign; carries the lowest entry fee (**`25 DA`**) and base purse (**`90 DA`**) on the slate, balanced by the highest category spectacle bonus (**`+22`**) because the crowd pays specifically to see the joke turn lethal.
- **The "Easy Win" Trap (`0.35–0.85×`):** Unlike standard brackets (`0.72–1.32×`), rooster opponents roll at **`0.35–0.85×`** the man’s power. On paper, the human entrant is heavily favoured — which ensures that any defeat reads as absolute public humiliation rather than a fair loss.
- **Rooster Opponent Pool:** *Battle-Fed Rooster*, *Iron-Beak Cock*, *Cursed Capon*, *The Emperor’s Hen*, and *Crow-of-Atlantis*.
- **Comical & Humiliation Gear Synergy:** Pairs with `rubber_chicken` (**Ceremonial Rubber Chicken**, `+18` spectacle), `man_dress` (*Stola Virilis*, `+16` spectacle), and humiliation gear (`pacifier_scepter`, `diaper_of_shame`, `pram_of_the_fallen`, `shock_collar`, `thorn_crown`, `gilded_manacles`).
- **Lethal Defeat & Mortuary Chain:** When the rooster claws the man to death on the sand (`clawed to death by a rooster before the crowd`), the slave is permanently consumed, an `execution` deed is inscribed in the Chronicle, `ethicalScore` drops by **`−18`** (`+7` Tyranny, `+3` Shadow), and the feathered remains queue directly for the **Libitinarius** (Undertaker) to burn or bury.

### 4. The Amphitheatrum’s Suppliers — Example Matchups
The sand consumes what the Imperium’s institutions discard:

- **Insane Asylum (*Ludi Asyli*):** *The Wheelchair Gauntlet* (inmates strapped into wheelchairs before starved wolves); *The Retiarius and the Housewife* (paranoid housewife armed with a chair-leg); *The Would-Be Imperator* (megalomaniac with wooden crown vs. real lion); *The Bird* (delusional flyer launched over hyenas); *The Choir of Voices*; *The Counting Man* (counting arrows aloud); *The Drowned Man* (lashed above flooded hypogeum sluices).
- **Orphanages (*Ludi Unterkind*):** *First Blood* (branded `UNTERKIND` orphan with dull blade vs. cadet *Atlantis Mädchen*); *The Branding* (live forehead branding before loosed beasts); *The Carousel* (spinning blade wheel); *The Puppet Play*; *The Cradle Race* (prams pushed across sand before hounds).
- **State Security Commission (*Commissio Securitatis*):** *The Confessors’ Card* (*Zersetzung*-broken dissidents dying "for the Imperator"); *The Traitor’s Gauntlet*; *The Double Agent* (turned spy dueling his recruiter and unsuspecting kin); *The Loyalty Proof*; *The Legio’s Practice* (POWs as live targets for the *Legio Organica*).
- **Your Own Domus (Spouse & Heirs):** *The Pram Card*; *The Shield-Bearer*; *The Hostage Heir*; *The Rival Lover*; *The Redemption Bout*; *The Mädchen Cadet*; *The War Contract*.

![The Bloodline Ledger — Phenotype & Inbreeding Registry](../src/assets/images/lore_breeding_ledger.jpg)

---

## III. Breeding, Genetics & the Spectacle Economy (`beastLabEngine.ts` / `beastArenaEngine.ts`)

| Operation | Cost | Result | Effectiveness | Tradeoff |
| :--- | :---: | :--- | :--- | :--- |
| **Train** (`trainBeast`) | `50` | `+1` ATK, `+2` HP, `+6` loyalty | Cheap, steady | Capped at `32` ATK / `130` HP |
| **Breed** (`breedBeasts`) | `250` | Hybrid progeny (avg stats + bonus) | Reliable growth | Produces a new fighter rather than buffing parents |
| **Cross-breed** (`crossBreedBeasts`) | `350` | Cross-species chimera | High power & spectacle | `cross_species` tag, higher stakes |
| **Genetic Splice** (`spliceBeastGenetics`) | `180` | `+6` ATK, `+2` ARM, `+18` HP | Largest single boost | Requires **Genetic Splicing** research |
| **Sentient Hybrid** (`hybridBreedSentient`) | `300` | Beast × slave/heir/spouse | Monstrous power + spectacle | **Consumes the sentient** permanently; grave deed |
| **Clone** (`cloneBeast`) | `200 DA + 60 E` | Identical champion copy | Multiplies top stock | `−10` loyalty; requires research |
| **Expose** (chem / genetic / rad) | `70–130` | Mutation (`60%` beneficial) | Cheap gambit | `40%` chance of a *blight* |

- **Inbreeding Math:** Breeding closely related stock tags progeny **`inbred`** — **`70%` blighted** (`−4` ATK, `−10` HP) and **`30%` unstable monsters** (stronger + `monstrous`). Both inflate spectacle, making inbreeding a horror-economy play for *Spectaculum Hybridum*.
- **Spectacle Scoring (`0–100`):** Starts at base `10`, driven by victories (`+5` each), `monstrous` / `inbred` / `spliced` / `champion` tags (`+15` / `+12` / `+8` / `+6`), comical arms (`+18`), humiliation gear (`+20`), *Supplicium Gallinaceum* (`+22`), *Supplicium Cruentum* (`+20`), *Supplicium Servile* (`+18`), *Ludi Monstrorum* (`+12`), *Ludi Pueriles* (`+5`), Imperator attendance (`+10`), and circuit tier (`+2`/tier). *No moderation or `ethicalScore` bonus exists (§0.5).*

![The Imperial Menagerie — War-Stock Behind Iron](../src/assets/images/lore_menagerie.jpg)

---

## IV. Gambling — Expected Value, House Edge & the Debt Trap

- Because win probability caps at **`92%`** (`clamp(playerPower / (playerPower + opponentPower), 0.08, 0.92)`) and the house collects an entry fee up front, **raw untrained entrants carry negative expected value** — the classic house edge.
- **Live EV Preview (`estimateTournament`):** Computes win chance, field power, win/loss payouts, expected return, and expected net before you commit a Denarius. A trained, spliced, and armed fighter pushes toward the `92%` cap, turning the bracket genuinely positive-EV.
- **Three Ranked Return Paths:** (1) **Tournaments with a bred monster** (highest ceiling: `purse + spectacle×4 + wager×2`); (2) **One-off *Venatio* bouts** (steady EV); (3) **Comical/horror spectacle** (`spectacle×2` consolation payout even in defeat).
- **The Debt Trap:** Betting the treasury into `> 400 DA` personal debt for 2 cycles brands you **Gambling Addict** and forces family/slave liquidation ([`docs/family-relationships.md`](family-relationships.md) §IV).

![The Manciparius — Supplying the Ludi Serviles](../src/assets/images/lore_manciparius.jpg)

---

## V. The Mercenary & the Gladiator — *Professions of Blood* (`warProfessionEngine.ts`)

> *Markus Vellus:* "Every empire needs killers — and the honest ones are never conscripted. They come for the pay. The **Gladiator** sells death-or-glory to the roaring tiers; the **Mercenary** sells it to a war they do not own. Atlantis does not discriminate — not between gender, nor age, nor species, nor sanctity. It asks only one question: *do you want the coin?*"

### 1. Two Trades, One Unbroken Continuum

| Era | The Mercenary (*Mercennarius*) | The Gladiator (*Gladiator / Gladiatrix*) |
| :--- | :--- | :--- |
| **Classical Rome** | Hired *mercennarius* and *foederatus*, marching for silver without swearing civic piety | The *gladiator* and *gladiatrix* of the *ludus*, fighting for purse, laurel, and the *rudis* |
| **Modern Century** | Private military contractor of proxy wars and deniable extraction | Broadcast blood-sport prizefighter and underground circuit champion |
| **Cyberpunk (Neo-Roma)** | Frontier contract killer and autonomous wetwork specialist (**`+90 DA`** per win) | Holo-arena star of *Gladiatorum Sodalitas* (**`+70 DA`** per win) |

Both stand apart from slaves and penal captives: these professionals **chose the coin, and hunger for the fight**.

### 2. Total Egalitarianism on the Sand & Ledger
- **Gender:** Men and women hold the exact same iron, purse, glory, and lethality (*gladiatrices* and *mercennariae* fight without chivalric exemption).
- **Age — Adults & Children Alike:** Youth initiates, patrician heirs of any age, and tournament-raised minors enlist and deploy alongside grizzled veterans.
- **Species:** Pure-line humans, synthetic combat frames, and spliced *Legio Superorganico* stock share identical rosters.
- **Sanctity:** Cruelty sells seats; unwilling entrants simply fight worse, and the sand does not care.

![The Gladiators of the Amphitheatrum — Gladiatrix, Murmillo, Youth Initiate & Cyber-Hound](../src/assets/images/lore_gladiators_professions.jpg)

### 3. Assuming the Trade — Or Enlisting Your House
From **Polity → Professions of Blood** (`takeUpWarProfession` / `sendToFight` in `src/game/warProfessionEngine.ts`):
- **Sovereign (`targetKind: 'player'`):** Step onto the sand or take frontier contracts personally — risking the terminal ending **`slain_for_coin`**.
- **Consort (`targetKind: 'spouse'`):** Enlist your spouse for glory, coin, or death.
- **Any Heir (`targetKind: 'heir'`):** Enlist any heir regardless of age or standing (`combatLevel × 3` bonus power).

Professionals may switch freely between **Mercenary** and **Gladiator** without losing wins, injuries, glory, or bloodlust.

### 4. Mechanics of Death, Glory & Bloodlust

```mermaid
flowchart TD
  ENLIST[Enlist via Polity: Professions of Blood\nPlayer · Consort · Any Heir\nStarting Bloodlust = 25] --> IDLE[Each Global Cycle: stepWarProfessions\nIdle Bloodlust +8 / cycle]
  IDLE --> LEASH{Bloodlust >= 100?}
  LEASH -->|Yes · Leash Snaps| UNSANCTIONED[Unsanctioned Bout\nBloodlust resets to 40\n60% Win / 40% Wound · Non-Lethal]
  LEASH -->|No| SEND[Sovereign Action: Send to Fight\nDeterministic Bout Resolution]
  SEND --> GLORY[Glory: +90 DA Merc / +70 DA Glad\n+6 + wins Glory · Bloodlust -30]
  SEND --> WOUND[Wound: 0 DA · Injuries +1\nBloodlust -30]
  SEND --> DEATH[Death: 12% Player / 15% Heir or Consort\non Lost Bout]
  DEATH -->|Player| ENDING[Terminal Ending: slain_for_coin]
  DEATH -->|Heir or Consort| LIBIT[Removed from Domus\nRemains Queued for Libitinarius]
```

| Parameter | Exact Value / Formula (`warProfessionEngine.ts`) | Operational Meaning |
| :--- | :--- | :--- |
| **`MERCENARY_PAY`** | **`+90 DA`** per win | Higher purse for deadlier frontier contracts |
| **`GLADIATOR_PAY`** | **`+70 DA`** per win | Steady arena purse with lower foe difficulty |
| **Starting Bloodlust** | **`25`** | Enlisted fighters arrive already hungry for violence |
| **`WAR_BLOODLUST_IDLE_GAIN`** | **`+8 / cycle`** (cap `100`) | Idle professionals grow restless each global cycle |
| **`WAR_BLOODLUST_SATED`** | **`−30`** per sanctioned bout (floor `0`) | Fighting cools the hunger temporarily |
| **Power (Player / Consort / Heir)** | `MGT+AGI+level` · `MGT+AGI` *(fallback `10`)* · `MGT+AGI+(combatLevel×3)` | Tournament-drilled heirs punch far above their age |
| **Bloodlust Combat Edge** | `fightingPower + round(bloodlust / 5)` | A hungry fighter (`bloodlust = 90`) gains **`+18` power** |
| **Foe Difficulty & Win Chance** | `14 + floor(cycle × 0.4) + (merc ? 6 : 2)` · `clamp(power / (power + foe), 0.20, 0.85)` | Deterministic hash roll (`hashString(id) + cycle×37 + fights×13`) |
| **Glory Awarded on Win** | **`6 + priorWins`** | Veteran streaks snowball public renown |
| **Lethality on Loss** | **`12%`** (Player) · **`15%`** (Consort / Heir) · **`8%`** (*Atlantis Mädchen* graduate) | Evaluated only on defeat; surviving losses add 1 Wound |

**The Slipped Leash (`bloodlust >= 100`):** Left idle until `bloodlust = 100`, `stepWarProfessions` triggers an **unsanctioned bout** (`fights + 1`, `60%` Win / `40%` Wound, non-lethal, **`0 DA`** payout, bloodlust drops to `40`), logged by Markus Vellus in the Imperial Briefing.

**Remains Go to the Undertaker:** Fallen consorts or heirs are removed via `consumeSentient(..., 'killed for coin in the arena')`, queuing remains on the marble for the **Libitinarius** (`Burn` for `+1` State Control or `Bury` for `+1` Faith).

![A Duel of Spectacle — Blood on the Sand](../src/assets/images/gladiator_duel_spectacle.jpg)

![The Sentient Arena and the Marble Blood-Sites](../src/assets/images/lore_sentient_arena.jpg)

---

## VI. The *Atlantis Mädchen* & the Training Camps (`madchenEngine.ts`)

![The Mercenaries & the Atlantis Mädchen — Deceptive Innocence Above Rain-Slicked Neo-Roma](../src/assets/images/lore_mercenaries_atlantis_madchen.jpg)

> *Markus Vellus (§2.10 Memoranda on Asymmetric Personnel):* "A towering murmillo announces his lethality from forty paces; every fool raises his guard. Send a child — better still, a poised young girl of noble posture — and the enemy’s own instincts disarm him before the first stroke. Innocence and beauty are her shield of deception; her total indifference to her opponent’s pleas and to her own bloodline turns underestimation into imperial spectacle. Send your daughter the moment she shows grit. The sand does not wait for a girl to grow up."

### 1. Doctrine of Deceptive Innocence
1. **Forged in the Tournaments:** Recruited from patrician houses, orphan *scholae*, and early arena brackets, the *Atlantis Mädchen* learn footwork, blade economy, and crowd timing before civic rhetoric.
2. **Veterans Before Puberty:** Deployed to border suppressions and diplomatic ambushes while foreign states still classify them as children.
3. **Innocence as Armor:** Perceived fragility costs zero encumbrance and lowers enemy reaction speed at every checkpoint.
4. **Indifference as Spectacle:** Unmoved by vanity or sentiment, their cold execution commands the highest betting multipliers in Neo-Roma.

### 2. Potential — The Test of Grit
The camps admit **girls only**, and only those who pass the **Test of Grit**:

| Grit (`might + agility + resilience`) | Verdict |
| :--- | :--- |
| **`≥ 14`** | Clears the standard — *“Send {name} to the Atlantis Mädchen”* unlocks |
| **`< 14`** | Beneath the Mädchen standard — refused |

### 3. The Four-Cycle Camps & Elite Graduation

![The Atlantis Mädchen — Tournament Cadre on the Arena Sand](../src/assets/images/lore_atlantis_madchen_arena.jpg)

Enrolling a daughter (`enrollInMadchen`) sends her into the camps (`stepMadchenTraining` runs each global cycle, capping `combatLevel` at **`6`**):

| Cycle | Camp Drill & Outcome |
| :---: | :--- |
| **1–3** | **`+1 Combat Level` per cycle** — footwork, blade economy, crowd timing (`Atlantis Mädchen camp N/4`) |
| **4** | **`+1 Combat Level` and Graduation** (`Atlantis Mädchen · elite`) |

**Graduate Modifiers:**
- **`+8` Fighting Power** in the *Professions of Blood*.
- **`8%` Lethality on Loss** (versus `15%` for ordinary consorts/heirs) — deception as survival.
- **`+30 DA` and `+5` Glory** bonus on every professional victory.

![The Atlantis Mädchen — Frontier Vanguard Overlooking Neo-Roma](../src/assets/images/lore_atlantis_madchen_vanguard.jpg)

- **Governing Clauses:** **§2.10** (Chancery oversight), **§0.5** (unrestricted sovereign command), **§A.1** (service priced in coin and glory).

---

## VII. The *Ludi Cursus* — Five-Lane Beast & Household Race (`raceEngine.ts`)

![The Ludi Cursus — Five Cyber-Lit Lanes of the Imperial Circus Maximus](../src/assets/images/lore_ludi_cursus_racing.jpg)

Five racers, five cyan-etched lanes, one finish line (`RaceTrack3D.tsx`). Any tamed beast, spliced hybrid, heir, spouse, or slave may enter the track.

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
| **Slaves** | Driven by Agility, health, and rations (starving slaves sprint then collapse; overfed slaves crawl to laughter) |
| **Armored Beasts** | Barding trades raw speed for extended late-lap stamina |

### 2. Wagering, Doping & Mid-Race Sabotage
- **Opening Wager & Five Live Markets:** Back your entrant before the horn, plus mid-race bets on **Win**, **Place**, **Spectacle**, **Last Place** (most humiliated), and **First Blood** (first entrant dragged from the track). Odds shift dynamically with speed, humiliation, comedy, and hazards.
- **Doping, Alcohol & Overdose Risk:** Tavern alcohol boosts Speed, Comedy, and Humiliation while draining Stamina (`alcoholism`); **Soma / Nectar / Dust** (`viceEngine.ts`) spike Speed or Comedy while building `addiction`. Repeated doses risk lethal **Overdose**, and untreated withdrawal causes late-stretch collapse.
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
| **Cannibals** | Pack of raiders | Pursues the trailing entrant; the slowest does not finish |

From the race overlay, the sovereign may also intervene personally: **Aid / Nourish / Motivate** (pleases a Benevolent throne, bores a Sadistic one), **Beat / Humiliate** (fear-speed + shame), **Enter Track** (personal speed surge), or **Decapitate / Familicide** (eliminates a racer or line with permanent deeds, spectacle, and a one-line post-race eulogy). All brackets and races launch strictly on sovereign command and persist in the **Circuit Ledger** alongside **Arena Favor**.

---

## VIII. Strategic Counsel & Full Arena Flow

1. **Acquire Fighters:** Adopt/tame beasts (Menagerie), marry, welcome heirs, raid/buy slaves, or enlist *Professions of Blood*.
2. **Improve Stock:** Train, breed, cross-breed, splice, clone, mutate; send slaves to the Eugenicist for `geneticTier`; send high-grit daughters (`≥ 14`) immediately to the *Atlantis Mädchen* camps before adulthood strips their deception edge.
3. **Research Key Gates:** Unlock **Genetic Splicing** and **Monstrum Forge** for *Spectaculum Hybridum* and *Ludi Monstrorum*.
4. **Arm for Power or Spectacle:** Martial arms (*Gladius*, *Caestus*, *Trident & Net*, *Falx*) push win odds toward `92%`; comical/humiliation gear (*Rubber Chicken*, *Gilded Pram*, *Pacifier*) guarantees payout even in defeat.
5. **Ride High Bloodlust Before Sending:** Hold professional bloodlust near **`75–95`** (`+15` to `+19` power) before clicking **Send to Fight** on `+90 DA` mercenary contracts, discharging `-30` before the leash snaps at `100`.
6. **Verify `estimateTournament` EV:** Read the Imperator’s live demand, confirm positive expected net, and wager accordingly.

---

## IX. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Fighting brackets, circuit ranks, demands, temperament & odds | `src/game/arenaTournamentEngine.ts`, `src/game/arenaCircuitEngine.ts`, `src/game/imperatorTemperament.ts` |
| Five-lane *Ludi Cursus* racing, doping, sabotage & hazards | `src/game/raceEngine.ts` |
| Professions of Blood, bloodlust & *Atlantis Mädchen* camps | `src/game/warProfessionEngine.ts`, `src/game/madchenEngine.ts` |
| Beast genetics, breeding & splicing | `src/game/beastLabEngine.ts`, `src/game/beastArenaEngine.ts` |
| 3D Arena & Race views | `src/components/ArenaTournament3D.tsx`, `src/components/BeastArenaBout3D.tsx`, `src/components/RaceTrack3D.tsx`, `src/components/arenaStage.ts`, `src/components/raceStage.ts` |
| Unit verification suites | `src/game/arenaTournamentEngine.test.ts`, `src/game/arenaCircuitEngine.test.ts` |

- See also: [`docs/pets-and-beasts.md`](pets-and-beasts.md), [`docs/family-relationships.md`](family-relationships.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md), [`docs/finance-engine.md`](finance-engine.md), [`docs/artwork-gallery.md`](artwork-gallery.md)

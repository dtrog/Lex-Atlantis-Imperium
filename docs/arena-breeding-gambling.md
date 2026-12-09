# The Amphitheatre Economy — Tournaments, Breeding & Gambling

> **Codex Classification:** Volumen 9999 (*Regulae Gladiatorum Sodalitas*) · Volumen XIV (*Anima Imperii*) · Spectacle, Genetics & Expected Value  
> **Principium:** *"Atlantidem intrando, pugnare debes."* — §9999.9999 *(Coin, genetics, and spectacle are a single ledger on the sand.)*  
> **Archival Seal:** *Audited by the Chancery of Markus Vellus, Magister Umbrae (§2.10), Patron of the Imperial Box*

![Venatio — Coin and Blood Upon the Marble](../src/assets/images/lore_venatio.jpg)

> *Markus Vellus:* "Amateurs wager on luck and end up selling their own children to clear a debt crisis (§8.9). Professionals calculate expected value before the gate lifts: train, splice, match the Imperator’s live demand, read `estimateTournament`, and let spectacle pay you even when the sand runs red."

---

## 1. Historical Grounding (and its satire)

The Amphitheatrum Atlantidis is a cyberpunk parody of three genuine Roman institutions, now mediated by **AI and Data Law**:

- **The *munera* (gladiatorial games)** — state-sponsored blood-sport used to buy the mob's loyalty (*panem et circenses*). In-game, arena spectacle raises **Crowd Fervor**, which the Imperium treats as legitimacy.
- **The *venatio* (beast hunt)** — wild animals fought, trained, and bred for the sand. Rome's Colosseum consumed thousands of lions, bears, and panthers a year, fed by a continent-spanning beast trade. In-game, this is the **Menagerie → Venatio** loop: adopt/tame beasts, then fight or breed them.
- **The *damnatio ad bestias*** — throwing the condemned (slaves, criminals, and, in the game's satire, *children and spouses*) to the beasts. In-game this is the **Supplicium Cruentum** and the path where sentient/AI-augmented combatants are featured, governed by **Lex Atlantis Digital Protocols**.
- **Betting on the games** — Romans wagered heavily on gladiators; bookmakers ran the odds. In-game this is the **wager** mechanic, and the house is always the Imperium.

> **Sources the game riffs on:** Varro, *De Re Rustica* (animal husbandry & breeding); Columella, *De Re Rustica* (selective breeding of livestock — the ancestor of the game's eugenics & beast-breeding); Juvenal & Martial on the games; Cassius Dio on the beast trade. The game's own **Lex Atlantis (Vol. 0–XV)** frames all combat not just as *necessary discipline*, but as a **validated data transaction** maintaining the Imperium's digital and physical stability.

![The Amphitheatre](../src/assets/images/lore_culture_amphitheatre_1796066281896.jpg)

---

## 2. The Tournament Circuit (`arenaTournamentEngine`)

Eight tournaments, one per kind of fighter (plus the freak show and the pram card):

| Tournament | Category | Entrants | Entry | Purse | Notes |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **Venatio** | `beast_venatio` | tamed beasts | 50 | 200 | the bread-and-butter beast fight |
| **Spectaculum Hybridum** | `hybrid_spectacle` | cross-bred / spliced hybrids | 80 | 400 | highest-risk, highest-reward |
| **Ludi Pueriles** | `child_ludus` | heirs (children) | 60 | 300 | brutal, non-lethal |
| **Arena Coniugalis** | `spouse_arena` | your spouse | 70 | 350 | the consort, blooded |
| **Ludi Serviles** | `slave_ludus` | enslaved fighters | 40 | 180 | cheap volume |
| **Ludi Monstrorum** | `monstrum_match` | cross-bred beasts + tier-2 spliced slaves | 120 | 550 | requires **Monstrum Forge**; the freak show |
| **Supplicium Servile** | `pram_spectacle` | a slave in humiliation gear vs a starved beast | 90 | 450 | **lethal**; requires humiliation gear (§0.5: any sovereign may stage it) |
| **Supplicium Gallinaceum** | `poultry_spectacle` | a condemned man vs a single rooster | 25 | 90 | **lethal**; the "easy win" humiliation — a weak rooster, and a loss is total humiliation (and death) |
| **Ludi Asyli** | `ludi_asyli` | asylum inmates vs wolves / a retiarius | 30 | 110 | **lethal**; wheelchairs before starved wolves, the paranoid housewife before trident and net |
| **Ludi Captivorum** | `captivi_arena` | war captives (and their families) | 45 | 200 | **lethal**; involuntary gladiators not yet butchered on the field |
| **Ludi Unterkind** | `unterkind_practice` | eugenics-rejected orphans branded UNTERKIND | 20 | 60 | **lethal**; the Atlantis Mädchen practise their first kills upon them |
| **Supplicium Cruentum** | `cruelty_match` | child vs beast | 100 | 500 | **lethal**; any sovereign (§0.5) |

### How a bracket works

- A tournament is a **4-fighter single-elimination bracket**. CPU opponents are generated at **0.72–1.32× your fighter's power**, so a well-bred monster is a genuine favourite and an untrained slave a coin-flip.
- **Win chance** per bout is `playerPower / (playerPower + opponentPower)`, clamped to 8–92%. The roll is deterministic (seeded by cycle + ids), so outcomes are reproducible — but not exploitable by reloading, because the seed is the same.

### Wagering

- Side-wager **10–1000 DA** on your own fighter.
- **Win** pays `purse + spectacle×4 + wager×2`.
- **Loss** still pays `spectacle×2` — the mob pays for amusement and horror even when you lose.
- **Circuit bonus** adds a percentage of the base purse at every circuit tier.
- **Humiliation gear** adds a farce fee (`25 + spectacle/2`) even in defeat, because the crowd pays to laugh.
- **The Imperator's Purse** is added on top when the active demand is satisfied.

> **The tradeoff:** a high wager multiplies a win but is a dead loss on defeat; the entry fee + wager are collected up front. The UI now shows a transparent odds/EV preview (`estimateTournament`) before you commit: win chance, field power, win/loss payouts, circuit and demand bonuses, and expected net. The mathematically sensible play is still **breed first, bet second**.

### The circuit & the Imperator's demands

- **Circuit ranks** — *Ludi Infima → Media → Summa → Imperiales* — are earned by tournament wins. Each rank adds a purse bonus (0/10/20/35%) and gates the best arena gear.
- **Demands** — each cycle the Imperator issues a demand. A **sadistic** throne asks for a `monstrous` horror in the Ludi Monstrorum, a `humiliated` fighter in a diaper/pram, or a blood card; a **benevolent** throne asks for clean, non-lethal glory. Satisfying it pays the Imperator's Purse and lowers suspicion; ignoring it raises suspicion and costs crowd fervour.
- **Humiliation gear** is the dark comedy of the circuit: pacifier sceptre, diaper of shame, gilded pram, obedience collar, thorn crown and gilded manacles. They add spectacle and infamy but lower power, damage the fighter's household, and record the `arena_humiliation` deed.
- **The pram card** (`pram_spectacle`) is the maximum-evil bracket: equip a slave with humiliation gear, then pit them against a starved beast. A loss removes the slave and records an execution; the Gilded Pram demand targets this card directly.
- **The chicken card** (`poultry_spectacle`) is the crowd's favourite humiliation: a condemned man — a slave, a broken gladiator, a fool in a chicken suit and a pram — set against a single battle-fed rooster. The "easy win" is the joke sold to the tiers. The rooster is deliberately weak (**0.35–0.85×** the man's power) so the man is expected to win; a loss ends him, **clawed to death in a spray of feathers**, records an execution, and queues his remains for the **Libitinarius**. The lowest fee and purse on the card list, and the highest humiliation spectacle (**+22**).
- **The asylum, the captives and the Unterkind** are the arena's darkest suppliers. The **Ludi Asyli** wheel the mad into the sand — a wheelchair race before starved wolves, a paranoid housewife before the retiarius's net — for sheer ridicule and mayhem. The **Ludi Captivorum** hand prisoners of war (and their families) a blade instead of the block. The **Ludi Unterkind** loose eugenics-rejected orphans, branded **UNTERKIND** on the forehead, as fodder for the **Atlantis Mädchen's** first kills. Each card is lethal, and each fallen body is queued for the **Libitinarius**.

### The Amphitheatrum's Suppliers — Example Cards

The sand is fed by the Imperium's own machinery of ruin. A few of the matchups the Procurator will buy, by supplier:

#### The Insane Asylum (*Ludi Asyli*)
- **The Wheelchair Gauntlet** — a row of inmates strapped into stolen wheelchairs and released down a corridor of starved wolves. The crowd bets on who rolls farthest before the pack closes.
- **The Retiarius and the Housewife** — a paranoid woman dragged from her kitchen and thrown before a trident-and-net man who has done this a hundred times. She fights with a chair-leg and her screams.
- **The Would-Be Imperator** — a megalomaniac who believes he already sits the throne, given a wooden crown and a toy spear, and set against a real lion.
- **The Bird** — an inmate who believes he can fly, carried to a launch platform and told to prove it over a pit of hyenas.
- **The Choir of Voices** — a woman who hears the gods; on the sand the crowd's shouts *are* the voices, and she charges whatever they name.
- **The Counting Man** — forced to count the archers' arrows aloud until the first one finds him. He tries to be accurate.
- **The Drowned Man** — a man terrified of water, lashed to a plank above the flooded hypogeum while the sluices open.

#### The Orphanages (*Ludi Unterkind*)
- **First Blood** — the Atlantis Mädchen's coming-of-age: a branded *Unterkind* orphan is given a dull blade, and the Mädchen is told to make her first kill. The crowd cheers the child who dies slowest.
- **The Branding** — orphans are marched onto the sand to have **UNTERKIND** burned into their foreheads while the tiers watch, and a beast is loosed at the end "so the last one runs."
- **The Carousel** — children lashed to a spinning wheel of blades until one is left standing, and the Mädchen are told to cheer.
- **The Puppet Play** — orphans dressed as foreign enemies and "defeated" by a beast, sold to the crowd as a mime of conquest.
- **The Cradle Race** — prams pushed across the sand before hounds, the bets taken on which infant clears the middle.

#### The State Security Commission (*Commissio Securitatis*)
- **The Confessors' Card** — dissidents broken by *Zersetzung* who "confess" on the sand and are then handed a blade, to die "for the Imperator" and prove the Commission's mercy.
- **The Traitor's Gauntlet** — a captured spy runs the guard's line of spears before being given to the beasts, so the state is seen to be even-handed.
- **The Double Agent** — a turned spy made to fight the handler who recruited them, and then the family who never knew.
- **The Loyalty Proof** — a suspect who must survive the sand to "prove" their innocence; the Commission does not expect them to.
- **The Legio's Practice** — prisoners of war used as live targets for the *Legio Organica*, the cohort's drill written in blood.

#### The Spouse & the Heirs (the Player's Own Blood)
- **The Pram Card** — a disgraced consort in a diaper and pram, left to a starved beast for the throne's amusement.
- **The Shield-Bearer** — the consort set between the sovereign and a beast, and told to hold the line.
- **The Hostage Heir** — a child forced to fight to redeem the family name; the house rests on a small blade.
- **The Rival Lover** — the consort forced to duel their own lover before the throne, and to win.
- **The Redemption Bout** — an heir who shamed the house must win or be disowned; the crowd buys tickets to the disgrace.
- **The Mädchen Cadet** — a gifted daughter sent to the camps, then to her first kill on the *Unterkind* sand.
- **The War Contract** — the consort or an heir takes up the mercenary's or gladiator's trade for coin, and the sovereign watches for death or glory.
- **Spliced slaves** — the Eugenicist's genetic experiments raise a slave's `geneticTier` (0–3). Tier 2+ slaves become eligible for the Ludi Monstrorum and carry the `spliced` / `monstrous` tags.
- **Circuit records** — demand fulfilment/failure and humiliation counts persist in `arenaRecord`, so the crowd remembers what kind of showman you are.

![The Bloodline Ledger — Phenotype & Inbreeding Registry](../src/assets/images/lore_breeding_ledger.jpg)

---

## 3. Breeding & Genetics (`beastLabEngine` / `beastArenaEngine`)

The arena rewards the players who treat their combatants (beasts, heirs, and synthetic kin) as **managed biological/digital stock** under the Imperium's data sovereignty laws.

### The breeding ladder

| Operation | Cost | Result | Effectiveness | Tradeoff |
| :--- | :---: | :--- | :--- | :--- |
| **Train** (`trainBeast`) | 50 | +1 ATK, +2 HP, +6 loyalty | cheap, steady | capped at 32 ATK / 130 HP |
| **Breed** (`breedBeasts`) | 250 | hybrid progeny (avg stats + bonus) | reliable improvement | progeny is a new fighter, not a boost to the parents |
| **Cross-breed** (`crossBreedBeasts`) | 350 | cross-species chimera | stronger, more spectacle | `cross_species` tag, higher stakes |
| **Genetic splice** (`spliceBeastGenetics`) | 180 | +6 ATK, +2 ARM, +18 HP | largest single boost | requires **Genetic Splicing** research |
| **Sentient hybrid** (`hybridBreedSentient`) | 300 | beast × slave/heir/spouse | monstrous power + spectacle | **consumes the sentient**; a grave deed |
| **Clone** (`cloneBeast`) | 200 DA + 60 E | identical copy | reproduces a champion | −10 loyalty; requires research |
| **Expose** (chemical/genetic/radiation) | 70–130 | mutation (60% beneficial) | cheap gambit | 40% chance of a *blight* |

### Inbreeding — possible, but it rarely ends well

Breeding **closely-related** combatants (beasts, heirs) is tracked via lineage and flags the progeny **`inbred`**:

- **70% of inbred litters are *blighted*** — weakened (−4 ATK, −10 HP).
- **30% are *unstable monsters*** — stronger but flagged `monstrous`.

Both outcomes raise **spectacle** in the arena (the mob loves a freak), so inbreeding is a **horror play**: bad for combat power, good for a *Spectaculum Hybridum* payout. The game tracks `inbred` and `monstrous` as spectacle tags on every fighter.

### The spectacle economy

**Spectacle (0–100)** multiplies your prize and is scored from:

- victories (+5 each),
- `monstrous` / `inbred` / `spliced` fighters (+15 / +12 / +8),
- comical weapons (+18), humiliation gear (+20), and fitted-gear spectacle bonuses,
- cruelty (child-vs-beast, +20), child matches (+5) and Ludi Monstrorum (+12),
- good/evil balance (`|ethics| ≤ 20`, +8),
- the Imperator's attendance (+10) and the circuit tier (+2 per tier).

> **Effectiveness vs tradeoff:** spectacle is how you get *paid for being evil or absurd*. A comical rubber chicken wins you money even in defeat; a monstrous hybrid is a spectacle *asset* even if it loses. The deepest meta is to **maximise spectacle while maintaining Data Integrity** — i.e., a `monstrous` but stable fighter is strictly better than one whose power relies on volatile, unverified traits.

![The Imperial Menagerie — War-Stock Behind Iron](../src/assets/images/lore_menagerie.jpg)

---

## 4. Gambling — Expected Value & The House Edge

The core gambling loop (`enterArenaCompetition` / `runBeastBout` / tournaments) is now tied to **Stigma and Data Integrity**: A high-stakes wager acts as a high-value *data commitment*.

- **Tournament bout chance** = `playerPower / (playerPower + opponentPower)`, clamped to 8–92%. A 4-fighter bracket means roughly the square of that per-bout chance to take the whole card.
- **Win** pays purse + spectacle×4 + wager×2 + circuit + demand; **loss** pays spectacle×2 + circuit (+ farce fee for humiliation gear).
- Because win chance caps below 100% and the house always collects the entry fee, **a raw, untrained combatant is a negative-expectation bet** — the classic house edge.
- The arena UI computes `estimateTournament` live: **win chance, field power, win/loss payouts, expected return and expected net**. Positive EV means the odds and purse favour you; negative EV means the house edge is against you.
- A **trained, bred, spliced and equipped** fighter moves toward the 92% cap, making the card genuinely positive-expectation: the game rewards *preparation*, not luck.

**The three money paths, ranked by Data-Validated Expected Return:**

1. **Tournaments with a bred monster** — highest ceiling (purse + spectacle×4 + wager×2), and the spectacle multiplier pays even on a loss.
2. **The one-off Venatio bout** — steady positive EV once your combatant is trained and spliced.
3. **Comical/horror spectacle** — a guaranteed *consolation* payout (`spectacle×2`) for showing up with a rubber chicken or an inbred freak, even in defeat.

> **Debt trap:** the game punishes gambling losses. The player who bets the treasury and loses can be forced to **sell family members and slaves** to cover debt — and is branded a **Gambling Addict** (a Deeds Ledger stigma that raises Opposition).

![The Manciparius — Supplying the Ludi Serviles](../src/assets/images/lore_manciparius.jpg)

---

## 5. The Full Arena Flow (cheat-sheet)

1. **Acquire fighters** — adopt/tame beasts (Menagerie), marry for a spouse, welcome heirs, raid/buy slaves.
2. **Improve them** — train, breed, cross-breed, splice, clone, mutate. Send slaves to the Eugenicist to raise their `geneticTier`.
3. **Research the lane** — Genetic Splicing + Monstrum Forge for the freak show; Wunderwaffe Ballistics for the strategic endgame.
4. **Arm them** — martial (Gladius, Caestus, Trident & Net, Falx, Venatio Goad, Laurel) for power; comical (Rubber Chicken, Man-Dress) or humiliation (Pacifier, Diaper, Pram, Collar, Thorn Crown, Manacles) for spectacle.
5. **Read the demand** — the Imperator's current demand tells you which bracket and tags pay the extra purse. The UI shows a Switch button if you are in the wrong bracket.
6. **Check the odds** — select a fighter to see win chance, field power, payouts and expected net. Wager only when the EV is on your side.
7. **Enter the right tournament** — match the fighter to its category; keep inbred/monstrous/spliced stock for the *Spectaculum Hybridum* and *Ludi Monstrorum*.
8. **Collect** — prize + spectacle + circuit + demand; watch the crowd and the Imperator react to the Imperator's own wickedness.

See also: `docs/pets-and-beasts.md` (the beast loop), `docs/wunderwaffen-and-tech-tree.md` (the tech gates), `docs/latest-mechanics-guide.md` §8.5 (tournaments), and the Imperator temperament &amp; live commentary in `docs/latest-mechanics-guide.md`.
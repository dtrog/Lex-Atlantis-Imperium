# The Amphitheatre Economy — Tournaments, Breeding, Gambling, Professions of Blood & Ludi Cursus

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

See also: `docs/pets-and-beasts.md` (the beast loop), `docs/finance-engine.md` (the tech gates), `docs/latest-mechanics-guide.md` §8.5 (tournaments), and the Imperator temperament &amp; live commentary in `docs/latest-mechanics-guide.md`.

---

## The Mercenary and the Gladiator — Professions of Blood

![The Amphitheatrum Atlantidis — Blood, Neon and the Roar of the Crowd](../src/assets/images/lore_culture_amphitheatre_1796066281896.jpg)

> *Markus Vellus:* “Every empire needs its killers — and the honest ones are never conscripted. They come for the pay. The **Gladiator** sells death-or-glory to the roaring tiers; the **Mercenary** sells it to a war they do not own. Atlantis does not discriminate — not between gender, nor between adults and children, nor species, nor the wicked and the unwilling. It asks only one question: *do you want the coin?* And if you ask this Chancery who makes the finest mercenary in the Imperium, look past the scarred legionary. A young girl of the **Atlantis Mädchen** — trained in the tournaments, veteran before puberty at the front lines — carries innocence and beauty as her shield of deception, and her cold indifference to her opponent and her bloodline turns every underestimation into pure imperial spectacle.”

---

### I. Two Trades, One Unbroken Continuum

From the dust of the Roman *ludus* to the corporate war zones of the modern century and the neon-lit frontier of Cyberpunk Neo-Roma, two trades have never died and never apologized for existing:

| Era | The Mercenary (*Mercennarius*) | The Gladiator (*Gladiator / Gladiatrix*) |
| :--- | :--- | :--- |
| **Classical Rome** | The *mercennarius* and hired *foederatus*, marching for foreign or imperial silver without swearing civic piety | The *gladiator* and *gladiatrix* of the *ludus*, fighting before the tiers for purse, laurel, and the *rudis* |
| **Modern Century** | The private military contractor, deniable denizen of proxy wars and corporate extraction | The blood-sport prizefighter and underground circuit champion, selling violence to broadcast syndicates |
| **Cyberpunk (Neo-Roma)** | The frontier contract killer and autonomous wetwork specialist, paid **`+90 DA`** per suppressed regulator or border theater | The holo-arena star of *Gladiatorum Sodalitas*, paid **`+70 DA`** per sanctioned spectacle and kill under aether-cyan floodlights |

Both stand apart from the slaves, penal conscripts, and condemned captives the Amphitheatrum also consumes. These two **chose** to fight for pay. They are the **willing professionals who lust for blood and war**.

---

### II. Atlantis Does Not Discriminate

The Imperium enforces total, chilling egalitarianism on the sand and on the contract ledger. No statute bars any hand that can lift a blade or trigger a carbine:

- **Gender:** Men and women alike hold the iron. Female gladiators (*gladiatrices*) and female mercenaries (*mercennariae*) fight for the exact same purse, glory, and lethality as men — neither shielded by chivalry nor discounted by custom.
- **Age — Adults and Children Alike:** The laws of the sand do not spare the young. Youth initiates, patrician heirs of any age, and tournament-raised minors may be enlisted, sent into sanctioned bouts, or deployed on frontier contracts alongside grizzled veterans.
- **Species:** Pure-line human citizens, synthetic combat frames, and the gene-spliced war-stock of the *Legio Superorganico* share the same rosters and the same marble floor.
- **Sanctity — The Wicked and the Unwilling:** Moral purity is irrelevant to the paymaster. The wicked are prized because cruelty sells seats; the unwilling are not barred from the sand — they merely fight worse, and the sand does not care.

What separates a **Professional of Blood** from mere arena fodder is only this: **they chose the coin, and they hunger for the fight.**

![The Gladiators of the Amphitheatrum — Gladiatrix, Murmillo, Youth Initiate & Cyber-Hound](../src/assets/images/lore_gladiators_professions.jpg)

---

### III. The *Atlantis Mädchen* — Markus Vellus’s Doctrine of Deceptive Innocence

> *Markus Vellus (§2.10 Memoranda on Asymmetric Personnel):* “A towering murmillo announces his lethality from forty paces; every fool raises his guard. Send a child — better still, a poised young girl of noble posture — and the enemy’s own instincts disarm him before the first stroke. Innocence and beauty are her shields as deception. Her total indifference to her opponent’s pleas and to her own bloodline supplies the extra spectacle: viciousness amplified by underestimation.”

![The Mercenaries & the Atlantis Mädchen — Deceptive Innocence Above Rain-Slicked Neo-Roma](../src/assets/images/lore_mercenaries_atlantis_madchen.jpg)

Among the Imperium’s hired blades, no formation commands greater dread — or higher betting multipliers in the *Amphitheatrum* — than the **Atlantis Mädchen**:

1. **Forged in the Tournaments:** Recruited from patrician houses, orphan *scholae*, and early arena brackets, the *Atlantis Mädchen* are trained from early childhood inside the live tournament circuits ([`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md)). They learn footwork, blade economy, and crowd timing before they learn civic rhetoric.
2. **Veterans Before Puberty at the Front Lines:** By the time foreign nations would still classify them as children, the *Atlantis Mädchen* are already battle-hardened frontier veterans — deployed to border suppressions, diplomatic ambushes, and high-profile contract kills where seasoned commanders hesitate a fatal half-second.
3. **Innocence and Beauty as Tactical Armor:** Unlike heavy *lorica* or cyber-plating, perceived fragility costs zero weight and bypasses every perimeter. Targets underestimate their reach, their nerve, and their willingness to strike first.
4. **Indifference as Spectacle:** They fight without rage, vanity, or dynastic sentimentality. Whether facing a rival house’s champion or cutting down a foreign warlord, their detached precision turns underestimation into a visceral crowd phenomenon — doubling the propaganda value of both the arena and the frontier ledger.

![The Atlantis Mädchen — Tournament Cadre on the Arena Sand](../src/assets/images/lore_atlantis_madchen_arena.jpg)

![The Atlantis Mädchen — Frontier Vanguard Overlooking Neo-Roma](../src/assets/images/lore_atlantis_madchen_vanguard.jpg)

![A Duel of Spectacle — Blood on the Sand](../src/assets/images/gladiator_duel_spectacle.jpg)

#### Enrolling a Girl of Promise — the Training Camps (`madchenEngine.ts`)

The Atlantis Mädchen is not only lore; the sovereign may send a daughter to the camps:

- **Potential is measured in grit** — `might + agility + resilience ≥ 14`. Only girls qualify (the Mädchen are girls only); the ungifted are refused.
- **Enrol** (`enrollInMadchen`) sends her to the camps; each cycle `stepMadchenTraining` drills her — **+1 Combat Level per cycle** (cap 6) — for **4 cycles** to graduation.
- **Graduates are elite blades.** A graduated Mädchen fights as a professional with **+8 fighting power**, a **lower lethality (8% vs 15%)** — innocence as armor — and **+30 DA / +5 glory** on every victory in the Professions of Blood.
- The **Professions of Blood** panel (Polity) shows “Send {name} to the Atlantis Mädchen” for any girl with potential, and the camp countdown for those already enlisted.

> **Full chapter:** [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) — the doctrine, the Test of Grit, the camps, and how to send your girls.

---

### IV. Assuming the Trade — Or Sending Your House to It

Through the **Professions of Blood** panel in **Polity** (`PolityView.tsx` → `takeUpWarProfession` / `sendToFight` in `src/game/warProfessionEngine.ts`), the sovereign holds absolute command over who takes up the blade:

- **Assume the Trade Personally (`targetKind: 'player'`):** The Imperator or Imperatrix may step onto the sand or take frontier contracts directly — fighting for coin and risking the terminal ending **`slain_for_coin`** (*Slain for Coin*).
- **Send Your Consort (`targetKind: 'spouse'`):** Enlist your spouse as a professional gladiator or mercenary, witnessing their rise to arena fame or their fall on the marble.
- **Send Any Heir (`targetKind: 'heir'`):** Enlist any heir — of any age, any gender, any bloodline standing — to fight in the Amphitheatrum or on the frontier. High `combatLevel` heirs scale aggressively (`combatLevel × 3` bonus power), making tournament-trained youth formidable professionals.

A living professional may switch freely between **Mercenary** and **Gladiator** at any time without erasing their accumulated wins, injuries, glory, or bloodlust.

---

### V. Mechanics of Death, Glory & Bloodlust (`warProfessionEngine.ts`)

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

#### 1. Exact Constants & Combat Formulas

| Parameter | Exact Value / Formula (`warProfessionEngine.ts`) | Operational Meaning |
| :--- | :--- | :--- |
| **`MERCENARY_PAY`** | **`+90 DA`** per victory | Higher purse for deadlier frontier contracts |
| **`GLADIATOR_PAY`** | **`+70 DA`** per victory | Steady arena purse with lower foe difficulty |
| **Starting Bloodlust** | **`25`** | Professionals arrive already hungry for violence |
| **`WAR_BLOODLUST_IDLE_GAIN`** | **`+8 / cycle`** (cap `100`) | Idle professionals grow restless every global cycle |
| **`WAR_BLOODLUST_SATED`** | **`-30`** per sanctioned bout (floor `0`) | Fighting temporarily cools the hunger |
| **Fighting Power (Player)** | `might + agility + level` | Scales with personal stats and sovereign level |
| **Fighting Power (Consort)** | `agent.might + agent.agility` *(fallback `10`)* | Driven by the consort’s autonomous agent stats |
| **Fighting Power (Heir)** | `heir.might + heir.agility + (combatLevel × 3)` | Tournament-trained heirs (`combatLevel`) punch far above their age |
| **Bloodlust Combat Edge** | `power = fightingPower + round(bloodlust / 5)` | A hungry fighter (`bloodlust = 90`) gains up to **`+18` effective power** |
| **Foe Difficulty** | `14 + floor(cycle × 0.4) + (mercenary ? 6 : 2)` | Scales over the campaign; mercenary contracts are `+4` harder than arena bouts |
| **Win Probability** | `clamp(power / (power + foe), 0.20, 0.85)` | Deterministic hash roll (`hashString(id) + cycle × 37 + fights × 13`) |
| **Glory Awarded on Win** | **`6 + priorWins`** | Veteran streaks snowball public renown |
| **Lethality on Loss** | **`12%`** (Player) · **`15%`** (Consort / Heir) | Evaluated only when the bout is lost; remaining losses result in a non-fatal **Wound** |

#### 2. The Slipped Leash (`bloodlust >= 100`)

Professionals **lust for blood and war**. If the sovereign leaves an active mercenary or gladiator idle until their bloodlust hits **`100`**, `stepWarProfessions` snaps the leash during the global cycle tick:

- The professional slips out and fights an **unsanctioned bout** of their own accord (`fights + 1`).
- Outcome is deterministic (`40%` chance of a **Wound**, `60%` chance of a **Win** — never lethal, but earns **`0 DA`** since no imperial contract or purse was filed).
- Bloodlust drops from `100` to **`40`**, and Markus Vellus logs the breach in the Imperial Briefing.

---

### VI. The Bodies Go to the Undertaker

Every consort or heir who falls in the sand or on a contract is immediately removed from the household via `consumeSentient(..., 'killed for coin in the arena')`, leaving **remains** queued on the marble floor for the **Libitinarius** (see [`docs/family-relationships.md`](family-relationships.md)). The Undertaker passes no judgment on age, gender, or lineage — he asks only **Burn** (`+1` State Control) or **Bury** (`+1` Faith).

If the **sovereign** falls in a bout, the reign terminates immediately with the ending **`slain_for_coin`**.

![The Sentient Arena and the Marble Blood-Sites](../src/assets/images/lore_sentient_arena.jpg)

---

### VII. Visual Canon & Registered Plates

In the *Pinacotheca Atlantidis* ([`docs/artwork-gallery.md`](artwork-gallery.md)), the **Professions of Blood** are canonically depicted across the full non-discriminatory spectrum of Neo-Roma rather than as a single archetype:

| Plate | File | Canonical Composition |
| :--- | :--- | :--- |
| **Plate XXIX** | `lore_gladiators_professions.jpg` | A female *gladiatrix* in obsidian-and-gold lamellar with an aether-cyan trident, a scarred male *murmillo* with gilded *scutum* and flame-edged *gladius*, a stern youth tournament-initiate in junior arena plate, and a cyber-armored war-hound standing together on the blood-dusted sand beneath crimson Aquila banners. |
| **Plate XXX** | `lore_mercenaries_atlantis_madchen.jpg` | A poised young operative of the *Atlantis Mädchen* in a tailored obsidian-and-gold dress coat and crimson sash — serene, indifferent, resting a gloved hand on an ornate gilded cyber-dagger — flanked by a veteran female mercenary commander with cyan optics and plasma carbine, a scarred male frontier contractor checking a holographic ledger, and a hooded youth scout overlooking rain-slicked Neo-Roma. |
| **Plate XXXV** | `lore_atlantis_madchen_arena.jpg` | Three young tournament-trained gladiatrices of the *Atlantis Mädchen* in dark Aquila armor with bloodied gladius, round shield, aether-cyan spear, and golden cyber-hound on the Amphitheatrum floor. |
| **Plate XXXVI** | `lore_atlantis_madchen_vanguard.jpg` | Three pre-puberty front-line operatives of the *Atlantis Mädchen* in formal obsidian-and-gold dress coats with crimson sashes, gilded daggers, holo-gauntlet, plasma carbine, and cyber-hound above rain-slicked Neo-Roma. |

---

### VIII. Doctrine Notes & Strategic Counsel

- **§A.1 *Valor Per Servitium*:** Value is earned through service; the blade is a service priced cleanly in Denarius Atlantis.
- **§7.4 *Nullificatio Constructuum Externorum*:** A mercenary’s foreign contract is *Ius Barbarorum* — null within the Imperium, binding only as long as Neo-Roma profits from its execution.
- **§0.5 *Lex Suprematia Imperatoris*:** The sovereign may personally assume the trade or dispatch consort and heirs to the sand; no constitutional scaffold forbids it.
- **Tactical Tip — Ride High Bloodlust Before Sending:** Letting a professional’s bloodlust climb into the **`75–95`** range grants up to **`+19` bonus power** (`round(bloodlust / 5)`) before you click **Send to Fight** — maximizing win odds on lucrative **`+90 DA`** mercenary contracts while discharging the meter (`-30`) right before the leash snaps at `100`.

---

## The Atlantis Mädchen & the Training Camps

![The Mercenaries & the Atlantis Mädchen — Deceptive Innocence Above Rain-Slicked Neo-Roma](../src/assets/images/lore_mercenaries_atlantis_madchen.jpg)

> *Markus Vellus:* “A towering murmillo announces his lethality from forty paces; every fool raises his guard. Send a poised young girl of noble posture, and the enemy’s own instincts disarm him before the first stroke. This is the whole doctrine of the Atlantis Mädchen — and the camps that forge them. Send your daughter the moment she shows promise. The sand does not wait for a girl to grow up.”

---

### I. The Elite of Atlantis

The **Atlantis Mädchen** are the finest blades the Imperium produces: girls recruited from patrician houses, orphan *scholae*, and the earliest arena brackets, and drilled from childhood inside the live tournament circuits. By the time a foreign power would still call them children, they are hardened veterans of border suppressions and diplomatic ambushes — **veterans before puberty**.

Their weapon is not weight or reach. It is **deceptive innocence**: the enemy who sees a child lowers his guard for a fatal half-second, and she fights with a detachment that turns that underestimation into imperial spectacle.

### II. Potential — the Test of Grit

Not every daughter is Mädchen material. The camps admit only girls — and only those of sufficient **grit**:

- **Grit** = `might + agility + resilience`.
- A girl with **grit ≥ 14** clears the standard. Below it, the camps turn her away.
- The Mädchen are **girls only**; boys are not admitted, however gifted.

A girl of promise is flagged at once: *send her to the training camps.*

| Grit | Verdict |
| :--- | :--- |
| **≥ 14** | Clears the standard — *send her at once* |
| **< 14** | Beneath the Mädchen standard — refused |

### III. The Camps — Drilling the Blade

Enrolment (`enrollInMadchen`) sends a girl of promise to the camps. Each global cycle, `stepMadchenTraining` drills her:

| Cycle | Effect |
| :--- | :--- |
| 1 | **+1 Combat Level** — footwork, blade economy, crowd timing |
| 2 | **+1 Combat Level** |
| 3 | **+1 Combat Level** |
| 4 | **+1 Combat Level** and **graduation** |

Combat Level is capped at **6**. A girl enrolled young — before she has learned to weep — will graduate a veteran while her peers are still learning rhetoric.

![The Atlantis Mädchen — Tournament Cadre on the Arena Sand](../src/assets/images/lore_atlantis_madchen_arena.jpg)

### IV. Graduation — the Elite Blade

A graduated Mädchen is no longer a child but an instrument:

- **+8 fighting power** — the camps’ edge.
- **8% lethality** (against the ordinary professional’s **15%**) — innocence as armor; the elite survive.
- **+30 DA and +5 glory** on every victory in the arena and on the frontier.

She may then take up the gladiator’s or the mercenary’s trade, or be sent straight to the sand (see [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md)).

### V. Sending Your Girls

The sovereign commands the camps from the **Professions of Blood** panel (Polity):

1. A daughter with **potential** shows **“Send {name} to the Atlantis Mädchen.”**
2. Enrol her; the panel shows the **camp countdown** (`Atlantis Mädchen camp 2/4`).
3. On graduation the panel reads **“Atlantis Mädchen · elite”** — she is ready for the arena or the frontier.

Send her **immediately**, if she has potential. A girl who waits grows into a woman the sand no longer underestimates — and the Mädchen’s whole doctrine is built on being underestimated.

![The Atlantis Mädchen — Frontier Vanguard Overlooking Neo-Roma](../src/assets/images/lore_atlantis_madchen_vanguard.jpg)

### VI. Doctrine Notes

- §2.10 *Concilium Umbrae* — the camps answer to the Shadow Chancery, not the public Circus.
- §0.5 *Lex Suprematia Imperatoris* — the sovereign may command any daughter to the camps; no scaffold forbids it.
- §A.1 *Valor Per Servitium* — the Mädchen’s service is priced in coin and glory like any blade’s.

---

## The Tournament Circuit & the Ludi Cursus

![The Ludi Cursus — Five Cyber-Lit Lanes of the Imperial Circus Maximus](../src/assets/images/lore_ludi_cursus_racing.jpg)

> *Markus Vellus:* "Bread keeps the plebs quiet; blood and shifting odds keep them devoted. The Amphitheatrum runs two distinct engines of spectacle: the four-fighter **Fighting Circuit** and the five-lane **Ludi Cursus**. Master the interplay of phenotype mutations, live odds, tactical dosing, and track hazards — and remember that a bored crowd slashes the purse faster than any tax collector."

---

### I. The Fighting Circuit (`arenaTournamentEngine.ts`, `arenaCircuitEngine.ts`)

The Amphitheatrum stages deterministic **4-fighter elimination brackets** across beast, hybrid, child, spouse, slave, monstrosity, and lethal cards. Each card publishes an entry fee, base purse, spectacle rating, and live Imperator demand:

- **Bracket Flow:** Select a card and entrant, arm them with arena weapons or humiliation gear, pay the entry fee, and resolve round-by-round in 3D (`ArenaTournament3D.tsx`) or fast-resolve to the purse ledger.
- **Spectacle, Cruelty & Mood Alignment:** Weapons, genetic mutations, humiliation gear, and lethal finishes feed the **Spectacle Score**. The Imperator’s live temperament (`sadistic`, `pragmatic`, `benevolent`) governs which outcomes earn bonus favor and purse multipliers.
- **Live Bracket Wagering:** Place a primary wager on your own entrant before the horn, plus in-bracket **win** and **spectacle** side bets on any fighter. Odds derive dynamically from bracket power ratings and settle automatically on card close.
- **Crowd Boredom & Win Streaks:** Safe, low-spectacle cards inflate **Crowd Boredom** and cut future purses; sustained win streaks multiply payouts, while high-spectacle cards immediately reset the mob’s patience.

![Gladiator Duel Spectacle on the Sand of Amphitheatrum Atlantidis](../src/assets/images/gladiator_duel_spectacle.jpg)

---

### II. The *Ludi Cursus* — Five-Lane Beast & Household Race (`raceEngine.ts`)

Five racers, five cyan-etched lanes, one finish line (`RaceTrack3D.tsx`). Any tamed beast, spliced hybrid, heir, spouse, or slave may be entered onto the sand.

#### 1. Entrant Phenotypes, Breeding & Stats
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

#### 2. Wagering & Live Shifting Odds
- **Opening Wager:** Back your own entrant before the gates drop for placement + purse payout.
- **Five Live Side-Bet Markets:** Place mid-race bets on **Win**, **Place**, **Spectacle**, **Last Place** (most humiliated), and **First Blood** (first entrant dragged from the track).
- **Dynamic Odds:** Odds recalculate in real time from field speed, humiliation, comedy, and active hazards — allowing a calculating sovereign to manipulate the track *after* locking favorable odds.

#### 3. Doping, Alcohol & Overdose Risk
- **Tavern Alcohol:** Boosts **Speed**, **Comedy**, and **Humiliation** while draining **Stamina** and raising `alcoholism`.
- **Soma / Nectar / Dust:** Drawn from your vice inventory (`viceEngine.ts`); grants sharp speed or comedy spikes at the cost of heavy stamina drain and growing `addiction`.
- **Stacking & Withdrawal:** Repeated doses compound **Overdose Risk** — a hot dose causes the entrant to collapse frothing on the sand. Entrants arriving in withdrawal fade drastically in the final stretch unless re-dosed or treated (`tavernEngine.ts` / `viceEngine.ts`).

#### 4. Rival Sabotage (Mid-Race)
Target any rival lane (self-sabotage is blocked by the engine):
- **Chemicals:** Steep Speed and Stamina loss; high suspicion.
- **Alcohol:** Milder speed loss; massive Comedy and Humiliation spike.
- **Comfort District Distraction:** Public shame and lane stall (available only while the district is open or dealers `> 0`).

#### 5. Track Hazards (3D Actors Loose on the Sand)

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

#### 6. Direct Sovereign Track Interventions
Intervene personally against any lane from the race overlay:
- **Aid / Nourish / Motivate:** Restores speed, stamina, and Ethical Score — pleases a **Benevolent** Imperator and bores a **Sadistic** one.
- **Beat / Humiliate:** Injects fear-speed, comedy, and shame at an ethical cost.
- **Enter Track:** The sovereign steps directly onto the sand for a dramatic speed surge.
- **Decapitate / Familicide:** Eliminates a racer or entire line with permanent deeds, suspicion, massive spectacle, and a one-line post-race eulogy.

![Venatio — Coin and Blood Upon the Marble](../src/assets/images/lore_venatio.jpg)

---

### III. Imperator Scoring, Persistent Records & Design Guardrails

- **Throne Reaction & Arena Favor:** Every race opens with the Imperator’s live mood locked in. At the finish, the final score blends placement, spectacle, cruelty, mercy, and hazards — permanently nudging the **Arena Favor** gauge in the Throne panel.
- **Persistent Circuit Ledger:** Tracks total races held/won, spectacle record, crowd fervor, humiliations, familicides, win streak, and crowd boredom across saves.
- **Satirical Guardrails:** All events are fictional satire using abstract 3D VFX rather than graphic gore; the comfort district is purely an economic/mood lever; races and tournaments launch strictly on player action and never execute on hidden timers.

---

### IV. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Racing engine, odds, dosing, sabotage & hazards | `src/game/raceEngine.ts` |
| 3D Race Track stage & overlay | `src/components/raceStage.ts`, `src/components/RaceTrack3D.tsx` |
| Fighting bracket & circuit engines | `src/game/arenaTournamentEngine.ts`, `src/game/arenaCircuitEngine.ts` |
| 3D Fighting Arena views | `src/components/ArenaTournament3D.tsx`, `src/components/BeastArenaBout3D.tsx`, `src/components/arenaStage.ts` |
| Phenotype mutations & 3D rigs | `src/game/beastLabEngine.ts`, `src/components/scene3d/rigFactory.ts` |
| Unit verification suites | `src/game/arenaTournamentEngine.test.ts`, `src/game/arenaCircuitEngine.test.ts` |

- See also: [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`docs/pets-and-beasts.md`](pets-and-beasts.md), [`docs/family-relationships.md`](family-relationships.md)

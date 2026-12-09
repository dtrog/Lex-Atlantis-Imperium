# The Amphitheatre Economy — Tournaments, Breeding & Gambling

The arena is the Imperium's moneymaker and its morality. This guide explains the **tournament circuit**, the **breeding & genetics** that feed it, and the **gambling** that makes it profitable — a synthesis of real Roman institutions (*munera, venatio*) overlaid with **AI Governance, Data Sovereignty, and Synthetic Kinship**.

![Venatio](../src/assets/images/lore_venatio.svg)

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

Six tournaments, one per kind of fighter:

| Tournament | Category | Entrants | Entry | Purse | Notes |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **Venatio** | `beast_venatio` | tamed beasts | 50 | 200 | the bread-and-butter beast fight |
| **Spectaculum Hybridum** | `hybrid_spectacle` | cross-bred / spliced hybrids | 80 | 400 | highest-risk, highest-reward |
| **Ludi Pueriles** | `child_ludus` | heirs (children) | 60 | 300 | brutal, non-lethal |
| **Arena Coniugalis** | `spouse_arena` | your spouse | 70 | 350 | the consort, blooded |
| **Ludi Serviles** | `slave_ludus` | enslaved fighters | 40 | 180 | cheap volume |
| **Supplicium Cruentum** | `cruelty_match` | child vs beast | 100 | 500 | **lethal**; evil (≤ −30 ethics) only |

### How a bracket works

- A tournament is a **4-fighter single-elimination bracket**. CPU opponents are generated at **0.72–1.32× your fighter's power**, so a well-bred monster is a genuine favourite and an untrained slave a coin-flip.
- **Win chance** per bout is `playerPower / (playerPower + opponentPower)`, clamped to 8–92%. The roll is deterministic (seeded by cycle + ids), so outcomes are reproducible — but not exploitable by reloading, because the seed is the same.

### Wagering

- Side-wager **10–1000 DA** on your own fighter.
- **Win** pays `purse + spectacle×4 + wager×2`.
- **Loss** still pays `spectacle×2` — the mob pays for amusement and horror even when you lose.

> **The tradeoff:** a high wager multiplies a win but is a dead loss on defeat; the entry fee + wager are collected up front. The mathematically sensible play is to wager heavily only when your fighter's power clearly exceeds the field — i.e., **breed first, bet second**.

![The Bloodline Ledger](../src/assets/images/lore_breeding_ledger.svg)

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
- `monstrous` / `inbred` fighters (+15 / +12),
- comical weapons (+18),
- cruelty (child-vs-beast, +20) and child matches (+5),
- good/evil balance (`|ethics| ≤ 20`, +8),
- the Imperator's attendance (+10).

> **Effectiveness vs tradeoff:** spectacle is how you get *paid for being evil or absurd*. A comical rubber chicken wins you money even in defeat; a monstrous hybrid is a spectacle *asset* even if it loses. The deepest meta is to **maximise spectacle while maintaining Data Integrity** — i.e., a `monstrous` but stable fighter is strictly better than one whose power relies on volatile, unverified traits.

![The Menagerie](../src/assets/images/lore_menagerie.svg)

---

## 4. Gambling — Expected Value & The House Edge

The core gambling loop (`enterArenaCompetition` / `runBeastBout` / tournaments) is now tied to **Stigma and Data Integrity**: A high-stakes wager acts as a high-value *data commitment*.

- **Win chance** = `beastPower / 110` (capped 10–92%) in the one-off bout.
- **Win** = +wager; **loss** = −wager.
- Because win chance caps below 100% and the house always collects the entry fee, **a raw, untrained combatant is a negative-expectation bet** — the classic house edge, as their **Data Integrity Score** is too volatile to guarantee return.
- A **trained, high-loyalty combatant** (power > ~85) approaches the 92% cap, making the one-off bout genuinely positive-expectation: the game rewards *preparation*, not luck.

**The three money paths, ranked by Data-Validated Expected Return:**

1. **Tournaments with a bred monster** — highest ceiling (purse + spectacle×4 + wager×2), and the spectacle multiplier pays even on a loss.
2. **The one-off Venatio bout** — steady positive EV once your combatant is trained and spliced.
3. **Comical/horror spectacle** — a guaranteed *consolation* payout (`spectacle×2`) for showing up with a rubber chicken or an inbred freak, even in defeat.

> **Debt trap:** the game punishes gambling losses. The player who bets the treasury and loses can be forced to **sell family members and slaves** to cover debt — and is branded a **Gambling Addict** (a Deeds Ledger stigma that raises Opposition).

![The Manciparius](../src/assets/images/lore_manciparius.svg)

---

## 5. The Full Arena Flow (cheat-sheet)

1. **Acquire fighters** — adopt/tame beasts (Menagerie), marry for a spouse, welcome heirs, raid/buy slaves.
2. **Improve them** — train, breed, cross-breed, splice, clone, mutate.
3. **Arm them** — comical (Rubber Chicken, Man-Dress) for spectacle, or martial (Gladius, Caestus, Trident & Net, Falx) for power.
4. **Enter the right tournament** — match the fighter to its category; keep inbred/monstrous stock for the *Spectaculum Hybridum*.
5. **Wager** what you can afford to lose; **skip-to-end** if the 3D bout drags.
6. **Collect** — prize + spectacle; watch the crowd and the Imperator react to the Imperator's own wickedness.

See also: `docs/pets-and-beasts.md` (the beast loop), `docs/latest-mechanics-guide.md` §8.5 (tournaments), and the Imperator temperament &amp; live commentary in `docs/latest-mechanics-guide.md`.
<EOF>
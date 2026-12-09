# Pets, War-Beasts, *Venatio* & the *Legio Superorganico*

> **Codex Classification:** Volumen 9999 (*Amphitheatrum Atlantidis*) · Volumen XIV (*Anima Imperii*) · Menagerie, Splicing & Arena Beasts  
> **Principium:** *"Atlantidem intrando, pugnare debes."* — §9999.9999 *(Even the Menagerie fights, breeds, and pays tribute to the Throne.)*  
> **Archival Seal:** *Catalogued by the Chancery of Markus Vellus, Magister Umbrae (§2.10), with the Imperial Beastmaster*

![The Beastmaster — Standing Beside a Bred War-Beast on the Arena Sand](../src/assets/images/lore_beastmaster.jpg)

> *Markus Vellus:* "Citizens adopt a Molossian hound for sentiment; sovereigns breed twenty-five bloodlines — from Caspian panthers to Colchian drakes — to win 6×5 sieges, harvest Venatio purses, and muster the *Legio Superorganico*. Keep them fed and loyal, or watch your household grieve before the mob even cheers."

> **In-game guide.** The Imperium's bestiary is both a battlefield asset and a blood-sport economy. This document covers the full loop: finding and taming beasts, training and breeding them, fighting with them, gambling on the sand — and, when the sovereign is dark enough, the forbidden extension that sends *people* into the arena instead.

---

## 1. Finding & Acquiring Beasts

Beasts live in the **Imperial Menagerie** (Polity → Lineage tab → "Imperial Menagerie: Pets & Wild Beasts"). Four **starter / classic** beasts are available from the outset:

| Beast | Species | Origin | Cost | HP · ATK · ARM · MOV | Ability |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Brutus** | Molossian War Hound | Pet (pre-tamed) | 65 DA | 46 · 14 · 3 · 3 | *Beast Maul* |
| **Nox** | Caspian Arena Panther | Wild Beast | 145 DA | 54 · 19 · 2 · 4 | *Beast Pounce* |
| **Lupa** | Alpine Dire Wolf | Wild Beast | 120 DA | 62 · 16 · 4 · 3 | *Beast Maul* |
| **Aquila** | Imperial Hunting Falcon | Pet | 95 DA | 38 · 15 · 1 · 4 | *Beast Swoop* |

- **Pets** (hound, falcon) begin tamed or are adopted for their cost.
- **Wild Beasts** (panther, wolf) must be **tamed** — pay the cost, gain +10 loyalty, and set it as your **active companion**.
- The active beast deploys as a controllable ally on every battlefield (sieges, brawls, Gladiator Games) and is treated as an NPC ally once deployed.

### The full menagerie (25 beasts in all)

Beyond the four classic starters, the roster spans three further bloodlines — **the animal kingdom**, **lycanthropy**, and **myth** — for **25 beasts total** (`lifeSimEngine.ts`), each carrying one of six abilities (Ferocious Maul, Shadow Pounce, Talon Swoop, Goring Charge, Venom Spit, Scorching Roar).

| Bloodline | Beasts |
| :--- | :--- |
| **Classic Imperium** | Brutus (Molossian Hound), Nox (Caspian Panther), Lupa (Alpine Dire Wolf), Aquila (Hunting Falcon) |
| **Animal kingdom** | Nemean War Lion, Bengal War-Tiger, Cave Bear, Polar Bear, Armoured Rhinoceros, War Elephant, Saltwater Crocodile, Giant Boar, Imperial Eagle, Black Mamba |
| **Lycanthropy** | The Half-Turned (Lycan Thrall), Fenrir (Werewolf Alpha), Berserk (Werebear), The Pale Ghoul (Lycan Ghoul) |
| **Myth & fiction** | Gryphon (Griffin), Vermithrax (Wyvern), Cockatrice (Basilisk), Chimera, Lernaean (Hydra), Ignis (Phoenix), Colchis (Colchian Drake) |

Costs run from 130 DA (mamba/ghoul) up to 450 DA (the Colchian Drake); the mythic and lycanthrope beasts hit hardest but are the hardest to tame (low starting loyalty).

**Tame / Deploy:** `adoptOrTameBeast` — tames an untamed beast (costs its DA price) and activates it; re-clicking a tamed beast simply makes it active. `toggleActiveBeast(null)` stands it down.

---

## 2. Training

A tamed beast can be driven through the Imperial Venatio drills (`trainBeast`):

- **Cost:** 50 DA per session.
- **Gain:** +1 ATK, +2 max HP, +6 loyalty.
- **Caps:** ATK 32, max HP 130.
- Higher loyalty makes the beast more reliable in combat and improves its gambling odds.

Training is the cheapest way to turn a 65-DA hound into a battlefield veteran — but returns diminish as the caps approach.

---

## 3. Breeding

Two **tamed** beasts may be bred (`breedBeasts`):

- **Cost:** 250 DA.
- **Result:** a new tamed **hybrid progeny** with:
  - max HP = average of parents + 4 (cap 130)
  - ATK = average of parents + 2 (cap 32)
  - ARM = average of parents
  - MOV = the faster parent's movement
- The progeny inherits one parent's ability and starts at 70 loyalty.

Breeding lets you stack the slow, tanky wolf with the fast, deadly panther into a single superior war-beast. The parents are not consumed.

---

## 4. Fighting

Beasts participate on three fronts:

1. **Battlefield deployment** — the active beast fights alongside the hero, AI companion, and allied NPCs in any combat encounter (sieges, assassinations, brawls).
2. **Gladiator Games / the Amphitheatrum** — enter the arena alongside your beast against Murmillones, Retiarii, and wild Caspian lions. Each victory grants XP, income, Dominance, and +Brawling.
3. **Arena competitions & gambling** — see §5.

A beast's `beastPower` rating (used for odds) is: `ATK × 2 + maxHP ÷ 4 + ARM × 2 + loyalty ÷ 5`.

---

## 5. Gambling & Competitions

You may enter a tamed beast in an **arena competition** and wager on the outcome (`enterArenaCompetition`):

- **Wager:** 10–500 DA (clamped).
- **Win chance:** `beastPower / 110`, clamped to 10–92%.
- **Win:** you gain the wager, +5 loyalty, and +1 Gladiator win.
- **Loss:** you lose the wager, and the beast loses 10 loyalty.

The outcome is deterministic from the campaign cycle, the beast's power, and the stake — so a well-trained, high-loyalty beast is a genuine positive-expectation investment, while a raw wild beast is a coin-flip at best.

---

## 6. The Evil Extension — the Sentient Arena

When the sovereign is **evil enough** (ethical score **≤ −30**), a slave, child, or spouse may be sent into the arena in a beast's place (`enterSentientInArena`):

- **Wager:** 10–500 DA.
- **Survival:** only a ~30% seeded chance of surviving the arena.
- **If they survive:** they are a spectacle (+2 Dominance) and you gain your wager.
- **If they die:** the crowd is sated, and the house takes **double** the wager (+4 Dominance).
- **Always:** −20 ethics, +5 Tyranny, and a **Deeds Ledger brand** — *"Executioner"* (for a slave/spouse) or *"Child Killer"* (for an heir).

The victim is **removed from your campaign** — a slave leaves the work force, an heir leaves the dynasty, a spouse leaves the household. This is a terminal, irreversible act; there is no recovery.

> *"The beast that fights for you is an asset. The person who fights for you is coin."*

---

## 6.5 Ludi & Tournaments — the Amphitheatrum Circuit

Beyond one-off bouts, the Amphitheatrum runs **structured tournaments** (`arenaTournamentEngine.ts`), one for each kind of fighter:

| Tournament | `ArenaCategory` | Eligible fighters | Entry | Purse |
| --- | --- | --- | --- | --- |
| **Venatio** | `beast_venatio` | tamed beasts (not hybrids) | 50 | 200 |
| **Spectaculum Hybridum** | `hybrid_spectacle` | spliced / cross-bred hybrids | 80 | 400 |
| **Ludi Pueriles** | `child_ludus` | heirs (children) | 60 | 300 |
| **Arena Coniugalis** | `spouse_arena` | your spouse | 70 | 350 |
| **Ludi Serviles** | `slave_ludus` | enslaved citizens & barbarians | 40 | 180 |
| **Supplicium Cruentum** | `cruelty_match` | child vs a starved beast (lethal; evil only) | 100 | 500 |

- **Brackets:** four fighters, single-elimination. CPU opponents are rolled around your fighter's power (0.72–1.32×), so a bred monster is a genuine favourite while an untrained slave is a coin-flip.
- **Wagering:** 10–1000 DA side-wager. A win pays `purse + spectacle×4 + wager×2`; a loss still pays `spectacle×2` — the crowd buys amusement and horror even in defeat.
- **Spectacle (0–100)** is scored from victories, monstrous/inbred fighters, comical arms, cruelty, child matches, the Imperium's love of balance (`|ethics| ≤ 20`), and the Imperator's presence — and it multiplies your prize.
- **The Imperator attends** on a ~35% seeded chance and adds +10 spectacle.

### Prizes for every sin
Winning is not the only payout. Spectacle rewards **winning**, **amusement** (comical arms), **cruelty** (child-vs-beast), **sheer horror** (monstrously bred or inbred creatures), and **heroism** (a good sovereign winning before the crowd, +6 ethics).

### Arena weapons (`ARENA_WEAPONS`)
Buy once, equip to any fighter (`arenaArmory` / `arenaWeaponLoadouts`):
- **Comical:** Ceremonial Rubber Chicken (40 DA), The Man-Dress (50 DA) — no combat power, big spectacle.
- **Martial:** Arena Gladius (80), Weighted Caestus (90), Retiarius Trident & Net (110), Dacian Falx (130) — power for the sand.

### Deeper breeding = better (or worse) fighters
- Bred **hybrids** (cross-species or sentient-spliced) fight in their own Spectaculum.
- Deep-bred lines (**generation ≥ 2**) are **inbred**; **generation ≥ 3** or spliced stock is **monstrous** — both tag the fighter and inflate spectacle (and horror).
- The **Supplicium Cruentum** is terminal for a losing child: they are consumed from the dynasty and branded *Child Killer*.

---

## 7. Branding & Consequence

- Training and breeding are clean (no deed).
- Gambling on beasts is clean.
- Sending a **sentient** into the arena is a major unethical deed: **Executioner** (−15, slave/spouse) or **Child Killer** (−40, heir), feeding Notoriety → Opposition.

---

## 7.5 The Beast Laboratory — Arms, Exposures & Modification

The menagerie now houses a full laboratory (`beastLabEngine.ts`) for turning a wild beast into an arena monster.

### Arming
Fit one of four attachments to a tamed beast:

| Arm | Cost | Effect |
| :--- | :--- | :--- |
| **Iron Fang Implants** | 60 DA | +3 ATK |
| **Spiked Barding** | 90 DA | +3 ARM, +4 HP |
| **Promethium Claws** | 120 DA | +5 ATK |
| **Aether Harness** | 140 DA | +2 ATK, +2 ARM, +10 HP |

Each beast can bear several arms; each is a permanent stat boost.

### Exposure & mutation
Expose a beast to **Chemical Bath** (70 DA), **Radioactive Exposure** (110 DA), or **Genetic Modification** (130 DA):
- **~60% chance** of a beneficial mutation (+4 ATK, +1 ARM, +12 HP);
- otherwise a **blight** (−3 ATK, −1 ARM, −10 HP) — a *worse* offspring, but still fit to fight.
- Both outcomes are recorded in the beast's `mutations` list and change its **3D appearance**.

### Cross-species breeding
**Cross-Breed** (350 DA) two tamed beasts into a **chimera** with:
- averaged-plus stats (a lucky roll adds +6 HP and +3 ATK);
- inherited mutations plus `cross_species`;
- `generation` = highest parent generation + 1;
- a distinct 3D colour palette.

### Selling & trading
Beasts can be **sold** for `cost × 0.8 + power × 2 + mutations × 40` DA, or **traded** to a foreign nation for `cost × 0.9 + power × 2 + mutations × 50` DA plus goodwill. You cannot sell or trade your *active* battle companion — stand it down first.

### Visual appearance
`beastAppearance(beast)` derives the 3D rig's **fur, barding and eye colours** from species and mutations: radioactive → toxic green, genetic → violet, cross-species → gold, otherwise a seeded natural brown. So mutated beasts *look* different in the 3D arena.

### The 3D breeding laboratory
The **3D Lab** button on any tamed beast opens a live **3D breeding view** (`BeastBreeding3D`): two parent beasts circle and mingle in the aether-vat pens, a genetic bloom erupts (a shockwave ring), and the **progeny rises out of the vats** — coloured to match the parents' actual `beastAppearance` palettes.

### The 3D arena bout
**3D Arena Bout** (100 DA) runs an autonomous, animated fight (`BeastArenaBout3D`): your beast and an arena champion charge, clash with VFX, and the loser collapses — visualized with the articulated `scene3d` beasts. A win pays **2× the wager + 40 DA**; a loss costs the wager.

### Genetic splicing (scientific research)
Research the **Genetic Splicing** technology (340 DA + 90 energy) in the **War Table → Research Tech Tree** window, then **Splice Genetics** (180 DA) on any tamed beast to guarantee a strong, *reliable* upgrade: **+6 ATK, +2 ARM, +18 HP** and +8 loyalty, adding the `genetic_splice` mutation. (Genetic Splicing has no prerequisite, so it can be researched directly from the tree.)

### Sentient hybrid breeding — the deepest depravity
With **Genetic Splicing** researched, a beast may be **hybrid-bred with a slave, child, or spouse** (300 DA). The research is the only prerequisite — the Sovereign may be of any alignment — but the act itself is a grave deed that always stains the soul:

- The **sentient is consumed** — removed from the work force, the dynasty, or the household permanently.
- The product is a **Sentient Hybrid** beast with the beast's stats (+8 HP, +3 ATK, +1 ARM), the `sentient_hybrid` and `cross_species` mutations, and a generation increase.
- It always costs **−18 ethics, +5 Tyranny**, and brands the player **"Eugenicist"** (or **"Child Killer"** for a child) on the Deeds Ledger.

Both modifications show up in the beast's **3D appearance** (the sentient-hybrid palette differs from a natural beast).

### Cloning & the Legio Superorganico
Bred and mutated war-stock can be **cloned** (`cloneBeast`: 200 DA + 60 energy, requires Genetic Splicing) into identical copies — an army of monsters.

Those bred (generation ≥ 1) or mutated beasts form the **Legio Superorganico**. Its **strength** is the summed `beastPower` of every legion-ready beast (`computeLegioStrength`). From the **War Table**, you may **unleash** the Legio on any non-subjugated nation (`deployLegioSuperorganico`):

- **Unleash Fear** — −stability, +doctrine spread, +Tyranny. The monsters are **consumed** in the terror.
- **Unleash Destruction** — heavy −stability and −regulatory grip, +Dominance, +Tyranny. If the legion's strength ≥ 150 and the nation is broken (stability ≤ 20), **the nation is subjugated**.
- Both count as a major deed ("Executioner") and cost the whole committed legion.

So the pipeline is: **breed / clone → mutate → commit to the Legio → unleash on a nation for fear or conquest.**

### Starvation & cannibalism
The Legio must be fed. Each cycle (`stepLegioHunger`) it consumes **3 food per beast** from the granary; if the granary cannot feed it, **hunger rises (+15)**, and if it cannot be fed the monsters turn feral.

- **Feed (Granary)** — 40 food → hunger −35. Keeps the Legio tame.
- **Feed on Prisoners** — devours a captive from the Torture Dungeon → hunger −45, a **cannibalism** deed, +Tyranny.
- **Feed on Civilians** — releases the Legio on a foreign nation's populace → hunger −50, heavy −stability / −regulatory grip, +Dominance, a **familicide** deed. A feral Legio does **1.6×** the damage.
- **Release Feral Legio** (hunger ≥ 80) — the starved legion breaks loose, devouring a nation's people: −30 stability, −22 grip, and **subjugates** it if it breaks (stability ≤ 15). The entire legion is spent in the feeding.

A starving Legio is therefore both a threat to your own food supply and a weapon you can deliberately starve into a cannibal horde.

### Beasts in the torture dungeon
The bred and mutated war-stock is not only for the battlefield. In the **Torture Dungeon**, a tamed beast may be **loosed upon a prisoner** (`beastInterrogation`): the beast's attack power, mutations and generation all raise the terror factor, so a bred/mutated monster breaks a captive far faster than any interrogator — extracting more Denarii in intelligence. The prisoner is always broken, the beast gains +6 loyalty from the savagery, and you are branded a **"Torturer"**.

---

## 8. Code Reference

| Concern | File |
| :--- | :--- |
| Beast data & taming | `src/game/lifeSimEngine.ts` (`createInitialBeasts`, `adoptOrTameBeast`, `toggleActiveBeast`) |
| Training, breeding, gambling, sentient arena | `src/game/beastArenaEngine.ts` (`trainBeast`, `breedBeasts`, `enterArenaCompetition`, `enterSentientInArena`, `beastPower`) |
| Laboratoire: arms, exposures, cross-breed, sell/trade, 3D bout, appearance | `src/game/beastLabEngine.ts` (`armBeast`, `exposeBeast`, `crossBreedBeasts`, `sellBeast`, `tradeBeast`, `runBeastBout`, `beastAppearance`) |
| 3D beast bout visualization | `src/components/BeastArenaBout3D.tsx` |
| Beast combat deployment | `src/game/combatEngine.ts` (activeBeast as an allied unit) |
| Menagerie UI | `src/components/PolityView.tsx` (Imperial Menagerie) |
| Tests | `src/game/beastArenaEngine.test.ts` |

---

## 9. Imperial Artwork Plates

Five hand-inked imperial lore plates accompany the venatio, beast laboratory, and *Legio Superorganico* systems:

![The Beastmaster](../src/assets/images/lore_beastmaster.jpg)
*The Imperator beside a bred war-beast on the arena sand.*

![The Imperial Menagerie](../src/assets/images/lore_menagerie.jpg)
*The Imperial Menagerie pens, hounds and panthers behind iron.*

![Venatio](../src/assets/images/lore_venatio.jpg)
*A Venatio board — coin and blood on the marble.*

![Legio Superorganico](../src/assets/images/lore_legio.jpg)
*Bred, mutated, and cloned war-stock mustered for strategic warfare.*

![The Sentient Arena](../src/assets/images/lore_sentient_arena.jpg)
*The forbidden spectacle: a prisoner driven into the sand, seen only from behind.*

- See also: [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`docs/tournament-circuit-and-racing.md`](tournament-circuit-and-racing.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md)

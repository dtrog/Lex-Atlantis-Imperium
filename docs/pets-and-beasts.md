# Pets, War-Beasts, *Venatio* & the *Legio Superorganico*

> **Codex Classification:** Volumen 9999 (*Amphitheatrum Atlantidis*) · Volumen XIV (*Anima Imperii*) · Menagerie, Splicing & Arena Beasts  
> **Principium:** *"Atlantidem intrando, pugnare debes."* — §9999.9999 *(Even the Menagerie fights, breeds, and pays tribute to the Throne.)*  
> **Archival Seal:** *Catalogued by the Chancery of Markus Vellus, Magister Umbrae (§2.10), with the Imperial Beastmaster*

![The Beastmaster — Standing Beside a Bred War-Beast on the Arena Sand](../src/assets/images/lore_beastmaster.jpg)

> *Markus Vellus:* "Sentimental citizens adopt a Molossian hound for companionship; sovereigns breed twenty-five bloodlines — from Caspian panthers to Colchian drakes — to dominate 6×5 sieges, harvest *Venatio* purses, break prisoners in the dungeon, and muster the *Legio Superorganico*. Keep the beasts fed and loyal, or turn their hunger outward as a cannibal avalanche upon foreign provinces."

---

## I. The Imperial Menagerie — Twenty-Five Bloodlines

![The Imperial Menagerie — War-Stock Behind Iron](../src/assets/images/lore_menagerie.jpg)

Beasts reside in **Polity → Lineage → Imperial Menagerie** (`lifeSimEngine.ts`). Four classic beasts stand ready from Cycle 1, anchored within a full roster of **25 beasts** across four bloodlines — each bearing one of six tactical abilities (*Ferocious Maul*, *Shadow Pounce*, *Talon Swoop*, *Goring Charge*, *Venom Spit*, *Scorching Roar*):

| Beast | Species | Origin | Cost | HP · ATK · ARM · MOV | Ability |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **Brutus** | Molossian War Hound | Pet (pre-tamed) | `65 DA` | `46 · 14 · 3 · 3` | *Beast Maul* |
| **Nox** | Caspian Arena Panther | Wild Beast | `145 DA` | `54 · 19 · 2 · 4` | *Beast Pounce* |
| **Lupa** | Alpine Dire Wolf | Wild Beast | `120 DA` | `62 · 16 · 4 · 3` | *Beast Maul* |
| **Aquila** | Imperial Hunting Falcon | Pet | `95 DA` | `38 · 15 · 1 · 4` | *Beast Swoop* |

| Bloodline | Full Roster (`25` Beasts) |
| :--- | :--- |
| **Classic Imperium** | Brutus (Molossian Hound), Nox (Caspian Panther), Lupa (Alpine Dire Wolf), Aquila (Hunting Falcon) |
| **Animal Kingdom** | Nemean War Lion, Bengal War-Tiger, Cave Bear, Polar Bear, Armoured Rhinoceros, War Elephant, Saltwater Crocodile, Giant Boar, Imperial Eagle, Black Mamba |
| **Lycanthropy** | The Half-Turned (Lycan Thrall), Fenrir (Werewolf Alpha), Berserk (Werebear), The Pale Ghoul (Lycan Ghoul) |
| **Myth & Legend** | Gryphon (Griffin), Vermithrax (Wyvern), Cockatrice (Basilisk), Chimera, Lernaean (Hydra), Ignis (Phoenix), Colchis (Colchian Drake) |

- **Pricing & Taming (`adoptOrTameBeast`):** Costs scale from `130 DA` (mamba/ghoul) to `450 DA` (Colchian Drake). Wild, mythic, and lycanthrope stock hit hardest while starting at lower loyalty. Paying the DA cost tames/adopts the beast (`+10` loyalty on wild taming) and deploys it as your **active battle companion** (`toggleActiveBeast(null)` stands it down).

---

## II. Training & Selective Breeding (`beastArenaEngine.ts`)

- **Training (`trainBeast`):** **`50 DA`** per drill → **`+1 ATK`**, **`+2 max HP`**, **`+6 loyalty`** (capped at `32 ATK`, `130 max HP`). Turns an inexpensive hound into a dependable flanker and raises gambling power.
- **Selective Breeding (`breedBeasts`):** **`250 DA`** for two tamed beasts → spawns a new tamed **hybrid progeny** without consuming the parents:
  - `maxHP = avg(parents) + 4` (cap `130`) · `ATK = avg(parents) + 2` (cap `32`) · `ARM = avg(parents)` · `MOV = max(parents)`.
  - Inherits one parent’s combat ability and begins at **`70` loyalty**.

---

## III. Battlefield Deployment & Power Rating

Active tamed beasts deploy alongside your Sovereign, AI Companion, and Ally across every 6×5 tactical siege, assassination, and brawl. A beast’s **`beastPower`** rating (`ATK × 2 + maxHP ÷ 4 + ARM × 2 + loyalty ÷ 5`) governs all one-off *Venatio* odds and *Legio Superorganico* strength.

---

## IV. *Venatio* Competitions & Wagering

![Venatio — Coin and Blood Upon the Marble](../src/assets/images/lore_venatio.jpg)

Enter any tamed beast in a one-off **arena competition** (`enterArenaCompetition`):
- **Wager:** `10–500 DA` (clamped).
- **Win Chance:** `beastPower / 110`, clamped to **`10–92%`**, computed deterministically from cycle, power, and stake.
- **Outcome:** Victory pays the wager, `+5` loyalty, and `+1` Gladiator win; defeat forfeits the wager and costs `−10` loyalty.

> For the full **12-card Fighting Circuit** (*Venatio*, *Spectaculum Hybridum*, *Ludi Monstrorum*, *Supplicium Cruentum*, *Supplicium Gallinaceum*, *Ludi Asyli*, *Ludi Unterkind*), humiliation gear, inbreeding math, and the five-lane ***Ludi Cursus*** racing engine, consult [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md).

---

## V. The Sentient Arena & Deeds Branding

![The Sentient Arena — The Forbidden Spectacle Under §9999.9999](../src/assets/images/lore_sentient_arena.jpg)

Under **§0.5 (*Lex Suprematia Imperatoris*)**, no moral gate restricts the arena sand (`enterSentientInArena` in `beastArenaEngine.ts`): **any sovereign** — principled or ruthless — may dispatch a slave, heir, or spouse into a beast bout for a **`10–500 DA`** wager:

- **Survival:** Only a `~30%` seeded chance of surviving the sand.
- **Payout:** Survival yields the wager and **`+2%` Dominance**; death satiates the tiers, paying **double the wager** and **`+4%` Dominance**.
- **Permanent Consequences:** Always applies **`−20` Ethical Score**, **`+5` Tyranny**, permanently removes the victim from the workforce, dynasty, or household, queues remains for the *Libitinarius*, and inscribes **`Executioner`** (slave/spouse) or **`Child Killer`** (heir) into the Deeds Ledger (feeding Notoriety → Opposition).

> *"The beast that fights for you is an asset. The person who fights for you is coin."*

---

## VI. The Beast Laboratory — Arms, Exposure, Splicing & Sentient Hybrids (`beastLabEngine.ts`)

### 1. Beast Arming (`armBeast`)
Fit any combination of four permanent cyber-gladiatorial attachments onto a tamed beast:

| Arm | Cost | Permanent Bonus |
| :--- | :---: | :--- |
| **Iron Fang Implants** | `60 DA` | `+3 ATK` |
| **Spiked Barding** | `90 DA` | `+3 ARM`, `+4 HP` |
| **Promethium Claws** | `120 DA` | `+5 ATK` |
| **Aether Harness** | `140 DA` | `+2 ATK`, `+2 ARM`, `+10 HP` |

### 2. Chemical, Radioactive & Genetic Exposure (`exposeBeast`)
Subject a beast to **Chemical Bath** (`70 DA`), **Radioactive Exposure** (`110 DA`), or **Genetic Modification** (`130 DA`):
- **`~60%` chance** of a beneficial mutation (`+4 ATK`, `+1 ARM`, `+12 HP`); **`~40%` chance** of a *blight* (`−3 ATK`, `−1 ARM`, `−10 HP`).
- Both outcomes record in `beast.mutations` and immediately alter the beast’s **3D appearance**.

### 3. Cross-Species Breeding, Trade & 3D Set-Pieces
- **Cross-Breed (`crossBreedBeasts`, `350 DA`):** Fuses two tamed beasts into a **chimera** with averaged-plus stats (`+6 HP` and `+3 ATK` on a favorable roll), inherited mutations + `cross_species`, incremented `generation`, and a gilded 3D palette.
- **Sell & Trade:** Stand down a beast from active battle to **sell** (`cost × 0.8 + power × 2 + mutations × 40` DA) or **trade** to a foreign nation (`cost × 0.9 + power × 2 + mutations × 50` DA + goodwill).
- **Visual Appearance & 3D Lab/Bout (`beastAppearance`, `BeastBreeding3D`, `BeastArenaBout3D.tsx`):** Mutations shift 3D fur, barding, and eye palettes (radioactive → toxic green, genetic → violet, cross-species → gold). **3D Lab** animates two parents mingling in aether vats until the newborn chimera rises; **3D Arena Bout** (`100 DA`) stages an animated charge-and-clash duel paying `2× wager + 40 DA` on victory.

### 4. Genetic Splicing & Sentient Hybridization
- **Genetic Splicing (`spliceBeastGenetics`, `180 DA`):** Unlocked directly by researching **Genetic Splicing** (`340 DA + 90 Energy` in the Vivarium tech lane, zero prior prerequisite). Guarantees **`+6 ATK`**, **`+2 ARM`**, **`+18 HP`**, **`+8` loyalty**, and `genetic_splice`.
- **Sentient Hybrid Breeding (`hybridBreedSentient`, `300 DA`):** Once **Genetic Splicing** is researched, any sovereign may splice a tamed beast with a **slave, heir, or spouse**. The sentient is **permanently consumed**; the progeny emerges as a **Sentient Hybrid** (`+8 HP`, `+3 ATK`, `+1 ARM`, `sentient_hybrid` + `cross_species`, incremented generation, unique 3D palette), while branding the sovereign **`Eugenicist`** (or **`Child Killer`**) at `−18` Ethics and `+5` Tyranny.

### 5. Beasts in the Torture Dungeon (`beastInterrogation`)
Any tamed beast may be loosed upon a dungeon prisoner: attack power, mutations, and generation scale the terror factor, breaking captives far faster than human interrogators for richer Denarii intelligence, `+6` beast loyalty, and a **`Torturer`** brand.

---

## VII. Cloning, the *Legio Superorganico* & Hunger Doctrine

![Legio Superorganico — Bred, Mutated, and Cloned War-Stock Unleashed](../src/assets/images/lore_legio.jpg)

### 1. Cloning & Strategic Deployment
With **Genetic Splicing** researched, **clone** (`cloneBeast`: `200 DA + 60 Energy`) any bred or mutated champion into identical shock-copies. Every bred (`generation ≥ 1`) or mutated beast joins the ***Legio Superorganico***, whose summed `beastPower` (`computeLegioStrength`) can be unleashed from the **War Table** (`deployLegioSuperorganico`) against any non-subjugated nation:

- **Unleash Fear:** Slashes stability, surges doctrine spread, raises Tyranny, and consumes the committed monsters.
- **Unleash Destruction:** Inflicts heavy stability and regulatory-grip collapse plus Dominance and Tyranny. If Legio strength `≥ 150` and target stability drops to `≤ 20`, **the nation is subjugated immediately**. Both deployments record an **`Executioner`** deed.

### 2. Starvation, Feral Rampage & Cannibalism (`stepLegioHunger`)
Every global cycle, the Legio consumes **`3 food per beast`** from your granary. Shortfalls raise **hunger (`+15`)**, pushing the swarm toward a feral state:

- **Feed (Granary):** `40 food` → `−35` hunger.
- **Feed on Prisoners:** Devours a dungeon captive → `−45` hunger, **`cannibalism`** deed, `+Tyranny`.
- **Feed on Civilians:** Releases the Legio onto a foreign populace → `−50` hunger, severe stability/grip damage, `+Dominance`, **`familicide`** deed (**`1.6×`** devastation when feral).
- **Release Feral Legio (`hunger ≥ 80`):** The starved monsters break loose across a foreign capital (`−30` stability, `−22` grip, **subjugates** if stability hits `≤ 15`), spending the entire legion in the feeding.

---

## VIII. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Beast roster (`25` bloodlines), adoption & taming | `src/game/lifeSimEngine.ts` |
| Training, breeding, *Venatio* gambling & Sentient Arena | `src/game/beastArenaEngine.ts` |
| Beast Lab arms, exposures, cross-breed, splicing, cloning & *Legio* | `src/game/beastLabEngine.ts` |
| 3D Menagerie Zoo, Breeding Lab & Arena Bout views | `src/components/BeastZoo3D.tsx`, `src/components/BeastBreeding3D.tsx`, `src/components/BeastArenaBout3D.tsx` |
| Combat deployment & Polity Menagerie UI | `src/game/combatEngine.ts`, `src/components/PolityView.tsx` |
| Unit verification suite | `src/game/beastArenaEngine.test.ts` |

- See also: [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md), [`docs/family-relationships.md`](family-relationships.md), [`docs/finance-engine.md`](finance-engine.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md)

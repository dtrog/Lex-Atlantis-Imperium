# Pets, War-Beasts, 3D Combat Allies & the *Legio Superorganico*

> **Codex Classification:** Volumen 9999 (*Volumen Ultima Initii*) · Volumen XIV (*Anima Imperii*) · Menagerie, Splicing & Arena Beasts
> **Principium:** *"Atlantidem intrando, pugnare debes."* — §9999.9999 *(Even the Menagerie fights in 3D AP Combat, breeds in the Gene-Vats, and pays tribute to the Throne.)*
> **Archival Seal:** *Catalogued by the Chancery of Markus Vellus, Magister Umbrae (§2.10), with the Imperial Beastmaster*

![The Beastmaster — Standing Beside a Bred War-Beast on the Arena Sand](../src/assets/images/lore_beastmaster.jpg)

> *Markus Vellus:* "Sentimental citizens adopt a Molossian hound for companionship; sovereigns breed twenty-five bloodlines — from Caspian panthers to Colchian drakes — to fight directly alongside them inside **3D Turn-Based AP Combat (`CombatArena3D`)**, break prisoners in the dungeon, race in *Ludi Cursus*, and muster the *Legio Superorganico*. Keep the beasts fed and loyal, or turn their hunger outward as a cannibal avalanche upon foreign provinces."

---

## I. The Imperial Menagerie — 25 War-Beasts (4 bloodlines) & 2D+3D Presentation

![The Imperial Menagerie — War-Stock Behind Iron](../src/assets/images/lore_menagerie.jpg)

Beasts reside in **Polity → Arena & Menagerie** (`lifeSimEngine.ts`). Every Menagerie card displays **both** a bespoke 2D beast portrait (`getCharacterPortrait('beast', { species })`) and a live 3D rig (`<CharacterStage3D kind="beast" />` with mutation-aware fur, barding, horns, mane, and eye colors). Four classic beasts stand ready within a full roster of **25 beasts** across four bloodlines — each bearing one of six tactical abilities (*Ferocious Maul*, *Shadow Pounce*, *Aquila Talon Swoop*, *Goring Charge*, *Venom Spit*, *Scorching Roar*); the roster table below names the four classics' abilities explicitly, while the other 21 entries carry species names only:

| Beast | Species | Origin | Cost | HP · ATK · ARM · MOV | Ability |
| :--- | :--- | :--- | :---: | :---: | :--- |
| **Brutus** | Molossian War Hound | Pet (pre-tamed) | `65 DA` | `46 · 14 · 3 · 3` | *Ferocious Maul* |
| **Nox** | Caspian Arena Panther | Wild Beast | `145 DA` | `54 · 19 · 2 · 4` | *Shadow Pounce* |
| **Lupa** | Alpine Dire Wolf | Wild Beast | `120 DA` | `62 · 16 · 4 · 3` | *Ferocious Maul* |
| **Aquila** | Imperial Hunting Falcon | Pet | `95 DA` | `38 · 15 · 1 · 4` | *Aquila Talon Swoop* |

![Imperial Arena Lion — Cyber-Barded War-Stock](../src/assets/images/portrait_beast_lion.jpg)

![Household Molossian War Hound](../src/assets/images/portrait_beast_hound.jpg)

![Shadow Panther of the Menagerie](../src/assets/images/portrait_beast_panther.jpg)

![Frontier Dire Wolf](../src/assets/images/portrait_beast_wolf.jpg)

| Bloodline | Full Roster (`25` Beasts) |
| :--- | :--- |
| **Classic Imperium** | Brutus (Molossian Hound), Nox (Caspian Panther), Lupa (Alpine Dire Wolf), Aquila (Hunting Falcon) |
| **Animal Kingdom** | Nemean War Lion, Bengal War-Tiger, Cave Bear, Polar Bear, Armoured Rhinoceros, War Elephant, Saltwater Crocodile, Giant Boar, Imperial Eagle, Black Mamba |
| **Lycanthropy** | The Half-Turned (Lycan Thrall), Fenrir (Werewolf Alpha), Berserk (Werebear), The Pale Ghoul (Lycan Ghoul) |
| **Myth & Legend** | Gryphon (Griffin), Vermithrax (Wyvern), Cockatrice (Basilisk), Chimera, Lernaean (Hydra), Ignis (Phoenix), Colchis (Colchian Drake) |

- **Pricing & Taming (`adoptOrTameBeast`):** The four classic roster entries span `65–145 DA` — two house pets (Molossian Hound `65 DA`, Imperial Hunting Falcon `95 DA`) and two wild classics (Caspian Panther `145 DA`, Alpine Dire Wolf `120 DA`) — while wild, mythic, and lycanthrope stock scales from `120 DA` (Dire Wolf) through `130 DA` (Black Mamba) to `450 DA` (Colchian Drake). Wild, mythic, and lycanthrope stock hit hardest while starting at lower loyalty. Paying the DA cost tames/adopts the beast (`+10` loyalty on first taming) and deploys it as your **active battle companion** (`toggleActiveBeast(null)` stands it down).

---

## II. Training & Selective Breeding (`beastArenaEngine.ts`)

- **Training (`trainBeast`):** **`50 DA`** per drill → **`+1 ATK`**, **`+2 max HP`**, **`+6 loyalty`** (capped at `32 ATK`, `130 max HP`). Training only caps the *gain*: a spliced or exposed beast already above those caps keeps its hard-won stats. Turns an inexpensive hound into a lethal AP flanker inside `CombatArena3D`.
- **Selective Breeding (`breedBeasts`):** **`250 DA`** for two tamed beasts → spawns a new tamed **hybrid progeny** without consuming the parents:
  - `maxHP = avg(parents) + 4` (cap `130`) · `ATK = avg(parents) + 2` (cap `32`) · `ARM = avg(parents)` · `MOV = max(parents)`.
  - Inherits one parent’s combat ability and begins at **`70` loyalty**. The progeny carries an incremented `generation`, so selectively bred hybrids qualify as bred stock for cloning (`generation ≥ 1`) and *Legio Superorganico* membership.
- **Related breeding:** Closely related stock produces the `inbred` tag: **`70%` blighted** (`−4 ATK`, `−10 HP`) and **`30%` unstable monsters** (stronger, with `monstrous`), altering both 3D appearance and *Ludi Cursus* spectacle.

---

## III. AP-Controlled 3D Battlefield Deployment (`CombatArena3D`)

![Venatio — War-Beasts Fighting Alongside the Sovereign](../src/assets/images/lore_venatio.jpg)

Non-AP auto-resolved beast bouts and instant-roll gambling buttons are retired. Instead, your **active tamed beast** deploys directly as an **AP-controlled 3D squad unit** (`pet_<id>`) alongside your Sovereign, AI Companion, and Enlisted Ally across **all five `CombatArena3D` mission types** (*Regula Octava*, *Alley Brawl*, *Gladiator Games*, *Imperial Siege*, and *Assassination*):

- **3D Rig & Mutation Parity:** `CombatArena3D` maps each beast to its true 3D rig (`arena_lion`, `household_hound`, `panther`, `dire_wolf`) tinted by `beastAppearance(beast)` (mutations, horns, mane, radioactive/genetic/cross-species emissives) and displays its 2D portrait + AP pips on the squad bar.
- **Autonomous AP Tactics:** the beast deploys as an NPC-controlled squad unit — it spends its own Action Points each turn, closes to range, and fires its combat ability automatically, while your sovereign repositions to flank for **`+35%` Flanking Strike**. Its live attack and max HP are recomputed at deployment from training, splicing, exposure, fitted arena gear, and combat-XP levels.
- **Beast Power Rating:** A beast’s **`beastPower`** (`ATK × 2 + maxHP ÷ 4 + ARM × 2 + loyalty ÷ 5`) governs *Legio Superorganico* strength, market resale value, and *Ludi Cursus* track power ([`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md)).

---

## IV. The Beast Laboratory — Arms, Exposure, Splicing & Sentient Hybrids (`beastLabEngine.ts`)

### 1. Beast Arming (`armBeast`)
Fit any combination of four permanent cyber-gladiatorial attachments onto a tamed beast:

| Arm | Cost | Permanent Bonus |
| :--- | :---: | :--- |
| **Iron Fang Implants** | `60 DA` | `+3 ATK` |
| **Spiked Barding** | `90 DA` | `+3 ARM`, `+4 HP` |
| **Promethium Claws** | `120 DA` | `+5 ATK` |
| **Aether Harness** | `140 DA` | `+2 ATK`, `+2 ARM`, `+10 HP` |

Fittings are permanent and never reduce a beast's existing stats; a spliced beast above the arming caps simply keeps its superior numbers.

### 2. Chemical, Radioactive & Genetic Exposure (`exposeBeast`)
Subject a beast to **Chemical Bath** (`70 DA`), **Radioactive Exposure** (`110 DA`), or **Genetic Modification** (`130 DA`):
- **`~60%` chance** of a beneficial mutation (`+4 ATK`, `+1 ARM`, `+12 HP`); **`~40%` chance** of a *blight* (`−3 ATK`, `−1 ARM`, `−10 HP`).
- Both outcomes record in `beast.mutations` and immediately alter the beast’s **3D appearance** in `CharacterStage3D`, `BeastZoo3D`, and `CombatArena3D`. Bonuses never claw back stats already above the exposure caps; blights still apply their full penalty.

### 3. Cross-Species Breeding, Trade & 3D Set-Pieces
- **Cross-Breed (`crossBreedBeasts`, `350 DA`):** Fuses two tamed beasts into a **chimera** with averaged-plus stats (`+6 HP` and `+3 ATK`, or `+10 HP` and `+5 ATK` on a favorable roll), inherited mutations + `cross_species`, incremented `generation`, and a gilded 3D palette.
- **Sell & Trade:** Stand down a beast from active battle to **sell** (`cost × 0.8 + power × 2 + mutations × 40` DA) or **trade** to a foreign nation (`cost × 0.9 + power × 2 + mutations × 50` DA + goodwill).
- **Visual Appearance & 3D Zoo / Breeding Lab (`beastAppearance`, `BeastBreeding3D`, `BeastZoo3D`):** Mutations shift 3D fur, barding, and eye palettes (radioactive → toxic green, genetic → violet, cross-species → gold). **3D Breeding Lab** animates two parents mingling in aether vats until the newborn chimera rises; **3D Menagerie Zoo** exhibits up to six live-colored beasts in their pens.

### 4. Genetic Splicing & Sentient Hybridization
- **Genetic Splicing (`spliceBeastGenetics`, `180 DA`):** Unlocked directly by researching **Genetic Splicing** (`340 DA + 90 Energy` in the Vivarium tech lane, zero prior prerequisite). Guarantees **`+6 ATK`**, **`+2 ARM`**, **`+18 HP`**, **`+8` loyalty**, and `genetic_splice`; bonuses never reduce stats a beast already has above the splice caps.
- **Sentient Hybrid Breeding (`hybridBreedSentient`, `300 DA`):** Once **Genetic Splicing** is researched, any sovereign may splice a tamed beast with a **slave, heir, or spouse**. The sentient is **permanently consumed**; the progeny emerges as a **Sentient Hybrid** (`+8 HP`, `+3 ATK`, `+1 ARM`, `sentient_hybrid` + `cross_species`, incremented generation, gilded hybrid palette), while branding the sovereign **`Eugenicist`** (or **`Child Killer`**) at `−18` Ethics and `+5` Tyranny.

### 5. Beasts in the Torture Dungeon (`beastInterrogation`)
Any tamed beast may be loosed upon a dungeon prisoner: attack power, mutations, and generation scale the terror factor, breaking captives far faster than human interrogators for richer Denarii intelligence, `+6` beast loyalty, and a **`Torturer`** brand.

---

## V. Cloning, the *Legio Superorganico* & Hunger Doctrine

![Legio Superorganico — Bred, Mutated, and Cloned War-Stock Unleashed](../src/assets/images/lore_legio.jpg)

### 1. Cloning & Strategic Deployment
With **Genetic Splicing** researched, **clone** (`cloneBeast`: `200 DA + 60 Energy`) any **bred** (`generation ≥ 1`) or **mutated** champion into a shock-copy; plain wild stock cannot be cloned. The copy is identical in stats, arms and mutations but begins at **`−10` loyalty**. Every bred (`generation ≥ 1`) or mutated beast joins the ***Legio Superorganico***, whose summed `beastPower` (`computeLegioStrength`) can be unleashed from the **War Table** (`deployLegioSuperorganico`, gated to `hegemon` when `legioStrength > 0`) against any non-subjugated nation:

- **Unleash Fear:** Slashes stability, surges doctrine spread, raises Tyranny, and consumes the committed monsters.
- **Unleash Destruction:** Inflicts heavy stability and regulatory-grip collapse plus Dominance and Tyranny. If Legio strength `≥ 150` and target stability drops to `≤ 20`, **the nation is subjugated immediately**. Both deployments record an **`Executioner`** deed.

### 2. Starvation, Feral Rampage & Cannibalism (`stepLegioHunger`)
Every global cycle, the Legio consumes **`3 food per beast`** from your granary. Shortfalls raise **hunger (`+15`)**, pushing the swarm toward a feral state:

- **Feed (Granary):** `40 food` → `−35` hunger.
- **Feed on Prisoners:** Devours a dungeon captive → `−45` hunger, cannibalism (recorded as a **`harsh_punishment`** deed, **`Executioner`** brand), `+Tyranny`.
- **Feed on Civilians:** Releases the Legio onto a foreign populace → `−50` hunger, severe stability/grip damage, `+Dominance`, **`familicide`** deed (**`1.6×`** devastation when feral).
- **Release Feral Legio (`hunger ≥ 80`):** The starved monsters break loose across a foreign capital (`−30` stability, `−22` grip, **subjugates** if stability hits `≤ 15`), spending the entire legion in the feeding.

---

## VI. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Beast roster (`25` bloodlines), adoption & taming | `src/game/lifeSimEngine.ts` |
| Training, selective breeding & `beastPower` | `src/game/beastArenaEngine.ts` |
| Beast Lab arms, exposures, cross-breed, splicing, cloning & *Legio* | `src/game/beastLabEngine.ts` |
| 3D Menagerie Zoo, Breeding Lab & CharacterStage3D | `src/components/BeastZoo3D.tsx`, `src/components/BeastBreeding3D.tsx`, `src/components/CharacterStage3D.tsx` |
| AP-Only 3D Combat deployment & Polity Menagerie UI | `src/game/combatEngine.ts`, `src/components/CombatArena3D.tsx`, `src/components/PolityView.tsx` |
| Unit verification suites | `src/game/beastArenaEngine.test.ts`, `src/game/beastLabEngine.test.ts` |

- See also: [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md), [`docs/family-relationships.md`](family-relationships.md), [`docs/finance-engine.md`](finance-engine.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md)

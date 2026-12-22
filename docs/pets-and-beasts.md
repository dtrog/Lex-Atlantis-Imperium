# Pets, War-Beasts, 3D Combat Allies & the *Legio Superorganico*

> **Codex Classification:** Volumen 9999 (*Volumen Ultima Initii*) · Volumen XIV (*Anima Imperii*) · Menagerie, Splicing & Arena Beasts
> **Principium:** *"Atlantidem intrando, pugnare debes."* — §9999.9999 *(Even the Menagerie fights in 3D Combat — auto-fought in the Amphitheatrum, AP-commanded outside it — breeds in the Gene-Vats, and pays tribute to the Throne.)*
> **Archival Seal:** *Catalogued by the Chancery of Markus Vellus, Magister Umbrae (§2.10), with the Imperial Beastmaster*

![The Beastmaster — Standing Beside a Bred War-Beast on the Arena Sand](../src/assets/images/lore_beastmaster.jpg)

> *Markus Vellus:* "Sentimental citizens adopt a Molossian hound for companionship; sovereigns breed twenty-five bloodlines — from Caspian panthers to Colchian drakes — to fight directly alongside them inside **`CombatArena3D`**: auto-fighting arena allies in the Amphitheatrum's real-time show, and AP-controlled squad units in the non-arena turn-based missions. They break prisoners in the dungeon, race in *Ludi Cursus*, and muster the *Legio Superorganico*. Keep the beasts fed and loyal, or turn their hunger outward as a cannibal avalanche upon foreign provinces."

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

### The Keeper's Ledger — the Menagerie simplified

**Polity → Arena → Imperial Menagerie** (`data-testid="arena-menagerie"`) presents each of the 25 beast cards with **one primary action** and, once the beast is tamed, **one `Manage` disclosure** — the flat per-beast chip row is gone. The primary CTA is unchanged: `Adopt / Tame (<cost> DA)` for wild stock, `Deploy in 3D Battle` for a tamed beast that is not active, and `Active 3D Combat Companion` for the active beast (disabled while active, or when the purse is short). The header, the **3D Zoo** button and the 2D portrait + live `CharacterStage3D` rig on every card are untouched.

On a tamed beast the toggle `data-testid="menagerie-manage-<id>"` (`Manage`, `aria-expanded`, `aria-controls="menagerie-actions-<id>"`) starts **collapsed**, and the drawer is **single-open**: opening one beast closes the previous one, and clicking the open toggle again closes every drawer. The open drawer (`id`/`data-testid="menagerie-actions-<id>"`, a `role="region"` with `aria-label="<beast name> actions"`) holds the same actions as before under **three grouped headings**, each rendered only when it has at least one action:

| Group (`role="group"`) | Actions — unchanged labels, costs, disabled rules, titles, handlers and testids |
| :--- | :--- |
| **Train & Gear** | `Train (50 DA)`, `Arm: Iron Fang (60 DA)`, `3D Lab` |
| **War-Stock** | `Breed w/ <partner> (250 DA)` and `Cross-Breed (350 DA)` (with another tamed beast); `Splice Genetics (180 DA)` (Genetic Splicing); `Clone (200 DA + 60 E)` (hegemon, bred/mutated stock only, with its reason title); the five `Experiment: <name> (<cost> DA)` strain buttons (`data-testid="beast-experiment-<id>"`, ✓ once borne); `Chemical Bath (70 DA)`, `Gene-Mod (130 DA)`, `Radiation (110 DA)` (hegemon); and `Hybrid w/ Slave\|Heir\|Spouse: <name> (300 DA)` (Genetic Splicing) |
| **The House's Justice** | `Sell` (inactive beasts only), `Exile`, `Arena`, `Terminate Before Family` (with a spouse), `Trade to <nation>` (inactive, with a non-subjugated nation) |

Collapsed actions are **unmounted**, not merely hidden: a collapsed tamed card carries at most **two** buttons (primary + `Manage`), an untamed card only its primary, and a drawer's actions exist only while it is open — any script or test must open `Manage` before querying an action chip. The change is presentation-only: no cost, stat, unlock, mutation, handler or save rule changes, and the five Experimental Strains are preserved.

---

## II. Training & Selective Breeding (`beastArenaEngine.ts`)

- **Training (`trainBeast`):** **`50 DA`** per drill → **`+1 ATK`**, **`+2 max HP`**, **`+6 loyalty`** (capped at `32 ATK`, `130 max HP`). Training only caps the *gain*: a spliced or exposed beast already above those caps keeps its hard-won stats. Turns an inexpensive hound into a lethal AP flanker inside `CombatArena3D`.
- **Selective Breeding (`breedBeasts`):** **`250 DA`** for two tamed beasts → spawns a new tamed **hybrid progeny** without consuming the parents:
  - `maxHP = avg(parents) + 4` (cap `130`) · `ATK = avg(parents) + 2` (cap `32`) · `ARM = avg(parents)` · `MOV = max(parents)`.
  - Inherits one parent’s combat ability and begins at **`70` loyalty**. The progeny carries an incremented `generation`, so selectively bred hybrids qualify as bred stock for cloning (`generation ≥ 1`) and *Legio Superorganico* membership.
- **Related breeding:** Stock sharing ancestry (same parent lineage, tracked by generation) produces the `inbred` tag: **`70%` blighted** (`−4 ATK`, `−10 HP`) and **`30%` unstable monsters** (stronger, with `monstrous`), altering both 3D appearance and *Ludi Cursus* spectacle.

---

## III. 3D Battlefield Deployment — Auto-Fighting Arena Allies & AP Non-Arena Units (`CombatArena3D`)

![Venatio — War-Beasts Fighting Alongside the Sovereign](../src/assets/images/lore_venatio.jpg)

Non-AP auto-resolved beast bouts and instant-roll gambling buttons are retired. Instead, your **active tamed beast** deploys directly as a 3D squad unit (`pet_<id>`) alongside your Sovereign, AI Companion, and Enlisted Ally — but the rules depend on where it fights. The Amphitheatrum has **one** 3D battle style: a **real-time, auto-resolved show** in which the player commands no AP and no turns. So:

- **On the arena sand (real-time show):** in every `gladiator_games` card — house *Munera*, **Spectator Sands**, the household *Venatio*, patron/finale cards and the rest — the beast joins the **auto-fought spectacle** (`arenaShow.ts`), choosing targets and striking on its own like every other unit. The player watches, may pause/speed/camera, intervene and bet the live book; there is no AP bar, *End Turn* or tile command. See [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) §II.0.
- **Outside the arena (turn-based AP):** only in the four non-arena mission types (*Regula Octava*, *Alley Brawl*, *Imperial Siege*, *Assassination*) is the beast an **AP-controlled squad unit** in `CombatArena3D`'s 3D turn-based loop.
- **3D Rig & Mutation Parity:** `CombatArena3D` maps beasts onto four animal rigs (`arena_lion`, `household_hound`, `panther`, `dire_wolf`; unmapped species fall back to the hound) tinted by `beastAppearance(beast)` (mutations, horns, mane, radioactive/genetic/cross-species emissives) and displays its 2D portrait (with AP pips on the non-arena squad bar).
- **Autonomous AP Tactics (non-arena missions only):** the beast deploys as an NPC-controlled squad unit — it spends its own Action Points each turn, closes to range, and fires its combat ability automatically, while your sovereign repositions to flank for **`+35%` Flanking Strike**. Its live attack and max HP are recomputed at deployment from training, splicing, exposure, fitted arena gear, and combat-XP levels.
- **Beast Power Rating:** A beast’s **`beastPower`** (`round(ATK × 2 + maxHP ÷ 4 + ARM × 2 + loyalty ÷ 5)`) governs *Legio Superorganico* strength and market resale value. *Ludi Cursus* track power does **not** use it: race speed/stamina derive from attack, move range, armor, generation, mutations, and gear (`raceEngine.ts`).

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

Fittings are permanent and never reduce a beast's existing stats; a spliced beast above the arming caps simply keeps its superior numbers. Arming caps stats at **`40 ATK` / `12 ARM`**; exposure is a **60%** beneficial mutation (**`+4 ATK` / `+1 ARM`**, capped at the same `40`/`12`) with a **40%** backlash (**`−3 ATK` / `−1 ARM`**); splicing caps at `45 ATK` / `14 ARM` / `170 HP`.

### 2. Chemical, Radioactive & Genetic Exposure (`exposeBeast`)
Subject a beast to **Chemical Bath** (`70 DA`), **Radioactive Exposure** (`110 DA`), or **Genetic Modification** (`130 DA`):
- **`~60%` chance** of a beneficial mutation (`+4 ATK`, `+1 ARM`, `+12 HP`); **`~40%` chance** of a *blight* (`−3 ATK`, `−1 ARM`, `−10 HP`).
- Both outcomes record in `beast.mutations` and immediately alter the beast’s **3D appearance** in `CharacterStage3D`, `BeastZoo3D`, and `CombatArena3D`. Bonuses never claw back stats already above the exposure caps; blights still apply their full penalty.

### 3. Cross-Species Breeding, Trade & 3D Set-Pieces
- **Cross-Breed (`crossBreedBeasts`, `350 DA`):** Fuses two tamed beasts into a **chimera** with averaged-plus stats (`+6 HP` and `+3 ATK`, or `+10 HP` and `+5 ATK` on a favorable roll), inherited mutations + `cross_species`, incremented `generation`, and a gilded 3D palette.
- **Sell & Trade:** Stand down a beast from active battle to **sell** (`cost × 0.8 + power × 2 + mutations × 40` DA) or **trade** to a foreign nation (`cost × 0.9 + power × 2 + mutations × 50` DA + goodwill). Vat-grown stock is war-stock, not capital: a clone (`cloneOf`) resells for at most **`200 DA`** and no foreign court will trade for it; a clone of a clone keeps the founding beast's identity, so provenance cannot be laundered.
- **Visual Appearance & 3D Zoo / Breeding Lab (`beastAppearance`, `BeastBreeding3D`, `BeastZoo3D`):** Mutations shift 3D fur, barding, and eye palettes (radioactive → toxic green, genetic → violet, cross-species → gold). **3D Breeding Lab** animates two parents mingling in aether vats until the newborn chimera rises (Wave 43 adds a rim light, a pulsing summoning sigil, glowing vat cores/caps and a strain name on the Progeny overlay); **3D Menagerie Zoo** exhibits up to six live-colored beasts in their pens (Wave 43 adds a marble colonnade, warm pen lanterns, pulsing strain aura rings and a slow camera drift).

### 3b. Experimental Strains — named genetic experiments (Wave 43)
`EXPERIMENTAL_STRAINS` in `beastLabEngine.ts` defines five named, visually distinct experiments, each run through **`runBeastExperiment(campaign, beastId, strainId)`**. A strain requires a **tamed** beast, costs its listed Dinarii (refused with the campaign returned unchanged if the purse is short), and can be attempted **once per strain per beast** — a second attempt reads `already bears` that strain. On success the strain tag `strain_<id>` is written to `beast.mutations` (so it also makes the beast legion-ready and survives cross-breeding and cloning), stats climb through `applyStatDelta` without clawing back spliced stock already above the ceilings (`45 ATK` / `14 ARM` / `170 HP`), and `beastStrainOf(beast)` / `getBeastStrain(id)` expose the strain. `beastAppearance` adds the strain palette (fur, barding, eye, emissive, scale), its phenotype flags and `strainId`/`strainName`, which `CharacterStage3D`, `BeastBreeding3D`, `BeastZoo3D`, `CombatArena3D` and `RaceTrack3D` thread into the 3D beast rig (`buildArticulatedBeast`: extra horn pairs, `extra_eye`, `spine_spike`/`shoulder_spike`, `tusk`, `bone_plate`/`brow_plate`, `mandible`/`mandible_tip` and an asymmetric torso/head). In **Polity → Arena → Menagerie** each tamed beast card prints its strain badge and, inside its `Manage` → **War-Stock** drawer (see §I, *The Keeper's Ledger*), one `Experiment: <name> (<cost> DA)` button per strain (`beast-experiment-<id>`), disabled once the beast bears that strain or the purse is short.

| Strain | Cost | Stat bonus (caps 45 ATK / 14 ARM / 170 HP) | Phenotype |
| :--- | ---: | :--- | :--- |
| **Crimson Colossus** (`crimson_colossus`) | `260 DA` | `+7 ATK`, `+2 ARM`, `+30 HP` | Blood-red giant: 4 horns, mane, bone plates, spine/shoulder spikes, `+18%` scale |
| **Void Oracle** (`void_oracle`) | `300 DA` | `+4 ATK`, `+1 ARM`, `+18 HP` | Violet aether glow: 6 extra eyes, mandibles, `0.35` asymmetry, emissive `0.9` |
| **Gilded Behemoth** (`gilded_behemoth`) | `340 DA` | `+5 ATK`, `+3 ARM`, `+36 HP` | Gilt-plated brute: 2 horns, mane, ivory tusks, bone plates, `+22%` scale |
| **Carrion Maw** (`carrion_maw`) | `220 DA` | `+8 ATK`, `+0 ARM`, `+14 HP` | Hunched scavenger: mandibles, tusks, spikes, `0.2` asymmetry, sickly green eyes |
| **Chitin Warden** (`chitin_warden`) | `250 DA` | `+3 ATK`, `+4 ARM`, `+24 HP` | Armoured hive-guardian: bone/chitin plates, horns, spikes |

### 4. Genetic Splicing & Sentient Hybridization
- **Genetic Splicing (`spliceBeastGenetics`, `180 DA`):** Unlocked directly by researching **Genetic Splicing** (`340 DA + 90 Energy` in the Vivarium tech lane, zero prior prerequisite). Guarantees **`+6 ATK`**, **`+2 ARM`**, **`+18 HP`**, **`+8` loyalty**, and `genetic_splice`; bonuses never reduce stats a beast already has above the splice caps.
- **Sentient Hybrid Breeding (`hybridBreedSentient`, `300 DA`):** Once **Genetic Splicing** is researched, any sovereign may splice a tamed beast with a **slave, heir, or spouse**. The sentient is **permanently consumed**; the progeny emerges as a **Sentient Hybrid** (`+8 HP`, `+3 ATK`, `+1 ARM`, `sentient_hybrid` + `cross_species`, incremented generation, gilded hybrid palette), while branding the sovereign **`Eugenicist`** — or **`Child Killer`** when the consumed sentient is an heir — at the applied, clamped `−18` Ethics (only `−5` at Ethics −95; `0` at −100) and `+5` Tyranny. The act returns the applied `cost`, `ethicsDelta` and `tyrannyDelta` from the clamped before/after, and leaves one body in `remains` for the Libitinarius (`cause: gene-vat splice on the slab`); `crossBreedBeasts` returns its applied `350 DA` `cost` and leaves no remains. The theatre ledger reads those returned values, never literals.
- **The Eugenecist's Frankenstein (`EugenicsExperiment3D`, Wave 11):** every `Hybrid w/ Slave`, `Hybrid w/ Heir`, `Hybrid w/ Spouse` and `Cross-Breed` now opens a full-screen gothic operating theatre before the ledger returns. The deterministic engine has already resolved the splice (the sentient is consumed; the hybrid/chimera is in `pets`), and the cinematic stages the act in four real-time beats — **THE BINDING** (2.4 s → **THE TRANSFUSION**), **THE FALLEN** at 5.0 s and **THE PROGENY** at 7.6 s — using the **Magister Generis** office GLB as operator, the parents (or the seated victim) in the room, a violet portal ring, tesla coils, gene-vats, a marble slab, and a raised shroud. At THE FALLEN the **`eugenics-fallen-card`** names the sacrificed sentient and its role (slave / heir / spouse) with the line *“Aelia the Bound is consumed — the body feeds the splice.”*; at THE PROGENY the **`eugenics-progeny-card`** names the newborn (`Sentient Hybrid (Brutus × Aelia)` or `Chimera Brutus/Nox`). Beast × beast cross-breeding shows **no fallen card** — no sentient is spent. At THE PROGENY the fallen card remains on stage as an **IN MEMORIAM** memorial, its line in the past tense (*“Consumed on the slab. The beast's seed took what remained.”*). The overlay is locked until birth (`eugenics-close` disabled, “The operation is in progress…”), then releases with **Leave the Theatre**. It calls no engine and writes no save: the state visible behind it is the real result. E2E: `tests/e2e/eugenics-cinematic.mjs`; captures `docs/screenshots/eugenics-fallen-live.png`, `eugenics-progeny-live.png`.

- **Pets of the Domus (`domusPets.ts`, Wave 12):** tamed companions (Brutus the Molossian Hound from the start; any other beast once tamed) now sit under **Polity → Household hub → Affairs → Pets of the Domus** (`data-testid="domus-pets"`). Every pet row shows name, loyalty, attack and its last dose; `Serve Alcohol` (`data-testid="domus-pet-serve-<id>"`, disabled when `tavernState.stock` is 0) pours one tavern stock, adds a regular and gives `+4` loyalty. `Dose Soma / Nectar / Dust` (`data-testid="domus-pet-dose-<id>-<substance>"`, shown only while the vice stock is positive) spends one stock and applies: Soma `+5` loyalty; Nectar `+7` loyalty; Dust `+1` attack, `−3` loyalty, and records `{substance, cycle}` in the pet's new optional `dosed` history (last 8). Refusals (untamed beast, no tavern, empty cellar, no stock) leave the campaign untouched. Tests: `src/game/domusPets.test.ts` (5).
### 5. Beasts in the Torture Dungeon (`beastInterrogation`)
Any tamed beast may be loosed upon a dungeon prisoner: attack power, mutations, and generation scale the terror factor, breaking captives far faster than human interrogators for richer Denarii intelligence, `+6` beast loyalty, and a **`Torturer`** brand. The act is coercive: it also queues a deferred **Atrocity Debt** (severity `infoValue`, `+15` if the beast is bred or mutated) that settles as Opposition (`round(severity / 4)`) plus Imperial Suspicion (`round(severity / 10)`).

---

## V. Cloning, the *Legio Superorganico* & Hunger Doctrine

![Legio Superorganico — Bred, Mutated, and Cloned War-Stock Unleashed](../src/assets/images/lore_legio.jpg)

### 1. Cloning & Strategic Deployment
With **Genetic Splicing** researched, **clone** (`cloneBeast`: `200 DA + 60 Energy`) any **bred** (`generation ≥ 1`) or **mutated** champion into a shock-copy; plain wild stock cannot be cloned. The copy is identical in stats, arms and mutations but begins at **`−10` loyalty**. Every bred (`generation ≥ 1`) or mutated beast joins the ***Legio Superorganico***, whose summed `beastPower` (`computeLegioStrength`) can be unleashed from the **War Table** (`deployLegioSuperorganico`, gated to `hegemon` when `legioStrength > 0`) against any non-subjugated nation:

- **Unleash Fear:** stability loss `min(22, round(strength / 5))`, half of the grip loss `min(26, round(strength / 4))`, `+18` doctrine spread, `+3` Dominance, `+4` Tyranny, and the committed monsters are consumed. **Unleash Destruction:** stability loss `min(38, round(strength / 3))`, full grip loss, `+10` doctrine, `+8` Dominance, `+8` Tyranny — and subjugates when `strength ≥ 150` and the resulting stability `≤ 20`.
- **Unleash Destruction:** Inflicts heavy stability and regulatory-grip collapse plus Dominance and Tyranny. If Legio strength `≥ 150` and target stability drops to `≤ 20`, **the nation is subjugated immediately**. Both deployments record an **`Executioner`** deed.

### 2. Starvation, Feral Rampage & Cannibalism (`stepLegioHunger`)
Every global cycle, the Legio consumes **`3 food per beast`** from your granary. Hunger is a clamped `0–100` meter; shortfalls raise it by **`+15`**, pushing the swarm toward a feral state:

- **Feed (Granary):** `40 food` → `−35` hunger.
- **Feed on Prisoners:** Devours a dungeon captive → `−45` hunger, cannibalism (recorded as a **`harsh_punishment`** deed, **`Executioner`** brand), `+Tyranny`.
- **Feed on Civilians:** Releases the Legio onto a foreign populace → `−50` hunger, severe stability/grip damage, `+Dominance`, **`familicide`** deed (**`1.6×`** devastation when feral).
- **Release Feral Legio (`hunger ≥ 80`):** The starved monsters break loose across a foreign capital (`−30` stability, `−22` grip, **subjugates** if stability hits `≤ 15`), spending the entire legion in the feeding.

---

## V.5 The Complete Menagerie — 25 Bloodlines (`lifeSimEngine.ts`)

The four classics carry named abilities in §I; every other entry is listed here with its cost, origin, and stat block (ability selection follows the six-ability roster above at deployment).

| Beast | Origin | Cost (DA) | HP | ATK | ARM | MOV |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| Brutus (Molossian War Hound) | Pet | 65 | 46 | 14 | 3 | 3 |
| Nox (Caspian Arena Panther) | Wild Beast | 145 | 54 | 19 | 2 | 4 |
| Lupa (Alpine Dire Wolf) | Wild Beast | 120 | 62 | 16 | 4 | 3 |
| Aquila (Imperial Hunting Falcon) | Pet | 95 | 38 | 15 | 1 | 4 |
| Leo (Nemean War Lion) | Wild Beast | 180 | 70 | 20 | 4 | 3 |
| Shere (Bengal War-Tiger) | Wild Beast | 200 | 66 | 23 | 2 | 4 |
| Bjorn (Cave Bear) | Wild Beast | 190 | 96 | 18 | 6 | 2 |
| Ursa (Polar Bear) | Wild Beast | 185 | 90 | 19 | 5 | 2 |
| Rhin (Armoured Rhinoceros) | Wild Beast | 220 | 110 | 22 | 7 | 2 |
| Hanno (War Elephant) | Wild Beast | 280 | 140 | 26 | 8 | 2 |
| Sobek (Saltwater Crocodile) | Wild Beast | 170 | 84 | 21 | 6 | 2 |
| Aper (Giant Boar) | Wild Beast | 150 | 72 | 19 | 4 | 3 |
| Jupiter (Imperial Eagle) | Pet | 160 | 44 | 18 | 1 | 5 |
| Nox (Black Mamba) | Wild Beast | 130 | 40 | 17 | 1 | 4 |
| The Half-Turned (Lycan Thrall) | Wild Beast | 160 | 74 | 21 | 3 | 3 |
| Fenrir (Werewolf Alpha) | Wild Beast | 260 | 92 | 27 | 4 | 4 |
| Berserk (Werebear) | Wild Beast | 280 | 126 | 24 | 7 | 2 |
| The Pale Ghoul (Lycan Ghoul) | Wild Beast | 140 | 58 | 18 | 2 | 4 |
| Gryphon (Griffin) | Wild Beast | 300 | 82 | 25 | 4 | 5 |
| Vermithrax (Wyvern) | Wild Beast | 320 | 96 | 28 | 5 | 4 |
| Cockatrice (Basilisk) | Wild Beast | 340 | 70 | 26 | 3 | 3 |
| Chimera (Lion/Goat/Serpent) | Wild Beast | 360 | 104 | 30 | 5 | 3 |
| Lernaean (Hydra) | Wild Beast | 380 | 132 | 27 | 6 | 2 |
| Ignis (Phoenix) | Pet | 400 | 78 | 28 | 2 | 5 |
| Colchis (Colchian Drake) | Wild Beast | 450 | 150 | 34 | 8 | 3 |

## VI. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Beast roster (`25` bloodlines), adoption & taming | `src/game/lifeSimEngine.ts` |
| Training, selective breeding & `beastPower` | `src/game/beastArenaEngine.ts` |
| Beast Lab arms, exposures, cross-breed, splicing, cloning & *Legio* | `src/game/beastLabEngine.ts` |
| 3D Menagerie Zoo, Breeding Lab, Frankenstein operating theatre & CharacterStage3D | `src/components/BeastZoo3D.tsx`, `src/components/BeastBreeding3D.tsx`, `src/components/EugenicsExperiment3D.tsx`, `src/components/CharacterStage3D.tsx` |
| 3D combat deployment (arena auto-fighter, AP unit in non-arena missions) & Polity Menagerie UI | `src/game/arenaShow.ts`, `src/game/combatEngine.ts`, `src/components/CombatArena3D.tsx`, `src/components/PolityView.tsx` |
| Unit verification suites | `src/game/beastArenaEngine.test.ts`, `src/game/beastLabEngine.test.ts`, `src/game/wave43StrainsAndHumiliations.test.ts`, `src/game/eugenicsCinematic.test.ts`; browser `tests/e2e/eugenics-cinematic.mjs` |
| Domus Pets — serve alcohol & dose tamed companions | `src/game/domusPets.ts`, `src/game/domusPets.test.ts`, `src/components/HouseholdHubPanel.tsx` |

- See also: [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md), [`docs/family-relationships.md`](family-relationships.md), [`docs/finance-engine.md`](finance-engine.md), [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md)

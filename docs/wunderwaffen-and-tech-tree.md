# *Wunderwaffen* & the Four-Lane Technology Tree

> **Codex Classification:** Volumen VII (§7.7 *Exterminium Barbarorum*) · Volumen X (§10.1 *Lex Ultima*) · Strategic Procurement & Super-Weapons  
> **Principium:** *"Barbaria exstincta, ratio respirat."* — §7.7 *Exterminium Barbarorum* *(With barbarism extinguished, reason breathes — we do not call them war crimes; we call them procurement.)*  
> **Archival Seal:** *Classified technical dossier of Markus Vellus, Magister Umbrae (§2.10), and the Officina Mirabilis*

![Wunderwaffe — Imperial Super-Weapon Assembly in the Officina Mirabilis](../src/assets/images/lore_wonder_weapon.jpg)

> *Markus Vellus:* "The four-lane technology tree is deliberately wide at the base and unforgivingly convergent at the summit. Research is permanent and never refunded. If your *Officina Mirabilis* stalls before the *Koloss von Atlantis* or *Chronos-Anker* leaves the bay, do not blame the engineers — look at your Aether Grid. Every super-weapon is an energy problem wearing a brass helmet."

---

## I. Four Lanes, One Budget (`TECHNOLOGIES` in `diplomacyEngine.ts`)

| Lane | Latin Designation | Strategic Role | Concrete Unlocks |
| :--- | :--- | :--- | :--- |
| **Aether Grid** | *Ordo Aetheris* | Plant output, storage cap, throughput | `Quantum Gate`, `500`-energy cap — **gates every late node** |
| **Lex Machine** | *Machina Legis* | Soft power, propaganda, semantic warfare | `+50%` / `+25%` doctrine spread; `Schattenlegion`, `Traumchor` |
| **Vivarium** | *Vivarium Imperii* | Splicing, monstrosity, husbandry | Sentient hybrids, *Ludi Monstrorum*, bio-*Wunderwaffen* |
| **Wunderwerk** | *Officina Mirabilis* | Super-weapon engineering | `Donnergeschütz`, `Aetherspitze`, `Koloss`, `Chronos-Anker` |

---

## II. Complete Eleven-Node Technology Matrix

| Node | Lane | Tier | Prerequisite(s) | Exact Effect / Unlock |
| :--- | :--- | :---: | :--- | :--- |
| **Aether Condenser** | Aether Grid | `1` | — | `+25` energy per power plant |
| **Doctrinal Kernel** | Lex Machine | `1` | — | `+50%` doctrine spread; unlocks **Schattenlegion** |
| **Genetic Splicing** | Vivarium | `1` | — | Beast Lab splicing & sentient hybrids |
| **Promethium Bloom** | Aether Grid | `2` | `Aether Condenser` | `+50%` power-plant output |
| **Monstrum Forge** | Vivarium | `2` | `Genetic Splicing` | *Ludi Monstrorum*, spliced-slave entrants, bio-weapons |
| **Wunderwaffe Ballistics** | Wunderwerk | `2` | `Promethium Bloom` | **Donnergeschütz**; `+10%` Wunderwaffe dominance |
| **Void Capacitor** | Aether Grid | `3` | `Promethium Bloom` | Raises energy cap from `300` to **`500`** |
| **Semantic Quarantine** | Lex Machine | `3` | `Doctrinal Kernel` | `+25%` doctrine spread (stacks); unlocks **Traumchor** |
| **Quantum Gate** | Aether Grid | `4` | `Void Capacitor` | `+30%` plant output, `+2` energy/cycle; unlocks **Wolkengrab** |
| **Aether Phase** | Wunderwerk | `4` | `Quantum Gate` **+** `Wunderwaffe Ballistics` | `+15%` Wunderwaffe dominance; **Aetherspitze**, **Chronos-Anker** |
| **Apotheosis Engine** | Wunderwerk | `5` | `Quantum Gate` **+** `Monstrum Forge` | `+25%` Wunderwaffe dominance; **Koloss von Atlantis** |

![Sanctuarium Aetheris — Powering the Four-Lane Convergence](../src/assets/images/lore_sanctuary_aether_1796066304415.jpg)

### Convergence Prerequisites (`requiresAll`)
Tier 4 and Tier 5 Wunderwerk nodes enforce **dual-lane convergence** — `Aether Phase` requires both `Quantum Gate` and `Wunderwaffe Ballistics`, while `Apotheosis Engine` fuses `Quantum Gate` with `Monstrum Forge`. `researchTech` validates every prerequisite explicitly.

---

## III. Complete *Wunderwaffen* Catalogue (`WUNDERWAFFEN_CATALOG`)

Every Wunderwaffe is **developed** with Denarii + Energy (office-gated to the **Imperator** or an explicit imperial mandate) and **deployed once** against a foreign nation — permanent, irreversible, and immediately recorded on the imperial ledger:

| Weapon | Branch | Tech Gate | Exact Strategic Impact on Target |
| :--- | :--- | :--- | :--- |
| **Sonnengewehr** *(Sun Gun)* | Solar | — *(starter)* | **Subjugates:** `-40` stability, `-30` grip, `+14` dominance |
| **Donnergeschütz** *(Thunder Cannon)* | Ballistic | `Wunderwaffe Ballistics` | **Subjugates:** `-35` stability, `-35` grip, `+12` dominance |
| **Peststurm** *(Plague Storm)* | Bio | `Monstrum Forge` | **Weakens:** `-30` stability, `-15` grip, `+20` doctrine, `+8` dominance |
| **Schattenlegion** *(Shadow Legion)* | Psych | `Doctrinal Kernel` | **Destabilizes:** `-25` stability, `-20` grip, `+40` doctrine, `+10` dominance |
| **Aetherspitze** *(Aether Spire)* | Void | `Quantum Gate` **+** `Aether Phase` | **Subjugates:** `-45` stability, `-40` grip, `+16` dominance |
| **Fleischgarten** *(Flesh Garden)* | Bio | `Monstrum Forge` | **Terror:** `-35` stability, `-20` grip, **`+18` Arena Fervor**, `+11` dominance |
| **Traumchor** *(Dream Choir)* | Psych | `Semantic Quarantine` | **Pacifies:** `-30` stability, `-25` grip, **`+50` doctrine**, `+9` dominance |
| **Wolkengrab** *(Cloud Grave)* | Void | `Quantum Gate` | **Cyber Strike:** `-30` stability, **`-50` grip**, `+10` doctrine, `+8` dominance |
| **Koloss von Atlantis** *(Bio-Titan)* | Bio | `Monstrum Forge` **+** `Apotheosis Engine` | **Catastrophic Subjugation:** `-55` stability, `+20` dominance, **`+12` Arena Fervor** |
| **Chronos-Anker** *(Time Anchor)* | Chronal | `Aether Phase` | **Subjugates:** `-50` stability, `-45` grip, **`+22` dominance** |

### Potency & Arena Coupling Formula
- **Multiplicative Potency:** `+10%` (*Wunderwaffe Ballistics*) × `+15%` (*Aether Phase*) × `+25%` (*Apotheosis Engine*).
- **Final Dominance Gain:** `round(weapon.dominance × potency)`.
- **Bio-Arena Feedback:** Deploying *Peststurm*, *Fleischgarten*, or *Koloss von Atlantis* floods **Arena Crowd Fervor**, supercharging Amphitheatrum purses and crowd loyalty.

![Bellum Totale — Burning the Barbarian Charter Before Deployment](../src/assets/images/lore_bellum_totale.jpg)

---

## IV. Strategic Counsel of the Shadow Chancellor

- **Never Waste a Subjugating Weapon on a Weak State:** Subjugated powers exit the valid target list permanently and begin paying `+40 DA` tribute (`-25 DA` garrison = `+15 DA` net). Reserve *Chronos-Anker* and *Koloss von Atlantis* for high-grip superpowers that resist infiltration.
- **Chain Psych Weapons Into Peaceful Conversion:** Firing *Traumchor* (`+50` doctrine) + *Schattenlegion* (`+40` doctrine) pushes a stubborn target to `90+` Doctrine Spread — one `spreadFaith` or `swayPublicOpinion` finishes the conversion cleanly.

---

## V. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| 4-lane `TECHNOLOGIES`, `TECH_BRANCHES`, `researchTech` | `src/game/diplomacyEngine.ts` |
| `WUNDERWAFFEN_CATALOG`, `developWonderWeapon`, `deployWonderWeapon` | `src/game/psychwarEngine.ts` |
| Five-Year Plan automated weapon grants | `src/game/strategyEngine.ts` (`advanceFiveYearPlan`) |
| Interactive Tech Tree & Wunderwaffen UI | `src/components/TechTreeModal.tsx`, `src/components/WunderwaffenPanel.tsx` |

- See also: [`docs/energy-and-diplomacy.md`](energy-and-diplomacy.md), [`docs/religion-engine.md`](religion-engine.md), [`docs/pets-and-beasts.md`](pets-and-beasts.md)

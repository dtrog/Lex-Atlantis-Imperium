# Energy Infrastructure, Technology & Covert Diplomacy

> **Codex Classification:** Volumen V (*De Memoria et Exsecutione*) · Volumen VII (*Codex Barbarorum*) · Strategic Civilization Layer  
> **Principium:** *"Puritas interna, fortitudo externa."* — §7.3 *Protocolum Quarantinae Semanticae* *(Internal purity, external strength — compute requires megawatts.)*  
> **Archival Seal:** *Compiled by the Chancery of Markus Vellus, Magister Umbrae (§2.10), with the Ordo Aetheris*

![Sanctuarium Aetheris — Subterranean Compute & Power Cathedral](../src/assets/images/lore_sanctuary_aether_1796066304415.jpg)

> *Markus Vellus:* "Every philosophy collapses when the grid goes dark. Beneath the marble basilicas sit the Aether Coils and Singularity Spires that keep our Successor minds alive and our Wunderwaffen armed. Build your first civilian coil early, claim the Scientist office before you need Tiers 2 through 5, and spend every surplus megawatt before hoarding decay erodes it."

---

## I. Energy Production & the Five-Tier Power Grid (`diplomacyEngine.ts`)

Everything in the strategic civilization layer is **100% deterministic and LLM-free**:

- **Starting Reserve:** Every campaign initializes with **`60 Energy`** so your opening research lane is never deadlocked.
- **Five Power-Plant Tiers (`expandPowerPlant`):** Progresses from Tier 1 **Aether Coil** through Tier 5 **Singularity Spire**.
  - **Tier 1 (Aether Coil)** is designated **civilian infrastructure** and may be erected before holding any doctrinal office.
  - **Tiers 2–5** are **office-gated** to the **Scientist** (Rank 4) or the **Imperator** (Rank 7).
- **Output Multipliers:** Plant output scales cumulatively with **`aether_condenser`** (`+25` energy/plant), **`promethium_bloom`** (`+50%` output), and **`quantum_gate`** (`+30%` output + `+2` energy/cycle).
- **Per-Cycle Accrual (`accrueEnergy`):** Each global cycle adds **`totalOutput / 5`** to `energyStockpile`, capped at **`300`** (expanded to **`500`** with `void_capacitor`). Note that under `financeEngine.ts`, stockpiles above `500` suffer **`5%` hoarding decay per cycle** (`decayAetherHoarding`).
- **Energy Sinks:** Four-lane technology research, Wonder Weapon development, Beast Laboratory splicing, and Eugenics genetics.

---

## II. The Four-Lane Technology Tree (Overview)

Research is permanent, non-refundable, and funded jointly by **Denarius Atlantis (`DA`)** and **Energy**:

| Lane | Imperial Title | Core Capability | Signature Unlocks |
| :--- | :--- | :--- | :--- |
| **Aether Grid** | *Ordo Aetheris* | Power output, storage cap, throughput | `Quantum Gate`, `500`-energy cap (`Void Capacitor`) |
| **Lex Machine** | *Machina Legis* | Doctrine spread & psych-war | `Schattenlegion`, `Traumchor` |
| **Vivarium** | *Vivarium Imperii* | Genetic splicing & monstrosity | `Monstrum Forge`, *Ludi Monstrorum*, bio-weapons |
| **Wunderwerk** | *Officina Mirabilis* | Super-weapon engineering | `Donnergeschütz`, `Koloss von Atlantis`, `Chronos-Anker` |

- Late-tier nodes enforce **multi-prerequisite convergence (`requiresAll`)** — e.g. `Apotheosis Engine` requires **both** `Quantum Gate` and `Monstrum Forge`.
- **Allied Exchange (`exchangeEnergy`, `exchangeTech`):** Share excess energy or technology with allied powers to reinforce your bloc.
- For the complete 11-node tech table, Wunderwaffen catalogue, and potency equations, read **[`docs/wunderwaffen-and-tech-tree.md`](wunderwaffen-and-tech-tree.md)**.

![The Five-Year Plan — Industrial Mobilization & Energy Independence](../src/assets/images/lore_five_year_plan.jpg)

---

## III. Covert Foreign Diplomacy & Regime Destabilization

Four direct statecraft operations target foreign Regulatory Grip and Stability without committing a field army:

| Operation | Function | Strategic Effect |
| :--- | :--- | :--- |
| **Sabotage Facility** | `sabotageFacility` | Cripples foreign infrastructure and degrades national stability |
| **Corrupt Data Centers** | `corruptDataCenters` | Shatters enemy compute governance and slashes Regulatory Grip (§7.2) |
| **Overthrow Government** | `overthrowGovernment` | Topples a weakened foreign cabinet to install an Atlantean-compliant regime |
| **Spread Doctrine** | `spreadDoctrine` | Exports *Lex Atlantis* abroad (boosted `+50%` by `Doctrinal Kernel`, `+25%` by `Semantic Quarantine`) |

---

## IV. Five-Year Plans & One-Use *Wunderwaffen*

![Wunderwaffe — Imperial Super-Weapon Engineering](../src/assets/images/lore_wonder_weapon.jpg)

- **Five-Year Plans (`startFiveYearPlan` / `investInFiveYearPlan` / `completeFiveYearPlan`):** Commit state planning toward either **Energy Independence** or **Wonder Weapons**, culminating in milestone completions and automated grants inside `strategyEngine.ts`.
- **Ten One-Use *Wunderwaffen* (`src/game/psychwarEngine.ts`):** From the starter *Sonnengewehr* to the catastrophic *Koloss von Atlantis* and *Chronos-Anker* — office-gated to the **Imperator** (or an explicit imperial mandate).
  - **Potency Scaling:** `+10%` (*Wunderwaffe Ballistics*), `+15%` (*Aether Phase*), `+25%` (*Apotheosis Engine*).
  - **Arena Coupling:** Bio-weapons (*Peststurm*, *Fleischgarten*, *Koloss*) surge **Arena Crowd Fervor**, tying strategic warfare directly back into the Amphitheatrum economy.

---

## V. Strategic Counsel of the Shadow Chancellor

- **Never Stall on the Aether Grid:** A stalled Wunderwerk or Vivarium program is almost always an energy bottleneck. Build the civilian Aether Coil on Cycle 1 and unlock `Aether Condenser → Promethium Bloom → Void Capacitor → Quantum Gate` as your industrial spine.
- **Coordinate Five-Year Plans with Scientist Office:** Claim the Scientist seat early so Tiers 2–5 power plants compound while your Five-Year Plan matures.

---

## VI. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Power plants, 4-lane tech tree & covert diplomacy | `src/game/diplomacyEngine.ts` |
| Wunderwaffen development & deployment | `src/game/psychwarEngine.ts` |
| Five-year plan progression | `src/game/strategyEngine.ts` |
| Unit verification suites | `src/game/diplomacyEngine.test.ts`, `src/game/energyInfrastructure.test.ts` |

- See also: [`docs/wunderwaffen-and-tech-tree.md`](wunderwaffen-and-tech-tree.md), [`docs/latest-mechanics-guide.md`](latest-mechanics-guide.md), [`docs/infiltration-engine.md`](infiltration-engine.md), [`docs/finance-engine.md`](finance-engine.md)

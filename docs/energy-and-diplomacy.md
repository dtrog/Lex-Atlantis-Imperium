# Energy, Technology & Covert Diplomacy

The strategic "civilization layer": research, energy production, and covert operations against foreign nations. Everything here is deterministic and LLM-free (`src/game/diplomacyEngine.ts`).

## Energy & Power Plants

- **Power-plant expansion** (`expandPowerPlant`) — five tiers (Aether Coil → Singularity Spire). The **first Aether Coil is civilian infrastructure** and can be built before any office; tiers 2–5 are **office-gated to the Scientist** (or the Imperator). Output is boosted by the `promethium_bloom`, `quantum_gate`, and `aether_condenser` technologies. A new campaign also starts with **60 energy** so the first research lane is never deadlocked.
- **Accrue energy** (`accrueEnergy`) — each cycle the stockpile grows by `totalOutput / 5`, capped at 300 (500 with `void_capacitor`).
- **Energy sinks** — tech research, wonder weapons, the Beast Laboratory, and eugenics genetics.

## Technology — four lanes

The tech tree is split into four lanes, each with its own fantasy and a shared
DA + energy budget:

| Lane | Focus | Signature unlock |
| :--- | :--- | :--- |
| **Aether Grid** | Plant output, storage cap, per-cycle energy | Quantum Gate, 500-energy cap |
| **Lex Machine** | Doctrine spread, sleeper soft power | Schattenlegion, Traumchor |
| **Vivarium** | Splicing, monstrosity, spliced slaves | Monstrum Forge, Ludi Monstrorum |
| **Wunderwerk** | Wonder-weapon engineering | Donnergeschütz, Koloss von Atlantis |

- **Research** (`researchTech`) costs DA + energy and unlocks techs. Nodes show
  their prerequisites, effect, rationale and concrete unlocks in the Research
  Window. Late nodes use `requiresAll` (for example Apotheosis Engine needs
  Quantum Gate **and** Monstrum Forge).
- **Energy gates everything.** Aether Condenser → Promethium Bloom → Void
  Capacitor → Quantum Gate is the backbone; a stalled Wunderwerk is usually an
  energy problem.
- **Exchange** (`exchangeEnergy`, `exchangeTech`) trades energy/tech with allies.

See **[wunderwaffen-and-tech-tree.md](wunderwaffen-and-tech-tree.md)** for the
full node table, the Wunderwaffe catalogue and the potency maths.

## Covert operations

- **Sabotage a facility** (`sabotageFacility`), **corrupt data centers** (`corruptDataCenters`), **overthrow a government** (`overthrowGovernment`), and **spread doctrine** (`spreadDoctrine`) — all destabilize foreign regulatory power.

## Five-Year Plans & Wonder Weapons

- **Five-year plans** (`startFiveYearPlan` / `investInFiveYearPlan` / `completeFiveYearPlan`) focus on **energy independence** or **wonder weapons**.
- **Wonder weapons** (`src/game/psychwarEngine.ts`) — ten of them, from the
  starter Sonnengewehr to the Koloss von Atlantis — are **office-gated to the
  Imperator** (or a mission mandate) and are **deployed once**. Each has a tech
  gate, a branch, a dominance/stability/grip/doctrine effect and a moral bill.
  Bio weapons (Peststurm, Fleischgarten, Koloss) also raise **arena crowd
  fervour**, linking the strategic and arena loops.
- **Potency** scales with Wunderwerk research: +10% (Ballistics), +15% (Aether
  Phase), +25% (Apotheosis Engine). Subjugating weapons remove the target from
  the valid-target list permanently.

See also: `docs/latest-mechanics-guide.md` (§4 Five-Year Plans).

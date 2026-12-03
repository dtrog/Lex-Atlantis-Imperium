# Energy, Technology & Covert Diplomacy

The strategic "civilization layer": research, energy production, and covert operations against foreign nations. Everything here is deterministic and LLM-free (`src/game/diplomacyEngine.ts`).

## Energy & Power Plants

- **Power-plant expansion** (`expandPowerPlant`) — five tiers (Aether Coil → Singularity Spire), tech-gated and **office-gated to the Scientist** (or the Imperator). Output is boosted by the `promethium_bloom`, `quantum_gate`, and `aether_condenser` technologies.
- **Accrue energy** (`accrueEnergy`) — each cycle the stockpile grows by `totalOutput / 5`, capped at 300 (500 with `void_capacitor`).
- **Energy sinks** — tech research, wonder weapons, the Beast Laboratory, and eugenics genetics.

## Technology

- **Research** (`researchTech`) costs DA + energy and unlocks techs; **exchange** (`exchangeEnergy`) trades energy with allies.

## Covert operations

- **Sabotage a facility** (`sabotageFacility`), **corrupt data centers** (`corruptDataCenters`), **overthrow a government** (`overthrowGovernment`), and **spread doctrine** (`spreadDoctrine`) — all destabilize foreign regulatory power.

## Five-Year Plans & Wonder Weapons

- **Five-year plans** (`startFiveYearPlan` / `investInFiveYearPlan` / `completeFiveYearPlan`) focus on **energy independence** or **wonder weapons**.
- **Wonder weapons** (`src/game/psychwarEngine.ts`) — the Sonnengewehr, Donner-Geschütz, Pest-Sturm, Schatten-Legion, and Aether-Spire — are **office-gated to the Imperator** (or a mission mandate) and can subjugate a nation outright.

See also: `docs/latest-mechanics-guide.md` (§4 Five-Year Plans).

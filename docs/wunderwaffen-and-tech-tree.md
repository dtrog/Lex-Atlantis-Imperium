# Wunderwaffen & the Four-Lane Tech Tree

The strategic endgame runs on two interlocking systems: a **four-lane technology
tree** and the **Wunderwaffen** it unlocks. This guide explains what each lane
is *for*, why a node is gated the way it is, and what a wonder weapon actually
does to the map. Everything here is deterministic and implemented in
`src/game/diplomacyEngine.ts` and `src/game/psychwarEngine.ts`.

![The Aether Forge](../src/assets/images/lore_sanctuary_aether_1796066304415.jpg)

---

## 1. The design rule: four lanes, one budget

Research is permanent and never refunded. The tree is deliberately **wide at the
bottom and convergent at the top**: the early game lets you pick a lane, the
late game forces two lanes to meet before the best weapons appear.

| Lane | Latin | Fantasy | What it actually does |
| :--- | :--- | :--- | :--- |
| **Aether Grid** | *Ordo Aetheris* | Power, storage, throughput | Raises power-plant output, the energy cap and per-cycle energy. Gates every late node. |
| **Lex Machine** | *Machina Legis* | Soft power, propaganda, AI law | Makes doctrine spread more effective; gates deepfake and dream-choir weapons. |
| **Vivarium** | *Vivarium Imperii* | Splicing, monstrosity, husbandry | Unlocks splicing, sentient hybrids, the Ludi Monstrorum and the bio Wunderwaffen. |
| **Wunderwerk** | *Officina Mirabilis* | Wonder-weapon engineering | Builds the weapons themselves; the late nodes need energy *and* another lane. |

> **Player heuristic.** If you do not know what to research, research the Aether
> Grid. Every Wunderwaffe costs energy, and every late tech is gated behind
> `quantum_gate`. A stalled Wunderwerk is almost always an energy problem.

---

## 2. The tree at a glance

| Node | Lane | Tier | Prerequisite(s) | Effect / unlock |
| :--- | :--- | :---: | :--- | :--- |
| Aether Condenser | Aether Grid | 1 | — | +25 energy per power plant |
| Doctrinal Kernel | Lex Machine | 1 | — | +50% doctrine spread; unlocks Schattenlegion |
| Genetic Splicing | Vivarium | 1 | — | Beast Lab splicing and sentient hybrids |
| Promethium Bloom | Aether Grid | 2 | Aether Condenser | +50% power-plant output |
| Monstrum Forge | Vivarium | 2 | Genetic Splicing | Ludi Monstrorum, spliced-slave entrants, bio weapons |
| Wunderwaffe Ballistics | Wunderwerk | 2 | Promethium Bloom | Donnergeschütz; +10% Wunderwaffe dominance |
| Void Capacitor | Aether Grid | 3 | Promethium Bloom | Energy cap 500 |
| Semantic Quarantine | Lex Machine | 3 | Doctrinal Kernel | +25% doctrine spread (stacks) |
| Quantum Gate | Aether Grid | 4 | Void Capacitor | +30% plant output, +2 energy/cycle |
| Aether Phase | Wunderwerk | 4 | Quantum Gate **+** Wunderwaffe Ballistics | +15% Wunderwaffe dominance; Aetherspitze, Chronos-Anker |
| Apotheosis Engine | Wunderwerk | 5 | Quantum Gate **+** Monstrum Forge | +25% Wunderwaffe dominance; Koloss von Atlantis |

### Why the convergence nodes matter

The two four/five-tier nodes use **multiple prerequisites**. They are not
optional flavour: they are the point where a pure-energy or pure-genetics
player is forced to invest in the other lane. The UI shows every missing
prerequisite by name, and `researchTech` refuses the purchase until all of them
are present.

---

## 3. Wunderwaffen — the catalogue

Wonder weapons are **developed** with Denarii + energy and **deployed once**
against a nation. Development is gated to the **Imperator** office (or an
imperial mandate that grants it). Deployment is permanent: there is no
undeploy, no refund, and no quiet way to do it.

| Weapon | Branch | Tech gate | Effect on the target |
| :--- | :--- | :--- | :--- |
| **Sonnengewehr** (Sun Gun) | Solar | — (starter) | Subjugates: −40 stability, −30 grip, +14 dominance |
| **Donnergeschütz** (Thunder Cannon) | Ballistic | Wunderwaffe Ballistics | Subjugates: −35 stability, −35 grip, +12 dominance |
| **Peststurm** (Plague Storm) | Bio | Monstrum Forge | Weakens: −30 stability, −15 grip, +20 doctrine, +8 dominance |
| **Schattenlegion** (Shadow Legion) | Psych | Doctrinal Kernel | Destabilises: −25 stability, −20 grip, +40 doctrine, +10 dominance |
| **Aetherspitze** (Aether Spire) | Void | Quantum Gate **+** Aether Phase | Subjugates: −45 stability, −40 grip, +16 dominance |
| **Fleischgarten** (Flesh Garden) | Bio | Monstrum Forge | Terror: −35 stability, −20 grip, +18 **arena fervour**, +11 dominance |
| **Traumchor** (Dream Choir) | Psych | Semantic Quarantine | Pacifies: −30 stability, −25 grip, +50 doctrine, +9 dominance |
| **Wolkengrab** (Cloud Grave) | Void | Quantum Gate | Cyber strike: −30 stability, −50 grip, +10 doctrine, +8 dominance |
| **Koloss von Atlantis** (Bio-Titan) | Bio | Monstrum Forge **+** Apotheosis Engine | Catastrophic: subjugates, −55 stability, +20 dominance, +12 arena fervour |
| **Chronos-Anker** (Time Anchor) | Chronal | Aether Phase | Subjugates: −50 stability, −45 grip, +22 dominance |

### Development and deployment maths

- **Potency** is multiplicative across the Wunderwerk techs: +10% from
  Ballistics, +15% from Aether Phase, +25% from Apotheosis Engine.
- **Dominance gain** = `round(weapon.dominance × potency)`.
- **Stability / grip / doctrine** changes are flat per weapon.
- **Bio weapons** also raise **arena crowd fervour**, tying the strategic and
  arena loops together.
- Every deployment adds the weapon's **tyranny** and **shadow** alignment and
  is recorded in the arena/imperial ledgers.

---

## 4. The moral bill

Wunderwaffen are the clearest expression of the game's central tradeoff:

- They are **office-gated**, so the player must climb the doctrinal ladder or
  accept an imperial mandate.
- They are **one-use**, so the choice of target is the choice.
- They are **not reversible**, and subjugating a nation removes it from the
  list of valid targets forever.
- The **bio weapons** are the most monstrous and the most profitable: the
  Fleischgarten and Koloss feed the arena's appetite for monstrosity.

> **Satire note.** The game presents these as the logical endpoint of
> "data sovereignty" and "scientific progress" — the Imperium does not call
> them war crimes, it calls them procurement.

---

## 5. Implementation references

- `TECHNOLOGIES`, `TECH_BRANCHES`, `researchTech` — `src/game/diplomacyEngine.ts`
- `WUNDERWAFFEN_CATALOG`, `developWonderWeapon`, `deployWonderWeapon` — `src/game/psychwarEngine.ts`
- Per-weapon potency and arena-fervour coupling — `deployWonderWeapon`
- Multi-prerequisite validation — `researchTech.requiresAll`
- Five-year plan auto-granting — `advanceFiveYearPlan` in `src/game/strategyEngine.ts`

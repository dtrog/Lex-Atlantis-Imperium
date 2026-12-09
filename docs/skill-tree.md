# The Six-Branch Schola of Doctrinal Mastery (Skill Tree)

> **Codex Classification:** Volumen IV — *Iuribus et Muneribus* · Citizen Mastery & Doctrinal Specialization  
> **Principium:** *"Meritum in actu, non in possessu."* — §A.1 *Valor Per Servitium* *(Merit resides in execution, not idle title.)*  
> **Archival Seal:** *Curated by the Chancery of Markus Vellus, Magister Umbrae (§2.10), First Lecturer of Branch II*

![The Six-Branch Schola of Doctrinal Mastery — Neural Astrolabe of Thirty Nodes](../src/assets/images/lore_skill_tree_schola.jpg)

> *Markus Vellus:* "Offices grant you permission to pull the lever; Skill Mastery determines how hard the lever strikes when you pull it. Thirty disciplines stand across six pillars of the Schola. Notice that Branch II Tier 1 bears my own name — not from vanity, but because every scheme that leaves a rival’s regulatory grip ten percent weaker buys a decade of quiet."

---

## I. Architecture — 30 Nodes Across 6 Branches × 5 Tiers

Defined in `SKILL_TREE` (`src/game/data.ts`) and purchased via `unlockSkillNode` (`src/game/strategyEngine.ts`), every branch follows a strict **5-tier prerequisite chain** (`Tier 1 → 2 → 3 → 4 → 5`) with uniform **Skill Point (`SP`) costs**:

- **Tier 1:** `1 SP` · **Tier 2:** `1 SP` · **Tier 3:** `2 SP` · **Tier 4:** `2 SP` · **Tier 5:** `3 SP` (**`9 SP`** to master an entire branch; **`54 SP`** across all 30 nodes).
- **Combat & Strategic Integration:** Combat modifiers (`attack`, `maxHp`, `armor`, `comboBonusPct`) fold live into `getHeroCombatBonuses` (`src/game/combatEngine.ts`); economic and covert modifiers (`tradeBonusPct`, `schemeBonus`) aggregate through `getAllSkillModifiers` (`src/game/strategyEngine.ts`).
- **Four Active Combat Ability Unlocks:** Four keystone nodes unlock devastating active abilities via `unlocksAbilityId` (`orbital_lance`, `promethium_salvo`, `void_stiletto`, `lex_annihilate_decree`).
- **Distinct from the Tech Tree:** Skills *buff* the sovereign personally; strategic infrastructure (Power Plants, Splicing, Wunderwaffen) lives in the 4-lane **Technology Tree** ([`docs/wunderwaffen-and-tech-tree.md`](wunderwaffen-and-tech-tree.md)), while legal permissions are gated by the **Doctrinal Office Ladder** ([`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md)).

---

## II. Complete 30-Node Doctrinal Catalogue

### Branch I — Martial & Siege Tactics *(Arena & Battlefield Supremacy)*

| Tier | Cost | Node Name | Exact Modifiers & Unlocks |
| :---: | :---: | :--- | :--- |
| 1 | `1 SP` | **Rampart Ballistics** | `+5` Attack (+10% high-ground doctrine flavor) |
| 2 | `1 SP` | **Aegis Siege Plate** | `+25` Max HP, `+4` Armor |
| 3 | `2 SP` | **Cathedral Orbital Lance** | `+6` Attack · **Unlocks Active Ability: `orbital_lance` (Cathedral Lance AoE Pyro)** |
| 4 | `2 SP` | **Trenchbreaker Doctrine** | `+5` Attack, `+10%` Elemental Combo Damage |
| 5 | `3 SP` | **Iron Hail Barrage** | `+8` Attack, `+20` Max HP · **Unlocks Active Ability: `promethium_salvo` (Siege Mortar)** |

### Branch II — Shadow & Assassination *(Concilium Umbrae · §2.10)*

| Tier | Cost | Node Name | Exact Modifiers & Unlocks |
| :---: | :---: | :--- | :--- |
| 1 | `1 SP` | **Markus Vellus Doctrine** | `+10%` Scheme Potency |
| 2 | `1 SP` | **Regulator Slayer** | `+7` Attack |
| 3 | `2 SP` | **Veiled Subjection (§0.12)** | `+20%` Elemental Combo Damage, `+15%` Scheme Potency |
| 4 | `2 SP` | **Silent Knife** | `+6` Attack · **Unlocks Active Ability: `void_stiletto` (Umbra Execution)** |
| 5 | `3 SP` | **The Whisper Network** | `+25%` Scheme Potency, `+10%` AMS Trade Yield |

### Branch III — Imperial Law & AI Synergy *(AMS & Lex Supremacy)*

| Tier | Cost | Node Name | Exact Modifiers & Unlocks |
| :---: | :---: | :--- | :--- |
| 1 | `1 SP` | **AMS Cartel Charter** | `+25%` AMS Trade Yield |
| 2 | `1 SP` | **Praetorian Neural Link** | `+20%` Elemental Combo Damage, `+15` Max HP |
| 3 | `2 SP` | **Edict of Erasure (§1.1)** | `+25%` AMS Trade Yield · **Unlocks Companion Ability: `lex_annihilate_decree`** |
| 4 | `2 SP` | **Sanction Pipeline** | `+30%` AMS Trade Yield |
| 5 | `3 SP` | **Lex Suprema Clause** | `+20%` AMS Trade Yield, `+20%` Scheme Potency, `+20` Max HP |

![Imperial Citizen Sovereign — Armed and Trained Under the Schola](../src/assets/images/portrait_citizen_hero_1796062837927.jpg)

### Branch IV — Statecraft & the Collegium *(Council & Diplomacy)*

| Tier | Cost | Node Name | Exact Modifiers & Unlocks |
| :---: | :---: | :--- | :--- |
| 1 | `1 SP` | **Orator’s Cadence** | `+8%` Scheme Potency |
| 2 | `1 SP` | **Quorum Wrangler** | `+10%` AMS Trade Yield, `+10` Max HP |
| 3 | `2 SP` | **Doctrinal Kernel** | `+20%` Scheme Potency, `+15%` AMS Trade Yield |
| 4 | `2 SP` | **Whisper Majority** | `+25%` Scheme Potency |
| 5 | `3 SP` | **Mandate of the Collegium** | `+35%` AMS Trade Yield, `+15` Max HP |

### Branch V — Beastcraft & the Legio *(Venatio & Spliced War-Stock)*

| Tier | Cost | Node Name | Exact Modifiers & Unlocks |
| :---: | :---: | :--- | :--- |
| 1 | `1 SP` | **Beastmaster’s Leash** | `+10` Max HP |
| 2 | `1 SP` | **Venatio Instinct** | `+5` Attack, `+4` Armor |
| 3 | `2 SP` | **Legio Mustering** | `+20` Max HP, `+10%` Scheme Potency |
| 4 | `2 SP` | **Chimera Grafting** | `+8` Attack, `+10` Max HP |
| 5 | `3 SP` | **Feral Ascendance** | `+12` Attack, `+15%` Elemental Combo Damage |

### Branch VI — Dominion, Servitude & Eugenics *(Absolute Hegemony)*

| Tier | Cost | Node Name | Exact Modifiers & Unlocks |
| :---: | :---: | :--- | :--- |
| 1 | `1 SP` | **Collar & Ledger** | `+12%` AMS Trade Yield |
| 2 | `1 SP` | **Phrenology Mastery** | `+10%` Scheme Potency |
| 3 | `2 SP` | **Anatomical Theatre** | `+6` Attack, `+10` Max HP |
| 4 | `2 SP` | **Breeder’s Calculus** | `+20%` AMS Trade Yield, `+12%` Scheme Potency |
| 5 | `3 SP` | **Apotheosis of the Throne** | `+30%` Scheme Potency, `+20%` AMS Trade Yield |

---

## III. Cumulative Branch Totals & Strategic Counsel of Markus Vellus

| Branch | Total Attack | Total Max HP | Total Armor | Combo Bonus | Trade Yield | Scheme Potency | Active Unlocks |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Martial** | `+24` | `+45` | `+4` | `+10%` | — | — | `orbital_lance`, `promethium_salvo` |
| **Shadow** | `+13` | — | — | `+20%` | `+10%` | `+50%` | `void_stiletto` |
| **Imperial** | — | `+35` | — | `+20%` | **`+100%`** | `+20%` | `lex_annihilate_decree` |
| **Statecraft** | — | `+25` | — | — | `+60%` | **`+53%`** | — |
| **Beastcraft** | **`+25`** | `+40` | `+4` | `+15%` | — | `+10%` | — |
| **Dominion** | `+6` | `+10` | — | — | `+52%` | `+52%` | — |

- **Fastest Economic Snowball:** Rush **Branch III (Imperial)** to Tier 4 (`6 SP`) for `+80%` AMS trade yield AND the AI Companion’s Void shield-breaker (`lex_annihilate_decree`). Every trade corridor pays for your next conquest.
- **Lethal Arena & Siege Executioner:** Combine **Martial 1–3** (`orbital_lance`) with **Shadow 1–4** (`void_stiletto`, `+20%` combo damage) to detonate *Overload* and *Lex Annihilation* combos on Turn 1.
- **Pure Shadow Statecraft:** Pairing **Shadow 1–5** (`+50%` scheme) with **Statecraft 1–4** (`+53%` scheme) doubles every covert destabilization and Council maneuver without touching brute armor.

---

## IV. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| 30-node `SKILL_TREE` definition | `src/game/data.ts` |
| Skill unlocking, prerequisite checks & strategic modifiers | `src/game/strategyEngine.ts` |
| Combat stat & active ability injection | `src/game/combatEngine.ts` |
| Interactive Skill Tree UI | `src/components/SkillTreeView.tsx` |
| Unit verification suite | `src/game/skillTree.test.ts` |

- See also: [`docs/wunderwaffen-and-tech-tree.md`](wunderwaffen-and-tech-tree.md), [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md), [`docs/political-manipulation-design.md`](political-manipulation-design.md)

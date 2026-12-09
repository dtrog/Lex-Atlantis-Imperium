# Skill Mastery — Six Doctrinal Trees

30 nodes across **6 branches × 5 tiers** (`SKILL_TREE` in `src/game/data.ts`; `unlockSkillNode` in `strategyEngine.ts`).

## Branches

| Branch | Focus |
| :--- | :--- |
| **Martial** | Attack, max HP, armor, combo damage; unlocks `orbital_lance` (Cathedral Lance) at tier 3 and `promethium_salvo` (Siege Mortar) at tier 5 |
| **Shadow** | Schemes, stealth, the "Markus Vellus Doctrine"; unlocks `void_stiletto` (Umbra Execution) at tier 4 |
| **Imperial** | AMS trade yield, combo damage, HP and scheme potency; unlocks `lex_annihilate_decree` (Edict of Erasure) at tier 3 (no direct armor node — armor arrives only indirectly via HP/trade bonuses) |
| **Statecraft** | Trade, schemes, law |
| **Beastcraft** | Beastmastery & the spliced Legio |
| **Dominion** | Overwhelming late-game power |

## Mechanics

- Nodes cost **Skill Points** and have **prerequisite chains** (`canBuySkill` / `skillPrereqMet`).
- Effects are **stat/ability bonuses** folded into combat via `getHeroCombatBonuses` (`combatEngine.ts`) and into schemes/trade via `getAllSkillModifiers` (`strategyEngine.ts`).
- Four nodes unlock **active combat abilities**: `orbital_lance` and `promethium_salvo` (Martial branch), `void_stiletto` (Shadow branch), and `lex_annihilate_decree` (Imperial branch) — matching the `unlocksAbilityId` fields in `SKILL_TREE` (`src/game/data.ts`).

Skills **buff** the sovereign rather than gate actions — role-gating is handled by the doctrinal office ladder instead. The **strategic technology tree** (Aether Grid / Lex Machine / Vivarium / Wunderwerk) is a separate system that gates power plants, splicing and Wunderwaffen; see [`wunderwaffen-and-tech-tree.md`](wunderwaffen-and-tech-tree.md).

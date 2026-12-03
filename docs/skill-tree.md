# Skill Mastery — Six Doctrinal Trees

30 nodes across **6 branches × 5 tiers** (`SKILL_TREE` in `src/game/data.ts`; `unlockSkillNode` in `strategyEngine.ts`).

## Branches

| Branch | Focus |
| :--- | :--- |
| **Martial** | Attack, max HP, combo damage |
| **Shadow** | Schemes, stealth, the "Markus Vellus Doctrine" |
| **Imperial** | Armor, HP, the `orbital_lance` ability |
| **Statecraft** | Trade, schemes, law |
| **Beastcraft** | Beastmastery & the spliced Legio |
| **Dominion** | Overwhelming late-game power |

## Mechanics

- Nodes cost **Skill Points** and have **prerequisite chains** (`canBuySkill` / `skillPrereqMet`).
- Effects are **stat/ability bonuses** folded into combat via `getHeroCombatBonuses` (`combatEngine.ts`) and into schemes/trade via `getAllSkillModifiers` (`strategyEngine.ts`).
- Four nodes unlock **active combat abilities** (`orbital_lance`, `promethium_salvo`, `void_stiletto`, `lex_annihilate_decree`).

Skills **buff** the sovereign rather than gate actions — role-gating is handled by the doctrinal office ladder instead.

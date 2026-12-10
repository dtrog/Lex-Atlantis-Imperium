import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyCombatOutcome, createInitialCampaign } from './strategyEngine';
import { buildCombatOutcome, createCombatEncounter } from './combatEngine';
import type { CampaignState, CombatOutcome, MissionType } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const gladiatorOutcome = (victory: boolean, xpEarned: number, dinariiEarned: number): CombatOutcome => ({
  victory,
  nationId: 'europa',
  missionType: 'gladiator_games' as MissionType,
  turnsTaken: 5,
  combosTriggered: 1,
  enemiesDefeated: victory ? 2 : 0,
  regulatorsAssassinated: 0,
  xpEarned,
  dinariiEarned,
  lootDrop: null,
  materialsEarned: {},
});

test('gladiator victory grants XP, income, Dominance and a win', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const next = applyCombatOutcome(base, gladiatorOutcome(true, 150, 230));

  assert.ok(next.xp > base.xp, 'gladiator combat grants experience');
  assert.ok(next.dinarii > base.dinarii, 'gladiator combat grants income');
  assert.ok(next.dominance > base.dominance, 'gladiator victory raises Dominance');
  assert.equal(next.gladiatorWins, base.gladiatorWins + 1, 'arena win is recorded');
  assert.ok(next.civicSkills.brawling > base.civicSkills.brawling, 'brawling sharpens');
});

test('gladiator defeat still grants a purse and experience', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const next = applyCombatOutcome(base, gladiatorOutcome(false, 25, 0));

  assert.equal(next.xp, base.xp + 25, 'a lost fight still teaches (XP)');
  assert.ok(next.dinarii > base.dinarii, 'a lost fight still pays a consolation purse');
  assert.ok(next.dominance < base.dominance, 'but the crowd sees you lose');
  assert.ok(next.civicSkills.brawling > base.civicSkills.brawling, 'and you still learn brawling');
});

test('leveling up grants the sovereign more Action Points (capped at 6)', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const nation = base.nations.find((n) => n.stance === 'hostile')!;
  const heroMaxAp = (level: number) => Math.min(6, 2 + Math.floor(level / 3));

  const lvl1 = createCombatEncounter(nation, 'gladiator_games', { ...base, level: 1 });
  assert.equal(lvl1.units.find((u) => u.id === 'hero')!.maxAp, heroMaxAp(1), 'level 1 → 2 AP');

  const lvl3 = createCombatEncounter(nation, 'gladiator_games', { ...base, level: 3 });
  assert.equal(lvl3.units.find((u) => u.id === 'hero')!.maxAp, heroMaxAp(3), 'level 3 → 3 AP');

  const lvl9 = createCombatEncounter(nation, 'gladiator_games', { ...base, level: 9 });
  assert.equal(lvl9.units.find((u) => u.id === 'hero')!.maxAp, heroMaxAp(9), 'level 9 → 5 AP');

  const lvl20 = createCombatEncounter(nation, 'gladiator_games', { ...base, level: 20 });
  assert.equal(lvl20.units.find((u) => u.id === 'hero')!.maxAp, 6, 'AP capped at 6');
});

test('a gladiator victory yields arena promethium rather than a foreign resource', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const nation = base.nations[0];
  const state = createCombatEncounter(nation, 'gladiator_games', base);
  const won = { ...state, phase: 'victory' as const, enemiesDefeated: 3 };

  const outcome = buildCombatOutcome(won, base);
  assert.equal(outcome.materialsEarned.promethium, 2, 'the Munera always feeds the arena stockpile');

  const next = applyCombatOutcome(base, outcome);
  assert.equal(next.resources.promethium, (base.resources.promethium ?? 0) + 2);
});

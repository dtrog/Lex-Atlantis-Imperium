import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyCombatOutcome, createInitialCampaign } from './strategyEngine';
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

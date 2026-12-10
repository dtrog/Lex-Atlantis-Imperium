import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyCombatOutcome, createInitialCampaign } from './strategyEngine';
import { stepWarProfessions, takeUpWarProfession, warProfessionals } from './warProfessionEngine';
import type { CampaignState, CombatOutcome, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const heir = (): DynastyHeir => ({
  id: 'heir_war',
  name: 'Aulus Vex',
  gender: 'female',
  stats: { might: 5, agility: 6, intellect: 5, charisma: 4, cunning: 5, resilience: 5 },
  generation: 2,
  bornCycle: 1,
  ageCycles: 3,
  parentSpouseName: 'Livia Vex',
  inheritedTraitIds: [],
  potentialStats: {},
  doctrineFocus: 'Martial',
  isDesignatedHeir: true,
  tutoringLevel: 1,
  affinity: 40,
  politicalStance: 'Civic Reform',
  autonomyMood: 'Harmonious',
  willingToJoinMission: true,
  psyche: 100,
});

const readyCampaign = (): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    vetting: { ...base.vetting, completed: true, duelWon: true },
    currentOfficeId: 'vetting_agent',
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent'],
  };
};

const withHeir = (): CampaignState => {
  const base = readyCampaign();
  return { ...base, dynasty: { ...base.dynasty, heirs: [heir()] } };
};

test('the player can assume either trade; a child-heir of any gender can be sent (no discrimination)', () => {
  const merc = takeUpWarProfession(readyCampaign(), 'mercenary', 'player');
  assert.equal(merc.ok, true);
  assert.equal(warProfessionals(merc.state)[0].profession, 'mercenary');

  const sent = takeUpWarProfession(withHeir(), 'gladiator', 'heir', 'heir_war');
  assert.equal(sent.ok, true);
  assert.equal(warProfessionals(sent.state)[0].profession, 'gladiator');
  assert.equal(warProfessionals(sent.state)[0].targetKind, 'heir');
});

test('idle professionals become combat-ready without an auto-resolved bout', () => {
  const base = takeUpWarProfession(readyCampaign(), 'gladiator', 'player').state;
  const hot: CampaignState = { ...base, warProfessionals: warProfessionals(base).map((p) => ({ ...p, bloodlust: 95 })) };
  const next = stepWarProfessions(hot);
  assert.equal(warProfessionals(next)[0].bloodlust, 100, 'readiness is preserved at full bloodlust');
  assert.equal(warProfessionals(next)[0].fights, 0, 'the cycle does not resolve a hidden bout');
  assert.match(next.markusBriefing, /ready for a 3D AP contract|No bout was auto-resolved/i);
});

test('a completed 3D arena contract credits fights, pay, glory and bloodlust', () => {
  const enlisted = takeUpWarProfession(readyCampaign(), 'gladiator', 'player').state;
  const withBlood: CampaignState = {
    ...enlisted,
    warProfessionals: warProfessionals(enlisted).map((p) => ({ ...p, bloodlust: 80 })),
  };
  const before = warProfessionals(withBlood)[0];
  const outcome: CombatOutcome = {
    victory: true,
    nationId: '',
    missionType: 'gladiator_games',
    turnsTaken: 3,
    combosTriggered: 0,
    enemiesDefeated: 2,
    regulatorsAssassinated: 0,
    xpEarned: 0,
    dinariiEarned: 0,
    lootDrop: null,
    materialsEarned: {},
  };

  const after = applyCombatOutcome(withBlood, outcome);
  const control = applyCombatOutcome({ ...withBlood, warProfessionals: [] }, outcome);
  const settled = warProfessionals(after)[0];
  assert.equal(settled.fights, before.fights + 1);
  assert.equal(settled.wins, before.wins + 1);
  assert.equal(settled.glory, before.glory + 3);
  assert.equal(settled.bloodlust, Math.max(0, before.bloodlust - 45));
  assert.equal(
    after.dinarii,
    control.dinarii + before.payPerFight,
    'the contract purse is paid on top of the mission reward'
  );
  assert.match(after.markusBriefing, /settled a contract/i);

  const lost = applyCombatOutcome(withBlood, { ...outcome, victory: false });
  const lostFighter = warProfessionals(lost)[0];
  assert.equal(lostFighter.wins, before.wins, 'a loss does not count as a win');
  assert.equal(lostFighter.injuries, before.injuries + 1);
  assert.equal(lostFighter.glory, before.glory + 1);
});

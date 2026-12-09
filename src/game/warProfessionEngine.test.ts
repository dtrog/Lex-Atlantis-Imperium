import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { sendToFight, stepWarProfessions, takeUpWarProfession, warProfessionals } from './warProfessionEngine';
import { pendingRemains } from './undertakerEngine';
import type { CampaignState, DynastyHeir } from './types';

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

const withHeir = (): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return { ...base, dynasty: { ...base.dynasty, heirs: [heir()] } };
};

test('the player can assume either trade; a child-heir of any gender can be sent (no discrimination)', () => {
  const merc = takeUpWarProfession(createInitialCampaign(PROFILE), 'mercenary', 'player');
  assert.equal(merc.ok, true);
  assert.equal(warProfessionals(merc.state)[0].profession, 'mercenary');

  const sent = takeUpWarProfession(withHeir(), 'gladiator', 'heir', 'heir_war');
  assert.equal(sent.ok, true);
  assert.equal(warProfessionals(sent.state)[0].profession, 'gladiator');
  assert.equal(warProfessionals(sent.state)[0].targetKind, 'heir');
});

test('sendToFight resolves a bout and pays on glory', () => {
  const base = takeUpWarProfession(createInitialCampaign(PROFILE), 'gladiator', 'player').state;
  const res = sendToFight(base, warProfessionals(base)[0].id);
  assert.equal(res.ok, true);
  assert.ok(res.report);
  assert.equal(warProfessionals(res.state)[0].fights, 1);
  if (res.report!.outcome === 'glory') assert.ok(res.state.dinarii > base.dinarii, 'glory pays');
  if (res.report!.outcome === 'wound') assert.equal(warProfessionals(res.state)[0].injuries, 1);
});

test('a professional can die for coin — the body goes to the Undertaker', () => {
  const base = takeUpWarProfession(withHeir(), 'gladiator', 'heir', 'heir_war').state;
  const profId = warProfessionals(base)[0].id;
  let state = base;
  let died = false;
  for (let i = 0; i < 300 && !died; i += 1) {
    const res = sendToFight(state, profId);
    state = res.state;
    if (res.report?.outcome === 'death') died = true;
  }
  assert.ok(died, 'the sand eventually collects');
  assert.equal(state.dynasty.heirs.length, 0, 'the fallen heir is removed');
  assert.ok(pendingRemains(state).some((r) => r.kind === 'heir'), 'the body awaits the Libitinarius');
});

test('a sovereign who takes the trade can fall in the sand (terminal)', () => {
  let state = takeUpWarProfession(createInitialCampaign(PROFILE), 'mercenary', 'player').state;
  const profId = warProfessionals(state)[0].id;
  let ended = false;
  for (let i = 0; i < 300 && !ended; i += 1) {
    const res = sendToFight(state, profId);
    state = res.state;
    if (res.report?.outcome === 'death') ended = true;
  }
  assert.ok(ended);
  assert.equal(state.endingReached, 'slain_for_coin');
});

test('idle professionals lust for blood and slip the leash at a full meter', () => {
  const base = takeUpWarProfession(createInitialCampaign(PROFILE), 'gladiator', 'player').state;
  const hot: CampaignState = { ...base, warProfessionals: warProfessionals(base).map((p) => ({ ...p, bloodlust: 95 })) };
  const next = stepWarProfessions(hot);
  assert.equal(warProfessionals(next)[0].bloodlust, 40, 'the leash snaps and the meter resets');
  assert.equal(warProfessionals(next)[0].fights, 1, 'an unsanctioned bout was fought');
});

test('a dead professional cannot fight again', () => {
  const base = takeUpWarProfession(createInitialCampaign(PROFILE), 'gladiator', 'player').state;
  const dead: CampaignState = {
    ...base,
    warProfessionals: warProfessionals(base).map((p) => ({ ...p, status: 'dead' as const })),
  };
  assert.equal(sendToFight(dead, warProfessionals(dead)[0].id).ok, false);
});

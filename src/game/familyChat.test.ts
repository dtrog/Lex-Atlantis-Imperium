import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { applyFamilyChatOutcome, chatWarmth, initialSpouseState } from './spouseDynamics';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

function withFamily(campaign: CampaignState): CampaignState {
  const heir: DynastyHeir = {
    id: 'heir_chat',
    name: 'Augustus Minor',
    gender: 'male',
    stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
    generation: 2,
    bornCycle: campaign.cycle,
    ageCycles: 3,
    parentSpouseName: 'Livia',
    inheritedTraitIds: [],
    potentialStats: { might: 1 },
    doctrineFocus: 'Martial',
    isDesignatedHeir: true,
    tutoringLevel: 1,
    affinity: 30,
    politicalStance: 'Iron Tyranny',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
  };
  return {
    ...campaign,
    dynasty: { ...campaign.dynasty, spouseName: 'Livia', spouseAgentId: 'agent_livia', heirs: [heir] },
    spouseState: { ...initialSpouseState(), grievance: 50, mood: 'resentful' },
  };
}

test('chatWarmth reads kindness and cruelty from a message', () => {
  assert.ok(chatWarmth('I love you and I am proud of you, my dear') > 0);
  assert.ok(chatWarmth('You are worthless and I will punish you') < 0);
  assert.equal(chatWarmth('The weather is mild today'), 0);
});

test('kind words to the spouse ease grievance', () => {
  const base = withFamily(createInitialCampaign(PROFILE));
  const next = applyFamilyChatOutcome(base, null, 'I love you and I am sorry for the neglect.');
  assert.ok(next.spouseState!.grievance < 50);
});

test('cruel words to the spouse sharpen grievance', () => {
  const base = withFamily(createInitialCampaign(PROFILE));
  const next = applyFamilyChatOutcome(base, null, 'You are a failure and I will sell you.');
  assert.ok(next.spouseState!.grievance > 50);
});

test('kind words to a child raise their affinity', () => {
  const base = withFamily(createInitialCampaign(PROFILE));
  const next = applyFamilyChatOutcome(base, 'heir_chat', 'I am proud of you, my dear.');
  assert.ok(next.dynasty.heirs[0].affinity > 30);
});

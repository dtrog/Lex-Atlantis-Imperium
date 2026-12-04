import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { stepImperialFinance } from './financeEngine';
import { sellFamilyMember } from './familySale';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

function withSpouse(campaign: CampaignState): CampaignState {
  const heir: DynastyHeir = {
    id: 'heir_sale_augustus',
    name: 'Augustus Minor',
    gender: 'male',
    stats: { might: 8, agility: 5, intellect: 8, charisma: 5, cunning: 5, resilience: 5 },
    generation: 2,
    bornCycle: campaign.cycle,
    ageCycles: 3,
    parentSpouseName: 'Livia',
    inheritedTraitIds: [],
    potentialStats: { might: 1 },
    doctrineFocus: 'Martial',
    isDesignatedHeir: true,
    tutoringLevel: 2,
    affinity: 40,
    politicalStance: 'Iron Tyranny',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
  };
  return {
    ...campaign,
    dinarii: 1000,
    dynasty: {
      ...campaign.dynasty,
      spouseName: 'Livia',
      spouseAgentId: 'agent_livia',
      heirs: [heir],
    },
  };
}

test('persistent ruinous debt triggers the debt crisis and the Gambling Addict brand', () => {
  const base = createInitialCampaign(PROFILE);
  let state: CampaignState = { ...base, personalDebt: 500 };
  state = stepImperialFinance(state);
  assert.equal(state.debtCrisis, false, 'one cycle above the threshold is not yet a crisis');
  state = stepImperialFinance(state);
  assert.equal(state.debtCrisis, true, 'two cycles above the threshold is a debt crisis');
  assert.ok(state.deeds.some((d) => d.kind === 'gambling_addict'), 'the Gambling Addict brand lands');
});

test('debt below the threshold does not accrue crisis cycles', () => {
  const base = createInitialCampaign(PROFILE);
  let state: CampaignState = { ...base, personalDebt: 100 };
  state = stepImperialFinance(state);
  state = stepImperialFinance(state);
  assert.equal(state.debtCrisis, false);
  assert.equal(state.debtCrisisCycles, 0);
});

test('selling an heir credits DA and removes them from the dynasty', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const res = sellFamilyMember(base, 'heir', 'heir_sale_augustus');
  assert.equal(res.ok, true);
  assert.equal(res.state.dynasty.heirs.length, 0);
  assert.ok(res.state.dinarii > 1000);
  assert.ok(res.state.deeds.some((d) => d.kind === 'fratricide'));
});

test('selling the spouse credits DA and clears the matrimonium', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const res = sellFamilyMember(base, 'spouse');
  assert.equal(res.ok, true);
  assert.equal(res.state.dynasty.spouseName, null);
  assert.equal(res.state.dynasty.spouseAgentId, null);
  assert.ok(res.state.dinarii > 1000);
});

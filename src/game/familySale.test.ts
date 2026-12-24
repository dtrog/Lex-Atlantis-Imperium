// @consolidated-by scripts/consolidate-tests.mjs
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

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['persistent ruinous debt triggers the debt crisis and the Gambling Addict brand', () => {
  const base = createInitialCampaign(PROFILE);
  let state: CampaignState = { ...base, personalDebt: 500 };
  state = stepImperialFinance(state);
  assert.equal(state.debtCrisis, false, 'one cycle above the threshold is not yet a crisis');
  state = stepImperialFinance(state);
  assert.equal(state.debtCrisis, true, 'two cycles above the threshold is a debt crisis');
  assert.ok(state.deeds.some((d) => d.kind === 'gambling_addict'), 'the Gambling Addict brand lands');
}],
  ['debt below the threshold does not accrue crisis cycles', () => {
  const base = createInitialCampaign(PROFILE);
  let state: CampaignState = { ...base, personalDebt: 100 };
  state = stepImperialFinance(state);
  state = stepImperialFinance(state);
  assert.equal(state.debtCrisis, false);
  assert.equal(state.debtCrisisCycles, 0);
}],
  ['a family sale is refused outside a Debt Crisis at the engine boundary', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  assert.ok(!base.debtCrisis, 'a fresh campaign is not in crisis');
  const res = sellFamilyMember(base, 'heir', 'heir_sale_augustus');
  assert.equal(res.ok, false);
  assert.match(res.message, /Debt Crisis/i);
  assert.equal(res.state, base, 'refusal leaves the state untouched');
}],
  ['selling an heir credits DA and removes them from the dynasty', () => {
  const base = { ...withSpouse(createInitialCampaign(PROFILE)), debtCrisis: true };
  const res = sellFamilyMember(base, 'heir', 'heir_sale_augustus');
  assert.equal(res.ok, true);
  assert.equal(res.state.dynasty.heirs.length, 0);
  assert.ok(res.state.dinarii > 1000);
  assert.ok(res.state.deeds.some((d) => d.kind === 'fratricide'));
}],
  ['selling a family member clears their asylum record with them', () => {
  const base = { ...withSpouse(createInitialCampaign(PROFILE)), debtCrisis: true };
  const heirId = 'heir_sale_augustus';
  const spouseAgentId = 'agent_livia';
  const withRecords: CampaignState = {
    ...base,
    asylumInmates: [
      {
        id: 'asylum_heir_1',
        name: 'Augustus Minor',
        originKind: 'heir',
        originId: heirId,
        psyche: 0,
        disorder: 'Mental breakdown',
        criminalRecord: 20,
        institutionalized: true,
        enslaved: false,
        tortured: false,
        committedCycle: 0,
      },
      {
        id: 'asylum_spouse_1',
        name: 'Livia',
        originKind: 'spouse',
        originId: spouseAgentId,
        psyche: 20,
        disorder: 'Domestic derangement',
        criminalRecord: 30,
        institutionalized: true,
        enslaved: false,
        tortured: false,
        committedCycle: 0,
      },
    ],
  };

  const soldHeir = sellFamilyMember(withRecords, 'heir', heirId);
  assert.equal(soldHeir.ok, true);
  assert.equal(
    soldHeir.state.asylumInmates.some((inmate) => inmate.originId === heirId),
    false,
    'the sold heir no longer lingers as an asylum inmate'
  );

  const soldSpouse = sellFamilyMember(withRecords, 'spouse');
  assert.equal(soldSpouse.ok, true);
  assert.equal(
    soldSpouse.state.asylumInmates.some((inmate) => inmate.originId === spouseAgentId),
    false,
    'the sold spouse no longer lingers as an asylum inmate'
  );
  assert.equal(
    soldSpouse.state.asylumInmates.some((inmate) => inmate.originId === heirId),
    true,
    'other inmates are untouched'
  );
}],
  ['selling the spouse credits DA and clears the matrimonium', () => {
  const base = { ...withSpouse(createInitialCampaign(PROFILE)), debtCrisis: true };
  const res = sellFamilyMember(base, 'spouse');
  assert.equal(res.ok, true);
  assert.equal(res.state.dynasty.spouseName, null);
  assert.equal(res.state.dynasty.spouseAgentId, null);
  assert.ok(res.state.dinarii > 1000);
}],
];






test('familySale.test.ts — 6 cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const lines = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return "  - " + caseName + ": " + message;
  });
  throw new Error(
    failures.length + " of " + CASES.length + " case(s) failed in " + 'familySale.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

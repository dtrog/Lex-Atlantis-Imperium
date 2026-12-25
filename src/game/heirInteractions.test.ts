// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { initialSpouseState, applyFamilyChatOutcome } from './spouseDynamics';
import {
  HEIR_BRIBE_COST,
  HEIR_BRIBE_AFFINITY,
  HEIR_COMPLIMENT_AFFINITY,
  HEIR_GIFT_COST,
  HEIR_GIFT_AFFINITY,
  applyHeirChatOutcome,
  bribeHeir,
  complimentHeir,
  giftHeir,
  heirMoodForAffinity,
} from './heirInteractions';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

function heir(overrides: Partial<DynastyHeir> = {}): DynastyHeir {
  return {
    id: 'heir_alia',
    name: 'Alia Vex',
    gender: 'female',
    stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 4, resilience: 5 },
    generation: 2,
    bornCycle: 0,
    ageCycles: 4,
    parentSpouseName: 'Livia Vex',
    inheritedTraitIds: [],
    potentialStats: {},
    doctrineFocus: 'Martial',
    isDesignatedHeir: false,
    tutoringLevel: 0,
    affinity: 30,
    politicalStance: 'Civic Reform',
    autonomyMood: 'Restless',
    willingToJoinMission: false,
    psyche: 100,
    ...overrides,
  };
}

function campaign(over: Partial<CampaignState> = {}, child: Partial<DynastyHeir> = {}): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    cycle: 7,
    dinarii: 500,
    dynasty: {
      ...base.dynasty,
      spouseName: 'Livia Vex',
      spouseAgentId: 'agent_livia',
      marriedCycle: 3,
      heirs: [heir(child)],
    },
    ...over,
  };
}

function heirOf(state: CampaignState): DynastyHeir {
  return state.dynasty.heirs[0];
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['praise is free, lifts affinity and can carry a child across a mood band', () => {
    const state = campaign({}, { affinity: 43, autonomyMood: 'Restless' });
    const before = state.dinarii;
    const res = complimentHeir(state, 'heir_alia');
    assert.equal(res.ok, true);
    assert.equal(res.state.dinarii, before, 'praise costs nothing');
    assert.equal(heirOf(res.state).affinity, 43 + HEIR_COMPLIMENT_AFFINITY);
    assert.equal(heirOf(res.state).autonomyMood, 'Harmonious', '45+ is Harmonious');
    assert.match(res.message, /affinity \+4/);
  }],

  ['bribe refuses an empty purse and changes nothing', () => {
    const state = campaign({ dinarii: HEIR_BRIBE_COST - 1 });
    const res = bribeHeir(state, 'heir_alia');
    assert.equal(res.ok, false);
    assert.equal(res.state, state, 'a refused bribe changes nothing');
    assert.match(res.message, /60 DA/);
    assert.equal(heirOf(res.state).affinity, 30);
  }],

  ['bribe spends DA and raises affinity more than a compliment', () => {
    const state = campaign();
    const bribe = bribeHeir(state, 'heir_alia');
    assert.equal(bribe.ok, true);
    assert.equal(bribe.state.dinarii, 500 - HEIR_BRIBE_COST);
    assert.equal(heirOf(bribe.state).affinity, 30 + HEIR_BRIBE_AFFINITY);
    assert.ok(HEIR_BRIBE_AFFINITY > HEIR_COMPLIMENT_AFFINITY);
  }],

  ['the gift is the most generous lever and is refused when unaffordable', () => {
    const state = campaign();
    const gift = giftHeir(state, 'heir_alia');
    assert.equal(gift.ok, true);
    assert.equal(gift.state.dinarii, 500 - HEIR_GIFT_COST);
    assert.equal(heirOf(gift.state).affinity, 30 + HEIR_GIFT_AFFINITY);
    assert.ok(HEIR_GIFT_AFFINITY > HEIR_BRIBE_AFFINITY);

    const poor = campaign({ dinarii: HEIR_GIFT_COST - 1 });
    const refused = giftHeir(poor, 'heir_alia');
    assert.equal(refused.ok, false);
    assert.equal(refused.state, poor);
    assert.equal(heirOf(refused.state).affinity, 30);
  }],

  ['affinity is clamped at 100 and the mood band is re-read', () => {
    assert.equal(heirMoodForAffinity(75), 'Devoted');
    assert.equal(heirMoodForAffinity(45), 'Harmonious');
    assert.equal(heirMoodForAffinity(20), 'Restless');
    assert.equal(heirMoodForAffinity(19), 'Rebellious');

    const state = campaign({}, { affinity: 98, autonomyMood: 'Devoted' });
    const res = giftHeir(state, 'heir_alia');
    assert.equal(heirOf(res.state).affinity, 100, 'clamped, never over 100');
    assert.equal(heirOf(res.state).autonomyMood, 'Devoted');
  }],

  ['an unknown heir is refused and the state is returned untouched', () => {
    const state = campaign();
    for (const res of [complimentHeir(state, 'heir_nobody'), bribeHeir(state, 'heir_nobody'), giftHeir(state, 'heir_nobody')]) {
      assert.equal(res.ok, false);
      assert.equal(res.state, state);
    }
  }],

  ['the LLM chat delta moves the child both in affinity and in mood', () => {
    // 18 (Rebellious) + 30 → 48 Harmonious; the old applyFamilyChatOutcome left the mood stale.
    const state = campaign({}, { affinity: 18, autonomyMood: 'Rebellious', willingToJoinMission: false });
    const after = applyHeirChatOutcome(state, 'heir_alia', 30);
    assert.equal(heirOf(after).affinity, 48);
    assert.equal(heirOf(after).autonomyMood, 'Harmonious');
    assert.equal(heirOf(after).willingToJoinMission, true, 'affinity ≥ 35 may march');

    const cold = applyHeirChatOutcome(state, 'heir_alia', -25);
    assert.equal(heirOf(cold).affinity, -7);
    assert.equal(heirOf(cold).autonomyMood, 'Rebellious');
  }],

  ['applyFamilyChatOutcome (the App calls this) now re-reads the child mood too', () => {
    const state = { ...campaign({}, { affinity: 18, autonomyMood: 'Rebellious' }), spouseState: initialSpouseState() };
    const after = applyFamilyChatOutcome(state, 'heir_alia', 'You are a blessing to me, child.', -5, 30);
    assert.equal(heirOf(after).affinity, 48);
    assert.equal(heirOf(after).autonomyMood, 'Harmonious');
    assert.ok((after.spouseState?.childrenHappy ?? 0) > (state.spouseState?.childrenHappy ?? 0), 'household happiness still moves');
  }],
];

test('heirInteractions.test.ts — 8 cases', async () => {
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
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in ' + 'heirInteractions.test.ts' + ':\n' + lines.join('\n'),
    { cause: failures.map(({ error }) => error) }
  );
});

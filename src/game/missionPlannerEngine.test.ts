// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { assessMissionPlan, executeMissionPlan } from './missionPlannerEngine';
import { forceMarkusTakeover } from './markusTutorEngine';
import { markusApprovalDelta } from './markusLedger';
import type { CampaignState, GeopoliticalNewsEvent } from './types';

const PROFILE = {
  name: 'Aurelia Vex',
  gender: 'female' as const,
  roleId: 'inquisitor' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ruthless_machiavellian' as const],
};

function makeEvent(): GeopoliticalNewsEvent {
  return {
    id: 'news_plan_test',
    headline: 'Regulators seize the Aether exchange and freeze Atlantean routing.',
    category: 'AI Regulation',
    targetNationId: 'mediterranean',
    summary: 'A hostile regulator freezes cross-border Aether routing.',
    regulatoryGripDelta: 8,
    stabilityDelta: -4,
    polarity: 'threat',
    counterActionLabel: 'Nullify the freeze',
    counterActionDescription: 'Break the regulator\'s control.',
    counterDinariiCost: 180,
    counterDominanceGain: 10,
    counterGripReduction: 14,
    sources: [],
    resolved: false,
    parsedAt: '2026-12-09T00:00:00.000Z',
  };
}

function preparedCampaign(): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    dinarii: 5000,
    energyStockpile: 300,
    characterStats: { might: 8, agility: 8, intellect: 9, charisma: 8, cunning: 9, resilience: 8 },
    civicSkills: { brawling: 8, stealthThievery: 9, persuasion: 8, bartering: 7, blacksmithing: 7, jurisprudence: 8 },
    researchedTechs: ['aether_condenser', 'doctrinal_kernel', 'semantic_quarantine'],
    activeNewsEvents: [makeEvent()],
  };
}

const STRONG_PLAN =
  'Phase one: run covert reconnaissance through a cut-out network to verify the regulator records. Phase two: leak forged evidence through a deniable proxy and a shell front. Phase three: leverage the scandal with blackmail, then sequence a law sanction and blockade as fallback. Phase four: keep a reserve legion and swarm for the strike, with an off-ramp for deniability.';

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['a detailed plan scores higher than an empty one', () => {
  const campaign = preparedCampaign();
  const event = campaign.activeNewsEvents[0];
  const strong = assessMissionPlan(campaign, event, 'blackmail', STRONG_PLAN)!;
  const weak = assessMissionPlan(campaign, event, 'blackmail', '')!;
  assert.ok(strong.successChance > weak.successChance, 'details raise the chance');
  assert.ok(strong.strategy > weak.strategy);
  assert.ok(strong.insight > weak.insight);
  assert.ok(strong.planQuality > weak.planQuality);
}],
  ['the Imperator judges morality by temperament; Markus judges deniable competence', () => {
  const campaign = preparedCampaign();
  const event = campaign.activeNewsEvents[0];
  const sadistic = assessMissionPlan({ ...campaign, imperatorWickedness: 90 }, event, 'blackmail', STRONG_PLAN)!;
  const benevolent = assessMissionPlan({ ...campaign, imperatorWickedness: -90 }, event, 'blackmail', STRONG_PLAN)!;
  assert.equal(sadistic.imperatorApproval, 'approve', 'a sadistic Imperator likes the evil method');
  assert.equal(benevolent.imperatorApproval, 'disapprove', 'a benevolent Imperator condemns the evil method');
  assert.equal(sadistic.markusApproval, 'approve', 'Markus likes the deniable, low-blowback plan');
  assert.ok(sadistic.machiavellian >= 60);
}],
  ['corrupt event numbers cannot poison the plan cost, reward or treasury', () => {
  const campaign = preparedCampaign();
  const event: GeopoliticalNewsEvent = {
    ...campaign.activeNewsEvents[0],
    id: 'news_corrupt',
    counterDinariiCost: Number.NaN,
    stabilityDelta: Number.NaN,
    counterGripReduction: Number.NaN,
    opportunityReward: { dominance: Number.NaN, dinarii: Number.NaN, energy: Number.NaN },
  };
  const state: CampaignState = { ...campaign, activeNewsEvents: [event] };

  const assessment = assessMissionPlan(state, event, 'sabotage', STRONG_PLAN)!;
  assert.ok(Number.isFinite(assessment.operationalCost));
  assert.ok(assessment.operationalCost >= 30);

  const result = executeMissionPlan(state, event.id, 'sabotage', STRONG_PLAN);
  assert.equal(result.ok, true);
  assert.ok(Number.isFinite(result.state.dinarii), 'the treasury stays finite');
  assert.ok(Number.isFinite(result.report!.rewards.dinarii));
}],
  ['executeMissionPlan validates, resolves on success and reports both verdicts', () => {
  const campaign = preparedCampaign();
  const event = campaign.activeNewsEvents[0];

  const tooShort = executeMissionPlan(campaign, event.id, 'blackmail', 'attack');
  assert.equal(tooShort.ok, false);
  assert.equal(tooShort.report, null);

  const broke = executeMissionPlan({ ...campaign, dinarii: 5 }, event.id, 'blackmail', STRONG_PLAN);
  assert.equal(broke.ok, false);
  assert.match(broke.message, /needs \d+ DA/);

  const result = executeMissionPlan(campaign, event.id, 'blackmail', STRONG_PLAN);
  assert.equal(result.ok, true);
  const report = result.report!;
  assert.equal(report.success, report.roll < report.successChance);
  assert.ok(report.strength > 0 && report.insight > 0 && report.strategy > 0);
  assert.ok(report.imperatorReaction.length > 0);
  assert.ok(report.markusReaction.length > 0);
  assert.equal(result.state.lastMissionReport?.id, report.id);
  assert.equal((result.state.missionReports ?? []).length, 1);
  if (report.success) {
    assert.equal(result.state.activeNewsEvents.find((e) => e.id === event.id)?.resolved, true);
  } else {
    assert.equal(result.state.activeNewsEvents.find((e) => e.id === event.id)?.resolved, false);
  }
}],
  ['Markus’s verdict reaches the ledger only after he holds the seat', () => {
  const base = preparedCampaign();
  const event = base.activeNewsEvents[0];
  const plan = 'We will follow the law carefully and transparently.';

  const beforeTakeover = executeMissionPlan(base, event.id, 'blackmail', plan);
  assert.equal(beforeTakeover.ok, true, beforeTakeover.message);
  assert.equal(
    beforeTakeover.state.markusDispleasure,
    undefined,
    'without a takeover the meter is not created'
  );

  const taken = forceMarkusTakeover(base);
  const assessment = assessMissionPlan(taken, event, 'blackmail', plan)!;
  const afterTakeover = executeMissionPlan(taken, event.id, 'blackmail', plan);
  assert.equal(afterTakeover.ok, true, afterTakeover.message);
  assert.equal(
    afterTakeover.state.markusDispleasure,
    Math.max(0, Math.min(100, markusApprovalDelta(assessment.markusApproval))),
    'the graded verdict moves the persisted meter'
  );
}],
];





test('missionPlannerEngine.test.ts — 5 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'missionPlannerEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

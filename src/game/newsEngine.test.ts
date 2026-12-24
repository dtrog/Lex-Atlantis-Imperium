// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyGeopoliticalNewsEvents,
  advanceGlobalCycle,
  resolveNewsCounterAction,
  createInitialCampaign,
} from './strategyEngine';
import { assessImperialThreat } from './imperialMissionEngine';
import type { CampaignState, GeopoliticalNewsEvent, StandingMission } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

function newsEvent(over: Partial<GeopoliticalNewsEvent> = {}): GeopoliticalNewsEvent {
  return {
    id: 'news_test_1',
    headline: 'Regulators tighten AI oversight',
    category: 'AI Regulation',
    targetNationId: 'europa',
    summary: 'A foreign bloc moves against Atlantis.',
    regulatoryGripDelta: 8,
    stabilityDelta: -3,
    counterActionLabel: 'Counter',
    counterActionDescription: 'x',
    counterDinariiCost: 80,
    counterDominanceGain: 6,
    counterGripReduction: 12,
    sources: [],
    resolved: false,
    parsedAt: 'now',
    ...over,
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['applyGeopoliticalNewsEvents stamps polarity, expiry, and links missions', () => {
  const base = createInitialCampaign(PROFILE);
  const mission: StandingMission = {
    id: 'm_news',
    title: 'Live Mandate',
    targetNationId: 'europa',
    missionType: 'assassination',
    markusBriefing: 'x',
    tacticalObjective: 'x',
    bonusDinarii: 100,
    historicalPrecedent: 'x',
    source: 'iac',
    generatedCycle: 0,
  };
  const ev = newsEvent({ linkedMission: mission });
  const next = applyGeopoliticalNewsEvents(base, [ev]);

  assert.equal(next.activeNewsEvents[0].polarity, 'threat', 'default polarity is threat');
  assert.equal(next.activeNewsEvents[0].expiresCycle, base.cycle + 6);
  assert.ok(next.newsAutoBriefing, 'briefing is set');
  assert.equal(next.standingMissions.find((m) => m.id === 'm_news')?.linkedNewsEventId, 'news_test_1');
}],
  ['resolveNewsCounterAction exploits opportunities with a reward', () => {
  const base = createInitialCampaign(PROFILE);
  const mission: StandingMission = {
    id: 'm_opp', title: 'x', targetNationId: 'europa', missionType: 'siege',
    markusBriefing: 'x', tacticalObjective: 'x', bonusDinarii: 100,
    historicalPrecedent: 'x', source: 'iac', generatedCycle: 0,
  };
  const ev = newsEvent({
    id: 'news_opp',
    polarity: 'opportunity',
    linkedMission: mission,
    opportunityReward: { dominance: 5, dinarii: 300, energy: 20 },
  });
  const withNews = applyGeopoliticalNewsEvents(base, [ev]);
  const beforeDinarii = withNews.dinarii;

  const resolved = resolveNewsCounterAction(withNews, 'news_opp');
  assert.ok(resolved.dinarii > beforeDinarii, 'opportunity pays out');
  assert.ok(resolved.standingMissions.every((m) => m.id !== 'm_opp'), 'linked mission removed');
  assert.equal(resolved.activeNewsEvents.find((e) => e.id === 'news_opp')!.resolved, true);
}],
  ['advanceGlobalCycle preserves unresolved news missions and expires old events', () => {
  const base = createInitialCampaign(PROFILE);
  const mission: StandingMission = {
    id: 'm_keep', title: 'x', targetNationId: 'europa', missionType: 'siege',
    markusBriefing: 'x', tacticalObjective: 'x', bonusDinarii: 100,
    historicalPrecedent: 'x', source: 'iac', generatedCycle: 0,
  };
  const ev = newsEvent({ id: 'news_keep', linkedMission: mission });
  const withNews = applyGeopoliticalNewsEvents(base, [ev]);
  withNews.standingMissions = [{ ...mission, linkedNewsEventId: 'news_keep' }];

  const advanced = advanceGlobalCycle(withNews);
  assert.ok(
    advanced.standingMissions.some((m) => m.id === 'm_keep'),
    'unresolved news mission survives a cycle'
  );

  // An expired unresolved event lapses.
  const stale = { ...withNews, activeNewsEvents: [{ ...ev, expiresCycle: base.cycle - 1 }] };
  const advancedStale = advanceGlobalCycle(stale);
  assert.equal(advancedStale.activeNewsEvents.some((e) => e.id === 'news_keep' && !e.resolved), false);
}],
  ['assessImperialThreat counts unresolved news threats and foreign grip', () => {
  const base = createInitialCampaign(PROFILE);
  const withoutNews = assessImperialThreat(base);
  const ev = newsEvent();
  const withNews: CampaignState = {
    ...applyGeopoliticalNewsEvents(base, [ev]),
    nations: base.nations.map((n) => (n.id === 'europa' ? { ...n, regulatoryGrip: 70 } : n)),
  };
  const withThreat = assessImperialThreat(withNews);
  assert.ok(withThreat.score >= withoutNews.score, 'news threats raise the score');
}],
];




test('newsEngine.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'newsEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

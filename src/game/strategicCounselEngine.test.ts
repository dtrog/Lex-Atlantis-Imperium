// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { IMPERIAL_DICTATES } from './imperialDictates';
import {
  counselOnThreat,
  councilEnactsLaw,
  proposeThreatMission,
} from './strategicCounselEngine';
import type { CampaignState, GeopoliticalNewsEvent, StandingMission } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const newsEvent = (over: Partial<GeopoliticalNewsEvent> = {}): GeopoliticalNewsEvent => ({
  id: 'news_test',
  headline: 'Foreign tribunal seizes Atlantis trade ledger',
  category: 'AI Regulation',
  targetNationId: 'europa',
  summary: 'A foreign regulatory tribunal has seized the AMS trade ledger and threatens sanctions.',
  regulatoryGripDelta: 8,
  stabilityDelta: -4,
  counterActionLabel: 'Deploy Legio Counter-Policy Ops',
  counterActionDescription: 'Nullify the seizure under §0.6.',
  counterDinariiCost: 120,
  counterDominanceGain: 6,
  counterGripReduction: 12,
  sources: [],
  resolved: false,
  parsedAt: '2025-11-15',
  ...over,
});

const withNews = (): CampaignState => {
  const state = createInitialCampaign(PROFILE);
  return { ...state, activeNewsEvents: [newsEvent()] };
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Markus Vellus and the Imperator assess a threat and recommend laws + a mission', () => {
  const state = withNews();
  const counsel = counselOnThreat(state, 'news_test');
  assert.ok(counsel, 'counsel produced');
  assert.ok(counsel!.assessment.includes('Markus Vellus'), 'Markus speaks');
  assert.ok(counsel!.recommendedLaws.length > 0, 'laws recommended');
  assert.ok(counsel!.strategicPlan.length >= 3, 'a detailed strategic plan');
  assert.ok(counsel!.missionTitle, 'a mission is proposed');
}],
  ['the councils enact laws under Markus Vellus guidance', () => {
  let state = withNews();
  const lawId = 'lex_ultima';
  assert.equal(state.imperialDictates.includes(lawId), false);
  state = councilEnactsLaw(state, lawId);
  assert.equal(state.imperialDictates.includes(lawId), true, 'law enacted');
  // idempotent
  const again = councilEnactsLaw(state, lawId);
  assert.equal(again.imperialDictates.filter((l) => l === lawId).length, 1);
}],
  ['unknown law ids cannot be minted by council enactment', () => {
  const state = withNews();
  const after = councilEnactsLaw(state, 'not_a_real_statute');
  assert.equal(after, state, 'unknown statute is ignored');
  assert.equal(after.imperialDictates.includes('not_a_real_statute' as never), false);
}],
  ['every law counsel recommends is a real, enactable statute', () => {
  const base = createInitialCampaign(PROFILE);
  const events: GeopoliticalNewsEvent[] = [
    newsEvent({ id: 'news_law', category: 'AI Regulation', targetNationId: 'europa' }),
    newsEvent({ id: 'news_blackmail', category: 'Compute & Trade', targetNationId: 'europa' }),
    newsEvent({ id: 'news_siege', category: 'Geopolitics', targetNationId: 'pacific' }),
    newsEvent({ id: 'news_sabotage', category: 'Geopolitics', targetNationId: 'europa' }),
  ];
  const state: CampaignState = { ...base, activeNewsEvents: events };
  const statuteIds = new Set(IMPERIAL_DICTATES.map((dictate) => dictate.id));

  for (const event of events) {
    const counsel = counselOnThreat(state, event.id);
    assert.ok(counsel, `${event.id} produces counsel`);
    for (const lawId of counsel!.recommendedLaws) {
      assert.ok(statuteIds.has(lawId), `${counsel!.approach} recommends unknown law "${lawId}"`);
      const enacted = councilEnactsLaw(state, lawId);
      assert.ok(enacted.imperialDictates.includes(lawId), `"${lawId}" must be enactable`);
    }
  }
}],
  ['a pre-existing deterministic mission id blocks a duplicate even on a legacy unresolved event', () => {
  const state = withNews();
  const legacyMission: StandingMission = {
    id: 'threat_news_test_law',
    title: 'Legacy Statutory Nullification Writ',
    targetNationId: 'europa',
    missionType: 'assassination',
    markusBriefing: 'A standing mandate from an older save.',
    tacticalObjective: 'Draft the nullification writ under §0.6.',
    bonusDinarii: 60,
    historicalPrecedent: '§13.1 Legio Counter-Policy Operations',
    source: 'markus',
    generatedCycle: 1,
  };
  const seeded: CampaignState = {
    ...state,
    standingMissions: [legacyMission, ...state.standingMissions],
  };

  const after = proposeThreatMission(seeded, 'news_test', 'law');
  assert.equal(after, seeded, 'the duplicate id is refused without mutating the state');
  assert.equal(after.standingMissions.filter((m) => m.id === legacyMission.id).length, 1);
  assert.equal(
    after.activeNewsEvents.find((event) => event.id === 'news_test')!.resolved,
    false,
    'the unresolved event is left for its existing mandate'
  );
}],
  ['unknown approaches are rejected and threat missions are idempotent', () => {
  const state = withNews();
  const bad = proposeThreatMission(state, 'news_test', 'bogus' as never);
  assert.equal(bad, state, 'unknown approach never throws or mutates');
  assert.equal(bad.standingMissions.length, state.standingMissions.length);

  const once = proposeThreatMission(state, 'news_test', 'law');
  assert.equal(once.standingMissions.filter((m) => m.id === 'threat_news_test_law').length, 1);
  const twice = proposeThreatMission(once, 'news_test', 'law');
  assert.equal(twice, once, 'a resolved threat or duplicate proposal is a no-op');
  assert.equal(twice.standingMissions.filter((m) => m.id === 'threat_news_test_law').length, 1);
}],
  ['proposing a threat mission resolves the news and creates a standing mission', () => {
  let state = withNews();
  const before = state.standingMissions.length;
  state = proposeThreatMission(state, 'news_test', 'law');
  assert.equal(state.standingMissions.length, before + 1, 'a standing mission is created');
  const mission = state.standingMissions.find((m) => m.id === 'threat_news_test_law')!;
  assert.ok(mission, 'the threat mission exists');
  assert.equal(mission.source, 'markus');
  assert.equal(mission.linkedNewsEventId, 'news_test', 'the mission tracks its news dispatch');
  const resolvedEvent = state.activeNewsEvents.find((e) => e.id === 'news_test')!;
  assert.equal(resolvedEvent.resolved, true, 'the news threat is resolved');
  assert.equal(resolvedEvent.linkedMission?.id, mission.id);
}],
];







test('strategicCounselEngine.test.ts — 7 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'strategicCounselEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

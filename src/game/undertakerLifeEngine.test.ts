// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { stepOperatives, spawnOperative } from './operativeEngine';
import { initialSpouseState } from './spouseDynamics';
import {
  HEIR_DISORDER,
  UNDERTAKER_STIGMA_DECAY,
  UNDERTAKER_STIGMA_GAIN,
  UNDERTAKER_WAGE,
  spouseToleratesUndertaking,
  stepUndertakerLife,
} from './undertakerLifeEngine';
import type { AutonomousAgent, CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

/** A spouse with chosen resilience/cunning and a young heir. */
function withHousehold(base: CampaignState, resilience: number, cunning: number): CampaignState {
  const spouse: AutonomousAgent = {
    id: 'agent_spouse_ut',
    name: 'Livia Vex',
    gender: 'female',
    stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning, resilience },
    designation: 'CON-R',
    role: 'consiliarius_ethicorum',
    officeTitle: 'Consort',
    clauseRef: '§4.4',
    status: 'Living Civic Life',
    location: 'Domus',
    energy: 70,
    loyalty: 70,
    dinarii: 50,
    ethicalScore: 10,
    currentActivity: 'Watching the death carts.',
    activeMission: {
      id: 'am_ut',
      title: 'Duty',
      kind: 'audit',
      targetNationId: 'europa',
      progress: 0,
      rewardDinarii: 10,
      summary: 'Watch the carts.',
    },
    completedMissions: 0,
    relationship: { affinity: 50, bondStatus: 'Friend', owedFavors: 0, lastInteraction: 'Dinner.' },
  };
  const heir: DynastyHeir = {
    id: 'heir_ut',
    name: 'Aulus Vex',
    gender: 'male',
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
  };
  return {
    ...base,
    autonomousAgents: [spouse, ...base.autonomousAgents],
    dynasty: { ...base.dynasty, spouseAgentId: spouse.id, spouseName: spouse.name, heirs: [heir] },
    spouseState: { ...initialSpouseState(), grievance: 30 },
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['only a hardened consort tolerates the Undertaker', () => {
  const base = createInitialCampaign(PROFILE);
  assert.equal(spouseToleratesUndertaking(withHousehold(base, 8, 6)), true, 'resilience + cunning ≥ 12');
  assert.equal(spouseToleratesUndertaking(withHousehold(base, 5, 5)), false, 'the tender-hearted buckle');
}],
  ['being the Undertaker pays, stains the sovereign, and darkens the heirs', () => {
  const base = withHousehold(createInitialCampaign(PROFILE), 5, 5);
  const state = stepUndertakerLife({ ...base, currentOfficeId: 'libitinarius' });
  assert.equal(state.dinarii, base.dinarii + UNDERTAKER_WAGE, 'the trade is highly paid');
  assert.equal(state.undertakerStigma, UNDERTAKER_STIGMA_GAIN, 'the stain begins');
  assert.equal(state.dynasty.heirs[0].psyche, 95, 'the heir sees too much');
  assert.ok(state.spouseState!.grievance > 30, 'the household bears the extra work');
}],
  ['a hardened consort bears the work; a tender one buckles harder', () => {
  const base = createInitialCampaign(PROFILE);
  const hardened = stepUndertakerLife({ ...withHousehold(base, 8, 6), currentOfficeId: 'libitinarius' });
  const tender = stepUndertakerLife({ ...withHousehold(base, 5, 5), currentOfficeId: 'libitinarius' });
  assert.ok(hardened.spouseState!.grievance < tender.spouseState!.grievance);
}],
  ['relinquishing the office lets the stain fade', () => {
  const base = { ...createInitialCampaign(PROFILE), undertakerStigma: 20, currentOfficeId: 'civis' as const };
  assert.equal(stepUndertakerLife(base).undertakerStigma, 20 - UNDERTAKER_STIGMA_DECAY);
}],
  ['an heir broken by the toll develops Corpse dread', () => {
  const base = withHousehold(createInitialCampaign(PROFILE), 5, 5);
  const near = {
    ...base,
    currentOfficeId: 'libitinarius' as const,
    dynasty: { ...base.dynasty, heirs: [{ ...base.dynasty.heirs[0], psyche: 38 }] },
  };
  const next = stepUndertakerLife(near);
  assert.equal(next.dynasty.heirs[0].psyche, 33);
  assert.equal(next.dynasty.heirs[0].disorder, HEIR_DISORDER);
}],
  ['the Undertaker’s ethics bleed is capped at −2 after the stigma gain (Wave 19)', () => {
  const base = withHousehold(createInitialCampaign(PROFILE), 5, 5);
  const bereaved = (undertakerStigma: number, ethicalScore = 0): CampaignState => ({
    ...base,
    currentOfficeId: 'libitinarius',
    undertakerStigma,
    ethicalScore,
  });

  // Stigma 95 + 5 = 100: capped at −2, not the old −5.
  const veteran = stepUndertakerLife(bereaved(95));
  assert.equal(veteran.undertakerStigma, 100);
  assert.equal(veteran.ethicalScore, -2, 'a veteran’s rites bleed −2 ethics, not −5');
  // Wage, spouse and heir expectations carry over unchanged.
  assert.equal(veteran.dinarii, base.dinarii + UNDERTAKER_WAGE, 'the trade still pays');
  assert.equal(veteran.dynasty.heirs[0].psyche, 95, 'the heir still darkens');
  assert.ok(veteran.spouseState!.grievance > 30, 'the household still bears the work');

  // Stigma 35 + 5 = 40: −1.
  const mid = stepUndertakerLife(bereaved(35));
  assert.equal(mid.undertakerStigma, 40);
  assert.equal(mid.ethicalScore, -1);
  // Stigma 15 + 5 = 20 crosses the first threshold: −1.
  const firstBleed = stepUndertakerLife(bereaved(15));
  assert.equal(firstBleed.undertakerStigma, 20);
  assert.equal(firstBleed.ethicalScore, -1);
  // Stigma 0 + 5 = 5: no bleed at all.
  const fresh = stepUndertakerLife(bereaved(0));
  assert.equal(fresh.undertakerStigma, 5);
  assert.equal(fresh.ethicalScore, 0);

  // Ethics stay clamped to −100..100.
  const floored = stepUndertakerLife(bereaved(95, -100));
  assert.equal(floored.ethicalScore, -100, 'the −2 bleed cannot push below −100');
  const ceiling = stepUndertakerLife(bereaved(95, 100));
  assert.equal(ceiling.ethicalScore, 98, 'the −2 bleed applies even at the top of the scale');
}],
  ['the psychiatrist mends an heir broken by the Undertaker’s toll', () => {
  const base = withHousehold(createInitialCampaign(PROFILE), 5, 5);
  const troubled: CampaignState = {
    ...base,
    dinarii: 5000,
    dynasty: { ...base.dynasty, heirs: [{ ...base.dynasty.heirs[0], psyche: 20, disorder: HEIR_DISORDER }] },
  };
  const spawned = spawnOperative(troubled, 'psychiatrist').state;
  const stepped = stepOperatives(spawned);
  const heir = stepped.dynasty.heirs[0];
  assert.equal(heir.disorder, null, 'the psychiatrist mends the heir');
  assert.ok((heir.psyche ?? 0) > 20, 'their psyche recovers');
}],
];







test('undertakerLifeEngine.test.ts — 7 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'undertakerLifeEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

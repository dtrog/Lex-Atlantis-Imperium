import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { answerVettingInquiry, completeVettingDuel, VETTING_INQUIRIES } from './polityEngine';
import {
  canAccessStageFeature,
  deriveProgressionStage,
  getAllowedPolitySubTabsForStage,
  getAllowedTheatersForStage,
  getCampaignObjectives,
  getGuidedNextStep,
  nextObjectives,
} from './progressionGuide';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Aurelia Vex',
  gender: 'female' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

test('a new campaign starts with the vetting objective', () => {
  const base = createInitialCampaign(PROFILE);
  const objectives = getCampaignObjectives(base);
  assert.ok(objectives.length >= 8);
  assert.equal(objectives[0].id, 'vetting');
  assert.equal(objectives[0].done, false);
  const { next, done, total } = nextObjectives(base, 3);
  assert.equal(next.length, 3);
  assert.equal(done, 0);
  assert.equal(total, objectives.length);
});

test('objectives complete as the campaign advances (first_arena uses gladiatorWins)', () => {
  const base = createInitialCampaign(PROFILE);
  const tournamentsOnly: CampaignState = {
    ...base,
    vetting: { ...base.vetting, completed: true },
    gladiatorWins: 0,
    arenaRecord: { tournamentsHeld: 2, tournamentsWon: 2, spectacleHigh: 40, crowdFervor: 20 },
  };
  assert.equal(
    getCampaignObjectives(tournamentsOnly).find((o) => o.id === 'first_arena')?.done,
    false,
    'legacy auto-tournament count must not complete first_arena'
  );

  const advanced: CampaignState = {
    ...base,
    vetting: { ...base.vetting, completed: true },
    gladiatorWins: 1,
    researchedTechs: ['aether_condenser'],
    powerPlants: [{ id: 'plant_1', name: 'Aether Coil', tier: 1, output: 20, builtCycle: 1 }],
    wonderWeapons: ['sonnengewehr'],
    imperatorArenaDemand: null,
  };
  const objectives = getCampaignObjectives(advanced);
  const byId = new Map(objectives.map((o) => [o.id, o]));
  assert.equal(byId.get('vetting')?.done, true);
  assert.equal(byId.get('first_arena')?.done, true);
  assert.equal(byId.get('first_research')?.done, true);
  assert.equal(byId.get('power_plant')?.done, true);
  assert.equal(byId.get('first_wunderwaffe')?.done, true);
});

test('a standing Imperator demand is surfaced with its reward', () => {
  const base = createInitialCampaign(PROFILE);
  const withDemand: CampaignState = {
    ...base,
    imperatorArenaDemand: {
      id: 'demand_ui',
      cycle: 2,
      title: 'The Gilded Pram',
      description: 'The Imperator wants a humiliation.',
      category: 'any',
      requiredTags: ['humiliated'],
      minSpectacle: 50,
      rewardDinarii: 300,
      rewardFervor: 12,
      suspicionOnFail: 10,
      tone: 'humiliation',
    },
  };
  const objective = getCampaignObjectives(withDemand).find((o) => o.id === 'imperator_demand');
  assert.ok(objective);
  assert.equal(objective!.done, false);
  assert.match(objective!.detail, /300 DA/);
  assert.match(objective!.detail, /Gilded Pram/);
});

test('deriveProgressionStage progresses cleanly through all 5 stages without skipping citizen', () => {
  let state = createInitialCampaign(PROFILE);
  assert.equal(deriveProgressionStage(state), 'vetting');
  assert.deepEqual(getAllowedTheatersForStage('vetting', false), ['polity', 'world3d', 'codex']);
  assert.deepEqual(getAllowedTheatersForStage('vetting', true), ['polity', 'world3d', 'codex', 'combat']);
  assert.deepEqual(getAllowedPolitySubTabsForStage('vetting'), []);
  assert.equal(canAccessStageFeature(state, 'wartable'), false);
  assert.equal(canAccessStageFeature(state, 'vetting_trial'), true);

  // Answer all 4 vetting inquiries and win Regula Octava -> must land in 'citizen' at 20% dominance!
  for (const inq of state.vetting.inquiries ?? VETTING_INQUIRIES) {
    const idx = inq.options.findIndex((o) => o.isAligned);
    state = answerVettingInquiry(state, inq.id, idx).state;
  }
  state = completeVettingDuel(state);
  assert.equal(state.vetting.completed, true);
  assert.equal(state.dominance, 20, 'vetting completion adds +2% Dominance (18 -> 20)');
  assert.equal(deriveProgressionStage(state), 'citizen', 'citizen stage is never skipped');
  assert.deepEqual(getAllowedTheatersForStage('citizen', false), [
    'polity',
    'world3d',
    'skills',
    'armory',
    'codex',
  ]);
  assert.equal(canAccessStageFeature(state, 'alley_brawl'), true);
  assert.equal(canAccessStageFeature(state, 'wartable'), false);

  // Magistrate unlocks on Rank 2 office (e.g. vetting_agent) or dom >= 26 or cycle >= 3
  const magistrate: CampaignState = { ...state, currentOfficeId: 'vetting_agent' };
  assert.equal(deriveProgressionStage(magistrate), 'magistrate');
  assert.equal(canAccessStageFeature(magistrate, 'wartable'), true);
  assert.equal(canAccessStageFeature(magistrate, 'polity_lineage'), false);

  // Domus unlocks on courtship progress > 0, marriage, heirs, Rank >= 3, or dom >= 28
  const domus: CampaignState = {
    ...magistrate,
    courtship: { agentId: 'agent_aurelia', progress: 20, giftsGiven: 1, chatRounds: 0 },
  };
  assert.equal(deriveProgressionStage(domus), 'domus');
  assert.equal(canAccessStageFeature(domus, 'polity_lineage'), true);
  assert.equal(canAccessStageFeature(domus, 'wunderwaffen'), false);

  // Hegemon unlocks on Rank >= 4 or dominance >= 45
  const hegemon: CampaignState = { ...domus, dominance: 45 };
  assert.equal(deriveProgressionStage(hegemon), 'hegemon');
  assert.equal(canAccessStageFeature(hegemon, 'swarms'), true);
  assert.equal(canAccessStageFeature(hegemon, 'wunderwaffen'), true);

  // Guided next steps reflect each stage cleanly
  assert.equal(getGuidedNextStep(createInitialCampaign(PROFILE)).stageNumber, 1);
  assert.equal(getGuidedNextStep(state).stageNumber, 2);
  assert.equal(getGuidedNextStep(magistrate).stageNumber, 3);
  assert.equal(getGuidedNextStep(domus).stageNumber, 4);
  assert.equal(getGuidedNextStep(hegemon).stageNumber, 5);
});

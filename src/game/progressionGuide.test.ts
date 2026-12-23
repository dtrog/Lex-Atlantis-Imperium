import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { answerVettingInquiry, completeVettingDuel, VETTING_INQUIRIES } from './polityEngine';
import { CIVIC_DUTIES } from './civicRoleEngine';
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

test('W2-KINDS-02 — a Stage-4 household is told where its own vice lives', () => {
  const base = createInitialCampaign(PROFILE);
  const household: CampaignState = {
    ...base,
    vetting: { ...base.vetting, completed: true },
    currentOfficeId: 'civis',
    unlockedOfficeIds: ['aspirans', 'civis'],
    dominance: 30,
    cycle: 2,
    dynasty: {
      ...base.dynasty,
      spouseName: 'Livia Vex',
      heirs: [
        {
          id: 'heir_guide',
          name: 'Aemilia Vex',
          gender: 'female',
          // Grit below the Mädchen bar: the guide stays on the Domus Hub rite.
          stats: { might: 2, agility: 2, intellect: 5, charisma: 5, cunning: 4, resilience: 2 },
          generation: 2,
          bornCycle: 1,
          ageCycles: 4,
          parentSpouseName: 'Livia Vex',
          inheritedTraitIds: [],
          potentialStats: {},
          doctrineFocus: 'Martial',
          isDesignatedHeir: false,
          tutoringLevel: 0,
          affinity: 40,
          politicalStance: 'Civic Reform',
          autonomyMood: 'Harmonious',
          willingToJoinMission: true,
          psyche: 100,
        },
      ],
    },
  };
  const guided = getGuidedNextStep(household);
  assert.equal(guided.title, 'Hold a rite in the Domus Hub');
  assert.match(guided.detail, /Vice & Labs/);
  assert.match(guided.detail, /your own habit/);
  assert.match(guided.detail, /Take Soma/);

  // Stage 5 also names where the dark instruments live.
  const hegemon = getGuidedNextStep({ ...household, dominance: 45 });
  assert.equal(hegemon.stageNumber, 5);
  assert.match(hegemon.detail, /Operative Cadre|interrogation theatre|Vice & Labs/);

  // Copy-only: the stage itself is unchanged.
  assert.equal(deriveProgressionStage(household), 'domus');
  assert.equal(deriveProgressionStage({ ...household, dominance: 45 }), 'hegemon');
});

test("W2-KINDS-02 — the Broker's Scale objective is shown until the last result paid coin", () => {
  const base = createInitialCampaign(PROFILE);
  const before = getCampaignObjectives(base).find((o) => o.id === 'brokers_scale');
  assert.ok(before, 'the dark-signpost objective is listed');
  assert.equal(before?.done, false);
  assert.match(before?.title ?? '', /Gutter's Cut/);
  assert.match(before?.detail ?? '', /Broker's Scale/);
  assert.match(before?.detail ?? '', /Gutter's Cut/);
  assert.ok(before && before.priority > 5, 'it does not displace the opening objectives');

  // The Gutter's Cut by definition is the choice whose effects pay coin.
  const paid = civicDutyChoices().find(({ choice }) => (choice.effects.dinarii ?? 0) > 0);
  assert.ok(paid, 'at least one authored choice pays coin');
  const took: CampaignState = {
    ...base,
    civicRole: {
      ...(base.civicRole ?? {}),
      lastResult: {
        dutyId: paid!.duty.id,
        choiceId: paid!.choice.id,
        label: `${paid!.duty.title} — ${paid!.choice.label}`,
        text: paid!.choice.outcome,
        cycle: 2,
      },
    },
  };
  const after = getCampaignObjectives(took).find((o) => o.id === 'brokers_scale');
  assert.equal(after?.done, true, 'a recorded paying choice marks the cut as taken');

  const notPaid = civicDutyChoices().find(({ choice }) => (choice.effects.dinarii ?? 0) <= 0);
  assert.ok(notPaid);
  const clean: CampaignState = {
    ...base,
    civicRole: {
      ...(base.civicRole ?? {}),
      lastResult: {
        dutyId: notPaid!.duty.id,
        choiceId: notPaid!.choice.id,
        label: `${notPaid!.duty.title} — ${notPaid!.choice.label}`,
        text: notPaid!.choice.outcome,
        cycle: 2,
      },
    },
  };
  assert.equal(
    getCampaignObjectives(clean).find((o) => o.id === 'brokers_scale')?.done,
    false,
    'a choice that paid nothing does not complete the dark objective'
  );
});

/** The authored duty + choice pairs (used by the W2-KINDS-02 proxy test). */
function civicDutyChoices() {
  return CIVIC_DUTIES.flatMap((duty) => duty.choices.map((choice) => ({ duty, choice })));
}

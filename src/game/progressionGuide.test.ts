import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { getCampaignObjectives, nextObjectives } from './progressionGuide';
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

test('objectives complete as the campaign advances', () => {
  const base = createInitialCampaign(PROFILE);
  const advanced: CampaignState = {
    ...base,
    vetting: { ...base.vetting, completed: true },
    researchedTechs: ['aether_condenser'],
    powerPlants: [{ id: 'plant_1', name: 'Aether Coil', tier: 1, output: 20, builtCycle: 1 }],
    wonderWeapons: ['sonnengewehr'],
    arenaRecord: { tournamentsHeld: 1, tournamentsWon: 1, spectacleHigh: 40, crowdFervor: 20 },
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

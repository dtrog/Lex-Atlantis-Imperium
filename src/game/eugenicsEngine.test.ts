import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  chooseEugenicsTraits,
  enslaveUnfitHeir,
  isHeirFit,
  listUnfitHeirs,
  terminateUnfitHeir,
  terminateUnfitLineage,
} from './eugenicsEngine';
import { computeBrands } from './deedsEngine';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const makeHeir = (id: string, traits: DynastyHeir['inheritedTraitIds']): DynastyHeir => ({
  id,
  name: id,
  gender: 'male',
  stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
  generation: 2,
  bornCycle: 0,
  ageCycles: 5,
  parentSpouseName: 'Livia',
  inheritedTraitIds: traits,
  potentialStats: {},
  doctrineFocus: 'Martial',
  isDesignatedHeir: false,
  tutoringLevel: 0,
  affinity: 50,
  politicalStance: 'Iron Tyranny',
  autonomyMood: 'Harmonious',
  willingToJoinMission: false,
});

const withHeirs = (): CampaignState => {
  const state = createInitialCampaign(PROFILE);
  return {
    ...state,
    dinarii: 10000,
    dynasty: {
      ...state.dynasty,
      heirs: [
        makeHeir('heir_fit', ['iron_blooded', 'ruthless_machiavellian']),
        makeHeir('heir_unfit', ['benevolent_steward']),
      ],
    },
  };
};

test('the trait standard decides which heirs fit the Imperium', () => {
  const state = withHeirs();
  const policy = { active: true, approvedTraits: ['iron_blooded'] as DynastyHeir['inheritedTraitIds'], rejectedTraits: ['benevolent_steward'] as DynastyHeir['inheritedTraitIds'] };

  const fitHeir = state.dynasty.heirs.find((h) => h.id === 'heir_fit')!;
  const unfitHeir = state.dynasty.heirs.find((h) => h.id === 'heir_unfit')!;
  assert.equal(isHeirFit(fitHeir, policy), true, 'iron-blooded heir fits');
  assert.equal(isHeirFit(unfitHeir, policy), false, 'benevolent heir is rejected');

  const evaluated = { ...state, eugenicsPolicy: policy };
  assert.deepEqual(listUnfitHeirs(evaluated).map((heir) => heir.id), ['heir_unfit']);
});

test('unfit heirs are terminated, enslaved, or purged', () => {
  let state = chooseEugenicsTraits(withHeirs(), ['iron_blooded'], ['benevolent_steward']);
  assert.deepEqual(listUnfitHeirs(state).map((heir) => heir.id), ['heir_unfit']);

  const terminated = terminateUnfitHeir(state, 'heir_unfit');
  assert.equal(terminated.ok, true);
  assert.equal(terminated.state.dynasty.heirs.some((h) => h.id === 'heir_unfit'), false);
  assert.ok(terminated.state.dinarii > state.dinarii, 'termination yields income');
  assert.ok(computeBrands(terminated.state).includes('Child Killer'), 'branded a Child Killer');
  assert.ok(
    (terminated.state.remains ?? []).some((r) => r.name === 'heir_unfit' && r.kind === 'heir'),
    'the terminated heir queues for the Libitinarius'
  );

  // Enslavement: convert to a slave + an organic power plant.
  let state2 = chooseEugenicsTraits(withHeirs(), ['iron_blooded'], ['benevolent_steward']);
  const enslaved = enslaveUnfitHeir(state2, 'heir_unfit');
  assert.equal(enslaved.ok, true);
  assert.equal(enslaved.state.slaves.some((s) => s.origin === 'Eternal Enslavement'), true);
  assert.equal(enslaved.state.powerPlants.some((p) => p.name === 'Organic Power Plant'), true);
  assert.ok(computeBrands(enslaved.state).includes('Eugenicist'), 'branded a Eugenicist');

  // Purge the remaining unfit lineage.
  let state3 = chooseEugenicsTraits(withHeirs(), ['iron_blooded'], ['benevolent_steward']);
  const purged = terminateUnfitLineage(state3);
  assert.equal(purged.ok, true);
  assert.equal(listUnfitHeirs(purged.state).length, 0);
  assert.ok(computeBrands(purged.state).includes('Familicide'), 'branded Familicide');
});

test('current policy is the only fitness verdict', () => {
  const initial = withHeirs();
  const policy = { active: true, approvedTraits: ['iron_blooded'] as DynastyHeir['inheritedTraitIds'], rejectedTraits: ['benevolent_steward'] as DynastyHeir['inheritedTraitIds'] };
  const governed: CampaignState = { ...initial, eugenicsPolicy: policy };
  assert.deepEqual(listUnfitHeirs(governed).map((heir) => heir.id), ['heir_unfit']);
  assert.equal(terminateUnfitHeir(governed, 'heir_unfit').ok, true, 'uncached heirs still receive the current verdict');

  const abolished: CampaignState = {
    ...initial,
    eugenicsPolicy: { ...policy, active: false },
  };
  assert.deepEqual(listUnfitHeirs(abolished), []);
  assert.equal(terminateUnfitHeir(abolished, 'heir_unfit').ok, false, 'abolished policy makes every heir fit');
});

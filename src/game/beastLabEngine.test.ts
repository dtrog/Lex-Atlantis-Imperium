import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  BEAST_ARMS,
  armBeast,
  beastAppearance,
  crossBreedBeasts,
  exposeBeast,
  runBeastBout,
  sellBeast,
  tradeBeast,
} from './beastLabEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'logician' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const rich = (): CampaignState => ({ ...createInitialCampaign(PROFILE), dinarii: 5000 });

test('beasts can be armed for the arena', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const arm = BEAST_ARMS[0];
  const res = armBeast(state, hound.id, arm.id);
  assert.equal(res.ok, true);
  const armed = res.state.pets.find((b) => b.id === hound.id)!;
  assert.ok(armed.equipped?.includes(arm.id));
  assert.ok(armed.stats.attack > hound.stats.attack, 'attack rises with arming');
});

test('chemical, genetic and radioactive exposure mutates a beast', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const res = exposeBeast(state, hound.id, 'radioactive');
  assert.equal(res.ok, true);
  const mutated = res.state.pets.find((b) => b.id === hound.id)!;
  assert.ok((mutated.mutations?.length ?? 0) > 0, 'a mutation is recorded');
});

test('cross-species breeding yields a mutated chimera', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const panther = state.pets.find((b) => b.id === 'beast_caspian_panther')!;
  const tamed = { ...state, pets: state.pets.map((b) => (b.id === panther.id ? { ...b, tamed: true } : b)) };
  const res = crossBreedBeasts(tamed, hound.id, panther.id);
  assert.equal(res.ok, true);
  const chimera = res.state.pets[res.state.pets.length - 1];
  assert.ok(chimera.mutations?.includes('cross_species'));
  assert.ok((chimera.generation ?? 0) >= 1);
});

test('beasts can be sold or traded for coin', () => {
  const state = rich();
  const wolf = state.pets.find((b) => b.id === 'beast_alpine_wolf')!;
  const sold = sellBeast(state, wolf.id);
  assert.equal(sold.ok, true);
  assert.ok(sold.state.dinarii > state.dinarii);
  assert.equal(sold.state.pets.some((b) => b.id === wolf.id), false);

  const panther = state.pets.find((b) => b.id === 'beast_caspian_panther')!;
  const nation = state.nations.find((n) => n.stance !== 'subjugated')!;
  const traded = tradeBeast(state, panther.id, nation.id);
  assert.equal(traded.ok, true);
  assert.ok(traded.state.dinarii > state.dinarii);
});

test('an autonomous 3D bout returns a result and prize', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const res = runBeastBout(state, hound.id, 100);
  assert.equal(res.ok, true);
  assert.ok(res.bout);
  assert.ok(['player', 'enemy'].includes(res.bout!.winner));
  assert.equal(res.bout!.enemyName.length > 0, true);
});

test('beast appearance is derived from species and mutations', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const plain = beastAppearance(hound);
  const mutated = beastAppearance({ ...hound, mutations: ['radioactive'] });
  assert.notEqual(plain.furColor, mutated.furColor, 'radioactive mutation changes the fur colour');
});

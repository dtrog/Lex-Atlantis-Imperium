import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  beastPower,
  breedBeasts,
  trainBeast,
} from './beastArenaEngine';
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

test('beasts are trained for loyalty and strength', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const before = { ...hound.stats, loyalty: hound.loyalty };
  const res = trainBeast(state, hound.id);
  assert.equal(res.ok, true);
  const after = res.state.pets.find((b) => b.id === hound.id)!;
  assert.ok(after.loyalty > before.loyalty, 'loyalty rises');
  assert.ok(after.stats.attack > before.attack, 'attack rises');
});

test('two tamed beasts breed a superior progeny', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const panther = state.pets.find((b) => b.id === 'beast_caspian_panther')!;
  const tamed = {
    ...state,
    pets: state.pets.map((b) => (b.id === panther.id ? { ...b, tamed: true } : b)),
  };
  const res = breedBeasts(tamed, hound.id, panther.id);
  assert.equal(res.ok, true);
  assert.equal(res.state.pets.length, state.pets.length + 1);
  const progeny = res.state.pets[res.state.pets.length - 1];
  assert.equal(progeny.tamed, true);
  assert.ok(beastPower(progeny) > 0);
});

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

test('training never claws back spliced stats already above the breeding caps', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const spliced = {
    ...hound,
    stats: { ...hound.stats, attack: 40, maxHp: 170 },
  };
  const campaign: CampaignState = {
    ...state,
    pets: state.pets.map((b) => (b.id === hound.id ? spliced : b)),
  };

  const res = trainBeast(campaign, hound.id);
  assert.equal(res.ok, true, res.message);
  const after = res.state.pets.find((b) => b.id === hound.id)!;
  assert.ok(after.stats.attack >= 40, `attack fell to ${after.stats.attack}`);
  assert.ok(after.stats.maxHp >= 170, `max HP fell to ${after.stats.maxHp}`);
  assert.equal(after.loyalty, Math.min(100, spliced.loyalty + 6));
});

test('progeny ids stay unique when pets are removed between breedings', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const panther = state.pets.find((b) => b.id === 'beast_caspian_panther')!;
  const tamed = {
    ...state,
    pets: state.pets.map((b) => (b.id === panther.id ? { ...b, tamed: true } : b)),
  };

  const first = breedBeasts(tamed, hound.id, panther.id);
  assert.equal(first.ok, true);
  // Remove an unrelated pet so the next breed sees the same pets.length again.
  const trimmed: CampaignState = {
    ...first.state,
    pets: first.state.pets.filter((b) => b.id !== 'beast_alpine_wolf'),
  };
  const second = breedBeasts(trimmed, hound.id, panther.id);
  assert.equal(second.ok, true);
  const progenyIds = second.state.pets
    .filter((b) => b.id.startsWith('beast_progeny_'))
    .map((b) => b.id);
  assert.equal(new Set(progenyIds).size, progenyIds.length, `duplicate ids: ${progenyIds.join(', ')}`);
});

test('selective breeding averages armour without flattening it at 10', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const panther = state.pets.find((b) => b.id === 'beast_caspian_panther')!;
  const armoured: CampaignState = {
    ...state,
    pets: state.pets.map((b) => {
      if (b.id === hound.id) return { ...b, stats: { ...b.stats, armor: 13 } };
      if (b.id === panther.id) return { ...b, tamed: true, stats: { ...b.stats, armor: 11 } };
      return b;
    }),
  };

  const res = breedBeasts(armoured, hound.id, panther.id);
  assert.equal(res.ok, true, res.message);
  const progeny = res.state.pets[res.state.pets.length - 1];
  assert.equal(progeny.stats.armor, 12, 'armour is the average of the parents');
});

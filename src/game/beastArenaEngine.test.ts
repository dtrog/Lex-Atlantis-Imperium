import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  beastPower,
  breedBeasts,
  enterArenaCompetition,
  enterSentientInArena,
  trainBeast,
} from './beastArenaEngine';
import type { BeastCompanion, CampaignState } from './types';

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

test('arena gambling pays out on the wager', () => {
  const state = rich();
  const beast = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const res = enterArenaCompetition(state, beast.id, 100);
  assert.equal(res.ok, true);
  const delta = res.state.dinarii - state.dinarii;
  assert.ok(delta === 100 || delta === -100, 'wager is won or lost');
});

test('the evil sovereign can send a slave into the arena', () => {
  const base = rich();
  const slave = {
    id: 'slave_arena',
    name: 'Draven',
    gender: 'male' as const,
    origin: 'Test',
    capturedCycle: 0,
    stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
    working: false,
    health: 80,
    workRate: 40,
    rations: 'full' as const,
  };
  const good = { ...base, ethicalScore: 40, slaves: [slave] };
  assert.equal(enterSentientInArena(good, slave.id, 'slave', 50).ok, false, 'requires an evil sovereign');

  const evil = { ...base, ethicalScore: -60, slaves: [slave] };
  const res = enterSentientInArena(evil, slave.id, 'slave', 50);
  assert.equal(res.ok, true);
  assert.equal(res.state.slaves.some((s) => s.id === slave.id), false, 'the victim is removed');
  assert.ok(res.state.ethicalScore < evil.ethicalScore, 'the act stains the soul');
});

// A single beast template with a fixed power so winChance is identical across
// ids; only the id can change the roll trace.
const arenaBeast = (id: string): BeastCompanion => ({
  id,
  name: id,
  species: 'Test War Beast',
  origin: 'Wild Beast',
  summary: 'A test beast for the sand.',
  costDinarii: 100,
  tamed: true,
  loyalty: 50,
  stats: { maxHp: 60, attack: 15, armor: 3, moveRange: 3 },
  abilityId: 'beast_maul',
  mutations: [],
});

test('arena rolls hash the beast id, so same-length ids trace differently', () => {
  const idA = 'beast_key_alpha'; // equal length…
  const idB = 'beast_key_bravo'; // …but distinct content
  assert.equal(idA.length, idB.length, 'the two keys share a length');

  const base = rich();
  const trace = (beast: BeastCompanion): boolean[] => {
    const out: boolean[] = [];
    for (let cycle = 0; cycle <= 120; cycle += 1) {
      const state: CampaignState = { ...base, cycle, pets: [beast] };
      const res = enterArenaCompetition(state, beast.id, 100);
      out.push(res.state.dinarii > state.dinarii); // true === won
    }
    return out;
  };

  // Identical stats → identical winChance, so only the hashed id can differ.
  assert.notDeepEqual(trace(arenaBeast(idA)), trace(arenaBeast(idB)), 'same-length ids must not share a roll trace');
});

test('the arena outcome is independent of the wager', () => {
  const base = rich();
  const hound = base.pets.find((b) => b.id === 'beast_molossian_hound')!;
  for (let cycle = 0; cycle <= 100; cycle += 1) {
    const state: CampaignState = { ...base, cycle };
    const low = enterArenaCompetition(state, hound.id, 10);
    const high = enterArenaCompetition(state, hound.id, 500);
    assert.equal(low.state.gladiatorWins, high.state.gladiatorWins, `outcome must not depend on wager (cycle ${cycle})`);
  }
});

test('the sentient arena outcome is independent of the wager', () => {
  const slave = {
    id: 'slave_arena_seed',
    name: 'Draven',
    gender: 'male' as const,
    origin: 'Test',
    capturedCycle: 0,
    stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
    working: false,
    health: 80,
    workRate: 40,
    rations: 'full' as const,
  };
  for (let cycle = 0; cycle <= 100; cycle += 1) {
    const base = { ...rich(), cycle, ethicalScore: -60, slaves: [slave] };
    const low = enterSentientInArena(base, slave.id, 'slave', 10);
    const high = enterSentientInArena(base, slave.id, 'slave', 500);
    // dominance (+2 survive / +4 die) reflects the roll, not the wager.
    assert.equal(low.state.dominance, high.state.dominance, `survival must not depend on wager (cycle ${cycle})`);
  }
});

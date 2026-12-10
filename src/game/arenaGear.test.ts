import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { buyArenaWeapon, equipArenaWeapon, arenaWeaponForFighter, isHybridBeast } from './arenaGear';
import type { ArenaRecord, BeastCompanion, CampaignState } from './types';

function beastFixture(overrides: Partial<BeastCompanion> = {}): BeastCompanion {
  return {
    id: 'beast_test',
    name: 'Test Beast',
    species: 'lion',
    origin: 'Wild Beast',
    summary: 'A test beast.',
    costDinarii: 100,
    tamed: true,
    loyalty: 50,
    stats: { maxHp: 100, attack: 10, armor: 5, moveRange: 3 },
    abilityId: 'beast_bite',
    ...overrides,
  };
}

test('isHybridBeast flags hybrid, cross and chimera species keywords', () => {
  assert.equal(isHybridBeast(beastFixture({ species: 'Aurelian Hybrid-Lion' })), true);
  assert.equal(isHybridBeast(beastFixture({ species: 'Cross-bred Aurochs' })), true);
  assert.equal(isHybridBeast(beastFixture({ species: 'Chimera of the Void' })), true);
  // Matching is case-insensitive.
  assert.equal(isHybridBeast(beastFixture({ species: 'HYBRID LEOPARD' })), true);
});

test('isHybridBeast flags every hybrid mutation tag', () => {
  for (const mutation of ['cross_species', 'genetic_splice', 'sentient_hybrid']) {
    assert.equal(isHybridBeast(beastFixture({ mutations: [mutation] })), true, mutation);
  }
});

test('isHybridBeast returns false for plain species and non-hybrid mutations', () => {
  assert.equal(isHybridBeast(beastFixture({ species: 'lion' })), false);
  assert.equal(isHybridBeast(beastFixture({ species: 'bear' })), false);
  assert.equal(isHybridBeast(beastFixture({ mutations: ['radiation_glow'] })), false);
  assert.equal(isHybridBeast(beastFixture({})), false);
});

const PROFILE = {
  name: 'Lucia Vex',
  gender: 'female' as const,
  roleId: 'tactician' as const,
  companionId: 'sentinel' as const,
  sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const],
};

function campaignWith(overrides: Partial<CampaignState> = {}): CampaignState {
  return { ...createInitialCampaign(PROFILE), dinarii: 1000, ...overrides };
}

test('buyArenaWeapon pays cost and records ownership in the armory', () => {
  const before = campaignWith();
  const res = buyArenaWeapon(before, 'gladius');
  assert.equal(res.ok, true);
  assert.equal(res.state.dinarii, before.dinarii - 80, 'gladius costs 80 DA');
  assert.deepEqual(res.state.arenaArmory, ['gladius']);
  assert.equal(buyArenaWeapon(res.state, 'gladius').ok, false, 'cannot buy twice');
});

test('buyArenaWeapon rejects gear above the current circuit tier', () => {
  const tierZero = campaignWith();
  const low = buyArenaWeapon(tierZero, 'laurel_dominator'); // requires tier 2
  assert.equal(low.ok, false);
  assert.match(low.message, /tier 2/);

  const highRecord: ArenaRecord = { tournamentsHeld: 8, tournamentsWon: 8, spectacleHigh: 50, crowdFervor: 40 };
  const tierThree = campaignWith({ arenaRecord: highRecord });
  assert.equal(buyArenaWeapon(tierThree, 'laurel_dominator').ok, true);
});

test('equipArenaWeapon fits an owned weapon to a loadout and refuses unowned gear', () => {
  const bought = buyArenaWeapon(campaignWith(), 'gladius').state;
  const equipped = equipArenaWeapon(bought, 'child:heir_test', 'gladius');
  assert.equal(equipped.ok, true);
  assert.deepEqual(equipped.state.arenaWeaponLoadouts, { 'child:heir_test': 'gladius' });

  assert.equal(equipArenaWeapon(bought, 'child:heir_test', 'falx').ok, false, 'falx is not owned yet');
  assert.equal(equipArenaWeapon(bought, '', 'gladius').ok, false, 'a loadout key is required');
});

test('arenaWeaponForFighter resolves a beast fitting for its hybrid racing entry', () => {
  const campaign = campaignWith({
    arenaArmory: ['rubber_chicken'],
    arenaWeaponLoadouts: { 'beast:beast_x': 'rubber_chicken' },
  });

  assert.equal(arenaWeaponForFighter(campaign, 'beast', 'beast_x')?.id, 'rubber_chicken');
  assert.equal(
    arenaWeaponForFighter(campaign, 'hybrid', 'beast_x')?.id,
    'rubber_chicken',
    'a hybrid entry shares the underlying beast id'
  );
  assert.equal(arenaWeaponForFighter(campaign, 'child', 'beast_x'), undefined);
  assert.equal(arenaWeaponForFighter(campaign, 'beast', 'missing'), undefined);
});

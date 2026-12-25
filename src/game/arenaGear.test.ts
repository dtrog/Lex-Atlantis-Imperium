// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  ARENA_WEAPONS,
  buyArenaWeapon,
  equipArenaWeapon,
  unequipArenaWeapon,
  normalizeArenaWeaponLoadouts,
  arenaWeaponForFighter,
  getArenaWeapon,
  isHybridBeast,
} from './arenaGear';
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

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['isHybridBeast flags hybrid, cross and chimera species keywords', () => {
  assert.equal(isHybridBeast(beastFixture({ species: 'Aurelian Hybrid-Lion' })), true);
  assert.equal(isHybridBeast(beastFixture({ species: 'Cross-bred Aurochs' })), true);
  assert.equal(isHybridBeast(beastFixture({ species: 'Chimera of the Void' })), true);
  // Matching is case-insensitive.
  assert.equal(isHybridBeast(beastFixture({ species: 'HYBRID LEOPARD' })), true);
}],
  ['isHybridBeast flags every hybrid mutation tag', () => {
  for (const mutation of ['cross_species', 'genetic_splice', 'sentient_hybrid']) {
    assert.equal(isHybridBeast(beastFixture({ mutations: [mutation] })), true, mutation);
  }
}],
  ['isHybridBeast returns false for plain species and non-hybrid mutations', () => {
  assert.equal(isHybridBeast(beastFixture({ species: 'lion' })), false);
  assert.equal(isHybridBeast(beastFixture({ species: 'bear' })), false);
  assert.equal(isHybridBeast(beastFixture({ mutations: ['radiation_glow'] })), false);
  assert.equal(isHybridBeast(beastFixture({})), false);
}],
  ['buyArenaWeapon pays cost and records ownership in the armory', () => {
  const before = campaignWith();
  const res = buyArenaWeapon(before, 'gladius');
  assert.equal(res.ok, true);
  assert.equal(res.state.dinarii, before.dinarii - 80, 'gladius costs 80 DA');
  assert.deepEqual(res.state.arenaArmory, ['gladius']);
  assert.equal(buyArenaWeapon(res.state, 'gladius').ok, false, 'cannot buy twice');
}],
  ['buyArenaWeapon rejects gear above the current circuit tier', () => {
  const tierZero = campaignWith();
  const low = buyArenaWeapon(tierZero, 'laurel_dominator'); // requires tier 2
  assert.equal(low.ok, false);
  assert.match(low.message, /tier 2/);

  const highRecord: ArenaRecord = { tournamentsHeld: 8, tournamentsWon: 8, spectacleHigh: 50, crowdFervor: 40 };
  const tierThree = campaignWith({ arenaRecord: highRecord });
  assert.equal(buyArenaWeapon(tierThree, 'laurel_dominator').ok, true);
}],
  ['equipArenaWeapon fits an owned weapon to a loadout and refuses unowned gear', () => {
  const bought = buyArenaWeapon(campaignWith(), 'gladius').state;
  const equipped = equipArenaWeapon(bought, 'child:heir_test', 'gladius');
  assert.equal(equipped.ok, true);
  assert.deepEqual(equipped.state.arenaWeaponLoadouts, { 'child:heir_test': 'gladius' });

  assert.equal(equipArenaWeapon(bought, 'child:heir_test', 'falx').ok, false, 'falx is not owned yet');
  assert.equal(equipArenaWeapon(bought, '', 'gladius').ok, false, 'a loadout key is required');
}],
  ['arenaWeaponForFighter resolves a beast fitting for its hybrid racing entry', () => {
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
}],
  ['the armory roster matches the documented gear table (doctrine/arena-breeding-gambling.md §III)', () => {
  const expected: Record<string, { cost: number; attack: number; spectacle: number }> = {
    rubber_chicken: { cost: 40, attack: 0, spectacle: 18 },
    man_dress: { cost: 50, attack: 0, spectacle: 16 },
    gladius: { cost: 80, attack: 8, spectacle: 2 },
    trident_net: { cost: 110, attack: 6, spectacle: 6 },
    caestus: { cost: 90, attack: 7, spectacle: 4 },
    falx: { cost: 130, attack: 12, spectacle: 5 },
    beast_goad: { cost: 90, attack: 5, spectacle: 8 },
    laurel_dominator: { cost: 180, attack: 10, spectacle: 10 },
    pacifier_scepter: { cost: 60, attack: -2, spectacle: 22 },
    diaper_of_shame: { cost: 70, attack: -3, spectacle: 26 },
    pram_of_the_fallen: { cost: 140, attack: -4, spectacle: 30 },
    shock_collar: { cost: 100, attack: 3, spectacle: 12 },
    thorn_crown: { cost: 120, attack: 2, spectacle: 14 },
    gilded_manacles: { cost: 110, attack: 1, spectacle: 16 },
    cap_and_bells: { cost: 55, attack: 0, spectacle: 15 },
    wooden_rudis: { cost: 50, attack: 1, spectacle: 18 },
  };
  const byId = Object.fromEntries(ARENA_WEAPONS.map((w) => [w.id, w]));
  assert.deepEqual(Object.keys(byId).sort(), Object.keys(expected).sort(), 'armory holds exactly the documented weapons');
  for (const [id, exp] of Object.entries(expected)) {
    const w = byId[id];
    assert.ok(w, `${id} exists in the armory`);
    assert.equal(w.costDinarii, exp.cost, `${id} costs ${exp.cost} DA`);
    assert.equal(w.attackBonus, exp.attack, `${id} grants ${exp.attack} attack`);
    assert.equal(w.spectacleBonus, exp.spectacle, `${id} grants ${exp.spectacle} spectacle`);
  }
  assert.equal(getArenaWeapon('laurel_dominator')?.requiresCircuitTier, 2, 'Laurel of the Dominator is gated to circuit tier 2');
  assert.equal(getArenaWeapon('pram_of_the_fallen')?.requiresCircuitTier, 1, 'Gilded Pram of the Fallen is gated to circuit tier 1');
}],
  ['buyArenaWeapon refuses when the purse is too light', () => {
  const poor: CampaignState = { ...campaignWith(), dinarii: 39 };
  const res = buyArenaWeapon(poor, 'rubber_chicken');
  assert.equal(res.ok, false);
  assert.match(res.message, /40 DA/);
  assert.equal(res.state.dinarii, 39, 'a refused purchase leaves the purse untouched');
  assert.equal(res.state.arenaArmory, undefined, 'a refused purchase records nothing');
}],
  ['unequipArenaWeapon strips only the chosen loadout and refuses unfitted or unknown keys', () => {
  const campaign = campaignWith({
    arenaArmory: ['gladius', 'rubber_chicken'],
    arenaWeaponLoadouts: {
      'beast:beast_x': 'gladius',
      'slave:s1': 'rubber_chicken',
    },
  });
  const before = JSON.stringify(campaign);
  const stripped = unequipArenaWeapon(campaign, 'beast:beast_x');
  assert.equal(stripped.ok, true);
  assert.deepEqual(stripped.state.arenaWeaponLoadouts, { 'slave:s1': 'rubber_chicken' });
  assert.equal(stripped.state.arenaArmory?.length, 2, 'stripping keeps ownership in the armory');
  assert.match(stripped.message, /Arena Gladius/);
  assert.equal(JSON.stringify(campaign), before, 'the input campaign is not mutated');

  const alreadyBare: CampaignState = { ...campaign, arenaWeaponLoadouts: { 'slave:s1': 'rubber_chicken' } };
  const unfitted = unequipArenaWeapon(alreadyBare, 'beast:beast_x');
  assert.equal(unfitted.ok, false);
  assert.equal(unfitted.state, alreadyBare, 'an unfitted key returns the same reference');
  assert.equal(unfitted.message, 'No arena gear fitted to that fighter.');
  const unknown = unequipArenaWeapon(alreadyBare, 'nonsense');
  assert.equal(unknown.ok, false);
  assert.equal(unknown.state, alreadyBare, 'an unknown key returns the same reference');
  assert.equal(unknown.message, 'No arena gear fitted to that fighter.');
  const empty = unequipArenaWeapon(alreadyBare, '');
  assert.equal(empty.ok, false);
  assert.equal(empty.state, alreadyBare);
  assert.equal(empty.message, 'No arena gear fitted to that fighter.');
  const noMap = unequipArenaWeapon(campaignWith(), 'beast:beast_x');
  assert.equal(noMap.ok, false);
  assert.equal(noMap.message, 'No arena gear fitted to that fighter.');
}],
  ['unequipArenaWeapon strips the beast:/hybrid: twin fitting in both directions', () => {
  const campaign = campaignWith({
    arenaArmory: ['gladius', 'rubber_chicken'],
    arenaWeaponLoadouts: {
      'beast:beast_x': 'gladius',
      'hybrid:beast_x': 'rubber_chicken',
      'slave:s1': 'gladius',
    },
  });
  const stripped = unequipArenaWeapon(campaign, 'beast:beast_x');
  assert.equal(stripped.ok, true);
  assert.deepEqual(stripped.state.arenaWeaponLoadouts, { 'slave:s1': 'gladius' });
  assert.deepEqual(campaign.arenaWeaponLoadouts, {
    'beast:beast_x': 'gladius',
    'hybrid:beast_x': 'rubber_chicken',
    'slave:s1': 'gladius',
  });

  // Asking under the hybrid key strips a legacy beast fitting as well.
  const legacyOnly: CampaignState = {
    ...campaignWith({ arenaWeaponLoadouts: { 'beast:beast_x': 'gladius', 'slave:s1': 'falx' } }),
  };
  const viaHybrid = unequipArenaWeapon(legacyOnly, 'hybrid:beast_x');
  assert.equal(viaHybrid.ok, true);
  assert.deepEqual(viaHybrid.state.arenaWeaponLoadouts, { 'slave:s1': 'falx' });

  // Twin-only Strip names the fitted twin's weapon, never "undefined".
  const twinOnly: CampaignState = {
    ...campaignWith({ arenaWeaponLoadouts: { 'hybrid:beast_x': 'rubber_chicken', 'slave:s1': 'falx' } }),
  };
  const namedTwin = unequipArenaWeapon(twinOnly, 'beast:beast_x');
  assert.equal(namedTwin.ok, true);
  assert.deepEqual(namedTwin.state.arenaWeaponLoadouts, { 'slave:s1': 'falx' });
  assert.match(namedTwin.message, /Ceremonial Rubber Chicken/);
  assert.equal(/undefined/.test(namedTwin.message), false, 'twin-only Strip never names an undefined weapon');

  // Nothing fitted under the key or its twin is refused with the same reference.
  const bare = campaignWith({ arenaWeaponLoadouts: { 'slave:s1': 'falx' } });
  const refused = unequipArenaWeapon(bare, 'hybrid:beast_x');
  assert.equal(refused.ok, false);
  assert.equal(refused.state, bare);
  assert.equal(refused.message, 'No arena gear fitted to that fighter.');
}],
  ['normalizeArenaWeaponLoadouts keeps only known kinds and weapon ids and drops corrupt shapes', () => {
  assert.deepEqual(normalizeArenaWeaponLoadouts(null), {});
  assert.deepEqual(normalizeArenaWeaponLoadouts('nope'), {});
  assert.deepEqual(normalizeArenaWeaponLoadouts([]), {});
  assert.deepEqual(normalizeArenaWeaponLoadouts({}), {});

  const normalized = normalizeArenaWeaponLoadouts({
    'beast:beast_x': 'gladius',
    'hybrid:beast_x': 'rubber_chicken',
    'spouse:agent_a': 'man_dress',
    'child:heir_a': 'caestus',
    'slave:s1': 'falx',
    'ally:battle_a': 'beast_goad',
    // Corrupt keys / values:
    'beast:': 'gladius',
    'nokey': 'gladius',
    'hero:1': 'gladius',
    'pet:1': 'gladius',
    'beast:beast_y': 'bogus_weapon',
    'beast:beast_z': 42,
    'beast:beast_obj': { id: 'gladius' },
    'beast:beast_null': null,
  });
  assert.deepEqual(normalized, {
    'beast:beast_x': 'gladius',
    'hybrid:beast_x': 'rubber_chicken',
    'spouse:agent_a': 'man_dress',
    'child:heir_a': 'caestus',
    'slave:s1': 'falx',
    'ally:battle_a': 'beast_goad',
  });
}],
  ['normalizeArenaWeaponLoadouts caps at 64 valid entries and corrupt leading rows never evict valid ones', () => {
  const raw: Record<string, unknown> = {};
  for (let i = 0; i < 40; i += 1) {
    raw[`corrupt${i}`] = 'gladius';
    raw[`beast:bad${i}`] = 'not_a_weapon';
    raw[`slave:obj${i}`] = { id: 'gladius' };
  }
  for (let i = 0; i < 80; i += 1) {
    raw[`slave:valid${i}`] = 'gladius';
  }
  const normalized = normalizeArenaWeaponLoadouts(raw);
  const keys = Object.keys(normalized);
  assert.equal(keys.length, 64, 'valid entries cap at 64');
  assert.equal(keys[0], 'slave:valid0', 'corrupt leading rows are skipped, not counted');
  assert.equal(keys[63], 'slave:valid63');
  assert.equal(normalized['slave:valid64'], undefined);
}],
];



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











test('arenaGear.test.ts — 13 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaGear.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

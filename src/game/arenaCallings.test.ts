import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  ARENA_CALLINGS,
  ARENA_CALLING_BOON_PER_TIER,
  ARENA_CALLING_IDS,
  ARENA_CALLING_PSYCH_SHIELD_PER_TIER,
  ARENA_CALLING_SPECTACLE_PURSE,
  ARENA_CALLING_STANDING_MAX,
  arenaCallingOffer,
  arenaCallingBoon,
  arenaCallingBoonTier,
  arenaCallingProgressOf,
  arenaCallingRank,
  arenaCallingTradePayout,
  applyArenaCallingBoon,
  normalizeArenaCallings,
  performArenaCallingTrade,
  recordArenaCallingSpectacle,
} from './arenaCallings';
import { beastPower } from './beastArenaEngine';
import { guildBeastSalePrice } from './beastLabEngine';
import { BOUT_PURSES } from './combatEngine';
import { normalizeCampaign } from './saveSystem';
import { slaveValue, SLAVE_MARKET_RESALE_CAP } from './slaveEconomyEngine';
import type {
  AsylumInmate,
  BeastCompanion,
  CampaignState,
  CombatState,
  Prisoner,
  RemainsRecord,
  Slave,
} from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const readyCampaign = (): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    dinarii: 1000,
    vetting: { ...base.vetting, completed: true, duelWon: true },
    currentOfficeId: 'vetting_agent',
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent'],
  };
};

const slave = (id: string, overrides: Partial<Slave> = {}): Slave => ({
  id,
  name: `Slave ${id}`,
  gender: 'male',
  origin: 'Captive',
  capturedCycle: 1,
  stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
  working: false,
  health: 85,
  workRate: 40,
  rations: 'full',
  ...overrides,
});

const beast = (id: string, overrides: Partial<BeastCompanion> = {}): BeastCompanion => ({
  id,
  name: `Beast ${id}`,
  species: 'Test Beast',
  origin: 'Wild Beast',
  summary: 'A test beast.',
  costDinarii: 100,
  tamed: true,
  loyalty: 70,
  stats: { maxHp: 60, attack: 10, armor: 2, moveRange: 3 },
  abilityId: 'beast_bite',
  ...overrides,
});

const inmate = (id: string, overrides: Partial<AsylumInmate> = {}): AsylumInmate => ({
  id,
  name: `Inmate ${id}`,
  originKind: 'citizen',
  originId: 'cit_1',
  psyche: 20,
  disorder: 'Test Melancholy',
  criminalRecord: 20,
  institutionalized: true,
  enslaved: false,
  tortured: false,
  committedCycle: 1,
  ...overrides,
});

const prisoner = (id: string, overrides: Partial<Prisoner> = {}): Prisoner => ({
  id,
  name: `Prisoner ${id}`,
  originNationId: 'n_test',
  originNationName: 'Test Nation',
  source: 'siege',
  capturedCycle: 1,
  infoValue: 20,
  broken: false,
  ...overrides,
});

const remains = (id: string, overrides: Partial<RemainsRecord> = {}): RemainsRecord => ({
  id,
  name: `Remains ${id}`,
  kind: 'slave',
  cause: 'Fell on the sand',
  cycle: 1,
  location: 'Amphitheatrum',
  ...overrides,
});

test('the eight callings have stable ids, rank ladder and standing-scaled payout', () => {
  assert.deepEqual(ARENA_CALLING_IDS, [
    'breeder',
    'slaver',
    'beastmaster',
    'psychiatrist',
    'executioner',
    'eugenicist',
    'chemist',
    'libitinarius',
  ]);
  assert.deepEqual(
    ARENA_CALLINGS.map((c) => c.id),
    [...ARENA_CALLING_IDS]
  );
  assert.equal(new Set(ARENA_CALLINGS.map((c) => c.name)).size, 8);
  assert.equal(
    ARENA_CALLINGS.filter((c) => c.officeId).map((c) => c.officeId).sort().join(','),
    'chemist,eugenicist,executioner,libitinarius,psychiatrist',
    'all five arena-relevant Doctrinal Offices are callings'
  );
  assert.deepEqual(ARENA_CALLING_SPECTACLE_PURSE, {
    breeder: BOUT_PURSES.monstrum_match,
    slaver: BOUT_PURSES.slave_ludus,
    beastmaster: BOUT_PURSES.beast_venatio,
    psychiatrist: BOUT_PURSES.ludi_asyli,
    executioner: BOUT_PURSES.poultry_spectacle,
    eugenicist: BOUT_PURSES.monstrum_match,
    chemist: BOUT_PURSES.captivi_arena,
    libitinarius: BOUT_PURSES.ludi_asyli,
  });
  assert.equal(arenaCallingRank(0).label, 'Apprentice');
  assert.equal(arenaCallingRank(0).nextAt, 30);
  assert.equal(arenaCallingRank(30).label, 'Journeyman');
  assert.equal(arenaCallingRank(60).label, 'Master');
  assert.equal(arenaCallingRank(85).label, 'Grandmaster');
  assert.equal(arenaCallingRank(100).nextAt, null);
  assert.equal(arenaCallingTradePayout(200, 0), 200);
  assert.equal(arenaCallingTradePayout(200, 100), 300);
  assert.equal(arenaCallingTradePayout(200, 50), 250);
  assert.equal(arenaCallingTradePayout(Number.NaN, Number.NaN), 0);
});

test('calling boons unlock at Journeyman/Master/Grandmaster with calling-specific labels and copy', () => {
  assert.equal(ARENA_CALLING_BOON_PER_TIER, 0.08);
  assert.equal(ARENA_CALLING_PSYCH_SHIELD_PER_TIER, 8);
  assert.equal(arenaCallingBoonTier(-10), 0);
  assert.equal(arenaCallingBoonTier(29), 0);
  assert.equal(arenaCallingBoonTier(30), 1);
  assert.equal(arenaCallingBoonTier(59), 1);
  assert.equal(arenaCallingBoonTier(60), 2);
  assert.equal(arenaCallingBoonTier(84), 2);
  assert.equal(arenaCallingBoonTier(85), 3);
  assert.equal(arenaCallingBoonTier(100), 3);
  assert.equal(arenaCallingBoonTier(Number.NaN), 0);
  assert.equal(arenaCallingBoonTier(Number.POSITIVE_INFINITY), 0);
  assert.deepEqual(arenaCallingBoon('breeder', 60), {
    tier: 2,
    label: 'Bloodline Pride',
    detail: 'House +16% max HP in this show.',
  });
  assert.deepEqual(arenaCallingBoon('slaver', 30), {
    tier: 1,
    label: 'Desperation of the Chain',
    detail: 'House +8% attack in this show.',
  });
  assert.deepEqual(arenaCallingBoon('beastmaster', 85), {
    tier: 3,
    label: 'Pack Fury',
    detail: 'House +24% max HP and attack in this show.',
  });
  assert.deepEqual(arenaCallingBoon('psychiatrist', 60), {
    tier: 2,
    label: 'Nerves of Steel',
    detail: 'House +16 starting shield in this show.',
  });
  assert.match(arenaCallingBoon('breeder', 0).detail, /Journeyman \(30 standing\).*8% max HP/);
  assert.match(arenaCallingBoon('beastmaster', 29).detail, /max HP and attack/);
  assert.equal(arenaCallingBoon('psychiatrist', 0).tier, 0);
});

test('arenaCallingOffer exposes boons on gate-locked and live offers and previews the pre-record tier', () => {
  const locked = arenaCallingOffer(createInitialCampaign(PROFILE), 'breeder');
  assert.equal(locked.trade.available, false);
  assert.deepEqual(locked.boon, arenaCallingBoon('breeder', 0), 'the early gate return still carries the tier-0 boon');

  const base: CampaignState = {
    ...readyCampaign(),
    slaves: [slave('show_slave', { health: 70 })],
    arenaCallings: { slaver: { standing: 24, trades: 0, spectacles: 0 } },
  };
  const before = arenaCallingOffer(base, 'slaver');
  assert.equal(before.spectacle.available, true);
  assert.deepEqual(before.boon, arenaCallingBoon('slaver', 24));
  assert.equal(before.boon.tier, 0);
  const recorded = recordArenaCallingSpectacle(base, 'slaver');
  assert.equal(recorded.ok, true, recorded.message);
  const after = arenaCallingOffer(recorded.state, 'slaver');
  assert.equal(arenaCallingProgressOf(recorded.state, 'slaver').standing, 36);
  assert.deepEqual(after.boon, arenaCallingBoon('slaver', 36));
  assert.equal(after.boon.tier, 1, 'the next offer previews the raised tier');
  assert.equal(after.boon.label, 'Desperation of the Chain');
});

test('applyArenaCallingBoon modifies only living player units and never mutates its input', () => {
  const makeCombat = () =>
    ({
      marker: 'preserved',
      units: [
        { id: 'hero', faction: 'player', hp: 100, maxHp: 100, attack: 20, shield: 0 },
        { id: 'ally', faction: 'player', hp: 40, maxHp: 60, attack: 10, shield: 5 },
        { id: 'dead', faction: 'player', hp: 0, maxHp: 50, attack: 30, shield: 3 },
        { id: 'enemy', faction: 'enemy', hp: 100, maxHp: 100, attack: 20, shield: 0 },
      ],
    }) as unknown as CombatState;
  const standing = (id: string, value: number): CampaignState => ({
    ...readyCampaign(),
    arenaCallings: {
      [id as 'breeder']: { standing: value, trades: 0, spectacles: 0 },
    },
  });

  for (const [id, value] of [
    ['breeder', 0],
    ['slaver', 29],
    ['beastmaster', 12],
    ['psychiatrist', 0],
  ] as const) {
    const combat = makeCombat();
    const result = applyArenaCallingBoon(combat, standing(id, value), id);
    assert.equal(result, combat, `${id} below Journeyman changes nothing`);
  }

  const combat = makeCombat();
  const breeder = applyArenaCallingBoon(combat, standing('breeder', 60), 'breeder');
  assert.equal((breeder as unknown as { marker: string }).marker, 'preserved');
  assert.deepEqual(
    breeder.units.map((u) => [u.id, u.hp, u.maxHp, u.attack, u.shield]),
    [
      ['hero', 116, 116, 20, 0],
      ['ally', 50, 70, 10, 5],
      ['dead', 0, 50, 30, 3],
      ['enemy', 100, 100, 20, 0],
    ]
  );
  assert.equal(combat.units[0].hp, 100, 'input units are not mutated');
  assert.notEqual(breeder.units[0], combat.units[0]);
  assert.equal(breeder.units[2], combat.units[2], 'untouched units keep identity');

  const slaver = applyArenaCallingBoon(combat, standing('slaver', 60), 'slaver');
  assert.deepEqual(
    slaver.units.map((u) => [u.id, u.hp, u.maxHp, u.attack, u.shield]),
    [
      ['hero', 100, 100, 23, 0],
      ['ally', 40, 60, 12, 5],
      ['dead', 0, 50, 30, 3],
      ['enemy', 100, 100, 20, 0],
    ]
  );
  const beastmaster = applyArenaCallingBoon(combat, standing('beastmaster', 85), 'beastmaster');
  assert.deepEqual(
    [beastmaster.units[0].hp, beastmaster.units[0].maxHp, beastmaster.units[0].attack],
    [124, 124, 25]
  );
  assert.equal(beastmaster.units[3].attack, 20);
  const psychiatrist = applyArenaCallingBoon(combat, standing('psychiatrist', 30), 'psychiatrist');
  assert.deepEqual(
    psychiatrist.units.map((u) => [u.id, u.shield, u.hp, u.attack]),
    [
      ['hero', 8, 100, 20],
      ['ally', 13, 40, 10],
      ['dead', 3, 0, 30],
      ['enemy', 0, 100, 20],
    ]
  );
  const higherTier = applyArenaCallingBoon(combat, standing('breeder', 30), 'breeder');
  assert.equal(higherTier.units[0].maxHp, 108, 'Journeyman tier is +8%');
  const grand = applyArenaCallingBoon(combat, standing('breeder', 85), 'breeder');
  assert.equal(grand.units[0].maxHp, 124, 'Grandmaster tier is +24%');
});

test('a corrupt or partial combat survives boon application without NaN', () => {
  const combat = {
    units: [{ id: 'odd', faction: 'player', hp: 10, maxHp: Number.NaN, attack: Number.NaN, shield: Number.NaN }],
  } as unknown as CombatState;
  const campaign: CampaignState = {
    ...readyCampaign(),
    arenaCallings: { psychiatrist: { standing: 30, trades: 0, spectacles: 0 } },
  };
  const treated = applyArenaCallingBoon(combat, campaign, 'psychiatrist');
  assert.equal(treated.units[0].shield, 8);
  const beast = applyArenaCallingBoon(combat, { ...campaign, arenaCallings: { breeder: { standing: 30, trades: 0, spectacles: 0 } } }, 'breeder');
  assert.ok(Number.isFinite(beast.units[0].hp));
  assert.ok(Number.isFinite(beast.units[0].maxHp));
  assert.equal(beast.units[0].attack, Number.NaN, 'unrelated corrupt attack is not invented as a stat');
  const slaver = applyArenaCallingBoon(
    combat,
    { ...campaign, arenaCallings: { slaver: { standing: 30, trades: 0, spectacles: 0 } } },
    'slaver'
  );
  assert.equal(slaver.units[0].attack, 0, 'the targeted attack stat is sanitised even when its bonus is zero');
  assert.ok(Number.isFinite(slaver.units[0].attack));
});

test('an unready campaign sees every trade and spectacle locked by the arena gate', () => {
  const fresh = createInitialCampaign(PROFILE);
  for (const id of ARENA_CALLING_IDS) {
    const offer = arenaCallingOffer(fresh, id);
    assert.equal(offer.trade.available, false);
    assert.equal(offer.spectacle.available, false);
    assert.match(`${offer.trade.reason} ${offer.spectacle.reason}`, /Trial of Spirit|unlocked/);
  }
});

test('Breeder: stud contract picks the best bred beast, keeps it, pays standing-scaled fees and locks for the cycle', () => {
  const weak = beast('bred_low', { generation: 1 });
  const best = beast('bred_best', {
    generation: 2,
    stats: { maxHp: 120, attack: 20, armor: 4, moveRange: 3 },
  });
  const wild = beast('wild', { generation: 0, stats: { maxHp: 200, attack: 40, armor: 10, moveRange: 4 } });
  const base: CampaignState = { ...readyCampaign(), pets: [weak, best, wild], activePetId: best.id };
  const offer = arenaCallingOffer(base, 'breeder');
  assert.equal(offer.trade.available, true);
  assert.equal(offer.trade.assetId, best.id, 'the strongest generation 1+ tamed beast is chosen; wild stock is ineligible');
  assert.equal(offer.trade.payout, 20 + beastPower(best));
  assert.equal(offer.spectacle.available, false, 'no tier-2 spliced slave yet');
  assert.match(offer.spectacle.reason, /tier-2/);

  const traded = performArenaCallingTrade(base, 'breeder');
  assert.equal(traded.ok, true, traded.message);
  assert.equal(traded.state.dinarii, base.dinarii + offer.trade.payout!);
  assert.deepEqual(traded.state.pets, base.pets, 'stud contract never sells the beast');
  assert.equal(arenaCallingProgressOf(traded.state, 'breeder').standing, 8);
  assert.equal(arenaCallingProgressOf(traded.state, 'breeder').trades, 1);
  assert.equal(arenaCallingProgressOf(traded.state, 'breeder').lastTradeCycle, base.cycle);
  assert.equal(arenaCallingOffer(traded.state, 'breeder').trade.available, false);
  assert.match(traded.message, new RegExp(best.name));

  const nextCycle: CampaignState = { ...traded.state, cycle: base.cycle + 1 };
  const nextOffer = arenaCallingOffer(nextCycle, 'breeder');
  assert.equal(nextOffer.trade.available, true, 'the trade unlocks in the next cycle');
  assert.ok(
    nextOffer.trade.payout! > offer.trade.payout!,
    'standing raises the next cycle’s stud payout'
  );
  assert.equal(
    performArenaCallingTrade(traded.state, 'breeder').ok,
    false,
    'the same cycle cannot trade twice'
  );
});

test('Beastmaster: brokerage sells the cheapest non-active beast, protects the active beast and respects clone cap', () => {
  const active = beast('active', { costDinarii: 500 });
  const cheap = beast('cheap', { costDinarii: 20 });
  const pricey = beast('pricey', { costDinarii: 500, stats: { maxHp: 150, attack: 30, armor: 6, moveRange: 3 } });
  const base: CampaignState = { ...readyCampaign(), pets: [active, pricey, cheap], activePetId: active.id };
  const offer = arenaCallingOffer(base, 'beastmaster');
  assert.equal(offer.trade.available, true);
  assert.equal(offer.trade.assetId, cheap.id, 'the cheapest non-active beast is offered for sale');
  assert.equal(offer.spectacle.available, true, 'the active tamed beast can stage the Beast Hunt');
  assert.equal(offer.spectacle.assetId, active.id);
  const traded = performArenaCallingTrade(base, 'beastmaster');
  assert.equal(traded.ok, true, traded.message);
  assert.equal(traded.state.pets.some((b) => b.id === cheap.id), false, 'the sold beast leaves the roster');
  assert.equal(traded.state.pets.some((b) => b.id === active.id), true, 'the active beast is never sold');
  assert.equal(traded.state.dinarii, base.dinarii + offer.trade.payout!);
  const onlyActive: CampaignState = { ...base, pets: [active] };
  assert.equal(arenaCallingOffer(onlyActive, 'beastmaster').trade.available, false);

  const clone = beast('clone', { cloneOf: 'parent', costDinarii: 500, stats: { maxHp: 150, attack: 40, armor: 8, moveRange: 3 } });
  assert.ok(guildBeastSalePrice(clone, 100) <= 200, 'the guild’s standing bonus never lifts a vat copy above its resale cap');
});

test('Slaver: auction lot sells a non-active healthy slave at appraisal with the standing bonus and a resale cap', () => {
  const active = slave('active', { name: 'Active Livia' });
  const weak = slave('weak', { name: 'Weak Sabina', workRate: 30, health: 60 });
  const strong = slave('strong', { name: 'Strong Corvus', workRate: 80, health: 95 });
  const base: CampaignState = {
    ...readyCampaign(),
    slaves: [active, strong, weak],
    activeSlaveId: active.id,
  };
  const offer = arenaCallingOffer(base, 'slaver');
  assert.equal(offer.trade.available, true);
  assert.equal(offer.trade.assetId, weak.id, 'the lowest-appraised eligible slave is offered first');
  assert.equal(offer.trade.payout, slaveValue(weak));
  assert.equal(offer.spectacle.assetId, strong.id, 'the strongest living slave is chosen for the sand');
  const traded = performArenaCallingTrade(base, 'slaver');
  assert.equal(traded.ok, true, traded.message);
  assert.deepEqual(
    traded.state.slaves.map((s) => s.id),
    [active.id, strong.id],
    'the sold slave leaves; the active one is never auctioned'
  );
  assert.equal(traded.state.dinarii, base.dinarii + offer.trade.payout!);
  const auctionStock = slave('bought', {
    name: 'Auction Livia',
    origin: 'Market Auction',
    workRate: 100,
    health: 100,
  });
  const cappedBase: CampaignState = {
    ...readyCampaign(),
    cycle: 3,
    slaves: [auctionStock],
    arenaCallings: { slaver: { standing: 100, trades: 0, spectacles: 0 } },
  };
  assert.equal(
    arenaCallingOffer(cappedBase, 'slaver').trade.payout,
    SLAVE_MARKET_RESALE_CAP,
    'a market-bought slave never resells above the auction cap, even at Grandmaster standing'
  );
});

test('Psychiatrist: private practice treats the lowest-psyche inmate, pays and heals; the Asylum Games pick the launch inmate', () => {
  const distressed = inmate('distressed', { name: 'Livia of the Veil', psyche: 12 });
  const calm = inmate('calm', { name: 'Calm Corvus', psyche: 70 });
  const base: CampaignState = { ...readyCampaign(), asylumInmates: [calm, distressed] };
  const offer = arenaCallingOffer(base, 'psychiatrist');
  assert.equal(offer.trade.available, true);
  assert.equal(offer.trade.assetId, distressed.id, 'the patient with the lowest psyche is treated first');
  assert.equal(offer.trade.payout, 25 + Math.floor(12 / 4));
  assert.equal(offer.spectacle.assetId, calm.id, 'the spectacle asset matches launchSpectatorBout’s first-inmate choice');
  const traded = performArenaCallingTrade(base, 'psychiatrist');
  assert.equal(traded.ok, true, traded.message);
  assert.equal(traded.state.dinarii, base.dinarii + offer.trade.payout!);
  assert.equal(traded.state.asylumInmates.length, base.asylumInmates.length, 'treatment does not remove anyone');
  assert.equal(traded.state.asylumInmates.find((i) => i.id === distressed.id)!.psyche, 24);
  assert.equal(arenaCallingProgressOf(traded.state, 'psychiatrist').standing, 8);
  assert.match(traded.message, /psyche \+12/);
});

test('spectacles: standing and per-cycle lock, gate, missing assets and exact asset selection', () => {
  const spliced = slave('spliced', { name: 'Livia Two-Souls', geneticTier: 2 });
  const weak = slave('weak', { name: 'Weak Test', health: 20 });
  const base: CampaignState = {
    ...readyCampaign(),
    slaves: [weak, spliced],
    activeSlaveId: weak.id,
  };
  const breederOffer = arenaCallingOffer(base, 'breeder');
  assert.equal(breederOffer.spectacle.available, true);
  assert.equal(breederOffer.spectacle.assetId, spliced.id, 'the first living tier-2+ spliced slave stages Ludi Monstrorum');
  const recorded = recordArenaCallingSpectacle(base, 'breeder');
  assert.equal(recorded.ok, true, recorded.message);
  assert.equal(recorded.state.dinarii, base.dinarii, 'recording the spectacle adds standing, not a hidden purse');
  assert.equal(arenaCallingProgressOf(recorded.state, 'breeder').standing, 12);
  assert.equal(arenaCallingProgressOf(recorded.state, 'breeder').spectacles, 1);
  assert.equal(arenaCallingProgressOf(recorded.state, 'breeder').lastSpectacleCycle, base.cycle);
  assert.equal(arenaCallingOffer(recorded.state, 'breeder').spectacle.available, false);
  assert.match(recordArenaCallingSpectacle(recorded.state, 'breeder').message, /Already staged/);
  const nextCycle: CampaignState = { ...recorded.state, cycle: base.cycle + 1 };
  assert.equal(arenaCallingOffer(nextCycle, 'breeder').spectacle.available, true);
  assert.equal(arenaCallingOffer({ ...base, slaves: [weak] }, 'breeder').spectacle.available, false);

  const noBeast: CampaignState = { ...readyCampaign(), pets: [] };
  assert.equal(arenaCallingOffer(noBeast, 'beastmaster').spectacle.available, false);
  const untamedActive: CampaignState = {
    ...readyCampaign(),
    pets: [beast('wild_active', { tamed: false })],
    activePetId: 'wild_active',
  };
  assert.equal(arenaCallingOffer(untamedActive, 'beastmaster').spectacle.available, false);
  assert.equal(arenaCallingOffer(readyCampaign(), 'psychiatrist').spectacle.available, false);
  assert.equal(recordArenaCallingSpectacle(readyCampaign(), 'psychiatrist').ok, false);
});

test('normalization sanitises calling progress and save-load keeps it stable', () => {
  const clean = normalizeArenaCallings({
    breeder: { standing: 250, trades: 3, spectacles: 2, lastTradeCycle: 4.8, lastSpectacleCycle: -2 },
    slaver: { standing: Number.NaN, trades: -5, spectacles: 'x' },
    bogus: { standing: 100 },
  });
  assert.deepEqual(clean, {
    breeder: { standing: 100, trades: 3, spectacles: 2, lastTradeCycle: 4, lastSpectacleCycle: 0 },
    slaver: { standing: 0, trades: 0, spectacles: 0 },
  });
  assert.deepEqual(normalizeArenaCallings({ breeder: 'garbage', slaver: null }), {});

  const campaign: CampaignState = {
    ...readyCampaign(),
    arenaCallings: {
      breeder: { standing: 16, trades: 2, spectacles: 1, lastTradeCycle: 1, lastSpectacleCycle: 1 },
      psychiatrist: { standing: 8, trades: 1, spectacles: 0 },
    },
  };
  const loaded = normalizeCampaign(JSON.parse(JSON.stringify(campaign)) as CampaignState);
  assert.deepEqual(loaded.arenaCallings, normalizeArenaCallings(campaign.arenaCallings));
  assert.deepEqual(normalizeCampaign(JSON.parse(JSON.stringify(loaded))).arenaCallings, loaded.arenaCallings);
  const legacy = normalizeCampaign({ ...campaign, arenaCallings: undefined } as unknown as CampaignState);
  assert.deepEqual(legacy.arenaCallings, {}, 'legacy saves gain an empty calling map');
});

test('standing is capped and cycle comparisons tolerate corrupt cycle numbers', () => {
  const base: CampaignState = {
    ...readyCampaign(),
    pets: [beast('bred', { generation: 1 })],
    cycle: Number.NaN,
    arenaCallings: { breeder: { standing: 100, trades: 0, spectacles: 0 } },
  };
  const traded = performArenaCallingTrade(base, 'breeder');
  assert.equal(traded.ok, true, traded.message);
  assert.equal(arenaCallingProgressOf(traded.state, 'breeder').standing, ARENA_CALLING_STANDING_MAX);
  assert.equal(traded.state.dinarii, 1000 + arenaCallingTradePayout(20 + beastPower(base.pets[0]), 100));
});

test('Executioner: deterrence fee counts prisoners without consuming them, and the spectacle uses the rooster-farce precedence', () => {
  const base: CampaignState = {
    ...readyCampaign(),
    prisoners: [prisoner('p1'), prisoner('p2'), prisoner('p3')],
  };
  const offer = arenaCallingOffer(base, 'executioner');
  assert.equal(offer.definition.officeId, 'executioner');
  assert.equal(offer.trade.available, true);
  assert.equal(offer.trade.title, 'Deterrence Fee');
  assert.equal(offer.trade.assetId, 'p1');
  assert.equal(offer.trade.payout, 25 + 5 * 3);
  assert.equal(offer.spectacle.available, true);
  assert.equal(offer.spectacle.title, 'Supplicium Gallinaceum');
  assert.equal(offer.spectacle.assetId, 'p1');
  const traded = performArenaCallingTrade(base, 'executioner');
  assert.equal(traded.ok, true, traded.message);
  assert.equal(traded.state.dinarii, base.dinarii + 40);
  assert.equal(traded.state.prisoners.length, 3, 'the condemned are not consumed by the fee');
  assert.equal(arenaCallingProgressOf(traded.state, 'executioner').standing, 8);

  const withInmate: CampaignState = { ...base, asylumInmates: [inmate('first_insane')] };
  assert.equal(
    arenaCallingOffer(withInmate, 'executioner').spectacle.assetId,
    'first_insane',
    'the rooster show keeps launchSpectatorBout’s asylum-inmate precedence'
  );
  assert.equal(arenaCallingOffer({ ...base, prisoners: [] }, 'executioner').trade.available, false);
  assert.equal(arenaCallingOffer({ ...base, prisoners: [] }, 'executioner').spectacle.available, false);
});

test('Eugenicist: pedigree assay picks the highest-tier living slave, keeps it, and stages Ludi Monstrorum', () => {
  const base: CampaignState = {
    ...readyCampaign(),
    slaves: [
      slave('raw', { health: 80, geneticTier: 0, workRate: 20 }),
      slave('spliced', { health: 90, geneticTier: 2, workRate: 50 }),
      slave('spliced_worker', { health: 95, geneticTier: 1, workRate: 100 }),
      slave('dead_spliced', { health: 0, geneticTier: 3, workRate: 90 }),
    ],
  };
  const offer = arenaCallingOffer(base, 'eugenicist');
  assert.equal(offer.definition.officeId, 'eugenicist');
  assert.equal(offer.trade.available, true);
  assert.equal(offer.trade.title, 'Pedigree Assay');
  assert.equal(offer.trade.assetId, 'spliced', 'highest genetic tier wins among living slaves; dead stock is ignored');
  assert.equal(offer.trade.payout, 20 + 10 * 2 + Math.floor(50 / 10));
  assert.equal(offer.spectacle.available, true);
  assert.equal(offer.spectacle.title, 'Ludi Monstrorum');
  assert.equal(offer.spectacle.assetId, 'spliced', 'first living tier-2+ spliced slave is shown');
  const traded = performArenaCallingTrade(base, 'eugenicist');
  assert.equal(traded.ok, true, traded.message);
  assert.equal(traded.state.slaves.length, 4, 'the assayed slave stays on the roster');
  assert.equal(traded.state.dinarii, base.dinarii + offer.trade.payout!);
  assert.equal(arenaCallingProgressOf(traded.state, 'eugenicist').standing, 8);
  const recorded = recordArenaCallingSpectacle(base, 'eugenicist');
  assert.equal(recorded.ok, true, recorded.message);
  assert.equal(arenaCallingProgressOf(recorded.state, 'eugenicist').spectacles, 1);
  assert.equal(arenaCallingOffer({ ...base, slaves: [base.slaves[0]] }, 'eugenicist').spectacle.available, false);
});

test('Chemist: tincture batch spends exactly 20 energy, keeps prisoners, and stages Ludi Captivorum', () => {
  const base: CampaignState = {
    ...readyCampaign(),
    energyStockpile: 50,
    prisoners: [prisoner('p1'), prisoner('p2')],
  };
  const offer = arenaCallingOffer(base, 'chemist');
  assert.equal(offer.definition.officeId, 'chemist');
  assert.equal(offer.trade.available, true);
  assert.equal(offer.trade.title, 'Tincture Batch');
  assert.equal(offer.trade.assetId, undefined);
  assert.equal(offer.trade.payout, 35);
  assert.equal(offer.spectacle.available, true);
  assert.equal(offer.spectacle.title, 'Ludi Captivorum');
  assert.equal(offer.spectacle.assetId, 'p1');
  const traded = performArenaCallingTrade(base, 'chemist');
  assert.equal(traded.ok, true, traded.message);
  assert.equal(traded.state.energyStockpile, 30);
  assert.equal(traded.state.dinarii, base.dinarii + 35);
  assert.equal(traded.state.prisoners.length, 2, 'the dosed captive is not consumed by the trade');
  assert.equal(arenaCallingProgressOf(traded.state, 'chemist').standing, 8);
  assert.equal(arenaCallingOffer({ ...base, energyStockpile: 19 }, 'chemist').trade.available, false);
  assert.equal(arenaCallingOffer({ ...base, energyStockpile: 19 }, 'chemist').trade.reason, '20 energy is needed for the alembic.');
  assert.equal(arenaCallingOffer({ ...base, prisoners: [] }, 'chemist').spectacle.available, false);
  const fraction = performArenaCallingTrade({ ...base, energyStockpile: 25.5 }, 'chemist');
  assert.equal(fraction.ok, true, fraction.message);
  assert.equal(fraction.state.energyStockpile, 5.5, 'fractional energy is burned exactly, not floored first');
});

test('Libitinarius: funeral rites count the waiting dead without consuming them, and Ludi Asyli uses the first inmate', () => {
  const base: CampaignState = {
    ...readyCampaign(),
    remains: [remains('r1'), remains('r2')],
    asylumInmates: [inmate('first_insane'), inmate('second_insane')],
  };
  const offer = arenaCallingOffer(base, 'libitinarius');
  assert.equal(offer.definition.officeId, 'libitinarius');
  assert.equal(offer.trade.available, true);
  assert.equal(offer.trade.title, 'Funeral Rites');
  assert.equal(offer.trade.assetId, 'r1');
  assert.equal(offer.trade.payout, 30 + 5 * 2);
  assert.equal(offer.spectacle.available, true);
  assert.equal(offer.spectacle.title, 'Ludi Asyli');
  assert.equal(offer.spectacle.assetId, 'first_insane');
  const traded = performArenaCallingTrade(base, 'libitinarius');
  assert.equal(traded.ok, true, traded.message);
  assert.equal(traded.state.remains?.length, 2, 'reading the rites does not consume the bodies');
  assert.equal(traded.state.dinarii, base.dinarii + 40);
  assert.equal(arenaCallingProgressOf(traded.state, 'libitinarius').standing, 8);
  assert.equal(arenaCallingOffer({ ...base, remains: [] }, 'libitinarius').trade.available, false);
  assert.equal(arenaCallingOffer({ ...base, asylumInmates: [] }, 'libitinarius').spectacle.available, false);
});

test('office boons add their new debuffs and hybrid buffs to the right side', () => {
  const combat = {
    marker: 'kept',
    units: [
      { id: 'hero', faction: 'player', hp: 100, maxHp: 100, attack: 20, shield: 0 },
      { id: 'ally', faction: 'player', hp: 50, maxHp: 50, attack: 10, shield: 4 },
      { id: 'enemy', faction: 'enemy', hp: 100, maxHp: 100, attack: 20, shield: 3 },
      { id: 'enemy_frail', faction: 'enemy', hp: 30, maxHp: 100, attack: 20, shield: 0 },
      { id: 'enemy_dead', faction: 'enemy', hp: 0, maxHp: 100, attack: 20, shield: 0 },
    ],
  } as unknown as CombatState;
  const at = (id: 'executioner' | 'eugenicist' | 'chemist' | 'libitinarius', standing: number): CampaignState => ({
    ...readyCampaign(),
    arenaCallings: { [id]: { standing, trades: 0, spectacles: 0 } },
  });

  const exec = applyArenaCallingBoon(combat, at('executioner', 60), 'executioner');
  assert.deepEqual(
    exec.units.map((u) => [u.id, u.attack, u.maxHp, u.hp, u.shield]),
    [
      ['hero', 20, 100, 100, 0],
      ['ally', 10, 50, 50, 4],
      ['enemy', 17, 100, 100, 3],
      ['enemy_frail', 17, 100, 30, 0],
      ['enemy_dead', 20, 100, 0, 0],
    ]
  );
  const eug = applyArenaCallingBoon(combat, at('eugenicist', 85), 'eugenicist');
  assert.deepEqual(
    eug.units.map((u) => [u.id, u.attack, u.maxHp, u.hp, u.shield]),
    [
      ['hero', 20, 124, 124, 24],
      ['ally', 10, 62, 62, 28],
      ['enemy', 20, 100, 100, 3],
      ['enemy_frail', 20, 100, 30, 0],
      ['enemy_dead', 20, 100, 0, 0],
    ]
  );
  const chem = applyArenaCallingBoon(combat, at('chemist', 30), 'chemist');
  assert.deepEqual(
    chem.units.map((u) => [u.id, u.attack, u.maxHp, u.hp, u.shield]),
    [
      ['hero', 22, 100, 100, 8],
      ['ally', 11, 50, 50, 12],
      ['enemy', 20, 100, 100, 3],
      ['enemy_frail', 20, 100, 30, 0],
      ['enemy_dead', 20, 100, 0, 0],
    ]
  );
  const lib = applyArenaCallingBoon(combat, at('libitinarius', 60), 'libitinarius');
  assert.deepEqual(
    lib.units.map((u) => [u.id, u.attack, u.maxHp, u.hp, u.shield]),
    [
      ['hero', 20, 100, 100, 0],
      ['ally', 10, 50, 50, 4],
      ['enemy', 20, 84, 84, 3],
      ['enemy_frail', 20, 84, 30, 0],
      ['enemy_dead', 20, 100, 0, 0],
    ]
  );
  assert.equal((combat.units[2] as { attack: number }).attack, 20, 'input remains untouched');
});

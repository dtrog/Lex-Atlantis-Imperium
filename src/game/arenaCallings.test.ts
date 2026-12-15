import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  ARENA_CALLINGS,
  ARENA_CALLING_IDS,
  ARENA_CALLING_SPECTACLE_PURSE,
  ARENA_CALLING_STANDING_MAX,
  arenaCallingOffer,
  arenaCallingProgressOf,
  arenaCallingRank,
  arenaCallingTradePayout,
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

test('the four callings have stable ids, rank ladder and standing-scaled payout', () => {
  assert.deepEqual(ARENA_CALLING_IDS, ['breeder', 'slaver', 'beastmaster', 'psychiatrist']);
  assert.deepEqual(
    ARENA_CALLINGS.map((c) => c.id),
    [...ARENA_CALLING_IDS]
  );
  assert.equal(new Set(ARENA_CALLINGS.map((c) => c.name)).size, 4);
  assert.deepEqual(ARENA_CALLING_SPECTACLE_PURSE, {
    breeder: BOUT_PURSES.monstrum_match,
    slaver: BOUT_PURSES.slave_ludus,
    beastmaster: BOUT_PURSES.beast_venatio,
    psychiatrist: BOUT_PURSES.ludi_asyli,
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

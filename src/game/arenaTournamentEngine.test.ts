import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  ARENA_CATEGORIES,
  ARENA_WEAPONS,
  buyArenaWeapon,
  calculateTournamentLedger,
  characterPower,
  equipArenaWeapon,
  estimateTournament,
  getArenaRecord,
  isHybridBeast,
  listEligibleFighters,
  ownsArenaWeapon,
  placeTournamentBet,
  resolveTournament,
  resolveTournamentRound,
  simulateTournament,
  snapshotFighter,
  startTournament,
} from './arenaTournamentEngine';
import type { CampaignState, CharacterStats, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const STATS: CharacterStats = { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 5, resilience: 6 };

function withChild(campaign: CampaignState): CampaignState {
  const heir: DynastyHeir = {
    id: 'heir_test_augustus',
    name: 'Augustus Minor',
    gender: 'male',
    stats: STATS,
    generation: 2,
    bornCycle: campaign.cycle,
    ageCycles: 3,
    parentSpouseName: 'Livia',
    inheritedTraitIds: [],
    potentialStats: { might: 1 },
    doctrineFocus: 'Martial',
    isDesignatedHeir: true,
    tutoringLevel: 1,
    affinity: 50,
    politicalStance: 'Iron Tyranny',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
  };
  return {
    ...campaign,
    dynasty: {
      ...campaign.dynasty,
      spouseAgentId: 'agent_spouse_livia',
      spouseName: 'Livia',
      heirs: [heir],
    },
  };
}

function withHybrid(campaign: CampaignState): CampaignState {
  // Tame a second beast and splice it, leaving the first tamed beast unhybrid.
  const second = campaign.pets.find((b) => !b.tamed);
  if (!second) return campaign;
  return {
    ...campaign,
    pets: campaign.pets.map((b) =>
      b.id === second.id ? { ...b, tamed: true, generation: 2, mutations: ['cross_species'] } : b
    ),
  };
}

test('characterPower scales with might, agility, resilience and cunning', () => {
  const weak: CharacterStats = { might: 3, agility: 3, intellect: 5, charisma: 5, cunning: 3, resilience: 3 };
  const strong: CharacterStats = { might: 9, agility: 8, intellect: 5, charisma: 5, cunning: 8, resilience: 9 };
  assert.ok(characterPower(strong) > characterPower(weak));
  assert.equal(characterPower(STATS), 6 * 3 + 6 * 2 + 6 * 2 + 5);
});

test('snapshotFighter reads beasts, children, spouses and slaves', () => {
  const base = createInitialCampaign(PROFILE);
  const beast = base.pets.find((b) => b.tamed)!;
  const beastSnap = snapshotFighter(base, 'beast', beast.id);
  assert.ok(beastSnap);
  assert.equal(beastSnap!.kind, 'beast');
  assert.ok(beastSnap!.power > 0);

  const family = withChild(base);
  const childSnap = snapshotFighter(family, 'child', 'heir_test_augustus');
  assert.ok(childSnap);
  assert.equal(childSnap!.kind, 'child');
  assert.equal(childSnap!.name, 'Augustus Minor');
  assert.ok(childSnap!.spectacleTags.includes('child'));

  const spouseSnap = snapshotFighter(family, 'spouse', 'agent_spouse_livia');
  assert.ok(spouseSnap);
  assert.equal(spouseSnap!.name, 'Livia');
});

test('isHybridBeast detects spliced and cross-bred beasts', () => {
  const base = createInitialCampaign(PROFILE);
  assert.equal(isHybridBeast(base.pets[0]), false, 'wild beast is not a hybrid');
  const hybrid = withHybrid(base);
  const mutated = hybrid.pets.find((b) => (b.mutations ?? []).includes('cross_species'))!;
  assert.equal(isHybridBeast(mutated), true);
  assert.equal(isHybridBeast({ ...base.pets[0], mutations: ['genetic_splice'] }), true, 'laboratory splices qualify');
  const splicedBase: CampaignState = {
    ...base,
    pets: base.pets.map((beast, index) =>
      index === 0 ? { ...beast, tamed: true, mutations: ['genetic_splice'] } : beast
    ),
  };
  const spliced = listEligibleFighters(splicedBase, 'hybrid_spectacle').find((fighter) => fighter.id === base.pets[0].id);
  assert.ok(spliced?.spectacleTags.includes('monstrous'), 'spliced hybrids earn the monstrous spectacle tag');
});

test('listEligibleFighters separates beasts from hybrids', () => {
  const base = withHybrid(createInitialCampaign(PROFILE));
  const venatio = listEligibleFighters(base, 'beast_venatio');
  const spectaculum = listEligibleFighters(base, 'hybrid_spectacle');
  assert.ok(venatio.length >= 1);
  assert.ok(spectaculum.length >= 1);
  for (const f of venatio) assert.equal(f.kind, 'beast');
  for (const f of spectaculum) assert.equal(f.kind, 'hybrid');
});

test('weapons are bought once and equipped for a combat/spectacle effect', () => {
  const base = createInitialCampaign(PROFILE);
  assert.equal(ownsArenaWeapon(base, 'rubber_chicken'), false);

  const bought = buyArenaWeapon(base, 'rubber_chicken');
  assert.ok(bought.ok);
  assert.ok(ownsArenaWeapon(bought.state, 'rubber_chicken'));
  assert.equal(bought.state.dinarii, base.dinarii - 40);

  const dup = buyArenaWeapon(bought.state, 'rubber_chicken');
  assert.equal(dup.ok, false, 'cannot buy the same weapon twice');

  const beast = base.pets.find((b) => b.tamed)!;
  const key = `beast:${beast.id}`;
  const equipped = equipArenaWeapon(bought.state, key, 'rubber_chicken');
  assert.ok(equipped.ok);
  const snap = snapshotFighter(equipped.state, 'beast', beast.id);
  assert.ok(snap!.spectacleTags.includes('comical'), 'comical weapon tags the fighter');
});

test('startTournament collects fee + wager and builds a 4-fighter bracket', () => {
  const base = createInitialCampaign(PROFILE);
  const beast = base.pets.find((b) => b.tamed)!;
  const key = `beast:${beast.id}`;
  const res = startTournament(base, 'beast_venatio', key, 200);
  assert.ok(res.ok, res.message);
  assert.ok(res.tournament);
  assert.equal(res.tournament!.fighters.length, 4);
  assert.equal(res.tournament!.status, 'running');
  assert.equal(res.state.dinarii, base.dinarii - ARENA_CATEGORIES.beast_venatio.entryFee - 200);
});

test('cruelty_match is gated only by its own requirements, not by ethics (§0.5)', () => {
  const base = createInitialCampaign(PROFILE);
  const good = withChild(base);
  const childKey = 'child:heir_test_augustus';
  // Any sovereign — good or evil — may stage a Supplicium Cruentum.
  const allowed = startTournament(good, 'cruelty_match', childKey, 100);
  assert.ok(allowed.ok, allowed.message);
  assert.equal(allowed.tournament!.lethal, true);

  const noChild = { ...base, ethicalScore: -60 };
  assert.equal(listEligibleFighters(noChild, 'cruelty_match').length, 0);
});

test('resolveTournament is deterministic and settles the ledger exactly', () => {
  const base = createInitialCampaign(PROFILE);
  const beast = base.pets.find((b) => b.tamed)!;
  const key = `beast:${beast.id}`;
  const started = startTournament(base, 'beast_venatio', key, 150);
  assert.ok(started.ok);

  const a = resolveTournament(started.state);
  const b = resolveTournament(started.state);
  assert.ok(a.ok && b.ok);
  assert.equal(a.state.arenaTournament!.status, 'resolved');
  assert.equal(a.state.dinarii, b.state.dinarii, 'deterministic resolution');
  assert.equal(a.state.arenaTournament!.winnerName, b.state.arenaTournament!.winnerName);
  assert.ok((a.state.arenaTournament!.winnerName?.length ?? 0) > 0);

  const t = a.state.arenaTournament!;
  // Dinarii: start minus fee+wager, then prize paid back.
  const expected = base.dinarii - t.entryFee - t.wager + t.prizePaid;
  assert.equal(a.state.dinarii, expected);

  const playerWon = t.winnerName === beast.name;
  assert.equal(a.state.gladiatorWins, base.gladiatorWins + (playerWon ? 1 : 0));
  assert.equal(getArenaRecord(a.state).tournamentsHeld, 1);
});

test('a losing child in the Supplicium Cruentum is devoured and recorded', () => {
  const base = { ...withChild(createInitialCampaign(PROFILE)), ethicalScore: -60 };
  const childKey = 'child:heir_test_augustus';
  const started = startTournament(base, 'cruelty_match', childKey, 100);
  assert.ok(started.ok);

  const res = resolveTournament(started.state);
  const t = res.state.arenaTournament!;
  const childLost = t.winnerName !== 'Augustus Minor';

  if (childLost) {
    assert.equal(res.state.dynasty.heirs.length, 0, 'the devoured child is removed from the dynasty');
    assert.ok(res.state.deeds.some((d) => d.kind === 'infanticide'));
  } else {
    assert.equal(res.state.dynasty.heirs.length, 1, 'a surviving child stays in the dynasty');
  }
});

test('enslaved citizens and barbarians are fighters in the Ludi Serviles', () => {
  const base = createInitialCampaign(PROFILE);
  const withSlave: CampaignState = {
    ...base,
    slaves: [
      {
        id: 'slave_test_draven',
        name: 'Draven the Pit-Fighter',
        gender: 'male',
        origin: 'Barbarian Raid',
        capturedCycle: base.cycle,
        stats: { might: 7, agility: 6, intellect: 4, charisma: 3, cunning: 4, resilience: 8 },
        working: false,
        health: 80,
        workRate: 40,
        rations: 'full',
      },
    ],
  };
  const eligible = listEligibleFighters(withSlave, 'slave_ludus');
  assert.equal(eligible.length, 1);
  assert.equal(eligible[0].kind, 'slave');
  assert.equal(eligible[0].name, 'Draven the Pit-Fighter');
  assert.ok(eligible[0].power > 0);
});


test('Monstrum Forge gates the Ludi Monstrorum and spliced slaves can enter', () => {
  const base = createInitialCampaign(PROFILE);
  const slave = {
    id: 'slave_spliced_1',
    name: 'Vat-Born Cassius',
    gender: 'male' as const,
    origin: 'Barbarian Raid',
    capturedCycle: base.cycle,
    stats: { might: 7, agility: 6, intellect: 4, charisma: 3, cunning: 5, resilience: 8 },
    working: false,
    health: 80,
    workRate: 40,
    rations: 'full' as const,
    geneticTier: 2,
  };
  const withSlave: CampaignState = { ...base, slaves: [slave] };
  assert.equal(listEligibleFighters(withSlave, 'monstrum_match').length, 0, 'no forge, no monsters');
  assert.equal(startTournament(withSlave, 'monstrum_match', 'slave:slave_spliced_1', 100).ok, false);

  const forged: CampaignState = { ...withSlave, researchedTechs: ['monstrum_forge'] };
  const eligible = listEligibleFighters(forged, 'monstrum_match');
  assert.equal(eligible.length, 1);
  assert.ok(eligible[0].spectacleTags.includes('spliced'));
  assert.ok(eligible[0].power > characterPower(slave.stats), 'splicing adds power');
  const started = startTournament(forged, 'monstrum_match', 'slave:slave_spliced_1', 100);
  assert.equal(started.ok, true, started.message);
  assert.equal(started.tournament?.category, 'monstrum_match');
});

test('humiliation gear trades power for spectacle and is recorded by the house', () => {
  const base = createInitialCampaign(PROFILE);
  const slave = {
    id: 'slave_humiliated_1',
    name: 'Mewling Dren',
    gender: 'male' as const,
    origin: 'Market Auction',
    capturedCycle: base.cycle,
    stats: { might: 5, agility: 5, intellect: 3, charisma: 2, cunning: 4, resilience: 5 },
    working: false,
    health: 80,
    workRate: 40,
    rations: 'full' as const,
  };
  const campaign: CampaignState = { ...base, slaves: [slave] };
  const key = 'slave:slave_humiliated_1';
  const before = snapshotFighter(campaign, 'slave', slave.id)!;
  const bought = buyArenaWeapon(campaign, 'diaper_of_shame');
  assert.equal(bought.ok, true, bought.message);
  const equipped = equipArenaWeapon(bought.state, key, 'diaper_of_shame');
  assert.equal(equipped.ok, true);
  const after = snapshotFighter(equipped.state, 'slave', slave.id)!;
  assert.ok(after.spectacleTags.includes('humiliated'));
  assert.ok(after.spectacleTags.includes('comical'));
  assert.ok(after.spectacleTags.includes('infamous'));
  assert.ok(after.spectacleBonus! > 0);
  assert.ok(after.power < before.power, 'humiliation gear lowers combat power');

  const started = startTournament(equipped.state, 'slave_ludus', key, 100);
  assert.equal(started.ok, true);
  const resolved = resolveTournament(started.state);
  assert.equal(resolved.state.arenaRecord?.humiliations, 1);
  assert.ok((resolved.state.arenaTournament?.humiliationNote ?? '').length > 0);
  assert.ok(resolved.state.deeds.some((d) => d.kind === 'arena_humiliation'));
  assert.ok((resolved.state.arenaTournament?.prizePaid ?? 0) > 0);
});

test('the circuit gates high-tier arena gear', () => {
  const base = createInitialCampaign(PROFILE);
  const denied = buyArenaWeapon(base, 'laurel_dominator');
  assert.equal(denied.ok, false, 'laurel is reserved for the high circuit');
  const highCircuit: CampaignState = {
    ...base,
    arenaRecord: { tournamentsHeld: 9, tournamentsWon: 8, spectacleHigh: 70, crowdFervor: 60 },
  };
  const bought = buyArenaWeapon(highCircuit, 'laurel_dominator');
  assert.equal(bought.ok, true, bought.message);
});


test('the pram-and-beast card needs humiliation gear and pits a slave against a beast', () => {
  const base = createInitialCampaign(PROFILE);
  const slave = {
    id: 'slave_pram_1',
    name: 'Wailing Dren',
    gender: 'male' as const,
    origin: 'Market Auction',
    capturedCycle: base.cycle,
    stats: { might: 4, agility: 4, intellect: 3, charisma: 2, cunning: 3, resilience: 4 },
    working: false,
    health: 80,
    workRate: 40,
    rations: 'full' as const,
  };
  const campaign: CampaignState = { ...base, slaves: [slave], ethicalScore: -60 };
  assert.equal(listEligibleFighters(campaign, 'pram_spectacle').length, 0, 'no gear, no pram card');

  const bought = buyArenaWeapon(campaign, 'diaper_of_shame');
  assert.equal(bought.ok, true, bought.message);
  const equipped = equipArenaWeapon(bought.state, 'slave:slave_pram_1', 'diaper_of_shame');
  assert.equal(equipped.ok, true);
  const eligible = listEligibleFighters(equipped.state, 'pram_spectacle');
  assert.equal(eligible.length, 1);
  assert.ok(eligible[0].spectacleTags.includes('humiliated'));

  const good = startTournament({ ...equipped.state, ethicalScore: 10 }, 'pram_spectacle', 'slave:slave_pram_1', 100);
  assert.equal(good.ok, true, 'any sovereign may stage the pram card (§0.5)');
  const evil = startTournament({ ...equipped.state, ethicalScore: -60 }, 'pram_spectacle', 'slave:slave_pram_1', 100);
  assert.equal(evil.ok, true, evil.message);
  assert.equal(evil.tournament?.lethal, true);
  assert.equal(evil.tournament?.fighters[1].kind, 'beast', 'the opponent is a beast');
});

test('estimateTournament exposes win chance, payouts and expected net', () => {
  const base = createInitialCampaign(PROFILE);
  const beast = base.pets.find((b) => b.tamed)!;
  const estimate = estimateTournament(base, 'beast_venatio', 'beast:' + beast.id, 100);
  assert.ok(estimate);
  assert.ok(estimate!.winChancePct >= 8 && estimate!.winChancePct <= 92);
  assert.ok(estimate!.winPrize > estimate!.losePrize);
  assert.ok(estimate!.expectedReturn > 0);
  assert.equal(estimate!.entryFee, ARENA_CATEGORIES.beast_venatio.entryFee);
  assert.equal(estimate!.wager, 100);
});

test('arena weapons expose a full comical + martial range', () => {
  const ids = ARENA_WEAPONS.map((w) => w.id);
  assert.ok(ids.includes('rubber_chicken') && ids.includes('man_dress'));
  assert.ok(ids.includes('gladius') && ids.includes('falx'));
  const comical = ARENA_WEAPONS.filter((w) => w.comical);
  assert.ok(comical.length >= 2);
});
test('tournament side bets settle against the final card', () => {
  const campaign = createInitialCampaign(PROFILE);
  const player = listEligibleFighters(campaign, 'beast_venatio')[0];
  assert.ok(player);
  const started = startTournament(campaign, 'beast_venatio', player.key, 50);
  assert.equal(started.ok, true, started.message);
  const bet = placeTournamentBet(started.state, player.key, 50, 'win');
  assert.equal(bet.ok, true, bet.message);
  assert.equal(bet.state.arenaTournament?.bets?.length, 1);
  const resolved = resolveTournament(bet.state);
  assert.equal(resolved.ok, true);
  assert.equal(resolved.state.arenaTournament?.bets?.length, 1);
  assert.equal(typeof resolved.state.arenaTournament?.bets?.[0].won, 'boolean');
});

test('the chicken card is an easy win that humiliates the man who loses it', () => {
  const base = createInitialCampaign(PROFILE);
  const slave = {
    id: 'slave_hen',
    name: 'Clucked Dren',
    gender: 'male' as const,
    origin: 'Market Auction',
    capturedCycle: base.cycle,
    stats: { might: 5, agility: 4, intellect: 4, charisma: 3, cunning: 4, resilience: 4 },
    working: false,
    health: 80,
    workRate: 30,
    rations: 'full' as const,
  };
  const campaign: CampaignState = { ...base, slaves: [slave], dinarii: 1000 };
  const started = startTournament(campaign, 'poultry_spectacle', 'slave:slave_hen', 50);
  assert.equal(started.ok, true, started.message);
  assert.equal(started.tournament!.lethal, true);
  assert.equal(started.tournament!.category, 'poultry_spectacle');
  assert.equal(started.tournament!.fighters[1].kind, 'beast', 'the opponent is a rooster');
});

test('preview and entry build identical normal and poultry brackets', () => {
  const base = createInitialCampaign(PROFILE);
  const beast = base.pets.find((b) => b.tamed)!;
  const slave = {
    id: 'slave_preview_hen',
    name: 'Preview Dren',
    gender: 'male' as const,
    origin: 'Market Auction',
    capturedCycle: base.cycle,
    stats: STATS,
    working: false,
    health: 80,
    workRate: 30,
    rations: 'full' as const,
  };
  const poultry: CampaignState = { ...base, slaves: [slave] };
  const cases = [
    { campaign: base, category: 'beast_venatio' as const, playerKey: `beast:${beast.id}` },
    { campaign: poultry, category: 'poultry_spectacle' as const, playerKey: 'slave:slave_preview_hen' },
  ];

  for (const { campaign, category, playerKey } of cases) {
    const estimate = estimateTournament(campaign, category, playerKey, 100);
    const started = startTournament(campaign, category, playerKey, 100);
    assert.ok(estimate && started.tournament);
    const opponents = started.tournament!.fighters.filter((fighter) => fighter.key !== playerKey);
    const meanPower = Math.round(opponents.reduce((sum, fighter) => sum + fighter.power, 0) / opponents.length);
    assert.equal(estimate!.fieldPower, meanPower, `${category} preview must use the real opponent scaling`);
  }
});

test('one ledger settles demand, side bets, boredom and streak exactly once', () => {
  const initial = createInitialCampaign(PROFILE);
  const beast = initial.pets.find((b) => b.tamed)!;
  const playerKey = `beast:${beast.id}`;
  const campaign: CampaignState = {
    ...initial,
    arenaRecord: {
      tournamentsHeld: 4,
      tournamentsWon: 4,
      spectacleHigh: 60,
      crowdFervor: 40,
      streak: 4,
      crowdBoredom: 2,
    },
    imperatorArenaDemand: {
      id: 'demand_ledger_test',
      cycle: initial.cycle,
      title: 'A Ledger for the Mob',
      description: 'Any spectacle will do.',
      category: 'beast_venatio',
      requiredTags: [],
      minSpectacle: 0,
      rewardDinarii: 150,
      rewardFervor: 8,
      suspicionOnFail: 5,
      tone: 'glory',
    },
  };
  const estimate = estimateTournament(campaign, 'beast_venatio', playerKey, 100);
  assert.equal(estimate?.demandReward, 150, 'preview uses the real demand evaluator');

  const started = startTournament(campaign, 'beast_venatio', playerKey, 100);
  const withBet = placeTournamentBet(started.state, playerKey, 50, 'win');
  assert.equal(withBet.ok, true, withBet.message);
  const running = withBet.state.arenaTournament!;
  const simulated = simulateTournament(running, campaign.ethicalScore);
  const playerWon = simulated.fighters[0]?.key === playerKey;
  const ledger = calculateTournamentLedger(withBet.state, {
    category: simulated.category,
    spectacle: simulated.spectacle,
    prizePaid: simulated.prizePaid,
    playerKey,
    winnerKey: simulated.fighters[0]?.key ?? null,
    playerTags: running.playerFighter.spectacleTags,
    bets: running.bets,
  });
  const bet = running.bets![0];
  const expectedBetPayout = playerWon ? Math.round(bet.amount * bet.odds) : 0;
  const expectedTotal = Math.round(
    (simulated.prizePaid + 150 + expectedBetPayout) * 0.9 * (playerWon ? 1.2 : 1)
  );
  assert.equal(ledger.totalPrize, expectedTotal);
  assert.equal(ledger.demandReward, 150);
  assert.equal(ledger.betPayout, expectedBetPayout);

  const resolved = resolveTournament(withBet.state);
  assert.equal(resolved.ok, true, resolved.message);
  assert.equal(resolved.state.arenaTournament?.prizePaid, expectedTotal);
  assert.deepEqual(resolved.state.arenaTournament?.bets, ledger.bets);
  assert.equal(
    resolved.state.dinarii,
    initial.dinarii - started.tournament!.entryFee - 100 - 50 + expectedTotal
  );

  const duplicate = resolveTournament(resolved.state);
  assert.equal(duplicate.ok, false, 'a settled card cannot pay out twice');
  assert.equal(duplicate.state, resolved.state);
});

test('round-by-round and resolve-all produce the same committed tournament', () => {
  const base = createInitialCampaign(PROFILE);
  const player = listEligibleFighters(base, 'beast_venatio')[0];
  const started = startTournament(base, 'beast_venatio', player.key, 100);
  assert.equal(started.ok, true, started.message);

  const allAtOnce = resolveTournament(started.state);
  let stepped = started.state;
  for (let guard = 0; guard < 4 && stepped.arenaTournament?.status !== 'resolved'; guard += 1) {
    const next = resolveTournamentRound(stepped);
    assert.equal(next.ok, true, next.message);
    stepped = next.state;
  }

  assert.deepEqual(stepped.arenaTournament, allAtOnce.state.arenaTournament);
  assert.equal(stepped.dinarii, allAtOnce.state.dinarii);
  assert.deepEqual(stepped.arenaRecord, allAtOnce.state.arenaRecord);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { initialSpouseState } from './spouseDynamics';
import {
  RACE_CONDITIONS,
  doseRacer,
  interveneInRace,
  listRaceEntrants,
  placeRaceBet,
  raceConditionFor,
  raceHazardCost,
  resolveRace,
  sabotageRacer,
  startRace,
  topRaceCareers,
  unleashHazard,
} from './raceEngine';
import type { AutonomousAgent, CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Rufus Vex', gender: 'male' as const, roleId: 'tactician' as const,
  companionId: 'sentinel' as const, sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const, 'iron_blooded' as const],
};

function withHousehold(base: CampaignState): CampaignState {
  const spouse: AutonomousAgent = {
    id: 'agent_spouse_race', name: 'Livia Vex', gender: 'female',
    stats: { might: 5, agility: 7, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
    designation: 'CON-R', role: 'consiliarius_ethicorum', officeTitle: 'Consort', clauseRef: '§4.4',
    status: 'Living Civic Life', location: 'Domus', energy: 70, loyalty: 70, dinarii: 50, ethicalScore: 10,
    currentActivity: 'Watching the track.', activeMission: { id: 'am_r', title: 'Duty', kind: 'audit', targetNationId: 'europa', progress: 10, rewardDinarii: 30, summary: 'Audit.' },
    completedMissions: 0, relationship: { affinity: 50, bondStatus: 'Friend', owedFavors: 0, lastInteraction: 'Dinner.' },
  };
  const heir: DynastyHeir = {
    id: 'heir_race_1', name: 'Aulus Vex', gender: 'male',
    stats: { might: 5, agility: 7, intellect: 5, charisma: 4, cunning: 5, resilience: 5 },
    generation: 2, bornCycle: 1, ageCycles: 3, parentSpouseName: 'Livia Vex', inheritedTraitIds: [],
    potentialStats: {}, doctrineFocus: 'Martial', isDesignatedHeir: true, tutoringLevel: 2,
    affinity: 40, politicalStance: 'Civic Reform', autonomyMood: 'Harmonious', willingToJoinMission: true,
  };
  const mutated = base.pets.find((p) => !p.tamed)!;
  return {
    ...base,
    dinarii: 5000,
    autonomousAgents: [spouse, ...base.autonomousAgents],
    dynasty: { ...base.dynasty, spouseAgentId: spouse.id, spouseName: spouse.name, heirs: [heir] },
    spouseState: { ...initialSpouseState(), grievance: 65 },
    pets: base.pets.map((p) => (p.id === mutated.id ? { ...p, tamed: true, generation: 3, mutations: ['radioactive', 'genetic', 'cross_species'] } : p)),
    slaves: [
      { id: 'slave_starved', name: 'Starved Dren', gender: 'male', origin: 'Market', capturedCycle: 1,
        stats: { might: 5, agility: 6, intellect: 3, charisma: 3, cunning: 4, resilience: 4 },
        working: false, health: 35, workRate: 20, rations: 'reduced' },
      { id: 'slave_fat', name: 'Fed Cassius', gender: 'male', origin: 'Market', capturedCycle: 1,
        stats: { might: 5, agility: 5, intellect: 3, charisma: 3, cunning: 4, resilience: 5 },
        working: false, health: 98, workRate: 40, rations: 'full' },
    ],
  };
}

test('race entrants expose breeding, mutations, hunger and fatness', () => {
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  const entrants = listRaceEntrants(campaign);
  const hound = entrants.find((e) => e.id === 'beast_molossian_hound');
  const mutated = entrants.find((e) => e.kind === 'hybrid' && e.id === 'beast_caspian_panther');
  assert.ok(hound);
  assert.ok(mutated);
  assert.ok((mutated?.colors?.furColor ?? 0) !== (hound?.colors?.furColor ?? 0));
  assert.ok((mutated?.comedy ?? 0) > (hound?.comedy ?? 0));

  const starved = entrants.find((e) => e.id === 'slave_starved');
  const fat = entrants.find((e) => e.id === 'slave_fat');
  assert.ok(starved && fat);
  assert.ok((starved!.hunger ?? 0) > (fat!.hunger ?? 0));
  assert.ok((starved!.speed ?? 0) > 0);
  assert.ok((fat!.fatness ?? 0) > (starved!.fatness ?? 0));
});

test('a race builds a five-racer field and resolves deterministically', () => {
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'beast')!;
  const started = startRace(campaign, player.key, 100);
  assert.equal(started.ok, true, started.message);
  assert.equal(started.state.lastRace?.entrants.length, 5);
  assert.equal(started.state.dinarii, campaign.dinarii - 160);

  const a = resolveRace(started.state).state.lastRace!;
  const b = resolveRace(started.state).state.lastRace!;
  assert.deepEqual(a.finish, b.finish);
  assert.equal(a.imperatorScore, b.imperatorScore);
  assert.equal(a.status, 'resolved');
  assert.equal(started.state.raceRecord, undefined);
  assert.ok(typeof resolveRace(started.state).state.imperatorArenaFavor === 'number');
});

test('interventions change the entrant and can remove a racer', () => {
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  const entrants = listRaceEntrants(campaign);
  const player = entrants.find((e) => e.kind === 'beast')!;
  const started = startRace(campaign, player.key, 50);
  const rival = started.state.lastRace!.entrants.find((e) => e.key !== player.key)!;
  const before = started.state.lastRace!.entrants.find((e) => e.key === player.key)!;
  const aided = interveneInRace(started.state, 'aid', player.key);
  assert.equal(aided.ok, true);
  const after = aided.state.lastRace!.entrants.find((e) => e.key === player.key)!;
  assert.ok(after.speed > before.speed);

  const killed = interveneInRace(aided.state, 'decapitate', rival.key);
  assert.equal(killed.ok, true);
  assert.equal(killed.state.lastRace!.entrants.find((e) => e.key === rival.key)?.alive, false);
  assert.ok(killed.state.deeds.some((d) => d.kind === 'execution'));
  assert.ok((killed.state.lastRace?.eulogies ?? []).length >= 1);
});

test('familicide removes the heirs and is recorded', () => {
  const base = withHousehold(createInitialCampaign(PROFILE));
  const firstHeir = base.dynasty.heirs[0];
  const secondHeir: DynastyHeir = {
    ...firstHeir,
    id: 'heir_race_2',
    name: 'Secunda Vex',
    isDesignatedHeir: false,
  };
  const campaign: CampaignState = {
    ...base,
    dynasty: { ...base.dynasty, heirs: [firstHeir, secondHeir] },
  };
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'child')!;
  const started = startRace(campaign, player.key, 50);
  const butchered = interveneInRace(started.state, 'familicide', player.key);
  assert.equal(butchered.ok, true);
  assert.equal(butchered.state.dynasty.heirs.length, 0);
  assert.ok(butchered.state.deeds.some((d) => d.kind === 'familicide'));
  // Every heir leaves a body for the Libitinarius and a line for the crowd.
  for (const heir of [firstHeir, secondHeir]) {
    assert.ok(
      (butchered.state.remains ?? []).some((r) => r.name === heir.name),
      `${heir.name} should queue for the Libitinarius`
    );
    assert.ok(
      (butchered.state.lastRace?.eulogies ?? []).some((line) => line.includes(heir.name)),
      `${heir.name} should be remembered`
    );
  }
  assert.equal(
    butchered.state.lastRace?.entrants.find((e) => e.id === secondHeir.id)?.alive,
    false,
    'all heirs leave the track'
  );
});

test('a starving hellhound changes the race and the spectacle', () => {
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'beast')!;
  const normal = resolveRace(startRace(campaign, player.key, 50).state).state.lastRace!;
  const hounded = resolveRace(startRace(campaign, player.key, 50, true).state).state.lastRace!;
  assert.equal(hounded.starvingHellhound, true);
  assert.ok(hounded.spectacle >= normal.spectacle);
  assert.ok(hounded.finish.length >= 1);
});

test('hazards beyond the hellhound can be loosed and scored', () => {
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'beast')!;
  const started = startRace(campaign, player.key, 50, true);
  const withRavens = unleashHazard(started.state, 'ravens');
  assert.equal(withRavens.ok, true, withRavens.message);
  const withCannibals = unleashHazard(withRavens.state, 'cannibals');
  assert.equal(withCannibals.ok, true, withCannibals.message);
  const resolved = resolveRace(withCannibals.state).state.lastRace!;
  assert.ok((resolved.hazards ?? []).some((h) => h.kind === 'ravens'));
  assert.ok((resolved.hazards ?? []).some((h) => h.kind === 'cannibals'));
  assert.ok(resolved.spectacle > 20);
});

test('bets settle against the official finish', () => {
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'beast')!;
  const started = startRace(campaign, player.key, 50);
  const bet = placeRaceBet(started.state, player.key, 50, 'win');
  assert.equal(bet.ok, true, bet.message);
  assert.equal(bet.state.lastRace?.bets?.length, 1);
  const resolved = resolveRace(bet.state).state.lastRace!;
  assert.equal(resolved.bets?.length, 1);
  assert.equal(typeof resolved.bets?.[0].won, 'boolean');
});

test('alcohol and drugs change the racer and the household', () => {
  const base = withHousehold(createInitialCampaign(PROFILE));
  const campaign: CampaignState = {
    ...base,
    tavernState: base.tavernState ? { ...base.tavernState, stock: 10 } : base.tavernState,
    viceState: base.viceState
      ? {
          ...base.viceState,
          substances: {
            ...base.viceState.substances,
            soma: { ...base.viceState.substances.soma, stock: 5 },
            dust: { ...base.viceState.substances.dust, stock: 5 },
          },
        }
      : base.viceState,
  };
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'spouse')!;
  const started = startRace(campaign, player.key, 50);
  const drunk = doseRacer(started.state, player.key, 'alcohol');
  assert.equal(drunk.ok, true, drunk.message);
  assert.ok((drunk.state.spouseState?.alcoholism ?? 0) > 0);
  const dosed = doseRacer(drunk.state, player.key, 'dust');
  assert.equal(dosed.ok, true, dosed.message);
  assert.ok((dosed.state.spouseState?.drugAddiction ?? 0) > 0);
  assert.ok((dosed.state.lastRace?.entrants.find((e) => e.key === player.key)?.doses ?? 0) >= 2);
});

test('rivals can be sabotaged with chemicals or the comfort district', () => {
  const base = withHousehold(createInitialCampaign(PROFILE));
  const campaign: CampaignState = {
    ...base,
    imperatorWickedness: 80,
    viceState: base.viceState ? { ...base.viceState, comfortDistrict: true, dealers: 4 } : base.viceState,
  };
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'beast')!;
  const started = startRace(campaign, player.key, 50);
  const rival = started.state.lastRace!.entrants.find((e) => e.key !== player.key)!;
  const before = started.state.lastRace!.entrants.find((e) => e.key === rival.key)!;
  const sabotaged = sabotageRacer(started.state, rival.key, 'chemical');
  assert.equal(sabotaged.ok, true, sabotaged.message);
  const after = sabotaged.state.lastRace!.entrants.find((e) => e.key === rival.key)!;
  assert.ok(after.speed < before.speed);
  assert.ok(after.stamina < before.stamina);
});
test('race mood is recorded and exotic bets settle', () => {
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'beast')!;
  const started = startRace(campaign, player.key, 50);
  assert.ok(started.state.lastRace?.imperatorMood);
  const last = placeRaceBet(started.state, player.key, 50, 'last_place');
  assert.equal(last.ok, true, last.message);
  const first = placeRaceBet(last.state, player.key, 50, 'first_casualty');
  assert.equal(first.ok, true, first.message);
  const resolved = resolveRace(first.state).state.lastRace!;
  assert.equal(resolved.bets?.length, 2);
  assert.ok(resolved.bets?.every((b) => typeof b.won === 'boolean'));
  assert.ok(resolved.awards?.mostHumiliatedName);
  assert.ok(resolved.awards?.funniestName);
  assert.ok('firstCasualtyName' in (resolved.awards ?? {}));
});

test('dead racers and self-sabotage are rejected; a race resolves once', () => {
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'beast')!;
  const started = startRace(campaign, player.key, 50);
  const rival = started.state.lastRace!.entrants.find((e) => e.key !== player.key)!;
  const killed = interveneInRace(started.state, 'decapitate', rival.key);
  assert.equal(killed.ok, true);
  assert.equal(doseRacer(killed.state, rival.key, 'soma').ok, false);
  assert.equal(placeRaceBet(killed.state, rival.key, 50, 'win').ok, false);
  assert.equal(sabotageRacer(killed.state, player.key, 'chemical').ok, false);
  const firstResolve = resolveRace(killed.state);
  assert.equal(firstResolve.ok, true);
  assert.equal(resolveRace(firstResolve.state).ok, false);
});

test('a losing finish pays less than the entry fee (no guaranteed payout)', () => {
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'beast')!;
  const started = startRace(campaign, player.key, 10);
  // Force a loss by decapitating the player's own racer.
  const removed = interveneInRace(started.state, 'decapitate', player.key);
  assert.equal(removed.ok, true);
  const resolved = resolveRace(removed.state);
  assert.equal(resolved.ok, true);
  const race = resolved.state.lastRace!;
  assert.notEqual(race.finish[0], player.key, 'the decapitated racer does not win');
  assert.ok(race.prizePaid < 60, `loss payout ${race.prizePaid} must be below the 60 DA entry fee`);
});

test('a first_casualty bet cannot be won by decapitating the target', () => {
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'beast')!;
  const started = startRace(campaign, player.key, 50);
  const rival = started.state.lastRace!.entrants.find((e) => e.key !== player.key)!;
  const bet = placeRaceBet(started.state, rival.key, 50, 'first_casualty');
  assert.equal(bet.ok, true, bet.message);
  const decapitated = interveneInRace(bet.state, 'decapitate', rival.key);
  assert.equal(decapitated.ok, true);
  const resolved = resolveRace(decapitated.state).state.lastRace!;
  assert.equal(resolved.bets![0].won, false, 'a player decapitation is not a simulation casualty');
});

test('non-finite wagers and bet amounts never poison the treasury', () => {
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'beast')!;

  const started = startRace(campaign, player.key, Number.NaN);
  assert.equal(started.ok, true, started.message);
  assert.ok(Number.isFinite(started.state.dinarii), `dinarii became ${started.state.dinarii}`);
  assert.equal(started.state.lastRace?.wager, 10, 'a broken wager falls back to the table minimum');

  const bet = placeRaceBet(started.state, player.key, Number.NaN, 'win');
  assert.equal(bet.ok, true, bet.message);
  assert.ok(Number.isFinite(bet.state.dinarii), `dinarii became ${bet.state.dinarii}`);
  assert.equal(bet.state.lastRace?.bets?.[0].amount, 10);
});

test('a beast loadout also equips its hybrid racing entry', () => {
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  const hybrid = listRaceEntrants(campaign).find(
    (e) => e.kind === 'hybrid' && e.id === 'beast_caspian_panther'
  );
  assert.ok(hybrid);

  const geared: CampaignState = {
    ...campaign,
    arenaArmory: ['rubber_chicken'],
    arenaWeaponLoadouts: { 'beast:beast_caspian_panther': 'rubber_chicken' as const },
  };
  const hybridGeared = listRaceEntrants(geared).find((e) => e.id === 'beast_caspian_panther');
  assert.ok(hybridGeared);
  assert.ok(hybridGeared!.comedy > hybrid!.comedy, 'the fitting raises the hybrid entry’s comedy');
  assert.ok(hybridGeared!.spectacleTags.includes('comical'));
});

test('a racer dragged off the sand cannot win even when every rival is also down', () => {
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  // The beast key sorts first among the fallen, which is exactly the dangerous case.
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'beast')!;
  let state = startRace(campaign, player.key, 10).state;
  const rivals = state.lastRace!.entrants.filter((e) => e.key !== player.key);
  for (const rival of rivals) {
    const res = interveneInRace(state, 'decapitate', rival.key);
    assert.equal(res.ok, true, res.message);
    state = res.state;
  }
  const finished = interveneInRace(state, 'decapitate', player.key);
  assert.equal(finished.ok, true);
  const resolved = resolveRace(finished.state);
  assert.equal(resolved.ok, true);
  const race = resolved.state.lastRace!;
  const playerEntry = race.entrants.find((e) => e.key === player.key);
  assert.equal(playerEntry?.alive, false, 'the player was dragged off the sand');
  assert.ok(race.prizePaid < 60, `loss payout ${race.prizePaid} must stay below the entry fee`);
  assert.ok(
    !race.bets?.some((b) => b.won),
    'no wager pays out on a race with no surviving racer'
  );
});

test('decapitating the active beast or armed slave clears the active battle slot', () => {
  const base = withHousehold(createInitialCampaign(PROFILE));
  const petId = base.activePetId!;
  const petKey = `beast:${petId}`;
  const petRace = startRace(base, petKey, 50);
  assert.equal(petRace.ok, true, petRace.message);
  const petKilled = interveneInRace(petRace.state, 'decapitate', petKey);
  assert.equal(petKilled.ok, true);
  assert.equal(petKilled.state.pets.some((p) => p.id === petId), false, 'the beast leaves the menagerie');
  assert.equal(petKilled.state.activePetId, null, 'a dead beast cannot remain the active companion');
  assert.ok((petKilled.state.remains ?? []).some((r) => r.cause === 'decapitated at the Ludi Cursus'));

  const slaveCampaign: CampaignState = { ...base, activeSlaveId: 'slave_starved' };
  const slaveRace = startRace(slaveCampaign, petKey, 50);
  assert.equal(slaveRace.ok, true, slaveRace.message);
  const slaveEntrant = slaveRace.state.lastRace!.entrants.find((e) => e.id === 'slave_starved');
  assert.ok(slaveEntrant, 'the armed slave is in the five-lane field');
  const slaveKilled = interveneInRace(slaveRace.state, 'decapitate', slaveEntrant!.key);
  assert.equal(slaveKilled.ok, true);
  assert.equal(slaveKilled.state.slaves.some((s) => s.id === 'slave_starved'), false, 'the slave leaves the roster');
  assert.equal(slaveKilled.state.activeSlaveId, null, 'a dead slave cannot remain the armed retinue');
});

test('racing careers track wins, streaks and bynames', () => {
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'beast')!;
  const started = startRace(campaign, player.key, 50);
  const resolved = resolveRace(started.state).state;
  const career = resolved.raceCareers?.[player.key];
  assert.ok(career, 'the entrant gains a race career');
  assert.equal(career?.races, 1);
  assert.equal(career?.wins, career?.key === resolved.lastRace?.finish[0] ? 1 : 0);
  assert.equal(career?.currentStreak, career?.wins);
  assert.ok(resolved.lastRace?.awards);
  const sorted = topRaceCareers(resolved, 3);
  assert.ok(sorted.length > 0);
  assert.ok(sorted[0].wins >= sorted[sorted.length - 1].wins);
});

test('earned race bynames grant racing boons', () => {
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'beast')!;
  const careerCampaign: CampaignState = {
    ...campaign,
    raceCareers: {
      [player.key]: {
        key: player.key,
        name: player.name,
        kind: player.kind,
        races: 10,
        wins: 8,
        currentStreak: 2,
        bestStreak: 4,
        lastRaceCycle: 1,
        byname: 'the Course Tyrant',
      },
    },
  };
  const boosted = listRaceEntrants(careerCampaign).find((e) => e.key === player.key)!;
  assert.ok(boosted.speed > player.speed, 'course tyrant speeds the racer up');
  assert.ok(boosted.stamina > player.stamina, 'career mileage adds stamina');
  assert.ok(boosted.comedy > player.comedy, 'the tyrant is funnier');
  assert.match(boosted.entrantNote, /Career boon/);
});

test('track conditions are deterministic and applied to a race', () => {
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'beast')!;
  const first = startRace(campaign, player.key, 50);
  const second = startRace(campaign, player.key, 50);
  assert.ok(first.state.lastRace?.condition);
  assert.equal(first.state.lastRace?.condition, second.state.lastRace?.condition);
  assert.equal(first.state.lastRace?.condition, raceConditionFor(campaign));
  assert.ok(RACE_CONDITIONS[first.state.lastRace!.condition!].name.length > 0);
  const mudRace = resolveRace({ ...first.state, lastRace: { ...first.state.lastRace!, condition: 'mud' } });
  assert.equal(mudRace.ok, true, mudRace.message);
  assert.equal(mudRace.state.lastRace?.condition, 'mud');
});

test('hazards cost coin and escalate with each hazard already loose', () => {
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'beast')!;
  const started = startRace(campaign, player.key, 50);
  const before = started.state.dinarii;
  const first = unleashHazard(started.state, 'ravens');
  assert.equal(first.ok, true, first.message);
  assert.equal(first.state.dinarii, before - raceHazardCost('ravens', 0));
  const second = unleashHazard(first.state, 'hellhound');
  assert.equal(second.ok, true, second.message);
  assert.equal(second.state.dinarii, first.state.dinarii - raceHazardCost('hellhound', 1));
  const poor = { ...started.state, dinarii: 0 };
  const refused = unleashHazard(poor, 'ravens');
  assert.equal(refused.ok, false);
  assert.equal(refused.state.dinarii, 0);
});

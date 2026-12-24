// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { initialSpouseState } from './spouseDynamics';
import {
  RACE_CONDITIONS,
  abandonCursusChampionship,
  cursusHazardPreview,
  cursusOverdoseRisk,
  doseRacer,
  getCursusChampionship,
  getRaceRecord,
  interveneInRace,
  listRaceEntrants,
  nominateCursusChampion,
  placeRaceBet,
  proclaimCursusChampionship,
  raceConditionFor,
  raceHazardCost,
  resolveRace,
  sabotageRacer,
  startRace,
  topRaceCareers,
  unleashHazard,
} from './raceEngine';
import {
  CURSUS_POINTS,
  RACE_CONDITION_SEQUENCE,
  cursusConditionCard,
  cursusHilarityAct,
  cursusHilarityDividend,
  cursusHilarityFinal,
  cursusMomentumStart,
  cursusOverdoseHilarityBonus,
  cursusPlacementSwing,
  cursusPointsForPlace,
  cursusSoftnessBoos,
  cursusStandingPoints,
} from './cursusChampionship';
import { normalizeCampaign } from './saveSystem';
import { initialTavernState, stepTavern, tavernForecast } from './tavernEngine';
import { initialViceState } from './viceEngine';
import type { AutonomousAgent, CampaignState, DynastyHeir, ViceState } from './types';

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

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['race entrants expose breeding, mutations, hunger and fatness', () => {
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
}],
  ['a race builds a five-racer field and resolves deterministically', () => {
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
}],
  ['interventions change the entrant and can remove a racer', () => {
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
}],
  ['familicide removes the heirs and is recorded', () => {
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
}],
  ['a starving hellhound changes the race and the spectacle', () => {
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'beast')!;
  const normal = resolveRace(startRace(campaign, player.key, 50).state).state.lastRace!;
  const hounded = resolveRace(startRace(campaign, player.key, 50, true).state).state.lastRace!;
  assert.equal(hounded.starvingHellhound, true);
  assert.ok(hounded.spectacle >= normal.spectacle);
  assert.ok(hounded.finish.length >= 1);
}],
  ['hazards beyond the hellhound can be loosed and scored', () => {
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
}],
  ['bets settle against the official finish', () => {
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'beast')!;
  const started = startRace(campaign, player.key, 50);
  const bet = placeRaceBet(started.state, player.key, 50, 'win');
  assert.equal(bet.ok, true, bet.message);
  assert.equal(bet.state.lastRace?.bets?.length, 1);
  const resolved = resolveRace(bet.state).state.lastRace!;
  assert.equal(resolved.bets?.length, 1);
  assert.equal(typeof resolved.bets?.[0].won, 'boolean');
}],
  ['alcohol and drugs change the racer and the household', () => {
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
}],
  ['rivals can be sabotaged with chemicals or the comfort district', () => {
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
}],
  ['race mood is recorded and exotic bets settle', () => {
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
}],
  ['dead racers and self-sabotage are rejected; a race resolves once', () => {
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
}],
  ['a losing finish pays less than the entry fee (no guaranteed payout)', () => {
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
}],
  ['a first_casualty bet cannot be won by decapitating the target', () => {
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
}],
  ['non-finite wagers and bet amounts never poison the treasury', () => {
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
}],
  ['a beast loadout also equips its hybrid racing entry', () => {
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
}],
  ['a racer dragged off the sand cannot win even when every rival is also down', () => {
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
}],
  ['decapitating the active beast or armed slave clears the active battle slot', () => {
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
}],
  ['racing careers track wins, streaks and bynames', () => {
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
}],
  ['earned race bynames grant racing boons', () => {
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
}],
  ['track conditions are deterministic and applied to a race', () => {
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
}],
  ['hazards cost coin and escalate with each hazard already loose', () => {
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
}],
  ['Cursus Championship: proclamation charges the bond and builds the series', () => {
  const base = cursusBase();
  const name = listRaceEntrants(base).find((e) => e.key === BRUTUS)!.name;
  const res = proclaimCursusChampionship(base, BRUTUS);
  assert.equal(res.ok, true, res.message);
  const next = res.state;
  assert.notEqual(next, base);
  assert.equal(next.dinarii, base.dinarii - 120);
  const champ = getCursusChampionship(next);
  assert.equal(champ.phase, 'active');
  assert.equal(champ.series, 1);
  assert.equal(champ.round, 1);
  assert.equal(champ.championKey, BRUTUS);
  assert.equal(champ.championName, name);
  assert.equal(champ.activeRivalKeys.length, 4);
  assert.equal(champ.reserveKeys.length, 8);
  assert.deepEqual(champ.conditions, cursusConditionCard(1, base.cycle));
  assert.equal(champ.momentum, 20);
  assert.equal(champ.standings.length, 5);
  assert.equal(champ.standings.filter((s) => s.house).length, 1);
  assert.ok(champ.standings.every((s) => JSON.stringify(s.finishes) === JSON.stringify([0, 0, 0])));
  assert.equal(champ.lastResult, null);
  assert.equal(
    res.message,
    'The Cursus Championship Series 1 is proclaimed. ' + name + ' carries the house colours. Round 1 of 3 — The Trial.'
  );

  const again = proclaimCursusChampionship(next, BRUTUS);
  assert.equal(again.ok, false);
  assert.equal(again.state, next);
  assert.equal(again.message, 'A Cursus Championship is already underway. Finish it or withdraw first.');
  const running = startRace(base, BRUTUS, 50).state.lastRace!;
  const busyBase = { ...base, lastRace: running };
  const busy = proclaimCursusChampionship(busyBase, BRUTUS);
  assert.equal(busy.ok, false);
  assert.equal(busy.state, busyBase);
  assert.equal(busy.message, 'A race is already running.');
  const unknown = proclaimCursusChampionship(base, 'beast:nope');
  assert.equal(unknown.ok, false);
  assert.equal(unknown.state, base);
  assert.equal(unknown.message, 'That racer is not on your roster.');
  const poor = { ...base, dinarii: 119 };
  const poorRes = proclaimCursusChampionship(poor, BRUTUS);
  assert.equal(poorRes.ok, false);
  assert.equal(poorRes.state, poor);
  assert.equal(poorRes.message, 'The Cursus Championship bond costs 120 DA.');
  const nan = { ...base, dinarii: NaN };
  assert.equal(proclaimCursusChampionship(nan, BRUTUS).message, 'The Cursus Championship bond costs 120 DA.');
  assert.equal(proclaimCursusChampionship(nan, BRUTUS).state, nan);
}],
  ['Cursus Championship: the fixed condition card drives raceConditionFor', () => {
  const base = { ...cursusBase(), cycle: 0 };
  const champState = setCard(proclaimBrutus(base), ['mud', 'heat', 'night']);
  assert.equal(raceConditionFor(champState), 'mud');
  assert.equal(RACE_CONDITION_SEQUENCE[(champState.cycle + getRaceRecord(champState).racesHeld) % 4], 'clear');
  let state = winRoundWithHouse(champState);
  assert.equal(getCursusChampionship(state).round, 2);
  assert.equal(raceConditionFor(state), 'heat');
  state = winRoundWithHouse(state);
  state = winRoundWithHouse(state);
  assert.equal(getCursusChampionship(state).phase, 'idle');
  assert.equal(
    raceConditionFor(state),
    RACE_CONDITION_SEQUENCE[(state.cycle + getRaceRecord(state).racesHeld) % 4]
  );
  // Card conditions survive settlement and are still the card after round 2.
  const round2 = winRoundWithHouse(champState);
  assert.equal(raceConditionFor(round2), 'heat');
}],
  ['Cursus Championship: starting a round fields the champion and four named rivals', () => {
  const campaign = proclaimBrutus(cursusBase());
  const champ = getCursusChampionship(campaign);
  const name = listRaceEntrants(campaign).find((e) => e.key === BRUTUS)!.name;
  const started = startRace(campaign, BRUTUS, 50);
  assert.equal(started.ok, true, started.message);
  const race = started.state.lastRace!;
  assert.equal(started.state.dinarii, campaign.dinarii - 110);
  assert.equal(race.entrants.length, 5);
  assert.deepEqual(race.entrants.map((e) => e.key), [BRUTUS, ...champ.activeRivalKeys]);
  assert.deepEqual(race.cursus, { series: 1, round: 1 });
  assert.equal(race.title, 'Cursus Championship — Round 1 of 3: The Trial');
  assert.equal(race.condition, champ.conditions[0]);
  assert.equal(race.purse, 300);
  assert.equal(race.hilarity, 0);
  assert.equal(getCursusChampionship(started.state).lastResult, null);
  assert.equal(race.entrants.filter((e) => e.spectacleTags.includes('cursus')).length, 4);
  assert.equal(started.message, 'Race started with ' + name + '. Cursus Championship Round 1 of 3: The Trial.');

  const otherKey = listRaceEntrants(campaign).find((e) => e.key !== BRUTUS)!.key;
  const wrong = startRace(campaign, otherKey, 50);
  assert.equal(wrong.ok, false);
  assert.equal(wrong.state, campaign);
  assert.equal(wrong.state.dinarii, campaign.dinarii);
  assert.equal(wrong.message, 'Only ' + name + ' carries the house colours in this Championship.');

  const removed = {
    ...campaign,
    pets: campaign.pets.map((p) => (p.id === 'beast_molossian_hound' ? { ...p, tamed: false } : p)),
  };
  const gone = startRace(removed, BRUTUS, 50);
  assert.equal(gone.ok, false);
  assert.equal(gone.state, removed);
  assert.equal(gone.state.dinarii, removed.dinarii);
  assert.equal(gone.message, name + ' can no longer run. Nominate a successor before Round 1.');

  const clear = setCard(campaign, ['clear', 'mud', 'night']);
  const houndClear = startRace(clear, BRUTUS, 50, true);
  assert.equal(houndClear.ok, true, houndClear.message);
  assert.equal(houndClear.state.lastRace!.hilarity, 4);
  assert.equal(houndClear.state.lastRace!.hazards!.length, 1);
  const heat = setCard(campaign, ['heat', 'mud', 'night']);
  assert.equal(startRace(heat, BRUTUS, 50, true).state.lastRace!.hilarity, 5);
}],
  ['Cursus Championship: the roar boon applies race-locally by momentum tier', () => {
  const base = proclaimBrutus(cursusBase());
  const withMomentum = (momentum: number): CampaignState => ({
    ...base,
    cursusChampionship: { ...getCursusChampionship(base), momentum },
  });
  const baseEntrant = listRaceEntrants(withMomentum(24)).find((e) => e.key === BRUTUS)!;
  const c24 = startRace(withMomentum(24), BRUTUS, 50);
  assert.equal(c24.ok, true, c24.message);
  const r24 = c24.state.lastRace!.entrants[0];
  assert.equal(r24.speed, baseEntrant.speed);
  assert.equal(r24.comedy, baseEntrant.comedy);
  assert.ok(!r24.entrantNote.includes('The roar carries them'));
  assert.equal(c24.state.lastRace!.hilarity, 0);

  for (const [momentum, bonus] of [[25, 1], [55, 2], [80, 3]] as const) {
    const c = withMomentum(momentum);
    const before = listRaceEntrants(c).find((e) => e.key === BRUTUS)!;
    const started = startRace(c, BRUTUS, 50);
    assert.equal(started.ok, true, started.message);
    const entrant = started.state.lastRace!.entrants[0];
    assert.equal(entrant.speed, Math.round(Math.min(100, Math.max(5, before.speed + bonus))));
    assert.equal(entrant.comedy, Math.round(Math.min(100, Math.max(0, before.comedy + bonus))));
    assert.ok(entrant.entrantNote.includes('The roar carries them: +' + bonus + ' Speed, +' + bonus + ' Comedy.'));
    assert.deepEqual(listRaceEntrants(started.state).find((e) => e.key === BRUTUS), before);
    assert.equal(started.state.raceCareers, c.raceCareers);
    const rival = started.state.lastRace!.entrants[1];
    assert.deepEqual(rival.spectacleTags.slice(0, 3), ['beast', 'rival', 'cursus']);
  }
  const fresh = startRace(base, BRUTUS, 50).state.lastRace!.entrants[0];
  assert.equal(fresh.speed, baseEntrant.speed);
  assert.equal(fresh.comedy, baseEntrant.comedy);
  // A Frenzied boon never pushes speed above 100.
  const capped = {
    ...base,
    cursusChampionship: { ...getCursusChampionship(base), momentum: 90 },
    raceCareers: {
      ...(base.raceCareers ?? {}),
      [BRUTUS]: {
        ...(listRaceEntrants(base).find((e) => e.key === BRUTUS)! && {
          key: BRUTUS,
          name: baseEntrant.name,
          kind: 'beast' as const,
          races: 10,
          wins: 8,
          currentStreak: 1,
          bestStreak: 4,
          lastRaceCycle: 1,
        }),
      },
    },
  };
  const capBooster = startRace(capped, BRUTUS, 50);
  assert.equal(capBooster.ok, true, capBooster.message);
  const capRace = capBooster.state.lastRace!.entrants[0];
  assert.ok(capRace.speed <= 100 && capRace.comedy <= 100);
}],
  ['Cursus Championship: live hilarity is written by every accepted mutator', () => {
  const campaign = setCard(withTavern(withViceStock(proclaimBrutus(cursusBase()))), ['clear', 'mud', 'night']);
  const champ = getCursusChampionship(campaign);
  const rival = champ.activeRivalKeys[0];
  const rival2 = champ.activeRivalKeys[1];
  const started = startRace(campaign, BRUTUS, 50);
  assert.equal(started.ok, true, started.message);
  let state = started.state;
  const h = () => state.lastRace!.hilarity;
  assert.equal(h(), 0);
  state = interveneInRace(state, 'humiliate', rival).state;
  assert.equal(h(), 8);
  state = interveneInRace(state, 'humiliate', rival).state;
  assert.equal(h(), 12);
  state = interveneInRace(state, 'enter_track', BRUTUS).state;
  assert.equal(h(), 22);
  state = interveneInRace(state, 'aid', BRUTUS).state;
  assert.equal(h(), 19);
  state = doseRacer(state, rival, 'soma').state;
  assert.equal(h(), 20);
  state = sabotageRacer(state, rival, 'chemical').state;
  assert.equal(h(), 24);

  const priorKinds = state.lastRace!.interventions.map((i) => i.kind);
  const expectedHazard = cursusHilarityAct({
    kind: 'unleash_beast',
    hazardKind: 'ravens',
    priorKinds: priorKinds as never,
    priorSameHazard: 0,
    houseStreak: 0,
    condition: 'clear',
  });
  assert.equal(expectedHazard, 8);
  state = unleashHazard(state, 'ravens').state;
  assert.equal(h(), 24 + expectedHazard);

  const hBefore = state.lastRace!.hilarity;
  const dup = unleashHazard(state, 'ravens');
  assert.equal(dup.ok, false);
  assert.equal(dup.state.lastRace!.hilarity, hBefore);
  const poor = { ...state, dinarii: 0 };
  const poorSab = sabotageRacer(poor, rival, 'chemical');
  assert.equal(poorSab.ok, false);
  assert.equal(poorSab.state.lastRace!.hilarity, hBefore);
  const poorHz = unleashHazard(poor, 'cannibals');
  assert.equal(poorHz.ok, false);
  assert.equal(poorHz.state.lastRace!.hilarity, hBefore);
  const poorDose = doseRacer(poor, rival, 'alcohol');
  assert.equal(poorDose.ok, false);
  assert.equal(poorDose.state.lastRace!.hilarity, hBefore);

  state = interveneInRace(state, 'decapitate', rival2).state;
  const hAfterKill = state.lastRace!.hilarity;
  const deadAid = interveneInRace(state, 'aid', rival2);
  assert.equal(deadAid.ok, false);
  assert.equal(deadAid.state.lastRace!.hilarity, hAfterKill);

  const open = startRace({ ...withTavern(withViceStock(cursusBase())), cycle: 0 }, BRUTUS, 50);
  assert.equal(open.ok, true, open.message);
  assert.equal(open.state.lastRace!.hilarity, 0);
  assert.equal(open.state.lastRace!.cursus, undefined);
  const openTarget = open.state.lastRace!.entrants.find((e) => e.key !== BRUTUS)!.key;
  const openH = interveneInRace(open.state, 'humiliate', openTarget);
  assert.equal(openH.ok, true);
  assert.equal(openH.state.lastRace!.hilarity, 8);

  const legacyRace = { ...open.state.lastRace! };
  delete legacyRace.hilarity;
  const legacy = { ...open.state, lastRace: legacyRace };
  const legacyNext = interveneInRace(legacy, 'humiliate', openTarget);
  assert.equal(legacyNext.ok, true, legacyNext.message);
  assert.equal(legacyNext.state.lastRace!.hilarity, 8);
  assert.ok(Number.isFinite(legacyNext.state.lastRace!.hilarity));

  const capped = { ...open.state, lastRace: { ...open.state.lastRace!, hilarity: 99 } };
  const cappedNext = interveneInRace(capped, 'humiliate', openTarget);
  assert.equal(cappedNext.state.lastRace!.hilarity, 100);
}],
  ['Cursus Championship: a won round settles purses, momentum, points and rivals', () => {
  const campaign = setCard(proclaimBrutus(cursusBase()), ['clear', 'mud', 'night']);
  const before = getCursusChampionship(campaign);
  let state = startNextRound(campaign);
  for (const key of before.activeRivalKeys) state = killEntrant(state, key);
  const live = state.lastRace!.hilarity!;
  const dinariiBefore = state.dinarii;
  const res = resolveRace(state);
  assert.equal(res.ok, true, res.message);
  const resolved = res.state;
  const race = resolved.lastRace!;
  const comedy = race.entrants.reduce((s, e) => s + e.comedy, 0);
  const humiliation = race.entrants.reduce((s, e) => s + e.humiliation, 0);
  const finalHilarity = cursusHilarityFinal(live, comedy, humiliation);
  const dividend = cursusHilarityDividend(finalHilarity);
  assert.equal(race.hilarity, finalHilarity);
  const champ = getCursusChampionship(resolved);
  const last = champ.lastResult!;
  assert.equal(last.kind, 'round');
  assert.equal(last.round, 1);
  assert.equal(last.housePlace, 1);
  assert.equal(last.pointsAwarded, 10);
  assert.equal(last.placementPurse, 60);
  assert.equal(last.hilarity, finalHilarity);
  assert.equal(last.dividend, dividend);
  assert.equal(last.dividend, Math.round(finalHilarity * 0.3));
  const expectedMomentum = Math.max(0, Math.min(100, 20 + Math.round(finalHilarity / 10) + 10));
  assert.equal(last.momentumBefore, 20);
  assert.equal(last.momentumAfter, expectedMomentum);
  assert.equal(champ.momentum, expectedMomentum);
  // The house champion won a round in which the sovereign killed every rival:
  // the Stewards' Inquiry voids the opening wager's premium, so the stake is
  // returned whole instead of being doubled into the prize.
  assert.equal(resolved.dinarii, dinariiBefore + race.prizePaid + (race.wager ?? 0) + 60 + dividend);
  assert.equal(getRaceRecord(resolved).racesHeld, 1);
  assert.equal(getRaceRecord(resolved).racesWon, 1);
  assert.equal(getRaceRecord(resolved).streak, 1);
  assert.equal(resolved.raceCareers![BRUTUS].wins, 1);
  assert.equal(resolved.raceCareers![BRUTUS].cursusTitles, 0);
  assert.equal(champ.phase, 'active');
  assert.equal(champ.round, 2);
  assert.equal(champ.standings.find((s) => s.key === BRUTUS)!.finishes[0], 1);
  for (const rivalKey of before.activeRivalKeys) {
    assert.equal(champ.standings.find((s) => s.key === rivalKey)!.finishes[0], 0);
  }
  assert.deepEqual(champ.activeRivalKeys, before.reserveKeys.slice(0, 4));
  assert.deepEqual(champ.reserveKeys, before.reserveKeys.slice(4));
  assert.equal(champ.reserveKeys.length, 4);
  assert.ok(race.finish[0] === BRUTUS);
  assert.ok(dividend >= 0 && dividend <= 30);
}],
  ['Cursus Championship: a DNF champion must be succeeded before the next round', () => {
  const campaign = proclaimBrutus(cursusBase());
  let state = startNextRound(campaign);
  state = killEntrant(state, BRUTUS);
  const live = state.lastRace!.hilarity!;
  const res = resolveRace(state);
  assert.equal(res.ok, true, res.message);
  state = res.state;
  const race = state.lastRace!;
  const comedy = race.entrants.reduce((s, e) => s + e.comedy, 0);
  const humiliation = race.entrants.reduce((s, e) => s + e.humiliation, 0);
  const finalHilarity = cursusHilarityFinal(live, comedy, humiliation);
  const champ = getCursusChampionship(state);
  assert.equal(champ.phase, 'active');
  assert.equal(champ.round, 2);
  assert.equal(champ.championKey, BRUTUS);
  assert.equal(champ.lastResult!.housePlace, 0);
  assert.equal(champ.lastResult!.pointsAwarded, 0);
  assert.equal(champ.lastResult!.placementPurse, 0);
  assert.equal(
    champ.momentum,
    Math.max(0, Math.min(100, 20 + Math.round(finalHilarity / 10) - 8))
  );
  const refused = startRace(state, BRUTUS, 50);
  assert.equal(refused.ok, false);
  assert.equal(refused.state, state);
  assert.equal(refused.state.dinarii, state.dinarii);
  assert.ok(refused.message.includes('can no longer run. Nominate a successor before Round 2.'));

  const successor = listRaceEntrants(state).find((e) => e.key !== BRUTUS)!;
  const nom = nominateCursusChampion(state, successor.key);
  assert.equal(nom.ok, true, nom.message);
  assert.equal(nom.message, successor.name + ' takes up the house colours for Round 2 of 3.');
  state = nom.state;
  const champ2 = getCursusChampionship(state);
  assert.equal(champ2.championKey, successor.key);
  assert.equal(champ2.championName, successor.name);
  assert.equal(champ2.standings.filter((s) => s.house).length, 2);
  const successorRow = champ2.standings.find((s) => s.key === successor.key)!;
  assert.equal(successorRow.house, true);
  assert.deepEqual(successorRow.finishes, [0, 0, 0]);
  assert.deepEqual(champ2.standings.find((s) => s.key === BRUTUS)!.finishes, [0, 0, 0]);

  const started = startRace(state, successor.key, 50);
  assert.equal(started.ok, true, started.message);
  assert.deepEqual(started.state.lastRace!.entrants.map((e) => e.key), [successor.key, ...champ2.activeRivalKeys]);

  const liveNom = nominateCursusChampion(campaign, listRaceEntrants(campaign).find((e) => e.key !== BRUTUS)!.key);
  assert.equal(liveNom.ok, false);
  assert.equal(liveNom.state, campaign);
  assert.equal(
    liveNom.message,
    getCursusChampionship(campaign).championName + ' can still run. The house does not change horses mid-Cursus.'
  );
  assert.equal(nominateCursusChampion(state, successor.key).ok, false);
  assert.equal(nominateCursusChampion(state, 'beast:nope').ok, false);
}],
  ['Cursus Championship: a dead house racer can be crowned posthumously', () => {
  const base = cursusBase();
  const brName = listRaceEntrants(base).find((e) => e.key === BRUTUS)!.name;
  let state = proclaimBrutus(base);
  state = winRoundWithHouse(state);
  state = winRoundWithHouse(state);
  const beforeFinal = getCursusChampionship(state);
  assert.equal(beforeFinal.round, 3);
  assert.equal(cursusStandingPoints(beforeFinal.standings.find((s) => s.key === BRUTUS)!.finishes), 20);
  state = startNextRound(state);
  state = killEntrant(state, BRUTUS);
  const res = resolveRace(state);
  assert.equal(res.ok, true, res.message);
  state = res.state;
  const final = getCursusChampionship(state);
  assert.equal(final.phase, 'idle');
  const last = final.lastResult!;
  assert.equal(last.kind, 'final');
  assert.equal(last.championKey, BRUTUS);
  assert.equal(last.championName, brName);
  assert.equal(last.houseChampion, true);
  assert.equal(last.houseTrophy, true);
  assert.equal(last.standings![0].key, BRUTUS);
  assert.equal(last.standings![0].points, 20);
  assert.equal(final.houseTitles, 1);
  assert.equal(final.honours[0].house, true);
  assert.equal(final.honours[0].championKey, BRUTUS);
  assert.equal(final.honours[0].points, 20);
  assert.equal(state.raceCareers![BRUTUS].cursusTitles, 1);
  assert.deepEqual(last.seriesAwards, [{ rank: 1, key: BRUTUS, name: brName, amount: 500 }]);
  assert.equal(last.seriesAwardTotal, 500);
  assert.ok(state.markusBriefing.includes('The Golden Cursus is yours: ' + brName + ' is Cursus Champion, Series 1'));
}],
  ['Cursus Championship: a three-round sweep replaces all twelve rivals and earns the trophy teeth', () => {
  const base = cursusBase();
  let state = proclaimBrutus(base);
  const seriesOneActive = [...getCursusChampionship(state).activeRivalKeys];
  state = winRoundWithHouse(state);
  let champ = getCursusChampionship(state);
  assert.equal(champ.reserveKeys.length, 4);
  assert.equal(champ.standings.length, 9);
  state = winRoundWithHouse(state);
  champ = getCursusChampionship(state);
  assert.equal(champ.reserveKeys.length, 0);
  assert.equal(champ.standings.length, 13);
  assert.equal(champ.standings.filter((s) => s.house).length, 1);
  state = winRoundWithHouse(state);
  const final = getCursusChampionship(state);
  assert.equal(final.phase, 'idle');
  assert.equal(final.series, 1);
  assert.equal(final.round, 1);
  assert.equal(final.championKey, '');
  assert.deepEqual(final.activeRivalKeys, []);
  assert.deepEqual(final.reserveKeys, []);
  assert.deepEqual(final.conditions, []);
  assert.deepEqual(final.standings, []);
  assert.equal(final.momentum, 0);
  assert.equal(final.houseTitles, 1);
  const last = final.lastResult!;
  assert.equal(last.kind, 'final');
  assert.equal(last.standings!.length, 13);
  assert.equal(last.standings![0].points, 30);
  assert.equal(last.seriesAwardTotal, 500);
  assert.deepEqual(last.seriesAwards!.map((a) => [a.rank, a.key, a.amount]), [[1, BRUTUS, 500]]);
  assert.equal(final.honours.length, 1);
  const brName = listRaceEntrants(base).find((e) => e.key === BRUTUS)!.name;
  assert.deepEqual(final.honours[0], {
    series: 1,
    cycle: state.cycle,
    championKey: BRUTUS,
    championName: brName,
    house: true,
    points: 30,
    momentum: last.momentumAfter,
  });
  assert.equal(state.raceCareers![BRUTUS].cursusTitles, 1);
  assert.equal(cursusStandingPoints([1, 1, 1]), 30);
  const second = proclaimCursusChampionship(state, BRUTUS);
  assert.equal(second.ok, true, second.message);
  const champ2 = getCursusChampionship(second.state);
  assert.equal(champ2.series, 2);
  assert.equal(champ2.momentum, 22);
  assert.notDeepEqual(champ2.activeRivalKeys, seriesOneActive);
  assert.equal(cursusMomentumStart(final.houseTitles), 22);
  assert.equal(second.state.dinarii, state.dinarii - 120);
}],
  ['Cursus Championship: a rival can win the series; the house earns nothing', () => {
  let state = proclaimBrutus(cursusBase());
  for (let round = 1; round <= 3; round += 1) {
    if (round === 1) {
      state = killEntrant(startNextRound(state), BRUTUS);
    } else {
      const champ = getCursusChampionship(state);
      assert.equal(listRaceEntrants(state).some((e) => e.key === champ.championKey), false);
      const successor = listRaceEntrants(state)[0];
      const nom = nominateCursusChampion(state, successor.key);
      assert.equal(nom.ok, true, nom.message);
      state = killEntrant(startNextRound(nom.state), successor.key);
    }
    const res = resolveRace(state);
    assert.equal(res.ok, true, res.message);
    state = res.state;
  }
  const final = getCursusChampionship(state);
  assert.equal(final.phase, 'idle');
  const last = final.lastResult!;
  assert.equal(last.kind, 'final');
  assert.equal(last.houseChampion, false);
  assert.equal(last.houseTrophy, false);
  assert.equal(final.houseTitles, 0);
  assert.equal(final.honours[0].house, false);
  assert.ok(String(final.honours[0].championKey).startsWith('rival:'));
  assert.equal(last.championKey, final.honours[0].championKey);
  assert.ok(String(last.championName).length > 0);
  assert.deepEqual(last.seriesAwards, []);
  assert.equal(last.seriesAwardTotal, 0);
  for (const career of Object.values(state.raceCareers ?? {})) {
    assert.equal(career.cursusTitles ?? 0, 0);
  }
  assert.equal(last.placementPurse, 0);
  assert.equal(last.pointsAwarded, 0);
  assert.equal(last.housePlace, 0);
  for (const rival of ['rival:cursus_numidian_storm', 'rival:0']) {
    assert.equal(state.raceCareers?.[rival], undefined);
  }
  assert.ok(state.markusBriefing.includes('the laurel leaves the house.'));
}],
  ['Cursus Championship: points follow survivors of the official finish', () => {
  const campaign = setCard(proclaimBrutus(cursusBase()), ['clear', 'mud', 'night']);
  const state = startNextRound(campaign);
  const res = resolveRace(state);
  assert.equal(res.ok, true, res.message);
  const race = res.state.lastRace!;
  const champ = getCursusChampionship(res.state);
  const survivors = race.entrants.filter((e) => e.alive !== false).length;
  for (const e of race.entrants) {
    const row = champ.standings.find((s) => s.key === e.key)!;
    const place = e.alive === false ? 0 : race.finish.indexOf(e.key) + 1;
    assert.equal(row.finishes[0], place);
    assert.equal(cursusPointsForPlace(place), place === 0 ? 0 : CURSUS_POINTS[place - 1]);
  }
  const sum = champ.standings.reduce((s, r) => s + cursusStandingPoints(r.finishes), 0);
  const expected = CURSUS_POINTS.slice(0, survivors).reduce((s, p) => s + p, 0);
  assert.equal(survivors, 5);
  assert.equal(sum, expected);
  assert.equal(sum, 23);
}],
  ['Cursus Championship: card conditions multiply the right acts in play', () => {
  const base = withTavern(withViceStock(proclaimBrutus(cursusBase())));
  const startWith = (card: Array<'clear' | 'mud' | 'heat' | 'night'>): CampaignState => {
    const c = setCard(base, card);
    const s = startRace(c, BRUTUS, 50);
    assert.equal(s.ok, true, s.message);
    assert.equal(s.state.lastRace!.condition, card[0]);
    return s.state;
  };
  const rivalOf = (s: CampaignState): string => getCursusChampionship(s).activeRivalKeys[0];

  let mud = startWith(['mud', 'heat', 'night']);
  mud = interveneInRace(mud, 'humiliate', rivalOf(mud)).state;
  assert.equal(mud.lastRace!.hilarity, 10);

  let night = startWith(['night', 'clear', 'mud']);
  night = doseRacer(night, rivalOf(night), 'alcohol').state;
  assert.equal(night.lastRace!.hilarity, 8);
  night = interveneInRace(night, 'humiliate', rivalOf(night)).state;
  assert.equal(night.lastRace!.hilarity, 16);

  let heat = startWith(['heat', 'mud', 'night']);
  heat = interveneInRace(heat, 'decapitate', rivalOf(heat)).state;
  assert.equal(heat.lastRace!.hilarity, 18);

  const heat2 = startWith(['heat', 'mud', 'night']);
  const hum = interveneInRace(heat2, 'humiliate', rivalOf(heat2)).state;
  assert.equal(hum.lastRace!.hilarity, 8);
}],
  ['Cursus Championship: withdrawal forfeits and an all-DNF series crowns nobody', () => {
  const campaign = proclaimBrutus(cursusBase());
  const ab = abandonCursusChampionship(campaign);
  assert.equal(ab.ok, true, ab.message);
  assert.equal(ab.message, 'The house withdraws from the Cursus Championship. The bond and all honours are forfeit.');
  assert.equal(ab.state.dinarii, campaign.dinarii);
  const idle = getCursusChampionship(ab.state);
  assert.equal(idle.phase, 'idle');
  assert.equal(idle.series, 1);
  assert.equal(idle.lastResult!.kind, 'abandoned');
  assert.equal(idle.lastResult!.series, 1);
  assert.equal(idle.lastResult!.round, 1);
  assert.equal(idle.houseTitles, 0);
  assert.equal(idle.honours.length, 1);
  assert.deepEqual(idle.honours[0], {
    series: 1,
    cycle: campaign.cycle,
    championKey: null,
    championName: '',
    house: false,
    points: 0,
    momentum: 20,
  });
  const again = abandonCursusChampionship(ab.state);
  assert.equal(again.ok, false);
  assert.equal(again.message, 'No Cursus Championship is underway.');
  const idleBase = cursusBase();
  const idleAb = abandonCursusChampionship(idleBase);
  assert.equal(idleAb.ok, false);
  assert.equal(idleAb.state, idleBase);

  let state = proclaimBrutus(cursusBase());
  for (let round = 1; round <= 3; round += 1) {
    if (round > 1) {
      const successor = listRaceEntrants(state)[0];
      const nom = nominateCursusChampion(state, successor.key);
      assert.equal(nom.ok, true, nom.message);
      state = nom.state;
    }
    let cur = startNextRound(state);
    cur = killEntrant(cur, getCursusChampionship(cur).championKey);
    for (const key of getCursusChampionship(cur).activeRivalKeys) cur = killEntrant(cur, key);
    const res = resolveRace(cur);
    assert.equal(res.ok, true, res.message);
    state = res.state;
  }
  const final = getCursusChampionship(state);
  assert.equal(final.phase, 'idle');
  const last = final.lastResult!;
  assert.equal(last.kind, 'final');
  assert.equal(last.championKey, null);
  assert.equal(last.championName, null);
  assert.equal(last.houseChampion, false);
  assert.equal(last.houseTrophy, false);
  assert.deepEqual(last.seriesAwards, []);
  assert.equal(last.seriesAwardTotal, 0);
  assert.equal(final.houseTitles, 0);
  assert.deepEqual(final.honours[0], {
    series: 1,
    cycle: state.cycle,
    championKey: null,
    championName: '',
    house: false,
    points: 0,
    momentum: last.momentumAfter,
  });
  assert.ok(state.markusBriefing.includes('The Cursus Championship ends without a champion.'));
}],
  ['Cursus Championship: pure calls never mutate their input and resolve is once-only', () => {
  const base = cursusBase();
  const snapshot = JSON.stringify(base);
  const proclaimed = proclaimCursusChampionship(base, BRUTUS);
  assert.equal(JSON.stringify(base), snapshot);
  const pState = proclaimed.state;
  const pSnap = JSON.stringify(pState);

  const otherKey = listRaceEntrants(pState).find((e) => e.key !== BRUTUS)!.key;
  const nom = nominateCursusChampion(pState, otherKey);
  assert.equal(nom.ok, false);
  assert.equal(JSON.stringify(pState), pSnap);

  const n = startRace(pState, BRUTUS, 50);
  assert.equal(n.ok, true, n.message);
  assert.equal(JSON.stringify(pState), pSnap);
  assert.notEqual(n.state, pState);
  const sSnap = JSON.stringify(n.state);
  const a = interveneInRace(n.state, 'humiliate', getCursusChampionship(n.state).activeRivalKeys[0]);
  assert.equal(a.ok, true);
  assert.equal(JSON.stringify(n.state), sSnap);

  const r1 = resolveRace(a.state);
  assert.equal(r1.ok, true, r1.message);
  const r1Snap = JSON.stringify(r1.state);
  const r2 = resolveRace(r1.state);
  assert.equal(r2.ok, false);
  assert.equal(r2.state, r1.state);
  assert.equal(JSON.stringify(r1.state), r1Snap);

  const cloneA = proclaimCursusChampionship(JSON.parse(snapshot) as CampaignState, BRUTUS).state;
  const cloneB = proclaimCursusChampionship(JSON.parse(snapshot) as CampaignState, BRUTUS).state;
  const run = (c: CampaignState) => {
    const s = startRace(c, BRUTUS, 50).state;
    const key = getCursusChampionship(s).activeRivalKeys[0];
    const iv = interveneInRace(s, 'humiliate', key).state;
    const out = resolveRace(iv).state;
    const championState = getCursusChampionship(out);
    // The RaceEvent id carries a wall-clock suffix; compare everything else.
    const deterministicLast =
      championState.lastResult == null
        ? championState.lastResult
        : { ...championState.lastResult, raceId: undefined };
    return {
      champ: { ...championState, lastResult: deterministicLast },
      race: {
        finish: out.lastRace!.finish,
        hilarity: out.lastRace!.hilarity,
        prizePaid: out.lastRace!.prizePaid,
        imperatorScore: out.lastRace!.imperatorScore,
      },
    };
  };
  assert.deepEqual(run(cloneA), run(cloneB));

  const ab = abandonCursusChampionship(pState);
  assert.equal(ab.ok, true, ab.message);
  assert.equal(JSON.stringify(pState), pSnap);
}],
  ['Cursus Championship: save normalization preserves active state and clamps corrupt fields', () => {
  const base = cursusBase();
  let state = proclaimBrutus(setCard(withTavern(withViceStock(base)), ['clear', 'mud', 'night']));
  state = startRace(state, BRUTUS, 50).state;
  state = interveneInRace(state, 'humiliate', getCursusChampionship(state).activeRivalKeys[0]).state;
  state = resolveRace(state).state;
  const roundTrip = normalizeCampaign(JSON.parse(JSON.stringify(state)) as CampaignState);
  assert.deepEqual(roundTrip.cursusChampionship, getCursusChampionship(state));
  assert.equal(roundTrip.cursusChampionship!.phase, 'active');
  assert.equal(roundTrip.cursusChampionship!.round, 2);
  assert.equal(roundTrip.lastRace?.hilarity, state.lastRace?.hilarity);
  assert.deepEqual(
    normalizeCampaign(JSON.parse(JSON.stringify(roundTrip)) as CampaignState).cursusChampionship,
    roundTrip.cursusChampionship
  );

  for (const garbage of ['garbage', 42, { phase: 'flying' }, null, []]) {
    const loaded = normalizeCampaign({ ...base, cursusChampionship: garbage as never });
    assert.equal(getCursusChampionship(loaded).phase, 'idle');
  }

  const raw = state.cursusChampionship!;
  const corrupt = normalizeCampaign({
    ...state,
    cursusChampionship: { ...raw, standings: ['junk', { finishes: [1] }, ...raw.standings], honours: [{ series: 'bad' }] },
  } as unknown as CampaignState);
  assert.deepEqual(corrupt.cursusChampionship!.standings, getCursusChampionship(state).standings);
  assert.deepEqual(corrupt.cursusChampionship!.honours, []);

  const lr = state.lastRace!;
  const badLast = normalizeCampaign({
    ...state,
    lastRace: { ...lr, hilarity: 999, cursus: { series: 0, round: 7 } },
  } as unknown as CampaignState);
  assert.equal(badLast.lastRace!.hilarity, 100);
  assert.equal(badLast.lastRace!.cursus, undefined);
  const badLast2 = normalizeCampaign({
    ...state,
    lastRace: { ...lr, hilarity: 'garbage' },
  } as unknown as CampaignState);
  assert.equal(badLast2.lastRace!.hilarity, 0);
  const goodLast = normalizeCampaign({
    ...state,
    lastRace: { ...lr, hilarity: 40.6, cursus: { series: 1, round: 2 } },
  } as CampaignState);
  assert.equal(goodLast.lastRace!.hilarity, 41);
  assert.deepEqual(goodLast.lastRace!.cursus, { series: 1, round: 2 });

  const careers = normalizeCampaign({
    ...state,
    raceCareers: {
      ...(state.raceCareers ?? {}),
      [BRUTUS]: { ...state.raceCareers![BRUTUS], cursusTitles: -3 },
      'beast:legacy': {
        key: 'beast:legacy',
        name: 'Old',
        kind: 'beast',
        races: 1,
        wins: 0,
        currentStreak: 0,
        bestStreak: 0,
        lastRaceCycle: 0,
      },
    },
  } as CampaignState).raceCareers!;
  assert.equal(careers[BRUTUS].cursusTitles, 0);
  assert.equal(careers['beast:legacy'].cursusTitles, 0);
}],
  ['cursusHazardPreview prices hazards and the full six-hazard spree matches the table', () => {
  const p = cursusHazardPreview({ kind: 'ravens', hazardsOnTrack: 0, priorKinds: [], houseStreak: 0, condition: 'clear' });
  assert.equal(p.cost, 40);
  assert.equal(p.hilarity, 8);
  assert.equal(p.target, 'leader');
  assert.equal(p.killsAt, 99);
  assert.ok(p.warning.includes('never kills'));
  const p1 = cursusHazardPreview({ kind: 'ravens', hazardsOnTrack: 1, priorKinds: ['humiliate'], houseStreak: 0, condition: 'clear' });
  assert.equal(p1.cost, 80);
  assert.equal(
    p1.hilarity,
    cursusHilarityAct({ kind: 'unleash_beast', hazardKind: 'ravens', priorKinds: ['humiliate'], priorSameHazard: 0, houseStreak: 0, condition: 'clear' })
  );
  assert.ok(p1.warning.includes('Pecks the leader'));
  const spouse = cursusHazardPreview({ kind: 'angry_spouse', hazardsOnTrack: 2, priorKinds: [], houseStreak: 0, condition: 'clear' });
  assert.equal(spouse.cost, 100);
  assert.equal(spouse.hilarity, 10);
  assert.equal(spouse.killsAt, 99);
  assert.ok(spouse.warning.includes('falls back to your champion'));
  const unknown = cursusHazardPreview({ kind: 'bogus' as never, hazardsOnTrack: 0, priorKinds: [], houseStreak: 0, condition: 'clear' });
  assert.deepEqual(unknown, { cost: 0, hilarity: 0, target: 'slowest', killsAt: 99, warning: 'Unknown hazard.' });

  const order: Array<'hellhound' | 'mauling_beast' | 'breeding_beast' | 'angry_spouse' | 'ravens' | 'cannibals'> = [
    'hellhound', 'mauling_beast', 'breeding_beast', 'angry_spouse', 'ravens', 'cannibals',
  ];
  for (const [condition, expectedTotal] of [['clear', 69], ['heat', 87]] as const) {
    const card: Array<'clear' | 'mud' | 'heat' | 'night'> =
      condition === 'clear' ? ['clear', 'mud', 'night'] : ['heat', 'mud', 'night'];
    let state = setCard(proclaimBrutus(cursusBase()), card);
    state = startRace(state, BRUTUS, 50).state;
    const before = state.dinarii;
    for (const kind of order) {
      const res = unleashHazard(state, kind);
      assert.equal(res.ok, true, res.message);
      state = res.state;
    }
    assert.equal(before - state.dinarii, 1230);
    assert.equal(state.lastRace!.hilarity, expectedTotal);
  }
}],
  ['overdose risk ladders, farce hilarity bonuses and refused doses in the engine', () => {
  assert.equal(cursusOverdoseRisk('alcohol', 1, 0), 6);
  assert.equal(cursusOverdoseRisk('nectar', 1, 0), 12);
  assert.equal(cursusOverdoseRisk('soma', 1, 0), 18);
  assert.equal(cursusOverdoseRisk('dust', 1, 0), 30);
  assert.equal(cursusOverdoseRisk('alcohol', 2, 0), 21);
  assert.equal(cursusOverdoseRisk('nectar', 2, 0), 27);
  assert.equal(cursusOverdoseRisk('soma', 2, 0), 33);
  assert.equal(cursusOverdoseRisk('dust', 2, 0), 45);
  for (const s of ['alcohol', 'nectar', 'soma', 'dust'] as const) {
    assert.equal(cursusOverdoseRisk(s, 2, 40) - cursusOverdoseRisk(s, 2, 0), 4);
    assert.equal(cursusOverdoseRisk(s, NaN, 0), cursusOverdoseRisk(s, 1, 0));
    assert.equal(cursusOverdoseRisk(s, 0, 0), cursusOverdoseRisk(s, 1, 0));
    assert.equal(cursusOverdoseRisk(s, 1, NaN), cursusOverdoseRisk(s, 1, 0));
  }
  assert.equal(cursusOverdoseRisk('dust', 6, 0), 105);

  let foundNormal = false;
  let foundStagger = false;
  let foundCollapse = false;
  for (let cycle = 0; cycle < 200 && !(foundNormal && foundStagger && foundCollapse); cycle += 1) {
    const c = { ...withViceStock(cursusBase()), cycle };
    const started = startRace(c, BRUTUS, 50);
    assert.equal(started.ok, true, started.message);
    const race = started.state.lastRace!;
    const targetKey = race.entrants.find((e) => e.key !== BRUTUS)!.key;
    const condition = race.condition ?? 'clear';
    const schemeGain = cursusHilarityAct({ kind: 'dose_soma', priorKinds: [], houseStreak: 0, condition });
    const dosed = doseRacer(started.state, targetKey, 'soma');
    assert.equal(dosed.ok, true, dosed.message);
    const after = dosed.state.lastRace!;
    const iv = after.interventions[after.interventions.length - 1];
    const overdosed = iv.effectHint.includes('overdose');
    const collapsed = after.entrants.find((e) => e.key === targetKey)!.alive === false;
    if (!overdosed) {
      foundNormal = true;
      assert.equal(after.hilarity, Math.min(100, schemeGain));
    } else if (collapsed) {
      foundCollapse = true;
      assert.equal(after.hilarity, Math.min(100, schemeGain + 12));
      assert.ok(iv.label.startsWith('Overdose '));
    } else {
      foundStagger = true;
      assert.equal(after.hilarity, Math.min(100, schemeGain + 6));
    }

    // Collapse on a first dose when the racer's stamina is already <= 20.
    const weakState = {
      ...started.state,
      lastRace: {
        ...started.state.lastRace!,
        entrants: started.state.lastRace!.entrants.map((e) => (e.key === targetKey ? { ...e, stamina: 10 } : e)),
      },
    };
    const weakDose = doseRacer(weakState, targetKey, 'soma');
    assert.equal(weakDose.ok, true, weakDose.message);
    const weakAfter = weakDose.state.lastRace!;
    const weakTarget = weakAfter.entrants.find((e) => e.key === targetKey)!;
    if (weakTarget.alive === false) {
      foundCollapse = true;
      const weakIv = weakAfter.interventions[weakAfter.interventions.length - 1];
      assert.ok(weakIv.label.startsWith('Overdose '));
      assert.equal(weakAfter.hilarity, Math.min(100, schemeGain + 12));
    }
  }
  assert.ok(foundNormal, 'a non-overdose dose exists in the deterministic sweep');
  assert.ok(foundStagger, 'a staggering overdose exists in the deterministic sweep');
  assert.ok(foundCollapse, 'a collapsing overdose exists in the deterministic sweep');

  // Refused doses never touch hilarity or interventions.
  const baseC = withViceStock(cursusBase());
  const started = startRace(baseC, BRUTUS, 50).state;
  const target = started.lastRace!.entrants.find((e) => e.key !== BRUTUS)!.key;
  const stockless: CampaignState = {
    ...started,
    viceState: {
      ...started.viceState!,
      substances: {
        ...started.viceState!.substances,
        soma: { ...started.viceState!.substances.soma, stock: 0 },
      },
    },
  };
  const refused = doseRacer(stockless, target, 'soma');
  assert.equal(refused.ok, false);
  assert.equal(refused.state.lastRace!.hilarity, 0);
  assert.equal(refused.state.lastRace!.interventions.length, 0);
  const dead = { ...started, lastRace: { ...started.lastRace!, entrants: started.lastRace!.entrants.map((e) => (e.key === target ? { ...e, alive: false } : e)) } };
  const refusedDead = doseRacer(dead, target, 'soma');
  assert.equal(refusedDead.ok, false);
  assert.equal(refusedDead.state.lastRace!.hilarity, 0);
}],
  ['tavernForecast mirrors stepTavern and Championship drink bumps regulars', () => {
  const base = cursusBase();
  const withTav = (crowd: number, wicked: number, regulars = 35): CampaignState => ({
    ...base,
    cycle: 2,
    imperatorWickedness: wicked,
    arenaRecord: { ...(base.arenaRecord ?? ({} as never)), crowdFervor: crowd } as never,
    tavernState: { ...initialTavernState(), stock: 120, regulars, pricePerDrink: 8, revenue: 0, lastStepCycle: 0 },
  });
  const rows = [
    [20, 0, 19, 152, 1],
    [60, 0, 24, 192, 1],
    [60, 50, 28, 224, 1.15],
    [60, -50, 22, 176, 0.9],
  ] as const;
  for (const [crowd, wicked, sold, revenue, mood] of rows) {
    const c = withTav(crowd, wicked);
    const f = tavernForecast(c);
    assert.equal(f.sold, sold);
    assert.equal(f.revenue, revenue);
    assert.equal(f.pricePerDrink, 8);
    assert.equal(f.crowdFervor, crowd);
    assert.equal(f.moodDrink, mood);
    const stepped = stepTavern({ ...c });
    assert.equal(stepped.dinarii - c.dinarii, revenue);
    assert.equal(c.tavernState!.stock - stepped.tavernState!.stock, sold);
  }
  const noTavern = { ...base } as CampaignState;
  delete (noTavern as { tavernState?: unknown }).tavernState;
  const lf = tavernForecast(noTavern);
  assert.equal(lf.pricePerDrink, 8);
  assert.ok(lf.sold >= 0 && Number.isFinite(lf.revenue));

  const champBase = withTavern(withViceStock(proclaimBrutus(cursusBase())));
  const startedCh = startRace(champBase, BRUTUS, 50);
  assert.equal(startedCh.ok, true, startedCh.message);
  const beforeD = startedCh.state.dinarii;
  const dosedCh = doseRacer(startedCh.state, BRUTUS, 'alcohol');
  assert.equal(dosedCh.ok, true, dosedCh.message);
  assert.equal(dosedCh.state.dinarii, beforeD - 25);
  assert.equal(dosedCh.state.tavernState!.stock, 19);
  assert.equal(dosedCh.state.tavernState!.regulars, 51);
  const fullCh = doseRacer(
    { ...startedCh.state, tavernState: { ...startedCh.state.tavernState!, regulars: 200 } },
    BRUTUS,
    'alcohol'
  );
  assert.equal(fullCh.ok, true);
  assert.equal(fullCh.state.tavernState!.regulars, 200);

  const openRace = startRace(withTavern(withViceStock(cursusBase())), BRUTUS, 50);
  assert.equal(openRace.ok, true, openRace.message);
  const dosedOpen = doseRacer(openRace.state, BRUTUS, 'alcohol');
  assert.equal(dosedOpen.ok, true, dosedOpen.message);
  assert.equal(dosedOpen.state.tavernState!.regulars, 50);
}],
  ['Championship vice heat ticks on non-alcohol doses and sabotage only', () => {
  const withHeat = (state: CampaignState, heat: number): CampaignState => {
    const base = state.viceState ?? initialViceState(state);
    return {
      ...state,
      viceState: {
        ...base,
        heat,
        comfortDistrict: true,
        dealers: Math.max(2, base.dealers),
        substances: {
          ...base.substances,
          soma: { ...base.substances.soma, stock: 9 },
          nectar: { ...base.substances.nectar, stock: 9 },
          dust: { ...base.substances.dust, stock: 9 },
        },
      },
    };
  };
  const campaign = withHeat(withTavern(proclaimBrutus(cursusBase())), 10);
  const started = startRace(campaign, BRUTUS, 50);
  assert.equal(started.ok, true, started.message);
  const rival = getCursusChampionship(started.state).activeRivalKeys[0];
  const soma = doseRacer(started.state, rival, 'soma');
  assert.equal(soma.ok, true, soma.message);
  assert.equal(soma.state.viceState!.heat, 11);
  const alcohol = doseRacer(soma.state, BRUTUS, 'alcohol');
  assert.equal(alcohol.ok, true, alcohol.message);
  assert.equal(alcohol.state.viceState!.heat, 11);
  const sab = sabotageRacer(alcohol.state, rival, 'chemical');
  assert.equal(sab.ok, true, sab.message);
  assert.equal(sab.state.viceState!.heat, 12);
  const closedState: CampaignState = {
    ...sab.state,
    viceState: { ...sab.state.viceState!, comfortDistrict: false, dealers: 0 },
  };
  const closed = sabotageRacer(closedState, rival, 'comfort');
  assert.equal(closed.ok, false);
  assert.equal(closed.message, 'The comfort district is closed under this Imperator.');
  assert.equal(closed.state.viceState!.heat, 12);
  const poor = sabotageRacer({ ...sab.state, dinarii: 0 }, rival, 'chemical');
  assert.equal(poor.ok, false);
  assert.equal(poor.state.viceState!.heat, 12);

  const open = startRace(withHeat(withTavern(withViceStock(cursusBase())), 10), BRUTUS, 50);
  assert.equal(open.ok, true, open.message);
  const openRival = open.state.lastRace!.entrants.find((e) => e.key !== BRUTUS)!.key;
  const openDose = doseRacer(open.state, openRival, 'soma');
  assert.equal(openDose.ok, true, openDose.message);
  assert.equal(openDose.state.viceState!.heat, 10);
  const openSab = sabotageRacer(openDose.state, openRival, 'chemical');
  assert.equal(openSab.ok, true, openSab.message);
  assert.equal(openSab.state.viceState!.heat, 10);

  const noVice = { ...withTavern(proclaimBrutus(cursusBase())) } as CampaignState;
  delete (noVice as { viceState?: ViceState }).viceState;
  const noViceStarted = startRace(noVice, BRUTUS, 50);
  assert.equal(noViceStarted.ok, true, noViceStarted.message);
  const noViceAlcohol = doseRacer(noViceStarted.state, BRUTUS, 'alcohol');
  assert.equal(noViceAlcohol.ok, true, noViceAlcohol.message);
  assert.equal(noViceAlcohol.state.viceState, undefined);
  const noViceSoma = doseRacer(noViceStarted.state, BRUTUS, 'soma');
  assert.equal(noViceSoma.ok, false);
}],
  ['Championship settlement applies boo Momentum penalties by the Imperator mood', () => {
  for (const [wickedness, expectedPenalty] of [[0, 2], [60, 4], [-60, 0]] as const) {
    const campaign = {
      ...setCard(proclaimBrutus(cursusBase()), ['clear', 'mud', 'night']),
      imperatorWickedness: wickedness,
    };
    let state = startNextRound(campaign);
    const rival = getCursusChampionship(state).activeRivalKeys[0];
    state = interveneInRace(state, 'humiliate', rival).state;
    state = interveneInRace(state, 'humiliate', rival).state;
    const live = state.lastRace!.hilarity!;
    state = interveneInRace(state, 'aid', BRUTUS).state;
    assert.equal(state.lastRace!.hilarity, Math.max(0, live - 3));
    const boo = cursusSoftnessBoos(state.lastRace!.interventions, state.lastRace!.imperatorMood);
    assert.equal(boo.count, 1);
    assert.equal(boo.penalty, expectedPenalty);
    const res = resolveRace(state);
    assert.equal(res.ok, true, res.message);
    const race = res.state.lastRace!;
    const comedy = race.entrants.reduce((s, e) => s + e.comedy, 0);
    const humiliation = race.entrants.reduce((s, e) => s + e.humiliation, 0);
    const finalHilarity = cursusHilarityFinal(live - 3, comedy, humiliation);
    const last = getCursusChampionship(res.state).lastResult!;
    const swing = cursusPlacementSwing(last.housePlace!);
    const expected = Math.max(
      0,
      Math.min(100, 20 + Math.round(finalHilarity / 10) + swing - expectedPenalty)
    );
    assert.equal(last.momentumAfter, expected);
    assert.equal(last.hilarity, finalHilarity);
    assert.equal(last.dividend, Math.round(finalHilarity * 0.3));
    if (expectedPenalty > 0) {
      assert.ok(res.state.markusBriefing.includes('The mob booed your tenderness 1× (Momentum −' + expectedPenalty + ').'));
    } else {
      assert.ok(res.state.markusBriefing.includes('The mob booed 1×, but the Imperator’s glare waived the price.'));
    }
  }
}],
  ["Stewards' Inquiry: a hand on the track voids side tickets and returns the opening wager", () => {
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'beast')!;
  const started = startRace(campaign, player.key, 200);
  assert.equal(started.ok, true, started.message);
  const bet = placeRaceBet(started.state, player.key, 500, 'win');
  assert.equal(bet.ok, true, bet.message);
  const before = bet.state.dinarii;
  // Even a benign intervention puts the sovereign's hand on the track.
  const touched = interveneInRace(bet.state, 'aid', player.key);
  assert.equal(touched.ok, true, touched.message);
  const res = resolveRace(touched.state);
  assert.equal(res.ok, true, res.message);
  const race = res.state.lastRace!;
  assert.equal(race.bets![0].won, false, 'the voided ticket is not a winner');
  assert.equal(race.bets![0].payout, 500, 'the stake is returned and nothing more');
  assert.equal(res.state.dinarii, before + 500 + race.wager + race.prizePaid, 'no winnings, wager returned, no double premium');
  assert.ok(res.state.markusBriefing.includes('stewards void'), 'the briefing says the book is void');
}],
  ["Stewards' Inquiry: a bigger opening wager no longer buys a bigger manipulated prize", () => {
  const run = (wager: number) => {
    const campaign = withHousehold(createInitialCampaign(PROFILE));
    const player = listRaceEntrants(campaign).find((e) => e.kind === 'beast')!;
    const started = startRace(campaign, player.key, wager);
    let state = started.state;
    const rivals = state.lastRace!.entrants.filter((e) => e.key !== player.key);
    for (const rival of rivals) state = interveneInRace(state, 'decapitate', rival.key).state;
    const res = resolveRace(state);
    assert.equal(res.ok, true, res.message);
    return res.state.lastRace!;
  };
  const small = run(10);
  const big = run(1000);
  assert.equal(big.finish[0], big.playerKey, 'the butchered race is won by the house champion');
  assert.equal(small.prizePaid, big.prizePaid, 'a voided wager adds nothing to the prize');
  assert.ok(small.prizePaid > 0, 'the ordinary purse still pays');
}],
  ['legacy unleash_beast puts a real hellhound hazard on the track, once', () => {
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'beast')!;
  const started = startRace(campaign, player.key, 50);
  const beforeHilarity = started.state.lastRace!.hilarity ?? 0;
  const first = interveneInRace(started.state, 'unleash_beast', player.key);
  assert.equal(first.ok, true, first.message);
  const race = first.state.lastRace!;
  assert.ok((race.hazards ?? []).some((h) => h.kind === 'hellhound'), 'a real hellhound hazard is on the track');
  assert.ok((race.hilarity ?? 0) > beforeHilarity, 'the Hilarity comes with the hazard');
  const second = interveneInRace(first.state, 'unleash_beast', player.key);
  assert.equal(second.ok, true, second.message);
  assert.equal((second.state.lastRace!.hazards ?? []).filter((h) => h.kind === 'hellhound').length, 1, 'never duplicated');
}],
  ['RF-3: a hellhound-killed house slave leaves the roster, clears activeSlaveId and queues one body', () => {
  const campaign = raceCampaign();
  const slaveName = campaign.slaves.find((s) => s.id === SLOW_SLAVE_ID)!.name;
  const started = startRace(campaign, SLOW_KEY, 10, true);
  assert.equal(started.ok, true, started.message);
  const resolved = resolveRace(started.state);
  assert.equal(resolved.ok, true, resolved.message);
  const next = resolved.state;
  const entrant = next.lastRace!.entrants.find((e) => e.key === SLOW_KEY);
  assert.equal(entrant?.alive, false, 'fixture: the slow slave is killed by the hellhound');
  assert.equal(next.slaves.some((s) => s.id === SLOW_SLAVE_ID), false, 'the dead slave leaves the roster');
  assert.equal(next.activeSlaveId, null, 'the active slave slot is cleared');
  assert.equal(listRaceEntrants(next).some((e) => e.key === SLOW_KEY), false, 'the dead slave is no longer entered');
  const bodies = (next.remains ?? []).filter((r) => r.name === slaveName);
  assert.equal(bodies.length, 1, 'exactly one Libitinarius record for the dead slave');
  assert.equal(bodies[0].kind, 'slave');
  assert.equal(bodies[0].cause, HAZARD_CAUSE);
  assert.ok(
    (next.lastRace!.eulogies ?? []).some((line) => line.startsWith(slaveName + ',')),
    'the eulogy is still written'
  );
  assert.equal(next.raceCareers?.[SLOW_KEY]?.races, 1, 'the fatal race stays on the career');
  assert.equal(next.raceCareers?.[SLOW_KEY]?.wins, 0);
  const again = startRace(next, SLOW_KEY, 10, true);
  assert.equal(again.ok, false, 'the dead slave cannot be entered again');
  assert.equal(again.state, next);
}],
  ['RF-3: a hellhound-killed active pet leaves the roster and clears activePetId with one body', () => {
  const campaign = raceCampaign();
  const petName = campaign.pets.find((p) => p.id === PET_ID)!.name;
  const started = startRace(campaign, SLOW_KEY, 10, true);
  assert.equal(started.ok, true, started.message);
  const resolved = resolveRace(started.state);
  assert.equal(resolved.ok, true, resolved.message);
  const next = resolved.state;
  const petEntrant = next.lastRace!.entrants.find((e) => e.key === BRUTUS);
  assert.equal(petEntrant?.alive, false, 'fixture: the active pet is killed by the hellhound');
  assert.equal(next.pets.some((p) => p.id === PET_ID), false, 'the dead pet leaves pets');
  assert.equal(next.activePetId, null, 'the active pet slot is cleared');
  assert.equal(listRaceEntrants(next).some((e) => e.key === BRUTUS), false, 'the dead pet is no longer entered');
  const bodies = (next.remains ?? []).filter((r) => r.name === petName);
  assert.equal(bodies.length, 1, 'exactly one Libitinarius record for the dead pet');
  assert.equal(bodies[0].kind, 'other');
  assert.equal(bodies[0].cause, HAZARD_CAUSE);
  assert.equal(bodies[0].location, 'the circus track');
}],
  ['RF-3 controls: a hazard-killed rival adds no body and every hazard-dead house racer is gone', () => {
  const campaign = raceCampaign();
  const started = startRace(campaign, SLOW_KEY, 10, true);
  assert.equal(started.ok, true, started.message);
  const resolved = resolveRace(started.state);
  assert.equal(resolved.ok, true, resolved.message);
  const next = resolved.state;
  const deadRivals = next.lastRace!.entrants.filter((e) => e.key.startsWith('rival:') && e.alive === false);
  assert.ok(deadRivals.length >= 1, 'fixture: at least one rival is killed by the hellhound');
  const rivalNames = new Set(deadRivals.map((e) => e.name));
  assert.equal(
    (next.remains ?? []).some((r) => rivalNames.has(r.name)),
    false,
    'rival entries leave no Libitinarius record in our ledgers'
  );
  const deadHouse = next.lastRace!.entrants.filter((e) => !e.key.startsWith('rival:') && e.alive === false);
  assert.ok(deadHouse.length > 0, 'fixture: house racers died too');
  for (const dead of deadHouse) {
    assert.equal(
      listRaceEntrants(next).some((e) => e.key === dead.key),
      false,
      `${dead.key} was removed from the roster`
    );
  }
  assert.equal(next.dynasty.spouseAgentId, campaign.dynasty.spouseAgentId, 'the consort slot is untouched');
  assert.equal(next.dynasty.spouseName, campaign.dynasty.spouseName);
  assert.deepEqual(next.dynasty.heirs, campaign.dynasty.heirs, 'no heir is removed by a track hazard');
}],
  ['RF-3 decapitation regression: decapitation keeps its cause and an already-eulogised death adds no second body', () => {
  const campaign = raceCampaign();
  const petName = campaign.pets.find((p) => p.id === PET_ID)!.name;
  const slaveName = campaign.slaves.find((s) => s.id === SLOW_SLAVE_ID)!.name;
  const started = startRace(campaign, SLOW_KEY, 10, false);
  assert.equal(started.ok, true, started.message);
  // Decapitate the hound, then loose a hellhound and let it finish the slow slave.
  const decapitated = interveneInRace(started.state, 'decapitate', BRUTUS);
  assert.equal(decapitated.ok, true, decapitated.message);
  assert.equal(decapitated.state.pets.some((p) => p.id === PET_ID), false, 'decapitation removes the pet once');
  assert.equal(decapitated.state.activePetId, null);
  const bodiesAfterDecap = (decapitated.state.remains ?? []).filter((r) => r.name === petName);
  assert.equal(bodiesAfterDecap.length, 1);
  assert.equal(bodiesAfterDecap[0].cause, 'decapitated at the Ludi Cursus');
  const loosed = interveneInRace(decapitated.state, 'unleash_beast', SLOW_KEY);
  assert.equal(loosed.ok, true, loosed.message);
  const resolved = resolveRace(loosed.state);
  assert.equal(resolved.ok, true, resolved.message);
  const next = resolved.state;
  assert.equal(next.lastRace!.entrants.find((e) => e.key === BRUTUS)?.alive, false);
  assert.equal(next.lastRace!.entrants.find((e) => e.key === SLOW_KEY)?.alive, false, 'fixture: the hellhound kills the slow slave');
  const petBodies = (next.remains ?? []).filter((r) => r.name === petName);
  assert.equal(petBodies.length, 1, 'no second body for the decapitated pet');
  assert.equal(petBodies[0].cause, 'decapitated at the Ludi Cursus', 'the decapitation cause is unchanged');
  const slaveBodies = (next.remains ?? []).filter((r) => r.name === slaveName);
  assert.equal(slaveBodies.length, 1, 'the hazard-killed slave gets one body');
  assert.equal(slaveBodies[0].cause, HAZARD_CAUSE);
  assert.equal(next.slaves.some((s) => s.id === SLOW_SLAVE_ID), false);
  assert.equal(next.activeSlaveId, null);
}],
  ['RF-3 Cursus: a hazard-killed champion leaves the roster and must be succeeded before the next round', () => {
  const base = raceCampaign();
  const slowName = base.slaves.find((s) => s.id === SLOW_SLAVE_ID)!.name;
  const proclaimed = proclaimCursusChampionship(base, SLOW_KEY);
  assert.equal(proclaimed.ok, true, proclaimed.message);
  // Round 1 fields only the champion against four Cursus rivals; loose a hellhound.
  const started = startRace(proclaimed.state, SLOW_KEY, 50, true);
  assert.equal(started.ok, true, started.message);
  assert.equal(started.state.lastRace!.entrants.length, 5);
  assert.equal(started.state.lastRace!.entrants[0].key, SLOW_KEY);
  const resolved = resolveRace(started.state);
  assert.equal(resolved.ok, true, resolved.message);
  const next = resolved.state;
  const entrant = next.lastRace!.entrants.find((e) => e.key === SLOW_KEY);
  assert.equal(entrant?.alive, false, 'fixture: the hellhound kills the slow champion');
  assert.equal(next.slaves.some((s) => s.id === SLOW_SLAVE_ID), false, 'the dead champion leaves the roster');
  assert.equal(next.activeSlaveId, null, 'the active slave slot is cleared');
  assert.equal(listRaceEntrants(next).some((e) => e.key === SLOW_KEY), false, 'the dead champion is no longer a racer');
  const bodies = (next.remains ?? []).filter((r) => r.name === slowName);
  assert.equal(bodies.length, 1, 'exactly one Libitinarius record for the dead champion');
  assert.equal(bodies[0].cause, HAZARD_CAUSE);
  const champ = getCursusChampionship(next);
  assert.equal(champ.phase, 'active');
  assert.equal(champ.round, 2);
  assert.equal(champ.championKey, SLOW_KEY, 'the dead champion keeps the colours until a successor is named');
  const refused = startRace(next, SLOW_KEY, 50);
  assert.equal(refused.ok, false, 'the dead champion cannot start Round 2');
  assert.equal(refused.state, next);
  assert.ok(refused.message.includes('can no longer run. Nominate a successor before Round 2.'));
  const successor = listRaceEntrants(next).find((e) => e.key !== SLOW_KEY)!;
  const nom = nominateCursusChampion(next, successor.key);
  assert.equal(nom.ok, true, nom.message);
  assert.equal(getCursusChampionship(nom.state).championKey, successor.key);
  assert.equal(champ.championKey, SLOW_KEY, 'the settled championship object is not mutated in place');
}],
];




















// ---------------------------------------------------------------------------
// Wave 40 — Cursus Championship Series engine + 43a cruelty/vice settlement
// ---------------------------------------------------------------------------

const BRUTUS = 'beast:beast_molossian_hound';

function cursusBase(): CampaignState {
  return withHousehold(createInitialCampaign(PROFILE));
}

function proclaimBrutus(campaign: CampaignState): CampaignState {
  const res = proclaimCursusChampionship(campaign, BRUTUS);
  assert.equal(res.ok, true, res.message);
  return res.state;
}

function setCard(
  state: CampaignState,
  conditions: Array<'clear' | 'mud' | 'heat' | 'night'>
): CampaignState {
  const champ = getCursusChampionship(state);
  return { ...state, cursusChampionship: { ...champ, conditions } };
}

function withViceStock(state: CampaignState): CampaignState {
  const base = state.viceState ?? initialViceState(state);
  return {
    ...state,
    viceState: {
      ...base,
      substances: {
        ...base.substances,
        soma: { ...base.substances.soma, stock: 9 },
        nectar: { ...base.substances.nectar, stock: 9 },
        dust: { ...base.substances.dust, stock: 9 },
      },
    },
  };
}

function withTavern(state: CampaignState, regulars = 50): CampaignState {
  return { ...state, tavernState: { ...initialTavernState(), stock: 20, regulars } };
}

function startNextRound(state: CampaignState): CampaignState {
  const champ = getCursusChampionship(state);
  const started = startRace(state, champ.championKey, 50);
  assert.equal(started.ok, true, started.message);
  return started.state;
}

function killEntrant(state: CampaignState, key: string): CampaignState {
  const res = interveneInRace(state, 'decapitate', key);
  assert.equal(res.ok, true, res.message);
  return res.state;
}

function winRoundWithHouse(state: CampaignState): CampaignState {
  let cur = startNextRound(state);
  for (const key of getCursusChampionship(cur).activeRivalKeys) cur = killEntrant(cur, key);
  const res = resolveRace(cur);
  assert.equal(res.ok, true, res.message);
  return res.state;
}
























// ---------------------------------------------------------------------------
// Iteration 4 (RF-3) — Ludi Cursus hazard deaths remove the dead from the roster
// ---------------------------------------------------------------------------

const SLOW_SLAVE_ID = 'slave_slow';
const SLOW_KEY = `slave:${SLOW_SLAVE_ID}`;
const PET_ID = 'beast_molossian_hound';
const HAZARD_CAUSE = 'killed by a hazard at the Ludi Cursus';

/**
 * A plain household with one deliberately slow slave as the active retinue
 * fighter. `startRace(..., true)` looses the starving hellhound (3 bites on the
 * slowest), which then kills the slow slave, the active hound and a rival in
 * that deterministic order (cycle 3).
 */
function raceCampaign(): CampaignState {
  const base = createInitialCampaign(PROFILE);
  const slow = {
    id: SLOW_SLAVE_ID,
    name: 'Tardus',
    gender: 'male',
    origin: 'Market',
    capturedCycle: 1,
    stats: { might: 1, agility: 1, intellect: 1, charisma: 1, cunning: 1, resilience: 1 },
    working: false,
    health: 60,
    workRate: 20,
    rations: 'full',
  } as unknown as CampaignState['slaves'][number];
  return {
    ...base,
    cycle: 3,
    dinarii: 5000,
    slaves: [...(base.slaves ?? []).filter((s) => s.id !== SLOW_SLAVE_ID), slow],
    activeSlaveId: SLOW_SLAVE_ID,
  };
}






test('raceEngine.test.ts — 49 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'raceEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

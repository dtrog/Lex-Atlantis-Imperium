import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { initialSpouseState } from './spouseDynamics';
import {
  doseRacer,
  interveneInRace,
  listRaceEntrants,
  placeRaceBet,
  resolveRace,
  sabotageRacer,
  startRace,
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
  const campaign = withHousehold(createInitialCampaign(PROFILE));
  const player = listRaceEntrants(campaign).find((e) => e.kind === 'child')!;
  const started = startRace(campaign, player.key, 50);
  const butchered = interveneInRace(started.state, 'familicide', player.key);
  assert.equal(butchered.ok, true);
  assert.equal(butchered.state.dynasty.heirs.length, 0);
  assert.ok(butchered.state.deeds.some((d) => d.kind === 'familicide'));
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



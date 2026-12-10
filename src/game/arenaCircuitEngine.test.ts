import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  ARENA_CIRCUIT_RANKS,
  circuitPurseBonusForTier,
  evaluateArenaDemand,
  generateArenaDemand,
  getArenaCircuitRank,
  nextCircuitRank,
  normalizeArenaRecord,
  stepArenaDemand,
} from './arenaCircuitEngine';
import type { ArenaRecord, ArenaTournament, CampaignState, ImperatorArenaDemand } from './types';

const PROFILE = {
  name: 'Lucia Vex',
  gender: 'female' as const,
  roleId: 'tactician' as const,
  companionId: 'sentinel' as const,
  sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

function withRecord(wins: number): ArenaRecord {
  return { tournamentsHeld: wins, tournamentsWon: wins, spectacleHigh: 50, crowdFervor: 40 };
}

function makeTournament(): ArenaTournament {
  const fighter = {
    key: 'beast:test',
    id: 'test',
    name: 'Test Beast',
    kind: 'beast' as const,
    power: 60,
    level: 1,
    spectacleTags: ['monstrous', 'inbred'],
    spectacleBonus: 0,
  };
  return {
    id: 'tournament_test',
    category: 'beast_venatio',
    title: 'Test Venatio',
    cycle: 3,
    entryFee: 50,
    purse: 200,
    wager: 100,
    bracketSize: 4,
    fighters: [fighter],
    playerKey: fighter.key,
    playerFighter: fighter,
    rounds: [],
    status: 'resolved',
    winnerName: 'Test Beast',
    spectacle: 55,
    prizePaid: 0,
    imperatorPresent: true,
    lethal: false,
  };
}

test('the circuit advances by wins and pays a rising purse bonus', () => {
  assert.equal(getArenaCircuitRank(withRecord(0)).id, 'infima');
  assert.equal(getArenaCircuitRank(withRecord(3)).id, 'media');
  assert.equal(getArenaCircuitRank(withRecord(8)).id, 'summa');
  assert.equal(getArenaCircuitRank(withRecord(15)).id, 'imperialis');
  assert.equal(circuitPurseBonusForTier(0, 200), 0);
  assert.equal(circuitPurseBonusForTier(1, 200), 20);
  assert.equal(circuitPurseBonusForTier(3, 200), 70);
  assert.ok(ARENA_CIRCUIT_RANKS.length >= 4);
  assert.equal(nextCircuitRank(withRecord(0))?.winsNeeded, 3);
  assert.equal(nextCircuitRank(withRecord(15)), null);
});

test('normalizeArenaRecord fills new counters for old saves', () => {
  const record = normalizeArenaRecord({ tournamentsHeld: 2, tournamentsWon: 1, spectacleHigh: 40, crowdFervor: 10 });
  assert.equal(record.demandsFulfilled, 0);
  assert.equal(record.demandsFailed, 0);
  assert.equal(record.humiliations, 0);
});

test('a sadistic Imperator issues monstrous or humiliating demands', () => {
  const base = createInitialCampaign(PROFILE);
  const sadistic: CampaignState = {
    ...base,
    cycle: 6,
    imperatorWickedness: 95,
    arenaRecord: withRecord(4),
  };
  const demand = generateArenaDemand(sadistic);
  assert.ok(demand, 'a sadistic throne should issue a demand');
  assert.ok(['monstrous', 'humiliation', 'blood'].includes(demand!.tone));
  assert.ok(demand!.rewardDinarii > 0);
  assert.ok(demand!.minSpectacle > 0);

  const stepped = stepArenaDemand({ ...sadistic, imperatorArenaDemand: null });
  assert.ok(stepped.imperatorArenaDemand, 'stepArenaDemand should install a fresh demand');
});

test('an unanswered demand expires and raises suspicion', () => {
  const base = createInitialCampaign(PROFILE);
  const demand: ImperatorArenaDemand = {
    id: 'demand_old',
    cycle: 1,
    title: 'Old Demand',
    description: 'A demand that was ignored.',
    category: 'any',
    requiredTags: [],
    minSpectacle: 20,
    rewardDinarii: 100,
    rewardFervor: 5,
    suspicionOnFail: 9,
    tone: 'glory',
  };
  const stale: CampaignState = {
    ...base,
    cycle: 4,
    imperatorArenaDemand: demand,
    imperialSuspicion: 10,
    arenaRecord: withRecord(1),
  };
  const next = stepArenaDemand(stale);
  assert.equal(next.imperatorArenaDemand, null);
  assert.equal(next.imperialSuspicion, 19);
  assert.equal(next.arenaRecord?.demandsFailed, 1);
});

test('demand evaluation checks bracket, tags and spectacle', () => {
  const base = createInitialCampaign(PROFILE);
  const demand: ImperatorArenaDemand = {
    id: 'demand_test',
    cycle: 3,
    title: 'The Monstrum Edict',
    description: 'Bring a horror.',
    category: 'beast_venatio',
    requiredTags: ['monstrous'],
    minSpectacle: 40,
    rewardDinarii: 250,
    rewardFervor: 10,
    suspicionOnFail: 8,
    tone: 'monstrous',
  };
  const campaign: CampaignState = { ...base, imperatorArenaDemand: demand };
  const tournament = makeTournament();

  const matched = evaluateArenaDemand(campaign, tournament.category, 55, ['monstrous', 'inbred']);
  assert.ok(matched);
  assert.equal(matched!.matched, true);
  assert.equal(matched!.rewardDinarii, 250);

  const tooLittleSpectacle = evaluateArenaDemand(campaign, tournament.category, 20, ['monstrous']);
  assert.equal(tooLittleSpectacle!.matched, false);
  assert.ok(tooLittleSpectacle!.suspicionDelta > 0);

  const missingTag = evaluateArenaDemand(campaign, tournament.category, 55, ['champion']);
  assert.equal(missingTag!.matched, false);
});

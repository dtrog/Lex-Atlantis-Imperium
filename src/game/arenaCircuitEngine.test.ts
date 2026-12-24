// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  ARENA_CIRCUIT_RANKS,
  advanceArenaCircuit,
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

/** The Arena unlocks at Stage 3; demand tests must start there. */
function arenaReady(base: CampaignState): CampaignState {
  return {
    ...base,
    vetting: {
      ...base.vetting,
      completed: true,
      duelWon: true,
      passedInquiryIds: (base.vetting.inquiries ?? []).map((i) => i.id),
    },
    currentOfficeId: 'vetting_agent',
    unlockedOfficeIds: Array.from(new Set([...base.unlockedOfficeIds, 'vetting_agent' as const])),
  };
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

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the circuit advances by wins and pays a rising purse bonus', () => {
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
}],
  ['normalizeArenaRecord fills new counters for old saves', () => {
  const record = normalizeArenaRecord({ tournamentsHeld: 2, tournamentsWon: 1, spectacleHigh: 40, crowdFervor: 10 });
  assert.equal(record.demandsFulfilled, 0);
  assert.equal(record.demandsFailed, 0);
  assert.equal(record.humiliations, 0);
}],
  ['advanceArenaCircuit records wins and holds on a normalized record', () => {
  const won = advanceArenaCircuit(withRecord(2), 1);
  assert.equal(won.tournamentsWon, 3);
  assert.equal(won.tournamentsHeld, 3);
  assert.equal(won.streak, 1, 'a win starts a streak');

  const wonAgain = advanceArenaCircuit(won, 1);
  assert.equal(wonAgain.streak, 2, 'consecutive wins extend the streak');

  const lost = advanceArenaCircuit(wonAgain, 0);
  assert.equal(lost.tournamentsWon, 4, 'a loss adds no wins');
  assert.equal(lost.tournamentsHeld, 5, 'but still counts as a held tournament');
  assert.equal(lost.streak, 0, 'a loss breaks the streak');

  const fresh = advanceArenaCircuit(undefined, 1);
  assert.equal(fresh.tournamentsWon, 1);
  assert.equal(fresh.tournamentsHeld, 1);
  assert.equal(fresh.crowdFervor, 0, 'missing record is normalized');
}],
  ['a sadistic Imperator issues monstrous or humiliating demands', () => {
  const base = arenaReady(createInitialCampaign(PROFILE));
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
}],
  ['no arena demand is issued before the Arena unlocks at Stage 3', () => {
  const base = createInitialCampaign(PROFILE);
  const early: CampaignState = { ...base, cycle: 9, imperatorWickedness: 95 };
  const stepped = stepArenaDemand(early);
  assert.equal(stepped.imperatorArenaDemand ?? null, null, 'the throne waits for the sand to open');
  assert.equal(stepped, early, 'the pre-arena state is untouched');
}],
  ['an unanswered demand expires and raises suspicion', () => {
  const base = arenaReady(createInitialCampaign(PROFILE));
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
}],
  ['generated demands always target a playable spectacle bracket and are reachable', () => {
  const base = createInitialCampaign(PROFILE);
  const playable = new Set([
    'ludi_asyli',
    'captivi_arena',
    'unterkind_practice',
    'beast_venatio',
    'child_ludus',
    'spouse_arena',
    'slave_ludus',
    'monstrum_match',
    'poultry_spectacle',
    'pram_spectacle',
    'cruelty_match',
    'hybrid_spectacle',
  ]);
  let seen = 0;
  for (let cycle = 1; cycle <= 40; cycle += 1) {
    const campaign: CampaignState = {
      ...base,
      cycle,
      imperatorWickedness: 95,
      arenaRecord: withRecord(cycle % 18),
    };
    const demand = generateArenaDemand(campaign);
    if (!demand) continue;
    seen += 1;
    assert.ok(
      demand.category === 'any' || playable.has(demand.category),
      `demand ${demand.id} targets unplayable bracket ${demand.category}`
    );
    assert.deepEqual(demand.requiredTags, [], 'cinematic settlement supplies no fighter tags');
    assert.ok(demand.minSpectacle <= 30, `demand ${demand.id} needs ${demand.minSpectacle} spectacle`);

    const bracket = demand.category === 'any' ? 'beast_venatio' : demand.category;
    const outcome = evaluateArenaDemand({ ...campaign, imperatorArenaDemand: demand }, bracket, 30, []);
    assert.equal(outcome?.matched, true, `demand ${demand.id} is unreachable at the settlement ceiling`);
  }
  assert.ok(seen > 0, 'expected the sadistic throne to issue demands');
}],
  ['demand evaluation checks bracket, tags and spectacle', () => {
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
}],
  ['demand evaluation rejects a wrong bracket and accepts any-category demands', () => {
  const base = createInitialCampaign(PROFILE);
  const demand: ImperatorArenaDemand = {
    id: 'demand_test',
    cycle: 3,
    title: 'The Monstrum Edict',
    description: 'Bring a horror.',
    category: 'beast_venatio',
    requiredTags: [],
    minSpectacle: 30,
    rewardDinarii: 200,
    rewardFervor: 10,
    suspicionOnFail: 8,
    tone: 'monstrous',
  };
  const wrongBracket = evaluateArenaDemand({ ...base, imperatorArenaDemand: demand }, 'child_ludus', 60, []);
  assert.equal(wrongBracket!.matched, false, 'wrong bracket must not satisfy a fixed-category demand');

  const anyDemand: ImperatorArenaDemand = { ...demand, category: 'any' };
  const anyMatch = evaluateArenaDemand({ ...base, imperatorArenaDemand: anyDemand }, 'child_ludus', 60, []);
  assert.equal(anyMatch!.matched, true);
  assert.equal(anyMatch!.rewardDinarii, anyDemand.rewardDinarii);
  assert.equal(anyMatch!.suspicionDelta, -Math.round(anyDemand.suspicionOnFail / 2));
}],
  ['a benevolent Imperator issues demands only occasionally, and never monstrous ones', () => {
  const base = arenaReady(createInitialCampaign(PROFILE));
  let issued = 0;
  let passed = 0;
  for (let cycle = 1; cycle <= 60; cycle += 1) {
    const demand = generateArenaDemand({
      ...base,
      cycle,
      imperatorWickedness: -90,
      arenaRecord: withRecord(cycle % 18),
    });
    if (!demand) {
      passed += 1;
      continue;
    }
    issued += 1;
    assert.equal(demand.tone, 'glory', `benevolent demand "${demand.title}" carries a cruel tone`);
    assert.ok(demand.minSpectacle <= 30, `benevolent demand ${demand.id} is unreachable on the sand`);
  }
  assert.ok(passed > 0, 'a benevolent throne sometimes issues no demand at all');
  assert.ok(issued > 0, '...but still issues demands sometimes');
}],
  ['fulfilling a demand pays the purse and cools imperial suspicion', () => {
  const base = createInitialCampaign(PROFILE);
  const demand: ImperatorArenaDemand = {
    id: 'demand_test',
    cycle: 3,
    title: 'A Clean Laurel',
    description: 'Bring a clean victory.',
    category: 'any',
    requiredTags: [],
    minSpectacle: 20,
    rewardDinarii: 200,
    rewardFervor: 10,
    suspicionOnFail: 10,
    tone: 'glory',
  };
  const campaign: CampaignState = {
    ...base,
    imperatorArenaDemand: demand,
    imperialSuspicion: 50,
    dinarii: 0,
  };
  const outcome = evaluateArenaDemand(campaign, 'child_ludus', 60, []);
  assert.ok(outcome?.matched, 'a clean victory at the ceiling satisfies any-category demand');
  assert.equal(outcome!.suspicionDelta, -Math.round(demand.suspicionOnFail / 2), 'fulfilment cools suspicion');
  assert.equal(campaign.imperialSuspicion + outcome!.suspicionDelta, 45);
}],
  ['named demands ask for the card that bears their name (Wave 32)', () => {
  const base = createInitialCampaign(PROFILE);
  const byTitle = new Map<string, string>();
  for (let cycle = 1; cycle <= 200; cycle += 1) {
    for (const wickedness of [95, 0, -95]) {
      const demand = generateArenaDemand({
        ...base,
        cycle,
        imperatorWickedness: wickedness,
        arenaRecord: withRecord(cycle % 18),
      });
      if (demand) byTitle.set(demand.title, demand.category);
    }
  }
  assert.equal(byTitle.get('The Gilded Pram'), 'pram_spectacle');
  assert.equal(byTitle.get('The Red Sand Mandate'), 'cruelty_match');
  assert.equal(byTitle.get('The Colossus Trial'), 'hybrid_spectacle');
  assert.equal(byTitle.get('The Monstrum Edict'), 'monstrum_match');
  assert.equal(byTitle.get('A Useful Monster'), 'hybrid_spectacle');
}],
];












test('arenaCircuitEngine.test.ts — 12 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaCircuitEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

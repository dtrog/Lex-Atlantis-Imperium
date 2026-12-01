import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFamilyArgument,
  courtAgent,
  computePersuasionStrength,
  resolveFamilyArgumentByChat,
  rollCharacterStats,
} from './lifeSimEngine';
import { applyCombatOutcome, applyGeopoliticalNewsEvents, createInitialCampaign } from './strategyEngine';
import { CombatOutcome, MissionType } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

test('rollCharacterStats is deterministic per seed and varies the baseline', () => {
  const a = rollCharacterStats('arbitrator', [], 42);
  const b = rollCharacterStats('arbitrator', [], 42);
  assert.deepEqual(a.stats, b.stats, 'same seed yields identical rolls');
  assert.deepEqual(a.diceRolls, b.diceRolls);

  const c = rollCharacterStats('arbitrator', [], 999);
  const differs = (Object.keys(a.stats) as Array<keyof typeof a.stats>).some(
    (k) => a.stats[k] !== c.stats[k]
  );
  assert.ok(differs, 'different seeds produce different stat spreads');
  for (const k of Object.keys(a.stats) as Array<keyof typeof a.stats>) {
    assert.ok(a.stats[k] >= 3 && a.stats[k] <= 12, `${k} stays in the 3-12 band`);
  }
});

test('courtAgent requires moral alignment and builds progress via gifts and chat', () => {
  const state = createInitialCampaign(PROFILE);
  const target = state.autonomousAgents[0];

  // Give a good character a good suitor and a matching moral compass.
  const aligned = { ...state, ethicalScore: Math.max(0, target.ethicalScore) };
  const gift = courtAgent(aligned, target.id, 'gift', '');
  assert.equal(gift.ok, true);
  assert.ok(gift.affinityDelta > 0);
  assert.ok((gift.state.courtship?.progress ?? 0) > 0);
  assert.equal(gift.state.dinarii, aligned.dinarii - 40);

  const chat = courtAgent(gift.state, target.id, 'chat', 'I admire the clarity of your counsel and would seek your hand with honour before the Forum.');
  assert.equal(chat.ok, true);
  assert.ok((chat.state.courtship?.progress ?? 0) > (gift.state.courtship?.progress ?? 0));

  // Opposed moral compass rejects courtship outright.
  const opposed = { ...state, ethicalScore: target.ethicalScore > 0 ? -100 : 100 };
  const rejected = courtAgent(opposed, target.id, 'chat', 'Marry me.');
  assert.equal(rejected.ok, false);
});

test('family disputes resolve by chat using Intellect + Charisma', () => {
  let state = createInitialCampaign({
    ...PROFILE,
    roleId: 'magnate',
  });
  const spouse = state.autonomousAgents[0];
  const argument = buildFamilyArgument(state, 'Politics', { name: spouse.name, relation: 'Spouse' });
  state = {
    ...state,
    dynasty: {
      ...state.dynasty,
      spouseAgentId: spouse.id,
      spouseName: spouse.name,
      activeArgument: argument,
    },
  };

  const before = spouse.relationship.affinity;
  const res = resolveFamilyArgumentByChat(
    state,
    'You are right to demand a voice in our doctrine. Let us share the shaping of this House, and I will honour your counsel before the Council at every turn, not as a concession but as the partnership our dynasty deserves.'
  );
  assert.equal(res.ok, true);
  assert.equal(res.state.dynasty.activeArgument, null);
  const after = res.state.autonomousAgents.find((a) => a.id === spouse.id)?.relationship.affinity ?? before;
  assert.ok(after > before, 'eloquent, stat-grounded chat resolution raises affinity');
});

test('winning combat levels the character and grows a stat through experience', () => {
  let state = createInitialCampaign(PROFILE);
  const before = { ...state.characterStats };
  const outcome: CombatOutcome = {
    victory: true,
    nationId: 'europa',
    missionType: 'siege' as MissionType,
    turnsTaken: 6,
    combosTriggered: 1,
    enemiesDefeated: 3,
    regulatorsAssassinated: 0,
    xpEarned: 320, // enough to gain 2 levels (150 XP per level)
    dinariiEarned: 220,
    lootDrop: null,
    materialsEarned: { promethium: 2 },
  };
  state = applyCombatOutcome(state, outcome);
  assert.ok(state.level > 1, 'combat victory levels the character');
  const grown = (Object.keys(before) as Array<keyof typeof before>).filter(
    (k) => (state.characterStats[k] ?? 0) > before[k]
  );
  assert.ok(grown.length >= 1, 'at least one stat grows from experience');
  assert.ok(
    (Object.values(state.characterStats) as number[]).every((v) => v >= 3 && v <= 12),
    'grown stats stay in the 3-12 band'
  );
});

test('computePersuasionStrength scales with Intellect, Charisma and Persuasion', () => {
  let state = createInitialCampaign(PROFILE);
  const low = computePersuasionStrength(state);
  const boosted = {
    ...state,
    characterStats: { ...state.characterStats, intellect: 12, charisma: 12 },
    civicSkills: { ...state.civicSkills, persuasion: 8 },
  };
  const high = computePersuasionStrength(boosted);
  assert.ok(high > low, 'higher Intellect/Charisma/Persuasion raise persuasion strength');
  assert.ok(high >= 0 && high <= 1, 'persuasion strength stays in [0,1]');
});

test('real-world news articles seed standing missions', () => {
  let state = createInitialCampaign(PROFILE);
  const before = state.standingMissions.length;
  const newsEvent = {
    id: 'news_1',
    headline: 'EU advances sweeping AI oversight pact',
    category: 'AI Regulation' as const,
    targetNationId: 'europa',
    summary: 'Brussels regulators tighten compute-trade scrutiny across the continent.',
    regulatoryGripDelta: 10,
    stabilityDelta: -3,
    counterActionLabel: 'Invoke §12.6 Retaliation',
    counterActionDescription: 'Deploy shadow countermeasures.',
    counterDinariiCost: 90,
    counterDominanceGain: 6,
    counterGripReduction: 14,
    sources: [{ title: 'Reuters', uri: 'https://example.com/news' }],
    resolved: false,
    parsedAt: new Date().toISOString(),
    linkedMission: {
      id: 'news_mission_1',
      title: 'Live Mandate: EU oversight pact',
      targetNationId: 'europa',
      missionType: 'assassination' as MissionType,
      markusBriefing: 'Real-world intelligence.',
      tacticalObjective: 'Strike the regulator.',
      bonusDinarii: 120,
      historicalPrecedent: '§13.1 Corpus Externum',
      source: 'iac' as const,
      generatedCycle: 0,
    },
  };

  state = applyGeopoliticalNewsEvents(state, [newsEvent]);
  assert.ok(state.standingMissions.length >= before + 1, 'news article appends a standing mission');
  const added = state.standingMissions.find((m) => m.id === 'news_mission_1');
  assert.ok(added, 'the news-derived mission is present');
  assert.equal(added!.targetNationId, 'europa');
  assert.equal(added!.missionType, 'assassination');
  assert.equal(added!.generatedCycle, state.cycle, 'news mission is stamped with the campaign cycle');
});

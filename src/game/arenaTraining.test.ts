// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ARENA_TRAINING_BASE_COST,
  ARENA_TRAINING_LIMIT,
  ARENA_TRAINING_PER_CYCLE,
  ARENA_TRAINING_XP,
  arenaTrainingCost,
  arenaTrainingKey,
  arenaTrainingOffer,
  arenaTrainingOptions,
  normalizeArenaTraining,
  trainArenaFighter,
} from './arenaTraining';
import { createInitialCampaign } from './strategyEngine';
import { getFighterCombatStats, getFighterXpProgress } from './fighterProgression';
import { normalizeCampaign } from './saveSystem';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const PET = 'beast_molossian_hound';
const PET_KEY = `beast:${PET}`;
const SLAVE_KEY = 'slave:slave_train';
const HEIR_KEY = 'child:heir_train';
const SPOUSE_KEY = 'spouse:agent_spouse';

function baseCampaign(cycle = 5): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return { ...base, cycle, dinarii: 500 };
}

function withRoster(campaign: CampaignState, options: { deadSlave?: boolean } = {}): CampaignState {
  const slave = {
    id: 'slave_train',
    name: 'Daga',
    health: options.deadSlave ? 0 : 60,
    combatXp: 0,
    combatLevel: 1,
  } as unknown as CampaignState['slaves'][number];
  const heir = {
    id: 'heir_train',
    name: 'Tullia',
    ageCycles: 10,
  } as unknown as CampaignState['dynasty']['heirs'][number];
  return {
    ...campaign,
    slaves: [...(campaign.slaves ?? []), slave],
    dynasty: {
      ...campaign.dynasty,
      spouseAgentId: 'agent_spouse',
      spouseName: 'Livia',
      heirs: [...(campaign.dynasty.heirs ?? []), heir],
    },
    autonomousAgents: campaign.autonomousAgents.map((agent, index) =>
      index === 0 ? { ...agent, id: 'agent_spouse', name: 'Livia' } : agent
    ),
  };
}

function setPetXp(campaign: CampaignState, xp: number): CampaignState {
  return {
    ...campaign,
    pets: campaign.pets.map((pet) =>
      pet.id === PET ? { ...pet, combatXp: xp, combatLevel: 1 + Math.floor(xp / 100) } : pet
    ),
  };
}

function manySlaves(count: number): CampaignState['slaves'] {
  return Array.from({ length: count }, (_, i) => ({
    id: `slave_many_${i}`,
    name: `Recruit ${i}`,
    health: 60,
    combatXp: 0,
    combatLevel: 1,
  })) as unknown as CampaignState['slaves'];
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['training cost grows with level, XP per session is fixed and keys share beast/hybrid', () => {
  assert.equal(ARENA_TRAINING_BASE_COST, 30);
  assert.equal(ARENA_TRAINING_XP, 40);
  assert.equal(ARENA_TRAINING_PER_CYCLE, 1);
  assert.equal(ARENA_TRAINING_LIMIT, 64);
  assert.equal(arenaTrainingCost(1), 30);
  assert.equal(arenaTrainingCost(2), 40);
  assert.equal(arenaTrainingCost(3), 50);
  assert.equal(arenaTrainingCost(5), 70);
  assert.equal(arenaTrainingCost(0), 30, 'level floors at 1');
  assert.equal(arenaTrainingCost(Number.NaN), 30, 'corrupt level reads as 1');
  assert.equal(arenaTrainingKey('beast', 'x'), 'beast:x');
  assert.equal(arenaTrainingKey('hybrid', 'x'), 'beast:x');
  assert.equal(arenaTrainingKey('slave', 's'), 'slave:s');
}],
  ['the default roster offers the active beast with its level, XP, cost and per-cycle state', () => {
  const campaign = baseCampaign();
  const options = arenaTrainingOptions(campaign);
  assert.equal(options.length, 1);
  const option = options[0];
  const pet = campaign.pets.find((p) => p.id === PET)!;
  assert.equal(option.fighterKey, PET_KEY);
  assert.equal(option.kind, 'beast');
  assert.equal(option.name, pet.name);
  assert.equal(option.level, 1);
  assert.equal(option.xp, 0);
  assert.equal(option.nextLevelXp, 100);
  assert.equal(option.cost, 30);
  assert.equal(option.xpGain, 40);
  assert.equal(option.trainedThisCycle, false);
  assert.equal(arenaTrainingOffer(campaign, PET_KEY)?.fighterKey, PET_KEY);
  assert.equal(arenaTrainingOffer(campaign, 'beast:nope'), null);
}],
  ['the yard lists consort, heirs and living slaves, but never a dead slave or a missing consort', () => {
  const campaign = withRoster(baseCampaign());
  const keys = arenaTrainingOptions(campaign).map((o) => o.fighterKey);
  assert.deepEqual(keys.sort(), [PET_KEY, SPOUSE_KEY, HEIR_KEY, SLAVE_KEY].sort());
  const spouse = arenaTrainingOptions(campaign).find((o) => o.fighterKey === SPOUSE_KEY)!;
  assert.equal(spouse.name, 'Livia');
  assert.equal(spouse.kind, 'spouse');

  const dead = withRoster(baseCampaign(), { deadSlave: true });
  assert.equal(arenaTrainingOptions(dead).some((o) => o.fighterKey === SLAVE_KEY), false, 'a dead slave cannot train');

  const missingSpouse: CampaignState = {
    ...campaign,
    dynasty: { ...campaign.dynasty, spouseAgentId: 'not_an_agent' },
  };
  assert.equal(arenaTrainingOptions(missingSpouse).some((o) => o.fighterKey === SPOUSE_KEY), false);
}],
  ['a session pays its cost, grants 40 XP and blocks the same fighter for the rest of the cycle', () => {
  const campaign = baseCampaign(5);
  const result = trainArenaFighter(campaign, PET_KEY);
  assert.equal(result.ok, true);
  assert.deepEqual({ cost: result.cost, xpGained: result.xpGained, leveledUp: result.leveledUp, level: result.level }, {
    cost: 30,
    xpGained: 40,
    leveledUp: false,
    level: 1,
  });
  assert.equal(result.state.dinarii, 470);
  const pet = result.state.pets.find((p) => p.id === PET)!;
  assert.equal(pet.combatXp, 40);
  assert.equal(pet.combatLevel, 1);
  assert.equal(result.state.arenaTraining?.[PET_KEY], 5);
  assert.match(result.message, /\+\d+ XP/);
  assert.match(result.message, /Level 1/);
  assert.deepEqual(getFighterXpProgress(result.state, 'beast', PET), {
    xp: 40,
    level: 1,
    nextLevelXp: 100,
  });

  const again = trainArenaFighter(result.state, PET_KEY);
  assert.equal(again.ok, false);
  assert.equal(again.state, result.state, 'a refused repeat leaves the state untouched');
  assert.match(again.message, /already trained this cycle/);
  assert.equal(arenaTrainingOffer(result.state, PET_KEY)?.trainedThisCycle, true);

  const nextCycle = trainArenaFighter({ ...result.state, cycle: 6 }, PET_KEY);
  assert.equal(nextCycle.ok, true);
  assert.equal(nextCycle.state.pets.find((p) => p.id === PET)?.combatXp, 80);
  assert.equal(nextCycle.state.arenaTraining?.[PET_KEY], 6);
}],
  ['crossing the next level reports the level-up and raises the fighter combat stats', () => {
  const campaign = setPetXp(baseCampaign(5), 80);
  const before = getFighterCombatStats(campaign, 'beast', PET)!;
  assert.equal(before.attack, 14);
  const result = trainArenaFighter(campaign, PET_KEY);
  assert.equal(result.ok, true);
  assert.equal(result.leveledUp, true);
  assert.equal(result.level, 2);
  assert.match(result.message, /level up/i);
  const pet = result.state.pets.find((p) => p.id === PET)!;
  assert.equal(pet.combatXp, 120);
  assert.equal(pet.combatLevel, 2);
  assert.deepEqual(getFighterXpProgress(result.state, 'beast', PET), {
    xp: 120,
    level: 2,
    nextLevelXp: 200,
  });
  const after = getFighterCombatStats(result.state, 'beast', PET)!;
  assert.equal(after.attack, before.attack + 3, 'a level grants +3 attack via fighterPowerBonus');
  assert.equal(after.maxHp, before.maxHp + 3, 'and +3 max HP');
}],
  ['a short purse or an unknown fighter is refused without touching the campaign', () => {
  const base = baseCampaign(5);
  const poor: CampaignState = { ...base, dinarii: 29 };
  const refused = trainArenaFighter(poor, PET_KEY);
  assert.equal(refused.ok, false);
  assert.equal(refused.state, poor);
  assert.match(refused.message, /30 DA/);
  assert.equal(refused.state.arenaTraining, undefined);
  assert.equal(refused.state.pets.find((p) => p.id === PET)?.combatXp, undefined);

  const unknown = trainArenaFighter(base, 'beast:no_such_pet');
  assert.equal(unknown.ok, false);
  assert.equal(unknown.state, base);
  assert.match(unknown.message, /No such fighter/);
}],
  ['slaves and heirs train through their own keys and are marked separately', () => {
  const campaign = withRoster(baseCampaign(5));
  const slave = trainArenaFighter(campaign, SLAVE_KEY);
  assert.equal(slave.ok, true);
  assert.equal(slave.state.dinarii, 470);
  assert.equal(slave.state.slaves.find((s) => s.id === 'slave_train')?.combatXp, 40);
  assert.equal(slave.state.arenaTraining?.[SLAVE_KEY], 5);
  assert.equal(slave.state.arenaTraining?.[PET_KEY], undefined, 'other fighters are not marked trained');

  const heir = trainArenaFighter(slave.state, HEIR_KEY);
  assert.equal(heir.ok, true);
  assert.equal(heir.state.dynasty.heirs.find((h) => h.id === 'heir_train')?.combatXp, 40);
  assert.equal(heir.state.dinarii, 440);
  assert.equal(trainArenaFighter(heir.state, SPOUSE_KEY).ok, true);
  assert.equal(trainArenaFighter(heir.state, PET_KEY).ok, true);
  // The slave is already trained this cycle in heir.state too.
  assert.equal(trainArenaFighter(heir.state, SLAVE_KEY).ok, false);
}],
  ['normalizeArenaTraining drops corrupt entries, floors values and caps the map', () => {
  const normalized = normalizeArenaTraining({
    [PET_KEY]: 4,
    [SLAVE_KEY]: 2.9,
    bad: -1,
    nope: 'x',
    nan: Number.NaN,
    inf: Number.POSITIVE_INFINITY,
    nullish: null,
  });
  assert.deepEqual(normalized, { [PET_KEY]: 4, [SLAVE_KEY]: 2 });
  assert.deepEqual(normalizeArenaTraining(null), {});
  assert.deepEqual(normalizeArenaTraining([]), {});
  assert.deepEqual(normalizeArenaTraining('nope'), {});
  const big: Record<string, number> = {};
  for (let i = 0; i < 100; i += 1) big[`beast:b${i}`] = i;
  assert.equal(Object.keys(normalizeArenaTraining(big)).length, ARENA_TRAINING_LIMIT);
}],
  ['normalizeArenaTraining skips corrupt leading rows instead of evicting valid entries behind them', () => {
  const raw: Record<string, unknown> = {};
  for (let i = 0; i < ARENA_TRAINING_LIMIT * 2; i += 1) {
    raw[`bad${i}`] = i < ARENA_TRAINING_LIMIT ? -1 : 'nope';
  }
  for (let i = 0; i < ARENA_TRAINING_LIMIT + 5; i += 1) raw[`slave:valid${i}`] = i;
  const normalized = normalizeArenaTraining(raw);
  assert.equal(Object.keys(normalized).length, ARENA_TRAINING_LIMIT);
  assert.equal(normalized['slave:valid0'], 0, 'the first valid entry survives corrupt leading entries');
  assert.equal(normalized['slave:valid63'], 63);
  assert.equal(normalized['slave:valid64'], undefined);
}],
  ['RF-2: 65 living fighters each train once in one cycle without evicting a paid marker or double charging', () => {
  const campaign: CampaignState = { ...baseCampaign(3), dinarii: 1_000_000, slaves: manySlaves(65) };
  const keys = arenaTrainingOptions(campaign).map((o) => o.fighterKey);
  assert.equal(keys.length, 66, 'fixture: 65 living slaves plus the active hound');
  let state = campaign;
  for (const key of keys) {
    const result = trainArenaFighter(state, key);
    assert.equal(result.ok, true, `first session for ${key} succeeds`);
    state = result.state;
  }
  const markers = state.arenaTraining ?? {};
  assert.equal(Object.keys(markers).length, 66, 'every paid marker survives; none is evicted');
  for (const key of keys) assert.equal(markers[key], 3, `marker for ${key} kept at this cycle`);
  assert.equal(state.dinarii, 1_000_000 - 66 * 30, 'exactly one fee per fighter');
  for (const option of arenaTrainingOptions(state)) {
    assert.equal(option.trainedThisCycle, true, `${option.fighterKey} reads trained this cycle`);
  }
  const first = arenaTrainingOptions(state)[0];
  const retry = trainArenaFighter(state, first.fighterKey);
  assert.equal(retry.ok, false, 'a second session in the same cycle is refused');
  assert.equal(retry.state, state, 'the refusal leaves the paid campaign untouched');
  assert.equal(retry.message, `${first.name} has already trained this cycle.`);
  assert.equal(retry.state.dinarii, 1_000_000 - 66 * 30, 'no double charge');
  assert.equal(Object.keys(retry.state.arenaTraining ?? {}).length, 66);
  for (const key of keys) assert.equal(retry.state.arenaTraining?.[key], 3);
}],
  ['RF-2: the roster-aware normalizer keeps every living marker and drops orphans; a bare call keeps the 64 cap', () => {
  const base = baseCampaign(3);
  const campaign: CampaignState = {
    ...base,
    slaves: manySlaves(65),
    pets: [...base.pets, { ...base.pets[0], id: 'beast_inactive', tamed: false }],
  };
  const livingKeys = arenaTrainingOptions(campaign).map((o) => o.fighterKey);
  assert.equal(livingKeys.length, 66, 'fixture: the untamed inactive beast is not trainable');
  const raw: Record<string, number> = {};
  livingKeys.forEach((key, index) => {
    raw[key] = index === 0 ? 3 : 2;
  });
  raw['slave:ghost'] = 2;
  raw['ally:x'] = 1;
  raw['foe:1'] = 1;
  raw['beast:beast_inactive'] = 1;
  raw[''] = 3;
  const expected: Record<string, number> = {};
  for (const key of livingKeys) expected[key] = raw[key];

  assert.deepEqual(normalizeArenaTraining(raw, campaign), expected, 'all 66 living markers, no orphans');
  const loaded = normalizeCampaign({ ...campaign, arenaTraining: raw });
  assert.deepEqual(loaded.arenaTraining, expected, 'a reload through the exhaustive normalizer keeps all 66');

  const bare = normalizeArenaTraining(raw);
  assert.equal(Object.keys(bare).length, ARENA_TRAINING_LIMIT, 'a bare call keeps the legacy 64 cap');
  assert.equal(bare[livingKeys[63]], 2);
  assert.equal(bare[livingKeys[64]], undefined, 'the 65th living marker is beyond the legacy cap');
}],
  ['RF-2: legacy stale markers cannot evict the current-cycle marker or the fresh session', () => {
  const campaign: CampaignState = {
    ...baseCampaign(3),
    dinarii: 500,
    slaves: manySlaves(1),
  };
  const stale: Record<string, number> = {};
  for (let i = 0; i < ARENA_TRAINING_LIMIT; i += 1) stale[`slave:ghost_${i}`] = 1;
  const withStale: CampaignState = {
    ...campaign,
    arenaTraining: { ...stale, [PET_KEY]: 3 },
  };
  const result = trainArenaFighter(withStale, 'slave:slave_many_0');
  assert.equal(result.ok, true);
  const written = result.state.arenaTraining ?? {};
  assert.deepEqual(Object.keys(written).sort(), [PET_KEY, 'slave:slave_many_0'].sort());
  assert.equal(written[PET_KEY], 3, 'the current-cycle pet marker is not evicted');
  assert.equal(written['slave:slave_many_0'], 3, 'the fresh session marker is written');
  assert.equal(result.state.dinarii, 470);
  const offer = arenaTrainingOptions(result.state).find((o) => o.fighterKey === PET_KEY);
  assert.equal(offer?.trainedThisCycle, true, 'the pet still reads trained this cycle after the session');
  const retry = trainArenaFighter(result.state, PET_KEY);
  assert.equal(retry.ok, false, 'the already-trained pet cannot be charged again in the same cycle');
  assert.equal(retry.state, result.state);
}],
  ['RF-2 repair: a corrupt roster reads as empty in the roster-aware normalizer; save loads drop orphan markers', () => {
  const base = baseCampaign(3);
  const corrupt = {
    ...base,
    pets: {} as never,
    slaves: {} as never,
    dynasty: { ...base.dynasty, heirs: {} as never },
    autonomousAgents: {} as never,
  } as CampaignState;
  assert.deepEqual(
    normalizeArenaTraining({ 'slave:x': 2, [PET_KEY]: 3 }, corrupt),
    {},
    'a corrupt roster never throws and matches no marker'
  );
  const loaded = normalizeCampaign({ ...base, arenaTraining: { 'slave:ghost': 2, [PET_KEY]: 3 } });
  assert.deepEqual(loaded.arenaTraining, { [PET_KEY]: 3 });
}],
  ['arenaTrainingOptions requires the active beast to be tamed (legacy corrupt saves only)', () => {
  const campaign = baseCampaign();
  const untamed: CampaignState = {
    ...campaign,
    pets: campaign.pets.map((pet) => (pet.id === PET ? { ...pet, tamed: false } : pet)),
  };
  assert.equal(untamed.activePetId, PET, 'fixture: the hound is still the active pet id');
  assert.equal(
    arenaTrainingOptions(untamed).some((option) => option.fighterKey === PET_KEY),
    false,
    'an untamed active beast is not offered in the Training Yard'
  );
  // A tamed active beast (the normal save) is still offered.
  assert.equal(arenaTrainingOptions(campaign).some((option) => option.fighterKey === PET_KEY), true);
}],
];














test('arenaTraining.test.ts — 14 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaTraining.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

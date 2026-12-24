// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Ludus Magni rival champions (Wave 6) — roster, branding and showcase tests.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  FINALE_RIVAL_BOOST,
  RIVAL_COUNT,
  brandGladiatorRival,
  buildRivalRoster,
  opponentFromRival,
  rivalShowcaseLaurels,
  simulateRivalShowcase,
} from './arenaRivals';
import { CHAMPION_BOOST, challengerChampionOf } from './championCourt';
import { createInitialCampaign } from './strategyEngine';
import type {
  ArenaRivalStyleId,
  AutonomousAgent,
  CampaignState,
  CombatState,
  CombatUnit,
  RivalChampion,
} from './types';

const PROFILE = {
  name: 'Lucia Vex',
  gender: 'female' as const,
  roleId: 'tactician' as const,
  companionId: 'sentinel' as const,
  sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

function campaign(): CampaignState {
  return createInitialCampaign(PROFILE);
}

function unit(overrides: Partial<CombatUnit> & Pick<CombatUnit, 'id' | 'faction'>): CombatUnit {
  return {
    name: overrides.id,
    roleTag: 'unit',
    x: 0,
    y: 0,
    hp: 40,
    maxHp: 40,
    shield: 0,
    ap: 2,
    maxAp: 2,
    attack: 10,
    armor: 2,
    moveRange: 2,
    hasMoved: false,
    prime: null,
    stunned: false,
    abilityIds: [],
    facing: 'right',
    ...overrides,
  };
}

function combatWith(units: CombatUnit[]): CombatState {
  return {
    width: 6,
    height: 5,
    turn: 1,
    phase: 'player',
    nationId: 'europa',
    nationName: 'Europa',
    missionType: 'gladiator_games',
    tiles: [],
    units,
    selectedUnitId: null,
    selectedAbilityId: null,
    combosTriggered: 0,
    enemiesDefeated: 0,
    regulatorsAssassinated: 0,
    logs: [],
    lastComboBanner: null,
    floatingEffects: [],
    advice: null,
    showAdviceHighlight: false,
    companionBuffActive: false,
    companionBuffCooldown: 0,
    exposedEnemyIds: [],
  };
}

function rival(overrides: Partial<RivalChampion> = {}): RivalChampion {
  return {
    id: 'rival_test',
    agentId: 'agent_aurelia',
    name: 'Aurelia-VII',
    epithet: 'The Bronze Bull',
    nationId: 'europa',
    nationName: 'Europa',
    styleId: 'murmillo',
    bouts: 0,
    wins: 0,
    bestSpectacle: 0,
    titles: [],
    seasonLaurels: 0,
    seasonBouts: 0,
    seasonWins: 0,
    showcaseCycle: 0,
    lastShowcaseLine: '',
    ...overrides,
  };
}

function agent(overrides: Partial<AutonomousAgent> & Pick<AutonomousAgent, 'id' | 'name'>): AutonomousAgent {
  const base = campaign().autonomousAgents[0];
  return { ...base, ...overrides };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['rival roster: four distinct, deterministic champions with round-robin styles and nations', () => {
  const c = campaign();
  assert.equal(RIVAL_COUNT, 4);
  const first = buildRivalRoster(c);
  const second = buildRivalRoster(c);
  assert.deepEqual(first, second, 'same campaign -> identical roster');
  assert.equal(first.length, 4);
  assert.equal(new Set(first.map((r) => r.id)).size, 4, 'ids are distinct');
  assert.deepEqual(
    first.map((r) => r.styleId),
    ['murmillo', 'retiarius', 'praetorian', 'barbarian_warlord'] satisfies ArenaRivalStyleId[]
  );
  assert.deepEqual(
    first.map((r) => r.nationId),
    c.nations.slice(0, 4).map((n) => n.id)
  );
  assert.deepEqual(
    first.map((r) => r.nationName),
    c.nations.slice(0, 4).map((n) => n.name)
  );
  // Named citizens fill the first slots; ids are derived from the agent id.
  const named = c.autonomousAgents.filter((a) => typeof a.name === 'string' && a.name.trim());
  assert.ok(named.length >= 4);
  for (const r of first) {
    assert.ok(r.agentId, 'linked rival has an agentId');
    assert.equal(r.id, `rival_${r.agentId}`);
    assert.equal(r.name, c.autonomousAgents.find((a) => a.id === r.agentId)?.name);
  }
  for (const r of first) {
    assert.equal(r.bouts, 0);
    assert.equal(r.wins, 0);
    assert.equal(r.bestSpectacle, 0);
    assert.deepEqual(r.titles, []);
    assert.equal(r.seasonLaurels, 0);
    assert.equal(r.seasonBouts, 0);
    assert.equal(r.seasonWins, 0);
    assert.equal(r.showcaseCycle, 0);
    assert.equal(r.lastShowcaseLine, '');
  }
}],
  ['rival roster: agents are sorted by combatXp, combatLevel, then id ascending', () => {
  const base = campaign();
  const agents: AutonomousAgent[] = [
    agent({ id: 'zeta', name: 'Zeta One', combatXp: 100, combatLevel: 3 }),
    agent({ id: 'alpha', name: 'Alpha One', combatXp: 100, combatLevel: 3 }),
    agent({ id: 'beta', name: 'Beta One', combatXp: 100, combatLevel: 5 }),
    agent({ id: 'low', name: 'Low One', combatXp: 20, combatLevel: 9 }),
    agent({ id: 'top', name: 'Top One', combatXp: 500, combatLevel: 1 }),
    agent({ id: 'middle', name: 'Middle One', combatXp: 100, combatLevel: 3 }),
  ];
  const roster = buildRivalRoster({ ...base, autonomousAgents: agents });
  // top, beta, then the 100/3 tie by id: alpha, middle (zeta is cut at four).
  assert.deepEqual(
    roster.map((r) => r.agentId),
    ['top', 'beta', 'alpha', 'middle']
  );
}],
  ['rival roster: fills a shortfall with deterministic house champions and Free Sands', () => {
  const base = campaign();
  const empty = buildRivalRoster({ ...base, autonomousAgents: [], nations: [] });
  assert.equal(empty.length, 4);
  assert.deepEqual(
    empty.map((r) => r.id),
    ['rival_house_1', 'rival_house_2', 'rival_house_3', 'rival_house_4']
  );
  assert.deepEqual(
    empty.map((r) => r.agentId),
    [null, null, null, null]
  );
  for (const r of empty) {
    assert.equal(r.nationId, null);
    assert.equal(r.nationName, 'The Free Sands');
    assert.ok(r.name.length > 0);
    assert.ok(r.epithet.length > 0);
  }
  assert.deepEqual(buildRivalRoster({ ...base, autonomousAgents: [], nations: [] }), empty);
  assert.equal(new Set(empty.map((r) => r.name)).size, 4, 'house champions have distinct names');

  // Two named agents: slots 1-2 linked, slots 3-4 generated, styles still round-robin.
  const partial = buildRivalRoster({
    ...base,
    autonomousAgents: base.autonomousAgents.slice(0, 2),
  });
  assert.equal(partial.filter((r) => r.agentId != null).length, 2);
  assert.deepEqual(
    partial.map((r) => r.id.startsWith('rival_house_') === true),
    [false, false, true, true]
  );
  assert.equal(partial[2].id, 'rival_house_3');
  assert.equal(partial[3].id, 'rival_house_4');
  assert.deepEqual(
    partial.map((r) => r.styleId),
    ['murmillo', 'retiarius', 'praetorian', 'barbarian_warlord']
  );
  // Only one nation: every rival shares it.
  const oneNation = buildRivalRoster({ ...base, nations: base.nations.slice(0, 1) });
  assert.ok(oneNation.every((r) => r.nationId === base.nations[0].id));
}],
  ['opponentFromRival carries identity only and the finale flag', () => {
  const r = rival();
  const plain = opponentFromRival(r, false);
  assert.deepEqual(plain, {
    rivalId: r.id,
    name: r.name,
    epithet: r.epithet,
    styleId: r.styleId,
    nationId: r.nationId,
    nationName: r.nationName,
    finale: false,
  });
  assert.equal(opponentFromRival(r, true).finale, true);
  assert.equal(opponentFromRival(r, true).rivalId, r.id);
  assert.deepEqual(opponentFromRival({ ...r, nationId: null }, false).nationId, null);
  assert.equal('bouts' in plain, false, 'no career fields leak into the banner copy');
}],
  ['brandGladiatorRival brands the strongest living enemy once with the champion boost', () => {
  assert.deepEqual(CHAMPION_BOOST, { hpMultiplier: 1.2, attack: 2, armor: 1 });
  assert.deepEqual(FINALE_RIVAL_BOOST, { hpMultiplier: 1.1, attack: 1 });
  const combat = combatWith([
    unit({ id: 'p1', faction: 'player', attack: 30 }),
    unit({ id: 'e1', faction: 'enemy', name: 'Murmillo', hp: 30, maxHp: 30, attack: 8, armor: 2 }),
    unit({ id: 'e2', faction: 'enemy', name: 'Brute', hp: 70, maxHp: 100, attack: 14, armor: 3, roleTag: 'gladiator' }),
    unit({ id: 'e3', faction: 'enemy', name: 'Corpse', hp: 0, maxHp: 999, attack: 99, armor: 9 }),
  ]);
  const champion = challengerChampionOf(combat);
  assert.equal(champion?.id, 'e2');

  const branded = brandGladiatorRival(combat, rival(), false);
  assert.notEqual(branded, combat);
  const target = branded.units.find((u) => u.id === 'e2')!;
  assert.equal(target.id, 'e2', 'unit id is preserved');
  assert.equal(target.name, 'Aurelia-VII');
  assert.equal(target.maxHp, Math.ceil(100 * CHAMPION_BOOST.hpMultiplier), 'maxHp +20% rounded up');
  assert.equal(target.hp, Math.ceil(70 * CHAMPION_BOOST.hpMultiplier), 'current hp follows the max');
  assert.equal(target.attack, 16);
  assert.equal(target.armor, 4);
  assert.equal(target.roleTag, 'gladiator Rival Champion');
  assert.equal(target.visualArchetype, 'murmillo');
  assert.deepEqual(branded.arenaOpponent, opponentFromRival(rival(), false));
  // Every other unit is untouched by identity.
  assert.equal(branded.units.find((u) => u.id === 'e1')?.name, 'Murmillo');
  assert.equal(branded.units.find((u) => u.id === 'e3')?.name, 'Corpse');
  // The input combat is not mutated.
  assert.equal(combat.units.find((u) => u.id === 'e2')?.name, 'Brute');
  assert.equal(combat.arenaOpponent, undefined);
}],
  ['brandGladiatorRival applies the finale boost once on top of the champion boost', () => {
  const combat = combatWith([
    unit({ id: 'p1', faction: 'player' }),
    unit({ id: 'e2', faction: 'enemy', hp: 70, maxHp: 100, attack: 10, armor: 2 }),
  ]);
  const branded = brandGladiatorRival(combat, rival({ styleId: 'praetorian' }), true);
  const target = branded.units.find((u) => u.id === 'e2')!;
  const championMax = Math.ceil(100 * CHAMPION_BOOST.hpMultiplier); // 120
  const championHp = Math.ceil(70 * CHAMPION_BOOST.hpMultiplier); // 84
  assert.equal(target.maxHp, Math.ceil(championMax * FINALE_RIVAL_BOOST.hpMultiplier)); // 132
  assert.equal(target.hp, Math.ceil(championHp * FINALE_RIVAL_BOOST.hpMultiplier)); // 93
  assert.equal(target.attack, 10 + CHAMPION_BOOST.attack + FINALE_RIVAL_BOOST.attack);
  assert.equal(target.armor, 3, 'armor only gets the champion boost');
  assert.equal(target.visualArchetype, 'praetorian');
  assert.equal(branded.arenaOpponent?.finale, true);
}],
  ['brandGladiatorRival is a no-op without a living enemy or on an already-branded card', () => {
  const noEnemies = combatWith([unit({ id: 'p1', faction: 'player' })]);
  assert.equal(brandGladiatorRival(noEnemies, rival()), noEnemies);
  const deadOnly = combatWith([unit({ id: 'e1', faction: 'enemy', hp: 0 })]);
  assert.equal(brandGladiatorRival(deadOnly, rival()), deadOnly);

  const combat = combatWith([
    unit({ id: 'p1', faction: 'player' }),
    unit({ id: 'e1', faction: 'enemy', hp: 40, maxHp: 40, attack: 10, armor: 2 }),
  ]);
  const once = brandGladiatorRival(combat, rival(), false);
  const twice = brandGladiatorRival(once, rival(), false);
  assert.equal(twice, once, 'same rival on an already-branded card returns the same object');
  const target = once.units.find((u) => u.id === 'e1')!;
  assert.equal(target.maxHp, 48);
  assert.equal(target.attack, 12);
  assert.equal(target.armor, 3);
  assert.equal(twice.units.find((u) => u.id === 'e1')!.maxHp, 48, 'boost did not stack');
}],
  ['brandGladiatorRival is total on partial combat and damage-free for the rest of the state', () => {
  const combat = combatWith([
    unit({ id: 'p1', faction: 'player' }),
    unit({ id: 'e1', faction: 'enemy', roleTag: '', hp: 10, maxHp: 10, attack: 1, armor: 0 }),
  ]);
  const branded = brandGladiatorRival(combat, rival({ styleId: 'retiarius' }), false);
  const target = branded.units.find((u) => u.id === 'e1')!;
  assert.equal(target.roleTag, 'Rival Champion');
  assert.equal(target.visualArchetype, 'retiarius');
  assert.equal(target.maxHp, 12);
  assert.equal(target.hp, 12);
  assert.equal(brandGladiatorRival(combat, rival({ id: '' })), combat, 'a nameless rival id leaves combat alone');
}],
  ['rivalShowcaseLaurels encodes the published table', () => {
  assert.equal(rivalShowcaseLaurels(true, 100), 4);
  assert.equal(rivalShowcaseLaurels(true, 80), 4);
  assert.equal(rivalShowcaseLaurels(true, 79.9), 3);
  assert.equal(rivalShowcaseLaurels(true, 0), 3);
  assert.equal(rivalShowcaseLaurels(false, 100), 1);
  assert.equal(rivalShowcaseLaurels(false, 60), 1);
  assert.equal(rivalShowcaseLaurels(false, 59.9), 0);
  assert.equal(rivalShowcaseLaurels(false, 0), 0);
  assert.equal(rivalShowcaseLaurels(false, Number.NaN), 0);
}],
  ['simulateRivalShowcase is deterministic, moves every counter and is guarded by showcaseCycle', () => {
  const c = campaign();
  const start = rival();
  const one = simulateRivalShowcase(start, c, 5);
  const two = simulateRivalShowcase(start, c, 5);
  assert.deepEqual(one, two, 'same rival/cycle/campaign -> identical result');
  assert.notEqual(one, start, 'the input rival is not mutated');
  assert.equal(start.bouts, 0, 'input career untouched');
  assert.equal(one.bouts, 1);
  assert.equal(one.seasonBouts, 1);
  const won = one.seasonWins === 1;
  assert.equal(one.wins, won ? 1 : 0);
  assert.equal(one.seasonWins, won ? 1 : 0);
  assert.equal(one.showcaseCycle, 5);
  assert.ok(one.seasonLaurels === rivalShowcaseLaurels(won, 0) || one.seasonLaurels === rivalShowcaseLaurels(won, 100));
  if (won) assert.ok(one.seasonLaurels === 3 || one.seasonLaurels === 4);
  else assert.ok(one.seasonLaurels === 0 || one.seasonLaurels === 1);
  assert.ok(one.lastShowcaseLine.includes('Aurelia-VII'), 'line names the rival');
  assert.ok(/victory|defeat/i.test(one.lastShowcaseLine), 'line names the result');
  assert.ok(one.bestSpectacle >= 0 && one.bestSpectacle <= 100);

  // Already simulated for this cycle: the same object is returned unchanged.
  assert.equal(simulateRivalShowcase(one, c, 5), one);
  assert.equal(simulateRivalShowcase(one, c, 4), one, 'earlier cycles never rewind');
  const later = simulateRivalShowcase(one, c, 6);
  assert.equal(later.bouts, 2);
  assert.equal(later.seasonBouts, 2);
  assert.equal(later.showcaseCycle, 6);
  assert.ok(later.bestSpectacle >= one.bestSpectacle);

  // The draw actually varies across rivals with identical starting fields.
  const a = simulateRivalShowcase(rival({ id: 'rival_a' }), c, 5);
  const b = simulateRivalShowcase(rival({ id: 'rival_b' }), c, 5);
  const c1 = simulateRivalShowcase(rival({ id: 'rival_c' }), c, 5);
  const keys = new Set([a, b, c1].map((r) => `${r.seasonWins}|${r.bestSpectacle}|${r.seasonLaurels}`));
  assert.ok(keys.size > 1, 'different rival ids hash to different showcases');
}],
  ['simulateRivalShowcase keeps the career best and tolerates partial numeric fields', () => {
  const c = campaign();
  const high = rival({ bestSpectacle: 99, bouts: 7, wins: 5, seasonBouts: 2, seasonWins: 2, seasonLaurels: 9 });
  const next = simulateRivalShowcase(high, c, 3);
  assert.equal(next.bestSpectacle, 99);
  assert.equal(next.bouts, 8);
  assert.equal(next.seasonBouts, 3);
  assert.ok(next.wins >= 5 && next.wins <= 6);
  assert.ok(next.seasonLaurels >= 9 && next.seasonLaurels <= 13);

  const partial = { ...rival(), seasonBouts: Number.NaN, seasonWins: undefined as unknown as number };
  const repaired = simulateRivalShowcase(partial, c, 3);
  assert.ok(Number.isFinite(repaired.seasonBouts));
  assert.ok(Number.isFinite(repaired.seasonWins));
  assert.equal(repaired.bouts, 1);
}],
];











test('arenaRivals.test.ts — 11 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaRivals.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

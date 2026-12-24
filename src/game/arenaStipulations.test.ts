// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Acceptance for Ludus Magni stipulations (Wave 6 §1.1).
 *
 * Exercises the catalog, the two lookups, every stipulation against a real
 * `createCombatEncounter(..., 'gladiator_games', ...)` card, the marker's
 * exactly-once guard, the legal-tile scan for the Beast Gate, stipend payouts
 * and inert behaviour on partial/legacy state.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARENA_STIPULATIONS,
  applyArenaStipulation,
  arenaStipulationById,
  arenaStipulationStipend,
} from './arenaStipulations';
import { createCombatEncounter } from './combatEngine';
import { createInitialCampaign } from './strategyEngine';
import type {
  ArenaStipulationId,
  BattlefieldTile,
  CampaignState,
  CombatState,
  CombatUnit,
} from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
};

function makeCampaign(): CampaignState {
  return createInitialCampaign(PROFILE);
}

function makeEncounter(campaign: CampaignState): CombatState {
  return createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
}

let unitSeq = 0;
function unit(faction: CombatUnit['faction'], overrides: Partial<CombatUnit> = {}): CombatUnit {
  unitSeq += 1;
  return {
    id: `stip_test_${faction}_${unitSeq}`,
    name: `Test ${faction} ${unitSeq}`,
    faction,
    roleTag: 'Test Fighter',
    x: 0,
    y: 0,
    hp: 100,
    maxHp: 100,
    shield: 0,
    ap: 2,
    maxAp: 2,
    attack: 10,
    armor: 5,
    moveRange: 3,
    hasMoved: false,
    prime: null,
    stunned: false,
    abilityIds: [],
    facing: faction === 'enemy' ? 'left' : 'right',
    ...overrides,
  };
}

function tile(x: number, y: number, terrain: BattlefieldTile['terrain'] = 'stone'): BattlefieldTile {
  return { x, y, terrain };
}

function minimalCombat(overrides: Partial<CombatState> = {}): CombatState {
  return {
    width: 3,
    height: 2,
    turn: 1,
    phase: 'player',
    nationId: 'test_nation',
    nationName: 'Test Nation',
    missionType: 'gladiator_games',
    tiles: [tile(0, 0), tile(1, 0), tile(2, 0), tile(0, 1), tile(1, 1), tile(2, 1)],
    units: [],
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
    ...overrides,
  } as CombatState;
}

const manhattan = (ax: number, ay: number, bx: number, by: number): number =>
  Math.abs(ax - bx) + Math.abs(ay - by);

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['catalog: exactly the three contracted stipulations, labels, copy and stipends', () => {
  assert.equal(ARENA_STIPULATIONS.length, 3);
  assert.deepEqual(
    ARENA_STIPULATIONS.map((entry) => entry.id),
    ['burning_sand', 'beast_gate', 'no_quarter']
  );
  assert.deepEqual(
    ARENA_STIPULATIONS.map((entry) => ({
      id: entry.id,
      label: entry.label,
      effectLine: entry.effectLine,
      stipendDinarii: entry.stipendDinarii,
    })),
    [
      {
        id: 'burning_sand',
        label: 'The Burning Sand',
        effectLine: 'Three dry lanes become oil trenches.',
        stipendDinarii: 25,
      },
      {
        id: 'beast_gate',
        label: 'The Beast Gate',
        effectLine: 'A wild arena wolf joins the other side.',
        stipendDinarii: 35,
      },
      {
        id: 'no_quarter',
        label: 'No Quarter',
        effectLine: 'Every enemy enters the sand with +2 attack.',
        stipendDinarii: 30,
      },
    ]
  );
}],
  ['arenaStipulationById: every catalog entry resolves; missing and unknown ids are null', () => {
  for (const entry of ARENA_STIPULATIONS) {
    assert.equal(arenaStipulationById(entry.id), entry);
  }
  assert.equal(arenaStipulationById(null), null);
  assert.equal(arenaStipulationById(undefined), null);
  assert.equal(arenaStipulationById('not_a_stipulation' as ArenaStipulationId), null);
  assert.equal(arenaStipulationById('' as ArenaStipulationId), null);
}],
  ['arenaStipulationStipend: pays only on a win and only for a known id', () => {
  assert.equal(arenaStipulationStipend('burning_sand', true), 25);
  assert.equal(arenaStipulationStipend('beast_gate', true), 35);
  assert.equal(arenaStipulationStipend('no_quarter', true), 30);
  for (const entry of ARENA_STIPULATIONS) {
    assert.equal(arenaStipulationStipend(entry.id, false), 0);
  }
  assert.equal(arenaStipulationStipend(null, true), 0);
  assert.equal(arenaStipulationStipend(undefined, true), 0);
  assert.equal(arenaStipulationStipend('bogus' as ArenaStipulationId, true), 0);
}],
  ['burning sand: converts exactly the first three eligible stone tiles by y then x', () => {
  const campaign = makeCampaign();
  const encounter = makeEncounter(campaign);
  assert.equal(encounter.arenaStipulation, undefined);

  const occupied = new Set(encounter.units.map((u) => `${u.x},${u.y}`));
  const expected = encounter.tiles
    .filter((t) => t.terrain === 'stone' && t.x >= 2 && !occupied.has(`${t.x},${t.y}`))
    .slice()
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .slice(0, 3)
    .map((t) => `${t.x},${t.y}`);
  assert.equal(expected.length, 3, 'the real gladiator_games card has at least three eligible tiles');

  const before = encounter.tiles.map((t) => ({ ...t }));
  const next = applyArenaStipulation(encounter, 'burning_sand');
  assert.equal(next.arenaStipulation, 'burning_sand');
  assert.notEqual(next, encounter);
  assert.equal(next.tiles.length, encounter.tiles.length);

  const converted = next.tiles
    .filter((t) => t.terrain === 'oil_trench')
    .filter((t) => !before.some((b) => b.x === t.x && b.y === t.y && b.terrain === 'oil_trench'))
    .map((t) => `${t.x},${t.y}`)
    .sort();
  assert.deepEqual(converted, expected.slice().sort());

  // Every other tile keeps its original terrain.
  for (const original of before) {
    const updated = next.tiles.find((t) => t.x === original.x && t.y === original.y);
    assert.ok(updated);
    const shouldChange = expected.includes(`${original.x},${original.y}`);
    assert.equal(updated!.terrain, shouldChange ? 'oil_trench' : original.terrain);
  }
  // The original state was not mutated.
  assert.ok(encounter.tiles.every((t, i) => t.terrain === before[i].terrain));
  assert.equal(encounter.arenaStipulation, undefined);
}],
  ['burning sand: skips occupied stone, converts fewer when fewer exist, and marks an empty conversion', () => {
  const board = minimalCombat({
    width: 6,
    height: 2,
    tiles: [
      tile(0, 0),
      tile(1, 0),
      tile(2, 0),
      tile(3, 0),
      tile(4, 0),
      tile(5, 0),
      tile(3, 1),
    ],
    units: [unit('enemy', { x: 2, y: 0 })],
  });
  const next = applyArenaStipulation(board, 'burning_sand');
  const oil = next.tiles.filter((t) => t.terrain === 'oil_trench').map((t) => `${t.x},${t.y}`);
  // (2,0) is occupied, so the first three free stone tiles with x >= 2 are (3,0), (4,0), (5,0).
  assert.deepEqual(oil, ['3,0', '4,0', '5,0']);
  assert.equal(next.arenaStipulation, 'burning_sand');

  const sparse = minimalCombat({
    width: 3,
    height: 1,
    tiles: [tile(0, 0), tile(1, 0), tile(2, 0)],
  });
  const onlyOne = applyArenaStipulation(sparse, 'burning_sand');
  assert.equal(onlyOne.tiles.filter((t) => t.terrain === 'oil_trench').length, 1);
  assert.equal(onlyOne.tiles.find((t) => t.x === 2 && t.y === 0)!.terrain, 'oil_trench');
  assert.equal(onlyOne.tiles.find((t) => t.x === 1 && t.y === 0)!.terrain, 'stone');

  const noStone = minimalCombat({
    width: 3,
    height: 1,
    tiles: [tile(0, 0, 'high_ground'), tile(1, 0, 'ruins'), tile(2, 0, 'aether_conduit')],
  });
  const marked = applyArenaStipulation(noStone, 'burning_sand');
  assert.equal(marked.arenaStipulation, 'burning_sand');
  assert.deepEqual(
    marked.tiles.map((t) => t.terrain),
    noStone.tiles.map((t) => t.terrain)
  );
}],
  ['beast gate: appends exactly one contracted wolf on the first legal free tile', () => {
  const campaign = makeCampaign();
  const encounter = makeEncounter(campaign);
  const occupied = new Set(encounter.units.map((u) => `${u.x},${u.y}`));
  const players = encounter.units.filter((u) => u.faction === 'player' && u.hp > 0);
  const expectedTile = encounter.tiles
    .slice()
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .find(
      (t) =>
        !occupied.has(`${t.x},${t.y}`) &&
        players.every((p) => manhattan(p.x, p.y, t.x, t.y) > 1)
    );
  assert.ok(expectedTile, 'the real card has a legal tile for the wolf');

  const next = applyArenaStipulation(encounter, 'beast_gate');
  assert.equal(next.arenaStipulation, 'beast_gate');
  assert.equal(next.units.filter((u) => u.id === 'arena_stipulation_wolf').length, 1);
  assert.equal(next.units.length, encounter.units.length + 1);
  assert.equal(next.units[next.units.length - 1].id, 'arena_stipulation_wolf');
  const wolf = next.units[next.units.length - 1];
  assert.equal(wolf.name, 'Stipulated Arena Wolf');
  assert.equal(wolf.faction, 'enemy');
  assert.equal(wolf.roleTag, 'Stipulation Beast');
  assert.equal(wolf.archetype, 'enforcer');
  assert.equal(wolf.beastArchetype, 'dire_wolf');
  assert.equal(wolf.hp, 52);
  assert.equal(wolf.maxHp, 52);
  assert.equal(wolf.attack, 15);
  assert.equal(wolf.armor, 2);
  assert.equal(wolf.ap, 2);
  assert.equal(wolf.maxAp, 2);
  assert.equal(wolf.moveRange, 3);
  assert.deepEqual(wolf.abilityIds, []);
  assert.equal(wolf.facing, 'left');
  assert.equal(wolf.x, expectedTile!.x);
  assert.equal(wolf.y, expectedTile!.y);
  assert.ok(
    players.every((p) => manhattan(p.x, p.y, wolf.x, wolf.y) > 1),
    'the wolf never lands within Manhattan distance 1 of a living player unit'
  );
  // Everything that was already on the sand is untouched.
  assert.deepEqual(next.units.slice(0, encounter.units.length), encounter.units);
}],
  ['beast gate: adjacency to living players is respected, dead players do not push it away', () => {
  const board = minimalCombat({
    width: 3,
    height: 1,
    tiles: [tile(0, 0), tile(1, 0), tile(2, 0)],
    units: [unit('player', { x: 0, y: 0, hp: 10 })],
  });
  const next = applyArenaStipulation(board, 'beast_gate');
  const wolf = next.units.find((u) => u.id === 'arena_stipulation_wolf');
  assert.ok(wolf);
  assert.equal(wolf!.x, 2);
  assert.equal(wolf!.y, 0);

  const withDead = minimalCombat({
    width: 3,
    height: 1,
    tiles: [tile(0, 0), tile(1, 0), tile(2, 0)],
    units: [
      unit('player', { x: 0, y: 0, hp: 0 }),
      unit('enemy', { x: 1, y: 0, hp: 5 }),
    ],
  });
  const deadNext = applyArenaStipulation(withDead, 'beast_gate');
  const deadWolf = deadNext.units.find((u) => u.id === 'arena_stipulation_wolf');
  assert.ok(deadWolf);
  assert.equal(deadWolf!.x, 2);
}],
  ['beast gate: no legal tile still sets the marker; an existing wolf id is never duplicated', () => {
  const full = minimalCombat({
    width: 2,
    height: 1,
    tiles: [tile(0, 0), tile(1, 0)],
    units: [unit('player', { x: 0, y: 0, hp: 10 })],
  });
  const next = applyArenaStipulation(full, 'beast_gate');
  assert.equal(next.arenaStipulation, 'beast_gate');
  assert.equal(next.units.length, 1);
  assert.equal(next.units.some((u) => u.id === 'arena_stipulation_wolf'), false);

  const already = minimalCombat({
    width: 4,
    height: 4,
    tiles: Array.from({ length: 16 }, (_, i) => tile(i % 4, Math.floor(i / 4))),
    units: [unit('enemy', { id: 'arena_stipulation_wolf', x: 3, y: 3, hp: 52 })],
  });
  const guarded = applyArenaStipulation(already, 'beast_gate');
  assert.equal(guarded.arenaStipulation, 'beast_gate');
  assert.equal(guarded.units.filter((u) => u.id === 'arena_stipulation_wolf').length, 1);
  assert.equal(guarded.units.length, 1);
}],
  ['no quarter: +2 attack to every living enemy only, with no other stat change', () => {
  const campaign = makeCampaign();
  const encounter = makeEncounter(campaign);
  const deadEnemy = unit('enemy', {
    id: 'dead_enemy_for_test',
    x: 0,
    y: 4,
    hp: 0,
    attack: 7,
  });
  const board: CombatState = { ...encounter, units: [...encounter.units, deadEnemy] };
  const snapshot = board.units.map((u) => ({ ...u }));

  const next = applyArenaStipulation(board, 'no_quarter');
  assert.equal(next.arenaStipulation, 'no_quarter');
  assert.equal(next.units.length, board.units.length);

  for (const before of board.units) {
    const after = next.units.find((u) => u.id === before.id);
    assert.ok(after);
    if (before.faction === 'enemy' && before.hp > 0) {
      assert.equal(after!.attack, before.attack + 2);
      assert.deepEqual({ ...after!, attack: before.attack }, before);
    } else {
      assert.deepEqual(after, before);
    }
  }
  assert.equal(next.units.find((u) => u.id === 'dead_enemy_for_test')!.attack, 7);
  // Original units were not mutated.
  assert.deepEqual(board.units, snapshot);
}],
  ['marker: a second application (same or different) is an unchanged reference', () => {
  const campaign = makeCampaign();
  const encounter = makeEncounter(campaign);

  const burning = applyArenaStipulation(encounter, 'burning_sand');
  assert.equal(applyArenaStipulation(burning, 'burning_sand'), burning);
  assert.equal(applyArenaStipulation(burning, 'no_quarter'), burning);
  assert.equal(applyArenaStipulation(burning, 'beast_gate'), burning);
  assert.equal(burning.units.length, encounter.units.length);

  const wolfed = applyArenaStipulation(encounter, 'beast_gate');
  assert.equal(applyArenaStipulation(wolfed, 'beast_gate'), wolfed);
  assert.equal(applyArenaStipulation(wolfed, 'burning_sand'), wolfed);
  assert.equal(wolfed.units.filter((u) => u.id === 'arena_stipulation_wolf').length, 1);

  const noQuarter = applyArenaStipulation(encounter, 'no_quarter');
  assert.equal(applyArenaStipulation(noQuarter, 'no_quarter'), noQuarter);
  assert.equal(applyArenaStipulation(noQuarter, 'beast_gate'), noQuarter);
  assert.equal(noQuarter.arenaStipulation, 'no_quarter');
}],
  ['non-gladiator encounters are shaped too; non-arena legacies stay inert until applied', () => {
  const campaign = makeCampaign();
  const siege = createCombatEncounter(campaign.nations[0], 'siege', campaign);
  assert.equal(siege.arenaStipulation, undefined);
  const enemyBefore = siege.units.filter((u) => u.faction === 'enemy' && u.hp > 0);
  assert.ok(enemyBefore.length > 0);

  const marked = applyArenaStipulation(siege, 'no_quarter');
  assert.equal(marked.arenaStipulation, 'no_quarter');
  for (const before of enemyBefore) {
    const after = marked.units.find((u) => u.id === before.id);
    assert.equal(after!.attack, before.attack + 2);
  }
  // Unmarked combats do not get stray fields from the mere presence of the module.
  assert.equal(siege.arenaStipulation, undefined);
}],
  ['unknown ids are inert and partial states never throw', () => {
  const campaign = makeCampaign();
  const encounter = makeEncounter(campaign);
  assert.equal(applyArenaStipulation(encounter, 'bogus' as ArenaStipulationId), encounter);
  assert.equal(encounter.arenaStipulation, undefined);

  const bare = { width: 4, height: 4, units: [], tiles: [] } as unknown as CombatState;
  const beast = applyArenaStipulation(bare, 'beast_gate');
  assert.equal(beast.arenaStipulation, 'beast_gate');
  assert.deepEqual(beast.units, []);

  const noUnits = { width: 2, height: 2, tiles: [], units: undefined } as unknown as CombatState;
  const quartered = applyArenaStipulation(noUnits, 'no_quarter');
  assert.equal(quartered.arenaStipulation, 'no_quarter');
  assert.deepEqual(quartered.units, []);

  const noTiles = { width: 2, height: 2, units: [] } as unknown as CombatState;
  const sandy = applyArenaStipulation(noTiles, 'burning_sand');
  assert.equal(sandy.arenaStipulation, 'burning_sand');
  assert.deepEqual(sandy.tiles, []);
}],
];












test('arenaStipulations.test.ts — 12 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaStipulations.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

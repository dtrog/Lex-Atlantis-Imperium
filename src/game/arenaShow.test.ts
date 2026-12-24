// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createInitialCampaign } from './strategyEngine';
import { createCombatEncounter } from './combatEngine';
import { hashString } from './beastLabEngine';
import {
  ARENA_SHOW_MOMENTUM_GAIN,
  ARENA_SHOW_PLAN_DEFAULTS,
  ARENA_SHOW_PLANS,
  ARENA_SHOW_DAMAGE_SCALE,
  ARENA_SHOW_FIELD,
  ARENA_SHOW_LIVE_BET_OPEN_CAP,
  ARENA_SHOW_LIVE_BET_STAKES,
  ARENA_SHOW_STEP_MS,
  ARENA_SHOW_SURGE,
  ARENA_SHOW_SURGE_MESSAGE,
  ARENA_SHOW_TEAM_BUFF_MS,
  advanceArenaShow,
  arenaShowPlanOf,
  arenaShowMomentumOf,
  buildArenaShowFighterState,
  isArenaShowLive,
  liveBookOdds,
  placeArenaShowLiveBet,
  refundArenaShowBets,
  setArenaShowPlan,
  startArenaShow,
} from './arenaShow';
import { createSavePayload } from './saveSystem';
import { contactMsForShowStyle } from './arenaFinisher';
import type {
  ArenaShowFighterState,
  ArenaShowHazard,
  ArenaShowLiveBet,
  ArenaShowPlanId,
  ArenaShowRuntime,
  CampaignState,
  CombatState,
  CombatUnit,
} from './types';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const PROFILE = {
  name: 'Valerius Corvus',
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
};

function makeCampaign(dinarii = 1000): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return { ...base, dinarii };
}

function makeUnit(
  id: string,
  faction: 'player' | 'enemy',
  patch: Partial<CombatUnit> = {}
): CombatUnit {
  return {
    id,
    name: id,
    faction,
    roleTag: 'Test Fighter',
    x: faction === 'player' ? 1 : 4,
    y: 2,
    hp: 60,
    maxHp: 60,
    shield: 0,
    ap: 2,
    maxAp: 2,
    attack: 10,
    armor: 0,
    moveRange: 3,
    hasMoved: false,
    prime: null,
    stunned: false,
    abilityIds: [],
    facing: faction === 'player' ? 'right' : 'left',
    ...patch,
  };
}

function makeCombat(
  campaign: CampaignState,
  units: CombatUnit[],
  extra: Partial<CombatState> = {}
): CombatState {
  const base = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  return { ...base, phase: 'player', units, ...extra };
}

function startWith(
  campaign: CampaignState,
  units: CombatUnit[],
  extra: Partial<CombatState> = {}
): CombatState {
  const started = startArenaShow(makeCombat(campaign, units, extra), campaign);
  assert.ok(started.arenaShow, 'fixture must start a show');
  return started;
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function withRuntime(combat: CombatState, patch: Partial<ArenaShowRuntime>): CombatState {
  return { ...combat, arenaShow: { ...combat.arenaShow!, ...patch } };
}

function withFighter(
  combat: CombatState,
  id: string,
  patch: Partial<ArenaShowFighterState>
): CombatState {
  const show = combat.arenaShow!;
  return {
    ...combat,
    arenaShow: {
      ...show,
      fighters: { ...show.fighters, [id]: { ...show.fighters[id], ...patch } },
    },
  };
}

/** No movement, no attacks: a controllable statue (unless the test overrides it). */
function freezeFighter(
  combat: CombatState,
  id: string,
  patch: Partial<ArenaShowFighterState> = {}
): CombatState {
  return withFighter(combat, id, {
    moveSpeed: 0,
    cooldownMs: 1_000_000_000,
    stunnedMs: 0,
    ...patch,
  });
}

function position(
  combat: CombatState,
  spots: Record<string, { x: number; y: number }>
): CombatState {
  return {
    ...combat,
    units: combat.units.map((unit) => (spots[unit.id] ? { ...unit, ...spots[unit.id] } : unit)),
  };
}

function withUnit(combat: CombatState, id: string, patch: Partial<CombatUnit>): CombatState {
  return {
    ...combat,
    units: combat.units.map((unit) => (unit.id === id ? { ...unit, ...patch } : unit)),
  };
}

function withHazards(combat: CombatState, hazards: ArenaShowHazard[]): CombatState {
  return withRuntime(combat, { hazards });
}

function withLiveBets(combat: CombatState, liveBets: ArenaShowLiveBet[]): CombatState {
  return withRuntime(combat, { liveBets });
}

function teamBuff(combat: CombatState, kind: 'laurels' | 'chant', expiresAtMs: number): CombatState {
  return withRuntime(combat, { teamBuff: { kind, expiresAtMs } });
}

function applyPlan(combat: CombatState, plan: ArenaShowPlanId): CombatState {
  const result = setArenaShowPlan(combat, plan);
  assert.equal(result.ok, true, result.message);
  return result.combat;
}

interface RunResult {
  campaign: CampaignState;
  combat: CombatState;
  events: import('./types').CombatVisualEvent[];
  messages: string[];
  calls: number;
}

function runShow(
  campaign: CampaignState,
  combat: CombatState,
  dtMs = 200,
  maxCalls = 500
): RunResult {
  let c = campaign;
  let k = combat;
  let events: import('./types').CombatVisualEvent[] = [];
  let messages: string[] = [];
  let calls = 0;
  while (!k.arenaShow?.finished && calls < maxCalls) {
    const result = advanceArenaShow(c, k, dtMs);
    c = result.campaign;
    k = result.combat;
    events = events.concat(result.events);
    messages = messages.concat(result.messages);
    calls += 1;
  }
  return { campaign: c, combat: k, events, messages, calls };
}

function expectedDamage(
  attacker: CombatUnit,
  target: CombatUnit,
  opts: {
    attacksMade: number;
    special?: boolean;
    damageMult?: number;
    outgoing?: number;
    surge?: number;
    turn?: number;
  }
): number {
  const jitter = hashString(`${attacker.id}|${opts.attacksMade}|${opts.turn ?? 1}`) / 4294967296;
  const raw =
    Math.max(0, attacker.attack) *
    (opts.special ? 1.5 : 1) *
    (opts.damageMult ?? 1) *
    (opts.outgoing ?? 1) *
    (opts.surge ?? 1) *
    (0.92 + 0.16 * jitter);
  // Armour mitigation (min 3), then the show-pacing damage scale (min 3 kept).
  const mitigated = Math.max(3, Math.round(raw - Math.max(0, target.armor) * 0.8));
  return Math.max(3, Math.round(mitigated * ARENA_SHOW_DAMAGE_SCALE));
}

function assertFiniteDeep(value: unknown, path = 'root'): void {
  if (typeof value === 'number') {
    assert.ok(Number.isFinite(value), `${path} must be finite (got ${String(value)})`);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertFiniteDeep(item, `${path}[${index}]`));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      assertFiniteDeep(item, `${path}.${key}`);
    }
  }
}

/** A close-range duel after formation placement, with both sides quiet unless asked. */
function duel(
  campaign: CampaignState,
  housePatch: Partial<CombatUnit> = {},
  enemyPatch: Partial<CombatUnit> = {},
  extra: Partial<CombatState> = {}
): CombatState {
  const house = makeUnit('hero', 'player', {
    visualArchetype: 'murmillo',
    hp: 300,
    maxHp: 300,
    attack: 20,
    ...housePatch,
  });
  const enemy = makeUnit('enemy', 'enemy', {
    visualArchetype: 'murmillo',
    hp: 300,
    maxHp: 300,
    attack: 20,
    ...enemyPatch,
  });
  let combat = startWith(campaign, [house, enemy], extra);
  combat = position(combat, { hero: { x: 2, y: 2 }, enemy: { x: 2.9, y: 2 } });
  return combat;
}

// ---------------------------------------------------------------------------
// Constants, helpers, startArenaShow (§1.1, §1.2)
// ---------------------------------------------------------------------------

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Wave 7 constants match the contract', () => {
  assert.equal(ARENA_SHOW_STEP_MS, 50);
  assert.deepEqual([...ARENA_SHOW_LIVE_BET_STAKES], [25, 50, 100, 250]);
  assert.equal(ARENA_SHOW_LIVE_BET_OPEN_CAP, 4);
  assert.equal(ARENA_SHOW_TEAM_BUFF_MS, 12000);
  assert.deepEqual(ARENA_SHOW_FIELD, { minX: 0.35, maxX: 4.65, minY: 0.35, maxY: 3.65 });
  assert.ok(ARENA_SHOW_DAMAGE_SCALE > 0 && ARENA_SHOW_DAMAGE_SCALE < 1, 'show damage is scaled');
}],
  ['startArenaShow is idempotent and inert on non-player phases or empty sides', () => {
  const campaign = makeCampaign();
  const base = makeCombat(campaign, [
    makeUnit('hero', 'player'),
    makeUnit('enemy', 'enemy'),
  ]);

  const enemyPhase = { ...base, phase: 'enemy' as const };
  assert.equal(startArenaShow(enemyPhase, campaign), enemyPhase, 'enemy phase is untouched');
  const victory = { ...base, phase: 'victory' as const };
  assert.equal(startArenaShow(victory, campaign), victory, 'terminal phase is untouched');

  const noEnemy = { ...base, units: base.units.filter((u) => u.faction === 'player') };
  assert.equal(startArenaShow(noEnemy, campaign), noEnemy, 'no living enemy → inert');
  const deadEnemy = {
    ...base,
    units: base.units.map((u) => (u.faction === 'enemy' ? { ...u, hp: 0 } : u)),
  };
  assert.equal(startArenaShow(deadEnemy, campaign), deadEnemy, 'dead enemies do not count');
  const noHouse = { ...base, units: base.units.filter((u) => u.faction === 'enemy') };
  assert.equal(startArenaShow(noHouse, campaign), noHouse, 'no living house → inert');

  const once = startArenaShow(base, campaign);
  assert.equal(startArenaShow(once, campaign), once, 'an existing runtime is never rebuilt');

  const snapshot = clone(base);
  startArenaShow(base, campaign);
  assert.deepEqual(base, snapshot, 'startArenaShow never mutates its input');
}],
  ['startArenaShow builds the runtime, resets counters and preserves arena metadata', () => {
  const campaign = makeCampaign();
  const wager = { kind: 'win' as const, amount: 50, odds: 2, placedTurn: 1 };
  const demand = { id: 'demand_1', kind: 'first_blood' as const, label: 'First Blood', line: 'x', rewardDinarii: 10, rewardFervor: 1, rewardFame: 1, failureBoredom: 1 };
  const opponent = { rivalId: 'r1', name: 'Rival', epithet: 'the Cruel', styleId: 'murmillo' as const, nationId: null, nationName: 'None', finale: false };
  const card = { seasonIndex: 2, kind: 'patron' as const };
  const base = makeCombat(
    campaign,
    [
      makeUnit('hero', 'player', { hp: 77, shield: 9 }),
      makeUnit('enemy', 'enemy', { hp: 55 }),
    ],
    {
      arenaWager: wager,
      crowdDemand: demand,
      arenaOpponent: opponent,
      arenaStipulation: 'no_quarter',
      arenaSeasonCard: card,
      livingWorldChallengeId: 'challenge_9',
      spectacleVerdict: 'spare',
      spectator: true,
      spectatorBout: {
        category: 'beast_venatio',
        fighter: { kind: 'beast', id: 'beast_1', name: 'The Beast' },
      },
      combosTriggered: 4,
      enemiesDefeated: 3,
      lastActionSeq: 12,
      lastActionEvents: [],
      spectacleMobBought: ['laurels'],
      logs: Array.from({ length: 14 }, (_, i) => ({
        id: `old_${i}`,
        turn: 3,
        text: 'old',
        tone: 'neutral' as const,
      })),
    }
  );

  const started = startArenaShow(base, campaign);
  assert.equal(started.spectacle, true);
  assert.equal(started.turn, 1);
  assert.equal(started.combosTriggered, 0);
  assert.equal(started.enemiesDefeated, 0);
  assert.deepEqual(started.lastActionEvents, []);
  assert.equal(started.lastActionSeq, 0);

  // All the Wave 6 and legacy metadata rides through untouched.
  assert.equal(started.arenaWager, wager);
  assert.equal(started.crowdDemand, demand);
  assert.equal(started.arenaOpponent, opponent);
  assert.equal(started.arenaStipulation, 'no_quarter');
  assert.equal(started.arenaSeasonCard, card);
  assert.equal(started.livingWorldChallengeId, 'challenge_9');
  assert.equal(started.spectacleVerdict, 'spare');
  assert.equal(started.spectator, true);
  assert.equal(started.spectatorBout?.fighter.id, 'beast_1');
  assert.deepEqual(started.spectacleMobBought, ['laurels']);
  assert.equal(started.phase, 'player');

  const show = started.arenaShow!;
  assert.equal(show.version, 1);
  assert.equal(show.elapsedMs, 0);
  assert.equal(show.finished, false);
  assert.equal(show.sequence, 0);
  assert.deepEqual(show.pendingStrikes, []);
  assert.deepEqual(show.hazards, []);
  assert.deepEqual(show.liveBets, []);
  assert.deepEqual(show.liveMarket, { round: 0, lastFallSide: null, lastFallCycle: 0 });
  assert.equal(show.teamBuff, null);
  assert.equal(show.lastFall, null);
  assert.equal(show.liveWinnings, 0);
  assert.deepEqual(show.handledDeaths, [], 'no deaths have been settled yet');

  // Stats are not reset; only placement changes.
  assert.equal(started.units.find((u) => u.id === 'hero')?.hp, 77);
  assert.equal(started.units.find((u) => u.id === 'hero')?.shield, 9);

  // One new start log line, newest first, still capped at 14.
  assert.equal(started.logs.length, 14);
  assert.equal(started.logs[0].id, 'log_show_start');
  assert.equal(started.logs[0].turn, 1);
  assert.match(started.logs[0].text, /gates open/i);
  assert.equal(started.logs.filter((entry) => entry.id.startsWith('log_show_start')).length, 1);
}],
  ['formation uses deterministic float coordinates, bounds, facing, and leaves the dead alone', () => {
  const campaign = makeCampaign();
  const houseSpecs: Array<[string, number, number]> = [
    ['h1', 2, 1],
    ['h2', 1, 1],
    ['h3', 1, 3],
    ['h4', 3, 3],
    ['h5', 1, 1],
  ];
  const house = houseSpecs.map(([id, x, y]) => makeUnit(id, 'player', { x, y, hp: 10 }));
  const deadHouse = makeUnit('dead_house', 'player', { x: 4, y: 0, hp: 0, maxHp: 10 });
  const enemies = [
    makeUnit('e1', 'enemy', { x: 4, y: 2, hp: 10 }),
    makeUnit('e2', 'enemy', { x: 4, y: 1, hp: 10 }),
    makeUnit('e3', 'enemy', { x: 5, y: 2, hp: 10 }),
  ];
  const original = [...house, deadHouse, ...enemies].map((u) => ({ ...u }));
  const started = startWith(campaign, [...house, deadHouse, ...enemies]);

  const sortedHouse = [...house].sort(
    (a, b) => a.y - b.y || a.x - b.x || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  );
  sortedHouse.forEach((spec, i) => {
    const unit = started.units.find((u) => u.id === spec.id)!;
    assert.equal(unit.x, 0.65 + (i % 2) * 0.55, `${spec.id} x`);
    assert.equal(unit.y, 0.65 + (i + 0.5) * (2.7 / 5), `${spec.id} y`);
    assert.equal(unit.facing, 'right');
    assert.ok(unit.x >= 0.35 && unit.x <= 4.65 && unit.y >= 0.35 && unit.y <= 3.65);
  });
  const sortedEnemies = [...enemies].sort(
    (a, b) => a.y - b.y || a.x - b.x || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  );
  sortedEnemies.forEach((spec, i) => {
    const unit = started.units.find((u) => u.id === spec.id)!;
    assert.equal(unit.x, 4.35 - (i % 2) * 0.55, `${spec.id} x`);
    assert.equal(unit.y, 0.65 + (i + 0.5) * (2.7 / 3), `${spec.id} y`);
    assert.equal(unit.facing, 'left');
  });
  const dead = started.units.find((u) => u.id === 'dead_house')!;
  assert.deepEqual([dead.x, dead.y, dead.hp], [4, 0, 0], 'the dead keep their spot and stay dead');
  assert.equal(started.arenaShow!.fighters.dead_house, undefined);

  // Every living unit has a fighter state; original inputs were untouched.
  for (const unit of started.units.filter((u) => u.hp > 0)) {
    assert.ok(started.arenaShow!.fighters[unit.id], `${unit.id} has a fighter state`);
  }
  assert.equal(started.units.filter((u) => u.hp > 0).length, 8);
  for (let i = 0; i < original.length; i += 1) {
    const before = original[i];
    const after = [...house, deadHouse, ...enemies][i];
    assert.deepEqual(before, after, 'input units were not mutated by startArenaShow');
  }
}],
  ['burning_sand seeds one burning_oil hazard per oil_trench tile, sorted y then x', () => {
  const campaign = makeCampaign();
  const units = [makeUnit('hero', 'player'), makeUnit('enemy', 'enemy')];
  const base = makeCombat(campaign, units, { arenaStipulation: 'burning_sand' });
  const oilTiles = base.tiles
    .filter((tile) => tile.terrain === 'oil_trench')
    .slice()
    .sort((a, b) => a.y - b.y || a.x - b.x);
  assert.ok(oilTiles.length >= 2, 'the arena map has oil trenches');

  const started = startArenaShow(base, campaign);
  const hazards = started.arenaShow!.hazards;
  assert.equal(hazards.length, oilTiles.length);
  hazards.forEach((hazard, i) => {
    assert.equal(hazard.id, `show_hazard_oil_${oilTiles[i].x}_${oilTiles[i].y}`);
    assert.equal(hazard.kind, 'burning_oil');
    assert.equal(hazard.x, oilTiles[i].x);
    assert.equal(hazard.y, oilTiles[i].y);
    assert.equal(hazard.radius, 0.72);
    assert.equal(hazard.nextTickAtMs, 900 + i * 137);
    assert.equal(hazard.expiresAtMs, 0);
    assert.equal(hazard.damage, 5);
  });

  for (const stipulation of [undefined, 'no_quarter', 'beast_gate'] as const) {
    const other = startArenaShow(
      makeCombat(campaign, units, stipulation ? { arenaStipulation: stipulation } : {}),
      campaign
    );
    assert.deepEqual(other.arenaShow!.hazards, [], `${String(stipulation)} has no hazards`);
  }
}],
  ['beast heuristics cover all three detection routes and the documented numbers', () => {
  const archetypeBeast = buildArenaShowFighterState(
    makeUnit('e1', 'enemy', { beastArchetype: 'dire_wolf', name: 'Something' })
  );
  assert.deepEqual(
    [archetypeBeast.attackStyle, archetypeBeast.attackRange, archetypeBeast.attackIntervalMs, archetypeBeast.moveSpeed, archetypeBeast.specialEvery, archetypeBeast.weaponLabel],
    ['claw', 0.95, 950, 2.1, 3, 'Fangs & Barding']
  );
  assert.equal(archetypeBeast.specialElement, 'physical');
  assert.deepEqual(
    [archetypeBeast.cooldownMs, archetypeBeast.attacksMade, archetypeBeast.targetId, archetypeBeast.stunnedMs, archetypeBeast.hasteMs, archetypeBeast.damageMultiplier],
    [0, 0, null, 0, 0, 1]
  );

  const petBeast = buildArenaShowFighterState(
    makeUnit('pet_murder_chicken', 'player', { roleTag: 'Venatio Companion', name: 'Murder Chicken' })
  );
  assert.equal(petBeast.attackStyle, 'claw');
  assert.equal(petBeast.weaponLabel, 'Spurs & Beak');

  const keywordBeast = buildArenaShowFighterState(
    makeUnit('e2', 'enemy', { roleTag: 'Venatio Wild Lion', name: 'Caspian Arena Lion' })
  );
  assert.equal(keywordBeast.attackStyle, 'claw');
  assert.equal(keywordBeast.weaponLabel, 'Claws & Barding');
  assert.equal(keywordBeast.attackRange, 0.95);

  const hound = buildArenaShowFighterState(
    makeUnit('x', 'enemy', { name: 'Household Hound' })
  );
  assert.equal(hound.weaponLabel, 'Fangs & Barding');

  // An existing non-physical damaging ability becomes the beast's special.
  const elemental = buildArenaShowFighterState(
    makeUnit('e3', 'enemy', { beastArchetype: 'arena_lion', abilityIds: ['cryo_sanction', 'beast_firebreath'] })
  );
  assert.equal(elemental.specialElement, 'cryo');
}],
  ['humanoid heuristics follow the §1.2 table (weapons, ranges, intervals, speeds, casters)', () => {
  const table: Array<[string, string, number, number, number, string]> = [
    ['retiarius', 'thrust', 1.45, 1200, 1.55, 'Energy Trident'],
    ['murmillo', 'slash', 1.05, 1100, 1.35, 'Gladius & Scutum'],
    ['praetorian', 'slash', 1.05, 1200, 1.3, 'Gladius & Scutum'],
    ['barbarian_warlord', 'cleave', 1.15, 1350, 1.25, 'Barbed Axe'],
    ['barbarian_raider', 'slash', 1.05, 1150, 1.5, 'Barbed Axe'],
    ['sovereign', 'slash', 1.05, 1050, 1.5, 'Gladius & Scutum'],
    ['infiltrator', 'thrust', 1.35, 1150, 1.65, 'Stiletto'],
    ['examinator', 'cleave', 1.2, 1300, 1.2, 'Poleaxe'],
    ['sentinel', 'slash', 1.05, 1200, 1.3, 'Gladius & Scutum'],
    ['justiciar', 'cleave', 1.2, 1300, 1.25, 'Poleaxe'],
    ['logician', 'cast', 2.15, 1450, 1.2, 'Gilded Staff'],
  ];
  for (const [archetype, style, range, interval, speed, weapon] of table) {
    const fighter = buildArenaShowFighterState(
      makeUnit(`unit_${archetype}`, 'player', { visualArchetype: archetype })
    );
    assert.equal(fighter.attackStyle, style, `${archetype} style`);
    assert.equal(fighter.attackRange, range, `${archetype} range`);
    assert.equal(fighter.attackIntervalMs, interval, `${archetype} interval`);
    assert.equal(fighter.moveSpeed, speed, `${archetype} speed`);
    assert.equal(fighter.weaponLabel, weapon, `${archetype} weapon`);
    assert.equal(
      fighter.specialEvery,
      style === 'cast' || archetype === 'examinator' ? 3 : 4,
      `${archetype} special cadence`
    );
  }

  // Unknown visual archetypes fall to the sentinel/default line.
  const unknownVisual = buildArenaShowFighterState(
    makeUnit('e9', 'enemy', { visualArchetype: 'dragon_turret' })
  );
  assert.deepEqual(
    [unknownVisual.attackStyle, unknownVisual.attackRange, unknownVisual.attackIntervalMs, unknownVisual.moveSpeed, unknownVisual.weaponLabel],
    ['slash', 1.05, 1200, 1.3, 'Gladius & Scutum']
  );

  // Known casters default to volt; examinator keeps its cleave but casts volt specials.
  const logician = buildArenaShowFighterState(makeUnit('c', 'player', { visualArchetype: 'logician' }));
  assert.equal(logician.specialElement, 'volt');
  const examinator = buildArenaShowFighterState(makeUnit('e', 'enemy', { visualArchetype: 'examinator' }));
  assert.equal(examinator.specialElement, 'volt');
  assert.equal(examinator.attackStyle, 'cleave');

  // Id/hero detection without a visual archetype still maps to the hero line.
  const heroById = buildArenaShowFighterState(makeUnit('hero', 'player'));
  assert.equal(heroById.weaponLabel, 'Gladius & Scutum');
  assert.equal(heroById.attackIntervalMs, 1050);
  assert.equal(heroById.moveSpeed, 1.5);
}],
  ['ability fallback: no visualArchetype + ranged ability → cast; melee → slash; first non-physical element wins', () => {
  const ranged = buildArenaShowFighterState(
    makeUnit('mystery_1', 'enemy', { abilityIds: ['cryo_sanction'] })
  );
  assert.deepEqual(
    [ranged.attackStyle, ranged.attackRange, ranged.attackIntervalMs, ranged.moveSpeed, ranged.weaponLabel, ranged.specialEvery, ranged.specialElement],
    ['cast', 2.15, 1450, 1.2, 'Gilded Staff', 3, 'cryo']
  );

  const meleeAbility = buildArenaShowFighterState(
    makeUnit('mystery_2', 'enemy', { abilityIds: ['beast_maul'] })
  );
  // beast_maul is range 1 → no ranged ability → slash defaults.
  assert.equal(meleeAbility.attackStyle, 'slash');
  assert.equal(meleeAbility.attackRange, 1.05);
  assert.equal(meleeAbility.attackIntervalMs, 1200);
  assert.equal(meleeAbility.specialEvery, 4);
  assert.equal(meleeAbility.specialElement, 'physical');

  const physicalOnly = buildArenaShowFighterState(
    makeUnit('mystery_3', 'enemy', { abilityIds: ['bolter_shot'] })
  );
  assert.equal(physicalOnly.attackStyle, 'cast');
  assert.equal(physicalOnly.specialElement, 'physical');
  assert.equal(physicalOnly.specialEvery, 3);

  const shieldOnly = buildArenaShowFighterState(
    makeUnit('mystery_4', 'enemy', { abilityIds: ['praetorian_ward'] })
  );
  assert.equal(shieldOnly.attackStyle, 'slash', 'a non-damaging ability does not make a caster');

  // Every produced style stays inside the union.
  const styles = new Set(['slash', 'thrust', 'cleave', 'slam', 'claw', 'bite', 'bolt', 'cast']);
  for (const unit of [
    makeUnit('a', 'player', { visualArchetype: 'retiarius' }),
    makeUnit('b', 'player', { beastArchetype: 'arena_lion' }),
    makeUnit('c', 'player', { abilityIds: ['cryo_sanction'] }),
  ]) {
    assert.ok(styles.has(buildArenaShowFighterState(unit).attackStyle));
  }
}],
  ['startArenaShow tolerates partial/corrupt input and returns finite values', () => {
  const campaign = makeCampaign();
  // A side-less card is refused rather than thrown.
  const empty = { ...makeCombat(campaign, []), units: undefined as unknown as CombatUnit[] };
  assert.equal(startArenaShow(empty, campaign), empty);

  const messy = makeCombat(campaign, [
    makeUnit('hero', 'player', { x: NaN, y: Infinity, hp: 50 }),
    makeUnit('enemy', 'enemy', { x: 3, y: 2, hp: 40 }),
    { ...makeUnit('ghost', 'enemy'), hp: NaN, x: NaN },
  ]);
  const started = startArenaShow(messy, campaign);
  assert.ok(started.arenaShow);
  assertFiniteDeep(started.arenaShow);
  assertFiniteDeep(started.units);
  // NaN hp is not alive and gets no fighter state.
  assert.equal(started.arenaShow!.fighters.ghost, undefined);
  assert.equal(started.units.find((u) => u.id === 'ghost')?.hp, 0);
}],
  ['advanceArenaShow is a no-op for invalid dt, legacy cards, terminal phases and finished shows', () => {
  const campaign = makeCampaign();
  const started = startWith(campaign, [
    makeUnit('hero', 'player'),
    makeUnit('enemy', 'enemy'),
  ]);
  const snapshot = clone(started);

  for (const dt of [0, -1, -0.0001, NaN, Infinity, -Infinity, undefined as unknown as number, '50' as unknown as number]) {
    const result = advanceArenaShow(campaign, started, dt);
    assert.equal(result.campaign, campaign, `dt ${String(dt)} keeps campaign ref`);
    assert.equal(result.combat, started, `dt ${String(dt)} keeps combat ref`);
    assert.deepEqual(result.events, []);
    assert.deepEqual(result.messages, []);
  }
  assert.deepEqual(started, snapshot, 'invalid calls never mutate combat');

  const legacy = makeCombat(campaign, [makeUnit('hero', 'player'), makeUnit('enemy', 'enemy')]);
  const legacyResult = advanceArenaShow(campaign, legacy, 100);
  assert.equal(legacyResult.combat, legacy);
  assert.equal(legacyResult.campaign, campaign);
  assert.deepEqual(legacyResult.events, []);

  const terminal = { ...started, phase: 'defeat' as const };
  const terminalResult = advanceArenaShow(campaign, terminal, 100);
  assert.equal(terminalResult.combat, terminal);
  assert.deepEqual(terminalResult.events, []);

  const finished = withRuntime(started, { finished: true });
  const finishedResult = advanceArenaShow(campaign, finished, 100);
  assert.equal(finishedResult.combat, finished);
  assert.deepEqual(finishedResult.events, []);
}],
  ['advanceArenaShow caps a call at 2000 ms, allows a final partial step, and maps 8 s show turns', () => {
  const campaign = makeCampaign();
  const house = makeUnit('hero', 'player', {
    visualArchetype: 'murmillo',
    hp: 1_000_000,
    maxHp: 1_000_000,
    attack: 1,
    armor: 1000,
  });
  const enemy = makeUnit('enemy', 'enemy', {
    visualArchetype: 'murmillo',
    hp: 1_000_000,
    maxHp: 1_000_000,
    attack: 1,
    armor: 1000,
  });
  let combat = startWith(campaign, [house, enemy]);

  const first = advanceArenaShow(campaign, combat, 10_000);
  assert.ok(!first.combat.arenaShow!.finished, 'the tanks survive');
  assert.equal(first.combat.arenaShow!.elapsedMs, 2000, 'capped at 2000 ms');
  assert.equal(first.combat.turn, 1);

  const second = advanceArenaShow(first.campaign, first.combat, 2500);
  assert.equal(second.combat.arenaShow!.elapsedMs, 4000, 'each call caps at 2000 ms');
  const third = advanceArenaShow(second.campaign, second.combat, 2000);
  assert.equal(third.combat.arenaShow!.elapsedMs, 6000);
  assert.equal(third.combat.turn, 1);
  const fourth = advanceArenaShow(third.campaign, third.combat, 2000);
  assert.equal(fourth.combat.arenaShow!.elapsedMs, 8000);
  assert.equal(fourth.combat.turn, 2, 'turn = 1 + floor(8000 / 8000)');
  assert.equal(fourth.combat.arenaShow!.finished, false);

  const fifth = advanceArenaShow(fourth.campaign, fourth.combat, 75);
  assert.equal(fifth.combat.arenaShow!.elapsedMs, 8075, 'final partial step allowed');
  assert.equal(fifth.combat.turn, 2);
  combat = fifth.combat;
  assert.equal(combat.arenaShow!.finished, false);
}],
  ['the show auto-resolves to victory with no AP, no input and no move events', () => {
  const campaign = makeCampaign();
  const house = makeUnit('hero', 'player', {
    visualArchetype: 'sovereign',
    hp: 100,
    maxHp: 100,
    attack: 50,
    armor: 2,
    ap: 0,
    maxAp: 0,
    hasMoved: true,
  });
  const enemy = makeUnit('enemy', 'enemy', {
    visualArchetype: 'murmillo',
    hp: 20,
    maxHp: 20,
    attack: 1,
    armor: 0,
  });
  let combat = startWith(campaign, [house, enemy]);
  combat = position(combat, { hero: { x: 1, y: 2 }, enemy: { x: 1.9, y: 2 } });

  const result = runShow(campaign, combat, 200, 50);
  const final = result.combat;
  assert.equal(final.phase, 'victory');
  assert.equal(final.arenaShow!.finished, true);
  assert.ok(result.calls > 0 && result.calls < 50);
  assert.equal(final.units.find((u) => u.id === 'enemy')!.hp, 0);
  assert.equal(final.enemiesDefeated, 1);
  const kinds = new Set(result.events.map((event) => event.kind));
  assert.ok(kinds.has('attack'));
  assert.ok(kinds.has('hit'));
  assert.ok(kinds.has('defeat'));
  const defeatEvent = result.events.find((event) => event.kind === 'defeat' && event.unitId === 'enemy')!;
  assert.ok(defeatEvent);
  assert.equal(defeatEvent.attackerId, 'hero');
  assert.equal(defeatEvent.attackStyle, 'slash');
  assert.equal(defeatEvent.isRanged, false);
  assert.ok(defeatEvent.strikeId, 'strike-caused defeat carries its strike id');
  assert.ok(
    result.events.some((event) => event.kind === 'attack' && event.strikeId === defeatEvent.strikeId),
    'the defeat correlates with the attack wind-up'
  );
  assert.equal(kinds.has('move'), false, 'movement never emits per-tick events');
  assert.match(final.logs[0].text, /victory/i);
  assert.deepEqual(final.arenaShow!.pendingStrikes, []);
  assert.equal(final.arenaShow!.teamBuff, null);
  assertFiniteDeep(final);
}],
  ['the show auto-resolves to defeat when the house falls', () => {
  const campaign = makeCampaign();
  const house = makeUnit('hero', 'player', {
    visualArchetype: 'murmillo',
    hp: 3,
    maxHp: 3,
    attack: 1,
    armor: 0,
  });
  const enemy = makeUnit('enemy', 'enemy', {
    visualArchetype: 'murmillo',
    hp: 300,
    maxHp: 300,
    attack: 60,
    armor: 0,
  });
  let combat = startWith(campaign, [house, enemy]);
  combat = position(combat, { hero: { x: 2, y: 2 }, enemy: { x: 2.9, y: 2 } });
  combat = freezeFighter(combat, 'hero');

  const result = runShow(campaign, combat, 200, 50);
  assert.equal(result.combat.phase, 'defeat');
  assert.equal(result.combat.arenaShow!.finished, true);
  assert.equal(result.combat.enemiesDefeated, 0);
  assert.match(result.combat.logs[0].text, /defeat/i);
  assert.ok(result.events.some((event) => event.kind === 'defeat' && event.unitId === 'hero'));
  assert.equal(result.combat.arenaShow!.lastFall?.side, 'house');
  assert.deepEqual(result.combat.arenaShow!.pendingStrikes, []);
}],
  ['melee attacks resolve on the slash contact key (+260 ms), only when due, and use the documented label/formula', () => {
  const campaign = makeCampaign();
  const house = makeUnit('hero', 'player', {
    visualArchetype: 'murmillo',
    hp: 200,
    maxHp: 200,
    attack: 20,
    armor: 0,
  });
  const enemy = makeUnit('enemy', 'enemy', {
    visualArchetype: 'murmillo',
    hp: 200,
    maxHp: 200,
    attack: 0,
    armor: 3,
  });
  let combat = startWith(campaign, [house, enemy]);
  combat = position(combat, { hero: { x: 2, y: 2 }, enemy: { x: 2.9, y: 2 } });
  combat = freezeFighter(combat, 'enemy');

  const windup = advanceArenaShow(campaign, combat, 50);
  assert.equal(windup.combat.arenaShow!.elapsedMs, 50);
  assert.equal(windup.events.length, 1, 'only the attacker acts (enemy is frozen)');
  const attackEvent = windup.events[0];
  assert.equal(attackEvent.kind, 'attack');
  assert.equal(attackEvent.unitId, 'hero');
  assert.equal(attackEvent.targetUnitId, 'enemy');
  assert.equal(attackEvent.element, 'physical');
  assert.equal(attackEvent.label, '1 Gladius & Scutum slash');
  assert.equal(attackEvent.isAoE, false);
  assert.equal(attackEvent.attackerId, 'hero');
  assert.equal(attackEvent.strikeId, 'show_strike_1');
  assert.equal(attackEvent.isRanged, false);
  assert.equal(attackEvent.attackStyle, 'slash');
  assert.deepEqual([attackEvent.fromX, attackEvent.fromY, attackEvent.toX, attackEvent.toY], [2, 2, 2.9, 2]);

  const strike = windup.combat.arenaShow!.pendingStrikes[0];
  assert.ok(strike);
  assert.equal(strike.id, 'show_strike_1');
  assert.equal(strike.attackerId, 'hero');
  assert.equal(strike.targetId, 'enemy');
  assert.equal(strike.dueAtMs, 310);
  assert.equal(strike.isRanged, false);
  assert.equal(strike.isHeavy, false);
  assert.equal(strike.isSpecial, false);
  assert.equal(strike.style, 'slash');
  assert.equal(strike.targetX, 2.9);
  assert.equal(strike.targetY, 2);
  assert.equal(attackEvent.strikeId, strike.id, 'attack event correlates with its pending strike');
  const damage = expectedDamage(house, enemy, { attacksMade: 1 });
  assert.equal(strike.damage, damage);
  assert.equal(windup.combat.arenaShow!.fighters.hero.attacksMade, 1);
  assert.equal(windup.combat.arenaShow!.fighters.hero.cooldownMs, 1100);
  assert.equal(windup.combat.arenaShow!.sequence, 1);

  // Not yet due: 260 ms more would be due, so stop at 200 ms of extra time.
  const early = advanceArenaShow(windup.campaign, windup.combat, 200);
  assert.equal(early.combat.arenaShow!.pendingStrikes.length, 1);
  assert.deepEqual(early.events, []);
  assert.equal(early.combat.units.find((u) => u.id === 'enemy')!.hp, 200);

  const landing = advanceArenaShow(early.campaign, early.combat, 60);
  assert.equal(landing.combat.arenaShow!.elapsedMs, 310);
  assert.equal(landing.combat.arenaShow!.pendingStrikes.length, 0);
  assert.equal(landing.events.length, 1);
  const hit = landing.events[0];
  assert.equal(hit.kind, 'hit');
  assert.equal(hit.unitId, 'enemy');
  assert.equal(hit.targetUnitId, 'enemy');
  assert.equal(hit.element, 'physical');
  assert.equal(hit.damage, damage);
  assert.equal(hit.shieldDamage, 0);
  assert.equal(hit.label, attackEvent.label);
  assert.equal(hit.defeated, false);
  assert.equal(hit.appliedPrime, undefined);
  assert.equal(hit.isAoE, false);
  assert.equal(hit.attackerId, 'hero');
  assert.equal(hit.strikeId, 'show_strike_1');
  assert.equal(hit.attackStyle, 'slash');
  assert.equal(hit.isRanged, false);
  assert.deepEqual([hit.fromX, hit.fromY, hit.toX, hit.toY], [2, 2, 2.9, 2]);
  assert.equal(landing.combat.units.find((u) => u.id === 'enemy')!.hp, 200 - damage);
  assert.equal(landing.combat.units.find((u) => u.id === 'enemy')!.prime, null);
  assert.equal(landing.combat.combosTriggered, 0);
}],
  ['the fourth humanoid attack is a heavy elemental power strike on the same slash contact key with ×1.35 cooldown', () => {
  const campaign = makeCampaign();
  const house = makeUnit('hero', 'player', {
    visualArchetype: 'murmillo',
    hp: 200,
    maxHp: 200,
    attack: 20,
    armor: 0,
    abilityIds: ['cryo_sanction'],
  });
  const enemy = makeUnit('enemy', 'enemy', {
    visualArchetype: 'murmillo',
    hp: 300,
    maxHp: 300,
    attack: 0,
    armor: 0,
  });
  let combat = startWith(campaign, [house, enemy]);
  combat = position(combat, { hero: { x: 2, y: 2 }, enemy: { x: 2.9, y: 2 } });
  combat = freezeFighter(combat, 'enemy');
  combat = withFighter(combat, 'hero', { attacksMade: 3 });

  const windup = advanceArenaShow(campaign, combat, 50);
  assert.equal(windup.events.length, 1);
  const event = windup.events[0];
  assert.equal(event.kind, 'attack');
  assert.equal(event.element, 'cryo');
  assert.equal(event.label, '4 Gladius & Scutum slash — power strike');
  assert.equal(event.isAoE, true);

  const strike = windup.combat.arenaShow!.pendingStrikes[0];
  assert.equal(strike.dueAtMs, 310);
  assert.equal(strike.isHeavy, true);
  assert.equal(strike.isSpecial, true);
  assert.equal(strike.isRanged, false);
  assert.equal(strike.element, 'cryo');
  assert.equal(strike.damage, expectedDamage(house, enemy, { attacksMade: 4, special: true }));
  assert.equal(windup.combat.arenaShow!.fighters.hero.cooldownMs, Math.round(1100 * 1.35));
  assert.equal(windup.combat.arenaShow!.fighters.hero.attacksMade, 4);

  const landing = advanceArenaShow(windup.campaign, windup.combat, 260);
  const hit = landing.events.find((e) => e.kind === 'hit')!;
  assert.ok(hit);
  assert.equal(hit.element, 'cryo');
  assert.equal(hit.damage, strike.damage);
  assert.equal(hit.isAoE, true);
  assert.equal(hit.appliedPrime, 'frosted');
  assert.equal(hit.label, '4 Gladius & Scutum slash — power strike');
  assert.equal(landing.combat.units.find((u) => u.id === 'enemy')!.prime, 'frosted');
  assert.equal(landing.combat.combosTriggered, 0);
  assert.match(landing.combat.logs.map((l) => l.text).join('\n'), /power strike/i);
}],
  ['caster basics use their element, cast at range on the cast contact key (+322.4 ms) and specialEvery 3', () => {
  const campaign = makeCampaign();
  const house = makeUnit('hero', 'player', {
    visualArchetype: 'logician',
    hp: 200,
    maxHp: 200,
    attack: 15,
    armor: 0,
  });
  const enemy = makeUnit('enemy', 'enemy', {
    visualArchetype: 'murmillo',
    hp: 300,
    maxHp: 300,
    attack: 0,
    armor: 0,
  });
  let combat = startWith(campaign, [house, enemy]);
  combat = position(combat, { hero: { x: 2, y: 2 }, enemy: { x: 3.9, y: 2 } });
  combat = freezeFighter(combat, 'enemy');

  const windup = advanceArenaShow(campaign, combat, 50);
  assert.equal(windup.events.length, 1);
  assert.equal(windup.events[0].kind, 'attack');
  assert.equal(windup.events[0].element, 'volt', 'caster basics are elemental, not physical');
  assert.equal(windup.events[0].label, '1 Gilded Staff cast');
  assert.equal(windup.events[0].isRanged, true);
  assert.equal(windup.events[0].attackStyle, 'cast');
  assert.equal(windup.events[0].strikeId, 'show_strike_1');
  assert.equal(windup.events[0].attackerId, 'hero');
  const strike = windup.combat.arenaShow!.pendingStrikes[0];
  assert.equal(strike.isRanged, true);
  assert.equal(strike.style, 'cast');
  assert.equal(strike.dueAtMs, 372.4);
  assert.equal(strike.isHeavy, false);
  assert.equal(strike.element, 'volt');
  assert.equal(windup.combat.arenaShow!.fighters.hero.cooldownMs, 1450);
  assert.equal(windup.combat.arenaShow!.fighters.hero.specialEvery, 3);

  const landing = advanceArenaShow(windup.campaign, windup.combat, 330);
  assert.equal(landing.combat.arenaShow!.elapsedMs, 380);
  const hit = landing.events.find((e) => e.kind === 'hit')!;
  assert.ok(hit);
  assert.equal(hit.element, 'volt');
  assert.equal(hit.appliedPrime, 'charged');
  assert.equal(hit.attackerId, 'hero');
  assert.equal(hit.strikeId, 'show_strike_1');
  assert.equal(hit.attackStyle, 'cast');
  assert.equal(hit.isRanged, true);
  assert.equal(landing.combat.units.find((u) => u.id === 'enemy')!.prime, 'charged');
}],
  ['an out-of-range fighter walks toward its target, taking the moveSpeed × dt step and clamping to the field', () => {
  const campaign = makeCampaign();
  const house = makeUnit('hero', 'player', { visualArchetype: 'murmillo', hp: 200, attack: 1 });
  const enemy = makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo', hp: 200, attack: 1 });
  let combat = startWith(campaign, [house, enemy]);
  combat = position(combat, { hero: { x: 0.5, y: 2 }, enemy: { x: 4.5, y: 2 } });
  combat = freezeFighter(combat, 'enemy');

  const step = advanceArenaShow(campaign, combat, 50);
  const moved = step.combat.units.find((u) => u.id === 'hero')!;
  assert.ok(Math.abs(moved.x - (0.5 + 1.35 * 0.05)) < 1e-12, `moved x ${moved.x}`);
  assert.equal(moved.y, 2);
  assert.equal(moved.facing, 'right');
  assert.deepEqual(step.events, [], 'movement emits no events');
  assert.equal(step.combat.arenaShow!.fighters.hero.attacksMade, 0);

  // Bounds: a huge speed cannot escape the field.
  const speedy = withFighter(step.combat, 'hero', { moveSpeed: 1000 });
  const far = advanceArenaShow(step.campaign, speedy, 50);
  const bounded = far.combat.units.find((u) => u.id === 'hero')!;
  assert.ok(bounded.x <= 4.65 && bounded.x >= 0.35);
  assert.ok(bounded.y <= 3.65 && bounded.y >= 0.35);
  assertFiniteDeep(far.combat);
}],
  ['primes apply only on un-comboed elemental strikes; physical strikes apply none', () => {
  const campaign = makeCampaign();
  // Pyro special (4th attack) on an unprimed target.
  let combat = duel(campaign, { abilityIds: ['promethium_igniter'] }, { hp: 300, maxHp: 300 }, {});
  combat = freezeFighter(combat, 'enemy');
  combat = withFighter(combat, 'hero', { attacksMade: 3 });
  const windup = advanceArenaShow(campaign, combat, 50);
  const landing = advanceArenaShow(windup.campaign, windup.combat, 290);
  const hit = landing.events.find((e) => e.kind === 'hit')!;
  assert.equal(hit.element, 'pyro');
  assert.equal(hit.appliedPrime, 'oiled');
  assert.equal(landing.combat.units.find((u) => u.id === 'enemy')!.prime, 'oiled');
  assert.equal(landing.combat.combosTriggered, 0);

  // A physical basic does not apply a prime and leaves an existing prime alone.
  let plain = duel(campaign, { abilityIds: [] }, { hp: 300, maxHp: 300, prime: 'frosted' }, {});
  plain = freezeFighter(plain, 'enemy');
  const plainResult = advanceArenaShow(campaign, plain, 50);
  const plainDelivery = advanceArenaShow(plainResult.campaign, plainResult.combat, 260);
  const plainHit = plainDelivery.events.find((e) => e.kind === 'hit')!;
  assert.equal(plainHit.element, 'physical');
  assert.equal(plainHit.appliedPrime, undefined);
  assert.equal(plainDelivery.combat.units.find((u) => u.id === 'enemy')!.prime, 'frosted');
}],
  ['thermal shatter consumes the prime, multiplies final damage by 1.8, emits combo, and counts combosTriggered', () => {
  const campaign = makeCampaign();
  const house = makeUnit('hero', 'player', {
    visualArchetype: 'sentinel',
    hp: 300,
    maxHp: 300,
    attack: 20,
    armor: 0,
    abilityIds: ['promethium_igniter'],
  });
  const enemy = makeUnit('enemy', 'enemy', {
    visualArchetype: 'murmillo',
    hp: 500,
    maxHp: 500,
    attack: 0,
    armor: 4,
    prime: 'frosted',
  });
  let combat = startWith(campaign, [house, enemy]);
  combat = position(combat, { hero: { x: 2, y: 2 }, enemy: { x: 2.9, y: 2 } });
  combat = freezeFighter(combat, 'enemy');
  combat = withFighter(combat, 'hero', { attacksMade: 3 });

  const windup = advanceArenaShow(campaign, combat, 50);
  const strike = windup.combat.arenaShow!.pendingStrikes[0];
  assert.equal(strike.element, 'pyro');
  assert.equal(strike.isHeavy, true);
  const expected = Math.round(strike.damage * 1.8);

  const landing = advanceArenaShow(windup.campaign, windup.combat, 290);
  assert.equal(landing.events.length, 2, 'hit then combo');
  const [hit, combo] = landing.events;
  assert.equal(hit.kind, 'hit');
  assert.equal(hit.damage, expected);
  assert.equal(hit.shieldDamage, 0);
  assert.equal(hit.defeated, false);
  assert.equal(hit.appliedPrime, undefined, 'a combo consumes rather than applies the prime');
  assert.equal(combo.kind, 'combo');
  assert.equal(combo.unitId, 'hero');
  assert.equal(combo.targetUnitId, 'enemy');
  assert.equal(combo.comboId, 'thermal_shatter');
  assert.equal(combo.element, 'pyro');
  assert.equal(combo.label, 'THERMAL SHATTER');
  assert.equal(combo.damage, expected);
  assert.equal(combo.fromX, 2);
  assert.equal(combo.fromY, 2);
  assert.equal(combo.toX, 2.9);
  assert.equal(combo.toY, 2);
  assert.equal(hit.attackerId, 'hero');
  assert.equal(hit.strikeId, 'show_strike_1');
  assert.equal(hit.attackStyle, 'slash');
  assert.equal(hit.isRanged, false);
  assert.equal(combo.attackerId, 'hero');
  assert.equal(combo.strikeId, 'show_strike_1');
  assert.equal(combo.attackStyle, 'slash');
  assert.equal(combo.isRanged, false);

  assert.equal(landing.combat.units.find((u) => u.id === 'enemy')!.hp, 500 - expected);
  assert.equal(landing.combat.units.find((u) => u.id === 'enemy')!.prime, null);
  assert.equal(landing.combat.combosTriggered, 1);
  assert.match(landing.combat.logs.map((l) => l.text).join('\n'), /THERMAL SHATTER/);
}],
  ['superconduct stuns the target for 1200 ms and emits stunApplied', () => {
  const campaign = makeCampaign();
  let combat = duel(
    campaign,
    { visualArchetype: 'sentinel', abilityIds: ['beast_swoop'] },
    { hp: 500, maxHp: 500, prime: 'frosted', armor: 0 },
    {}
  );
  // Freeze the target with a huge cooldown (not a stun) so superconduct's 1200 ms is observable.
  combat = freezeFighter(combat, 'enemy');
  combat = withFighter(combat, 'hero', { attacksMade: 3 });

  const windup = advanceArenaShow(campaign, combat, 50);
  assert.equal(windup.combat.arenaShow!.pendingStrikes[0].element, 'volt');
  const landing = advanceArenaShow(windup.campaign, windup.combat, 290);
  const combo = landing.events.find((e) => e.kind === 'combo')!;
  assert.ok(combo);
  assert.equal(combo.comboId, 'superconduct');
  assert.equal(combo.stunApplied, true);
  assert.equal(landing.combat.units.find((u) => u.id === 'enemy')!.prime, null);
  assert.equal(landing.combat.arenaShow!.fighters.enemy.stunnedMs, 1200);

  const after = advanceArenaShow(landing.campaign, landing.combat, 50);
  assert.equal(after.combat.arenaShow!.fighters.enemy.stunnedMs, 1150);
  // The stunned target cannot attack.
  const enemy = after.combat.units.find((u) => u.id === 'enemy')!;
  assert.equal(enemy.hp, 500 - Math.round(windup.combat.arenaShow!.pendingStrikes[0].damage * 1.45));
}],
  ['overload splashes 8 shield-then-HP damage to other enemies within 0.9, kills can pay a live ticket', () => {
  const campaign = makeCampaign(1000);
  const house = makeUnit('hero', 'player', {
    visualArchetype: 'sentinel',
    hp: 300,
    maxHp: 300,
    attack: 20,
    armor: 0,
    abilityIds: ['beast_swoop'],
  });
  const target = makeUnit('enemy_a', 'enemy', {
    visualArchetype: 'murmillo',
    hp: 200,
    maxHp: 200,
    attack: 0,
    armor: 0,
    prime: 'oiled',
  });
  const splashVictim = makeUnit('enemy_b', 'enemy', {
    visualArchetype: 'murmillo',
    hp: 2,
    maxHp: 30,
    attack: 0,
    armor: 0,
  });
  const far = makeUnit('enemy_c', 'enemy', {
    visualArchetype: 'murmillo',
    hp: 30,
    maxHp: 30,
    shield: 5,
    attack: 0,
    armor: 0,
  });
  let combat = startWith(campaign, [house, target, splashVictim, far]);
  combat = position(combat, {
    hero: { x: 2, y: 2 },
    enemy_a: { x: 2.8, y: 2 },
    enemy_b: { x: 3.2, y: 2 },
    enemy_c: { x: 4.5, y: 2 },
  });
  for (const id of ['enemy_a', 'enemy_b', 'enemy_c']) {
    combat = freezeFighter(combat, id, { moveSpeed: 0, cooldownMs: 1_000_000_000 });
  }
  combat = withFighter(combat, 'hero', { attacksMade: 3 });

  const odds = liveBookOdds(combat).house;
  const placed = placeArenaShowLiveBet(campaign, combat, 'house', 50);
  assert.equal(placed.ok, true, placed.message);
  assert.equal(placed.campaign.dinarii, 950);
  combat = placed.combat;

  const windup = advanceArenaShow(placed.campaign, combat, 50);
  const strike = windup.combat.arenaShow!.pendingStrikes[0];
  assert.equal(strike.element, 'volt');
  assert.equal(strike.isHeavy, true);
  const landing = advanceArenaShow(windup.campaign, windup.combat, 290);

  const targetFinal = Math.round(strike.damage * 1.55);
  const kinds = landing.events.map((e) => e.kind);
  assert.deepEqual(kinds, ['hit', 'combo', 'hit', 'defeat'], 'target hit/combo, splash hit, splash defeat');

  const [hitA, combo, hitB, defeatB] = landing.events;
  assert.equal(hitA.unitId, 'enemy_a');
  assert.equal(hitA.damage, targetFinal);
  assert.equal(combo.comboId, 'overload');
  assert.equal(combo.label, 'OVERLOAD DETONATION');
  assert.equal(hitB.unitId, 'enemy_b');
  assert.equal(hitB.damage, 8);
  assert.equal(hitB.shieldDamage, 0);
  assert.equal(hitB.isAoE, true);
  assert.equal(hitB.isSplash, true);
  assert.equal(hitB.defeated, true);
  assert.equal(hitB.label, 'Overload splash');
  assert.equal(hitA.strikeId, strike.id);
  assert.equal(hitA.attackerId, 'hero');
  assert.equal(hitA.isRanged, false);
  assert.equal(hitB.strikeId, strike.id, 'splash hits keep their originating strike');
  assert.equal(hitB.attackerId, 'hero');
  assert.equal(hitB.attackStyle, 'slash');
  assert.equal(hitB.isRanged, false);
  assert.equal(defeatB.kind, 'defeat');
  assert.equal(defeatB.unitId, 'enemy_b');
  assert.equal(defeatB.element, 'volt');
  assert.equal(defeatB.attackerId, 'hero');
  assert.equal(defeatB.strikeId, strike.id);
  assert.equal(defeatB.attackStyle, 'slash');
  assert.equal(defeatB.isRanged, false);

  const after = landing.combat;
  assert.equal(after.units.find((u) => u.id === 'enemy_a')!.hp, 200 - targetFinal);
  assert.equal(after.units.find((u) => u.id === 'enemy_a')!.prime, null);
  assert.equal(after.units.find((u) => u.id === 'enemy_b')!.hp, 0);
  assert.equal(after.units.find((u) => u.id === 'enemy_c')!.shield, 5, 'a far enemy is untouched');
  assert.equal(after.units.find((u) => u.id === 'enemy_c')!.hp, 30);
  assert.equal(after.enemiesDefeated, 1);
  assert.equal(after.combosTriggered, 1);

  // The splash fall resolved the live market immediately (house ticket pays).
  const bet = after.arenaShow!.liveBets[0];
  const payout = Math.round(50 * odds);
  assert.equal(bet.settled, true);
  assert.equal(bet.won, true);
  assert.equal(bet.payout, payout);
  assert.equal(after.arenaShow!.liveWinnings, payout);
  assert.equal(landing.campaign.dinarii, 950 + payout);
  assert.deepEqual(landing.messages, [`The fall pays your live ticket: +${payout} DA.`]);
  assert.equal(after.arenaShow!.liveMarket.round, 1);
  assert.equal(after.arenaShow!.liveMarket.lastFallSide, 'house');
  assert.equal(after.arenaShow!.lastFall?.victimId, 'enemy_b');
  assert.equal(after.arenaShow!.lastFall?.side, 'enemy');
  assert.equal(after.arenaShow!.finished, false, 'two enemies still stand');
}],
  ['burning oil ticks on schedule, is absorbed by shield then HP, and emits attacker-less pyro hit events', () => {
  const campaign = makeCampaign();
  const house = makeUnit('hero', 'player', {
    visualArchetype: 'murmillo',
    hp: 100,
    maxHp: 100,
    shield: 3,
    attack: 0,
    armor: 0,
  });
  const enemy = makeUnit('enemy', 'enemy', {
    visualArchetype: 'murmillo',
    hp: 500,
    maxHp: 500,
    attack: 0,
    armor: 0,
  });
  let combat = startWith(campaign, [house, enemy], { arenaStipulation: 'burning_sand' });
  const hazards = combat.arenaShow!.hazards;
  assert.equal(hazards[0].x, 1);
  assert.equal(hazards[0].y, 1);
  combat = position(combat, { hero: { x: 1.05, y: 1.05 }, enemy: { x: 4.5, y: 3.5 } });
  combat = freezeFighter(combat, 'hero');
  combat = freezeFighter(combat, 'enemy');

  const tick = advanceArenaShow(campaign, combat, 900);
  assert.equal(tick.combat.arenaShow!.elapsedMs, 900);
  assert.equal(tick.combat.units.find((u) => u.id === 'hero')!.shield, 0);
  assert.equal(tick.combat.units.find((u) => u.id === 'hero')!.hp, 98);
  assert.equal(tick.combat.units.find((u) => u.id === 'enemy')!.hp, 500);
  const hit = tick.events.find((e) => e.kind === 'hit')!;
  assert.ok(hit);
  assert.equal(hit.unitId, 'hero');
  assert.equal(hit.targetUnitId, 'hero');
  assert.equal(hit.element, 'pyro');
  assert.equal(hit.damage, 5);
  assert.equal(hit.shieldDamage, 3);
  assert.equal(hit.label, 'Burning oil');
  assert.equal(hit.isAoE, true);
  assert.equal(hit.defeated, false);
  assert.deepEqual([hit.fromX, hit.fromY, hit.toX, hit.toY], [1, 1, 1.05, 1.05]);
  assert.equal(tick.combat.arenaShow!.hazards[0].nextTickAtMs, 1800);
  assert.equal(tick.combat.arenaShow!.hazards[1].nextTickAtMs, 1037, 'the second trench is untouched yet');
  assert.equal(tick.combat.units.find((u) => u.id === 'hero')!.prime, null, 'hazards do not prime');
  assert.equal(tick.combat.arenaShow!.finished, false);

  // next tick at 1800 on a later call
  const next = advanceArenaShow(tick.campaign, tick.combat, 1000);
  assert.equal(next.combat.units.find((u) => u.id === 'hero')!.hp, 93, 'second tick: 98 − 5');
  assert.equal(next.combat.arenaShow!.hazards[0].nextTickAtMs, 2700, 'the 1800 tick set now + 900');
}],
  ['hazards expire when now passes a non-zero expiresAtMs and a hazard that ends the show stops the clock', () => {
  const campaign = makeCampaign();
  const house = makeUnit('hero', 'player', { visualArchetype: 'murmillo', hp: 100, maxHp: 100, attack: 0 });
  const enemy = makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo', hp: 500, maxHp: 500, attack: 0 });
  let combat = startWith(campaign, [house, enemy], { arenaStipulation: 'burning_sand' });
  combat = position(combat, { hero: { x: 1.05, y: 1.05 }, enemy: { x: 4.5, y: 3.5 } });
  combat = freezeFighter(combat, 'hero');
  combat = freezeFighter(combat, 'enemy');
  combat = withHazards(
    combat,
    combat.arenaShow!.hazards.map((hazard) => ({ ...hazard, expiresAtMs: 1000 }))
  );

  const first = advanceArenaShow(campaign, combat, 900);
  assert.equal(first.combat.arenaShow!.hazards.length, 2, 'still alive at exactly expiry');
  assert.equal(first.combat.units.find((u) => u.id === 'hero')!.hp, 95);
  const second = advanceArenaShow(first.campaign, first.combat, 150);
  assert.equal(second.combat.arenaShow!.elapsedMs, 1050);
  assert.equal(second.combat.arenaShow!.hazards.length, 0, '1050 > 1000 removes the hazards');
  assert.equal(second.combat.units.find((u) => u.id === 'hero')!.hp, 95, 'no tick after expiry');

  // Now a hazard tick kills the last enemy at 900: the show finishes at 900, not at the 2000 ms call cap.
  const fragileEnemy = makeUnit('enemy', 'enemy', {
    visualArchetype: 'murmillo',
    hp: 3,
    maxHp: 3,
    attack: 0,
  });
  let lethal = startWith(campaign, [house, fragileEnemy], { arenaStipulation: 'burning_sand' });
  lethal = position(lethal, { hero: { x: 4.5, y: 3.5 }, enemy: { x: 1.05, y: 1.05 } });
  lethal = freezeFighter(lethal, 'hero');
  lethal = freezeFighter(lethal, 'enemy');
  const stopped = advanceArenaShow(campaign, lethal, 2000);
  assert.equal(stopped.combat.phase, 'victory');
  assert.equal(stopped.combat.arenaShow!.finished, true);
  assert.equal(stopped.combat.arenaShow!.elapsedMs, 900, 'simulation stops at the tick that ended the show');
  assert.equal(stopped.combat.arenaShow!.hazards[0].nextTickAtMs, 1800, 'that tick still moved its schedule');
  assert.equal(stopped.combat.enemiesDefeated, 1);
  const defeat = stopped.events.find((e) => e.kind === 'defeat')!;
  assert.ok(defeat);
  assert.equal(defeat.unitId, 'enemy');
  assert.equal(defeat.element, 'pyro');
  assert.equal(defeat.attackerId, undefined, 'a hazard death has no attacker');
  assert.equal(defeat.strikeId, undefined);
  assert.deepEqual(stopped.combat.arenaShow!.pendingStrikes, []);
}],
  ['haste and team buffs stack multiplicatively for speed; laurels boosts damage; chant speeds cooldowns', () => {
  const campaign = makeCampaign();
  const makeFar = (patchTeam: (c: CombatState) => CombatState, haste: number) => {
    let combat = duel(campaign, {}, {}, {});
    combat = position(combat, { hero: { x: 0.6, y: 2 }, enemy: { x: 4.6, y: 2 } });
    combat = freezeFighter(combat, 'enemy');
    combat = withFighter(combat, 'hero', { hasteMs: haste });
    combat = patchTeam(combat);
    return advanceArenaShow(campaign, combat, 50).combat.units.find((u) => u.id === 'hero')!;
  };
  const baseX = makeFar((c) => c, 0).x;
  const hasteX = makeFar((c) => c, 500).x;
  const laurelsX = makeFar((c) => teamBuff(c, 'laurels', 10000), 0).x;
  const bothX = makeFar((c) => teamBuff(c, 'laurels', 10000), 500).x;
  const tolerance = 1e-12;
  assert.ok(Math.abs(baseX - (0.6 + 1.35 * 0.05)) < tolerance, `base ${baseX}`);
  assert.ok(Math.abs(hasteX - (0.6 + 1.35 * 0.05 * 1.15)) < tolerance, `haste ${hasteX}`);
  assert.ok(Math.abs(laurelsX - (0.6 + 1.35 * 0.05 * 1.15)) < tolerance, `laurels ${laurelsX}`);
  assert.ok(
    Math.abs(bothX - (0.6 + 1.35 * 0.05 * 1.15 * 1.15)) < tolerance,
    `haste × laurels should stack multiplicatively (${bothX})`
  );

  // The team buff is for the house only: an unbuffed enemy moves at its base speed even while the buff is live.
  const enemyMove = (buff: boolean) => {
    let combat = duel(campaign, {}, {}, {});
    combat = position(combat, { hero: { x: 0.6, y: 2 }, enemy: { x: 4.6, y: 2 } });
    combat = freezeFighter(combat, 'hero');
    combat = buff ? teamBuff(combat, 'laurels', 10000) : combat;
    const run = advanceArenaShow(campaign, combat, 50).combat;
    return run.units.find((u) => u.id === 'enemy')!.x;
  };
  assert.ok(Math.abs(enemyMove(false) - enemyMove(true)) < 1e-12, 'enemy movement ignores the house buff');

  // Lauraels damage multiplier on a scheduled strike (identical jitter inputs, so exact).
  const damageFor = (buff: boolean) => {
    let combat = duel(campaign, {}, { armor: 3, attack: 0 }, {});
    combat = freezeFighter(combat, 'enemy');
    combat = buff ? teamBuff(combat, 'laurels', 10000) : combat;
    const windup = advanceArenaShow(campaign, combat, 50);
    return windup.combat.arenaShow!.pendingStrikes[0].damage;
  };
  const hero = makeUnit('hero', 'player', { visualArchetype: 'murmillo', attack: 20 });
  const foe = makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo', armor: 3 });
  const baseDamage = expectedDamage(hero, foe, { attacksMade: 1 });
  assert.equal(damageFor(false), baseDamage);
  assert.equal(damageFor(true), expectedDamage(hero, foe, { attacksMade: 1, damageMult: 1.15 }));
  assert.ok(damageFor(true) > baseDamage);

  // Chant shortens cooldowns by 20%; haste stacks another ×1.15.
  const cooldownFor = (buff: boolean, haste: number) => {
    let combat = duel(campaign, {}, { attack: 0 }, {});
    combat = freezeFighter(combat, 'enemy');
    combat = withFighter(combat, 'hero', { hasteMs: haste });
    combat = buff ? teamBuff(combat, 'chant', 10000) : combat;
    const windup = advanceArenaShow(campaign, combat, 50);
    assert.equal(windup.events[0].kind, 'attack');
    return windup.combat.arenaShow!.fighters.hero.cooldownMs;
  };
  assert.equal(cooldownFor(false, 0), 1100);
  assert.equal(cooldownFor(true, 0), Math.round(1100 / 1.2));
  assert.equal(cooldownFor(true, 500), Math.round(1100 / (1.2 * 1.15)));
}],
  ['team buff and haste expire only after their deadline, and timers never go negative', () => {
  const campaign = makeCampaign();
  let combat = duel(campaign, {}, { attack: 0 }, {});
  combat = position(combat, { hero: { x: 0.6, y: 2 }, enemy: { x: 4.6, y: 2 } });
  combat = freezeFighter(combat, 'enemy');
  combat = teamBuff(combat, 'laurels', 150);
  combat = withFighter(combat, 'hero', { hasteMs: 100 });

  const atDeadline = advanceArenaShow(campaign, combat, 150);
  assert.equal(atDeadline.combat.arenaShow!.elapsedMs, 150);
  assert.deepEqual(atDeadline.combat.arenaShow!.teamBuff, { kind: 'laurels', expiresAtMs: 150 }, 'now === expiresAt is still active');
  assert.equal(atDeadline.combat.arenaShow!.fighters.hero.hasteMs, 0, 'haste floors at zero');

  const after = advanceArenaShow(atDeadline.campaign, atDeadline.combat, 50);
  assert.equal(after.combat.arenaShow!.elapsedMs, 200);
  assert.equal(after.combat.arenaShow!.teamBuff, null, 'now > expiresAt expires the buff');
  assert.equal(after.combat.arenaShow!.fighters.hero.hasteMs, 0);
}],
  ['a stunned fighter neither moves nor attacks until its stun runs out, and cooldowns still tick down', () => {
  const campaign = makeCampaign();
  let combat = duel(campaign, {}, { attack: 0 }, {});
  combat = freezeFighter(combat, 'enemy');
  combat = withFighter(combat, 'hero', { stunnedMs: 1000 });

  const stunned = advanceArenaShow(campaign, combat, 500);
  assert.deepEqual(stunned.events, []);
  assert.equal(stunned.combat.arenaShow!.fighters.hero.stunnedMs, 500);
  assert.equal(stunned.combat.arenaShow!.fighters.hero.attacksMade, 0);
  assert.equal(stunned.combat.arenaShow!.pendingStrikes.length, 0);

  // Stun is out by the end of the next 500 ms: the fighter attacks in the freeing substep.
  const freed = advanceArenaShow(stunned.campaign, stunned.combat, 500);
  assert.equal(freed.combat.arenaShow!.fighters.hero.stunnedMs, 0);
  assert.equal(freed.combat.arenaShow!.fighters.hero.attacksMade, 1);
  assert.ok(freed.events.some((event) => event.kind === 'attack'));

  // Stunned out of range: no movement either.
  let far = duel(campaign, {}, { attack: 0 }, {});
  far = position(far, { hero: { x: 0.6, y: 2 }, enemy: { x: 4.6, y: 2 } });
  far = freezeFighter(far, 'enemy');
  far = withFighter(far, 'hero', { stunnedMs: 1000 });
  const before = far.units.find((u) => u.id === 'hero')!;
  const still = advanceArenaShow(campaign, far, 300);
  const after = still.combat.units.find((u) => u.id === 'hero')!;
  assert.deepEqual([after.x, after.y], [before.x, before.y]);
}],
  ['target choice: nearest, then lower HP, then lower id; surviving targets are kept', () => {
  const campaign = makeCampaign();
  const make = (enemyHpA: number, enemyHpB: number, extra?: Partial<CombatUnit>) => {
    const house = makeUnit('hero', 'player', { visualArchetype: 'murmillo', hp: 300, attack: 1 });
    const a = makeUnit('enemy_a', 'enemy', { visualArchetype: 'murmillo', hp: enemyHpA, maxHp: 300, x: 2.5, y: 2 });
    const b = makeUnit('enemy_b', 'enemy', { visualArchetype: 'murmillo', hp: enemyHpB, maxHp: 300, x: 2, y: 2.5, ...extra });
    let combat = startWith(campaign, [house, a, b]);
    combat = position(combat, { hero: { x: 2, y: 2 }, enemy_a: { x: 2.5, y: 2 }, enemy_b: { x: 2, y: 2.5 } });
    combat = freezeFighter(combat, 'enemy_a');
    combat = freezeFighter(combat, 'enemy_b');
    combat = withFighter(combat, 'hero', { cooldownMs: 1_000_000_000 });
    return advanceArenaShow(campaign, combat, 50).combat.arenaShow!.fighters.hero.targetId;
  };
  // Both are exactly 0.5 away: lower HP wins.
  assert.equal(make(30, 20), 'enemy_b');
  assert.equal(make(20, 30), 'enemy_a');
  // Equal HP: lower id wins.
  assert.equal(make(25, 25), 'enemy_a');
}],
  ['separation keeps living units off the exact same coordinates and inside the field', () => {
  const campaign = makeCampaign();
  const a = makeUnit('a', 'player', { visualArchetype: 'murmillo', hp: 500, attack: 0, x: 2, y: 2 });
  const b = makeUnit('b', 'player', { visualArchetype: 'murmillo', hp: 500, attack: 0, x: 2, y: 2 });
  const enemy = makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo', hp: 500, attack: 0, x: 4.5, y: 3 });
  let combat = startWith(campaign, [a, b, enemy]);
  combat = position(combat, { a: { x: 2, y: 2 }, b: { x: 2, y: 2 }, enemy: { x: 4.5, y: 3 } });
  for (const id of ['a', 'b', 'enemy']) combat = freezeFighter(combat, id);

  const result = advanceArenaShow(campaign, combat, 50);
  const ua = result.combat.units.find((u) => u.id === 'a')!;
  const ub = result.combat.units.find((u) => u.id === 'b')!;
  assert.ok(ua.x !== ub.x || ua.y !== ub.y, 'separated after a substep');
  for (const unit of result.combat.units) {
    assert.ok(unit.x >= 0.35 && unit.x <= 4.65 && unit.y >= 0.35 && unit.y <= 3.65, `${unit.id} stays in field`);
  }

  // A crowd of house units converging on one point also ends up distinct.
  const crowd: CombatUnit[] = [];
  for (let i = 0; i < 5; i += 1) {
    crowd.push(makeUnit(`h${i}`, 'player', { visualArchetype: 'murmillo', hp: 500, attack: 0, x: 2, y: 2 }));
  }
  crowd.push(makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo', hp: 500, attack: 0, x: 4.5, y: 2 }));
  let group = startWith(campaign, crowd);
  group = position(group, {
    h0: { x: 2, y: 2 },
    h1: { x: 2, y: 2 },
    h2: { x: 2, y: 2 },
    h3: { x: 2, y: 2 },
    h4: { x: 2, y: 2 },
    enemy: { x: 4.5, y: 2 },
  });
  for (const id of ['h0', 'h1', 'h2', 'h3', 'h4', 'enemy']) group = freezeFighter(group, id);
  const grouped = advanceArenaShow(campaign, group, 100).combat.units.filter((u) => u.hp > 0);
  for (let i = 0; i < grouped.length; i += 1) {
    for (let j = i + 1; j < grouped.length; j += 1) {
      assert.ok(
        grouped[i].x !== grouped[j].x || grouped[i].y !== grouped[j].y,
        `${grouped[i].id} and ${grouped[j].id} must not share coordinates`
      );
    }
  }
}],
  ['lazily added beasts get fighter state, clamped coordinates, and pending strikes to dead/missing units are dropped', () => {
  const campaign = makeCampaign();
  let combat = startWith(campaign, [
    makeUnit('hero', 'player', { visualArchetype: 'murmillo' }),
    makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo' }),
  ]);
  combat = {
    ...combat,
    units: [
      ...combat.units,
      makeUnit('beast_unleashed_1_lion', 'enemy', {
        name: 'Unleashed Arena Lion',
        beastArchetype: 'arena_lion',
        hp: 88,
        maxHp: 88,
        attack: 19,
        armor: 3,
        x: 99,
        y: -10,
      }),
      makeUnit('dead_enemy', 'enemy', { hp: 0, x: 2, y: 2 }),
      makeUnit('dead_hero', 'player', { hp: 0, x: 2, y: 2 }),
    ],
  };
  const show = combat.arenaShow!;
  const strikeBase = {
    dueAtMs: 99999,
    fromX: 0,
    fromY: 0,
    targetX: 1,
    targetY: 1,
    element: 'physical' as const,
    style: 'slash' as const,
    isRanged: false,
    isHeavy: false,
    isSpecial: false,
    damage: 5,
    label: 'test',
  };
  combat = withRuntime(combat, {
    pendingStrikes: [
      { ...strikeBase, id: 'keep', attackerId: 'hero', targetId: 'enemy' },
      { ...strikeBase, id: 'target_dead', attackerId: 'hero', targetId: 'dead_enemy' },
      { ...strikeBase, id: 'attacker_dead', attackerId: 'dead_hero', targetId: 'enemy' },
      { ...strikeBase, id: 'ghost_attacker', attackerId: 'ghost', targetId: 'enemy' },
      { ...strikeBase, id: 'ghost_target', attackerId: 'hero', targetId: 'ghost' },
    ],
  });
  // Give the new beast a stale runtime entry with corrupt values: lazily normalised, not rebuilt.
  combat = withFighter(combat, 'beast_unleashed_1_lion', {
    attackStyle: 'claw',
    weaponLabel: 'Stale label',
  });
  const prevHero = combat.arenaShow!.fighters.hero;

  const result = advanceArenaShow(campaign, combat, 50);
  const after = result.combat.arenaShow!;
  const beast = after.fighters.beast_unleashed_1_lion;
  assert.ok(beast, 'new beast has a fighter state');
  assert.equal(beast.attackStyle, 'claw');
  assert.equal(beast.attackRange, 0.95);
  assert.equal(beast.weaponLabel, 'Stale label', 'valid existing fields are preserved');
  const beastUnit = result.combat.units.find((u) => u.id === 'beast_unleashed_1_lion')!;
  assert.ok(beastUnit.x <= 4.65 && beastUnit.x > 4.4, `clamped high, then moved a step (${beastUnit.x})`);
  assert.ok(beastUnit.y >= 0.35 && beastUnit.y < 0.5, `clamped low, then moved a step (${beastUnit.y})`);

  assert.equal(after.pendingStrikes.length, 1, 'only the fully valid in-flight strike remains');
  assert.equal(after.pendingStrikes[0].id, 'keep');
  assert.equal(after.fighters.hero.attacksMade, prevHero.attacksMade, 'existing fighter state survives');
  assert.equal(after.fighters.hero.weaponLabel, prevHero.weaponLabel);
  assert.equal(after.fighters.dead_enemy, undefined, 'dead units without a previous state are not added');
  assert.equal(show.pendingStrikes.every((s) => s.id !== 'keep'), true, 'input was not mutated');
}],
  ['determinism: equal inputs + equal dt deep-equal; valid calls never mutate their inputs', () => {
  const campaignA = makeCampaign();
  const base = createCombatEncounter(campaignA.nations[0], 'gladiator_games', campaignA);
  const started = startArenaShow({ ...base, arenaStipulation: 'burning_sand' }, campaignA);
  const campaignSnapshot = clone(campaignA);
  const combatSnapshot = clone(started);

  const first = advanceArenaShow(campaignA, started, 250);
  assert.deepEqual(campaignA, campaignSnapshot, 'campaign input untouched');
  assert.deepEqual(started, combatSnapshot, 'combat input untouched');

  const second = advanceArenaShow(campaignA, started, 250);
  assert.deepEqual(first, second, 'same inputs + same dt deep-equal');
  assert.notEqual(first.combat, started);
  assertFiniteDeep(first.combat);

  // A multi-call run on two independently cloned starting states is identical end to end.
  const runOne = runShow(campaignA, clone(started), 300, 40);
  const runTwo = runShow(clone(campaignA), clone(started), 300, 40);
  assert.deepEqual(runOne.combat, runTwo.combat);
  assert.deepEqual(runOne.campaign, runTwo.campaign);
  assert.deepEqual(runOne.events, runTwo.events);
  assert.deepEqual(runOne.messages, runTwo.messages);
}],
  ['event envelope: one sequence bump per call, show_<seq>_<i> ids, stepIndex i, and no bump without events', () => {
  const campaign = makeCampaign();
  let combat = duel(campaign, {}, { attack: 0 }, {});
  combat = freezeFighter(combat, 'enemy');
  // First, an eventless 50 ms call (no range yet, only movement).
  combat = position(combat, { hero: { x: 0.6, y: 2 }, enemy: { x: 4.6, y: 2 } });
  const quiet = advanceArenaShow(campaign, combat, 50);
  assert.deepEqual(quiet.events, []);
  assert.equal(quiet.combat.lastActionSeq, 0, 'no events → lastActionSeq unchanged');
  assert.deepEqual(quiet.combat.lastActionEvents, []);

  // Next, get into range and attack: seq 1 with deterministic ids.
  let inRange = position(quiet.combat, { hero: { x: 2, y: 2 }, enemy: { x: 2.9, y: 2 } });
  const attackCall = advanceArenaShow(quiet.campaign, inRange, 50);
  assert.equal(attackCall.events.length, 1);
  const attack = attackCall.events[0];
  assert.equal(attackCall.combat.lastActionSeq, 1);
  assert.equal(attack.seq, 1);
  assert.equal(attack.stepIndex, 0);
  assert.equal(attack.id, 'show_1_0');
  assert.strictEqual(attackCall.combat.lastActionEvents, attackCall.events);
  assert.equal(attackCall.combat.lastActionEvents!.length, 1);

  // Crossing the windup in the next call bumps once and starts at index 0 again.
  const hitCall = advanceArenaShow(attackCall.campaign, attackCall.combat, 260);
  assert.equal(hitCall.combat.lastActionSeq, 2);
  hitCall.events.forEach((event, index) => {
    assert.equal(event.seq, 2);
    assert.equal(event.stepIndex, index);
    assert.equal(event.id, `show_2_${index}`);
  });
  assert.ok(hitCall.events.some((e) => e.kind === 'hit'));
  assert.strictEqual(hitCall.combat.lastActionEvents, hitCall.events);

  // A pre-existing lastActionSeq continues from it.
  let carried = withRuntime(attackCall.combat, {});
  carried = { ...carried, lastActionSeq: 7 };
  const carriedCall = advanceArenaShow(campaign, carried, 260);
  assert.equal(carriedCall.combat.lastActionSeq, 8);
  assert.ok(carriedCall.events.every((event) => event.id.startsWith('show_8_')));

  // Multiple events in one call share the same seq; ids are indexed 0..n-1.
  let pair = startWith(campaign, [
    makeUnit('hero', 'player', { visualArchetype: 'murmillo' }),
    makeUnit('ally', 'player', { visualArchetype: 'murmillo' }),
    makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo' }),
  ]);
  pair = position(pair, {
    hero: { x: 2.2, y: 1.6 },
    ally: { x: 2.2, y: 2.4 },
    enemy: { x: 2.9, y: 2 },
  });
  pair = freezeFighter(pair, 'enemy');
  const multi = advanceArenaShow(campaign, pair, 50);
  assert.equal(multi.events.length, 2, 'both house fighters telegraph in the same call');
  assert.equal(multi.combat.lastActionSeq, 1);
  multi.events.forEach((event, index) => {
    assert.equal(event.id, `show_1_${index}`);
    assert.equal(event.stepIndex, index);
    assert.equal(event.seq, 1);
  });
}],
  ['liveBookOdds uses living hp + 3×attack + 2×armor, clamps and rounds, and stays finite on corrupt data', () => {
  const campaign = makeCampaign();
  const units = [
    makeUnit('h1', 'player', { hp: 50, attack: 10, armor: 2 }),
    makeUnit('h2', 'player', { hp: 0, attack: 100, armor: 100 }),
    makeUnit('e1', 'enemy', { hp: 40, attack: 8, armor: 3 }),
  ];
  const combat = makeCombat(campaign, units);
  const odds = liveBookOdds(combat);
  const housePower = 50 + 30 + 4;
  const enemyPower = 40 + 24 + 6;
  assert.equal(odds.housePower, housePower);
  assert.equal(odds.enemyPower, enemyPower);
  assert.equal(odds.house, Math.round((0.75 + enemyPower / housePower) * 100) / 100);
  assert.equal(odds.enemy, Math.round((0.75 + housePower / enemyPower) * 100) / 100);
  assert.ok(odds.house >= 1.15 && odds.house <= 4.5);
  assert.ok(odds.enemy >= 1.15 && odds.enemy <= 4.5);

  // Clamp floors and ceilings.
  const extreme = liveBookOdds(
    makeCombat(campaign, [
      makeUnit('h', 'player', { hp: 1, attack: 0, armor: 0 }),
      makeUnit('e', 'enemy', { hp: 100000, attack: 100000, armor: 100000 }),
    ])
  );
  assert.equal(extreme.house, 4.5);
  assert.equal(extreme.enemy, 1.15);

  // Nobody alive: both sides 1.15 and zero power.
  const empty = liveBookOdds({ units: [] } as unknown as CombatState);
  assert.deepEqual(empty, { house: 1.15, enemy: 1.15, housePower: 0, enemyPower: 0 });

  // Garbage numbers never leak NaN/Infinity and negative contributions clamp to zero.
  const corrupt = liveBookOdds({
    units: [
      { faction: 'player', hp: NaN, attack: Infinity, armor: 'x' },
      { faction: 'player', hp: 10, attack: -100, armor: 0 },
      { faction: 'enemy', hp: 10, attack: 0, armor: NaN },
      null,
    ],
  } as unknown as CombatState);
  assertFiniteDeep(corrupt);
  assert.ok(corrupt.house >= 1.15 && corrupt.enemy >= 1.15);
  assert.ok(corrupt.housePower >= 0 && corrupt.enemyPower >= 0);
  assert.doesNotThrow(() => liveBookOdds(null as unknown as CombatState));
}],
  ['placeArenaShowLiveBet gates every refusal and returns the same references', () => {
  const campaign = makeCampaign(1000);
  const live = startWith(campaign, [
    makeUnit('hero', 'player', { visualArchetype: 'murmillo', hp: 100, attack: 20 }),
    makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo', hp: 100, attack: 15 }),
  ]);
  const noShow = makeCombat(campaign, [makeUnit('hero', 'player'), makeUnit('enemy', 'enemy')]);
  const finished = withRuntime(live, { finished: true });
  const terminal = { ...live, phase: 'victory' as const };
  const broke = { ...campaign, dinarii: 99 };
  const none = { ...campaign, dinarii: 0 };
  const negative = { ...campaign, dinarii: -100 };

  const cases: Array<[string, CampaignState, CombatState, unknown, unknown, RegExp]> = [
    ['no runtime', campaign, noShow, 'house', 50, /no live arena show/i],
    ['finished', campaign, finished, 'house', 50, /no live arena show/i],
    ['terminal', campaign, terminal, 'house', 50, /no live arena show/i],
    ['bad side', campaign, live, 'draw', 50, /house or its enemies/i],
    ['fractional amount', campaign, live, 'house', 50.5, /whole dinarii/i],
    ['NaN amount', campaign, live, 'house', NaN, /whole dinarii/i],
    ['string amount', campaign, live, 'house', '50', /whole dinarii/i],
    ['below minimum', campaign, live, 'house', 24, /between 25 and 500/i],
    ['above maximum', { ...campaign, dinarii: 100000 }, live, 'house', 501, /between 25 and 500/i],
    ['above quarter purse', broke, live, 'house', 25, /quarter of the purse/i],
    ['empty purse', none, live, 'house', 25, /quarter of the purse/i],
    ['negative purse', negative, live, 'house', 25, /quarter of the purse/i],
  ];
  for (const [name, camp, combat, side, amount, message] of cases) {
    const res = placeArenaShowLiveBet(camp, combat, side as never, amount as number);
    assert.equal(res.ok, false, name);
    assert.equal(res.campaign, camp, `${name}: campaign unchanged`);
    assert.equal(res.combat, combat, `${name}: combat unchanged`);
    assert.equal(res.odds, 0);
    assert.equal(res.payout, 0);
    assert.match(res.message, message, name);
  }
  assert.equal(live.arenaShow!.liveBets.length, 0, 'refusals never mutate');

  // NaN purse is not "infinite money".
  const nanPurse = { ...campaign, dinarii: NaN };
  assert.equal(placeArenaShowLiveBet(nanPurse, live, 'house', 25).ok, false);
}],
  ['placeArenaShowLiveBet deducts once, locks odds, enforces the open cap, and prunes settled history to 24', () => {
  let campaign = makeCampaign(1000);
  let combat = startWith(campaign, [
    makeUnit('hero', 'player', { visualArchetype: 'murmillo', hp: 100, attack: 20, armor: 4 }),
    makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo', hp: 100, attack: 15, armor: 2 }),
  ]);
  const odds = liveBookOdds(combat);
  assert.equal(odds.house, liveBookOdds(combat).house);

  const first = placeArenaShowLiveBet(campaign, combat, 'house', 50);
  assert.equal(first.ok, true, first.message);
  assert.equal(first.odds, odds.house);
  assert.equal(first.payout, Math.round(50 * odds.house));
  assert.equal(first.campaign.dinarii, 950, 'stake deducted once');
  assert.equal(campaign.dinarii, 1000, 'input campaign untouched');
  assert.equal(first.combat.arenaShow!.liveBets.length, 1);
  assert.equal(combat.arenaShow!.liveBets.length, 0, 'input combat untouched');
  const bet = first.combat.arenaShow!.liveBets[0];
  assert.deepEqual(bet, {
    id: 'livebet_1',
    round: 0,
    side: 'house',
    amount: 50,
    odds: odds.house,
    settled: false,
  });
  assert.equal(first.combat.arenaShow!.sequence, 1, 'sequence is consumed');
  assert.match(first.message, /50 DA/);
  assert.match(first.message, /1\.\d\dx|2\.\d\dx|3\.\d\dx|4\.\d\dx/);

  campaign = first.campaign;
  combat = first.combat;

  // Fill the remaining three open slots, then the fifth is refused untouched.
  for (const [side, amount] of [['enemy', 25], ['house', 50], ['enemy', 50]] as const) {
    const placed = placeArenaShowLiveBet(campaign, combat, side, amount);
    assert.equal(placed.ok, true, placed.message);
    campaign = placed.campaign;
    combat = placed.combat;
  }
  assert.equal(combat.arenaShow!.liveBets.length, ARENA_SHOW_LIVE_BET_OPEN_CAP);
  assert.deepEqual(combat.arenaShow!.liveBets.map((b) => b.id), ['livebet_1', 'livebet_2', 'livebet_3', 'livebet_4']);
  assert.equal(campaign.dinarii, 1000 - 50 - 25 - 50 - 50);
  const capped = placeArenaShowLiveBet(campaign, combat, 'house', 25);
  assert.equal(capped.ok, false);
  assert.match(capped.message, /4 open tickets/i);
  assert.equal(capped.campaign, campaign);
  assert.equal(capped.combat, combat);

  // Settled history older than the newest 24 is pruned while open tickets survive.
  const settled: ArenaShowLiveBet[] = Array.from({ length: 30 }, (_, i) => ({
    id: `old_${i}`,
    round: 1,
    side: 'house',
    amount: 25,
    odds: 2,
    settled: true,
    won: i % 2 === 0,
    payout: i % 2 === 0 ? 50 : 0,
  }));
  const openTicket: ArenaShowLiveBet = {
    id: 'open_1',
    round: 6,
    side: 'enemy',
    amount: 25,
    odds: 2,
    settled: false,
  };
  let bloated = withLiveBets(combat, [...settled, openTicket]);
  bloated = withRuntime(bloated, { liveMarket: { round: 6, lastFallSide: 'house', lastFallCycle: 3 } });
  const pruned = placeArenaShowLiveBet(campaign, bloated, 'house', 25);
  assert.equal(pruned.ok, true, pruned.message);
  const kept = pruned.combat.arenaShow!.liveBets;
  const keptSettled = kept.filter((b) => b.settled);
  assert.equal(keptSettled.length, 24, 'newest 24 settled kept');
  assert.deepEqual(keptSettled.map((b) => b.id), settled.slice(6).map((b) => b.id));
  assert.equal(kept.filter((b) => !b.settled).length, 2, 'open tickets survive pruning');
  const newTicket = kept[kept.length - 1];
  assert.equal(newTicket.side, 'house');
  assert.equal(newTicket.amount, 25);
  assert.equal(newTicket.round, 6, 'ticket rides the open market round');
  assert.equal(pruned.combat.arenaShow!.sequence, combat.arenaShow!.sequence + 1);
}],
  ['fall resolution pays winning tickets once, marks losers, updates market/lastFall, and survives the final fall', () => {
  const campaign = makeCampaign(1000);
  let combat = duel(campaign, { attack: 20 }, { hp: 1, maxHp: 60, attack: 0, armor: 0 }, {});
  let purse = campaign.dinarii;
  // Place a house ticket, then an enemy ticket, before the fall.
  let placed = placeArenaShowLiveBet({ ...campaign, dinarii: purse }, combat, 'house', 100);
  assert.equal(placed.ok, true, placed.message);
  const houseOdds = placed.odds;
  purse = placed.campaign.dinarii;
  combat = placed.combat;
  placed = placeArenaShowLiveBet({ ...placed.campaign, dinarii: purse }, combat, 'enemy', 50);
  assert.equal(placed.ok, true, placed.message);
  const enemyOdds = placed.odds;
  purse = placed.campaign.dinarii;
  combat = placed.combat;
  assert.equal(purse, 850);
  assert.equal(combat.arenaShow!.liveBets.length, 2);
  assert.equal(combat.arenaShow!.liveBets[0].odds, houseOdds);
  assert.equal(combat.arenaShow!.liveBets[1].odds, enemyOdds);

  const windup = advanceArenaShow({ ...campaign, dinarii: purse }, combat, 50);
  assert.equal(windup.events[0].kind, 'attack');
  assert.equal(windup.combat.arenaShow!.liveBets.length, 2, 'no fall yet');
  const housePayout = Math.round(100 * houseOdds);
  const hitCall = advanceArenaShow(windup.campaign, windup.combat, 260);
  const after = hitCall.combat;
  const show = after.arenaShow!;

  assert.equal(after.phase, 'victory', 'the fall was the final blow');
  assert.equal(show.finished, true);
  assert.equal(show.elapsedMs, 310);
  const [houseBet, enemyBet] = show.liveBets;
  assert.equal(houseBet.settled, true);
  assert.equal(houseBet.won, true);
  assert.equal(houseBet.payout, housePayout);
  assert.equal(enemyBet.settled, true);
  assert.equal(enemyBet.won, false);
  assert.equal(enemyBet.payout, 0);
  assert.equal(show.liveWinnings, housePayout);
  assert.equal(hitCall.campaign.dinarii, 850 + housePayout, 'winning payout only');
  assert.deepEqual(hitCall.messages, [`The fall pays your live ticket: +${housePayout} DA.`, 'Your live ticket is lost.']);
  assert.deepEqual(show.liveMarket, { round: 1, lastFallSide: 'house', lastFallCycle: 1 });
  assert.deepEqual(show.lastFall, { side: 'enemy', victimId: 'enemy', victimName: 'enemy', cycle: 1 });
  assert.equal(after.enemiesDefeated, 1);
  assert.match(hitCall.events.map((e) => e.kind).join(','), /hit/);
  assert.match(hitCall.events.map((e) => e.kind).join(','), /defeat/);

  // Calling again after the show finished is inert: no double payout, no re-settlement.
  const again = advanceArenaShow(hitCall.campaign, after, 5000);
  assert.equal(again.campaign, hitCall.campaign);
  assert.equal(again.combat, after);
  assert.deepEqual(again.events, []);
  assert.equal(again.campaign.dinarii, 850 + housePayout);
  assert.equal(again.combat.arenaShow!.liveBets[0].payout, housePayout);
}],
  ['a losing live ticket is marked settled with zero payout and the right message; a house fall pays the enemy side', () => {
  const campaign = makeCampaign(1000);
  let combat = duel(campaign, { hp: 3, maxHp: 60, attack: 0 }, { attack: 60, hp: 300, maxHp: 300, armor: 0 }, {});
  // Freeze the house so the enemy lands the only blow.
  combat = freezeFighter(combat, 'hero', { cooldownMs: 1_000_000_000 });
  const placed = placeArenaShowLiveBet(campaign, combat, 'house', 50);
  assert.equal(placed.ok, true, placed.message);
  let camp = placed.campaign;
  let next = placed.combat;

  // Also back the enemy side with a second ticket; both settle on the house fall.
  const second = placeArenaShowLiveBet(camp, next, 'enemy', 25);
  assert.equal(second.ok, true, second.message);
  const enemyOdds = second.odds;
  camp = second.campaign;
  next = second.combat;
  assert.equal(camp.dinarii, 925);

  const result = runShow(camp, next, 200, 20);
  const final = result.combat;
  assert.equal(final.phase, 'defeat');
  assert.equal(final.arenaShow!.finished, true);
  const [houseBet, enemyBet] = final.arenaShow!.liveBets;
  assert.equal(houseBet.settled, true);
  assert.equal(houseBet.won, false);
  assert.equal(houseBet.payout, 0);
  assert.equal(enemyBet.settled, true);
  assert.equal(enemyBet.won, true);
  const payout = Math.round(25 * enemyOdds);
  assert.equal(enemyBet.payout, payout);
  assert.equal(result.campaign.dinarii, 925 + payout);
  assert.equal(final.arenaShow!.liveWinnings, payout);
  assert.equal(final.arenaShow!.liveMarket.lastFallSide, 'enemy');
  assert.equal(final.arenaShow!.lastFall?.side, 'house');
  assert.equal(final.arenaShow!.lastFall?.victimId, 'hero');
  assert.deepEqual(result.messages, [`The fall pays your live ticket: +${payout} DA.`, 'Your live ticket is lost.']);
  assert.match(final.logs[0].text, /defeat/i);
}],
  ['a fall after 8 seconds records cycle 2 on lastFall and the market', () => {
  const campaign = makeCampaign(1000);
  let combat = duel(campaign, { hp: 1, maxHp: 60, attack: 0, armor: 0 }, { hp: 300, maxHp: 300, attack: 60, armor: 0 }, {});
  combat = freezeFighter(combat, 'hero');
  // The enemy waits 8 s (cooldown) before starting its first attack.
  combat = withFighter(combat, 'enemy', { cooldownMs: 8000 });
  const placed = placeArenaShowLiveBet(campaign, combat, 'enemy', 50);
  assert.equal(placed.ok, true, placed.message);
  const result = runShow(placed.campaign, placed.combat, 500, 40);
  const final = result.combat;
  assert.equal(final.phase, 'defeat');
  assert.equal(final.arenaShow!.finished, true);
  assert.ok(final.arenaShow!.elapsedMs >= 8000, `elapsed ${final.arenaShow!.elapsedMs}`);
  assert.equal(final.turn, 2, 'turn = 1 + floor(elapsed / 8000)');
  assert.equal(final.arenaShow!.lastFall?.cycle, 2);
  assert.equal(final.arenaShow!.liveMarket.lastFallCycle, 2);
  assert.equal(final.arenaShow!.liveMarket.round, 1);
  assert.equal(final.arenaShow!.liveBets[0].won, true);
}],
  ['finish refunds unsettled live bets when a show ends without a fall, exactly once', () => {
  const campaign = makeCampaign(1000);
  let combat = startWith(campaign, [
    makeUnit('hero', 'player', { visualArchetype: 'murmillo', hp: 100, attack: 20 }),
    makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo', hp: 100, attack: 15 }),
  ]);
  let placed = placeArenaShowLiveBet(campaign, combat, 'house', 50);
  assert.equal(placed.ok, true, placed.message);
  assert.equal(placed.campaign.dinarii, 950);
  // No-fall ending: the enemy is simply no longer on the roster (nobody died).
  const noEnemyShow = {
    ...placed.combat,
    units: placed.combat.units.filter((u) => u.faction !== 'enemy'),
  };
  const result = advanceArenaShow(placed.campaign, noEnemyShow, 50);
  const after = result.combat;
  assert.equal(after.phase, 'victory');
  assert.equal(after.arenaShow!.finished, true);
  assert.equal(after.arenaShow!.elapsedMs, 50);
  assert.equal(result.campaign.dinarii, 1000, 'the stake is refunded once');
  const bet = after.arenaShow!.liveBets[0];
  assert.equal(bet.settled, true);
  assert.equal(bet.won, false);
  assert.equal(bet.payout, 50);
  assert.equal(after.arenaShow!.liveWinnings, 0, 'a refund is not winnings');
  assert.deepEqual(after.arenaShow!.liveMarket, { round: 0, lastFallSide: null, lastFallCycle: 0 });
  assert.equal(after.arenaShow!.lastFall, null);
  assert.equal(after.enemiesDefeated, 0, 'no engine death event was fabricated');
  assert.match(after.logs[0].text, /victory/i);

  // Finished show → no second refund, no payout, same references.
  const again = advanceArenaShow(result.campaign, after, 100);
  assert.equal(again.campaign, result.campaign);
  assert.equal(again.combat, after);
  assert.deepEqual(again.events, []);
  assert.equal(again.campaign.dinarii, 1000);
}],
  ['externally killed units run the same fall settlement once — winning tickets pay instead of refunding', () => {
  const campaign = makeCampaign(1000);
  let combat = startWith(campaign, [
    makeUnit('hero', 'player', { visualArchetype: 'murmillo', hp: 100, attack: 20 }),
    makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo', hp: 100, attack: 15 }),
  ]);
  combat = freezeFighter(combat, 'enemy');
  const housePlaced = placeArenaShowLiveBet(campaign, combat, 'house', 50);
  assert.equal(housePlaced.ok, true, housePlaced.message);
  const enemyPlaced = placeArenaShowLiveBet(housePlaced.campaign, housePlaced.combat, 'enemy', 25);
  assert.equal(enemyPlaced.ok, true, enemyPlaced.message);
  const housePayout = Math.round(50 * housePlaced.odds);
  assert.equal(enemyPlaced.campaign.dinarii, 925);

  // Sabotage/overdose-style external kill: the enemy is already at 0 HP at the next tick.
  const externallyDead = {
    ...enemyPlaced.combat,
    units: enemyPlaced.combat.units.map((u) => (u.id === 'enemy' ? { ...u, hp: 0 } : u)),
  };
  const result = advanceArenaShow(enemyPlaced.campaign, externallyDead, 50);
  const after = result.combat;
  const show = after.arenaShow!;
  assert.equal(after.phase, 'victory', 'the house still stands');
  assert.equal(show.finished, true);
  assert.equal(show.elapsedMs, 50);
  assert.equal(after.enemiesDefeated, 1, 'the external kill counts as a defeat');
  assert.deepEqual(show.handledDeaths, ['enemy']);
  assert.deepEqual(show.lastFall, { side: 'enemy', victimId: 'enemy', victimName: 'enemy', cycle: 1 });
  assert.deepEqual(show.liveMarket, { round: 1, lastFallSide: 'house', lastFallCycle: 1 });
  assert.equal(show.liveWinnings, housePayout);
  assert.equal(
    result.campaign.dinarii,
    925 + housePayout,
    'the winning ticket pays — it is not refunded and the stake is not returned'
  );
  const [houseBet, enemyBet] = show.liveBets;
  assert.equal(houseBet.settled, true);
  assert.equal(houseBet.won, true);
  assert.equal(houseBet.payout, housePayout);
  assert.equal(enemyBet.settled, true);
  assert.equal(enemyBet.won, false);
  assert.equal(enemyBet.payout, 0);
  assert.deepEqual(result.messages, [
    `The fall pays your live ticket: +${housePayout} DA.`,
    'Your live ticket is lost.',
  ]);

  const defeats = result.events.filter((e) => e.kind === 'defeat');
  assert.equal(defeats.length, 1, 'exactly one defeat event');
  assert.equal(defeats[0].unitId, 'enemy');
  assert.equal(defeats[0].element, 'physical', 'an external death has no strike element');
  assert.equal(defeats[0].attackerId, undefined, 'there is no attacker to blame on the external kill');
  assert.equal(defeats[0].strikeId, undefined);
  assert.equal(result.events.filter((e) => e.kind === 'hit').length, 0, 'no fabricated hit event');

  // Idempotence: the finished show is inert and nothing is paid or refunded a second time.
  const again = advanceArenaShow(result.campaign, after, 500);
  assert.equal(again.campaign, result.campaign);
  assert.equal(again.combat, after);
  assert.deepEqual(again.events, []);
  assert.equal(again.campaign.dinarii, 925 + housePayout);
  assert.deepEqual(after.arenaShow!.handledDeaths, ['enemy']);
}],
  ['each externally killed unit settles exactly one fall across calls (handledDeaths is durable)', () => {
  const campaign = makeCampaign(1000);
  let combat = startWith(campaign, [
    makeUnit('hero', 'player', { visualArchetype: 'murmillo', hp: 100, attack: 20 }),
    makeUnit('enemy_a', 'enemy', { visualArchetype: 'murmillo', hp: 100, attack: 1 }),
    makeUnit('enemy_b', 'enemy', { visualArchetype: 'murmillo', hp: 100, attack: 1 }),
  ]);
  combat = freezeFighter(combat, 'enemy_a');
  combat = freezeFighter(combat, 'enemy_b');
  // Kill A externally, tick: a fall + market round 1.
  let staged = {
    ...combat,
    units: combat.units.map((u) => (u.id === 'enemy_a' ? { ...u, hp: 0 } : u)),
  };
  let placed = placeArenaShowLiveBet(campaign, staged, 'house', 50);
  assert.equal(placed.ok, true, placed.message);
  const firstPayout = Math.round(50 * placed.odds);
  const first = advanceArenaShow(placed.campaign, placed.combat, 50);
  assert.equal(first.combat.arenaShow!.liveMarket.round, 1);
  assert.deepEqual(first.combat.arenaShow!.handledDeaths, ['enemy_a']);
  assert.equal(first.combat.enemiesDefeated, 1);
  assert.equal(first.combat.arenaShow!.liveWinnings, firstPayout);
  assert.equal(first.combat.arenaShow!.finished, false, 'enemy_b is still alive');

  // A second call with no new death must not re-settle enemy_a or advance the market again.
  const idle = advanceArenaShow(first.campaign, first.combat, 50);
  assert.deepEqual(idle.events, []);
  assert.equal(idle.combat.arenaShow!.liveMarket.round, 1);
  assert.equal(idle.combat.enemiesDefeated, 1);
  assert.deepEqual(idle.combat.arenaShow!.handledDeaths, ['enemy_a']);
  assert.equal(idle.campaign.dinarii, first.campaign.dinarii);
  assert.equal(idle.combat.arenaShow!.finished, false);

  // A fresh ticket on round 1, then kill B externally: its own fall settles it, then victory.
  const secondPlaced = placeArenaShowLiveBet(idle.campaign, idle.combat, 'house', 25);
  assert.equal(secondPlaced.ok, true, secondPlaced.message);
  const secondPayout = Math.round(25 * secondPlaced.odds);
  const staged2 = {
    ...secondPlaced.combat,
    units: secondPlaced.combat.units.map((u) => (u.id === 'enemy_b' ? { ...u, hp: 0 } : u)),
  };
  const second = advanceArenaShow(secondPlaced.campaign, staged2, 50);
  assert.equal(second.combat.phase, 'victory');
  assert.equal(second.combat.arenaShow!.finished, true);
  assert.equal(second.combat.arenaShow!.liveMarket.round, 2);
  assert.deepEqual(second.combat.arenaShow!.handledDeaths, ['enemy_a', 'enemy_b']);
  assert.equal(second.combat.enemiesDefeated, 2);
  assert.equal(second.combat.arenaShow!.liveWinnings, firstPayout + secondPayout);
  assert.equal(second.campaign.dinarii, secondPlaced.campaign.dinarii + secondPayout);
  assert.equal(second.combat.arenaShow!.liveBets.every((bet) => bet.settled), true);
}],
  ['a mutual wipe is a defeat (house wiped takes precedence) and both falls settle in order', () => {
  const campaign = makeCampaign(1000);
  let combat = startWith(campaign, [
    makeUnit('hero', 'player', { visualArchetype: 'murmillo', hp: 100, attack: 20 }),
    makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo', hp: 100, attack: 20 }),
  ]);
  combat = freezeFighter(combat, 'enemy');
  const housePlaced = placeArenaShowLiveBet(campaign, combat, 'house', 25);
  assert.equal(housePlaced.ok, true, housePlaced.message);
  const enemyPlaced = placeArenaShowLiveBet(housePlaced.campaign, housePlaced.combat, 'enemy', 25);
  assert.equal(enemyPlaced.ok, true, enemyPlaced.message);
  const enemyPayout = Math.round(25 * enemyPlaced.odds);

  const bothDead = {
    ...enemyPlaced.combat,
    units: enemyPlaced.combat.units.map((u) => ({ ...u, hp: 0 })),
  };
  const result = advanceArenaShow(enemyPlaced.campaign, bothDead, 50);
  const after = result.combat;
  assert.equal(after.phase, 'defeat', 'houseAlive === false wins over enemyAlive === false');
  assert.equal(after.arenaShow!.finished, true);
  assert.match(after.logs[0].text, /defeat/i);
  assert.deepEqual(after.arenaShow!.handledDeaths, ['hero', 'enemy']);
  assert.equal(after.enemiesDefeated, 1);
  assert.equal(after.arenaShow!.liveMarket.round, 2, 'both deaths settle their own fall');
  assert.equal(after.arenaShow!.liveMarket.lastFallSide, 'house', 'the last fall was the enemy');
  assert.equal(after.arenaShow!.lastFall?.side, 'enemy');
  assert.equal(after.arenaShow!.lastFall?.victimId, 'enemy');
  const [houseBet, enemyBet] = after.arenaShow!.liveBets;
  assert.equal(houseBet.won, false, 'round-0 house ticket loses on the first fall (the hero)');
  assert.equal(houseBet.payout, 0);
  assert.equal(enemyBet.won, true, 'round-0 enemy ticket wins on the hero fall');
  assert.equal(enemyBet.payout, enemyPayout);
  assert.equal(result.campaign.dinarii, 1000 - 50 + enemyPayout);
  assert.equal(result.events.filter((e) => e.kind === 'defeat').length, 2);
  assert.deepEqual(result.events.filter((e) => e.kind === 'defeat').map((e) => e.unitId), ['hero', 'enemy']);
}],
  ['a hazard tick that wipes both sides is a defeat', () => {
  const campaign = makeCampaign();
  const house = makeUnit('hero', 'player', { visualArchetype: 'murmillo', hp: 3, maxHp: 3, attack: 0 });
  const enemy = makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo', hp: 3, maxHp: 3, attack: 0 });
  let combat = startWith(campaign, [house, enemy], { arenaStipulation: 'burning_sand' });
  combat = position(combat, { hero: { x: 1.05, y: 1.05 }, enemy: { x: 1.05, y: 1.05 } });
  combat = freezeFighter(combat, 'hero');
  combat = freezeFighter(combat, 'enemy');
  const result = advanceArenaShow(campaign, combat, 2000);
  assert.equal(result.combat.phase, 'defeat', 'both zero → house wiped takes precedence');
  assert.equal(result.combat.arenaShow!.finished, true);
  assert.equal(result.combat.arenaShow!.elapsedMs, 900);
  assert.deepEqual(result.combat.arenaShow!.handledDeaths, ['hero', 'enemy']);
  assert.equal(result.events.filter((e) => e.kind === 'defeat').length, 2);
  assert.equal(result.combat.enemiesDefeated, 1);
  assert.equal(result.combat.arenaShow!.liveMarket.round, 2, 'two counted falls');
}],
  ['refundArenaShowBets refunds each unsettled ticket once and leaves settled history alone', () => {
  const campaign = makeCampaign(400);
  const base = startWith(campaign, [
    makeUnit('hero', 'player'),
    makeUnit('enemy', 'enemy'),
  ]);
  const bets: ArenaShowLiveBet[] = [
    { id: 'u1', round: 0, side: 'house', amount: 50, odds: 2, settled: false },
    { id: 'u2', round: 0, side: 'enemy', amount: 25, odds: 3, settled: false },
    { id: 's1', round: 0, side: 'house', amount: 100, odds: 2, settled: true, won: true, payout: 200 },
  ];
  const combat = withLiveBets(base, bets);
  const snapshot = clone(combat);

  const refunded = refundArenaShowBets(campaign, combat);
  assert.equal(refunded.refunded, 75);
  assert.equal(refunded.campaign.dinarii, 475);
  assert.deepEqual(campaign, { ...campaign });
  assert.deepEqual(combat, snapshot, 'input combat untouched');
  const after = refunded.combat.arenaShow!.liveBets;
  assert.deepEqual(after[0], { ...bets[0], settled: true, won: false, payout: 50 });
  assert.deepEqual(after[1], { ...bets[1], settled: true, won: false, payout: 25 });
  assert.deepEqual(after[2], bets[2], 'a settled winner is not touched');
  assert.deepEqual(refunded.combat.arenaShow!.liveMarket, combat.arenaShow!.liveMarket);

  const twice = refundArenaShowBets(refunded.campaign, refunded.combat);
  assert.equal(twice.refunded, 0);
  assert.equal(twice.campaign, refunded.campaign);
  assert.equal(twice.combat, refunded.combat);
  assert.equal(twice.campaign.dinarii, 475);

  // No runtime / no bets → untouched refs.
  const legacy = makeCombat(campaign, [makeUnit('hero', 'player'), makeUnit('enemy', 'enemy')]);
  const none = refundArenaShowBets(campaign, legacy);
  assert.equal(none.campaign, campaign);
  assert.equal(none.combat, legacy);
  assert.equal(none.refunded, 0);
  const noBets = refundArenaShowBets(campaign, withLiveBets(base, []));
  assert.equal(noBets.refunded, 0);

  // Corrupt ticket amounts do not produce NaN; negative/NaN become zero.
  const corrupt = withLiveBets(base, [
    { id: 'c1', round: 0, side: 'house', amount: NaN, odds: 2, settled: false },
    { id: 'c2', round: 0, side: 'enemy', amount: -30, odds: 2, settled: false },
    null as unknown as ArenaShowLiveBet,
  ]);
  const dirty = refundArenaShowBets(campaign, corrupt);
  assert.equal(dirty.refunded, 0);
  assertFiniteDeep(dirty.combat);
  assert.equal(dirty.combat.arenaShow!.liveBets.length, 2, 'null tickets are dropped');
  assert.equal(dirty.combat.arenaShow!.liveBets.every((b) => b.settled), true);
}],
  ['isArenaShowLive is true only for an unfinished runtime on a non-terminal card', () => {
  const campaign = makeCampaign();
  assert.equal(isArenaShowLive(null), false);
  assert.equal(isArenaShowLive(undefined), false);
  const legacy = makeCombat(campaign, [makeUnit('hero', 'player'), makeUnit('enemy', 'enemy')]);
  assert.equal(isArenaShowLive(legacy), false);
  const started = startWith(campaign, [makeUnit('hero', 'player'), makeUnit('enemy', 'enemy')]);
  assert.equal(isArenaShowLive(started), true);
  assert.equal(isArenaShowLive(withRuntime(started, { finished: true })), false);
  assert.equal(isArenaShowLive({ ...started, phase: 'victory' }), false);
  assert.equal(isArenaShowLive({ ...started, phase: 'defeat' }), false);
}],
  ['advanceArenaShow is total on corrupt runtime fields and keeps every returned number finite', () => {
  const campaign = makeCampaign();
  const base = startWith(campaign, [
    makeUnit('hero', 'player', { visualArchetype: 'murmillo', hp: 100 }),
    makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo', hp: 100 }),
  ]);
  const corrupt = {
    ...base,
    arenaShow: {
      ...base.arenaShow,
      elapsedMs: NaN,
      sequence: 'many' as unknown as number,
      fighters: {
        hero: {
          cooldownMs: NaN,
          attackIntervalMs: -5,
          moveSpeed: -1,
          attackRange: 'x',
          attackStyle: 'bogus',
          specialElement: 'plasma',
          specialEvery: 0,
          attacksMade: 3.7,
          targetId: 'enemy',
          stunnedMs: -5,
          hasteMs: Infinity,
          damageMultiplier: NaN,
          weaponLabel: '',
        },
        enemy: null as unknown as ArenaShowFighterState,
      },
      pendingStrikes: [
        null,
        42,
        { attackerId: 'hero', targetId: 'enemy', dueAtMs: NaN, damage: Infinity, element: 'plasma', style: 'bogus' },
        { attackerId: 'ghost', targetId: 'enemy', dueAtMs: 10 },
      ] as unknown as ArenaShowRuntime['pendingStrikes'],
      hazards: [
        {},
        { x: NaN, y: 'z', radius: -1, damage: NaN, nextTickAtMs: 'x', expiresAtMs: -5 },
      ] as unknown as ArenaShowHazard[],
      liveBets: [
        null,
        { side: 'weird', amount: NaN, round: -3, odds: Infinity },
      ] as unknown as ArenaShowLiveBet[],
      liveMarket: null as unknown as ArenaShowRuntime['liveMarket'],
      teamBuff: { kind: 'bogus', expiresAtMs: NaN } as unknown as ArenaShowRuntime['teamBuff'],
      lastFall: { side: 'nope' } as unknown as ArenaShowRuntime['lastFall'],
      liveWinnings: NaN,
      finished: false,
      version: 1,
    },
  } as unknown as CombatState;
  // The enemy's null fighter should be lazily rebuilt from heuristics.
  let result: ReturnType<typeof advanceArenaShow> | undefined;
  assert.doesNotThrow(() => {
    result = advanceArenaShow(campaign, corrupt, 500);
  });
  assert.ok(result);
  assertFiniteDeep(result!.combat);
  assert.ok(result!.combat.arenaShow!.fighters.enemy);
  assert.ok(result!.combat.arenaShow!.fighters.enemy.attackIntervalMs >= 1);
  assert.ok(result!.combat.arenaShow!.fighters.enemy.specialEvery >= 1);
  assert.ok(result!.combat.arenaShow!.fighters.hero.specialEvery >= 1);
  assert.equal(result!.combat.arenaShow!.fighters.hero.attackStyle, 'slash', 'invalid style falls back to heuristics');
  assert.equal(result!.combat.arenaShow!.liveBets.length, 1, 'null live bets are dropped and the rest sanitised');
  assert.ok(['house', 'enemy'].includes(result!.combat.arenaShow!.liveBets[0].side));
  assert.ok(Array.isArray(result!.combat.arenaShow!.pendingStrikes));
  assert.ok(Array.isArray(result!.combat.arenaShow!.hazards));

  // A corrupt purse still yields a finite purse if a no-fall refund is applied.
  const broke: CampaignState = { ...campaign, dinarii: NaN };
  const noEnemySide = {
    ...base,
    units: base.units.filter((u) => u.faction !== 'enemy'),
  };
  const paid = advanceArenaShow(broke, withLiveBets(noEnemySide, [
    { id: 'b', round: 0, side: 'house', amount: 25, odds: 2, settled: false },
  ]), 50);
  assertFiniteDeep(paid.campaign);
  assert.equal(typeof paid.campaign.dinarii, 'number');
  assert.equal(paid.campaign.dinarii, 25);
}],
  ['arenaShow.ts contains no wall-clock, timer, RNG or DOM dependency', () => {
  const source = readFileSync(new URL('./arenaShow.ts', import.meta.url), 'utf8');
  for (const banned of ['Math.random', 'Date.now', 'new Date', 'setTimeout', 'setInterval', 'performance.now', 'requestAnimationFrame', 'document.', 'window.']) {
    assert.equal(source.includes(banned), false, `arenaShow.ts must not use ${banned}`);
  }
}],
  ['a full gladiator_games encounter runs to a real-time finish with consistent event envelopes', () => {
  const campaign = makeCampaign();
  const base = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  const started = startArenaShow(base, campaign);
  assert.ok(started.arenaShow);
  const result = runShow(campaign, started, 200, 500);
  const final = result.combat;
  assert.equal(final.arenaShow!.finished, true, 'the show must end on its own');
  assert.ok(final.phase === 'victory' || final.phase === 'defeat');
  assert.ok(result.calls > 1 && result.calls < 500);
  assert.ok(result.events.length > 0);
  assert.ok(result.events.some((e) => e.kind === 'hit'));
  assert.ok(result.events.some((e) => e.kind === 'defeat'));
  assert.equal(result.events.some((e) => e.kind === 'move'), false);
  for (const event of result.events) {
    assert.match(event.id, /^show_\d+_\d+$/);
    assert.equal(typeof event.seq, 'number');
    assert.equal(typeof event.stepIndex, 'number');
    assert.ok(Number.isFinite(event.toX) && Number.isFinite(event.toY));
  }
  if (final.lastActionEvents) {
    assert.ok(final.lastActionEvents.every((event) => event.seq === final.lastActionSeq));
  }
  assert.deepEqual(final.arenaShow!.pendingStrikes, []);
  assert.equal(final.arenaShow!.teamBuff, null);
  assertFiniteDeep(final);
  assertFiniteDeep(result.campaign);
}],
  ['Wave 8 Fight Plan catalog, labels and defaults match the contract', () => {
  assert.deepEqual(
    ARENA_SHOW_PLANS.map((plan) => plan.id),
    ['balanced', 'ferocity', 'discipline', 'spectacle']
  );
  assert.deepEqual(
    ARENA_SHOW_PLANS.map((plan) => plan.label),
    ['Balanced', 'Ferocity', 'Discipline', 'Spectacle']
  );
  assert.deepEqual(
    ARENA_SHOW_PLANS.map((plan) => plan.effectLine),
    [
      'No modifiers. The house fights as drilled.',
      '+22% house damage; the house takes +12% damage.',
      'The house takes −20% damage; −8% attack speed.',
      '+12% house attack speed; power strikes come one attack sooner (minimum every 2).',
    ]
  );
  assert.equal(new Set(ARENA_SHOW_PLANS.map((plan) => plan.id)).size, 4);
  assert.deepEqual(ARENA_SHOW_PLAN_DEFAULTS, {
    ferocityOutgoing: 1.22,
    ferocityIncoming: 1.12,
    disciplineIncoming: 0.80,
    disciplineAttackRate: 0.92,
    spectacleAttackRate: 1.12,
    spectaclePowerStrikeShift: 1,
  });
}],
  ['Wave 8 startArenaShow initializes balanced, and old runtimes without a plan read balanced', () => {
  const campaign = makeCampaign();
  const combat = duel(campaign);
  assert.equal(combat.arenaShow!.plan, 'balanced');
  assert.equal(arenaShowPlanOf(combat), 'balanced');

  const legacy = clone(combat);
  delete legacy.arenaShow!.plan;
  assert.equal('plan' in legacy.arenaShow!, false);
  assert.equal(arenaShowPlanOf(legacy), 'balanced');
  assert.equal(arenaShowPlanOf({} as CombatState), 'balanced');
  const bogus = {
    ...combat,
    arenaShow: { ...combat.arenaShow!, plan: 'berserk' as ArenaShowPlanId },
  };
  assert.equal(arenaShowPlanOf(bogus), 'balanced', 'an unknown stored plan falls back to balanced');

  // The setter accepts a legacy runtime without a plan; the default is balanced.
  const campaignSnapshot = clone(campaign);
  const legacySnapshot = clone(legacy);
  const chosen = setArenaShowPlan(legacy, 'ferocity');
  assert.equal(chosen.ok, true, chosen.message);
  assert.equal(chosen.combat.arenaShow!.plan, 'ferocity');
  assert.deepEqual(legacy, legacySnapshot, 'the legacy runtime is not mutated');
  assert.deepEqual(campaign, campaignSnapshot, 'no campaign/dinarii state is touched');
  assert.equal(setArenaShowPlan(legacy, 'balanced').combat, legacy, 'legacy balanced is a no-op');

  // Advancing a legacy runtime writes the default plan; a chosen plan rides through.
  const movedLegacy = advanceArenaShow(campaign, legacy, 50).combat;
  assert.equal(movedLegacy.arenaShow!.plan, 'balanced');
  const planned = applyPlan(combat, 'discipline');
  const advanced = advanceArenaShow(campaign, planned, 50).combat;
  assert.equal(advanced.arenaShow!.plan, 'discipline', 'advance must carry the chosen plan');
}],
  ['Wave 8 setArenaShowPlan gates invalid/absent/non-live/sealed windows and no-ops the same plan', () => {
  const campaign = makeCampaign();
  const base = duel(campaign);

  const invalid = setArenaShowPlan(base, 'berserk' as ArenaShowPlanId);
  assert.equal(invalid.ok, false);
  assert.equal(invalid.combat, base);
  assert.match(invalid.message, /Unknown Fight Plan/i);

  const noRuntime: CombatState = { ...base, arenaShow: undefined };
  const missing = setArenaShowPlan(noRuntime, 'ferocity');
  assert.equal(missing.ok, false);
  assert.equal(missing.combat, noRuntime);
  assert.match(missing.message, /arena show/i);

  const enemyPhase: CombatState = { ...base, phase: 'enemy' };
  const wrongPhase = setArenaShowPlan(enemyPhase, 'ferocity');
  assert.equal(wrongPhase.ok, false);
  assert.equal(wrongPhase.combat, enemyPhase);
  assert.match(wrongPhase.message, /sealed/i);

  const victoryPhase: CombatState = { ...base, phase: 'victory' };
  const over = setArenaShowPlan(victoryPhase, 'ferocity');
  assert.equal(over.ok, false);
  assert.equal(over.combat, victoryPhase);

  const finished = withRuntime(base, { finished: true });
  const done = setArenaShowPlan(finished, 'ferocity');
  assert.equal(done.ok, false);
  assert.equal(done.combat, finished);
  assert.match(done.message, /sealed/i);

  const sealedMarket = withRuntime(base, {
    liveMarket: { round: 1, lastFallSide: 'enemy', lastFallCycle: 1 },
  });
  const sealed = setArenaShowPlan(sealedMarket, 'ferocity');
  assert.equal(sealed.ok, false);
  assert.equal(sealed.combat, sealedMarket);
  assert.equal(sealed.message, 'The first fall has sealed the plan.');

  // Same plan → unchanged combat, ok:true (including legacy-balanced).
  const same = setArenaShowPlan(base, 'balanced');
  assert.equal(same.ok, true);
  assert.equal(same.combat, base);
  assert.match(same.message, /already fights/i);
  const planned = applyPlan(base, 'ferocity');
  const sameFerocity = setArenaShowPlan(planned, 'ferocity');
  assert.equal(sameFerocity.ok, true);
  assert.equal(sameFerocity.combat, planned);

  // A real change touches only runtime.plan and one prepended log line.
  const snapshot = clone(base);
  const changed = setArenaShowPlan(base, 'ferocity');
  assert.equal(changed.ok, true, changed.message);
  assert.notEqual(changed.combat, base);
  assert.deepEqual(base, snapshot, 'the input combat is not mutated');
  assert.equal(changed.combat.arenaShow!.plan, 'ferocity');
  assert.match(changed.message, /Fight Plan set to Ferocity/i);

  const { logs: oldLogs, arenaShow: oldShow, ...oldRest } = base;
  const { logs: newLogs, arenaShow: newShow, ...newRest } = changed.combat;
  assert.deepEqual(newRest, oldRest, 'nothing outside logs/arenaShow changes');
  const { plan: newPlan, ...newShowRest } = newShow!;
  const { plan: oldPlan, ...oldShowRest } = oldShow!;
  assert.equal(newPlan, 'ferocity');
  assert.equal(oldPlan, 'balanced');
  assert.deepEqual(newShowRest, oldShowRest, 'only runtime.plan changes');
  assert.equal(newLogs.length, oldLogs.length + 1);
  assert.equal(newLogs[0].tone, 'neutral');
  assert.match(newLogs[0].text, /Fight Plan.*Ferocity/i);
  assert.deepEqual(newLogs.slice(1), oldLogs.slice(0, newLogs.length - 1));

  // The log is readable, capped at 14, and avoids an existing id collision.
  const crowded = {
    ...base,
    logs: Array.from({ length: 14 }, (_, i) => ({
      id: i === 0 ? 'log_show_plan_ferocity' : `old_${i}`,
      turn: 1,
      text: 'old',
      tone: 'neutral' as const,
    })),
  };
  const logged = setArenaShowPlan(crowded, 'ferocity');
  assert.equal(logged.ok, true, logged.message);
  assert.equal(logged.combat.logs.length, 14);
  assert.equal(logged.combat.logs[0].id, 'log_show_plan_ferocity_2');
  assert.match(logged.combat.logs[0].text, /Fight Plan.*Ferocity.*22%/i);
  assert.equal(logged.combat.logs[13].id, 'old_12', 'the oldest log is dropped');

  // A real first fall (with another enemy still standing) seals the plan.
  let multi = startWith(campaign, [
    makeUnit('hero', 'player', { visualArchetype: 'murmillo', attack: 200, hp: 300 }),
    makeUnit('weak', 'enemy', { visualArchetype: 'murmillo', hp: 1 }),
    makeUnit('strong', 'enemy', { visualArchetype: 'murmillo', hp: 1000 }),
  ]);
  multi = position(multi, {
    hero: { x: 2, y: 2 },
    weak: { x: 2.9, y: 2 },
    strong: { x: 4.2, y: 3.2 },
  });
  multi = freezeFighter(multi, 'weak');
  multi = freezeFighter(multi, 'strong');
  const fell = advanceArenaShow(campaign, multi, 350).combat;
  assert.equal(fell.arenaShow!.liveMarket.round, 1);
  assert.equal(fell.arenaShow!.finished, false);
  assert.equal(fell.phase, 'player');
  const afterFall = setArenaShowPlan(fell, 'ferocity');
  assert.equal(afterFall.ok, false);
  assert.equal(afterFall.combat, fell);
  assert.match(afterFall.message, /first fall has sealed/i);
}],
  ['Wave 8 ferocity multiplies house outgoing by 1.22 and incoming-to-house by 1.12', () => {
  const campaign = makeCampaign();
  const heroTemplate = makeUnit('hero', 'player', { visualArchetype: 'murmillo', attack: 200, hp: 300 });
  const enemyTemplate = makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo', attack: 200, hp: 1000 });

  const houseWindup = (plan: ArenaShowPlanId) => {
    let c = duel(campaign, { attack: 200, hp: 300 }, { attack: 200, hp: 1000 });
    c = freezeFighter(c, 'enemy');
    c = applyPlan(c, plan);
    const windup = advanceArenaShow(campaign, c, 50);
    const strike = windup.combat.arenaShow!.pendingStrikes.find((s) => s.attackerId === 'hero');
    assert.ok(strike);
    return { strike, combat: windup.combat };
  };
  const balancedHouse = houseWindup('balanced');
  const ferocityHouse = houseWindup('ferocity');
  assert.equal(
    balancedHouse.strike.damage,
    expectedDamage(heroTemplate, enemyTemplate, { attacksMade: 1 })
  );
  assert.equal(
    ferocityHouse.strike.damage,
    expectedDamage(heroTemplate, enemyTemplate, { attacksMade: 1, outgoing: 1.22 })
  );
  assert.ok(ferocityHouse.strike.damage > balancedHouse.strike.damage);

  const resolvedHouse = advanceArenaShow(campaign, ferocityHouse.combat, 300);
  const houseHit = resolvedHouse.events.find((e) => e.kind === 'hit' && e.unitId === 'enemy');
  assert.ok(houseHit);
  assert.equal(houseHit.damage, ferocityHouse.strike.damage, 'outgoing is not applied twice');
  assert.equal(
    resolvedHouse.combat.units.find((u) => u.id === 'enemy')!.hp,
    1000 - ferocityHouse.strike.damage
  );

  const enemyWindup = (plan: ArenaShowPlanId) => {
    let c = duel(campaign, { attack: 20, hp: 300 }, { attack: 200, hp: 1000 });
    c = freezeFighter(c, 'hero');
    c = applyPlan(c, plan);
    const windup = advanceArenaShow(campaign, c, 50);
    const strike = windup.combat.arenaShow!.pendingStrikes.find((s) => s.attackerId === 'enemy');
    assert.ok(strike);
    return { strike, combat: windup.combat };
  };
  const balancedEnemy = enemyWindup('balanced');
  const ferocityEnemy = enemyWindup('ferocity');
  assert.equal(
    ferocityEnemy.strike.damage,
    balancedEnemy.strike.damage,
    'ferocity leaves enemy outgoing untouched'
  );

  const balancedResolved = advanceArenaShow(campaign, balancedEnemy.combat, 300);
  const ferocityResolved = advanceArenaShow(campaign, ferocityEnemy.combat, 300);
  const balancedHit = balancedResolved.events.find((e) => e.kind === 'hit' && e.unitId === 'hero');
  const ferocityHit = ferocityResolved.events.find((e) => e.kind === 'hit' && e.unitId === 'hero');
  assert.ok(balancedHit && ferocityHit);
  assert.equal(balancedHit.damage, balancedEnemy.strike.damage);
  assert.equal(ferocityHit.damage, Math.round(balancedEnemy.strike.damage * 1.12));
  assert.equal(
    ferocityResolved.combat.units.find((u) => u.id === 'hero')!.hp,
    300 - ferocityHit.damage
  );
}],
  ['Wave 8 discipline multiplies incoming house damage by 0.80 and house attack rate by 0.92, stacking with haste/chant', () => {
  const campaign = makeCampaign();
  const cooldownFor = (plan: ArenaShowPlanId, haste = 0, chant = false): number => {
    let c = duel(campaign, {}, { attack: 0 });
    c = freezeFighter(c, 'enemy');
    c = applyPlan(c, plan);
    if (haste > 0) c = withFighter(c, 'hero', { hasteMs: haste });
    if (chant) c = teamBuff(c, 'chant', 10000);
    const res = advanceArenaShow(campaign, c, 50);
    assert.equal(res.events[0].kind, 'attack');
    return res.combat.arenaShow!.fighters.hero.cooldownMs;
  };
  assert.equal(cooldownFor('balanced'), 1100);
  assert.equal(cooldownFor('ferocity'), 1100, 'ferocity has no attack-rate modifier');
  assert.equal(cooldownFor('discipline'), 1196, '1100 / 0.92, rounded');
  assert.equal(cooldownFor('spectacle'), 982, '1100 / 1.12, rounded');
  assert.equal(cooldownFor('discipline', 500, true), 866, 'haste × chant × 0.92 stack');
  assert.equal(cooldownFor('spectacle', 500, true), 712, 'haste × chant × 1.12 stack');
  assert.equal(cooldownFor('ferocity', 500, true), 797, 'ferocity adds no rate modifier');

  const enemyCooldown = (plan: ArenaShowPlanId): number => {
    let c = duel(campaign, { attack: 0 }, { attack: 20 });
    c = freezeFighter(c, 'hero');
    c = applyPlan(c, plan);
    const res = advanceArenaShow(campaign, c, 50);
    return res.combat.arenaShow!.fighters.enemy.cooldownMs;
  };
  for (const plan of ['balanced', 'ferocity', 'discipline', 'spectacle'] as ArenaShowPlanId[]) {
    assert.equal(enemyCooldown(plan), 1100, `enemy cadence is unchanged under ${plan}`);
  }

  const enemyStrikeIntoHouse = (plan: ArenaShowPlanId) => {
    let c = duel(campaign, { attack: 20, hp: 300 }, { attack: 200, hp: 1000 });
    c = freezeFighter(c, 'hero');
    c = applyPlan(c, plan);
    const windup = advanceArenaShow(campaign, c, 50);
    const strike = windup.combat.arenaShow!.pendingStrikes.find((s) => s.attackerId === 'enemy');
    assert.ok(strike);
    const resolved = advanceArenaShow(campaign, windup.combat, 300);
    const hit = resolved.events.find((e) => e.kind === 'hit' && e.unitId === 'hero');
    assert.ok(hit);
    return {
      strike: strike.damage,
      hit: hit.damage,
      hp: resolved.combat.units.find((u) => u.id === 'hero')!.hp,
    };
  };
  const balancedIncoming = enemyStrikeIntoHouse('balanced');
  const disciplinedIncoming = enemyStrikeIntoHouse('discipline');
  assert.equal(
    disciplinedIncoming.strike,
    balancedIncoming.strike,
    'discipline does not change enemy outgoing'
  );
  assert.equal(balancedIncoming.hit, balancedIncoming.strike);
  const expectedDisciplined = Math.round(balancedIncoming.strike * 0.80);
  assert.equal(disciplinedIncoming.hit, expectedDisciplined);
  assert.equal(disciplinedIncoming.hp, 300 - expectedDisciplined);

  // The minimum of 3 damage is kept even after discipline.
  let weak = duel(campaign, {}, { attack: 10, hp: 1000 });
  weak = freezeFighter(weak, 'hero');
  weak = applyPlan(weak, 'discipline');
  const weakWindup = advanceArenaShow(campaign, weak, 50);
  const weakStrike = weakWindup.combat.arenaShow!.pendingStrikes.find((s) => s.attackerId === 'enemy');
  assert.ok(weakStrike);
  assert.equal(weakStrike.damage, 3);
  const weakResolved = advanceArenaShow(campaign, weakWindup.combat, 300);
  const weakHit = weakResolved.events.find((e) => e.kind === 'hit' && e.unitId === 'hero');
  assert.ok(weakHit);
  assert.equal(weakHit.damage, 3, 'minimum 3 damage survives the 0.80 multiplier');

  // Discipline/spectacle do not change house outgoing damage.
  const houseDamage = (plan: ArenaShowPlanId): number => {
    let c = duel(campaign, { attack: 200, hp: 300 }, { attack: 0, hp: 1000 });
    c = freezeFighter(c, 'enemy');
    c = applyPlan(c, plan);
    const windup = advanceArenaShow(campaign, c, 50);
    return windup.combat.arenaShow!.pendingStrikes.find((s) => s.attackerId === 'hero')!.damage;
  };
  assert.equal(houseDamage('discipline'), houseDamage('balanced'));
  assert.equal(houseDamage('spectacle'), houseDamage('balanced'));
}],
  ['Wave 8 ferocity outgoing stacks multiplicatively with laurels', () => {
  const campaign = makeCampaign();
  const heroTemplate = makeUnit('hero', 'player', { visualArchetype: 'murmillo', attack: 200 });
  const enemyTemplate = makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo', armor: 3 });
  let c = duel(campaign, { attack: 200, armor: 0 }, { attack: 0, armor: 3 });
  c = freezeFighter(c, 'enemy');
  c = applyPlan(c, 'ferocity');
  c = teamBuff(c, 'laurels', 10000);
  const windup = advanceArenaShow(campaign, c, 50);
  const strike = windup.combat.arenaShow!.pendingStrikes.find((s) => s.attackerId === 'hero');
  assert.ok(strike);
  assert.equal(
    strike.damage,
    expectedDamage(heroTemplate, enemyTemplate, { attacksMade: 1, damageMult: 1.15, outgoing: 1.22 })
  );
}],
  ['Wave 8 spectacle shortens only the house power-strike cadence (every 4→3, every 3→2)', () => {
  const campaign = makeCampaign();
  const flags = (plan: ArenaShowPlanId, houseEvery: number, enemyEvery: number) => {
    let c = duel(campaign, { attack: 1, hp: 1000 }, { attack: 1, hp: 1000 });
    c = withFighter(c, 'hero', {
      attackIntervalMs: 1,
      specialEvery: houseEvery,
      cooldownMs: 0,
      moveSpeed: 0,
      attacksMade: 0,
    });
    c = withFighter(c, 'enemy', {
      attackIntervalMs: 1,
      specialEvery: enemyEvery,
      cooldownMs: 0,
      moveSpeed: 0,
      attacksMade: 0,
    });
    c = applyPlan(c, plan);
    const res = advanceArenaShow(campaign, c, 200);
    const specialsOf = (id: string): boolean[] =>
      res.combat.arenaShow!.pendingStrikes
        .filter((strike) => strike.attackerId === id)
        .map((strike) => strike.isSpecial);
    return {
      house: specialsOf('hero'),
      enemy: specialsOf('enemy'),
      storedHouseEvery: res.combat.arenaShow!.fighters.hero.specialEvery,
    };
  };
  assert.deepEqual(flags('balanced', 4, 4).house, [false, false, false, true]);
  assert.deepEqual(flags('ferocity', 4, 4).house, [false, false, false, true]);
  assert.deepEqual(flags('discipline', 4, 4).house, [false, false, false, true]);
  assert.deepEqual(flags('spectacle', 4, 4).house, [false, false, true, false], 'humanoids 4→3');
  assert.deepEqual(flags('spectacle', 3, 3).house, [false, true, false, true], 'beasts/casters 3→2');
  assert.equal(flags('spectacle', 4, 4).storedHouseEvery, 4, 'the base cadence stays stored');
  assert.deepEqual(flags('spectacle', 4, 4).enemy, [false, false, false, true], 'enemy cadence unchanged');
  assert.deepEqual(flags('spectacle', 4, 3).enemy, [false, false, true, false], 'enemy cadence unchanged');
  // Floor of 2: a corrupt every-1 value still yields no faster than every 2.
  assert.deepEqual(flags('spectacle', 1, 1).house, [false, true, false, true]);
}],
  ['Wave 8 plan modifiers apply to hazard and overload-splash damage on the house only', () => {
  const campaign = makeCampaign();
  const hazardRun = (plan: ArenaShowPlanId) => {
    let c = startWith(campaign, [
      makeUnit('hero', 'player', { visualArchetype: 'murmillo', attack: 0, hp: 300 }),
      makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo', attack: 0, hp: 300 }),
    ]);
    c = position(c, { hero: { x: 1.5, y: 1.5 }, enemy: { x: 4, y: 3 } });
    c = freezeFighter(c, 'hero');
    c = freezeFighter(c, 'enemy');
    c = applyPlan(c, plan);
    c = withHazards(c, [
      { id: 'h_house', kind: 'burning_oil', x: 1.5, y: 1.5, radius: 0.5, nextTickAtMs: 0, expiresAtMs: 0, damage: 5 },
      { id: 'h_enemy', kind: 'burning_oil', x: 4, y: 3, radius: 0.5, nextTickAtMs: 0, expiresAtMs: 0, damage: 5 },
    ]);
    const res = advanceArenaShow(campaign, c, 50);
    const hitFor = (id: string) =>
      res.events.find((e) => e.kind === 'hit' && e.label === 'Burning oil' && e.unitId === id);
    const houseHit = hitFor('hero');
    const enemyHit = hitFor('enemy');
    assert.ok(houseHit && enemyHit);
    return {
      house: houseHit.damage,
      enemy: enemyHit.damage,
      houseHp: res.combat.units.find((u) => u.id === 'hero')!.hp,
    };
  };
  const hazard = {
    balanced: hazardRun('balanced'),
    ferocity: hazardRun('ferocity'),
    discipline: hazardRun('discipline'),
    spectacle: hazardRun('spectacle'),
  };
  assert.equal(hazard.balanced.house, 5);
  assert.equal(hazard.ferocity.house, 6, 'round(5 × 1.12)');
  assert.equal(hazard.discipline.house, 4, '5 × 0.80');
  assert.equal(hazard.spectacle.house, 5);
  assert.equal(hazard.ferocity.houseHp, 300 - hazard.ferocity.house);
  for (const plan of ['ferocity', 'discipline', 'spectacle'] as ArenaShowPlanId[]) {
    assert.equal(hazard[plan].enemy, 5, `enemy hazard damage is unchanged under ${plan}`);
  }

  const splashRun = (plan: ArenaShowPlanId) => {
    let c = startWith(campaign, [
      makeUnit('hero', 'player', { visualArchetype: 'murmillo', attack: 0, hp: 1000 }),
      makeUnit('ally', 'player', { visualArchetype: 'murmillo', attack: 0, hp: 1000 }),
      makeUnit('caster', 'enemy', { visualArchetype: 'logician', attack: 200, hp: 1000 }),
    ]);
    // The caster targets the nearest house unit (hero); ally is inside the
    // splash radius around hero but farther from the caster.
    c = position(c, { hero: { x: 2, y: 2 }, ally: { x: 2.5, y: 2 }, caster: { x: 1, y: 2 } });
    c = freezeFighter(c, 'hero');
    c = freezeFighter(c, 'ally');
    c = applyPlan(c, plan);
    c = withUnit(c, 'hero', { prime: 'oiled' });
    const res = advanceArenaShow(campaign, c, 500);
    const splash = res.events.find((e) => e.kind === 'hit' && e.isSplash && e.unitId === 'ally');
    assert.ok(splash, 'overload splash must land on the neighbouring house unit');
    return {
      enemy: splash.damage,
      hp: res.combat.units.find((u) => u.id === 'ally')!.hp,
    };
  };
  const splash = {
    balanced: splashRun('balanced'),
    ferocity: splashRun('ferocity'),
    discipline: splashRun('discipline'),
    spectacle: splashRun('spectacle'),
  };
  assert.equal(splash.balanced.enemy, 8);
  assert.equal(splash.ferocity.enemy, 9, 'round(8 × 1.12)');
  assert.equal(splash.discipline.enemy, 6, 'round(8 × 0.80)');
  assert.equal(splash.spectacle.enemy, 8);
  assert.equal(splash.discipline.hp, 1000 - splash.discipline.enemy);
}],
  ['Wave 8 Fight Plan is deterministic and survives a save round-trip (legacy planless saves read balanced)', () => {
  const campaign = makeCampaign();
  let base = duel(campaign, { attack: 200, hp: 300 }, { attack: 200, hp: 1000 });
  base = applyPlan(base, 'ferocity');
  const inputSnapshot = clone(base);
  const a = advanceArenaShow(campaign, clone(base), 500);
  const b = advanceArenaShow(campaign, clone(base), 500);
  assert.deepEqual(a.combat, b.combat, 'equal inputs + equal dt deep-equal');
  assert.deepEqual(a.events, b.events);
  assert.equal(a.combat.arenaShow!.plan, 'ferocity');
  assert.deepEqual(base, inputSnapshot, 'advance never mutates its input');

  const payload = createSavePayload(campaign, a.combat, 'combat', [], 'fight plan');
  const round = JSON.parse(JSON.stringify(payload)) as typeof payload;
  assert.equal(round.combat!.arenaShow!.plan, 'ferocity', 'the chosen plan is in the save payload');
  assert.equal(arenaShowPlanOf(round.combat!), 'ferocity');
  const afterLoad = advanceArenaShow(campaign, round.combat!, 50).combat;
  assert.equal(afterLoad.arenaShow!.plan, 'ferocity', 'the plan survives advance after load');

  // A legacy/older save whose runtime has no plan field loads and reads balanced.
  const legacy = clone(round.combat!);
  delete legacy.arenaShow!.plan;
  const legacyPayload = createSavePayload(campaign, legacy, 'combat', [], 'legacy fight plan');
  const legacyRound = JSON.parse(JSON.stringify(legacyPayload)) as typeof legacyPayload;
  assert.equal(
    Object.prototype.hasOwnProperty.call(legacyRound.combat!.arenaShow!, 'plan'),
    false,
    'no normalizer invents a plan on legacy combat'
  );
  assert.equal(arenaShowPlanOf(legacyRound.combat!), 'balanced');
  const legacyAdvanced = advanceArenaShow(campaign, clone(legacyRound.combat!), 50).combat;
  assert.equal(legacyAdvanced.arenaShow!.plan, 'balanced', 'legacy runtime advances as balanced');

  const changed = setArenaShowPlan(legacyRound.combat!, 'discipline');
  assert.equal(changed.ok, true, changed.message);
  assert.equal(changed.combat.arenaShow!.plan, 'discipline');
  const moved = advanceArenaShow(campaign, changed.combat, 50).combat;
  assert.equal(moved.arenaShow!.plan, 'discipline');
}],
  ['Wave 10 constants, start fields, and the total momentum view', () => {
  assert.deepEqual(
    { ...ARENA_SHOW_MOMENTUM_GAIN },
    { houseFall: 55, houseCombo: 15, enemyFallLoss: 25 }
  );
  assert.deepEqual(
    { ...ARENA_SHOW_SURGE },
    {
      threshold: 100,
      durationMs: 8000,
      damageMultiplier: 1.15,
      attackRateMultiplier: 1.15,
      moveSpeedMultiplier: 1.1,
    }
  );
  assert.equal(
    ARENA_SHOW_SURGE_MESSAGE,
    'The mob is on its feet — CROWD SURGE! The house fights on the roar.'
  );

  const campaign = makeCampaign();
  const combat = duel(campaign, {}, { attack: 0 });
  assert.equal(combat.arenaShow!.momentum, 0);
  assert.equal(combat.arenaShow!.surgeUntilMs, 0);
  assert.equal(combat.arenaShow!.surgeCount, 0);
  assert.deepEqual(arenaShowMomentumOf(combat), {
    momentum: 0,
    surgeActive: false,
    surgeRemainingMs: 0,
    surgeCount: 0,
  });

  // Legacy runtimes without the Wave 10 fields read as zero and advance safely.
  const legacy = clone(combat);
  delete legacy.arenaShow!.momentum;
  delete legacy.arenaShow!.surgeUntilMs;
  delete legacy.arenaShow!.surgeCount;
  assert.deepEqual(arenaShowMomentumOf(legacy), {
    momentum: 0,
    surgeActive: false,
    surgeRemainingMs: 0,
    surgeCount: 0,
  });
  const advanced = advanceArenaShow(campaign, legacy, 50).combat;
  assert.equal(advanced.arenaShow!.momentum, 0);
  assert.equal(advanced.arenaShow!.surgeUntilMs, 0);
  assert.equal(advanced.arenaShow!.surgeCount, 0);

  // A live surge clock is exactly elapsed < until and the remainder counts down.
  const active = withRuntime(combat, { momentum: 42, surgeUntilMs: 5000, surgeCount: 2 });
  assert.deepEqual(arenaShowMomentumOf(active), {
    momentum: 42,
    surgeActive: true,
    surgeRemainingMs: 5000,
    surgeCount: 2,
  });
  const elapsed200 = withRuntime(active, { elapsedMs: 200 });
  assert.deepEqual(arenaShowMomentumOf(elapsed200), {
    momentum: 42,
    surgeActive: true,
    surgeRemainingMs: 4800,
    surgeCount: 2,
  });
  const atDeadline = withRuntime(active, { elapsedMs: 5000 });
  assert.deepEqual(arenaShowMomentumOf(atDeadline), {
    momentum: 42,
    surgeActive: false,
    surgeRemainingMs: 0,
    surgeCount: 2,
  });
  const finished: CombatState = {
    ...active,
    phase: 'victory',
    arenaShow: { ...active.arenaShow!, finished: true },
  };
  assert.deepEqual(arenaShowMomentumOf(finished), {
    momentum: 42,
    surgeActive: false,
    surgeRemainingMs: 0,
    surgeCount: 2,
  });
  // A terminal card is not live even if its runtime is still flagged unfinished.
  const terminalCard: CombatState = { ...active, phase: 'defeat' };
  assert.equal(arenaShowMomentumOf(terminalCard).surgeActive, false);

  // Missing and corrupt runtimes/fields stay finite and non-negative.
  const noRuntime = { ...combat, arenaShow: undefined } as CombatState;
  assert.deepEqual(arenaShowMomentumOf(noRuntime), {
    momentum: 0,
    surgeActive: false,
    surgeRemainingMs: 0,
    surgeCount: 0,
  });
  const corrupt = withRuntime(combat, {
    momentum: Number.NaN,
    surgeUntilMs: Number.POSITIVE_INFINITY,
    surgeCount: -3,
  });
  assert.deepEqual(arenaShowMomentumOf(corrupt), {
    momentum: 0,
    surgeActive: false,
    surgeRemainingMs: 0,
    surgeCount: 0,
  });
  const fractional = withRuntime(combat, {
    elapsedMs: 100,
    momentum: 55.9,
    surgeUntilMs: 900,
    surgeCount: 1.9,
  });
  assert.deepEqual(arenaShowMomentumOf(fractional), {
    momentum: 55,
    surgeActive: true,
    surgeRemainingMs: 800,
    surgeCount: 1,
  });
  // Corrupt huge momentum must not spin the threshold-subtraction loop forever
  // (1e20 - 100 === 1e20 in doubles) and must read back below the threshold.
  const huge = withRuntime(combat, { momentum: 1e20, surgeUntilMs: 0, surgeCount: 0 });
  assert.equal(arenaShowMomentumOf(huge).momentum, ARENA_SHOW_SURGE.threshold - 1);
  let hugeKill = duel(
    campaign,
    { attack: 20, hp: 300, armor: 0 },
    { attack: 0, hp: 1, maxHp: 60, armor: 0 }
  );
  hugeKill = freezeFighter(hugeKill, 'enemy');
  hugeKill = withRuntime(hugeKill, { momentum: 1e20, surgeUntilMs: 0, surgeCount: 0 });
  const hugeWindup = advanceArenaShow(campaign, hugeKill, 50);
  const hugeAdvance = advanceArenaShow(hugeWindup.campaign, hugeWindup.combat, 260).combat;
  assert.ok(Number.isFinite(hugeAdvance.arenaShow!.momentum));
  assert.ok(
    hugeAdvance.arenaShow!.momentum! < ARENA_SHOW_SURGE.threshold,
    'a fall from corrupt momentum resolves to a normal sub-threshold remainder'
  );
  assert.equal(hugeAdvance.arenaShow!.surgeCount, 1);
  assert.equal(hugeAdvance.arenaShow!.momentum, 54);
}],
  ['Wave 10 enemy falls add 55 through strikes, external deaths, hazards and splash kills', () => {
  const campaign = makeCampaign();

  // A strike that kills the last enemy: the final blow still counts.
  let strikeKill = duel(campaign, { attack: 20, hp: 300, armor: 0 }, { attack: 0, hp: 1, maxHp: 60, armor: 0 });
  strikeKill = freezeFighter(strikeKill, 'enemy');
  const windup = advanceArenaShow(campaign, strikeKill, 50);
  const landed = advanceArenaShow(windup.campaign, windup.combat, 260);
  assert.equal(landed.combat.phase, 'victory');
  assert.equal(landed.combat.arenaShow!.elapsedMs, 310);
  assert.equal(landed.combat.arenaShow!.momentum, 55);
  assert.equal(landed.combat.arenaShow!.surgeCount, 0);
  // Calling again after the finish is inert and does not re-award the fall.
  assert.equal(advanceArenaShow(landed.campaign, landed.combat, 100).combat.arenaShow!.momentum, 55);

  // An external kill (overdose/sabotage/removed HP bar) runs the same handleDeath path.
  let external = duel(campaign, { attack: 0, hp: 300 }, { attack: 0, hp: 100 });
  external = freezeFighter(external, 'enemy');
  external = freezeFighter(external, 'hero');
  external = {
    ...external,
    units: external.units.map((unit) => (unit.id === 'enemy' ? { ...unit, hp: 0 } : unit)),
  };
  const externalTick = advanceArenaShow(campaign, external, 50);
  assert.equal(externalTick.combat.phase, 'victory');
  assert.equal(externalTick.combat.arenaShow!.momentum, 55);

  // A burning-oil hazard kill adds the same 55 and nothing else.
  let hazard = startWith(
    campaign,
    [
      makeUnit('hero', 'player', { visualArchetype: 'murmillo', hp: 100, maxHp: 100, attack: 0 }),
      makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo', hp: 3, maxHp: 3, attack: 0 }),
    ],
    { arenaStipulation: 'burning_sand' }
  );
  hazard = position(hazard, { hero: { x: 4.5, y: 3.5 }, enemy: { x: 1.05, y: 1.05 } });
  hazard = freezeFighter(hazard, 'hero');
  hazard = freezeFighter(hazard, 'enemy');
  const hazardTick = advanceArenaShow(campaign, hazard, 2000);
  assert.equal(hazardTick.combat.phase, 'victory');
  assert.equal(hazardTick.combat.arenaShow!.elapsedMs, 900);
  assert.equal(hazardTick.combat.arenaShow!.momentum, 55);

  // An Overload splash kill: the combo adds 15 once and the fall adds 55.
  let splash = startWith(campaign, [
    makeUnit('hero', 'player', {
      visualArchetype: 'sentinel',
      hp: 300,
      maxHp: 300,
      attack: 20,
      armor: 0,
      abilityIds: ['beast_swoop'],
    }),
    makeUnit('enemy_a', 'enemy', {
      visualArchetype: 'murmillo',
      hp: 200,
      maxHp: 200,
      attack: 0,
      armor: 0,
      prime: 'oiled',
    }),
    makeUnit('enemy_b', 'enemy', {
      visualArchetype: 'murmillo',
      hp: 2,
      maxHp: 30,
      attack: 0,
      armor: 0,
    }),
  ]);
  splash = position(splash, {
    hero: { x: 2, y: 2 },
    enemy_a: { x: 2.8, y: 2 },
    enemy_b: { x: 3.2, y: 2 },
  });
  splash = freezeFighter(splash, 'enemy_a');
  splash = freezeFighter(splash, 'enemy_b');
  splash = withFighter(splash, 'hero', { attacksMade: 3 });
  const splashWindup = advanceArenaShow(campaign, splash, 50);
  const splashLanded = advanceArenaShow(splashWindup.campaign, splashWindup.combat, 290);
  assert.equal(splashLanded.combat.combosTriggered, 1);
  assert.equal(splashLanded.combat.enemiesDefeated, 1);
  assert.equal(splashLanded.combat.arenaShow!.momentum, 70, '15 combo + 55 fall, once each');
  assert.equal(splashLanded.combat.arenaShow!.surgeCount, 0);
}],
  ['Wave 10 house falls cost 25 clamped at 0; house combos add 15 and enemy combos add nothing', () => {
  const campaign = makeCampaign();

  // House fall from momentum 0 clamps to 0.
  let zero = duel(campaign, { hp: 1, maxHp: 60, attack: 0, armor: 0 }, { attack: 60, hp: 300, maxHp: 300 });
  zero = freezeFighter(zero, 'hero');
  const zeroWindup = advanceArenaShow(campaign, zero, 50);
  const zeroLanded = advanceArenaShow(zeroWindup.campaign, zeroWindup.combat, 260);
  assert.equal(zeroLanded.combat.phase, 'defeat');
  assert.equal(zeroLanded.combat.arenaShow!.momentum, 0);

  // House fall from 40 loses 25.
  let losing = duel(campaign, { hp: 1, maxHp: 60, attack: 0, armor: 0 }, { attack: 60, hp: 300, maxHp: 300 });
  losing = freezeFighter(losing, 'hero');
  losing = withRuntime(losing, { momentum: 40 });
  const losingWindup = advanceArenaShow(campaign, losing, 50);
  const losingLanded = advanceArenaShow(losingWindup.campaign, losingWindup.combat, 260);
  assert.equal(losingLanded.combat.phase, 'defeat');
  assert.equal(losingLanded.combat.arenaShow!.momentum, 15, '40 − 25');

  // A house Overload combo adds 15 once even when multiple splash hits land.
  let houseCombo = startWith(campaign, [
    makeUnit('hero', 'player', {
      visualArchetype: 'sentinel',
      hp: 300,
      maxHp: 300,
      attack: 20,
      armor: 0,
      abilityIds: ['beast_swoop'],
    }),
    makeUnit('enemy_a', 'enemy', {
      visualArchetype: 'murmillo',
      hp: 200,
      maxHp: 200,
      attack: 0,
      armor: 0,
      prime: 'oiled',
    }),
    makeUnit('enemy_b', 'enemy', {
      visualArchetype: 'murmillo',
      hp: 30,
      maxHp: 30,
      shield: 3,
      attack: 0,
      armor: 0,
    }),
  ]);
  houseCombo = position(houseCombo, {
    hero: { x: 2, y: 2 },
    enemy_a: { x: 2.8, y: 2 },
    enemy_b: { x: 3.2, y: 2 },
  });
  houseCombo = freezeFighter(houseCombo, 'enemy_a');
  houseCombo = freezeFighter(houseCombo, 'enemy_b');
  houseCombo = withFighter(houseCombo, 'hero', { attacksMade: 3 });
  const comboWindup = advanceArenaShow(campaign, houseCombo, 50);
  const comboLanded = advanceArenaShow(comboWindup.campaign, comboWindup.combat, 290);
  assert.ok(comboLanded.events.some((event) => event.kind === 'combo' && event.comboId === 'overload'));
  assert.equal(comboLanded.combat.arenaShow!.momentum, 15, 'one combo event = one +15 gain');
  assert.equal(comboLanded.combat.units.find((unit) => unit.id === 'enemy_b')!.hp, 30 - 8 + 3, 'splash hp after shield');

  // A house combo killing blow: +15 combo and +55 fall, no double count.
  let comboKill = startWith(campaign, [
    makeUnit('hero', 'player', {
      visualArchetype: 'sentinel',
      hp: 300,
      maxHp: 300,
      attack: 20,
      armor: 0,
      abilityIds: ['promethium_igniter'],
    }),
    makeUnit('enemy', 'enemy', {
      visualArchetype: 'murmillo',
      hp: 1,
      maxHp: 60,
      attack: 0,
      armor: 4,
      prime: 'frosted',
    }),
  ]);
  comboKill = position(comboKill, { hero: { x: 2, y: 2 }, enemy: { x: 2.9, y: 2 } });
  comboKill = freezeFighter(comboKill, 'enemy');
  comboKill = withFighter(comboKill, 'hero', { attacksMade: 3 });
  const comboKillWindup = advanceArenaShow(campaign, comboKill, 50);
  const comboKillLanded = advanceArenaShow(comboKillWindup.campaign, comboKillWindup.combat, 290);
  assert.equal(comboKillLanded.combat.combosTriggered, 1);
  assert.equal(comboKillLanded.combat.enemiesDefeated, 1);
  assert.equal(comboKillLanded.combat.arenaShow!.momentum, 70, '15 + 55 exactly once each');

  // An enemy attacker's detonated combo feeds the mob nothing.
  let enemyCombo = duel(
    campaign,
    { visualArchetype: 'murmillo', attack: 20, hp: 300, maxHp: 300, armor: 0, prime: 'frosted', abilityIds: [] },
    { visualArchetype: 'sentinel', attack: 20, hp: 1000, maxHp: 1000, abilityIds: ['beast_swoop'] },
    {}
  );
  enemyCombo = freezeFighter(enemyCombo, 'hero');
  enemyCombo = withFighter(enemyCombo, 'enemy', { attacksMade: 3 });
  const enemyWindup = advanceArenaShow(campaign, enemyCombo, 50);
  assert.equal(enemyWindup.combat.arenaShow!.pendingStrikes[0].attackerId, 'enemy');
  const enemyLanded = advanceArenaShow(enemyWindup.campaign, enemyWindup.combat, 290);
  assert.ok(enemyLanded.events.some((event) => event.kind === 'combo' && event.comboId === 'superconduct'));
  assert.equal(enemyLanded.combat.combosTriggered, 1);
  assert.equal(enemyLanded.combat.arenaShow!.momentum, 0, 'enemy combos add nothing');
}],
  ['Wave 10 crossing 100 triggers a surge with carry-over, exact message and combo log; the final blow counts', () => {
  const campaign = makeCampaign();
  let combat = duel(campaign, { attack: 20, hp: 300, armor: 0 }, { attack: 0, hp: 1, maxHp: 60, armor: 0 });
  combat = freezeFighter(combat, 'enemy');
  combat = withRuntime(combat, { momentum: 90 });
  const windup = advanceArenaShow(campaign, combat, 50);
  const landed = advanceArenaShow(windup.campaign, windup.combat, 260);
  const show = landed.combat.arenaShow!;
  assert.equal(show.elapsedMs, 310);
  assert.equal(show.finished, true);
  assert.equal(show.momentum, 45, '90 + 55 = 145 → subtract 100 and keep 45');
  assert.equal(show.surgeUntilMs, 310 + ARENA_SHOW_SURGE.durationMs);
  assert.equal(show.surgeCount, 1);
  assert.deepEqual(landed.messages, [ARENA_SHOW_SURGE_MESSAGE]);
  assert.equal(ARENA_SHOW_SURGE_MESSAGE, 'The mob is on its feet — CROWD SURGE! The house fights on the roar.');
  const surgeLogs = landed.combat.logs.filter((entry) => entry.tone === 'combo' && /crowd surge/i.test(entry.text));
  assert.equal(surgeLogs.length, 1, 'exactly one combo-tone Crowd Surge log line');
  const view = arenaShowMomentumOf(landed.combat);
  assert.deepEqual(view, { momentum: 45, surgeActive: false, surgeRemainingMs: 0, surgeCount: 1 }, 'a finished show has no live surge');

  // An already-active surge is extended by 8 s from its current end.
  let extending = duel(campaign, { attack: 20, hp: 300, armor: 0 }, { attack: 0, hp: 1, maxHp: 60, armor: 0 });
  extending = freezeFighter(extending, 'enemy');
  extending = withRuntime(extending, { momentum: 90, surgeUntilMs: 5000, surgeCount: 1 });
  const extWindup = advanceArenaShow(campaign, extending, 50);
  const extLanded = advanceArenaShow(extWindup.campaign, extWindup.combat, 260);
  assert.equal(extLanded.combat.arenaShow!.surgeUntilMs, 5000 + 8000, 'max(5000, 310) + 8000');
  assert.equal(extLanded.combat.arenaShow!.surgeCount, 2);
  assert.equal(extLanded.combat.arenaShow!.momentum, 45);
  assert.deepEqual(extLanded.messages, [ARENA_SHOW_SURGE_MESSAGE]);

  // An expired surge restarts from now rather than reusing the stale deadline.
  let expired = duel(campaign, { attack: 20, hp: 300, armor: 0 }, { attack: 0, hp: 1, maxHp: 60, armor: 0 });
  expired = freezeFighter(expired, 'enemy');
  expired = withRuntime(expired, { momentum: 90, surgeUntilMs: 100, surgeCount: 1 });
  const expWindup = advanceArenaShow(campaign, expired, 50);
  const expLanded = advanceArenaShow(expWindup.campaign, expWindup.combat, 260);
  assert.equal(expLanded.combat.arenaShow!.surgeUntilMs, 310 + 8000);
  assert.equal(expLanded.combat.arenaShow!.surgeCount, 2);
}],
  ['Wave 10 two gains in one batch resolve every 100 threshold, keeping carry-over and stacking 8 s each', () => {
  const campaign = makeCampaign();
  let combat = startWith(campaign, [
    makeUnit('hero', 'player', { visualArchetype: 'murmillo', hp: 300, maxHp: 300, attack: 0 }),
    makeUnit('enemy_a', 'enemy', { visualArchetype: 'murmillo', hp: 100, attack: 0 }),
    makeUnit('enemy_b', 'enemy', { visualArchetype: 'murmillo', hp: 100, attack: 0 }),
  ]);
  combat = freezeFighter(combat, 'enemy_a');
  combat = freezeFighter(combat, 'enemy_b');
  combat = freezeFighter(combat, 'hero');
  combat = withRuntime(combat, { momentum: 90 });
  // Both enemies fall in the same settleUnhandledDeaths pass: +55 +55 = 200 total.
  const staged: CombatState = {
    ...combat,
    units: combat.units.map((unit) => (unit.faction === 'enemy' ? { ...unit, hp: 0 } : unit)),
  };
  const result = advanceArenaShow(campaign, staged, 50);
  const show = result.combat.arenaShow!;
  assert.equal(show.elapsedMs, 50);
  assert.equal(show.finished, true);
  assert.equal(show.momentum, 0, '90 + 110 = 200 → two thresholds → 0');
  assert.equal(show.surgeCount, 2, 'both thresholds resolved in the same batch');
  assert.equal(show.surgeUntilMs, 50 + 2 * 8000, 'two stacked 8 s windows from now');
  assert.deepEqual(result.messages, [ARENA_SHOW_SURGE_MESSAGE, ARENA_SHOW_SURGE_MESSAGE]);
  assert.equal(
    result.combat.logs.filter((entry) => entry.tone === 'combo' && /crowd surge/i.test(entry.text)).length,
    2,
    'one combo log per threshold crossed'
  );

  // A remainder below 100 does not trigger a second surge.
  let carry = startWith(campaign, [
    makeUnit('hero', 'player', { visualArchetype: 'murmillo', hp: 300, maxHp: 300, attack: 0 }),
    makeUnit('enemy_a', 'enemy', { visualArchetype: 'murmillo', hp: 100, attack: 0 }),
    makeUnit('enemy_b', 'enemy', { visualArchetype: 'murmillo', hp: 100, attack: 0 }),
  ]);
  carry = freezeFighter(carry, 'enemy_a');
  carry = freezeFighter(carry, 'enemy_b');
  carry = freezeFighter(carry, 'hero');
  carry = withRuntime(carry, { momentum: 70 });
  const carryStaged: CombatState = {
    ...carry,
    units: carry.units.map((unit) => (unit.faction === 'enemy' ? { ...unit, hp: 0 } : unit)),
  };
  const carryResult = advanceArenaShow(campaign, carryStaged, 50);
  assert.equal(carryResult.combat.arenaShow!.momentum, 80, '70 + 110 = 180 → 80 carry');
  assert.equal(carryResult.combat.arenaShow!.surgeCount, 1);
  assert.equal(carryResult.combat.arenaShow!.surgeUntilMs, 50 + 8000);
}],
  ['Wave 10 surge multiplies house outgoing damage by exactly 1.15, stacking with Fight Plan and laurels', () => {
  const campaign = makeCampaign();
  const heroTemplate = makeUnit('hero', 'player', { visualArchetype: 'murmillo', attack: 200 });
  const enemyTemplate = makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo', attack: 0, armor: 3 });

  const strikeFor = (opts: { surge: boolean; plan?: ArenaShowPlanId; laurels?: boolean }) => {
    let c = duel(campaign, { attack: 200, hp: 300, armor: 0 }, { attack: 0, hp: 1000, armor: 3 });
    c = freezeFighter(c, 'enemy');
    if (opts.plan) c = applyPlan(c, opts.plan);
    if (opts.laurels) c = teamBuff(c, 'laurels', 10000);
    if (opts.surge) c = withRuntime(c, { surgeUntilMs: 10000, surgeCount: 1 });
    const windup = advanceArenaShow(campaign, c, 50);
    const strike = windup.combat.arenaShow!.pendingStrikes.find((s) => s.attackerId === 'hero');
    assert.ok(strike);
    const landed = advanceArenaShow(windup.campaign, windup.combat, 300);
    const hit = landed.events.find((e) => e.kind === 'hit' && e.unitId === 'enemy');
    assert.ok(hit);
    return { damage: strike.damage, hitDamage: hit.damage, combat: landed.combat };
  };

  const base = strikeFor({ surge: false });
  assert.equal(base.damage, expectedDamage(heroTemplate, enemyTemplate, { attacksMade: 1 }));
  const surged = strikeFor({ surge: true });
  assert.equal(surged.damage, expectedDamage(heroTemplate, enemyTemplate, { attacksMade: 1, surge: 1.15 }));
  assert.ok(surged.damage > base.damage);
  assert.equal(surged.hitDamage, surged.damage, 'the surge is applied once, at scheduling');
  assert.equal(surged.combat.units.find((u) => u.id === 'enemy')!.hp, 1000 - surged.damage);

  const stacked = strikeFor({ surge: true, plan: 'ferocity', laurels: true });
  assert.equal(
    stacked.damage,
    expectedDamage(heroTemplate, enemyTemplate, {
      attacksMade: 1,
      damageMult: 1.15,
      outgoing: 1.22,
      surge: 1.15,
    })
  );
  // Discipline and spectacle do not change house outgoing damage under a surge.
  assert.equal(strikeFor({ surge: true, plan: 'discipline' }).damage, surged.damage);
  assert.equal(strikeFor({ surge: true, plan: 'spectacle' }).damage, surged.damage);

  // The minimum of 3 still applies to a surged house strike.
  let weak = duel(campaign, { attack: 1, hp: 300 }, { attack: 0, hp: 1000, armor: 0 });
  weak = freezeFighter(weak, 'enemy');
  weak = withRuntime(weak, { surgeUntilMs: 10000, surgeCount: 1 });
  const weakWindup = advanceArenaShow(campaign, weak, 50);
  const weakStrike = weakWindup.combat.arenaShow!.pendingStrikes.find((s) => s.attackerId === 'hero');
  assert.ok(weakStrike);
  assert.equal(weakStrike.damage, 3, 'minimum-3 survives the surge multiplier');
}],
  ['Wave 10 surge multiplies house attack rate by 1.15 and stacks with plan, haste and chant; enemies unchanged', () => {
  const campaign = makeCampaign();
  const cooldownFor = (opts: {
    surge: boolean;
    plan?: ArenaShowPlanId;
    haste?: number;
    chant?: boolean;
    enemy?: boolean;
  }): number => {
    let c = opts.enemy
      ? duel(campaign, { attack: 20 }, { attack: 20 })
      : duel(campaign, { attack: 20 }, { attack: 0 });
    c = freezeFighter(c, opts.enemy ? 'hero' : 'enemy');
    if (opts.plan) c = applyPlan(c, opts.plan);
    if (opts.haste) c = withFighter(c, opts.enemy ? 'enemy' : 'hero', { hasteMs: opts.haste });
    if (opts.chant) c = teamBuff(c, 'chant', 10000);
    if (opts.surge) c = withRuntime(c, { surgeUntilMs: 10000, surgeCount: 1 });
    const res = advanceArenaShow(campaign, c, 50);
    const id = opts.enemy ? 'enemy' : 'hero';
    assert.equal(res.events.some((event) => event.kind === 'attack' && event.unitId === id), true);
    return res.combat.arenaShow!.fighters[id].cooldownMs;
  };

  assert.equal(cooldownFor({ surge: false }), 1100);
  assert.equal(cooldownFor({ surge: true }), Math.round(1100 / 1.15));
  assert.equal(cooldownFor({ surge: true, plan: 'discipline' }), Math.round(1100 / (1.15 * 0.92)));
  assert.equal(cooldownFor({ surge: true, plan: 'spectacle' }), Math.round(1100 / (1.15 * 1.12)));
  assert.equal(cooldownFor({ surge: true, plan: 'ferocity' }), Math.round(1100 / 1.15));
  assert.equal(
    cooldownFor({ surge: true, plan: 'discipline', haste: 500, chant: true }),
    Math.round(1100 / (1.15 * 1.15 * 1.2 * 0.92)),
    'surge stacks multiplicatively with haste, chant and plan'
  );
  // Enemies are untouched by the surge: same cooldown with it live, with/without a chant.
  assert.equal(cooldownFor({ surge: false, enemy: true }), 1100);
  assert.equal(cooldownFor({ surge: true, enemy: true }), 1100, 'enemy attack rate unchanged');
  assert.equal(cooldownFor({ surge: true, enemy: true, chant: true }), 1100, 'chant is house-only too');

  // Enemy outgoing damage is unchanged by a live surge.
  let c = duel(campaign, { attack: 20, hp: 300 }, { attack: 200, hp: 1000 });
  c = freezeFighter(c, 'hero');
  c = withRuntime(c, { surgeUntilMs: 10000, surgeCount: 1 });
  const windup = advanceArenaShow(campaign, c, 50);
  const enemyStrike = windup.combat.arenaShow!.pendingStrikes.find((s) => s.attackerId === 'enemy');
  assert.ok(enemyStrike);
  const enemyTemplate = makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo', attack: 200 });
  const heroTemplate = makeUnit('hero', 'player', { visualArchetype: 'murmillo', attack: 20, armor: 0 });
  assert.equal(
    enemyStrike.damage,
    expectedDamage(enemyTemplate, heroTemplate, { attacksMade: 1 }),
    'enemy outgoing damage ignores the house surge'
  );
  assert.equal(windup.combat.arenaShow!.fighters.enemy.cooldownMs, 1100);
}],
  ['Wave 10 surge multiplies house move speed by 1.10 and stacks with haste and team buffs; enemies unchanged', () => {
  const campaign = makeCampaign();
  const moveFor = (opts: { surge: boolean; haste?: boolean; buff?: 'laurels' | 'chant'; enemy?: boolean }): number => {
    let c = duel(campaign, {}, {});
    c = position(c, { hero: { x: 0.6, y: 2 }, enemy: { x: 4.6, y: 2 } });
    c = freezeFighter(c, opts.enemy ? 'hero' : 'enemy');
    if (opts.haste) c = withFighter(c, opts.enemy ? 'enemy' : 'hero', { hasteMs: 500 });
    if (opts.buff) c = teamBuff(c, opts.buff, 10000);
    if (opts.surge) c = withRuntime(c, { surgeUntilMs: 10000, surgeCount: 1 });
    const run = advanceArenaShow(campaign, c, 50).combat;
    return run.units.find((u) => u.id === (opts.enemy ? 'enemy' : 'hero'))!.x;
  };
  const tolerance = 1e-12;
  const houseStart = 0.6;
  const enemyStart = 4.6;
  const stride = 1.35 * 0.05;
  assert.ok(Math.abs(moveFor({ surge: false }) - (houseStart + stride)) < tolerance);
  assert.ok(Math.abs(moveFor({ surge: true }) - (houseStart + stride * 1.1)) < tolerance, 'house speed ×1.10');
  assert.ok(
    Math.abs(moveFor({ surge: true, haste: true, buff: 'laurels' }) - (houseStart + stride * 1.1 * 1.15 * 1.15)) <
      tolerance,
    'surge stacks with haste and team-buff movement'
  );
  assert.ok(
    Math.abs(moveFor({ surge: true, buff: 'chant' }) - (houseStart + stride * 1.1 * 1.15)) < tolerance,
    'chant movement stacks'
  );
  // Enemy movement is identical whether or not the house surge is live.
  const enemyBase = moveFor({ surge: false, enemy: true });
  assert.ok(Math.abs(enemyBase - (enemyStart - stride)) < tolerance);
  assert.ok(Math.abs(moveFor({ surge: true, enemy: true }) - enemyBase) < tolerance, 'enemy moves at base speed');
}],
  ['Wave 10 surge expires exactly at elapsed >= surgeUntilMs for damage, rate and movement', () => {
  const campaign = makeCampaign();
  const heroTemplate = makeUnit('hero', 'player', { visualArchetype: 'murmillo', attack: 200 });
  const enemyTemplate = makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo', attack: 0, armor: 3 });

  // Movement: the last substep before the deadline is buffed; the substep landing on it is not.
  const movedXAt = (elapsedMs: number): number => {
    let c = duel(campaign, { hp: 300, attack: 20 }, { hp: 300, attack: 0 });
    c = position(c, { hero: { x: 0.6, y: 2 }, enemy: { x: 4.6, y: 2 } });
    c = freezeFighter(c, 'enemy');
    c = withRuntime(c, { elapsedMs, surgeUntilMs: 10000, surgeCount: 1 });
    return advanceArenaShow(campaign, c, 50).combat.units.find((u) => u.id === 'hero')!.x;
  };
  assert.ok(Math.abs(movedXAt(9900) - (0.6 + 1.35 * 0.05 * 1.1)) < 1e-12, 'now 9950 < 10000');
  assert.ok(Math.abs(movedXAt(9950) - (0.6 + 1.35 * 0.05)) < 1e-12, 'now 10000 is expired');

  // Damage and attack rate: same boundary. The show turn is 2 at these clock times.
  const windupAt = (elapsedMs: number) => {
    let c = duel(campaign, { attack: 200, hp: 300, armor: 0 }, { attack: 0, hp: 1000, armor: 3 });
    c = freezeFighter(c, 'enemy');
    c = withRuntime(c, { elapsedMs, surgeUntilMs: 10000, surgeCount: 1 });
    const res = advanceArenaShow(campaign, c, 50);
    const strike = res.combat.arenaShow!.pendingStrikes.find((s) => s.attackerId === 'hero');
    assert.ok(strike);
    return { strike, cooldown: res.combat.arenaShow!.fighters.hero.cooldownMs };
  };
  const before = windupAt(9940); // now 9990
  assert.equal(before.cooldown, Math.round(1100 / 1.15));
  assert.equal(
    before.strike.damage,
    expectedDamage(heroTemplate, enemyTemplate, { attacksMade: 1, surge: 1.15, turn: 2 })
  );
  const atDeadline = windupAt(9950); // now 10000
  assert.equal(atDeadline.cooldown, 1100, 'attack rate back to base at the deadline');
  assert.equal(
    atDeadline.strike.damage,
    expectedDamage(heroTemplate, enemyTemplate, { attacksMade: 1, turn: 2 }),
    'damage back to base at the deadline'
  );
  assert.equal(
    arenaShowMomentumOf({
      ...duel(campaign, {}, { attack: 0 }),
      arenaShow: {
        ...duel(campaign, {}, { attack: 0 }).arenaShow!,
        elapsedMs: 10000,
        surgeUntilMs: 10000,
        surgeCount: 1,
      },
    }).surgeActive,
    false,
    'view reports inactive at elapsed === surgeUntilMs'
  );
}],
  ['Wave 10 surge leaves fixed hazard ticks and Overload splash damage unchanged', () => {
  const campaign = makeCampaign();

  // Burning oil ticks for the fixed 5 on a surged house (no surge damage/defence modifiers).
  let hazard = startWith(
    campaign,
    [
      makeUnit('hero', 'player', { visualArchetype: 'murmillo', hp: 100, maxHp: 100, attack: 0 }),
      makeUnit('enemy', 'enemy', { visualArchetype: 'murmillo', hp: 500, maxHp: 500, attack: 0 }),
    ],
    { arenaStipulation: 'burning_sand' }
  );
  hazard = position(hazard, { hero: { x: 1.05, y: 1.05 }, enemy: { x: 4.5, y: 3.5 } });
  hazard = freezeFighter(hazard, 'hero');
  hazard = freezeFighter(hazard, 'enemy');
  hazard = withRuntime(hazard, { surgeUntilMs: 10000, surgeCount: 1 });
  const hazardTick = advanceArenaShow(campaign, hazard, 900);
  assert.equal(hazardTick.combat.units.find((u) => u.id === 'hero')!.hp, 95, 'hazard still deals exactly 5');
  assert.equal(hazardTick.combat.arenaShow!.hazards[0].nextTickAtMs, 1800);
  assert.equal(hazardTick.combat.arenaShow!.momentum, 0);

  // Overload splash is still exactly 8 while the surge boosts the house strike.
  let splash = startWith(campaign, [
    makeUnit('hero', 'player', {
      visualArchetype: 'sentinel',
      hp: 300,
      maxHp: 300,
      attack: 20,
      armor: 0,
      abilityIds: ['beast_swoop'],
    }),
    makeUnit('enemy_a', 'enemy', {
      visualArchetype: 'murmillo',
      hp: 200,
      maxHp: 200,
      attack: 0,
      armor: 0,
      prime: 'oiled',
    }),
    makeUnit('enemy_b', 'enemy', {
      visualArchetype: 'murmillo',
      hp: 30,
      maxHp: 30,
      shield: 3,
      attack: 0,
      armor: 0,
    }),
  ]);
  splash = position(splash, {
    hero: { x: 2, y: 2 },
    enemy_a: { x: 2.8, y: 2 },
    enemy_b: { x: 3.2, y: 2 },
  });
  splash = freezeFighter(splash, 'enemy_a');
  splash = freezeFighter(splash, 'enemy_b');
  splash = withFighter(splash, 'hero', { attacksMade: 3 });
  splash = withRuntime(splash, { surgeUntilMs: 10000, surgeCount: 1 });
  const windup = advanceArenaShow(campaign, splash, 50);
  const strike = windup.combat.arenaShow!.pendingStrikes[0];
  assert.equal(strike.isHeavy, true);
  const heroTemplate = makeUnit('hero', 'player', { visualArchetype: 'sentinel', attack: 20 });
  const targetTemplate = makeUnit('enemy_a', 'enemy', { visualArchetype: 'murmillo', attack: 0, armor: 0 });
  assert.equal(
    strike.damage,
    expectedDamage(heroTemplate, targetTemplate, { attacksMade: 4, special: true, surge: 1.15 }),
    'the surged scheduled strike is boosted once'
  );
  const landed = advanceArenaShow(windup.campaign, windup.combat, 290);
  const splashHit = landed.events.find((event) => event.kind === 'hit' && event.unitId === 'enemy_b');
  assert.ok(splashHit);
  assert.equal(splashHit.damage, 8, 'Overload splash stays at 8');
  assert.equal(splashHit.shieldDamage, 3);
  assert.equal(landed.combat.units.find((u) => u.id === 'enemy_b')!.hp, 25);
  assert.equal(landed.combat.arenaShow!.momentum, 15, 'only the combo feeds momentum; no kills');
}],
  ['Wave 10 momentum and surge fields survive a save/JSON round-trip; legacy saves read as zero', () => {
  const campaign = makeCampaign();
  let combat = duel(campaign, { attack: 200, hp: 300 }, { attack: 0, hp: 1000 });
  combat = freezeFighter(combat, 'enemy');
  combat = withRuntime(combat, { elapsedMs: 1234, momentum: 77, surgeUntilMs: 9234, surgeCount: 2 });
  const payload = createSavePayload(campaign, combat, 'combat', [], 'crowd surge');
  const round = JSON.parse(JSON.stringify(payload)) as typeof payload;
  assert.equal(round.combat!.arenaShow!.momentum, 77);
  assert.equal(round.combat!.arenaShow!.surgeUntilMs, 9234);
  assert.equal(round.combat!.arenaShow!.surgeCount, 2);
  assert.deepEqual(arenaShowMomentumOf(round.combat!), {
    momentum: 77,
    surgeActive: true,
    surgeRemainingMs: 8000,
    surgeCount: 2,
  });
  const afterLoad = advanceArenaShow(campaign, round.combat!, 50).combat;
  assert.equal(afterLoad.arenaShow!.momentum, 77);
  assert.equal(afterLoad.arenaShow!.surgeCount, 2);
  assert.equal(afterLoad.arenaShow!.surgeUntilMs, 9234);
  assert.equal(arenaShowMomentumOf(afterLoad).surgeActive, true);

  // Legacy runtime without the fields: the save layer does not invent them, and advance reads them as 0.
  const legacy = clone(round.combat!);
  delete legacy.arenaShow!.momentum;
  delete legacy.arenaShow!.surgeUntilMs;
  delete legacy.arenaShow!.surgeCount;
  const legacyPayload = createSavePayload(campaign, legacy, 'combat', [], 'legacy momentum');
  const legacyRound = JSON.parse(JSON.stringify(legacyPayload)) as typeof legacyPayload;
  for (const field of ['momentum', 'surgeUntilMs', 'surgeCount']) {
    assert.equal(
      Object.prototype.hasOwnProperty.call(legacyRound.combat!.arenaShow!, field),
      false,
      `no normalizer invents ${field} on a legacy runtime`
    );
  }
  assert.deepEqual(arenaShowMomentumOf(legacyRound.combat!), {
    momentum: 0,
    surgeActive: false,
    surgeRemainingMs: 0,
    surgeCount: 0,
  });
  const legacyAdvanced = advanceArenaShow(campaign, clone(legacyRound.combat!), 50).combat;
  assert.equal(legacyAdvanced.arenaShow!.momentum, 0);
  assert.equal(legacyAdvanced.arenaShow!.surgeUntilMs, 0);
  assert.equal(legacyAdvanced.arenaShow!.surgeCount, 0);
  assert.equal(legacyAdvanced.arenaShow!.finished, false);
}],
  ['W2-ARENA-CONTACT-01: a 2v2 show lands every hit on its attack\'s own contact key, never earlier', () => {
  const campaign = makeCampaign();
  let combat = startWith(campaign, [
    makeUnit('hero', 'player', { visualArchetype: 'murmillo', hp: 400, maxHp: 400, attack: 12 }),
    makeUnit('ally', 'player', { visualArchetype: 'logician', hp: 400, maxHp: 400, attack: 12 }),
    makeUnit('enemy_a', 'enemy', { visualArchetype: 'murmillo', hp: 400, maxHp: 400, attack: 12 }),
    makeUnit('enemy_b', 'enemy', { visualArchetype: 'logician', hp: 400, maxHp: 400, attack: 12 }),
  ]);
  combat = position(combat, {
    hero: { x: 2, y: 2 },
    ally: { x: 1.8, y: 3 },
    enemy_a: { x: 2.9, y: 2 },
    enemy_b: { x: 3.6, y: 3 },
  });
  combat = freezeFighter(combat, 'enemy_a');
  combat = freezeFighter(combat, 'enemy_b');

  const STEP = 10;
  const pending = new Map<string, { style: string; attackAt: number; dueAtMs: number; contactMs: number }>();
  const gapsByStyle: Record<string, number[]> = {};
  let elapsed = 0;
  let steps = 0;
  while (!combat.arenaShow!.finished && steps < 400) {
    const before = combat;
    const tick = advanceArenaShow(campaign, combat, STEP);
    combat = tick.combat;
    elapsed = combat.arenaShow!.elapsedMs;
    steps += 1;
    for (const event of tick.events) {
      if (event.kind === 'attack') {
        const strikeId = event.strikeId;
        const attackStyle = event.attackStyle ?? 'slash';
        assert.ok(strikeId, 'an attack event names its strike');
        const contactMs = contactMsForShowStyle(attackStyle);
        const queued = combat.arenaShow!.pendingStrikes.find((strike) => strike.id === strikeId);
        assert.ok(queued, `${attackStyle}: the attack event enqueues its strike`);
        pending.set(strikeId, { style: attackStyle, attackAt: elapsed, dueAtMs: queued.dueAtMs, contactMs });
        assert.ok(
          Math.abs(queued.dueAtMs - (elapsed + contactMs)) < 1e-6,
          `${attackStyle}: dueAtMs ${queued.dueAtMs} is the contact key after this swing at ${elapsed} (+${contactMs})`,
        );
      }
    }
    for (const event of tick.events) {
      if (event.kind !== 'hit' || event.isSplash) continue;
      const hitStrikeId = event.strikeId;
      const strike = hitStrikeId ? pending.get(hitStrikeId) : undefined;
      if (!hitStrikeId || !strike) continue;
      // Never earlier than the contact key, and no later than the next 10 ms tick.
      assert.ok(elapsed >= strike.dueAtMs - 1e-6, `${strike.style}: hit at ${elapsed} ms is earlier than contact ${strike.dueAtMs} ms`);
      assert.ok(elapsed < strike.dueAtMs + STEP, `${strike.style}: hit at ${elapsed} ms lags contact ${strike.dueAtMs} ms by more than one tick`);
      const gap = elapsed - strike.attackAt;
      assert.ok(gap >= strike.contactMs - 1e-6 && gap < strike.contactMs + STEP, `${strike.style}: attack→hit gap ${gap} ms vs contact key ${strike.contactMs} ms`);
      (gapsByStyle[strike.style] ??= []).push(gap);
      pending.delete(hitStrikeId);
    }
    assert.notEqual(combat, before, 'each step advances the show');
  }
  assert.ok(elapsed > 0, 'the show ran');
  assert.ok(gapsByStyle.slash && gapsByStyle.slash.length > 0, 'the murmillo swung at least once');
  assert.ok(gapsByStyle.cast && gapsByStyle.cast.length > 0, 'the logician cast at least once');
  // Slash 260 ms and cast 322.4 ms land on different 10 ms ticks: no shared flash.
  assert.ok(gapsByStyle.slash.every((gap) => gap === 260), `slash gaps ${gapsByStyle.slash.join(',')}`);
  assert.ok(gapsByStyle.cast.every((gap) => gap === 330), `cast gaps ${gapsByStyle.cast.join(',')}, contact key 322.4 ms rounds up to the next 10 ms tick`);
}],
];









// ---------------------------------------------------------------------------
// advanceArenaShow — gates, fixed steps, both endings
// ---------------------------------------------------------------------------





// ---------------------------------------------------------------------------
// Windups, styles, damage, combos, teams and hazards
// ---------------------------------------------------------------------------











// ---------------------------------------------------------------------------
// Team buffs, haste, stun, targeting, separation
// ---------------------------------------------------------------------------






// ---------------------------------------------------------------------------
// Lazy runtime, determinism, event envelope, corrupt input
// ---------------------------------------------------------------------------




// ---------------------------------------------------------------------------
// Live book (§1.5)
// ---------------------------------------------------------------------------

















// ---------------------------------------------------------------------------
// Wave 8 — Fight Plans
// ---------------------------------------------------------------------------










// ---------------------------------------------------------------------------
// Wave 10 Mob Momentum & Crowd Surge
// ---------------------------------------------------------------------------













test('arenaShow.test.ts — 68 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaShow.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

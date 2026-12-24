// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Acceptance for The Crowd Has Demands (Wave 3 §1).
 *
 * Covers determinism (no `Math.random`), all five kinds and their reward
 * bounds, every table boundary (turn 3/4, 5/6, kills 1/2, combos 0/1), beast
 * detection, the payout shape, and the combat-engine wiring: a demand only on
 * `gladiator_games` (spectator included), reported not folded into the purse,
 * and legacy states left exactly as they were.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CROWD_DEMAND_KINDS,
  createCrowdDemand,
  crowdDemandPayout,
  evaluateCrowdDemand,
} from './crowdDemand';
import { buildCombatOutcome, createCombatEncounter } from './combatEngine';
import { createInitialCampaign } from './strategyEngine';
import type {
  ArenaRecord,
  CampaignState,
  CombatState,
  CombatUnit,
  CrowdDemand,
  CrowdDemandKind,
} from './types';

const PROFILE = {
  name: 'Lucia Vex',
  gender: 'female' as const,
  roleId: 'tactician' as const,
  companionId: 'sentinel' as const,
  sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const ARENA: ArenaRecord = {
  tournamentsHeld: 3,
  tournamentsWon: 2,
  spectacleHigh: 72,
  crowdFervor: 42,
  demandsFulfilled: 1,
  demandsFailed: 0,
  humiliations: 1,
  streak: 2,
  crowdBoredom: 9,
  arenaFame: 33,
  lastBouts: [],
};

/** A campaign with a concrete cycle and arena record (the demand's seed material). */
function campaign(overrides: Partial<CampaignState> = {}, record: ArenaRecord = ARENA): CampaignState {
  return { ...createInitialCampaign(PROFILE), cycle: 4, arenaRecord: record, ...overrides };
}

/** A minimal CombatState; only the fields the demand engine reads matter. */
function stubCombat(overrides: Partial<CombatState> = {}): CombatState {
  return {
    width: 6,
    height: 5,
    turn: 1,
    phase: 'player',
    nationId: 'n1',
    nationName: 'Atlantis',
    missionType: 'gladiator_games',
    tiles: [],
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
  };
}

function demandFor(kind: CrowdDemandKind, overrides: Partial<CrowdDemand> = {}): CrowdDemand {
  return {
    id: `crowd_demand_test_${kind}`,
    kind,
    label: 'Test Demand',
    line: 'A test demand.',
    rewardDinarii: 55,
    rewardFervor: 9,
    rewardFame: 3,
    failureBoredom: 6,
    ...overrides,
  };
}

function unit(id: string): CombatUnit {
  return {
    id,
    name: id,
    faction: 'enemy',
    roleTag: 'Test',
    x: 0,
    y: 0,
    hp: 1,
    maxHp: 1,
    shield: 0,
    ap: 1,
    maxAp: 1,
    attack: 1,
    armor: 0,
    moveRange: 1,
    hasMoved: false,
    prime: null,
    stunned: false,
    abilityIds: [],
    facing: 'left',
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['createCrowdDemand is deterministic, kind-complete and within every reward bound', () => {
  const first = createCrowdDemand(campaign(), stubCombat());
  const second = createCrowdDemand(campaign(), stubCombat());
  assert.deepEqual(first, second, 'identical inputs must produce an identical demand');

  const kinds = new Set<CrowdDemandKind>();
  for (let cycle = 1; cycle <= 80; cycle += 1) {
    const stubs = [
      stubCombat({ nationId: `nation_${cycle % 3}` }),
      stubCombat({
        nationId: `nation_${cycle % 3}`,
        spectatorBout: {
          category: 'beast_venatio',
          fighter: { kind: 'beast', id: 'beast_lion', name: 'Caspian Lion' },
        },
      }),
    ];
    for (const stub of stubs) {
      const demand = createCrowdDemand(
        campaign({ cycle }, { ...ARENA, tournamentsWon: cycle % 12, arenaFame: cycle % 90, streak: cycle % 5 }),
        stub
      );
      kinds.add(demand.kind);
      assert.ok(CROWD_DEMAND_KINDS.includes(demand.kind), `unexpected kind ${demand.kind}`);
      assert.ok(Number.isInteger(demand.rewardDinarii), 'dinarii must be an integer');
      assert.ok(demand.rewardDinarii >= 30 && demand.rewardDinarii <= 80, `dinarii ${demand.rewardDinarii}`);
      assert.ok(demand.rewardFervor >= 6 && demand.rewardFervor <= 12, `fervor ${demand.rewardFervor}`);
      assert.ok(demand.rewardFame >= 2 && demand.rewardFame <= 4, `fame ${demand.rewardFame}`);
      assert.ok(demand.failureBoredom >= 4 && demand.failureBoredom <= 8, `boredom ${demand.failureBoredom}`);
      assert.ok(demand.id.length > 0 && demand.label.length > 0 && demand.line.length > 0);
      assert.equal(demand.id, `crowd_demand_${cycle}_${demand.kind}`);
    }
  }
  assert.equal(kinds.size, 5, 'every demand kind must be reachable over a campaign');
}],
  ['a beast demand is never drawn on a card that cannot loose a beast', () => {
  for (let cycle = 1; cycle <= 400; cycle += 1) {
    const demand = createCrowdDemand(campaign({ cycle }), stubCombat());
    assert.notEqual(demand.kind, 'beast', `sovereign card at cycle ${cycle} cannot meet a beast demand`);
  }
  const spectacleKinds = new Set<CrowdDemandKind>();
  for (let cycle = 1; cycle <= 400; cycle += 1) {
    spectacleKinds.add(
      createCrowdDemand(
        campaign({ cycle }),
        stubCombat({
          spectatorBout: {
            category: 'monstrum_match',
            fighter: { kind: 'slave', id: 'slave_1', name: 'Monstrum' },
          },
        })
      ).kind
    );
  }
  assert.ok(spectacleKinds.has('beast'), 'spectacle cards can draw the beast demand');
}],
  ['createCrowdDemand never calls Math.random or Date.now', () => {
  // Build the fixtures before patching: campaign creation is not under test.
  const fixedCampaign = campaign();
  const fixedCombat = stubCombat();
  const realRandom = Math.random;
  const realNow = Date.now;
  let calls = 0;
  try {
    Math.random = () => {
      calls += 1;
      return 0.5;
    };
    Date.now = () => {
      calls += 1;
      return 0;
    };
    const demand = createCrowdDemand(fixedCampaign, fixedCombat);
    assert.ok(CROWD_DEMAND_KINDS.includes(demand.kind));
  } finally {
    Math.random = realRandom;
    Date.now = realNow;
  }
  assert.equal(calls, 0, 'the demand MUST be deterministic');
}],
  ['the demand seed reacts to the cycle, the arena record and the card context', () => {
  const base = createCrowdDemand(campaign(), stubCombat());
  const varied = new Set(
    [1, 2, 3, 4, 5, 6, 7, 8].map(
      (cycle) =>
        `${createCrowdDemand(
          campaign({ cycle }, { ...ARENA, tournamentsWon: cycle, arenaFame: cycle * 7 }),
          stubCombat({ nationId: `nation_${cycle % 2}` })
        ).kind}:${createCrowdDemand(
          campaign({ cycle }, { ...ARENA, tournamentsWon: cycle, arenaFame: cycle * 7 }),
          stubCombat({ nationId: `nation_${cycle % 2}` })
        ).rewardDinarii}`
    )
  );
  assert.ok(varied.size > 1, 'different campaigns must be able to draw different demands');
  assert.deepEqual(createCrowdDemand(campaign(), stubCombat()), base, 'the same campaign reads the same demand');
}],
  ['evaluateCrowdDemand matches the first_blood table boundary (turn 3 vs 4)', () => {
  const demand = demandFor('first_blood');
  assert.equal(evaluateCrowdDemand(stubCombat({ crowdDemand: demand, enemiesDefeated: 1, turn: 3 })).met, true);
  assert.equal(evaluateCrowdDemand(stubCombat({ crowdDemand: demand, enemiesDefeated: 1, turn: 4 })).met, false);
  assert.equal(evaluateCrowdDemand(stubCombat({ crowdDemand: demand, enemiesDefeated: 0, turn: 3 })).met, false);
  assert.ok(
    evaluateCrowdDemand(stubCombat({ crowdDemand: demand, enemiesDefeated: 1, turn: 3 })).progress.length > 0
  );
}],
  ['evaluateCrowdDemand matches the butcher boundary (kills 1 vs 2)', () => {
  const demand = demandFor('butcher');
  assert.equal(evaluateCrowdDemand(stubCombat({ crowdDemand: demand, enemiesDefeated: 1 })).met, false);
  assert.equal(evaluateCrowdDemand(stubCombat({ crowdDemand: demand, enemiesDefeated: 2 })).met, true);
  assert.equal(evaluateCrowdDemand(stubCombat({ crowdDemand: demand, enemiesDefeated: 3 })).met, true);
}],
  ['evaluateCrowdDemand matches the showman boundary (combos 0 vs 1)', () => {
  const demand = demandFor('showman');
  assert.equal(evaluateCrowdDemand(stubCombat({ crowdDemand: demand, combosTriggered: 0 })).met, false);
  assert.equal(evaluateCrowdDemand(stubCombat({ crowdDemand: demand, combosTriggered: 1 })).met, true);
}],
  ['evaluateCrowdDemand detects only a loosed beast, not a pet or a soldier', () => {
  const demand = demandFor('beast');
  assert.equal(evaluateCrowdDemand(stubCombat({ crowdDemand: demand, units: [] })).met, false);
  assert.equal(
    evaluateCrowdDemand(stubCombat({ crowdDemand: demand, units: [unit('pet_lion')] })).met,
    false,
    'a tamed pet is not a loosed beast'
  );
  assert.equal(
    evaluateCrowdDemand(stubCombat({ crowdDemand: demand, units: [unit('enemy_gladiator')] })).met,
    false
  );
  assert.equal(
    evaluateCrowdDemand(stubCombat({ crowdDemand: demand, units: [unit('beast_unleashed_lion')] })).met,
    true
  );
}],
  ['evaluateCrowdDemand matches the swift_doom boundary (turn 5 vs 6)', () => {
  const demand = demandFor('swift_doom');
  assert.equal(evaluateCrowdDemand(stubCombat({ crowdDemand: demand, phase: 'victory', turn: 5 })).met, true);
  assert.equal(evaluateCrowdDemand(stubCombat({ crowdDemand: demand, phase: 'victory', turn: 6 })).met, false);
  assert.equal(evaluateCrowdDemand(stubCombat({ crowdDemand: demand, phase: 'defeat', turn: 3 })).met, false);
  assert.equal(evaluateCrowdDemand(stubCombat({ crowdDemand: demand, phase: 'player', turn: 2 })).met, false);
}],
  ['evaluateCrowdDemand is legacy/no-demand safe and never throws on junk counters', () => {
  const noDemand = evaluateCrowdDemand(stubCombat());
  assert.equal(noDemand.met, false);
  assert.ok(noDemand.progress.length > 0);
  assert.equal(evaluateCrowdDemand({} as CombatState).met, false);

  const corrupt = evaluateCrowdDemand(
    stubCombat({
      crowdDemand: demandFor('butcher'),
      enemiesDefeated: Number.NaN,
      turn: Number.POSITIVE_INFINITY,
      combosTriggered: Number.NEGATIVE_INFINITY,
    })
  );
  assert.equal(corrupt.met, false);
  assert.ok(corrupt.progress.length > 0);
}],
  ['crowdDemandPayout pays the met reward and only boredom on failure', () => {
  const demand = demandFor('showman', {
    rewardDinarii: 61,
    rewardFervor: 11,
    rewardFame: 4,
    failureBoredom: 7,
  });
  assert.deepEqual(crowdDemandPayout(demand, true), { dinarii: 61, fervor: 11, fame: 4, boredom: 0 });
  assert.deepEqual(crowdDemandPayout(demand, false), { dinarii: 0, fervor: 0, fame: 0, boredom: 7 });

  const corrupt = crowdDemandPayout(
    demandFor('butcher', {
      rewardDinarii: Number.NaN,
      rewardFervor: Number.POSITIVE_INFINITY,
      rewardFame: Number.NaN,
      failureBoredom: Number.NaN,
    }),
    false
  );
  assert.deepEqual(corrupt, { dinarii: 0, fervor: 0, fame: 0, boredom: 0 });
}],
  ['createCombatEncounter sets a demand on gladiator_games only, spectator included', () => {
  const state = campaign();
  const sovereign = createCombatEncounter(state.nations[0], 'gladiator_games', state);
  assert.ok(sovereign.crowdDemand, 'a sovereign gladiator card must carry a demand');
  assert.ok(CROWD_DEMAND_KINDS.includes(sovereign.crowdDemand!.kind));

  const spectator = createCombatEncounter(state.nations[0], 'gladiator_games', state, { spectator: true });
  assert.ok(spectator.crowdDemand, 'a spectator gladiator card must carry a demand');

  for (const mission of ['siege', 'assassination', 'brawl', 'vetting_duel'] as const) {
    assert.equal(
      createCombatEncounter(state.nations[0], mission, state).crowdDemand,
      undefined,
      `${mission} must not carry a crowd demand`
    );
  }
}],
  ['buildCombatOutcome reports the met demand without folding it into the purse', () => {
  const state = campaign();
  const encounter = createCombatEncounter(state.nations[0], 'gladiator_games', state);
  const demand = demandFor('butcher', { rewardDinarii: 64, rewardFervor: 10, rewardFame: 3, failureBoredom: 5 });
  const metState: CombatState = {
    ...encounter,
    crowdDemand: demand,
    phase: 'victory',
    enemiesDefeated: 2,
    combosTriggered: 1,
  };

  const outcome = buildCombatOutcome(metState, state);
  assert.equal(outcome.crowdDemandMet, true);
  assert.equal(outcome.crowdDemandBonus, 64);

  const withoutDemand = buildCombatOutcome({ ...metState, crowdDemand: undefined }, state);
  assert.equal(outcome.dinariiEarned, withoutDemand.dinariiEarned, 'the bonus is never folded into dinariiEarned');

  const failedState: CombatState = { ...metState, enemiesDefeated: 0 };
  const failed = buildCombatOutcome(failedState, state);
  assert.equal(failed.crowdDemandMet, false);
  assert.equal(failed.crowdDemandBonus, 0);
  assert.equal(failed.dinariiEarned, withoutDemand.dinariiEarned);

  const spectator = createCombatEncounter(state.nations[0], 'gladiator_games', state, { spectator: true });
  const spectatorOutcome = buildCombatOutcome({ ...spectator, phase: 'victory' }, state);
  assert.equal(typeof spectatorOutcome.crowdDemandMet, 'boolean');
  assert.equal(typeof spectatorOutcome.crowdDemandBonus, 'number');
}],
  ['legacy and non-arena outcomes carry no crowd-demand fields', () => {
  const state = campaign();
  const siege = createCombatEncounter(state.nations[0], 'siege', state);
  const siegeOutcome = buildCombatOutcome({ ...siege, phase: 'victory' }, state);
  assert.equal('crowdDemandMet' in siegeOutcome, false);
  assert.equal('crowdDemandBonus' in siegeOutcome, false);

  const gladiator = createCombatEncounter(state.nations[0], 'gladiator_games', state);
  const legacy = buildCombatOutcome({ ...gladiator, crowdDemand: undefined, phase: 'victory' }, state);
  assert.equal('crowdDemandMet' in legacy, false);
  assert.equal('crowdDemandBonus' in legacy, false);
}],
];














test('crowdDemand.test.ts — 14 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'crowdDemand.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

// @consolidated-by scripts/consolidate-tests.mjs
/**
 * The mob has a mood — crowd meter fold, verdict bands and intervention lifts.
 *
 * Acceptance coverage: A-4 (single fold + clamps), A-5 (verdict boundaries),
 * corrupt-event totality.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombatEncounter } from './combatEngine';
import { createInitialCampaign } from './strategyEngine';
import {
  INITIAL_CROWD,
  createCrowd,
  crowdAfterIntervention,
  crowdVerdict,
  deriveCrowd,
  stadiumFervor,
  stepCrowd,
} from './crowdMoodEngine';
import type {
  BoutCrowd,
  BoutNarrativeInput,
  CampaignState,
  CombatState,
  CombatVisualEvent,
  SpectatorBout,
} from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
};

const CARD: SpectatorBout = {
  category: 'beast_venatio',
  fighter: { kind: 'beast', id: 'beast_crowd', name: 'Molossian' },
};

function makeCampaign(): CampaignState {
  return createInitialCampaign(PROFILE);
}

function makeCombat(campaign: CampaignState, card: SpectatorBout = CARD): CombatState {
  return createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: card,
  });
}

let eventSeq = 0;

function ev(
  turn: number,
  kind: CombatVisualEvent['kind'],
  extra: Partial<CombatVisualEvent> = {}
): CombatVisualEvent {
  eventSeq += 1;
  return {
    id: `ev_crowd_${eventSeq}`,
    seq: eventSeq,
    stepIndex: 0,
    turn,
    kind,
    unitId: 'hero',
    toX: 0,
    toY: 0,
    ...extra,
  };
}

function input(combat: CombatState, campaign: CampaignState, events: CombatVisualEvent[]): BoutNarrativeInput {
  return { combat, campaign, events, interventions: [], card: combat.spectatorBout };
}

function crowdOf(partial: Partial<BoutCrowd>): BoutCrowd {
  return {
    fervor: 35,
    boredom: 0,
    bloodlust: 0,
    peakFervor: 35,
    verdict: 'watchful',
    ...partial,
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['INITIAL_CROWD is the documented neutral bowl', () => {
  assert.deepEqual({ ...INITIAL_CROWD }, {
    fervor: 35,
    boredom: 0,
    bloodlust: 0,
    peakFervor: 35,
    verdict: 'watchful',
  });
}],
  ['createCrowd seeds fervor and boredom from the arena record and the card', () => {
  const campaign = {
    ...makeCampaign(),
    arenaRecord: {
      tournamentsHeld: 3,
      tournamentsWon: 1,
      spectacleHigh: 40,
      crowdFervor: 80,
      crowdBoredom: 10,
    },
  };
  const seeded = createCrowd(campaign, CARD);
  assert.equal(seeded.fervor, 45, 'fervor = 25 + floor(crowdFervor / 4)');
  assert.equal(seeded.boredom, 10, 'boredom carries the durable record');
  assert.equal(seeded.bloodlust, 12, 'the venatio card opens bloodthirsty');
  assert.equal(seeded.peakFervor, 45);

  const noCard = createCrowd(campaign);
  assert.equal(noCard.bloodlust, 0, 'a card-less bout seeds no bloodlust');
  assert.equal(noCard.boredom, 10, 'no card boredom penalty without a card');

  const farce = createCrowd({ ...campaign, arenaRecord: undefined }, {
    category: 'poultry_spectacle',
    fighter: { kind: 'asylum', id: 'inmate_crowd', name: 'Inmate' },
  });
  assert.equal(farce.fervor, 25, 'missing record reads as zero fervor');
  assert.equal(farce.boredom, 6, 'the rooster farce opens half-tired');
}],
  ['deriveCrowd is exactly one stepCrowd fold at every event prefix (A-4)', () => {
  const campaign = makeCampaign();
  const combat = makeCombat(campaign);
  const events = [
    ev(1, 'move', { toX: 1, toY: 1 }),
    ev(1, 'hit', { targetUnitId: 'enemy_bout_wolf', damage: 12 }),
    ev(2, 'hit', { targetUnitId: 'enemy_bout_wolf', damage: 27, isFlank: true }),
    ev(2, 'combo', { comboId: 'overload' }),
    ev(3, 'heal', { targetUnitId: 'hero', healAmount: 8 }),
    ev(3, 'attack', { targetUnitId: 'enemy_bout_wolf', damage: 0 }),
    ev(4, 'defeat', { unitId: 'enemy_bout_wolf' }),
    ev(4, 'move', { toX: 2, toY: 2 }),
  ];

  let incremental = createCrowd(campaign, CARD);
  for (let n = 1; n <= events.length; n += 1) {
    const derived = deriveCrowd(input(combat, campaign, events.slice(0, n)));
    incremental = stepCrowd(incremental, events[n - 1], { card: CARD });
    assert.deepEqual(derived, incremental, `prefix ${n} equals the incremental fold`);
  }
}],
  ['the three meters stay in [0,100], peakFervor leads fervor, and stadiumFervor is in [0,1] (A-4)', () => {
  const campaign = makeCampaign();
  const combat = makeCombat(campaign);
  const events = [
    ...Array.from({ length: 30 }, () =>
      ev(1, 'hit', { targetUnitId: 'enemy_bout_wolf', damage: 40, isFlank: true })
    ),
    ...Array.from({ length: 30 }, () => ev(2, 'move', { toX: 1, toY: 1 })),
    ...Array.from({ length: 10 }, () => ev(3, 'defeat', { unitId: 'enemy_bout_wolf' })),
    ...Array.from({ length: 20 }, () => ev(4, 'heal', { targetUnitId: 'hero' })),
  ];
  const crowd = deriveCrowd(input(combat, campaign, events));
  for (const meter of [crowd.fervor, crowd.boredom, crowd.bloodlust, crowd.peakFervor]) {
    assert.ok(Number.isFinite(meter), 'meters stay finite');
    assert.ok(meter >= 0 && meter <= 100, `meter ${meter} stays in 0..100`);
  }
  assert.ok(crowd.peakFervor >= crowd.fervor, 'peakFervor is a high-water mark');
  const stadium = stadiumFervor(crowd);
  assert.ok(stadium >= 0 && stadium <= 1, 'stadiumFervor maps into 0..1');
}],
  ['contrition drains the meter but never below zero', () => {
  const campaign = makeCampaign();
  const combat = makeCombat(campaign);
  const events = Array.from({ length: 50 }, () => ev(1, 'move', { toX: 1, toY: 1 }));
  const crowd = deriveCrowd(input(combat, campaign, events));
  assert.equal(crowd.fervor, 0, 'fervor floors at 0');
  assert.equal(crowd.boredom, 100, 'boredom caps at 100');
  assert.equal(crowdVerdict(crowd).id, 'bored');
}],
  ['verdict bands match the documented boundaries (A-5)', () => {
  assert.equal(crowdVerdict(crowdOf({ fervor: 75, bloodlust: 50 })).id, 'baying');
  assert.equal(crowdVerdict(crowdOf({ fervor: 75, bloodlust: 49 })).id, 'roaring', 'bloodlust gates baying');
  assert.equal(crowdVerdict(crowdOf({ fervor: 74, bloodlust: 60 })).id, 'roaring', '74 is not baying');
  assert.equal(crowdVerdict(crowdOf({ fervor: 55 })).id, 'roaring');
  assert.equal(crowdVerdict(crowdOf({ fervor: 54 })).id, 'watchful');
  assert.equal(crowdVerdict(crowdOf({ fervor: 30, boredom: 40 })).id, 'restless');
  assert.equal(crowdVerdict(crowdOf({ fervor: 30, boredom: 39 })).id, 'watchful');
  assert.equal(crowdVerdict(crowdOf({ fervor: 30, boredom: 59 })).id, 'restless');
  assert.equal(crowdVerdict(crowdOf({ fervor: 30, boredom: 60 })).id, 'bored');
  assert.equal(
    crowdVerdict(crowdOf({ fervor: 56, boredom: 60 })).id,
    'roaring',
    'roaring outranks boredom in the band order'
  );
  for (const id of ['baying', 'roaring', 'watchful', 'restless', 'bored'] as const) {
    const verdict = crowdVerdict(crowdOf({ verdict: id }));
    assert.equal(verdict.id, crowdVerdict(crowdOf({ verdict: id })).id);
    assert.ok(verdict.label.length > 0 && verdict.line.length > 0, `${id} has a label and a line`);
  }
}],
  ['a loosed beast and a bought mob lift the meter, other verbs do not', () => {
  const base = crowdOf({ fervor: 40, boredom: 20, bloodlust: 10, peakFervor: 40 });
  const beast = crowdAfterIntervention(base, 'unleash_beast');
  assert.deepEqual(
    [beast.fervor, beast.boredom, beast.bloodlust],
    [52, 16, 14],
    'unleash: +12 fervor, -4 boredom, +4 bloodlust'
  );
  const mob = crowdAfterIntervention(base, 'buy_mob');
  assert.deepEqual([mob.fervor, mob.boredom], [58, 14], 'buy the mob: +18 fervor, -6 boredom');
  const dose = crowdAfterIntervention(base, 'dose_dust');
  assert.deepEqual(
    [dose.fervor, dose.boredom, dose.bloodlust, dose.peakFervor],
    [base.fervor, base.boredom, base.bloodlust, base.peakFervor],
    'dosing owns no crowd line'
  );
}],
  ['the recorded thumbs move the meter: slay heats it, spare cools it', () => {
  const campaign = {
    ...makeCampaign(),
    arenaRecord: { tournamentsHeld: 1, tournamentsWon: 0, spectacleHigh: 0, crowdFervor: 60, crowdBoredom: 20 },
  };
  const combat = makeCombat(campaign);
  const slay = deriveCrowd({ ...input(combat, campaign, []), combat: { ...combat, spectacleVerdict: 'slay' } });
  const spare = deriveCrowd({ ...input(combat, campaign, []), combat: { ...combat, spectacleVerdict: 'spare' } });
  const humiliate = deriveCrowd({ ...input(combat, campaign, []), combat: { ...combat, spectacleVerdict: 'humiliate' } });
  const neutral = deriveCrowd(input(combat, campaign, []));
  assert.deepEqual([slay.fervor - neutral.fervor, slay.boredom - neutral.boredom], [14, -4]);
  assert.deepEqual([spare.fervor - neutral.fervor, spare.boredom - neutral.boredom], [-10, 2]);
  assert.deepEqual([humiliate.fervor - neutral.fervor, humiliate.boredom - neutral.boredom, humiliate.bloodlust - neutral.bloodlust], [16, -6, -2]);
  assert.ok(humiliate.fervor > slay.fervor, 'mockery heats the tiers more than drawing blood');
  assert.ok(humiliate.bloodlust < slay.bloodlust, 'the laughing crowd wants pageantry, not another kill');
  assert.equal(slay.peakFervor, Math.max(neutral.peakFervor, slay.fervor));
}],
  ['a corrupt event never throws and never poisons the meter', () => {
  const base = crowdOf({});
  const corrupt = [
    ev(1, 'hit', { damage: Number.NaN }),
    ev(1, 'hit', { damage: -20 }),
    ev(1, 'combo', { damage: Number.POSITIVE_INFINITY }),
    ev(2, 'defeat', {}),
    ev(2, 'move', {}),
  ];
  let crowd = base;
  for (const event of corrupt) {
    assert.doesNotThrow(() => {
      crowd = stepCrowd(crowd, event, {});
    });
  }
  for (const meter of [crowd.fervor, crowd.boredom, crowd.bloodlust, crowd.peakFervor]) {
    assert.ok(Number.isFinite(meter), 'the meter stays finite');
    assert.ok(meter >= 0 && meter <= 100);
  }
}],
  ['stadiumFervor follows the documented 0.25 + 0.75 × (0.6·fervor + 0.4·bloodlust) mapping', () => {
  assert.equal(stadiumFervor(crowdOf({ fervor: 0, bloodlust: 0 })), 0.25);
  assert.equal(stadiumFervor(crowdOf({ fervor: 100, bloodlust: 100 })), 1);
  assert.ok(Math.abs(stadiumFervor(crowdOf({ fervor: 50, bloodlust: 50 })) - 0.625) < 1e-9);
}],
];










test('crowdMoodEngine.test.ts — 10 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'crowdMoodEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ARENA_DIPLOMACY_DELTAS,
  ARENA_DIPLOMACY_TRIUMPH_SPECTACLE,
  ARENA_DIPLOMACY_WIN_SPECTACLE,
  ARENA_ENVOY_COUNT,
  applyArenaDiplomacy,
  arenaDiplomacyShifts,
  arenaEnvoys,
  arenaImpression,
  type ArenaImpression,
} from './arenaDiplomacy';
import { buildCombatOutcome, createCombatEncounter } from './combatEngine';
import { gradeBout } from './spectacleGrade';
import { applyCombatOutcome, createInitialCampaign } from './strategyEngine';
import {
  ensureLivingWorld,
  worldPairKey,
} from './livingWorld/model';
import type { CampaignState, NationRelation } from './types';

const PROFILE = {
  name: 'Lucia Vex',
  gender: 'female' as const,
  roleId: 'tactician' as const,
  companionId: 'sentinel' as const,
  sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const PLAYER = 'imperium';

function baseCampaign(): CampaignState {
  return { ...createInitialCampaign(PROFILE), cycle: 6 };
}

function relationFor(nationId: string, value: number, cycle: number): NationRelation {
  return {
    pairKey: worldPairKey(PLAYER, nationId),
    value,
    casusBelli: null,
    atWarWith: null,
    warSinceCycle: null,
    lastEventCycle: cycle,
  };
}

function withStandings(
  campaign: CampaignState,
  standings: Partial<Record<string, number>>
): CampaignState {
  const state = ensureLivingWorld(campaign);
  const relations = Object.entries(standings)
    .filter((entry): entry is [string, number] => typeof entry[1] === 'number')
    .map(([nationId, value]) => relationFor(nationId, value, campaign.cycle));
  return {
    ...campaign,
    livingWorld: {
      ...state,
      relations,
    },
  };
}

function standing(campaign: CampaignState, nationId: string): number {
  const state = ensureLivingWorld(campaign);
  return state.relations.find((r) => r.pairKey === worldPairKey(PLAYER, nationId))?.value ?? 0;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['arenaEnvoys deterministically seats up to three engaged, non-subjugated courts', () => {
  const campaign = withStandings(baseCampaign(), {
    europa: 40,
    north_atlantic: -60,
    mediterranean: 5,
    eurasia: 25,
  });
  const envoys = arenaEnvoys(campaign);
  assert.equal(envoys.length, ARENA_ENVOY_COUNT);
  assert.deepEqual(
    envoys.map((envoy) => envoy.nationId),
    ['north_atlantic', 'europa', 'eurasia'],
    'largest absolute standing first'
  );
  assert.deepEqual(arenaEnvoys(campaign), envoys, 'same campaign produces the same envoys');
  assert.equal(envoys[0].mood, 'scornful');
  assert.equal(envoys[1].mood, 'admiring');
  assert.equal(envoys[2].mood, 'warm');
  assert.ok(envoys.every((envoy) => envoy.envoyName.length > 0 && envoy.nationName.length > 0));

  const subjugated = {
    ...campaign,
    nations: campaign.nations.map((nation) =>
      nation.id === 'europa' ? { ...nation, stance: 'subjugated' as const } : nation
    ),
  };
  const reduced = arenaEnvoys(subjugated);
  assert.equal(reduced.some((envoy) => envoy.nationId === 'europa'), false, 'subjugated courts send no envoy');
  assert.equal(reduced.length, ARENA_ENVOY_COUNT);
  assert.deepEqual(
    reduced.map((envoy) => envoy.nationId),
    ['north_atlantic', 'eurasia', 'mediterranean']
  );
}],
  ['arenaEnvoys is safe on a legacy campaign with no living world and on missing nations', () => {
  const legacy = { ...createInitialCampaign(PROFILE), livingWorld: undefined };
  const envoys = arenaEnvoys(legacy);
  assert.equal(envoys.length, ARENA_ENVOY_COUNT);
  assert.ok(envoys.every((envoy) => envoy.standing === 0 && envoy.mood === 'neutral'));
  assert.deepEqual(arenaEnvoys({ ...legacy, nations: [] }), []);
}],
  ['arenaImpression follows the documented thresholds at both sides', () => {
  assert.equal(arenaImpression({ victory: true, spectacle: ARENA_DIPLOMACY_TRIUMPH_SPECTACLE }), 'triumph');
  assert.equal(arenaImpression({ victory: true, spectacle: 64 }), 'win');
  assert.equal(arenaImpression({ victory: true, spectacle: ARENA_DIPLOMACY_WIN_SPECTACLE }), 'win');
  assert.equal(arenaImpression({ victory: true, spectacle: 39 }), 'dull_win');
  assert.equal(arenaImpression({ victory: false, spectacle: ARENA_DIPLOMACY_WIN_SPECTACLE }), 'brave_loss');
  assert.equal(arenaImpression({ victory: false, spectacle: 65 }), 'brave_loss');
  assert.equal(arenaImpression({ victory: false, spectacle: 39 }), 'disgrace');
  // Corrupt input never throws and never produces NaN deltas.
  assert.equal(arenaImpression({ victory: true, spectacle: Number.NaN }), 'dull_win');
  assert.equal(arenaImpression({ victory: false, spectacle: Number.POSITIVE_INFINITY }), 'disgrace');
  assert.equal(arenaImpression({ victory: false, spectacle: 1000 }), 'brave_loss', 'values are clamped to 100');
  assert.equal(arenaImpression({ victory: true, spectacle: -5 }), 'dull_win');
}],
  ['the impression table is the single source of relation deltas', () => {
  assert.deepEqual(ARENA_DIPLOMACY_DELTAS, {
    triumph: 6,
    win: 3,
    dull_win: -1,
    brave_loss: -2,
    disgrace: -5,
  } as Record<ArenaImpression, number>);
}],
  ['arenaDiplomacyShifts gives every attending envoy the same impression delta', () => {
  const campaign = withStandings(baseCampaign(), {
    europa: 40,
    north_atlantic: -60,
    mediterranean: 5,
    eurasia: 25,
  });
  const attendees = arenaEnvoys(campaign);
  const shifts = arenaDiplomacyShifts(campaign, { victory: true, spectacle: 80 });
  assert.equal(shifts.length, attendees.length);
  assert.deepEqual(
    shifts.map((shift) => [shift.nationId, shift.delta]),
    attendees.map((envoy) => [envoy.nationId, 6])
  );
  assert.ok(shifts.every((shift) => shift.impression === 'triumph'));
}],
  ['applyArenaDiplomacy moves only the attending courts through the resolver', () => {
  const campaign = withStandings(baseCampaign(), {
    europa: 40,
    north_atlantic: -60,
    mediterranean: 5,
    eurasia: 25,
  });
  const next = applyArenaDiplomacy(campaign, { victory: false, spectacle: 20 });
  assert.equal(standing(next, 'north_atlantic'), -65);
  assert.equal(standing(next, 'europa'), 35);
  assert.equal(standing(next, 'eurasia'), 20);
  assert.equal(standing(next, 'mediterranean'), 5, 'a non-attending court is untouched');
  assert.equal(standing(next, 'pacific'), 0, 'a distant court gains no relation record');
  assert.equal(standing(campaign, 'europa'), 40, 'the input campaign is not mutated');
  // triumph clamps at 100
  const nearCap = withStandings(baseCampaign(), { europa: 98 });
  const capped = applyArenaDiplomacy(nearCap, { victory: true, spectacle: 90 });
  assert.equal(standing(capped, 'europa'), 100);
}],
  ['applyArenaDiplomacy seeds relation records on a legacy campaign with no living world', () => {
  const legacy = { ...createInitialCampaign(PROFILE), cycle: 6, livingWorld: undefined };
  const envoys = arenaEnvoys(legacy);
  const next = applyArenaDiplomacy(legacy, { victory: true, spectacle: 80 });
  const state = ensureLivingWorld(next);
  assert.equal(state.relations.length, envoys.length);
  for (const envoy of envoys) {
    assert.equal(standing(next, envoy.nationId), ARENA_DIPLOMACY_DELTAS.triumph);
  }
}],
  ['a graded arena outcome moves the ledger; an ungraded legacy outcome does not', () => {
  const campaign = withStandings(baseCampaign(), {
    europa: 40,
    north_atlantic: -60,
    mediterranean: 5,
    eurasia: 25,
  });
  const nation = campaign.nations.find((n) => n.id === 'europa')!;
  const combat = { ...createCombatEncounter(nation, 'gladiator_games', campaign), phase: 'victory' as const };
  const outcome = buildCombatOutcome(combat, campaign);
  const graded = { ...outcome, spectacle: 82 };
  const grade = gradeBout({ combat, campaign, events: [], interventions: [], card: combat.spectatorBout });
  const attendees = arenaEnvoys(campaign);

  const ungraded = applyCombatOutcome(campaign, outcome);
  for (const envoy of attendees) {
    assert.equal(standing(ungraded, envoy.nationId), standing(campaign, envoy.nationId), 'ungraded fixtures stay inert');
  }

  const expected = ARENA_DIPLOMACY_DELTAS[arenaImpression({ victory: true, spectacle: graded.spectacle })];
  const settled = applyCombatOutcome(campaign, { ...graded, spectacleGrade: grade });
  for (const envoy of attendees) {
    assert.equal(
      standing(settled, envoy.nationId),
      standing(campaign, envoy.nationId) + expected,
      `${envoy.nationName} reacts to the graded card`
    );
  }
  assert.equal(
    standing(settled, 'mediterranean'),
    standing(campaign, 'mediterranean'),
    'a non-attending court is not moved'
  );
}],
];








test('arenaDiplomacy.test.ts — 8 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaDiplomacy.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

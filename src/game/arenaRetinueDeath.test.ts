// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Iteration 4 (RF-1) — fallen house fighters on regular arena cards.
 *
 * The Wall of Names already carved a house fighter reported `survived: false`,
 * but a regular `gladiator_games` card never removed it from the roster. These
 * tests pin `removeFallenHouseFighter` / `applyArenaOutcomePost`: the fallen
 * fighter leaves the roster, queues exactly one body, keeps its Wall snapshot
 * and is no longer offered by the Training Yard or fielded by the next card.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyCombatOutcome, createInitialCampaign } from './strategyEngine';
import * as strategyEngine from './strategyEngine';
import { buildCombatOutcome, createCombatEncounter } from './combatEngine';
import { arenaFallenKeySet } from './arenaFallen';
import { arenaTrainingOptions, trainArenaFighter } from './arenaTraining';
import { ARENA_BOON_ZERO, arenaBoonSummaryForCombat } from './arenaHonour';
import type { CampaignState, CombatOutcome } from './types';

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
const PET_UNIT = `pet_${PET}`;
const SLAVE_ID = 'slave_retinue_fall';
const SLAVE_KEY = `slave:${SLAVE_ID}`;
const SLAVE_UNIT = `slave_${SLAVE_ID}`;

function baseCampaign(cycle = 4): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return { ...base, cycle, dinarii: 5000 };
}

/** A regular-card campaign with a decorated, geared, trained active pet. */
function petFallCampaign(): CampaignState {
  const base = baseCampaign(4);
  return {
    ...base,
    arenaArmory: ['gladius'],
    arenaWeaponLoadouts: { [PET_KEY]: 'gladius' },
    arenaTraining: { [PET_KEY]: 3 },
    arenaCareers: {
      [PET_KEY]: {
        fighterKey: PET_KEY,
        name: 'Brutus (Molossian War Hound)',
        bouts: 6,
        wins: 5,
        currentStreak: 0,
        bestStreak: 2,
        lastBoutCycle: 3,
      },
    },
  };
}

/** A regular-card campaign with a living, active slave fighter. */
function slaveRosterCampaign(): CampaignState {
  const base = baseCampaign(4);
  const slave = {
    id: SLAVE_ID,
    name: 'Gannicus',
    gender: 'male' as const,
    origin: 'Germania',
    capturedCycle: 1,
    stats: { might: 6, agility: 6, intellect: 3, charisma: 3, cunning: 4, resilience: 5 },
    working: false,
    health: 80,
    workRate: 20,
    rations: 'full' as const,
    combatXp: 0,
  };
  return {
    ...base,
    slaves: [slave as unknown as CampaignState['slaves'][number]],
    activeSlaveId: SLAVE_ID,
  };
}

/**
 * Build a real `gladiator_games` card from the campaign, set the named house
 * units (and, on a defeat, the hero) to 0 HP, and return its outcome.
 */
function cardOutcome(
  campaign: CampaignState,
  fallenUnitIds: string[],
  victory: boolean
): CombatOutcome {
  const combat = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    spectator: false,
  });
  const units = combat.units.map((unit) => {
    if (unit.faction === 'enemy') {
      return victory ? { ...unit, hp: 0 } : unit;
    }
    if (fallenUnitIds.includes(unit.id)) return { ...unit, hp: 0 };
    if (!victory && unit.id === 'hero') return { ...unit, hp: 0 };
    return victory ? { ...unit, hp: unit.maxHp } : unit;
  });
  return buildCombatOutcome(
    { ...combat, phase: victory ? 'victory' : 'defeat', units },
    campaign
  );
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['RF-1: a fallen pet on a regular gladiator_games victory leaves the roster and keeps its Wall snapshot', () => {
  const campaign = petFallCampaign();
  const petName = campaign.pets.find((p) => p.id === PET)!.name;
  const outcome = cardOutcome(campaign, [PET_UNIT], true);
  const report = outcome.arenaFighters?.find((r) => r.fighterKey === PET_KEY);
  assert.ok(report, 'the fallen pet is reported in arenaFighters');
  assert.equal(report?.survived, false);

  const next = applyCombatOutcome(campaign, outcome);

  assert.ok(arenaFallenKeySet(next).has(PET_KEY), 'the fallen pet is carved on the Wall');
  const wall = next.arenaFallen?.find((entry) => entry.fighterKey === PET_KEY);
  assert.equal(wall?.wins, 5);
  assert.equal(wall?.bouts, 7, 'the fatal bout still counts on the Wall snapshot');
  assert.equal(wall?.byname, "the Crowd's Own");

  assert.equal(next.pets.some((p) => p.id === PET), false, 'the fallen pet leaves pets');
  assert.equal(next.activePetId, null, 'the active pet slot is cleared');
  assert.equal(
    arenaTrainingOptions(next).some((o) => o.fighterKey === PET_KEY),
    false,
    'the Trained Yard no longer offers the walled pet'
  );
  const training = trainArenaFighter(next, PET_KEY);
  assert.equal(training.ok, false, 'the yard refuses a paid session for a walled fighter');
  assert.equal(training.state, next, 'the refusal returns the same campaign reference');

  assert.equal(next.arenaWeaponLoadouts?.[PET_KEY], undefined, 'the fitted weapon is released');
  assert.equal(next.arenaTraining?.[PET_KEY], undefined, 'the training marker is pruned');

  const freshCard = createCombatEncounter(next.nations[0], 'gladiator_games', next, {
    spectator: false,
  });
  assert.equal(
    freshCard.units.some((u) => u.id === PET_UNIT),
    false,
    'the next card no longer fields the fallen pet'
  );
  assert.deepEqual(
    arenaBoonSummaryForCombat(next, freshCard),
    ARENA_BOON_ZERO,
    'no byname boon for the removed fighter'
  );

  const namedBodies = (next.remains ?? []).filter((r) => r.name === petName);
  assert.equal(namedBodies.length, 1, 'exactly one remains record for the pet');
  assert.equal(namedBodies[0].cause, 'slain on the sand');
  assert.equal(namedBodies[0].kind, 'other');
}],
  ['RF-1: a fallen active slave on a regular gladiator_games victory leaves the roster and queues one body', () => {
  const campaign = slaveRosterCampaign();
  const outcome = cardOutcome(campaign, [SLAVE_UNIT], true);
  const report = outcome.arenaFighters?.find((r) => r.fighterKey === SLAVE_KEY);
  assert.ok(report, 'the fallen slave is reported in arenaFighters');
  assert.equal(report?.survived, false);

  const next = applyCombatOutcome(campaign, outcome);

  assert.equal(next.slaves.some((s) => s.id === SLAVE_ID), false, 'the fallen slave leaves slaves');
  assert.equal(next.activeSlaveId, null, 'the active slave slot is cleared');
  assert.ok(arenaFallenKeySet(next).has(SLAVE_KEY), 'the fallen slave is carved on the Wall');
  const bodies = (next.remains ?? []).filter(
    (r) => r.kind === 'slave' && r.cause === 'slain on the sand'
  );
  assert.equal(bodies.length, 1, 'exactly one slave remains record');
  assert.equal(bodies[0].name, 'Gannicus');
}],
  ['RF-1: a fallen pet on a regular gladiator_games defeat is removed as well', () => {
  const campaign = petFallCampaign();
  const petName = campaign.pets.find((p) => p.id === PET)!.name;
  const outcome = cardOutcome(campaign, [PET_UNIT], false);
  assert.equal(outcome.victory, false);
  const report = outcome.arenaFighters?.find((r) => r.fighterKey === PET_KEY);
  assert.equal(report?.survived, false);

  const next = applyCombatOutcome(campaign, outcome);

  assert.equal(next.pets.some((p) => p.id === PET), false, 'the fallen pet leaves pets on a defeat too');
  assert.equal(next.activePetId, null);
  assert.ok(arenaFallenKeySet(next).has(PET_KEY));
  assert.equal(
    (next.remains ?? []).filter((r) => r.name === petName && r.cause === 'slain on the sand').length,
    1
  );
}],
  ['RF-1 controls: a standing pet keeps its slot and unknown/ally/foe/malformed keys are no-ops', () => {
  const campaign = petFallCampaign();
  const petName = campaign.pets.find((p) => p.id === PET)!.name;
  const outcome = cardOutcome(campaign, [], true);
  const report = outcome.arenaFighters?.find((r) => r.fighterKey === PET_KEY);
  assert.equal(report?.survived, true);

  const next = applyCombatOutcome(campaign, outcome);
  assert.ok(next.pets.some((p) => p.id === PET), 'a living pet stays in pets');
  assert.equal(next.activePetId, PET, 'a living pet keeps activePetId');
  assert.equal(arenaFallenKeySet(next).has(PET_KEY), false, 'a living pet is not carved on the Wall');
  assert.equal((next.remains ?? []).filter((r) => r.name === petName).length, 0, 'a living pet leaves no body');

  assert.equal(strategyEngine.removeFallenHouseFighter(campaign, 'beast:not_owned'), campaign);
  assert.equal(strategyEngine.removeFallenHouseFighter(campaign, 'ally:x'), campaign);
  assert.equal(strategyEngine.removeFallenHouseFighter(campaign, 'foe:1'), campaign);
  assert.equal(strategyEngine.removeFallenHouseFighter(campaign, 'garbage'), campaign);
}],
  ['RF-1 idempotence: a repeated removal returns the same reference and spectator cards queue one body', () => {
  const campaign = petFallCampaign();
  const petName = campaign.pets.find((p) => p.id === PET)!.name;
  const once = strategyEngine.removeFallenHouseFighter(campaign, PET_KEY);
  assert.notEqual(once, campaign);
  assert.equal(once.pets.some((p) => p.id === PET), false);
  assert.equal((once.remains ?? []).filter((r) => r.name === petName).length, 1);
  const twice = strategyEngine.removeFallenHouseFighter(once, PET_KEY);
  assert.equal(twice, once, 'a missing fighter returns the same campaign reference');
  assert.equal((twice.remains ?? []).filter((r) => r.name === petName).length, 1, 'no second body');

  // Spectator regression: applyCombatOutcomeBase already removed the fallen
  // fighter; the new settlement loop must not queue a second remains.
  const spectacle = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: { category: 'beast_venatio', fighter: { kind: 'beast', id: PET, name: 'Brutus' } },
  });
  const spectatorOutcome = buildCombatOutcome({ ...spectacle, phase: 'defeat' }, campaign);
  const settled = applyCombatOutcome(campaign, spectatorOutcome);
  assert.equal(settled.pets.some((p) => p.id === PET), false);
  assert.equal(settled.activePetId, null);
  // The spectator branch records the body under the bout card's fighter name.
  const bodies = (settled.remains ?? []).filter(
    (r) => r.cause === 'slain in a spectacle fight on the sand' || r.cause === 'slain on the sand'
  );
  assert.equal(bodies.length, 1, 'exactly one body from the spectator card');
  assert.equal(bodies[0].name, 'Brutus');
  assert.equal(bodies[0].cause, 'slain in a spectacle fight on the sand');
  assert.equal(
    (settled.remains ?? []).filter((r) => r.cause === 'slain on the sand').length,
    0,
    'the settlement loop did not add a duplicate body'
  );
}],
];





test('arenaRetinueDeath.test.ts — 5 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaRetinueDeath.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

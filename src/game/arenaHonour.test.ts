// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ARENA_EPITHETS,
  ARENA_EPITHET_CROWD_WINS,
  ARENA_EPITHET_IDS,
  ARENA_EPITHET_STREAK,
  ARENA_EPITHET_VETERAN_BOUTS,
  ARENA_LEGEND_BOARD_SIZE,
  arenaCareerFor,
  arenaEpithetsForFighter,
  arenaLegendBoard,
  arenaTitleForFighter,
  arenaTitleForUnit,
  getArenaEpithet,
  normalizeArenaCareers,
  recordArenaCareers,
} from './arenaHonour';
import { createInitialCampaign, applyCombatOutcome } from './strategyEngine';
import { createCombatEncounter, buildCombatOutcome } from './combatEngine';
import type { ArenaCareer, ArenaFighterReport, CampaignState } from './types';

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

function baseCampaign(cycle = 5): CampaignState {
  return { ...createInitialCampaign(PROFILE), cycle };
}

function career(partial: Partial<ArenaCareer> = {}): ArenaCareer {
  return {
    fighterKey: PET_KEY,
    name: 'Brutus',
    bouts: 0,
    wins: 0,
    currentStreak: 0,
    bestStreak: 0,
    lastBoutCycle: 5,
    ...partial,
  };
}

function withCareer(entry: ArenaCareer, patch: Partial<CampaignState> = {}): CampaignState {
  return {
    ...baseCampaign(5),
    arenaCareers: { ...(patch.arenaCareers ?? {}), [entry.fighterKey]: entry },
    ...patch,
  };
}

function report(partial: Partial<ArenaFighterReport> = {}): ArenaFighterReport {
  return {
    fighterKey: PET_KEY,
    unitId: `pet_${PET}`,
    name: 'Brutus',
    survived: true,
    ...partial,
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the epithet catalog is complete, ordered and unique', () => {
  assert.equal(ARENA_EPITHETS.length, 7);
  assert.equal(new Set(ARENA_EPITHET_IDS).size, 7);
  const priorities = ARENA_EPITHETS.map((e) => e.priority);
  assert.deepEqual(priorities, [...priorities].sort((a, b) => a - b), 'catalog is priority-ordered');
  for (const def of ARENA_EPITHETS) {
    assert.ok(def.label.length > 0 && def.description.length > 0);
    assert.equal(getArenaEpithet(def.id), def);
  }
  assert.equal(getArenaEpithet('nope'), undefined);
  assert.equal(ARENA_EPITHET_CROWD_WINS, 5);
  assert.equal(ARENA_EPITHET_STREAK, 3);
  assert.equal(ARENA_EPITHET_VETERAN_BOUTS, 8);
  assert.equal(ARENA_LEGEND_BOARD_SIZE, 5);
  assert.equal(getArenaEpithet('crowd_own')?.label, "the Crowd's Own");
  assert.equal(getArenaEpithet('unbroken')?.label, 'the Unbroken');
  assert.equal(getArenaEpithet('veteran')?.label, 'the Veteran of the Sand');
  assert.equal(getArenaEpithet('shamed')?.label, 'the Shamed');
  assert.equal(getArenaEpithet('jester')?.label, 'the Laughing-Stock');
  assert.equal(getArenaEpithet('scarred')?.label, 'the Scarred');
  assert.equal(getArenaEpithet('blooded')?.label, 'the Blooded');
}],
  ['normalizeArenaCareers drops corrupt entries and repairs impossible stats', () => {
  const normalized = normalizeArenaCareers({
    [PET_KEY]: {
      fighterKey: PET_KEY,
      name: 'Brutus',
      bouts: 2,
      wins: 9,
      currentStreak: 7,
      bestStreak: 9,
      lastBoutCycle: 4,
    },
    'slave:s1': { fighterKey: '', name: '', bouts: -3, wins: 'x', bestStreak: 10 },
    bogus: null,
    nope: 42,
  });
  assert.equal(normalized[PET_KEY].wins, 2, 'wins never exceed bouts');
  assert.equal(normalized[PET_KEY].currentStreak, 2);
  assert.equal(normalized[PET_KEY].bestStreak, 2);
  assert.equal(normalized[PET_KEY].name, 'Brutus');
  assert.equal(normalized['slave:s1'].fighterKey, 'slave:s1', 'a missing key falls back to the map key');
  assert.equal(normalized['slave:s1'].name, 'slave:s1');
  assert.equal(normalized['slave:s1'].bouts, 0);
  assert.equal(normalized['slave:s1'].wins, 0);
  assert.equal(Object.keys(normalized).length, 2);
  assert.deepEqual(normalizeArenaCareers(null), {});
  assert.deepEqual(normalizeArenaCareers([]), {});
  assert.deepEqual(normalizeArenaCareers('nope'), {});
}],
  ['recordArenaCareers counts bouts, wins, streaks and last bout cycle', () => {
  const base = baseCampaign(5);
  assert.equal(recordArenaCareers(base, { victory: true } as never), base, 'no report, no change');

  const first = recordArenaCareers(base, {
    victory: true,
    arenaFighters: [report(), report({ fighterKey: 'slave:s1', unitId: 'slave_s1', name: 'Daga', survived: false })],
  } as never);
  const pet = first.arenaCareers?.[PET_KEY];
  assert.deepEqual(pet, {
    fighterKey: PET_KEY,
    name: 'Brutus',
    bouts: 1,
    wins: 1,
    currentStreak: 1,
    bestStreak: 1,
    lastBoutCycle: 5,
  });
  const fallen = first.arenaCareers?.['slave:s1'];
  assert.equal(fallen?.bouts, 1);
  assert.equal(fallen?.wins, 0, 'a fallen fighter gets a bout, not a win');
  assert.equal(fallen?.currentStreak, 0);

  const second = recordArenaCareers(
    { ...first, cycle: 6 },
    {
      victory: true,
      arenaFighters: [report(), report({ fighterKey: 'slave:s1', unitId: 'slave_s1', name: 'Daga' })],
    } as never
  );
  assert.equal(second.arenaCareers?.[PET_KEY].wins, 2);
  assert.equal(second.arenaCareers?.[PET_KEY].currentStreak, 2);
  assert.equal(second.arenaCareers?.[PET_KEY].bestStreak, 2);
  assert.equal(second.arenaCareers?.[PET_KEY].lastBoutCycle, 6);
  assert.equal(second.arenaCareers?.['slave:s1'].wins, 1);

  const third = recordArenaCareers(
    { ...second, cycle: 7 },
    { victory: false, arenaFighters: [report({ survived: false })] } as never
  );
  const afterLoss = third.arenaCareers?.[PET_KEY]!;
  assert.equal(afterLoss.bouts, 3);
  assert.equal(afterLoss.wins, 2);
  assert.equal(afterLoss.currentStreak, 0, 'a loss/fall resets the current streak');
  assert.equal(afterLoss.bestStreak, 2, 'the best streak is kept');

  const winWithFallen = recordArenaCareers(
    { ...third, cycle: 8 },
    { victory: true, arenaFighters: [report({ survived: false })] } as never
  );
  assert.equal(winWithFallen.arenaCareers?.[PET_KEY].wins, 2, 'victory while fallen is not a personal win');
  assert.equal(winWithFallen.arenaCareers?.[PET_KEY].currentStreak, 0);
}],
  ['one fighter is counted once per outcome even if reported twice', () => {
  const next = recordArenaCareers(baseCampaign(5), {
    victory: true,
    arenaFighters: [report(), report({ unitId: 'pet_duplicate' })],
  } as never);
  assert.equal(next.arenaCareers?.[PET_KEY].bouts, 1);
  assert.equal(next.arenaCareers?.[PET_KEY].wins, 1);
}],
  ['career thresholds yield the right byname, with the catalog priority on ties', () => {
  // Five wins: the Crowd's Own beats the Unbroken and Blooded.
  const champion = withCareer(career({ bouts: 5, wins: 5, currentStreak: 3, bestStreak: 3 }));
  assert.deepEqual(
    arenaEpithetsForFighter(champion, PET_KEY).map((e) => e.id),
    ['crowd_own', 'unbroken', 'blooded']
  );
  assert.equal(arenaTitleForFighter(champion, PET_KEY)?.id, 'crowd_own');

  // Three-win streak without five wins: the Unbroken.
  const streak = withCareer(career({ bouts: 4, wins: 3, currentStreak: 3, bestStreak: 3 }));
  assert.equal(arenaTitleForFighter(streak, PET_KEY)?.id, 'unbroken');

  // Eight bouts: a Veteran.
  const veteran = withCareer(career({ bouts: 8, wins: 2, currentStreak: 1, bestStreak: 1 }));
  assert.deepEqual(
    arenaEpithetsForFighter(veteran, PET_KEY).map((e) => e.id),
    ['veteran', 'blooded']
  );
  assert.equal(arenaTitleForFighter(veteran, PET_KEY)?.id, 'veteran');

  // One win: Blooded.
  const blooded = withCareer(career({ bouts: 1, wins: 1, currentStreak: 1, bestStreak: 1 }));
  assert.equal(arenaTitleForFighter(blooded, PET_KEY)?.label, 'the Blooded');

  // No career, no gear, no wound: no byname.
  assert.deepEqual(arenaEpithetsForFighter(baseCampaign(), PET_KEY), []);
  assert.equal(arenaTitleForFighter(baseCampaign(), PET_KEY), null);
}],
  ['gear and wounds change the byname — the Shamed beats the Laughing-Stock beats the Scarred', () => {
  const gearCampaign = (weaponId: string, extra: Partial<CampaignState> = {}) => ({
    ...withCareer(career({ bouts: 1, wins: 1, currentStreak: 1, bestStreak: 1 }), {
      arenaArmory: [weaponId as never],
      arenaWeaponLoadouts: { [PET_KEY]: weaponId as never },
      ...extra,
    }),
  });

  const diaper = gearCampaign('diaper_of_shame');
  assert.deepEqual(
    arenaEpithetsForFighter(diaper, PET_KEY).map((e) => e.id),
    ['shamed', 'jester', 'blooded'],
    'humiliation gear lists both Shamed and Laughing-Stock'
  );
  assert.equal(arenaTitleForFighter(diaper, PET_KEY)?.id, 'shamed');

  const chicken = gearCampaign('rubber_chicken');
  assert.deepEqual(
    arenaEpithetsForFighter(chicken, PET_KEY).map((e) => e.id),
    ['jester', 'blooded']
  );
  assert.equal(arenaTitleForFighter(chicken, PET_KEY)?.id, 'jester');

  // A bare beast with the chicken and no career is already the Laughing-Stock.
  const bareChicken: CampaignState = {
    ...baseCampaign(5),
    arenaWeaponLoadouts: { [PET_KEY]: 'rubber_chicken' },
  };
  assert.equal(arenaTitleForFighter(bareChicken, PET_KEY)?.id, 'jester');

  const wounded: CampaignState = {
    ...baseCampaign(5),
    arenaWounds: [
      { woundId: 'split_brow', fighterKey: PET_KEY, fighterName: 'Brutus', gainedCycle: 5, healOnCycle: 8 },
    ],
  };
  assert.equal(arenaTitleForFighter(wounded, PET_KEY)?.id, 'scarred');
  // Once the wound heals the Scarred vanishes.
  assert.equal(arenaTitleForFighter({ ...wounded, cycle: 8 }, PET_KEY), null);

  // An armour piece that is neither comical nor humiliating grants no gear byname.
  const sword = gearCampaign('gladius');
  assert.deepEqual(
    arenaEpithetsForFighter(sword, PET_KEY).map((e) => e.id),
    ['blooded']
  );
}],
  ['arenaTitleForUnit maps a live pet unit id and ignores the sovereign and enemies', () => {
  const champion = withCareer(career({ bouts: 5, wins: 5, currentStreak: 5, bestStreak: 5 }));
  assert.equal(arenaTitleForUnit(champion, `pet_${PET}`)?.id, 'crowd_own');
  assert.equal(arenaTitleForUnit(champion, 'hero'), null);
  assert.equal(arenaTitleForUnit(champion, 'companion'), null);
  assert.equal(arenaTitleForUnit(champion, 'enemy_gladiator'), null);
}],
  ['arenaLegendBoard ranks careers by wins, streak, bouts and key with a limit', () => {
  const campaign: CampaignState = {
    ...baseCampaign(5),
    arenaCareers: {
      [PET_KEY]: career({ bouts: 6, wins: 5, currentStreak: 2, bestStreak: 3, name: 'Brutus' }),
      'slave:s1': career({ fighterKey: 'slave:s1', name: 'Daga', bouts: 2, wins: 2, currentStreak: 2, bestStreak: 2 }),
      'child:h1': career({ fighterKey: 'child:h1', name: 'Tullia', bouts: 3, wins: 2, currentStreak: 1, bestStreak: 1 }),
      'beast:other': career({ fighterKey: 'beast:other', name: 'Nox', bouts: 1, wins: 0, currentStreak: 0, bestStreak: 0 }),
      'slave:zero': career({ fighterKey: 'slave:zero', name: 'Ghost', bouts: 0, wins: 0 }),
    },
  };
  const board = arenaLegendBoard(campaign);
  assert.deepEqual(
    board.map((entry) => entry.career.fighterKey),
    [PET_KEY, 'slave:s1', 'child:h1', 'beast:other'],
    'no-bout fighters are excluded; ties break by best streak then bouts'
  );
  assert.equal(board[0].title?.id, 'crowd_own');
  assert.equal(board[1].title?.id, 'blooded');
  assert.equal(board[3].title, null);
  assert.equal(arenaLegendBoard(campaign, 2).length, 2);
  assert.deepEqual(arenaLegendBoard(baseCampaign()), []);
  assert.equal(arenaCareerFor(campaign, PET_KEY)?.wins, 5);
}],
  ['a settled arena victory writes the fighter career through applyCombatOutcome', () => {
  const campaign = baseCampaign(3);
  const combat = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  const won = { ...combat, phase: 'victory' as const };
  const outcome = buildCombatOutcome(won, campaign);
  assert.ok((outcome.arenaFighters?.length ?? 0) > 0, 'buildCombatOutcome reports the roster');
  const settled = applyCombatOutcome(campaign, { ...outcome, spectacle: 80 });
  const pet = settled.arenaCareers?.[PET_KEY];
  assert.ok(pet, 'the pet career is recorded');
  assert.equal(pet?.bouts, 1);
  assert.equal(pet?.wins, 1);
  assert.equal(pet?.currentStreak, 1);
  assert.equal(pet?.bestStreak, 1);
  assert.equal(pet?.lastBoutCycle, 3);
  // Wave 30's guaranteed victory wound outranks the Blooded byname for now.
  assert.equal(arenaTitleForUnit(settled, `pet_${PET}`)?.id, 'scarred');
  assert.ok(arenaEpithetsForFighter(settled, PET_KEY).some((e) => e.id === 'blooded'));

  // A legacy outcome without arenaFighters leaves the careers untouched.
  const legacyOutcome = { ...buildCombatOutcome(won, campaign), spectacle: 80 } as Record<string, unknown>;
  delete legacyOutcome.arenaFighters;
  const legacy = applyCombatOutcome(baseCampaign(3), legacyOutcome as never);
  assert.equal(legacy.arenaCareers, undefined);
}],
  ['normalizeArenaCareers validates before capping: corrupt leading rows never evict valid careers', () => {
  const raw: Record<string, unknown> = {};
  for (let i = 0; i < 100; i += 1) raw[`bad${i}`] = i % 2 === 0 ? null : 42;
  // Array-valued rows are corrupt records too and must not consume a cap slot.
  raw['badArray'] = [];
  raw['badArrayWithFighterKey'] = Object.assign([], { fighterKey: 'slave:fake' });
  for (let i = 0; i < 70; i += 1) {
    raw[`slave:valid${i}`] = {
      fighterKey: `slave:valid${i}`,
      name: `Valid ${i}`,
      bouts: 2,
      wins: 1,
      currentStreak: 0,
      bestStreak: 1,
      lastBoutCycle: 1,
    };
  }
  const normalized = normalizeArenaCareers(raw);
  assert.equal(Object.keys(normalized).length, 64);
  assert.equal(normalized['slave:valid0']?.name, 'Valid 0', 'the first valid career survives corrupt leading rows');
  assert.equal(normalized['slave:valid64'], undefined, 'valid entries still cap at 64');
}],
];










test('arenaHonour.test.ts — 10 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaHonour.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

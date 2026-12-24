// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ARENA_FALLEN_FERVOR_CAP,
  ARENA_FALLEN_LIMIT,
  arenaFallenFervor,
  arenaFallenKeySet,
  arenaWallOfNames,
  normalizeArenaFallen,
  pruneFallenFighterState,
  recordArenaFallen,
} from './arenaFallen';
import { recordArenaCareers } from './arenaHonour';
import { applyArenaWounds, planArenaWounds } from './arenaWounds';
import { createInitialCampaign, applyCombatOutcome } from './strategyEngine';
import { createCombatEncounter, buildCombatOutcome } from './combatEngine';
import { createCrowd } from './crowdMoodEngine';
import type { ArenaCareer, ArenaFallRecord, CampaignState } from './types';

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

function fall(partial: Partial<ArenaFallRecord> = {}): ArenaFallRecord {
  return {
    fighterKey: PET_KEY,
    name: 'Brutus',
    byname: 'the Blooded',
    wins: 2,
    bouts: 4,
    bestStreak: 2,
    fellCycle: 5,
    ...partial,
  };
}

function career(partial: Partial<ArenaCareer> = {}): ArenaCareer {
  return {
    fighterKey: PET_KEY,
    name: 'Brutus',
    bouts: 4,
    wins: 2,
    currentStreak: 1,
    bestStreak: 2,
    lastBoutCycle: 4,
    ...partial,
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['normalizeArenaFallen keeps valid names, repairs stats, collapses duplicates and caps the wall', () => {
  const normalized = normalizeArenaFallen([
    fall(),
    fall({ name: 'Duplicate Brutus' }),
    fall({ fighterKey: 'slave:s1', name: 'Daga', byname: '', wins: 9, bouts: 2, bestStreak: 9 }),
    { fighterKey: '', name: 'No key' },
    null,
    'nope',
  ]);
  assert.equal(normalized.length, 2, 'duplicates and corrupt entries collapse');
  assert.deepEqual(normalized[0], fall());
  assert.equal(normalized[1].name, 'Daga');
  assert.equal(normalized[1].byname, null, 'an empty byname reads as null');
  assert.equal(normalized[1].wins, 2, 'wins clamp to bouts');
  assert.equal(normalized[1].bestStreak, 2, 'best streak clamps to wins');
  assert.deepEqual(normalizeArenaFallen(null), []);
  assert.deepEqual(normalizeArenaFallen('nope'), []);

  const many: ArenaFallRecord[] = [];
  for (let i = 0; i < 40; i += 1) many.push(fall({ fighterKey: `slave:s${i}`, name: `Slave ${i}` }));
  const capped = normalizeArenaFallen(many);
  assert.equal(capped.length, ARENA_FALLEN_LIMIT);
  assert.equal(capped[0].fighterKey, 'slave:s0');
}],
  ['recordArenaFallen remembers only the fallen and snapshots their latest career and byname', () => {
  const campaign: CampaignState = { ...baseCampaign(5), arenaCareers: { [PET_KEY]: career() } };
  const outcome = {
    victory: false,
    arenaFighters: [
      { fighterKey: PET_KEY, unitId: `pet_${PET}`, name: 'Brutus', survived: false },
      { fighterKey: 'slave:s1', unitId: 'slave_s1', name: 'Daga', survived: true },
    ],
  } as never;
  const next = recordArenaFallen(campaign, outcome);
  assert.equal(next.arenaFallen?.length, 1);
  assert.deepEqual(next.arenaFallen![0], {
    fighterKey: PET_KEY,
    name: 'Brutus',
    byname: 'the Blooded',
    wins: 2,
    bouts: 4,
    bestStreak: 2,
    fellCycle: 5,
  });
  assert.equal(arenaWallOfNames(next).length, 1);
  assert.equal(arenaWallOfNames(campaign).length, 0);

  // Idempotent: the same fallen fighter is never carved twice.
  assert.equal(recordArenaFallen(next, outcome), next);
  // Survivors alone carve nothing.
  const survivorOnly = {
    victory: true,
    arenaFighters: [{ fighterKey: PET_KEY, unitId: `pet_${PET}`, name: 'Brutus', survived: true }],
  } as never;
  assert.equal(recordArenaFallen(campaign, survivorOnly), campaign);
  // No report at all → same campaign.
  assert.equal(recordArenaFallen(campaign, { victory: true } as never), campaign);

  // A fighter with no career record has no byname and zero stats.
  const bare = recordArenaFallen(baseCampaign(5), {
    victory: false,
    arenaFighters: [{ fighterKey: 'slave:s9', unitId: 'slave_s9', name: 'Ghost', survived: false }],
  } as never);
  assert.deepEqual(bare.arenaFallen?.[0], {
    fighterKey: 'slave:s9',
    name: 'Ghost',
    byname: null,
    wins: 0,
    bouts: 0,
    bestStreak: 0,
    fellCycle: 5,
  });
}],
  ['the wall caps at 24 names, newest first, dropping the oldest', () => {
  const existing: ArenaFallRecord[] = [];
  for (let i = 0; i < ARENA_FALLEN_LIMIT; i += 1) {
    existing.push(fall({ fighterKey: `slave:old${i}`, name: `Old ${i}` }));
  }
  const campaign: CampaignState = { ...baseCampaign(9), arenaFallen: existing };
  const next = recordArenaFallen(campaign, {
    victory: false,
    arenaFighters: [
      { fighterKey: 'slave:new1', unitId: 'slave_new1', name: 'New One', survived: false },
      { fighterKey: 'slave:new2', unitId: 'slave_new2', name: 'New Two', survived: false },
    ],
  } as never);
  assert.equal(next.arenaFallen?.length, ARENA_FALLEN_LIMIT);
  assert.equal(next.arenaFallen?.[0].fighterKey, 'slave:new1');
  assert.equal(next.arenaFallen?.[1].fighterKey, 'slave:new2');
  assert.equal(next.arenaFallen?.some((entry) => entry.fighterKey === 'slave:old23'), false, 'oldest drop off');
  assert.equal(next.arenaFallen?.some((entry) => entry.fighterKey === 'slave:old0'), true);
}],
  ['arenaFallenFervor is +1 per carved name, capped at 5', () => {
  assert.equal(ARENA_FALLEN_FERVOR_CAP, 5);
  const names = (n: number): ArenaFallRecord[] =>
    Array.from({ length: n }, (_, i) => fall({ fighterKey: `slave:s${i}`, name: `S${i}` }));
  for (const [count, expected] of [[0, 0], [1, 1], [3, 3], [5, 5], [7, 5], [24, 5]] as const) {
    const campaign: CampaignState = { ...baseCampaign(), arenaFallen: names(count) };
    assert.equal(arenaFallenFervor(campaign), expected, `${count} names → +${expected} fervor`);
  }
}],
  ['the Wall of Names opens the crowd with legacy fervor on top of gear and bynames', () => {
  const plain = baseCampaign();
  const three: CampaignState = { ...plain, arenaFallen: [fall(), fall({ fighterKey: 'slave:s1' }), fall({ fighterKey: 'slave:s2' })] };
  const eight: CampaignState = {
    ...plain,
    arenaFallen: Array.from({ length: 8 }, (_, i) => fall({ fighterKey: `slave:s${i}` })),
  };
  const plainCrowd = createCrowd(plain);
  const threeCrowd = createCrowd(three);
  assert.equal(threeCrowd.fervor, plainCrowd.fervor + 3, 'three names lend +3 opening fervor');
  assert.equal(threeCrowd.boredom, plainCrowd.boredom);
  assert.equal(threeCrowd.bloodlust, plainCrowd.bloodlust);
  assert.equal(createCrowd(eight).fervor, plainCrowd.fervor + 5, 'the wall caps at +5 fervor');

  // The legacy fervor also stacks with the combat gear/by name seed.
  const combat = createCombatEncounter(plain.nations[0], 'gladiator_games', plain);
  const plainCombatCrowd = createCrowd(plain, undefined, combat);
  const warmCombatCrowd = createCrowd(three, undefined, combat);
  assert.equal(warmCombatCrowd.fervor, plainCombatCrowd.fervor + 3);
}],
  ['a fallen house fighter is carved on the wall by applyCombatOutcome; legacy outcomes leave it empty', () => {
  const campaign = baseCampaign(3);
  const combat = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  // Synthetic victory: the enemies and the beast are at 0 HP, the hero stands.
  const wonCombat = {
    ...combat,
    phase: 'victory' as const,
    units: combat.units.map((u) => {
      if (u.faction === 'enemy') return { ...u, hp: 0 };
      if (u.id === `pet_${PET}`) return { ...u, hp: 0 };
      return u;
    }),
  };
  const outcome = { ...buildCombatOutcome(wonCombat, campaign), spectacle: 80 };
  const settled = applyCombatOutcome(campaign, outcome);
  const record = settled.arenaFallen?.find((entry) => entry.fighterKey === PET_KEY);
  assert.ok(record, 'the fallen beast is remembered');
  assert.equal(record?.name, campaign.pets.find((p) => p.id === PET)?.name);
  assert.equal(record?.fellCycle, 3);
  assert.equal(record?.bouts, 1, 'the career snapshot includes the last bout');
  assert.equal(record?.wins, 0, 'a fall is not a win');
  assert.equal(record?.byname, null, 'no career byname at zero wins and no gear/wound');
  assert.equal(settled.arenaFallen?.length, 1);

  // A victory where the whole house stands carves no name.
  const healthy = { ...combat, phase: 'victory' as const };
  const healthyOutcome = { ...buildCombatOutcome(healthy, campaign), spectacle: 80 };
  const healthySettled = applyCombatOutcome({ ...campaign, arenaFallen: [] }, healthyOutcome);
  assert.equal((healthySettled.arenaFallen ?? []).length, 0);

  // Legacy outcomes without arenaFighters never touch the wall.
  const legacy = { ...buildCombatOutcome(healthy, campaign), spectacle: 80 } as Record<string, unknown>;
  delete legacy.arenaFighters;
  const legacySettled = applyCombatOutcome(campaign, legacy as never);
  assert.equal(legacySettled.arenaFallen, undefined);
}],
  ['arenaFallenKeySet reads the carved fighter keys', () => {
  assert.deepEqual([...arenaFallenKeySet(baseCampaign())], []);
  const set = arenaFallenKeySet({
    ...baseCampaign(),
    arenaFallen: [fall(), fall({ fighterKey: 'slave:s1', name: 'Daga' })],
  });
  assert.deepEqual([...set].sort(), [PET_KEY, 'slave:s1'].sort());
}],
  ['a fresh fall releases the fighter gear (+ hybrid twin), wounds and training marker after the wall snapshot', () => {
  const otherKey = 'slave:s1';
  const campaign: CampaignState = {
    ...baseCampaign(5),
    arenaWeaponLoadouts: {
      [PET_KEY]: 'diaper_of_shame',
      [`hybrid:${PET}`]: 'rubber_chicken',
      [otherKey]: 'gladius',
    },
    arenaTraining: { [PET_KEY]: 4, [otherKey]: 3 },
    arenaCareers: {
      [PET_KEY]: career({ bouts: 4, wins: 2, bestStreak: 2 }),
      [otherKey]: career({ fighterKey: otherKey, name: 'Daga', bouts: 1, wins: 1, bestStreak: 1 }),
    },
    arenaWounds: [
      { woundId: 'rib_wrap', fighterKey: PET_KEY, fighterName: 'Brutus', gainedCycle: 4, healOnCycle: 9 },
      {
        woundId: 'split_brow',
        fighterKey: `hybrid:${PET}`,
        fighterName: 'Brutus',
        gainedCycle: 4,
        healOnCycle: 7,
      },
      { woundId: 'black_eye', fighterKey: otherKey, fighterName: 'Daga', gainedCycle: 4, healOnCycle: 6 },
    ],
  };
  const outcome = {
    victory: false,
    arenaFighters: [{ fighterKey: PET_KEY, unitId: `pet_${PET}`, name: 'Brutus', survived: false }],
  } as never;
  const next = recordArenaFallen(campaign, outcome);
  assert.notEqual(next, campaign);
  // The wall snapshot is read BEFORE pruning: the Shamed comes from the rig
  // that is about to be stripped.
  assert.deepEqual(next.arenaFallen, [
    {
      fighterKey: PET_KEY,
      name: 'Brutus',
      byname: 'the Shamed',
      wins: 2,
      bouts: 4,
      bestStreak: 2,
      fellCycle: 5,
    },
  ]);
  assert.deepEqual(next.arenaWeaponLoadouts, { [otherKey]: 'gladius' }, 'fallen beast loadout and hybrid twin removed');
  assert.equal(next.arenaWeaponLoadouts?.[PET_KEY], undefined);
  assert.equal(next.arenaWeaponLoadouts?.[`hybrid:${PET}`], undefined);
  assert.deepEqual(next.arenaTraining, { [otherKey]: 3 }, 'fallen training marker removed');
  assert.deepEqual(
    next.arenaWounds?.map((wound) => `${wound.fighterKey}:${wound.woundId}`),
    [`${otherKey}:black_eye`],
    'every wound row of the fallen fighter is removed, other fighters keep theirs'
  );
  assert.deepEqual(next.arenaCareers?.[PET_KEY], campaign.arenaCareers?.[PET_KEY], 'career kept');
  assert.deepEqual(next.arenaCareers?.[otherKey], campaign.arenaCareers?.[otherKey], 'other career kept');
  assert.equal(campaign.arenaWeaponLoadouts?.[PET_KEY], 'diaper_of_shame', 'input campaign untouched');

  // Repeat settlement is a no-op: same reference, wall and state unchanged.
  assert.equal(recordArenaFallen(next, outcome), next);
  // Legacy outcomes without an arenaFighters report keep the same reference.
  assert.equal(recordArenaFallen(campaign, { victory: false } as never), campaign);
  // Pruning with no matches keeps the same reference.
  assert.equal(pruneFallenFighterState(campaign, []), campaign);
  assert.equal(pruneFallenFighterState(campaign, ['slave:ghost']), campaign);
}],
  ['pruneFallenFighterState treats beast:/hybrid: fittings as twins and leaves other state intact', () => {
  const hybridKey = `hybrid:${PET}`;
  const otherKey = 'slave:s1';
  const campaign: CampaignState = {
    ...baseCampaign(5),
    arenaWeaponLoadouts: {
      [PET_KEY]: 'gladius',
      [hybridKey]: 'rubber_chicken',
      [otherKey]: 'falx',
    },
    arenaTraining: { [PET_KEY]: 4, [hybridKey]: 3, [otherKey]: 2 },
    arenaWounds: [
      { woundId: 'rib_wrap', fighterKey: PET_KEY, fighterName: 'Brutus', gainedCycle: 4, healOnCycle: 9 },
      { woundId: 'split_brow', fighterKey: otherKey, fighterName: 'Daga', gainedCycle: 4, healOnCycle: 7 },
    ],
  };
  // Pruning under the legacy hybrid key removes the beast twin as well.
  const pruned = pruneFallenFighterState(campaign, [hybridKey]);
  assert.deepEqual(pruned.arenaWeaponLoadouts, { [otherKey]: 'falx' });
  assert.deepEqual(pruned.arenaTraining, { [otherKey]: 2 }, 'the twin training marker goes too, others stay');
  assert.deepEqual(
    pruned.arenaWounds?.map((wound) => `${wound.fighterKey}:${wound.woundId}`),
    [`${otherKey}:split_brow`],
    'the twin beast wound goes too, other fighters keep theirs'
  );
  // No-op paths return the same reference.
  assert.equal(pruneFallenFighterState(pruned, [hybridKey]), pruned);
  assert.equal(pruneFallenFighterState(pruned, ['beast:nobody']), pruned);
}],
  ['normalizeArenaFallen skips corrupt leading rows instead of letting them evict valid names', () => {
  const raw: unknown[] = [];
  for (let i = 0; i < ARENA_FALLEN_LIMIT * 2 + 5; i += 1) raw.push(null, 'bad', { fighterKey: '' });
  for (let i = 0; i < ARENA_FALLEN_LIMIT + 5; i += 1) {
    raw.push(fall({ fighterKey: `slave:valid${i}`, name: `Valid ${i}` }));
  }
  const normalized = normalizeArenaFallen(raw);
  assert.equal(normalized.length, ARENA_FALLEN_LIMIT);
  assert.equal(normalized[0].fighterKey, 'slave:valid0', 'the first valid name survives corrupt leading rows');
  assert.equal(normalized[ARENA_FALLEN_LIMIT - 1].fighterKey, `slave:valid${ARENA_FALLEN_LIMIT - 1}`);
}],
  ['ridicule-bout victims (ally:bout_*) never enter careers, the wall or wounds', () => {
  const campaign = baseCampaign(5);
  const victimKey = 'ally:bout_inmate_1';
  const victimReport = {
    fighterKey: victimKey,
    unitId: 'ally_bout_inmate_1',
    name: 'Asylum Inmate',
    survived: false,
  };
  const lostCard = { victory: false, arenaFighters: [victimReport] } as never;
  assert.equal(recordArenaCareers(campaign, lostCard), campaign, 'no career for a ridicule victim');
  assert.equal(recordArenaFallen(campaign, lostCard), campaign, 'no wall name for a ridicule victim');
  assert.equal(applyArenaWounds(campaign, lostCard), campaign, 'no wound for a lost ridicule victim');
  assert.deepEqual(
    planArenaWounds(campaign, [{ ...victimReport, survived: true }], true),
    [],
    'a surviving ridicule victim is never wounded by the arena engine'
  );
  // A defensive guard also catches a report keyed by the fighter key with no
  // matching unit id prefix.
  assert.equal(
    recordArenaCareers(campaign, {
      victory: false,
      arenaFighters: [{ fighterKey: victimKey, unitId: 'x', name: 'Victim', survived: false }],
    } as never),
    campaign
  );
  assert.equal(
    recordArenaFallen(campaign, {
      victory: false,
      arenaFighters: [{ fighterKey: victimKey, unitId: 'x', name: 'Victim', survived: false }],
    } as never),
    campaign
  );

  // With a real active-beast fall on the same lost card, only the beast is carved.
  const beastReport = {
    fighterKey: PET_KEY,
    unitId: `pet_${PET}`,
    name: 'Brutus',
    survived: false,
  };
  const mixed = { victory: false, arenaFighters: [victimReport, beastReport] } as never;
  const withCareer = recordArenaCareers(campaign, mixed);
  assert.deepEqual(Object.keys(withCareer.arenaCareers ?? {}), [PET_KEY]);
  const withWall = recordArenaFallen(withCareer, mixed);
  assert.deepEqual((withWall.arenaFallen ?? []).map((entry) => entry.fighterKey), [PET_KEY]);
  assert.equal(withWall.arenaWounds, undefined, 'no wound rows were added for either fighter on a loss');
}],
  ['buildCombatOutcome leaves ally_bout_* ridicule units out of the arena fighter report', () => {
  const campaign = baseCampaign(3);
  const combat = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  const template = combat.units.find((unit) => unit.faction === 'player');
  assert.ok(template, 'fixture: the arena encounter fields a player unit');
  const units = combat.units.map((unit) =>
    unit.faction === 'player' ? { ...unit, hp: 0 } : unit
  );
  units.push({
    ...template,
    id: 'ally_bout_inmate_1',
    name: 'Asylum Inmate',
    hp: 0,
  });
  const outcome = buildCombatOutcome({ ...combat, phase: 'defeat', units }, campaign);
  assert.ok((outcome.arenaFighters?.length ?? 0) > 0, 'the real beast is still reported');
  assert.equal(
    outcome.arenaFighters?.some((report) => report.fighterKey.startsWith('ally:bout_')),
    false,
    'ridicule victims are not house fighters on the outcome'
  );
  assert.ok(
    outcome.arenaFighters?.some((report) => report.fighterKey === PET_KEY && report.survived === false),
    'the real fallen beast is reported'
  );
  const settled = applyCombatOutcome(campaign, outcome);
  assert.equal(JSON.stringify(settled.arenaCareers ?? {}).includes('ally:bout_'), false);
  assert.equal(JSON.stringify(settled.arenaFallen ?? []).includes('ally:bout_'), false);
  assert.equal(JSON.stringify(settled.arenaWounds ?? []).includes('ally:bout_'), false);
  assert.ok(settled.arenaFallen?.some((entry) => entry.fighterKey === PET_KEY), 'the beast is carved');
}],
];












test('arenaFallen.test.ts — 12 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaFallen.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

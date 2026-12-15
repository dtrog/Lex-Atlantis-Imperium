import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ARENA_FALLEN_FERVOR_CAP,
  ARENA_FALLEN_LIMIT,
  arenaFallenFervor,
  arenaWallOfNames,
  normalizeArenaFallen,
  recordArenaFallen,
} from './arenaFallen';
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

test('normalizeArenaFallen keeps valid names, repairs stats, collapses duplicates and caps the wall', () => {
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
});

test('recordArenaFallen remembers only the fallen and snapshots their latest career and byname', () => {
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
});

test('the wall caps at 24 names, newest first, dropping the oldest', () => {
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
});

test('arenaFallenFervor is +1 per carved name, capped at 5', () => {
  assert.equal(ARENA_FALLEN_FERVOR_CAP, 5);
  const names = (n: number): ArenaFallRecord[] =>
    Array.from({ length: n }, (_, i) => fall({ fighterKey: `slave:s${i}`, name: `S${i}` }));
  for (const [count, expected] of [[0, 0], [1, 1], [3, 3], [5, 5], [7, 5], [24, 5]] as const) {
    const campaign: CampaignState = { ...baseCampaign(), arenaFallen: names(count) };
    assert.equal(arenaFallenFervor(campaign), expected, `${count} names → +${expected} fervor`);
  }
});

test('the Wall of Names opens the crowd with legacy fervor on top of gear and bynames', () => {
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
});

test('a fallen house fighter is carved on the wall by applyCombatOutcome; legacy outcomes leave it empty', () => {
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
});

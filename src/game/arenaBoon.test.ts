// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ARENA_BOON_ZERO,
  ARENA_EPITHETS,
  ARENA_EPITHET_BOONS,
  ARENA_EPITHET_IDS,
  arenaBoonSummaryForCombat,
  arenaBoonsForCombat,
  arenaEpithetBoonForKey,
  arenaEpithetBoonForFighter,
  arenaEpithetBoonForUnit,
  arenaEpithetBoonLabel,
  getArenaEpithetBoon,
} from './arenaHonour';
import { createInitialCampaign } from './strategyEngine';
import { createCombatEncounter } from './combatEngine';
import { getFighterCombatStats } from './fighterProgression';
import { gradeBout } from './spectacleGrade';
import { createCrowd } from './crowdMoodEngine';
import type { ArenaCareer, CampaignState } from './types';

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
    arenaCareers: { [entry.fighterKey]: entry },
    ...patch,
  };
}

const CHAMPION = career({ bouts: 6, wins: 5, currentStreak: 3, bestStreak: 3 });

function arenaCombat(campaign: CampaignState) {
  return createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['every byname has a distinct frozen boon and the zero boon is neutral', () => {
  assert.deepEqual(
    Object.keys(ARENA_EPITHET_BOONS).sort(),
    [...ARENA_EPITHET_IDS].sort(),
    'one boon per epithet'
  );
  const expected: Record<string, { attack: number; maxHp: number; spectacle: number; fervor: number; bloodlust: number }> = {
    crowd_own: { attack: 0, maxHp: 0, spectacle: 3, fervor: 6, bloodlust: 0 },
    unbroken: { attack: 2, maxHp: 0, spectacle: 0, fervor: 0, bloodlust: 0 },
    veteran: { attack: 0, maxHp: 4, spectacle: 0, fervor: 2, bloodlust: 0 },
    shamed: { attack: 0, maxHp: 0, spectacle: 4, fervor: 0, bloodlust: 3 },
    jester: { attack: 0, maxHp: 0, spectacle: 2, fervor: 4, bloodlust: 0 },
    scarred: { attack: 1, maxHp: 0, spectacle: 2, fervor: 2, bloodlust: 0 },
    blooded: { attack: 1, maxHp: 0, spectacle: 1, fervor: 0, bloodlust: 0 },
  };
  for (const [id, exp] of Object.entries(expected)) {
    assert.deepEqual(getArenaEpithetBoon(id), exp, `${id} boon`);
    assert.equal(Object.isFrozen(ARENA_EPITHET_BOONS[id as keyof typeof ARENA_EPITHET_BOONS]), true);
  }
  assert.equal(ARENA_EPITHETS.length, 7);
  assert.deepEqual(getArenaEpithetBoon('not_a_byname'), ARENA_BOON_ZERO);
  assert.deepEqual(ARENA_BOON_ZERO, { attack: 0, maxHp: 0, spectacle: 0, fervor: 0, bloodlust: 0 });
}],
  ['boons render a readable label and the zero boon says so', () => {
  assert.equal(arenaEpithetBoonLabel(getArenaEpithetBoon('crowd_own')), '+3 spectacle, +6 fervor');
  assert.equal(arenaEpithetBoonLabel(getArenaEpithetBoon('unbroken')), '+2 attack');
  assert.equal(arenaEpithetBoonLabel(getArenaEpithetBoon('shamed')), '+4 spectacle, +3 bloodlust');
  assert.equal(arenaEpithetBoonLabel(getArenaEpithetBoon('veteran')), '+4 max HP, +2 fervor');
  assert.equal(arenaEpithetBoonLabel(getArenaEpithetBoon('jester')), '+2 spectacle, +4 fervor');
  assert.equal(arenaEpithetBoonLabel(getArenaEpithetBoon('scarred')), '+1 attack, +2 spectacle, +2 fervor');
  assert.equal(arenaEpithetBoonLabel(getArenaEpithetBoon('blooded')), '+1 attack, +1 spectacle');
  assert.equal(arenaEpithetBoonLabel(ARENA_BOON_ZERO), 'no arena boon');
}],
  ['the boon follows the current byname (priority) and only the current byname', () => {
  const champion = withCareer(CHAMPION);
  assert.deepEqual(arenaEpithetBoonForKey(champion, PET_KEY), getArenaEpithetBoon('crowd_own'));

  // The Laughing-Stock (priority 50) outranks the Blooded (priority 70).
  const jester = withCareer(career({ bouts: 1, wins: 1, currentStreak: 1, bestStreak: 1 }), {
    arenaWeaponLoadouts: { [PET_KEY]: 'rubber_chicken' },
  });
  assert.deepEqual(arenaEpithetBoonForFighter(jester, 'beast', PET), getArenaEpithetBoon('jester'));

  // The Crowd's Own (priority 10) outranks the Scarred (priority 60).
  const championWounded = withCareer(CHAMPION, {
    arenaWounds: [
      { woundId: 'rib_wrap' as const, fighterKey: PET_KEY, fighterName: 'Brutus', gainedCycle: 5, healOnCycle: 10 },
    ],
  });
  assert.deepEqual(arenaEpithetBoonForFighter(championWounded, 'beast', PET), getArenaEpithetBoon('crowd_own'));

  // A bare wound is the Scarred boon; hybrid shares the beast key.
  const scarred = withCareer(career(), {
    arenaWounds: [
      { woundId: 'split_brow' as const, fighterKey: PET_KEY, fighterName: 'Brutus', gainedCycle: 5, healOnCycle: 8 },
    ],
  });
  assert.deepEqual(arenaEpithetBoonForFighter(scarred, 'beast', PET), getArenaEpithetBoon('scarred'));
  assert.deepEqual(arenaEpithetBoonForFighter(scarred, 'hybrid', PET), getArenaEpithetBoon('scarred'));
  assert.deepEqual(arenaEpithetBoonForFighter(scarred, 'beast', 'missing'), ARENA_BOON_ZERO);
  assert.deepEqual(arenaEpithetBoonForUnit(scarred, `pet_${PET}`), getArenaEpithetBoon('scarred'));
  assert.deepEqual(arenaEpithetBoonForUnit(scarred, 'hero'), ARENA_BOON_ZERO);
  assert.deepEqual(arenaEpithetBoonForKey(baseCampaign(), PET_KEY), ARENA_BOON_ZERO);
}],
  ['arenaBoonsForCombat picks up fielded house units and the legacy card fallback', () => {
  const champion = withCareer(CHAMPION);
  const combat = arenaCombat(champion);
  const entries = arenaBoonsForCombat(champion, combat);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].unitId, `pet_${PET}`);
  assert.equal(entries[0].title.id, 'crowd_own');
  assert.deepEqual(entries[0].boon, getArenaEpithetBoon('crowd_own'));
  const summary = arenaBoonSummaryForCombat(champion, combat);
  assert.deepEqual(summary, { attack: 0, maxHp: 0, spectacle: 3, fervor: 6, bloodlust: 0 });
  assert.deepEqual(arenaBoonsForCombat(baseCampaign(), arenaCombat(baseCampaign())), []);

  // No matching unit: the legacy spectator-card fighter is read by its card key.
  const legacyKey = 'asylum:inmate_grade';
  const legacyCampaign: CampaignState = {
    ...baseCampaign(5),
    arenaCareers: {
      [legacyKey]: {
        fighterKey: legacyKey,
        name: 'Inmate',
        bouts: 1,
        wins: 1,
        currentStreak: 1,
        bestStreak: 1,
        lastBoutCycle: 5,
      },
    },
  };
  const cardEntries = arenaBoonsForCombat(
    legacyCampaign,
    { units: [] } as never,
    { fighter: { kind: 'asylum', id: 'inmate_grade' } } as never
  );
  assert.equal(cardEntries.length, 1);
  assert.equal(cardEntries[0].unitId, 'card:asylum:inmate_grade');
  assert.equal(cardEntries[0].title.id, 'blooded');
}],
  ['career boons change getFighterCombatStats: attack and max HP', () => {
  const plain = baseCampaign(5);
  const base = getFighterCombatStats(plain, 'beast', PET)!;

  const blooded = withCareer(career({ bouts: 1, wins: 1, currentStreak: 1, bestStreak: 1 }));
  const bloodedStats = getFighterCombatStats(blooded, 'beast', PET)!;
  assert.equal(bloodedStats.attack, base.attack + 1, 'the Blooded: +1 attack');
  assert.equal(bloodedStats.maxHp, base.maxHp);

  const unbroken = withCareer(career({ bouts: 3, wins: 3, currentStreak: 3, bestStreak: 3 }));
  const unbrokenStats = getFighterCombatStats(unbroken, 'beast', PET)!;
  assert.equal(unbrokenStats.attack, base.attack + 2, 'the Unbroken: +2 attack');
  assert.equal(unbrokenStats.maxHp, base.maxHp);

  const veteran = withCareer(career({ bouts: 8, wins: 0, currentStreak: 0, bestStreak: 0 }));
  const veteranStats = getFighterCombatStats(veteran, 'beast', PET)!;
  assert.equal(veteranStats.attack, base.attack);
  assert.equal(veteranStats.maxHp, base.maxHp + 4, 'the Veteran: +4 max HP');

  // A Scarred fighter gets +1 attack, but the wound itself gives −1 attack / −6 max HP.
  const scarred = withCareer(career(), {
    arenaWounds: [
      { woundId: 'rib_wrap' as const, fighterKey: PET_KEY, fighterName: 'Brutus', gainedCycle: 5, healOnCycle: 10 },
    ],
  });
  const scarredStats = getFighterCombatStats(scarred, 'beast', PET)!;
  assert.equal(scarredStats.attack, base.attack, '+1 boon cancels the rib wound −1');
  assert.equal(scarredStats.maxHp, base.maxHp - 6, 'the rib wound −6 stays');
}],
  ['byname boons add to the spectacle grade and warm the opening crowd', () => {
  const plain = baseCampaign(5);
  const champion = withCareer(CHAMPION);
  const combat = arenaCombat(plain);
  const victoryBout = { ...combat, phase: 'victory' as const, turn: 8, enemiesDefeated: 2 };
  const plainGrade = gradeBout({ combat: victoryBout, campaign: plain, events: [], interventions: [] });
  const championGrade = gradeBout({ combat: victoryBout, campaign: champion, events: [], interventions: [] });
  assert.ok(
    championGrade.spectacle > plainGrade.spectacle,
    `the Crowd's Own should raise the grade (${plainGrade.spectacle} → ${championGrade.spectacle})`
  );
  assert.ok(
    championGrade.spectacle - plainGrade.spectacle >= 3,
    'the +3 spectacle boon lands even before the extra crowd fervor is counted'
  );

  const plainCrowd = createCrowd(plain);
  const championCrowd = createCrowd(champion, undefined, arenaCombat(champion));
  assert.equal(championCrowd.fervor, plainCrowd.fervor + 6, "the Crowd's Own opens +6 fervor");
  assert.equal(championCrowd.bloodlust, plainCrowd.bloodlust);

  const shamed = withCareer(career(), {
    arenaArmory: ['diaper_of_shame'],
    arenaWeaponLoadouts: { [PET_KEY]: 'diaper_of_shame' },
  });
  const plainShamedCrowd = createCrowd(shamed);
  const shamedCrowd = createCrowd(shamed, undefined, arenaCombat(shamed));
  assert.equal(shamedCrowd.bloodlust, plainShamedCrowd.bloodlust + 4 + 3, 'gear +4 bloodlust plus the Shamed boon +3');
  assert.equal(shamedCrowd.fervor, plainShamedCrowd.fervor + 10, 'comical gear 4+6 infamy capped at 10; the Shamed boon adds no fervor');
}],
];






test('arenaBoon.test.ts — 6 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaBoon.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

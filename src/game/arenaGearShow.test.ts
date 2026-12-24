// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ARENA_GEAR_WEAPON_KIND,
  arenaGearSummaryForCombat,
  arenaWeaponForUnit,
} from './arenaGear';
import { createCombatEncounter, buildCombatOutcome } from './combatEngine';
import { gradeBout } from './spectacleGrade';
import { createCrowd } from './crowdMoodEngine';
import { buildArenaShowFighterState } from './arenaShow';
import { applyCombatOutcome, createInitialCampaign } from './strategyEngine';
import { normalizeArenaRecord } from './arenaCircuitEngine';
import type { ArenaWeaponId, CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const PET = 'beast_molossian_hound';

function campaignWith(
  loadouts: Record<string, ArenaWeaponId>,
  patch: Partial<CampaignState> = {}
): CampaignState {
  const base = createInitialCampaign(PROFILE);
  const baseRecord = normalizeArenaRecord(base.arenaRecord);
  return {
    ...base,
    dinarii: 1000,
    arenaRecord: normalizeArenaRecord({
      ...baseRecord,
      crowdFervor: 30,
      crowdBoredom: 10,
      humiliations: 2,
    }),
    arenaArmory: Object.values(loadouts),
    arenaWeaponLoadouts: loadouts,
    ...patch,
  };
}

function arenaCombat(campaign: CampaignState) {
  return createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['arenaWeaponForUnit maps pet, slave and ally unit ids to their fitted loadout', () => {
  const base = campaignWith({});
  const heirs = [...(base.dynasty.heirs ?? []), { id: 'heir_gear', name: 'Gear Heir' } as (typeof base.dynasty.heirs)[number]];
  const campaign: CampaignState = {
    ...base,
    arenaWeaponLoadouts: {
      [`beast:${PET}`]: 'rubber_chicken',
      'slave:slave_gear': 'man_dress',
      'spouse:spouse_gear': 'diaper_of_shame',
      'child:heir_gear': 'thorn_crown',
    },
    dynasty: {
      ...base.dynasty,
      spouseAgentId: 'spouse_gear',
      spouseName: 'Livia',
      heirs,
    },
  };
  assert.equal(arenaWeaponForUnit(campaign, `pet_${PET}`)?.id, 'rubber_chicken');
  assert.equal(arenaWeaponForUnit(campaign, 'slave_slave_gear')?.id, 'man_dress');
  assert.equal(arenaWeaponForUnit(campaign, 'ally_spouse_gear')?.id, 'diaper_of_shame');
  assert.equal(arenaWeaponForUnit(campaign, 'ally_heir_gear')?.id, 'thorn_crown');
  assert.equal(arenaWeaponForUnit(campaign, 'hero'), undefined);
  assert.equal(arenaWeaponForUnit(campaign, 'companion'), undefined);
  assert.equal(arenaWeaponForUnit(campaign, 'enemy_gladiator'), undefined);
}],
  ['arenaGearSummaryForCombat sums only the house units actually fielded', () => {
  const campaign = campaignWith({ [`beast:${PET}`]: 'rubber_chicken' });
  const combat = arenaCombat(campaign);
  const summary = arenaGearSummaryForCombat(campaign, combat);
  assert.equal(summary.unitCount, 1);
  assert.equal(summary.spectacleBonus, 18);
  assert.equal(summary.comical, 1);
  assert.equal(summary.humiliation, 0);
  assert.equal(summary.weapons[0].unitId, `pet_${PET}`);
  assert.equal(summary.weapons[0].name, 'Ceremonial Rubber Chicken');

  const plain = arenaGearSummaryForCombat(campaignWith({}), arenaCombat(campaignWith({})));
  assert.equal(plain.unitCount, 0);
  assert.deepEqual(plain.weapons, []);
}],
  ['comical and humiliation gear seed the crowd before the first blow', () => {
  const chickenCampaign = campaignWith({ [`beast:${PET}`]: 'rubber_chicken' });
  const chickenCombat = arenaCombat(chickenCampaign);
  const plain = createCrowd(chickenCampaign);
  const chicken = createCrowd(chickenCampaign, undefined, chickenCombat);
  // Gear +4 fervor plus the Laughing-Stock boon +4 fervor (Wave 35).
  assert.equal(chicken.fervor, plain.fervor + 8, 'comical gear and the Laughing-Stock warm the mob');
  assert.equal(chicken.boredom, Math.max(0, plain.boredom - 2), 'and dents boredom');
  assert.equal(chicken.bloodlust, plain.bloodlust);

  const diaperCampaign = campaignWith({ [`beast:${PET}`]: 'diaper_of_shame' });
  const diaper = createCrowd(diaperCampaign, undefined, arenaCombat(diaperCampaign));
  const diaperPlain = createCrowd(diaperCampaign);
  assert.equal(diaper.fervor, diaperPlain.fervor + 10, 'comical 4 + infamy 6 min(10)');
  // Gear +4 bloodlust plus the Shamed boon +3 bloodlust (Wave 35).
  assert.equal(diaper.bloodlust, diaperPlain.bloodlust + 7, 'humiliation rigs and the Shamed add bloodlust');
}],
  ['gradeBout counts the gear of every fielded unit, including plain house cards', () => {
  const plainCampaign = campaignWith({});
  const gearedCampaign = campaignWith({ [`beast:${PET}`]: 'rubber_chicken' });
  const combat = arenaCombat(gearedCampaign);
  const victoryBout = { ...combat, phase: 'victory' as const, turn: 8, enemiesDefeated: 2 };
  const plain = gradeBout({ combat: victoryBout, campaign: plainCampaign, events: [], interventions: [] });
  const geared = gradeBout({ combat: victoryBout, campaign: gearedCampaign, events: [], interventions: [] });
  assert.ok(geared.spectacle > plain.spectacle, 'the rubber chicken shows on the card grade');
  assert.ok(geared.spectacle - plain.spectacle >= 8, 'half the spectacle bonus + comical bump land in the weighted score');
}],
  ['buildCombatOutcome carries the gear summary and settlement books a humiliation', () => {
  const geared = campaignWith({ [`beast:${PET}`]: 'diaper_of_shame' });
  const combat = { ...arenaCombat(geared), phase: 'victory' as const };
  const outcome = buildCombatOutcome(combat, geared);
  assert.deepEqual(outcome.gear, {
    spectacle: 26,
    infamy: 8,
    comical: true,
    humiliation: true,
  });
  const before = normalizeArenaRecord(geared.arenaRecord).humiliations;
  const settled = applyCombatOutcome(geared, outcome);
  assert.equal(settled.arenaRecord?.humiliations, before + 1, 'a card fought in humiliation rigs is booked');
  assert.equal(
    (settled.deeds ?? []).filter((d) => d.kind === 'arena_humiliation').length,
    (geared.deeds ?? []).filter((d) => d.kind === 'arena_humiliation').length + 1,
    'a humiliated card records the Showman of Shame deed'
  );

  const plain = campaignWith({});
  const plainCombat = { ...arenaCombat(plain), phase: 'victory' as const };
  const plainOutcome = buildCombatOutcome(plainCombat, plain);
  assert.equal(plainOutcome.gear, undefined, 'no fitted gear means no gear summary');
  const plainSettled = applyCombatOutcome(plain, plainOutcome);
  assert.equal(plainSettled.arenaRecord?.humiliations, before, 'and no humiliation is booked');
  assert.equal(
    (plainSettled.deeds ?? []).filter((d) => d.kind === 'arena_humiliation').length,
    0,
    'and no Showman of Shame deed is recorded'
  );
}],
  ['the arena show labels the fighter with the fitted gear name', () => {
  const geared = campaignWith({ [`beast:${PET}`]: 'rubber_chicken' });
  const combat = arenaCombat(geared);
  const beast = combat.units.find((unit) => unit.id === `pet_${PET}`)!;
  assert.equal(buildArenaShowFighterState(beast, geared).weaponLabel, 'Ceremonial Rubber Chicken');
  assert.notEqual(buildArenaShowFighterState(beast).weaponLabel, 'Ceremonial Rubber Chicken');
}],
  ['arena gear maps to the rig weapon kinds that draw it', () => {
  assert.equal(ARENA_GEAR_WEAPON_KIND.gladius, 'sword');
  assert.equal(ARENA_GEAR_WEAPON_KIND.trident_net, 'trident');
  assert.equal(ARENA_GEAR_WEAPON_KIND.falx, 'axe');
  assert.equal(ARENA_GEAR_WEAPON_KIND.beast_goad, 'staff');
  assert.equal(ARENA_GEAR_WEAPON_KIND.rubber_chicken, 'none');
  assert.equal(ARENA_GEAR_WEAPON_KIND.pacifier_scepter, 'none');
  assert.equal(ARENA_GEAR_WEAPON_KIND.caestus, 'none');
  assert.equal(ARENA_GEAR_WEAPON_KIND.man_dress, null);
  assert.equal(ARENA_GEAR_WEAPON_KIND.laurel_dominator, null);
}],
];







test('arenaGearShow.test.ts — 7 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaGearShow.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

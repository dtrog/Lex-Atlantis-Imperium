// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { skeletalModelForCombatUnit } from '../components/CombatArena3D';
import { skeletalModelForRaceEntrant } from '../components/RaceTrack3D';
import { createInitialCampaign } from './strategyEngine';
import type { CampaignState, CombatUnit, RaceEntrant } from './types';

const PROFILE = { name: 'Heir Model Tester', gender: 'female' as const, roleId: 'tactician' as const, companionId: 'sentinel' as const, sigilId: 'trident' as const, traitIds: ['silver_tongued' as const] };
const campaign: CampaignState = createInitialCampaign(PROFILE);
const BASE_UNIT: CombatUnit = {
  id: 'heir_probe', name: 'Heir Probe', faction: 'player', roleTag: 'Heir Apparent', visualArchetype: 'heir',
  gender: 'female', x: 0, y: 0, hp: 1, maxHp: 1, shield: 0, ap: 1, maxAp: 1, attack: 1, armor: 0,
  moveRange: 1, hasMoved: false, prime: null, stunned: false, abilityIds: [], facing: 'right',
};
const raceUnit = (over: Partial<RaceEntrant>): RaceEntrant => ({
  key: 'k', id: 'i', name: 'Runner', kind: 'child', speed: 50, stamina: 50, comedy: 10,
  humiliation: 10, fatness: 10, hunger: 10, spectacleTags: [], model: 'humanoid', entrantNote: '', ...over,
});

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['female and male heirs, Mädchen and Unterkinder select the new sex-matched heir skins', () => {
  assert.equal(skeletalModelForCombatUnit({ ...BASE_UNIT, gender: 'female' }, campaign, false, false), 'heir_female');
  assert.equal(skeletalModelForCombatUnit({ ...BASE_UNIT, gender: 'male' }, campaign, false, false), 'heir_male');
  assert.equal(skeletalModelForCombatUnit({ ...BASE_UNIT, roleTag: 'Atlantis Mädchen Elite Cadet', gender: 'male' }, campaign, false, false), 'heir_female', 'the Mädchen title outranks a legacy wrong gender field');
  assert.equal(skeletalModelForCombatUnit({ ...BASE_UNIT, roleTag: 'Unterkind Branded Child', gender: 'female' }, campaign, false, false), 'heir_female', 'a female branded Unterkind keeps her own skin');
  assert.equal(skeletalModelForCombatUnit({ ...BASE_UNIT, roleTag: 'Unterkind Branded Child', gender: 'male' }, campaign, false, false), 'heir_male', 'the male First Blood Unterkind gets the male heir art');
  assert.equal(skeletalModelForCombatUnit({ ...BASE_UNIT, roleTag: 'Citadel Citizen', visualArchetype: 'citizen', gender: 'female' }, campaign, false, false), 'vanguard', 'ordinary female fighters still use the established vanguard');
  assert.equal(skeletalModelForCombatUnit({ ...BASE_UNIT, roleTag: 'Consort', visualArchetype: 'spouse', gender: 'male' }, campaign, false, false), 'citizen', 'a male consort remains a citizen');
}],
  ['child racers take their skin from the dynasty gender map passed by the app', () => {
  assert.equal(skeletalModelForRaceEntrant(raceUnit({ kind: 'child', id: 'heir_probe' }), { heir_probe: 'female' }), 'heir_female');
  assert.equal(skeletalModelForRaceEntrant(raceUnit({ kind: 'child', id: 'heir_probe' }), { heir_probe: 'male' }), 'heir_male');
  assert.equal(skeletalModelForRaceEntrant(raceUnit({ kind: 'child', id: 'unmapped' }), {}), 'heir_male');
  assert.equal(skeletalModelForRaceEntrant(raceUnit({ kind: 'slave', model: 'humanoid' }), {}), 'executioner', 'adult entrants do not accidentally get heir art');
}],
  ['world, battle, race and retinue wiring all point at the new heir skins', () => {
  const view = readFileSync(join(process.cwd(), 'src/components/ImperiumWorld3DView.tsx'), 'utf8');
  assert.ok(view.includes("const heirGender = heir.gender === 'female' || heir.madchen?.enrolled ? 'female' : 'male'"));
  assert.ok(view.includes("rig.root.userData.highResModel = heirGender === 'female' ? 'heir_female' : 'heir_male'"));
  assert.ok(view.includes("rig.root.userData.highResModel = idx === 0 ? 'heir_male' : 'heir_female'"));
  assert.ok(view.includes("madchenVanguardFallback.root.userData.highResModel = 'heir_female'"));
  assert.ok(view.includes("madchenTrainerFallback.root.userData.highResModel = 'heir_female'"));
  assert.ok(view.includes("rig.root === madchenVanguardFallback.root) container.setAttribute('data-madchen-vanguard-loaded', '1')"));
  assert.ok(!view.includes('madchenVanguardLoader'), 'the old static Mädchen GLB loader must not hide the new skinned heir_female');
  const app = readFileSync(join(process.cwd(), 'src/App.tsx'), 'utf8');
  assert.ok(app.includes('heirGenders={Object.fromEntries(campaign.dynasty.heirs.map((heir) => [heir.id, heir.gender]))}'));
  const battle = readFileSync(join(process.cwd(), 'src/components/CombatArena3D.tsx'), 'utf8');
  assert.ok(battle.includes('if (/mädchen|maedchen/i.test(unit.roleTag)) return \'heir_female\';'));
  assert.ok(!battle.includes("if (/unterkind/i.test(unit.roleTag)) return 'heir_male';"), 'no blanket Unterkind-male route may override recorded sex');
  assert.ok(battle.includes("case 'heir':\n      return gender === 'female' ? 'heir_female' : 'heir_male';"));
}],
];



test('heirModels.test.ts — 3 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'heirModels.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

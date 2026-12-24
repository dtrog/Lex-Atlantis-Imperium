// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COMBAT_ABILITIES, SKILL_TREE } from './data';
import { createInitialCampaign, unlockSkillNode } from './strategyEngine';
import { canBuySkill, canUseOffice, hasTech, skillPrereqMet } from './access';
import type { CampaignState, SkillBranch } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const fresh = (): CampaignState => createInitialCampaign(PROFILE);

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the skill tree is expanded into six branches of five tiers', () => {
  const branches: SkillBranch[] = ['martial', 'shadow', 'imperial', 'statecraft', 'beastcraft', 'dominion'];
  assert.equal(SKILL_TREE.length, 30, 'thirty mastery nodes');

  for (const branch of branches) {
    const nodes = SKILL_TREE.filter((n) => n.branch === branch);
    assert.equal(nodes.length, 5, `${branch} has five tiers`);
    const tiers = nodes.map((n) => n.tier).sort((a, b) => a - b);
    assert.deepEqual(tiers, [1, 2, 3, 4, 5], `${branch} covers tiers 1-5`);
  }
}],
  ['every node chains correctly to its prerequisite within its branch', () => {
  for (const node of SKILL_TREE) {
    if (node.tier === 1) {
      assert.equal(node.requires, undefined, `${node.id} is a tier-1 root`);
      continue;
    }
    const req = SKILL_TREE.find((n) => n.id === node.requires);
    assert.ok(req, `${node.id} requires an existing node`);
    assert.equal(req!.branch, node.branch, `${node.id} chains within ${node.branch}`);
    assert.equal(req!.tier, node.tier - 1, `${node.id} requires the previous tier`);
  }
}],
  ['ability unlocks reference real combat abilities', () => {
  const unlocked = SKILL_TREE.filter((n) => n.unlocksAbilityId).map((n) => n.unlocksAbilityId!);
  assert.ok(unlocked.length >= 3, 'several tiers unlock abilities');
  for (const id of unlocked) {
    assert.ok(COMBAT_ABILITIES[id], `ability ${id} exists`);
  }
}],
  ['canBuySkill / skillPrereqMet gate correctly, and a new branch can be unlocked', () => {
  const state: CampaignState = { ...fresh(), skillPoints: 5 };
  const root = SKILL_TREE.find((n) => n.id === 'statecraft_1')!;
  const tier2 = SKILL_TREE.find((n) => n.id === 'statecraft_2')!;

  assert.equal(skillPrereqMet(state, root), true);
  assert.equal(canBuySkill(state, root), true);
  assert.equal(skillPrereqMet(state, tier2), false, 'tier 2 is locked until tier 1');
  assert.equal(canBuySkill(state, tier2), false);

  const after = unlockSkillNode(state, 'statecraft_1');
  assert.ok(after.unlockedSkillIds.includes('statecraft_1'));
  assert.equal(after.skillPoints, 4);
  assert.equal(canBuySkill(after, tier2), true, 'tier 2 unlocks after tier 1');
}],
  ['access helpers answer role/tech questions', () => {
  const state = fresh();
  assert.equal(canUseOffice(state, 'eugenicist'), false, 'no office by default');
  assert.equal(canUseOffice({ ...state, currentOfficeId: 'eugenicist' }, 'eugenicist'), true);
  assert.equal(canUseOffice({ ...state, currentOfficeId: 'imperator' }, 'eugenicist'), true, 'Imperator may use any office');
  assert.equal(hasTech(state, 'genetic_splicing'), false);
  assert.equal(hasTech({ ...state, researchedTechs: ['genetic_splicing'] }, 'genetic_splicing'), true);
}],
];





test('skillTree.test.ts — 5 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'skillTree.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  NPC_ARCHETYPES,
  archetypeForAgent,
  computeDispositionReaction,
  getArchetype,
  throneMoralRegister,
} from './npcDisposition';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'magnate' as const,
  companionId: 'justiciar' as const,
  sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['archetypes: nine named dispositions across three flavours', () => {
  assert.equal(NPC_ARCHETYPES.length, 9);
  assert.equal(new Set(NPC_ARCHETYPES.map((a) => a.id)).size, 9, 'ids are unique');
  for (const flavour of ['wicked', 'ordinary', 'peaceful'] as const) {
    assert.equal(NPC_ARCHETYPES.filter((a) => a.flavour === flavour).length, 3, `${flavour} has three`);
  }
}],
  ['agent -> archetype mapping is deterministic', () => {
  const base = createInitialCampaign(PROFILE);
  const agent = base.autonomousAgents[0];
  assert.equal(archetypeForAgent(agent).id, archetypeForAgent(agent).id, 'same agent, same archetype');
  assert.ok(getArchetype(archetypeForAgent(agent).id), 'mapped archetype is resolvable');
}],
  ['a wicked throne is denounced/withdrawn from; a benevolent one is helped', () => {
  const base = createInitialCampaign(PROFILE);
  const wicked: CampaignState = { ...base, ethicalScore: -60, imperatorWickedness: 60 };
  const benevolent: CampaignState = { ...base, ethicalScore: 60, imperatorWickedness: -60 };

  assert.equal(throneMoralRegister(wicked), 'wicked');
  assert.equal(throneMoralRegister(benevolent), 'benevolent');

  const parent = getArchetype('grieving_parent')!;
  const mediator = getArchetype('mediator')!;
  const sycophant = getArchetype('sycophant')!;

  assert.equal(computeDispositionReaction(parent, wicked).reaction, 'denounce');
  assert.equal(computeDispositionReaction(mediator, wicked).reaction, 'withdraw');
  assert.equal(computeDispositionReaction(sycophant, wicked).reaction, 'flatter');

  assert.equal(computeDispositionReaction(mediator, benevolent).reaction, 'help');
  assert.equal(computeDispositionReaction(sycophant, benevolent).reaction, 'withdraw');
}],
  ['a neutral throne yields quiet compliance', () => {
  const base = createInitialCampaign(PROFILE);
  const neutral: CampaignState = { ...base, ethicalScore: 0, imperatorWickedness: 0 };
  assert.equal(throneMoralRegister(neutral), 'neutral');
  assert.equal(computeDispositionReaction(getArchetype('clerk')!, neutral).reaction, 'comply');
}],
];




test('npcDisposition.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'npcDisposition.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

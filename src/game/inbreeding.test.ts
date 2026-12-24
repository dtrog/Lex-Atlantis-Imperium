// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { areRelated, applyInbreeding, crossBreedBeasts } from './beastLabEngine';
import { breedBeasts } from './beastArenaEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

/** A campaign with two distinct tamed beasts. */
function twoTamed(): CampaignState {
  const base = createInitialCampaign(PROFILE);
  const first = base.pets.find((p) => p.tamed)!;
  const second = base.pets.find((p) => !p.tamed)!;
  return {
    ...base,
    dinarii: 2000,
    pets: base.pets.map((p) => (p.id === second.id ? { ...p, tamed: true } : p)),
    // mark first for convenience
  } as CampaignState;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['areRelated is false for unrelated beasts and true after breeding', () => {
  const base = twoTamed();
  const [a, b] = base.pets.filter((p) => p.tamed).slice(0, 2);
  assert.equal(areRelated(base, a.id, b.id), false, 'two wild beasts are unrelated');

  const bred = breedBeasts(base, a.id, b.id);
  const child = bred.state.pets[bred.state.pets.length - 1];
  assert.equal(areRelated(bred.state, child.id, a.id), true, 'a child is related to its parent');
  assert.equal(areRelated(bred.state, child.id, b.id), true);
}],
  ['breeding siblings or parent-child marks the progeny inbred', () => {
  const base = twoTamed();
  const [a, b] = base.pets.filter((p) => p.tamed).slice(0, 2);

  // Two children of the same parents are siblings.
  const first = breedBeasts(base, a.id, b.id);
  const childA = first.state.pets[first.state.pets.length - 1];
  const second = breedBeasts(first.state, a.id, b.id);
  const childB = second.state.pets[second.state.pets.length - 1];

  const siblingBred = breedBeasts(second.state, childA.id, childB.id);
  const siblingProgeny = siblingBred.state.pets[siblingBred.state.pets.length - 1];
  assert.ok((siblingProgeny.mutations ?? []).includes('inbred'), 'sibling breeding is inbred');
}],
  ['applyInbreeding leaves a clean progeny untouched and mutates an inbred one', () => {
  const base = twoTamed();
  const [a, b] = base.pets.filter((p) => p.tamed).slice(0, 2);
  const clean = breedBeasts(base, a.id, b.id);
  const child = clean.state.pets[clean.state.pets.length - 1];
  assert.ok(!(child.mutations ?? []).includes('inbred'), 'unrelated breeding is clean');

  const inbred = applyInbreeding(child, true, base.cycle);
  assert.ok((inbred.mutations ?? []).includes('inbred'));
  assert.ok(inbred.stats.attack !== child.stats.attack || inbred.stats.maxHp !== child.stats.maxHp, 'inbreeding changes stats');
}],
];



test('inbreeding.test.ts — 3 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'inbreeding.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

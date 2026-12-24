// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign, startFiveYearPlan, completeFiveYearPlan } from './strategyEngine';
import { computeEnergyOutput } from './diplomacyEngine';
import { fortifyInfrastructure, stepInfrastructureThreats, FORTIFY_CYCLES } from './infrastructureThreats';
import { WUNDERWAFFEN_CATALOG } from './psychwarEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the wonder-weapons five-year plan grants a real, deployable catalog weapon', () => {
  const base = { ...createInitialCampaign(PROFILE), dinarii: 1000, currentOfficeId: 'imperator' as const };
  let state = startFiveYearPlan(base, 'wonder_weapons');
  const plan = state.fiveYearPlans.find((p) => p.focus === 'wonder_weapons')!;
  state = { ...state, fiveYearPlans: state.fiveYearPlans.map((p) => (p.id === plan.id ? { ...p, progress: 100 } : p)) };
  const done = completeFiveYearPlan(state, plan.id);
  const gained = done.wonderWeapons[done.wonderWeapons.length - 1];
  assert.ok(WUNDERWAFFEN_CATALOG.some((w) => w.id === gained), 'gained a real wonder-weapon id, not a title');
}],
  ['a sabotaged power plant yields half output', () => {
  const base: CampaignState = {
    ...createInitialCampaign(PROFILE),
    powerPlants: [{ id: 'p1', name: 'Aether Coil', tier: 1, output: 40, builtCycle: 0 }],
  };
  assert.equal(computeEnergyOutput(base), 40);
  const sabotaged: CampaignState = {
    ...base,
    powerPlants: [{ id: 'p1', name: 'Aether Coil', tier: 1, output: 40, builtCycle: 0, sabotaged: true }],
  };
  assert.equal(computeEnergyOutput(sabotaged), 20);
}],
  ['infrastructure attacks only strike when threatened, and deterministically', () => {
  const peaceful = createInitialCampaign(PROFILE);
  const peacefulStepped = stepInfrastructureThreats(peaceful);
  assert.equal(peacefulStepped.powerPlants.every((p) => !p.sabotaged), true, 'no attacks at peace');

  const threatened: CampaignState = {
    ...createInitialCampaign(PROFILE),
    powerPlants: [{ id: 'p1', name: 'Aether Coil', tier: 1, output: 40, builtCycle: 0 }],
    nations: createInitialCampaign(PROFILE).nations.map((n) => ({ ...n, stance: 'hostile' as const })),
  };
  const a = stepInfrastructureThreats({ ...threatened, cycle: 10 });
  const b = stepInfrastructureThreats({ ...threatened, cycle: 10 });
  assert.deepEqual(a.powerPlants, b.powerPlants, 'deterministic for the same cycle');
}],
  ['fortification suppresses attacks and repairs sabotage', () => {
  const base: CampaignState = {
    ...createInitialCampaign(PROFILE),
    dinarii: 1000,
    currentOfficeId: 'scientist',
    powerPlants: [{ id: 'p1', name: 'Aether Coil', tier: 1, output: 40, builtCycle: 0, sabotaged: true }],
  };
  const fortified = fortifyInfrastructure(base);
  assert.equal(fortified.ok, true);
  assert.equal(fortified.state.powerPlants[0].sabotaged, false, 'sabotage repaired');
  assert.equal(fortified.state.infrastructureFortifiedCycles, FORTIFY_CYCLES);

  // While fortified, no attack occurs.
  const stepped = stepInfrastructureThreats({ ...fortified.state, nations: fortified.state.nations.map((n) => ({ ...n, stance: 'hostile' as const })) });
  assert.equal(stepped.powerPlants[0].sabotaged, false);
}],
];




test('energyInfrastructure.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'energyInfrastructure.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

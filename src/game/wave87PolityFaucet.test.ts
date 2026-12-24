// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialCampaign, advanceGlobalCycle } from './strategyEngine';
import { stepAutonomousPolity, stepAutonomousPolityManual } from './polityEngine';
import type { CampaignState } from './types';

// Arbitrator is the seed profile whose starting purse is 460 DA (the numbers
// quoted in E87-01).
const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const seed = (): CampaignState => createInitialCampaign(PROFILE);

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['W2-ECON-02: 20 guarded manual calls at cycle 1 never mint income from the seed', () => {
  let state = seed();
  assert.equal(state.cycle, 1);
  assert.equal(state.polityTick, 1);
  assert.equal(state.dinarii, 460);
  assert.equal(state.amsTreasury, 120);
  assert.equal(state.dominance, 18);

  for (let i = 0; i < 20; i++) state = stepAutonomousPolityManual(state);

  assert.equal(state.dinarii, 460);
  assert.equal(state.amsTreasury, 120);
  assert.equal(state.dominance, 18);
  assert.equal(state.polityTick, 1, 'a settled cycle must not tick again');
}],
  ['W2-ECON-02: advanceGlobalCycle from the seed still pays its one polity tick', () => {
  const advanced = advanceGlobalCycle(seed());
  assert.equal(advanced.cycle, 2);
  assert.equal(advanced.polityTick, 2);
  // 828 DA gross idle inflow − 300 DA household upkeep (W2-ECON-98-01) = 528 DA net.
  assert.equal(advanced.dinarii, 528);
  assert.equal(advanced.amsTreasury, 141);
  assert.equal(advanced.dominance, 18);
}],
  ['W2-ECON-02: the manual helper is a no-op after advanceGlobalCycle; the next advance pays again', () => {
  const advanced = advanceGlobalCycle(seed());
  let state = advanced;
  for (let i = 0; i < 20; i++) state = stepAutonomousPolityManual(state);

  assert.equal(state.dinarii, advanced.dinarii);
  assert.equal(state.amsTreasury, advanced.amsTreasury);
  assert.equal(state.dominance, advanced.dominance);
  assert.equal(state.polityTick, advanced.polityTick);
  assert.equal(state.polityChronicle.length, advanced.polityChronicle.length);
  assert.equal(state.autonomousAgents.length, advanced.autonomousAgents.length);

  const next = advanceGlobalCycle(state);
  assert.equal(next.cycle, 3);
  assert.equal(next.polityTick, 3);
  assert.ok(next.dinarii > state.dinarii, 'the next cycle still pays its autonomous share');
  assert.ok(next.amsTreasury > state.amsTreasury, 'the next cycle still pays its AMS tax');
}],
  ['W2-ECON-02: an unsettled legacy cycle (polityTick < cycle) settles exactly once, then locks', () => {
  const legacy: CampaignState = { ...seed(), cycle: 3, polityTick: 1 };
  const settled = stepAutonomousPolityManual(legacy);

  assert.equal(settled.polityTick, 3, 'the manual settle pins the tick to the current cycle');
  assert.ok(settled.dinarii > legacy.dinarii, 'the one allowed settle pays its DA share');
  assert.ok(settled.amsTreasury >= legacy.amsTreasury, 'the one allowed settle pays its AMS tax');

  const again = stepAutonomousPolityManual(settled);
  assert.equal(again.dinarii, settled.dinarii);
  assert.equal(again.amsTreasury, settled.amsTreasury);
  assert.equal(again.dominance, settled.dominance);
  assert.equal(again.polityTick, 3);

  // The next cycle is settled for good by the normal advance tick.
  const advanced = advanceGlobalCycle(settled);
  assert.equal(advanced.cycle, 4);
  assert.equal(advanced.polityTick, 4);
  const manualAfterAdvance = stepAutonomousPolityManual(advanced);
  assert.equal(manualAfterAdvance.dinarii, advanced.dinarii);
  assert.equal(manualAfterAdvance.amsTreasury, advanced.amsTreasury);
  assert.equal(manualAfterAdvance.dominance, advanced.dominance);
}],
  ['W2-ECON-02: the raw stepAutonomousPolity stays unguarded for engine tests', () => {
  const first = stepAutonomousPolity(seed());
  assert.equal(first.polityTick, 2);
  assert.ok(first.dinarii > 460, 'the existing engine step still pays when called directly');
}],
  ['RT88-01: a legacy save that advances first cannot pay a second tick in the new cycle', () => {
  const legacy: CampaignState = { ...seed(), cycle: 30, polityTick: 1 };
  const advanced = advanceGlobalCycle(legacy);
  assert.equal(advanced.cycle, 31);
  assert.equal(advanced.polityTick, 31, 'advance pins the tick to the cycle it opens');
  const manual = stepAutonomousPolityManual(advanced);
  assert.equal(manual, advanced, 'the manual helper is a no-op after the advance settled the cycle');
  assert.equal(manual.dinarii, advanced.dinarii);
  assert.equal(manual.amsTreasury, advanced.amsTreasury);
  assert.equal(manual.dominance, advanced.dominance);
  assert.equal(manual.polityTick, advanced.polityTick);
  // The next cycle still advances and pays its own single tick.
  const next = advanceGlobalCycle(manual);
  assert.equal(next.cycle, 32);
  assert.equal(next.polityTick, 32);
}],
];






test('wave87PolityFaucet.test.ts — 6 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'wave87PolityFaucet.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

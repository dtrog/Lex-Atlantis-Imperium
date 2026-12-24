// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { addMaintenance, applyMaintenance } from './maintenance';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['addMaintenance pushes an obligation with a unique id and zero missed cycles', () => {
  const base = createInitialCampaign(PROFILE);
  assert.equal(base.maintenanceObligations, undefined, 'absent obligations default to []');

  const first = addMaintenance(base, { id: 'm1', kind: 'welfare', costPerCycle: 15, label: 'Grain dole' });
  assert.equal(first.maintenanceObligations?.length, 1);
  assert.equal(first.maintenanceObligations![0].id, 'm1');
  assert.equal(first.maintenanceObligations![0].missedCycles, 0);
  assert.equal(first.maintenanceObligations![0].kind, 'welfare');

  // Colliding ids are deduped instead of overwritten.
  const second = addMaintenance(first, { id: 'm1', kind: 'reform', costPerCycle: 20, label: 'Council upkeep' });
  assert.equal(second.maintenanceObligations?.length, 2);
  assert.notEqual(second.maintenanceObligations![1].id, second.maintenanceObligations![0].id);
}],
  ['applyMaintenance deducts the treasury for funded obligations and resets missed cycles', () => {
  const base: CampaignState = {
    ...createInitialCampaign(PROFILE),
    imperialTreasury: 500,
    oppositionPower: 30,
  };
  const withOb = addMaintenance(base, { id: 'm1', kind: 'civic', costPerCycle: 120, label: 'Aqueducts' });
  const res = applyMaintenance(withOb);

  assert.equal(res.state.imperialTreasury, 380, 'cost deducted from the fiscus');
  assert.equal(res.state.maintenanceObligations![0].missedCycles, 0, 'missed counter reset');
  assert.equal(res.state.oppositionPower, 30, 'funded obligations raise no opposition');
  assert.equal(res.notices.length, 1);
  assert.ok(res.notices[0].includes('Aqueducts'));
}],
  ['applyMaintenance decays underfunded obligations into opposition after two missed cycles', () => {
  const base: CampaignState = {
    ...createInitialCampaign(PROFILE),
    imperialTreasury: 0,
    oppositionPower: 30,
  };
  const withOb = addMaintenance(base, { id: 'm1', kind: 'welfare', costPerCycle: 100, label: 'Grain dole' });

  // First underfunded cycle: missedCycles becomes 1, no opposition yet.
  const once = applyMaintenance(withOb);
  assert.equal(once.state.maintenanceObligations![0].missedCycles, 1);
  assert.equal(once.state.oppositionPower, 30, 'first miss is silent');
  assert.equal(once.notices.length, 0);

  // Second underfunded cycle: ruin — opposition rises by 5 + missedCycles.
  const twice = applyMaintenance(once.state);
  assert.equal(twice.state.maintenanceObligations![0].missedCycles, 2);
  assert.equal(twice.state.oppositionPower, 30 + 5 + 2);
  assert.ok(twice.notices.some((n) => n.includes('fell into ruin; the people remember.')));
}],
  ['applyMaintenance clamps opposition decay at 100', () => {
  const base: CampaignState = {
    ...createInitialCampaign(PROFILE),
    imperialTreasury: 0,
    oppositionPower: 97,
  };
  let state = addMaintenance(base, { id: 'm1', kind: 'civic', costPerCycle: 50, label: 'Roads' });
  state = applyMaintenance(state).state; // miss 1 — silent
  const res = applyMaintenance(state); // miss 2 — +7 would exceed 100
  assert.equal(res.state.oppositionPower, 100, 'opposition clamps at 100');
}],
];




test('maintenance.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'maintenance.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

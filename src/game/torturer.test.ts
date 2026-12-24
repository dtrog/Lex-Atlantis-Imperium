// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { applyTortureAct, gradeTortureActFallback, type TortureActResult } from './tortureEngine';
import { requestNewIdentity } from './polityEngine';
import { computeBrands, recordDeed } from './deedsEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const RESULT: TortureActResult = {
  wickedness: 70,
  deterrence: 70,
  dinariiReward: 320,
  ethicalDelta: -18,
  spreadAbroad: 60,
  speech: 'A spectacle of dread that spreads beyond the walls.',
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['gradeTortureActFallback is deterministic and severity-aware', () => {
  const mild = gradeTortureActFallback('a quiet rebuke');
  const brutal = gradeTortureActFallback('flay, burn, and wheel the child slowly before the family');
  assert.ok(brutal.wickedness > mild.wickedness, 'brutal acts grade crueler');
  assert.equal(mild.wickedness, gradeTortureActFallback('a quiet rebuke').wickedness);
}],
  ['applyTortureAct is gated to the Torturer, Executioner or Imperator', () => {
  const base = createInitialCampaign(PROFILE);
  const civis: CampaignState = { ...base, currentOfficeId: 'civis' };
  const res = applyTortureAct(civis, base.nations[0].id, RESULT);
  assert.equal(res.ok, false);
}],
  ['applyTortureAct pays, spreads deterrence, and brands the Torturer', () => {
  const base = createInitialCampaign(PROFILE);
  const state: CampaignState = { ...base, currentOfficeId: 'torturer', dinarii: 1000 };
  const nation = state.nations[0];
  const beforeStability = nation.stability;
  const res = applyTortureAct(state, nation.id, RESULT);
  assert.equal(res.ok, true);
  assert.ok(res.state.dinarii > 1000);
  assert.ok(res.state.nations[0].stability < beforeStability);
  assert.ok(res.state.deeds.some((d) => d.kind === 'torture'));
}],
  ['requestNewIdentity clears the Torturer brand and forges a new name', () => {
  const base = createInitialCampaign(PROFILE);
  let state: CampaignState = { ...base, currentOfficeId: 'torturer', dinarii: 1000 };
  state = recordDeed(state, 'torture', 'A graded act.');
  const tortureDeedId = state.deeds![state.deeds!.length - 1].id;
  assert.ok(computeBrands(state).includes('Torturer'));

  const res = requestNewIdentity(state);
  assert.equal(res.ok, true);
  assert.equal(res.state.dinarii, 1000 - 300);
  assert.ok(res.state.newIdentity);
  assert.notEqual(res.state.profile.name, 'Valerius Corvus', 'the name changes');
  assert.ok(!computeBrands(res.state).includes('Torturer'), 'the Torturer brand is cleared');
  assert.ok(res.state.clearedDeedIds!.includes(tortureDeedId), 'the ledger snapshot names that torture deed');
}],
];




test('torturer.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'torturer.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

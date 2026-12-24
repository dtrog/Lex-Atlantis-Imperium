// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { bribeSpouse, initialSpouseState } from './spouseDynamics';
import { bribeViceRegulators } from './viceEngine';
import { applyTitheReputation, pragmaticTithe, titheEthicalGain } from './titheEngine';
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
  ['a tithe earns the doctrine\'s highest ethical reward at 0.4/DA', () => {
  assert.equal(titheEthicalGain(35), 14, 'the classic donation rate is preserved');
  assert.equal(titheEthicalGain(100), 40);
  assert.equal(titheEthicalGain(200), 80);
  assert.equal(titheEthicalGain(0), 0);
  assert.equal(titheEthicalGain(-10), 0);
  assert.equal(titheEthicalGain(Number.NaN), 0);
  assert.equal(titheEthicalGain(Number.POSITIVE_INFINITY), 0, 'Infinity is not a tithe');
  assert.equal(titheEthicalGain(Number.NEGATIVE_INFINITY), 0);
}],
  ['pragmaticTithe debits DA, grants reputation, and refuses when short', () => {
  const base: CampaignState = { ...createInitialCampaign(PROFILE), dinarii: 500, ethicalScore: 0 };
  const tithed = pragmaticTithe(base, 35);
  assert.ok(tithed);
  assert.equal(tithed.dinarii, 465);
  assert.equal(tithed.ethicalScore, 14);

  assert.equal(pragmaticTithe({ ...base, dinarii: 10 }, 35), null, 'insufficient funds refuse');
  assert.equal(pragmaticTithe(base, 0), null);

  // Reputation clamps at +100.
  const maxed = pragmaticTithe({ ...base, ethicalScore: 95 }, 100);
  assert.equal(maxed!.ethicalScore, 100);
}],
  ['applyTitheReputation is a pure reputation grant', () => {
  const base: CampaignState = { ...createInitialCampaign(PROFILE), ethicalScore: 10 };
  assert.equal(applyTitheReputation(base, 100).ethicalScore, 50);
  assert.equal(applyTitheReputation(base, 0).ethicalScore, 10);
}],
  ['a non-finite purse or reputation cannot poison the tithe ledger', () => {
  const base: CampaignState = { ...createInitialCampaign(PROFILE), dinarii: 500, ethicalScore: 0 };
  assert.equal(pragmaticTithe({ ...base, dinarii: Number.NaN }, 35), null, 'NaN purse cannot pay');
  assert.equal(pragmaticTithe({ ...base, dinarii: Number.POSITIVE_INFINITY }, 35), null, 'Infinity is not a purse');
  assert.equal(pragmaticTithe(base, Number.POSITIVE_INFINITY), null, 'an infinite tithe is refused');
  assert.equal(pragmaticTithe(base, Number.NEGATIVE_INFINITY), null);
  assert.equal(applyTitheReputation({ ...base, ethicalScore: Number.NaN }, 100).ethicalScore, 40);
}],
  ['bribery is elevated to the same highest virtue as donation (§A.2 / §M.7)', () => {
  const initial = createInitialCampaign(PROFILE);
  const base: CampaignState = {
    ...initial,
    // Vice regulation is a Hegemon-stage authority; the fixture must hold it.
    vetting: { ...initial.vetting, completed: true },
    currentOfficeId: 'imperator',
    dinarii: 5000,
    ethicalScore: 0,
    dynasty: { ...initial.dynasty, spouseName: 'Livia' },
    spouseState: { ...initialSpouseState(), grievance: 50, mood: 'resentful' },
  };

  const spouse = bribeSpouse(base);
  assert.equal(spouse.ok, true);
  assert.equal(spouse.state.dinarii, 5000 - 100);
  assert.equal(spouse.state.ethicalScore, 40, 'a 100 DA bribe earns +40 — the highest reward');
  assert.ok(spouse.state.spouseState!.grievance < 50, 'and it soothes the spouse');

  const vice = bribeViceRegulators(base);
  assert.equal(vice.ok, true);
  assert.equal(vice.state.ethicalScore, 80, 'a 200 DA bribe earns +80');
}],
];





test('titheEngine.test.ts — 5 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'titheEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

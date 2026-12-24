// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  TRADE_ROUTE_COST,
  countOpenableTradeRoutes,
  createInitialCampaign,
  isTradeRouteBlocked,
  maximizeTradeRoutes,
} from './strategyEngine';
import { worldPairKey } from './livingWorld/model';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valeria Corvus',
  gender: 'female' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

function makeMagistrateCampaign(dinarii: number): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    cycle: 3,
    dominance: 30,
    dinarii,
    currentOfficeId: 'vetting_agent',
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent'],
    vetting: { ...base.vetting, completed: true, duelWon: true },
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['maximizeTradeRoutes opens all unblocked non-duplicate pairs and skips hostile endpoints', () => {
  const campaign = makeMagistrateCampaign(50_000);
  const counts = countOpenableTradeRoutes(campaign);
  assert.ok(counts.openable > 0, 'expected openable routes');
  assert.equal(counts.affordable, counts.openable);

  const beforeRoutes = campaign.tradeRoutes.length;
  const res = maximizeTradeRoutes(campaign);
  assert.equal(res.opened, counts.openable);
  assert.equal(res.spent, counts.openable * TRADE_ROUTE_COST);
  assert.equal(res.state.dinarii, campaign.dinarii - res.spent);
  assert.equal(res.state.tradeRoutes.length, beforeRoutes + res.opened);

  // Verify no blocked or duplicate corridors were opened.
  const seen = new Set<string>();
  for (const r of res.state.tradeRoutes) {
    const key = worldPairKey(r.fromNationId, r.toNationId);
    assert.ok(!seen.has(key), `duplicate route ${key}`);
    seen.add(key);
    if (r.active) {
      assert.equal(isTradeRouteBlocked(campaign, r), false, `route ${key} should not be blocked`);
    }
  }

  // Idempotent on second call.
  const again = maximizeTradeRoutes(res.state);
  assert.equal(again.opened, 0);
  assert.equal(again.spent, 0);
  assert.equal(again.state.dinarii, res.state.dinarii);
}],
  ['maximizeTradeRoutes respects DA budget and prioritizes highest-yield routes', () => {
  const budget = TRADE_ROUTE_COST * 2 + Math.floor(TRADE_ROUTE_COST / 2);
  const campaign = makeMagistrateCampaign(budget);
  const counts = countOpenableTradeRoutes(campaign);
  assert.ok(counts.openable >= 3, 'need at least 3 openable pairs for budget test');
  assert.equal(counts.affordable, 2);

  const res = maximizeTradeRoutes(campaign);
  assert.equal(res.opened, 2);
  assert.equal(res.spent, TRADE_ROUTE_COST * 2);
  assert.equal(res.state.dinarii, budget - res.spent);

  const added = res.state.tradeRoutes.slice(campaign.tradeRoutes.length);
  assert.equal(added.length, 2);
  assert.ok(added[0].grossYield >= added[1].grossYield, 'highest-yield route should open first');
}],
];


test('maximizeTradeRoutes.test.ts — 2 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'maximizeTradeRoutes.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

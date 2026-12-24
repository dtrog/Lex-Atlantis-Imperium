// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { stepAutonomousPolity } from './polityEngine';
import { stepOperatives } from './operativeEngine';
import {
  CITIZEN_SERVICE_RETAINER_DA,
  applyBondedCitizenDividends,
  callCitizenRoleService,
  describeOperativeReadiness,
  getCitizenRoleSpec,
  summarizeCivicPatronage,
} from './civicRolesEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valeria Corvus',
  gender: 'female' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['fresh campaign starts with zero bonded patrons and dividends are a no-op', () => {
  const base = createInitialCampaign(PROFILE);
  const summary = summarizeCivicPatronage(base);
  assert.equal(summary.bondedCount, 0);
  assert.deepEqual(summary.activeDividends, []);
  assert.equal(applyBondedCitizenDividends(base), base);
}],
  ['bonded citizens pay passive dividends inside stepAutonomousPolity and cap at 3 per role', () => {
  const base = createInitialCampaign(PROFILE);
  // Make 4 merchants Confidants — only 3 should stack (+24 DA total, not +32 DA).
  const agents = base.autonomousAgents.map((a, idx) =>
    idx < 4
      ? {
          ...a,
          role: 'civis_merchant' as const,
          relationship: { ...a.relationship, bondStatus: 'Confidant' as const, affinity: 65 },
        }
      : a
  );
  const campaign: CampaignState = { ...base, autonomousAgents: agents, dinarii: 200 };
  const summary = summarizeCivicPatronage(campaign);
  assert.equal(summary.bondedCount, 4);
  assert.deepEqual(summary.activeDividends, ['+24 DA']);

  const withDividends = applyBondedCitizenDividends(campaign);
  assert.equal(withDividends.dinarii, 224);

  // Confirm stepAutonomousPolity also invokes applyBondedCitizenDividends cleanly.
  const stepped = stepAutonomousPolity({
    ...campaign,
    autonomousAgents: agents.map((a) => ({
      ...a,
      activeMission: { ...a.activeMission, progress: 0 },
    })),
  });
  assert.ok(stepped.dinarii >= 224);
}],
  ['callCitizenRoleService consumes favor first, else 40 DA retainer, and blocks repeat same cycle', () => {
  const base = createInitialCampaign(PROFILE);
  const merchant = base.autonomousAgents[0];
  const withFavor: CampaignState = {
    ...base,
    dinarii: 100,
    resources: { ...base.resources, sovereignGold: 0 },
    autonomousAgents: base.autonomousAgents.map((a) =>
      a.id === merchant.id
        ? {
            ...a,
            role: 'civis_merchant' as const,
            relationship: { ...a.relationship, owedFavors: 1, affinity: 10 },
          }
        : a
    ),
  };

  const first = callCitizenRoleService(withFavor, merchant.id);
  assert.equal(first.ok, true);
  assert.equal(first.state.dinarii, 165, 'uses favor instead of 40 DA, grants +65 DA');
  assert.equal(first.state.resources.sovereignGold, 2);
  const updatedMerchant = first.state.autonomousAgents.find((a) => a.id === merchant.id)!;
  assert.equal(updatedMerchant.relationship.owedFavors, 0);
  assert.equal(updatedMerchant.lastServiceCycle, base.cycle);

  // Same-cycle repeat is blocked.
  const blocked = callCitizenRoleService(first.state, merchant.id);
  assert.equal(blocked.ok, false);
  assert.match(blocked.message, /Already called upon/);

  // Next cycle uses 40 DA retainer when affinity >= 25.
  const nextCycle: CampaignState = {
    ...first.state,
    cycle: base.cycle + 1,
    autonomousAgents: first.state.autonomousAgents.map((a) =>
      a.id === merchant.id
        ? { ...a, relationship: { ...a.relationship, affinity: 30 } }
        : a
    ),
  };
  const paid = callCitizenRoleService(nextCycle, merchant.id);
  assert.equal(paid.ok, true);
  assert.equal(paid.state.dinarii, 165 - CITIZEN_SERVICE_RETAINER_DA + 65);
}],
  ['callCitizenRoleService handles chemist, custos_umbrae, and forged roles safely', () => {
  const base = createInitialCampaign(PROFILE);
  const target = base.autonomousAgents[0];

  // Chemist
  const asChemist: CampaignState = {
    ...base,
    energyStockpile: 20,
    dinarii: 200,
    autonomousAgents: base.autonomousAgents.map((a) =>
      a.id === target.id
        ? { ...a, role: 'chemist' as const, relationship: { ...a.relationship, owedFavors: 1 } }
        : a
    ),
  };
  const chemRes = callCitizenRoleService(asChemist, target.id);
  assert.equal(chemRes.ok, true);
  assert.equal(chemRes.state.energyStockpile, 45);

  // Custos Umbrae exposes a rival scandal
  const asShadow: CampaignState = {
    ...base,
    rivalFactions: base.rivalFactions.map((f, idx) =>
      idx === 0 ? { ...f, scandal: { ...f.scandal, discovered: false } } : f
    ),
    autonomousAgents: base.autonomousAgents.map((a) =>
      a.id === target.id
        ? { ...a, role: 'custos_umbrae' as const, relationship: { ...a.relationship, owedFavors: 1 } }
        : a
    ),
  };
  const shadowRes = callCitizenRoleService(asShadow, target.id);
  assert.equal(shadowRes.ok, true);
  assert.equal(shadowRes.state.rivalFactions[0].scandal.discovered, true);

  // Forged role falls back cleanly to Guild Factor
  assert.equal(getCitizenRoleSpec('forged_role').role, 'civis_merchant');
}],
  ['describeOperativeReadiness reflects live targets accurately', () => {
  const base = createInitialCampaign(PROFILE);
  const noPrisoners: CampaignState = { ...base, prisoners: [] };
  assert.equal(describeOperativeReadiness(noPrisoners, 'interrogator').ready, false);

  const withPrisoner: CampaignState = {
    ...base,
    prisoners: [
      {
        id: 'pr_1',
        name: 'Captured Spy',
        originNationId: base.nations[0].id,
        originNationName: base.nations[0].name,
        infoValue: 40,
        broken: false,
        source: 'siege',
        capturedCycle: base.cycle,
      },
    ],
  };
  assert.equal(describeOperativeReadiness(withPrisoner, 'interrogator').ready, true);
  assert.match(describeOperativeReadiness(withPrisoner, 'interrogator').targetLabel, /1 unbroken/);
}],
  ['Zersetzer readiness states the next strike, its price, and the empty or short purse', () => {
  const base = createInitialCampaign(PROFILE);
  const active = base.rivalFactions.find((f) => !f.disenfranchised);
  assert.ok(active, 'the starting world has an active rival');

  const allDead: CampaignState = {
    ...base,
    rivalFactions: base.rivalFactions.map((f) => ({ ...f, disenfranchised: true })),
  };
  const empty = describeOperativeReadiness(allDead, 'zersetzung');
  assert.equal(empty.ready, false);
  assert.equal(empty.targetLabel, 'All factions disenfranchised');
  assert.equal(empty.cycleCostDinarii, 65);
  assert.equal(empty.techniqueName, 'Pebble Counters');

  const broke = describeOperativeReadiness({ ...base, dinarii: 64 }, 'zersetzung');
  assert.equal(broke.ready, false);
  assert.equal(broke.targetLabel, 'Needs 65 DA');
  assert.equal(broke.cycleCostDinarii, 65);

  const funded = describeOperativeReadiness({ ...base, dinarii: 100 }, 'zersetzung');
  assert.equal(funded.ready, true);
  assert.equal(funded.cycleCostDinarii, 65);
  assert.equal(funded.techniqueName, 'Pebble Counters');
  assert.equal(funded.targetName, `${active.leaderTitle} ${active.leaderName}`);
  assert.match(funded.targetLabel, /active faction/);
}],
  ['Zersetzer readiness agrees with what the next cycle can actually do', () => {
  const base = createInitialCampaign(PROFILE);
  const funded = describeOperativeReadiness({ ...base, dinarii: 5000 }, 'zersetzung');
  assert.equal(funded.ready, true, 'a rich realm with an active rival can strike');

  const poor: CampaignState = { ...base, dinarii: 64 };
  assert.equal(describeOperativeReadiness(poor, 'zersetzung').ready, false);
  // A pre-existing Zersetzer in a short-purse realm: the next cycle must not
  // secretly overdraw or log a mission it could not pay for.
  const one = { ...base, dinarii: 64, operatives: [{ id: 'op_z', roleId: 'zersetzung' as const, name: 'Z', title: 'Z', sourceRef: '', loyalty: 60, effectiveness: 6, missionsRun: 0, lastResult: '', spawnedCycle: 1 }] };
  const after = stepOperatives(one);
  assert.equal(after.dinarii, poor.dinarii);
  assert.equal(after.stats.schemesExecuted, poor.stats.schemesExecuted);
  assert.equal(after.zersetzungRecords?.length ?? 0, base.zersetzungRecords?.length ?? 0);
  assert.match(after.operatives[0].lastResult, /Requires 65 DA/);
}],
];







test('civicRolesEngine.test.ts — 7 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'civicRolesEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

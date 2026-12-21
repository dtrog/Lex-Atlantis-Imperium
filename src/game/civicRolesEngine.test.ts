import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { stepAutonomousPolity } from './polityEngine';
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

test('fresh campaign starts with zero bonded patrons and dividends are a no-op', () => {
  const base = createInitialCampaign(PROFILE);
  const summary = summarizeCivicPatronage(base);
  assert.equal(summary.bondedCount, 0);
  assert.deepEqual(summary.activeDividends, []);
  assert.equal(applyBondedCitizenDividends(base), base);
});

test('bonded citizens pay passive dividends inside stepAutonomousPolity and cap at 3 per role', () => {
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
});

test('callCitizenRoleService consumes favor first, else 40 DA retainer, and blocks repeat same cycle', () => {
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
});

test('callCitizenRoleService handles chemist, custos_umbrae, and forged roles safely', () => {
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
});

test('describeOperativeReadiness reflects live targets accurately', () => {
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
});

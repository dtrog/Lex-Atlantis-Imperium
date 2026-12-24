// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  getCouncilLawsTabs,
  getDomusTabsForPlayer,
  getUrgentAgendaItems,
  shouldShowFinancePanel,
} from './playerRelevance';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valeria Corvus',
  gender: 'female' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

function makeCitizenCampaign(): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    cycle: 2,
    dominance: 20,
    dinarii: 400,
    personalDebt: 0,
    imperialDebt: 0,
    debtCrisis: false,
    ethicalScore: 0,
    currentOfficeId: 'civis',
    unlockedOfficeIds: ['aspirans', 'civis'],
    vetting: { ...base.vetting, completed: true, duelWon: true },
    slaves: [],
    skillPoints: 0,
    remains: [],
    accusations: [],
    householdEvents: [],
    interrogation: null,
    childMisbehavior: null,
    assignedMission: undefined,
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['getUrgentAgendaItems prioritizes critical crises before medium items and omits untendable remains', () => {
  const campaign: CampaignState = {
    ...makeCitizenCampaign(),
    skillPoints: 2,
    debtCrisis: true,
    personalDebt: 520,
    interrogation: {
      id: 'int_1',
      interrogator: 'Justiciar-VII',
      charges: ['Treason against the Throne'],
      resolved: false,
      outcome: null,
    } as CampaignState['interrogation'],
    remains: [
      {
        id: 'rem_1',
        name: 'Fallen Rebel',
        kind: 'other',
        cause: 'arena',
        location: 'Amphitheatrum',
        cycle: 2,
      },
    ],
  };

  const items = getUrgentAgendaItems(campaign);
  assert.equal(items[0].severity, 'critical');
  assert.equal(items[0].action, 'interrogation');
  assert.equal(items[1].severity, 'critical');
  assert.equal(items[1].action, 'debt');
  assert.ok(!items.some((i) => i.action === 'remains'), 'civis cannot tend remains');

  const asUndertaker = getUrgentAgendaItems({
    ...campaign,
    currentOfficeId: 'libitinarius',
    unlockedOfficeIds: ['aspirans', 'civis', 'libitinarius'],
  });
  assert.ok(asUndertaker.some((i) => i.action === 'remains'), 'libitinarius sees pending remains');

  const eligibleForOffice = getUrgentAgendaItems({
    ...makeCitizenCampaign(),
    dominance: 25,
    dinarii: 400,
  });
  assert.ok(eligibleForOffice.some((i) => i.action === 'office'), 'eligible office appears in agenda');
}],
  ['shouldShowFinancePanel is false when solvent and true on debt, debtCrisis, or low DA', () => {
  const solvent = makeCitizenCampaign();
  assert.equal(shouldShowFinancePanel(solvent), false);
  assert.equal(shouldShowFinancePanel({ ...solvent, personalDebt: 50 }), true);
  assert.equal(shouldShowFinancePanel({ ...solvent, imperialDebt: 100 }), true);
  assert.equal(shouldShowFinancePanel({ ...solvent, debtCrisis: true }), true);
  assert.equal(shouldShowFinancePanel({ ...solvent, dinarii: 149 }), true);
  assert.equal(shouldShowFinancePanel({ ...solvent, dinarii: 150 }), false);
}],
  ['getDomusTabsForPlayer hides Servitude and Doctrine until relevant', () => {
  const early = makeCitizenCampaign();
  assert.deepEqual(
    getDomusTabsForPlayer(early).map((t) => t.id),
    ['family']
  );

  const withSlaves = {
    ...early,
    slaves: [
      {
        id: 'sl_1',
        name: 'Dren',
        gender: 'male' as const,
        origin: 'Raid',
        capturedCycle: 1,
        stats: { might: 4, agility: 4, intellect: 4, charisma: 3, cunning: 3, resilience: 4 },
        working: true,
        health: 80,
        workRate: 25,
        rations: 'full' as const,
      },
    ],
  };
  const slaveTabs = getDomusTabsForPlayer(withSlaves);
  assert.deepEqual(
    slaveTabs.map((t) => t.id),
    ['family', 'servitude']
  );
  assert.equal(slaveTabs[1].badge, '1');

  const eugenicist: CampaignState = {
    ...early,
    currentOfficeId: 'eugenicist',
    unlockedOfficeIds: ['aspirans', 'civis', 'eugenicist'],
  };
  assert.deepEqual(
    getDomusTabsForPlayer(eugenicist).map((t) => t.id),
    ['family', 'servitude', 'doctrine']
  );
}],
  ['getCouncilLawsTabs shows mandates only when > 0 and dictates only for Imperator', () => {
  const civis = makeCitizenCampaign();
  assert.deepEqual(
    getCouncilLawsTabs(civis, 0).map((t) => t.id),
    ['draft']
  );
  const withMandates = getCouncilLawsTabs(civis, 3);
  assert.deepEqual(
    withMandates.map((t) => t.id),
    ['draft', 'mandates']
  );
  assert.equal(withMandates[1].badge, '3');

  const imperator: CampaignState = {
    ...civis,
    currentOfficeId: 'imperator',
    unlockedOfficeIds: ['aspirans', 'civis', 'imperator'],
  };
  assert.deepEqual(
    getCouncilLawsTabs(imperator, 2).map((t) => t.id),
    ['draft', 'mandates', 'dictates']
  );
}],
];




test('playerRelevance.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'playerRelevance.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

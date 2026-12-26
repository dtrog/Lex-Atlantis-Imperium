// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 126 — the shadow sends its bill.
 *
 * The psychiatrist charges 25 DA a session and refuses a short purse.
 * Heat is settled once per cycle: after a 40-point free allowance every
 * point of heat costs 1 DA (capped at the purse), and the street cools 10.
 * The panel shows the fee, the heat meter and the projected bill.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { advanceGlobalCycle, createInitialCampaign } from './strategyEngine';
import {
  JUNGEN_HEAT_COOL_PER_CYCLE,
  JUNGEN_HEAT_FREE_ALLOWANCE,
  JUNGEN_PSYCHIATRIST_FEE_DA,
  enrollInJungen,
  jungeHeatBill,
  settleJungenHeat,
  treatJungeDarkness,
} from './jungenEngine';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const heir = (id: string, overrides: Partial<DynastyHeir> = {}): DynastyHeir => ({
  id,
  name: 'Octavius ' + id,
  gender: 'male',
  // intellect + cunning = 16, exactly at the Jungen gate.
  stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
  generation: 2,
  bornCycle: 1,
  ageCycles: 4,
  parentSpouseName: 'Livia Vex',
  inheritedTraitIds: [],
  potentialStats: {},
  doctrineFocus: 'Intrigue',
  isDesignatedHeir: false,
  tutoringLevel: 0,
  affinity: 40,
  politicalStance: 'Shadow Intrigue',
  autonomyMood: 'Harmonious',
  willingToJoinMission: true,
  psyche: 100,
  ...overrides,
});

const enrolledState = (heat: number, darkness = 0, dinarii = 200, id = 'heir_heat'): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  const seeded: CampaignState = { ...base, dinarii, dynasty: { ...base.dynasty, heirs: [heir(id)] } };
  const res = enrollInJungen(seeded, id);
  assert.equal(res.ok, true, 'fixture enrolment succeeds');
  return {
    ...res.state,
    dynasty: {
      ...res.state.dynasty,
      heirs: res.state.dynasty.heirs.map((h) =>
        h.id === id ? { ...h, jungen: { ...h.jungen!, heat, darkness } } : h
      ),
    },
  };
};

const heatOf = (state: CampaignState, id = 'heir_heat'): number =>
  state.dynasty.heirs.find((h) => h.id === id)?.jungen?.heat ?? 0;

const withDoctor = (dinarii: number, darkness = 60): CampaignState => ({
  ...enrolledState(0, darkness, dinarii),
  familyPsychiatrist: { hired: true, quality: 2, cycles: 0, treated: [] },
});

const CASES: Array<[string, () => void]> = [
  ['the constants and the jungeHeatBill line: 40 free, the rest is the bill', () => {
    assert.equal(JUNGEN_PSYCHIATRIST_FEE_DA, 25);
    assert.equal(JUNGEN_HEAT_FREE_ALLOWANCE, 40);
    assert.equal(JUNGEN_HEAT_COOL_PER_CYCLE, 10);
    assert.deepEqual([0, 20, 40, 41, 80, 100].map(jungeHeatBill), [0, 0, 0, 1, 40, 60]);
    assert.equal(jungeHeatBill(Number.NaN), 0, 'garbage heat bills nothing');
    assert.equal(jungeHeatBill(-5), 0);
  }],
  ['the psychiatrist charges 25 DA: a purse of 25 pays and becomes 0', () => {
    const state = withDoctor(25, 60);
    const res = treatJungeDarkness(state, 'heir_heat');
    assert.equal(res.ok, true, res.message);
    assert.equal(res.state.dinarii, 0);
    assert.ok(res.reduced >= 4 && res.reduced <= 9, 'a d6+3 session reduction');
    assert.equal(res.state.dynasty.heirs[0].jungen?.psychiatristSessions, 1);
    assert.equal(res.state.dynasty.heirs[0].jungen?.darkness, 60 - res.reduced);
    assert.match(res.message, /25 DA/);
  }],
  ['a purse of 24 refuses whole: same state, no session, no darkness move', () => {
    const state = withDoctor(24, 60);
    const res = treatJungeDarkness(state, 'heir_heat');
    assert.equal(res.ok, false);
    assert.equal(res.state, state, 'a refused session returns the same state');
    assert.equal(res.reduced, 0);
    assert.match(res.message, /25 DA/);
    assert.match(res.message, /24 DA/);
    assert.equal(res.state.dynasty.heirs[0].jungen?.psychiatristSessions ?? 0, 0);
    assert.equal(res.state.dynasty.heirs[0].jungen?.darkness, 60);
  }],
  ['one session per cycle: the second call refuses and charges nothing more', () => {
    const state = withDoctor(25, 60);
    const first = treatJungeDarkness(state, 'heir_heat');
    assert.equal(first.ok, true);
    assert.equal(first.state.dinarii, 0);
    const second = treatJungeDarkness(first.state, 'heir_heat');
    assert.equal(second.ok, false);
    assert.equal(second.state, first.state);
    assert.equal(second.state.dinarii, 0, 'no second debit');
    assert.equal(second.state.dynasty.heirs[0].jungen?.psychiatristSessions, 1);
    const nextCycle = { ...first.state, cycle: first.state.cycle + 1 };
    const broke = treatJungeDarkness(nextCycle, 'heir_heat');
    assert.equal(broke.ok, false);
    assert.match(broke.message, /25 DA/, 'a new cycle opens the session but not a free one');
  }],
  ['settleJungenHeat: heat 100 with 200 DA bills 60, cools to 90', () => {
    const state = enrolledState(100, 0, 200);
    const res = settleJungenHeat(state);
    assert.equal(res.billed, 60);
    assert.equal(res.charged, 60);
    assert.equal(res.cooled, 10);
    assert.equal(res.state.dinarii, 140);
    assert.equal(heatOf(res.state), 90);
    assert.match(res.message, /60 DA/);
  }],
  ['heat under the allowance: 30 cools to 20 and charges nothing', () => {
    const state = enrolledState(30, 0, 200);
    const res = settleJungenHeat(state);
    assert.equal(res.billed, 0);
    assert.equal(res.charged, 0);
    assert.equal(res.cooled, 10);
    assert.equal(res.state.dinarii, 200);
    assert.equal(heatOf(res.state), 20);
  }],
  ['an empty purse is not a debt: heat 100 with 5 DA charges the 5 and floors at 0', () => {
    const state = enrolledState(100, 0, 5);
    const res = settleJungenHeat(state);
    assert.equal(res.billed, 60);
    assert.equal(res.charged, 5);
    assert.equal(res.state.dinarii, 0);
    assert.equal(heatOf(res.state), 90);
  }],
  ['two hot Junge share one purse: the bill is the sum and the purse caps it', () => {
    const one = enrolledState(100, 0, 100);
    const two: CampaignState = {
      ...one,
      dynasty: { ...one.dynasty, heirs: [...one.dynasty.heirs, heir('heir_second')] },
    };
    const enrolledTwo = enrollInJungen(two, 'heir_second');
    assert.equal(enrolledTwo.ok, true);
    const state: CampaignState = {
      ...enrolledTwo.state,
      dynasty: {
        ...enrolledTwo.state.dynasty,
        heirs: enrolledTwo.state.dynasty.heirs.map((h) =>
          h.id === 'heir_second' ? { ...h, jungen: { ...h.jungen!, heat: 50 } } : h
        ),
      },
    };
    const res = settleJungenHeat(state);
    assert.equal(res.billed, 70);
    assert.equal(res.charged, 70);
    assert.equal(res.state.dinarii, 30);
    assert.equal(heatOf(res.state, 'heir_heat'), 90);
    assert.equal(heatOf(res.state, 'heir_second'), 40);
  }],
  ['a house with no heat returns the same state object', () => {
    const state = enrolledState(0, 0, 200);
    const res = settleJungenHeat(state);
    assert.equal(res.state, state);
    assert.equal(res.charged, 0);
    assert.equal(res.cooled, 0);
    assert.equal(res.message, '');
    const base = createInitialCampaign(PROFILE);
    assert.equal(settleJungenHeat(base).state, base);
  }],
  ['advanceGlobalCycle charges the hot Junge exactly 60 DA more than the cold one', () => {
    const hot = advanceGlobalCycle(enrolledState(100, 0, 1000));
    const cold = advanceGlobalCycle(enrolledState(0, 0, 1000));
    assert.equal(hot.dinarii, cold.dinarii - 60);
    assert.equal(heatOf(hot), 90);
    assert.equal(heatOf(cold), 0);
  }],
  ['advanceGlobalCycle cools low heat by 10 without charging a DA', () => {
    const warm = advanceGlobalCycle(enrolledState(30, 0, 1000));
    const cold = advanceGlobalCycle(enrolledState(0, 0, 1000));
    assert.equal(warm.dinarii, cold.dinarii);
    assert.equal(heatOf(warm), 20);
  }],
  ['the panel shows the fee, the heat meter, the projected bill and the shortfall', () => {
    const panel = readFileSync(new URL('../components/JungenOperationsPanel.tsx', import.meta.url), 'utf8');
    for (const token of [
      'JUNGEN_HEAT_COOL_PER_CYCLE',
      'JUNGEN_PSYCHIATRIST_FEE_DA',
      'jungeHeatBill',
      'jungen-heat-${heir.id}',
      'jungen-heat-meter-${heir.id}',
      'jungen-heat-bill-${heir.id}',
      'jungen-treat-fee-${heir.id}',
      'jungen-treat-shortfall-${heir.id}',
      'data-heat-bill={heatBill}',
      'role="meter"',
      'heat cools',
      'Psychiatrist session — {JUNGEN_PSYCHIATRIST_FEE_DA} DA',
      'DA short of the',
    ]) {
      assert.ok(panel.includes(token), 'the Jungen panel should carry ' + token);
    }
  }],
];

test('jungenHeatBill.test.ts — ' + CASES.length + ' cases', async () => {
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
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in jungenHeatBill.test.ts:' + String.fromCharCode(10) + lines.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) }
  );
});

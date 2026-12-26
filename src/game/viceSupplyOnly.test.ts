// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 127 — dosing the household is a matter of supply, not office.
 * A Domus household (below Hegemon, no Chemist office) may dose a spouse, an
 * heir and a slave from stock; the Vice Economy market, the labs and the
 * sovereign's own habit stay behind the stage gate.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { initialSpouseState } from './spouseDynamics';
import { canAccessStageFeature, deriveProgressionStage } from './progressionGuide';
import { buySubstance, buildDrugLab, consumeSubstance, initialViceState } from './viceEngine';
import type { AutonomousAgent, CampaignState, DynastyHeir, SubstanceId } from './types';

const PROFILE = {
  name: 'Nero Vex', gender: 'male' as const, roleId: 'magnate' as const,
  companionId: 'logician' as const, sigilId: 'eclipse' as const,
  traitIds: ['ruthless_machiavellian' as const, 'shadow_fingered' as const],
};

const HEIR: DynastyHeir = {
  id: 'heir_dose_1', name: 'Titus Vex', gender: 'male',
  stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
  generation: 2, bornCycle: 1, ageCycles: 4, parentSpouseName: 'Drusilla Vex',
  inheritedTraitIds: [], potentialStats: {}, doctrineFocus: 'Intrigue',
  isDesignatedHeir: false, tutoringLevel: 0, affinity: 40,
  politicalStance: 'Shadow Intrigue', autonomyMood: 'Harmonious', willingToJoinMission: true,
  psyche: 100,
};

/** A Domus household below Hegemon: civis office, no Chemist, no rank-4 office held. */
function domusHousehold(stock: number = 5): CampaignState {
  const base = createInitialCampaign(PROFILE);
  const spouse: AutonomousAgent = {
    id: 'agent_spouse_dose', name: 'Drusilla Vex', gender: 'female',
    stats: { might: 4, agility: 5, intellect: 5, charisma: 5, cunning: 4, resilience: 4 },
    designation: 'CON-V', role: 'consiliarius_ethicorum', officeTitle: 'Consort',
    clauseRef: '§4.4', status: 'Living Civic Life', location: 'Domus',
    energy: 60, loyalty: 60, dinarii: 40, ethicalScore: 0,
    currentActivity: 'Unhappy.',
    activeMission: { id: 'am_dose', title: 'Duty', kind: 'audit', targetNationId: 'europa', progress: 10, rewardDinarii: 30, summary: 'Audit.' },
    completedMissions: 0,
    relationship: { affinity: 35, bondStatus: 'Acquaintance', owedFavors: 0, lastInteraction: 'Silence.' },
  };
  const vice = initialViceState(base);
  const substances = { ...vice.substances };
  for (const id of ['soma', 'nectar', 'dust'] as SubstanceId[]) {
    substances[id] = { ...substances[id], stock };
  }
  return {
    ...base,
    cycle: 5,
    vetting: { ...base.vetting, completed: true, duelWon: true },
    currentOfficeId: 'civis',
    unlockedOfficeIds: ['aspirans', 'civis'],
    dominance: 0,
    dinarii: 500,
    autonomousAgents: [spouse, ...base.autonomousAgents],
    dynasty: { ...base.dynasty, spouseAgentId: spouse.id, spouseName: spouse.name, heirs: [HEIR] },
    spouseState: initialSpouseState(),
    slaves: [{
      id: 'slave_dose_1', name: 'Dren', gender: 'male', origin: 'Market Auction',
      capturedCycle: 1, stats: { might: 5, agility: 4, intellect: 3, charisma: 3, cunning: 4, resilience: 5 },
      working: false, health: 90, workRate: 40, rations: 'full',
    }],
    viceState: { ...vice, substances },
  };
}

const hubSource = readFileSync(new URL('../components/HouseholdHubPanel.tsx', import.meta.url), 'utf8');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the fixture is a Domus household below Hegemon without the Chemist office — the old gate is closed', () => {
    const state = domusHousehold();
    assert.equal(deriveProgressionStage(state), 'domus');
    assert.notEqual(state.currentOfficeId, 'chemist');
    assert.equal(canAccessStageFeature(state, 'vice_economy'), false, 'Hegemon gate closed');
    const bought = buySubstance(state, 'soma', 1);
    assert.equal(bought.ok, false, 'the market is still gated');
    assert.equal(bought.state, state, 'refusal returns the campaign by reference');
    const self = consumeSubstance(state, 'soma', 'player');
    assert.equal(self.ok, false, 'the sovereign\'s own dose still needs the Vice Economy stage');
    assert.equal(self.state, state);
    const lab = buildDrugLab(state);
    assert.equal(lab.ok, false, 'the labs still need the Chemist office and the stage');
    assert.equal(lab.state, state);
  }],
  ['a Domus household doses a spouse, an heir and a slave from stock with no Chemist office', () => {
    const state = domusHousehold(5);
    const dosedSpouse = consumeSubstance(state, 'soma', 'spouse');
    assert.equal(dosedSpouse.ok, true, 'spouse dose allowed: ' + dosedSpouse.message);
    assert.equal(dosedSpouse.state.spouseState!.drugAddiction, 10);
    const dosedHeir = consumeSubstance(dosedSpouse.state, 'soma', 'heir', 'heir_dose_1');
    assert.equal(dosedHeir.ok, true, 'heir dose allowed: ' + dosedHeir.message);
    assert.equal(dosedHeir.state.dynasty.heirs[0].drugAddiction, 12);
    const dosedSlave = consumeSubstance(dosedHeir.state, 'soma', 'slave', 'slave_dose_1');
    assert.equal(dosedSlave.ok, true, 'slave dose allowed: ' + dosedSlave.message);
    assert.equal(dosedSlave.state.slaves[0].drugAddiction, 14);
    assert.equal(dosedSlave.state.viceState!.substances.soma.stock, 2, 'one dose, one unit of stock: 5 → 2');
    assert.equal(dosedSlave.state.currentOfficeId, 'civis', 'no office changed');
  }],
  ['no stock means no dose, whatever the office', () => {
    const empty = domusHousehold(0);
    const res = consumeSubstance(empty, 'soma', 'spouse');
    assert.equal(res.ok, false);
    assert.match(res.message, /No Soma left/);
    assert.equal(res.state.spouseState!.drugAddiction ?? 0, 0, 'no addiction booked');
    assert.equal(res.state.viceState!.substances.soma.stock, 0);
  }],
  ['the household dosing path never mentions an office gate', () => {
    const src = readFileSync(new URL('./viceEngine.ts', import.meta.url), 'utf8');
    const start = src.indexOf('export function consumeSubstance(');
    const body = src.slice(start, src.indexOf('export function buildDrugLab(', start));
    assert.ok(start > 0);
    assert.ok(body.includes("if (target === 'player') {"), 'only the sovereign\'s own dose is stage-gated');
    assert.ok(!body.includes('holdsChemistOffice'), 'no office helper in consumeSubstance');
    assert.ok(body.includes("if (target === 'spouse')"), 'household branches intact');
  }],
  ['the hub opens the Vice tab for dosing below Hegemon, but the market, lab and treatment buttons stay behind viceEconomyOpen', () => {
    for (const token of [
      'const viceEconomyOpen =',
      'canAccessStageFeature(campaign, \'vice_economy\') || canUseOffice(campaign, \'chemist\')',
      "(['soma', 'nectar', 'dust'] as SubstanceId[]).some(",
      'const canDoseHousehold = (hasSpouse || hasHeirs || hasSlaves) && hasHouseholdDoseSupply;',
      'const showViceSection = viceEconomyOpen || canDoseHousehold;',
      '{viceEconomyOpen && (',
      '{viceEconomyOpen && hasDrugLabs && activeLab && (',
      '{!viceEconomyOpen && (',
      'data-testid="vice-dose-only-note"',
      "{viceEconomyOpen ? 'Vice Economy' : 'Household Dosing'}",
      "label: viceEconomyOpen ? 'Vice & Labs' : 'Household Dosing',",
    ]) {
      assert.ok(hubSource.includes(token), 'HouseholdHubPanel should carry ' + token);
    }
    const buyAt = hubSource.indexOf('>Buy 5<');
    const buyGuard = hubSource.lastIndexOf('{viceEconomyOpen && (', buyAt);
    assert.ok(buyGuard > 0 && buyAt - buyGuard < 700, 'Buy 5 sits inside a viceEconomyOpen fence');
    const takeAt = hubSource.indexOf('vice-player-take-');
    assert.ok(takeAt > buyGuard && takeAt - buyGuard < 1400, 'the Take button is in the same fence');
    const doseAt = hubSource.indexOf('vice-dose-heir-select-');
    assert.ok(doseAt > buyAt, 'dose controls still render outside the buy fence');
  }],
  ['the Jungen tray no longer reads the Chemist office', () => {
    const src = readFileSync(new URL('./jungenOperations.ts', import.meta.url), 'utf8');
    assert.ok(!src.includes('JUNGEN_DOSE_OFFICE_MESSAGE'));
    assert.ok(!src.includes('holdsChemistOffice'));
    assert.ok(src.includes('export function doseJungeVice('));
  }],
];

test('viceSupplyOnly.test.ts — ' + CASES.length + ' cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const text = failures.map(({ caseName, error }) => '  - ' + caseName + ': ' + (error instanceof Error ? error.message : String(error))).join(String.fromCharCode(10));
  throw new Error(failures.length + ' of ' + CASES.length + ' case(s) failed in viceSupplyOnly.test.ts:' + String.fromCharCode(10) + text, { cause: failures.map(({ error }) => error) });
});

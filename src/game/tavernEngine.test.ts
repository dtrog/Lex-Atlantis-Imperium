// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { initialSpouseState } from './spouseDynamics';
import { buyTavernStock, ensureTavern, initialTavernState, serveDrink, setDrinkPrice, stepTavern, treatAlcoholism } from './tavernEngine';
import type { AutonomousAgent, CampaignState, Slave } from './types';

const PROFILE = {
  name: 'Cassia Vex', gender: 'female' as const, roleId: 'magnate' as const,
  companionId: 'justiciar' as const, sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const, 'benevolent_steward' as const],
};

function withSpouse(base: CampaignState): CampaignState {
  const spouse: AutonomousAgent = {
    id: 'agent_spouse_tavern', name: 'Titus Vex', gender: 'male',
    stats: { might: 5, agility: 5, intellect: 5, charisma: 6, cunning: 4, resilience: 5 },
    designation: 'CON-T', role: 'civis_merchant', officeTitle: 'Consort',
    clauseRef: '§4.4', status: 'Living Civic Life', location: 'Domus',
    energy: 70, loyalty: 70, dinarii: 50, ethicalScore: 5,
    currentActivity: 'Brooding.', activeMission: { id: 'am_t', title: 'Duty', kind: 'trade_convoy', targetNationId: 'europa', progress: 10, rewardDinarii: 40, summary: 'Trade.' },
    completedMissions: 0, relationship: { affinity: 45, bondStatus: 'Friend', owedFavors: 0, lastInteraction: 'Quiet dinner.' },
  };
  return {
    ...base,
    autonomousAgents: [spouse, ...base.autonomousAgents],
    dynasty: { ...base.dynasty, spouseAgentId: spouse.id, spouseName: spouse.name },
    spouseState: initialSpouseState(),
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the tavern earns, pours and creates dependence', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const campaign = ensureTavern({ ...base, dinarii: 1000 });
  const stock = campaign.tavernState!.stock;
  const poured = serveDrink(campaign, 'spouse');
  assert.equal(poured.ok, true);
  assert.ok((poured.state.spouseState?.alcoholism ?? 0) > 0);
  assert.ok(poured.state.tavernState!.stock < stock);

  const stepped = stepTavern({ ...poured.state, cycle: 2 });
  assert.ok((stepped.tavernState?.revenue ?? 0) > 0);
  assert.ok(stepped.dinarii > poured.state.dinarii);

  const before = stepped.spouseState?.alcoholism ?? 0;
  const treated = treatAlcoholism({ ...stepped, dinarii: 1000 }, 'spouse');
  assert.equal(treated.ok, true);
  assert.ok((treated.state.spouseState?.alcoholism ?? 0) < before);
}],
  ['serving or treating a spouse is refused when there is no spouse, not redirected to a slave', () => {
  const noSpouse = ensureTavern({ ...createInitialCampaign(PROFILE), dinarii: 1000, slaves: [{ ...TEST_SLAVE }] });

  const served = serveDrink(noSpouse, 'spouse');
  assert.equal(served.ok, false, 'serving a nonexistent spouse is refused');
  assert.equal(served.state.slaves[0].alcoholism, TEST_SLAVE.alcoholism, 'a slave is not dosed instead');

  const treated = treatAlcoholism(noSpouse, 'spouse');
  assert.equal(treated.ok, false, 'treating a nonexistent spouse is refused');
  assert.equal(treated.state.dinarii, noSpouse.dinarii, 'no treatment fee is charged');
  assert.equal(treated.state.slaves[0].alcoholism, TEST_SLAVE.alcoholism, 'a slave is not treated instead');
}],
  ['restocking with a non-finite quantity cannot poison the treasury with NaN', () => {
  const campaign = ensureTavern({ ...createInitialCampaign(PROFILE), dinarii: 1000 });
  const restocked = buyTavernStock(campaign, Number.NaN);
  assert.equal(restocked.ok, false, 'a NaN quantity is rejected');
  assert.ok(Number.isFinite(restocked.state.dinarii), 'dinarii stays finite');
  assert.equal(restocked.state.dinarii, campaign.dinarii);
  assert.equal(restocked.state.tavernState!.stock, campaign.tavernState!.stock);
}],
  ['the bartender can set the drink price, bounded and finite', () => {
  const campaign = ensureTavern({ ...createInitialCampaign(PROFILE), dinarii: 1000 });

  const priced = setDrinkPrice(campaign, 20);
  assert.equal(priced.ok, true);
  assert.equal(priced.state.tavernState!.pricePerDrink, 20);

  // Sales and pours both use the board price.
  const poured = serveDrink(priced.state, 'player');
  assert.equal(poured.ok, true);
  assert.equal(poured.state.dinarii, campaign.dinarii + 20);
  assert.equal(poured.state.tavernState!.pricePerDrink, 20);

  for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, 0, -5, 999]) {
    const rejected = setDrinkPrice(campaign, bad);
    assert.equal(rejected.ok, false, `price ${bad} is rejected`);
    assert.equal(rejected.state.tavernState!.pricePerDrink, campaign.tavernState!.pricePerDrink);
  }
}],
  ['a forged non-finite tavern price cannot poison the treasury', () => {
  const base = ensureTavern({ ...createInitialCampaign(PROFILE), dinarii: 1000, cycle: 2 });
  const forged = {
    ...base,
    tavernState: { ...initialTavernState(), pricePerDrink: Number.NaN, stock: Number.NaN, regulars: Number.NaN, lastStepCycle: 0 },
  };

  const stepped = stepTavern(forged);
  assert.ok(Number.isFinite(stepped.dinarii), 'dinarii stays finite after a corrupt step');
  assert.ok(Number.isFinite(stepped.tavernState!.revenue), 'revenue stays finite');
  assert.ok(Number.isFinite(stepped.tavernState!.stock), 'stock stays finite');
  assert.equal(stepped.tavernState!.pricePerDrink, 8, 'a corrupt price falls back to the house default');
}],
];

const TEST_SLAVE: Slave = {
  id: 'slave_tavern_test',
  name: 'Dama',
  gender: 'female',
  origin: 'Captured',
  capturedCycle: 1,
  stats: { might: 4, agility: 5, intellect: 3, charisma: 4, cunning: 3, resilience: 5 },
  working: true,
  health: 80,
  workRate: 40,
  rations: 'full',
  alcoholism: 20,
};





test('tavernEngine.test.ts — 5 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'tavernEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

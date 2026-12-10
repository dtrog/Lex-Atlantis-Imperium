import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  assignSlaveToWork,
  disciplineSlave,
  killSlave,
  sellSlave,
  buySlave,
  stepSlaveEconomy,
  slaveIncome,
  slaveFoodCost,
} from './slaveEconomyEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const withSlave = (): CampaignState => {
  const state = createInitialCampaign(PROFILE);
  return {
    ...state,
    vetting: { ...state.vetting, completed: true, duelWon: true },
    currentOfficeId: 'civis',
    unlockedOfficeIds: ['aspirans', 'civis'],
    slaves: [
      {
        id: 'slave_test',
        name: 'Draven 1-1',
        gender: 'male',
        origin: 'Test',
        capturedCycle: 0,
        stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
        working: false,
        health: 85,
        workRate: 40,
        rations: 'full',
      },
    ],
  };
};

test('slaves work for income and cost food', () => {
  let state = withSlave();
  const idle = slaveIncome(state.slaves[0]);
  assert.equal(idle, 0, 'idle slave earns nothing');

  state = assignSlaveToWork(state, 'slave_test');
  assert.ok(state.slaves[0].working);
  assert.ok(slaveIncome(state.slaves[0]) > 0, 'working slave earns');
  assert.equal(slaveFoodCost(state.slaves[0]), 2, 'working slave eats 2 food');
});

test('discipline, sell, buy and kill slaves', () => {
  let state = withSlave();
  state = disciplineSlave(state, 'slave_test', 'work_harder');
  assert.ok(state.slaves[0].workRate > 40, 'worked harder');
  assert.ok(state.slaves[0].health < 85, 'overwork costs health');

  state = disciplineSlave(state, 'slave_test', 'eat_less');
  assert.equal(state.slaves[0].rations, 'reduced');

  const sold = sellSlave(state, 'slave_test');
  assert.equal(sold.ok, true);
  assert.equal(sold.state.slaves.length, 0);
  assert.ok(sold.state.dinarii > state.dinarii, 'sale yields DA');

  const bought = buySlave({ ...sold.state, dinarii: 1000 });
  assert.equal(bought.ok, true);
  assert.equal(bought.state.slaves.length, 1);

  const killed = killSlave(bought.state, bought.state.slaves[0].id);
  assert.equal(killed.slaves.length, 0, 'killed');
  assert.ok(killed.ethicalScore < bought.state.ethicalScore, 'killing stains the soul');
});

test('starving or overworking slaves makes them perish', () => {
  let state = withSlave();
  state = assignSlaveToWork(state, 'slave_test');
  state = disciplineSlave(state, 'slave_test', 'work_harder'); // workRate 60
  state = disciplineSlave(state, 'slave_test', 'work_harder'); // workRate 80 (overwork > 60)
  state = { ...state, foodStockpile: 0 };
  const stepped = stepSlaveEconomy(state);
  assert.ok(stepped.slaves[0].health < 80, 'overwork + starvation drains health');
});

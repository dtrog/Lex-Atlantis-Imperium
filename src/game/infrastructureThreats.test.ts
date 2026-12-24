// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  FORTIFY_COST_DA,
  FORTIFY_CYCLES,
  fortifyInfrastructure,
  stepInfrastructureThreats,
} from './infrastructureThreats';
import type { CampaignState, PowerPlant } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'logician' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const plant = (id: string, name: string): PowerPlant => ({
  id,
  name,
  tier: 1,
  output: 10,
  builtCycle: 0,
});

/**
 * A stable campaign fixture. Nations are neutralized by default so that threat
 * pressure is governed only by `oppositionPower` (70 => threatened). With
 * 0 hostile nations and opposition 70, the seeded rolls are: cycle 7 => sabotage
 * the second plant, cycle 3 => data-sanctuary breach, cycle 1 => no attack.
 */
const mkCampaign = (over: Partial<CampaignState> = {}): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    currentOfficeId: 'scientist',
    dinarii: 1000,
    cycle: 1,
    oppositionPower: 70,
    dominance: 50,
    energyStockpile: 60,
    powerPlants: [plant('plant_a', 'Helios Array'), plant('plant_b', 'Aurora Core')],
    nations: base.nations.map((nation) => ({ ...nation, stance: 'neutral' as const })),
    ...over,
  };
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the fortification contract constants are stable', () => {
  assert.equal(FORTIFY_COST_DA, 120);
  assert.equal(FORTIFY_CYCLES, 6);
}],
  ['an unthreatened imperium is left untouched (same state reference)', () => {
  const state = mkCampaign({ oppositionPower: 0 });
  const next = stepInfrastructureThreats(state);
  assert.equal(next, state);
}],
  ['a threatened imperium with no power plants can still have a sanctuary breached', () => {
  const state = mkCampaign({ cycle: 3, powerPlants: [] });
  const next = stepInfrastructureThreats(state);
  assert.notEqual(next, state, 'plantless campaigns are not immune to enemy operators');
  assert.equal(next.powerPlants.length, 0);
  assert.equal(next.energyStockpile, 40, 'the sanctuary breach drains 20 energy');
  assert.equal(next.dominance, 48);
  assert.match(next.markusBriefing, /sanctuary/i);
}],
  ['a threatened cycle that fails the attack roll is a no-op', () => {
  const state = mkCampaign({ cycle: 1 });
  const next = stepInfrastructureThreats(state);
  assert.equal(next, state, 'cycle 1 is a safe cycle for this seed');
}],
  ['hostile nations alone can trigger an attack at zero opposition', () => {
  const base = createInitialCampaign(PROFILE);
  assert.ok(base.nations.some((nation) => nation.stance === 'hostile'), 'fixture needs hostiles');

  let attacked: CampaignState | null = null;
  for (let cycle = 1; cycle <= 30 && !attacked; cycle += 1) {
    const state: CampaignState = {
      ...base,
      cycle,
      oppositionPower: 0,
      dominance: 50,
      energyStockpile: 60,
      powerPlants: [plant('plant_a', 'Helios Array'), plant('plant_b', 'Aurora Core')],
    };
    const next = stepInfrastructureThreats(state);
    if (next !== state) attacked = next;
  }

  assert.ok(attacked, 'hostile presence must eventually produce an infrastructure attack');
  const struck = attacked!.powerPlants.some((p) => p.sabotaged) || attacked!.energyStockpile < 60;
  assert.ok(struck, 'the attack must either sabotage a plant or drain energy');
  assert.ok(attacked!.markusBriefing.length > 0, 'an attack must be reported in the briefing');
}],
  ['sabotage marks exactly one plant, preserves the others, and does not mutate the input', () => {
  const state = mkCampaign({ cycle: 7 });
  const originalSecondPlant = state.powerPlants[1];
  const next = stepInfrastructureThreats(state);

  assert.notEqual(next, state);
  assert.equal(next.powerPlants.length, 2, 'no plants may be lost');
  assert.equal(next.powerPlants[0], state.powerPlants[0], 'unaffected plants keep their identity');
  assert.equal(next.powerPlants[1].sabotaged, true, 'the second plant is sabotaged on cycle 7');
  assert.equal(next.powerPlants[1].id, 'plant_b');
  assert.match(next.markusBriefing, /Aurora Core/);
  assert.match(next.markusBriefing, /output is halved/);

  assert.equal(state.powerPlants[1].sabotaged, undefined, 'the source state must not be mutated');
  assert.equal(state.powerPlants[1], originalSecondPlant);
}],
  ['a sabotage roll never strikes an already-sabotaged plant twice', () => {
  const state = mkCampaign({
    cycle: 7,
    energyStockpile: 60,
    dominance: 50,
    powerPlants: [
      { ...plant('plant_a', 'Helios Array'), sabotaged: true },
      { ...plant('plant_b', 'Aurora Core'), sabotaged: true },
    ],
  });
  const next = stepInfrastructureThreats(state);
  assert.equal(next.energyStockpile, 40, 'the raiders hit a data sanctuary instead');
  assert.equal(next.dominance, 48);
  assert.match(next.markusBriefing, /sanctuary/i);
}],
  ['a breached sanctuary drains at most 20 energy and lowers dominance by 2', () => {
  const state = mkCampaign({ cycle: 3, energyStockpile: 60, dominance: 50 });
  const next = stepInfrastructureThreats(state);

  assert.equal(next.energyStockpile, 40);
  assert.equal(next.dominance, 48);
  assert.match(next.markusBriefing, /20 energy lost/);
  assert.equal(next.powerPlants, state.powerPlants, 'a breach leaves the plants untouched');
  assert.equal(state.energyStockpile, 60, 'the source state must not be mutated');
}],
  ['breach loss is capped at the remaining stockpile', () => {
  const state = mkCampaign({ cycle: 3, energyStockpile: 5 });
  const next = stepInfrastructureThreats(state);

  assert.equal(next.energyStockpile, 0, 'energy may never go negative');
  assert.match(next.markusBriefing, /5 energy lost/);
}],
  ['dominance is clamped to zero on breach, never negative', () => {
  const state = mkCampaign({ cycle: 3, dominance: 1 });
  const next = stepInfrastructureThreats(state);

  assert.equal(next.dominance, 0);

  const alreadyZero = stepInfrastructureThreats(mkCampaign({ cycle: 3, dominance: 0 }));
  assert.equal(alreadyZero.dominance, 0);
}],
  ['fortification cycles tick down and suppress attacks', () => {
  const state = mkCampaign({ cycle: 7, infrastructureFortifiedCycles: 3 });
  const next = stepInfrastructureThreats(state);

  assert.equal(next.infrastructureFortifiedCycles, 2);
  assert.equal(next.powerPlants, state.powerPlants, 'plants are untouched while fortified');
  assert.equal(next.powerPlants[1].sabotaged, undefined, 'no sabotage occurs while fortified');
  assert.equal(next.markusBriefing, state.markusBriefing);

  // The shield ticks 3 -> 2 -> 1 -> 0; the step after expiry resumes normal
  // threat behaviour (cycle 7 => sabotage of the second plant).
  const second = stepInfrastructureThreats(next);
  const third = stepInfrastructureThreats(second);
  const resumed = stepInfrastructureThreats(third);
  assert.equal(third.infrastructureFortifiedCycles, 0);
  assert.equal(resumed.infrastructureFortifiedCycles, 0);
  assert.equal(resumed.powerPlants[1].sabotaged, true, 'attacks resume once the shield expires');
}],
  ['fortifyInfrastructure requires the Scientist office (or the Imperator)', () => {
  const denied = fortifyInfrastructure(mkCampaign({ currentOfficeId: 'civis' }));
  assert.equal(denied.ok, false);
  assert.equal(denied.state.currentOfficeId, 'civis');
  assert.match(denied.message, /scientist/);
  assert.equal(denied.state.dinarii, 1000, 'a denied action must not spend dinarii');

  const imperator = fortifyInfrastructure(mkCampaign({ currentOfficeId: 'imperator' }));
  assert.equal(imperator.ok, true);
}],
  ['fortifyInfrastructure rejects insufficient funds at the exact boundary', () => {
  const broke = fortifyInfrastructure(mkCampaign({ dinarii: FORTIFY_COST_DA - 1 }));
  assert.equal(broke.ok, false);
  assert.match(broke.message, new RegExp(String(FORTIFY_COST_DA)));
  assert.equal(broke.state.dinarii, FORTIFY_COST_DA - 1);

  const exact = fortifyInfrastructure(mkCampaign({ dinarii: FORTIFY_COST_DA }));
  assert.equal(exact.ok, true, 'exactly the cost is sufficient');
  assert.equal(exact.state.dinarii, 0);
}],
  ['fortifyInfrastructure spends dinarii, repairs sabotage, and raises the shield', () => {
  const state = mkCampaign({
    dinarii: 1000,
    powerPlants: [
      { ...plant('plant_a', 'Helios Array'), sabotaged: true },
      { ...plant('plant_b', 'Aurora Core'), sabotaged: true },
    ],
  });
  const result = fortifyInfrastructure(state);

  assert.equal(result.ok, true);
  assert.equal(result.state.dinarii, 1000 - FORTIFY_COST_DA);
  assert.equal(result.state.infrastructureFortifiedCycles, FORTIFY_CYCLES);
  assert.ok(result.state.powerPlants.every((p) => p.sabotaged === false), 'all sabotage is repaired');
  assert.match(result.state.markusBriefing, new RegExp(String(FORTIFY_CYCLES)));
  assert.match(result.message, /fortified/);

  assert.equal(state.dinarii, 1000, 'the source state must not be mutated');
  assert.ok(state.powerPlants.every((p) => p.sabotaged === true), 'source plants stay as they were');
}],
  ['fortifyInfrastructure works with an empty plant list', () => {
  const result = fortifyInfrastructure(mkCampaign({ powerPlants: [], dinarii: FORTIFY_COST_DA }));
  assert.equal(result.ok, true);
  assert.deepEqual(result.state.powerPlants, []);
  assert.equal(result.state.infrastructureFortifiedCycles, FORTIFY_CYCLES);
}],
  ['NaN guards: corrupt opposition or fortification counters do not crash or fake an attack', () => {
  const corruptOpposition = mkCampaign({ oppositionPower: Number.NaN });
  assert.equal(
    stepInfrastructureThreats(corruptOpposition),
    corruptOpposition,
    'NaN opposition must not count as high opposition'
  );

  const corruptFortification = mkCampaign({ cycle: 1, infrastructureFortifiedCycles: Number.NaN });
  assert.equal(
    stepInfrastructureThreats(corruptFortification),
    corruptFortification,
    'NaN fortification must behave as zero without crashing'
  );
}],
  ['a non-finite purse cannot mint a NaN fortification purchase', () => {
  const corrupt = mkCampaign({ dinarii: Number.NaN });
  const result = fortifyInfrastructure(corrupt);
  assert.equal(result.ok, false, 'the purchase is refused');
  assert.equal(result.state, corrupt, 'the refused action does not rewrite the ledger');
  assert.ok(Number.isNaN(result.state.dinarii), 'the corrupt purse is left untouched, not NaN-spent');
}],
  ['a sanctuary breach sanitizes a corrupt energy stockpile and dominance', () => {
  const state = mkCampaign({
    cycle: 3,
    energyStockpile: Number.NaN,
    dominance: Number.NaN,
  });
  const next = stepInfrastructureThreats(state);
  assert.equal(next.energyStockpile, 0, 'NaN energy is treated as an empty reserve');
  assert.equal(next.dominance, 0, 'NaN dominance is repaired before the -2 hit');
  assert.match(next.markusBriefing, /0 energy lost/);
}],
];


















test('infrastructureThreats.test.ts — 18 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'infrastructureThreats.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

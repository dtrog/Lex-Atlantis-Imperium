// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { applyZersetzung, psycheDisorder } from './propagandaEngine';
import {
  WUNDERWAFFEN_CATALOG,
  developWonderWeapon,
  deployWonderWeapon,
  enslaveInmate,
  experimentOnInmate,
  tortureInmate,
} from './psychwarEngine';
import { computeBrands } from './deedsEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const rich = (): CampaignState => ({ ...createInitialCampaign(PROFILE), dinarii: 20000, energyStockpile: 5000 });

// Wave 149 — the office Zersetzung now obeys the school's twice-a-cycle target
// cap: four time_is_a_circle hits must be spread over two cycles.
const strikeFourAcrossCycles = (start: CampaignState, agentId: string): CampaignState => {
  let state = start;
  for (let i = 0; i < 4; i += 1) {
    const res = applyZersetzung(state, agentId, 'agent', 'time_is_a_circle');
    assert.equal(res.ok, true, 'time_is_a_circle strike ' + (i + 1));
    state = res.state;
    if (i === 1) state = { ...state, cycle: state.cycle + 1 };
  }
  return state;
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['psyche maps to escalating mental disorders', () => {
  assert.equal(psycheDisorder(100), null);
  assert.equal(psycheDisorder(60), 'Paranoia');
  assert.equal(psycheDisorder(40), 'Paranoid delusions');
  assert.equal(psycheDisorder(20), 'Mental breakdown');
}],
  ['Zersetzung breaks a citizen and institutionalizes them', () => {
  let state = rich();
  state = { ...state, currentOfficeId: 'custos_umbrae' };
  const agent = state.autonomousAgents[0];
  assert.equal(state.asylumInmates.length, 0);

  // time_is_a_circle hits for 30 psyche; four strikes over two cycles break the mind.
  state = strikeFourAcrossCycles(state, agent.id);
  assert.equal(state.asylumInmates.length, 1, 'the broken citizen is institutionalized');
  assert.equal(state.autonomousAgents.some((a) => a.id === agent.id), false, 'removed from the polity');
  assert.equal(state.asylumInmates[0].disorder, 'Mental breakdown');
  assert.ok(computeBrands(state).includes('Zersetzer'));
}],
  ['inmates can be enslaved, tortured, or experimented upon', () => {
  let state = rich();
  state = { ...state, currentOfficeId: 'custos_umbrae' };
  const agent = state.autonomousAgents[0];
  state = strikeFourAcrossCycles(state, agent.id);
  const inmate = state.asylumInmates[0];

  // Enslaving requires the torturer's office.
  state = { ...state, currentOfficeId: 'torturer' };

  const enslaved = enslaveInmate(state, inmate.id);
  assert.equal(enslaved.ok, true);
  assert.equal(enslaved.state.slaves.length, state.slaves.length + 1);

  // Rehabilitating by torture is a Psychiatrist privilege.
  const deniedTorture = tortureInmate(state, inmate.id);
  assert.equal(deniedTorture.ok, false, 'torture requires the Psychiatrist office');
  const tortured = tortureInmate({ ...state, currentOfficeId: 'psychiatrist' }, inmate.id);
  assert.equal(tortured.ok, true);
  assert.ok(tortured.state.dinarii > state.dinarii, 'rehabilitation yields intel');

  // Experimentation requires the Psychiatrist office.
  const denied = experimentOnInmate(state, inmate.id);
  assert.equal(denied.ok, false, 'requires psychiatrist');
  const asPsych = experimentOnInmate({ ...state, currentOfficeId: 'psychiatrist', energyStockpile: 100 }, inmate.id);
  assert.equal(asPsych.ok, true);
  assert.ok(asPsych.state.energyStockpile > 100, 'experiment yields research energy');
}],
  ['an inmate cannot be tortured or experimented upon twice', () => {
  let state = rich();
  state = { ...state, currentOfficeId: 'custos_umbrae' };
  const agent = state.autonomousAgents[0];
  state = strikeFourAcrossCycles(state, agent.id);
  const inmate = state.asylumInmates[0];

  const first = tortureInmate({ ...state, currentOfficeId: 'psychiatrist' }, inmate.id);
  assert.equal(first.ok, true);
  const again = tortureInmate(first.state, inmate.id);
  assert.equal(again.ok, false, 'a tortured inmate cannot be tortured again');
  assert.equal(again.state.dinarii, first.state.dinarii, 'no repeat DA payout');

  const exp1 = experimentOnInmate({ ...state, currentOfficeId: 'psychiatrist', energyStockpile: 100 }, inmate.id);
  assert.equal(exp1.ok, true);
  const exp2 = experimentOnInmate(exp1.state, inmate.id);
  assert.equal(exp2.ok, false, 'an experimented inmate cannot be experimented again');
  assert.equal(exp2.state.energyStockpile, exp1.state.energyStockpile, 'no repeat energy payout');
}],
  ['torture and experimentation are tracked independently', () => {
  let state = rich();
  state = { ...state, currentOfficeId: 'custos_umbrae' };
  const agent = state.autonomousAgents[0];
  state = strikeFourAcrossCycles(state, agent.id);
  const inmate = state.asylumInmates[0];

  const tortured = tortureInmate({ ...state, currentOfficeId: 'psychiatrist' }, inmate.id);
  assert.equal(tortured.ok, true);

  // Experimenting on a tortured inmate is a distinct action and is allowed once.
  const experimented = experimentOnInmate(
    { ...tortured.state, currentOfficeId: 'psychiatrist', energyStockpile: 100 },
    inmate.id
  );
  assert.equal(experimented.ok, true);

  const tortureAgain = tortureInmate(experimented.state, inmate.id);
  assert.equal(tortureAgain.ok, false);
  assert.match(tortureAgain.message, /already been tortured/);

  const experimentAgain = experimentOnInmate(experimented.state, inmate.id);
  assert.equal(experimentAgain.ok, false);
  assert.match(experimentAgain.message, /already been experimented upon/);
}],
  ['Wunderwaffen can be developed and deployed', () => {
  let state = rich();
  state = { ...state, currentOfficeId: 'imperator' };
  const weapon = WUNDERWAFFEN_CATALOG[0]; // sonnengewehr, no tech gate
  const dev = developWonderWeapon(state, weapon.id);
  assert.equal(dev.ok, true);
  assert.ok(dev.state.wonderWeapons.includes(weapon.id));

  const nation = dev.state.nations.find((n) => n.stance !== 'subjugated')!;
  const dep = deployWonderWeapon(dev.state, weapon.id, nation.id);
  assert.equal(dep.ok, true);
  assert.ok(dep.state.deployedWonderWeapons.includes(weapon.id));
  assert.equal(dep.state.nations.find((n) => n.id === nation.id)!.stance, 'subjugated', 'sun gun subjugates');

  // A tech-gated weapon requires its technology.
  const gated = WUNDERWAFFEN_CATALOG.find((w) => w.requiresTech)!;
  const denied = developWonderWeapon(state, gated.id);
  assert.equal(denied.ok, false, 'requires technology');
}],
  ['the Wunderwaffen catalogue is a complete, branch-tagged tech pay-off', () => {
  assert.ok(WUNDERWAFFEN_CATALOG.length >= 10);
  const branches = new Set(WUNDERWAFFEN_CATALOG.map((w) => w.branch));
  for (const branch of ['solar', 'ballistic', 'bio', 'psych', 'void', 'chronal']) {
    assert.ok(branches.has(branch as never), 'missing branch ' + branch);
  }
  for (const weapon of WUNDERWAFFEN_CATALOG) {
    assert.ok(weapon.epithet.length > 0, weapon.id + ' needs an epithet');
    assert.ok(weapon.lore.length > 20, weapon.id + ' needs lore');
    assert.ok(weapon.effectLine.length > 10, weapon.id + ' needs an effect line');
    assert.ok(weapon.dominance > 0 && weapon.stability > 0);
    if (weapon.requiresTech) {
      assert.ok(WUNDERWAFFEN_CATALOG.some((w) => w.id === weapon.id));
    }
  }
}],
  ['late Wunderwaffen require converging tech lanes', () => {
  const base = createInitialCampaign(PROFILE);
  const rich: CampaignState = {
    ...base,
    currentOfficeId: 'imperator',
    dinarii: 99999,
    energyStockpile: 9999,
    researchedTechs: ['monstrum_forge'],
  };
  const denied = developWonderWeapon(rich, 'koloss_von_atlantis');
  assert.equal(denied.ok, false);
  assert.match(denied.message, /Apotheosis Engine/i);

  const converged: CampaignState = {
    ...rich,
    researchedTechs: ['monstrum_forge', 'apotheosis_engine'],
  };
  const allowed = developWonderWeapon(converged, 'koloss_von_atlantis');
  assert.equal(allowed.ok, true, allowed.message);
}],
  ['corrupted inmate records never mint NaN coin or research energy', () => {
  const base = createInitialCampaign(PROFILE);
  const corruptInmate = {
    id: 'inmate_corrupt',
    name: 'Broken Record',
    originKind: 'citizen' as const,
    originId: 'agent_corrupt',
    psyche: Number.NaN,
    disorder: 'Mental breakdown',
    criminalRecord: Number.NaN,
    institutionalized: true,
    enslaved: false,
    tortured: false,
    committedCycle: 1,
  };
  const state: CampaignState = {
    ...base,
    currentOfficeId: 'psychiatrist',
    dinarii: 500,
    energyStockpile: 100,
    asylumInmates: [corruptInmate],
  };

  const tortured = tortureInmate(state, corruptInmate.id);
  assert.equal(tortured.ok, true);
  assert.ok(Number.isFinite(tortured.state.dinarii), 'intel payout is finite');
  assert.ok(Number.isFinite(tortured.state.asylumInmates[0].psyche));
  assert.ok(Number.isFinite(tortured.state.asylumInmates[0].criminalRecord));

  const experimentState: CampaignState = {
    ...state,
    asylumInmates: [{ ...corruptInmate, experimented: false }],
  };
  const experimented = experimentOnInmate(experimentState, corruptInmate.id);
  assert.equal(experimented.ok, true);
  assert.ok(Number.isFinite(experimented.state.energyStockpile), 'research energy is finite');
  assert.ok(experimented.state.energyStockpile > 100);
}],
  ['unknown Wunderwaffen cannot be developed or deployed', () => {
  const base = createInitialCampaign(PROFILE);
  const rich: CampaignState = { ...base, currentOfficeId: 'imperator', dinarii: 5000, energyStockpile: 1000 };

  const dev = developWonderWeapon(rich, 'not_a_weapon');
  assert.equal(dev.ok, false);
  assert.match(dev.message, /Unknown Wunderwaffe/);

  const deployed = deployWonderWeapon(rich, 'not_a_weapon', rich.nations[0].id);
  assert.equal(deployed.ok, false);
  assert.match(deployed.message, /Unknown Wunderwaffe/);
}],
  ['a bio Wunderwaffe can feed the arena crowd', () => {
  const base = createInitialCampaign(PROFILE);
  const rich: CampaignState = {
    ...base,
    currentOfficeId: 'imperator',
    dinarii: 99999,
    energyStockpile: 9999,
    researchedTechs: ['monstrum_forge'],
    arenaRecord: { tournamentsHeld: 2, tournamentsWon: 1, spectacleHigh: 40, crowdFervor: 30 },
  };
  const developed = developWonderWeapon(rich, 'fleisch_garten');
  assert.equal(developed.ok, true, developed.message);
  const target = developed.state.nations.find((n) => n.stance !== 'subjugated')!;
  const deployed = deployWonderWeapon(developed.state, 'fleisch_garten', target.id);
  assert.equal(deployed.ok, true, deployed.message);
  assert.ok((deployed.state.arenaRecord?.crowdFervor ?? 0) > 30, 'flesh garden raises arena fervour');
  assert.notEqual(deployed.state.nations.find((n) => n.id === target.id)!.stance, 'subjugated');
}],
];











test('psychwarEngine.test.ts — 11 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'psychwarEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

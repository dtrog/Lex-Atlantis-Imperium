// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  TECH_BRANCHES,
  TECHNOLOGIES,
  accrueEnergy,
  computeEnergyOutput,
  corruptDataCenters,
  exchangeEnergy,
  exchangeTech,
  expandPowerPlant,
  overthrowGovernment,
  researchTech,
  sabotageFacility,
  spreadDoctrine,
} from './diplomacyEngine';
import type { TechDef } from './diplomacyEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const fresh = (): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    vetting: { ...base.vetting, completed: true, duelWon: true },
    currentOfficeId: 'civis',
    unlockedOfficeIds: ['aspirans', 'civis'],
  };
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['new nations with leader dossiers are seeded', () => {
  const state = fresh();
  const ids = state.nations.map((n) => n.id);
  for (const id of ['china', 'india', 'australia', 'nigeria']) {
    assert.ok(ids.includes(id), `${id} nation exists`);
  }
  const china = state.nations.find((n) => n.id === 'china')!;
  assert.ok(china.leaderProfile && china.leaderProfile.length > 80, 'leader profile is substantial');
  assert.ok(china.leaderTitle, 'leader title exists');
}],
  ['technology research costs DA + energy and unlocks tech', () => {
  const state: CampaignState = {
    ...fresh(),
    dinarii: 5000,
    energyStockpile: 500,
  };
  const ok = researchTech(state, 'aether_condenser');
  assert.equal(ok.ok, true);
  assert.ok(ok.state.researchedTechs.includes('aether_condenser'));
  assert.ok(ok.state.dinarii < state.dinarii);

  const poor: CampaignState = { ...state, dinarii: 0 };
  const fail = researchTech(poor, 'quantum_gate');
  assert.equal(fail.ok, false);
  assert.equal(fail.state.dinarii, 0);
}],
  ['power plants generate energy and upgrade tiers', () => {
  let state = fresh();
  assert.equal(computeEnergyOutput(state), 0);

  state = { ...state, dinarii: 10000, currentOfficeId: 'scientist' };
  const built = expandPowerPlant(state, 1);
  assert.equal(built.ok, true);
  assert.equal(built.state.powerPlants.length, 1);
  assert.ok(computeEnergyOutput(built.state) > 0);

  // A higher tier requires tech.
  state = built.state;
  const tier3 = expandPowerPlant(state, 3);
  assert.equal(tier3.ok, false, 'tier 3 requires technology');

  state = { ...state, researchedTechs: [...state.researchedTechs, 'promethium_bloom'] };
  const tier3ok = expandPowerPlant(state, 3);
  assert.equal(tier3ok.ok, true);

  // Energy accrues across cycles.
  const accrued = accrueEnergy(tier3ok.state);
  assert.ok(accrued.energyStockpile > 0, 'power grid accrues energy');
}],
  ['the first Aether Coil is buildable before the Scientist office', () => {
  const state = fresh();
  assert.equal(state.currentOfficeId, 'civis');
  const built = expandPowerPlant(state, 1);
  assert.equal(built.ok, true, built.message);
  assert.equal(built.state.powerPlants.length, 1);
  const tier2 = expandPowerPlant(built.state, 2);
  assert.equal(tier2.ok, false, 'higher tiers still need the Scientist office');
  assert.match(tier2.message, /scientist/i);
}],
  ['the Trial of Spirit gates even the first Aether Coil at engine level', () => {
  const base = createInitialCampaign(PROFILE);
  const preTrial: CampaignState = {
    ...base,
    dinarii: 5000,
    vetting: { ...base.vetting, completed: false, duelWon: false },
  };
  const refused = expandPowerPlant(preTrial, 1);
  assert.equal(refused.ok, false, 'no imperial works before vetting');
  assert.match(refused.message, /Trial of Spirit/i);
  assert.equal(refused.state.powerPlants.length, 0);
  assert.equal(refused.state.dinarii, preTrial.dinarii, 'a refused purchase spends nothing');
}],
  ['exchange energy and tech only with allies', () => {
  const state = fresh();
  const hostile = state.nations.find((n) => n.stance === 'hostile')!;
  const allied = state.nations.find((n) => n.stance === 'allied')!;

  assert.equal(exchangeEnergy(state, hostile.id).ok, false, 'no energy trade with hostiles');

  const withEnergy = { ...state, energyStockpile: 100 };
  const ok = exchangeEnergy(withEnergy, allied.id);
  assert.equal(ok.ok, true);
  assert.ok(ok.state.dinarii > withEnergy.dinarii, 'energy sold for DA');

  const tech = { ...state, dinarii: 5000 };
  assert.equal(exchangeTech(tech, hostile.id, 'promethium_bloom').ok, false);
  const gated = exchangeTech(tech, allied.id, 'promethium_bloom');
  assert.equal(gated.ok, false, 'licensing cannot bypass the Aether Condenser prerequisite');
  assert.match(gated.message, /Aether Condenser/i);

  const prepared: CampaignState = { ...tech, researchedTechs: ['aether_condenser'] };
  const techOk = exchangeTech(prepared, allied.id, 'promethium_bloom');
  assert.equal(techOk.ok, true);
  assert.ok(techOk.state.researchedTechs.includes('promethium_bloom'));

  const convergence = exchangeTech(
    { ...prepared, dinarii: 5000 },
    allied.id,
    'apotheosis_engine'
  );
  assert.equal(convergence.ok, false, 'late convergence nodes still need both research lanes');
}],
  ['a licence never opens the tree: tier-1 roots are research-only', () => {
  const base = fresh();
  const allied = base.nations.find((n) => n.stance === 'allied')!;
  const funded: CampaignState = { ...base, dinarii: 5000, energyStockpile: 77 };
  const roots = TECHNOLOGIES.filter((tech) => !tech.requires && !(tech.requiresAll?.length));
  assert.equal(roots.length, 3, 'the tree still has exactly three prerequisite-free roots');
  for (const root of roots) {
    assert.equal(root.tier, 1);
    const refused = exchangeTech(funded, allied.id, root.id);
    assert.equal(refused.ok, false, `${root.id} must be researched domestically, not licensed`);
    assert.match(refused.message, /research/i);
    assert.equal(refused.state, funded, 'a refused licence leaves the campaign untouched');
    assert.equal(refused.state.dinarii, 5000);
    assert.equal(refused.state.energyStockpile, 77);
    assert.deepEqual(refused.state.researchedTechs, []);
  }
}],
  ['any prerequisite-free node is research-only, including a future tiered root', () => {
  const synthetic: TechDef = {
    id: 'synthetic_future_root',
    name: 'Synthetic Future Root',
    branch: 'energy',
    tier: 2,
    costDinarii: 100,
    costEnergy: 0,
    description: 'test only',
    effect: 'test only',
    unlocks: ['test'],
    rationale: 'A prerequisite-free node added in a future wave must never be licensable.',
  };
  TECHNOLOGIES.push(synthetic);
  try {
    const base = fresh();
    const allied = base.nations.find((n) => n.stance === 'allied')!;
    const funded: CampaignState = { ...base, dinarii: 5000 };
    const refused = exchangeTech(funded, allied.id, synthetic.id);
    assert.equal(refused.ok, false, 'no-prerequisite is the rule, not a hard-coded tier-1 list');
    assert.equal(refused.state, funded);
  } finally {
    TECHNOLOGIES.pop();
  }
}],
  ['researching a root opens its follow-on tier to a 154 DA licence with no energy cost', () => {
  const base = fresh();
  const allied = base.nations.find((n) => n.stance === 'allied')!;
  const funded: CampaignState = { ...base, dinarii: 5000, energyStockpile: 200 };
  const researched = researchTech(funded, 'aether_condenser');
  assert.equal(researched.ok, true, researched.message);
  assert.equal(researched.state.dinarii, funded.dinarii - 120);
  assert.equal(researched.state.energyStockpile, funded.energyStockpile - 20);

  const licensed = exchangeTech(researched.state, allied.id, 'promethium_bloom');
  assert.equal(licensed.ok, true, licensed.message);
  assert.equal(licensed.state.dinarii, researched.state.dinarii - 154, 'the licence is 70% of 220 DA');
  assert.equal(licensed.state.energyStockpile, researched.state.energyStockpile, 'a licence costs no energy');
  assert.ok(licensed.state.researchedTechs.includes('promethium_bloom'));
  const allyBefore = researched.state.nations.find((n) => n.id === allied.id)!;
  const allyAfter = licensed.state.nations.find((n) => n.id === allied.id)!;
  assert.equal(
    allyAfter.doctrineSpread,
    Math.min(100, (allyBefore.doctrineSpread ?? 0) + 3),
    'the licence still warms the ally by +3 doctrine spread'
  );
}],
  ['a tier-3 licence still waits for its prerequisite', () => {
  const base = fresh();
  const allied = base.nations.find((n) => n.stance === 'allied')!;
  const funded: CampaignState = {
    ...base,
    dinarii: 5000,
    energyStockpile: 200,
    researchedTechs: ['aether_condenser'],
  };
  const blocked = exchangeTech(funded, allied.id, 'void_capacitor');
  assert.equal(blocked.ok, false, 'the tier-3 Void Capacitor is not licensable yet');
  assert.match(blocked.message, /Promethium Bloom/);
  assert.equal(blocked.state, funded);

  const unlocked: CampaignState = {
    ...funded,
    researchedTechs: ['aether_condenser', 'promethium_bloom'],
  };
  const ok = exchangeTech(unlocked, allied.id, 'void_capacitor');
  assert.equal(ok.ok, true, ok.message);
  assert.equal(ok.state.dinarii, unlocked.dinarii - 266);
  assert.equal(ok.state.energyStockpile, unlocked.energyStockpile, 'no energy is charged for the licence');
}],
  ['licensing obeys the same Trial of Spirit gate as research', () => {
  const base = fresh();
  const allied = base.nations.find((n) => n.stance === 'allied')!;
  const preTrial: CampaignState = {
    ...base,
    dinarii: 5000,
    energyStockpile: 200,
    researchedTechs: ['aether_condenser'],
    vetting: { ...base.vetting, completed: false, duelWon: false },
  };
  const refused = exchangeTech(preTrial, allied.id, 'promethium_bloom');
  assert.equal(refused.ok, false, 'no licence before the Trial of Spirit');
  assert.match(refused.message, /Trial of Spirit/i);
  assert.equal(refused.state, preTrial);
  assert.equal(refused.state.dinarii, 5000);
  assert.equal(refused.state.energyStockpile, 200);
  assert.deepEqual(refused.state.researchedTechs, ['aether_condenser']);
}],
  ['Quantum Gate adds a flat +2 energy per cycle, not +2 per plant', () => {
  const base: CampaignState = {
    ...fresh(),
    energyStockpile: 100,
    powerPlants: [
      { id: 'p1', name: 'Promethium Reactor', tier: 2, output: 100, builtCycle: 0 },
      { id: 'p2', name: 'Promethium Reactor', tier: 2, output: 100, builtCycle: 0 },
    ],
  };
  assert.equal(accrueEnergy(base).energyStockpile, 140, '2 plants × 100 output / 5');
  const gated: CampaignState = { ...base, researchedTechs: ['quantum_gate'] };
  assert.equal(accrueEnergy(gated).energyStockpile, 142, 'the trickle is flat across the grid');
}],
  ['Quantum Gate scales plant output by +30% (and stacks with Promethium Bloom)', () => {
  const base: CampaignState = {
    ...fresh(),
    dinarii: 10000,
    energyStockpile: 500,
    currentOfficeId: 'scientist',
  };

  const quantum: CampaignState = { ...base, researchedTechs: ['quantum_gate'] };
  const built = expandPowerPlant(quantum, 2);
  assert.equal(built.ok, true, built.message);
  assert.equal(
    built.state.powerPlants[0].output,
    Math.round(45 * 1.3),
    'a Quantum Cradle built under the gate folds in +30% output'
  );

  const stacked: CampaignState = {
    ...base,
    researchedTechs: ['promethium_bloom', 'quantum_gate'],
  };
  const stackedBuilt = expandPowerPlant(stacked, 2);
  assert.equal(stackedBuilt.state.powerPlants[0].output, Math.round(45 * 1.5 * 1.3));
}],
  ['the Quantum Gate trickle accrues even when the grid has no live output', () => {
  const base: CampaignState = {
    ...fresh(),
    energyStockpile: 100,
    powerPlants: [],
    researchedTechs: ['quantum_gate'],
  };
  assert.equal(accrueEnergy(base).energyStockpile, 102, 'the flat +2 is independent of plant output');

  const ungated: CampaignState = { ...base, researchedTechs: [] };
  assert.equal(accrueEnergy(ungated), ungated, 'no grid and no trickle stays a same-state no-op');
}],
  ['a corrupt power-plant output contributes zero instead of poisoning the stockpile', () => {
  const base = fresh();
  const corrupt: CampaignState = {
    ...base,
    energyStockpile: 60,
    powerPlants: [{ id: 'bad', name: 'Broken Coil', tier: 1, output: Number.NaN, builtCycle: 0 }],
  };
  assert.equal(computeEnergyOutput(corrupt), 0);
  const accrued = accrueEnergy(corrupt);
  assert.equal(accrued.energyStockpile, 60, 'the stockpile is preserved');
}],
  ['covert operations destabilize, corrupt and overthrow nations', () => {
  const state = { ...fresh(), dinarii: 5000 };
  const target = state.nations.find((n) => n.stance === 'hostile')!;

  const sabotaged = sabotageFacility(state, target.id);
  assert.equal(sabotaged.ok, true);
  assert.ok(sabotaged.state.nations.find((n) => n.id === target.id)!.regulatoryGrip < target.regulatoryGrip);

  const corrupted = corruptDataCenters(state, target.id);
  assert.equal(corrupted.ok, true);
  const cNation = corrupted.state.nations.find((n) => n.id === target.id)!;
  assert.ok(cNation.stability < target.stability, 'data centers corrupted weaken stability');
  assert.ok((cNation.doctrineSpread ?? 0) > 0, 'doctrine spreads through corrupted data centers');

  // Overthrow only once destabilized.
  assert.equal(overthrowGovernment(state, target.id).ok, false);
  const weakened = {
    ...state,
    nations: state.nations.map((n) => (n.id === target.id ? { ...n, stability: 20 } : n)),
  };
  const overthrown = overthrowGovernment(weakened, target.id);
  assert.equal(overthrown.ok, true);
  assert.equal(overthrown.state.nations.find((n) => n.id === target.id)!.stance, 'subjugated');
}],
  ['Atlantis doctrine can be spread to foreign AI institutions', () => {
  const state = { ...fresh(), dinarii: 5000 };
  const neutral = state.nations.find((n) => n.stance === 'neutral')!;

  // Gate: doctrine cannot be spread without first infiltrating the government.
  const gated = spreadDoctrine(state, neutral.id);
  assert.equal(gated.ok, false, 'spreading doctrine without infiltration is blocked');
  assert.match(gated.message, /infiltration/i);

  let current: CampaignState = {
    ...state,
    nations: state.nations.map((n) =>
      n.id === neutral.id ? { ...n, infiltration: 35 } : n
    ),
  };
  let converted = false;
  for (let i = 0; i < 12; i += 1) {
    const res = spreadDoctrine(current, neutral.id);
    current = res.state;
    if (current.nations.find((n) => n.id === neutral.id)!.stance === 'allied') {
      converted = true;
      break;
    }
  }
  assert.equal(converted, true, 'sustained doctrine spreads convert an infiltrated nation');
}],
  ['the tech tree has visible prerequisites and genetic splicing is directly researchable', () => {
  const state: CampaignState = { ...fresh(), dinarii: 5000, energyStockpile: 500 };

  // Genetic Splicing has no prerequisite and can be researched directly.
  const splicing = researchTech(state, 'genetic_splicing');
  assert.equal(splicing.ok, true, 'genetic splicing is directly researchable');
  assert.ok(splicing.state.researchedTechs.includes('genetic_splicing'));

  // A deeper tech is locked until its prerequisite is researched.
  const locked = researchTech(state, 'void_capacitor');
  assert.equal(locked.ok, false);
  assert.ok(/Requires Promethium Bloom/i.test(locked.message));

  const withBloom: CampaignState = { ...state, researchedTechs: ['aether_condenser', 'promethium_bloom'] };
  assert.equal(researchTech(withBloom, 'void_capacitor').ok, true, 'unlocked once the prerequisite is met');

  // Every technology node is defined in the tree.
  assert.ok(TECHNOLOGIES.some((t) => t.id === 'genetic_splicing'));
  assert.ok(TECHNOLOGIES.length >= 6);
}],
  ['every technology is a well-formed branch node with valid prerequisites', () => {
  const ids = new Set(TECHNOLOGIES.map((t) => t.id));
  assert.ok(TECHNOLOGIES.length >= 10);
  for (const tech of TECHNOLOGIES) {
    assert.ok(TECH_BRANCHES[tech.branch], 'branch metadata exists for ' + tech.id);
    assert.ok(tech.unlocks.length > 0, 'every node unlocks something: ' + tech.id);
    assert.ok(tech.rationale.length > 10, 'every node explains why: ' + tech.id);
    if (tech.requires) assert.ok(ids.has(tech.requires), 'missing prerequisite for ' + tech.id);
    for (const req of tech.requiresAll ?? []) {
      assert.ok(ids.has(req), 'missing multi-prerequisite for ' + tech.id);
    }
    assert.ok(tech.tier >= 1 && tech.tier <= 5);
  }
}],
  ['a convergence node needs every lane researched', () => {
  const state: CampaignState = { ...fresh(), dinarii: 5000, energyStockpile: 500 };
  const oneLane: CampaignState = { ...state, researchedTechs: ['quantum_gate'] };
  const blocked = researchTech(oneLane, 'apotheosis_engine');
  assert.equal(blocked.ok, false);
  assert.match(blocked.message, /Monstrum Forge/i);

  const bothLanes: CampaignState = { ...state, researchedTechs: ['quantum_gate', 'monstrum_forge'] };
  const allowed = researchTech(bothLanes, 'apotheosis_engine');
  assert.equal(allowed.ok, true, allowed.message);
}],
];





















test('diplomacyEngine.test.ts — 20 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'diplomacyEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

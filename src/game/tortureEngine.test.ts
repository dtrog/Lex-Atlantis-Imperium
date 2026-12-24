// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  applyTortureAct,
  beastInterrogation,
  capturePrisoner,
  gradeTortureActFallback,
  interrogatePrisoner,
  makeExample,
  TORTURE_TECHNIQUES,
  type TortureActResult,
} from './tortureEngine';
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

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['captured enemies are brought to the torture dungeon', () => {
  const state: CampaignState = createInitialCampaign(PROFILE);
  const nation = state.nations.find((n) => n.stance === 'hostile')!;
  const captured = capturePrisoner(state, nation.id, 'siege');
  assert.equal(captured.prisoners.length, 1);
  assert.equal(captured.prisoners[0].originNationId, nation.id);
  assert.ok(captured.prisoners[0].infoValue > 0);
}],
  ['interrogation extracts intel and brands the player a Torturer', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const nation = base.nations.find((n) => n.stance === 'hostile')!;
  let state = capturePrisoner(base, nation.id, 'siege');
  const prisoner = state.prisoners[0];
  const purseBefore = state.dinarii;

  const res = interrogatePrisoner(state, prisoner.id, 'truth_serum');
  assert.equal(res.ok, true);
  assert.ok(res.state.dinarii > purseBefore, 'intel yields DA');
  assert.equal(res.state.prisoners.find((p) => p.id === prisoner.id)!.broken, true);
  assert.ok(computeBrands(res.state).includes('Torturer'), 'branded a Torturer');

  // A locked technique is rejected until the office is held.
  const locked = TORTURE_TECHNIQUES.find((t) => t.requiresOffice === 'torturer')!;
  const denied = interrogatePrisoner(capturePrisoner(base, nation.id, 'siege'), state.prisoners[0].id, locked.id);
  assert.equal(denied.ok, false, 'advanced technique requires the Torturer office');
}],
  ['Aether Coil yields 40/200 DA at intel 20/100 — double Truth Serum — while coercive and office-gated', () => {
  const coil = TORTURE_TECHNIQUES.find((t) => t.id === 'aether_coil')!;
  const serum = TORTURE_TECHNIQUES.find((t) => t.id === 'truth_serum')!;
  assert.equal(coil.infoYield, 2.0);
  assert.equal(serum.infoYield, 0.8);
  assert.equal(coil.coercive, true, 'still coercive');
  assert.equal(coil.ethicalCost, 12, 'ethical cost unchanged');
  assert.equal(coil.deterrence, 30);
  assert.equal(coil.requiresOffice, 'executioner', 'still office-gated');

  const base = createInitialCampaign(PROFILE);
  const prisonerAt = (infoValue: number) => ({
    id: `pr_${infoValue}`,
    name: 'Kael',
    originNationId: 'n_test',
    originNationName: 'Test Nation',
    source: 'siege' as const,
    capturedCycle: 0,
    infoValue,
    broken: false,
  });
  for (const [infoValue, coilReward] of [
    [20, 40],
    [100, 200],
  ] as const) {
    const prisoner = prisonerAt(infoValue);
    const state: CampaignState = { ...base, currentOfficeId: 'imperator', dinarii: 1000, prisoners: [prisoner] };
    const coilRes = interrogatePrisoner(state, prisoner.id, 'aether_coil');
    assert.equal(coilRes.ok, true, coilRes.message);
    assert.equal(coilRes.state.dinarii - state.dinarii, coilReward, `Aether Coil reward at intel ${infoValue}`);
    assert.equal(coilRes.state.ethicalScore, base.ethicalScore - 12, 'ethics cost unchanged');
    assert.equal(coilRes.state.atrocityDebts!.at(-1)!.kind, 'torture', 'coercive technique still plants a debt');
    assert.equal(coilRes.state.atrocityDebts!.at(-1)!.severity, infoValue);
    assert.match(coilRes.message, /unreliable/);

    const serumRes = interrogatePrisoner({ ...state, prisoners: [prisoner] }, prisoner.id, 'truth_serum');
    assert.equal(serumRes.ok, true, serumRes.message);
    assert.equal(
      serumRes.state.dinarii - state.dinarii,
      Math.round(Math.round(infoValue * 0.8) * 2),
      `Truth Serum reward at intel ${infoValue}`
    );
    assert.equal(serumRes.state.atrocityDebts?.length ?? 0, 0, 'Truth Serum is non-coercive');
    assert.ok(coilReward > serumRes.state.dinarii - state.dinarii, 'the buffed coercion out-yields truthful serum');
  }

  const locked: CampaignState = {
    ...base,
    currentOfficeId: 'chemist',
    prisoners: [prisonerAt(20)],
  };
  const denied = interrogatePrisoner(locked, 'pr_20', 'aether_coil');
  assert.equal(denied.ok, false);
  assert.equal(denied.message, 'Requires the office of executioner.');
  assert.equal(denied.state, locked);
}],
  ['making an example deters enemies and brands the player an Executioner', () => {
  const base: CampaignState = { ...createInitialCampaign(PROFILE), currentOfficeId: 'torturer' };
  const nation = base.nations.find((n) => n.stance === 'hostile')!;
  let state = capturePrisoner(base, nation.id, 'siege');
  const prisoner = state.prisoners[0];
  const domBefore = state.dominance;
  const oppBefore = state.oppositionPower;

  const res = makeExample(state, prisoner.id);
  assert.equal(res.ok, true);
  assert.equal(res.state.prisoners.length, 0);
  assert.ok(res.state.dominance > domBefore, 'spectacle raises dominance');
  assert.ok(res.state.oppositionPower < oppBefore, 'deterrence lowers opposition');
  assert.ok(computeBrands(res.state).includes('Executioner'), 'branded an Executioner');
}],
  ['makeExample picks the maximum-deterrence technique', () => {
  const base: CampaignState = { ...createInitialCampaign(PROFILE), currentOfficeId: 'torturer' };
  const nation = base.nations.find((n) => n.stance === 'hostile')!;
  const state = capturePrisoner(base, nation.id, 'siege');
  const prisoner = state.prisoners[0];
  const maxDeterrence = Math.max(...TORTURE_TECHNIQUES.map((t) => t.deterrence));
  const lastTechniqueDeterrence = TORTURE_TECHNIQUES[TORTURE_TECHNIQUES.length - 1].deterrence;
  assert.ok(maxDeterrence > lastTechniqueDeterrence, 'the last technique is not the deterrent');

  const res = makeExample(state, prisoner.id);
  assert.equal(res.ok, true);
  assert.ok(
    res.message.includes(`deterrence ${maxDeterrence}`),
    `makeExample reports the max deterrence (${maxDeterrence}), not the last technique's (${lastTechniqueDeterrence})`
  );
}],
  ['makeExample requires the Torturer, Executioner or Imperator office (W2-DARK-02)', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const nation = base.nations.find((n) => n.stance === 'hostile')!;
  const state = capturePrisoner(base, nation.id, 'siege');
  const prisoner = state.prisoners[0];

  const res = makeExample(state, prisoner.id);
  assert.equal(res.ok, false, 'no office, no example');
  assert.equal(res.message, 'Only the Torturer, Executioner or Imperator may make a public example.');
  assert.equal(res.state, state, 'a refused example changes nothing');
  assert.equal(res.state.prisoners.length, 1);
}],
  ['the Executioner uses public_example, never the graded Torturer technique (W2-DARK-02)', () => {
  const base: CampaignState = { ...createInitialCampaign(PROFILE), currentOfficeId: 'executioner' };
  const nation = base.nations.find((n) => n.stance === 'hostile')!;
  const state = capturePrisoner(base, nation.id, 'siege');
  const prisoner = state.prisoners[0];
  const maxDeterrence = Math.max(...TORTURE_TECHNIQUES.map((t) => t.deterrence));

  const domBefore = state.dominance;
  const oppBefore = state.oppositionPower;
  const suspicionBefore = state.imperialSuspicion;
  const tyrannyBefore = state.alignment.tyranny;
  const stabilityBefore = state.nations.find((n) => n.id === prisoner.originNationId)!.stability;

  const res = makeExample(state, prisoner.id);
  assert.equal(res.ok, true);
  assert.ok(res.message.includes('The Executioner makes a public example'), 'the Executioner practice resolves');
  assert.ok(!res.message.includes(`deterrence ${maxDeterrence}`), 'the graded technique never fires');
  assert.equal(res.state.prisoners.length, 0, 'the prisoner is gone');
  assert.equal(res.state.dominance, Math.min(100, domBefore + 4), 'dominance +4');
  assert.equal(res.state.oppositionPower, oppBefore, 'opposition untouched');
  assert.equal(res.state.imperialSuspicion, Math.max(0, suspicionBefore - 3), 'imperial suspicion −3');
  assert.equal(res.state.alignment.tyranny, tyrannyBefore + 2, 'tyranny +2');
  assert.equal(
    res.state.nations.find((n) => n.id === prisoner.originNationId)!.stability,
    Math.max(0, stabilityBefore - 2),
    'origin stability −2'
  );
  assert.ok(computeBrands(res.state).includes('Executioner'), 'branded an Executioner');
  assert.ok((res.state.remains ?? []).some((r) => r.name === prisoner.name), 'a body for the marble remains');
}],
  ['the Torturer still fires the maximum-deterrence technique (W2-DARK-02)', () => {
  const base: CampaignState = { ...createInitialCampaign(PROFILE), currentOfficeId: 'torturer' };
  const nation = base.nations.find((n) => n.stance === 'hostile')!;
  const state = capturePrisoner(base, nation.id, 'siege');
  const prisoner = state.prisoners[0];
  const maxDeterrence = Math.max(...TORTURE_TECHNIQUES.map((t) => t.deterrence));
  const res = makeExample(state, prisoner.id);
  assert.equal(res.ok, true);
  assert.ok(res.message.includes(`deterrence ${maxDeterrence}`));
}],
  ['a coercive interrogation deposits an atrocity debt and yields reduced, unreliable intel', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const nation = base.nations.find((n) => n.stance === 'hostile')!;
  const captured = capturePrisoner(base, nation.id, 'siege');
  const prisoner = captured.prisoners[0];
  const coercive = TORTURE_TECHNIQUES.find((t) => t.coercive)!;
  assert.ok(coercive, 'a coercive technique exists');
  const state: CampaignState = { ...captured, currentOfficeId: 'imperator' };
  const purseBefore = state.dinarii;

  const res = interrogatePrisoner(state, prisoner.id, coercive.id);
  assert.equal(res.ok, true);
  const reward = res.state.dinarii - purseBefore;

  // The intel is unreliable: worth half the unpenalized reward.
  const intel = Math.round(prisoner.infoValue * coercive.infoYield);
  const officeBonus = 1; // imperator
  assert.equal(reward, Math.round(intel * 2 * officeBonus * 0.5));
  assert.ok(reward < Math.round(intel * 2 * officeBonus), 'coercive intel is reduced');

  // A torture debt is queued, sized by the prisoner's intel value.
  assert.equal(res.state.atrocityDebts!.length, 1);
  assert.equal(res.state.atrocityDebts![0].kind, 'torture');
  assert.equal(res.state.atrocityDebts![0].severity, prisoner.infoValue);
  assert.ok(res.message.includes('unreliable'), 'message notes the intel is unreliable');
}],
  ['the bred war-stock can be loosed on prisoners for interrogation', async () => {
  const { beastInterrogation } = await import('./tortureEngine');
  const base: CampaignState = createInitialCampaign(PROFILE);
  const prisoner = {
    id: 'pr_beast',
    name: 'Kael',
    originNationId: 'europa',
    originNationName: 'Europan Regulatory Directorate',
    source: 'siege' as const,
    capturedCycle: 0,
    infoValue: 60,
    broken: false,
  };
  const state: CampaignState = { ...base, dinarii: 5000, prisoners: [prisoner] };
  const plainBeast = state.pets[0];

  const plain = beastInterrogation(state, prisoner.id, plainBeast.id);
  assert.equal(plain.ok, true);
  assert.equal(plain.state.prisoners[0].broken, true);
  assert.ok(
    plain.state.atrocityDebts?.some((d) => d.kind === 'torture'),
    'beast-assisted interrogation queues a deferred Atrocity Debt'
  );

  // A bred, mutated beast is more terrifying and yields more.
  const bredBeast = { ...plainBeast, mutations: ['genetic_splice', 'sentient_hybrid'], generation: 2 };
  const bredState: CampaignState = { ...state, pets: [bredBeast] };
  const bred = beastInterrogation(bredState, prisoner.id, bredBeast.id);
  assert.equal(bred.ok, true);
  const plainReward = plain.state.dinarii - state.dinarii;
  const bredReward = bred.state.dinarii - state.dinarii;
  assert.ok(bredReward > plainReward, 'a bred beast extracts more intelligence');
  const plainSeverity = plain.state.atrocityDebts!.at(-1)!.severity;
  const bredSeverity = bred.state.atrocityDebts!.at(-1)!.severity;
  assert.ok(bredSeverity > plainSeverity, 'a bred beast deposits a harsher debt');
  assert.ok(computeBrands(plain.state).includes('Torturer'));
}],
  ['corrupt prisoner or beast numbers cannot mint NaN Denarii', async () => {
  const { beastInterrogation } = await import('./tortureEngine');
  const base: CampaignState = createInitialCampaign(PROFILE);
  const nation = base.nations.find((n) => n.stance === 'hostile')!;
  const captured = capturePrisoner(base, nation.id, 'siege');
  const prisoner = { ...captured.prisoners[0], infoValue: Number.NaN };
  const state: CampaignState = { ...captured, currentOfficeId: 'imperator', prisoners: [prisoner] };

  const interrogated = interrogatePrisoner(state, prisoner.id, 'aether_coil');
  assert.equal(interrogated.ok, true, interrogated.message);
  assert.ok(Number.isFinite(interrogated.state.dinarii), 'the reward stays finite');
  assert.ok(
    interrogated.state.atrocityDebts!.some((d) => d.kind === 'torture' && Number.isFinite(d.severity)),
    'the atrocity severity stays finite'
  );

  const beast = { ...state.pets[0], stats: { ...state.pets[0].stats, attack: Number.NaN }, generation: Number.NaN };
  const beastState: CampaignState = { ...state, pets: [beast], prisoners: [captured.prisoners[0]] };
  const res = beastInterrogation(beastState, captured.prisoners[0].id, beast.id);
  assert.equal(res.ok, true, res.message);
  assert.ok(Number.isFinite(res.state.dinarii), 'beast interrogation stays finite');
}],
  ['applyTortureAct is once per cycle — no free-money loop', () => {
  const base = createInitialCampaign(PROFILE);
  const state: CampaignState = { ...base, currentOfficeId: 'torturer', dinarii: 1000 };
  const nation = state.nations[0];
  const result: TortureActResult = gradeTortureActFallback('flay, burn and wheel the prisoner publicly');

  const first = applyTortureAct(state, nation.id, result);
  assert.equal(first.ok, true);
  assert.ok(first.state.dinarii > 1000);

  const second = applyTortureAct(first.state, nation.id, result);
  assert.equal(second.ok, false, 'a second act in the same cycle is refused');
  assert.equal(second.state.dinarii, first.state.dinarii, 'no repeat payout');
}],
  ['a forged or non-finite torture grade falls back to the bounded deterministic grade', () => {
  const base = createInitialCampaign(PROFILE);
  const state: CampaignState = { ...base, currentOfficeId: 'torturer', dinarii: 1000 };
  const nation = state.nations[0];
  const forged: TortureActResult = {
    wickedness: Number.NaN,
    deterrence: Number.NaN,
    dinariiReward: 1_000_000_000,
    ethicalDelta: -999,
    spreadAbroad: Number.NaN,
    speech: 'a quiet rebuke',
  };

  const res = applyTortureAct(state, nation.id, forged);
  assert.equal(res.ok, true, res.message);
  const gained = res.state.dinarii - state.dinarii;
  assert.ok(gained >= 150 && gained <= 500, `the fallback reward is bounded, got ${gained}`);
  assert.ok(res.state.ethicalScore >= state.ethicalScore - 60 && res.state.ethicalScore <= state.ethicalScore);
  for (const value of [res.state.dominance, res.state.ethicalScore, res.state.alignment.tyranny, res.state.alignment.shadow]) {
    assert.ok(Number.isFinite(value), 'the fallback cannot write a non-finite grade field');
  }
  const target = res.state.nations.find((n) => n.id === nation.id)!;
  for (const value of [target.stability, target.regulatoryGrip, target.doctrineSpread ?? 0]) {
    assert.ok(Number.isFinite(value), 'the fallback cannot write non-finite foreign effects');
  }

  // A wholly null grade is regraded rather than trusted or thrown upon.
  const nulled = applyTortureAct(state, nation.id, null as unknown as TortureActResult);
  assert.equal(nulled.ok, true, nulled.message);
  assert.ok(Number.isFinite(nulled.state.dinarii));
}],
  ['corrupt campaign numbers cannot poison torture outputs', () => {
  const base = createInitialCampaign(PROFILE);
  const nation = base.nations[0];
  const beast = base.pets[0];
  assert.ok(beast, 'a tamed beast exists in the initial campaign');
  const prisoner = {
    id: 'pr_corrupt',
    name: 'Kael',
    originNationId: nation.id,
    originNationName: nation.name,
    source: 'siege' as const,
    capturedCycle: 0,
    infoValue: 40,
    broken: false,
  };
  const corrupt = (office: CampaignState['currentOfficeId'] = 'imperator'): CampaignState => ({
    ...base,
    currentOfficeId: office,
    dinarii: Number.NaN,
    ethicalScore: Number.NaN,
    dominance: Number.NaN,
    oppositionPower: Number.NaN,
    alignment: { tyranny: Number.NaN, shadow: Number.NaN, symbiosis: 0, ethicalDebt: 0 },
    prisoners: [prisoner],
  });

  const ex = makeExample(corrupt(), prisoner.id);
  assert.equal(ex.ok, true);
  assert.ok(Number.isFinite(ex.state.dominance), 'dominance stays finite');
  assert.ok(Number.isFinite(ex.state.oppositionPower), 'opposition stays finite');
  assert.ok(Number.isFinite(ex.state.ethicalScore), 'ethical score stays finite');
  assert.ok(Number.isFinite(ex.state.alignment.tyranny), 'tyranny stays finite');
  assert.ok(Number.isFinite(ex.state.alignment.shadow), 'shadow stays finite');

  const inter = interrogatePrisoner(corrupt(), prisoner.id, 'truth_serum');
  assert.equal(inter.ok, true);
  assert.ok(Number.isFinite(inter.state.dinarii), 'interrogation reward stays finite');
  assert.ok(Number.isFinite(inter.state.ethicalScore), 'ethical score stays finite');
  assert.ok(Number.isFinite(inter.state.alignment.tyranny), 'tyranny stays finite');

  const beastRes = beastInterrogation(corrupt(), prisoner.id, beast.id);
  assert.equal(beastRes.ok, true);
  assert.ok(Number.isFinite(beastRes.state.dinarii), 'beast reward stays finite');
  assert.ok(Number.isFinite(beastRes.state.ethicalScore), 'beast ethical score stays finite');

  const grade = gradeTortureActFallback('a public flaying');
  const act = applyTortureAct(corrupt('torturer'), nation.id, grade);
  assert.equal(act.ok, true);
  assert.ok(Number.isFinite(act.state.dinarii), 'act reward stays finite');
  assert.ok(Number.isFinite(act.state.dominance), 'act dominance stays finite');
  assert.ok(Number.isFinite(act.state.ethicalScore), 'act ethical score stays finite');
  assert.ok(Number.isFinite(act.state.alignment.tyranny), 'act tyranny stays finite');
  assert.ok(Number.isFinite(act.state.alignment.shadow), 'act shadow stays finite');
}],
];














test('tortureEngine.test.ts — 14 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'tortureEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

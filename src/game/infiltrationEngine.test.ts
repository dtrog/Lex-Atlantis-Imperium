// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  doctrineLabel,
  infiltrateGovernment,
  rewriteForeignLaws,
  swayPublicOpinion,
} from './infiltrationEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'logician' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const rich = (): CampaignState => ({ ...createInitialCampaign(PROFILE), dinarii: 5000 });

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['spies infiltrate a foreign government', () => {
  const state = rich();
  const nation = state.nations.find((n) => n.stance === 'hostile')!;
  const res = infiltrateGovernment(state, nation.id);
  assert.equal(res.ok, true);
  assert.ok((res.state.nations.find((n) => n.id === nation.id)!.infiltration ?? 0) > 0);
  assert.ok(res.state.dinarii < state.dinarii, 'infiltration costs DA');

  const saturated: CampaignState = {
    ...state,
    nations: state.nations.map((n) => (n.id === nation.id ? { ...n, infiltration: 100 } : n)),
  };
  const refused = infiltrateGovernment(saturated, nation.id);
  assert.equal(refused.ok, false, 'fully infiltrated governments do not take more silver');
  assert.equal(refused.state.dinarii, saturated.dinarii);
}],
  ['rewriting laws needs deep infiltration and follows the realm\'s conduct doctrine', () => {
  const state = rich();
  const nation = state.nations.find((n) => n.stance === 'hostile')!;

  // Too shallow → refused.
  assert.equal(rewriteForeignLaws(state, nation.id).ok, false);

  // Lenient conduct (low tyranny): the reform is welcomed (+stability).
  const reformState: CampaignState = { ...state, alignment: { ...state.alignment, tyranny: 0 } };
  const good = { ...reformState, nations: reformState.nations.map((n) => (n.id === nation.id ? { ...n, infiltration: 80 } : n)) };
  const goodRes = rewriteForeignLaws(good, nation.id);
  assert.equal(goodRes.ok, true);
  assert.ok(goodRes.state.nations.find((n) => n.id === nation.id)!.stability >= nation.stability, 'reform is welcomed');

  // Tyrannical conduct (tyranny ≥ 25): the terror is feared (stability drops).
  const terrorState: CampaignState = { ...state, alignment: { ...state.alignment, tyranny: 40 } };
  const evil = { ...terrorState, nations: terrorState.nations.map((n) => (n.id === nation.id ? { ...n, infiltration: 80 } : n)) };
  const evilRes = rewriteForeignLaws(evil, nation.id);
  assert.equal(evilRes.ok, true);
  const evilNation = evilRes.state.nations.find((n) => n.id === nation.id)!;
  assert.ok(evilNation.stability < nation.stability, 'terror destabilizes');
  assert.ok(evilNation.regulatoryGrip < nation.regulatoryGrip, 'laws rewritten reduce foreign grip');
}],
  ['rewriting laws contributes spread but never converts a nation by itself', () => {
  const state = rich();
  const nation = state.nations.find((n) => n.stance === 'hostile')!;
  const loaded: CampaignState = {
    ...state,
    nations: state.nations.map((n) =>
      n.id === nation.id ? { ...n, infiltration: 90, doctrineSpread: 96 } : n
    ),
  };

  const rewritten = rewriteForeignLaws(loaded, nation.id);
  assert.equal(rewritten.ok, true);
  const afterRewrite = rewritten.state.nations.find((n) => n.id === nation.id)!;
  assert.equal(afterRewrite.doctrineSpread, 100, 'the fixed +12 spread reaches the cap');
  assert.equal(afterRewrite.stance, 'hostile', 'rewriting foreign laws does not itself convert');

  // Conversion remains the public-opinion swing's job (zersetzung guide §II).
  const swayed = swayPublicOpinion(rewritten.state, nation.id);
  assert.equal(swayed.ok, true);
  assert.equal(swayed.state.nations.find((n) => n.id === nation.id)!.stance, 'allied');
}],
  ['public opinion sways toward the doctrine and can convert a nation', () => {
  const state = rich();
  const nation = state.nations.find((n) => n.stance === 'hostile')!;
  assert.equal(swayPublicOpinion(state, nation.id).ok, false, 'needs 30% infiltration');

  let current: CampaignState = {
    ...state,
    ethicalScore: 40,
    nations: state.nations.map((n) => (n.id === nation.id ? { ...n, infiltration: 90, doctrineSpread: 0 } : n)),
  };
  for (let i = 0; i < 12; i += 1) {
    const res = swayPublicOpinion(current, nation.id);
    current = res.state;
    if (current.nations.find((n) => n.id === nation.id)!.stance === 'allied') break;
  }
  const converted = current.nations.find((n) => n.id === nation.id)!;
  assert.equal(converted.stance, 'allied', 'sustained influence converts the nation');
  assert.equal(doctrineLabel('good'), 'Atlantean Reform');
  assert.equal(doctrineLabel('evil'), 'Atlantean Terror');
}],
];




test('infiltrationEngine.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'infiltrationEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

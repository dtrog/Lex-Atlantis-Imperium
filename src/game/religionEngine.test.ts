// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign, evaluateEnding } from './strategyEngine';
import { stepImperialFinance } from './financeEngine';
import {
  apotheosisStageOf,
  declareAtlantisReligion,
  declareImperatorGod,
  faithTier,
  proclaimDivus,
  spreadFaith,
  syncApotheosisStage,
  worldHeldForApotheosis,
} from './religionEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'logician' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the Imperium is open-ended: religion requires dominance and coin, not victory', () => {
  const base = createInitialCampaign(PROFILE);
  assert.equal(declareAtlantisReligion({ ...base, dominance: 50 }).ok, false, 'needs 85% dominance');

  const dom90 = { ...base, dominance: 90, dinarii: 500 };
  assert.equal(declareAtlantisReligion({ ...dom90, dinarii: 100 }).ok, false, 'the creed costs 500 DA');
  let state: CampaignState = declareAtlantisReligion(dom90).state;
  assert.equal(state.religionDeclared, true);
  assert.equal(state.dinarii, 0, 'the creed is paid for');
  assert.ok(state.faithLevel > 0);
  assert.equal(declareAtlantisReligion(state).ok, false, 'idempotent');

  // Deifying the Imperator requires the religion, the throne, faith, coin and Aether.
  assert.equal(declareImperatorGod({ ...state, currentOfficeId: 'civis' as never }).ok, false, 'only the Imperator');
  const funded: CampaignState = {
    ...state,
    currentOfficeId: 'imperator',
    dinarii: 5000,
    faithLevel: 60,
    resources: { ...state.resources, aetherCores: 200 },
  };
  assert.equal(declareImperatorGod({ ...funded, faithLevel: 10 }).ok, false, 'faith floor');
  state = declareImperatorGod(funded).state;
  assert.equal(state.imperatorGod, true);
  assert.equal(state.dinarii, 4000, 'deification costs 1000 DA');
  assert.equal(state.resources.aetherCores, 80, 'deification costs 120 Aether');
  assert.equal(faithTier(state.faithLevel).length > 0, true);
}],
  ['the faith spreads to foreign nations', () => {
  const base = createInitialCampaign(PROFILE);
  const state: CampaignState = {
    ...base,
    religionDeclared: true,
    dinarii: 5000,
    nations: base.nations.map((n) => ({ ...n, doctrineSpread: 0 })),
  };
  const nation = state.nations.find((n) => n.stance === 'hostile')!;
  let current = state;
  for (let i = 0; i < 12; i += 1) {
    current = spreadFaith(current, nation.id).state;
    if (current.nations.find((n) => n.id === nation.id)!.stance === 'allied') break;
  }
  assert.equal(current.nations.find((n) => n.id === nation.id)!.stance, 'allied', 'sustained faith converts');
}],
  ['Divus requires world control, faith and a treasury — then ends in apotheosis', () => {
  const base = createInitialCampaign(PROFILE);
  const world: CampaignState = {
    ...base,
    religionDeclared: true,
    imperatorGod: true,
    currentOfficeId: 'imperator',
    faithLevel: 90,
    dominance: 100,
    dinarii: 5000,
    resources: { ...base.resources, aetherCores: 300 },
    nations: base.nations.map((n) => ({ ...n, stance: 'subjugated' as const })),
  };

  // Gate: every nation must be held.
  const partial: CampaignState = {
    ...world,
    nations: world.nations.map((n, i) => (i === 0 ? { ...n, stance: 'neutral' as const } : n)),
  };
  assert.equal(proclaimDivus(partial).ok, false, 'every nation must be held');

  // Gate: faith floor, treasury and Aether.
  assert.equal(proclaimDivus({ ...world, faithLevel: 10 }).ok, false, 'faith floor');
  assert.equal(proclaimDivus({ ...world, dinarii: 100 }).ok, false, 'DA cost');
  assert.equal(
    proclaimDivus({ ...world, resources: { ...world.resources, aetherCores: 10 } }).ok,
    false,
    'Aether cost'
  );

  const res = proclaimDivus(world);
  assert.equal(res.ok, true, res.message);
  assert.equal(res.state.apotheosis?.divusProclaimed, true);
  assert.equal(res.state.endingReached, 'apotheosis_divus');
  assert.equal(res.state.dinarii, 2000, 'apotheosis costs 3000 DA');
  assert.equal(res.state.resources.aetherCores, 100, 'apotheosis costs 200 Aether');
  assert.equal(evaluateEnding(res.state), 'apotheosis_divus', 'the victory is terminal');
}],
  ['the apotheosis ladder records its stage at each liturgical rite', () => {
  const base = createInitialCampaign(PROFILE);
  const creed = declareAtlantisReligion({ ...base, dominance: 90, dinarii: 9000 });
  assert.equal(creed.ok, true);
  assert.equal(creed.state.apotheosis?.stage, 1, 'creed = stage 1');
  assert.equal(apotheosisStageOf(creed.state), 1);

  const deified = declareImperatorGod({
    ...creed.state,
    currentOfficeId: 'imperator',
    faithLevel: 60,
    dinarii: 9000,
    resources: { ...creed.state.resources, aetherCores: 300 },
  });
  assert.equal(deified.ok, true);
  assert.equal(deified.state.apotheosis?.stage, 2, 'deification = stage 2');
  assert.equal(worldHeldForApotheosis(deified.state), false);

  const world: CampaignState = {
    ...deified.state,
    faithLevel: 90,
    nations: deified.state.nations.map((n) => ({ ...n, stance: 'allied' as const })),
  };
  assert.equal(worldHeldForApotheosis(world), true);
  const spread = spreadFaith(world, world.nations[0].id);
  assert.equal(spread.ok, true);
  assert.equal(spread.state.apotheosis?.stage, 3, 'world held = stage 3');

  const divus = proclaimDivus({
    ...spread.state,
    currentOfficeId: 'imperator',
    dinarii: 9000,
    resources: { ...spread.state.resources, aetherCores: 300 },
  });
  assert.equal(divus.ok, true, divus.message);
  assert.equal(divus.state.apotheosis?.stage, 4, 'Divus = terminal stage 4');
  assert.equal(divus.state.apotheosis?.divusProclaimed, true);
}],
  ['the apotheosis ladder derives stage 0 and repairs legacy or forged ledgers', () => {
  const base = createInitialCampaign(PROFILE);
  assert.equal(apotheosisStageOf(base), 0, 'a fresh campaign sits at stage 0');
  assert.equal(base.apotheosis?.stage ?? 0, 0);

  const legacy: CampaignState = {
    ...base,
    religionDeclared: true,
    imperatorGod: true,
    nations: base.nations.map((n) => ({ ...n, stance: 'subjugated' as const })),
  };
  const synced = syncApotheosisStage(legacy);
  assert.equal(synced.apotheosis?.stage, 3, 'creed + deified + world held records stage 3');
  assert.equal(synced.apotheosis?.divusProclaimed, false);

  const divus = syncApotheosisStage({
    ...legacy,
    apotheosis: { divusProclaimed: true, stage: 0 },
  });
  assert.equal(divus.apotheosis?.stage, 4, 'a legacy Divus flag is restored to stage 4');
  assert.equal(divus.apotheosis?.divusProclaimed, true);

  const forged = syncApotheosisStage({
    ...base,
    apotheosis: { divusProclaimed: false, stage: 4 },
  });
  assert.equal(forged.apotheosis?.stage, 0, 'a stage without its rites cannot masquerade as Divus');
}],
  ['a campaign already marked as the terminal apotheosis cannot proclaim Divus twice', () => {
  const base = createInitialCampaign(PROFILE);
  const terminal: CampaignState = {
    ...base,
    religionDeclared: true,
    imperatorGod: true,
    currentOfficeId: 'imperator',
    faithLevel: 90,
    dinarii: 9000,
    resources: { ...base.resources, aetherCores: 300 },
    nations: base.nations.map((n) => ({ ...n, stance: 'subjugated' as const })),
    endingReached: 'apotheosis_divus',
  };
  const res = proclaimDivus(terminal);
  assert.equal(res.ok, false);
  assert.match(res.message, /already reigns as Divus/i);
  assert.equal(res.state.dinarii, 9000, 'a refused victory spends nothing');
}],
  ['the faith cannot be spread before the creed is declared', () => {
  const base = createInitialCampaign(PROFILE);
  const res = spreadFaith({ ...base, dinarii: 5000 }, base.nations[0].id);
  assert.equal(res.ok, false);
  assert.match(res.message, /Declare Atlantis a religion first/);
}],
  ['subjugation pays tribute each cycle, so conquest is not a fiscal loss', () => {
  const base = createInitialCampaign(PROFILE);
  const held: CampaignState = {
    ...base,
    nations: base.nations.map((n) => ({ ...n, stance: 'subjugated' as const })),
  };
  const before = stepImperialFinance(base).imperialTreasury ?? 0;
  const after = stepImperialFinance(held).imperialTreasury ?? 0;
  assert.ok(after > before, 'tribute outpaces occupation upkeep');
}],
];








test('religionEngine.test.ts — 8 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'religionEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

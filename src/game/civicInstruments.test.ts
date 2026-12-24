// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  bestTradeRouteOffer,
  civicInstrumentForRole,
  researchStats,
  techLicenseOptions,
  tradeRouteStats,
} from './civicInstruments';
import { currentCivicRole } from './civicRoleEngine';
import { TECHNOLOGIES, techLicensePrice } from './diplomacyEngine';
import { createInitialCampaign, establishTradeRoute, listOpenableTradePairs } from './strategyEngine';
import type { CampaignState, DoctrinalOfficeId } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

function ready(overrides: Partial<CampaignState> = {}): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    dinarii: 1000,
    energyStockpile: 200,
    vetting: { ...base.vetting, completed: true, duelWon: true },
    ...overrides,
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['scientist, diplomat and debt collector offices carry research, licensing and trade respectively', () => {
  const expectations: Array<[DoctrinalOfficeId, string, string]> = [
    ['scientist', 'archivist', 'research'],
    ['archivist', 'archivist', 'research'],
    ['chemist', 'archivist', 'research'],
    ['diplomat', 'envoy', 'licensing'],
    ['secret_agent', 'envoy', 'licensing'],
    ['debt_collector', 'steward', 'trade'],
    ['imperator', 'steward', 'trade'],
  ];
  for (const [office, roleId, instrumentId] of expectations) {
    const role = currentCivicRole(ready({ currentOfficeId: office }));
    assert.equal(role.id, roleId, `${office} resolves to ${roleId}`);
    assert.equal(civicInstrumentForRole(role.id)?.id, instrumentId, `${roleId} carries ${instrumentId}`);
  }

  for (const office of ['legifer', 'consiliarius_ethicorum', 'executioner', 'aspirans', 'vetting_agent'] as DoctrinalOfficeId[]) {
    const role = currentCivicRole(ready({ currentOfficeId: office }));
    assert.equal(civicInstrumentForRole(role.id), null, `${office} (${role.id}) should not carry a civic instrument`);
  }
}],
  ['tech licences never open the tree: tier-1 roots are research-only and a researched root unlocks its tier-2 row', () => {
  const basic = ready({ researchedTechs: [] });
  const roots = TECHNOLOGIES.filter((tech) => !tech.requires && !(tech.requiresAll?.length));
  assert.equal(roots.length, 3, 'the three tier-1 roots exist');
  assert.deepEqual(techLicenseOptions(basic), [], 'no licence option exists before any tier-1 root is researched');

  // Prerequisites are absolute: owning the Aether Condenser opens tier 2 to
  // licensing, but the next tier is still absent.
  const withPrereq = ready({ researchedTechs: ['aether_condenser'] });
  const options = techLicenseOptions(withPrereq);
  assert.deepEqual(options.map((option) => option.techId), ['promethium_bloom']);
  assert.equal(options[0].allyId, 'mediterranean');
  assert.equal(options[0].tier, 2);
  assert.equal(options[0].price, 154, 'promethium_bloom at 70% of 220 DA');
  assert.equal(
    options[0].price,
    techLicensePrice(TECHNOLOGIES.find((tech) => tech.id === 'promethium_bloom')!),
  );
  assert.equal(options[0].affordable, true);
  assert.equal(new Set(options.map((option) => option.key)).size, options.length, 'select keys are unique');

  const withBloom = ready({ researchedTechs: ['aether_condenser', 'promethium_bloom'] });
  const bloomIds = new Set(techLicenseOptions(withBloom).map((option) => option.techId));
  assert.ok(bloomIds.has('wunderwaffe_ballistics'), 'Promethium Bloom unlocks its tier-2 follow-ons');
  assert.ok(bloomIds.has('void_capacitor'));
  assert.ok(!bloomIds.has('quantum_gate'), 'a tier-4 node still needs its tier-3 prerequisite');
  assert.ok(!bloomIds.has('aether_condenser'), 'an owned technology is never offered again');
  assert.ok(!bloomIds.has('doctrinal_kernel'), 'an unowned tier-1 root is never licensable');

  // A non-allied legation never offers licences.
  const noAllies = ready();
  noAllies.nations = noAllies.nations.map((nation) =>
    nation.stance === 'allied' ? { ...nation, stance: 'neutral' as const } : nation
  );
  assert.deepEqual(techLicenseOptions(noAllies), []);

  // Unaffordable rows stay visible but are not affordable; no vetting, no desk.
  const broke = ready({ dinarii: 50, researchedTechs: ['aether_condenser'] });
  assert.ok(techLicenseOptions(broke).length > 0);
  assert.ok(techLicenseOptions(broke).every((option) => option.affordable === false));
  assert.deepEqual(techLicenseOptions({ ...basic, vetting: { ...basic.vetting, completed: false } }), []);
}],
  ['best trade corridor is the real listOpenableTradePairs leader, priced exactly as establishTradeRoute prices it', () => {
  const base = ready();
  const pairs = listOpenableTradePairs(base);
  assert.ok(pairs.length > 0, 'baseline has openable corridors');
  const offer = bestTradeRouteOffer(base);
  assert.ok(offer);
  assert.equal(offer.fromNationId, pairs[0].fromNationId);
  assert.equal(offer.toNationId, pairs[0].toNationId);
  assert.equal(offer.cost, 200);
  assert.equal(offer.affordable, true);
  assert.ok(offer.netYield > 0, 'the top lane clears a positive net yield');

  // The panel's estimate must not promise a different number from the real action.
  const next = establishTradeRoute(base, offer.fromNationId, offer.toNationId);
  assert.equal(next.tradeRoutes.length, base.tradeRoutes.length + 1);
  assert.equal(next.dinarii, base.dinarii - 200);
  const opened = next.tradeRoutes[next.tradeRoutes.length - 1];
  assert.equal(opened.netYield, offer.netYield, 'the estimated net yield is the real net yield');
  assert.equal(opened.grossYield, offer.grossYield, 'the estimated gross matches too');

  const afterStats = tradeRouteStats(next);
  assert.equal(afterStats.routes, base.tradeRoutes.length + 1);
  assert.equal(afterStats.active, next.tradeRoutes.filter((route) => route.active).length);
  assert.equal(afterStats.openable, pairs.length - 1);
  assert.equal(afterStats.cost, 200);
  assert.ok(afterStats.active >= 1 && afterStats.net > 0);
}],
  ['a hostile world offers no new trade corridor, and no vetting means no instrument access', () => {
  const hostile = ready();
  hostile.nations = hostile.nations.map((nation) => ({ ...nation, stance: 'hostile' as const }));
  assert.equal(bestTradeRouteOffer(hostile), null);
  assert.equal(tradeRouteStats(hostile).openable, 0);

  const unvetted = ready({ vetting: { ...createInitialCampaign(PROFILE).vetting } });
  assert.equal(bestTradeRouteOffer(unvetted), null);
  assert.deepEqual(techLicenseOptions(unvetted), []);
  assert.equal(tradeRouteStats(unvetted).openable, 0);
}],
  ['research progress counts only known technologies and the full tree size', () => {
  const base = ready();
  assert.deepEqual(researchStats(base), { researched: 0, total: TECHNOLOGIES.length });
  assert.deepEqual(researchStats({ ...base, researchedTechs: ['aether_condenser', 'ghost_tech'] }), {
    researched: 1,
    total: TECHNOLOGIES.length,
  });
}],
];





test('civicInstruments.test.ts — 5 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'civicInstruments.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

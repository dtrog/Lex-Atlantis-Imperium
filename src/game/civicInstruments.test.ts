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

test('scientist, diplomat and debt collector offices carry research, licensing and trade respectively', () => {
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
});

test('tech licences list only allied, unresearched, prerequisite-ready technologies with the 70% price', () => {
  const basic = ready({ researchedTechs: [] });
  const tierOne = new Map(
    TECHNOLOGIES.filter((tech) => !tech.requires && !(tech.requiresAll?.length)).map((tech) => [tech.id, tech])
  );
  const options = techLicenseOptions(basic);
  assert.equal(options.length, tierOne.size, 'exactly the three entry technologies are licensable at the start');
  for (const option of options) {
    assert.equal(option.allyId, 'mediterranean');
    const tech = tierOne.get(option.techId);
    assert.ok(tech, `unexpected option ${option.techId}`);
    assert.equal(option.price, techLicensePrice(tech));
    assert.equal(option.affordable, true);
  }
  assert.equal(new Set(options.map((option) => option.key)).size, options.length, 'select keys are unique');

  // Prerequisites are absolute: owning the Aether Condenser opens tier 2 to
  // licensing, but the next tier is still absent.
  const withPrereq = ready({ researchedTechs: ['aether_condenser'] });
  const ids = new Set(techLicenseOptions(withPrereq).map((option) => option.techId));
  assert.ok(ids.has('promethium_bloom'), 'Aether Condenser unlocks the tier-2 licensing row');
  assert.ok(!ids.has('wunderwaffe_ballistics'), 'a tier-3 node still needs its tier-2 prerequisite');
  assert.ok(!ids.has('aether_condenser'), 'an owned technology is never offered again');

  // A non-allied legation never offers licences.
  const noAllies = ready();
  noAllies.nations = noAllies.nations.map((nation) =>
    nation.stance === 'allied' ? { ...nation, stance: 'neutral' as const } : nation
  );
  assert.deepEqual(techLicenseOptions(noAllies), []);

  // Unaffordable rows stay visible but are not affordable; no vetting, no desk.
  const broke = ready({ dinarii: 50, researchedTechs: [] });
  assert.ok(techLicenseOptions(broke).length > 0);
  assert.ok(techLicenseOptions(broke).every((option) => option.affordable === false));
  assert.deepEqual(techLicenseOptions({ ...basic, vetting: { ...basic.vetting, completed: false } }), []);
});

test('best trade corridor is the real listOpenableTradePairs leader, priced exactly as establishTradeRoute prices it', () => {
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
});

test('a hostile world offers no new trade corridor, and no vetting means no instrument access', () => {
  const hostile = ready();
  hostile.nations = hostile.nations.map((nation) => ({ ...nation, stance: 'hostile' as const }));
  assert.equal(bestTradeRouteOffer(hostile), null);
  assert.equal(tradeRouteStats(hostile).openable, 0);

  const unvetted = ready({ vetting: { ...createInitialCampaign(PROFILE).vetting } });
  assert.equal(bestTradeRouteOffer(unvetted), null);
  assert.deepEqual(techLicenseOptions(unvetted), []);
  assert.equal(tradeRouteStats(unvetted).openable, 0);
});

test('research progress counts only known technologies and the full tree size', () => {
  const base = ready();
  assert.deepEqual(researchStats(base), { researched: 0, total: TECHNOLOGIES.length });
  assert.deepEqual(researchStats({ ...base, researchedTechs: ['aether_condenser', 'ghost_tech'] }), {
    researched: 1,
    total: TECHNOLOGIES.length,
  });
});

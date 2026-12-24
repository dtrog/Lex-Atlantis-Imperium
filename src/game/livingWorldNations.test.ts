// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyWorldEffects,
  DEFAULT_LIVING_WORLD_DEPS,
  ensureLivingWorld,
  respondToWorldDispatch,
  worldPairKey,
  type LivingWorldDeps,
} from './livingWorld/model';
import {
  applyWarDeclaration,
  isNationTradeBlockedByWar,
  isTradeRouteBlockedByWar,
  latestWarBacking,
  NATION_DISPATCH_LOGIC,
  planNationDispatch,
  seedNationRelations,
  stepNationRelations,
} from './livingWorld/nationAgency';
import { stepLivingWorld } from './livingWorld/step';
import {
  advanceGlobalCycle,
  createInitialCampaign,
  isTradeRouteBlocked,
  refreshTradeRoutes,
} from './strategyEngine';
import type {
  CampaignState,
  ProgressionStage,
  StandingMission,
  WorldDispatch,
} from './types';

const PROFILE = {
  name: 'Lucia Vex',
  gender: 'female' as const,
  roleId: 'tactician' as const,
  companionId: 'sentinel' as const,
  sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

function makeDeps(stage: ProgressionStage, calls: string[] = []): LivingWorldDeps {
  return {
    stage,
    createStandingMission: (nationId, cycle): StandingMission => {
      calls.push(`${nationId}@${cycle}`);
      return {
        id: `mission_${nationId}_${cycle}`,
        title: 'Siege',
        targetNationId: nationId,
        missionType: 'siege',
        markusBriefing: 'A siege is prepared.',
        tacticalObjective: 'Break the garrison.',
        bonusDinarii: 50,
        historicalPrecedent: '§7.4',
        source: 'war_table',
        generatedCycle: cycle,
      };
    },
  };
}

/** No nation is eligible: neutral, shaky and cheap (N1 needs stability ≥ 55). */
function quietCampaign(overrides: Partial<CampaignState> = {}): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    cycle: 5,
    dinarii: 900,
    autonomousAgents: [],
    tradeRoutes: [],
    powerPlants: [],
    nations: base.nations.map((nation) => ({
      ...nation,
      stance: 'neutral',
      stability: 40,
      garrisonPower: 2,
      tradeValue: 100,
    })),
    ...overrides,
  };
}

/** A hostile nation too shaky to demand tribute — so N2 is the next eligible verb. */
function raidCampaign(overrides: Partial<CampaignState> = {}): CampaignState {
  const base = hostileCampaign(overrides);
  return {
    ...base,
    nations: base.nations.map((nation, index) =>
      index === 0 ? { ...nation, stability: 50 } : nation
    ),
    ...overrides,
  };
}

function hostileCampaign(overrides: Partial<CampaignState> = {}): CampaignState {
  const base = quietCampaign(overrides);
  return {
    ...base,
    nations: base.nations.map((nation, index) => ({
      ...nation,
      stance: index === 0 ? 'hostile' : 'neutral',
      stability: index === 0 ? 80 : 40,
      garrisonPower: index === 0 ? 4 : 2,
      tradeValue: 100,
      moralStance: index === 0 ? 'evil' : 'good',
    })),
    ...overrides,
  };
}

/**
 * A friendly, unaligned, unhurried court: N1 is ineligible (neutral, cheap,
 * shaky) and the throne already enjoys +40 standing with the first nation, so
 * an alliance offer is the next eligible verb.
 */
function allianceCampaign(overrides: Partial<CampaignState> = {}): CampaignState {
  const base = quietCampaign(overrides);
  const nation = base.nations[0];
  assert.ok(nation);
  const withStanding = applyWorldEffects(
    base,
    { relation: { aId: nation.id, bId: 'imperium', delta: 40 } },
    DEFAULT_LIVING_WORLD_DEPS,
    'fixture'
  );
  return { ...withStanding, ...overrides };
}

function relationValue(campaign: CampaignState, nationId: string): number | undefined {
  return ensureLivingWorld(campaign).relations.find(
    (relation) => relation.pairKey === worldPairKey(nationId, 'imperium')
  )?.value;
}

function allowed(value: number): number {
  return Math.min(100, Math.max(0, value));
}

function staged(campaign: CampaignState, dispatch: WorldDispatch): CampaignState {
  const state = ensureLivingWorld(campaign);
  return {
    ...campaign,
    livingWorld: {
      ...state,
      seq: Math.max(state.seq, dispatch.seq),
      dispatches: [...state.dispatches, dispatch],
    },
  };
}

function findDispatch(
  campaign: CampaignState,
  stage: ProgressionStage,
  predicate: (dispatch: WorldDispatch) => boolean
): WorldDispatch | null {
  for (let seq = 1; seq <= 60; seq += 1) {
    const dispatch = planNationDispatch({ campaign, seq, stage });
    if (dispatch && predicate(dispatch)) return dispatch;
  }
  return null;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['W-3: nations are silent at citizen and may speak at magistrate', () => {
  const campaign = hostileCampaign();
  assert.equal(planNationDispatch({ campaign, seq: 1, stage: 'citizen' }), null);
  assert.equal(planNationDispatch({ campaign, seq: 1, stage: 'vetting' }), null);

  const tribute = planNationDispatch({ campaign, seq: 1, stage: 'magistrate' });
  assert.ok(tribute);
  assert.equal(tribute.kind, 'tribute_demand');
  assert.equal(tribute.source, 'nation');
  assert.equal(tribute.status, 'pending');
  assert.equal(tribute.expiresCycle, campaign.cycle + 2);
  assert.equal(tribute.id, `wd_${campaign.cycle}_1_tribute_demand`);
  assert.equal(tribute.responses.length, 3);
  assert.deepEqual(
    tribute.responses.map((response) => response.id),
    ['pay', 'refuse', 'counter']
  );
  assert.ok(tribute.participants.some((entry) => entry.id === 'imperium'));
  assert.ok(tribute.title.length > 0 && tribute.body.length > 0);
  if (tribute.kind === 'tribute_demand') {
    assert.equal(tribute.payload.amountDinarii, 60, 'clamped to the documented floor');
  }

  // Determinism: the same campaign and sequence produce the same dispatch.
  assert.deepEqual(
    planNationDispatch({ campaign, seq: 1, stage: 'magistrate' }),
    tribute
  );

  // A shaky or friendly nation does not demand tribute.
  assert.equal(planNationDispatch({ campaign: quietCampaign(), seq: 1, stage: 'magistrate' }), null);

  // The step respects the same gate.
  const stepped = stepLivingWorld(hostileCampaign({ autonomousAgents: [] }), makeDeps('citizen'));
  assert.deepEqual(ensureLivingWorld(stepped).dispatches, []);
}],
  ['N1 tributes are affordable, and each answer moves what the guide says', () => {
  const campaign = hostileCampaign({ dinarii: 500 });
  const dispatch = planNationDispatch({ campaign, seq: 1, stage: 'magistrate' });
  assert.ok(dispatch && dispatch.kind === 'tribute_demand');
  const amount = dispatch.payload.amountDinarii;
  const nationId = dispatch.payload.nationId;

  const pay = respondToWorldDispatch(
    staged(campaign, dispatch),
    dispatch.id,
    'pay',
    makeDeps('magistrate')
  );
  assert.equal(pay.ok, true);
  assert.equal(pay.state.dinarii, 500 - amount);
  const payRelation = ensureLivingWorld(pay.state).relations.find(
    (relation) => relation.pairKey === worldPairKey(nationId, 'imperium')
  );
  assert.equal(payRelation?.value, 12);
  assert.equal(
    pay.state.nations.find((nation) => nation.id === nationId)?.stability,
    84,
    'stability +4'
  );
  assert.equal(pay.state.dominance, campaign.dominance - 1);

  const refuse = respondToWorldDispatch(
    staged(campaign, dispatch),
    dispatch.id,
    'refuse',
    makeDeps('magistrate')
  );
  assert.equal(refuse.ok, true);
  const refuseRelation = ensureLivingWorld(refuse.state).relations.find(
    (relation) => relation.pairKey === worldPairKey(nationId, 'imperium')
  );
  assert.equal(refuseRelation?.value, -15);
  assert.equal(refuseRelation?.casusBelli, 'unpaid_tribute');
  assert.equal(refuse.state.oppositionPower, campaign.oppositionPower + 3);
  assert.equal(refuse.state.dinarii, 500, 'refusal is free');

  const counter = respondToWorldDispatch(
    staged(campaign, dispatch),
    dispatch.id,
    'counter',
    makeDeps('magistrate')
  );
  assert.equal(counter.ok, true);
  const counterResponse = dispatch.responses.find((response) => response.id === 'counter');
  assert.ok(counterResponse);
  assert.equal(counter.state.dinarii, 500 - counterResponse.requiresDinarii);
  assert.equal(
    ensureLivingWorld(counter.state).relations.find(
      (relation) => relation.pairKey === worldPairKey(nationId, 'imperium')
    )?.value,
    4
  );
}],
  ['N3: an alliance offer is gated by stage, stance, standing and a clean slate', () => {
  const campaign = allianceCampaign();
  const nationId = campaign.nations[0].id;
  const offer = findDispatch(
    campaign,
    'magistrate',
    (dispatch) => dispatch.kind === 'alliance_offer'
  );
  assert.ok(offer && offer.kind === 'alliance_offer', 'a friendly court proposes a pact');
  assert.equal(offer.source, 'nation');
  assert.equal(offer.actorId, nationId);
  assert.equal(offer.payload.nationId, nationId);
  assert.ok(['pact', 'trade', 'tribute'].includes(offer.payload.terms));
  assert.equal(offer.responses.length, 3);
  assert.deepEqual(
    offer.responses.map((response) => response.id),
    ['accept', 'decline', 'counter']
  );
  assert.equal(offer.expiresCycle, campaign.cycle + 2);
  assert.ok(offer.title.length > 0 && offer.body.length > 0);
  assert.ok(offer.participants.some((entry) => entry.id === 'imperium'));

  // Determinism: the same campaign and sequence produce the same offer.
  assert.deepEqual(
    planNationDispatch({ campaign, seq: offer.seq, stage: 'magistrate' }),
    offer
  );

  // Stage gate: nations do not propose pacts before the magistrate tier.
  assert.equal(planNationDispatch({ campaign, seq: offer.seq, stage: 'citizen' }), null);
  assert.equal(planNationDispatch({ campaign, seq: offer.seq, stage: 'vetting' }), null);

  // Stance gate: never hostile, already allied or subjugated.
  for (const stance of ['hostile', 'allied', 'subjugated'] as const) {
    const variant = quietCampaign();
    const variantNation = variant.nations[0];
    assert.ok(variantNation);
    const withStanding = applyWorldEffects(
      { ...variant, nations: variant.nations.map((n) => (n.id === variantNation.id ? { ...n, stance } : n)) },
      { relation: { aId: variantNation.id, bId: 'imperium', delta: 40 } },
      DEFAULT_LIVING_WORLD_DEPS,
      'fixture'
    );
    for (let seq = 1; seq <= 60; seq += 1) {
      assert.notEqual(
        planNationDispatch({ campaign: withStanding, seq, stage: 'magistrate' })?.kind,
        'alliance_offer',
        `no offer from a ${stance} court`
      );
    }
  }

  // Standing gate: +19 is not enough.
  const low = applyWorldEffects(
    quietCampaign(),
    { relation: { aId: nationId, bId: 'imperium', delta: 19 } },
    DEFAULT_LIVING_WORLD_DEPS,
    'fixture'
  );
  assert.equal(relationValue(low, nationId), 19);
  for (let seq = 1; seq <= 60; seq += 1) {
    assert.notEqual(
      planNationDispatch({ campaign: low, seq, stage: 'magistrate' })?.kind,
      'alliance_offer'
    );
  }

  // A court at war with the throne never offers an alliance.
  const atWar = applyWorldEffects(
    campaign,
    { relation: { aId: nationId, bId: 'imperium', delta: 0, declareWar: true } },
    DEFAULT_LIVING_WORLD_DEPS,
    'fixture'
  );
  for (let seq = 1; seq <= 60; seq += 1) {
    assert.notEqual(
      planNationDispatch({ campaign: atWar, seq, stage: 'magistrate' })?.kind,
      'alliance_offer'
    );
  }

  // A pending offer silences the planner for that nation.
  const pending = staged(campaign, offer);
  for (let seq = 1; seq <= 60; seq += 1) {
    assert.notEqual(
      planNationDispatch({ campaign: pending, seq, stage: 'magistrate' })?.kind,
      'alliance_offer'
    );
  }
}],
  ['N3 accept, decline and counter each move what the guide says, once', () => {
  const campaign = allianceCampaign({ dinarii: 900 });
  const offer = findDispatch(
    campaign,
    'magistrate',
    (dispatch) => dispatch.kind === 'alliance_offer'
  );
  assert.ok(offer && offer.kind === 'alliance_offer');
  const nationId = offer.payload.nationId;
  const nationBefore = campaign.nations.find((nation) => nation.id === nationId);
  assert.ok(nationBefore);
  const standingBefore = relationValue(campaign, nationId);
  assert.equal(standingBefore, 40);

  const accept = respondToWorldDispatch(
    staged(campaign, offer),
    offer.id,
    'accept',
    makeDeps('magistrate')
  );
  assert.equal(accept.ok, true);
  assert.equal(accept.state.dinarii, 900 - 200);
  assert.equal(
    accept.state.nations.find((nation) => nation.id === nationId)?.stance,
    'allied'
  );
  assert.equal(relationValue(accept.state, nationId), 40 + 15);
  assert.equal(accept.state.oppositionPower, allowed(campaign.oppositionPower - 3));
  const acceptAgain = respondToWorldDispatch(
    accept.state,
    offer.id,
    'accept',
    makeDeps('magistrate')
  );
  assert.equal(acceptAgain.ok, false);
  assert.deepEqual(acceptAgain.state, accept.state, 'the pact is sworn exactly once');

  const decline = respondToWorldDispatch(
    staged(campaign, offer),
    offer.id,
    'decline',
    makeDeps('magistrate')
  );
  assert.equal(decline.ok, true);
  assert.equal(decline.state.dinarii, 900, 'a refusal is free');
  assert.equal(relationValue(decline.state, nationId), 40 - 8);
  assert.equal(
    decline.state.nations.find((nation) => nation.id === nationId)?.stability,
    allowed(nationBefore.stability - 2)
  );
  assert.equal(
    decline.state.nations.find((nation) => nation.id === nationId)?.stance,
    'neutral',
    'no stance change on a refusal'
  );

  const counter = respondToWorldDispatch(
    staged(campaign, offer),
    offer.id,
    'counter',
    makeDeps('magistrate')
  );
  assert.equal(counter.ok, true);
  assert.equal(counter.state.dinarii, 900 - 120);
  assert.equal(relationValue(counter.state, nationId), 40 + 8);
  assert.equal(
    counter.state.nations.find((nation) => nation.id === nationId)?.stance,
    'neutral',
    'a counter keeps the court unaligned'
  );
  assert.equal(
    ensureLivingWorld(counter.state).history[0].chosenResponseId,
    'counter'
  );
}],
  ['N3 counter chains one linked tribute demand on the next step', () => {
  const campaign = allianceCampaign({ dinarii: 900 });
  const offer = findDispatch(
    campaign,
    'magistrate',
    (dispatch) => dispatch.kind === 'alliance_offer'
  );
  assert.ok(offer && offer.kind === 'alliance_offer');
  const counter = respondToWorldDispatch(
    staged(campaign, offer),
    offer.id,
    'counter',
    makeDeps('magistrate')
  );
  assert.equal(counter.ok, true);

  const nextCycle: CampaignState = { ...counter.state, cycle: counter.state.cycle + 1 };
  const planned = planNationDispatch({ campaign: nextCycle, seq: 1, stage: 'magistrate' });
  assert.ok(planned, 'the follow-up is planned');
  assert.equal(planned.kind, 'tribute_demand');
  assert.equal(planned.chainId, offer.id, 'the follow-up records the dispatch that caused it');
  if (planned.kind === 'tribute_demand') {
    assert.equal(planned.payload.nationId, offer.payload.nationId);
    assert.ok(planned.payload.amountDinarii >= 60 && planned.payload.amountDinarii <= 180);
  }
  assert.equal(planned.responses.length, 3);
  assert.deepEqual(
    planNationDispatch({ campaign: nextCycle, seq: 1, stage: 'magistrate' }),
    planned,
    'the chained plan is deterministic'
  );

  // The step materializes exactly one chained record.
  const stepped = stepLivingWorld(nextCycle, makeDeps('magistrate'));
  const chained = [...ensureLivingWorld(stepped).dispatches, ...ensureLivingWorld(stepped).history].filter(
    (dispatch) => dispatch.chainId === offer.id
  );
  assert.equal(chained.length, 1);
  assert.equal(chained[0].kind, 'tribute_demand');
  assert.equal(chained[0].source, 'nation');

  // The parent never chains twice, even across later cycles.
  const later = stepLivingWorld({ ...stepped, cycle: stepped.cycle + 1 }, makeDeps('magistrate'));
  const chainedLater = [...ensureLivingWorld(later).dispatches, ...ensureLivingWorld(later).history].filter(
    (dispatch) => dispatch.chainId === offer.id
  );
  assert.equal(chainedLater.length, 1, 'the chain is never replayed');
}],
  ['N3 lapse costs 5 standing, no treasury and no stance change', () => {
  const campaign = allianceCampaign({ dinarii: 900 });
  const offer = findDispatch(
    campaign,
    'magistrate',
    (dispatch) => dispatch.kind === 'alliance_offer'
  );
  assert.ok(offer && offer.kind === 'alliance_offer');
  const nationId = offer.payload.nationId;
  const expired: WorldDispatch = { ...offer, expiresCycle: campaign.cycle };
  const stepped = stepLivingWorld(staged(campaign, expired), makeDeps('magistrate'));
  const lapsed = ensureLivingWorld(stepped).history.find(
    (dispatch) => dispatch.id === offer.id
  );
  assert.equal(lapsed?.status, 'lapsed');
  assert.equal(stepped.dinarii, 900);
  assert.equal(relationValue(stepped, nationId), 40 - 5);
  assert.equal(
    stepped.nations.find((nation) => nation.id === nationId)?.stance,
    'neutral'
  );
  // A second step cannot replay the lapse.
  const again = stepLivingWorld(stepped, makeDeps('magistrate'));
  assert.equal(relationValue(again, nationId), 35);
}],
  ['N2 names a culprit, targets a real plant and can emit exactly one mission', () => {
  const base = raidCampaign({
    powerPlants: [
      { id: 'plant_old', name: 'Old Tiber Plant', tier: 1, output: 10, builtCycle: 1 },
      { id: 'plant_broken', name: 'Broken Plant', tier: 1, output: 10, builtCycle: 2, sabotaged: true },
    ] as never[],
  });
  const raid = findDispatch(base, 'magistrate', (dispatch) => dispatch.kind === 'border_raid');
  assert.ok(raid && raid.kind === 'border_raid', 'a hostile nation eventually raids');
  assert.equal(raid.actorId, base.nations[0].id, 'the strongest hostile nation is the culprit');
  assert.equal(raid.payload.targetKind, 'power_plant');
  assert.equal(raid.payload.targetId, 'plant_old', 'the oldest unsabotaged plant');
  assert.equal(raid.payload.energyLoss, 12 + 6 * 4);
  assert.equal(raid.responses.length, 4);

  const calls: string[] = [];
  const deps = makeDeps('magistrate', calls);
  const retaliate = respondToWorldDispatch(
    staged(base, raid),
    raid.id,
    'retaliate',
    deps
  );
  assert.equal(retaliate.ok, true);
  assert.deepEqual(calls, [`${raid.actorId}@5`], 'exactly one standing mission');
  const mission = retaliate.state.standingMissions.find(
    (entry) => entry.id === `mission_${raid.actorId}_5`
  );
  assert.ok(mission);
  const history = ensureLivingWorld(retaliate.state).history[0];
  assert.equal(history.linkedMissionId, mission.id);
  assert.equal(
    ensureLivingWorld(retaliate.state).relations.find(
      (relation) => relation.pairKey === worldPairKey(raid.actorId, 'imperium')
    )?.value,
    -20
  );

  const ignore = respondToWorldDispatch(staged(base, raid), raid.id, 'ignore', makeDeps('magistrate'));
  assert.equal(ignore.ok, true);
  assert.equal(ignore.state.energyStockpile, base.energyStockpile - raid.payload.energyLoss);
  assert.equal(ignore.state.dominance, base.dominance - 1);
  assert.equal(ignore.state.oppositionPower, base.oppositionPower + 2);

  const fortify = respondToWorldDispatch(
    staged(base, raid),
    raid.id,
    'fortify_and_demand',
    makeDeps('magistrate')
  );
  assert.equal(fortify.ok, true);
  assert.equal(fortify.state.infrastructureFortifiedCycles, 6, 'fortification is SET, not a delta');
  assert.equal(fortify.state.dinarii, base.dinarii - 120);
  assert.equal(
    ensureLivingWorld(fortify.state).relations.find(
      (relation) => relation.pairKey === worldPairKey(raid.actorId, 'imperium')
    )?.value,
    2
  );

  // No hostile nation, no raid.
  const quiet = quietCampaign();
  for (let seq = 1; seq <= 60; seq += 1) {
    const dispatch = planNationDispatch({ campaign: quiet, seq, stage: 'magistrate' });
    assert.notEqual(dispatch?.kind, 'border_raid');
  }
}],
  ['N5 seeding is idempotent, deterministic and capped', () => {
  const campaign = quietCampaign();
  const seeded = seedNationRelations(campaign);
  const relations = ensureLivingWorld(seeded).relations;
  assert.equal(relations.length, (campaign.nations.length * (campaign.nations.length - 1)) / 2);
  assert.deepEqual(seedNationRelations(seeded), seeded, 'second seeding is a no-op');
  assert.deepEqual(
    ensureLivingWorld(seedNationRelations(quietCampaign())).relations,
    relations
  );
  assert.equal(new Set(relations.map((relation) => relation.pairKey)).size, relations.length);
  for (const relation of relations) {
    assert.equal(relation.atWarWith, null);
    assert.ok(!relation.pairKey.includes('imperium'), 'seeding covers nation pairs only');
  }

  // The documented seed formula, one pair at a time.
  const pairValue = (a: Partial<CampaignState['nations'][number]>, b: Partial<CampaignState['nations'][number]>) => {
    const two = quietCampaign();
    const [first, second] = two.nations;
    const seededTwo = seedNationRelations({
      ...two,
      nations: [
        { ...first, moralStance: 'good', stance: 'neutral', ...a },
        { ...second, moralStance: 'good', stance: 'neutral', ...b },
      ],
    });
    return ensureLivingWorld(seededTwo).relations[0]?.value;
  };
  assert.equal(pairValue({}, {}), 25, 'same moral register: +25');
  assert.equal(pairValue({ stance: 'allied' }, { stance: 'hostile' }), 5, 'one allied, one hostile: −20');
  assert.equal(pairValue({ stance: 'hostile' }, { stance: 'hostile' }), -5, 'both hostile: −30');
  assert.equal(pairValue({ moralStance: 'evil' }, {}), -10, 'opposed registers: −10');
}],
  ['N5 declaration severs the lanes, sets casus belli and starts the war clock', () => {
  const { campaign, war } = warFixture();
  const declared = applyWarDeclaration(campaign, war);
  const [aggressorId, defenderId] = [war.payload.aggressorId, war.payload.defenderId];
  const relation = ensureLivingWorld(declared).relations.find(
    (entry) => entry.pairKey === worldPairKey(aggressorId, defenderId)
  );
  assert.ok(relation);
  assert.equal(relation.atWarWith, defenderId);
  assert.equal(relation.warSinceCycle, campaign.cycle);
  assert.equal(relation.casusBelli, 'foreign_war');
  assert.equal(relation.value, -60, 'the forced -50 plus the declaration delta');
  assert.deepEqual(
    declared.tradeRoutes.map((route) => `${route.id}:${route.active}`),
    ['r_both:false', 'r_aggressor:false', 'r_defender:false', 'r_other:true']
  );
}],
  ['W-6: backing a side keeps its lanes open and cuts the other side', () => {
  const { campaign, war } = warFixture();
  const declared = applyWarDeclaration(campaign, war);
  const aggressorId = war.payload.aggressorId;
  const defenderId = war.payload.defenderId;
  assert.notEqual(aggressorId, defenderId);

  const backAggressor = respondToWorldDispatch(
    staged(declared, war),
    war.id,
    'back_aggressor',
    makeDeps('magistrate')
  );
  assert.equal(backAggressor.ok, true);
  assert.equal(backAggressor.state.dinarii, campaign.dinarii - 80);
  assert.deepEqual(
    backAggressor.state.tradeRoutes.map((route) => `${route.id}:${route.active}`),
    ['r_both:false', 'r_aggressor:true', 'r_defender:false', 'r_other:true']
  );
  const relations = ensureLivingWorld(backAggressor.state).relations;
  assert.equal(
    relations.find((entry) => entry.pairKey === worldPairKey(aggressorId, 'imperium'))?.value,
    20
  );
  assert.equal(
    relations.find((entry) => entry.pairKey === worldPairKey(defenderId, 'imperium'))?.value,
    -25
  );
  assert.equal(
    backAggressor.state.nations.find((nation) => nation.id === defenderId)?.stability,
    55,
    'the defender loses 5 stability'
  );

  const backDefender = respondToWorldDispatch(
    staged(declared, war),
    war.id,
    'back_defender',
    makeDeps('magistrate')
  );
  assert.equal(backDefender.ok, true);
  assert.deepEqual(
    backDefender.state.tradeRoutes.map((route) => `${route.id}:${route.active}`),
    ['r_both:false', 'r_aggressor:false', 'r_defender:true', 'r_other:true']
  );
}],
  ['N5 mediate ends the war, reopens both coasts and costs 120', () => {
  const { campaign, war } = warFixture();
  const declared = applyWarDeclaration(campaign, war);
  const mediated = respondToWorldDispatch(
    staged(declared, war),
    war.id,
    'mediate',
    makeDeps('magistrate')
  );
  assert.equal(mediated.ok, true);
  assert.equal(mediated.state.dinarii, campaign.dinarii - 120);
  const relation = ensureLivingWorld(mediated.state).relations.find(
    (entry) =>
      entry.pairKey === worldPairKey(war.payload.aggressorId, war.payload.defenderId)
  );
  assert.equal(relation?.atWarWith, null);
  assert.equal(relation?.warSinceCycle, null);
  assert.equal(relation?.value, -52);
  assert.deepEqual(
    mediated.state.tradeRoutes.map((route) => `${route.id}:${route.active}`),
    ['r_both:true', 'r_aggressor:true', 'r_defender:true', 'r_other:true']
  );
  assert.equal(mediated.state.dominance, campaign.dominance - 2);

  const sellArms = respondToWorldDispatch(
    staged(declared, war),
    war.id,
    'sell_arms',
    makeDeps('magistrate')
  );
  assert.equal(sellArms.ok, true);
  assert.equal(sellArms.state.dinarii, campaign.dinarii + 80);
}],
  ['N5 keeps a four-cycle cooldown between foreign wars', () => {
  const { campaign, war } = warFixture();
  const state = ensureLivingWorld(campaign);
  const cooled: CampaignState = {
    ...campaign,
    livingWorld: {
      ...state,
      history: [
        {
          ...war,
          id: 'wd_4_9_inter_nation_war',
          cycle: 4,
          status: 'resolved',
          resolvedCycle: 4,
          chosenResponseId: 'mediate',
        },
      ],
    },
  };
  for (let seq = 1; seq <= 60; seq += 1) {
    assert.notEqual(
      planNationDispatch({ campaign: cooled, seq, stage: 'magistrate' })?.kind,
      'inter_nation_war'
    );
  }
}],
  ['N5 counts a live unanswered war in the four-cycle cooldown', () => {
  const { campaign, war } = warFixture();
  const state = ensureLivingWorld(campaign);
  const withLiveWar: CampaignState = {
    ...campaign,
    livingWorld: {
      ...state,
      dispatches: [
        ...state.dispatches,
        {
          ...war,
          status: 'pending',
          chosenResponseId: null,
          resolvedCycle: null,
        },
      ],
    },
  };
  for (let cycle = campaign.cycle; cycle <= campaign.cycle + 3; cycle += 1) {
    for (let seq = 1; seq <= 20; seq += 1) {
      assert.notEqual(
        planNationDispatch({
          campaign: { ...withLiveWar, cycle },
          seq,
          stage: 'magistrate',
        })?.kind,
        'inter_nation_war',
        'a live war blocks a second declaration for four cycles'
      );
    }
  }
}],
  ['N5 wars bleed and auto-peace after three cycles', () => {
  const { campaign, war } = warFixture();
  const declared = applyWarDeclaration(campaign, war);
  const aggressorId = war.payload.aggressorId;
  const defenderId = war.payload.defenderId;

  // One cycle in: both courts bleed, the pair sours further.
  const drifted = stepNationRelations({ ...declared, cycle: campaign.cycle + 1 });
  assert.equal(
    drifted.nations.find((nation) => nation.id === aggressorId)?.stability,
    58
  );
  const during = ensureLivingWorld(drifted).relations.find(
    (entry) => entry.pairKey === worldPairKey(aggressorId, defenderId)
  );
  assert.equal(during?.atWarWith, defenderId);
  assert.equal(during?.value, -63);

  // Three cycles in: deterministic auto-peace.
  const peaced = stepNationRelations({ ...declared, cycle: campaign.cycle + 3 });
  const after = ensureLivingWorld(peaced).relations.find(
    (entry) => entry.pairKey === worldPairKey(aggressorId, defenderId)
  );
  assert.equal(after?.atWarWith, null);
  assert.equal(after?.warSinceCycle, null);
  assert.equal(after?.value, -50);
  assert.equal(peaced.nations.find((nation) => nation.id === aggressorId)?.stability, 57);
  assert.deepEqual(
    peaced.tradeRoutes.map((route) => `${route.id}:${route.active}`),
    ['r_both:true', 'r_aggressor:true', 'r_defender:true', 'r_other:true']
  );
}],
  ['F1: an N5 war keeps its lane severed across cycles and reopens after peace', () => {
  const { campaign, war } = warFixture();
  const declared = applyWarDeclaration(campaign, war);
  const aggressorId = war.payload.aggressorId;
  const defenderId = war.payload.defenderId;
  const warRoute = declared.tradeRoutes.find((route) => route.id === 'r_both');
  assert.ok(warRoute);
  assert.equal(isTradeRouteBlocked(declared, warRoute), true, 'the war pair severs its own lane');
  assert.equal(isTradeRouteBlocked(campaign, warRoute), false, 'before the declaration the lane is legal');

  // The route refresh prices the severed lane at zero: clearing the war (but
  // nothing else) reopens it and adds exactly its net, AMS tax and resource tie.
  const state = ensureLivingWorld(declared);
  const peacedBeforeCycle: CampaignState = {
    ...declared,
    livingWorld: {
      ...state,
      relations: state.relations.map((relation) =>
        relation.pairKey === worldPairKey(aggressorId, defenderId)
          ? { ...relation, atWarWith: null, warSinceCycle: null }
          : relation
      ),
    },
  };
  const warred = refreshTradeRoutes(declared);
  const open = refreshTradeRoutes(peacedBeforeCycle);
  const openLane = open.routes.find((route) => route.id === 'r_both');
  assert.ok(openLane);
  assert.equal(openLane.active, true, 'without the war the same lane is legal');
  // F1-R (Wave 2): while the throne has not backed a side, every lane touching a
  // belligerent is severed — the pair lane alone is no longer the whole bill.
  const shut = warred.routes
    .filter((route) => !route.active)
    .map((route) => route.id)
    .sort();
  assert.deepEqual(
    shut,
    ['r_aggressor', 'r_both', 'r_defender'],
    'an unanswered war severs every belligerent lane'
  );
  const shutNet = shut.reduce(
    (sum, id) => sum + (open.routes.find((route) => route.id === id)?.netYield ?? 0),
    0
  );
  const shutTax = shut.reduce(
    (sum, id) => sum + (open.routes.find((route) => route.id === id)?.semanticTax ?? 0),
    0
  );
  assert.equal(open.totalNet - warred.totalNet, shutNet, 'the war lanes pay no net');
  assert.equal(open.totalTax - warred.totalTax, shutTax, 'the war lanes pay no AMS tax');
  assert.equal(
    open.resourceGains.promethium,
    (warred.resourceGains.promethium ?? 0) + shut.length,
    'the war lanes yield no resource'
  );

  const cycled = advanceGlobalCycle(declared);
  assert.equal(
    cycled.tradeRoutes.find((route) => route.id === 'r_both')?.active,
    false,
    'the next cycle cannot re-open a war-severed lane'
  );

  // Auto-peace clears `atWarWith`, so a later cycle may reopen the lane.
  const afterCycle = ensureLivingWorld(cycled);
  const peaced: CampaignState = {
    ...cycled,
    livingWorld: {
      ...afterCycle,
      relations: afterCycle.relations.map((relation) =>
        relation.pairKey === worldPairKey(aggressorId, defenderId)
          ? { ...relation, atWarWith: null, warSinceCycle: null }
          : relation
      ),
    },
  };
  const reopened = advanceGlobalCycle(peaced);
  assert.equal(
    reopened.tradeRoutes.find((route) => route.id === 'r_both')?.active,
    true,
    'a war that has ended no longer blocks the lane'
  );
}],
  ['F1-R: the backed side stays open, the other side stays cut, peace clears it', () => {
  const { campaign, war } = warFixture();
  const declared = applyWarDeclaration(campaign, war);
  const aggressorId = war.payload.aggressorId;
  const defenderId = war.payload.defenderId;
  const routeOf = (id: string) => {
    const route = declared.tradeRoutes.find((entry) => entry.id === id);
    assert.ok(route, id);
    return route;
  };

  // No answer: every belligerent lane is cut, including the pair lane.
  const unanswered = staged(declared, war);
  assert.equal(latestWarBacking(unanswered)?.backedNationId, null);
  assert.equal(isNationTradeBlockedByWar(unanswered, aggressorId), true);
  assert.equal(isNationTradeBlockedByWar(unanswered, defenderId), true);
  assert.equal(isTradeRouteBlockedByWar(unanswered, routeOf('r_both')), true);
  assert.equal(isTradeRouteBlockedByWar(unanswered, routeOf('r_aggressor')), true);
  assert.equal(isTradeRouteBlockedByWar(unanswered, routeOf('r_defender')), true);

  // Silence is durable: the war persists across a cycle and so does the block.
  const afterSilence = advanceGlobalCycle(unanswered);
  assert.equal(isNationTradeBlockedByWar(afterSilence, aggressorId), true);
  assert.equal(isNationTradeBlockedByWar(afterSilence, defenderId), true);

  // Back the aggressor: its lanes stay open, the defender's stay cut.
  const backedAggressor = respondToWorldDispatch(
    unanswered,
    war.id,
    'back_aggressor',
    makeDeps('magistrate')
  );
  assert.equal(backedAggressor.ok, true);
  const aggressorBacking = latestWarBacking(backedAggressor.state);
  assert.equal(aggressorBacking?.backedNationId, aggressorId);
  assert.equal(aggressorBacking?.warId, war.payload.warId);
  assert.equal(isNationTradeBlockedByWar(backedAggressor.state, aggressorId), false);
  assert.equal(isNationTradeBlockedByWar(backedAggressor.state, defenderId), true);
  assert.equal(isTradeRouteBlockedByWar(backedAggressor.state, routeOf('r_aggressor')), false);
  assert.equal(isTradeRouteBlockedByWar(backedAggressor.state, routeOf('r_defender')), true);
  assert.equal(
    isTradeRouteBlockedByWar(backedAggressor.state, routeOf('r_both')),
    true,
    'the pair lane is always blocked while the war lasts'
  );
  const afterAggressorCycle = advanceGlobalCycle(backedAggressor.state);
  assert.equal(
    isNationTradeBlockedByWar(afterAggressorCycle, defenderId),
    true,
    'the unbacked side stays cut across a cycle'
  );
  assert.equal(isNationTradeBlockedByWar(afterAggressorCycle, aggressorId), false);

  // Back the defender (fresh war): the mirror image.
  const backedDefender = respondToWorldDispatch(
    unanswered,
    war.id,
    'back_defender',
    makeDeps('magistrate')
  );
  assert.equal(backedDefender.ok, true);
  assert.equal(latestWarBacking(backedDefender.state)?.backedNationId, defenderId);
  assert.equal(isNationTradeBlockedByWar(backedDefender.state, defenderId), false);
  assert.equal(isNationTradeBlockedByWar(backedDefender.state, aggressorId), true);
  assert.equal(isTradeRouteBlockedByWar(backedDefender.state, routeOf('r_defender')), false);
  assert.equal(isTradeRouteBlockedByWar(backedDefender.state, routeOf('r_aggressor')), true);
  const afterDefenderCycle = advanceGlobalCycle(backedDefender.state);
  assert.equal(isNationTradeBlockedByWar(afterDefenderCycle, aggressorId), true);
  assert.equal(isNationTradeBlockedByWar(afterDefenderCycle, defenderId), false);

  // Peace clears the block on both sides and on the pair lane.
  const mediated = respondToWorldDispatch(
    unanswered,
    war.id,
    'mediate',
    makeDeps('magistrate')
  );
  assert.equal(mediated.ok, true);
  assert.equal(isNationTradeBlockedByWar(mediated.state, aggressorId), false);
  assert.equal(isNationTradeBlockedByWar(mediated.state, defenderId), false);
  assert.equal(isTradeRouteBlockedByWar(mediated.state, routeOf('r_both')), false);
  const afterPeaceCycle = advanceGlobalCycle(mediated.state);
  assert.equal(isTradeRouteBlockedByWar(afterPeaceCycle, routeOf('r_both')), false);
  assert.equal(isTradeRouteBlockedByWar(afterPeaceCycle, routeOf('r_aggressor')), false);
  assert.equal(isTradeRouteBlockedByWar(afterPeaceCycle, routeOf('r_defender')), false);

  // A non-belligerent is untouched by the helper.
  const bystander = declared.nations.find(
    (nation) => nation.id !== aggressorId && nation.id !== defenderId
  );
  assert.ok(bystander);
  assert.equal(isNationTradeBlockedByWar(unanswered, bystander.id), false);
}],
  ['the lapse templates cover every nation kind and never seize the treasury', () => {
  for (const kind of [
    'tribute_demand',
    'border_raid',
    'inter_nation_war',
    'alliance_offer',
  ] as const) {
    const logic = NATION_DISPATCH_LOGIC[kind];
    assert.ok(logic.relation, `${kind} has a relation lapse`);
    assert.equal(logic.relation.delta, -5);
    assert.equal(logic.player?.dinarii, undefined, 'lapse never touches dinarii');
  }

  // A lapsed tribute moves standing and suspicion, nothing else.
  const campaign = hostileCampaign();
  const dispatch = planNationDispatch({ campaign, seq: 1, stage: 'magistrate' });
  assert.ok(dispatch);
  const applied = applyWorldEffects(
    campaign,
    NATION_DISPATCH_LOGIC.tribute_demand,
    DEFAULT_LIVING_WORLD_DEPS,
    'lapse'
  );
  assert.equal(applied.dinarii, campaign.dinarii);
}],
];

















// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

type WarDispatch = Extract<WorldDispatch, { kind: 'inter_nation_war' }>;

interface WarFixture {
  campaign: CampaignState;
  war: WarDispatch;
}

/**
 * A world where only a foreign war is eligible: no nation can demand tribute
 * (stability 40), nobody is hostile, and one seeded pair hates each other.
 */
function warFixture(): WarFixture {
  let campaign = seedNationRelations(quietCampaign({ dinarii: 900 }));
  const pair = ensureLivingWorld(campaign).relations.find(
    (relation) => !relation.pairKey.includes('imperium')
  );
  assert.ok(pair);
  const [firstId, secondId] = pair.pairKey.split('|');
  assert.ok(firstId && secondId);
  const others = campaign.nations
    .map((nation) => nation.id)
    .filter((id) => id !== firstId && id !== secondId);
  const thirdA = others[0];
  const thirdB = others[1] ?? others[0];
  assert.ok(thirdA && thirdB);

  campaign = {
    ...campaign,
    nations: campaign.nations.map((nation) =>
      nation.id === firstId
        ? { ...nation, garrisonPower: 5, stability: 60, stance: 'neutral' }
        : nation.id === secondId
          ? { ...nation, garrisonPower: 2, stability: 60, stance: 'neutral' }
          : nation
    ),
    tradeRoutes: [
      route('r_both', firstId, secondId),
      route('r_aggressor', firstId, thirdA),
      route('r_defender', secondId, thirdA),
      route('r_other', thirdA, thirdB),
    ],
    livingWorld: {
      ...ensureLivingWorld(campaign),
      relations: ensureLivingWorld(campaign).relations.map((relation) =>
        relation.pairKey === pair.pairKey ? { ...relation, value: -50 } : relation
      ),
    },
  };

  const war = findDispatch(
    campaign,
    'magistrate',
    (dispatch) => dispatch.kind === 'inter_nation_war'
  );
  assert.ok(war && war.kind === 'inter_nation_war', 'a foreign war is eventually declared');
  assert.equal(war.payload.aggressorId, firstId, 'the stronger garrison attacks');
  assert.equal(war.payload.defenderId, secondId);
  assert.equal(war.payload.warId, `war_${firstId}_${secondId}_${campaign.cycle}`);
  assert.ok(war.title.includes('War'), war.title);
  return { campaign, war };
}

function route(id: string, from: string, to: string) {
  return {
    id,
    fromNationId: from,
    toNationId: to,
    resource: 'promethium' as const,
    grossYield: 10,
    semanticTax: 1,
    netYield: 9,
    active: true,
  };
}

test('livingWorldNations.test.ts — 17 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'livingWorldNations.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

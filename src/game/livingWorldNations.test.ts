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

test('W-3: nations are silent at citizen and may speak at magistrate', () => {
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
});

test('N1 tributes are affordable, and each answer moves what the guide says', () => {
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
});

test('N2 names a culprit, targets a real plant and can emit exactly one mission', () => {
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
});

test('N5 seeding is idempotent, deterministic and capped', () => {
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
});

test('N5 declaration severs the lanes, sets casus belli and starts the war clock', () => {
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
});

test('W-6: backing a side keeps its lanes open and cuts the other side', () => {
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
});

test('N5 mediate ends the war, reopens both coasts and costs 120', () => {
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
});

test('N5 keeps a four-cycle cooldown between foreign wars', () => {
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
});

test('N5 wars bleed and auto-peace after three cycles', () => {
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
});

test('F1: an N5 war keeps its lane severed across cycles and reopens after peace', () => {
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
  assert.equal(
    warred.routes.find((route) => route.id === 'r_both')?.active,
    false,
    'the war pair keeps the lane shut in the route refresh'
  );
  const openLane = open.routes.find((route) => route.id === 'r_both');
  assert.ok(openLane);
  assert.equal(openLane.active, true, 'without the war the same lane is legal');
  assert.equal(open.totalNet - warred.totalNet, openLane.netYield, 'the war lane pays no net');
  assert.equal(open.totalTax - warred.totalTax, openLane.semanticTax, 'the war lane pays no AMS tax');
  assert.equal(
    open.resourceGains.promethium,
    (warred.resourceGains.promethium ?? 0) + 1,
    'the war lane yields no resource'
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
});

test('the lapse templates cover every nation kind and never seize the treasury', () => {
  for (const kind of ['tribute_demand', 'border_raid', 'inter_nation_war'] as const) {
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
});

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

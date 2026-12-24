// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CORRIDOR_CLOSURE_CHANCE,
  CORRIDOR_CLOSURE_CYCLES,
  CORRIDOR_DEFS,
  CORRIDOR_IDS,
  CORRIDOR_THREAT_PER_CLOSURE,
  NAVAL_GARRISON_MIN,
  OVERLAND_YIELD_MULTIPLIER,
  closedCorridorCount,
  corridorClosureNotice,
  corridorIdsForNation,
  corridorThreatBonus,
  corridorYieldMultiplier,
  createInitialCorridors,
  effectiveClosures,
  isCorridorClosed,
  isOverlandRoute,
  isRouteClosedByCorridor,
  normalizeCorridors,
  routeCorridorIds,
  stepCorridors,
} from './corridorLedger';
import {
  advanceGlobalCycle,
  computeRouteEconomics,
  createInitialCampaign,
  establishTradeRoute,
  getTradeMultiplier,
  refreshTradeRoutes,
} from './strategyEngine';
import { assessImperialThreat } from './imperialMissionEngine';
import { normalizeCampaign } from './saveSystem';
import { applyWorldEffects, DEFAULT_LIVING_WORLD_DEPS } from './livingWorld/model';
import type { CampaignState, CorridorState, NationState, TradeRoute } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  roleId: 'magnate' as const,
  companionId: 'justiciar' as const,
  sigilId: 'trident' as const,
};

function base(): CampaignState {
  return createInitialCampaign(PROFILE);
}

function route(
  id: string,
  fromNationId: string,
  toNationId: string,
  active = true
): TradeRoute {
  return {
    id,
    fromNationId,
    toNationId,
    resource: 'promethium',
    grossYield: 10,
    semanticTax: 1,
    netYield: 9,
    active,
  };
}

function closedCorridor(
  id: CorridorState['id'],
  closedBy: string,
  closedAtCycle: number
): CorridorState {
  return {
    id,
    closedBy,
    closedAtCycle,
    reopensAtCycle: closedAtCycle + CORRIDOR_CLOSURE_CYCLES,
  };
}

function withStances(
  campaign: CampaignState,
  overrides: Record<string, Partial<NationState>>
): CampaignState {
  return {
    ...campaign,
    nations: campaign.nations.map((nation) => ({ ...nation, ...(overrides[nation.id] ?? {}) })),
  };
}

/* ---------------------------------- Data ---------------------------------- */

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['six chokepoints carry the full 22-nation transit payload', () => {
  assert.deepEqual(
    CORRIDOR_DEFS.map((def) => def.id),
    ['gibraltar', 'bosphorus', 'suez', 'hormuz', 'malacca', 'panama']
  );
  assert.deepEqual(CORRIDOR_IDS, CORRIDOR_DEFS.map((def) => def.id));
  const memberships = CORRIDOR_DEFS.reduce((sum, def) => sum + def.transits.length, 0);
  assert.equal(memberships, 22);
  // Every transiting nation is one of the ten existing powers.
  const nationIds = new Set(base().nations.map((nation) => nation.id));
  for (const def of CORRIDOR_DEFS) {
    for (const transit of def.transits) {
      assert.ok(nationIds.has(transit), `${def.id}: unknown transit ${transit}`);
    }
    assert.ok(def.transits.length >= 3, `${def.id} has a real transit list`);
    assert.ok(Number.isFinite(def.lat) && Number.isFinite(def.lng), `${def.id} is geo-anchored`);
  }
  assert.deepEqual(corridorIdsForNation('china'), ['suez', 'hormuz', 'malacca']);
  assert.equal(createInitialCorridors().length, 6);
  assert.ok(createInitialCorridors().every((entry) => entry.closedBy === null));
}],
  ['a lane transits the intersection of its endpoints; no intersection is overland', () => {
  assert.deepEqual(routeCorridorIds('europa', 'north_atlantic'), ['gibraltar']);
  assert.deepEqual(routeCorridorIds('china', 'india'), ['suez', 'hormuz', 'malacca']);
  assert.deepEqual(routeCorridorIds('mediterranean', 'southern_dominion'), []);
  assert.deepEqual(routeCorridorIds('eurasia', 'southern_dominion'), []);
  assert.deepEqual(routeCorridorIds('eurasia', 'australia'), []);
  assert.equal(isOverlandRoute('eurasia', 'southern_dominion'), true);
  assert.equal(isOverlandRoute('china', 'india'), false);
  // Overland pays a flat −35%; sea lanes pay full yield.
  assert.equal(corridorYieldMultiplier('eurasia', 'southern_dominion'), OVERLAND_YIELD_MULTIPLIER);
  assert.equal(corridorYieldMultiplier('eurasia', 'southern_dominion'), 0.65);
  assert.equal(corridorYieldMultiplier('china', 'india'), 1);
  // Unknown nation ids share no chokepoint → treated as overland, never crash.
  assert.deepEqual(routeCorridorIds('atlantis', 'europa'), []);
  assert.equal(isOverlandRoute('atlantis', 'europa'), true);
}],
  ['normalizeCorridors backfills six open chokepoints for legacy saves', () => {
  for (const raw of [undefined, null, 'garbage', 42, {}, []]) {
    const normalized = normalizeCorridors(raw);
    assert.equal(normalized.length, 6);
    assert.deepEqual(
      normalized.map((entry) => entry.id),
      CORRIDOR_IDS
    );
    assert.ok(normalized.every((entry) => entry.closedBy === null));
  }
}],
  ['normalizeCorridors keeps valid closures and repairs malformed ones', () => {
  const valid = closedCorridor('suez', 'china', 5);
  const normalized = normalizeCorridors([
    valid,
    valid, // duplicate ignored
    { id: 'nowhere', closedBy: 'china', closedAtCycle: 1, reopensAtCycle: 4 }, // unknown id
    { id: 'hormuz', closedBy: 'china', closedAtCycle: 5, reopensAtCycle: 5 }, // empty term
    { id: 'malacca', closedBy: '', closedAtCycle: 1, reopensAtCycle: 4 }, // no closer
    { id: 'panama', closedBy: 'china', closedAtCycle: 'x', reopensAtCycle: 4 }, // NaN cycle
    { id: 'gibraltar', closedBy: 'china', closedAtCycle: 1, reopensAtCycle: Number.NaN },
    null,
    'bosphorus',
  ]);
  assert.equal(normalized.length, 6);
  assert.deepEqual(normalized.find((entry) => entry.id === 'suez'), valid);
  for (const id of ['gibraltar', 'bosphorus', 'hormuz', 'malacca', 'panama'] as const) {
    const entry = normalized.find((candidate) => candidate.id === id);
    assert.equal(entry?.closedBy, null, `${id} reopened`);
    assert.equal(entry?.closedAtCycle, null);
    assert.equal(entry?.reopensAtCycle, null);
  }
}],
  ['saveSystem normalizeCampaign backfills corridors for a legacy campaign', () => {
  const legacy: Record<string, unknown> = { ...base() };
  delete legacy.corridors;
  const loaded = normalizeCampaign(legacy as unknown as CampaignState);
  assert.equal(loaded.corridors?.length, 6);
  assert.ok(loaded.corridors?.every((entry) => entry.closedBy === null));

  const withJunk = normalizeCampaign({
    ...base(),
    corridors: [
      closedCorridor('malacca', 'china', 2),
      { id: 'bogus', closedBy: 'china', closedAtCycle: 0, reopensAtCycle: 3 },
    ] as unknown as CorridorState[],
  });
  assert.equal(withJunk.corridors?.length, 6);
  assert.equal(
    withJunk.corridors?.find((entry) => entry.id === 'malacca')?.closedBy,
    'china'
  );
}],
  ['no hostile naval power means no closure and the same state reference', () => {
  const allNeutral = withStances(
    base(),
    Object.fromEntries(base().nations.map((nation) => [nation.id, { stance: 'neutral' as const }]))
  );
  assert.equal(stepCorridors(allNeutral), allNeutral);

  // Hostile but below the naval garrison threshold (2) cannot project sea power.
  const weakHostile = withStances(allNeutral, {
    europa: { stance: 'hostile', garrisonPower: NAVAL_GARRISON_MIN - 1 },
    eurasia: { stance: 'hostile', garrisonPower: NAVAL_GARRISON_MIN - 1 },
    china: { stance: 'hostile', garrisonPower: NAVAL_GARRISON_MIN - 1 },
  });
  assert.equal(stepCorridors(weakHostile), weakHostile);
}],
  ['hostile naval powers close at most one corridor per cycle, only ones they transit', () => {
  let campaign = base();
  let closures = 0;
  let sawStacked = false;
  for (let i = 0; i < 12; i += 1) {
    const before = normalizeCorridors(campaign.corridors);
    const stepped = stepCorridors(campaign);
    const after = normalizeCorridors(stepped.corridors);
    const fresh = after.filter(
      (entry) =>
        entry.closedBy !== null &&
        entry.closedAtCycle === campaign.cycle &&
        before.find((prev) => prev.id === entry.id)?.closedAtCycle !== campaign.cycle
    );
    assert.ok(fresh.length <= 1, 'at most one new closure per cycle');
    for (const entry of fresh) {
      closures += 1;
      const closer = campaign.nations.find((nation) => nation.id === entry.closedBy);
      assert.ok(closer, 'the closer exists');
      assert.equal(closer?.stance, 'hostile', 'only a hostile power closes a corridor');
      assert.ok(
        (closer?.garrisonPower ?? 0) >= NAVAL_GARRISON_MIN,
        'the closer is a naval power'
      );
      assert.ok(
        corridorIdsForNation(entry.closedBy as string).includes(entry.id),
        'the closer transits the corridor it closes'
      );
      assert.equal(entry.reopensAtCycle, campaign.cycle + CORRIDOR_CLOSURE_CYCLES);
    }
    const live = effectiveClosures(stepped);
    if (live.length >= 2) sawStacked = true;
    campaign = { ...stepped, cycle: stepped.cycle + 1 };
  }
  assert.ok(closures >= 3, `a year of cycles produces closures (got ${closures})`);
  assert.ok(sawStacked, 'closures stack to multiple live fronts');
}],
  ['stepCorridors is deterministic for the same cycle and state', () => {
  const campaign = { ...base(), cycle: 3 };
  const first = stepCorridors(campaign);
  const second = stepCorridors({ ...base(), cycle: 3 });
  assert.deepEqual(first.corridors, second.corridors);
  assert.ok(CORRIDOR_CLOSURE_CHANCE > 0 && CORRIDOR_CLOSURE_CHANCE < 1);
}],
  ['a closure lasts three cycles and then lifts', () => {
  let campaign = base();
  let closedAt: number | null = null;
  let target: CorridorState | null = null;
  for (let i = 0; i < 30 && closedAt === null; i += 1) {
    const stepped = stepCorridors(campaign);
    const next = normalizeCorridors(stepped.corridors).find(
      (entry) => entry.closedBy !== null && entry.closedAtCycle === campaign.cycle
    );
    if (next) {
      closedAt = campaign.cycle;
      target = next;
      campaign = { ...stepped, cycle: stepped.cycle + 1 };
    } else {
      campaign = { ...stepped, cycle: stepped.cycle + 1 };
    }
  }
  assert.ok(closedAt !== null && target !== null, 'a closure eventually happens');
  const closed = target as CorridorState;
  const id = closed.id;

  const during = { ...campaign, cycle: (closedAt as number) + CORRIDOR_CLOSURE_CYCLES - 1 };
  assert.equal(isCorridorClosed(during, id), true, 'still closed on the last closed cycle');

  const due = { ...campaign, cycle: (closedAt as number) + CORRIDOR_CLOSURE_CYCLES };
  assert.equal(isCorridorClosed(due, id), false, 'the term has expired at reopensAtCycle');
  assert.equal(effectiveClosures(due).some((entry) => entry.id === id), false);

  // Clearing every hostile stance lifts the record on the next step.
  const calm = withStances(
    { ...due, cycle: (closedAt as number) + 1, corridors: normalizeCorridors(campaign.corridors) },
    Object.fromEntries(base().nations.map((nation) => [nation.id, { stance: 'neutral' as const }]))
  );
  const lifted = stepCorridors(calm);
  assert.equal(
    lifted.corridors?.find((entry) => entry.id === id)?.closedBy ?? null,
    null,
    'a corridor whose closer no longer projects hostile sea power reopens'
  );
}],
  ['allying the closer lifts its closure without waiting for the term', () => {
  const start = base();
  const closed: CampaignState = {
    ...start,
    cycle: 1,
    corridors: normalizeCorridors(start.corridors).map((entry) =>
      entry.id === 'suez' ? closedCorridor('suez', 'china', 1) : entry
    ),
  };
  assert.equal(isCorridorClosed(closed, 'suez'), true);
  const allied = withStances(closed, { china: { stance: 'allied' } });
  assert.equal(isCorridorClosed(allied, 'suez'), false);
  assert.equal(closedCorridorCount(allied), 0);
  assert.equal(corridorThreatBonus(allied), 0);
  // Step at a calm cycle (no new closure roll succeeds for the remaining hostile set).
  const lifted = stepCorridors(withStances(allied, {
    europa: { stance: 'neutral' },
    eurasia: { stance: 'neutral' },
  }));
  assert.equal(lifted.corridors?.find((entry) => entry.id === 'suez')?.closedBy ?? null, null);
}],
  ['a closed chokepoint severs only the sea lanes that transit it', () => {
  const start = base();
  const hostilePacific = withStances(start, { pacific: { stance: 'hostile' } });
  const campaign: CampaignState = {
    ...hostilePacific,
    cycle: 2,
    corridors: normalizeCorridors(hostilePacific.corridors).map((entry) =>
      entry.id === 'panama' ? closedCorridor('panama', 'pacific', 2) : entry
    ),
    tradeRoutes: [
      // pacific (the closer) is hostile; both endpoints of these lanes are not.
      route('r_panama', 'north_atlantic', 'southern_dominion'), // transits panama
      route('r_malacca', 'india', 'australia'), // transits malacca (open)
      route('r_overland', 'nigeria', 'australia'), // no shared chokepoint
    ],
  };
  assert.equal(isRouteClosedByCorridor(campaign, campaign.tradeRoutes[0]), true);
  assert.equal(isRouteClosedByCorridor(campaign, campaign.tradeRoutes[1]), false);
  assert.equal(isRouteClosedByCorridor(campaign, campaign.tradeRoutes[2]), false);

  const refreshed = refreshTradeRoutes(campaign);
  const byId = (id: string) => refreshed.routes.find((candidate) => candidate.id === id)!;
  assert.equal(byId('r_panama').active, false, 'a lane through a closed corridor goes dark');
  assert.equal(byId('r_malacca').active, true, 'a lane through an open corridor stays active');
  assert.equal(byId('r_overland').active, true, 'overland lanes are immune to naval closure');

  // The severed lane contributes nothing; the overland lane pays −35% yield.
  const mult = getTradeMultiplier(campaign);
  const northAtlantic = campaign.nations.find((nation) => nation.id === 'north_atlantic')!;
  const southern = campaign.nations.find((nation) => nation.id === 'southern_dominion')!;
  const nigeria = campaign.nations.find((nation) => nation.id === 'nigeria')!;
  const australia = campaign.nations.find((nation) => nation.id === 'australia')!;
  const expectedOverlandGross = Math.round(
    ((nigeria.tradeValue + australia.tradeValue) / 2.2) * mult * OVERLAND_YIELD_MULTIPLIER
  );
  // The persisted gross is the saturated gross (computeRouteEconomics).
  assert.equal(
    byId('r_overland').grossYield,
    computeRouteEconomics(expectedOverlandGross, campaign.tradeRoutes.length).gross
  );
  const expectedSeaGross = Math.round(
    ((northAtlantic.tradeValue + southern.tradeValue) / 2.2) * mult
  );
  assert.ok(expectedSeaGross > expectedOverlandGross, 'sea lanes out-earn the overland penalty');
}],
  ['establishTradeRoute prices an overland lane at −35% from the start', () => {
  const start = base();
  const citizen: CampaignState = {
    ...start,
    dinarii: 5_000,
    vetting: { ...start.vetting, completed: true, duelWon: true },
    currentOfficeId: 'civis',
    unlockedOfficeIds: ['aspirans', 'civis'],
    cycle: 2,
  };
  const opened = establishTradeRoute(citizen, 'eurasia', 'nigeria');
  assert.equal(isOverlandRoute('eurasia', 'nigeria'), true);
  const lane = opened.tradeRoutes.find(
    (candidate) =>
      candidate.fromNationId === 'eurasia' && candidate.toNationId === 'nigeria'
  );
  assert.ok(lane, 'the overland lane opens');
  const eurasia = citizen.nations.find((nation) => nation.id === 'eurasia')!;
  const nigeria = citizen.nations.find((nation) => nation.id === 'nigeria')!;
  const expectedGross = computeRouteEconomics(
    ((eurasia.tradeValue + nigeria.tradeValue) / 2.2) *
      getTradeMultiplier(citizen) *
      OVERLAND_YIELD_MULTIPLIER,
    opened.tradeRoutes.length
  ).gross;
  assert.equal(lane?.grossYield, expectedGross);

  const seaOpened = establishTradeRoute(opened, 'china', 'india');
  // Both endpoints are hostile in the default campaign, but the quotation still
  // uses the full sea-lane yield (full multiplier, no overland haircut).
  const seaLane = seaOpened.tradeRoutes.find(
    (candidate) => candidate.fromNationId === 'china' && candidate.toNationId === 'india'
  );
  const china = citizen.nations.find((nation) => nation.id === 'china')!;
  const india = citizen.nations.find((nation) => nation.id === 'india')!;
  const expectedSeaGross = computeRouteEconomics(
    ((china.tradeValue + india.tradeValue) / 2.2) * getTradeMultiplier(citizen),
    seaOpened.tradeRoutes.length
  ).gross;
  assert.equal(seaLane?.grossYield, expectedSeaGross);
}],
  ['advanceGlobalCycle steps the ledger, severs transiting lanes and announces the closure', () => {
  // From the seeded default campaign, cycle 7 closes the Suez Canal (China).
  const start = base();
  const campaign: CampaignState = {
    ...start,
    cycle: 7,
    corridors: createInitialCorridors(),
    tradeRoutes: [
      route('r_suez', 'mediterranean', 'india'), // both non-hostile, transits suez
      route('r_overland', 'nigeria', 'australia'), // both non-hostile, overland
    ],
  };
  const next = advanceGlobalCycle(campaign);
  const suez = next.corridors?.find((entry) => entry.id === 'suez');
  assert.equal(suez?.closedBy, 'china', 'China closes the Suez Canal at cycle 7');
  assert.equal(suez?.closedAtCycle, 7);
  assert.equal(suez?.reopensAtCycle, 7 + CORRIDOR_CLOSURE_CYCLES);
  assert.equal(next.cycle, 8);

  const suezLane = next.tradeRoutes.find((candidate) => candidate.id === 'r_suez');
  assert.equal(suezLane?.active, false, 'the lane through Suez flips inactive (dark red)');
  assert.equal(
    next.tradeRoutes.find((candidate) => candidate.id === 'r_overland')?.active,
    true,
    'the overland lane keeps trading'
  );
  assert.match(next.markusBriefing, /Rubrum Mare/);
  assert.match(next.markusBriefing, /closed/);
  assert.match(next.markusBriefing, /\+6 threat/);

  const afterThreat = assessImperialThreat(next);
  assert.ok(
    afterThreat.causes.some((cause) => /closed trade corridor/.test(cause)),
    'closed corridors appear among the threat causes'
  );
  assert.ok(corridorThreatBonus(next) >= CORRIDOR_THREAT_PER_CLOSURE, 'the live closure adds threat');
}],
  ['closures feed the imperial threat clock at +6 each, capped only by live closures', () => {
  const start = base();
  // A calm, high-dominance realm so the threat score starts well below its cap.
  const open: CampaignState = {
    ...start,
    cycle: 2,
    dominance: 95,
    oppositionPower: 0,
    dinarii: 5_000,
    vetting: { ...start.vetting, completed: true },
    corridors: createInitialCorridors(),
    nations: start.nations.map((nation) => ({
      ...nation,
      stance: nation.id === 'china' ? ('hostile' as const) : ('neutral' as const),
    })),
  };
  const twoClosed: CampaignState = {
    ...open,
    corridors: normalizeCorridors(open.corridors).map((entry) =>
      entry.id === 'suez'
        ? closedCorridor('suez', 'china', 2)
        : entry.id === 'malacca'
          ? closedCorridor('malacca', 'china', 2)
          : entry
    ),
  };
  assert.equal(CORRIDOR_THREAT_PER_CLOSURE, 6);
  assert.equal(closedCorridorCount(twoClosed), 2);
  assert.equal(corridorThreatBonus(twoClosed), 12);
  const openThreat = assessImperialThreat(open);
  const closedThreat = assessImperialThreat(twoClosed);
  assert.equal(closedThreat.score - openThreat.score, 12);
  assert.ok(
    closedThreat.causes.some((cause) => cause.includes('2 closed trade corridors')),
    'both closures are named as a threat cause'
  );

  // Expired closures stop adding threat.
  const expired: CampaignState = { ...twoClosed, cycle: 2 + CORRIDOR_CLOSURE_CYCLES };
  assert.equal(corridorThreatBonus(expired), 0);
  assert.equal(assessImperialThreat(expired).score, openThreat.score);
}],
  ['corridorClosureNotice is empty with no fresh closure and names the fresh one', () => {
  const start = base();
  assert.equal(corridorClosureNotice(start), '');
  const withClosure: CampaignState = {
    ...start,
    cycle: 2,
    corridors: normalizeCorridors(start.corridors).map((entry) =>
      entry.id === 'hormuz' ? closedCorridor('hormuz', 'china', 2) : entry
    ),
  };
  const notice = corridorClosureNotice(withClosure);
  assert.match(notice, /Celestial Mandate Directorate/);
  assert.match(notice, /Sinus Persicus/);
  assert.match(notice, /Strait of Hormuz/);
  assert.match(notice, /3 cycles/);
  // A later cycle does not re-announce an old closure.
  assert.equal(corridorClosureNotice({ ...withClosure, cycle: 3 }), '');
}],
  ['effectiveClosures ignores closures whose closer was subjugated or disarmed', () => {
  const start = base();
  const closed: CampaignState = {
    ...start,
    cycle: 1,
    corridors: normalizeCorridors(start.corridors).map((entry) =>
      entry.id === 'gibraltar' ? closedCorridor('gibraltar', 'europa', 1) : entry
    ),
  };
  assert.equal(closedCorridorCount(closed), 1);
  assert.equal(closedCorridorCount(withStances(closed, { europa: { stance: 'subjugated' } })), 0);
  assert.equal(
    closedCorridorCount(withStances(closed, { europa: { garrisonPower: NAVAL_GARRISON_MIN - 1 } })),
    0
  );
}],
  ['F4: a dispatch set_trade_route answer cannot reopen a lane through a closed corridor', () => {
  const start = base();
  const hostilePacific = withStances(start, { pacific: { stance: 'hostile' } });
  const campaign: CampaignState = {
    ...hostilePacific,
    cycle: 2,
    corridors: normalizeCorridors(hostilePacific.corridors).map((entry) =>
      entry.id === 'panama' ? closedCorridor('panama', 'pacific', 2) : entry
    ),
    tradeRoutes: [
      // north_atlantic↔southern_dominion transits Panama (closed, closer not
      // an endpoint); india↔australia transits Malacca (open).
      route('r_panama', 'north_atlantic', 'southern_dominion', false),
      route('r_malacca', 'india', 'australia', false),
    ],
  };
  const reopen = (state: CampaignState, nationId: string) =>
    applyWorldEffects(
      state,
      { commands: [{ kind: 'set_trade_route', nationId, active: true }] },
      DEFAULT_LIVING_WORLD_DEPS,
      'F4 regression'
    );

  // North Atlantic transits the closed Panama Canal: its lane must stay dark.
  const blocked = reopen(campaign, 'north_atlantic');
  assert.equal(
    blocked.tradeRoutes.find((candidate) => candidate.id === 'r_panama')?.active,
    false,
    'a dispatch answer cannot flip a closed-corridor lane to active'
  );

  // India's lane transits Malacca, which is open: reopening still works.
  const opened = reopen(campaign, 'india');
  assert.equal(
    opened.tradeRoutes.find((candidate) => candidate.id === 'r_malacca')?.active,
    true,
    'an open-corridor lane still reopens on a dispatch answer'
  );
  assert.equal(opened.tradeRoutes.find((candidate) => candidate.id === 'r_panama')?.active, false);

  // Once the three-cycle term expires, the same answer reopens the Panama lane.
  const expired = reopen(
    { ...campaign, cycle: 2 + CORRIDOR_CLOSURE_CYCLES },
    'north_atlantic'
  );
  assert.equal(
    expired.tradeRoutes.find((candidate) => candidate.id === 'r_panama')?.active,
    true,
    'after expiry the dispatch answer reopens the lane'
  );

  // A closing answer (active:false) still darkens an open lane.
  const closed = applyWorldEffects(
    opened,
    { commands: [{ kind: 'set_trade_route', nationId: 'india', active: false }] },
    DEFAULT_LIVING_WORLD_DEPS,
    'F4 regression'
  );
  assert.equal(
    closed.tradeRoutes.find((candidate) => candidate.id === 'r_malacca')?.active,
    false
  );
}],
];


/* ------------------------------ Normalization ------------------------------ */




/* ---------------------------------- Step ---------------------------------- */






/* ------------------------------ Route economy ------------------------------ */



/* ------------------------------- Cycle wiring ------------------------------- */





/* ------------------------------ Review finding F4 ------------------------------ */


test('corridorLedger.test.ts — 17 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'corridorLedger.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

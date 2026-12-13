/**
 * Nation agency — the four verbs a foreign power may initiate toward the
 * throne (spec §2.1 W2, §5.2, Wave 2 §2):
 *
 * - **N1 `tribute_demand`** — a strong, unfriendly nation bills the throne.
 * - **N2 `border_raid`** — a *named* culprit nation raids a real target.
 * - **N3 `alliance_offer`** — a friendly power proposes a pact; the throne may
 *   accept, decline or counter.
 * - **N5 `inter_nation_war`** — two foreign powers go to war; the throne may
 *   back a side, mediate, or sell arms.
 *
 * Everything here is deterministic: no `Math.random()`, no `Date.now()`. Each
 * planner draws from its own `hashString32` seed, so planner order cannot
 * change planner output. Effects are declarative — this module never writes
 * campaign state except to ask `applyWorldEffects` (the single resolver) to.
 */
import {
  type CampaignState,
  type AllianceOfferPayload,
  type NationRelation,
  type NationState,
  type ProgressionStage,
  type WorldDispatch,
  type WorldDispatchBase,
  type WorldEffectDelta,
  type WorldParticipant,
  type WorldResponse,
  WORLD_PLAYER_ACTOR_ID,
} from '../types';
import {
  applyWorldEffects,
  DEFAULT_LIVING_WORLD_DEPS,
  ensureLivingWorld,
  pickFromPool,
  poolIndex,
  roll01,
  withExtraEffects,
  worldDispatchId,
  worldDispatchSeed,
  worldPairKey,
  WORLD_LIMITS,
  worldStageAtLeast,
} from './model';

const PLAYER_NAME = 'The Imperium';

/** Slots: `{nation}`, `{amount}`, `{target}`. */
const TRIBUTE_TITLES = [
  '{nation} Demands its Due',
  'An Invoice from {nation}',
  'Tribute, or Consequences',
];
const TRIBUTE_BODIES = [
  '{nation} sends a sealed bronze tablet: {amount} DA by the next cycle, or its guilds close their gates to Atlantis.',
  'The ambassador of {nation} does not bow. The court of {nation} requires {amount} DA as a sign of good faith.',
  'A delegation from {nation} lays a bill on the marble: {amount} DA, and they will call the matter settled.',
];
const TRIBUTE_REPLIES = {
  pay: 'The treasury opens. {nation} pockets the tribute and its court grows a little warmer.',
  refuse: 'The tablet is returned unscratched. {nation} takes it as an insult and begins to count its legions.',
  counter: 'The throne offers half. {nation} signs, and the underhandedness is noted approvingly.',
};

const RAID_TITLES = [
  'Border Raid: {nation}',
  'Saboteurs from {nation}',
  'The {target} Burns',
];
const RAID_BODIES = [
  'Raiders bearing the marks of {nation} cut the fence-line and reach {target}. {amount} units of energy are gone before the militia answers.',
  'A {nation} strike team was seen at {target} this cycle. {amount} units of output were lost, and the garrison laughs about it.',
  'The regulator of {nation} denies everything. {target} is damaged all the same — {amount} units of energy lost.',
];
const RAID_REPLIES = {
  retaliate: 'The order goes out: a standing siege against {nation}. Their stability bleeds, and they will remember.',
  fortify: 'The throne pays for walls instead of blood. {nation} finds the border suddenly expensive to cross.',
  negotiate: '{nation} accepts a settlement and withdraws. Both courts pretend the raid was never ordered.',
  ignore: 'The breach is patched by workmen. The mob notices the throne did nothing.',
};

const WAR_TITLES = [
  'War Between {aggressor} and {defender}',
  '{aggressor} Marches on {defender}',
  'A Foreign War: {aggressor} against {defender}',
];
const WAR_BODIES = [
  '{aggressor} has declared war on {defender}. The lanes that cross both coasts are already unsafe, and both courts want to know where Atlantis stands.',
  'Legions of {aggressor} cross into {defender}. Caravans flying Atlantean colours are being stopped on both sides of the line.',
  'The quarrel between {aggressor} and {defender} has become a war. The Chancery notes that trade through either coast is now a gamble.',
];
const WAR_REPLIES = {
  backAggressor: 'Atlantis backs {aggressor}. {defender} recalls its envoy, and the throne gains a dangerous friend.',
  backDefender: 'Atlantis backs {defender}. {aggressor} calls the throne a hypocrite and cuts what it can reach.',
  mediate: 'Atlantean envoys sit both courts down. The war ends with grudges on every side — and a debt to the throne.',
  sellArms: 'The throne sells to both sides. The coin is good. The contempt is general.',
};

const ALLIANCE_TITLES = [
  'An Offer from {nation}',
  '{nation} Proposes a Pact',
  'The Envoy of {nation} Comes Bearing Terms',
];
const ALLIANCE_BODIES = [
  '{nation} offers the throne {terms}. Its ambassador waits for an answer that will be remembered.',
  'The envoy of {nation} lays out {terms} on the marble, and asks only that Atlantis choose a friend before the next war chooses for it.',
  '{nation} proposes {terms}. The offer is generous in public and conditional in the margin.',
];
const ALLIANCE_REPLIES = {
  accept: 'The pact is sworn. {nation} calls Atlantis friend, and its court prepares to be seen with the throne.',
  decline: 'The offer is declined with compliments. {nation} withdraws its envoy, and its court hardens by a degree.',
  counter:
    'The throne returns a counter-proposal. {nation} accepts the delay — and the treasury will hear its terms next cycle.',
};
const ALLIANCE_TERMS: ReadonlyArray<AllianceOfferPayload['terms']> = ['pact', 'trade', 'tribute'];
const ALLIANCE_TERMS_LABELS: Record<AllianceOfferPayload['terms'], string> = {
  pact: 'a mutual defence pact',
  trade: 'a tariff union',
  tribute: 'a tribute arrangement',
};
/** A pact needs a court that already half-trusts the throne. */
const ALLIANCE_OFFER_MIN_STANDING = 20;

export interface PlanNationDispatchArgs {
  campaign: CampaignState;
  /** The sequence number the dispatch will be created with. */
  seq: number;
  stage: ProgressionStage;
}

/**
 * The N1 → N3 → N2 → N5 ladder: the first eligible nation action wins, at most
 * one per call. A countered alliance offer schedules one chained tribute
 * demand ahead of the ladder (Wave 2 §2: "chained next cycle (`chainId`)") —
 * no `WorldCommand` can create a dispatch, so the planner materializes the
 * follow-up itself on the next step and tags it with the parent's id.
 * Nations do not speak at `citizen` (spec §5.2, §13.2 #9).
 */
export function planNationDispatch(args: PlanNationDispatchArgs): WorldDispatch | null {
  const campaign = args?.campaign;
  const stage = args?.stage;
  if (!campaign || typeof stage !== 'string') return null;
  if (!worldStageAtLeast(stage, 'magistrate')) return null;
  const cycle = cycleOf(campaign);
  const seq = Math.max(1, Math.trunc(finite(args.seq, 1)));
  return (
    planCounteredAllianceFollowUp(campaign, cycle, seq) ??
    planTributeDemand(campaign, cycle, seq) ??
    planAllianceOffer(campaign, cycle, seq) ??
    planBorderRaid(campaign, cycle, seq) ??
    planInterNationWar(campaign, cycle, seq)
  );
}

// ---------------------------------------------------------------------------
// Seeding the pair ledger
// ---------------------------------------------------------------------------

/**
 * Seed one `NationRelation` per unordered nation pair (idempotent). The player's
 * own standing is recorded lazily, the first time a dispatch moves it.
 */
export function seedNationRelations(campaign: CampaignState): CampaignState {
  const nations = nationList(campaign);
  if (nations.length < 2) return campaign;
  const state = ensureLivingWorld(campaign);
  const known = new Set(state.relations.map((relation) => relation.pairKey));
  const created: NationRelation[] = [];
  for (let i = 0; i < nations.length; i += 1) {
    for (let j = i + 1; j < nations.length; j += 1) {
      const a = nations[i];
      const b = nations[j];
      if (!a?.id || !b?.id || a.id === b.id) continue;
      const pairKey = worldPairKey(a.id, b.id);
      if (known.has(pairKey)) continue;
      known.add(pairKey);
      created.push({
        pairKey,
        value: seededRelationValue(a, b),
        casusBelli: null,
        atWarWith: null,
        warSinceCycle: null,
        lastEventCycle: 0,
      });
    }
  }
  if (created.length === 0) return campaign;
  return {
    ...campaign,
    livingWorld: {
      ...state,
      relations: [...state.relations, ...created].slice(0, WORLD_LIMITS.maxRelations),
    },
  };
}

function seededRelationValue(a: NationState, b: NationState): number {
  const sameMoralStance = (a.moralStance ?? 'neutral') === (b.moralStance ?? 'neutral');
  const bothHostile = a.stance === 'hostile' && b.stance === 'hostile';
  const oneAlliedOneHostile =
    a.stance !== b.stance &&
    [a, b].some((nation) => nation.stance === 'allied') &&
    [a, b].some((nation) => nation.stance === 'hostile');
  return clamp(
    (sameMoralStance ? 25 : -10) + (bothHostile ? -30 : 0) + (oneAlliedOneHostile ? -20 : 0),
    -100,
    100
  );
}

// ---------------------------------------------------------------------------
// N1 — tribute_demand
// ---------------------------------------------------------------------------

function planTributeDemand(
  campaign: CampaignState,
  cycle: number,
  seq: number
): WorldDispatch | null {
  const nations = nationList(campaign);
  const pool = nations
    .filter(
      (nation) =>
        (nation.stance === 'hostile' ||
          (nation.stance === 'neutral' && finite(nation.tradeValue, 0) >= 120)) &&
        finite(nation.stability, 0) >= 55 &&
        !pendingFromNation(campaign, nation.id, 'tribute_demand')
    )
    .sort(
      (a, b) =>
        finite(b.garrisonPower, 1) * 100 +
          finite(b.tradeValue, 0) -
          (finite(a.garrisonPower, 1) * 100 + finite(a.tradeValue, 0)) ||
        a.id.localeCompare(b.id)
    );
  if (pool.length === 0) return null;

  const poolSeed = worldDispatchSeed('tribute_demand', cycle, seq, pool.map((n) => n.id).join(','));
  const nation = pool[poolIndex(poolSeed, pool.length)];
  if (!nation) return null;
  return buildTributeDemand(cycle, seq, nation, null);
}

/**
 * Build one N1 dispatch for a chosen nation. `chainId` is set only for the
 * follow-up to a countered `alliance_offer`; the amount, templates and
 * responses are identical to an ordinary tribute demand (Wave 2 §2).
 */
function buildTributeDemand(
  cycle: number,
  seq: number,
  nation: NationState,
  chainId: string | null
): WorldDispatch {
  const seed = worldDispatchSeed('tribute_demand', cycle, seq, nation.id);
  const amountDinarii = clamp(Math.round(finite(nation.tradeValue, 0) * 0.6), 60, 180);
  const slots = { nation: nation.name, amount: String(amountDinarii), target: '' };

  const responses: WorldResponse[] = [
    {
      id: 'pay',
      label: `Pay ${amountDinarii} DA`,
      hint: `Costs ${amountDinarii} DA · their standing +12 · their court steady (+4)`,
      requiresDinarii: amountDinarii,
      effects: {
        relation: { aId: nation.id, bId: WORLD_PLAYER_ACTOR_ID, delta: 12 },
        nation: { nationId: nation.id, stability: 4 },
        player: { dominance: -1 },
      },
      outcomeText: format(TRIBUTE_REPLIES.pay, slots),
    },
    {
      id: 'refuse',
      label: 'Refuse the demand',
      hint: 'Free · their standing −15 · their court rattled (−6) · opposition +3 · casus belli',
      requiresDinarii: 0,
      effects: {
        relation: {
          aId: nation.id,
          bId: WORLD_PLAYER_ACTOR_ID,
          delta: -15,
          casusBelli: 'unpaid_tribute',
        },
        nation: { nationId: nation.id, stability: -6 },
        player: { oppositionPower: 3 },
      },
      outcomeText: format(TRIBUTE_REPLIES.refuse, slots),
    },
    {
      id: 'counter',
      label: `Counter at ${Math.max(1, Math.round(amountDinarii / 2))} DA`,
      hint: `Costs ${Math.max(1, Math.round(amountDinarii / 2))} DA · their standing +4 · shadow +2`,
      requiresDinarii: Math.max(1, Math.round(amountDinarii / 2)),
      effects: {
        relation: { aId: nation.id, bId: WORLD_PLAYER_ACTOR_ID, delta: 4 },
        player: { shadow: 2 },
      },
      outcomeText: format(TRIBUTE_REPLIES.counter, slots),
    },
  ];

  return buildDispatch({
    kind: 'tribute_demand',
    cycle,
    seq,
    seed,
    source: 'nation',
    actor: nation,
    title: format(pickFromPool(TRIBUTE_TITLES, seed, TRIBUTE_TITLES[0]), slots),
    body: format(pickFromPool(TRIBUTE_BODIES, seed >>> 3, TRIBUTE_BODIES[0]), slots),
    participants: nationParticipants(nation, 'actor'),
    responses,
    payload: { nationId: nation.id, amountDinarii },
    linkedRouteIds: [],
    chainId,
  });
}

/**
 * Wave 2 §2 — the follow-up to a **countered** alliance offer: a tribute
 * demand for the same nation, created on a later step and linked through
 * `chainId` (the countered dispatch's id). A `WorldCommand` cannot create a
 * dispatch, so this planner is the chain: the spec's "chained next cycle
 * (`chainId`)" is honored literally, and because it is a real record the
 * ledger, the lapse rule and the caps all apply unchanged.
 */
function planCounteredAllianceFollowUp(
  campaign: CampaignState,
  cycle: number,
  seq: number
): WorldDispatch | null {
  const state = ensureLivingWorld(campaign);
  const candidates = [...state.dispatches, ...state.history]
    .filter(
      (dispatch): dispatch is Extract<WorldDispatch, { kind: 'alliance_offer' }> =>
        dispatch.kind === 'alliance_offer' && dispatch.chosenResponseId === 'counter'
    )
    .filter((dispatch) => {
      const resolved = dispatch.resolvedCycle ?? dispatch.cycle;
      // The chain fires next cycle, and waits up to the dispatch TTL if the
      // pending cap kept the planners quiet for a cycle.
      return resolved <= cycle - 1 && resolved > cycle - (WORLD_LIMITS.ttlCycles + 1);
    })
    .filter((dispatch) => !chainedFollowUpExists(state, dispatch.id))
    .sort(
      (a, b) =>
        (a.resolvedCycle ?? a.cycle) - (b.resolvedCycle ?? b.cycle) ||
        a.id.localeCompare(b.id)
    );

  for (const parent of candidates) {
    const nation = nationList(campaign).find(
      (entry) => entry.id === parent.payload.nationId
    );
    if (!nation) continue;
    // A court that has since been bound to the throne (allied or subjugated)
    // no longer sends the follow-up: the counter's premise has changed.
    if (nation.stance === 'allied' || nation.stance === 'subjugated') continue;
    if (pendingFromNation(campaign, nation.id, 'tribute_demand')) continue;
    return buildTributeDemand(cycle, seq, nation, parent.id);
  }
  return null;
}

/** True when any live or historical dispatch already chains off `parentId`. */
function chainedFollowUpExists(
  state: ReturnType<typeof ensureLivingWorld>,
  parentId: string
): boolean {
  return [...state.dispatches, ...state.history].some(
    (dispatch) => dispatch.chainId === parentId
  );
}

// ---------------------------------------------------------------------------
// N3 — alliance_offer
// ---------------------------------------------------------------------------

/**
 * A friendly power proposes a pact (Wave 2 §2). Eligibility, in order:
 * - stance `neutral` (never hostile, never subjugated, never already allied);
 * - not at war with the Imperium;
 * - pair standing with the throne `>= 20`;
 * - no `alliance_offer` already pending anywhere for that nation.
 *
 * The draw is per nation (`worldDispatchSeed`), so planner order cannot change
 * the result and a higher-standing court is likelier to speak. The eligible
 * courts are walked in standing order and the first passing roll wins.
 */
function planAllianceOffer(
  campaign: CampaignState,
  cycle: number,
  seq: number
): WorldDispatch | null {
  const state = ensureLivingWorld(campaign);
  const eligible = nationList(campaign)
    .filter((nation) => nation.stance === 'neutral')
    .filter((nation) => playerRelation(campaign, nation.id) >= ALLIANCE_OFFER_MIN_STANDING)
    .filter((nation) => !atWarWithPlayer(state, nation.id))
    .filter((nation) => !pendingFromNation(campaign, nation.id, 'alliance_offer'))
    .map((nation) => ({ nation, standing: playerRelation(campaign, nation.id) }))
    .sort(
      (a, b) =>
        b.standing - a.standing ||
        finite(b.nation.garrisonPower, 1) - finite(a.nation.garrisonPower, 1) ||
        a.nation.id.localeCompare(b.nation.id)
    );

  for (const { nation, standing } of eligible) {
    const seed = worldDispatchSeed('alliance_offer', cycle, seq, nation.id);
    const chance = clamp(0.3 + standing / 200, 0.3, 0.75);
    if (roll01(seed) >= chance) continue;
    return buildAllianceOffer(cycle, seq, nation, seed);
  }
  return null;
}

function buildAllianceOffer(
  cycle: number,
  seq: number,
  nation: NationState,
  seed: number
): WorldDispatch {
  const terms = ALLIANCE_TERMS[poolIndex(seed, ALLIANCE_TERMS.length)] ?? 'pact';
  const slots = {
    nation: nation.name,
    terms: ALLIANCE_TERMS_LABELS[terms],
    amount: '',
    target: '',
  };

  const responses: WorldResponse[] = [
    {
      id: 'accept',
      label: 'Swear the pact',
      hint: 'Costs 200 DA · they become allied · standing +15 · opposition −3',
      requiresDinarii: 200,
      effects: {
        relation: { aId: nation.id, bId: WORLD_PLAYER_ACTOR_ID, delta: 15 },
        nation: { nationId: nation.id, stance: 'allied' },
        player: { oppositionPower: -3 },
      },
      outcomeText: format(ALLIANCE_REPLIES.accept, slots),
    },
    {
      id: 'decline',
      label: 'Decline the offer',
      hint: 'Free · standing −8 · their court rattled (−2)',
      requiresDinarii: 0,
      effects: {
        relation: { aId: nation.id, bId: WORLD_PLAYER_ACTOR_ID, delta: -8 },
        nation: { nationId: nation.id, stability: -2 },
      },
      outcomeText: format(ALLIANCE_REPLIES.decline, slots),
    },
    {
      id: 'counter',
      label: 'Counter with 120 DA',
      hint: 'Costs 120 DA · standing +8 · they stay neutral · a tribute demand follows next cycle',
      requiresDinarii: 120,
      effects: {
        relation: { aId: nation.id, bId: WORLD_PLAYER_ACTOR_ID, delta: 8 },
      },
      outcomeText: format(ALLIANCE_REPLIES.counter, slots),
    },
  ];

  return buildDispatch({
    kind: 'alliance_offer',
    cycle,
    seq,
    seed,
    source: 'nation',
    actor: nation,
    title: format(pickFromPool(ALLIANCE_TITLES, seed, ALLIANCE_TITLES[0] ?? ''), slots),
    body: format(pickFromPool(ALLIANCE_BODIES, seed >>> 3, ALLIANCE_BODIES[0] ?? ''), slots),
    participants: nationParticipants(nation, 'actor'),
    responses,
    payload: { nationId: nation.id, terms },
    linkedRouteIds: [],
  });
}

function atWarWithPlayer(
  state: ReturnType<typeof ensureLivingWorld>,
  nationId: string
): boolean {
  const pairKey = worldPairKey(nationId, WORLD_PLAYER_ACTOR_ID);
  return state.relations.some(
    (relation) => relation.pairKey === pairKey && relation.atWarWith !== null
  );
}

// ---------------------------------------------------------------------------
// N2 — border_raid
// ---------------------------------------------------------------------------

function planBorderRaid(campaign: CampaignState, cycle: number, seq: number): WorldDispatch | null {
  const nations = nationList(campaign);
  const hostile = nations
    .filter((nation) => nation.stance === 'hostile')
    .sort(
      (a, b) =>
        finite(b.garrisonPower, 1) - finite(a.garrisonPower, 1) ||
        playerRelation(campaign, a.id) - playerRelation(campaign, b.id) ||
        a.id.localeCompare(b.id)
    );
  if (hostile.length === 0) return null;
  const culprit = hostile[0];
  if (pendingFromNation(campaign, culprit.id, 'border_raid')) return null;

  const seed = worldDispatchSeed('border_raid', cycle, seq, culprit.id);
  if (roll01(seed) >= Math.min(0.6, 0.3 + 0.06 * hostile.length)) return null;

  const plant = unsabotagedPlants(campaign)[0] ?? null;
  const targetKind: 'power_plant' | 'data_sanctuary' = plant
    ? 'power_plant'
    : 'data_sanctuary';
  const targetId = plant ? plant.id : null;
  const energyLoss = 12 + 6 * Math.max(1, Math.trunc(finite(culprit.garrisonPower, 1)));
  const targetName = plant ? plant.name : 'the data sanctuary';
  const slots = { nation: culprit.name, amount: String(energyLoss), target: targetName };

  const responses: WorldResponse[] = [
    {
      id: 'retaliate',
      label: 'Retaliate in kind',
      hint: 'Free · their standing −20 · their court rattled (−8) · issues one standing siege mission',
      requiresDinarii: 0,
      effects: {
        relation: { aId: culprit.id, bId: WORLD_PLAYER_ACTOR_ID, delta: -20 },
        nation: { nationId: culprit.id, stability: -8 },
        commands: [{ kind: 'issue_standing_mission', nationId: culprit.id }],
      },
      outcomeText: format(RAID_REPLIES.retaliate, slots),
    },
    {
      id: 'fortify_and_demand',
      label: 'Fortify the border, then demand restitution',
      hint: 'Costs 120 DA · their standing +2 · the border is fortified for 6 cycles',
      requiresDinarii: 120,
      effects: {
        relation: { aId: culprit.id, bId: WORLD_PLAYER_ACTOR_ID, delta: 2 },
        player: { fortifiedCycles: 6 },
      },
      outcomeText: format(RAID_REPLIES.fortify, slots),
    },
    {
      id: 'negotiate',
      label: 'Negotiate a settlement',
      hint: 'Costs 80 DA · their standing +10 · their court steady (+3) · opposition +1',
      requiresDinarii: 80,
      effects: {
        relation: { aId: culprit.id, bId: WORLD_PLAYER_ACTOR_ID, delta: 10 },
        nation: { nationId: culprit.id, stability: 3 },
        player: { oppositionPower: 1 },
      },
      outcomeText: format(RAID_REPLIES.negotiate, slots),
    },
    {
      id: 'ignore',
      label: 'Ignore the raid',
      hint: `Free · ${energyLoss} energy lost · dominance −1 · opposition +2`,
      requiresDinarii: 0,
      effects: {
        player: {
          energyStockpile: -energyLoss,
          dominance: -1,
          oppositionPower: 2,
        },
      },
      outcomeText: format(RAID_REPLIES.ignore, slots),
    },
  ];

  return buildDispatch({
    kind: 'border_raid',
    cycle,
    seq,
    seed,
    source: 'nation',
    actor: culprit,
    title: format(pickFromPool(RAID_TITLES, seed, RAID_TITLES[0]), slots),
    body: format(pickFromPool(RAID_BODIES, seed >>> 3, RAID_BODIES[0]), slots),
    participants: nationParticipants(culprit, 'actor'),
    responses,
    payload: { nationId: culprit.id, targetKind, targetId, energyLoss },
    linkedRouteIds: [],
  });
}

// ---------------------------------------------------------------------------
// N5 — inter_nation_war
// ---------------------------------------------------------------------------

function planInterNationWar(campaign: CampaignState, cycle: number, seq: number): WorldDispatch | null {
  if (interNationWarCoolingDown(campaign, cycle)) return null;
  const nations = nationList(campaign);
  if (nations.length < 2) return null;

  const state = ensureLivingWorld(seedNationRelations(campaign));
  const candidates = state.relations
    .filter(
      (relation) =>
        !pairIncludesPlayer(relation.pairKey) &&
        relation.atWarWith === null &&
        finite(relation.value, 0) <= -20
    )
    .sort((a, b) => a.value - b.value || a.pairKey.localeCompare(b.pairKey));
  const candidate = candidates[0];
  if (!candidate) return null;

  const pairSeed = worldDispatchSeed('inter_nation_war', cycle, seq, candidate.pairKey);
  const hostileCount = nations.filter((nation) => nation.stance === 'hostile').length;
  if (roll01(pairSeed) >= 0.35 + Math.min(0.25, hostileCount * 0.05)) return null;

  const [firstId, secondId] = candidate.pairKey.split('|');
  const first = nations.find((nation) => nation.id === firstId);
  const second = nations.find((nation) => nation.id === secondId);
  if (!first || !second) return null;

  const aggressor =
    finite(first.garrisonPower, 1) === finite(second.garrisonPower, 1)
      ? first.id <= second.id
        ? first
        : second
      : finite(first.garrisonPower, 1) > finite(second.garrisonPower, 1)
        ? first
        : second;
  const defender = aggressor.id === first.id ? second : first;
  const warId = `war_${aggressor.id}_${defender.id}_${cycle}`;
  const seed = worldDispatchSeed('inter_nation_war', cycle, seq, candidate.pairKey);
  const slots = { aggressor: aggressor.name, defender: defender.name, amount: '', target: '' };
  const linkedRouteIds = routesTouching(campaign, [aggressor.id, defender.id])
    .filter((route) => route.active)
    .map((route) => route.id)
    .slice(0, 12);

  const responses: WorldResponse[] = [
    {
      id: 'back_aggressor',
      label: `Back ${aggressor.name}`,
      hint: `Costs 80 DA · ${aggressor.name} +20 · ${defender.name} −25 and −5 stability · ${aggressor.name}'s lanes stay open`,
      requiresDinarii: 80,
      effects: withExtraEffects(
        {
          relation: { aId: aggressor.id, bId: WORLD_PLAYER_ACTOR_ID, delta: 20 },
          commands: [
            { kind: 'set_trade_route', nationId: aggressor.id, active: true },
            { kind: 'set_trade_route', nationId: defender.id, active: false },
          ],
        },
        {
          relations: [
            { aId: defender.id, bId: WORLD_PLAYER_ACTOR_ID, delta: -25 },
          ],
          nations: [{ nationId: defender.id, stability: -5 }],
        }
      ),
      outcomeText: format(WAR_REPLIES.backAggressor, slots),
    },
    {
      id: 'back_defender',
      label: `Back ${defender.name}`,
      hint: `Costs 80 DA · ${defender.name} +20 · ${aggressor.name} −25 and −5 stability · ${defender.name}'s lanes stay open`,
      requiresDinarii: 80,
      effects: withExtraEffects(
        {
          relation: { aId: defender.id, bId: WORLD_PLAYER_ACTOR_ID, delta: 20 },
          commands: [
            { kind: 'set_trade_route', nationId: defender.id, active: true },
            { kind: 'set_trade_route', nationId: aggressor.id, active: false },
          ],
        },
        {
          relations: [
            { aId: aggressor.id, bId: WORLD_PLAYER_ACTOR_ID, delta: -25 },
          ],
          nations: [{ nationId: aggressor.id, stability: -5 }],
        }
      ),
      outcomeText: format(WAR_REPLIES.backDefender, slots),
    },
    {
      id: 'mediate',
      label: 'Mediate a peace',
      hint: 'Costs 120 DA · both courts +8 · dominance −2 · ends the war and reopens both coasts',
      requiresDinarii: 120,
      effects: withExtraEffects(
        {
          relation: { aId: aggressor.id, bId: defender.id, delta: 8, declarePeace: true },
          player: { dominance: -2 },
          commands: [
            { kind: 'set_trade_route', nationId: aggressor.id, active: true },
            { kind: 'set_trade_route', nationId: defender.id, active: true },
          ],
        },
        {
          relations: [
            { aId: aggressor.id, bId: WORLD_PLAYER_ACTOR_ID, delta: 8 },
            { aId: defender.id, bId: WORLD_PLAYER_ACTOR_ID, delta: 8 },
          ],
        }
      ),
      outcomeText: format(WAR_REPLIES.mediate, slots),
    },
    {
      id: 'sell_arms',
      label: 'Sell arms to both courts',
      hint: 'Free · +80 DA · both courts −5 · shadow +5',
      requiresDinarii: 0,
      effects: withExtraEffects(
        { player: { dinarii: 80, shadow: 5 } },
        {
          relations: [
            { aId: aggressor.id, bId: WORLD_PLAYER_ACTOR_ID, delta: -5 },
            { aId: defender.id, bId: WORLD_PLAYER_ACTOR_ID, delta: -5 },
          ],
        }
      ),
      outcomeText: format(WAR_REPLIES.sellArms, slots),
    },
  ];

  return buildDispatch({
    kind: 'inter_nation_war',
    cycle,
    seq,
    seed,
    source: 'nation',
    actor: aggressor,
    title: format(pickFromPool(WAR_TITLES, seed, WAR_TITLES[0]), slots),
    body: format(pickFromPool(WAR_BODIES, seed >>> 3, WAR_BODIES[0]), slots),
    participants: [
      { kind: 'nation', id: aggressor.id, name: aggressor.name, role: 'actor' },
      { kind: 'nation', id: defender.id, name: defender.name, role: 'target' },
      { kind: 'nation', id: WORLD_PLAYER_ACTOR_ID, name: PLAYER_NAME, role: 'third_party' },
    ],
    responses,
    payload: { aggressorId: aggressor.id, defenderId: defender.id, warId },
    linkedRouteIds,
  });
}

/**
 * Materialize the declaration a planned war dispatch announced. Called **once**
 * by `stepLivingWorld` right after the dispatch is created: the war exists the
 * moment it is reported, so a silent throne does not erase it (spec §5.2).
 */
export function applyWarDeclaration(
  campaign: CampaignState,
  dispatch: WorldDispatch
): CampaignState {
  if (!dispatch || dispatch.kind !== 'inter_nation_war') return campaign;
  const { aggressorId, defenderId } = dispatch.payload;
  return applyWorldEffects(
    campaign,
    {
      relation: {
        aId: aggressorId,
        bId: defenderId,
        delta: -10,
        casusBelli: 'foreign_war',
        declareWar: true,
      },
      commands: [
        { kind: 'set_trade_route', nationId: aggressorId, active: false },
        { kind: 'set_trade_route', nationId: defenderId, active: false },
      ],
    },
    DEFAULT_LIVING_WORLD_DEPS,
    'A foreign war begins.'
  );
}

/** True while an `inter_nation_war` was reported within the last 4 cycles. */
function interNationWarCoolingDown(campaign: CampaignState, cycle: number): boolean {
  // Count live (pending/accepted) wars as well as resolved history: without this
  // a second declaration could open while the first is still unanswered, which
  // makes `latestWarBacking` ambiguous and can re-cut a backed side's lanes.
  const state = ensureLivingWorld(campaign);
  return [...state.dispatches, ...state.history].some(
    (dispatch) =>
      dispatch.kind === 'inter_nation_war' &&
      (dispatch.resolvedCycle ?? dispatch.cycle) > cycle - 4
  );
}

// ---------------------------------------------------------------------------
// F1-R — durable backed-side trade lanes
// ---------------------------------------------------------------------------

/** The throne's most recent answer to a foreign war, read off the ledger. */
export interface WarBacking {
  warId: string;
  aggressorId: string;
  defenderId: string;
  /** The belligerent the throne backed, or `null` for silence/mediation/sale. */
  backedNationId: string | null;
  chosenResponseId: string | null;
  cycle: number;
}

/**
 * Derive the backed side from the **latest** `inter_nation_war` dispatch in the
 * live list *and* the history (Wave 2 §4.1). Only `back_aggressor` /
 * `back_defender` name a side; a silent throne, a mediation, an arms sale, a
 * lapse or a mere declaration leaves `backedNationId: null`.
 *
 * Pure and total: an empty world, a legacy save or a malformed record simply
 * yields `null` (the normalizer has already repaired the container).
 */
export function latestWarBacking(campaign: CampaignState): WarBacking | null {
  const state = ensureLivingWorld(campaign);
  const wars = [...state.dispatches, ...state.history].filter(
    (dispatch): dispatch is Extract<WorldDispatch, { kind: 'inter_nation_war' }> =>
      dispatch.kind === 'inter_nation_war'
  );
  if (wars.length === 0) return null;
  const latest = [...wars].sort(
    (a, b) =>
      (b.resolvedCycle ?? b.cycle) - (a.resolvedCycle ?? a.cycle) ||
      b.seq - a.seq ||
      a.id.localeCompare(b.id)
  )[0];
  if (!latest) return null;
  const chosen = latest.chosenResponseId;
  const backedNationId =
    chosen === 'back_aggressor'
      ? latest.payload.aggressorId
      : chosen === 'back_defender'
        ? latest.payload.defenderId
        : null;
  return {
    warId: latest.payload.warId,
    aggressorId: latest.payload.aggressorId,
    defenderId: latest.payload.defenderId,
    backedNationId,
    chosenResponseId: chosen,
    cycle: latest.resolvedCycle ?? latest.cycle,
  };
}

/**
 * F1-R: is this nation's trade severed **by a war** right now?
 *
 * A belligerent in an active living-world war is blocked while (a) the throne
 * has not backed a side, or (b) the nation is the *non-backed* side. The
 * backed side's other lanes stay open; the pair lane is always blocked because
 * at least one of the two belligerents is always non-backed. Peace clears the
 * war flag, so the block lifts with it. A nation at war with nobody is never
 * blocked by this helper (hostile stance and the player's own wars are the
 * caller's business).
 *
 * The caller is `strategyEngine.isTradeRouteBlocked`, which stays a thin
 * caller: `return isTradeRouteBlockedByWar(campaign, route)` after its own
 * hostile-endpoint check.
 */
export function isNationTradeBlockedByWar(
  campaign: CampaignState,
  nationId: string
): boolean {
  if (!nationId) return false;
  const state = ensureLivingWorld(campaign);
  const belligerent = state.relations.some(
    (relation) =>
      relation.atWarWith !== null &&
      !pairIncludesPlayer(relation.pairKey) &&
      relation.pairKey.split('|').includes(nationId)
  );
  if (!belligerent) return false;
  const backing = latestWarBacking(campaign);
  return backing === null || backing.backedNationId !== nationId;
}

/** Route-level form of {@link isNationTradeBlockedByWar} for the trade refresh. */
export function isTradeRouteBlockedByWar(
  campaign: CampaignState,
  route: { fromNationId: string; toNationId: string }
): boolean {
  return (
    isNationTradeBlockedByWar(campaign, route.fromNationId) ||
    isNationTradeBlockedByWar(campaign, route.toNationId)
  );
}

// ---------------------------------------------------------------------------
// The drift step
// ---------------------------------------------------------------------------

/**
 * Drift the pair ledger once per cycle: a war bleeds both courts and auto-peaces
 * after three cycles; entrenched opinions soften toward the middle. Pure.
 */
export function stepNationRelations(campaign: CampaignState): CampaignState {
  const state = ensureLivingWorld(campaign);
  const cycle = cycleOf(campaign);
  let next = campaign;

  for (const relation of state.relations) {
    if (relation.atWarWith === null || relation.warSinceCycle === null) continue;
    if (pairIncludesPlayer(relation.pairKey)) continue;
    const [aId, bId] = relation.pairKey.split('|');
    if (!aId || !bId) continue;
    const age = cycle - relation.warSinceCycle;
    if (age >= 3) {
      // Deterministic auto-peace: the war has exhausted both courts (§5.2 N5).
      next = applyWorldEffects(
        next,
        withExtraEffects(
          {
            relation: { aId, bId, delta: 10, declarePeace: true },
            commands: [
              { kind: 'set_trade_route', nationId: aId, active: true },
              { kind: 'set_trade_route', nationId: bId, active: true },
            ],
          },
          { nations: [{ nationId: aId, stability: -3 }, { nationId: bId, stability: -3 }] }
        ),
        DEFAULT_LIVING_WORLD_DEPS,
        'The war exhausts itself.'
      );
    } else {
      next = applyWorldEffects(
        next,
        withExtraEffects(
          { relation: { aId, bId, delta: -3 } },
          { nations: [{ nationId: aId, stability: -2 }, { nationId: bId, stability: -2 }] }
        ),
        DEFAULT_LIVING_WORLD_DEPS,
        'The war drags on.'
      );
    }
  }

  const drifted = ensureLivingWorld(next);
  if (cycle % 3 !== 0) return next;
  let changed = false;
  const relations = drifted.relations.map((relation) => {
    if (relation.atWarWith !== null) return relation;
    if (Math.abs(relation.value) < 40) return relation;
    changed = true;
    return { ...relation, value: relation.value + (relation.value > 0 ? -1 : 1) };
  });
  if (!changed) return next;
  return { ...next, livingWorld: { ...drifted, relations } };
}

// ---------------------------------------------------------------------------
// Lapse templates (spec §3.4, §5.2)
// ---------------------------------------------------------------------------

/**
 * The lapse consequence per nation kind, with ids left blank: `step.ts` binds
 * the dispatch's own actor before applying it. Lapse is never a treasury
 * seizure — only standing, stability and suspicion move.
 */
export const NATION_DISPATCH_LOGIC: Record<
  'tribute_demand' | 'border_raid' | 'inter_nation_war' | 'alliance_offer',
  WorldEffectDelta
> = {
  tribute_demand: {
    relation: { aId: '', bId: '', delta: -5 },
    player: { imperialSuspicion: 2 },
  },
  border_raid: {
    relation: { aId: '', bId: '', delta: -5 },
    player: { dominance: -1 },
  },
  inter_nation_war: {
    relation: { aId: '', bId: '', delta: -5 },
    player: { imperialSuspicion: 2, dominance: -1 },
  },
  alliance_offer: {
    // Silence is a refusal: the offer cools by 5 standing. Lapse never seizes
    // the treasury, and it never changes the nation's stance.
    relation: { aId: '', bId: '', delta: -5 },
  },
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

interface BuildDispatchArgs {
  kind: WorldDispatch['kind'];
  cycle: number;
  seq: number;
  seed: number;
  source: WorldDispatch['source'];
  actor: NationState;
  title: string;
  body: string;
  participants: WorldParticipant[];
  responses: WorldResponse[];
  payload: Record<string, unknown>;
  linkedRouteIds: string[];
  chainId?: string | null;
}

function buildDispatch(args: BuildDispatchArgs): WorldDispatch {
  const base: WorldDispatchBase = {
    id: worldDispatchId(args.cycle, args.seq, args.kind),
    cycle: args.cycle,
    expiresCycle: args.cycle + WORLD_LIMITS.ttlCycles,
    seq: args.seq,
    source: args.source,
    actorId: args.actor.id,
    actorName: args.actor.name,
    title: args.title,
    body: args.body,
    participants: args.participants,
    responses: args.responses,
    status: 'pending',
    chosenResponseId: null,
    resolvedCycle: null,
    consequenceNote: null,
    chainId: args.chainId ?? null,
    linkedMissionId: null,
    linkedRouteIds: args.linkedRouteIds,
    seed: args.seed,
  };
  // The disjoint union needs the literal payload type; each caller builds its
  // own correctly shaped payload, so one narrowing cast keeps this file short.
  return { ...base, kind: args.kind, payload: args.payload } as unknown as WorldDispatch;
}

function nationParticipants(nation: NationState, role: WorldParticipant['role']): WorldParticipant[] {
  return [
    { kind: 'nation', id: nation.id, name: nation.name, role },
    { kind: 'nation', id: WORLD_PLAYER_ACTOR_ID, name: PLAYER_NAME, role: 'target' },
  ];
}

function nationList(campaign: CampaignState): NationState[] {
  return Array.isArray(campaign?.nations) ? campaign.nations.filter((n) => !!n?.id) : [];
}

function playerRelation(campaign: CampaignState, nationId: string): number {
  const state = ensureLivingWorld(campaign);
  const pairKey = worldPairKey(nationId, WORLD_PLAYER_ACTOR_ID);
  const record = state.relations.find((relation) => relation.pairKey === pairKey);
  return record ? finite(record.value, 0) : 0;
}

function pendingFromNation(
  campaign: CampaignState,
  nationId: string,
  kind: WorldDispatch['kind']
): boolean {
  return ensureLivingWorld(campaign).dispatches.some(
    (dispatch) =>
      dispatch.kind === kind &&
      dispatch.status === 'pending' &&
      (dispatch.payload as { nationId?: string }).nationId === nationId
  );
}

function unsabotagedPlants(campaign: CampaignState) {
  const plants = Array.isArray(campaign?.powerPlants) ? campaign.powerPlants : [];
  return plants
    .filter((plant) => plant && !plant.sabotaged)
    .sort((a, b) => finite(a.builtCycle, 0) - finite(b.builtCycle, 0) || a.id.localeCompare(b.id));
}

function routesTouching(campaign: CampaignState, nationIds: string[]) {
  const routes = Array.isArray(campaign?.tradeRoutes) ? campaign.tradeRoutes : [];
  const ids = new Set(nationIds);
  return routes.filter(
    (route) => ids.has(route.fromNationId) || ids.has(route.toNationId)
  );
}

function pairIncludesPlayer(pairKey: string): boolean {
  return pairKey.split('|').includes(WORLD_PLAYER_ACTOR_ID);
}

function cycleOf(campaign: CampaignState): number {
  return Math.max(1, Math.trunc(finite(campaign?.cycle, 1)));
}

function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Deterministic `{slot}` substitution. */
function format(template: string, slots: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    typeof slots[key] === 'string' ? slots[key] : match
  );
}

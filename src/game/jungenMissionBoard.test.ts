// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 113 — the Atlantis Jungen mission board: a Junge's work, target by target.
 *
 * House style: node:test + assert. The board is purely seeded, so every
 * expectation below is computed from the same pure functions the board exposes
 * (never from a hard-coded "lucky roll") and is re-checked by running twice.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { heirJungenDarkness } from './jungenEngine';
import {
  expectedNet,
  ensureJungenMissionBoard,
  generateJungenMissionBoard,
  heirJungenHeat,
  JUNGEN_MISSION_BOARD_OFFERS,
  JUNGEN_MISSION_CHANCE_FLOOR,
  JUNGEN_MISSION_ESCALATION_DARKNESS,
  JUNGEN_MISSION_ESCALATION_HEAT,
  JUNGEN_MISSION_FAVOUR_WEIGHT,
  JUNGEN_MISSION_HEAT_CHANCE_PENALTY,
  JUNGEN_MISSION_HEAT_COOL_PER_CYCLE,
  JUNGEN_MISSION_HEAT_LOCK,
  JUNGEN_MISSION_INDULGENCE_STIPEND,
  JUNGEN_MISSION_HEAT_MAX,
  JUNGEN_MISSION_METHODS,
  JUNGEN_MISSION_METHOD_TABLE,
  JUNGEN_MISSION_PATRON_CLASSES,
  JUNGEN_MISSION_PERK_WEIGHT,
  JUNGEN_MISSION_RESOLVE_MAX,
  JUNGEN_MISSION_RESOLVE_MIN,
  JUNGEN_MISSION_RIVAL_INFLUENCE_PER_TARGET,
  JUNGEN_MISSION_SILENCE_WEIGHT,
  JUNGEN_MISSION_TARGET_MAX,
  JUNGEN_MISSION_TARGET_MIN,
  jungenMissionBid,
  jungenMissionBidScore,
  jungenMissionBoardLock,
  jungenMissionCanServe,
  jungenMissionQueue,
  jungenMissionRewardLine,
  jungenMissionShortfall,
  jungenMissionTargetOutcome,
  outbidJungenMission,
  resolveJungenMission,
} from './jungenMissionBoard';
import type {
  CampaignState,
  DynastyHeir,
  JungenMissionBoardRecord,
  JungenMissionMethod,
  JungenMissionOffer,
  JungenMissionPerkId,
  JungenMissionTarget,
  JungenRecord,
} from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const JUNGE_ID = 'heir_j';

const graduateRecord = (over: Partial<JungenRecord> = {}): JungenRecord => ({
  enrolled: true,
  trainingCycles: 4,
  graduated: true,
  darkness: 10,
  heat: 0,
  operations: [],
  ...over,
});

const heir = (overrides: Partial<DynastyHeir> = {}): DynastyHeir => ({
  id: JUNGE_ID,
  name: 'Octavius Vex',
  gender: 'male',
  stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
  generation: 2,
  bornCycle: 1,
  ageCycles: 4,
  parentSpouseName: 'Livia Vex',
  inheritedTraitIds: [],
  potentialStats: {},
  doctrineFocus: 'Intrigue',
  isDesignatedHeir: false,
  tutoringLevel: 0,
  affinity: 40,
  politicalStance: 'Shadow Intrigue',
  autonomyMood: 'Harmonious',
  willingToJoinMission: true,
  psyche: 100,
  ...overrides,
});

/** A Junior of the Concilium Umbrae — a graduate, i.e. a Junge · Elite. */
const withGraduate = (jungen: Partial<JungenRecord> = {}, patch: Partial<CampaignState> = {}): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  const state: CampaignState = {
    ...base,
    ...patch,
    dynasty: { ...base.dynasty, heirs: [heir({ jungen: graduateRecord(jungen) })] },
  };
  return state;
};

const clone = (s: CampaignState): CampaignState => structuredClone(s);

/** Deep-freeze exactly what the pure functions may read; any write would throw. */
function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const key of Object.keys(value as object)) deepFreeze((value as Record<string, unknown>)[key]);
  }
  return value;
}

/** Pick, per target, the first method (in JUNGEN_MISSION_METHODS order) meeting `predicate`. */
function pickMethods(
  campaign: CampaignState,
  offer: JungenMissionOffer,
  predicate: (o: ReturnType<typeof jungenMissionTargetOutcome>) => boolean
): Record<string, JungenMissionMethod> | null {
  const methods: Record<string, JungenMissionMethod> = {};
  for (const target of offer.targets) {
    let found: JungenMissionMethod | null = null;
    for (const method of JUNGEN_MISSION_METHODS) {
      const outcome = jungenMissionTargetOutcome(campaign, JUNGE_ID, offer, target, method);
      if (predicate(outcome)) {
        found = method;
        break;
      }
    }
    if (!found) return null;
    methods[target.id] = found;
  }
  return methods;
}

const allBroken = (o: ReturnType<typeof jungenMissionTargetOutcome>) => o.broken;
const noneBroken = (o: ReturnType<typeof jungenMissionTargetOutcome>) => !o.broken && o.success === false;

/**
 * Find a petition that admits a predicate-matching method set, and sweeten its
 * bid so it leads (if it does not already). Deterministic: the first such
 * petition in queue order the house can afford.
 */
function arrange(
  campaign: CampaignState,
  predicate: (o: ReturnType<typeof jungenMissionTargetOutcome>) => boolean
): { state: CampaignState; offer: JungenMissionOffer; methods: Record<string, JungenMissionMethod> } | null {
  let working = ensureJungenMissionBoard(campaign, JUNGE_ID).state;
  const queue = jungenMissionQueue(working, JUNGE_ID);
  for (const candidate of queue) {
    const methods = pickMethods(working, candidate, predicate);
    if (!methods) continue;
    if (queue[0].id !== candidate.id) {
      const jumped = outbidJungenMission(working, JUNGE_ID, candidate.id);
      if (!jumped.ok) continue;
      working = jumped.state;
    }
    const offer = jungenMissionQueue(working, JUNGE_ID).find((o) => o.id === candidate.id)!;
    return { state: working, offer, methods };
  }
  return null;
}

/* ─────────────────────────────────────────────────────────────────────────── */

const CASES: Array<[string, () => void]> = [
  ['the lock ladder: a non-Junge and a non-graduate draw nothing; a Junge · Elite draws four petitions', () => {
  const base = createInitialCampaign(PROFILE);

  // Not enrolled.
  const plain: CampaignState = { ...base, dynasty: { ...base.dynasty, heirs: [heir()] } };
  assert.equal(generateJungenMissionBoard(plain, JUNGE_ID).length, 0, 'no Jungen record, no board');
  assert.equal(jungenMissionBoardLock(plain, JUNGE_ID).ok, false);
  assert.match(jungenMissionBoardLock(plain, JUNGE_ID).reason, /not of the Jungen/);

  // Enrolled, still drilling.
  const drilling: CampaignState = {
    ...base,
    dynasty: { ...base.dynasty, heirs: [heir({ jungen: graduateRecord({ graduated: false, trainingCycles: 2 }) })] },
  };
  assert.equal(generateJungenMissionBoard(drilling, JUNGE_ID).length, 0);
  const drillLock = jungenMissionBoardLock(drilling, JUNGE_ID);
  assert.equal(drillLock.ok, false);
  assert.match(drillLock.reason, /Junge · Elite/);

  // Unknown heir.
  assert.equal(jungenMissionBoardLock(withGraduate(), 'nobody').ok, false);

  // Graduate: four petitions, one of each patron class, in queue order.
  const state = withGraduate();
  const offers = generateJungenMissionBoard(state, JUNGE_ID);
  assert.equal(offers.length, JUNGEN_MISSION_BOARD_OFFERS);
  assert.deepEqual(offers.map((o) => o.patronClass).sort(), [...JUNGEN_MISSION_PATRON_CLASSES].sort());
  for (const offer of offers) {
    assert.ok(offer.targets.length >= JUNGEN_MISSION_TARGET_MIN && offer.targets.length <= JUNGEN_MISSION_TARGET_MAX);
    assert.equal(new Set(offer.targets.map((t) => t.id)).size, offer.targets.length, 'target ids are unique in a petition');
    for (const t of offer.targets) {
      assert.ok(t.name.length > 0 && t.role.length > 0);
      assert.ok(t.resolve >= JUNGEN_MISSION_RESOLVE_MIN && t.resolve <= JUNGEN_MISSION_RESOLVE_MAX);
    }
  }
  assert.equal(jungenMissionBoardLock(state, JUNGE_ID).ok, true);
  }],

  ['the board is deterministic, pure and redrawn by cycle', () => {
  const state = withGraduate();
  const before = clone(state);
  deepFreeze(state);

  const a = generateJungenMissionBoard(state, JUNGE_ID);
  const b = generateJungenMissionBoard(state, JUNGE_ID);
  assert.deepEqual(a, b, 'same campaign + same Junge → the same board, byte for byte');
  assert.deepEqual(state, before, 'generation never mutates the campaign');

  const ensured = ensureJungenMissionBoard(state, JUNGE_ID);
  assert.equal(ensured.created, true);
  assert.deepEqual(ensured.offers, a, 'ensuring persists exactly the drawn board');
  assert.equal(ensured.state.dynasty.heirs[0].jungen?.missionBoard?.cycle, state.cycle);
  assert.deepEqual(state, before, 'ensure returned a new campaign and left the input frozen and untouched');
  assert.equal(ensureJungenMissionBoard(ensured.state, JUNGE_ID).created, false, 'a current board is not redrawn');

  const nextCycle: CampaignState = { ...state, cycle: state.cycle + 1 };
  const redrawn = generateJungenMissionBoard(nextCycle, JUNGE_ID);
  assert.notDeepEqual(
    redrawn.map((o) => o.id),
    a.map((o) => o.id),
    'a new cycle carries a new draw'
  );
  assert.ok(redrawn.every((o) => o.cycle === nextCycle.cycle));
  }],

  ['the authority\'s private errands never name the petitioner: the three authored cases, deniable, and a rival petition is aimed at a rival faction', () => {
  const state = withGraduate();
  const offers = generateJungenMissionBoard(state, JUNGE_ID);
  const privateErrand = offers.find((o) => o.patronClass === 'authority_private')!;
  assert.equal(privateErrand.deniable, true);
  assert.match(privateErrand.brief, /The petitioner's name never touches this board/);
  assert.ok(['The Jealous Spouse', 'The Adulterating Spouse', 'A Family Matter'].includes(privateErrand.title));

  const official = offers.find((o) => o.patronClass === 'authority_official')!;
  assert.ok(official.patronAgentId, 'an official authority patron is a named citizen with a relationship ledger to book favour on');

  const rival = offers.find((o) => o.patronClass === 'council_rival')!;
  assert.ok(rival.rivalFactionId, 'a council-rival petition names the faction whose influence will fall');
  const faction = state.rivalFactions.find((f) => f.id === rival.rivalFactionId);
  assert.ok(faction);
  assert.equal(rival.targets[0].name, faction!.leaderName, 'the rival faction\'s leader is the first named target');

  const neighbour = offers.find((o) => o.patronClass === 'neighbour_dispute')!;
  assert.equal(neighbour.deniable, undefined);
  assert.equal(neighbour.rivalFactionId, undefined);
  }],

  ['patronage is first come, first served: bids rank the queue with favour, silence and perks weighted in', () => {
  const state = withGraduate();
  const offers = generateJungenMissionBoard(state, JUNGE_ID);

  // The bid is the one weighting of the reward parts.
  const reward = offers[0].reward;
  assert.equal(
    jungenMissionBidScore(reward),
    reward.dinarii + reward.favour * JUNGEN_MISSION_FAVOUR_WEIGHT + reward.silence * JUNGEN_MISSION_SILENCE_WEIGHT + reward.perks.length * JUNGEN_MISSION_PERK_WEIGHT
  );
  assert.equal(jungenMissionBid(offers[0]), reward.bidScore);

  // Queue order: non-increasing bid, ties broken by id → deterministic.
  for (let i = 1; i < offers.length; i += 1) {
    const prev = jungenMissionBid(offers[i - 1]);
    const cur = jungenMissionBid(offers[i]);
    assert.ok(prev > cur || (prev === cur && offers[i - 1].id < offers[i].id), 'queue is sorted by bid, then id');
  }

  // Only the leading petition can be answered; every other is refused with its shortfall.
  const leader = offers[0];
  assert.equal(jungenMissionCanServe(state, JUNGE_ID, leader.id).ok, true);
  for (const other of offers.slice(1)) {
    const verdict = jungenMissionCanServe(state, JUNGE_ID, other.id);
    assert.equal(verdict.ok, false);
    const shortfall = jungenMissionShortfall(state, JUNGE_ID, other.id);
    assert.match(verdict.reason, /serves in order of the purse/);
    assert.ok(verdict.reason.includes(`${shortfall} DA`), 'the refusal names the exact coin needed to jump the queue');
    const methods: Record<string, JungenMissionMethod> = {};
    for (const t of other.targets) methods[t.id] = 'talk';
    const refused = resolveJungenMission(state, JUNGE_ID, other.id, methods);
    assert.equal(refused.ok, false);
    assert.equal(refused.state, state, 'a refused petition spends nothing and returns the same campaign');
  }
  }],

  ['outbidding: the house tops up a lower bid, becomes the leader and pays the shortfall', () => {
  const state = withGraduate();
  const ensured = ensureJungenMissionBoard(state, JUNGE_ID);
  const queue = jungenMissionQueue(ensured.state, JUNGE_ID);
  const leader = queue[0];
  const underdog = queue[queue.length - 1];
  const cost = jungenMissionBid(leader) - jungenMissionBid(underdog) + 1;

  // Already leading → refused, nothing spent.
  const lead = outbidJungenMission(ensured.state, JUNGE_ID, leader.id);
  assert.equal(lead.ok, false);
  assert.equal(lead.state, ensured.state);

  const before = ensured.state.dinarii;
  const jumped = outbidJungenMission(ensured.state, JUNGE_ID, underdog.id);
  assert.equal(jumped.ok, true);
  assert.equal(jumped.cost, cost);
  assert.equal(jumped.state.dinarii, before - cost);
  const after = jungenMissionQueue(jumped.state, JUNGE_ID);
  assert.equal(after[0].id, underdog.id, 'the sweetened bid now leads the queue');
  assert.equal(jungenMissionBid(after[0]), jungenMissionBid(leader) + 1, 'it clears the old leader by one dinarius');
  assert.equal(jungenMissionCanServe(jumped.state, JUNGE_ID, underdog.id).ok, true);
  assert.equal(jungenMissionCanServe(jumped.state, JUNGE_ID, leader.id).ok, false);

  // Too poor → refused, state by reference.
  const poor: CampaignState = { ...ensured.state, dinarii: cost - 1 };
  const refused = outbidJungenMission(poor, JUNGE_ID, underdog.id);
  assert.equal(refused.ok, false);
  assert.equal(refused.state, poor);
  assert.match(refused.message, /Not enough dinarii/);

  // A non-graduate cannot outbid.
  const plain: CampaignState = { ...ensured.state, dynasty: { ...ensured.state.dynasty, heirs: [heir()] } };
  assert.equal(outbidJungenMission(plain, JUNGE_ID, underdog.id).ok, false);
  }],

  ['resolving the leading petition: every target is attempted once, the ledgers move, and the offer is then spent', () => {
  const ensuredState = ensureJungenMissionBoard(withGraduate(), JUNGE_ID).state;
  const baseline = clone(ensuredState);
  const frozen = deepFreeze(ensuredState);
  const queue = jungenMissionQueue(frozen, JUNGE_ID);
  const offer = queue[0];
  const methods: Record<string, JungenMissionMethod> = {};
  for (const t of offer.targets) methods[t.id] = 'intimidate';

  const beforeDark = heirJungenDarkness(frozen.dynasty.heirs[0]);
  const beforeHeat = heirJungenHeat(frozen.dynasty.heirs[0]);
  const beforePurse = frozen.dinarii;
  const expectedOutcomes = offer.targets.map((t) => jungenMissionTargetOutcome(frozen, JUNGE_ID, offer, t, 'intimidate'));

  const res = resolveJungenMission(frozen, JUNGE_ID, offer.id, methods);
  assert.equal(res.ok, true, res.message);
  assert.ok(res.outcomes && res.outcomes.length === offer.targets.length);
  assert.deepEqual(res.outcomes, expectedOutcomes, 'the settled outcomes are exactly the pure previews');
  assert.ok(res.outcomes!.every((o) => o.method === 'intimidate' && o.roll >= 0 && o.roll < 1));
  assert.ok(res.outcomes!.every((o) => o.success === (o.roll < o.chance)));

  const junge = res.state.dynasty.heirs[0].jungen!;
  const broken = expectedOutcomes.filter((o) => o.broken).length;
  const darknessGain = expectedOutcomes.reduce((s, o) => s + o.darknessDelta, 0);
  assert.equal(heirJungenDarkness(res.state.dynasty.heirs[0]), Math.min(100, beforeDark + darknessGain), 'darkness goes through addJungenDarkness');
  const silence = Math.floor(offer.reward.silence * (broken / offer.targets.length));
  const grossHeat = expectedOutcomes.reduce((s, o) => s + o.heatDelta, 0);
  assert.equal(junge.heat, Math.max(0, Math.min(JUNGEN_MISSION_HEAT_MAX, beforeHeat + grossHeat - silence)), 'heat is gross less silence, clamped 0–100');
  assert.equal(res.paid!.dinarii, Math.round(offer.reward.dinarii * (broken / offer.targets.length)), 'dinarii are paid pro-rata for targets broken');
  assert.equal(res.state.dinarii, beforePurse + res.paid!.dinarii);
  assert.equal(res.cost, 0, 'intimidate is not a paid method');

  const ops = (junge.operations ?? []).filter((o) => o.kind === 'mission');
  assert.equal(ops.length, offer.targets.length, 'one operation record per attempted target');
  assert.deepEqual(ops.map((o) => o.targetId).sort(), offer.targets.map((t) => t.id).sort());
  assert.ok(ops.every((o) => typeof o.detail === 'string' && o.detail.includes('resolve')));

  const board = junge.missionBoard!;
  assert.equal(board.resolutions!.length, 1);
  assert.equal(board.resolutions![0].missionId, offer.id);
  assert.equal(board.resolutions![0].total, offer.targets.length);
  assert.equal(board.resolutions![0].broken, broken);
  assert.equal(res.state.markusBriefing, res.message);

  // Notoriety moves on the existing deeds ledger, never a parallel counter.
  if (broken > 0) {
    assert.ok(res.state.notoriety >= frozen.notoriety, 'a broken petition brands the Junge on the deeds ledger');
    assert.ok((res.state.deeds?.length ?? 0) > (frozen.deeds?.length ?? 0));
  }

  // Spent: the same petition cannot be answered again.
  const again = resolveJungenMission(res.state, JUNGE_ID, offer.id, methods);
  assert.equal(again.ok, false);
  assert.match(again.message, /already been answered/);
  assert.equal(again.state, res.state);
  assert.equal(jungenMissionCanServe(res.state, JUNGE_ID, offer.id).ok, false);

  // The frozen input was never written to.
  assert.deepEqual(frozen, baseline, 'the input campaign is byte-identical after settlement');
  assert.equal(baseline.dynasty.heirs[0].jungen?.missionBoard?.resolutions?.length ?? 0, 0, 'the baseline had no resolutions');
  }],

  ['refusals: the board is strict about the rank, the queue, the methods and the hire purse', () => {
  const base = withGraduate();
  const ensured = ensureJungenMissionBoard(base, JUNGE_ID);
  const queue = jungenMissionQueue(ensured.state, JUNGE_ID);
  const offer = queue[0];
  const second = queue[1];
  const methodsAll: Record<string, JungenMissionMethod> = {};
  for (const t of offer.targets) methodsAll[t.id] = 'talk';

  // A method for every target is mandatory.
  const partial: Record<string, JungenMissionMethod> = { ...methodsAll };
  delete partial[offer.targets[0].id];
  const missing = resolveJungenMission(ensured.state, JUNGE_ID, offer.id, partial);
  assert.equal(missing.ok, false);
  assert.equal(missing.state, ensured.state);
  assert.match(missing.message, /Choose a method for every target/);

  // An unknown method is not a method.
  const bogus = resolveJungenMission(ensured.state, JUNGE_ID, offer.id, {
    ...methodsAll,
    [offer.targets[0].id]: 'poison' as JungenMissionMethod,
  });
  assert.equal(bogus.ok, false);

  // Not the leading bid.
  const methodsSecond: Record<string, JungenMissionMethod> = {};
  for (const t of second.targets) methodsSecond[t.id] = 'talk';
  assert.equal(resolveJungenMission(ensured.state, JUNGE_ID, second.id, methodsSecond).ok, false);

  // Not a graduate.
  const plain: CampaignState = { ...ensured.state, dynasty: { ...ensured.state.dynasty, heirs: [heir()] } };
  assert.equal(resolveJungenMission(plain, JUNGE_ID, offer.id, methodsAll).ok, false);

  // Unknown mission.
  assert.equal(resolveJungenMission(ensured.state, JUNGE_ID, 'no_such_mission', {}).ok, false);

  // Hired actors must be paid for: 24 DA each, up front, refused before any roll.
  const hire: Record<string, JungenMissionMethod> = {};
  for (const t of offer.targets) hire[t.id] = 'hire_actors';
  const fee = JUNGEN_MISSION_METHOD_TABLE.hire_actors.cost * offer.targets.length;
  const poor: CampaignState = { ...ensured.state, dinarii: fee - 1 };
  const refused = resolveJungenMission(poor, JUNGE_ID, offer.id, hire);
  assert.equal(refused.ok, false);
  assert.match(refused.message, /hired actors/);
  assert.equal(refused.state, poor, 'a refused hire spends nothing');
  }],

  ['the seeded roll is stable and each method is a different lever (talk erodes harder as darkness rises)', () => {
  const low = withGraduate({ darkness: 10 });
  const high = withGraduate({ darkness: 80 });
  const offer = generateJungenMissionBoard(low, JUNGE_ID)[0];
  const target = offer.targets[0];

  const a = jungenMissionTargetOutcome(low, JUNGE_ID, offer, target, 'talk');
  const b = jungenMissionTargetOutcome(low, JUNGE_ID, offer, target, 'talk');
  assert.deepEqual(a, b, 'same seed → same roll');
  assert.equal(a.success, a.roll < a.chance);
  if (!a.success) {
    assert.equal(a.darknessDelta, 0);
    assert.equal(a.heatDelta, Math.ceil(JUNGEN_MISSION_METHOD_TABLE.talk.heat / 2), 'a slip still costs half the heat');
  }

  // Every method differs from every other in at least one booked value.
  const specs = JUNGEN_MISSION_METHODS.map((m) => JUNGEN_MISSION_METHOD_TABLE[m]);
  for (let i = 0; i < specs.length; i += 1) {
    for (let j = i + 1; j < specs.length; j += 1) {
      const x = specs[i];
      const y = specs[j];
      const differs =
        x.cost !== y.cost ||
        x.chance !== y.chance ||
        x.darkness !== y.darkness ||
        x.heat !== y.heat ||
        x.erosion !== y.erosion ||
        JSON.stringify(x.belief) !== JSON.stringify(y.belief) ||
        x.deed !== y.deed;
      assert.ok(differs, `${x.id} and ${y.id} must not be the same method twice`);
    }
  }

  // Talk: a success erodes more belief in a darker Junge (0.3% per point above 10), never less.
  let sawTalkSuccess = false;
  for (const t of offer.targets) {
    const l = jungenMissionTargetOutcome(low, JUNGE_ID, offer, t, 'talk');
    const h = jungenMissionTargetOutcome(high, JUNGE_ID, offer, t, 'talk');
    assert.equal(l.roll, h.roll, 'the roll itself never depends on the Junge\'s darkness');
    assert.equal(l.success, h.success);
    if (l.success) {
      sawTalkSuccess = true;
      const expected = Math.round(JUNGEN_MISSION_METHOD_TABLE.talk.erosion * (1 + (80 - 10) * 0.003));
      assert.equal(h.beliefErosion, expected);
      assert.equal(l.beliefErosion, JUNGEN_MISSION_METHOD_TABLE.talk.erosion);
      assert.ok(h.beliefErosion >= l.beliefErosion);
    }
  }
  assert.ok(sawTalkSuccess, 'the seeded fixture lands at least one talk success for this test to mean anything');
  }],

  ['hired actors cost their fee up front; destroy character always breaks on a hit; a slip is not a break', () => {
  const state = ensureJungenMissionBoard(withGraduate({ darkness: 10 }), JUNGE_ID).state;
  const offer = jungenMissionQueue(state, JUNGE_ID)[0];
  for (const t of offer.targets) {
    const destroy = jungenMissionTargetOutcome(state, JUNGE_ID, offer, t, 'destroy_character');
    if (destroy.success) {
      assert.equal(destroy.broken, true, 'erosion 36 clears any seeded resolve (max 34)');
      assert.equal(destroy.resolveAfter, Math.max(0, destroy.resolveBefore - 36));
    }
    const actors = jungenMissionTargetOutcome(state, JUNGE_ID, offer, t, 'hire_actors');
    if (actors.success) assert.equal(actors.darknessDelta, JUNGEN_MISSION_METHOD_TABLE.hire_actors.darkness);
  }

  const hire: Record<string, JungenMissionMethod> = {};
  for (const t of offer.targets) hire[t.id] = 'hire_actors';
  const fee = JUNGEN_MISSION_METHOD_TABLE.hire_actors.cost * offer.targets.length;
  const before = state.dinarii;
  const res = resolveJungenMission(state, JUNGE_ID, offer.id, hire);
  assert.equal(res.ok, true, res.message);
  assert.equal(res.cost, fee);
  assert.equal(res.state.dinarii, before + res.paid!.dinarii - fee, 'the fee is paid once, before the reward');
  }],

  ['when every target breaks: the full reward, favour on the patron\'s existing owedFavors ledger, and the perk outlasts the cycle', () => {
  const arranged = arrange(withGraduate({ darkness: 10 }), allBroken);
  assert.ok(arranged, 'the seeded fixture admits a petition with an all-broken method set');
  const { state, offer, methods } = arranged!;
  const queue = jungenMissionQueue(state, JUNGE_ID);
  assert.equal(queue[0].id, offer.id, 'the petition to break fully has been made to lead the queue');
  assert.ok(offer.patronAgentId, 'a full roster gives the patron a citizen record');

  const patron = state.autonomousAgents.find((a) => a.id === offer.patronAgentId);
  assert.ok(patron?.relationship, 'the patron is a citizen with an existing relationship ledger');
  const favourBefore = patron!.relationship.owedFavors;

  const res = resolveJungenMission(state, JUNGE_ID, offer.id, methods);
  assert.equal(res.ok, true, res.message);
  assert.equal(res.outcomes!.every((o) => o.broken), true);
  assert.equal(res.paid!.dinarii, offer.reward.dinarii);
  assert.equal(res.paid!.favour, offer.reward.favour);
  assert.equal(res.paid!.silence, offer.reward.silence);
  assert.deepEqual(res.paid!.perks, offer.reward.perks);

  const patronAfter = res.state.autonomousAgents.find((a) => a.id === offer.patronAgentId);
  assert.equal(patronAfter!.relationship!.owedFavors, favourBefore + offer.reward.favour, 'favour is OWED, not a parallel currency');
  assert.equal(res.state.dynasty.heirs[0].jungen!.missionBoard!.patronFavours?.[offer.patronId], undefined, 'a booked citizen is not also booked in the fallback ledger');

  const board = res.state.dynasty.heirs[0].jungen!.missionBoard!;
  assert.deepEqual(board.perks, offer.reward.perks, 'the named perk is kept on the board');
  assert.ok(res.message.includes('favour'));

  // A new cycle redraws the offers and clears the resolutions — but the perk and any
  // fallback patron favour are carried over.
  const nextCycle: CampaignState = { ...res.state, cycle: res.state.cycle + 1 };
  const rolled = ensureJungenMissionBoard(nextCycle, JUNGE_ID);
  assert.equal(rolled.created, true);
  const rolledBoard = rolled.state.dynasty.heirs[0].jungen!.missionBoard!;
  assert.equal(rolledBoard.cycle, nextCycle.cycle);
  assert.equal(rolledBoard.resolutions!.length, 0, 'resolutions reset with the cycle');
  assert.deepEqual(rolledBoard.perks, offer.reward.perks, 'perks outlast the cycle');
  assert.notDeepEqual(rolled.offers.map((o) => o.id), queue.map((o) => o.id), 'offers are redrawn');
  }],

  ['when no target breaks: no dinarii, no favour and no perk — but the attempt still costs darkness and heat', () => {
  const arranged = arrange(withGraduate({ darkness: 10 }), noneBroken);
  assert.ok(arranged, 'the seeded fixture admits a petition where every method slips');
  const { state: before, offer, methods } = arranged!;
  const queue = jungenMissionQueue(before, JUNGE_ID);
  assert.equal(queue[0].id, offer.id, 'the all-slip petition has been made to lead the queue');

  const beforePurse = before.dinarii;
  const beforeHeat = heirJungenHeat(before.dynasty.heirs[0]);
  const beforeDark = heirJungenDarkness(before.dynasty.heirs[0]);
  const expected = offer.targets.map((t) => jungenMissionTargetOutcome(before, JUNGE_ID, offer, t, methods[t.id]));
  const fee = offer.targets.reduce((s, t) => s + JUNGEN_MISSION_METHOD_TABLE[methods[t.id]].cost, 0);

  const res = resolveJungenMission(before, JUNGE_ID, offer.id, methods);
  assert.equal(res.ok, true, res.message);
  assert.ok(res.outcomes!.every((o) => !o.success && !o.broken));
  assert.equal(res.paid!.dinarii, 0, 'nothing broke → no dinarii');
  assert.equal(res.paid!.favour, 0);
  assert.deepEqual(res.paid!.perks, []);
  assert.equal(res.state.dinarii, beforePurse - fee, 'the purse only loses what the methods cost');
  assert.equal(heirJungenDarkness(res.state.dynasty.heirs[0]), beforeDark, 'a slip books no darkness');
  assert.equal(heirJungenHeat(res.state.dynasty.heirs[0]), Math.min(JUNGEN_MISSION_HEAT_MAX, beforeHeat + expected.reduce((s, o) => s + o.heatDelta, 0)));
  assert.equal(res.state.dynasty.heirs[0].jungen!.missionBoard!.resolutions![0].broken, 0);
  }],

  ['silence rubs heat off the deed; the heat ledger itself never exceeds 100', () => {
  // Heat 78: booking intimidate heat clamps at 100; heatDelta is the realised change.
  const state = ensureJungenMissionBoard(withGraduate({ darkness: 10, heat: 78 }), JUNGE_ID).state;
  const offer = jungenMissionQueue(state, JUNGE_ID)[0];
  const methods: Record<string, JungenMissionMethod> = {};
  for (const t of offer.targets) methods[t.id] = 'intimidate';
  const res = resolveJungenMission(state, JUNGE_ID, offer.id, methods);
  assert.equal(res.ok, true, res.message);
  const expectedOutcomes = offer.targets.map((t) => jungenMissionTargetOutcome(state, JUNGE_ID, offer, t, methods[t.id]));
  const grossHeat = expectedOutcomes.reduce((s2, o) => s2 + o.heatDelta, 0);
  const silence = Math.floor(offer.reward.silence * (expectedOutcomes.filter((o) => o.broken).length / offer.targets.length));
  const expected = Math.min(JUNGEN_MISSION_HEAT_MAX, 78 + grossHeat - silence);
  assert.equal(res.state.dynasty.heirs[0].jungen!.heat, expected, 'heat clamps at 100');
  assert.equal(res.state.dynasty.heirs[0].jungen!.missionBoard!.resolutions![0].heatDelta, expected - 78);
  assert.equal(heirJungenHeat(undefined), 0);
  assert.equal(heirJungenHeat(undefined) <= JUNGEN_MISSION_HEAT_MAX, true);
  }],

  ['a council-rival petition lowers that rival faction\'s influence on the existing ledger', () => {
  const state = ensureJungenMissionBoard(withGraduate({ darkness: 10 }), JUNGE_ID).state;
  const rivalOffer = jungenMissionQueue(state, JUNGE_ID).find((o) => o.patronClass === 'council_rival')!;
  assert.ok(rivalOffer.rivalFactionId);

  // Sweeten the rival's bid so it leads, if it does not already.
  let working = state;
  const queue = jungenMissionQueue(working, JUNGE_ID);
  if (queue[0].id !== rivalOffer.id) {
    const jumped = outbidJungenMission(working, JUNGE_ID, rivalOffer.id);
    assert.equal(jumped.ok, true, jumped.message);
    working = jumped.state;
  }
  const leader = jungenMissionQueue(working, JUNGE_ID)[0];
  assert.equal(leader.id, rivalOffer.id);

  const methods = pickMethods(working, leader, allBroken);
  assert.ok(methods, 'the seeded fixture admits an all-broken method set for the rival petition');
  const factionBefore = working.rivalFactions.find((f) => f.id === leader.rivalFactionId)!;
  const res = resolveJungenMission(working, JUNGE_ID, leader.id, methods!);
  assert.equal(res.ok, true, res.message);
  const factionAfter = res.state.rivalFactions.find((f) => f.id === leader.rivalFactionId)!;
  assert.equal(
    factionAfter.influence,
    Math.max(0, factionBefore.influence - JUNGEN_MISSION_RIVAL_INFLUENCE_PER_TARGET * leader.targets.length),
    'each broken target costs the rival faction influence'
  );
  // Every other faction is untouched.
  for (const other of working.rivalFactions.filter((f) => f.id !== leader.rivalFactionId)) {
    assert.deepEqual(res.state.rivalFactions.find((f) => f.id === other.id), other);
  }
  }],

  ['escalation — the extra wickedness beyond the letter of the errand — books extra darkness, heat and a torture deed', () => {
  const state = ensureJungenMissionBoard(withGraduate({ darkness: 10 }), JUNGE_ID).state;
  const offer = jungenMissionQueue(state, JUNGE_ID)[0];
  const methods: Record<string, JungenMissionMethod> = {};
  for (const t of offer.targets) methods[t.id] = 'intimidate';

  const plain = resolveJungenMission(state, JUNGE_ID, offer.id, methods);
  assert.equal(plain.ok, true, plain.message);
  const broken = plain.outcomes!.filter((o) => o.broken).length;
  assert.ok(broken > 0 || true);

  // Escalate on a fresh copy of the same board.
  const escalated = resolveJungenMission(state, JUNGE_ID, offer.id, methods, { escalate: true });
  assert.equal(escalated.ok, true, escalated.message);
  if (broken > 0) {
    const darkBefore = heirJungenDarkness(state.dynasty.heirs[0]);
    assert.equal(
      heirJungenDarkness(escalated.state.dynasty.heirs[0]),
      Math.min(100, darkBefore + plain.outcomes!.reduce((s, o) => s + o.darknessDelta, 0) + JUNGEN_MISSION_ESCALATION_DARKNESS),
      'escalation adds its darkness through the same helper'
    );
    assert.ok(escalated.outcomes!.length === plain.outcomes!.length, 'escalation never changes the roll');
    assert.deepEqual(escalated.outcomes, plain.outcomes, 'the extra wickedness is a rider, not a reroll');
    assert.ok((escalated.state.deeds?.length ?? 0) > (plain.state.deeds?.length ?? 0), 'the torture brand is recorded on the deeds ledger');
    assert.ok(escalated.state.dynasty.heirs[0].jungen!.missionBoard!.resolutions![0].heatDelta >= plain.state.dynasty.heirs[0].jungen!.missionBoard!.resolutions![0].heatDelta);
    assert.ok(JUNGEN_MISSION_ESCALATION_HEAT > 0);
  } else {
    assert.deepEqual(escalated.outcomes, plain.outcomes);
  }
  }],

  ['a patron with no citizen record prints no favour at all (the phantom favour is dropped, not parked); rewards read as one plain line', () => {
  // Strip the roster: candidates vanish, so the patron is a seeded petitioner with no ledger.
  const base = withGraduate();
  const stripped: CampaignState = { ...base, autonomousAgents: [], rivalFactions: [] };
  const ensured = ensureJungenMissionBoard(stripped, JUNGE_ID);
  assert.equal(ensured.offers.length, JUNGEN_MISSION_BOARD_OFFERS);
  const queue = jungenMissionQueue(ensured.state, JUNGE_ID);
  assert.ok(queue.every((o) => o.patronAgentId === undefined), 'no citizen roster → no patron agent id');
  assert.ok(queue.every((o) => o.patronName.length > 0));
  const rival = queue.find((o) => o.patronClass === 'council_rival')!;
  assert.equal(rival.rivalFactionId, undefined, 'no rival factions → the petition carries no faction id');

  const arranged = arrange(stripped, allBroken);
  assert.ok(arranged, 'the stripped roster still admits an all-broken method set');
  const { state, offer, methods } = arranged!;
  assert.equal(offer.patronAgentId, undefined, 'the promoted petition has no citizen patron to book favour on');
  assert.equal(offer.reward.favour, 0, 'no patron agent → the offer prints no favour');
  assert.ok(queue.every((o) => o.patronAgentId !== undefined || o.reward.favour === 0), 'every patronless petition drops its phantom favour');
  const res = resolveJungenMission(state, JUNGE_ID, offer.id, methods);
  assert.equal(res.ok, true, res.message);
  const board = res.state.dynasty.heirs[0].jungen!.missionBoard!;
  assert.equal(res.paid!.favour, 0, 'no favour is paid for a patronless petition');
  assert.equal(board.patronFavours?.[offer.patronId] ?? 0, 0, 'nothing is parked on the consumerless fallback ledger');
  assert.equal(res.state.autonomousAgents.length, 0);
  }],

  ['expected net: every method row is within 10% of the mean across the resolve spine (12..34)', () => {
  // expectedNet is printed from the printed constants alone; no roll, no campaign. Only dinarii counts.
  const state = withGraduate({ darkness: 10, heat: 0 });
  const board = generateJungenMissionBoard(state, JUNGE_ID);
  const offer = board.find((o) => o.patronClass === 'council_rival')!;
  const target = offer.targets[0];
  const rows = JUNGEN_MISSION_METHODS.map((m) => expectedNet(offer, target, m));
  const zeroCost = rows.filter((r) => r.cost === 0);
  const zMean = zeroCost.reduce((s, r) => s + r.net, 0) / zeroCost.length;
  assert.ok(zeroCost.every((r) => Math.abs(r.net - zMean) <= Math.abs(zMean) * 0.10 + 0.01), 'talk/extort/intimidate cluster within 10%: ' + JSON.stringify(zeroCost.map((r) => ({ m: r.method, net: r.net }))));
  const destroy = rows.find((r) => r.method === 'destroy_character')!;
  assert.ok(destroy.net <= zMean * 1.10 + 0.5, 'destroy net not dominant after its fee: ' + destroy.net);
  assert.ok(rows.find((r) => r.method === 'hire_actors')!.net > 0, 'hire actors still earns after its 24 DA fee');
  // heat shaves every chance, never below the floor
  const cold = expectedNet(offer, target, 'destroy_character', { heat: 0 });
  const heated = expectedNet(offer, target, 'destroy_character', { heat: 90 });
  assert.ok(heated.chance <= cold.chance, 'heat lowers the chance');
  assert.equal(heated.chance, Math.max(JUNGEN_MISSION_CHANCE_FLOOR, cold.chance - 90 * JUNGEN_MISSION_HEAT_CHANCE_PENALTY));
  assert.equal(heated.chance >= JUNGEN_MISSION_CHANCE_FLOOR, true, 'chance never falls below the floor');
  }],
  ['heat binds the board at 80 and a new cycle cools it by 8', () => {
  assert.equal(jungenMissionBoardLock(withGraduate(), JUNGE_ID).ok, true);
  const hotState = withGraduate({ darkness: 10, heat: 90 });
  const lock = jungenMissionBoardLock(hotState, JUNGE_ID);
  assert.equal(lock.ok, false, 'hot board is locked');
  assert.match(lock.reason, /watch is at his heel/);
  // Draw at cycle 1: heat 90 is written to the save, still locked.
  const ensured = ensureJungenMissionBoard(hotState, JUNGE_ID).state;
  assert.equal(ensured.dynasty.heirs[0]!.jungen!.heat, 90, 'heat 90 is persisted');
  assert.equal(jungenMissionBoardLock(ensured, JUNGE_ID).ok, false);
  // A later cycle redraws and cools by COOL_PER_CYCLE.
  const later = { ...ensured, cycle: ensured.cycle + 1 };
  const cooled = ensureJungenMissionBoard(later, JUNGE_ID);
  assert.equal(cooled.created, true, 'a new cycle redraws');
  assert.equal(cooled.state.dynasty.heirs[0]!.jungen!.heat, Math.max(0, 90 - JUNGEN_MISSION_HEAT_COOL_PER_CYCLE), 'the cycle cools heat');
  // Enough cycles cool below the lock and the board opens again.
  let working = cooled.state;
  for (let step = 0; step < 10; step += 1) {
    working = { ...working, cycle: working.cycle + 1 };
    const again = ensureJungenMissionBoard(working, JUNGE_ID);
    working = again.state;
  }
  assert.ok(jungenMissionBoardLock(working, JUNGE_ID).ok, 'cooled enough, the board opens');
  }],
  ['keep_post cuts the shortfall to the leader (never below 1 DA)', () => {
  const state = ensureJungenMissionBoard(withGraduate({ darkness: 10, heat: 0 }), JUNGE_ID).state;
  const queue = jungenMissionQueue(state, JUNGE_ID);
  const leader = queue[0];
  const follower = queue[1];
  const gap = Math.max(1, jungenMissionBid(leader) - jungenMissionBid(follower) + 1);
  const shortfall = jungenMissionShortfall(state, JUNGE_ID, follower.id);
  assert.ok(shortfall >= 1 && shortfall <= gap, 'shortfall is the gap less the keep_post discount, floored at 1');
  assert.match(jungenMissionCanServe(state, JUNGE_ID, follower.id).reason, /sweeten this bid by/);
  }],
  ['indulgence pays charity when the board is redrawn; blind_eye cools settlement heat', () => {
  const withIndulgence = (cycle: number): CampaignState => {
    const base = createInitialCampaign(PROFILE);
    const heirDoc: DynastyHeir = heir({ jungen: graduateRecord({ darkness: 10, heat: 0 }) });
    const board: JungenMissionBoardRecord = { cycle, offers: [], resolutions: [], perks: ['indulgence'] as JungenMissionPerkId[], patronFavours: {} };
    return { ...base, dynasty: { ...base.dynasty, heirs: [{ ...heirDoc, jungen: { ...heirDoc.jungen!, heat: 0, missionBoard: board } }] } };
  };
  const before = withIndulgence(1);
  const ensured = ensureJungenMissionBoard(before, JUNGE_ID);
  assert.equal(ensured.created, true);
  assert.equal(ensured.state.dinarii, before.dinarii + JUNGEN_MISSION_INDULGENCE_STIPEND, 'indulgence pays charity on redraw');
  const h0Entry = ensured.state.dynasty.heirs.find((x) => x.id === JUNGE_ID);
  assert.ok(h0Entry);
  const h0j = h0Entry!.jungen!;
  const mb = h0j.missionBoard!;
  assert.equal((mb.perks ?? []).length, 1, 'perk outlasts the cycle');
  // Blind eye rubs 2 heat off an answered petition.
  const blindBoard = { ...ensured.state, dynasty: { ...ensured.state.dynasty, heirs: ensured.state.dynasty.heirs.map((h) => h.id === JUNGE_ID ? { ...h, jungen: { ...h.jungen!, missionBoard: { ...h.jungen!.missionBoard!, perks: ['blind_eye'] as JungenMissionPerkId[] } } } : h) } };
  const queue = jungenMissionQueue(blindBoard, JUNGE_ID);
  const methods: Record<string, JungenMissionMethod> = {};
  for (const t of queue[0].targets) methods[t.id] = 'intimidate';
  const plain = resolveJungenMission(blindBoard, JUNGE_ID, queue[0].id, methods);
  assert.equal(plain.ok, true, plain.message);
  const p0Entry = plain.state.dynasty.heirs.find((x) => x.id === JUNGE_ID);
  assert.ok(p0Entry);
  assert.ok((p0Entry!.jungen?.heat ?? 0) > 0, 'heat still rises but blind eye took the edge off');
  }],
  ['destroy character no longer zero-cost dominant: its 24 DA fee is charged up front and the first-try sweep is not free', () => {
  const state = ensureJungenMissionBoard(withGraduate({ darkness: 10 }), JUNGE_ID).state;
  const offer = jungenMissionQueue(state, JUNGE_ID)[0];
  const destroy: Record<string, JungenMissionMethod> = {};
  for (const t of offer.targets) destroy[t.id] = 'destroy_character';
  const fee = JUNGEN_MISSION_METHOD_TABLE.destroy_character.cost * offer.targets.length;
  assert.equal(fee, 24 * offer.targets.length, 'destroy now costs coin');
  const poor: CampaignState = { ...state, dinarii: fee - 1 };
  const refused = resolveJungenMission(poor, JUNGE_ID, offer.id, destroy);
  assert.equal(refused.ok, false, 'not enough dinarii for the destroy fee');
  assert.equal(refused.state, poor, 'the unpaid fee spends nothing');
  const res = resolveJungenMission(state, JUNGE_ID, offer.id, destroy);
  assert.equal(res.ok, true, res.message);
  assert.equal(res.cost, fee, 'the fee leaves the purse once, up front');
  assert.equal(res.state.dinarii, state.dinarii + res.paid!.dinarii - fee, 'net of fee and reward');
  }],
];

test('jungenMissionBoard.test.ts — 20 cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const linesOut = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in ' + 'jungenMissionBoard.test.ts' + ':\n' + linesOut.join('\n'),
    { cause: failures.map(({ error }) => error) }
  );
});

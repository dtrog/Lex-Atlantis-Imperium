// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 116 — pure view-model helpers for the Atlantis Jungen UI.
 *
 * Everything the panel and the mission board render is derived here from the
 * engines' own readers, so the cases below compare against the engine (never a
 * hard-coded roll or price). One CASES table, node:test + assert.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  JUNGEN_DARKNESS_RISE,
  JUNGEN_RITE_ORDER,
  JUNGEN_SHADOW_SEIZURE_THRESHOLD,
  JUNGEN_TRAINING_CYCLES,
  addJungenDarkness,
  enrollInJungen,
  performJungenRite,
  sealedJungenRites,
} from './jungenEngine';
import {
  ensureJungenMissionBoard,
  jungenMissionBid,
  jungenMissionBoardLock,
  jungenMissionCanServe,
  jungenMissionQueue,
  jungenMissionRewardLine,
  JUNGEN_MISSION_METHODS,
  outbidJungenMission,
  resolveJungenMission,
} from './jungenMissionBoard';
import { JUNGEN_DOSE_TABLE } from './jungenOperations';
import {
  JUNGEN_RITE_LABELS,
  STRIKE_TARGET_KIND_LABELS,
  defaultJungenMissionMethods,
  jungenBoardView,
  jungenDoseOptions,
  jungenGangView,
  jungenGraduationHint,
  jungenRiteSteps,
  nextJungenRite,
  strikeTargetDetail,
  strikeTargetKindLabel,
} from './jungenBoardUi';
import type { CampaignState, DynastyHeir, JungenRecord, SubstanceId } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const JUNGE_ID = 'heir_j';
const BROTHER_ID = 'heir_b';
const SON_ID = 'heir_s';

const makeHeir = (id: string, name: string, overrides: Partial<DynastyHeir> = {}): DynastyHeir => ({
  id,
  name,
  gender: 'male',
  // intellect + cunning = 16, exactly at the Jungen gate.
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

const baseCampaign = (heirs: DynastyHeir[], overrides: Partial<CampaignState> = {}): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    cycle: 5,
    dinarii: 1000,
    dynasty: { ...base.dynasty, heirs },
    // Wave 118 — the rites now demand real proofs: a prisoner from the cells and a slave for the splice.
    prisoners: [
      ...(base.prisoners ?? []),
      { id: 'prisoner_rite', name: 'Rite Prisoner', originNationId: 'lagoon', originNationName: 'Lagoon', source: 'raid' as const, capturedCycle: 1, infoValue: 40, broken: false },
    ],
    slaves: [
      ...(base.slaves ?? []),
      { id: 'slave_rite', name: 'Rite Slave', gender: 'male' as const, origin: 'Market Auction', capturedCycle: 1, stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 }, working: true, health: 80, workRate: 40, rations: 'full' as const },
    ],
    viceState: {
      heat: 0,
      dealers: 2,
      comfortDistrict: false,
      lastStepCycle: 0,
      substances: {
        soma: { stock: 5, price: 18, quality: 55 },
        nectar: { stock: 5, price: 35, quality: 65 },
        dust: { stock: 5, price: 70, quality: 75 },
      },
    },
    ...overrides,
  };
};

/** Enrol a Jungen (the engine is the only writer) and let the caller set fields. */
const withEnrolled = (heirs: DynastyHeir[], patch: (heir: DynastyHeir, index: number) => DynastyHeir = (h) => h): CampaignState => {
  let state = baseCampaign(heirs);
  for (const h of heirs) {
    const res = enrollInJungen(state, h.id);
    assert.equal(res.ok, true, 'fixture enrolment succeeds');
    state = res.state;
  }
  state = { ...state, dynasty: { ...state.dynasty, heirs: state.dynasty.heirs.map(patch) } };
  return state;
};

const graduatePatch = (extra: Partial<JungenRecord> = {}) => (heir: DynastyHeir): DynastyHeir => ({
  ...heir,
  jungen: { ...heir.jungen!, trainingCycles: JUNGEN_TRAINING_CYCLES, graduated: true, ...extra },
});

const graduatedCampaign = (extra: Partial<JungenRecord> = {}): CampaignState =>
  withEnrolled([makeHeir(JUNGE_ID, 'Octavius Vex')], graduatePatch(extra));

const sealNext = (state: CampaignState, heirId: string): CampaignState => {
  const heir = state.dynasty.heirs.find((h) => h.id === heirId)!;
  const kind = nextJungenRite(heir);
  assert.ok(kind, 'a next rite is open');
  // Wave 118 — every rite proof must name a real target: a citizen, a prisoner, a slave and a mutagen-beast donor.
  const citizen = state.autonomousAgents[0];
  assert.ok(citizen, 'the fixture has a citizen to name');
  const proof =
    kind === 'zersetzung'
      ? { targetId: citizen.id, targetName: citizen.name }
      : kind === 'torture'
        ? { victimId: citizen.id, targetName: citizen.name }
        : kind === 'interrogation'
          ? { prisonerId: 'prisoner_rite', infoYield: 10 }
          : { beastId: 'wolf', subjectId: 'slave_rite', subjectKind: 'slave' as const, mutagenId: 'mutagen_mild' };
  const res = performJungenRite(state, heirId, kind!, proof);
  assert.equal(res.ok, true, res.message);
  return res.state;
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['strikeTargetKindLabel maps every engine target kind, with a Citizen fallback', () => {
    for (const kind of ['citizen', 'beast', 'pet', 'heir', 'spouse', 'psychiatrist']) {
      assert.equal(strikeTargetKindLabel(kind), STRIKE_TARGET_KIND_LABELS[kind]);
      assert.ok(strikeTargetKindLabel(kind).length > 0);
    }
    assert.equal(strikeTargetKindLabel('citizen'), 'Citizen');
    assert.equal(strikeTargetKindLabel(undefined), 'Citizen');
    assert.equal(strikeTargetKindLabel(null), 'Citizen');
    assert.equal(strikeTargetKindLabel('mystery-kind'), 'Citizen');
  }],

  ['strikeTargetDetail prefers an explicit detail and otherwise falls back to target.kind', () => {
    assert.equal(strikeTargetDetail({ detail: 'Citizen · baker', kind: 'citizen' }), 'Citizen · baker');
    assert.equal(strikeTargetDetail({ detail: '  Beast · pet  ' }), 'Beast · pet');
    // the Junge engine emits {id, name, kind} with NO detail field
    assert.equal(strikeTargetDetail({ kind: 'beast' }), 'Beast');
    assert.equal(strikeTargetDetail({ kind: 'heir' }), 'Family');
    assert.equal(strikeTargetDetail({ detail: '', kind: 'spouse' }), 'Consort');
    assert.equal(strikeTargetDetail({ detail: '   ', kind: 'pet' }), 'Pet');
    assert.equal(strikeTargetDetail({}), 'Citizen');
    assert.equal(strikeTargetDetail(undefined), 'Citizen');
  }],

  ['jungenRiteSteps lists the four rites in the engine order with rise and the next one only', () => {
    const state = withEnrolled([makeHeir(JUNGE_ID, 'Octavius Vex')]);
    const heir = state.dynasty.heirs[0];
    const steps = jungenRiteSteps(heir);
    assert.equal(steps.length, 4);
    assert.deepEqual(steps.map((s) => s.kind), [...JUNGEN_RITE_ORDER]);
    assert.deepEqual(steps.map((s) => s.kind), ['zersetzung', 'torture', 'interrogation', 'splicing']);
    assert.deepEqual(steps.map((s) => s.order), [1, 2, 3, 4]);
    assert.deepEqual(steps.map((s) => s.label), [JUNGEN_RITE_LABELS.zersetzung, JUNGEN_RITE_LABELS.torture, JUNGEN_RITE_LABELS.interrogation, JUNGEN_RITE_LABELS.splicing]);
    for (const step of steps) assert.equal(step.rise, JUNGEN_DARKNESS_RISE[step.kind]);
    assert.deepEqual(steps.map((s) => s.sealed), [false, false, false, false]);
    assert.deepEqual(steps.map((s) => s.next), [true, false, false, false]);
    assert.equal(nextJungenRite(heir), 'zersetzung');
  }],

  ['sealing a rite through the engine moves the next marker and darkens the Junge by its rise', () => {
    let state = withEnrolled([makeHeir(JUNGE_ID, 'Octavius Vex')]);
    state = sealNext(state, JUNGE_ID);
    let heir = state.dynasty.heirs[0];
    assert.deepEqual(sealedJungenRites(heir), ['zersetzung']);
    assert.equal(nextJungenRite(heir), 'torture');
    assert.equal(heir.jungen?.darkness, JUNGEN_DARKNESS_RISE.zersetzung);
    let steps = jungenRiteSteps(heir);
    assert.deepEqual(steps.map((s) => s.sealed), [true, false, false, false]);
    assert.deepEqual(steps.map((s) => s.next), [false, true, false, false]);

    state = sealNext(state, JUNGE_ID);
    state = sealNext(state, JUNGE_ID);
    state = sealNext(state, JUNGE_ID);
    heir = state.dynasty.heirs[0];
    assert.deepEqual(sealedJungenRites(heir), [...JUNGEN_RITE_ORDER]);
    assert.equal(nextJungenRite(heir), null);
    steps = jungenRiteSteps(heir);
    assert.equal(steps.every((s) => s.sealed), true);
    assert.equal(steps.some((s) => s.next), false);
    assert.equal(heir.jungen?.darkness, 18 + 12 + 15 + 20);
  }],

  ['nextJungenRite is null for a boy not of the school and for a graduated Junge', () => {
    const none = baseCampaign([makeHeir(SON_ID, 'Gaius Vex')]);
    assert.equal(nextJungenRite(none.dynasty.heirs[0]), null);
    assert.equal(nextJungenRite(undefined), null);
    const grad = graduatedCampaign();
    assert.equal(nextJungenRite(grad.dynasty.heirs[0]), null);
    const steps = jungenRiteSteps(grad.dynasty.heirs[0]);
    assert.equal(steps.some((s) => s.next), false);
  }],

  ['jungenGraduationHint is null outside the school and names the next rite while drilling', () => {
    const none = baseCampaign([makeHeir(SON_ID, 'Gaius Vex')]);
    assert.equal(jungenGraduationHint(none.dynasty.heirs[0]), null);
    assert.equal(jungenGraduationHint(undefined), null);
    const grad = graduatedCampaign();
    assert.equal(jungenGraduationHint(grad.dynasty.heirs[0]), null);

    const fresh = withEnrolled([makeHeir(JUNGE_ID, 'Octavius Vex')]);
    const hint = jungenGraduationHint(fresh.dynasty.heirs[0])!;
    assert.ok(hint.includes('0/4'));
    assert.ok(hint.includes('drills 0/4'));
    assert.ok(hint.includes('Next rite: Zersetzung'));
    assert.ok(hint.includes('darkness +18'));
    assert.ok(hint.includes(`${JUNGEN_TRAINING_CYCLES} drills still to cross`));
  }],

  ['jungenGraduationHint says ready once four rites and four drills are done, else reports the gap', () => {
    let state = withEnrolled([makeHeir(JUNGE_ID, 'Octavius Vex')], (h) => ({
      ...h,
      jungen: { ...h.jungen!, trainingCycles: JUNGEN_TRAINING_CYCLES },
    }));
    for (let i = 0; i < 4; i++) state = sealNext(state, JUNGE_ID);
    const ready = jungenGraduationHint(state.dynasty.heirs[0])!;
    assert.match(ready, /ready for the Junge · Elite rank/);

    // all four rites sealed, but still short of the drills
    const short = withEnrolled([makeHeir(JUNGE_ID, 'Octavius Vex')], (h) => ({
      ...h,
      jungen: {
        ...h.jungen!,
        trainingCycles: 1,
        mindRites: Object.fromEntries(
          JUNGEN_RITE_ORDER.map((kind) => [kind, { sealed: true, cycle: 1 }])
        ) as NonNullable<DynastyHeir['jungen']>['mindRites'],
      },
    }));
    const gap = jungenGraduationHint(short.dynasty.heirs[0])!;
    assert.match(gap, /All four rites are sealed — drills 1\/4/);
    assert.match(gap, /Cross a cycle to finish the training/);
  }],

  ['jungenDoseOptions returns the three-dose tray in order with the engine’s own specs', () => {
    const state = withEnrolled([makeHeir(JUNGE_ID, 'Octavius Vex')]);
    const options = jungenDoseOptions(state, JUNGE_ID);
    assert.deepEqual(options.map((o) => o.substance), ['nectar', 'soma', 'dust']);
    for (const option of options) {
      const spec = JUNGEN_DOSE_TABLE[option.substance as SubstanceId];
      assert.equal(option.label, spec.label);
      assert.equal(option.rite, spec.rite);
      assert.equal(option.darkness, spec.darkness);
      assert.equal(option.psyche, spec.psyche);
      assert.equal(option.dependence, spec.dependence);
      assert.equal(option.stock, 5);
      assert.equal(option.available, true);
      assert.equal(option.reason, '');
    }
    assert.deepEqual(jungenDoseOptions(state, 'nobody'), []);
  }],

  ['jungenDoseOptions prices each dose as round(price × darkness / 20) and mirrors doseJungeVice toasts', () => {
    const state = withEnrolled([makeHeir(JUNGE_ID, 'Octavius Vex')], (h) => ({
      ...h,
      jungen: { ...h.jungen!, darkness: 50 },
    }));
    const options = jungenDoseOptions(state, JUNGE_ID);
    const byId = Object.fromEntries(options.map((o) => [o.substance, o]));
    assert.equal(byId.nectar.cost, Math.round(35 * 50 / 20));
    assert.equal(byId.soma.cost, Math.round(18 * 50 / 20));
    assert.equal(byId.dust.cost, Math.round(70 * 50 / 20));

    // not enough coin
    const broke = { ...state, dinarii: 0 };
    const brokeOptions = jungenDoseOptions(broke, JUNGE_ID);
    assert.equal(brokeOptions.every((o) => !o.available), true);
    assert.match(brokeOptions[0].reason, /Not enough dinarii/);

    // empty stock
    const dry = {
      ...state,
      viceState: {
        ...state.viceState!,
        substances: {
          ...state.viceState!.substances,
          nectar: { ...state.viceState!.substances.nectar, stock: 0 },
        },
      },
    };
    const dryOptions = jungenDoseOptions(dry, JUNGE_ID);
    const nectarDry = dryOptions.find((o) => o.substance === 'nectar')!;
    assert.equal(nectarDry.available, false);
    assert.equal(nectarDry.stock, 0);
    assert.match(nectarDry.reason, /No Nectar left in the stock/);
    assert.equal(dryOptions.find((o) => o.substance === 'soma')!.available, true);

    // once per cycle
    const used = {
      ...state,
      dynasty: {
        ...state.dynasty,
        heirs: state.dynasty.heirs.map((h) => ({
          ...h,
          jungen: { ...h.jungen!, viceDoses: [{ substance: 'soma' as const, mission: 'interrogation' as const, bonus: 4, cycle: state.cycle }] },
        })),
      },
    };
    const usedOptions = jungenDoseOptions(used, JUNGE_ID);
    assert.equal(usedOptions.every((o) => !o.available && o.usedThisCycle), true);
    assert.match(usedOptions[0].reason, /already been dosed this cycle/);
    // a dose from an earlier cycle does not block today's tray
    const oldDose = {
      ...state,
      dynasty: {
        ...state.dynasty,
        heirs: state.dynasty.heirs.map((h) => ({
          ...h,
          jungen: { ...h.jungen!, viceDoses: [{ substance: 'soma' as const, mission: 'interrogation' as const, bonus: 4, cycle: state.cycle - 1 }] },
        })),
      },
    };
    assert.equal(jungenDoseOptions(oldDose, JUNGE_ID).every((o) => o.available), true);

    // not of the school
    const none = baseCampaign([makeHeir(SON_ID, 'Gaius Vex')]);
    assert.match(jungenDoseOptions(none, SON_ID)[0].reason, /is not of the Jungen/);
  }],

  ['jungenGangView shows the current gang, max four, and only free enrolled brothers as eligible', () => {
    const heirs = [
      makeHeir(JUNGE_ID, 'Octavius Vex'),
      makeHeir(BROTHER_ID, 'Titus Vex'),
      makeHeir('heir_c', 'Caius Vex'),
      makeHeir('heir_s', 'Gaius Vex'),
    ];
    // heir_s is not of the school: only enrolled brothers are eligible
    let state = withEnrolled(heirs.filter((h) => h.id !== 'heir_s'));
    state = { ...state, dynasty: { ...state.dynasty, heirs: [...state.dynasty.heirs, heirs[3]] } };
    let view = jungenGangView(state, JUNGE_ID);
    assert.equal(view.max, 4);
    assert.equal(view.size, 0);
    assert.equal(view.full, false);
    assert.deepEqual(view.members, []);
    assert.deepEqual(view.eligible.map((e) => e.id).sort(), ['heir_b', 'heir_c']);

    state = {
      ...state,
      dynasty: {
        ...state.dynasty,
        heirs: state.dynasty.heirs.map((h) =>
          h.id === JUNGE_ID ? { ...h, jungen: { ...h.jungen!, gang: [BROTHER_ID, 'heir_c'] } } : h
        ),
      },
    };
    view = jungenGangView(state, JUNGE_ID);
    assert.equal(view.size, 2);
    assert.equal(view.full, false);
    assert.deepEqual(view.members.map((m) => m.id), [BROTHER_ID, 'heir_c']);
    assert.equal(view.members[0].name, 'Titus Vex');
    assert.equal(view.members[0].rank, 'Junge');
    assert.deepEqual(view.eligible, []);

    const full = {
      ...state,
      dynasty: {
        ...state.dynasty,
        heirs: state.dynasty.heirs.map((h) =>
          h.id === JUNGE_ID ? { ...h, jungen: { ...h.jungen!, gang: ['a', 'b', 'c', 'd'] } } : h
        ),
      },
    };
    const fullView = jungenGangView(full, JUNGE_ID);
    assert.equal(fullView.size, 4);
    assert.equal(fullView.full, true);
    // unknown gang ids still display, with a rank warning rather than throwing
    assert.equal(fullView.members.length, 4);
    assert.equal(fullView.members[0].name, 'a');

    assert.deepEqual(jungenGangView(state, 'nobody'), { members: [], eligible: [], size: 0, max: 4, full: false });
  }],

  ['jungenBoardView locks the board before graduation and names the engine reason', () => {
    const fresh = withEnrolled([makeHeir(JUNGE_ID, 'Octavius Vex')]);
    const view = jungenBoardView(fresh, JUNGE_ID);
    assert.equal(view.lock.ok, false);
    assert.deepEqual(view.lock, jungenMissionBoardLock(fresh, JUNGE_ID));
    assert.match(view.lock.reason, /not yet earned the Junge · Elite rank/);
    assert.deepEqual(view.offers, []);
    assert.equal(view.leaderId, null);
    assert.equal(view.boardDrawn, false);
    assert.equal(view.total, 0);
    assert.equal(view.heat, 0);
  }],

  ['jungenBoardView ranks the queue by the purse, marks only the leader servable, and prices the outbid', () => {
    const state = graduatedCampaign({ heat: 12 });
    const view = jungenBoardView(state, JUNGE_ID);
    const queue = jungenMissionQueue(state, JUNGE_ID);
    assert.equal(view.lock.ok, true);
    assert.equal(view.offers.length, queue.length);
    assert.ok(view.offers.length > 0);
    assert.equal(view.boardDrawn, false);
    assert.deepEqual(view.offers.map((o) => o.rank), view.offers.map((_, i) => i + 1));
    const bids = view.offers.map((o) => o.bid);
    assert.deepEqual(bids, [...bids].sort((a, b) => b - a));
    for (const o of view.offers) assert.equal(o.bid, jungenMissionBid(o.offer));
    assert.equal(view.leaderId, view.offers[0].offer.id);
    assert.equal(view.offers[0].leading, true);
    assert.equal(view.offers[0].canServe, true);
    assert.equal(view.offers[0].shortfall, 0);
    assert.ok(view.offers[0].rewardLine.length > 0);
    assert.equal(view.offers[0].rewardLine, jungenMissionRewardLine(view.offers[0].offer.reward));
    assert.equal(view.heat, 12);
    for (const o of view.offers.slice(1)) {
      assert.equal(o.leading, false);
      assert.equal(o.canServe, false);
      assert.equal(o.canServe, jungenMissionCanServe(state, JUNGE_ID, o.offer.id).ok);
      assert.ok(o.serveReason.length > 0);
      assert.equal(o.shortfall, Math.max(1, view.offers[0].bid - o.bid + 1));
      assert.equal(o.resolved, false);
    }
    // queue order is pure-read: nothing was persisted by viewing
    assert.equal(state.dynasty.heirs[0].jungen?.missionBoard, undefined);
  }],

  ['jungenBoardView reports boardDrawn once ensureJungenMissionBoard writes the cycle', () => {
    const state = graduatedCampaign();
    const ensured = ensureJungenMissionBoard(state, JUNGE_ID);
    assert.equal(ensured.created, true);
    assert.ok(ensured.offers.length > 0);
    const view = jungenBoardView(ensured.state, JUNGE_ID);
    assert.equal(view.boardDrawn, true);
    assert.equal(view.offers.length, ensured.offers.length);
    assert.equal(view.total, ensured.offers.length);
    assert.equal(view.resolvedCount, 0);
    // next cycle is a fresh board
    const next = jungenBoardView({ ...ensured.state, cycle: state.cycle + 1 }, JUNGE_ID);
    assert.equal(next.boardDrawn, false);
  }],

  ['outbidJungenMission moves the sweetened petition to the head of the view', () => {
    const state = graduatedCampaign();
    const before = jungenBoardView(state, JUNGE_ID);
    assert.ok(before.offers.length >= 2);
    const target = before.offers[before.offers.length - 1];
    const res = outbidJungenMission(state, JUNGE_ID, target.offer.id);
    assert.equal(res.ok, true, res.message);
    assert.equal(res.cost, target.shortfall);
    const after = jungenBoardView(res.state, JUNGE_ID);
    assert.equal(after.leaderId, target.offer.id);
    assert.equal(after.offers[0].offer.id, target.offer.id);
    assert.equal(after.offers[0].leading, true);
    assert.equal(after.offers[0].bid, target.bid + (res.cost ?? 0));
    assert.equal(after.offers[0].shortfall, 0);
    assert.equal(after.offers.find((o) => o.offer.id === before.leaderId)!.leading, false);
  }],

  ['defaultJungenMissionMethods starts every target on talk and returns a fresh map each call', () => {
    const state = graduatedCampaign();
    const offer = jungenBoardView(state, JUNGE_ID).offers[0].offer;
    assert.ok(offer.targets.length >= 2);
    const methods = defaultJungenMissionMethods(offer);
    assert.deepEqual(Object.keys(methods).sort(), offer.targets.map((t) => t.id).sort());
    assert.equal(Object.values(methods).every((m) => m === 'talk'), true);
    methods[offer.targets[0].id] = 'extort';
    const fresh = defaultJungenMissionMethods(offer);
    assert.equal(fresh[offer.targets[0].id], 'talk');
    assert.deepEqual(defaultJungenMissionMethods({ ...offer, targets: [] }), {});
  }],

  ['resolveJungenMission attaches the engine resolution and marks the offer answered', () => {
    const state = graduatedCampaign();
    const before = jungenBoardView(state, JUNGE_ID);
    const leader = before.offers[0];
    const methods = defaultJungenMissionMethods(leader.offer);
    const res = resolveJungenMission(state, JUNGE_ID, leader.offer.id, methods);
    assert.equal(res.ok, true, res.message);
    const after = jungenBoardView(res.state, JUNGE_ID);
    assert.equal(after.resolvedCount, 1);
    const answered = after.offers.find((o) => o.offer.id === leader.offer.id)!;
    assert.equal(answered.resolved, true);
    assert.ok(answered.resolution);
    assert.equal(answered.resolution!.missionId, leader.offer.id);
    assert.equal(answered.resolution!.cycle, state.cycle);
    assert.deepEqual(answered.resolution!.methods, methods);
    assert.ok(answered.resolution!.summary.length > 0);
    assert.equal(answered.resolution!.summary, res.message);
    assert.equal(answered.canServe, false);
    assert.match(answered.serveReason, /already been answered/);
    assert.equal(after.offers.filter((o) => o.leading).length, 1);
    // the queue is fixed by the purse: the answered leader still tops the list,
    // so another petition needs an outbid (sweeten it past the leader) to be served
    assert.equal(after.leaderId, leader.offer.id);
    assert.equal(after.offers[0].offer.id, after.leaderId);
    const next = after.offers[1];
    assert.ok(next);
    assert.equal(next.canServe, false);
    assert.match(next.serveReason, /sweeten this bid by/);
    assert.equal(next.shortfall, Math.max(1, after.offers[0].bid - next.bid + 1));
    // after an outbid the new leader can be served
    const jumped = outbidJungenMission(res.state, JUNGE_ID, next.offer.id);
    assert.equal(jumped.ok, true, jumped.message);
    const afterJump = jungenBoardView(jumped.state, JUNGE_ID);
    assert.equal(afterJump.leaderId, next.offer.id);
    assert.equal(afterJump.offers[0].canServe, true);
    assert.equal(afterJump.offers[0].resolved, false);
    assert.equal(after.boardDrawn, true);
    assert.equal(after.resolutions.length, 1);
  }],

  ['jungenBoardView prints the expected net for every target×method row and reads heat for the lock', () => {
    const state = graduatedCampaign();
    const ensured = ensureJungenMissionBoard(state, JUNGE_ID);
    const view = jungenBoardView(ensured.state, JUNGE_ID);
    const offer = view.offers[0];
    assert.equal(offer.expectedNet.length, offer.offer.targets.length * JUNGEN_MISSION_METHODS.length);
    for (let ti = 0; ti < offer.offer.targets.length; ti += 1) {
      for (let mi = 0; mi < JUNGEN_MISSION_METHODS.length; mi += 1) {
        const row = offer.expectedNet[ti * JUNGEN_MISSION_METHODS.length + mi];
        assert.equal(row.method, JUNGEN_MISSION_METHODS[mi]);
        assert.ok(Number.isFinite(row.net));
        assert.ok(row.chance > 0 && row.chance <= 1);
      }
    }
    // Heat is read: a hot graduate's board is locked, and the lock names the rest.
    const hot = ensureJungenMissionBoard(graduatedCampaign({ heat: 90 }), JUNGE_ID).state;
    const hotView = jungenBoardView(hot, JUNGE_ID);
    assert.equal(hotView.lock.ok, false);
    assert.match(hotView.lock.reason, /heat/);
    assert.equal(hotView.heat, 90);
  }],
];

test('jungenBoardUi.test.ts — 17 cases', async () => {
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
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + " case(s) failed in jungenBoardUi.test.ts:\n" + lines.join('\n'),
    { cause: failures.map(({ error }) => error) }
  );
});

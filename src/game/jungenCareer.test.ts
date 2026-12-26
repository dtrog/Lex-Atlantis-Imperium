// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 116 — the Jungen career gates: the mission-board save round-trip, the
 * four sealed rites, the psychiatrist's limits, the consequence of a landed
 * strike and of a seizure, the per-cycle gates, the gang of four and the
 * forged-save repair.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  addJungenDarkness,
  addJungenGangBrother,
  checkJungenShadowSeizure,
  enrollInJungen,
  graduateJungenIfReady,
  heirJungenDarkness,
  isGraduatedJunge,
  JUNGEN_MAX_GANG,
  JUNGEN_RITE_ORDER,
  performJungenRite,
  stepJungenTraining,
  treatJungeDarkness,
} from './jungenEngine';
import {
  ensureJungenMissionBoard,
  jungenMissionCanServe,
  jungenMissionQueue,
  resolveJungenMission,
} from './jungenMissionBoard';
import { normalizeCampaign, normalizeJungenRecord } from './saveSystem';
import { hashUnit } from './madchenKeeper';
import { moodForGrievance } from './spouseDynamics';
import { jungeStrike, JUNGE_STRIKE_METHOD_TABLE, rollJungeDarkness } from './jungeTargetOps';
import { ZERSETZUNG_ROUND_TABLE } from './zersetzungResolver';
import type { CampaignState, DynastyHeir, JungenRecord } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const heir = (overrides: Partial<DynastyHeir> = {}): DynastyHeir => ({
  id: 'heir_j',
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

/** A legacy graduate: four drills, graduated, with nothing written in the rites ledger. */
const eliteRecord = (over: Partial<JungenRecord> = {}): JungenRecord => ({
  enrolled: true,
  trainingCycles: 4,
  graduated: true,
  darkness: 20,
  heat: 0,
  operations: [],
  mindRites: {},
  gang: [],
  ...over,
});

const baseCampaign = (): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    cycle: 7,
    dinarii: 500,
    dynasty: {
      ...base.dynasty,
      spouseName: 'Livia Vex',
      spouseAgentId: 'agent_livia',
      heirs: [heir({ jungen: eliteRecord() })],
    },
    spouseState: {
      mood: moodForGrievance(20),
      grievance: 20,
      demand: null,
      abuseHousehold: false,
      substanceAbuse: false,
      committedToAsylum: false,
      runaway: false,
      lastStepCycle: 7,
    },
    familyPsychiatrist: { hired: true, quality: 60, cycles: 2, treated: [] },
  };
};

/**
 * The first cycle (1..N) on which this strike lands — deterministic, no Math.random.
 * Torture is still seeded by the old method table; Zersetzung uses the Wave 118
 * resolver seed (technique simple_sabotage, first attempt of the cycle).
 */
function landedAt(c: CampaignState, targetId: string, method: 'torture' | 'zersetzung'): CampaignState {
  const chance = method === 'zersetzung' ? ZERSETZUNG_ROUND_TABLE.simple_sabotage.chance : JUNGE_STRIKE_METHOD_TABLE.torture.chance;
  for (let cyc = 1; cyc < 2000; cyc += 1) {
    const unit =
      method === 'zersetzung'
        ? hashUnit(cyc + '|heir_j|' + targetId + '|zersetzung|simple_sabotage|0')
        : hashUnit(cyc + '|heir_j|' + targetId + '|' + method + '|junge_strike');
    if (unit < chance) {
      return { ...c, cycle: cyc };
    }
  }
  throw new Error('no landing cycle for ' + targetId + ' / ' + method);
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['normalizeJungenRecord round-trips the mission board and drops a malformed one', () => {
    const started = ensureJungenMissionBoard(baseCampaign(), 'heir_j').state;
    const record = started.dynasty.heirs[0].jungen!;
    assert.ok(record.missionBoard && record.missionBoard.offers.length > 0, 'the board was drawn');
    const round = normalizeJungenRecord(record);
    assert.ok(round?.missionBoard, 'the board survives normalization');
    assert.deepEqual(round?.missionBoard, record.missionBoard, 'the board round-trips field for field');
    const badCycle = normalizeJungenRecord({ ...record, missionBoard: { cycle: 'seven', offers: [] } });
    assert.equal(badCycle?.missionBoard, undefined, 'a malformed board is dropped');
    const badOffer = normalizeJungenRecord({ ...record, missionBoard: { cycle: 7, offers: [{ id: 'x' }] } });
    assert.equal(badOffer?.missionBoard, undefined, 'an offer without its patron class drops the board');
  }],
  ['an answered petition stays answered after a reload', () => {
    const started = ensureJungenMissionBoard(baseCampaign(), 'heir_j').state;
    const leader = jungenMissionQueue(started, 'heir_j')[0];
    assert.ok(leader, 'there is a queue leader');
    const methods: Record<string, 'talk'> = {};
    for (const t of leader.targets) methods[t.id] = 'talk';
    const res = resolveJungenMission(started, 'heir_j', leader.id, methods);
    assert.equal(res.ok, true, res.message);
    const reloaded = normalizeCampaign(res.state);
    const after = jungenMissionCanServe(reloaded, 'heir_j', leader.id);
    assert.equal(after.ok, false, 'the answered petition is not offered again');
    assert.match(after.reason, /already been answered/);
    const board = reloaded.dynasty.heirs[0].jungen?.missionBoard;
    assert.ok(board?.resolutions?.some((r) => r.missionId === leader.id), 'the resolution is in the saved board');
  }],
  ['the four rites are sealed in order; graduation needs four drills and all four rites', () => {
    const base = createInitialCampaign(PROFILE);
    let state: CampaignState = { ...base, cycle: 7, dynasty: { ...base.dynasty, heirs: [heir()] } };
    state = enrollInJungen(state, 'heir_j').state;
    // Wave 118 — proof means a live target: add a prisoner and a slave to the roster for the last two rites.
    state = {
      ...state,
      prisoners: [
        ...(state.prisoners ?? []),
        {
          id: 'prisoner_rite',
          name: 'Rite Prisoner',
          originNationId: 'lagoon',
          originNationName: 'Lagoon',
          source: 'raid' as const,
          capturedCycle: 1,
          infoValue: 40,
          broken: false,
        },
      ],
      slaves: [
        ...(state.slaves ?? []),
        {
          id: 'slave_rite',
          name: 'Rite Slave',
          gender: 'male' as const,
          origin: 'Market Auction',
          capturedCycle: 1,
          stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
          working: true,
          health: 80,
          workRate: 40,
          rations: 'full' as const,
        },
      ],
    };
    const outOfOrder = performJungenRite(state, 'heir_j', 'torture');
    assert.equal(outOfOrder.ok, false, 'the torture rite cannot precede zersetzung');
    assert.match(outOfOrder.message, /taken in order/);
    const citizen = state.autonomousAgents[0];
    assert.ok(citizen, 'the fixture has a citizen to name');
    for (const kind of JUNGEN_RITE_ORDER) {
      const proof =
        kind === 'zersetzung'
          ? { targetId: citizen.id, targetName: citizen.name }
          : kind === 'torture'
            ? { victimId: citizen.id, targetName: citizen.name }
            : kind === 'interrogation'
              ? { prisonerId: 'prisoner_rite', infoYield: 10 }
              : { beastId: 'wolf', subjectId: 'slave_rite', subjectKind: 'slave' as const, mutagenId: 'mutagen_mild' };
      const r = performJungenRite(state, 'heir_j', kind, proof);
      assert.equal(r.ok, true, r.message);
      state = r.state;
    }
    assert.equal(heirJungenDarkness(state.dynasty.heirs[0]), 18 + 12 + 15 + 20, 'each rite books its darkness');
    const again = performJungenRite(state, 'heir_j', 'zersetzung');
    assert.equal(again.ok, false, 'a sealed rite is not repeated');
    let drilled = state;
    for (let i = 0; i < 3; i += 1) drilled = stepJungenTraining(drilled);
    assert.equal(drilled.dynasty.heirs[0].jungen?.graduated, false, 'three drills are not four');
    drilled = stepJungenTraining(drilled);
    assert.equal(drilled.dynasty.heirs[0].jungen?.graduated, true, 'four drills + four rites graduate');
    // four drills alone: refused
    let noRites: CampaignState = { ...base, cycle: 7, dynasty: { ...base.dynasty, heirs: [heir()] } };
    noRites = enrollInJungen(noRites, 'heir_j').state;
    for (let i = 0; i < 4; i += 1) noRites = stepJungenTraining(noRites);
    assert.equal(noRites.dynasty.heirs[0].jungen?.graduated, false, 'four drills without the rites do not graduate');
    assert.equal(graduateJungenIfReady(noRites, 'heir_j'), noRites, 'the gate refuses');
  }],
  ['the psychiatrist needs a hire, sits once per cycle and still stops at four sessions', () => {
    const base = createInitialCampaign(PROFILE);
    let state: CampaignState = {
      ...base,
      cycle: 3,
      dynasty: { ...base.dynasty, heirs: [heir()] },
      familyPsychiatrist: { hired: true, quality: 60, cycles: 2, treated: [] },
    };
    state = addJungenDarkness(enrollInJungen(state, 'heir_j').state, 'heir_j', 60);
    const first = treatJungeDarkness(state, 'heir_j');
    assert.equal(first.ok, true, first.message);
    const second = treatJungeDarkness(first.state, 'heir_j');
    assert.equal(second.ok, false, 'one session per cycle');
    assert.match(second.message, /already sat with/);
    const nextCycle = treatJungeDarkness({ ...first.state, cycle: 4 }, 'heir_j');
    assert.equal(nextCycle.ok, true, 'the next cycle opens a new session');
    const noHire = treatJungeDarkness({ ...state, cycle: 8, familyPsychiatrist: null }, 'heir_j');
    assert.equal(noHire.ok, false, 'no hire, no session');
  }],
  ['a landed torture kills through the sentient ledger and the consort grieves +15', () => {
    let c = baseCampaign();
    const agent = c.autonomousAgents[0];
    assert.ok(agent, 'the fixture has a citizen');
    c = landedAt(c, agent.id, 'torture');
    const grief0 = c.spouseState?.grievance ?? 0;
    const res = jungeStrike(c, 'heir_j', agent.id, 'torture');
    assert.equal(res.ok, true, res.message);
    assert.equal(res.outcome?.success, true);
    assert.equal(res.outcome?.removed, true, 'torture kills');
    assert.equal(res.state.autonomousAgents.some((a) => a.id === agent.id), false, 'the tortured citizen is gone');
    assert.ok((res.state.remains ?? []).some((r) => r.name === agent.name), 'the remains ledger has the body');
    assert.equal(res.state.spouseState?.grievance, Math.min(100, grief0 + 15), 'the consort grieves +15');
  }],
  ['a landed zersetzung takes 8 psyche and 6 humiliation, and the consort grieves +6', () => {
    let c = baseCampaign();
    const agent = c.autonomousAgents[0];
    c = landedAt(c, agent.id, 'zersetzung');
    const row = ZERSETZUNG_ROUND_TABLE.simple_sabotage;
    const grief0 = c.spouseState?.grievance ?? 0;
    const res = jungeStrike(c, 'heir_j', agent.id, 'zersetzung');
    assert.equal(res.ok, true, res.message);
    assert.equal(res.outcome?.success, true);
    assert.equal(res.outcome?.zersetzung?.techniqueId, 'simple_sabotage', 'the 4-arg default technique');
    assert.equal(res.outcome?.zersetzung?.cost, 45, 'simple_sabotage costs 45 DA');
    assert.equal(res.state.dinarii, c.dinarii - 45, 'the coin is spent exactly once');
    const after = res.state.autonomousAgents.find((a) => a.id === agent.id);
    assert.ok(after, 'the target lives while the mind holds');
    assert.equal(after?.psyche, (agent.psyche ?? 100) - row.psycheHit, 'the mind takes 8, not 40');
    assert.equal(res.outcome?.zersetzung?.humiliationAfter, row.humiliation, 'humiliation climbs 6');
    assert.equal(res.outcome?.removed, false, 'not removed while the mind holds');
    assert.equal(res.state.spouseState?.grievance, Math.min(100, grief0 + 6), 'the consort grieves +6');
  }],
  ['the darkness die may be rolled again in the same cycle; torture after a zersetzung is refused', () => {
    const c = baseCampaign();
    const before = heirJungenDarkness(c.dynasty.heirs[0]);
    const first = rollJungeDarkness(c, 'heir_j');
    assert.equal(first.ok, true);
    const second = rollJungeDarkness(first.state, 'heir_j');
    assert.equal(second.ok, true, 'the darkness die keeps rolling within the cycle');
    assert.ok(second.roll >= 6 && second.roll <= 12, 'the repeat roll stays in 6..12');
    assert.notEqual(second.roll, first.roll, 'each roll in the cycle takes the next seed');
    const afterTwo = second.state.dynasty.heirs.find((h) => h.id === 'heir_j');
    assert.equal(heirJungenDarkness(afterTwo), Math.min(100, before + first.roll + second.roll), 'both rolls book into darkness');
    const third = rollJungeDarkness(second.state, 'heir_j');
    assert.equal(third.ok, true, 'there is no per-cycle roll cap');
    const reloaded = rollJungeDarkness(normalizeCampaign(second.state), 'heir_j');
    assert.equal(reloaded.roll, third.roll, 'the roll counter survives a reload');
    const next = rollJungeDarkness({ ...third.state, cycle: third.state.cycle + 1 }, 'heir_j');
    assert.equal(next.ok, true, 'the next cycle rolls again');
    const agent = c.autonomousAgents[0];
    const landed = landedAt(c, agent.id, 'zersetzung');
    const res = jungeStrike(landed, 'heir_j', agent.id, 'zersetzung');
    assert.equal(res.ok, true, res.message);
    // Wave 119 — Zersetzung itself allows two attempts per target per cycle (see jungeZersetzung119);
    // the legacy lastStrikeCycle mark still refuses a torture on the same target in the same cycle.
    const again = jungeStrike(res.state, 'heir_j', agent.id, 'torture');
    assert.equal(again.ok, false, 'torture is refused after a zersetzung on the same target');
    assert.match(again.message, /already struck/);
  }],
  ['the gang takes at most four brothers and refuses a fifth', () => {
    const base = createInitialCampaign(PROFILE);
    const brothers = Array.from({ length: 5 }, (_, i) => heir({ id: 'heir_b' + i, name: 'Brother ' + i }));
    let state: CampaignState = { ...base, dynasty: { ...base.dynasty, heirs: [heir(), ...brothers] } };
    for (let i = 0; i < 5; i += 1) state = enrollInJungen(state, 'heir_b' + i).state;
    state = enrollInJungen(state, 'heir_j').state;
    for (let i = 0; i < JUNGEN_MAX_GANG; i += 1) {
      const r = addJungenGangBrother(state, 'heir_j', 'heir_b' + i);
      assert.equal(r.ok, true, r.message);
      state = r.state;
    }
    assert.equal(state.dynasty.heirs.find((h) => h.id === 'heir_j')?.jungen?.gang?.length, 4);
    const fifth = addJungenGangBrother(state, 'heir_j', 'heir_b4');
    assert.equal(fifth.ok, false, 'no fifth brother');
    assert.match(fifth.message, /no fifth brother/);
    const self = addJungenGangBrother(state, 'heir_j', 'heir_j');
    assert.equal(self.ok, false, 'a Junge cannot recruit himself');
  }],
  ['a seizure commits the broken citizen to the Asylum and unhires the psychiatrist', () => {
    const base = createInitialCampaign(PROFILE);
    const citizen = base.autonomousAgents[0];
    assert.ok(citizen, 'the fixture has a citizen');
    const state: CampaignState = {
      ...base,
      cycle: 7,
      dynasty: { ...base.dynasty, heirs: [heir({ jungen: eliteRecord({ darkness: 90 }) })] },
      autonomousAgents: [citizen],
    };
    const after = checkJungenShadowSeizure(state);
    assert.ok(
      (after.asylumInmates ?? []).some((i) => i.originKind === 'citizen' && i.originId === citizen.id),
      'the broken citizen enters the Asylum'
    );
    assert.equal(after.autonomousAgents.some((a) => a.id === citizen.id), false, 'and leaves the Polity roll');
    const withShrink: CampaignState = {
      ...state,
      autonomousAgents: [],
      familyPsychiatrist: { hired: true, quality: 60, cycles: 2, treated: [] },
    };
    const seized = checkJungenShadowSeizure(withShrink);
    assert.equal(seized.familyPsychiatrist?.hired, false, 'the psychiatrist victim is no longer hired');
  }],
  ['forged and legacy Jungen saves: a graduate below four drills is refused, a legacy graduate keeps his mark', () => {
    const forged = normalizeJungenRecord({ enrolled: true, trainingCycles: 0, graduated: true, mindRites: {} });
    assert.equal(forged?.graduated, false, 'no graduate without four drills');
    const legacy = normalizeJungenRecord({ enrolled: true, trainingCycles: 4, graduated: true, mindRites: {} });
    assert.equal(legacy?.graduated, true, 'a legacy graduate keeps his Elite mark');
    const base = createInitialCampaign(PROFILE);
    const jungen = eliteRecord({ gang: ['heir_b0', 'ghost', 'heir_j'] });
    const brother = heir({ id: 'heir_b0', name: 'Brother', jungen: eliteRecord({ graduated: false }) });
    const repaired = normalizeCampaign({ ...base, dynasty: { ...base.dynasty, heirs: [heir({ jungen }), brother] } });
    assert.deepEqual(
      repaired.dynasty.heirs.find((h) => h.id === 'heir_j')?.jungen?.gang,
      ['heir_b0'],
      'invalid gang entries are dropped'
    );
  }],
];

test('jungenCareer.test.ts — ' + CASES.length + ' cases', async () => {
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
    failures.length + ' of ' + CASES.length + ' case(s) failed in jungenCareer.test.ts:\n' + lines.join('\n'),
    { cause: failures.map(({ error }) => error) },
  );
});

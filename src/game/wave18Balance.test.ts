// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { rehabilitateInmate } from './benevolenceEngine';
import {
  CHANCERY_AUDIT_DELTA,
  OFFICE_PRACTICE_IDS,
  applyChanceryAudit,
  applySubjectPsychologyToEncounter,
  chanceryAudit,
  chanceryAuditSuffix,
  officePracticeView,
  performOfficePractice,
} from './officePractices';
import {
  MARKUS_LEVY_DINARII,
  MARKUS_LEVY_SETTLED,
  MARKUS_LEVY_SUSPICION,
  MARKUS_PURGE_SETTLED,
  isMarkusInPower,
  stepMarkusLedger,
} from './markusLedger';
import type {
  AsylumInmate,
  CampaignState,
  CombatState,
  MarkusAttentionState,
  Prisoner,
  RemainsRecord,
  Slave,
} from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const readyCampaign = (overrides: Partial<CampaignState> = {}): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    dinarii: 1000,
    energyStockpile: 100,
    vetting: { ...base.vetting, completed: true, duelWon: true },
    currentOfficeId: 'imperator',
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent', 'imperator'],
    officePractices: {},
    ethicalScore: 0,
    faithLevel: 0,
    dominance: 50,
    imperialSuspicion: 0,
    alignment: { ...base.alignment, tyranny: 0, shadow: 0 },
    ...overrides,
  };
};

const slave = (id: string, overrides: Partial<Slave> = {}): Slave => ({
  id,
  name: `Slave ${id}`,
  gender: 'male',
  origin: 'Captive',
  capturedCycle: 1,
  stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
  working: false,
  health: 80,
  workRate: 40,
  rations: 'full',
  ...overrides,
});

const inmate = (id: string, overrides: Partial<AsylumInmate> = {}): AsylumInmate => ({
  id,
  name: `Inmate ${id}`,
  originKind: 'citizen',
  originId: 'cit_1',
  psyche: 50,
  disorder: 'Test Melancholy',
  criminalRecord: 30,
  institutionalized: true,
  enslaved: false,
  tortured: false,
  committedCycle: 1,
  ...overrides,
});

const prisoner = (id: string, overrides: Partial<Prisoner> = {}): Prisoner => ({
  id,
  name: `Prisoner ${id}`,
  originNationId: 'europa',
  originNationName: 'Europa',
  source: 'siege',
  capturedCycle: 1,
  infoValue: 20,
  broken: false,
  ...overrides,
});

const remains = (id: string, overrides: Partial<RemainsRecord> = {}): RemainsRecord => ({
  id,
  name: `Remains ${id}`,
  kind: 'slave',
  cause: 'Fell on the sand',
  cycle: 1,
  location: 'Amphitheatrum',
  ...overrides,
});

const TAKEN_OVER: MarkusAttentionState = {
  tier: 4,
  noticeCount: 1,
  lastTutorCycle: 0,
  seenLineIds: [],
  takenOver: true,
};

const markusInPower = (displeasure?: number): CampaignState =>
  readyCampaign({
    markusDispleasure: displeasure,
    markusAttention: { ...TAKEN_OVER },
  });

/** One campaign with an eligible subject for every office and protocol. */
const practiceCampaign = (overrides: Partial<CampaignState> = {}): CampaignState =>
  readyCampaign({
    currentOfficeId: 'imperator',
    slaves: [slave('s1', { geneticTier: 0 })],
    asylumInmates: [inmate('i1')],
    prisoners: [prisoner('p1')],
    remains: [remains('r1')],
    ...overrides,
  });

const SUBJECT_FOR_OFFICE: Record<string, string> = {
  eugenicist: 's1',
  chemist: 's1',
  psychiatrist: 'i1',
  executioner: 'p1',
  libitinarius: 'r1',
};

const combatWith = (
  units: Array<Partial<CombatState['units'][number]> & { id: string }>,
  spectatorFighterId?: string
) =>
  ({
    units,
    spectatorBout: spectatorFighterId ? { fighter: { id: spectatorFighterId } } : undefined,
  }) as unknown as CombatState;

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Chancery audit stamps cover all 15 protocols with one sealed, one noted and one flagged per office', () => {
  let total = 0;
  for (const office of OFFICE_PRACTICE_IDS) {
    const protocols = officePracticeView(practiceCampaign(), office).protocols;
    assert.equal(protocols.length, 3, `${office} has three protocols`);
    total += protocols.length;
    assert.deepEqual(
      protocols.map((p) => p.auditVerdict).sort(),
      ['flagged', 'noted', 'sealed'],
      `${office} has exactly one of each stamp`
    );
    for (const protocol of protocols) {
      assert.ok(protocol.auditRemark.trim().length > 0, `${office}/${protocol.id} has a non-empty remark`);
      assert.deepEqual(
        chanceryAudit(office, protocol.id),
        { verdict: protocol.auditVerdict, remark: protocol.auditRemark },
        `${office}/${protocol.id} audit lookup matches its option`
      );
    }
  }
  assert.equal(total, 15, 'five offices x three protocols are all stamped');
  assert.deepEqual(CHANCERY_AUDIT_DELTA, { sealed: -1, noted: 0, flagged: 2 });
  assert.deepEqual(chanceryAudit('chemist', 'not_a_protocol'), { verdict: 'noted', remark: '' });
}],
  ['chanceryAuditSuffix renders verdict labels, the advisory marker and the ledger gloss', () => {
  assert.equal(
    chanceryAuditSuffix('sealed', 'A seal', -1, true),
    ' Chancery audit — SEALED: “A seal” The ledger eases.'
  );
  assert.equal(
    chanceryAuditSuffix('flagged', 'A mark', 2, true),
    ' Chancery audit — FLAGGED: “A mark” The ledger is marked against you.'
  );
  assert.equal(chanceryAuditSuffix('noted', 'A note', 0, true), ' Chancery audit — NOTED: “A note”');
  assert.equal(
    chanceryAuditSuffix('flagged', 'An advisory', 0, false),
    ' Chancery audit — FLAGGED (advisory): “An advisory”'
  );
  assert.equal(
    chanceryAuditSuffix('sealed', 'Clamped', 0, true),
    ' Chancery audit — SEALED: “Clamped”',
    'a clamped verdict has no movement gloss'
  );
}],
  ['every successful practice ends its message and briefing with the exact advisory Chancery suffix', () => {
  for (const office of OFFICE_PRACTICE_IDS) {
    const base = practiceCampaign();
    const subjectId = SUBJECT_FOR_OFFICE[office];
    for (const protocol of officePracticeView(base, office).protocols) {
      const result = performOfficePractice(base, office, protocol.id, subjectId);
      assert.equal(result.ok, true, `${office}/${protocol.id}: ${result.message}`);
      const suffix = chanceryAuditSuffix(protocol.auditVerdict, protocol.auditRemark, 0, false);
      assert.ok(
        result.message.endsWith(suffix),
        `${office}/${protocol.id} message ends with its exact advisory suffix`
      );
      assert.equal(result.state.markusBriefing, result.message, `${office}/${protocol.id} briefing equals message`);
      assert.match(suffix, /^ Chancery audit — (SEALED|NOTED|FLAGGED) \(advisory\): “/);
      assert.equal(result.state.markusDispleasure, base.markusDispleasure, 'advisory never moves the meter');
    }
  }
}],
  ['applyChanceryAudit applies sealed -1, noted 0 and flagged +2 only while Markus is in power', () => {
  assert.equal(isMarkusInPower(readyCampaign()), false);
  assert.equal(isMarkusInPower(markusInPower(50)), true);
  const takeover = readyCampaign({
    markusTakeover: { cycle: 1, previousCompanionId: 'sentinel' },
  });
  assert.equal(isMarkusInPower(takeover), true, 'a markusTakeover object also counts as in power');

  const noted = applyChanceryAudit(markusInPower(50), 'eugenicist', 'legion');
  assert.equal(noted.inPower, true);
  assert.equal(noted.verdict, 'noted');
  assert.equal(noted.delta, 0);
  assert.equal(noted.state.markusDispleasure, 50);

  const sealed = applyChanceryAudit(markusInPower(10), 'chemist', 'serenity');
  assert.equal(sealed.inPower, true);
  assert.equal(sealed.verdict, 'sealed');
  assert.equal(sealed.delta, -1);
  assert.equal(sealed.state.markusDispleasure, 9);

  const flaggedInput = markusInPower(59);
  const flagged = applyChanceryAudit(flaggedInput, 'chemist', 'fury');
  assert.equal(flagged.inPower, true);
  assert.equal(flagged.verdict, 'flagged');
  assert.equal(flagged.delta, 2);
  assert.equal(flagged.state.markusDispleasure, 61);
  assert.equal(flaggedInput.markusDispleasure, 59, 'the input campaign is not mutated');

  const viaTakeover = applyChanceryAudit(takeover, 'chemist', 'fury');
  assert.equal(viaTakeover.inPower, true);
  assert.equal(viaTakeover.delta, 2);
  assert.equal(viaTakeover.state.markusDispleasure, 2, 'an unset meter starts at 0 before +2');

  // Clamps at both ends and reports the delta actually applied.
  const atCeiling = applyChanceryAudit(markusInPower(99), 'chemist', 'fury');
  assert.equal(atCeiling.delta, 1);
  assert.equal(atCeiling.state.markusDispleasure, 100);
  const ceiling = applyChanceryAudit(markusInPower(100), 'chemist', 'fury');
  assert.equal(ceiling.delta, 0);
  assert.equal(ceiling.state.markusDispleasure, 100);
  const atFloor = applyChanceryAudit(markusInPower(1), 'chemist', 'serenity');
  assert.equal(atFloor.delta, -1);
  assert.equal(atFloor.state.markusDispleasure, 0);
  const floor = applyChanceryAudit(markusInPower(0), 'chemist', 'serenity');
  assert.equal(floor.delta, 0);
  assert.equal(floor.state.markusDispleasure, 0);
  const outOfRangeLow = applyChanceryAudit(markusInPower(-20), 'chemist', 'fury');
  assert.equal(outOfRangeLow.delta, 2);
  assert.equal(outOfRangeLow.state.markusDispleasure, 2);
}],
  ['Chancery audits are advisory when Markus is not in power or the ending is reached', () => {
  const notInPower = readyCampaign({ markusDispleasure: 59 });
  const advisory = applyChanceryAudit(notInPower, 'chemist', 'fury');
  assert.equal(advisory.inPower, false);
  assert.equal(advisory.verdict, 'flagged');
  assert.equal(advisory.delta, 0);
  assert.equal(advisory.state, notInPower, 'advisory leaves the exact campaign object');
  assert.equal(advisory.state.markusDispleasure, 59);

  const ended = readyCampaign({
    markusDispleasure: 59,
    endingReached: 'sovereign_leviathan',
    markusAttention: { ...TAKEN_OVER },
  });
  assert.equal(isMarkusInPower(ended), true, 'Markus still holds the seat');
  const afterEnding = applyChanceryAudit(ended, 'chemist', 'fury');
  assert.equal(afterEnding.inPower, false);
  assert.equal(afterEnding.delta, 0);
  assert.equal(afterEnding.state, ended);
  assert.equal(afterEnding.state.markusDispleasure, 59);

  // A real practice after the ending still gets the advisory suffix and no meter change.
  const endedBase = practiceCampaign({
    currentOfficeId: 'chemist',
    endingReached: 'sovereign_leviathan',
    markusAttention: { ...TAKEN_OVER },
    markusDispleasure: 59,
  });
  const endedPractice = performOfficePractice(endedBase, 'chemist', 'fury', 's1');
  assert.equal(endedPractice.ok, true, endedPractice.message);
  assert.equal(endedPractice.state.markusDispleasure, 59);
  assert.ok(
    endedPractice.message.endsWith(
      chanceryAuditSuffix('flagged', chanceryAudit('chemist', 'fury').remark, 0, false)
    )
  );
  assert.match(endedPractice.message, /Chancery audit — FLAGGED \(advisory\):/);
  assert.equal(endedPractice.state.markusBriefing, endedPractice.message);
}],
  ['a flagged audit never levies or purges immediately; stepMarkusLedger collects it next cycle', () => {
  const flaggedBase = readyCampaign({
    currentOfficeId: 'chemist',
    slaves: [slave('s1')],
    markusAttention: { ...TAKEN_OVER },
    markusDispleasure: 59,
    dinarii: 1000,
    energyStockpile: 100,
    imperialSuspicion: 0,
  });
  const flagged = performOfficePractice(flaggedBase, 'chemist', 'fury', 's1');
  assert.equal(flagged.ok, true, flagged.message);
  assert.equal(flagged.state.markusDispleasure, 61, 'flagged applies +2');
  assert.equal(flagged.state.dinarii, 1000, 'no levy is collected immediately');
  assert.equal(flagged.state.imperialSuspicion, 0, 'no suspicion is charged immediately');
  assert.ok(
    flagged.message.endsWith(
      chanceryAuditSuffix('flagged', chanceryAudit('chemist', 'fury').remark, 2, true)
    )
  );
  assert.match(flagged.message, /The ledger is marked against you\.$/);
  assert.equal(flagged.state.markusBriefing, flagged.message);

  const stepped = stepMarkusLedger(flagged.state);
  assert.equal(stepped.markusDispleasure, MARKUS_LEVY_SETTLED);
  assert.equal(stepped.dinarii, 1000 - MARKUS_LEVY_DINARII, 'the next ledger step levies 40 DA');
  assert.equal(stepped.imperialSuspicion, MARKUS_LEVY_SUSPICION, 'the next ledger step adds suspicion');

  // Reaching 100 through a flagged audit does not purge immediately either.
  const purgeBase = readyCampaign({
    currentOfficeId: 'chemist',
    slaves: [slave('s1')],
    markusAttention: { ...TAKEN_OVER },
    markusDispleasure: 98,
    dominance: 50,
  });
  const agentsBefore = purgeBase.autonomousAgents.length;
  assert.ok(agentsBefore > 0, 'fixture has agents to purge');
  const nearPurge = performOfficePractice(purgeBase, 'chemist', 'fury', 's1');
  assert.equal(nearPurge.ok, true, nearPurge.message);
  assert.equal(nearPurge.state.markusDispleasure, 100);
  assert.equal(nearPurge.state.autonomousAgents.length, agentsBefore, 'no purge is carried out immediately');
  assert.equal(nearPurge.state.dominance, 50, 'no dominance is lost immediately');
  const purged = stepMarkusLedger(nearPurge.state);
  assert.equal(purged.markusDispleasure, MARKUS_PURGE_SETTLED);
  assert.equal(purged.autonomousAgents.length, agentsBefore - 1, 'the next ledger step purges one agent');
  assert.equal(purged.dominance, 45, 'the purge costs 5 dominance');
}],
  ['in-power success messages and briefings carry the exact non-advisory stamp and gloss', () => {
  const flaggedRemark = chanceryAudit('chemist', 'fury').remark;
  const flaggedBase = readyCampaign({
    currentOfficeId: 'chemist',
    slaves: [slave('s1')],
    markusAttention: { ...TAKEN_OVER },
    markusDispleasure: 59,
  });
  const flagged = performOfficePractice(flaggedBase, 'chemist', 'fury', 's1');
  assert.equal(flagged.ok, true, flagged.message);
  assert.ok(
    flagged.message.endsWith(
      ` Chancery audit — FLAGGED: “${flaggedRemark}” The ledger is marked against you.`
    )
  );
  assert.equal(flagged.state.markusBriefing, flagged.message);
  assert.equal(flagged.state.markusDispleasure, 61);

  const sealedRemark = chanceryAudit('chemist', 'serenity').remark;
  const sealedBase = readyCampaign({
    currentOfficeId: 'chemist',
    slaves: [slave('s1')],
    markusAttention: { ...TAKEN_OVER },
    markusDispleasure: 10,
  });
  const sealed = performOfficePractice(sealedBase, 'chemist', 'serenity', 's1');
  assert.equal(sealed.ok, true, sealed.message);
  assert.ok(
    sealed.message.endsWith(
      ` Chancery audit — SEALED: “${sealedRemark}” The ledger eases. The Chancery’s Purse: Serenity Draught was marked on this cycle’s docket. His clerk counts out 10 DA.`
    )
  );
  assert.equal(sealed.state.dinarii, 1010, 'the cycle’s marked serenity protocol adds the 10 DA purse');
  assert.equal(sealed.state.markusBriefing, sealed.message);
  assert.equal(sealed.state.markusDispleasure, 9);

  const notedRemark = chanceryAudit('eugenicist', 'legion').remark;
  const notedBase = readyCampaign({
    currentOfficeId: 'eugenicist',
    slaves: [slave('s1')],
    markusAttention: { ...TAKEN_OVER },
    markusDispleasure: 50,
  });
  const noted = performOfficePractice(notedBase, 'eugenicist', 'legion', 's1');
  assert.equal(noted.ok, true, noted.message);
  assert.ok(noted.message.endsWith(` Chancery audit — NOTED: “${notedRemark}”`));
  assert.equal(noted.state.markusBriefing, noted.message);
  assert.equal(noted.state.markusDispleasure, 50);
}],
  ['failed practices keep their plain failure messages, no Chancery suffix and unchanged state', () => {
  const base = readyCampaign({
    currentOfficeId: 'aspirans',
    slaves: [slave('s1')],
    markusAttention: { ...TAKEN_OVER },
    markusDispleasure: 59,
  });
  const unheld = performOfficePractice(base, 'chemist', 'fury', 's1');
  assert.equal(unheld.ok, false);
  assert.equal(unheld.message, 'Requires the office of Chemist (or the Imperium).');
  assert.ok(!unheld.message.includes('Chancery audit'), 'failure messages have no audit suffix');
  assert.equal(unheld.state, base);

  const unknown = performOfficePractice(base, 'chemist', 'no_such_protocol', 's1');
  assert.equal(unknown.ok, false);
  assert.equal(unknown.message, 'Unknown protocol for the Chemist.');
  assert.equal(unknown.state, base);

  const used = performOfficePractice(
    { ...base, currentOfficeId: 'chemist', officePractices: { lastCycle: { chemist: base.cycle } } },
    'chemist',
    'fury',
    's1'
  );
  assert.equal(used.ok, false);
  assert.equal(used.message, 'Already practised this cycle.');
  assert.ok(!used.message.includes('Chancery audit'));
}],
  ['rehabilitating an Office-conditioned inmate returns them to steady and the arena helper becomes a no-op', () => {
  for (const [protocol, conditioned] of [
    ['aversion', 'devout'],
    ['conditioning', 'feral'],
  ] as const) {
    const base = readyCampaign({
      currentOfficeId: 'psychiatrist',
      asylumInmates: [inmate('i1', { psyche: 50, criminalRecord: 30 })],
      ethicalScore: 0,
    });
    const treated = performOfficePractice(base, 'psychiatrist', protocol, 'i1');
    assert.equal(treated.ok, true, treated.message);
    assert.equal(treated.state.asylumInmates[0].psychState, conditioned, `${protocol} conditions the inmate`);

    const combat = combatWith(
      [{ id: 'ally_bout_i1', faction: 'player', attack: 20, maxHp: 100, hp: 80, shield: 0 }],
      'i1'
    );
    const conditionedCombat = applySubjectPsychologyToEncounter(combat, treated.state);
    assert.notEqual(conditionedCombat, combat, `${protocol} changes the arena unit before care`);

    const care = rehabilitateInmate(treated.state, 'i1');
    assert.equal(care.ok, true, care.message);
    assert.equal(care.state.asylumInmates[0].psychState, 'steady', 'care resets the arena condition');
    assert.match(care.message, /returns to steady/);
    assert.equal(care.state.markusBriefing, care.message, 'the briefing carries the same wording');
    assert.ok(
      (care.state.deeds ?? []).some((d) => d.kind === 'mercy'),
      'care is still recorded as a mercy deed'
    );
    assert.equal(
      applySubjectPsychologyToEncounter(combat, care.state),
      combat,
      'after care the helper is a no-op returning the same combat object'
    );
    assert.equal(treated.state.asylumInmates[0].psychState, conditioned, 'the input state is untouched');
    assert.equal(base.asylumInmates[0].psychState, undefined);
  }
}],
];









test('wave18Balance.test.ts — 9 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'wave18Balance.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

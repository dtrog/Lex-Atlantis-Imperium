// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  CHANCERY_PURSE_DA,
  OFFICE_PRACTICE_IDS,
  PSYCH_STATE_LABELS,
  applyChanceryAudit,
  applySubjectPsychologyToEncounter,
  chanceryAudit,
  chanceryAuditSuffix,
  chanceryChoiceProtocolId,
  officePracticeView,
  performOfficePractice,
} from './officePractices';
import { experimentGenetics } from './eugenicsGeneticsEngine';
import type {
  AsylumInmate,
  CampaignState,
  CombatState,
  MarkusAttentionState,
  OfficePracticeId,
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

/** The same campaign with Markus Vellus holding the seat (not at an ending). */
const inPower = (overrides: Partial<CampaignState> = {}): CampaignState =>
  practiceCampaign({
    markusAttention: { ...TAKEN_OVER },
    markusDispleasure: 50,
    ...overrides,
  });

const SUBJECT_FOR_OFFICE: Record<OfficePracticeId, string> = {
  eugenicist: 's1',
  chemist: 's1',
  psychiatrist: 'i1',
  executioner: 'p1',
  libitinarius: 'r1',
};

const PROTOCOL_ORDER: Record<OfficePracticeId, readonly string[]> = {
  eugenicist: ['legion', 'venator', 'oracle'],
  chemist: ['fury', 'serenity', 'clarity'],
  psychiatrist: ['catharsis', 'aversion', 'conditioning'],
  executioner: ['public_example', 'rooster_farce', 'quiet_mercy'],
  libitinarius: ['pyre', 'grave', 'study'],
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
  ['Wave 22 — CHANCERY_PURSE_DA is 10 and the marked protocol rotates by clamped cycle', () => {
  assert.equal(CHANCERY_PURSE_DA, 10);
  for (const office of OFFICE_PRACTICE_IDS) {
    const order = PROTOCOL_ORDER[office];
    assert.equal(chanceryChoiceProtocolId(office, 0), order[0]);
    assert.equal(chanceryChoiceProtocolId(office, 1), order[1]);
    assert.equal(chanceryChoiceProtocolId(office, 2), order[2]);
    assert.equal(chanceryChoiceProtocolId(office, 3), order[0], 'cycles wrap every three turns');
    assert.equal(chanceryChoiceProtocolId(office, 4.9), order[1], 'fractional cycles floor');
    assert.equal(chanceryChoiceProtocolId(office, -5), order[0], 'negative cycles clamp to zero');
    assert.equal(chanceryChoiceProtocolId(office, Number.NaN), order[0], 'NaN cycles clamp to zero');
    assert.equal(
      chanceryChoiceProtocolId(office, Number.POSITIVE_INFINITY),
      order[0],
      'non-finite cycles clamp to zero'
    );
  }
  assert.equal(chanceryChoiceProtocolId('bogus' as never, 1), '', 'unknown office yields no choice');
}],
  ['Wave 22 — markedForPurse flags the cycle choice only while Markus is in power and not ended', () => {
  for (const office of OFFICE_PRACTICE_IDS) {
    const choice = chanceryChoiceProtocolId(office, 1);

    const advisoryBase = practiceCampaign();
    for (const protocol of officePracticeView(advisoryBase, office).protocols) {
      assert.equal(
        protocol.markedForPurse,
        false,
        `${office}/${protocol.id} is not marked for the purse out of power`
      );
    }

    const powered = officePracticeView(inPower(), office);
    assert.deepEqual(
      powered.protocols.map((p) => p.markedForPurse),
      powered.protocols.map((p) => p.id === choice),
      `${office} marks only ${choice}`
    );
    assert.equal(powered.protocols.filter((p) => p.markedForPurse).length, 1);

    const ended = officePracticeView(inPower({ endingReached: 'sovereign_leviathan' }), office);
    assert.ok(
      ended.protocols.every((p) => !p.markedForPurse),
      `${office} marks nothing after the ending is reached`
    );
  }
}],
  ['Wave 22 — the marked protocol pays a 10 DA purse only in power, appended after the audit suffix', () => {
  for (const office of OFFICE_PRACTICE_IDS) {
    const subjectId = SUBJECT_FOR_OFFICE[office];
    const advisoryBase = practiceCampaign();
    const powerBase = inPower();
    const protocolId = chanceryChoiceProtocolId(office, powerBase.cycle);
    const option = officePracticeView(powerBase, office).protocols.find((p) => p.id === protocolId)!;
    assert.equal(option.markedForPurse, true, `${office}/${protocolId} is the marked choice`);

    const advisory = performOfficePractice(advisoryBase, office, protocolId, subjectId);
    const paid = performOfficePractice(powerBase, office, protocolId, subjectId);
    assert.equal(advisory.ok, true, advisory.message);
    assert.equal(paid.ok, true, paid.message);
    assert.equal(
      paid.state.dinarii,
      advisory.state.dinarii + CHANCERY_PURSE_DA,
      `${office}/${protocolId} pays exactly 10 DA more than the advisory run`
    );

    const purseSentence = ` The Chancery’s Purse: ${option.name} was marked on this cycle’s docket. His clerk counts out 10 DA.`;
    assert.ok(paid.message.endsWith(purseSentence), `${office}/${protocolId} ends with the exact purse sentence`);
    const auditDelta = applyChanceryAudit(powerBase, office, protocolId).delta;
    const auditSuffix = chanceryAuditSuffix(option.auditVerdict, option.auditRemark, auditDelta, true);
    assert.ok(
      paid.message.endsWith(`${auditSuffix}${purseSentence}`),
      `${office}/${protocolId} appends the purse after the existing audit suffix`
    );
    assert.equal(paid.state.markusBriefing, paid.message);
    assert.equal(
      paid.state.markusDispleasure,
      applyChanceryAudit(powerBase, office, protocolId).state.markusDispleasure,
      'the audit delta is unchanged by the purse'
    );
    assert.equal(paid.state.officePractices?.lastCycle?.[office], powerBase.cycle);
    assert.equal(paid.state.officePractices?.lastCycle?.chemist, office === 'chemist' ? powerBase.cycle : undefined);
  }
}],
  ['Wave 22 — unmarked protocols in power never pay the purse and keep their normal audit suffix', () => {
  for (const office of OFFICE_PRACTICE_IDS) {
    const subjectId = SUBJECT_FOR_OFFICE[office];
    const protocolIds = officePracticeView(inPower(), office)
      .protocols.filter((p) => !p.markedForPurse)
      .map((p) => p.id);
    assert.equal(protocolIds.length, 2);
    for (const protocolId of protocolIds) {
      const advisory = performOfficePractice(practiceCampaign(), office, protocolId, subjectId);
      const poweredBase = inPower();
      const paid = performOfficePractice(poweredBase, office, protocolId, subjectId);
      assert.equal(advisory.ok, true, advisory.message);
      assert.equal(paid.ok, true, paid.message);
      assert.equal(paid.state.dinarii, advisory.state.dinarii, `${office}/${protocolId} pays no purse`);
      assert.ok(!paid.message.includes('The Chancery’s Purse:'), `${office}/${protocolId} has no purse sentence`);
      const option = officePracticeView(poweredBase, office).protocols.find((p) => p.id === protocolId)!;
      const auditDelta = applyChanceryAudit(poweredBase, office, protocolId).delta;
      assert.ok(
        paid.message.endsWith(chanceryAuditSuffix(option.auditVerdict, option.auditRemark, auditDelta, true)),
        `${office}/${protocolId} keeps its ordinary in-power suffix`
      );
    }
  }
}],
  ['Wave 22 — advisory, ending-reached, failed and repeated practices never pay the purse', () => {
  const advisoryBase = practiceCampaign({ markusDispleasure: 59 });
  const advisory = performOfficePractice(advisoryBase, 'chemist', 'serenity', 's1');
  assert.equal(advisory.ok, true, advisory.message);
  assert.equal(advisory.state.dinarii, 1000, 'out of power the marked protocol pays no purse');
  assert.ok(!advisory.message.includes('The Chancery’s Purse:'));
  assert.ok(
    advisory.message.endsWith(
      chanceryAuditSuffix('sealed', chanceryAudit('chemist', 'serenity').remark, 0, false)
    )
  );

  const endedBase = inPower({ endingReached: 'sovereign_leviathan', markusDispleasure: 59 });
  const ended = performOfficePractice(endedBase, 'chemist', 'serenity', 's1');
  assert.equal(ended.ok, true, ended.message);
  assert.equal(ended.state.dinarii, 1000, 'after the ending the marked protocol pays no purse');
  assert.ok(!ended.message.includes('The Chancery’s Purse:'));
  assert.match(ended.message, /Chancery audit — SEALED \(advisory\):/);
  assert.equal(ended.state.markusDispleasure, 59);

  const unheldBase = inPower({ currentOfficeId: 'aspirans' });
  const unheld = performOfficePractice(unheldBase, 'chemist', 'serenity', 's1');
  assert.equal(unheld.ok, false);
  assert.equal(unheld.state, unheldBase, 'a failed practice leaves the exact campaign untouched');
  assert.ok(!unheld.message.includes('Chancery audit'));
  assert.ok(!unheld.message.includes('Chancery’s Purse'));

  const missingSubject = performOfficePractice(inPower(), 'chemist', 'serenity', 'nobody');
  assert.equal(missingSubject.ok, false);
  assert.equal(missingSubject.state.dinarii, 1000, 'a missing subject pays no purse');

  const once = performOfficePractice(inPower(), 'chemist', 'serenity', 's1');
  assert.equal(once.ok, true, once.message);
  const afterOnce = once.state.dinarii;
  const repeated = performOfficePractice(once.state, 'chemist', 'clarity', 's1');
  assert.equal(repeated.ok, false);
  assert.equal(repeated.message, 'Already practised this cycle.');
  assert.equal(repeated.state, once.state, 'a repeated practice leaves the campaign untouched');
  assert.equal(repeated.state.dinarii, afterOnce, 'the purse cannot be collected twice for one office/cycle');

  // Another office can still collect its own marked purse in the same cycle.
  const otherOffice = performOfficePractice(once.state, 'libitinarius', 'grave', 'r1');
  assert.equal(otherOffice.ok, true, otherOffice.message);
  assert.equal(otherOffice.state.dinarii, afterOnce + CHANCERY_PURSE_DA);
}],
  ['Wave 22 — the purse is NaN safe and a negative purse is refused without payment', () => {
  const nanBase = inPower({ dinarii: Number.NaN });
  const nanPaid = performOfficePractice(nanBase, 'chemist', 'serenity', 's1');
  assert.equal(nanPaid.ok, true, nanPaid.message);
  assert.ok(Number.isFinite(nanPaid.state.dinarii));
  assert.equal(nanPaid.state.dinarii, 10, 'NaN dinarii is treated as 0, then the 10 DA purse is added');

  const nanAdvisory = performOfficePractice(
    practiceCampaign({ dinarii: Number.NaN }),
    'chemist',
    'serenity',
    's1'
  );
  assert.equal(nanAdvisory.ok, true, nanAdvisory.message);
  assert.equal(nanAdvisory.state.dinarii, 0, 'without the purse a NaN purse is repaired to 0');

  const negativeBase = inPower({ dinarii: -50 });
  const negativePaid = performOfficePractice(negativeBase, 'chemist', 'serenity', 's1');
  assert.equal(negativePaid.ok, false, 'a negative purse is refused by the existing cost gate');
  assert.equal(negativePaid.state, negativeBase, 'no purse is paid on a refused practice');
}],
  ['Wave 22 — a Chemist dose after the second leaves health and attributes unchanged', () => {
  const stats = { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 };
  const base = practiceCampaign({
    currentOfficeId: 'chemist',
    slaves: [
      slave('s1', {
        health: 60,
        chemistDoses: 2,
        stats,
        psychState: 'serene',
        lastDraught: 'Serenity Draught',
      }),
    ],
  });
  for (const [protocol, state, draught] of [
    ['fury', 'feral', 'Fury Tincture'],
    ['serenity', 'serene', 'Serenity Draught'],
    ['clarity', 'lucid', 'Clarity Tonic'],
  ] as const) {
    const result = performOfficePractice(base, 'chemist', protocol, 's1');
    assert.equal(result.ok, true, result.message);
    const dosed = result.state.slaves[0];
    assert.equal(dosed.health, 60, `${protocol}: a third+ dose leaves health unchanged`);
    assert.deepEqual(dosed.stats, stats, `${protocol}: a third+ dose leaves stats unchanged`);
    assert.equal(dosed.chemistDoses, 2, 'the dose counter stays capped at two');
    assert.equal(dosed.psychState, state, 'the psyche condition still shifts');
    assert.equal(dosed.lastDraught, draught, 'the last draught is still recorded');
    assert.equal(
      result.message.includes(
        'The attributes are set; the draught only shifts the arena condition now.'
      ),
      true,
      `${protocol}: the message is truthful that only the arena condition shifts`
    );
  }

  // The first two doses still move health (second dose shown here).
  const secondBase = practiceCampaign({
    currentOfficeId: 'chemist',
    slaves: [slave('s1', { health: 60, chemistDoses: 1 })],
  });
  const second = performOfficePractice(secondBase, 'chemist', 'fury', 's1');
  assert.equal(second.ok, true, second.message);
  assert.equal(second.state.slaves[0].health, 54, 'the second fury dose still costs 6 health');
  assert.equal(second.state.slaves[0].stats.might, 7, 'the second dose still bumps stats');
  assert.equal(second.state.slaves[0].chemistDoses, 2);
  assert.match(second.message, /Dose 2 of 2/);

  // A save-corrupt over-cap counter is treated as two doses, not a third bump.
  const corruptBase = practiceCampaign({
    currentOfficeId: 'chemist',
    slaves: [slave('s1', { health: 60, chemistDoses: 99 })],
  });
  const corrupt = performOfficePractice(corruptBase, 'chemist', 'serenity', 's1');
  assert.equal(corrupt.ok, true, corrupt.message);
  assert.equal(corrupt.state.slaves[0].health, 60);
  assert.equal(corrupt.state.slaves[0].chemistDoses, 2);
}],
  ['Wave 22 — Rooster Farce pays 50 + round(intel × 1.1) and advertises it in its effect text', () => {
  const base = practiceCampaign({
    currentOfficeId: 'executioner',
    prisoners: [prisoner('p1', { infoValue: 20 })],
  });
  const effect = officePracticeView(base, 'executioner').protocols.find(
    (p) => p.id === 'rooster_farce'
  )!.effect;
  assert.match(effect, /Dinarii \+50 plus 110% of the captive’s intelligence/);
  assert.ok(!effect.includes('75%'), 'the old 75% formula is gone from the effect text');

  for (const [infoValue, payout] of [
    [-20, 50],
    [0, 50],
    [10, 61],
    [20, 72],
    [50, 105],
    [99, 159],
    [100, 160],
    [250, 160],
  ] as const) {
    const run = performOfficePractice(
      {
        ...base,
        dinarii: 1000,
        prisoners: [prisoner('farce', { infoValue })],
      },
      'executioner',
      'rooster_farce',
      'farce'
    );
    assert.equal(run.ok, true, run.message);
    assert.equal(run.state.dinarii, 1000 + payout, `intel ${infoValue} pays ${payout}`);
    assert.equal(run.state.officePractices?.lastCycle?.executioner, base.cycle);
  }

  const sample = performOfficePractice(
    { ...base, prisoners: [prisoner('p1', { infoValue: 20 })] },
    'executioner',
    'rooster_farce',
    'p1'
  );
  assert.match(sample.message, /dinarii \+72 \(intel 20\)/);
  assert.equal(sample.state.dominance, 51);
  assert.equal(sample.state.ethicalScore, -4);
  assert.equal(sample.state.alignment.tyranny, 1);
}],
  ['Wave 22 — Anatomical Study fills any positive headroom, caps at the grid, and blocks only a full grid', () => {
  const base = practiceCampaign({
    currentOfficeId: 'libitinarius',
    energyStockpile: 281,
  });
  const study = officePracticeView(base, 'libitinarius').protocols.find((p) => p.id === 'study')!;
  assert.equal(study.available, true, '19 headroom is usable');
  assert.equal(study.reason, '');
  assert.match(study.effect, /up to \+20 within the aether grid’s capacity/);

  const partial = performOfficePractice(base, 'libitinarius', 'study', 'r1');
  assert.equal(partial.ok, true, partial.message);
  assert.equal(partial.state.energyStockpile, 300, '281 gains 19 to reach the 300 cap');
  assert.match(partial.message, /energy \+19 within the aether grid’s capacity/);
  assert.equal(partial.state.ethicalScore, -2, 'the full ethical cost is still paid');
  assert.equal(partial.state.alignment.shadow, 1);

  const oneRoom = performOfficePractice(
    { ...base, energyStockpile: 299 },
    'libitinarius',
    'study',
    'r1'
  );
  assert.equal(oneRoom.ok, true, oneRoom.message);
  assert.equal(oneRoom.state.energyStockpile, 300, '299 gains 1 to reach the cap');
  assert.match(oneRoom.message, /energy \+1 within the aether grid’s capacity/);

  const fullBase = { ...base, energyStockpile: 300 };
  const fullStudy = officePracticeView(fullBase, 'libitinarius').protocols.find(
    (p) => p.id === 'study'
  )!;
  assert.equal(fullStudy.available, false, '300 of 300 is blocked');
  assert.equal(fullStudy.reason, 'The aether grid has no room for another charge.');
  assert.equal(
    officePracticeView(fullBase, 'libitinarius').protocols.find((p) => p.id === 'pyre')!.available,
    true,
    'pyre still needs no headroom'
  );
  const refused = performOfficePractice(fullBase, 'libitinarius', 'study', 'r1');
  assert.equal(refused.ok, false);
  assert.equal(refused.message, 'The aether grid has no room for another charge.');
  assert.equal(refused.state, fullBase);

  const capacitorBase = {
    ...base,
    energyStockpile: 480,
    researchedTechs: [...base.researchedTechs, 'void_capacitor'],
  };
  const capacious = performOfficePractice(capacitorBase, 'libitinarius', 'study', 'r1');
  assert.equal(capacious.ok, true, capacious.message);
  assert.equal(capacious.state.energyStockpile, 500, 'the void capacitor grid fills from 480 to 500');
  assert.match(capacious.message, /energy \+20 within the aether grid’s capacity/);

  const capacitorPartial = performOfficePractice(
    { ...capacitorBase, energyStockpile: 481 },
    'libitinarius',
    'study',
    'r1'
  );
  assert.equal(capacitorPartial.ok, true, capacitorPartial.message);
  assert.equal(capacitorPartial.state.energyStockpile, 500, '481 fills 19 to the capacitor cap');
  assert.match(capacitorPartial.message, /energy \+19 within the aether grid’s capacity/);
  const capacitorFull = officePracticeView(
    { ...capacitorBase, energyStockpile: 500 },
    'libitinarius'
  ).protocols.find((p) => p.id === 'study')!;
  assert.equal(capacitorFull.available, false, 'a full 500 grid is blocked');
  assert.equal(capacitorFull.reason, 'The aether grid has no room for another charge.');
}],
  ['Wave 22 — Devout grants +4 shield alongside its max-HP bonus and attack cost', () => {
  assert.equal(
    PSYCH_STATE_LABELS.devout,
    'Devout — +15% max HP (min +2), +4 shield, −5% attack'
  );
  const base = combatWith(
    [{ id: 'ally_bout_s1', faction: 'player', attack: 20, maxHp: 100, hp: 80, shield: 3 }],
    's1'
  );
  const devout = applySubjectPsychologyToEncounter(
    base,
    practiceCampaign({ slaves: [slave('s1', { psychState: 'devout' })] })
  );
  assert.equal(devout.units[0].shield, 7, 'devout adds 4 shield to the existing 3');
  assert.equal(devout.units[0].maxHp, 115, 'the +15% max HP bonus is unchanged');
  assert.equal(devout.units[0].hp, 95, 'hp rises by the same bonus');
  assert.equal(devout.units[0].attack, 19, 'the −5% attack cost is unchanged');
  assert.equal(base.units[0].shield, 3, 'the input combat is not mutated');

  const floor = applySubjectPsychologyToEncounter(
    combatWith([{ id: 'ally_bout_s1', faction: 'player', attack: 1, maxHp: 100, hp: 50, shield: 0 }], 's1'),
    practiceCampaign({ slaves: [slave('s1', { psychState: 'devout' })] })
  );
  assert.equal(floor.units[0].attack, 1, 'the attack floor at 1 is unchanged');
  assert.equal(floor.units[0].shield, 4);

  // The other psych states are untouched by the devout shield change.
  const serene = applySubjectPsychologyToEncounter(
    base,
    practiceCampaign({ slaves: [slave('s1', { psychState: 'serene' })] })
  );
  assert.equal(serene.units[0].shield, 11, 'serene still adds +8 shield');
  const feral = applySubjectPsychologyToEncounter(
    base,
    practiceCampaign({ slaves: [slave('s1', { psychState: 'feral' })] })
  );
  assert.equal(feral.units[0].shield, 3, 'feral does not change shield');
}],
  ['Wave 22 — the legacy gene-vat is contained at Tier 3 and shares the one-practice-per-cycle lock', () => {
  const base = practiceCampaign({ currentOfficeId: 'eugenicist' });

  const success = experimentGenetics(base, 's1');
  assert.equal(success.ok, true, success.message);
  assert.equal(success.state.officePractices?.lastCycle?.eugenicist, base.cycle, 'a success stamps the cycle');
  assert.equal(success.state.dinarii, 920);
  assert.equal(success.state.energyStockpile, 80);

  const sameCycle = experimentGenetics(success.state, 's1');
  assert.equal(sameCycle.ok, false);
  assert.equal(sameCycle.message, 'Already practised this cycle.');
  assert.equal(sameCycle.state, success.state);
  assert.equal(sameCycle.state.dinarii, 920, 'a same-cycle refusal charges nothing');

  const nextCycle = experimentGenetics({ ...success.state, cycle: base.cycle + 1 }, 's1');
  assert.equal(nextCycle.ok, true, nextCycle.message);
  assert.equal(nextCycle.state.officePractices?.lastCycle?.eugenicist, base.cycle + 1);

  // The Office Practica stamp also locks the legacy experiment in that cycle.
  const practiced = performOfficePractice(base, 'eugenicist', 'legion', 's1');
  assert.equal(practiced.ok, true, practiced.message);
  const legacyAfterPractice = experimentGenetics(practiced.state, 's1');
  assert.equal(legacyAfterPractice.ok, false);
  assert.equal(legacyAfterPractice.message, 'Already practised this cycle.');
  assert.equal(legacyAfterPractice.state, practiced.state);

  // And a legacy success locks the Office Practica's Eugenicist view for the cycle.
  const viewAfterLegacy = officePracticeView(success.state, 'eugenicist');
  assert.equal(viewAfterLegacy.usedThisCycle, true);
  const practiceAfterLegacy = performOfficePractice(success.state, 'eugenicist', 'legion', 's1');
  assert.equal(practiceAfterLegacy.ok, false);
  assert.equal(practiceAfterLegacy.message, 'Already practised this cycle.');

  // A living Tier 3 slave is refused, with no costs charged and no cycle stamp.
  const tier3Base = practiceCampaign({
    currentOfficeId: 'eugenicist',
    slaves: [slave('maxed', { geneticTier: 3 })],
  });
  const tier3 = experimentGenetics(tier3Base, 'maxed');
  assert.equal(tier3.ok, false);
  assert.equal(
    tier3.message,
    'Splice Tier 3 is complete — the Office Practica has no further strain to give.'
  );
  assert.equal(tier3.state, tier3Base, 'a Tier 3 refusal leaves the exact campaign untouched');
  assert.equal(tier3.state.dinarii, 1000);
  assert.equal(tier3.state.energyStockpile, 100);
  assert.equal(tier3.state.officePractices?.lastCycle?.eugenicist, undefined);

  // Refusals come before the cost check: a broke campaign still gets the Tier 3 reason.
  const brokeTier3 = experimentGenetics({ ...tier3Base, dinarii: 0, energyStockpile: 0 }, 'maxed');
  assert.equal(brokeTier3.ok, false);
  assert.equal(brokeTier3.message, tier3.message);
}],
];











test('wave22Balance.test.ts — 11 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'wave22Balance.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

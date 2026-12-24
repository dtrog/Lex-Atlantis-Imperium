// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  CHANCERY_PURSE_DA,
  OFFICE_PRACTICE_IDS,
  chanceryChoiceProtocolId,
  nextDocketCycle,
  officePracticeView,
  performOfficePractice,
  previewPsychArenaStats,
} from './officePractices';
import type {
  AsylumInmate,
  CampaignState,
  CharacterStats,
  MarkusAttentionState,
  OfficePracticeId,
  Prisoner,
  RemainsRecord,
  Slave,
} from './types';

const read = (path: string) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');
const occurrences = (haystack: string, needle: string) => haystack.split(needle).length - 1;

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
    currentOfficeId: 'imperator',
    officePractices: {},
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
  originNationId: 'n_test',
  originNationName: 'Test Nation',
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

const inPower = (overrides: Partial<CampaignState> = {}): CampaignState =>
  readyCampaign({ markusAttention: { ...TAKEN_OVER }, ...overrides });

const practiceCampaign = (overrides: Partial<CampaignState> = {}): CampaignState =>
  readyCampaign({
    slaves: [slave('s1', { geneticTier: 0 })],
    asylumInmates: [inmate('i1')],
    prisoners: [prisoner('p1')],
    remains: [remains('r1')],
    ...overrides,
  });

const PROTOCOLS_BY_OFFICE: Record<OfficePracticeId, Array<{ id: string; name: string }>> = {
  eugenicist: [
    { id: 'legion', name: 'Legion Strain' },
    { id: 'venator', name: 'Venator Strain' },
    { id: 'oracle', name: 'Oracle Strain' },
  ],
  chemist: [
    { id: 'fury', name: 'Fury Tincture' },
    { id: 'serenity', name: 'Serenity Draught' },
    { id: 'clarity', name: 'Clarity Tonic' },
  ],
  psychiatrist: [
    { id: 'catharsis', name: 'Catharsis' },
    { id: 'aversion', name: 'Aversion Therapy' },
    { id: 'conditioning', name: 'Conditioning' },
  ],
  executioner: [
    { id: 'public_example', name: 'Public Example' },
    { id: 'rooster_farce', name: 'Rooster Farce' },
    { id: 'quiet_mercy', name: 'Quiet Mercy' },
  ],
  libitinarius: [
    { id: 'pyre', name: 'Pyre' },
    { id: 'grave', name: 'Grave' },
    { id: 'study', name: 'Anatomical Study' },
  ],
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Wave 34 — next docket rotates through every office and handles cycle 0,1,2,3 (floors and negative/non-finite current cycles)', () => {
  for (const officeId of OFFICE_PRACTICE_IDS) {
    const protocols = PROTOCOLS_BY_OFFICE[officeId];
    assert.equal(protocols.length, 3, `${officeId} has three rotating protocols`);

    for (const cycle of [0, 1, 2, 3]) {
      const expectedCurrent: { id: string; name: string } = protocols[cycle % protocols.length];
      const expectedNext: { id: string; name: string } = protocols[(cycle + 1) % protocols.length];
      assert.equal(chanceryChoiceProtocolId(officeId, cycle), expectedCurrent.id);
      assert.equal(nextDocketCycle(cycle), cycle + 1);
      assert.equal(
        chanceryChoiceProtocolId(officeId, nextDocketCycle(cycle)),
        expectedNext.id,
        `${officeId} cycle ${cycle} previews the next rotation`
      );
      assert.notEqual(expectedNext.id, expectedCurrent.id, 'the next docket never repeats the current marked rite');
      const view = inPower({ cycle });
      const next = protocols.find(
        (p) => p.id === chanceryChoiceProtocolId(officeId, nextDocketCycle(view.cycle))
      );
      assert.equal(next?.name, expectedNext.name, `${officeId} cycle ${cycle} resolves the next protocol name from the view`);
      assert.ok(
        officePracticeView(view, officeId).protocols.some((p) => p.id === expectedNext.id && p.name === expectedNext.name),
        'the resolved name exists in the view protocol list'
      );
    }

    // Current cycles are floored at 0 before advancing; corrupt or negative
    // values must still preview the cycle-1 protocol, not this cycle's mark.
    for (const corrupt of [-0.5, -1, -7, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      assert.equal(nextDocketCycle(corrupt), 1, `${officeId} corrupt cycle ${String(corrupt)} advances from 0 to 1`);
      assert.equal(
        chanceryChoiceProtocolId(officeId, nextDocketCycle(corrupt)),
        protocols[1].id,
        `${officeId} corrupt cycle ${String(corrupt)} previews rotation index 1`
      );
    }
    assert.equal(nextDocketCycle(2.9), 3, 'fractional current cycles floor before advancing');
    assert.equal(
      chanceryChoiceProtocolId(officeId, nextDocketCycle(2.9)),
      protocols[0].id,
      'a floored 2.9 cycle advances to rotation index 0'
    );
    assert.equal(nextDocketCycle(undefined), 1, 'a missing cycle reads as cycle 0, then next cycle 1');
  }
}],
  ['Wave 34 — Chemist and Eugenicist slave subjects carry actual stat metadata without changing existing detail strings', () => {
  const chemistStats: CharacterStats = {
    might: 9,
    agility: 4,
    intellect: 11,
    charisma: 6,
    cunning: 7,
    resilience: 8,
  };
  const eugenicistStats: CharacterStats = {
    might: 10,
    agility: 8,
    intellect: 3,
    charisma: 5,
    cunning: 6,
    resilience: 9,
  };
  const noStats = { ...slave('no_stats', { health: 33 }), stats: undefined } as unknown as Slave;
  const campaign = readyCampaign({
    slaves: [
      slave('chem', {
        stats: chemistStats,
        health: 61,
        chemistDoses: 1,
        psychState: 'serene',
        geneticTier: 2,
      }),
      slave('eug', {
        stats: eugenicistStats,
        health: 70,
        geneticTier: 2,
        psychState: 'feral',
      }),
      slave('corrupt_dose', { health: 50, chemistDoses: Number.NaN }),
      slave('over_dose', { health: 55, chemistDoses: 5 }),
      slave('frac_dose', { health: 57.9, chemistDoses: 1.9 }),
      slave('under_dose', { health: 59, chemistDoses: -3 }),
      slave('frac_health', { health: 42.7, chemistDoses: 0 }),
      slave('tier_nan', { health: 44, geneticTier: Number.NaN }),
      slave('tier_three', { health: 45, geneticTier: 3 }),
      slave('tier_over', { health: 46, geneticTier: 9 }),
      slave('dead', { health: 0 }),
      noStats,
    ],
    asylumInmates: [inmate('inmate1')],
    prisoners: [prisoner('cap', { psychState: 'devout' })],
    remains: [remains('remains1')],
  });

  const chemistView = officePracticeView(campaign, 'chemist');
  const chemOption = chemistView.subjects.find((s) => s.id === 'chem')!;
  assert.deepEqual(chemOption.stats, chemistStats, 'Chemist slave subjects expose the full stat block');
  assert.equal(chemOption.health, 61);
  assert.equal(chemOption.chemistDoses, 1);
  assert.equal(chemOption.psychState, 'serene');
  assert.equal(chemOption.detail, 'Health 61 · Serene — +8 shield · Dose 1/2');

  const chemOpt = (id: string) => chemistView.subjects.find((s) => s.id === id)!;
  assert.equal(chemOpt('corrupt_dose').chemistDoses, 0);
  assert.equal(chemOpt('corrupt_dose').detail, 'Health 50 · Steady — no arena effect · Dose 0/2');
  assert.equal(chemOpt('over_dose').chemistDoses, 2);
  assert.equal(chemOpt('over_dose').detail, 'Health 55 · Steady — no arena effect · Dose 2/2');
  assert.equal(chemOpt('frac_dose').chemistDoses, 1);
  assert.equal(chemOpt('frac_dose').detail, 'Health 57 · Steady — no arena effect · Dose 1/2');
  assert.equal(chemOpt('frac_dose').health, 57, 'health metadata is floored like the detail string');
  assert.equal(chemOpt('under_dose').chemistDoses, 0);
  assert.equal(chemOpt('under_dose').detail, 'Health 59 · Steady — no arena effect · Dose 0/2');
  assert.equal(chemOpt('frac_health').health, 42);
  assert.equal(chemOpt('frac_health').detail, 'Health 42 · Steady — no arena effect · Dose 0/2');
  assert.equal(chemOpt('no_stats').stats, undefined, 'a corrupt stat block is tolerated and left absent');
  assert.equal(chemOpt('no_stats').health, 33, 'available numeric metadata still survives a corrupt stat block');
  assert.equal(chemOpt('no_stats').chemistDoses, 0);
  assert.equal(chemOpt('no_stats').psychState, 'steady');
  assert.equal(chemOpt('no_stats').detail, 'Health 33 · Steady — no arena effect · Dose 0/2');
  assert.ok(!chemistView.subjects.some((s) => s.id === 'dead'), 'dead slaves stay ineligible');

  const capOption = chemistView.subjects.find((s) => s.id === 'cap')!;
  assert.equal(capOption.detail, 'War captive · Devout — +15% max HP (min +2), +4 shield, −5% attack');
  for (const field of ['stats', 'health', 'geneticTier', 'chemistDoses', 'psychState'] as const) {
    assert.equal(capOption[field], undefined, `Chemist war captive options carry no ${field} ledger metadata`);
  }

  const eugenicistView = officePracticeView(campaign, 'eugenicist');
  const eugOption = eugenicistView.subjects.find((s) => s.id === 'eug')!;
  assert.deepEqual(eugOption.stats, eugenicistStats, 'Eugenicist slave subjects expose the full stat block');
  assert.equal(eugOption.health, 70);
  assert.equal(eugOption.geneticTier, 2);
  assert.equal(eugOption.detail, 'Splice tier 2 · health 70');
  assert.equal(eugOption.chemistDoses, undefined, 'Eugenicist options do not carry Chemist dose metadata');
  assert.equal(eugOption.psychState, undefined, 'Eugenicist options keep their existing state handling');

  const eugOpt = (id: string) => eugenicistView.subjects.find((s) => s.id === id)!;
  assert.equal(eugOpt('tier_nan').geneticTier, 0);
  assert.equal(eugOpt('tier_nan').detail, 'Splice tier 0 · health 44');
  assert.ok(!eugenicistView.subjects.some((s) => s.id === 'tier_three'), 'tier 3 slaves remain ineligible');
  assert.ok(!eugenicistView.subjects.some((s) => s.id === 'tier_over'), 'over-cap tiers remain ineligible');
  assert.equal(eugOpt('chem').geneticTier, 2);
  assert.deepEqual(eugOpt('chem').stats, chemistStats);
  assert.equal(eugOpt('no_stats').stats, undefined, 'a corrupt stat block does not crash the Eugenicist view');
  assert.equal(eugOpt('no_stats').geneticTier, 0);
  assert.equal(eugOpt('no_stats').health, 33);

  // Other offices never gain the Chemist/Eugenicist ledger metadata.
  const otherSubjects = [
    ...officePracticeView(campaign, 'psychiatrist').subjects,
    ...officePracticeView(campaign, 'executioner').subjects,
    ...officePracticeView(campaign, 'libitinarius').subjects,
  ];
  assert.ok(otherSubjects.length >= 3, 'the other three offices still list their subjects');
  for (const subject of otherSubjects) {
    for (const field of ['stats', 'health', 'geneticTier', 'chemistDoses', 'psychState'] as const) {
      assert.equal(subject[field], undefined, `${field} is not leaked onto prisoner/inmate/remains subjects`);
    }
  }
  const executionerOption = officePracticeView(campaign, 'executioner').subjects.find((s) => s.id === 'cap')!;
  assert.equal(executionerOption.intel, 20, 'existing Executioner intel metadata survives');
  assert.equal(executionerOption.detail, 'war captive · intel 20');
  assert.equal(
    officePracticeView(campaign, 'psychiatrist').subjects[0].detail,
    'Psyche 50 · Steady — no arena effect'
  );
  assert.equal(
    officePracticeView(campaign, 'libitinarius').subjects[0].detail,
    'awaiting the rites · Slave · Fell on the sand · cycle 1'
  );
  assert.match(
    officePracticeView(campaign, 'chemist').subjects.find((s) => s.id === 'chem')!.name,
    /^Slave chem$/
  );
}],
  ['Wave 34 — the current-cycle markedForPurse flag and purse payout remain on the current docket, not the next one', () => {
  for (const officeId of OFFICE_PRACTICE_IDS) {
    for (const cycle of [0, 1, 2, 3]) {
      const markedId = chanceryChoiceProtocolId(officeId, cycle);
      const nextId = chanceryChoiceProtocolId(officeId, nextDocketCycle(cycle));
      const powered = officePracticeView(inPower({ ...practiceCampaign(), cycle }), officeId);
      assert.deepEqual(
        powered.protocols.filter((p) => p.markedForPurse).map((p) => p.id),
        [markedId],
        `${officeId} cycle ${cycle}: only the current-cycle rite is marked for the purse`
      );
      assert.ok(
        powered.protocols.every((p) => p.markedForPurse === (p.id === markedId)),
        `${officeId} cycle ${cycle}: the next docket is not flagged as markedForPurse`
      );
      assert.notEqual(nextId, markedId);

      const advisory = officePracticeView(practiceCampaign({ cycle }), officeId);
      assert.deepEqual(
        advisory.protocols.filter((p) => p.markedForPurse).map((p) => p.id),
        [],
        `${officeId} cycle ${cycle}: no purse mark while Markus is out of power`
      );
    }
  }

  const base = inPower({
    ...practiceCampaign({ cycle: 0 }),
    slaves: [slave('s1', { health: 80 })],
    currentOfficeId: 'imperator',
  });
  assert.equal(chanceryChoiceProtocolId('chemist', 0), 'fury');
  assert.equal(chanceryChoiceProtocolId('chemist', nextDocketCycle(0)), 'serenity');
  const result = performOfficePractice(base, 'chemist', 'fury', 's1');
  assert.equal(result.ok, true);
  assert.equal(
    result.state.dinarii - base.dinarii,
    CHANCERY_PURSE_DA,
    'performing the current-cycle marked Chemist rite still pays the Chancery’s Purse'
  );
  assert.ok(result.message.includes('The Chancery’s Purse: Fury Tincture was marked on this cycle’s docket.'));
  assert.ok(result.message.includes(`His clerk counts out ${CHANCERY_PURSE_DA} DA.`));
}],
  ['Wave 34 — Psychiatrist arena preview remains shared and unchanged', () => {
  const base = { hp: 100, attack: 20, shield: 0 };
  assert.deepEqual(previewPsychArenaStats('steady', base), {
    maxHp: 100,
    hp: 100,
    attack: 20,
    shield: 0,
  });
  assert.deepEqual(previewPsychArenaStats('feral', base), {
    maxHp: 90,
    hp: 90,
    attack: 23,
    shield: 0,
  });
  assert.deepEqual(previewPsychArenaStats('serene', base), {
    maxHp: 100,
    hp: 100,
    attack: 20,
    shield: 8,
  });
}],
  ['Wave 34 — OfficePracticesPanel source pins the collapsed next-docket line with exact copy', async () => {
  const panel = await read('src/components/OfficePracticesPanel.tsx');

  assert.ok(panel.includes('nextDocketCycle,'), 'the panel imports the shared next-cycle helper');
  assert.ok(panel.includes('chanceryChoiceProtocolId(view.id, nextDocketCycle(campaign.cycle))'));
  assert.ok(panel.includes('const nextProtocolId = chanceryChoiceProtocolId(view.id, nextDocketCycle(campaign.cycle));'));
  assert.ok(panel.includes('const nextProtocolName = view.protocols.find((p) => p.id === nextProtocolId)?.name;'));
  assert.ok(panel.includes('{nextProtocolName ? ('), 'the docket line renders only when the next protocol resolves');
  assert.ok(panel.includes('data-testid={`office-next-docket-${view.id}`}'));
  assert.ok(panel.includes('data-next-protocol={nextProtocolId}'));
  assert.ok(panel.includes('title="Next cycle\'s marked rite (Chancery\'s Purse)."'));
  assert.ok(panel.includes('Next docket · {nextProtocolName}'));
  assert.equal(occurrences(panel, 'office-next-docket-${view.id}'), 1, 'one next-docket line per office card');

  // The docket line sits after the accordion toggle button but before the
  // collapsible body, so it is visible while the card is collapsed.
  const toggleStart = panel.indexOf('data-testid={`office-practice-toggle-${view.id}`}');
  const toggleClose = panel.indexOf('</button>', toggleStart);
  const docketStart = panel.indexOf('data-testid={`office-next-docket-${view.id}`}');
  const bodyStart = panel.indexOf('id={`office-practice-body-${view.id}`}');
  const bodyEnd = panel.indexOf('</article>', bodyStart);
  assert.ok(toggleStart > 0 && toggleClose > toggleStart, 'the accordion toggle button is present');
  assert.ok(docketStart > toggleClose, 'the docket line follows the toggle button, not inside it');
  assert.ok(docketStart < bodyStart, 'the docket line precedes the collapsible body (visible while collapsed)');
  const body = panel.slice(bodyStart, bodyEnd);
  assert.equal(body.includes('office-next-docket-${view.id}'), false, 'the docket line is not hidden by `hidden={!open}`');
  assert.ok(
    panel.slice(toggleClose, bodyStart).includes('office-next-docket-${view.id}'),
    'the next-docket line is outside the body but inside the card header area'
  );
  const docketBlockStart = panel.lastIndexOf('{nextProtocolName ? (', docketStart);
  const docketBlock = panel.slice(docketBlockStart, panel.indexOf('</p>', docketStart) + 4);
  assert.equal(docketBlock.includes('inPower'), false, 'the next docket is deterministic and not gated on Markus');
  assert.equal(docketBlock.includes('endingReached'), false, 'the next docket is not gated on the ending');
  assert.equal(docketBlock.includes('hidden='), false, 'the next docket is never hidden behind the collapse');
}],
  ['Wave 34 — OfficePracticesPanel source pins the Chemist/Eugenicist subject ledger, sanitization and placement', async () => {
  const panel = await read('src/components/OfficePracticesPanel.tsx');

  // Clean optional API consumed by the panel.
  assert.ok(panel.includes('type OfficePracticeSubjectOption,'));
  assert.ok(panel.includes('function hasSubjectLedger(subject: OfficePracticeSubjectOption | undefined): boolean {'));
  assert.ok(panel.includes('function finiteNumber(value: unknown): number | undefined {'));
  assert.ok(panel.includes('typeof value === \'number\' && Number.isFinite(value) ? value : undefined'));
  assert.ok(panel.includes('function ledgerStat(value: unknown): number {'));
  assert.ok(panel.includes('return Math.max(0, Math.min(12, Math.round(finiteNumber(value) ?? 0)));'));
  assert.ok(panel.includes('function ledgerHealth(value: unknown): number | undefined {'));
  assert.ok(panel.includes('return n === undefined ? undefined : Math.max(0, Math.min(100, Math.round(n)));'));
  assert.ok(panel.includes('function ledgerCount(value: unknown, max: number): number | undefined {'));
  assert.ok(panel.includes('return n === undefined ? undefined : Math.max(0, Math.min(max, Math.floor(n)));'));

  // Only Chemist and Eugenicist cards compute a ledger, and only for a
  // selected subject that carries ledger metadata.
  assert.ok(
    panel.includes(
      'const showLedger =\n            (view.id === \'chemist\' || view.id === \'eugenicist\') &&\n            hasSubjectLedger(selectedSubject);'
    ),
    'the ledger is gated to the Chemist and Eugenicist selected subject'
  );
  assert.ok(panel.includes('const ledgerStats = showLedger ? selectedSubject?.stats : undefined;'));
  assert.ok(panel.includes('const ledgerHealthValue = showLedger ? ledgerHealth(selectedSubject?.health) : undefined;'));
  assert.ok(panel.includes('(ledgerCount(selectedSubject?.chemistDoses, 2) ?? 0)'));
  assert.ok(panel.includes('(ledgerCount(selectedSubject?.geneticTier, 3) ?? 0)'));
  assert.ok(panel.includes('{showLedger && ('), 'the ledger renders conditionally');
  assert.ok(panel.includes('data-testid={`office-subject-ledger-${view.id}`}'));
  assert.equal(occurrences(panel, 'office-subject-ledger-${view.id}'), 1, 'only one ledger exists in the shared office card markup');
  assert.ok(panel.includes('{ledgerStats ? ('), 'missing/corrupt stats skip only the stat line and never crash');
  assert.ok(panel.includes('{ledgerHealthValue !== undefined ? ('), 'missing health is shown only when finite');
  assert.ok(panel.includes("view.id === 'chemist' ? ("), 'Chemist-specific dose/state copy is gated');
  assert.ok(panel.includes('<span>Dose {ledgerDoses}/2</span>'));
  assert.ok(panel.includes('<span>{psychStateLabel(selectedSubject?.psychState)}</span>'));
  assert.ok(panel.includes('<span>Splice tier {ledgerTier}/3</span>'));
  assert.ok(panel.includes('<span>health {ledgerHealthValue}</span>'));
  assert.ok(panel.includes('MGT {ledgerStat(ledgerStats.might)} · AGI {ledgerStat(ledgerStats.agility)} · INT{\' \'}'));
  assert.ok(panel.includes('{ledgerStat(ledgerStats.intellect)} · CHA {ledgerStat(ledgerStats.charisma)} · CUN{\' \'}'));
  assert.ok(panel.includes('{ledgerStat(ledgerStats.cunning)} · RES {ledgerStat(ledgerStats.resilience)}'));
  assert.ok(panel.includes('flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded border border-[#2F2822] bg-[#0D0B10] px-2 py-1.5 font-mono-num text-[8px] leading-snug text-[#C6BAA6]'), 'the ledger is compact, wraps, and reuses existing colors');
  assert.ok(panel.includes("psychStateLabel,"), 'the panel reuses the shared psych state label helper');

  // The ledger lives inside the collapsible body, after the subject box and
  // before the previews and the protocol grid.
  const bodyStart = panel.indexOf('id={`office-practice-body-${view.id}`}');
  const bodyEnd = panel.indexOf('</article>', bodyStart);
  const body = panel.slice(bodyStart, bodyEnd);
  const ledgerInBody = body.indexOf('office-subject-ledger-${view.id}');
  assert.ok(ledgerInBody > 0, 'the ledger is inside the collapsible body');
  assert.ok(body.includes('{showLedger && ('));
  const subjectBoxStart = body.indexOf('{view.targetLabel}');
  const psychPreview = body.indexOf('office-psych-arena-preview');
  const prosecutorPreview = body.indexOf('office-executioner-preview');
  const protocolGrid = body.indexOf('office-practice-${view.id}-${protocol.id}');
  assert.ok(subjectBoxStart > 0 && subjectBoxStart < ledgerInBody, 'the ledger follows the subject box');
  assert.ok(ledgerInBody < psychPreview, 'the ledger precedes the Psychiatrist preview');
  assert.ok(ledgerInBody < prosecutorPreview, 'the ledger precedes the Executioner preview');
  assert.ok(ledgerInBody < protocolGrid, 'the ledger precedes the protocol grid');
  assert.ok(
    body.slice(0, 120).includes('hidden={!open}'),
    'the ledger’s body container still carries hidden={!open} so it stays hidden while collapsed'
  );
}],
  ['Wave 34 — existing markedForPurse UI, previews and aether pips are protected', async () => {
  const panel = await read('src/components/OfficePracticesPanel.tsx');

  // Current-cycle purse mark logic and chip are unchanged.
  assert.ok(panel.includes('const isPurseMarked ='));
  assert.ok(panel.includes('protocol.markedForPurse ||'));
  assert.ok(panel.includes('(!inPower && chanceryChoiceProtocolId(view.id, campaign.cycle) === protocol.id)'));
  assert.ok(panel.includes('{isPurseMarked && ('));
  assert.ok(panel.includes('data-testid={`office-practice-purse-${view.id}-${protocol.id}`}'));
  assert.ok(panel.includes('data-testid={`office-practice-audit-${view.id}-${protocol.id}`}'));
  assert.ok(panel.includes('`His purse · +${CHANCERY_PURSE_DA} DA`'));
  assert.ok(panel.includes("'Marked in the margin'"));
  assert.ok(panel.includes('data-testid="office-practice-purse-copy"'));
  assert.ok(panel.includes('The Chancery’s Purse · this cycle he pays ${CHANCERY_PURSE_DA} DA for the marked rite in each office. His audit still takes its due.'));

  // Existing previews and their testids survive.
  assert.ok(panel.includes('previewPsychArenaStats,'));
  assert.ok(panel.includes('function psychArenaPreviewCopy(campaign: CampaignState, subjectId: string): string {'));
  assert.ok(panel.includes('data-testid="office-psych-arena-preview"'));
  assert.ok(panel.includes('{psychArenaPreviewCopy(campaign, selectedSubject.id)}'));
  assert.ok(panel.includes('data-testid="office-executioner-preview"'));
  assert.ok(panel.includes("view.id === 'executioner' && selectedSubject?.intel !== undefined"));
  assert.ok(panel.includes('+{roosterFarcePurse(selectedSubject.intel)} DA'));

  // Libitinarius aether pips are untouched.
  assert.ok(panel.includes('const aetherPips = Math.max(1, Math.ceil(aetherCap / 20));'));
  assert.ok(panel.includes('const filledAetherPips = Math.min(aetherPips, Math.floor(aetherStock / 20));'));
  assert.ok(panel.includes('const aetherHeadroom = Math.max(0, aetherCap - aetherStock);'));
  assert.ok(panel.includes('data-testid="office-aether-pips"'));
  assert.ok(panel.includes('Array.from({ length: aetherPips }, (_, index) => ('));
  assert.ok(panel.includes("data-filled={index < filledAetherPips ? 'true' : 'false'}"));
  assert.ok(panel.includes('{aetherStock}/{aetherCap} aether · {aetherHeadroom} free · Study up to +20'));
}],
];







test('wave34DocketLedger.test.ts — 7 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'wave34DocketLedger.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

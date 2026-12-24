// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { initialSpouseState } from './spouseDynamics';
import {
  arenaFavorPrizeMultiplier,
  listRaceEntrants,
  resolveRace,
  startRace,
} from './raceEngine';
import { officePracticeView, performOfficePractice, roosterFarcePurse } from './officePractices';
import { arenaCallingSpectacleSubjects } from './arenaCallings';
import type {
  AsylumInmate,
  AutonomousAgent,
  CampaignState,
  DynastyHeir,
  Prisoner,
  Slave,
} from './types';

const PROFILE = {
  name: 'Rufus Vex',
  gender: 'male' as const,
  roleId: 'tactician' as const,
  companionId: 'sentinel' as const,
  sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const, 'iron_blooded' as const],
};

function withHousehold(base: CampaignState): CampaignState {
  const spouse: AutonomousAgent = {
    id: 'agent_spouse_race',
    name: 'Livia Vex',
    gender: 'female',
    stats: { might: 5, agility: 7, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
    designation: 'CON-R',
    role: 'consiliarius_ethicorum',
    officeTitle: 'Consort',
    clauseRef: '§4.4',
    status: 'Living Civic Life',
    location: 'Domus',
    energy: 70,
    loyalty: 70,
    dinarii: 50,
    ethicalScore: 10,
    currentActivity: 'Watching the track.',
    activeMission: {
      id: 'am_r',
      title: 'Duty',
      kind: 'audit',
      targetNationId: 'europa',
      progress: 10,
      rewardDinarii: 30,
      summary: 'Audit.',
    },
    completedMissions: 0,
    relationship: { affinity: 50, bondStatus: 'Friend', owedFavors: 0, lastInteraction: 'Dinner.' },
  };
  const heir: DynastyHeir = {
    id: 'heir_race_1',
    name: 'Aulus Vex',
    gender: 'male',
    stats: { might: 5, agility: 7, intellect: 5, charisma: 4, cunning: 5, resilience: 5 },
    generation: 2,
    bornCycle: 1,
    ageCycles: 3,
    parentSpouseName: 'Livia Vex',
    inheritedTraitIds: [],
    potentialStats: {},
    doctrineFocus: 'Martial',
    isDesignatedHeir: true,
    tutoringLevel: 2,
    affinity: 40,
    politicalStance: 'Civic Reform',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
  };
  const mutated = base.pets.find((p) => !p.tamed)!;
  return {
    ...base,
    dinarii: 5000,
    autonomousAgents: [spouse, ...base.autonomousAgents],
    dynasty: { ...base.dynasty, spouseAgentId: spouse.id, spouseName: spouse.name, heirs: [heir] },
    spouseState: { ...initialSpouseState(), grievance: 65 },
    pets: base.pets.map((p) =>
      p.id === mutated.id
        ? { ...p, tamed: true, generation: 3, mutations: ['radioactive', 'genetic', 'cross_species'] }
        : p
    ),
    slaves: [
      {
        id: 'slave_starved',
        name: 'Starved Dren',
        gender: 'male',
        origin: 'Market',
        capturedCycle: 1,
        stats: { might: 5, agility: 6, intellect: 3, charisma: 3, cunning: 4, resilience: 4 },
        working: false,
        health: 35,
        workRate: 20,
        rations: 'reduced',
      },
      {
        id: 'slave_fat',
        name: 'Fed Cassius',
        gender: 'male',
        origin: 'Market',
        capturedCycle: 1,
        stats: { might: 5, agility: 5, intellect: 3, charisma: 3, cunning: 4, resilience: 5 },
        working: false,
        health: 98,
        workRate: 40,
        rations: 'full',
      },
    ],
  };
}

const raceBase = () => withHousehold(createInitialCampaign(PROFILE));
const WINNER = 'slave:slave_starved';
const LOSER = 'beast:beast_molossian_hound';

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

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Wave 26 — arena favour multiplier breaks into 25-point tiers, +5% each, clamped −100..200', () => {
  const cases: Array<[number, number]> = [
    [Number.NaN, 1],
    [Number.POSITIVE_INFINITY, 1],
    [Number.NEGATIVE_INFINITY, 1],
    [-0, 1],
    [0, 1],
    [24, 1],
    [24.999, 1],
    [25, 1.05],
    [49, 1.05],
    [50, 1.1],
    [74, 1.1],
    [75, 1.15],
    [100, 1.2],
    [124, 1.2],
    [125, 1.25],
    [175, 1.35],
    [199, 1.35],
    [200, 1.4],
    [250, 1.4],
    [1_000_000, 1.4],
    [-1, 0.95],
    [-24, 0.95],
    [-25, 0.95],
    [-26, 0.9],
    [-50, 0.9],
    [-51, 0.85],
    [-75, 0.85],
    [-76, 0.8],
    [-99, 0.8],
    [-100, 0.8],
    [-250, 0.8],
  ];
  for (const [favor, expected] of cases) {
    assert.equal(arenaFavorPrizeMultiplier(favor), expected, `favour ${favor}`);
  }
}],
  ['Wave 26 — arena favour scales only a Ludi Cursus win purse, before rounding, and announces the tier', () => {
  const base = raceBase();
  const started = startRace(base, WINNER, 50);
  assert.equal(started.ok, true, started.message);
  const neutral = resolveRace(started.state);
  assert.equal(neutral.ok, true, neutral.message);
  const neutralRace = neutral.state.lastRace!;
  assert.equal(neutralRace.finish[0], WINNER, 'fixture: the starved slave wins the household race');
  const basePrize =
    neutralRace.purse + 250 + Math.round(neutralRace.spectacle * 2) + neutralRace.wager * 2;
  assert.equal(neutralRace.prizePaid, basePrize, 'a fresh race has neutral boredom/streak and no favour tier');
  assert.equal(neutral.message, 'Race won.', 'neutral favour adds no phrase');
  assert.ok(!(neutral.state.markusBriefing ?? '').includes('favour'));

  for (const [favor, multiplier, phrase] of [
    [24, 1, ''],
    [25, 1.05, 'The Imperator’s favour lifts the purse by 5%.'],
    [100, 1.2, 'The Imperator’s favour lifts the purse by 20%.'],
    [200, 1.4, 'The Imperator’s favour lifts the purse by 40%.'],
    [999, 1.4, 'The Imperator’s favour lifts the purse by 40%.'],
    [-1, 0.95, 'The Imperator’s favour dims the purse by 5%.'],
    [-25, 0.95, 'The Imperator’s favour dims the purse by 5%.'],
    [-100, 0.8, 'The Imperator’s favour dims the purse by 20%.'],
    [-999, 0.8, 'The Imperator’s favour dims the purse by 20%.'],
  ] as const) {
    const input: CampaignState = { ...base, imperatorArenaFavor: favor };
    const run = resolveRace(startRace(input, WINNER, 50).state);
    assert.equal(run.ok, true, run.message);
    const race = run.state.lastRace!;
    const expectedPrize = Math.round(basePrize * multiplier);
    assert.equal(race.prizePaid, expectedPrize, `favour ${favor}: win purse uses ×${multiplier}`);
    assert.equal(
      run.state.dinarii,
      input.dinarii - 60 - 50 + expectedPrize,
      `favour ${favor}: treasury receives exactly the scaled win purse`
    );
    assert.equal(
      run.message,
      phrase ? `Race won. ${phrase}` : 'Race won.',
      `favour ${favor}: result message carries the exact favour phrase`
    );
    if (phrase) {
      assert.ok(
        (run.state.markusBriefing ?? '').includes(phrase),
        `favour ${favor}: briefing mirrors the favour phrase`
      );
    } else {
      assert.ok(
        !(run.state.markusBriefing ?? '').includes('favour'),
        `favour ${favor}: neutral briefing carries no favour phrase`
      );
    }
    // Favour gained after the race is unchanged: round(imperatorScore / 10), clamped.
    assert.equal(
      run.state.imperatorArenaFavor,
      Math.max(-100, Math.min(200, favor + Math.round(race.imperatorScore / 10))),
      `favour ${favor}: post-race favour gain and clamp are unchanged`
    );
  }
  // Clamped extremes leave the stored favour at the cap/floor after the gain.
  assert.equal(
    resolveRace(startRace({ ...base, imperatorArenaFavor: 200 }, WINNER, 50).state).state
      .imperatorArenaFavor,
    200
  );
  assert.equal(
    resolveRace(startRace({ ...base, imperatorArenaFavor: -100 }, WINNER, 50).state).state
      .imperatorArenaFavor,
    -85
  );
}],
  ['Wave 26 — arena favour is multiplied in before the single Math.round of the win purse', () => {
  const base: CampaignState = {
    ...raceBase(),
    imperatorArenaFavor: 25,
    raceRecord: {
      racesHeld: 4,
      racesWon: 0,
      spectacleHigh: 50,
      crowdFervor: 0,
      humiliations: 0,
      familicides: 0,
      streak: 3,
      crowdBoredom: 1,
    },
  };
  const run = resolveRace(startRace(base, WINNER, 50).state);
  assert.equal(run.ok, true, run.message);
  const race = run.state.lastRace!;
  assert.equal(race.finish[0], WINNER);
  assert.equal(race.purse, 300, 'no prior wins keeps the 300 DA purse base');
  const basePrize = race.purse + 250 + Math.round(race.spectacle * 2) + race.wager * 2;
  assert.equal(basePrize, 740, 'fixture: base prize before boredom/streak/favour');
  const boredomPenalty = 1 - Math.min(0.3, 1 * 0.05);
  const streakBonus = Math.min(0.25, 3 * 0.05);
  const combined = basePrize * boredomPenalty * (1 + streakBonus);
  const expected = Math.round(combined * 1.05);
  const roundedTooEarly = Math.round(Math.round(combined) * 1.05);
  assert.equal(race.prizePaid, expected);
  assert.notEqual(
    race.prizePaid,
    roundedTooEarly,
    'the favour multiplier is applied before Math.round, not after the pre-favour rounding'
  );
}],
  ['Wave 26 — a losing Ludi Cursus finish is untouched by arena favour and carries no favour phrase', () => {
  const base = raceBase();
  const low = resolveRace(startRace({ ...base, imperatorArenaFavor: -100 }, LOSER, 50).state);
  const high = resolveRace(startRace({ ...base, imperatorArenaFavor: 200 }, LOSER, 50).state);
  assert.equal(low.ok, true, low.message);
  assert.equal(high.ok, true, high.message);
  const lowRace = low.state.lastRace!;
  const highRace = high.state.lastRace!;
  assert.notEqual(lowRace.finish[0], LOSER, 'fixture: the beast loses the household race');
  assert.equal(lowRace.prizePaid, Math.min(Math.round(lowRace.spectacle * 2), 59));
  assert.equal(highRace.prizePaid, lowRace.prizePaid, 'loss payout does not scale with favour');
  assert.equal(low.message, 'Race lost.');
  assert.equal(high.message, 'Race lost.');
  assert.ok(!(high.state.markusBriefing ?? '').includes('favour'));
  assert.ok(!(low.state.markusBriefing ?? '').includes('favour'));
  // Favour still moves after a loss by the unchanged gain rule.
  assert.equal(
    high.state.imperatorArenaFavor,
    Math.min(200, 200 + Math.round(highRace.imperatorScore / 10))
  );
  assert.ok(high.state.imperatorArenaFavor === 200);
}],
  ['Wave 26 — Rooster Farce purse helper clamps and rounds intel exactly once', () => {
  const cases: Array<[number, number]> = [
    [-20, 50],
    [-0.4, 50],
    [0, 50],
    [0.4, 50],
    [10, 61],
    [20, 72],
    [24.4, 76],
    [24.6, 78],
    [50, 105],
    [99, 159],
    [99.4, 159],
    [100, 160],
    [250, 160],
    [Number.NaN, 72],
    [Number.POSITIVE_INFINITY, 72],
    [Number.NEGATIVE_INFINITY, 72],
    [undefined as unknown as number, 72],
  ];
  for (const [intel, expected] of cases) {
    assert.equal(roosterFarcePurse(intel), expected, `intel ${String(intel)}`);
    assert.equal(roosterFarcePurse(intel), 50 + Math.round(Math.max(0, Math.min(100, Math.round(Number.isFinite(intel) ? intel : 20))) * 1.1));
  }
  assert.equal(roosterFarcePurse(20), 72, 'intel 20 pays the canonical 72 DA');
}],
  ['Wave 26 — Executioner subject options expose the same clamped intel as the detail', () => {
  const base = readyCampaign({
    currentOfficeId: 'executioner',
    prisoners: [
      prisoner('i20', { infoValue: 20 }),
      prisoner('i0', { infoValue: -20 }),
      prisoner('i100', { infoValue: 250 }),
      prisoner('i10', { infoValue: 10 }),
      prisoner('i99', { infoValue: 99 }),
      prisoner('i50', { infoValue: 50.4 }),
      prisoner('missing', { infoValue: undefined as unknown as number, broken: true }),
      prisoner('nan', { infoValue: Number.NaN }),
    ],
  });
  const subjects = officePracticeView(base, 'executioner').subjects;
  assert.deepEqual(
    subjects.map((s) => [s.id, s.intel]),
    [
      ['i20', 20],
      ['i0', 0],
      ['i100', 100],
      ['i10', 10],
      ['i99', 99],
      ['i50', 50],
      ['missing', 20],
      ['nan', 20],
    ]
  );
  assert.equal(subjects[0].detail, 'war captive · intel 20');
  assert.equal(subjects[1].detail, 'war captive · intel 0');
  assert.equal(subjects[2].detail, 'war captive · intel 100');
  assert.equal(subjects[6].detail, 'war captive · intel 20 · broken');
  for (const subject of subjects) {
    assert.match(subject.detail, new RegExp(`intel ${subject.intel}(?: ·|$)`));
  }
}],
  ['Wave 26 — performOfficePractice rooster branch uses the shared purse helper for every intel value', () => {
  const base = readyCampaign({ currentOfficeId: 'executioner' });
  for (const infoValue of [-20, 0, 10, 20, 24.6, 50, 99, 100, 250, Number.NaN]) {
    const intel = Math.max(0, Math.min(100, Math.round(Number.isFinite(infoValue) ? infoValue : 20)));
    const expectedPurse = roosterFarcePurse(intel);
    const run = performOfficePractice(
      {
        ...base,
        dinarii: 1000,
        prisoners: [prisoner('farce', { infoValue, broken: true })],
      },
      'executioner',
      'rooster_farce',
      'farce'
    );
    assert.equal(run.ok, true, run.message);
    assert.equal(run.state.dinarii, 1000 + expectedPurse, `intel ${infoValue} pays ${expectedPurse}`);
    assert.equal(
      run.state.dinarii - 1000,
      50 + Math.round(intel * 1.1),
      `intel ${infoValue}: branch payout follows 50 + round(intel × 1.1)`
    );
    assert.match(
      run.message,
      new RegExp(`dinarii \\+${expectedPurse} \\(intel ${intel}\\)`),
      'message quotes the same purse and clamped intel'
    );
    assert.equal(run.state.prisoners?.length, 0, 'the prisoner is consumed');
    assert.equal(run.state.remains?.length, 1, 'the remains are recorded');
  }
}],
  ['Wave 26 — Chemist subject detail appends the clamped current dose for slaves only', () => {
  const base = readyCampaign({
    currentOfficeId: 'chemist',
    slaves: [
      slave('d0', { health: 80, psychState: 'steady' }),
      slave('d1', { health: 61, psychState: 'serene', chemistDoses: 1 }),
      slave('d2', { health: 90, psychState: 'feral', chemistDoses: 2 }),
      slave('over', { health: 70, chemistDoses: 5 }),
      slave('under', { health: 70, chemistDoses: -3 }),
      slave('frac', { health: 70, chemistDoses: 1.9 }),
      slave('nan', { health: 70, chemistDoses: Number.NaN }),
      slave('dead', { health: 0, chemistDoses: 2 }),
    ],
    prisoners: [prisoner('p1', { psychState: 'steady' }), prisoner('p2', { psychState: 'devout' })],
  });
  const view = officePracticeView(base, 'chemist');
  assert.deepEqual(view.subjects.map((s) => s.id), ['d0', 'd1', 'd2', 'over', 'under', 'frac', 'nan', 'p1', 'p2']);
  const detail = (id: string) => view.subjects.find((s) => s.id === id)!.detail;
  assert.equal(detail('d0'), 'Health 80 · Steady — no arena effect · Dose 0/2');
  assert.equal(detail('d1'), 'Health 61 · Serene — +8 shield · Dose 1/2');
  assert.equal(detail('d2'), 'Health 90 · Feral — +15% attack (min +2), −10% max HP · Dose 2/2');
  assert.equal(detail('over'), 'Health 70 · Steady — no arena effect · Dose 2/2');
  assert.equal(detail('under'), 'Health 70 · Steady — no arena effect · Dose 0/2');
  assert.equal(detail('frac'), 'Health 70 · Steady — no arena effect · Dose 1/2');
  assert.equal(detail('nan'), 'Health 70 · Steady — no arena effect · Dose 0/2');
  assert.equal(
    detail('p1'),
    'War captive · Steady — no arena effect',
    'prisoners keep the unchanged war-captive detail with no dose suffix'
  );
  assert.equal(
    detail('p2'),
    'War captive · Devout — +15% max HP (min +2), +4 shield, −5% attack'
  );
  // No other practice subject gains the Chemist dose suffix.
  for (const officeId of ['eugenicist', 'psychiatrist', 'executioner', 'libitinarius'] as const) {
    for (const subject of officePracticeView(base, officeId).subjects) {
      assert.ok(!subject.detail.includes('Dose '), `${officeId} subject ${subject.id} has no dose suffix`);
    }
  }
}],
  ['Wave 26 — Chemist dosing a slave increments the displayed dose after the practice', () => {
  const base = readyCampaign({
    currentOfficeId: 'chemist',
    slaves: [slave('d0', { health: 80, psychState: 'steady' })],
  });
  const before = officePracticeView(base, 'chemist').subjects[0].detail;
  assert.equal(before, 'Health 80 · Steady — no arena effect · Dose 0/2');
  const run = performOfficePractice(base, 'chemist', 'serenity', 'd0');
  assert.equal(run.ok, true, run.message);
  const after = officePracticeView(run.state, 'chemist').subjects[0].detail;
  assert.match(after, / · Dose 1\/2$/);
  assert.match(after, /Serene — \+8 shield/);
}],
  ['Wave 26 — psychiatrist spectacle subjects show psyche and psych state; libitinarius keeps bare psyche', () => {
  const base = readyCampaign({
    asylumInmates: [
      inmate('calm', { psyche: 70 }),
      inmate('serene', { psyche: 42, psychState: 'serene' }),
      inmate('feral', { psyche: 12, psychState: 'feral' }),
      inmate('nan', { psyche: Number.NaN, psychState: 'devout' }),
      inmate('weird', { psyche: -5, psychState: 'not-a-state' as AsylumInmate['psychState'] }),
    ],
  });
  assert.deepEqual(
    arenaCallingSpectacleSubjects(base, 'psychiatrist').map((o) => [o.id, o.detail]),
    [
      ['calm', 'psyche 70 · Steady — no arena effect'],
      ['serene', 'psyche 42 · Serene — +8 shield'],
      ['feral', 'psyche 12 · Feral — +15% attack (min +2), −10% max HP'],
      ['nan', 'psyche 0 · Devout — +15% max HP (min +2), +4 shield, −5% attack'],
      ['weird', 'psyche 0 · Steady — no arena effect'],
    ],
    'psychiatrist lists asylum inmates in roster order with psyche and psych state'
  );
  assert.deepEqual(
    arenaCallingSpectacleSubjects(base, 'libitinarius').map((o) => [o.id, o.detail]),
    [
      ['calm', 'psyche 70'],
      ['serene', 'psyche 42'],
      ['feral', 'psyche 12'],
      ['nan', 'psyche 0'],
      ['weird', 'psyche 0'],
    ],
    'libitinarius keeps the previous bare psyche detail'
  );
}],
  ['Wave 26 — the Psychiatrist selector follows an enslaved inmate’s twin arena condition', () => {
  const base = readyCampaign({
    asylumInmates: [inmate('moved', { psyche: 40, psychState: 'steady', enslaved: true })],
    slaves: [slave('slave_asylum_moved', { health: 80, psychState: 'feral' })],
  });
  assert.equal(
    arenaCallingSpectacleSubjects(base, 'psychiatrist')[0].detail,
    'psyche 40 · Feral — +15% attack (min +2), −10% max HP',
    'the selector labels the condition the arena will actually apply'
  );
}],
];











test('wave26FinePrint.test.ts — 11 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'wave26FinePrint.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

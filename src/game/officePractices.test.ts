import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { arenaCallingOffer, arenaCallingSpectacleSubjects } from './arenaCallings';
import {
  OFFICE_PRACTICE_IDS,
  applySubjectPsychologyToEncounter,
  normalizeOfficePractices,
  officePracticeView,
  performOfficePractice,
  psychStateLabel,
} from './officePractices';
import { normalizeCampaign } from './saveSystem';
import type {
  AsylumInmate,
  CampaignState,
  CombatState,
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

const combatWith = (units: Array<Partial<CombatState['units'][number]> & { id: string }>, spectatorFighterId?: string) =>
  ({
    units,
    spectatorBout: spectatorFighterId ? { fighter: { id: spectatorFighterId } } : undefined,
  }) as unknown as CombatState;

test('five office practica expose their own targets, protocols, costs and office gate', () => {
  assert.deepEqual(OFFICE_PRACTICE_IDS, [
    'eugenicist',
    'chemist',
    'psychiatrist',
    'executioner',
    'libitinarius',
  ]);
  const base = readyCampaign({
    slaves: [
      slave('tier1', { geneticTier: 1 }),
      slave('tier3', { geneticTier: 3 }),
      slave('dead', { health: 0 }),
    ],
    asylumInmates: [inmate('free_inmate'), inmate('enslaved_inmate', { enslaved: true })],
    prisoners: [prisoner('p1'), prisoner('p2')],
    remains: [remains('r1', { name: 'Remains One' })],
  });

  const eugenicist = officePracticeView(base, 'eugenicist');
  assert.equal(eugenicist.name, 'Eugenicist');
  assert.deepEqual(eugenicist.subjects.map((s) => s.id), ['tier1'], 'only living slaves below tier 3 are eligible');
  assert.match(eugenicist.subjects[0].detail, /Splice tier 1 · health 80/);
  assert.deepEqual(eugenicist.protocols.map((p) => p.id), ['legion', 'venator', 'oracle']);
  assert.equal(eugenicist.protocols[0].costDinarii, 40);
  assert.equal(eugenicist.protocols[0].costEnergy, 10);
  assert.equal(eugenicist.protocols[0].available, true);

  const chemist = officePracticeView(base, 'chemist');
  assert.deepEqual(chemist.subjects.map((s) => s.id), ['tier1', 'tier3'], 'living slaves including tier 3');
  assert.equal(chemist.protocols[0].costEnergy, 20);
  assert.equal(chemist.protocols[0].costDinarii, 0);

  const psychiatrist = officePracticeView(base, 'psychiatrist');
  assert.deepEqual(psychiatrist.subjects.map((s) => s.id), ['free_inmate']);
  assert.match(psychiatrist.subjects[0].detail, /Psyche 50 · Steady/);
  assert.equal(psychiatrist.protocols[0].costDinarii, 10);
  assert.equal(psychiatrist.protocols[1].available, true);

  const executioner = officePracticeView(base, 'executioner');
  assert.deepEqual(executioner.subjects.map((s) => s.id), ['p1', 'p2']);
  assert.equal(executioner.protocols[0].costDinarii, 0);
  assert.equal(executioner.protocols[0].available, true);

  const libitinarius = officePracticeView(base, 'libitinarius');
  assert.deepEqual(libitinarius.subjects.map((s) => s.id), ['r1']);
  assert.equal(libitinarius.protocols[0].available, true);
});

test('a practice requires holding its office (or the Imperium), its costs, a subject and a fresh cycle', () => {
  const base = readyCampaign({
    currentOfficeId: 'eugenicist',
    slaves: [slave('s1', { geneticTier: 1 })],
    prisoners: [],
  });
  assert.equal(officePracticeView(base, 'eugenicist').protocols[0].available, true);
  const chemist = officePracticeView(base, 'chemist');
  assert.equal(chemist.protocols[0].available, false);
  assert.equal(chemist.protocols[0].reason, 'Requires the office of Chemist (or the Imperium).');
  assert.equal(chemist.subjects.length, 1, 'subject list is still visible as a preview');

  const imperator = officePracticeView({ ...base, currentOfficeId: 'imperator' }, 'chemist');
  assert.equal(imperator.protocols[0].available, true);
  assert.equal(
    officePracticeView({ ...base, currentOfficeId: 'executioner' }, 'executioner').protocols[0].reason,
    'No prisoner awaits sentence.'
  );

  const noMoney = officePracticeView({ ...base, dinarii: 0, energyStockpile: 0 }, 'eugenicist');
  assert.equal(noMoney.protocols[0].available, false);
  assert.equal(noMoney.protocols[0].reason, 'Requires 40 DA and 10 energy.');
  assert.equal(
    officePracticeView({ ...base, energyStockpile: 9 }, 'eugenicist').protocols[0].reason,
    'Requires 10 energy.'
  );
  assert.equal(
    officePracticeView({ ...base, currentOfficeId: 'chemist', energyStockpile: 19 }, 'chemist').protocols[0].reason,
    'Requires 20 energy.'
  );
  assert.equal(
    officePracticeView({ ...base, currentOfficeId: 'psychiatrist', dinarii: 9, asylumInmates: [inmate('i1')] }, 'psychiatrist').protocols[0].reason,
    'Requires 10 DA.'
  );

  const locked = { ...base, officePractices: { lastCycle: { eugenicist: base.cycle } } };
  const view = officePracticeView(locked, 'eugenicist');
  assert.equal(view.usedThisCycle, true);
  assert.equal(view.protocols[0].available, false);
  assert.equal(view.protocols[0].reason, 'Already practised this cycle.');
  const nextCycle = officePracticeView({ ...locked, cycle: base.cycle + 1 }, 'eugenicist');
  assert.equal(nextCycle.usedThisCycle, false);
  assert.equal(nextCycle.protocols[0].available, true);
});

test('Eugenicist protocols create tiered experimental creatures with protocol stats and a cycle lock', () => {
  const base = readyCampaign({
    currentOfficeId: 'eugenicist',
    slaves: [slave('s1', { geneticTier: 1 }), slave('s2', { geneticTier: 0, name: 'Other Slave' })],
  });
  const legion = performOfficePractice(base, 'eugenicist', 'legion', 's1');
  assert.equal(legion.ok, true, legion.message);
  assert.equal(legion.state.dinarii, 960);
  assert.equal(legion.state.energyStockpile, 90);
  const spliced = legion.state.slaves.find((s) => s.id === 's1')!;
  assert.equal(spliced.geneticTier, 2);
  assert.equal(spliced.stats.might, 8);
  assert.equal(spliced.stats.resilience, 8);
  assert.equal(spliced.stats.agility, 5);
  assert.equal(spliced.health, 70);
  assert.equal(spliced.experimentalStrain, 'Legion Strain');
  assert.equal(legion.state.slaves.find((s) => s.id === 's2')!.experimentalStrain, undefined);
  assert.equal(legion.state.officePractices?.lastCycle?.eugenicist, base.cycle);
  assert.match(legion.state.markusBriefing ?? '', /Legion Strain/);
  // Now tournament-ready: Ludi Monstrorum can pick the new experimental creature.
  assert.deepEqual(
    arenaCallingSpectacleSubjects(legion.state, 'breeder').map((s) => s.id),
    ['s1']
  );
  assert.equal(arenaCallingOffer(legion.state, 'breeder').spectacle.available, true);
  // A second practice in the same cycle is refused with no state change.
  const second = performOfficePractice(legion.state, 'eugenicist', 'venator', 's1');
  assert.equal(second.ok, false);
  assert.equal(second.message, 'Already practised this cycle.');
  assert.equal(second.state, legion.state);

  for (const [protocol, statA, statB, health] of [
    ['venator', 'agility', 'cunning', 72],
    ['oracle', 'intellect', 'charisma', 74],
  ] as const) {
    const fresh = performOfficePractice(base, 'eugenicist', protocol, 's1');
    assert.equal(fresh.ok, true, fresh.message);
    const s = fresh.state.slaves.find((x) => x.id === 's1')!;
    assert.equal(s.geneticTier, 2);
    assert.equal(s.stats[statA], statA === 'agility' || statA === 'intellect' ? 9 : 7, `${protocol} ${statA}`);
    assert.equal(s.stats[statB], statB === 'cunning' || statB === 'charisma' ? 7 : 7, `${protocol} ${statB}`);
    assert.equal(s.health, health);
    assert.equal(s.experimentalStrain, protocol === 'venator' ? 'Venator Strain' : 'Oracle Strain');
  }

  const capped = performOfficePractice(
    readyCampaign({
      currentOfficeId: 'eugenicist',
      slaves: [
        slave('maxed', {
          geneticTier: 2,
          health: 6,
          stats: { might: 12, agility: 12, intellect: 12, charisma: 12, cunning: 12, resilience: 12 },
        }),
      ],
    }),
    'eugenicist',
    'legion',
    'maxed'
  );
  const maxed = capped.state.slaves[0];
  assert.equal(maxed.geneticTier, 3);
  assert.equal(maxed.stats.might, 12);
  assert.equal(maxed.stats.resilience, 12);
  assert.equal(maxed.health, 1, 'health never drops below 1 under the protocol');
  assert.equal(capped.state.officePractices?.lastCycle?.eugenicist, capped.state.cycle);
});

test('Chemist compounds set distinct psych states and lasting experimental strains', () => {
  const base = readyCampaign({
    currentOfficeId: 'chemist',
    slaves: [slave('s1'), slave('s2', { name: 'Other Slave' })],
  });
  for (const [protocol, state, stat, value, health] of [
    ['fury', 'feral', 'might', 7, 74],
    ['serenity', 'serene', 'resilience', 7, 88],
    ['clarity', 'lucid', 'intellect', 7, 80],
  ] as const) {
    const result = performOfficePractice(base, 'chemist', protocol, 's1');
    assert.equal(result.ok, true, result.message);
    assert.equal(result.state.energyStockpile, 80);
    const s = result.state.slaves.find((x) => x.id === 's1')!;
    assert.equal(s.psychState, state);
    assert.equal(s.stats[stat], value);
    assert.equal(s.health, health);
    assert.equal(s.experimentalStrain, protocol === 'fury' ? 'Fury Tincture' : protocol === 'serenity' ? 'Serenity Draught' : 'Clarity Tonic');
    assert.equal(result.state.slaves.find((x) => x.id === 's2')!.psychState, undefined);
    assert.match(result.message, new RegExp(psychStateLabel(s.psychState).split(' —')[0]));
    assert.equal(result.state.officePractices?.lastCycle?.chemist, base.cycle);
    // Higher existing stats improve, health caps at 100 for Serenity.
    const high = performOfficePractice(
      { ...base, slaves: [slave('s1', { health: 98, stats: { might: 12, agility: 12, intellect: 12, charisma: 12, cunning: 12, resilience: 12 } })] },
      'chemist',
      protocol,
      's1'
    );
    assert.equal(high.state.slaves[0].health <= 100, true);
  }
  const refused = performOfficePractice(base, 'chemist', 'fury', 'missing');
  assert.equal(refused.ok, false);
  assert.equal(refused.state, base);
  const unheld = performOfficePractice({ ...base, currentOfficeId: 'eugenicist' }, 'chemist', 'fury', 's1');
  assert.equal(unheld.ok, false);
  assert.match(unheld.message, /Requires the office of Chemist/);
});

test('Psychiatrist protocols reshape psyche, criminal record and psych state', () => {
  const base = readyCampaign({
    currentOfficeId: 'psychiatrist',
    asylumInmates: [inmate('i1'), inmate('i2', { psyche: 33 }), inmate('enslaved', { enslaved: true })],
  });
  const catharsis = performOfficePractice(base, 'psychiatrist', 'catharsis', 'i1');
  assert.equal(catharsis.ok, true, catharsis.message);
  assert.equal(catharsis.state.dinarii, 990);
  const calmed = catharsis.state.asylumInmates.find((i) => i.id === 'i1')!;
  assert.equal(calmed.psyche, 70);
  assert.equal(calmed.criminalRecord, 20);
  assert.equal(calmed.psychState, 'serene');
  assert.equal(catharsis.state.asylumInmates.find((i) => i.id === 'i2')!.psyche, 33);
  assert.equal(catharsis.state.officePractices?.lastCycle?.psychiatrist, base.cycle);
  assert.match(catharsis.message, /Catharsis/);

  const aversion = performOfficePractice(base, 'psychiatrist', 'aversion', 'i1');
  const aversionState = aversion.state.asylumInmates.find((i) => i.id === 'i1')!;
  assert.equal(aversionState.psyche, 35);
  assert.equal(aversionState.criminalRecord, 30);
  assert.equal(aversionState.psychState, 'feral');

  const conditioning = performOfficePractice(base, 'psychiatrist', 'conditioning', 'i2');
  const conditioned = conditioning.state.asylumInmates.find((i) => i.id === 'i2')!;
  assert.equal(conditioned.psyche, 28);
  assert.equal(conditioned.psychState, 'devout');

  const clamped = performOfficePractice(
    { ...base, asylumInmates: [inmate('low', { psyche: 5, criminalRecord: 3 }), inmate('high', { psyche: 95 })] },
    'psychiatrist',
    'catharsis',
    'low'
  );
  assert.equal(clamped.state.asylumInmates.find((i) => i.id === 'low')!.criminalRecord, 0);
  const down = performOfficePractice(
    { ...base, asylumInmates: [inmate('low', { psyche: 5, criminalRecord: 3 }), inmate('high', { psyche: 95 })] },
    'psychiatrist',
    'aversion',
    'low'
  );
  assert.equal(down.state.asylumInmates.find((i) => i.id === 'low')!.psyche, 0);

  const enslaved = performOfficePractice(base, 'psychiatrist', 'catharsis', 'enslaved');
  assert.equal(enslaved.ok, false, 'enslaved inmates are not eligible patients for the practice');
});

test('Executioner sentences execute the chosen prisoner and apply their distinct civic outcomes', () => {
  const base = readyCampaign({
    currentOfficeId: 'executioner',
    prisoners: [prisoner('p1'), prisoner('p2')],
    dominance: 50,
    imperialSuspicion: 50,
    ethicalScore: 0,
    alignment: { ...readyCampaign().alignment, tyranny: 0, shadow: 0 },
  });
  const example = performOfficePractice(base, 'executioner', 'public_example', 'p2');
  assert.equal(example.ok, true, example.message);
  assert.deepEqual(example.state.prisoners.map((p) => p.id), ['p1']);
  assert.equal(example.state.dominance, 54);
  assert.equal(example.state.imperialSuspicion, 47);
  assert.equal(example.state.alignment.tyranny, 1);
  assert.equal(example.state.dinarii, 1000);
  assert.match(example.message, /Prisoner p2/);

  const farce = performOfficePractice(base, 'executioner', 'rooster_farce', 'p1');
  assert.equal(farce.state.dinarii, 1025);
  assert.equal(farce.state.dominance, 51);
  assert.equal(farce.state.ethicalScore, -2);
  assert.equal(farce.state.alignment.tyranny, 1);
  assert.deepEqual(farce.state.prisoners.map((p) => p.id), ['p2']);

  const mercy = performOfficePractice(base, 'executioner', 'quiet_mercy', 'p1');
  assert.equal(mercy.state.ethicalScore, 4);
  assert.equal(mercy.state.imperialSuspicion, 51);
  assert.equal(mercy.state.dominance, 50);
  assert.deepEqual(mercy.state.prisoners.map((p) => p.id), ['p2']);

  const clamped = performOfficePractice(
    { ...base, prisoners: [prisoner('last')], dominance: 100, imperialSuspicion: 2 },
    'executioner',
    'public_example',
    'last'
  );
  assert.equal(clamped.state.dominance, 100);
  assert.equal(clamped.state.imperialSuspicion, 0);
  assert.equal(clamped.state.prisoners.length, 0);
  assert.equal(clamped.state.officePractices?.lastCycle?.executioner, base.cycle);

  const missing = performOfficePractice(base, 'executioner', 'quiet_mercy', 'not_a_prisoner');
  assert.equal(missing.ok, false);
  assert.equal(missing.state, base);
});

test('Libitinarius rites consume the chosen remains with distinct rewards', () => {
  const base = readyCampaign({
    currentOfficeId: 'libitinarius',
    remains: [remains('r1'), remains('r2', { name: 'Remains Two' })],
    ethicalScore: 0,
    dominance: 50,
    imperatorArenaFavor: 5,
    alignment: { ...readyCampaign().alignment, shadow: 0 },
  });
  const pyre = performOfficePractice(base, 'libitinarius', 'pyre', 'r2');
  assert.equal(pyre.ok, true, pyre.message);
  assert.deepEqual(pyre.state.remains?.map((r) => r.id), ['r1']);
  assert.equal(pyre.state.ethicalScore, 3);
  assert.equal(pyre.state.dominance, 51);
  assert.equal(pyre.state.energyStockpile, 100);
  assert.match(pyre.message, /Remains Two/);

  const grave = performOfficePractice(base, 'libitinarius', 'grave', 'r1');
  assert.equal(grave.state.ethicalScore, 2);
  assert.equal(grave.state.imperatorArenaFavor, 7);
  assert.deepEqual(grave.state.remains?.map((r) => r.id), ['r2']);

  const study = performOfficePractice(base, 'libitinarius', 'study', 'r1');
  assert.equal(study.state.energyStockpile, 120);
  assert.equal(study.state.ethicalScore, -2);
  assert.equal(study.state.alignment.shadow, 1);
  assert.equal(study.state.officePractices?.lastCycle?.libitinarius, base.cycle);

  const missing = performOfficePractice(base, 'libitinarius', 'pyre', 'not_remains');
  assert.equal(missing.ok, false);
  const noRemains = performOfficePractice({ ...base, remains: [] }, 'libitinarius', 'pyre', 'r1');
  assert.equal(noRemains.ok, false);
  assert.equal(noRemains.message, 'No remains await the rites.');
});

test('a finished office practice returns an unchanged state and cannot be repeated in the cycle', () => {
  const base = readyCampaign({
    currentOfficeId: 'eugenicist',
    slaves: [slave('s1', { geneticTier: 1 })],
  });
  const once = performOfficePractice(base, 'eugenicist', 'legion', 's1');
  assert.equal(once.ok, true);
  const twice = performOfficePractice(once.state, 'eugenicist', 'oracle', 's1');
  assert.equal(twice.ok, false);
  assert.equal(twice.state, once.state);
  const nextCycle = performOfficePractice({ ...once.state, cycle: base.cycle + 1 }, 'eugenicist', 'oracle', 's1');
  assert.equal(nextCycle.ok, true, nextCycle.message);
  assert.equal(nextCycle.state.officePractices?.lastCycle?.eugenicist, base.cycle + 1);
  const invalid = performOfficePractice(base, 'eugenicist', 'no_such_protocol', 's1');
  assert.equal(invalid.ok, false);
  assert.equal(invalid.state, base);
  // The input campaign is never mutated.
  assert.equal(base.slaves[0].geneticTier, 1);
  assert.equal(base.dinarii, 1000);
  assert.equal(base.officePractices?.lastCycle, undefined);
});

test('office practice state and subject fields survive save normalization; corrupt office locks are dropped', () => {
  assert.deepEqual(normalizeOfficePractices(undefined), {});
  assert.deepEqual(normalizeOfficePractices({ lastCycle: { bogus: 4, chemist: Number.NaN, psychiatrist: '5', executioner: -3, libitinarius: 2.9 } }), {
    lastCycle: { executioner: 0, libitinarius: 2 },
  });
  const base = readyCampaign({
    currentOfficeId: 'eugenicist',
    slaves: [slave('s1', { geneticTier: 1 })],
  });
  const after = performOfficePractice(base, 'eugenicist', 'legion', 's1').state;
  const loaded = normalizeCampaign(after);
  assert.equal(loaded.officePractices?.lastCycle?.eugenicist, after.cycle);
  const loadedSlave = loaded.slaves.find((s) => s.id === 's1')!;
  assert.equal(loadedSlave.geneticTier, 2);
  assert.equal(loadedSlave.experimentalStrain, 'Legion Strain');
  assert.equal(loadedSlave.psychState, undefined);
  const psych = performOfficePractice(
    readyCampaign({ currentOfficeId: 'psychiatrist', asylumInmates: [inmate('i1')] }),
    'psychiatrist',
    'aversion',
    'i1'
  ).state;
  const loadedPsych = normalizeCampaign(psych);
  assert.equal(loadedPsych.asylumInmates.find((i) => i.id === 'i1')!.psychState, 'feral');
  const legacy = normalizeCampaign({ ...base, officePractices: { lastCycle: { bogus: 9 } } } as unknown as CampaignState);
  assert.deepEqual(legacy.officePractices, {});
});

test('psych states alter only the matching living player unit and never mutate the encounter', () => {
  const unit = (
    id: string,
    overrides: Partial<CombatState['units'][number]> = {}
  ): Partial<CombatState['units'][number]> & { id: string } => ({
    id,
    faction: 'player' as const,
    attack: 20,
    maxHp: 100,
    hp: 80,
    shield: 0,
    ...overrides,
  });
  const base = combatWith(
    [unit('ally_bout_s1'), unit('slave_other'), unit('enemy', { faction: 'enemy' })],
    's1'
  );
  const feral = applySubjectPsychologyToEncounter(base, readyCampaign({ slaves: [slave('s1', { psychState: 'feral' })] }));
  assert.equal(feral.units[0].attack, 23);
  assert.equal(feral.units[1].attack, 20);
  assert.equal(feral.units[2].attack, 20);
  assert.equal((base.units[0] as { attack: number }).attack, 20, 'input unchanged');
  assert.equal(feral.units[0].maxHp, 100);
  assert.equal(feral.units[0].shield, 0);

  const serene = applySubjectPsychologyToEncounter(base, readyCampaign({ slaves: [slave('s1', { psychState: 'serene' })] }));
  assert.equal(serene.units[0].shield, 8);
  assert.equal(serene.units[0].attack, 20);

  const devout = applySubjectPsychologyToEncounter(base, readyCampaign({ slaves: [slave('s1', { psychState: 'devout' })] }));
  assert.equal(devout.units[0].maxHp, 110);
  assert.equal(devout.units[0].hp, 90);
  const devoutMissingMax = applySubjectPsychologyToEncounter(
    combatWith([{ id: 'ally_bout_s1', faction: 'player', hp: 10, attack: 20, shield: 0 }], 's1'),
    readyCampaign({ slaves: [slave('s1', { psychState: 'devout' })] })
  );
  assert.equal(devoutMissingMax.units[0].hp > 0, true, 'missing maxHp cannot turn the devout bonus lethal');
  assert.equal(devoutMissingMax.units[0].maxHp, 11);

  const lucid = applySubjectPsychologyToEncounter(base, readyCampaign({ slaves: [slave('s1', { psychState: 'lucid' })] }));
  assert.equal(lucid.units[0].attack, 21);
  assert.equal(lucid.units[0].shield, 3);

  const steady = applySubjectPsychologyToEncounter(base, readyCampaign({ slaves: [slave('s1', { psychState: 'steady' })] }));
  assert.equal(steady, base, 'steady/absent state returns the same combat object');
  const invalid = applySubjectPsychologyToEncounter(base, readyCampaign({ slaves: [slave('s1', { psychState: 'bogus' as never })] }));
  assert.equal(invalid, base);
  const dead = applySubjectPsychologyToEncounter(
    combatWith([unit('ally_bout_s1', { hp: 0 })], 's1'),
    readyCampaign({ slaves: [slave('s1', { psychState: 'feral' })] })
  );
  assert.equal(dead.units[0].hp, 0);
  assert.equal(dead.units[0].attack, 20);

  const inmateCombat = combatWith([unit('ally_bout_i1')], 'i1');
  const inmateEffect = applySubjectPsychologyToEncounter(
    inmateCombat,
    readyCampaign({ asylumInmates: [inmate('i1', { psychState: 'devout' })] })
  );
  assert.equal(inmateEffect.units[0].maxHp, 110);
  assert.equal(psychStateLabel('feral'), 'Feral — +15% attack');
  assert.equal(psychStateLabel('bogus'), 'Steady — no arena effect');
});

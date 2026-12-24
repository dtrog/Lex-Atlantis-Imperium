// @consolidated-by scripts/consolidate-tests.mjs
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
  previewChemistOutcome,
  psychStateLabel,
} from './officePractices';
import { normalizeCampaign } from './saveSystem';
import { CHEMIST_DOSE_DEPENDENCE } from './viceEngine';
import { chemistOutcomeCopy } from '../components/OfficePracticesPanel';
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

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['five office practica expose their own targets, protocols, costs and office gate', () => {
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
  assert.equal(eugenicist.protocols[0].costDinarii, 60);
  assert.equal(eugenicist.protocols[0].costEnergy, 15);
  assert.equal(eugenicist.protocols[0].available, true);

  const chemist = officePracticeView(base, 'chemist');
  assert.deepEqual(
    chemist.subjects.map((s) => s.id),
    ['tier1', 'tier3', 'p1', 'p2'],
    'living slaves (including tier 3) and every prisoner'
  );
  assert.equal(chemist.protocols[0].costEnergy, 15);
  assert.equal(chemist.protocols[0].costDinarii, 0);
  assert.match(chemist.subjects.find((s) => s.id === 'tier1')!.detail, /^Health 80 · Steady/);
  assert.equal(
    chemist.subjects.find((s) => s.id === 'p1')!.detail,
    'War captive · Steady — no arena effect',
    'prisoner subjects use the war-captive detail prefix'
  );

  const psychiatrist = officePracticeView(base, 'psychiatrist');
  assert.deepEqual(psychiatrist.subjects.map((s) => s.id), ['free_inmate']);
  assert.match(psychiatrist.subjects[0].detail, /Psyche 50 · Steady/);
  assert.deepEqual(
    psychiatrist.protocols.map((p) => [p.id, p.costDinarii]),
    [
      ['catharsis', 15],
      ['aversion', 5],
      ['conditioning', 10],
    ],
    'psychiatrist protocols are priced individually'
  );
  assert.equal(psychiatrist.protocols[1].available, true);

  const executioner = officePracticeView(base, 'executioner');
  assert.deepEqual(executioner.subjects.map((s) => s.id), ['p1', 'p2']);
  assert.equal(executioner.subjects[0].detail, 'war captive · intel 20');
  assert.equal(executioner.protocols[0].costDinarii, 0);
  assert.equal(executioner.protocols[0].available, true);

  const libitinarius = officePracticeView(base, 'libitinarius');
  assert.deepEqual(libitinarius.subjects.map((s) => s.id), ['r1']);
  assert.equal(libitinarius.protocols[0].available, true);
}],
  ['a practice requires holding its office (or the Imperium), its costs, a subject and a fresh cycle', () => {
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
  assert.equal(noMoney.protocols[0].reason, 'Requires 60 DA and 15 energy.');
  assert.equal(
    officePracticeView({ ...base, energyStockpile: 9 }, 'eugenicist').protocols[0].reason,
    'Requires 15 energy.'
  );
  assert.equal(
    officePracticeView({ ...base, currentOfficeId: 'chemist', energyStockpile: 14 }, 'chemist').protocols[0].reason,
    'Requires 15 energy.'
  );
  assert.equal(
    officePracticeView({ ...base, currentOfficeId: 'psychiatrist', dinarii: 9, asylumInmates: [inmate('i1')] }, 'psychiatrist').protocols[0].reason,
    'Requires 15 DA.'
  );
  const cheapTherapy = officePracticeView(
    { ...base, currentOfficeId: 'psychiatrist', dinarii: 5, asylumInmates: [inmate('i1')] },
    'psychiatrist'
  );
  assert.equal(cheapTherapy.protocols[0].available, false, 'catharsis costs 15 DA');
  assert.equal(cheapTherapy.protocols[1].available, true, 'aversion costs only 5 DA');
  assert.equal(cheapTherapy.protocols[2].available, false, 'conditioning costs 10 DA');
  assert.equal(
    officePracticeView(
      { ...base, currentOfficeId: 'psychiatrist', dinarii: 4, asylumInmates: [inmate('i1')] },
      'psychiatrist'
    ).protocols[1].reason,
    'Requires 5 DA.'
  );

  const locked = { ...base, officePractices: { lastCycle: { eugenicist: base.cycle } } };
  const view = officePracticeView(locked, 'eugenicist');
  assert.equal(view.usedThisCycle, true);
  assert.equal(view.protocols[0].available, false);
  assert.equal(view.protocols[0].reason, 'Already practised this cycle.');
  const nextCycle = officePracticeView({ ...locked, cycle: base.cycle + 1 }, 'eugenicist');
  assert.equal(nextCycle.usedThisCycle, false);
  assert.equal(nextCycle.protocols[0].available, true);
}],
  ['Eugenicist protocols create tiered experimental creatures with protocol stats and a cycle lock', () => {
  const base = readyCampaign({
    currentOfficeId: 'eugenicist',
    slaves: [slave('s1', { geneticTier: 1 }), slave('s2', { geneticTier: 0, name: 'Other Slave' })],
  });
  const legion = performOfficePractice(base, 'eugenicist', 'legion', 's1');
  assert.equal(legion.ok, true, legion.message);
  assert.equal(legion.state.dinarii, 940);
  assert.equal(legion.state.energyStockpile, 85);
  const spliced = legion.state.slaves.find((s) => s.id === 's1')!;
  assert.equal(spliced.geneticTier, 2);
  assert.equal(spliced.stats.might, 8);
  assert.equal(spliced.stats.resilience, 8);
  assert.equal(spliced.stats.agility, 5);
  assert.equal(spliced.health, 70);
  assert.equal(spliced.experimentalStrain, 'Legion Strain');
  assert.equal(spliced.lastDraught, undefined, 'Eugenicist keeps the strain marker, not the Chemist draught');
  assert.equal(spliced.chemistDoses, undefined);
  assert.equal(spliced.psychState, 'steady', 'Legion strain steadies the creature');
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

  for (const [protocol, stats, health] of [
    ['venator', { agility: 9, might: 7, cunning: 5 }, 72],
    ['oracle', { intellect: 9, resilience: 8, charisma: 5 }, 74],
  ] as const) {
    const fresh = performOfficePractice(base, 'eugenicist', protocol, 's1');
    assert.equal(fresh.ok, true, fresh.message);
    const s = fresh.state.slaves.find((x) => x.id === 's1')!;
    assert.equal(s.geneticTier, 2);
    for (const [stat, value] of Object.entries(stats)) {
      assert.equal(s.stats[stat as keyof typeof s.stats], value, `${protocol} ${stat}`);
    }
    assert.equal(s.health, health);
    assert.equal(s.experimentalStrain, protocol === 'venator' ? 'Venator Strain' : 'Oracle Strain');
    assert.equal(s.lastDraught, undefined);
    assert.equal(s.chemistDoses, undefined);
    assert.equal(s.psychState, protocol === 'oracle' ? 'lucid' : 'steady', `${protocol} psychState`);
    if (protocol === 'oracle') assert.match(fresh.message, /Lucid arena condition/);
    else assert.match(fresh.message, /steadies the creature/);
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
}],
  ['Eugenicist strains own their arena condition: Lucid never carries into Legion or Venator', () => {
  const base = readyCampaign({
    currentOfficeId: 'eugenicist',
    slaves: [slave('s1', { geneticTier: 0 })],
  });
  const oracle = performOfficePractice(base, 'eugenicist', 'oracle', 's1');
  assert.equal(oracle.ok, true, oracle.message);
  assert.equal(oracle.state.slaves[0].psychState, 'lucid');
  assert.equal(oracle.state.slaves[0].geneticTier, 1);
  for (const protocol of ['legion', 'venator', 'oracle'] as const) {
    const nextCycle = { ...oracle.state, cycle: base.cycle + 1, officePractices: {} };
    const res = performOfficePractice(nextCycle, 'eugenicist', protocol, 's1');
    assert.equal(res.ok, true, res.message);
    const s = res.state.slaves[0];
    assert.equal(s.geneticTier, 2);
    assert.equal(s.psychState, protocol === 'oracle' ? 'lucid' : 'steady', `${protocol} overwrites the prior Lucid`);
    if (protocol === 'oracle') assert.match(res.message, /Lucid arena condition/);
    else assert.match(res.message, /clears any prior arena condition/);
  }
  // A legacy record with no psychState splices to the same deterministic state.
  const legacy = performOfficePractice(
    readyCampaign({
      currentOfficeId: 'eugenicist',
      slaves: [slave('legacy', { geneticTier: 1, health: 80 })],
    }),
    'eugenicist',
    'venator',
    'legacy'
  );
  assert.equal(legacy.state.slaves[0].psychState, 'steady');
}],
  ['Chemist compounds set psych states, use lastDraught and bump stats for the first two doses only', () => {
  const base = readyCampaign({
    currentOfficeId: 'chemist',
    slaves: [slave('s1'), slave('s2', { name: 'Other Slave' })],
  });
  for (const [protocol, state, stats, health] of [
    ['fury', 'feral', { might: 7 }, 74],
    ['serenity', 'serene', { resilience: 7 }, 88],
    ['clarity', 'lucid', { intellect: 7, agility: 7 }, 80],
  ] as const) {
    const result = performOfficePractice(base, 'chemist', protocol, 's1');
    assert.equal(result.ok, true, result.message);
    assert.equal(result.state.energyStockpile, 85);
    const s = result.state.slaves.find((x) => x.id === 's1')!;
    assert.equal(s.psychState, state);
    for (const [stat, value] of Object.entries(stats)) {
      assert.equal(s.stats[stat as keyof typeof s.stats], value, `${protocol} ${stat}`);
    }
    assert.equal(s.health, health);
    assert.equal(s.chemistDoses, 1);
    assert.equal(s.lastDraught, protocol === 'fury' ? 'Fury Tincture' : protocol === 'serenity' ? 'Serenity Draught' : 'Clarity Tonic');
    assert.equal(s.experimentalStrain, undefined, 'Chemist writes lastDraught, never the Eugenicist strain');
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

  // A Chemist never overwrites a splice strain left by the Eugenicist.
  const crossed = performOfficePractice(
    readyCampaign({
      currentOfficeId: 'chemist',
      slaves: [slave('s1', { geneticTier: 2, experimentalStrain: 'Legion Strain' })],
    }),
    'chemist',
    'fury',
    's1'
  );
  assert.equal(crossed.ok, true, crossed.message);
  const crossedSlave = crossed.state.slaves[0];
  assert.equal(crossedSlave.experimentalStrain, 'Legion Strain');
  assert.equal(crossedSlave.lastDraught, 'Fury Tincture');

  // Doses one and two quicken the attributes; the third only shifts the condition.
  const first = performOfficePractice(base, 'chemist', 'fury', 's1');
  assert.equal(first.ok, true, first.message);
  assert.ok(
    first.message.includes(`Addiction +${CHEMIST_DOSE_DEPENDENCE} (0→${CHEMIST_DOSE_DEPENDENCE})`),
    first.message
  );
  assert.equal(first.state.slaves[0].stats.might, 7);
  assert.equal(first.state.slaves[0].health, 74);
  assert.equal(first.state.slaves[0].chemistDoses, 1);
  assert.match(first.message, /Dose 1 of 2/);

  const second = performOfficePractice({ ...first.state, cycle: base.cycle + 1 }, 'chemist', 'fury', 's1');
  assert.equal(second.ok, true, second.message);
  assert.equal(second.state.slaves[0].stats.might, 9);
  assert.equal(second.state.slaves[0].health, 68);
  assert.equal(second.state.slaves[0].chemistDoses, 2);
  assert.equal(second.state.slaves[0].psychState, 'feral');
  assert.equal(second.state.slaves[0].lastDraught, 'Fury Tincture');
  assert.match(second.message, /Dose 2 of 2/);

  const third = performOfficePractice({ ...second.state, cycle: base.cycle + 2 }, 'chemist', 'fury', 's1');
  assert.equal(third.ok, true, third.message);
  assert.equal(third.state.slaves[0].stats.might, 9, 'third dose does not increase stats');
  assert.equal(third.state.slaves[0].health, 68, 'third dose leaves health unchanged');
  assert.equal(third.state.slaves[0].chemistDoses, 2, 'doses stay capped at two');
  assert.equal(third.state.slaves[0].psychState, 'feral');
  assert.equal(third.state.slaves[0].lastDraught, 'Fury Tincture');
  assert.match(third.message, /attributes are set/);
  assert.match(third.message, /the draught only shifts the arena condition now/);
}],
  ['Chemist can dose any prisoner for 15 energy, setting only their psych state', () => {
  const base = readyCampaign({
    currentOfficeId: 'chemist',
    slaves: [slave('s1')],
    prisoners: [prisoner('p1', { name: 'Captive One' }), prisoner('p2')],
  });
  for (const [protocol, state] of [
    ['fury', 'feral'],
    ['serenity', 'serene'],
    ['clarity', 'lucid'],
  ] as const) {
    const result = performOfficePractice(base, 'chemist', protocol, 'p1');
    assert.equal(result.ok, true, result.message);
    assert.equal(result.state.energyStockpile, 85, 'prisoner dosing costs 15 energy');
    assert.equal(result.state.dinarii, 1000);
    const dosed = result.state.prisoners.find((p) => p.id === 'p1')!;
    assert.equal(dosed.psychState, state);
    assert.equal((dosed as unknown as { stats?: unknown }).stats, undefined, 'prisoner dosing adds no stats');
    assert.equal((dosed as unknown as { experimentalStrain?: unknown }).experimentalStrain, undefined);
    assert.equal((dosed as unknown as { lastDraught?: unknown }).lastDraught, undefined);
    assert.equal(result.state.prisoners.find((p) => p.id === 'p2')!.psychState, undefined);
    assert.equal(result.state.slaves[0].psychState, undefined);
    assert.equal(result.state.slaves[0].chemistDoses, undefined);
    assert.match(result.message, /Captive One/);
    assert.match(result.message, new RegExp(psychStateLabel(state).split(' —')[0]));
    assert.match(
      officePracticeView(result.state, 'chemist').subjects.find((s) => s.id === 'p1')!.detail,
      new RegExp(`^War captive · ${psychStateLabel(state).split(' —')[0]}`)
    );
  }

  // stateOf searches prisoners too: their draught reaches the arena unit.
  const combat = combatWith(
    [{ id: 'ally_bout_p1', faction: 'player', attack: 20, maxHp: 100, hp: 80, shield: 0 }],
    'p1'
  );
  const affected = applySubjectPsychologyToEncounter(
    combat,
    readyCampaign({ prisoners: [prisoner('p1', { psychState: 'feral' })] })
  );
  assert.equal(affected.units[0].attack, 23);
  assert.equal(affected.units[0].maxHp, 90);
  assert.equal(affected.units[0].hp, 80);
}],
  ['Psychiatrist protocols reshape psyche, criminal record and psych state', () => {
  const base = readyCampaign({
    currentOfficeId: 'psychiatrist',
    asylumInmates: [inmate('i1'), inmate('i2', { psyche: 33 }), inmate('enslaved', { enslaved: true })],
    ethicalScore: 0,
  });
  const catharsis = performOfficePractice(base, 'psychiatrist', 'catharsis', 'i1');
  assert.equal(catharsis.ok, true, catharsis.message);
  assert.equal(catharsis.state.dinarii, 985, 'catharsis costs 15 DA');
  assert.equal(catharsis.state.ethicalScore, 2, 'catharsis is worth +2 ethics');
  const calmed = catharsis.state.asylumInmates.find((i) => i.id === 'i1')!;
  assert.equal(calmed.psyche, 70);
  assert.equal(calmed.criminalRecord, 20);
  assert.equal(calmed.psychState, 'serene');
  assert.equal(catharsis.state.asylumInmates.find((i) => i.id === 'i2')!.psyche, 33);
  assert.equal(catharsis.state.officePractices?.lastCycle?.psychiatrist, base.cycle);
  assert.match(catharsis.message, /Catharsis/);

  const aversion = performOfficePractice(base, 'psychiatrist', 'aversion', 'i1');
  const aversionState = aversion.state.asylumInmates.find((i) => i.id === 'i1')!;
  assert.equal(aversion.state.dinarii, 995, 'aversion costs 5 DA');
  assert.equal(aversion.state.ethicalScore, -3, 'aversion is worth -3 ethics');
  assert.equal(aversionState.psyche, 35);
  assert.equal(aversionState.criminalRecord, 30);
  assert.equal(aversionState.psychState, 'devout');
  assert.match(aversion.message, /Devout/);

  const conditioning = performOfficePractice(base, 'psychiatrist', 'conditioning', 'i2');
  const conditioned = conditioning.state.asylumInmates.find((i) => i.id === 'i2')!;
  assert.equal(conditioning.state.dinarii, 990, 'conditioning costs 10 DA');
  assert.equal(conditioning.state.ethicalScore, -2, 'conditioning is worth -2 ethics');
  assert.equal(conditioned.psyche, 28);
  assert.equal(conditioned.psychState, 'feral');
  assert.match(conditioning.message, /Feral/);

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
  const highCatharsis = performOfficePractice(
    { ...base, asylumInmates: [inmate('high', { psyche: 95 })] },
    'psychiatrist',
    'catharsis',
    'high'
  );
  assert.equal(highCatharsis.state.asylumInmates[0].psyche, 100, 'psyche is clamped at 100');
  const ethicsCeiling = performOfficePractice(
    { ...base, ethicalScore: 100, asylumInmates: [inmate('i1')] },
    'psychiatrist',
    'catharsis',
    'i1'
  );
  assert.equal(ethicsCeiling.state.ethicalScore, 100, 'ethical score is clamped at 100');
  const ethicsFloor = performOfficePractice(
    { ...base, ethicalScore: -100, asylumInmates: [inmate('i1')] },
    'psychiatrist',
    'aversion',
    'i1'
  );
  assert.equal(ethicsFloor.state.ethicalScore, -100, 'ethical score is clamped at -100');

  const enslaved = performOfficePractice(base, 'psychiatrist', 'catharsis', 'enslaved');
  assert.equal(enslaved.ok, false, 'enslaved inmates are not eligible patients for the practice');
  assert.ok(!officePracticeView(base, 'psychiatrist').subjects.some((s) => s.id === 'enslaved'));
}],
  ['Executioner sentences execute the chosen prisoner and apply their distinct civic outcomes', () => {
  const seed = readyCampaign();
  const nation = seed.nations[0];
  const doomed = (id: string, overrides: Partial<Prisoner> = {}): Prisoner =>
    prisoner(id, { originNationId: nation.id, originNationName: nation.name, ...overrides });
  const base = readyCampaign({
    currentOfficeId: 'executioner',
    prisoners: [doomed('p1'), doomed('p2')],
    dominance: 50,
    imperialSuspicion: 50,
    ethicalScore: 0,
    alignment: { ...seed.alignment, tyranny: 0, shadow: 0 },
  });
  const example = performOfficePractice(base, 'executioner', 'public_example', 'p2');
  assert.equal(example.ok, true, example.message);
  assert.deepEqual(example.state.prisoners.map((p) => p.id), ['p1']);
  assert.equal(example.state.dominance, 54);
  assert.equal(example.state.imperialSuspicion, 47);
  assert.equal(example.state.alignment.tyranny, 2);
  assert.equal(example.state.ethicalScore, -4);
  assert.equal(
    example.state.nations.find((n) => n.id === nation.id)!.stability,
    nation.stability - 2,
    'the origin nation loses 2 stability'
  );
  assert.equal(example.state.dinarii, 1000);
  assert.match(example.message, /Prisoner p2/);
  const exampleDeeds = example.state.deeds ?? [];
  assert.equal(exampleDeeds.filter((d) => d.kind === 'execution').length, 1);
  assert.match(exampleDeeds.find((d) => d.kind === 'execution')!.note, /Prisoner p2/);
  assert.equal(exampleDeeds.filter((d) => d.kind === 'mercy').length, 0);
  assert.equal((example.state.remains ?? []).length, 1);
  const exampleRemains = example.state.remains![0];
  assert.equal(exampleRemains.name, 'Prisoner p2');
  assert.equal(exampleRemains.kind, 'prisoner');
  assert.match(exampleRemains.cause, /Public Example/);

  const farce = performOfficePractice(base, 'executioner', 'rooster_farce', 'p1');
  assert.equal(farce.ok, true, farce.message);
  assert.equal(farce.state.dinarii, 1072, '50 + round(20 intel * 1.1)');
  assert.equal(farce.state.dominance, 51);
  assert.equal(farce.state.ethicalScore, -4);
  assert.equal(farce.state.imperialSuspicion, 50);
  assert.equal(farce.state.alignment.tyranny, 1);
  assert.deepEqual(farce.state.prisoners.map((p) => p.id), ['p2']);
  assert.equal((farce.state.deeds ?? []).filter((d) => d.kind === 'execution').length, 1);
  assert.equal((farce.state.deeds ?? []).filter((d) => d.kind === 'mercy').length, 0);
  assert.equal((farce.state.remains ?? []).length, 1);
  assert.equal(farce.state.remains![0].name, 'Prisoner p1');
  assert.equal(farce.state.remains![0].kind, 'prisoner');
  assert.match(farce.state.remains![0].cause, /Rooster Farce/);

  // The rooster purse scales with clamped intel: 50 + round(intel * 1.1).
  for (const [infoValue, payout] of [
    [-20, 50],
    [0, 50],
    [10, 61],
    [20, 72],
    [99, 159],
    [100, 160],
    [250, 160],
  ] as const) {
    const paid = performOfficePractice(
      {
        ...base,
        dinarii: 1000,
        prisoners: [doomed('farce', { infoValue })],
      },
      'executioner',
      'rooster_farce',
      'farce'
    );
    assert.equal(paid.ok, true, paid.message);
    assert.equal(paid.state.dinarii, 1000 + payout, `intel ${infoValue} pays ${payout}`);
    assert.equal((paid.state.remains ?? []).length, 1);
  }

  const mercy = performOfficePractice(base, 'executioner', 'quiet_mercy', 'p1');
  assert.equal(mercy.ok, true, mercy.message);
  assert.equal(mercy.state.ethicalScore, 4);
  assert.equal(mercy.state.imperialSuspicion, 51);
  assert.equal(mercy.state.dominance, 50);
  assert.equal(mercy.state.alignment.tyranny, 0);
  assert.deepEqual(mercy.state.prisoners.map((p) => p.id), ['p2']);
  const mercyDeeds = mercy.state.deeds ?? [];
  assert.equal(mercyDeeds.filter((d) => d.kind === 'mercy').length, 1);
  assert.match(mercyDeeds.find((d) => d.kind === 'mercy')!.note, /Released Prisoner p1/);
  assert.equal(mercyDeeds.filter((d) => d.kind === 'execution').length, 0, 'mercy is not an execution');
  assert.equal((mercy.state.remains ?? []).length, 0, 'a released captive leaves no remains');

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

  const brokenView = officePracticeView(
    { ...base, prisoners: [prisoner('broken', { infoValue: 123, broken: true })] },
    'executioner'
  );
  assert.equal(brokenView.subjects[0].detail, 'war captive · intel 100 · broken');
}],
  ['Libitinarius rites consume the chosen remains with distinct rewards', () => {
  const base = readyCampaign({
    currentOfficeId: 'libitinarius',
    remains: [remains('r1'), remains('r2', { name: 'Remains Two' })],
    ethicalScore: 0,
    faithLevel: 10,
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
  assert.equal(grave.ok, true, grave.message);
  assert.equal(grave.state.ethicalScore, 2);
  assert.equal(grave.state.faithLevel, 12, 'grave adds +2 faith');
  assert.equal(grave.state.imperatorArenaFavor, 7);
  assert.deepEqual(grave.state.remains?.map((r) => r.id), ['r2']);

  const study = performOfficePractice(base, 'libitinarius', 'study', 'r1');
  assert.equal(study.ok, true, study.message);
  assert.equal(study.state.energyStockpile, 120);
  assert.match(study.message, /energy \+20 within the aether grid’s capacity/);
  assert.equal(study.state.ethicalScore, -2);
  assert.equal(study.state.alignment.shadow, 1);
  assert.equal(study.state.officePractices?.lastCycle?.libitinarius, base.cycle);

  const faithful = performOfficePractice(
    { ...base, faithLevel: 99, remains: [remains('r1')] },
    'libitinarius',
    'grave',
    'r1'
  );
  assert.equal(faithful.state.faithLevel, 100, 'faith is clamped at 100');

  // Study fills the aether grid but cannot exceed its capacity.
  const nearCap = performOfficePractice(
    { ...base, energyStockpile: 280, remains: [remains('r1')] },
    'libitinarius',
    'study',
    'r1'
  );
  assert.equal(nearCap.ok, true, nearCap.message);
  assert.equal(nearCap.state.energyStockpile, 300, 'study caps at the standard 300 aether capacity');

  // Wave 22 — partial headroom is usable: 281 with 19 room gains +19 to 300.
  const partialBase = { ...base, energyStockpile: 281, remains: [remains('r1')] };
  const partialView = officePracticeView(partialBase, 'libitinarius');
  const partialStudy = partialView.protocols.find((p) => p.id === 'study')!;
  assert.equal(partialStudy.available, true, 'study is usable with any headroom');
  assert.equal(partialStudy.reason, '');
  assert.equal(partialView.protocols.find((p) => p.id === 'pyre')!.available, true, 'pyre needs no headroom');
  assert.equal(partialView.protocols.find((p) => p.id === 'grave')!.available, true, 'grave needs no headroom');
  const partial = performOfficePractice(partialBase, 'libitinarius', 'study', 'r1');
  assert.equal(partial.ok, true, partial.message);
  assert.equal(partial.state.energyStockpile, 300, 'partial study fills the remaining 19 headroom');
  assert.match(partial.message, /energy \+19 within the aether grid’s capacity/);
  assert.equal(partial.state.ethicalScore, -2, 'partial study still pays its full ethical cost');
  assert.equal(partial.state.alignment.shadow, 1);
  assert.equal(
    officePracticeView({ ...base, energyStockpile: 300 }, 'libitinarius').protocols.find((p) => p.id === 'study')!
      .available,
    false,
    'a full 300 grid has no headroom'
  );
  assert.equal(
    officePracticeView({ ...base, energyStockpile: 299 }, 'libitinarius').protocols.find((p) => p.id === 'study')!
      .available,
    true,
    'one point of headroom is enough to study'
  );
  const fullBase = { ...base, energyStockpile: 300, remains: [remains('r1')] };
  const refusedStudy = performOfficePractice(fullBase, 'libitinarius', 'study', 'r1');
  assert.equal(refusedStudy.ok, false);
  assert.equal(refusedStudy.message, 'The aether grid has no room for another charge.');
  assert.equal(refusedStudy.state, fullBase, 'a refused study leaves the campaign untouched');

  // void_capacitor raises the aether grid to 500.
  const capacitorBase = {
    ...base,
    researchedTechs: [...base.researchedTechs, 'void_capacitor'],
  };
  const capacious = performOfficePractice(
    { ...capacitorBase, energyStockpile: 480, remains: [remains('r1')] },
    'libitinarius',
    'study',
    'r1'
  );
  assert.equal(capacious.ok, true, capacious.message);
  assert.equal(capacious.state.energyStockpile, 500, 'study caps at the void capacitor 500 capacity');
  assert.equal(
    officePracticeView({ ...capacitorBase, energyStockpile: 480 }, 'libitinarius').protocols.find(
      (p) => p.id === 'study'
    )!.available,
    true,
    '20 headroom remains below the void capacitor cap'
  );
  assert.equal(
    officePracticeView({ ...capacitorBase, energyStockpile: 481 }, 'libitinarius').protocols.find(
      (p) => p.id === 'study'
    )!.available,
    true,
    '19 headroom below the capacitor cap is usable'
  );
  const capacitorPartial = performOfficePractice(
    { ...capacitorBase, energyStockpile: 481, remains: [remains('r1')] },
    'libitinarius',
    'study',
    'r1'
  );
  assert.equal(capacitorPartial.ok, true, capacitorPartial.message);
  assert.equal(capacitorPartial.state.energyStockpile, 500);
  assert.match(capacitorPartial.message, /energy \+19 within the aether grid’s capacity/);
  assert.equal(
    officePracticeView({ ...capacitorBase, energyStockpile: 500 }, 'libitinarius').protocols.find(
      (p) => p.id === 'study'
    )!.available,
    false,
    'a full capacitor grid is blocked'
  );

  const missing = performOfficePractice(base, 'libitinarius', 'pyre', 'not_remains');
  assert.equal(missing.ok, false);
  const noRemains = performOfficePractice({ ...base, remains: [] }, 'libitinarius', 'pyre', 'r1');
  assert.equal(noRemains.ok, false);
  assert.equal(noRemains.message, 'No remains await the rites.');
}],
  ['a finished office practice returns an unchanged state and cannot be repeated in the cycle', () => {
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
}],
  ['office practice state and subject fields survive save normalization; corrupt office locks are dropped', () => {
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
  assert.equal(loadedSlave.psychState, 'steady');
  const psych = performOfficePractice(
    readyCampaign({ currentOfficeId: 'psychiatrist', asylumInmates: [inmate('i1')] }),
    'psychiatrist',
    'aversion',
    'i1'
  ).state;
  const loadedPsych = normalizeCampaign(psych);
  assert.equal(loadedPsych.asylumInmates.find((i) => i.id === 'i1')!.psychState, 'devout');

  // Chemist doses, draught and psych state survive a save; counters clamp to 0..2.
  const dosed = performOfficePractice(
    readyCampaign({ currentOfficeId: 'chemist', slaves: [slave('s1', { chemistDoses: 1 })] }),
    'chemist',
    'clarity',
    's1'
  ).state;
  const loadedDosed = normalizeCampaign(dosed).slaves.find((s) => s.id === 's1')!;
  assert.equal(loadedDosed.chemistDoses, 2);
  assert.equal(loadedDosed.lastDraught, 'Clarity Tonic');
  assert.equal(loadedDosed.psychState, 'lucid');
  assert.equal(loadedDosed.stats.intellect, 7);
  assert.equal(loadedDosed.stats.agility, 7);
  const corruptCounters = normalizeCampaign({
    ...base,
    slaves: [
      slave('high', { chemistDoses: 99, lastDraught: 'Fury Tincture' }),
      slave('low', { chemistDoses: -7, lastDraught: 'Serenity Draught' }),
    ],
  });
  assert.equal(corruptCounters.slaves.find((s) => s.id === 'high')!.chemistDoses, 2);
  assert.equal(corruptCounters.slaves.find((s) => s.id === 'low')!.chemistDoses, 0);
  assert.equal(corruptCounters.slaves.find((s) => s.id === 'high')!.lastDraught, 'Fury Tincture');
  assert.equal(corruptCounters.slaves.find((s) => s.id === 'low')!.lastDraught, 'Serenity Draught');

  const dosedPrisoner = performOfficePractice(
    readyCampaign({ currentOfficeId: 'chemist', prisoners: [prisoner('p1')] }),
    'chemist',
    'serenity',
    'p1'
  ).state;
  const loadedPrisoner = normalizeCampaign(dosedPrisoner).prisoners.find((p) => p.id === 'p1')!;
  assert.equal(loadedPrisoner.psychState, 'serene');
  // Prisoner records are passed through by the save normalizer, so legacy extra
  // fields (lastDraught alongside psychState) are not stripped.
  const legacyPrisoner = normalizeCampaign({
    ...base,
    prisoners: [{ ...prisoner('legacy'), psychState: 'feral', lastDraught: 'Fury Tincture' }],
  } as unknown as CampaignState).prisoners.find((p) => p.id === 'legacy')!;
  assert.equal(legacyPrisoner.psychState, 'feral');
  assert.equal((legacyPrisoner as unknown as { lastDraught?: string }).lastDraught, 'Fury Tincture');

  const legacy = normalizeCampaign({ ...base, officePractices: { lastCycle: { bogus: 9 } } } as unknown as CampaignState);
  assert.deepEqual(legacy.officePractices, {});
}],
  ['psych states alter only the matching living player unit and never mutate the encounter', () => {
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
  assert.equal(feral.units[0].maxHp, 90, 'feral loses 10% max HP');
  assert.equal(feral.units[0].hp, 80);
  assert.equal(feral.units[0].shield, 0);
  const feralClamped = applySubjectPsychologyToEncounter(
    combatWith([unit('ally_bout_s1', { hp: 100, maxHp: 100, attack: 20 })], 's1'),
    readyCampaign({ slaves: [slave('s1', { psychState: 'feral' })] })
  );
  assert.equal(feralClamped.units[0].maxHp, 90);
  assert.equal(feralClamped.units[0].hp, 90, 'hp is clamped to the reduced max HP');
  const feralMinimums = applySubjectPsychologyToEncounter(
    combatWith([unit('ally_bout_s1', { attack: 1, maxHp: 4, hp: 4 })], 's1'),
    readyCampaign({ slaves: [slave('s1', { psychState: 'feral' })] })
  );
  assert.equal(feralMinimums.units[0].attack, 3, 'feral attack bonus is at least +2');
  assert.equal(feralMinimums.units[0].maxHp, 3, 'feral loses at least 1 max HP');
  assert.equal(feralMinimums.units[0].hp, 3);

  const serene = applySubjectPsychologyToEncounter(base, readyCampaign({ slaves: [slave('s1', { psychState: 'serene' })] }));
  assert.equal(serene.units[0].shield, 8);
  assert.equal(serene.units[0].attack, 20);
  assert.equal(serene.units[0].maxHp, 100);
  assert.equal(serene.units[0].hp, 80);

  const devout = applySubjectPsychologyToEncounter(base, readyCampaign({ slaves: [slave('s1', { psychState: 'devout' })] }));
  assert.equal(devout.units[0].maxHp, 115, 'devout adds 15% max HP');
  assert.equal(devout.units[0].hp, 95, 'devout heals by the same bonus');
  assert.equal(devout.units[0].attack, 19, 'devout loses 5% attack');
  assert.equal(devout.units[0].shield, 4, 'devout adds +4 shield');
  const devoutMissingMax = applySubjectPsychologyToEncounter(
    combatWith([{ id: 'ally_bout_s1', faction: 'player', hp: 10, attack: 20, shield: 0 }], 's1'),
    readyCampaign({ slaves: [slave('s1', { psychState: 'devout' })] })
  );
  assert.equal(devoutMissingMax.units[0].hp > 0, true, 'missing maxHp cannot turn the devout bonus lethal');
  assert.equal(devoutMissingMax.units[0].maxHp, 12);
  const devoutFloor = applySubjectPsychologyToEncounter(
    combatWith([unit('ally_bout_s1', { attack: 1, maxHp: 100, hp: 50 })], 's1'),
    readyCampaign({ slaves: [slave('s1', { psychState: 'devout' })] })
  );
  assert.equal(devoutFloor.units[0].attack, 1, 'devout attack never drops below 1');
  assert.equal(devoutFloor.units[0].maxHp, 115);
  assert.equal(devoutFloor.units[0].hp, 65);

  const lucid = applySubjectPsychologyToEncounter(base, readyCampaign({ slaves: [slave('s1', { psychState: 'lucid' })] }));
  assert.equal(lucid.units[0].attack, 22, 'lucid adds 10% attack');
  assert.equal(lucid.units[0].shield, 4);
  assert.equal(lucid.units[0].maxHp, 100);
  assert.equal(lucid.units[0].hp, 80);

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
  assert.equal(inmateEffect.units[0].maxHp, 115);
  assert.equal(psychStateLabel('feral'), 'Feral — +15% attack (min +2), −10% max HP');
  assert.equal(psychStateLabel('devout'), 'Devout — +15% max HP (min +2), +4 shield, −5% attack');
  assert.equal(psychStateLabel('lucid'), 'Lucid — +10% attack, +4 shield');
  assert.equal(psychStateLabel('serene'), 'Serene — +8 shield');
  assert.equal(psychStateLabel('bogus'), 'Steady — no arena effect');
}],
  ['Wave 88 — a Chemist draught charges the shared dependence ledger, even at the dose cap', () => {
  assert.ok(
    CHEMIST_DOSE_DEPENDENCE >= 10 && CHEMIST_DOSE_DEPENDENCE <= 14,
    'the shared Chemist draught constant sits in the Cursus 10–14 band'
  );
  const base = readyCampaign({
    currentOfficeId: 'chemist',
    slaves: [slave('s1', { withdrawal: 30 })],
  });
  const cleanSubject = officePracticeView(base, 'chemist').subjects.find((s) => s.id === 's1')!;
  assert.equal(cleanSubject.drugAddiction, 0, 'an undefined drugAddiction starts at 0');
  assert.ok(cleanSubject.detail.endsWith('Dose 0/2'), 'a clean subject keeps the legacy detail');

  const cleanPreview = previewChemistOutcome(cleanSubject, 'fury')!;
  assert.equal(cleanPreview.addictionBefore, 0);
  assert.equal(cleanPreview.addictionAfter, CHEMIST_DOSE_DEPENDENCE);
  assert.equal(cleanPreview.addictionDelta, CHEMIST_DOSE_DEPENDENCE);
  assert.ok(
    chemistOutcomeCopy(cleanPreview).includes(
      `Addiction +${CHEMIST_DOSE_DEPENDENCE} (0→${CHEMIST_DOSE_DEPENDENCE})`
    ),
    'the pre-commit copy shows the dependence delta an undefined field will take'
  );

  const first = performOfficePractice(base, 'chemist', 'fury', 's1');
  assert.equal(first.ok, true, first.message);
  const afterFirst = first.state.slaves.find((s) => s.id === 's1')!;
  assert.equal(afterFirst.drugAddiction, CHEMIST_DOSE_DEPENDENCE);
  assert.equal(afterFirst.withdrawal, 30, 'the draught leaves withdrawal unchanged');
  const firstDetail = officePracticeView(first.state, 'chemist').subjects.find((s) => s.id === 's1')!.detail;
  assert.ok(firstDetail.includes(`Addiction ${CHEMIST_DOSE_DEPENDENCE}`), firstDetail);
  assert.match(firstDetail, / · Dose 1\/2$/, 'the dose suffix stays last in the detail');

  const second = performOfficePractice({ ...first.state, cycle: base.cycle + 1 }, 'chemist', 'fury', 's1');
  assert.equal(second.ok, true, second.message);
  assert.equal(
    second.state.slaves.find((s) => s.id === 's1')!.drugAddiction,
    CHEMIST_DOSE_DEPENDENCE * 2,
    'a second draught charges again'
  );

  const cappedPreview = previewChemistOutcome(
    officePracticeView(second.state, 'chemist').subjects.find((s) => s.id === 's1')!,
    'fury'
  )!;
  assert.equal(cappedPreview.capped, true);
  assert.equal(cappedPreview.addictionBefore, CHEMIST_DOSE_DEPENDENCE * 2);
  assert.equal(cappedPreview.addictionAfter, CHEMIST_DOSE_DEPENDENCE * 3);
  const cappedCopy = chemistOutcomeCopy(cappedPreview);
  assert.ok(cappedCopy.includes('stats fixed · only the condition shifts'), cappedCopy);
  assert.ok(
    cappedCopy.includes(
      `Addiction +${CHEMIST_DOSE_DEPENDENCE} (${CHEMIST_DOSE_DEPENDENCE * 2}→${CHEMIST_DOSE_DEPENDENCE * 3})`
    ),
    cappedCopy
  );

  const third = performOfficePractice({ ...second.state, cycle: base.cycle + 2 }, 'chemist', 'fury', 's1');
  assert.equal(third.ok, true, third.message);
  const afterThird = third.state.slaves.find((s) => s.id === 's1')!;
  assert.equal(afterThird.chemistDoses, 2, 'the dose count stays capped at two');
  assert.equal(afterThird.drugAddiction, CHEMIST_DOSE_DEPENDENCE * 3, 'the capped draught still charges');

  // The war-captive branch of the Chemist also writes the shared ledger field.
  const captiveBase = readyCampaign({ currentOfficeId: 'chemist', prisoners: [prisoner('p1')] });
  assert.equal(
    officePracticeView(captiveBase, 'chemist').subjects.find((s) => s.id === 'p1')!.drugAddiction,
    0,
    'a captive with no field starts at 0'
  );
  const captiveRun = performOfficePractice(captiveBase, 'chemist', 'fury', 'p1');
  assert.equal(captiveRun.ok, true, captiveRun.message);
  assert.ok(
    captiveRun.message.includes(`Addiction +${CHEMIST_DOSE_DEPENDENCE} (0→${CHEMIST_DOSE_DEPENDENCE})`),
    captiveRun.message
  );
  const dosedCaptive = captiveRun.state.prisoners.find((p) => p.id === 'p1') as Prisoner & { drugAddiction?: number };
  assert.equal(dosedCaptive.drugAddiction, CHEMIST_DOSE_DEPENDENCE);
  assert.ok(
    officePracticeView(captiveRun.state, 'chemist').subjects.find((s) => s.id === 'p1')!.detail.includes(
      `Addiction ${CHEMIST_DOSE_DEPENDENCE}`
    ),
    'the captive detail shows the dependence'
  );
}],
];













test('officePractices.test.ts — 13 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'officePractices.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

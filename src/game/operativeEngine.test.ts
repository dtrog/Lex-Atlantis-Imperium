// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  OPERATIVE_ARCHETYPES,
  dismissOperative,
  spawnOperative,
  stepOperatives,
} from './operativeEngine';
import { experimentGenetics } from './eugenicsGeneticsEngine';
import { applyZersetzung } from './propagandaEngine';
import { officePracticeView, performOfficePractice } from './officePractices';
import type { AsylumInmate, CampaignState, DynastyHeir, Operative, Slave } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'logician' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const rich = (): CampaignState => ({ ...createInitialCampaign(PROFILE), dinarii: 5000 });

const opSlave = (id: string, overrides: Partial<Slave> = {}): Slave => ({
  id,
  name: `Slave ${id}`,
  gender: 'male',
  origin: 'Europan Regulatory Directorate',
  capturedCycle: 0,
  stats: { might: 6, agility: 6, intellect: 6, charisma: 6, cunning: 6, resilience: 6 },
  working: false,
  health: 80,
  workRate: 40,
  rations: 'full',
  ...overrides,
});

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the player can spawn and dismiss doctrine operatives', () => {
  const state = rich();
  assert.ok(OPERATIVE_ARCHETYPES.length >= 9, 'a full cadre of roles exists');

  const res = spawnOperative(state, 'interrogator');
  assert.equal(res.ok, true);
  assert.equal(res.state.operatives.length, 1);
  assert.ok(res.state.dinarii < state.dinarii, 'spawning costs DA');
  assert.equal(res.state.operatives[0].roleId, 'interrogator');

  const dismissed = dismissOperative(res.state, res.state.operatives[0].id);
  assert.equal(dismissed.ok, true);
  assert.equal(dismissed.state.operatives.length, 0);
}],
  ['operative ids continue after the highest existing id (no reload collision)', () => {
  const base = rich();
  const cycle = base.cycle;
  const existing: Operative = {
    id: `operative_${cycle}_5`,
    name: 'Existing',
    roleId: 'saboteur',
    sourceRef: '',
    loyalty: 60,
    effectiveness: 5,
    missionsRun: 0,
    lastResult: '',
  };
  const state: CampaignState = { ...base, operatives: [existing] };
  const res = spawnOperative(state, 'interrogator');
  assert.equal(res.ok, true);
  assert.equal(res.state.operatives.length, 2);
  assert.equal(res.state.operatives[1].id, `operative_${cycle}_6`, 'ids derive from the roster, not a reset counter');
}],
  ['each spawned operative executes its role each cycle', () => {
  let state = rich();
  state = spawnOperative(state, 'saboteur').state;
  const before = state.nations.find((n) => n.stance !== 'allied' && n.stance !== 'subjugated')!;
  const stepped = stepOperatives(state);
  assert.equal(stepped.operatives[0].missionsRun, 1, 'the saboteur runs a mission');
  assert.ok(stepped.operatives[0].lastResult.length > 0);
  const after = stepped.nations.find((n) => n.id === before.id)!;
  assert.ok(after.stability < before.stability, 'the saboteur degrades the target');
}],
  ['the interrogator breaks prisoners; the psychiatrist follows conduct doctrine', () => {
  const prisoner = {
    id: 'pr_op',
    name: 'Vex',
    originNationId: 'europa',
    originNationName: 'Europan Regulatory Directorate',
    source: 'siege' as const,
    capturedCycle: 0,
    infoValue: 50,
    broken: false,
  };
  let state: CampaignState = { ...rich(), prisoners: [prisoner] };
  state = spawnOperative(state, 'interrogator').state;
  const stepped = stepOperatives(state);
  assert.equal(stepped.prisoners[0].broken, true, 'the interrogator broke the prisoner');

  const inmate = {
    id: 'inmate_op',
    name: 'Lucius',
    originKind: 'citizen' as const,
    originId: 'cit_1',
    psyche: 40,
    disorder: 'Paranoia',
    criminalRecord: 60,
    institutionalized: true,
    enslaved: false,
    tortured: false,
    committedCycle: 0,
  };
  const base = rich();
  // Lenient conduct (low tyranny) → the psychiatrist heals.
  const goodState: CampaignState = { ...base, alignment: { ...base.alignment, tyranny: 0 }, asylumInmates: [inmate] };
  const good = stepOperatives(spawnOperative(goodState, 'psychiatrist').state);
  assert.ok(good.asylumInmates[0].psyche > inmate.psyche, 'the lenient psychiatrist heals');

  // Tyrannical conduct (high tyranny) → the psychiatrist weaponizes the asylum.
  const evilState: CampaignState = { ...base, alignment: { ...base.alignment, tyranny: 40 }, asylumInmates: [{ ...inmate, tortured: false }] };
  const evil = stepOperatives(spawnOperative(evilState, 'psychiatrist').state);
  assert.equal(evil.asylumInmates[0].tortured, true, 'the tyrannical psychiatrist tortures');
}],
  ['a terror psychiatrist institutionalizes a broken heir exactly once', () => {
  const base = rich();
  const heir: DynastyHeir = {
    id: 'heir_terror',
    name: 'Brutus Minor',
    gender: 'male',
    stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
    generation: 2,
    bornCycle: 0,
    ageCycles: 3,
    parentSpouseName: 'Livia',
    inheritedTraitIds: [],
    potentialStats: { might: 1 },
    doctrineFocus: 'Martial',
    isDesignatedHeir: true,
    tutoringLevel: 1,
    affinity: 10,
    politicalStance: 'Iron Tyranny',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
    psyche: 10,
  };
  let state: CampaignState = {
    ...base,
    alignment: { ...base.alignment, tyranny: 40 },
    dynasty: { ...base.dynasty, heirs: [heir] },
  };
  state = spawnOperative(state, 'psychiatrist').state;
  const stepped = stepOperatives(state);

  // A fully broken mind leaves the Domus and enters the asylum (mirroring
  // Zersetzung collapse) — it must not remain in the household at psyche 0.
  assert.equal(stepped.dynasty.heirs.length, 0, 'the broken heir is institutionalized');
  assert.equal(stepped.asylumInmates.length, 1);
  const inmate = stepped.asylumInmates[0];
  assert.equal(inmate.name, 'Brutus Minor');
  assert.equal(inmate.originKind, 'heir');
  assert.equal(inmate.originId, 'heir_terror');
  assert.equal(inmate.disorder, 'Mental breakdown');

  // The next cycle has no heir left to re-break; no duplicate inmate appears.
  const nextCycle = stepOperatives(stepped);
  assert.equal(nextCycle.asylumInmates.length, 1, 'the same heir is never committed twice');
}],
  ['the interrogator operative embodies its office for gated techniques', () => {
  const prisoner = {
    id: 'pr_office',
    name: 'Vex',
    originNationId: 'europa',
    originNationName: 'Europan Regulatory Directorate',
    source: 'siege' as const,
    capturedCycle: 0,
    infoValue: 50,
    broken: false,
  };
  // effectiveness = 4 + cycle % 7; cycle 3 reaches 7, selecting an
  // office-gated KUBARK technique the sovereign does not hold.
  let state: CampaignState = { ...rich(), cycle: 3, prisoners: [prisoner] };
  state = spawnOperative(state, 'interrogator').state;
  assert.ok(state.operatives[0].effectiveness >= 7, 'the operative is skilled enough for gated techniques');
  const stepped = stepOperatives(state);
  assert.equal(stepped.prisoners[0].broken, true, 'the office-gated technique actually runs');
  assert.doesNotMatch(stepped.operatives[0].lastResult, /Requires the office/);
  assert.equal(stepped.currentOfficeId, state.currentOfficeId, 'the sovereign seat is restored after the run');
}],
  ['the executioner operative embodies its office for the public example (W2-DARK-02)', () => {
  const prisoner = {
    id: 'pr_exec',
    name: 'Vex',
    originNationId: 'europa',
    originNationName: 'Europan Regulatory Directorate',
    source: 'siege' as const,
    capturedCycle: 0,
    infoValue: 50,
    broken: false,
  };
  let state: CampaignState = { ...rich(), prisoners: [prisoner] };
  state = spawnOperative(state, 'executioner').state;
  const stepped = stepOperatives(state);
  assert.equal(stepped.prisoners.length, 0, 'the autonomous executioner makes its example');
  assert.ok(stepped.operatives[0].lastResult.includes('The Executioner makes a public example'), 'its own practice resolves');
  assert.doesNotMatch(stepped.operatives[0].lastResult, /Only the Torturer/);
  assert.equal(stepped.currentOfficeId, state.currentOfficeId, 'the sovereign seat is restored after the run');
}],
  ['the Zersetzer operative embodies the Custos Umbrae office', () => {
  let state = rich();
  const faction = state.rivalFactions.find((f) => !f.disenfranchised) ?? state.rivalFactions[0];
  const influenceBefore = faction.influence;
  state = spawnOperative(state, 'zersetzung').state;
  const stepped = stepOperatives(state);
  assert.ok(stepped.zersetzungRecords.length > 0, 'the Zersetzer performs a Zersetzung operation');
  assert.ok(
    (stepped.rivalFactions.find((f) => f.id === faction.id)?.influence ?? 100) < influenceBefore,
    'the rival faction is decomposed without the sovereign holding the office'
  );
  assert.doesNotMatch(stepped.operatives[0].lastResult, /Requires the custos_umbrae office/);
  assert.equal(stepped.currentOfficeId, state.currentOfficeId, 'the sovereign seat is restored after the run');
}],
  ['a Zersetzer with no active rival spends nothing and says so', () => {
  const base = rich();
  const dead: CampaignState = {
    ...base,
    rivalFactions: base.rivalFactions.map((f) => ({ ...f, disenfranchised: true })),
  };
  const before = spawnOperative(dead, 'zersetzung').state;
  const snapshot = {
    dinarii: before.dinarii,
    shadow: before.alignment.shadow,
    schemes: before.stats.schemesExecuted,
    rivalSchemes: before.stats.rivalSchemesExecuted,
    records: before.zersetzungRecords?.length ?? 0,
    influence: before.rivalFactions.map((f) => f.influence),
  };

  const after = stepOperatives(before);

  assert.equal(after.dinarii, snapshot.dinarii, 'no 65 DA burn with nothing left to decompose');
  assert.equal(after.alignment.shadow, snapshot.shadow, 'no phantom Shadow stain');
  assert.equal(after.stats.schemesExecuted, snapshot.schemes, 'no phantom operation');
  assert.equal(after.stats.rivalSchemesExecuted, snapshot.rivalSchemes);
  assert.equal(after.zersetzungRecords?.length ?? 0, snapshot.records);
  assert.deepEqual(after.rivalFactions.map((f) => f.influence), snapshot.influence);
  assert.equal(after.operatives[0].lastResult, 'No active rival faction to decompose.');
}],
  ['a Zersetzer with one active rival still pays 65 DA and lands one -9 strike', () => {
  const before = spawnOperative(rich(), 'zersetzung').state;
  const target = before.rivalFactions.find((f) => !f.disenfranchised);
  assert.ok(target, 'the starting world has an active rival');

  const after = stepOperatives(before);

  assert.equal(after.dinarii, before.dinarii - 65, 'the recurring price is charged once');
  assert.equal(after.alignment.shadow, before.alignment.shadow + 3);
  assert.equal(after.stats.schemesExecuted, before.stats.schemesExecuted + 1);
  assert.equal(after.stats.rivalSchemesExecuted, before.stats.rivalSchemesExecuted + 1);
  assert.equal(after.zersetzungRecords?.length ?? 0, (before.zersetzungRecords?.length ?? 0) + 1);
  assert.equal(
    after.rivalFactions.find((f) => f.id === target.id)?.influence,
    target.influence - 9,
    'Pebble Counters takes nine influence'
  );
  assert.doesNotMatch(after.operatives[0].lastResult, /No active rival/);
}],
  ['the psychiatrist operative assumes its office to torture an inmate and restores the seat', () => {
  const base = rich();
  const inmate = {
    id: 'inmate_op_torture',
    name: 'Lucius',
    originKind: 'citizen' as const,
    originId: 'cit_torture',
    psyche: 40,
    disorder: 'Paranoia',
    criminalRecord: 60,
    institutionalized: true,
    enslaved: false,
    tortured: false,
    committedCycle: 0,
  };
  const state: CampaignState = {
    ...base,
    currentOfficeId: 'civis',
    alignment: { ...base.alignment, tyranny: 40 },
    asylumInmates: [inmate],
  };
  const spawned = spawnOperative(state, 'psychiatrist').state;
  const stepped = stepOperatives(spawned);
  assert.equal(stepped.asylumInmates[0].tortured, true, 'the operative tortures without holding the Psychiatrist seat');
  assert.equal(stepped.currentOfficeId, 'civis', 'the sovereign seat is restored after the autonomous run');
}],
  ['a terror psychiatrist removes a legacy duplicate heir without double-committing them', () => {
  const base = rich();
  const heir: DynastyHeir = {
    id: 'heir_legacy_commit',
    name: 'Brutus Minor',
    gender: 'male',
    stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
    generation: 2,
    bornCycle: 0,
    ageCycles: 3,
    parentSpouseName: 'Livia',
    inheritedTraitIds: [],
    potentialStats: { might: 1 },
    doctrineFocus: 'Martial',
    isDesignatedHeir: true,
    tutoringLevel: 1,
    affinity: 10,
    politicalStance: 'Iron Tyranny',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
    psyche: 5,
  };
  const legacyInmate = {
    id: 'asylum_legacy',
    name: 'Brutus Minor',
    originKind: 'heir' as const,
    originId: heir.id,
    psyche: 0,
    disorder: 'Mental breakdown',
    criminalRecord: 20,
    institutionalized: true,
    enslaved: false,
    tortured: false,
    committedCycle: 0,
  };
  const state: CampaignState = {
    ...base,
    alignment: { ...base.alignment, tyranny: 40 },
    dynasty: { ...base.dynasty, heirs: [heir] },
    asylumInmates: [legacyInmate],
  };
  const spawned = spawnOperative(state, 'psychiatrist').state;
  const stepped = stepOperatives(spawned);

  assert.equal(stepped.dynasty.heirs.length, 0, 'the stale roster entry is cleared');
  assert.equal(stepped.asylumInmates.length, 1, 'the heir is not committed twice');
  assert.equal(stepped.asylumInmates[0].id, 'asylum_legacy', 'the existing asylum record is preserved');
}],
  ['Wave 22 regression — the Eugenicist operative runs through the player lock and leaves it intact', () => {
  const base = rich();
  const locked: CampaignState = {
    ...base,
    currentOfficeId: 'eugenicist',
    slaves: [opSlave('s_locked', { geneticTier: 0, health: 80 })],
    officePractices: { lastCycle: { eugenicist: base.cycle, chemist: 2, executioner: 0 } },
  };

  // The player's once-per-cycle lock still blocks the manual experiment.
  const blocked = experimentGenetics(locked, 's_locked');
  assert.equal(blocked.ok, false);
  assert.equal(blocked.message, 'Already practised this cycle.');
  assert.equal(blocked.state, locked, 'the blocked player experiment leaves the campaign untouched');

  // The autonomous operative ignores the player's lock for the cycle.
  const spawned = spawnOperative(locked, 'eugenicist');
  assert.equal(spawned.ok, true, spawned.message);
  const stepped = stepOperatives(spawned.state);
  assert.notEqual(
    stepped.operatives[0].lastResult,
    'Already practised this cycle.',
    'the operative actually refines the slave instead of hitting the player lock'
  );
  assert.equal(
    stepped.deeds.find((d) => d.kind === 'eugenics')?.note,
    'Experimented on the genetics of Slave s_locked.',
    'the refinement is recorded as an eugenics deed'
  );
  assert.equal(stepped.slaves[0].geneticTier, 1);
  assert.equal(stepped.slaves[0].health, 88);
  assert.equal(stepped.slaves[0].workRate, 55);
  assert.equal(stepped.slaves[0].stats.charisma, 8);
  assert.equal(stepped.currentOfficeId, locked.currentOfficeId, 'the sovereign seat is restored');
  assert.deepEqual(
    stepped.officePractices,
    locked.officePractices,
    'the autonomous refinement neither clears nor advances the player lock or other offices'
  );
  assert.equal(stepped.officePractices?.lastCycle?.eugenicist, locked.cycle);
  assert.equal(stepped.officePractices?.lastCycle?.chemist, 2);
  assert.equal(stepped.officePractices?.lastCycle?.executioner, 0);

  // The preserved lock still blocks the player afterwards.
  const stillBlocked = experimentGenetics(stepped, 's_locked');
  assert.equal(stillBlocked.ok, false);
  assert.equal(stillBlocked.message, 'Already practised this cycle.');
  assert.equal(stillBlocked.state, stepped);
}],
  ['Wave 22 regression — an operative on a fresh cycle does not consume the player practice', () => {
  const base = rich();
  const fresh: CampaignState = {
    ...base,
    currentOfficeId: 'eugenicist',
    slaves: [opSlave('s_fresh', { geneticTier: 0, health: 80 })],
    officePractices: { lastCycle: { eugenicist: base.cycle - 1, chemist: 2 } },
  };

  const spawned = spawnOperative(fresh, 'eugenicist');
  assert.equal(spawned.ok, true, spawned.message);
  const stepped = stepOperatives(spawned.state);
  assert.notEqual(stepped.operatives[0].lastResult, 'Already practised this cycle.');
  assert.equal(
    stepped.deeds.find((d) => d.kind === 'eugenics')?.note,
    'Experimented on the genetics of Slave s_fresh.',
    'the operative refinement is recorded as an eugenics deed'
  );
  assert.equal(stepped.slaves[0].geneticTier, 1);
  assert.equal(
    stepped.officePractices?.lastCycle?.eugenicist,
    fresh.cycle - 1,
    'the autonomous run does not stamp the current cycle'
  );
  assert.equal(stepped.officePractices?.lastCycle?.chemist, 2, 'other locks are preserved');
  assert.equal(
    officePracticeView(stepped, 'eugenicist').usedThisCycle,
    false,
    'the player view still sees a fresh cycle'
  );

  // The player can still practise after the operative ran.
  const practice = performOfficePractice(stepped, 'eugenicist', 'legion', 's_fresh');
  assert.equal(practice.ok, true, practice.message);
  assert.equal(practice.state.officePractices?.lastCycle?.eugenicist, fresh.cycle);
  assert.equal(practice.state.officePractices?.lastCycle?.chemist, 2, 'the other-office lock survives the stamp');
  assert.equal(practice.state.slaves[0].geneticTier, 2, 'the player practice applies after the operative refinement');
}],
  ['Wave 22 regression — the Eugenicist operative skips Tier 3 and dead slaves for a lower-tier living one', () => {
  const base = rich();
  const tier3 = opSlave('s_tier3', { geneticTier: 3, health: 90 });
  const dead = opSlave('s_dead', { geneticTier: 0, health: 0 });
  const nanHealth = opSlave('s_nan', { geneticTier: 0, health: Number.NaN });
  const lower = opSlave('s_tier1', { geneticTier: 1, health: 80 });
  const state: CampaignState = {
    ...base,
    slaves: [tier3, dead, nanHealth, lower],
  };
  const spawned = spawnOperative(state, 'eugenicist');
  assert.equal(spawned.ok, true, spawned.message);
  const stepped = stepOperatives(spawned.state);
  const after = (id: string) => stepped.slaves.find((s) => s.id === id)!;

  assert.deepEqual(after('s_tier3'), tier3, 'the first, Tier 3 slave is skipped untouched');
  assert.deepEqual(after('s_dead'), dead, 'the dead slave is skipped untouched');
  assert.deepEqual(after('s_nan'), nanHealth, 'a non-finite-health slave is skipped untouched');
  assert.equal(after('s_tier1').geneticTier, 2, 'the lower-tier living slave is refined');
  assert.equal(after('s_tier1').health, 88);
  assert.equal(after('s_tier1').workRate, 55);
  assert.equal(after('s_tier1').stats.intellect, 8);
  assert.equal(after('s_tier1').stats.charisma, 6);
  assert.equal(stepped.slaves.length, 4, 'no slave is removed by a non-lethal refinement');
  assert.equal(
    stepped.deeds.find((d) => d.kind === 'eugenics')?.note,
    'Experimented on the genetics of Slave s_tier1.',
    'only the lower-tier living slave is refined'
  );
  assert.equal(stepped.officePractices?.lastCycle?.eugenicist, undefined, 'the autonomous run sets no lock');
  assert.equal(stepped.dinarii, 5000 - 260 - 80, 'only the spawned cost and the single refinement are charged');
  assert.equal(stepped.energyStockpile, 60 - 20);
}],
  ['Wave 22 regression — an operative with no eligible slave refuses cleanly without a lock or state corruption', () => {
  const base = rich();
  const tier3 = opSlave('s_t3', { geneticTier: 3, health: 90 });
  const corruptTier = opSlave('s_t99', { geneticTier: 99, health: 90 });
  const dead = opSlave('s_dead', { health: 0 });
  const nanHealth = opSlave('s_nan', { health: Number.NaN });
  const state: CampaignState = {
    ...base,
    currentOfficeId: 'imperator',
    slaves: [tier3, corruptTier, dead, nanHealth],
    officePractices: { lastCycle: { chemist: 2 } },
  };
  const spawned = spawnOperative(state, 'eugenicist');
  assert.equal(spawned.ok, true, spawned.message);
  const before = spawned.state;
  const stepped = stepOperatives(before);

  assert.equal(
    stepped.operatives[0].lastResult,
    'No living slave below Splice Tier 3 to refine.',
    'the operative reports the exact no-eligible-slave note'
  );
  assert.equal(stepped.operatives[0].missionsRun, 1, 'the operative still counts the attempted mission');
  assert.equal(stepped.dinarii, before.dinarii, 'no 80 DA experiment is charged');
  assert.equal(stepped.energyStockpile, before.energyStockpile, 'no 20 energy is charged');
  assert.deepEqual(stepped.slaves, before.slaves, 'no slave is touched or removed');
  assert.deepEqual(stepped.officePractices, before.officePractices, 'the player locks are untouched');
  assert.equal(stepped.officePractices?.lastCycle?.eugenicist, undefined, 'no failed lock is stamped');
  assert.equal(stepped.officePractices?.lastCycle?.chemist, 2);
  assert.equal(stepped.currentOfficeId, 'imperator', 'the sovereign seat is restored');
  assert.equal(officePracticeView(stepped, 'eugenicist').usedThisCycle, false);

  // An empty roster takes the same clean no-op path.
  const empty = { ...rich(), slaves: [] };
  const emptySpawned = spawnOperative(empty, 'eugenicist');
  const emptyStepped = stepOperatives(emptySpawned.state);
  assert.equal(emptyStepped.operatives[0].lastResult, 'No living slave below Splice Tier 3 to refine.');
  assert.deepEqual(emptyStepped.slaves, []);
  assert.equal(emptyStepped.officePractices, undefined, 'an empty roster stamps no lock');
  assert.equal(emptyStepped.dinarii, emptySpawned.state.dinarii, 'an empty roster charges no experiment');
}],
  ['W2-PSYCH-87-02 — the reform psychiatrist discharges the recovered and treats the next patient', () => {
  const base = rich();
  const state: CampaignState = {
    ...base,
    alignment: { ...base.alignment, tyranny: 0 },
    asylumInmates: [
      asylumRow({ id: 'inmate_a', name: 'Livia', psyche: 100, psychState: 'steady' }),
      asylumRow({ id: 'inmate_b', name: 'Milo', psyche: 20, psychState: 'steady' }),
    ],
  };
  const spawned = spawnOperative(state, 'psychiatrist');
  assert.equal(spawned.ok, true, spawned.message);
  const stepped = stepOperatives(spawned.state);

  assert.equal(stepped.asylumInmates.some((i) => i.id === 'inmate_a'), false, 'the whole, steady patient is discharged');
  const remaining = stepped.asylumInmates.find((i) => i.id === 'inmate_b');
  assert.ok(remaining, 'the second patient stays in the ward');
  assert.equal(remaining!.psyche, 50, 'the first not-yet-whole inmate receives the care (+30), not the whole patient');
  assert.equal(stepped.operatives[0].missionsRun, 1);

  // PSYCH-87-03 — the complete patient was never passed to rehabilitateInmate
  // (which would have paid +2 ethics and a "Rehabilitated Livia by care." deed).
  assert.equal(
    stepped.deeds.some((d) => d.note === 'Rehabilitated Livia by care.'),
    false,
    'no care is expended on a 100/steady patient'
  );
  assert.equal(
    stepped.deeds.some((d) => d.note === 'Discharged Livia from the Insane Asylum.'),
    true,
    'the discharge is recorded as a mercy deed'
  );
  assert.equal(
    stepped.deeds.filter((d) => d.note === 'Rehabilitated Milo by care.').length,
    1,
    'the one care of the cycle went to the second patient'
  );
  assert.equal(
    stepped.ethicalScore,
    spawned.state.ethicalScore + 2,
    'care is the only ethics gain (+2): the discharged patient is not re-treated'
  );
}],
  ['W2-PSYCH-87-03 — a lone 100/steady patient is discharged, never re-cared for a free ethics tick', () => {
  const base = rich();
  const state: CampaignState = {
    ...base,
    alignment: { ...base.alignment, tyranny: 0 },
    asylumInmates: [asylumRow({ id: 'inmate_whole', name: 'Livia', psyche: 100, psychState: 'steady' })],
  };
  const spawned = spawnOperative(state, 'psychiatrist');
  assert.equal(spawned.ok, true, spawned.message);
  const stepped = stepOperatives(spawned.state);

  assert.equal(stepped.asylumInmates.length, 0, 'the whole, steady patient leaves the ward');
  assert.equal(stepped.ethicalScore, spawned.state.ethicalScore, 'no +2 care tap is applied to a 100/steady patient');
  assert.equal(
    stepped.deeds.some((d) => d.note === 'Rehabilitated Livia by care.'),
    false,
    'rehabilitateInmate is never called on the complete patient'
  );
  assert.equal(
    stepped.deeds.filter((d) => d.note === 'Discharged Livia from the Insane Asylum.').length,
    1,
    'exactly one discharge deed'
  );

  // The next cycle has an empty ward: a clean no-op, not a free ethics tap.
  const next = stepOperatives(stepped);
  assert.equal(next.operatives[0].lastResult, 'No asylum inmate to treat.');
  assert.equal(next.ethicalScore, stepped.ethicalScore, 'no patient, no ethics');
}],
  ['W2-PSYCH-87-02 — care that leaves a patient whole and steady discharges them the same cycle', () => {
  const base = rich();
  const state: CampaignState = {
    ...base,
    alignment: { ...base.alignment, tyranny: 0 },
    asylumInmates: [asylumRow({ id: 'inmate_edge', name: 'Milo', psyche: 70, psychState: 'steady' })],
  };
  const spawned = spawnOperative(state, 'psychiatrist');
  assert.equal(spawned.ok, true, spawned.message);
  const stepped = stepOperatives(spawned.state);

  assert.equal(stepped.asylumInmates.length, 0, '70 + 30 = 100, steady — the patient is discharged at once');
  assert.equal(
    stepped.deeds.filter((d) => d.note === 'Rehabilitated Milo by care.').length,
    1,
    'the care itself is recorded'
  );
  assert.equal(
    stepped.deeds.filter((d) => d.note === 'Discharged Milo from the Insane Asylum.').length,
    1,
    'and so is the discharge'
  );

  // A psyche-100 patient who is not steady is still not whole: care steadies
  // them (100 + 30 clamps to 100) and the same cycle discharges them.
  const unsteady: CampaignState = {
    ...base,
    alignment: { ...base.alignment, tyranny: 0 },
    asylumInmates: [asylumRow({ id: 'inmate_feral', name: 'Titus', psyche: 100, psychState: 'feral' })],
  };
  const spawnedUnsteady = spawnOperative(unsteady, 'psychiatrist');
  assert.equal(spawnedUnsteady.ok, true, spawnedUnsteady.message);
  const steppedUnsteady = stepOperatives(spawnedUnsteady.state);
  assert.equal(steppedUnsteady.asylumInmates.length, 0, 'the unsteady patient is cared steady, then discharged');
  assert.equal(
    steppedUnsteady.deeds.filter((d) => d.note === 'Rehabilitated Titus by care.').length,
    1,
    'the unsteady 100 patient is treated, not discharged unsteady'
  );
}],
  ['Wave 99 — a Zersetzer stepped after a manual rival strike in the same cycle pays nothing', () => {
  const baseCampaign = rich();
  const faction = baseCampaign.rivalFactions.find((f) => !f.disenfranchised)!;
  const spawned = spawnOperative({ ...baseCampaign, currentOfficeId: 'custos_umbrae' }, 'zersetzung').state;
  const manual = applyZersetzung(spawned, faction.id, 'rival_faction', 'simple_sabotage');
  assert.equal(manual.ok, true, manual.message);
  const before = manual.state;
  const snapshot = {
    dinarii: before.dinarii,
    shadow: before.alignment.shadow,
    schemes: before.stats.schemesExecuted,
    rivalSchemes: before.stats.rivalSchemesExecuted,
    records: before.zersetzungRecords?.length ?? 0,
    influence: before.rivalFactions.map((f) => f.influence),
    office: before.currentOfficeId,
  };
  const after = stepOperatives(before);
  assert.equal(after.dinarii, snapshot.dinarii, 'no second charge in the same cycle');
  assert.equal(after.alignment.shadow, snapshot.shadow);
  assert.equal(after.stats.schemesExecuted, snapshot.schemes);
  assert.equal(after.stats.rivalSchemesExecuted, snapshot.rivalSchemes);
  assert.equal(after.zersetzungRecords?.length ?? 0, snapshot.records);
  assert.deepEqual(after.rivalFactions.map((f) => f.influence), snapshot.influence);
  assert.equal(after.currentOfficeId, snapshot.office, 'the sovereign seat is restored');
  assert.match(after.operatives[0].lastResult, /already decomposed this cycle/);
  assert.equal(after.operatives[0].missionsRun, before.operatives[0].missionsRun + 1, 'only the operative bookkeeping advances');
  const stripped: CampaignState = { ...after, operatives: before.operatives };
  assert.deepEqual(stripped, before, 'nothing else changes');
  // Next cycle the same operative is free to act.
  const next = stepOperatives({ ...after, cycle: after.cycle + 1 });
  assert.equal(next.dinarii, after.dinarii - 65);
  assert.equal(next.stats.rivalSchemesExecuted, after.stats.rivalSchemesExecuted + 1);
}],
];
















const asylumRow = (over: Partial<AsylumInmate>): AsylumInmate => ({
  id: 'inmate_a',
  name: 'Livia',
  originKind: 'citizen',
  originId: 'cit_livia',
  psyche: 100,
  disorder: 'Melancholia',
  criminalRecord: 30,
  institutionalized: true,
  enslaved: false,
  tortured: false,
  committedCycle: 0,
  ...over,
});




test('operativeEngine.test.ts — 20 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'operativeEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

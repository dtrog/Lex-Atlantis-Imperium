import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  OPERATIVE_ARCHETYPES,
  dismissOperative,
  spawnOperative,
  stepOperatives,
} from './operativeEngine';
import type { CampaignState, DynastyHeir, Operative } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'logician' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const rich = (): CampaignState => ({ ...createInitialCampaign(PROFILE), dinarii: 5000 });

test('the player can spawn and dismiss doctrine operatives', () => {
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
});

test('operative ids continue after the highest existing id (no reload collision)', () => {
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
});

test('each spawned operative executes its role each cycle', () => {
  let state = rich();
  state = spawnOperative(state, 'saboteur').state;
  const before = state.nations.find((n) => n.stance !== 'allied' && n.stance !== 'subjugated')!;
  const stepped = stepOperatives(state);
  assert.equal(stepped.operatives[0].missionsRun, 1, 'the saboteur runs a mission');
  assert.ok(stepped.operatives[0].lastResult.length > 0);
  const after = stepped.nations.find((n) => n.id === before.id)!;
  assert.ok(after.stability < before.stability, 'the saboteur degrades the target');
});

test('the interrogator breaks prisoners; the psychiatrist follows conduct doctrine', () => {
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
});

test('a terror psychiatrist institutionalizes a broken heir exactly once', () => {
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
});

test('the interrogator operative embodies its office for gated techniques', () => {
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
});

test('the Zersetzer operative embodies the Custos Umbrae office', () => {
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
});

test('the psychiatrist operative assumes its office to torture an inmate and restores the seat', () => {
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
});

test('a terror psychiatrist removes a legacy duplicate heir without double-committing them', () => {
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
});

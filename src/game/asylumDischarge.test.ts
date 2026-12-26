// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { dischargeInmate, rehabilitateInmate } from './benevolenceEngine';
import { applyZersetzung } from './propagandaEngine';
import { spawnOperative, stepOperatives } from './operativeEngine';
import { psychStateOf, stateOf } from './officePractices';
import { arenaCallingSpectacleSubjects } from './arenaCallings';
import type { AsylumInmate, CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

function inmate(over: Partial<AsylumInmate>): AsylumInmate {
  return {
    id: 'inm1',
    name: 'Kael',
    originKind: 'heir',
    originId: 'heir_kael',
    psyche: 100,
    disorder: 'Paranoid delusions',
    criminalRecord: 40,
    institutionalized: true,
    enslaved: false,
    tortured: false,
    committedCycle: 1,
    ...over,
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['W2-PSYCH-01 — a steady, whole inmate is discharged and returns to the household as the same heir', () => {
  const base: CampaignState = { ...createInitialCampaign(PROFILE), dynasty: { ...createInitialCampaign(PROFILE).dynasty, heirs: [] } };
  const withInmate: CampaignState = { ...base, asylumInmates: [inmate({})] };

  const res = dischargeInmate(withInmate, 'inm1');
  assert.equal(res.ok, true, res.message);
  assert.equal(res.state.asylumInmates.length, 0, 'the ward row is gone');
  assert.equal(
    res.state.asylumInmates.some((i) => i.originId === 'heir_kael'),
    false,
    'no asylumInmates row with that originId remains'
  );

  const returned = res.state.dynasty.heirs.find((h) => h.id === 'heir_kael');
  assert.ok(returned, 'the heir is back in the dynasty roster with the same id');
  assert.equal(returned.psychState, 'steady');
  assert.equal(returned.psyche, 100);
  assert.equal(returned.disorder, null);
  assert.equal(returned.name, 'Kael');
  assert.equal(withInmate.asylumInmates.length, 1, 'input state is untouched');

  // The next reading of the person is steady as well.
  assert.equal(psychStateOf(returned.psychState), 'steady');
  assert.ok(res.state.deeds.some((d) => d.kind === 'mercy'), 'a discharge is a mercy deed');
  assert.equal(res.state.markusBriefing, res.message);
  assert.match(res.message, /steady and whole/i);

  // The Psychiatrist's arena spectacle list no longer offers the discharged patient.
  const withCompany: CampaignState = {
    ...base,
    asylumInmates: [inmate({}), inmate({ id: 'inm2', name: 'Mira', originId: 'heir_mira', psyche: 40 })],
  };
  const before = arenaCallingSpectacleSubjects(withCompany, 'psychiatrist').map((s) => s.id);
  assert.deepEqual(before, ['inm1', 'inm2']);
  const after = dischargeInmate(withCompany, 'inm1').state;
  assert.deepEqual(
    arenaCallingSpectacleSubjects(after, 'psychiatrist').map((s) => s.id),
    ['inm2'],
    'the spectacle list is derived from asylumInmates and drops the discharged id'
  );
}],
  ['W2-PSYCH-01 — below the band and enslaved inmates are refused with the state untouched', () => {
  const base = createInitialCampaign(PROFILE);
  const below: CampaignState = {
    ...base,
    asylumInmates: [inmate({ id: 'inm99', originId: 'heir_99', psyche: 99 })],
  };
  const refused = dischargeInmate(below, 'inm99');
  assert.equal(refused.ok, false);
  assert.equal(refused.state, below, 'refusal returns the same state');
  assert.match(refused.message, /psyche 99\/100/);
  assert.equal(refused.state.asylumInmates.length, 1);

  const owned: CampaignState = {
    ...base,
    asylumInmates: [inmate({ id: 'inm_owned', originId: 'heir_owned', enslaved: true })],
  };
  const ownedRefused = dischargeInmate(owned, 'inm_owned');
  assert.equal(ownedRefused.ok, false);
  assert.equal(ownedRefused.state, owned, 'refusal returns the same state');
  assert.match(ownedRefused.message, /enslaved/);
  assert.equal(ownedRefused.state.asylumInmates.length, 1);

  // A condition that is not steady is refused too, even at full psyche.
  const feral: CampaignState = {
    ...base,
    asylumInmates: [inmate({ id: 'inm_feral', originId: 'heir_feral', psychState: 'feral' })],
  };
  const feralRefused = dischargeInmate(feral, 'inm_feral');
  assert.equal(feralRefused.ok, false);
  assert.equal(feralRefused.state, feral);
  assert.match(feralRefused.message, /not steady/);

  assert.equal(dischargeInmate(base, 'ghost').ok, false);
}],
  ['W2-PSYCH-01 — a legacy save with no psychState reads steady and discharges', () => {
  const base = createInitialCampaign(PROFILE);
  const legacy: CampaignState = {
    ...base,
    asylumInmates: [inmate({ id: 'inm_legacy', originId: 'heir_legacy' })],
  };
  assert.equal(legacy.asylumInmates[0].psychState, undefined, 'legacy record carries no psychState');
  assert.equal(stateOf(legacy, 'inm_legacy'), 'steady', 'a missing psychState reads as steady');

  const res = dischargeInmate(legacy, 'inm_legacy');
  assert.equal(res.ok, true, res.message);
  const returned = res.state.dynasty.heirs.find((h) => h.id === 'heir_legacy');
  assert.ok(returned);
  assert.equal(returned.psychState, 'steady');
}],
  ['W2-PSYCH-01 — citizens and spouses return to their own roster, not to somebody else’s', () => {
  const base = createInitialCampaign(PROFILE);
  const citizenInmate: CampaignState = {
    ...base,
    asylumInmates: [inmate({ id: 'inm_cit', name: 'Mira', originKind: 'citizen', originId: 'agent_mira' })],
  };
  const citizen = dischargeInmate(citizenInmate, 'inm_cit');
  assert.equal(citizen.ok, true, citizen.message);
  const agent = citizen.state.autonomousAgents.find((a) => a.id === 'agent_mira');
  assert.ok(agent, 'the citizen re-enters autonomousAgents under the same id');
  assert.equal(agent.psychState, 'steady');
  assert.equal(agent.psyche, 100);
  assert.equal(citizen.state.asylumInmates.length, 0);
  assert.equal(dischargeInmate(citizen.state, 'inm_cit').ok, false);

  const spouseAgentId = base.dynasty.spouseAgentId;
  if (spouseAgentId) {
    const spouseInmate: CampaignState = {
      ...base,
      spouseState: base.spouseState ? { ...base.spouseState, committedToAsylum: true } : base.spouseState,
      asylumInmates: [inmate({ id: 'inm_sp', name: 'Livia', originKind: 'spouse', originId: spouseAgentId })],
    };
    const spouse = dischargeInmate(spouseInmate, 'inm_sp');
    assert.equal(spouse.ok, true, spouse.message);
    assert.equal(spouse.state.spouseState?.committedToAsylum, false, 'the spouse is no longer committed to the ward');
    assert.equal(spouse.state.spouseState?.psychState, 'steady');
    assert.equal(spouse.state.asylumInmates.length, 0);
    assert.equal(spouse.state.dynasty.heirs.length, base.dynasty.heirs.length, 'no stray heir is created for a spouse');
  }
}],
  ['W2-PSYCH-87-01 — the same heir walks out: the full record survives admission, care and discharge', () => {
  const base = createInitialCampaign(PROFILE);
  const seededHeir: DynastyHeir = {
    id: 'heir_snapshot',
    name: 'Aurelius Corvus',
    gender: 'male',
    stats: {
      might: 19,
      agility: 11,
      intellect: 13,
      charisma: 9,
      cunning: 7,
      resilience: 12,
      luck: 8,
    },
    generation: 2,
    bornCycle: 4,
    ageCycles: 14,
    parentSpouseName: 'Livia Corvus',
    inheritedTraitIds: ['iron_blooded', 'silver_tongued'],
    potentialStats: { might: 22, charisma: 15 },
    doctrineFocus: 'Martial',
    isDesignatedHeir: true,
    tutoringLevel: 2,
    affinity: 62,
    politicalStance: 'Civic Reform',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
    persona: 'A disciplined young hawk who quotes the Lex from memory.',
    history: 'Raised in the shadow of the Curia.',
    combatXp: 80,
    combatLevel: 4,
    alcoholism: 12,
    drugAddiction: 4,
    madchen: { enrolled: true, trainingCycles: 5, graduated: true },
  };

  let state: CampaignState = {
    ...base,
    cycle: 12,
    dinarii: 5000,
    currentOfficeId: 'custos_umbrae',
    dynasty: { ...base.dynasty, heirs: [seededHeir] },
  };
  assert.equal(state.asylumInmates.length, 0);

  // The real collapse path: Zersetzung takes the heir's psyche to zero and
  // commits them to the ward, removing them from the dynasty roster.
  let preCollapse = seededHeir;
  let strikes = 0;
  while (state.dynasty.heirs.some((h) => h.id === seededHeir.id) && strikes < 20) {
    const current = state.dynasty.heirs.find((h) => h.id === seededHeir.id)!;
    assert.ok((current.psyche ?? 100) > 0, 'the roster heir is still standing before the next strike');
    preCollapse = current;
    const hit = applyZersetzung(state, seededHeir.id, 'heir', 'time_is_a_circle');
    assert.equal(hit.ok, true, hit.message);
    state = hit.state;
    strikes += 1;
    // Wave 149 — the shared twice-a-cycle cap sends the rest of the collapse
    // to the next cycles instead of one afternoon.
    if (strikes % 2 === 0) state = { ...state, cycle: state.cycle + 1 };
  }
  assert.ok(strikes > 0);
  assert.equal(state.asylumInmates.length, 1, 'exactly one asylumInmates row');
  assert.equal(state.dynasty.heirs.length, 0, 'no roster heir remains after the collapse');
  const row = state.asylumInmates[0];
  assert.equal(row.originKind, 'heir');
  assert.equal(row.originId, seededHeir.id);
  assert.equal(row.psyche, 0);
  assert.deepEqual(row.heirSnapshot, preCollapse, 'the snapshot is the pre-collapse record, untouched');

  // Care ×4: 0 → 30 → 60 → 90 → 100, once per cycle, steady at the end.
  for (let i = 0; i < 4; i++) {
    state = { ...state, cycle: state.cycle + 1 };
    const care = rehabilitateInmate(state, row.id);
    assert.equal(care.ok, true, care.message);
    state = care.state;
  }
  assert.equal(state.asylumInmates.length, 1);
  assert.equal(state.asylumInmates[0].psyche, 100);
  assert.equal(state.asylumInmates[0].psychState, 'steady');

  const res = dischargeInmate(state, row.id);
  assert.equal(res.ok, true, res.message);
  assert.equal(res.state.asylumInmates.length, 0);
  const returned = res.state.dynasty.heirs.find((h) => h.id === seededHeir.id);
  assert.ok(returned, 'the heir is back on the roster under the same id');
  assert.equal(res.state.dynasty.heirs.length, 1, 'no duplicate heir is minted');
  assert.equal(returned.psyche, 100);
  assert.equal(returned.disorder, null);
  assert.equal(returned.psychState, 'steady');

  // The identity fields the ward used to lose come back exactly as seeded.
  for (const key of [
    'gender',
    'ageCycles',
    'stats',
    'inheritedTraitIds',
    'persona',
    'combatXp',
    'madchen',
    'isDesignatedHeir',
  ] as const) {
    assert.deepEqual(returned[key], seededHeir[key], `${key} survives admission → care → discharge`);
  }
  assert.equal(returned.alcoholism, seededHeir.alcoholism, 'known habits survive');
  assert.equal(returned.drugAddiction, seededHeir.drugAddiction);

  // And the whole pre-collapse record is restored — only the condition is cured.
  const withoutCondition = (h: DynastyHeir) => {
    const rest: Partial<DynastyHeir> = { ...h };
    delete rest.psyche;
    delete rest.disorder;
    delete rest.psychState;
    return rest;
  };
  assert.deepEqual(withoutCondition(returned), withoutCondition(preCollapse));
}],
  ['W2-PSYCH-87-01 — an inmate with no heirSnapshot keeps the legacy minimal rebuild', () => {
  const base = createInitialCampaign(PROFILE);
  const legacy: CampaignState = {
    ...base,
    cycle: 20,
    asylumInmates: [
      inmate({
        id: 'inm_no_snapshot',
        name: 'Legacy Kael',
        originId: 'heir_no_snapshot',
        disorder: 'Mental breakdown',
        psyche: 100,
      }),
    ],
  };
  assert.equal(legacy.asylumInmates[0].heirSnapshot, undefined);

  const res = dischargeInmate(legacy, 'inm_no_snapshot');
  assert.equal(res.ok, true, res.message);
  const rebuilt = res.state.dynasty.heirs.find((h) => h.id === 'heir_no_snapshot');
  assert.ok(rebuilt);
  assert.equal(rebuilt.gender, 'female');
  assert.equal(rebuilt.ageCycles, 1);
  assert.deepEqual(rebuilt.stats, {
    might: 6,
    agility: 6,
    intellect: 7,
    charisma: 7,
    cunning: 6,
    resilience: 6,
    luck: 6,
  });
  assert.deepEqual(rebuilt.inheritedTraitIds, []);
  assert.equal(rebuilt.isDesignatedHeir, true);
  assert.equal(rebuilt.psyche, 100);
  assert.equal(rebuilt.disorder, null);
  assert.equal(rebuilt.psychState, 'steady');
  assert.equal(rebuilt.persona, undefined, 'the legacy rebuild invents no persona');
  assert.equal(rebuilt.combatXp, undefined);
  assert.equal(rebuilt.madchen, undefined);
}],
  ['W2-PSYCH-87-01 — the Psychiatrist operative collapse also carries the heir snapshot', () => {
  const base = createInitialCampaign(PROFILE);
  const heir: DynastyHeir = {
    id: 'heir_operative_snapshot',
    name: 'Brutus Minor',
    gender: 'male',
    stats: { might: 13, agility: 8, intellect: 9, charisma: 7, cunning: 6, resilience: 10, luck: 5 },
    generation: 2,
    bornCycle: 2,
    ageCycles: 9,
    parentSpouseName: 'Livia',
    inheritedTraitIds: ['iron_blooded'],
    potentialStats: { might: 15 },
    doctrineFocus: 'Martial',
    isDesignatedHeir: true,
    tutoringLevel: 1,
    affinity: 10,
    politicalStance: 'Iron Tyranny',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
    persona: 'A blunt boy with a soldier’s habits.',
    combatXp: 35,
    alcoholism: 3,
    madchen: { enrolled: false, trainingCycles: 0, graduated: false },
    psyche: 10,
  };
  let state: CampaignState = {
    ...base,
    dinarii: 5000,
    alignment: { ...base.alignment, tyranny: 40 },
    dynasty: { ...base.dynasty, heirs: [heir] },
  };
  state = spawnOperative(state, 'psychiatrist').state;
  state = stepOperatives(state);

  assert.equal(state.dynasty.heirs.length, 0, 'the broken heir leaves the roster');
  assert.equal(state.asylumInmates.length, 1, 'the operative commits one inmate');
  assert.deepEqual(state.asylumInmates[0].heirSnapshot, heir, 'the operative inmate carries the pre-collapse record');
}],
];







test('asylumDischarge.test.ts — 7 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'asylumDischarge.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

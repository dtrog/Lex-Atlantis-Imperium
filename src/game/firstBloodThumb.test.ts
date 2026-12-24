// @consolidated-by scripts/consolidate-tests.mjs
/**
 * W2-RED-91-01 — the first-blood Thumb is truthful.
 *
 * On a victorious Mädchen bout against the male Unterkind, ONLY a `slay`
 * verdict may remove him from `campaign.unterkind`, queue remains and write
 * the execution deed. A spare, a humiliation and a missing verdict leave him
 * on the roll and write neither remains nor a killing deed — while the
 * victory itself still seals First Blood.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign, applyCombatOutcome } from './strategyEngine';
import { buildCombatOutcome, createCombatEncounter } from './combatEngine';
import { madchenBloodRiteRecord } from './madchenBloodRites';
import type { CampaignState, DynastyHeir, SpectacleVerdict } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const GIRL_ID = 'heir_blade';
const GIRL_NAME = 'Sexta Vex';

function heir(overrides: Partial<DynastyHeir> = {}): DynastyHeir {
  return {
    id: GIRL_ID,
    name: GIRL_NAME,
    gender: 'female',
    stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 4, resilience: 5 },
    generation: 2,
    bornCycle: 0,
    ageCycles: 4,
    parentSpouseName: 'Livia Vex',
    inheritedTraitIds: [],
    potentialStats: {},
    doctrineFocus: 'Martial',
    isDesignatedHeir: false,
    tutoringLevel: 0,
    affinity: 40,
    politicalStance: 'Civic Reform',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
    psyche: 100,
    madchen: { enrolled: true, trainingCycles: 4, graduated: false },
    combatXp: 0,
    combatLevel: 1,
    ...overrides,
  };
}

function fresh(overrides: Partial<CampaignState> = {}): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return { ...base, dinarii: 1000, dynasty: { ...base.dynasty, heirs: [heir()] }, unterkind: [], ...overrides };
}

function maleUnterkind(id: string, name = `Branded Child ${id}`) {
  return { id, name, ageCycles: 5, brand: 'Unterkind' as const, gender: 'male' as const };
}

/** One real settlement of a victorious Mädchen Ludi bout, with the given Thumb (or none). */
function settleMadchenBout(
  campaign: CampaignState,
  victim: { id: string; name: string; gender: 'male' },
  verdict: SpectacleVerdict | undefined
): CampaignState {
  const state = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: {
      category: 'unterkind_practice',
      fighter: { kind: 'madchen', id: GIRL_ID, name: GIRL_NAME, heirId: GIRL_ID },
      victim: { kind: 'unterkind', id: victim.id, name: victim.name, gender: victim.gender },
    },
  });
  assert.equal(state.units.find((u) => u.id === 'enemy_bout_unterkind')?.gender, 'male');
  const won: typeof state = {
    ...state,
    phase: 'victory' as const,
    ...(verdict === undefined ? {} : { spectacleVerdict: verdict }),
  };
  const outcome = buildCombatOutcome(won, campaign);
  assert.equal(outcome.victory, true, 'the seeded outcome is a victory');
  assert.equal(outcome.spectacleVerdict, verdict, 'the chosen Thumb reaches settlement unchanged');
  return applyCombatOutcome(campaign, outcome);
}

const VICTIM = maleUnterkind('blood_male_thumb');

const MATRIX: Array<{ verdict: SpectacleVerdict | undefined; label: string; kills: boolean }> = [
  { verdict: 'spare', label: 'spare', kills: false },
  { verdict: 'humiliate', label: 'humiliate', kills: false },
  { verdict: undefined, label: 'missing verdict', kills: false },
  { verdict: 'slay', label: 'slay', kills: true },
];

// The four First Blood Thumb matrix rows are separate named cases; the body runs once per row.
const runMatrixRow = (row: (typeof MATRIX)[number]) => (): void => {
  const before = fresh({ unterkind: [VICTIM] });
  const after = settleMadchenBout(before, VICTIM, row.verdict);
  const girl = after.dynasty.heirs[0];
  const record = madchenBloodRiteRecord(girl);

  // First Blood seals on every victory, whatever the Thumb.
  assert.equal(girl.madchen?.firstBloodCycle, before.cycle, 'First Blood seals on the victory');
  assert.equal(record.completed, 1, 'First Blood is the first sealed blood');
  assert.equal(record.fatalities, row.verdict === 'slay' ? 1 : 0, 'fatalities tick only for slay');
  assert.equal(record.humiliations, row.verdict === 'humiliate' ? 1 : 0, 'humiliations tick only for humiliate');

  // Roster: only slay removes the male Unterkind from campaign.unterkind.
  const rosterIds = (after.unterkind ?? []).map((u) => u.id);
  if (row.kills) {
    assert.deepEqual(rosterIds, [], 'slay removes the male Unterkind from campaign.unterkind');
  } else {
    assert.deepEqual(rosterIds, [VICTIM.id], `${row.label} leaves the male Unterkind in campaign.unterkind`);
    assert.equal((after.unterkind ?? [])[0], (before.unterkind ?? [])[0], 'the roster entry itself is untouched');
  }

  // Remains: only slay queues a body for the Libitinarius.
  const remains = after.remains ?? [];
  if (row.kills) {
    assert.equal(remains.length, 1, 'slay queues exactly one remains record at settlement');
    assert.equal(remains[0].name, VICTIM.name);
    assert.match(remains[0].cause, /first kill on the sand/i);
  } else {
    assert.deepEqual(remains, [], `${row.label} leaves no remains`);
  }

  // Deed: only slay writes the execution kill deed.
  const deeds = after.deeds ?? [];
  if (row.kills) {
    const executions = deeds.filter((d) => d.kind === 'execution');
    assert.equal(executions.length, 1, 'slay writes one execution deed');
    assert.match(executions[0].note, new RegExp(`took her first kill — ${VICTIM.name} died on the sand`));
    assert.equal(deeds.length, 1, 'slay writes no other deed in this settlement');
  } else {
    assert.deepEqual(deeds, [], `${row.label} writes no kill deed`);
  }

  // Briefing: a non-lethal Thumb must never claim a kill.
  if (row.kills) {
    assert.match(after.markusBriefing, /took her first kill — .* lies on the sand/i);
    assert.match(after.markusBriefing, /First Blood is sealed/i);
  } else {
    assert.doesNotMatch(after.markusBriefing, /kill|died|lies on the sand/i, `${row.label} briefing claims no kill`);
    assert.match(after.markusBriefing, /seals First Blood against the male Unterkind|First Blood is sealed/i);
    if (row.verdict === 'humiliate') assert.match(after.markusBriefing, /no blood is spilled/i);
    else assert.match(after.markusBriefing, /lives/i);
    if (row.verdict === 'spare') assert.match(after.markusBriefing, /spared/i);
    if (row.verdict === undefined) assert.match(after.markusBriefing, /no Thumb is given/i);
  }

  // The purse and the fighter XP still pay on every victory.
  assert.ok((girl.combatXp ?? 0) > 0, 'the Mädchen still earns combat XP on a non-lethal win');
  assert.ok(after.dinarii > before.dinarii, 'the purse still pays on a non-lethal win');
};

const CASES: Array<[caseName: string, run: () => void]> = [
  ['first-blood settlement — spare: leaves the boy alive with no remains and no kill deed', runMatrixRow(MATRIX[0])],
  ['first-blood settlement — humiliate: leaves the boy alive with no remains and no kill deed', runMatrixRow(MATRIX[1])],
  ['first-blood settlement — missing verdict: leaves the boy alive with no remains and no kill deed', runMatrixRow(MATRIX[2])],
  ['first-blood settlement — slay: kills, queues remains and writes the execution deed', runMatrixRow(MATRIX[3])],
  ['a spare or humiliation after a first kill adds no second remains, deed or fatality', () => {
  const firstVictim = maleUnterkind('blood_male_1');
  let state = fresh({ unterkind: [firstVictim] });
  state = settleMadchenBout(state, firstVictim, 'slay');
  assert.deepEqual((state.unterkind ?? []).map((u) => u.id), [], 'slay removes the first victim');
  assert.equal((state.remains ?? []).length, 1, 'the first kill leaves one body');
  assert.equal((state.deeds ?? []).length, 1, 'the first kill leaves one execution deed');

  const secondVictim = maleUnterkind('blood_male_2');
  state = { ...state, unterkind: [secondVictim] };
  state = settleMadchenBout(state, secondVictim, 'spare');
  assert.deepEqual((state.unterkind ?? []).map((u) => u.id), [secondVictim.id], 'the spared boy stays on the roll');
  assert.equal((state.remains ?? []).length, 1, 'no remains are added for the spare');
  assert.equal((state.deeds ?? []).length, 1, 'no second deed is added for the spare');
  const girl = state.dynasty.heirs[0];
  assert.equal(madchenBloodRiteRecord(girl).fatalities, 1, 'the spare adds no fatality');
  assert.equal(madchenBloodRiteRecord(girl).humiliations, 0, 'the spare adds no humiliation');
  assert.doesNotMatch(state.markusBriefing, /another kill|died on the sand/i, 'the spare is never called a kill');

  const thirdVictim = maleUnterkind('blood_male_3');
  state = { ...state, unterkind: [...(state.unterkind ?? []), thirdVictim] };
  state = settleMadchenBout(state, thirdVictim, 'humiliate');
  assert.deepEqual(
    (state.unterkind ?? []).map((u) => u.id),
    [secondVictim.id, thirdVictim.id],
    'the humiliated boy stays on the roll beside the spared one'
  );
  assert.equal((state.remains ?? []).length, 1, 'no remains are added for the humiliation');
  assert.equal((state.deeds ?? []).length, 1, 'no execution deed is added for the humiliation');
  const afterHumiliation = state.dynasty.heirs[0];
  assert.equal(madchenBloodRiteRecord(afterHumiliation).fatalities, 1, 'the humiliation adds no fatality');
  assert.equal(madchenBloodRiteRecord(afterHumiliation).humiliations, 1, 'the humiliation ticks humiliations');
}],
  ['slay still records the kill when the victim is the arena fallback and never sat on the orphanage roll', () => {
  const fallback = maleUnterkind('arena_unterkind_orphan', 'Unterkind Orphan');
  const before = fresh({ unterkind: [] });
  const after = settleMadchenBout(before, fallback, 'slay');
  assert.deepEqual(after.unterkind ?? [], [], 'the empty roll stays empty');
  assert.equal((after.remains ?? []).length, 1, 'the fallback victim still queues remains');
  assert.equal((after.remains ?? [])[0].name, 'Unterkind Orphan');
  assert.equal((after.deeds ?? []).filter((d) => d.kind === 'execution').length, 1, 'and the kill deed is written');
  assert.equal(after.dynasty.heirs[0].madchen?.firstBloodCycle, before.cycle, 'First Blood seals');

  const spared = settleMadchenBout(before, fallback, 'spare');
  assert.deepEqual(spared.unterkind ?? [], [], 'the empty roll is unchanged by a spare');
  assert.deepEqual(spared.remains ?? [], [], 'the fallback victim queues no remains on a spare');
  assert.deepEqual(spared.deeds ?? [], [], 'and writes no kill deed');
  assert.equal(spared.dynasty.heirs[0].madchen?.firstBloodCycle, before.cycle, 'First Blood still seals on the spare');
}],
];

test('firstBloodThumb.test.ts — 6 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'firstBloodThumb.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

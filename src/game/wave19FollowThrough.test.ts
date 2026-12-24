// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { applySubjectPsychologyToEncounter, officePracticeView } from './officePractices';
import { enslaveInmate } from './psychwarEngine';
import type { AsylumInmate, CampaignState, CombatState, RemainsRecord } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

function withRemains(remains: RemainsRecord[]): CampaignState {
  return { ...createInitialCampaign(PROFILE), remains };
}

function inmate(overrides: Partial<AsylumInmate> = {}): AsylumInmate {
  return {
    id: 'inmate_w19',
    name: 'Titus the Broken',
    originKind: 'citizen',
    originId: 'agent_w19',
    psyche: 30,
    disorder: 'Mental breakdown',
    criminalRecord: 20,
    institutionalized: true,
    enslaved: false,
    tortured: false,
    committedCycle: 1,
    ...overrides,
  };
}

function torturerWith(...inmates: AsylumInmate[]): CampaignState {
  return {
    ...createInitialCampaign(PROFILE),
    currentOfficeId: 'torturer',
    asylumInmates: inmates,
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Libitinarius practice subjects carry remains kind, cause and cycle (Wave 19)', () => {
  const view = officePracticeView(
    withRemains([
      {
        id: 'rem_slave',
        name: 'Dacian',
        kind: 'slave',
        cause: 'Fell on the sand',
        cycle: 1,
        location: 'Amphitheatrum',
      },
      { id: 'rem_heir', name: 'Aulus', kind: 'heir', cause: 'Fever', cycle: 3, location: 'Domus' },
      { id: 'rem_spouse', name: 'Livia', kind: 'spouse', cause: 'Poison', cycle: 4, location: 'Domus' },
    ]),
    'libitinarius'
  );

  assert.equal(view.targetLabel, 'Remains awaiting the rites', 'the target label is unchanged');
  assert.deepEqual(
    view.subjects.map((subject) => ({ id: subject.id, name: subject.name, detail: subject.detail })),
    [
      {
        id: 'rem_slave',
        name: 'Dacian',
        detail: 'awaiting the rites · Slave · Fell on the sand · cycle 1',
      },
      { id: 'rem_heir', name: 'Aulus', detail: 'awaiting the rites · Heir · Fever · cycle 3' },
      { id: 'rem_spouse', name: 'Livia', detail: 'awaiting the rites · Spouse · Poison · cycle 4' },
    ]
  );
}],
  ['damaged remains records fall back to a readable cause and cycle', () => {
  const view = officePracticeView(
    withRemains([
      { id: 'rem_bad', name: '', kind: 'other', cause: '', cycle: Number.NaN, location: '' },
    ]),
    'libitinarius'
  );
  assert.equal(view.subjects[0].detail, 'awaiting the rites · Other · cause unknown · cycle 0');
}],
  ['enslaving a feral inmate carries the psych state onto the slave and steadies the record', () => {
  const source = inmate({ psychState: 'feral' });
  const before = torturerWith(source);

  const result = enslaveInmate(before, source.id);
  assert.equal(result.ok, true, result.message);

  const slaveId = `slave_asylum_${source.id}`;
  const slave = result.state.slaves.find((s) => s.id === slaveId);
  assert.ok(slave, 'the new slave exists');
  assert.equal(slave.psychState, 'feral', 'arena conditioning travels with the person');
  const enslavedRecord = result.state.asylumInmates.find((i) => i.id === source.id);
  assert.equal(enslavedRecord?.enslaved, true);
  assert.equal(enslavedRecord?.psychState, 'steady', 'the asylum record is no longer feral');
  assert.equal(before.asylumInmates[0].psychState, 'feral', 'the input campaign is not mutated');

  // The new slave's feral state applies to their arena unit via the helper.
  const combat = {
    units: [
      { id: `slave_${slaveId}`, faction: 'player', hp: 50, maxHp: 100, attack: 20, shield: 2 },
      { id: 'ally_bystander', faction: 'player', hp: 50, maxHp: 100, attack: 20, shield: 2 },
    ],
  } as unknown as CombatState;
  const boosted = applySubjectPsychologyToEncounter(combat, result.state, slaveId);
  const fighter = boosted.units.find((u) => u.id === `slave_${slaveId}`);
  assert.ok(fighter, 'the slave unit is present');
  assert.equal(fighter.attack, 23, 'Feral adds max(2, round(attack × 0.15))');
  assert.equal(fighter.maxHp, 90, 'Feral removes max(1, round(maxHp × 0.10))');
  assert.equal(fighter.hp, 50, 'current hp is kept when it fits the reduced maximum');
  assert.equal(boosted.units.find((u) => u.id === 'ally_bystander')?.attack, 20, 'other units are untouched');

  // Ludi Asyli / Supplicium still field an enslaved inmate by the original
  // inmate id; the helper must follow the condition onto the slave twin.
  const asylumCombat = {
    units: [
      { id: `ally_bout_${source.id}`, faction: 'player', hp: 50, maxHp: 100, attack: 20, shield: 2 },
    ],
  } as unknown as CombatState;
  const asylumBoosted = applySubjectPsychologyToEncounter(asylumCombat, result.state, source.id);
  assert.equal(
    asylumBoosted.units[0].attack,
    23,
    'the enslaved inmate preserves their Feral condition when fielded by the asylum path'
  );
}],
  ['enslaving an inmate with no psych state omits the field; an explicit steady state travels', () => {
  const unset = inmate({ id: 'inmate_unset' });
  const unsetResult = enslaveInmate(torturerWith(unset), unset.id);
  assert.equal(unsetResult.ok, true, unsetResult.message);
  const unsetSlave = unsetResult.state.slaves.find((s) => s.id === `slave_asylum_${unset.id}`);
  assert.ok(unsetSlave, 'the new slave exists');
  assert.equal(
    Object.prototype.hasOwnProperty.call(unsetSlave, 'psychState'),
    false,
    'no pointless psychState field when the source never had one'
  );
  assert.equal(
    unsetResult.state.asylumInmates.find((i) => i.id === unset.id)?.psychState,
    'steady',
    'the source record is steadied'
  );

  const steady = inmate({ id: 'inmate_steady', psychState: 'steady' });
  const steadyResult = enslaveInmate(torturerWith(steady), steady.id);
  assert.equal(steadyResult.ok, true, steadyResult.message);
  assert.equal(
    steadyResult.state.slaves.find((s) => s.id === `slave_asylum_${steady.id}`)?.psychState,
    'steady',
    'an explicit steady state is carried over'
  );
}],
  ['legacy save: an enslaved feral inmate keeps Feral when the twin slave has no carried state yet', () => {
  const source = inmate({ id: 'legacy_inmate' });
  const base = enslaveInmate(torturerWith(source), source.id).state;
  assert.equal(
    base.slaves.find((s) => s.id === `slave_asylum_${source.id}`)?.psychState,
    undefined,
    'the old enslavement never copied the condition onto the slave'
  );
  const legacy = {
    ...base,
    asylumInmates: base.asylumInmates.map((i) =>
      i.id === source.id ? { ...i, psychState: 'feral' as const } : i
    ),
  };
  const combat = {
    units: [
      { id: `ally_bout_${source.id}`, faction: 'player', hp: 50, maxHp: 100, attack: 20, shield: 2 },
    ],
  } as unknown as CombatState;
  const boosted = applySubjectPsychologyToEncounter(combat, legacy, source.id);
  assert.equal(boosted.units[0].attack, 23, 'the legacy inmate still fights Feral');
}],
];





test('wave19FollowThrough.test.ts — 5 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'wave19FollowThrough.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

// @consolidated-by scripts/consolidate-tests.mjs
/**
 * W2-PSYCH-02 — Rehabilitate writes the twin.
 *
 * Wave 19 moved an enslaved inmate's arena condition onto the
 * `slave_asylum_<id>` twin, and `stateOf` follows that twin for the sand. Care
 * used to write only the asylum row: the toast promised steady while the
 * arena still fielded the old condition. Now the twin is steadied too, and the
 * care stamp lands on both records.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { rehabilitateInmate } from './benevolenceEngine';
import { enslaveInmate } from './psychwarEngine';
import { stateOf } from './officePractices';
import { normalizeCampaign } from './saveSystem';
import type { AsylumInmate, CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

function inmate(over: Partial<AsylumInmate> = {}): AsylumInmate {
  return {
    id: 'inm_twin',
    name: 'Mad Livia',
    originKind: 'citizen',
    originId: 'agent_livia',
    psyche: 40,
    disorder: 'Paranoid delusions',
    criminalRecord: 50,
    institutionalized: true,
    enslaved: false,
    tortured: false,
    committedCycle: 1,
    psychState: 'feral',
    ...over,
  };
}

function torturerWith(row: AsylumInmate): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    progressionStage: 'hegemon',
    dominance: 45,
    currentOfficeId: 'torturer',
    asylumInmates: [row],
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['W2-PSYCH-02 — care on an enslaved inmate steadies the slave twin and stamps both records', () => {
  const owned = enslaveInmate(torturerWith(inmate()), 'inm_twin');
  assert.equal(owned.ok, true, owned.message);
  const base = owned.state;
  const twinId = 'slave_asylum_inm_twin';
  assert.equal(base.slaves.find((s) => s.id === twinId)?.psychState, 'feral');
  assert.equal(base.asylumInmates[0].enslaved, true);
  assert.equal(base.asylumInmates[0].psychState, 'steady');
  // Before the fix: the card read the twin (feral) while care wrote the row.
  assert.equal(stateOf(base, 'inm_twin'), 'feral');

  const cared = rehabilitateInmate(base, 'inm_twin');
  assert.equal(cared.ok, true, cared.message);
  assert.equal(stateOf(cared.state, 'inm_twin'), 'steady', 'the arena now reads steady');
  const twin = cared.state.slaves.find((s) => s.id === twinId);
  assert.equal(twin?.psychState, 'steady', 'the twin is steadied');
  assert.equal(twin?.lastCareCycle, base.cycle, 'the twin carries the care stamp');
  assert.equal(cared.state.asylumInmates[0].psyche, 70, 'psyche +30 still lands on the ward row');
  assert.equal(cared.state.asylumInmates[0].criminalRecord, 35, 'criminalRecord −15 still lands');
  assert.equal(cared.state.asylumInmates[0].lastCareCycle, base.cycle);
  assert.equal(cared.state.ethicalScore, base.ethicalScore + 2);
  assert.ok(cared.state.deeds.some((d) => d.kind === 'mercy'));
  assert.equal(base.slaves.find((s) => s.id === twinId)?.psychState, 'feral', 'input untouched');

  // The once-per-cycle cap holds for the twin path too.
  const repeat = rehabilitateInmate(cared.state, 'inm_twin');
  assert.equal(repeat.ok, false);
  assert.equal(repeat.state, cared.state);
  assert.equal(repeat.message, 'Already received care this cycle.');
  const nextCycle = rehabilitateInmate({ ...cared.state, cycle: base.cycle + 1 }, 'inm_twin');
  assert.equal(nextCycle.ok, true, 'the next cycle reopens care');
  assert.equal(nextCycle.state.slaves.find((s) => s.id === twinId)?.lastCareCycle, base.cycle + 1);

  // The stamp and the steady condition survive a save round-trip.
  const saved = normalizeCampaign(cared.state);
  assert.equal(saved.slaves.find((s) => s.id === twinId)?.psychState, 'steady');
  assert.equal(saved.slaves.find((s) => s.id === twinId)?.lastCareCycle, base.cycle);
  assert.equal(stateOf(saved, 'inm_twin'), 'steady');
}],
  ['W2-PSYCH-02 — an enslaved legacy twin with no carried state is steadied without inventing a state before care', () => {
  // Legacy saves: enslavement never copied the condition, so the twin has no
  // psychState field and stateOf falls back to the inmate's own (feral) value.
  const base = torturerWith(inmate({ enslaved: true }));
  const twinless: CampaignState = {
    ...base,
    slaves: [
      {
        id: 'slave_asylum_inm_twin',
        name: 'Mad Livia',
        gender: 'female',
        origin: 'Insane Asylum',
        capturedCycle: 1,
        stats: { might: 4, agility: 4, intellect: 4, charisma: 3, cunning: 4, resilience: 3 },
        working: false,
        health: 60,
        workRate: 30,
        rations: 'full',
      },
    ],
  };
  assert.equal(stateOf(twinless, 'inm_twin'), 'feral');
  const cared = rehabilitateInmate(twinless, 'inm_twin');
  assert.equal(cared.ok, true, cared.message);
  assert.equal(stateOf(cared.state, 'inm_twin'), 'steady');
  assert.equal(cared.state.slaves[0].psychState, 'steady');
  assert.equal(cared.state.slaves[0].lastCareCycle, twinless.cycle);
}],
];


test('asylumTwinCare.test.ts — 2 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'asylumTwinCare.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

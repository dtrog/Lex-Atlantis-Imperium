// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 82 — Asylum Isle dossier readback ("The ward reads back").
 *
 * The 3D world's Asylum and Medicus dossiers used to show only how many
 * inmates the ward held (or nothing about them at all). They must now name
 * the psychiatric states the live ward actually carries — only the non-zero
 * states — and follow a real Polity treatment into the next readback.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { performOfficePractice, psychWardTally, stateOf } from './officePractices';
import { createInitialCampaign } from './strategyEngine';
import type { AsylumInmate, CampaignState, Slave } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const inmate = (id: string, overrides: Partial<AsylumInmate> = {}): AsylumInmate => ({
  id,
  name: `Inmate ${id}`,
  originKind: 'citizen',
  originId: `cit_${id}`,
  psyche: 50,
  disorder: 'Asylum Melancholy',
  criminalRecord: 30,
  institutionalized: true,
  enslaved: false,
  tortured: false,
  committedCycle: 1,
  ...overrides,
});

const ward = (inmates: AsylumInmate[], overrides: Partial<CampaignState> = {}): CampaignState => ({
  ...createInitialCampaign(PROFILE),
  currentOfficeId: 'psychiatrist',
  dinarii: 100,
  cycle: 3,
  asylumInmates: inmates,
  ...overrides,
});

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Wave 82 — an empty ward shows no phantom states and keeps the standing dossier wording', () => {
  const tally = psychWardTally(ward([]));
  assert.equal(tally.held, 0);
  assert.deepEqual(tally.counts, { steady: 0, feral: 0, serene: 0, devout: 0, lucid: 0 });
  assert.equal(tally.summary, '');
  assert.equal(tally.asylumStatsLine, 'Inmates held: 0 · Panopticon ward · Medicus Animi on duty');
  assert.equal(
    tally.medicusStatsLine,
    'Medicus Animi · Catharsis / Aversion / Conditioning · Asylum Isle'
  );
}],
  ['Wave 82 — the tally names only non-zero states, altered minds first and steady last', () => {
  const tally = psychWardTally(
    ward([
      inmate('a', { psychState: 'steady' }),
      inmate('b', { psychState: 'feral' }),
      inmate('c', { psychState: 'serene' }),
    ])
  );
  assert.equal(tally.held, 3);
  assert.deepEqual(tally.counts, { steady: 1, feral: 1, serene: 1, devout: 0, lucid: 0 });
  assert.equal(tally.summary, 'feral 1 · serene 1 · steady 1');
  assert.equal(
    tally.asylumStatsLine,
    'Inmates held: 3 · feral 1 · serene 1 · steady 1 · Panopticon ward · Medicus Animi on duty'
  );
  assert.equal(tally.medicusStatsLine, 'Medicus Animi · 3 held · the sand reads: feral 1 · serene 1 · steady 1');
  assert.equal(tally.summary.includes('devout'), false, 'zero-count states are omitted');
  assert.equal(tally.summary.includes('lucid'), false, 'zero-count states are omitted');
}],
  ['Wave 82 — every present state appears once, in the shared PSYCH_STATES order', () => {
  const tally = psychWardTally(
    ward([
      inmate('s', { psychState: 'steady' }),
      inmate('l', { psychState: 'lucid' }),
      inmate('d', { psychState: 'devout' }),
      inmate('f', { psychState: 'feral' }),
      inmate('r', { psychState: 'serene' }),
    ])
  );
  assert.equal(tally.summary, 'feral 1 · serene 1 · devout 1 · lucid 1 · steady 1');
}],
  ['Wave 82 — an enslaved inmate is tallied by the twin condition the arena reads', () => {
  const campaign = ward(
    [inmate('i_twin', { enslaved: true, psychState: 'steady' })],
    {
      slaves: [
        { id: 'slave_asylum_i_twin', name: 'Inmate i_twin', psychState: 'feral' } as unknown as Slave,
      ],
    }
  );
  assert.equal(stateOf(campaign, 'i_twin'), 'feral');
  const tally = psychWardTally(campaign);
  assert.equal(tally.held, 1);
  assert.equal(tally.counts.feral, 1);
  assert.equal(tally.counts.steady, 0);
  assert.equal(tally.summary, 'feral 1');
}],
  ['Wave 82 — corrupt ward entries still count as held but read as steady', () => {
  const campaign = ward(
    [inmate('ok', { psychState: 'serene' }), null as unknown as AsylumInmate, {} as AsylumInmate]
  );
  const tally = psychWardTally(campaign);
  assert.equal(tally.held, 3, 'held stays the ward roll length, as the old count did');
  assert.equal(tally.counts.serene, 1);
  assert.equal(tally.counts.steady, 2);
  assert.equal(tally.summary, 'serene 1 · steady 2');
}],
  ['Wave 82 — a real Polity treatment changes what the dossiers read', () => {
  const before = ward(
    [inmate('i1', { psychState: 'steady' }), inmate('i2', { psychState: 'steady' })],
    { ethicalScore: 0 }
  );
  const beforeTally = psychWardTally(before);
  assert.equal(beforeTally.summary, 'steady 2');
  assert.equal(stateOf(before, 'i1'), 'steady');

  const result = performOfficePractice(before, 'psychiatrist', 'conditioning', 'i1');
  assert.equal(result.ok, true, result.message);
  assert.equal(result.state.ethicalScore, -2, 'Conditioning costs 2 ethics (unchanged rule)');
  assert.equal(stateOf(result.state, 'i1'), 'feral');
  assert.equal(stateOf(before, 'i1'), 'steady', 'the old campaign is left untouched');

  const afterTally = psychWardTally(result.state);
  assert.equal(afterTally.summary, 'feral 1 · steady 1');
  assert.equal(
    afterTally.asylumStatsLine,
    'Inmates held: 2 · feral 1 · steady 1 · Panopticon ward · Medicus Animi on duty'
  );
  assert.equal(afterTally.medicusStatsLine, 'Medicus Animi · 2 held · the sand reads: feral 1 · steady 1');
  assert.notEqual(afterTally.medicusStatsLine, beforeTally.medicusStatsLine);

  // Catharsis on the second patient next cycle: the tally follows the care as well.
  // (One practice per office per cycle is the existing rule — advance the cycle.)
  const nextCycle = { ...result.state, cycle: result.state.cycle + 1 };
  const cared = performOfficePractice(nextCycle, 'psychiatrist', 'catharsis', 'i2');
  assert.equal(cared.ok, true, cared.message);
  const caredTally = psychWardTally(cared.state);
  assert.equal(caredTally.summary, 'feral 1 · serene 1');
  assert.equal(caredTally.counts.steady, 0, 'no steady mind remains, so steady is not printed');
}],
  ['Wave 82 — the world dossiers render the tally and recompute with the campaign', async () => {
  const view = await readFile(
    new URL('../components/ImperiumWorld3DView.tsx', import.meta.url),
    'utf8'
  );
  for (const token of [
    "import { OFFICE_PRACTICE_IDS, officePracticeView } from '../game/officePractices';",
    "import { psychWardTally } from '../game/officePractices';",
    'statsLine: psychWardTally(campaign).asylumStatsLine,',
    'statsLine: psychWardTally(campaign).medicusStatsLine,',
    '}, [campaign, companionDef.codeName, heroPortrait, officeDef.title, civicRole, civicProgress, civicDuties]);',
  ]) {
    assert.ok(view.includes(token), `world view missing ${token}`);
  }
  assert.equal(
    view.includes('Inmates held: ${(campaign.asylumInmates ?? []).length}'),
    false,
    'the old count-only Asylum line is gone'
  );
  assert.equal(
    view.includes("'Medicus Animi · Catharsis / Aversion / Conditioning · Asylum Isle'"),
    false,
    'the old static Medicus line is gone'
  );
  // The Polity card and the tally share one label table (psychStateLabel wraps it).
  const engine = await readFile(new URL('./officePractices.ts', import.meta.url), 'utf8');
  assert.ok(engine.includes("PSYCH_STATE_LABELS[state].split(' — ')[0].toLowerCase()"), 'tally word comes from PSYCH_STATE_LABELS');
  assert.ok(engine.includes('export function psychWardTally(campaign: CampaignState): PsychWardTally'), 'pure helper exported next to stateOf');
}],
];







test('wardReadback.test.ts — 7 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'wardReadback.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

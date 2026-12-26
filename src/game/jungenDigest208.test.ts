// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 208 — the after-cycle digest names the severed bond.
 *
 * W2-PSY-206-01: when the shadow seizure archives a citizen, the digest
 * surfaces the severed bond ("The shadow took him: … — the Mirror has
 * archived the bond.") instead of leaving the player with only a darkness
 * delta. `jungenSeizureDigestNotes` reads the seizure chronicle entries for
 * the settled cycle; `buildCycleDigest` wires them into the notes.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign, advanceGlobalCycle } from './strategyEngine';
import { enrollInJungen, addJungenDarkness, jungenSeizureDigestNotes } from './jungenEngine';
import { buildCycleDigest, captureCycleSnapshot } from '../components/CycleLedgerDigest';
import type { CampaignState, DynastyHeir, PolityChronicleEntry } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const heir: DynastyHeir = {
  id: 'heir_j',
  name: 'Octavius Vex',
  gender: 'male',
  stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
  generation: 2,
  bornCycle: 1,
  ageCycles: 4,
  parentSpouseName: 'Livia Vex',
  inheritedTraitIds: [],
  potentialStats: {},
  doctrineFocus: 'Intrigue',
  isDesignatedHeir: false,
  tutoringLevel: 0,
  affinity: 40,
  politicalStance: 'Shadow Intrigue',
  autonomyMood: 'Harmonious',
  willingToJoinMission: true,
  psyche: 100,
};

const enrolled = (darkness: number): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  const withHeir = { ...base, dynasty: { ...base.dynasty, heirs: [heir] } };
  const res = enrollInJungen(withHeir, 'heir_j');
  assert.equal(res.ok, true, 'fixture enrolment succeeds');
  return addJungenDarkness(res.state, 'heir_j', darkness);
};

const seizureEntry = (cycle: number, headline: string): PolityChronicleEntry => ({
  id: 'jungen_seizure_' + cycle + '_heir_j',
  cycle,
  tick: 1,
  speakers: ['Octavius Vex'],
  kind: 'civic_life',
  headline,
  body: 'the body',
});

const CASES: Array<[string, () => void | Promise<void>]> = [
  ['jungenSeizureDigestNotes names only the settled-cycle seizure', () => {
    const base = createInitialCampaign(PROFILE);
    const state: CampaignState = {
      ...base,
      cycle: 2,
      polityChronicle: [
        seizureEntry(2, 'The shadow took him: Octavius Vex breaks Aurelia-VII'),
        seizureEntry(1, 'The shadow took him: Marcus Vex breaks a stranger'),
        { ...seizureEntry(2, 'A meeting of the council'), headline: 'A meeting of the council' },
      ],
    };
    const notes = jungenSeizureDigestNotes(state);
    assert.equal(notes.length, 1, 'only the cycle-2 seizure entry is named');
    assert.equal(notes[0], 'The shadow took him: Octavius Vex breaks Aurelia-VII — the Mirror has archived the bond.');
  }],
  ['buildCycleDigest surfaces the severed bond after a landed seizure', () => {
    const state = enrolled(85);
    const snapshot = captureCycleSnapshot(state);
    const next = advanceGlobalCycle(state);
    const digest = buildCycleDigest(snapshot, next);
    assert.ok(
      digest.notes.some((n) => n.startsWith('The shadow took him:') && n.includes('the Mirror has archived the bond.')),
      'the digest names the severed bond: ' + JSON.stringify(digest.notes)
    );
  }],
  ['a calm Junge below the ledge leaves the digest silent', () => {
    const calm = enrolled(40);
    const snapshot = captureCycleSnapshot(calm);
    const next = advanceGlobalCycle(calm);
    const digest = buildCycleDigest(snapshot, next);
    assert.ok(
      !digest.notes.some((n) => n.startsWith('The shadow took him:')),
      'a calm Junge produces no severed-bond note'
    );
  }],
];

test('jungenDigest208.test.ts — ' + CASES.length + ' cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const linesOut = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in jungenDigest208.test.ts:' + String.fromCharCode(10) + linesOut.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) }
  );
});

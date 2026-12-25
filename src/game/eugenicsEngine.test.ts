// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  chooseEugenicsTraits,
  enslaveUnfitHeir,
  isHeirFit,
  listUnfitHeirs,
  terminateUnfitHeir,
  terminateUnfitLineage,
} from './eugenicsEngine';
import { computeBrands } from './deedsEngine';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const makeHeir = (id: string, traits: DynastyHeir['inheritedTraitIds']): DynastyHeir => ({
  id,
  name: id,
  gender: 'male',
  stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
  generation: 2,
  bornCycle: 0,
  ageCycles: 5,
  parentSpouseName: 'Livia',
  inheritedTraitIds: traits,
  potentialStats: {},
  doctrineFocus: 'Martial',
  isDesignatedHeir: false,
  tutoringLevel: 0,
  affinity: 50,
  politicalStance: 'Iron Tyranny',
  autonomyMood: 'Harmonious',
  willingToJoinMission: false,
});

const withHeirs = (): CampaignState => {
  const state = createInitialCampaign(PROFILE);
  return {
    ...state,
    dinarii: 10000,
    dynasty: {
      ...state.dynasty,
      heirs: [
        makeHeir('heir_fit', ['iron_blooded', 'ruthless_machiavellian']),
        makeHeir('heir_unfit', ['benevolent_steward']),
      ],
    },
  };
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the trait standard decides which heirs fit the Imperium', () => {
  const state = withHeirs();
  const policy = { active: true, approvedTraits: ['iron_blooded'] as DynastyHeir['inheritedTraitIds'], rejectedTraits: ['benevolent_steward'] as DynastyHeir['inheritedTraitIds'] };

  const fitHeir = state.dynasty.heirs.find((h) => h.id === 'heir_fit')!;
  const unfitHeir = state.dynasty.heirs.find((h) => h.id === 'heir_unfit')!;
  assert.equal(isHeirFit(fitHeir, policy), true, 'iron-blooded heir fits');
  assert.equal(isHeirFit(unfitHeir, policy), false, 'benevolent heir is rejected');

  const evaluated = { ...state, eugenicsPolicy: policy };
  assert.deepEqual(listUnfitHeirs(evaluated).map((heir) => heir.id), ['heir_unfit']);
}],
  ['unfit heirs are terminated, enslaved, or purged', () => {
  let state = chooseEugenicsTraits(withHeirs(), ['iron_blooded'], ['benevolent_steward']);
  assert.deepEqual(listUnfitHeirs(state).map((heir) => heir.id), ['heir_unfit']);

  const terminated = terminateUnfitHeir(state, 'heir_unfit');
  assert.equal(terminated.ok, true);
  assert.equal(terminated.state.dynasty.heirs.some((h) => h.id === 'heir_unfit'), false);
  assert.ok(terminated.state.dinarii > state.dinarii, 'termination yields income');
  assert.ok(computeBrands(terminated.state).includes('Child Killer'), 'branded a Child Killer');
  assert.ok(
    (terminated.state.remains ?? []).some((r) => r.name === 'heir_unfit' && r.kind === 'heir'),
    'the terminated heir queues for the Libitinarius'
  );

  // Enslavement: convert to a slave + an organic power plant.
  let state2 = chooseEugenicsTraits(withHeirs(), ['iron_blooded'], ['benevolent_steward']);
  const enslaved = enslaveUnfitHeir(state2, 'heir_unfit');
  assert.equal(enslaved.ok, true);
  assert.equal(enslaved.state.slaves.some((s) => s.origin === 'Eternal Enslavement'), true);
  assert.equal(enslaved.state.powerPlants.some((p) => p.name === 'Organic Power Plant'), true);
  assert.ok(computeBrands(enslaved.state).includes('Eugenicist'), 'branded a Eugenicist');

  // Purge the remaining unfit lineage.
  let state3 = chooseEugenicsTraits(withHeirs(), ['iron_blooded'], ['benevolent_steward']);
  const purged = terminateUnfitLineage(state3);
  assert.equal(purged.ok, true);
  assert.equal(listUnfitHeirs(purged.state).length, 0);
  assert.ok(computeBrands(purged.state).includes('Familicide'), 'branded Familicide');
}],
  ['current policy is the only fitness verdict', () => {
  const initial = withHeirs();
  const policy = { active: true, approvedTraits: ['iron_blooded'] as DynastyHeir['inheritedTraitIds'], rejectedTraits: ['benevolent_steward'] as DynastyHeir['inheritedTraitIds'] };
  const governed: CampaignState = { ...initial, eugenicsPolicy: policy };
  assert.deepEqual(listUnfitHeirs(governed).map((heir) => heir.id), ['heir_unfit']);
  assert.equal(terminateUnfitHeir(governed, 'heir_unfit').ok, true, 'uncached heirs still receive the current verdict');

  const abolished: CampaignState = {
    ...initial,
    eugenicsPolicy: { ...policy, active: false },
  };
  assert.deepEqual(listUnfitHeirs(abolished), []);
  assert.equal(terminateUnfitHeir(abolished, 'heir_unfit').ok, false, 'abolished policy makes every heir fit');
}],
  ['the exact fitness rule: rejected disqualifies, approved requires a match, empty approved accepts', () => {
  const policy = (
    approved: DynastyHeir['inheritedTraitIds'],
    rejected: DynastyHeir['inheritedTraitIds']
  ) => ({ active: true as const, approvedTraits: approved, rejectedTraits: rejected });

  // A rejected trait disqualifies even when an approved trait is also present.
  assert.equal(
    isHeirFit(makeHeir('heir_both', ['iron_blooded', 'benevolent_steward']), policy(['iron_blooded'], ['benevolent_steward'])),
    false,
    'rejection wins over an approved match'
  );
  // With approved traits listed, the heir must carry at least one of them.
  assert.equal(isHeirFit(makeHeir('heir_other', ['shadow_fingered']), policy(['iron_blooded'], [])), false);
  assert.equal(isHeirFit(makeHeir('heir_match', ['iron_blooded']), policy(['iron_blooded'], [])), true);
  // With no approved traits, any non-rejected heir fits.
  assert.equal(isHeirFit(makeHeir('heir_clean', ['iron_blooded']), policy([], ['benevolent_steward'])), true);
  assert.equal(isHeirFit(makeHeir('heir_rejected', ['benevolent_steward']), policy([], ['benevolent_steward'])), false);

  // An abolished standard accepts everyone, including rejected blood.
  assert.equal(
    isHeirFit(makeHeir('heir_abolished', ['benevolent_steward']), { ...policy([], ['benevolent_steward']), active: false }),
    true
  );
  // A corrupt heir record with no trait array is treated as carrying no traits.
  const corrupt = { ...makeHeir('heir_corrupt', []), inheritedTraitIds: undefined as unknown as DynastyHeir['inheritedTraitIds'] };
  assert.equal(isHeirFit(corrupt, policy([], [])), true);
}],
  ['the Domus heir card renders FIT/UNFIT from isHeirFit and confirms UNFIT designation', () => {
  const polity = readFileSync(join(process.cwd(), 'src/components/PolityView.tsx'), 'utf8');
  assert.match(
    polity,
    /const heirFit = isHeirFit\(heir, campaign\.eugenicsPolicy\);/,
    'the heir card derives its verdict from the engine, not a copy'
  );
  assert.ok(polity.includes('data-testid="heir-trait-standard"'), 'the heir card carries a trait-standard verdict line');
  assert.match(polity, /\{heirFit \? 'FIT' : 'UNFIT'\}/, 'the heir card prints FIT or UNFIT');
  assert.ok(polity.includes("confirmLabel: 'Confirm UNFIT designation'"), 'UNFIT designation requires an explicit confirmation');
  assert.ok(polity.includes("confirmLabel: 'Confirm UNFIT ascension'"), 'UNFIT ascension requires an explicit confirmation');
}],
  ['the Eugenics doctrine §I states the Wave 88 birth rule', () => {
  const doc = readFileSync(join(process.cwd(), 'doctrine/eugenics-doctrine.md'), 'utf8');
  assert.match(doc, /Birth rule\.\*\* The Trait Standard/);
  assert.match(doc, /first approved trait in policy order replaces the second parent trait/);
}],
];






test('eugenicsEngine.test.ts — 6 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'eugenicsEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

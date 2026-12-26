// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 124 — the Concilium seal outranks the Trait Standard.
 *
 * An enrolled Junge belongs to the Jungen: the Trait Standard has no claim
 * on him. He is not in `listUnfitHeirs`, isHeirFit treats him as outside the
 * standard, and terminate / enslave / lineage purge / orphanage all leave
 * him standing while the school holds him.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { enrollInJungen } from './jungenEngine';
import {
  chooseEugenicsTraits,
  enslaveUnfitHeir,
  isHeirFit,
  isJungenSealed,
  listUnfitHeirs,
  sentenceUnfitToOrphanage,
  terminateUnfitHeir,
  terminateUnfitLineage,
} from './eugenicsEngine';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const makeHeir = (id: string, traits: DynastyHeir['inheritedTraitIds'], mind = 5): DynastyHeir => ({
  id,
  name: id,
  gender: 'male',
  stats: { might: 5, agility: 5, intellect: mind, charisma: 5, cunning: mind, resilience: 5 },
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

/** A house with a standard in force and three sons: fit, unfit, and an unfit Junge-to-be. */
const withHouse = (): CampaignState => {
  const state = createInitialCampaign(PROFILE);
  const withHeirs: CampaignState = {
    ...state,
    dinarii: 10000,
    dynasty: {
      ...state.dynasty,
      heirs: [
        makeHeir('heir_fit', ['iron_blooded']),
        makeHeir('heir_unfit', ['benevolent_steward']),
        makeHeir('heir_junge', ['benevolent_steward'], 10),
      ],
    },
  };
  return chooseEugenicsTraits(withHeirs, ['iron_blooded'], ['benevolent_steward']);
};

/** The same house after the Concilium Umbrae has taken heir_junge. */
const withEnrolledJunge = (): CampaignState => {
  const enrolled = enrollInJungen(withHouse(), 'heir_junge');
  assert.equal(enrolled.ok, true, enrolled.message);
  return enrolled.state;
};

const jungeOf = (state: CampaignState): DynastyHeir =>
  state.dynasty.heirs.find((h) => h.id === 'heir_junge')!;

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the Trait Standard lists the unfit but never the enrolled Junge', () => {
    const before = withHouse();
    assert.deepEqual(listUnfitHeirs(before).map((h) => h.id), ['heir_unfit', 'heir_junge']);
    assert.equal(isHeirFit(jungeOf(before), before.eugenicsPolicy!), false, 'the standard judged him before the school took him');
    assert.equal(isJungenSealed(jungeOf(before)), false);
    const state = withEnrolledJunge();
    assert.equal(isJungenSealed(jungeOf(state)), true);
    assert.equal(isHeirFit(jungeOf(state), state.eugenicsPolicy!), true, 'the standard has no claim on the sealed Junge');
    assert.deepEqual(listUnfitHeirs(state).map((h) => h.id), ['heir_unfit'], 'only the unsealed unfit heir is listed');
    assert.equal(listUnfitHeirs(state).some((h) => h.id === 'heir_junge'), false);
  }],

  ['terminateUnfitHeir refuses a sealed Junge and leaves the state by reference', () => {
    const state = withEnrolledJunge();
    const res = terminateUnfitHeir(state, 'heir_junge');
    assert.equal(res.ok, false);
    assert.equal(res.state, state, 'a refusal returns the same campaign object');
    assert.match(res.message, /sealed to the Concilium Umbrae/);
    assert.equal(state.dynasty.heirs.some((h) => h.id === 'heir_junge'), true, 'he stands');
    assert.equal(state.dinarii, 10000, 'no termination income');
    const normal = terminateUnfitHeir(state, 'heir_unfit');
    assert.equal(normal.ok, true, 'an unsealed unfit heir still faces the standard');
    assert.equal(normal.state.dynasty.heirs.some((h) => h.id === 'heir_unfit'), false);
  }],

  ['enslaveUnfitHeir refuses a sealed Junge — no slave, no organic plant, no coin', () => {
    const state = withEnrolledJunge();
    const slaves = state.slaves.length;
    const plants = state.powerPlants.length;
    const res = enslaveUnfitHeir(state, 'heir_junge');
    assert.equal(res.ok, false);
    assert.equal(res.state, state);
    assert.match(res.message, /sealed to the Concilium Umbrae/);
    assert.equal(state.slaves.length, slaves);
    assert.equal(state.powerPlants.length, plants);
    assert.equal(state.dinarii, 10000);
    assert.equal(state.dynasty.heirs.some((h) => h.id === 'heir_junge'), true);
  }],

  ['terminateUnfitLineage purges the unfit and leaves the sealed Junge standing', () => {
    const state = withEnrolledJunge();
    const res = terminateUnfitLineage(state);
    assert.equal(res.ok, true, res.message);
    assert.deepEqual(res.state.dynasty.heirs.map((h) => h.id).sort(), ['heir_fit', 'heir_junge']);
    assert.equal(res.message, 'Terminated 1 unfit heir(s).');
    assert.equal(res.state.dinarii, state.dinarii + 80, 'one purse, not two');
  }],

  ['sentenceUnfitToOrphanage does not brand a sealed Junge UNTERKIND', () => {
    const state = withEnrolledJunge();
    const res = sentenceUnfitToOrphanage(state);
    assert.equal(res.ok, true, res.message);
    assert.deepEqual(res.state.dynasty.heirs.map((h) => h.id).sort(), ['heir_fit', 'heir_junge']);
    assert.deepEqual((res.state.unterkind ?? []).map((u) => u.id), ['unterkind_heir_unfit']);
    assert.equal((res.state.unterkind ?? []).some((u) => u.name === 'heir_junge'), false);
  }],

  ['a graduated Junge · Elite stays sealed — the school holds him still', () => {
    const state = withEnrolledJunge();
    const graduated: CampaignState = {
      ...state,
      dynasty: {
        ...state.dynasty,
        heirs: state.dynasty.heirs.map((h) =>
          h.id === 'heir_junge' ? { ...h, jungen: { ...h.jungen!, graduated: true, trainingCycles: 4 } } : h
        ),
      },
    };
    assert.equal(isJungenSealed(jungeOf(graduated)), true);
    assert.deepEqual(listUnfitHeirs(graduated).map((h) => h.id), ['heir_unfit']);
    const res = terminateUnfitHeir(graduated, 'heir_junge');
    assert.equal(res.ok, false);
    assert.equal(res.state, graduated);
  }],

  ['a boy the school has not taken is still judged by the standard', () => {
    const state = withHouse();
    assert.equal(isJungenSealed(jungeOf(state)), false);
    assert.deepEqual(listUnfitHeirs(state).map((h) => h.id), ['heir_unfit', 'heir_junge']);
    const res = terminateUnfitHeir(state, 'heir_junge');
    assert.equal(res.ok, true, 'unenrolled, the unfit boy is still an unfit heir');
    assert.equal(res.state.dynasty.heirs.some((h) => h.id === 'heir_junge'), false);
  }],
  ['the Trait Standard UI says SEALED — Concilium Umbrae for an enrolled Junge', () => {
    const polity = readFileSync(new URL('../components/PolityView.tsx', import.meta.url), 'utf8');
    assert.match(polity, /isJungenSealed, listUnfitHeirs \} from '\.\.\/game\/eugenicsEngine'/, 'the panel imports the seal helper');
    assert.ok(polity.includes('const sealedJungenHeirs = campaign.dynasty.heirs.filter((heir) => isJungenSealed(heir));'));
    assert.ok(polity.includes('data-testid="heir-trait-sealed"'), 'the heir card carries a SEALED label');
    assert.ok(polity.includes('SEALED — Concilium Umbrae'), 'the heir card names the seal');
    assert.ok(polity.includes('data-testid="eugenics-sealed-jungen"'), 'the Trait Standard panel lists the sealed Jungen');
    assert.ok(polity.includes('An enrolled son belongs to the Jungen. The Trait Standard has no claim on him.'));
    assert.ok(polity.indexOf('isJungenSealed(heir) ? (') !== -1, 'the SEALED label branches ahead of FIT/UNFIT');
  }],
];

test('jungenEugenicsGuard.test.ts — ' + CASES.length + ' cases', async () => {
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
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in jungenEugenicsGuard.test.ts:' + String.fromCharCode(10) + lines.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) }
  );
});
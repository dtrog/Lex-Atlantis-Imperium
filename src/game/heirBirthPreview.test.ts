// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 126 — the heir form speaks for the child the engine will actually make.
 *
 * The name suggestions used the roster length parity while welcomeHeir draws
 * sex from the birth ordinal; a removed heir made them disagree. The birth bar
 * also showed the daughter's own roll (ordinal N) and called it 'the roll a son
 * would receive'. Both now follow the next son's true ordinal.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { heirGenderForOrdinal, nextHeirBirthOrdinal, welcomeHeir } from './lifeSimEngine';
import { JUNGEN_POTENTIAL } from './jungenEngine';
import { HEIR_NAMES } from './data';
import { previewSonMind, suggestNextHeirNames } from '../components/PolityView';
import type { AutonomousAgent, CampaignState, HeirDoctrineFocus } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};
const SPOUSE = {
  id: 'agent_livia',
  name: 'Livia-Secunda',
  gender: 'female',
  role: 'consiliarius_legalis',
  stats: { might: 6, agility: 6, intellect: 8, charisma: 9, cunning: 6, resilience: 6, luck: 6 },
} as unknown as AutonomousAgent;
const FOCUSES: readonly HeirDoctrineFocus[] = ['Martial', 'Jurisprudence', 'Intrigue', 'Commerce'];

const married = (): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    dinarii: 2000,
    autonomousAgents: [SPOUSE],
    dynasty: { ...base.dynasty, spouseAgentId: SPOUSE.id, spouseName: SPOUSE.name, marriedCycle: base.cycle },
  };
};

const CASES: Array<[string, () => void]> = [
  ['the suggestion sex follows the birth ordinal after an heir leaves the roster', () => {
    const first = welcomeHeir(married(), 'Prima Minor', 'Commerce');
    assert.ok(first.ok, first.message);
    const second = welcomeHeir(first.state, 'Secundus Minor', 'Jurisprudence');
    assert.ok(second.ok, second.message);
    assert.deepEqual(second.state.dynasty.heirs.map((h) => h.gender), ['female', 'male'], 'ordinal 1 is a daughter, 2 a son');
    const daughterId = second.state.dynasty.heirs[0].id;
    const withoutDaughter: CampaignState = {
      ...second.state,
      dynasty: { ...second.state.dynasty, heirs: second.state.dynasty.heirs.filter((h) => h.id !== daughterId) },
    };
    // Roster length 1 would suggest a son; the birth ordinal says the next child is a daughter.
    assert.equal(withoutDaughter.dynasty.heirs.length % 2 === 0 ? 'female' : 'male', 'male', 'the old parity expression is wrong here');
    const ordinal = nextHeirBirthOrdinal(withoutDaughter);
    assert.equal(ordinal, 3);
    assert.equal(heirGenderForOrdinal(ordinal), 'female');
    const names = suggestNextHeirNames(withoutDaughter, 3);
    assert.deepEqual(names, [ 'Aurelia', 'Sabina', 'Valeria' ]);
    assert.ok(names.every((n) => HEIR_NAMES.female.includes(n)), 'all three names come from the female pool');
    const born = welcomeHeir(withoutDaughter, names[0], 'Commerce');
    assert.ok(born.ok, born.message);
    assert.equal(born.state.dynasty.heirs[born.state.dynasty.heirs.length - 1].gender, 'female');
  }],
  ['previewSonMind before the first daughter equals the son actually born under that Focus', () => {
    for (const focus of FOCUSES) {
      const start = married();
      const preview = previewSonMind(start, focus);
      assert.equal(preview.nextIsDaughter, true, 'the first child is a daughter');
      assert.equal(preview.sonOrdinal, 2, 'the bar is about the next son, ordinal 2');
      const daughter = welcomeHeir(start, 'Prima Minor', 'Commerce');
      assert.ok(daughter.ok, daughter.message);
      const son = welcomeHeir(daughter.state, 'Secundus Minor', focus);
      assert.ok(son.ok, son.message);
      const born = son.state.dynasty.heirs[son.state.dynasty.heirs.length - 1];
      assert.equal(born.gender, 'male');
      assert.equal(born.stats.intellect, preview.intellect, 'intellect matches the actual son, ' + focus);
      assert.equal(born.stats.cunning, preview.cunning, 'cunning matches the actual son, ' + focus);
      assert.equal(preview.mind, born.stats.intellect + born.stats.cunning);
      assert.equal(preview.eligible, preview.mind >= JUNGEN_POTENTIAL);
      const afterDaughter = previewSonMind(daughter.state, focus);
      assert.equal(afterDaughter.nextIsDaughter, false, 'the next child is now a son');
      assert.equal(afterDaughter.sonOrdinal, preview.sonOrdinal, 'both previews are for the same son');
      assert.deepEqual(
        [afterDaughter.intellect, afterDaughter.cunning, afterDaughter.mind, afterDaughter.eligible],
        [preview.intellect, preview.cunning, preview.mind, preview.eligible],
        'the numbers are stable after the daughter is born'
      );
    }
  }],
  ['sonOrdinal stays on the next son: daughter next is ordinal + 1, son next is the next ordinal', () => {
    const start = married();
    const beforeDaughter = previewSonMind(start, 'Intrigue');
    assert.equal(beforeDaughter.nextIsDaughter, true);
    assert.equal(beforeDaughter.sonOrdinal, 2);
    const daughter = welcomeHeir(start, 'Prima Minor', 'Commerce');
    assert.ok(daughter.ok);
    const beforeSon = previewSonMind(daughter.state, 'Intrigue');
    assert.equal(beforeSon.nextIsDaughter, false);
    assert.equal(beforeSon.sonOrdinal, 2);
    assert.deepEqual([beforeSon.intellect, beforeSon.cunning], [beforeDaughter.intellect, beforeDaughter.cunning]);
    const son = welcomeHeir(daughter.state, 'Secundus Minor', 'Intrigue');
    assert.ok(son.ok);
    const beforeThird = previewSonMind(son.state, 'Intrigue');
    assert.equal(beforeThird.nextIsDaughter, true, 'the third child is a daughter again');
    assert.equal(beforeThird.sonOrdinal, 4, 'her son is ordinal 4');
  }],
  ['the suggest buttons use the birth-ordinal helper and no roster-length parity', () => {
    const src = readFileSync(new URL('../components/PolityView.tsx', import.meta.url), 'utf8');
    assert.ok(src.includes('{suggestNextHeirNames(campaign, 3).map((n) => ('));
    assert.ok(!src.includes("campaign.dynasty.heirs.length % 2 === 0 ? 'female' : 'male'"));
    assert.ok(src.includes('heirGenderForOrdinal(nextHeirBirthOrdinal(campaign)), count);'));
    assert.ok(src.includes('const sonOrdinal = nextIsDaughter ? ordinal + 1 : ordinal;'));
    assert.ok(src.includes('${campaign.cycle}|${sonOrdinal}|${focus}'));
  }],
  ['the birth bar is the next son at birth and says so after a daughter comes first', () => {
    const src = readFileSync(new URL('../components/PolityView.tsx', import.meta.url), 'utf8');
    assert.ok(src.includes('Concilium Umbrae — the next son&apos;s mind at birth'));
    assert.ok(!src.includes('a son&apos;s mind at birth'));
    assert.ok(src.includes('The bar is the next son\'s roll under this Focus, after her.'));
    assert.ok(src.includes('The next child is a son. This is the exact roll he will receive under this Focus.'));
  }],
];

test('heirBirthPreview.test.ts — ' + CASES.length + ' cases', async () => {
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
    failures.length + ' of ' + CASES.length + ' case(s) failed in heirBirthPreview.test.ts:' + String.fromCharCode(10) + lines.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) }
  );
});

// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 118 — seat-11 (player kinds): the live Jungen bar at birth, the ineligible
 * reasons on every heir card, and the per-heir Mädchen discipline choice.
 * The pure view helper is compared against the engine's own birth roll; the JSX
 * contracts are read from the component source, as wave29AsylumPreview does.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { welcomeHeir } from './lifeSimEngine';
import { JUNGEN_POTENTIAL, hasJungenPotential } from './jungenEngine';
import { hasMadchenPotential } from './madchenEngine';
import { heirMadchenFocus, previewSonMind } from '../components/PolityView';
import type { AutonomousAgent, CampaignState, DynastyHeir, HeirDoctrineFocus } from './types';

const read = (path: string) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');
const FOCUSES: readonly HeirDoctrineFocus[] = ['Martial', 'Jurisprudence', 'Intrigue', 'Commerce'];
const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};
// Only id, role and stats are read by the birth roll (lifeSimEngine.ts:1277-1305).
const SPOUSE = {
  id: 'agent_livia',
  name: 'Livia-Secunda',
  gender: 'female',
  role: 'consiliarius_legalis',
  stats: { might: 6, agility: 6, intellect: 8, charisma: 9, cunning: 6, resilience: 6, luck: 6 },
} as unknown as AutonomousAgent;

const married = (overrides: Partial<CampaignState> = {}): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    dinarii: 2000,
    autonomousAgents: [SPOUSE],
    dynasty: { ...base.dynasty, spouseAgentId: SPOUSE.id, spouseName: SPOUSE.name, marriedCycle: base.cycle },
    ...overrides,
  };
};

const heirBorn = (focus: HeirDoctrineFocus, stats: Partial<CampaignState['characterStats']> = {}, cycle = 1): CampaignState => {
  const base = married();
  return married({ cycle, characterStats: { ...base.characterStats, ...stats } });
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['previewSonMind is the exact welcomeHeir roll for the next son, every Focus and cycle', () => {
    const statSets: Array<Partial<CampaignState['characterStats']>> = [
      {},
      { intellect: 4, cunning: 4 },
      { intellect: 10, cunning: 9 },
    ];
    const minds = new Set<number>();
    for (const stats of statSets) {
      for (let cycle = 1; cycle <= 5; cycle++) {
        for (const focus of FOCUSES) {
          const start = heirBorn(focus, stats, cycle);
          // First child is always a daughter, yet the form already previews a son's roll.
          assert.equal(previewSonMind(start, focus).nextIsDaughter, true);
          const first = welcomeHeir(start, 'Prima Minor', 'Commerce');
          assert.ok(first.ok, first.message);
          const preview = previewSonMind(first.state, focus);
          assert.equal(preview.nextIsDaughter, false, 'the second child is a son');
          const second = welcomeHeir(first.state, 'Secundus Minor', focus);
          assert.ok(second.ok, second.message);
          const son = second.state.dynasty.heirs[second.state.dynasty.heirs.length - 1];
          assert.equal(son.gender, 'male');
          assert.equal(preview.intellect, son.stats.intellect, `intellect mismatch, ${focus} c${cycle}`);
          assert.equal(preview.cunning, son.stats.cunning, `cunning mismatch, ${focus} c${cycle}`);
          assert.equal(preview.mind, son.stats.intellect + son.stats.cunning);
          assert.equal(preview.eligible, preview.mind >= JUNGEN_POTENTIAL);
          assert.equal(preview.eligible, hasJungenPotential(son).potential, 'the bar predicts the Jungen gate');
          minds.add(preview.mind);
        }
      }
    }
    assert.ok(minds.size > 1, 'the sample exercises more than one roll');
  }],
  ['previewSonMind reads the spouse and player stats but never mutates the campaign', () => {
    const campaign = heirBorn('Intrigue', { intellect: 9, cunning: 8 }, 3);
    const snapshot = JSON.stringify(campaign);
    const a = previewSonMind(campaign, 'Intrigue');
    const b = previewSonMind(campaign, 'Intrigue');
    assert.deepEqual(a, b);
    assert.equal(JSON.stringify(campaign), snapshot, 'the preview is read-only');
    const clever = previewSonMind(campaign, 'Jurisprudence');
    assert.notDeepEqual(
      [clever.intellect, clever.cunning, clever.mind],
      [a.intellect, a.cunning, a.mind],
      'Focus changes the roll (Jurisprudence grants more intellect)'
    );
  }],
  ['heirMadchenFocus defaults to gladius and reads the persisted trainingFocus', () => {
    const noBlock = { id: 'heir_1', name: 'Prima', gender: 'female' } as unknown as DynastyHeir;
    assert.equal(heirMadchenFocus(noBlock), 'gladius');
    const enrolled = {
      ...noBlock,
      madchen: {
        enrolled: true, trainingCycles: 1, combatLevel: 3, bloodlust: 0, bloodRites: [], graduated: false, disciplines: {},
        trainingFocus: 'venom',
      },
    } as unknown as DynastyHeir;
    assert.equal(heirMadchenFocus(enrolled), 'venom');
    const legacy = { ...noBlock, madchen: { enrolled: true, trainingCycles: 0, combatLevel: 0, bloodlust: 0, bloodRites: [], graduated: false } } as unknown as DynastyHeir;
    assert.equal(heirMadchenFocus(legacy), 'gladius', 'a legacy save without a pick trains gladius');
  }],
  ['every ineligible daughter gets a reason, not only the never-qualifying ones', async () => {
    const src = (await read('src/components/PolityView.tsx')).replace(/\s+/g, ' ');
    assert.ok(
      src.includes("heir.gender === 'female' && !heir.madchen?.enrolled && !madchenCheck.potential"),
      'the reason is the else-branch of the enroll button'
    );
    assert.ok(src.includes("data-testid={`heir-madchen-reason-${heir.id}`}"));
    assert.ok(src.includes('Mädchen — not yet eligible.'));
    assert.ok(src.includes('{madchenCheck.reason} Might {heir.stats.might} + Agility {heir.stats.agility} + Resilience{\' \'} {heir.stats.resilience} = grit {madchenGrit} of {MADCHEN_POTENTIAL}.'));
    assert.ok(src.includes("heir.doctrineFocus === 'Martial'"), 'Martial daughters are told tutoring can raise grit');
    assert.ok(src.includes('Tutoring her ${heir.doctrineFocus} focus raises'), 'other Focuses are told tutoring does not raise grit');
    assert.ok(src.includes('her grit stands at ${madchenGrit}'), 'spent tutelage is stated too');
  }],
  ['every ineligible son gets the same reason with the tutor arithmetic', async () => {
    const src = (await read('src/components/PolityView.tsx')).replace(/\s+/g, ' ');
    assert.ok(src.includes("heir.gender === 'male' && !heir.jungen?.enrolled && !jungenCheck.potential"));
    assert.ok(src.includes("data-testid={`heir-jungen-reason-${heir.id}`}"));
    assert.ok(src.includes('Jungen — not yet eligible.'));
    assert.ok(src.includes("{jungenCheck.reason} Intellect {heir.stats.intellect} + Cunning {heir.stats.cunning} = mind{' '} {jungenMind} of {JUNGEN_POTENTIAL}."));
    assert.ok(src.includes('Tutoring his ${heir.doctrineFocus} focus adds +1 ${jungenTutorStat} per tier'), 'Intrigue/Jurisprudence sons get the tutored ceiling');
    assert.ok(src.includes('not his mind.'), 'Martial/Commerce sons are told tutoring cannot fix mind');
  }],
  ['the birth form bar is computed live from previewSonMind(campaign, heirFocus)', async () => {
    const src = (await read('src/components/PolityView.tsx')).replace(/\s+/g, ' ');
    const at = src.indexOf('const preview = previewSonMind(campaign, heirFocus);');
    assert.ok(at > 0, 'the form calls the preview helper with the chosen Focus');
    const bar = src.indexOf('data-testid="jungen-birth-bar"');
    assert.ok(bar > at && bar - at < 1200, 'the bar sits inside the same preview closure');
    assert.ok(src.includes('data-mind={preview.mind}'));
    assert.ok(src.includes('data-intellect={preview.intellect}'));
    assert.ok(src.includes('data-cunning={preview.cunning}'));
    assert.ok(src.includes("data-eligible={preview.eligible ? 'true' : 'false'}"));
    assert.ok(src.includes("data-next-gender={preview.nextIsDaughter ? 'daughter' : 'son'}"));
    assert.ok(src.includes('Intellect {preview.intellect} + Cunning {preview.cunning} = {preview.mind} / {JUNGEN_POTENTIAL}'));
    assert.ok(src.includes('style={{ left: `${(JUNGEN_POTENTIAL / 24) * 100}%` }}'), 'the threshold tick is the Jungen standard');
    assert.ok(src.includes('the Jungen take sons only'), 'the next-daughter case still previews a son');
    assert.ok(src.includes('Tutoring raises ${tutorVerb}, not his mind.'), 'an eligible Martial/Commerce son is not told tutoring raises his mind');
    assert.ok(src.includes('Tutoring can still raise his ${tutorVerb} and mind further.'), 'only Intrigue/Jurisprudence are told tutoring can still raise mind');
  }],
  ['the Mädchen focus picker offers the four MADCHEN_DISCIPLINES per enrolled heiress and persists her pick', async () => {
    const src = (await read('src/components/PolityView.tsx')).replace(/\s+/g, ' ');
    assert.ok(src.includes('{heir.madchen?.enrolled && !heir.madchen.graduated && ('));
    assert.ok(src.includes("data-testid={`heir-madchen-focus-${heir.id}`}"));
    assert.ok(src.includes('{MADCHEN_DISCIPLINES.map((discipline) => {'), 'every discipline is offered, not a hard-coded subset');
    assert.ok(src.includes("data-testid={`heir-madchen-focus-${heir.id}-${discipline}`}"));
    assert.ok(src.includes('aria-pressed={selected}'));
    assert.ok(src.includes('onClick={() => setMadchenTrainingFocus(heir.id, discipline)}'));
    assert.ok(src.includes('return { ...h, madchen: { ...h.madchen, trainingFocus: discipline } };'));
    assert.ok(src.includes('const selected = madchenFocus === discipline;'));
    assert.ok(src.includes('{madchenDisciplineLevel(heir, madchenFocus) >= MADCHEN_DISCIPLINE_MAX_LEVEL'), 'a capped pick warns the cycle will not count');
  }],
  ['both Mädchen discipline pickers share the one campaign state and are passed to the operations panel', async () => {
    const src = (await read('src/components/PolityView.tsx')).replace(/\s+/g, ' ');
    assert.ok(src.includes('if (h.madchen?.enrolled) madchenTrainingFocusMap[h.id] = heirMadchenFocus(h);'));
    assert.ok(src.includes('madchenTrainingFocus={madchenTrainingFocusMap}'));
    assert.ok(src.includes('onSetMadchenTrainingFocus={setMadchenTrainingFocus}'));
    assert.ok(src.includes("from '../game/madchenTraining'") && src.includes('MADCHEN_DISCIPLINES'));
    assert.ok(src.includes("import { JUNGEN_POTENTIAL, hasJungenPotential, JUNGEN_TRAINING_CYCLES } from '../game/jungenEngine';") || src.includes('JUNGEN_POTENTIAL'), 'the bar reads the engine constant');
  }],
];

test('playerKinds118.test.ts — 8 cases', async () => {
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
    failures.length + ' of ' + CASES.length + " case(s) failed in playerKinds118.test.ts:\n" + lines.join('\n'),
    { cause: failures.map(({ error }) => error) }
  );
});

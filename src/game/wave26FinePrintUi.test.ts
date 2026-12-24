// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const read = (path: string) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');
const occurrences = (haystack: string, needle: string) => haystack.split(needle).length - 1;

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Wave 26 — OfficePracticesPanel imports roosterFarcePurse and resolves the selected subject from the live view', async () => {
  const panel = await read('src/components/OfficePracticesPanel.tsx');

  assert.match(
    panel,
    /import \{[\s\S]*?\broosterFarcePurse,\s*\n\s*officePracticeView,[\s\S]*?\} from '\.\.\/game\/officePractices';/,
    'roosterFarcePurse is imported from the pure office-practices engine'
  );
  assert.equal(
    occurrences(panel, 'roosterFarcePurse('),
    1,
    'the panel calls the shared purse helper exactly once, from the preview'
  );
  assert.ok(
    panel.includes('const selectedSubject = view.subjects.find((subject) => subject.id === selectedSubjectId);'),
    'selectedSubject is resolved from the reconciled selected id'
  );

  const selectedIdIndex = panel.indexOf(
    'const selectedSubjectId = view.subjects.some((subject) => subject.id === preferred)'
  );
  const hasSubjectIndex = panel.indexOf('const hasSubject = selectedSubjectId !== undefined;');
  const selectedSubjectIndex = panel.indexOf(
    'const selectedSubject = view.subjects.find((subject) => subject.id === selectedSubjectId);'
  );
  assert.ok(selectedIdIndex > 0, 'selectedSubjectId falls back when the stored choice is stale');
  assert.ok(hasSubjectIndex > selectedIdIndex, 'hasSubject is computed from the reconciled id');
  assert.ok(
    selectedSubjectIndex > hasSubjectIndex,
    'selectedSubject is computed after selectedSubjectId, so the preview follows the selector and its fallback'
  );
  assert.ok(
    panel.includes('view.subjects.some((subject) => subject.id === preferred)'),
    'stale subject choices still fall back to the first eligible subject'
  );
}],
  ['Wave 26 — the executioner-only sentence preview is live-priced and names both sentence outcomes', async () => {
  const panel = await read('src/components/OfficePracticesPanel.tsx');

  const guard = "{view.id === 'executioner' && selectedSubject?.intel !== undefined && (";
  const guardIndex = panel.indexOf(guard);
  assert.ok(
    guardIndex > 0,
    'the preview is guarded by the executioner office id and a defined selected-subject intel (intel 0 still previews)'
  );
  assert.equal(panel.split(guard).length - 1, 1, 'there is exactly one guarded executioner preview');
  assert.equal(
    panel.includes("view.id === 'executioner' && selectedSubject &&"),
    false,
    'the guard is not a truthiness check on the subject'
  );

  const previewEnd = panel.indexOf(
    '<div className="grid grid-cols-1 gap-1.5 md:grid-cols-3">',
    guardIndex
  );
  assert.ok(previewEnd > guardIndex, 'the preview closes before the protocol button grid');

  const preview = panel.slice(guardIndex, previewEnd);
  assert.equal(
    occurrences(panel, 'office-executioner-preview'),
    1,
    'the office-executioner-preview testid appears once, inside the conditional'
  );
  assert.match(
    preview,
    /<p\s+data-testid="office-executioner-preview"\s+className="[^"]+"/,
    'the preview is a styled <p> carrying the testid'
  );
  assert.ok(
    preview.includes('Sentence preview · Rooster Farce on {selectedSubject.name}:'),
    'the preview names the selected subject and the Rooster Farce protocol'
  );
  assert.match(
    preview,
    /<strong[^>]*>\+\{roosterFarcePurse\(selectedSubject\.intel\)\} DA<\/strong>/,
    'the preview prices the current subject through the shared purse helper'
  );
  assert.ok(
    preview.includes('(intel {selectedSubject.intel}) · Public Example +4 dominance · Quiet Mercy +4 ethics'),
    'the preview quotes the clamped intel and both sentence outcomes'
  );
  assert.ok(preview.includes('</p>'), 'the preview paragraph closes inside the conditional');

  const bodyIndex = panel.indexOf('id={`office-practice-body-${view.id}`}');
  const selectorIndex = panel.indexOf('data-testid={`office-practice-subject-${view.id}`}');
  const previewIndex = panel.indexOf('office-executioner-preview');
  assert.ok(bodyIndex > 0 && selectorIndex > bodyIndex, 'the subject selector stays in the collapsible body');
  assert.ok(
    previewIndex > selectorIndex,
    'the preview renders inside the body after the subject picker, so it tracks the chosen subject'
  );
}],
  ['Wave 26 — the executioner preview leaves selector, protocol/audit/purse testids and Libitinarius aether pips intact', async () => {
  const panel = await read('src/components/OfficePracticesPanel.tsx');

  for (const token of [
    'data-testid="office-practices"',
    'data-testid={`office-practice-toggle-${view.id}`}',
    'data-testid={`office-crest-${view.id}`}',
    'data-testid={`office-practice-subject-${view.id}`}',
    'aria-label={`${view.name} practice subject`}',
    'view.subjects.length > 1 ?',
    '<option key={subject.id} value={subject.id}>',
    '{subject.name} — {subject.detail}',
    'data-testid={`office-practice-${view.id}-${protocol.id}`}',
    'data-testid={`office-practice-audit-${view.id}-${protocol.id}`}',
    'data-testid={`office-practice-purse-${view.id}-${protocol.id}`}',
    'data-testid="office-practice-purse-copy"',
    'data-testid="office-practica-audit"',
    'view.protocols.map((protocol) => {',
    'onPerformOfficePractice(view.id, protocol.id, selectedSubjectId)',
  ]) {
    assert.ok(panel.includes(token), `panel still renders ${token}`);
  }

  const pipsStart = panel.indexOf("view.id === 'libitinarius' && (");
  const pipsEnd = panel.indexOf(
    '<div className="rounded border border-[#2F2822] bg-[#0D0B10] p-2 space-y-1">',
    pipsStart
  );
  assert.ok(pipsStart > 0 && pipsEnd > pipsStart, 'the Libitinarius-only pips block is present before the subject area');
  const pips = panel.slice(pipsStart, pipsEnd);
  assert.equal(occurrences(panel, 'data-testid="office-aether-pips"'), 1, 'the aether pips testid appears once');
  for (const token of [
    'data-testid="office-aether-pips"',
    'Array.from({ length: aetherPips }, (_, index) => (',
    "data-filled={index < filledAetherPips ? 'true' : 'false'}",
    '{aetherStock}/{aetherCap} aether · {aetherHeadroom} free · Study up to +20',
  ]) {
    assert.ok(pips.includes(token), `Libitinarius pips keep ${token}`);
  }
  assert.ok(
    panel.includes('const filledAetherPips = Math.min(aetherPips, Math.floor(aetherStock / 20));'),
    'the Libitinarius pip fill rule is unchanged'
  );
}],
  ['Wave 26 — engine metadata behind the panel exposes Executioner intel, Chemist doses and Psychiatrist arena state labels', async () => {
  const [engine, callings] = await Promise.all([
    read('src/game/officePractices.ts'),
    read('src/game/arenaCallings.ts'),
  ]);

  const interfaceStart = engine.indexOf('export interface OfficePracticeSubjectOption {');
  const interfaceEnd = engine.indexOf('}', interfaceStart);
  assert.ok(interfaceStart > 0 && interfaceEnd > interfaceStart, 'OfficePracticeSubjectOption is declared');
  const subjectOption = engine.slice(interfaceStart, interfaceEnd + 1);
  assert.ok(subjectOption.includes('intel?: number;'), 'subject options expose optional intel');
  assert.match(
    subjectOption,
    /Wave 26[^\n]*clamped prisoner intel/,
    'intel is documented as the Wave 26 clamped prisoner intel'
  );
  assert.ok(
    engine.includes('export function roosterFarcePurse(intel: number): number {'),
    'the engine exports the shared purse helper the panel imports'
  );

  const optionsStart = engine.indexOf('function subjectOptions(');
  assert.ok(optionsStart > 0, 'subjectOptions exists');
  const execStart = engine.indexOf("if (id === 'executioner') {", optionsStart);
  const execEnd = engine.indexOf('return (campaign.remains', execStart);
  assert.ok(execStart > optionsStart && execEnd > execStart, 'the Executioner option branch is present');
  const execBranch = engine.slice(execStart, execEnd);
  assert.ok(
    execBranch.includes('const intel = clamp(Math.round(finite(p.infoValue, 20)), 0, 100);'),
    'Executioner subjects clamp and round prisoner intel'
  );
  assert.ok(
    execBranch.includes("detail: `war captive · intel ${intel}${p.broken ? ' · broken' : ''}`"),
    'the Executioner option detail quotes the same clamped intel'
  );
  assert.ok(execBranch.includes('intel,'), 'the Executioner option carries intel to selectedSubject');
  assert.ok(engine.includes('const purse = roosterFarcePurse(intel);'), 'the rooster_farce branch uses the same helper');
  for (const name of ["name: 'Public Example'", "name: 'Rooster Farce'", "name: 'Quiet Mercy'"]) {
    assert.ok(engine.includes(name), `preview protocol copy matches the engine protocol ${name}`);
  }

  const chemStart = engine.indexOf("if (id === 'chemist') {", optionsStart);
  const chemEnd = engine.indexOf("if (id === 'psychiatrist') {", chemStart);
  assert.ok(chemStart > optionsStart && chemEnd > chemStart, 'the Chemist option branch is present');
  const chemBranch = engine.slice(chemStart, chemEnd);
  assert.ok(
    chemBranch.includes(
      'detail: `Health ${Math.floor(finite(s.health))} · ${psychStateLabel(s.psychState)} · Dose ${clamp(Math.floor(finite(s.chemistDoses)), 0, 2)}/2`'
    ),
    'Chemist slave options append Dose n/2 clamped to 0..2'
  );
  assert.ok(
    chemBranch.includes('detail: `War captive · ${psychStateLabel(p.psychState)}`'),
    'Chemist prisoner options keep their detail without a dose suffix'
  );
  assert.equal(occurrences(chemBranch, 'Dose '), 1, 'only the slave subject detail carries a dose suffix');

  assert.ok(
    callings.includes("import { psychStateLabel, stateOf } from './officePractices';"),
    'arena callings reuse the shared psych-state label helper'
  );
  const spectacleStart = callings.indexOf('export function arenaCallingSpectacleSubjects(');
  assert.ok(spectacleStart > 0, 'arenaCallingSpectacleSubjects is declared');
  const psychStart = callings.indexOf("if (id === 'psychiatrist') {", spectacleStart);
  const psychEnd = callings.indexOf("if (id === 'executioner') {", psychStart);
  assert.ok(psychStart > spectacleStart, 'the spectacle-subject Psychiatrist branch is present');
  const psychBranch = callings.slice(psychStart, psychEnd);
  assert.ok(
    psychBranch.includes('detail: `psyche ${finiteNonNegative(p.psyche)} · ${psychStateLabel(stateOf(campaign, p.id))}`'),
    'Psychiatrist spectacle subjects append the human-readable psych-state label'
  );
  assert.ok(
    psychBranch.includes('detail: `psyche ${finiteNonNegative(p.psyche)}`'),
    'Libitinarius spectacle subjects keep the bare psyche detail'
  );
  const libStart = psychBranch.indexOf("if (id === 'libitinarius') {");
  assert.ok(libStart > 0, 'the spectacle-subject Libitinarius branch is present');
  assert.equal(
    psychBranch.slice(libStart).includes('psychStateLabel'),
    false,
    'Libitinarius does not gain the Psychiatrist state suffix'
  );
}],
];




test('wave26FinePrintUi.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'wave26FinePrintUi.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

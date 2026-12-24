// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (rel: string) => readFile(path.join(here, '..', rel), 'utf8');

/**
 * Source-level checks for the civic-role panel (the 3D world's role HUD).
 * They pin the frozen data-testid/accessibility contract the lead integrates
 * against without needing a DOM harness or a React renderer.
 */

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['CivicRolePanel exports the frozen props contract and reads the engine without writing', async () => {
  const src = await read('components/CivicRolePanel.tsx');

  assert.match(src, /export interface CivicRolePanelProps \{/);
  assert.match(src, /campaign: CampaignState;/);
  assert.match(src, /onPerformDuty: \(dutyId: string, choiceId: string\) => void;/);
  assert.match(src, /focusDutyId\?: string \| null;/);
  assert.match(src, /export const CivicRolePanel: React\.FC<CivicRolePanelProps>/);

  // Only React, the CampaignState type, and the read helpers of the engine are imported.
  const imports = [...src.matchAll(/from '([^']+)'/g)].map((match) => match[1]);
  assert.deepEqual(
    [...new Set(imports)].sort(),
    ['../game/civicRoleEngine', '../game/types', 'react'],
    'imports are limited to React, the civic engine and CampaignState'
  );
  const reactImport = src.match(/import React, \{([^}]+)\} from 'react';/);
  assert.ok(reactImport, 'React hooks are imported by name');
  for (const hook of ['useEffect', 'useRef', 'useState']) {
    assert.ok(reactImport?.[1].includes(hook), `${hook} is imported`);
  }
  for (const helper of [
    'currentCivicRole',
    'civicRoleProgress',
    'civicRoleDuties',
    'civicDutyChoicesAvailable',
  ]) {
    assert.ok(src.includes(helper), `${helper} is the source of truth`);
  }

  // The component never performs duties itself: the parent owns the engine call.
  assert.equal(src.includes('performCivicRoleDuty'), false, 'does not import or call performCivicRoleDuty');
  assert.equal(src.includes('Math.random'), false, 'no local randomness');
  assert.equal(
    /campaign\s*\.\s*[A-Za-z_$][\w$]*\s*(?:=[^=]|\+\+|--)/.test(src),
    false,
    'does not assign campaign fields'
  );
  assert.equal(
    /campaign\.civicRole\??\.(?:dutyCycles|xpByRole|trustByRole|lastResult)\s*(?:=[^=]|\.(?:push|splice|sort)\()/.test(src),
    false,
    'does not write or sort campaign.civicRole in place'
  );
  assert.equal(
    /(?:xpByRole|trustByRole|dutyCycles)\s*(?:\[[^\]]+\])?\s*=[^=]/.test(src),
    false,
    'does not mutate engine state maps'
  );

  // Only the open decision panel is local state (no optimistic XP/trust/result copies).
  assert.equal(
    (src.match(/useState(?:<[^>]+>)?\(/g) ?? []).length,
    1,
    'one useState: the expanded duty id'
  );
  assert.match(src, /const \[expandedDutyId, setExpandedDutyId\] = useState<string \| null>\(null\);/);
  assert.equal(/useState[^\n]*(?:Result|XP|Trust|Progress)/i.test(src), false);
}],
  ['CivicRolePanel renders the role header, rank numeral, XP progressbar, trust meter and duty count', async () => {
  const src = await read('components/CivicRolePanel.tsx');

  // Header: Civic Role · verb, name, latin, summary.
  assert.ok(src.includes('data-testid="civic-role-panel"'));
  assert.ok(src.includes('Civic Role'));
  assert.ok(src.includes('{role.verb}'));
  assert.ok(src.includes('{role.name}'));
  assert.ok(src.includes('{role.latin}'));
  assert.ok(src.includes('{role.summary}'));
  assert.ok(src.includes('const role = currentCivicRole(campaign);'));
  assert.ok(src.includes('const progress = civicRoleProgress(campaign);'));

  // Rank numeral I–V + XP progressbar semantics.
  assert.ok(src.includes("['I', 'II', 'III', 'IV', 'V']"));
  assert.ok(src.includes('function rankNumeral(rank: number): string'));
  assert.ok(src.includes('data-testid="civic-role-rank"'));
  assert.ok(src.includes('Rank <strong className="text-[13px] leading-none">{rankLabel}</strong>'));
  assert.match(src, /role="progressbar"[\s\S]{0,400}data-testid="civic-role-progress"/);
  assert.ok(src.includes('aria-valuemin={0}'));
  assert.ok(src.includes('aria-valuemax={xpMax}'));
  assert.ok(src.includes('aria-valuenow={xpNow}'));
  assert.ok(src.includes('aria-valuetext={'));
  assert.ok(src.includes('aria-valuemax={xpMax}'), 'XP bar is bounded by the current rank band');
  assert.ok(src.includes('style={{ width: `${xpPercent}%` }}'));

  // Trust meter, clamped 0–100 like the engine's trust.
  assert.ok(src.includes('data-testid="civic-role-trust"'));
  assert.match(src, /role="meter"[\s\S]{0,200}aria-valuemin=\{0\}/);
  assert.match(src, /data-testid="civic-role-trust"[\s\S]{0,400}aria-valuemax=\{100\}/);
  assert.match(src, /data-testid="civic-role-trust"[\s\S]{0,400}aria-valuenow=\{trustValue\}/);
  assert.ok(src.includes('style={{ width: `${trustValue}%` }}'));

  // "Duties this cycle · 2/3 sealed".
  assert.ok(src.includes('Duties this cycle'));
  assert.ok(src.includes('data-testid="civic-role-duty-count"'));
  assert.ok(src.includes('{sealedCount}/{totalDuties} sealed'));
  assert.ok(src.includes('dutyEntries.filter((entry) => entry.completedThisCycle).length'));
}],
  ['CivicRolePanel lays out one duty card per engine duty with status pills and disabled reasons', async () => {
  const src = await read('components/CivicRolePanel.tsx');

  // Responsive three-card grid, keyed by duty id, with the skill's container hook.
  assert.ok(src.includes('data-testid={`civic-duties-${role.id}`}'));
  assert.ok(src.includes('className="grid grid-cols-1 gap-2.5 md:grid-cols-3"'));
  assert.ok(src.includes('{dutyEntries.map((entry) => {'));
  assert.ok(src.includes('const { duty } = entry;'));
  assert.ok(src.includes('key={duty.id}'));
  assert.ok(src.includes('data-testid={`civic-duty-${duty.id}`}'));
  assert.ok(src.includes('const dutyEntries = civicRoleDuties(campaign);'));

  // Card content: title, verb badge, description, scene/post line.
  assert.ok(src.includes('{duty.verb}'));
  assert.ok(src.includes('{duty.title}'));
  assert.ok(src.includes('{duty.description}'));
  assert.ok(src.includes('{duty.scene}'));
  assert.ok(src.includes("Post {postNumeral(duty.postIndex)}"));
  assert.ok(src.includes("['I', 'II', 'III']"), 'posts carry roman numerals');

  // Status pill: locked / sealed this cycle / ready, prioriting the once-per-cycle seal.
  assert.ok(src.includes("ready: 'Ready'"));
  assert.ok(src.includes("sealed: 'Sealed this cycle'"));
  assert.ok(src.includes("locked: 'Locked'"));
  assert.match(
    src,
    /const status: DutyStatus = entry\.completedThisCycle\s*\?\s*'sealed'\s*:\s*entry\.locked \|\| entry\.reason\s*\?\s*'locked'\s*:\s*'ready';/
  );
  assert.ok(src.includes('entry.locked || entry.reason'), 'any engine refusal reason disables Start');
  assert.ok(src.includes('data-testid={`civic-duty-lock-${duty.id}`}'));
  assert.ok(src.includes('{STATUS_LABELS[status]}'));
  assert.ok(src.includes('data-status={status}'));

  // Start button disabled when locked or sealed, with the engine's reason visible + as tooltip.
  assert.ok(src.includes('disabled={!isReady}'));
  assert.ok(src.includes('title={!isReady ? unavailableReason : undefined}'));
  assert.ok(src.includes('aria-describedby={isReady ? undefined : `civic-duty-reason-${duty.id}`}'));
  assert.ok(src.includes('data-testid={`civic-duty-reason-${duty.id}`}'));
  assert.ok(src.includes('{unavailableReason}'));
  assert.ok(src.includes('entry.reason ||'));
  assert.ok(src.includes('Sealed this cycle — this duty reopens next cycle.'));
  assert.ok(src.includes('Locked — your role has not yet reached the required rank.'));
}],
  ['CivicRolePanel expands a ready duty into an accessible decision region with choice buttons', async () => {
  const src = await read('components/CivicRolePanel.tsx');

  // Every real button carries type="button".
  const buttons = [...src.matchAll(/<button\b/g)];
  assert.ok(buttons.length >= 2, 'start and choice buttons are rendered');
  for (const button of buttons) {
    const opening = src.slice(button.index, (button.index ?? 0) + 140);
    assert.ok(opening.includes('type="button"'), 'each button is type="button"');
  }

  // Start button: aria-expanded + aria-controls + toggle expansion.
  assert.ok(src.includes('data-testid={`civic-duty-start-${duty.id}`}'));
  assert.ok(src.includes('aria-expanded={isExpanded}'));
  assert.ok(src.includes('aria-controls={`civic-duty-decision-${duty.id}`}'));
  assert.ok(src.includes('{isExpanded ? \'Close duty\' : \'Start duty\'}'));
  assert.ok(src.includes('setExpandedDutyId((current) => (current === duty.id ? null : duty.id))'));

  // Decision region only mounts while that ready duty is expanded.
  assert.ok(src.includes('const isExpanded = isReady && expandedDutyId === duty.id;'));
  assert.ok(src.includes('{isExpanded && ('));
  const decisionTestId = src.indexOf('data-testid={`civic-duty-decision-${duty.id}`}');
  assert.ok(decisionTestId > 0, 'decision panel has its testid');
  const decisionOpenTag = src.slice(src.lastIndexOf('<div', decisionTestId), decisionTestId + 80);
  assert.ok(decisionOpenTag.includes('role="region"'), 'decision panel is role="region"');
  assert.ok(decisionOpenTag.includes('id={`civic-duty-decision-${duty.id}`}'), 'aria-controls target exists');
  assert.ok(decisionOpenTag.includes('aria-label={`${duty.title} decision`}'));

  // Scenario text + both choices, each disabled with a visible reason when unaffordable.
  assert.ok(src.includes('{duty.scene}'), 'scenario text appears in the decision panel');
  assert.ok(src.includes('{duty.title}'), 'duty title appears in the decision panel');
  assert.ok(src.includes('const choiceRows = isExpanded ? civicDutyChoicesAvailable(campaign, duty.id) : [];'));
  assert.ok(src.includes('{choiceRows.map(({ choice, affordable, reason }) => ('));
  assert.ok(src.includes('data-testid={`civic-duty-choice-${choice.id}`}'));
  assert.ok(
    src.includes('data-testid={`civic-duty-choice-${duty.id}-${choice.id}`}'),
    'alias hook: duty+choice is unambiguous even if choice ids collide'
  );
  assert.ok(src.includes('data-duty-id={duty.id}'));
  assert.ok(src.includes('data-choice-id={choice.id}'));
  assert.ok(src.includes('{choice.label}'));
  assert.ok(src.includes('{choice.detail}'));
  assert.ok(src.includes('disabled={!affordable}'));
  assert.ok(src.includes('title={!affordable ? reason || \'Unavailable this cycle.\' : undefined}'));
  assert.ok(src.includes('data-testid={`civic-duty-choice-reason-${choice.id}`}'));
  assert.ok(src.includes('{reason || \'This choice is unavailable right now.\'}'));

  // The click hands the exact engine ids to the parent; the component never rolls effects.
  assert.ok(src.includes('onClick={() => onPerformDuty(duty.id, choice.id)}'));
  assert.equal(src.includes('xpGained'), false);
  assert.equal(src.includes('trustGained'), false);
}],
  ['CivicRolePanel expands focusDutyId when ready and closes the decision panel on Escape', async () => {
  const src = await read('components/CivicRolePanel.tsx');

  // Parent focus: only re-expand when the requested id changes, and only for a ready duty.
  const focusMarker = src.indexOf('const requested = focusDutyId ?? null;');
  assert.ok(focusMarker > 0, 'focusDutyId drives an effect');
  const focusStart = src.lastIndexOf('useEffect(', focusMarker);
  const focusEndMarker = '}, [focusDutyId, campaign]);';
  const focusEnd = src.indexOf(focusEndMarker, focusMarker);
  assert.ok(focusStart > 0 && focusEnd > focusStart, 'focus effect has focusDutyId + campaign dependencies');
  const focusEffect = src.slice(focusStart, focusEnd + focusEndMarker.length);
  assert.ok(focusEffect.includes('if (lastFocusRequest.current === requested) return;'));
  assert.ok(focusEffect.includes('civicRoleDuties(campaign).find((item) => item.duty.id === requested)'));
  assert.ok(focusEffect.includes('if (entry && !entry.locked && !entry.completedThisCycle) {'));
  assert.ok(focusEffect.includes('setExpandedDutyId(requested);'));
  assert.ok(src.includes('const lastFocusRequest = useRef<string | null | undefined>(undefined);'));

  // Escape closes the open panel with a window listener that is cleaned up.
  const escapeMarker = src.indexOf("event.key === 'Escape'");
  assert.ok(escapeMarker > 0, 'Escape is handled');
  const escapeStart = src.lastIndexOf('useEffect(', escapeMarker);
  const escapeEndMarker = '}, [expandedDutyId]);';
  const escapeEnd = src.indexOf(escapeEndMarker, escapeMarker);
  assert.ok(escapeStart > 0 && escapeEnd > escapeStart, 'Escape listener is keyed to the expanded duty');
  const escapeEffect = src.slice(escapeStart, escapeEnd + escapeEndMarker.length);
  assert.ok(escapeEffect.includes('if (!expandedDutyId) return;'));
  assert.ok(escapeEffect.includes("window.addEventListener('keydown', onKeyDown)"));
  assert.ok(escapeEffect.includes("return () => window.removeEventListener('keydown', onKeyDown);"));
  assert.ok(escapeEffect.includes('setExpandedDutyId(null)'));
  assert.ok(src.includes('<kbd'), 'visible Esc hint');

  // A sealed or re-locked open duty gracefully folds its decision panel shut.
  assert.ok(
    src.includes('return entry && !entry.locked && !entry.completedThisCycle ? current : null;')
  );
  assert.ok(src.includes('}, [campaign]);'));
}],
  ['CivicRolePanel announces the engine lastResult for the matching duty and cycle', async () => {
  const src = await read('components/CivicRolePanel.tsx');

  assert.ok(src.includes('const lastResult = campaign.civicRole?.lastResult ?? null;'));
  assert.ok(src.includes('const recentResult = lastResult && lastResult.cycle === campaign.cycle ? lastResult : null;'));
  assert.ok(
    src.includes('dutyEntries.find((entry) => entry.duty.id === recentResult.dutyId)'),
    'the result must belong to a duty of the current role'
  );
  assert.ok(src.includes('const showResult = Boolean(recentResult && resultTitle);'));

  // The result notice is a polite live region sourced from campaign, not from local state.
  assert.ok(src.includes('data-testid="civic-duty-result"'));
  assert.match(src, /data-testid="civic-duty-result"[\s\S]{0,200}aria-live="polite"/);
  assert.ok(src.includes('role="status"'));
  assert.ok(src.includes('aria-atomic="true"'));
  assert.ok(src.includes('{recentResult.text}'), 'lastResult.text is rendered');
  assert.ok(src.includes('{recentResult.label}'), 'lastResult.label is shown');
  assert.ok(src.includes('{resultTitle}'), 'the matching duty title is shown');
  assert.ok(src.includes('{showResult && recentResult && ('));
  assert.equal(src.includes('setLastResult'), false, 'no local result state shadows the engine');
  assert.equal(src.includes('useOptimistic'), false, 'no optimistic effect state');
}],
  ['CivicRolePanel stays in the gothic/cyber-Roman palette with no icon or UI dependencies', async () => {
  const src = await read('components/CivicRolePanel.tsx');

  for (const token of [
    'gothic-panel',
    'font-display',
    'font-mono-num',
    '#F5DBA0',
    '#D4A44A',
    '#3EE8D2',
    '#A39887',
    '#0B0C14',
    '#2E3244',
    '#3B322B',
    '#F08E8E',
  ]) {
    // Keyboard focus rings come from the project's global :focus-visible base CSS.
    assert.ok(src.includes(token), `uses the established palette token ${token}`);
  }
  assert.equal(/#[0-9a-fA-F]{3,8}/.test(src), true, 'uses explicit game palette hexes');
  assert.equal(src.includes('lucide-react'), false, 'no icon library');
  assert.equal(src.includes('react-icons'), false, 'no icon library');
  assert.equal(/from '(?!react'|\.\.\/game\/civicRoleEngine'|\.\.\/game\/types')[^']+'/.test(src), false);
}],
  ['the rank-locked next-step row still offers Advance Cycle (Wave 91, GP-09)', async () => {
  const src = await read('components/CivicRolePanel.tsx');

  // Three post-result branches: next ready, all sealed, rank-locked. Each one
  // needs the Advance Cycle button when the parent wires onAdvanceCycle — the
  // rank-locked branch used to be text-only while the guide sent the player
  // back to the sealed posts.
  assert.equal((src.match(/data-testid="civic-advance-cycle"/g) ?? []).length, 3);
  const lockedCopy = 'Your next duty unlocks as your role rank rises. Sealed duties reopen when you Advance Cycle.';
  const lockedAt = src.indexOf(lockedCopy);
  assert.ok(lockedAt >= 0, 'the rank-locked explanation is still present');
  const lockedBranch = src.slice(lockedAt);
  const advanceAt = lockedBranch.indexOf('data-testid="civic-advance-cycle"');
  assert.ok(advanceAt > 0, 'the rank-locked row carries the Advance Cycle button');
  assert.ok(advanceAt < 900, 'the button belongs to the same next-step row, not a later one');
  assert.match(lockedBranch.slice(0, advanceAt + 200), /onClick=\{onAdvanceCycle\}/);
}],
];








test('civicRolePanelUi.test.ts — 8 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'civicRolePanelUi.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

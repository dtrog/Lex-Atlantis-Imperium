import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const read = (path: string) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

test('OfficePracticesPanel renders five offices with target selectors and protocol buttons from the pure view', async () => {
  const panel = await read('src/components/OfficePracticesPanel.tsx');
  assert.ok(panel.includes("OFFICE_PRACTICE_IDS.map((id) => officePracticeView(campaign, id))"), 'views come from the engine');
  assert.ok(panel.includes('data-testid="office-practices"'));
  assert.ok(panel.includes('Doctrinal Office Practica'));
  assert.ok(panel.includes('The Offices at Work'));
  assert.ok(panel.includes('data-office-practice={view.id}'));
  assert.ok(panel.includes("data-practice-used={view.usedThisCycle ? 'true' : 'false'}"));
  assert.ok(panel.includes("data-practice-office-held={officeLocked ? 'false' : 'true'}"));
  assert.ok(panel.includes('Hold the office (or the Imperium) · one practice per office each cycle'));
  assert.ok(panel.includes('{view.blurb}'));
  assert.ok(panel.includes('{view.targetLabel}'));
  assert.match(panel, /data-testid=\{`office-practice-subject-\$\{view\.id\}`\}/);
  assert.ok(panel.includes('aria-label={`${view.name} practice subject`}'));
  assert.ok(panel.includes('view.subjects.length > 1 ?'), 'selector only when there are multiple eligible subjects');
  assert.ok(panel.includes('{subject.name} — {subject.detail}'));
  assert.ok(panel.includes('const [subjectChoices, setSubjectChoices] = useState<Partial<Record<OfficePracticeId, string>>>({});'));
  assert.ok(panel.includes('view.subjects.some((subject) => subject.id === preferred)'), 'stale choice falls back to the first eligible subject');
  assert.ok(panel.includes('setSubjectChoices((prev) => ({ ...prev, [view.id]: event.target.value }))'));
  assert.match(panel, /data-testid=\{`office-practice-\$\{view\.id\}-\$\{protocol\.id\}`\}/);
  assert.ok(panel.includes('disabled={!usable}'));
  assert.ok(panel.includes('const usable = protocol.available && hasSubject;'));
  assert.ok(panel.includes('onPerformOfficePractice(view.id, protocol.id, selectedSubjectId)'));
  assert.ok(panel.includes('{protocol.name}'));
  assert.ok(panel.includes('{protocol.effect}'));
  assert.ok(panel.includes('{protocol.reason}'));
  assert.ok(panel.includes('costLabel(protocol.costDinarii, protocol.costEnergy)'));
  assert.ok(panel.includes('data-testid="office-practica-psych-legend"'));
  assert.ok(panel.includes('Feral: +15% attack'));
  assert.ok(panel.includes('Serene: +8 shield'));
  assert.ok(panel.includes('Devout: +10% max'));
  assert.ok(panel.includes('Lucid: +5% attack and +3 shield'));
});

test('PolityView mounts OfficePracticesPanel full-width after the callings panel and forwards the callback', async () => {
  const polity = await read('src/components/PolityView.tsx');
  assert.ok(polity.includes("import { OfficePracticesPanel } from './OfficePracticesPanel';"));
  assert.ok(polity.includes('onPerformOfficePractice: (officeId: OfficePracticeId, protocolId: string, subjectId: string) => void;'));
  assert.ok(polity.includes('\n  onStageArenaCalling,\n  onPerformOfficePractice,\n'));
  assert.ok(polity.includes('<ArenaCallingsPanel'));
  assert.ok(polity.includes('<OfficePracticesPanel'));
  const callingIndex = polity.indexOf('<ArenaCallingsPanel');
  const practiceIndex = polity.indexOf('<OfficePracticesPanel');
  assert.ok(callingIndex > 0 && practiceIndex > callingIndex, 'practica mount after the callings panel');
  assert.match(
    polity,
    /<OfficePracticesPanel\s+campaign=\{campaign\}\s+onPerformOfficePractice=\{onPerformOfficePractice\}\s*\/>/
  );
  const before = polity.slice(0, practiceIndex);
  assert.ok(before.lastIndexOf('<div className="lg:col-span-12">') > before.indexOf('<ArenaCallingsPanel'), 'practica gets its own full-width cell');
});

test('App forwards office practices to the engine and applies psych states to both spectator launch paths before boons', async () => {
  const app = await read('src/App.tsx');
  assert.ok(app.includes("import { applySubjectPsychologyToEncounter, performOfficePractice } from './game/officePractices';"));
  assert.ok(app.includes('onPerformOfficePractice={performOfficePracticeAction}'));
  assert.match(
    app,
    /const performOfficePracticeAction = useCallback\(\s*\(officeId: OfficePracticeId, protocolId: string, subjectId: string\) => \{\s*const res = performOfficePractice\(campaign, officeId, protocolId, subjectId\);/
  );
  const practiceFn = app.slice(
    app.indexOf('const performOfficePracticeAction = useCallback('),
    app.indexOf('/** Open a living-world arena challenge')
  );
  assert.ok(practiceFn.includes('if (!res.ok) {'), 'failed practice reports the reason');
  assert.ok(practiceFn.includes('setCampaign(res.state);'));
  assert.ok(practiceFn.includes('showToast(res.message);'));
  assert.equal(practiceFn.includes('setTheater('), false, 'practices do not switch screens');

  const spectatorFn = app.slice(
    app.indexOf('const launchSpectatorBout = useCallback('),
    app.indexOf('const launchOwnFighterBout = useCallback(')
  );
  const ownFn = app.slice(
    app.indexOf('const launchOwnFighterBout = useCallback('),
    app.indexOf('/** Wave 12–14 — the arena callings')
  );
  for (const [name, fn] of [
    ['spectator', spectatorFn],
    ['own-fighter', ownFn],
  ] as const) {
    assert.equal(
      fn.split('encounter = applySubjectPsychologyToEncounter(encounter, campaign, fighter.id);').length - 1,
      1,
      `${name} applies the chosen subject's psych state once`
    );
    assert.ok(
      fn.indexOf('applySubjectPsychologyToEncounter(encounter, campaign, fighter.id)') <
        fn.indexOf('if (calling) encounter = applyArenaCallingBoon(encounter, campaign, calling)'),
      `${name} applies psychology before the calling boon`
    );
    assert.ok(
      fn.indexOf('applySubjectPsychologyToEncounter(encounter, campaign, fighter.id)') >
        fn.indexOf('createCombatEncounter('),
      `${name} applies psychology after the encounter exists`
    );
  }
});

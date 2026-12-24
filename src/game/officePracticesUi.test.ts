// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const read = (path: string) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['OfficePracticesPanel renders five offices with target selectors and protocol buttons from the pure view', async () => {
  const panel = await read('src/components/OfficePracticesPanel.tsx');
  assert.ok(panel.includes("OFFICE_PRACTICE_IDS.map((id) => officePracticeView(campaign, id))"), 'views come from the engine');
  for (const token of [
    "CHANCERY_PURSE_DA,",
    "CHANCERY_AUDIT_GLOSS,",
    "CHANCERY_AUDIT_LABELS,",
    "PSYCH_STATE_LABELS,",
    "chanceryChoiceProtocolId,",
    "ASSET_PATHS",
    "isMarkusInPower, markusPurgeImminent, markusStandingTier",
  ]) {
    assert.ok(panel.includes(token), `panel imports ${token}`);
  }
  assert.ok(
    panel.includes("import { OFFICE_CHANCERY_CREST, OFFICE_CRESTS } from '../game/officeCrests';"),
    'panel imports the wave 22 crests'
  );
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
  // The legend is now derived from the engine's psychological-state labels
  // rather than hard-coded copies.
  assert.ok(panel.includes('const psychLegend = '), 'legend is derived from the shared labels');
  assert.ok(panel.includes('PSYCH_STATE_LABELS[state]'), 'derived legend reads PSYCH_STATE_LABELS');
  for (const state of ["'feral'", "'serene'", "'devout'", "'lucid'"]) {
    assert.ok(panel.includes(state), `derived legend covers ${state}`);
  }
  assert.ok(panel.includes('Psychological states on the sand — {psychLegend}. Steady has no effect.'));
  assert.ok(
    panel.includes(
      'asylum’s recovery and private-practice measure; it does not set the arena condition — care'
    ),
    'new psyche copy is pinned'
  );
  assert.match(panel, /care\s+\(Rehabilitate\) returns a patient to Steady\./, 'rehabilitate copy is pinned');
  assert.equal(panel.includes('Feral: +15% attack'), false, 'old hard-coded legend literal is gone');
  assert.equal(panel.includes('Serene: +8 shield'), false, 'old hard-coded legend literal is gone');
  assert.equal(panel.includes('Lucid: +5% attack and +3 shield'), false, 'old hard-coded legend literal is gone');
}],
  ['OfficePracticesPanel uses the compact accordion, per-office art and officeHeld lock state', async () => {
  const panel = await read('src/components/OfficePracticesPanel.tsx');
  // Art: each office has its own ASSET_PATHS image and the audit strip uses the
  // Markus Vellus plate.
  assert.ok(panel.includes('const OFFICE_ART: Record<OfficePracticeId, string> = {'), 'per-office art map is declared');
  for (const [id, asset] of [
    ['eugenicist', 'officeEugenicistArt'],
    ['chemist', 'officeChemistArt'],
    ['psychiatrist', 'officePsychiatristArt'],
    ['executioner', 'officeExecutionerArt'],
    ['libitinarius', 'officeLibitinariusArt'],
  ] as const) {
    assert.ok(panel.includes(`${id}: ASSET_PATHS.${asset},`), `${id} office art maps to ${asset}`);
  }
  assert.ok(panel.includes('src={OFFICE_ART[view.id]}'), 'office card renders its own art');
  assert.ok(panel.includes('src={ASSET_PATHS.officeMarkusAuditArt}'), 'audit strip renders the Markus audit art');

  // Accordion state and controls.
  assert.ok(panel.includes('const [openOffices, setOpenOffices] = useState<Partial<Record<OfficePracticeId, boolean>>>({});'), 'offices start with per-office open state');
  assert.ok(panel.includes('const firstReadyOffice = OFFICE_PRACTICE_IDS.find((id) => {'), 'first ready office is computed');
  assert.ok(panel.includes('campaign.currentOfficeId === view.id ||'));
  assert.ok(panel.includes("campaign.currentOfficeId === 'imperator' && view.id === firstReadyOffice"));
  assert.ok(panel.includes('const open = openOffices[view.id] ?? defaultOpen;'));
  assert.ok(panel.includes('data-testid={`office-practice-toggle-${view.id}`}'));
  assert.ok(panel.includes('aria-expanded={open}'));
  assert.ok(panel.includes('aria-controls={`office-practice-body-${view.id}`}'));
  assert.ok(panel.includes('setOpenOffices((prev) => ({ ...prev, [view.id]: !(prev[view.id] ?? defaultOpen) }))'));
  assert.ok(panel.includes('{!open && reason ? ('), 'collapsed card still shows the blocking reason');
  assert.ok(panel.includes('id={`office-practice-body-${view.id}`}'));
  assert.ok(panel.includes('hidden={!open}'), 'body is hidden while collapsed but stays in the DOM');
  const bodyStart = panel.indexOf('id={`office-practice-body-${view.id}`}');
  const bodyEnd = panel.indexOf('</article>', bodyStart);
  const body = panel.slice(bodyStart, bodyEnd);
  assert.ok(body.includes('<img') && body.includes('{view.blurb}'), 'art and blurb live inside the body');
  assert.ok(body.includes('office-practice-subject-${view.id}') || body.includes('data-testid={`office-practice-subject-${view.id}`}'));
  assert.ok(body.includes('view.protocols.map((protocol) => {'), 'protocol buttons live inside the collapsible body');

  // Lock/readiness comes from the pure view, not string sniffing.
  assert.ok(panel.includes('const officeLocked = !view.officeHeld;'), 'lock state derives from officeHeld');
  assert.equal(panel.includes('reason.startsWith('), false, 'no longer sniffs reason prefixes');
  assert.equal(panel.includes("Requires the office of"), false, 'no hard-coded office-required reason');
  assert.ok(panel.includes("const reason = view.protocols.find((p) => !p.available)?.reason ?? '';"));
  assert.ok(panel.includes(`officeLocked
              ? 'OFFICE REQUIRED'`), 'locked badge still shown');
  assert.ok(panel.includes("data-practice-office-held={officeLocked ? 'false' : 'true'}"));

  // Chancery Audit strip and per-protocol audit verdicts.
  assert.ok(panel.includes('data-testid="office-practica-audit"'));
  assert.ok(panel.includes("data-markus-in-power={inPower ? 'true' : 'false'}"));
  assert.ok(panel.includes('const inPower = isMarkusInPower(campaign) && !campaign.endingReached;'));
  assert.ok(panel.includes('if (!isMarkusInPower(campaign) || campaign.endingReached)'), 'ending state shows advisory copy');
  assert.ok(panel.includes('{markusStandingLine(campaign)}'));
  assert.ok(panel.includes('Chancery Audit · Markus Vellus'));
  assert.ok(panel.includes('markusPurgeImminent(campaign)'));
  assert.ok(panel.includes('markusStandingTier(campaign.markusDispleasure)'));
  assert.ok(panel.includes('CHANCERY_AUDIT_LABELS[protocol.auditVerdict]'));
  assert.ok(panel.includes('data-testid={`office-practice-audit-${view.id}-${protocol.id}`}'));
  assert.ok(panel.includes('data-audit-verdict={protocol.auditVerdict}'));
  assert.ok(panel.includes('{auditLabel}'));
  assert.ok(panel.includes('“{protocol.auditRemark}”'), 'audit remark is quoted on each protocol');
  assert.ok(panel.includes('CHANCERY_AUDIT_LABELS[protocol.auditVerdict]'));
  assert.ok(panel.includes('CHANCERY_AUDIT_GLOSS[protocol.auditVerdict]'));
  assert.ok(panel.includes('title={tooltip}'), 'protocol tooltip is wired');
  assert.ok(panel.includes('const tooltip = protocolTooltip(protocol);'));
  assert.ok(panel.includes('return `${protocol.available ? protocol.effect : `${protocol.reason} ${protocol.effect}`} — ${audit}`;'));
}],
  ['OfficePracticesPanel shows the wave 22 crests and the Chancery’s Purse UI', async () => {
  const panel = await read('src/components/OfficePracticesPanel.tsx');

  // Audit strip: the editorial Markus art is retained alongside the new 80x80
  // Chancery crest, which greys out while the seal is advisory.
  const auditStart = panel.indexOf('data-testid="office-practica-audit"');
  const auditEnd = panel.indexOf('data-testid="office-practice-purse-copy"');
  assert.ok(auditStart > 0 && auditEnd > auditStart, 'audit strip block is present');
  const audit = panel.slice(auditStart, auditEnd);
  assert.ok(audit.includes('src={ASSET_PATHS.officeMarkusAuditArt}'), 'editorial Markus audit art remains');
  assert.ok(audit.includes('src={OFFICE_CHANCERY_CREST}'), 'chancery crest is rendered in the audit strip');
  assert.ok(audit.includes('data-testid="office-chancery-crest"'));
  assert.match(audit, /className=\{`hidden h-20 w-20 shrink-0 rounded-full object-cover[^`]*\$\{\s*inPower \?/, 'chancery crest is 80x80 with inPower styling');
  assert.match(audit, /inPower \? 'shadow-\[0_0_18px_rgba\(200,155,84,0\.35\)\]' : 'grayscale opacity-60'/, 'chancery crest greyed out without power');
  assert.ok(audit.includes('aria-hidden="true"'));
  // Existing audit strip grayscale logic for the editorial plate stays.
  assert.ok(panel.includes("inPower ? '' : 'grayscale opacity-60'"), 'editorial plate keeps its advisory grayscale');

  // Purse copy: both the in-power and advisory strings exist verbatim.
  assert.ok(panel.includes('data-testid="office-practice-purse-copy"'));
  assert.ok(
    panel.includes(
      '`The Chancery’s Purse · this cycle he pays ${CHANCERY_PURSE_DA} DA for the marked rite in each office. His audit still takes its due.`'
    ),
    'in-power purse copy pinned'
  );
  assert.ok(panel.includes('His audit still takes its due.'), 'audit due caveat stays in the copy');
  assert.ok(
    panel.includes(
      "'The Chancery’s Purse · the rite is marked in the margin; no stipend is paid while the seal is advisory.'"
    ),
    'advisory purse copy pinned'
  );

  // Accordion header crest per office, keyed by the engine view id.
  assert.ok(panel.includes('src={OFFICE_CRESTS[view.id]}'), 'per-office crest maps through OFFICE_CRESTS');
  assert.ok(panel.includes('data-testid={`office-crest-${view.id}`}'));
  const toggleStart = panel.indexOf('data-testid={`office-practice-toggle-${view.id}`}');
  const bodyStart = panel.indexOf('id={`office-practice-body-${view.id}`}');
  const header = panel.slice(toggleStart, bodyStart);
  assert.ok(header.includes('src={OFFICE_CRESTS[view.id]}'), 'crest lives inside the accordion header button');
  assert.ok(header.includes('data-testid={`office-crest-${view.id}`}'));
  assert.ok(header.includes('aria-expanded={open}'), 'accordion toggle/aria pins survive');
  assert.ok(header.includes('aria-controls={`office-practice-body-${view.id}`}'));

  // Audit chip is now a rounded pill; the conditional purse chip is a rounded pill too.
  const auditChipStart = panel.indexOf('data-testid={`office-practice-audit-${view.id}-${protocol.id}`}');
  const auditChipEnd = panel.indexOf('</span>', auditChipStart);
  const auditChip = panel.slice(auditChipStart, auditChipEnd);
  assert.ok(auditChip.includes('rounded-full border px-1.5'), 'audit chip uses rounded-full pill');
  assert.ok(auditChip.includes('{auditLabel}'), 'audit chip still shows the verdict label');

  assert.ok(panel.includes('const isPurseMarked ='), 'isPurseMarked is computed');
  assert.ok(panel.includes('protocol.markedForPurse ||'), 'purse marking uses the engine flag');
  assert.ok(
    panel.includes("(!inPower && chanceryChoiceProtocolId(view.id, campaign.cycle) === protocol.id)"),
    'advisory fallback derives the marked protocol through chanceryChoiceProtocolId'
  );
  assert.ok(panel.includes('{isPurseMarked && ('), 'purse chip is conditional');
  assert.ok(panel.includes('data-testid={`office-practice-purse-${view.id}-${protocol.id}`}'));
  assert.ok(panel.includes('protocol.markedForPurse') && panel.includes('chanceryChoiceProtocolId'));
  assert.ok(panel.includes('`His purse · +${CHANCERY_PURSE_DA} DA`'), 'in-power purse chip names the stipend');
  assert.ok(panel.includes("'Marked in the margin'"), 'advisory purse chip fallback copy');
  assert.ok(panel.includes('chanceryChoiceProtocolId(view.id, campaign.cycle)'));
}],
  ['PolityView mounts OfficePracticesPanel full-width after the callings panel and forwards the callback', async () => {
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
}],
  ['App forwards office practices to the engine and applies psych states to both spectator launch paths before boons', async () => {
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
}],
];





test('officePracticesUi.test.ts — 5 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'officePracticesUi.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

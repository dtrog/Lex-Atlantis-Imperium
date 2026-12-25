// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { currentNewPlayerStep, newPlayerPath, newPlayerPathSteps } from './newPlayerPath';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

function fresh(overrides: Partial<CampaignState> = {}): CampaignState {
  return { ...createInitialCampaign(PROFILE), ...overrides };
}

function heir(madchenEnrolled = false): DynastyHeir {
  return {
    id: 'heir_blade',
    name: 'Sexta Vex',
    gender: 'female',
    stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 4, resilience: 5 },
    generation: 2,
    bornCycle: 0,
    ageCycles: 4,
    parentSpouseName: 'Livia Vex',
    inheritedTraitIds: [],
    potentialStats: {},
    doctrineFocus: 'Martial',
    isDesignatedHeir: false,
    tutoringLevel: 0,
    affinity: 40,
    politicalStance: 'Civic Reform',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
    psyche: 100,
    ...(madchenEnrolled ? { madchen: { enrolled: true, trainingCycles: 0, graduated: false } } : {}),
    combatXp: 0,
    combatLevel: 1,
  } as unknown as DynastyHeir;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Wave 105 new player path — the five milestones are in the owner’s order and a fresh campaign points at “Be vetted”', () => {
    const path = newPlayerPath(fresh());
    assert.deepEqual(
      path.steps.map((s) => s.id),
      ['vetted', 'vetting_agent', 'spouse', 'heirs', 'madchen']
    );
    assert.equal(path.done, 0);
    assert.equal(path.total, 5);
    assert.equal(path.complete, false);
    assert.equal(path.current?.id, 'vetted');
    assert.equal(newPlayerPathSteps(fresh()).filter((s) => s.active).length, 1, 'exactly one active step');
    assert.equal(currentNewPlayerStep(fresh())?.theater, 'world3d');
  }],
  ['Wave 105 new player path — each milestone ticks from real campaign state, in order, until the road is complete', () => {
    let c = fresh();
    c = { ...c, vetting: { ...c.vetting, completed: true } };
    assert.equal(newPlayerPath(c).current?.id, 'vetting_agent');
    assert.equal(newPlayerPath(c).steps.find((s) => s.id === 'vetted')?.done, true);

    c = { ...c, currentOfficeId: 'vetting_agent' };
    assert.equal(newPlayerPath(c).current?.id, 'spouse');
    assert.equal(newPlayerPath(c).done, 2);

    c = { ...c, dynasty: { ...c.dynasty, spouseName: 'Livia Vex' } };
    assert.equal(newPlayerPath(c).current?.id, 'heirs');
    assert.equal(newPlayerPath(c).done, 3);

    c = { ...c, dynasty: { ...c.dynasty, heirs: [heir(false)] } };
    assert.equal(newPlayerPath(c).current?.id, 'madchen');
    assert.equal(newPlayerPath(c).done, 4);

    c = { ...c, dynasty: { ...c.dynasty, heirs: [heir(true)] } };
    const donePath = newPlayerPath(c);
    assert.equal(donePath.complete, true);
    assert.equal(donePath.current, null);
    assert.equal(donePath.done, 5);
  }],
  ['Wave 105 new player path — a different office does not count as becoming a Vetting Agent, and progress never hides the first unfinished step', () => {
    let c = fresh({ vetting: { ...fresh().vetting, completed: true } });
    c = { ...c, currentOfficeId: 'legifer' };
    assert.equal(newPlayerPath(c).steps.find((s) => s.id === 'vetting_agent')?.done, false);
    assert.equal(newPlayerPath(c).current?.id, 'vetting_agent');

    // Even if a later milestone is already true, the first unfinished step stays the pointer.
    const odd = fresh({ dynasty: { ...fresh().dynasty, spouseName: 'Livia Vex' } });
    const path = newPlayerPath(odd);
    assert.equal(path.current?.id, 'vetted');
    assert.equal(path.steps.find((s) => s.id === 'spouse')?.done, true);
    assert.equal(path.steps.filter((s) => s.active).length, 1);
  }],
  ['Wave 105 new player path — the panel renders the five steps, with only the first active and its CTA present', async () => {
    const React = await import('react');
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { default: NewPlayerPathPanel } = await import('../components/NewPlayerPathPanel');
    const html = renderToStaticMarkup(
      React.createElement(NewPlayerPathPanel, { campaign: fresh(), onGo: () => {} })
    );
    assert.ok(html.includes('data-testid="new-player-path-panel"'));
    for (const id of ['vetted', 'vetting_agent', 'spouse', 'heirs', 'madchen']) {
      assert.ok(html.includes(`data-testid="new-player-path-step-${id}"`), `step ${id} rendered`);
    }
    assert.ok(html.includes('data-testid="new-player-path-cta-vetted"'), 'the be-vetted CTA is in the card');
    assert.equal((html.match(/data-active="true"/g) ?? []).length, 1, 'one active step');
  }],
  ['Wave 105 new player path — the real engines walk the arc: inquiries → duel → office → courtship → marriage → heir → Mädchen', async () => {
  const { answerVettingInquiry, applyForDoctrinalOffice, completeVettingDuel } = await import(
    './polityEngine'
  );
  const { courtAgent, proposeMarriage, welcomeHeir } = await import('./lifeSimEngine');
  const { enrollInMadchen, hasMadchenPotential } = await import('./madchenEngine');
  const { newPlayerPathObjective, newPlayerPathProgress } = await import('./newPlayerPath');

  let c = fresh();
  assert.equal(newPlayerPathProgress(c).done, 0);

  // 1. Answer Examinator-III's four inquiries, then win the Regula Octava duel.
  for (const inq of c.vetting.inquiries ?? []) {
    const aligned = inq.options.findIndex((o) => o.isAligned);
    assert.ok(aligned >= 0, `inquiry ${inq.id} has an aligned option`);
    const res = answerVettingInquiry(c, inq.id, aligned);
    assert.equal(res.accepted, true);
    c = res.state;
  }
  let step = currentNewPlayerStep(c)!;
  assert.equal(step.id, 'vetted');
  assert.equal(step.cta, 'Enter Regula Octava Duel');
  assert.equal(step.progressLabel, '4/4 inquiries answered');
  c = completeVettingDuel(c);
  assert.equal(c.vetting.completed, true);
  assert.equal(newPlayerPath(c).current?.id, 'vetting_agent');

  // 2. Take the Vetting Agent office.
  const application = applyForDoctrinalOffice(
    c,
    'vetting_agent',
    'I swear allegiance to Lex Atlantis under §9999.9999 and accept examination duties.',
  );
  assert.equal(application.approved, true, application.message);
  c = application.state;
  assert.equal(newPlayerPath(c).current?.id, 'spouse');

  // 3. Court a compatible citizen with gifts until they will propose.
  const citizen = c.autonomousAgents.find(
    (a) => Math.abs(a.ethicalScore - c.ethicalScore) <= 50,
  );
  assert.ok(citizen, 'an aligned citizen exists');
  c = { ...c, dinarii: 1000 };
  for (let i = 0; i < 6; i += 1) {
    const gift = courtAgent(c, citizen!.id, 'gift');
    assert.equal(gift.ok, true, gift.message);
    c = gift.state;
  }
  step = currentNewPlayerStep(c)!;
  assert.equal(step.id, 'spouse');
  assert.match(step.instruction, /is ready/);
  const wed = proposeMarriage(c, citizen!.id);
  assert.equal(wed.ok, true, wed.message);
  c = wed.state;
  assert.equal(newPlayerPath(c).current?.id, 'heirs');

  // 4. Welcome the first heir — the firstborn of the house is a daughter.
  const born = welcomeHeir(c, 'Tiberia', 'Jurisprudence');
  assert.equal(born.ok, true, born.message);
  c = born.state;
  const daughter = c.dynasty.heirs[0];
  assert.equal(daughter.gender, 'female');
  assert.equal(hasMadchenPotential(daughter).potential, true);
  step = currentNewPlayerStep(c)!;
  assert.equal(step.id, 'madchen');
  assert.equal(step.cta, 'Open the Heir Card');
  assert.equal(step.anchor, 'domus-heir-card');
  assert.equal(step.theater, 'polity');
  assert.equal(step.politySubTab, 'lineage');
  assert.match(step.instruction, /Tiberia/);

  // 5. Enrol her in the Atlantis Mädchen — the road is complete.
  const enrolled = enrollInMadchen(c, daughter.id);
  assert.equal(enrolled.ok, true, enrolled.message);
  c = enrolled.state;
  const path = newPlayerPath(c);
  assert.equal(path.complete, true);
  assert.equal(path.done, 5);
  assert.equal(path.current, null);
  assert.deepEqual(
    path.steps.map((s) => s.done),
    [true, true, true, true, true],
  );
  assert.equal(newPlayerPathProgress(c).complete, true);

  // The panel's CTA adapter lands on the same screens as the real guide.
  const objective = newPlayerPathObjective(path.steps[0]);
  assert.equal(objective.id, 'newplayer_vetted');
  assert.equal(objective.theater, 'world3d');
  assert.equal(objective.done, true);
  }],
  ['Wave 105 new player path — the panel folds for a mid-path save and a collapsed row still offers the next CTA', async () => {
  const React = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { default: NewPlayerPathPanel } = await import('../components/NewPlayerPathPanel');

  const mid: CampaignState = {
    ...fresh(),
    vetting: { ...fresh().vetting, completed: true },
  };
  const folded = renderToStaticMarkup(
    React.createElement(NewPlayerPathPanel, { campaign: mid, onGo: () => {} }),
  );
  assert.ok(folded.includes('data-testid="new-player-path-panel"'));
  assert.ok(folded.includes('data-testid="new-player-path-cta-vetting_agent"'));
  assert.equal(folded.includes('data-testid="new-player-path-step-vetted"'), false);
  assert.ok(folded.includes('New player path 1/5'));

  const opened = renderToStaticMarkup(
    React.createElement(NewPlayerPathPanel, { campaign: mid, onGo: () => {}, defaultOpen: true }),
  );
  assert.ok(opened.includes('data-testid="new-player-path-step-vetted"'));
  assert.match(opened, /data-testid="new-player-path-step-vetted"[^>]*data-status="done"/);
  assert.match(opened, /data-testid="new-player-path-step-vetting_agent"[^>]*data-status="current"/);
  assert.match(opened, /data-testid="new-player-path-step-spouse"[^>]*data-status="locked"/);
  assert.equal((opened.match(/data-active="true"/g) ?? []).length, 1);
  }],
];


test('newPlayerPath.test.ts — 6 cases', async () => {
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
    failures.length + ' of ' + CASES.length + ' case(s) failed in ' + 'newPlayerPath.test.ts' + ':\n' + lines.join('\n'),
    { cause: failures.map(({ error }) => error) }
  );
});

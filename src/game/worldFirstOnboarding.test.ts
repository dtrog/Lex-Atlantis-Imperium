// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BattleSummary, type BattleRoleReveal } from '../components/BattleSummary';
import { civicRoleDuties, performCivicRoleDuty } from './civicRoleEngine';
import { answerVettingInquiry, completeVettingDuel, VETTING_INQUIRIES } from './polityEngine';
import { getGuidedNextStep } from './progressionGuide';
import { createInitialCampaign } from './strategyEngine';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (rel: string) => readFile(path.join(here, '..', rel), 'utf8');
const PROFILE = {
  name: 'Aurelia Vex',
  gender: 'female' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

function citizenCampaign() {
  let state = createInitialCampaign(PROFILE);
  for (const inq of state.vetting.inquiries ?? VETTING_INQUIRIES) {
    const idx = inq.options.findIndex((option) => option.isAligned);
    state = answerVettingInquiry(state, inq.id, idx).state;
  }
  return completeVettingDuel(state);
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['a clean new campaign opens the 3D city and the 2D trial is read-only', async () => {
  const app = await read('App.tsx');
  const start = app.slice(app.indexOf('const startNewCampaign'), app.indexOf('const resumeSavedCampaign'));
  assert.ok(start.includes("setTheater('world3d')"), 'startNewCampaign must land on 3D Imperium');
  assert.equal(start.includes("setTheater('polity')"), false, 'startNewCampaign must not open Polity');

  const polity = await read('components/PolityView.tsx');
  const trialStart = polity.indexOf("if (stage === 'vetting') {");
  const trialEnd = polity.indexOf('const playerPortrait =', trialStart);
  const trial = polity.slice(trialStart, trialEnd);
  assert.ok(trial.includes('data-testid="enter-trial-in-city"'), 'the docket offers one city CTA');
  assert.ok(trial.includes('onEnterTrialInCity'), 'the CTA is wired to the city callback');
  assert.equal(trial.includes('onAnswerVetting('), false, 'the 2D docket must not answer inquiries');
  assert.equal(trial.includes('vetting-duel-cta"'), false, 'the 2D docket must not launch the duel');
  assert.equal(trial.includes('vetting-duel-cta`'), false, 'the 2D docket must not launch the duel');
}],
  ['the won Regula Octava reveals the civic role and returns to the street', async () => {
  const app = await read('App.tsx');
  const conclude = app.slice(app.indexOf('const handleConcludeCombat'), app.indexOf('const handleSetArenaShowPlan'));
  assert.ok(conclude.includes("combat.missionType === 'brawl' || combat.missionType === 'gladiator_games'"), 'brawl/games keep their Polity fallback');
  assert.ok(conclude.includes("combat.arenaOrigin === 'world3d'"), 'a world-launched gladiator show returns to the 3D arena');
  assert.ok(conclude.includes('roleReveal'), 'the battle summary carries a civic role reveal');
  assert.ok(conclude.includes("combat.missionType === 'vetting_duel' && next.vetting.completed"), 'reveal is gated to a won vetting duel');
  assert.ok(conclude.includes('civicRoleDuties(next)'), 'reveal lists the three role duties');
  assert.ok(app.includes('roleReveal={battleSummary.roleReveal}'), 'BattleSummary receives the reveal');

  const reveal: BattleRoleReveal = {
    name: 'Citizen',
    latin: 'Civis Atlantis',
    verb: 'help',
    summary: 'A civic role in the city.',
    accent: '#D4A44A',
    duties: [
      { post: 'I', title: 'The Water Rota' },
      { post: 'II', title: 'The Leaking Landing' },
      { post: 'III', title: 'Lamps Over the Night Market' },
    ],
  };
  const html = renderToStaticMarkup(
    React.createElement(BattleSummary, {
      victory: true,
      xpEarned: 100,
      dinariiEarned: 40,
      levelBefore: 1,
      levelAfter: 2,
      skillPointsGained: 1,
      newMaxAp: 2,
      roleReveal: reveal,
      onDismiss: () => {},
    }),
  );
  assert.ok(html.includes('data-testid="civic-role-reveal"'));
  assert.match(html, /Citizen · Civis Atlantis · help/);
  assert.match(html, /The Water Rota/);
  assert.match(html, /The Leaking Landing/);
  assert.match(html, /Lamps Over the Night Market/);
  assert.match(html, /Walk the Civic Quarter/);
}],
  ['after sealing a duty the Next step points at the next ready post in 3D', () => {
  const citizen = citizenCampaign();
  const ready = civicRoleDuties(citizen).find(
    (entry) => !entry.locked && !entry.completedThisCycle && !entry.reason,
  );
  assert.ok(ready, 'a fresh citizen has a ready duty');
  const result = performCivicRoleDuty(citizen, ready!.duty.id, ready!.duty.choices[0].id);
  assert.equal(result.ok, true, result.message);
  const next = result.state;
  const expected = civicRoleDuties(next).find(
    (entry) => !entry.locked && !entry.completedThisCycle && !entry.reason,
  );
  assert.ok(expected, 'another post is still ready after the first seal');
  const step = getGuidedNextStep(next);
  assert.equal(step.theater, 'world3d', 'the next step stays in the 3D city, not 2D Skills');
  assert.match(step.title, /^Take Post /);
  assert.match(step.title, new RegExp(expected!.duty.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.equal(step.cta, `Take Post ${['I', 'II', 'III'][expected!.index]}`);
}],
  ['TTS wiring voices the Trial, the dossier Speak button and the first gesture', async () => {
  const app = await read('App.tsx');
  const overlay = await read('components/VettingSpeechOverlay.tsx');
  const world = await read('components/ImperiumWorld3DView.tsx');
  assert.ok(app.includes('voiceEngine.unlock()'), 'the first gesture primes speech');
  assert.ok(app.includes("speaker: 'examinator'"), 'the verdict is spoken as Examinator');
  assert.ok(overlay.includes('voiceEngine.speak(pendingInquiry.question'), 'the current question is voiced');
  assert.ok(overlay.includes('All four inquiries are recorded. Only the sand remains.'), 'the duel call is voiced');
  assert.ok(world.includes('data-testid="world3d-voice-dossier"'), 'the dossier exposes one explicit Speak button');
  assert.ok(world.includes('voiceSpeakerForEntity(selectedEntity.id)'), 'the dossier casts by entity');
}],
];




test('worldFirstOnboarding.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'worldFirstOnboarding.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createInitialCampaign } from './strategyEngine';
import { answerVettingInquiry, completeVettingDuel, VETTING_INQUIRIES } from './polityEngine';
import { CIVIC_DUTIES } from './civicRoleEngine';
import MadchenOperationsPanel from '../components/MadchenOperationsPanel';
import { madchenOperationReadiness, performMadchenOperation, stepMadchenHunger } from './madchenOperations';
import { enrollInJungen, performJungenRite } from './jungenEngine';
import {
  canAccessStageFeature,
  deriveProgressionStage,
  getAllowedPolitySubTabsForStage,
  getAllowedTheatersForStage,
  getCampaignObjectives,
  getGuidedNextStep,
  nextObjectives,
} from './progressionGuide';
import type { CampaignState, DynastyHeir } from './types';

/** Wave 118 — the four mind rites need a live target proof, never a mirror drill. */
const RITE_PROOFS = {
  zersetzung: { targetId: 'agent_aurelia' },
  torture: { victimId: 'beast_molossian_hound' },
  interrogation: { prisonerId: 'prisoner_guide_rite', infoYield: 40 },
  splicing: { beastId: 'wolf', subjectId: 'slave_guide_rite', subjectKind: 'slave' as const, mutagenId: 'mutagen_mild' },
};

const PROFILE = {
  name: 'Aurelia Vex',
  gender: 'female' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['a new campaign starts with the vetting objective', () => {
  const base = createInitialCampaign(PROFILE);
  const objectives = getCampaignObjectives(base);
  assert.ok(objectives.length >= 8);
  assert.equal(objectives[0].id, 'vetting');
  assert.equal(objectives[0].done, false);
  const { next, done, total } = nextObjectives(base, 3);
  assert.equal(next.length, 3);
  assert.equal(done, 0);
  assert.equal(total, objectives.length);
}],
  ['objectives complete as the campaign advances (first_arena uses gladiatorWins)', () => {
  const base = createInitialCampaign(PROFILE);
  const tournamentsOnly: CampaignState = {
    ...base,
    vetting: { ...base.vetting, completed: true },
    gladiatorWins: 0,
    arenaRecord: { tournamentsHeld: 2, tournamentsWon: 2, spectacleHigh: 40, crowdFervor: 20 },
  };
  assert.equal(
    getCampaignObjectives(tournamentsOnly).find((o) => o.id === 'first_arena')?.done,
    false,
    'legacy auto-tournament count must not complete first_arena'
  );

  const advanced: CampaignState = {
    ...base,
    vetting: { ...base.vetting, completed: true },
    gladiatorWins: 1,
    researchedTechs: ['aether_condenser'],
    powerPlants: [{ id: 'plant_1', name: 'Aether Coil', tier: 1, output: 20, builtCycle: 1 }],
    wonderWeapons: ['sonnengewehr'],
    imperatorArenaDemand: null,
  };
  const objectives = getCampaignObjectives(advanced);
  const byId = new Map(objectives.map((o) => [o.id, o]));
  assert.equal(byId.get('vetting')?.done, true);
  assert.equal(byId.get('first_arena')?.done, true);
  assert.equal(byId.get('first_research')?.done, true);
  assert.equal(byId.get('power_plant')?.done, true);
  assert.equal(byId.get('first_wunderwaffe')?.done, true);
}],
  ['a standing Imperator demand is surfaced with its reward', () => {
  const base = createInitialCampaign(PROFILE);
  const withDemand: CampaignState = {
    ...base,
    imperatorArenaDemand: {
      id: 'demand_ui',
      cycle: 2,
      title: 'The Gilded Pram',
      description: 'The Imperator wants a humiliation.',
      category: 'any',
      requiredTags: ['humiliated'],
      minSpectacle: 50,
      rewardDinarii: 300,
      rewardFervor: 12,
      suspicionOnFail: 10,
      tone: 'humiliation',
    },
  };
  const objective = getCampaignObjectives(withDemand).find((o) => o.id === 'imperator_demand');
  assert.ok(objective);
  assert.equal(objective!.done, false);
  assert.match(objective!.detail, /300 DA/);
  assert.match(objective!.detail, /Gilded Pram/);
}],
  ['deriveProgressionStage progresses cleanly through all 5 stages without skipping citizen', () => {
  let state = createInitialCampaign(PROFILE);
  assert.equal(deriveProgressionStage(state), 'vetting');
  assert.deepEqual(getAllowedTheatersForStage('vetting', false), ['polity', 'world3d', 'codex']);
  assert.deepEqual(getAllowedTheatersForStage('vetting', true), ['polity', 'world3d', 'codex', 'combat']);
  assert.deepEqual(getAllowedPolitySubTabsForStage('vetting'), []);
  assert.equal(canAccessStageFeature(state, 'wartable'), false);
  assert.equal(canAccessStageFeature(state, 'vetting_trial'), true);

  // Answer all 4 vetting inquiries and win Regula Octava -> must land in 'citizen' at 20% dominance!
  for (const inq of state.vetting.inquiries ?? VETTING_INQUIRIES) {
    const idx = inq.options.findIndex((o) => o.isAligned);
    state = answerVettingInquiry(state, inq.id, idx).state;
  }
  state = completeVettingDuel(state);
  assert.equal(state.vetting.completed, true);
  assert.equal(state.dominance, 20, 'vetting completion adds +2% Dominance (18 -> 20)');
  assert.equal(deriveProgressionStage(state), 'citizen', 'citizen stage is never skipped');
  assert.deepEqual(getAllowedTheatersForStage('citizen', false), [
    'polity',
    'world3d',
    'skills',
    'armory',
    'codex',
  ]);
  assert.equal(canAccessStageFeature(state, 'alley_brawl'), true);
  assert.equal(canAccessStageFeature(state, 'wartable'), false);

  // Magistrate unlocks on Rank 2 office (e.g. vetting_agent) or dom >= 26 or cycle >= 3
  const magistrate: CampaignState = { ...state, currentOfficeId: 'vetting_agent' };
  assert.equal(deriveProgressionStage(magistrate), 'magistrate');
  assert.equal(canAccessStageFeature(magistrate, 'wartable'), true);
  assert.equal(canAccessStageFeature(magistrate, 'polity_lineage'), false);

  // Domus unlocks on courtship progress > 0, marriage, heirs, Rank >= 3, or dom >= 28
  const domus: CampaignState = {
    ...magistrate,
    courtship: { agentId: 'agent_aurelia', progress: 20, giftsGiven: 1, chatRounds: 0 },
  };
  assert.equal(deriveProgressionStage(domus), 'domus');
  assert.equal(canAccessStageFeature(domus, 'polity_lineage'), true);
  assert.equal(canAccessStageFeature(domus, 'wunderwaffen'), false);

  // Hegemon unlocks on Rank >= 4 or dominance >= 45
  const hegemon: CampaignState = { ...domus, dominance: 45 };
  assert.equal(deriveProgressionStage(hegemon), 'hegemon');
  assert.equal(canAccessStageFeature(hegemon, 'swarms'), true);
  assert.equal(canAccessStageFeature(hegemon, 'wunderwaffen'), true);

  // Guided next steps reflect each stage cleanly
  assert.equal(getGuidedNextStep(createInitialCampaign(PROFILE)).stageNumber, 1);
  assert.equal(getGuidedNextStep(state).stageNumber, 2);
  assert.equal(getGuidedNextStep(magistrate).stageNumber, 3);
  assert.equal(getGuidedNextStep(domus).stageNumber, 4);
  assert.equal(getGuidedNextStep(hegemon).stageNumber, 5);
}],
  ['W2-KINDS-02 + W2-PK-94 — a Stage-4 household is guided to the Domus Hub, never to the Hegemon-gated Vice & Labs tab', () => {
  const base = createInitialCampaign(PROFILE);
  const household: CampaignState = {
    ...base,
    vetting: { ...base.vetting, completed: true },
    currentOfficeId: 'civis',
    unlockedOfficeIds: ['aspirans', 'civis'],
    dominance: 30,
    cycle: 2,
    dynasty: {
      ...base.dynasty,
      spouseName: 'Livia Vex',
      heirs: [
        {
          id: 'heir_guide',
          name: 'Aemilia Vex',
          gender: 'female',
          // Grit below the Mädchen bar: the guide stays on the Domus Hub rite.
          stats: { might: 2, agility: 2, intellect: 5, charisma: 5, cunning: 4, resilience: 2 },
          generation: 2,
          bornCycle: 1,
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
        },
      ],
    },
  };
  const guided = getGuidedNextStep(household);
  assert.equal(guided.title, 'Hold a rite in the Domus Hub');
  assert.doesNotMatch(guided.detail, /Vice & Labs/, 'a Domus household cannot open the Vice & Labs tab');
  assert.match(guided.detail, /Ascetic Observance/, 'it points at the ascetic practice that is actually unlocked at Domus');
  assert.match(guided.detail, /coin-costing vow/);
  assert.match(guided.detail, /25 \+ floor\(Auctoritas \/ 5\) DA/);
  assert.doesNotMatch(guided.detail, /Take Soma/, 'the player habit dose needs the Hegemon Vice & Labs tab');
  // No Domus objective detail may send the player to a tab they cannot open.
  const domusObjectives = getCampaignObjectives(household);
  assert.ok(domusObjectives.length > 0);
  for (const objective of domusObjectives) {
    assert.doesNotMatch(objective.detail ?? '', /Vice & Labs/, `objective "${objective.id}" must not name Vice & Labs at Domus`);
  }

  // Stage 5 also names where the dark instruments live.
  const hegemon = getGuidedNextStep({ ...household, dominance: 45 });
  assert.equal(hegemon.stageNumber, 5);
  assert.match(hegemon.detail, /Operative Cadre|interrogation theatre|Vice & Labs/);

  // Copy-only: the stage itself is unchanged.
  assert.equal(deriveProgressionStage(household), 'domus');
  assert.equal(deriveProgressionStage({ ...household, dominance: 45 }), 'hegemon');
}],
  ["W2-KINDS-02 — the Broker's Scale objective is shown until the last result paid coin", () => {
  const base = createInitialCampaign(PROFILE);
  const before = getCampaignObjectives(base).find((o) => o.id === 'brokers_scale');
  assert.ok(before, 'the dark-signpost objective is listed');
  assert.equal(before?.done, false);
  assert.match(before?.title ?? '', /Gutter's Cut/);
  assert.match(before?.detail ?? '', /Broker's Scale/);
  assert.match(before?.detail ?? '', /Gutter's Cut/);
  assert.ok(before && before.priority > 5, 'it does not displace the opening objectives');

  // The Gutter's Cut by definition is the choice whose effects pay coin.
  const paid = civicDutyChoices().find(({ choice }) => (choice.effects.dinarii ?? 0) > 0);
  assert.ok(paid, 'at least one authored choice pays coin');
  const took: CampaignState = {
    ...base,
    civicRole: {
      ...(base.civicRole ?? {}),
      lastResult: {
        dutyId: paid!.duty.id,
        choiceId: paid!.choice.id,
        label: `${paid!.duty.title} — ${paid!.choice.label}`,
        text: paid!.choice.outcome,
        cycle: 2,
      },
    },
  };
  const after = getCampaignObjectives(took).find((o) => o.id === 'brokers_scale');
  assert.equal(after?.done, true, 'a recorded paying choice marks the cut as taken');

  const notPaid = civicDutyChoices().find(({ choice }) => (choice.effects.dinarii ?? 0) <= 0);
  assert.ok(notPaid);
  const clean: CampaignState = {
    ...base,
    civicRole: {
      ...(base.civicRole ?? {}),
      lastResult: {
        dutyId: notPaid!.duty.id,
        choiceId: notPaid!.choice.id,
        label: `${notPaid!.duty.title} — ${notPaid!.choice.label}`,
        text: notPaid!.choice.outcome,
        cycle: 2,
      },
    },
  };
  assert.equal(
    getCampaignObjectives(clean).find((o) => o.id === 'brokers_scale')?.done,
    false,
    'a choice that paid nothing does not complete the dark objective'
  );
}],
  ['W2-ONBOARD-01: a fresh Elite is sent to the Mädchen Dossier, not the Domus Hub', () => {
  const elite = eliteCampaign(62);
  assert.equal(deriveProgressionStage(elite), 'domus');
  const guided = getGuidedNextStep(elite);
  assert.equal(guided.stage, 'domus');
  assert.equal(guided.cta, 'Open the Mädchen Dossier');
  assert.notEqual(guided.cta, 'Open the Domus Hub');
  assert.equal(guided.theater, 'polity');
  assert.equal(guided.politySubTab, 'lineage');
  assert.equal(guided.anchor, 'madchen-operations-panel');
  assert.match(guided.title, /Sexta Vex/);
  assert.match(guided.title, /Elite/);
  assert.match(guided.title, /Sabotage/);

  // The CTA must land on a real element: the panel carries that test id...
  const panel = readFileSync(new URL('../components/MadchenOperationsPanel.tsx', import.meta.url), 'utf8');
  assert.match(panel, /<section data-testid="madchen-operations-panel"/);
  // ...and the banner's scroll registry knows the new anchor.
  const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
  const anchors = app.match(/const GUIDE_ANCHORS = new Set\(\[([\s\S]*?)\]\);/)?.[1] ?? '';
  assert.match(anchors, /'madchen-operations-panel'/);
  // Entering through the guide intent resets the Domus tab to the House & Heirs roster.
  const polity = readFileSync(new URL('../components/PolityView.tsx', import.meta.url), 'utf8');
  assert.match(polity, /if \(externalSubTab === 'lineage'\) setDomusTab\('family'\);/);
}],
  ['W2-ONBOARD-01: the requirement text lives in the guide title because the detail is hidden below 1024px', () => {
  const camp = eliteCampaign(54);
  const third = {
    ...camp,
    dynasty: {
      ...camp.dynasty,
      heirs: [
        {
          ...camp.dynasty.heirs[0],
          madchen: {
            enrolled: true,
            trainingCycles: 4,
            graduated: false,
            firstBloodCycle: 1,
            bloodlust: 54,
            bloodRites: { completed: 3, fatalities: 2, humiliations: 2 },
          },
        },
      ],
    },
  };
  const guided = getGuidedNextStep(third);
  assert.equal(guided.cta, 'Open the Blood Rite Missions');
  assert.equal(guided.anchor, 'madchen-blood-rites');
  assert.match(guided.title, /Fourth Blood/);
  assert.match(guided.title, /Near-berserk \(bloodlust ≥ 90\)/);
  assert.match(guided.title, /rampage resolves and she graduates Elite/);
  // The banner renders guided.detail only at lg and up; the title is always shown.
  const banner = readFileSync(new URL('../components/CampaignObjectivesPanel.tsx', import.meta.url), 'utf8');
  assert.match(banner, /className="hidden lg:inline[^"]*"> — \{guided\.detail\}/);
  assert.match(banner, /font-display text-\[13px\] font-bold text-\[#F5DBA0\]">\{guided\.title\}</);
}],
  ['W2-ONBOARD-01: at BL 22 the assassination button explains itself inline, aria-describedby resolves, and the hunger hint names the next threshold', () => {
  const fresh = eliteCampaign(62);
  const target = fresh.nations.find((n) => n.id !== 'imperium' && n.regulatorAlive);
  assert.ok(target, 'a live foreign regulator is the first target');
  const sabotage = performMadchenOperation(fresh, 'heir_blade', 'sabotage', target!.id, { roll: 0.01 });
  assert.equal(sabotage.success, true);
  const bombing = performMadchenOperation(sabotage.state, 'heir_blade', 'bombing', target!.id, { roll: 0.01 });
  assert.equal(bombing.success, true);
  const afterTwo = bombing.state;
  assert.equal(afterTwo.dynasty.heirs[0].madchen?.bloodlust, 22, '62 − 15 − 25 = 22');

  const readiness = madchenOperationReadiness(afterTwo, 'heir_blade', 'assassination', target!.id);
  assert.equal(readiness.ok, false);
  assert.equal(readiness.reason, 'Assassination needs 40 bloodlust (has 22). She is too calm to take this work — let her hunger rise.');

  const guided = getGuidedNextStep(afterTwo);
  assert.equal(guided.cta, 'Open the Mädchen Dossier');
  assert.equal(guided.anchor, 'madchen-operations-panel');
  assert.equal(guided.politySubTab, 'lineage');
  assert.match(guided.title, /Assassination/);
  assert.match(guided.title, /hunger still rising/);

  const html = renderOpsPanel(afterTwo);
  // The sentence is a real text node, not only a title attribute.
  assert.ok(html.includes(`>${readiness.reason}</p>`), 'the refusal reason is visible text');
  const assassinationTag = buttonTag(html, 'madchen-op-assassination-heir_blade');
  assert.match(assassinationTag, / disabled=""/, 'assassination is disabled until 40 bloodlust');
  assert.match(assassinationTag, /title="Assassination needs 40 bloodlust \(has 22\)\. She is too calm to take this work — let her hunger rise\."/);
  const describedBy = assassinationTag.match(/aria-describedby="([^"]+)"/)?.[1];
  assert.ok(describedBy, 'the disabled button is described by the visible reason');
  const describedText = html.match(new RegExp(`<p id="${describedBy}"[^>]*>([^<]*)</p>`))?.[1];
  assert.equal(describedText, readiness.reason, 'aria-describedby resolves to that text');
  assert.ok(html.includes('data-testid="madchen-op-reason-assassination-heir_blade"'));
  // The rungs already sealed on this target are shut, say so in text and do
  // not quote a bloodlust price for finished work (BL 22 is below 25 and 15).
  for (const kind of ['sabotage', 'bombing']) {
    const tag = buttonTag(html, `madchen-op-${kind}-heir_blade`);
    assert.match(tag, / disabled=""/, `${kind} is sealed and cannot be paid for twice`);
    assert.doesNotMatch(tag, /aria-describedby=/, `${kind} is not described by a refusal it has already passed`);
    assert.match(html, new RegExp(`data-testid="madchen-op-${kind}-heir_blade"[^>]*>✓ ${kind === 'sabotage' ? 'Sabotage' : 'Bombing'} · sealed</button>`));
    assert.ok(html.includes(`data-testid="madchen-op-sealed-${kind}-heir_blade"`), `${kind} says it is sealed in visible text`);
    assert.equal(html.includes(`data-testid="madchen-op-reason-${kind}-heir_blade"`), false, `${kind} has no shortage line once sealed`);
  }
  // The only refusal left on the board is the next rung: assassination.
  assert.equal((html.match(/data-testid="madchen-op-reason-/g) ?? []).length, 1, 'one blocked rung, one reason');

  const feedBox = html.match(/data-testid="madchen-op-hunger-heir_blade"/)?.[0] ?? '';
  assert.ok(feedBox, 'the panel names the next threshold for her rising hunger');
  assert.match(html, /Her hunger rises with each cycle — the arena only eases it\. Assassination opens at 40 bloodlust \(has 22\)\./);

  // The feed button is wired to the same callback as the blood-rite CTA, which
  // App routes to the Ludi Unterkind bout with this exact heir id.
  const panel = readFileSync(new URL('../components/MadchenOperationsPanel.tsx', import.meta.url), 'utf8');
  assert.match(panel, /Her hunger rises with each cycle — the arena only eases it\. \{feedShortfall\.label\} opens at/);
  const polity = readFileSync(new URL('../components/PolityView.tsx', import.meta.url), 'utf8');
  assert.match(polity, /<MadchenOperationsPanel\s+campaign=\{campaign\}\s+onExecute=\{onExecuteMadchenOperation\}\s+onEnterBloodRite=\{onEnterMadchenBloodRite\}\s+onRollBloodlust=\{onRollMadchenBloodlust\}\s+onExecuteExecution=\{onExecuteMadchenExecution\}\s+madchenTrainingFocus=\{madchenTrainingFocusMap\}\s+onSetMadchenTrainingFocus=\{setMadchenTrainingFocus\}\s+\/>/);
  const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
  assert.match(app, /onEnterMadchenBloodRite=\{\(heirId: string\) =>\s+launchSpectatorBout\('unterkind_practice', undefined, undefined, heirId\)\s+\}/);

  // Her hunger rises each cycle; two cycles at the 12-point ceiling lift 22 to 46.
  let fed = afterTwo;
  fed = stepMadchenHunger(fed, { roll: 0.99 });
  fed = stepMadchenHunger(fed, { roll: 0.99 });
  assert.equal(fed.dynasty.heirs[0].madchen?.bloodlust, 46, '22 + 2 × 12 = 46');
  assert.equal(madchenOperationReadiness(fed, 'heir_blade', 'assassination', target!.id).ok, true);
  const readyHtml = renderOpsPanel(fed);
  assert.doesNotMatch(buttonTag(readyHtml, 'madchen-op-assassination-heir_blade'), / disabled=""/);
  assert.equal(readyHtml.includes('data-testid="madchen-op-hunger-heir_blade"'), false, 'no hunger hint once the rung is affordable');
  assert.equal(readyHtml.includes('data-testid="madchen-op-reason-assassination-heir_blade"'), false);
  // At BL 46 a sealed rung would pass its bloodlust check again — the board
  // must still keep it shut, and never offer a paid repeat of finished work.
  assert.match(buttonTag(readyHtml, 'madchen-op-sabotage-heir_blade'), / disabled=""/, 'sabotage stays sealed at 46 bloodlust');
  assert.match(buttonTag(readyHtml, 'madchen-op-bombing-heir_blade'), / disabled=""/, 'bombing stays sealed at 46 bloodlust');
  assert.ok(readyHtml.includes('data-testid="madchen-op-sealed-sabotage-heir_blade"'));
  assert.equal(readyHtml.includes('data-testid="madchen-op-reason-sabotage-heir_blade"'), false);

  // After the assassination the board refarms against the next live regulator: a visible refusal + the hunger hint.
  const assassinationResult = performMadchenOperation(fed, 'heir_blade', 'assassination', target!.id, { roll: 0.01 });
  assert.equal(assassinationResult.success, true, assassinationResult.message);
  const refarm = assassinationResult.state;
  assert.equal(refarm.dynasty.heirs[0].madchen?.bloodlust, 6, '46 − 40 = 6');
  const nextTarget = refarm.nations.find((n) => n.id !== 'imperium' && n.regulatorAlive);
  assert.ok(nextTarget && nextTarget.id !== target!.id, 'the dead regulator\'s nation leaves the target list');
  const refarmHtml = renderOpsPanel(refarm);
  const refarmReadiness = madchenOperationReadiness(refarm, 'heir_blade', 'sabotage', nextTarget!.id);
  assert.equal(refarmReadiness.ok, false);
  assert.equal(refarmReadiness.reason, 'Sabotage needs 15 bloodlust (has 6). She is too calm to take this work — let her hunger rise.');
  assert.ok(refarmHtml.includes(`>${refarmReadiness.reason}</p>`), 'the silent disabled row is replaced by the refusal sentence');
  assert.match(refarmHtml, /Her hunger rises with each cycle — the arena only eases it\. Sabotage opens at 15 bloodlust \(has 6\)\./);
  assert.ok(refarmHtml.includes(`data-testid="madchen-op-reason-sabotage-heir_blade"`));
  const refarmSabotage = buttonTag(refarmHtml, 'madchen-op-sabotage-heir_blade');
  const refarmId = refarmSabotage.match(/aria-describedby="([^"]+)"/)?.[1];
  assert.equal(refarmId, 'madchen-op-reason-sabotage-heir_blade');
  const guidedRefarm = getGuidedNextStep(refarm);
  assert.equal(guidedRefarm.anchor, 'madchen-operations-panel');
  assert.match(guidedRefarm.title, /hunger still rising/);
  assert.match(guidedRefarm.title, /Sabotage/);
}],
  ['Wave 116 — a Stage-4 son with the mind for the shadow school is guided to enrol him', () => {
  const base = createInitialCampaign(PROFILE);
  const son: DynastyHeir = {
    id: 'heir_shadow',
    name: 'Octavius Vex',
    gender: 'male',
    stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
    generation: 2,
    bornCycle: 1,
    ageCycles: 4,
    parentSpouseName: 'Livia Vex',
    inheritedTraitIds: [],
    potentialStats: {},
    doctrineFocus: 'Intrigue',
    isDesignatedHeir: false,
    tutoringLevel: 0,
    affinity: 40,
    politicalStance: 'Shadow Intrigue',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
    psyche: 100,
  };
  const household: CampaignState = {
    ...base,
    vetting: { ...base.vetting, completed: true },
    currentOfficeId: 'civis',
    unlockedOfficeIds: ['aspirans', 'civis'],
    dominance: 30,
    cycle: 2,
    dynasty: { ...base.dynasty, spouseName: 'Livia Vex', heirs: [son] },
    prisoners: [
      {
        id: 'prisoner_guide_rite',
        name: 'Crixus',
        originNationId: 'carthage',
        originNationName: 'Carthage',
        source: 'siege',
        capturedCycle: 2,
        infoValue: 40,
        broken: false,
      } as unknown as CampaignState['prisoners'][number],
    ],
    slaves: [
      {
        id: 'slave_guide_rite',
        name: 'Drusa',
        gender: 'female',
        origin: 'Test',
        capturedCycle: 2,
        stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
        working: false,
        health: 80,
        workRate: 40,
        rations: 'full',
      } as unknown as CampaignState['slaves'][number],
    ],
  };
  const guided = getGuidedNextStep(household);
  assert.equal(guided.stage, 'domus');
  assert.equal(guided.title, 'Send him to the Atlantis Jungen');
  assert.equal(guided.anchor, 'jungen-panel');
  assert.equal(guided.politySubTab, 'lineage');
  assert.match(guided.detail, /Octavius Vex/);
  assert.match(guided.detail, /Concilium Umbrae/);
  assert.match(guided.detail, /Zersetzung, torture, interrogation, splicing/);

  // once enrolled, the guide names the next rite in the fixed order
  const enrolled = enrollInJungen(household, 'heir_shadow');
  assert.equal(enrolled.ok, true, enrolled.message);
  const drilling = getGuidedNextStep(enrolled.state);
  assert.equal(drilling.anchor, 'jungen-panel');
  assert.match(drilling.title, /seal the Zersetzung rite/);
  assert.match(drilling.detail, /\(0\/4 mind rites sealed\)/);
  assert.match(drilling.detail, /Next rite: Zersetzung/);
  assert.match(drilling.detail, /Zersetzung → torture → interrogation → splicing/);
  assert.match(drilling.detail, /Four drills and all four rites make him Junge · Elite/);

  // seal every rite and finish the drills → the guide opens the mission board
  let state = enrolled.state;
  for (const kind of ['zersetzung', 'torture', 'interrogation', 'splicing'] as const) {
    const rite = performJungenRite(state, 'heir_shadow', kind, RITE_PROOFS[kind]);
    assert.equal(rite.ok, true, rite.message);
    state = rite.state;
  }
  const ready = getGuidedNextStep(state);
  assert.match(ready.title, /all four Jungen rites sealed — finish the drills/);
  assert.equal(ready.anchor, 'jungen-panel');

  const drilled: CampaignState = {
    ...state,
    dynasty: {
      ...state.dynasty,
      heirs: state.dynasty.heirs.map((h) => ({ ...h, jungen: { ...h.jungen!, trainingCycles: 4 } })),
    },
  };
  // graduation happens when the engine closes training; mirror that state for the guide
  const graduated: CampaignState = {
    ...drilled,
    dynasty: {
      ...drilled.dynasty,
      heirs: drilled.dynasty.heirs.map((h) => ({ ...h, jungen: { ...h.jungen!, graduated: true } })),
    },
  };
  const board = getGuidedNextStep(graduated);
  assert.equal(board.anchor, 'jungen-mission-board');
  assert.match(board.title, /Junge · Elite — draw the mission board for cycle 2/);
  assert.match(board.detail, /Four petitions/);
  assert.match(board.detail, /outbid/);
  assert.equal(board.politySubTab, 'lineage');
}],
];






/** The authored duty + choice pairs (used by the W2-KINDS-02 proxy test). */
function civicDutyChoices() {
  return CIVIC_DUTIES.flatMap((duty) => duty.choices.map((choice) => ({ duty, choice })));
}

// ── W2-ONBOARD-01 — the Elite Mädchen's next click is named, explained and one click away ──

function eliteHeir(bloodlust: number): DynastyHeir {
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
    madchen: {
      enrolled: true,
      trainingCycles: 4,
      graduated: true,
      firstBloodCycle: 1,
      bloodlust,
      heat: 0,
      operations: [],
    },
    combatXp: 0,
    combatLevel: 1,
  };
}

/** A Stage-4 Domus whose only Mädchen graduated with four bloods and has 3000 DA. */
function eliteCampaign(bloodlust = 62): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    vetting: { ...base.vetting, completed: true },
    currentOfficeId: 'civis',
    unlockedOfficeIds: ['aspirans', 'civis'],
    dominance: 30,
    cycle: 4,
    dinarii: 3000,
    dynasty: { ...base.dynasty, spouseName: 'Livia Vex', heirs: [eliteHeir(bloodlust)] },
  };
}

function renderOpsPanel(campaign: CampaignState): string {
  return renderToStaticMarkup(
    React.createElement(MadchenOperationsPanel, {
      campaign,
      onExecute: () => ({ ok: false, message: 'test stub' }),
      onEnterBloodRite: () => {},
    })
  );
}

function buttonTag(html: string, testId: string): string {
  return html.match(new RegExp(`<button[^>]*data-testid="${testId}"[^>]*>`))?.[0] ?? '';
}




test('progressionGuide.test.ts — 10 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'progressionGuide.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign, hasLegislativeAuthority, petitionLaw } from './strategyEngine';
import {
  conductSurveillanceSweep,
  isSpeculator,
  SPECULATOR_STATE_CONTROL_GAIN,
  stateControlSuppression,
  stepStateSecurity,
} from './stateSecurityEngine';
import { forceMarkusTakeover } from './markusTutorEngine';
import { applyForDoctrinalOffice, DOCTRINAL_OFFICES } from './polityEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const base = (): CampaignState => createInitialCampaign(PROFILE);

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the Speculator (State Security Commission) office exists', () => {
  const office = DOCTRINAL_OFFICES.find((o) => o.id === 'speculator');
  assert.ok(office, 'the State Security agent office is registered');
  assert.match(office!.councilBody, /Commissio Securitatis/i);
}],
  ['the Speculator dossier matches the State Security guide', () => {
  const office = DOCTRINAL_OFFICES.find((o) => o.id === 'speculator')!;
  assert.equal(office.rank, 6);
  assert.equal(office.title, 'Speculator Civitatis');
  assert.equal(office.latinTitle, 'Agent of the Commissio Securitatis');
  assert.equal(office.requirements.requiresOfficeId, 'legifer');
  assert.equal(office.requirements.minDominance, 55);
  assert.equal(office.requirements.minLaws, 2);
  assert.equal(office.requirements.minMissions, 2);
  assert.equal(office.requirements.applicationFee, 250);
  assert.equal(office.requirements.maxEthicalDebt, 30);
  assert.equal(office.alignmentRequirement, 'any');
  assert.equal(office.passiveBonus.schemeBonus, 12);
  assert.equal(office.passiveBonus.attackBonus, 3);
}],
  ['a successful Speculator investiture invokes the Markus takeover', () => {
  const start = base();
  const ready: CampaignState = {
    ...start,
    vetting: {
      ...start.vetting,
      completed: true,
      duelWon: true,
      passedInquiryIds: (start.vetting.inquiries ?? []).map((inquiry) => inquiry.id),
    },
    unlockedOfficeIds: Array.from(new Set([...start.unlockedOfficeIds, 'civis', 'legifer'])),
    dominance: 60,
    dinarii: 5000,
    characterStats: { ...start.characterStats, intellect: 7 },
    stats: { ...start.stats, lawsDrafted: 2, siegesWon: 1, schemesExecuted: 1 },
    alignment: { ...start.alignment, ethicalDebt: 0 },
  };

  const result = applyForDoctrinalOffice(ready, 'speculator', 'I will wear the watchers’ seal.');
  assert.equal(result.approved, true, result.message);
  assert.equal(result.votes.length, 5, 'the ordinary office is decided by the five-seat BFT');
  assert.ok(
    result.votes.filter((vote) => vote.vote === 'APPROVE').length >= 3,
    'investiture clears the ordinary 3/5 quorum'
  );
  assert.equal(result.state.currentOfficeId, 'speculator');
  assert.equal(result.state.dinarii, 5000 - 250, 'the 250 DA filing fee is paid');
  assert.equal(result.state.profile.companionId, 'markus', 'Markus installs himself at once');
  assert.equal(result.state.markusAttention?.takenOver, true);
  assert.equal(result.state.markusTakeover?.previousCompanionId, start.profile.companionId);
  assert.match(result.message, /Markus Vellus has taken his place/i);
}],
  ['holding the Speculator office tightens State Control each cycle', () => {
  const b = base();
  assert.equal(isSpeculator(b), false);
  const spec: CampaignState = { ...b, currentOfficeId: 'speculator', markusBriefing: 'Existing cycle briefing.' };
  const next = stepStateSecurity(spec);
  assert.equal(next.stateControl, (spec.stateControl ?? 0) + SPECULATOR_STATE_CONTROL_GAIN);
  assert.match(next.markusBriefing, /Existing cycle briefing/, 'the cycle briefing is preserved');
  assert.match(next.markusBriefing, /State Control 15%/, 'the Commission line is appended');
  assert.equal(stepStateSecurity(b), b, 'no-op without the office');
}],
  ['stateControlSuppression scales 0-5 with State Control and stays bounded', () => {
  assert.equal(stateControlSuppression(0), 0);
  assert.equal(stateControlSuppression(10), 1);
  assert.equal(stateControlSuppression(19), 1);
  assert.equal(stateControlSuppression(20), 1);
  assert.equal(stateControlSuppression(40), 2);
  assert.equal(stateControlSuppression(60), 3);
  assert.equal(stateControlSuppression(80), 4);
  assert.equal(stateControlSuppression(100), 5);
  assert.equal(stateControlSuppression(-50), 0, 'clamped at the floor');
  assert.equal(stateControlSuppression(999), 5, 'clamped at the ceiling');
}],
  ['conductSurveillanceSweep is gated to Speculator/Imperator, 25 State Control and 120 DA', () => {
  // A non-Speculator cannot sweep.
  const civis = { ...base(), dinarii: 5000, stateControl: 50 };
  assert.equal(conductSurveillanceSweep(civis).ok, false);

  // Speculator below 25 State Control cannot sweep.
  const lowControl = { ...base(), currentOfficeId: 'speculator' as const, dinarii: 5000, stateControl: 20 };
  assert.equal(conductSurveillanceSweep(lowControl).ok, false);

  // Speculator without the purse cannot sweep.
  const poor = { ...base(), currentOfficeId: 'speculator' as const, dinarii: 50, stateControl: 50 };
  assert.equal(conductSurveillanceSweep(poor).ok, false);
}],
  ['conductSurveillanceSweep spends 120 DA, cools suspicion, and lowers Opposition for +2 Tyranny', () => {
  const spec: CampaignState = {
    ...base(),
    currentOfficeId: 'speculator',
    dinarii: 5000,
    stateControl: 40,
    imperialSuspicion: 40,
    oppositionPower: 70,
  };
  const res = conductSurveillanceSweep(spec);
  assert.equal(res.ok, true);
  assert.equal(res.state.dinarii, 5000 - 120);
  assert.equal(res.state.imperialSuspicion, 35);
  assert.equal(res.state.oppositionPower, 67);
  assert.equal(res.state.alignment.tyranny, spec.alignment.tyranny + 2);
  assert.equal(res.state.stateControl, 40, 'State Control is not consumed');
  assert.match(res.state.markusBriefing, /Surveillance sweep/, 'the success is reported in the briefing');
}],
  ['conductSurveillanceSweep clamps suspicion and Opposition at zero, and the Imperator may sweep', () => {
  const atZero: CampaignState = {
    ...base(),
    currentOfficeId: 'speculator',
    dinarii: 5000,
    stateControl: 60,
    imperialSuspicion: 2,
    oppositionPower: 1,
  };
  const res = conductSurveillanceSweep(atZero);
  assert.equal(res.ok, true);
  assert.equal(res.state.imperialSuspicion, 0);
  assert.equal(res.state.oppositionPower, 0);

  const imperator = { ...base(), currentOfficeId: 'imperator' as const, dinarii: 5000, stateControl: 60 };
  assert.equal(conductSurveillanceSweep(imperator).ok, true);
}],
  ['corrupt surveillance numbers degrade safely instead of poisoning Opposition', () => {
  // `stateControlSuppression(NaN)` previously returned NaN, which would turn
  // strategyEngine's Opposition easing into NaN for the whole campaign.
  assert.equal(stateControlSuppression(Number.NaN), 0);
  assert.equal(stateControlSuppression(Number.POSITIVE_INFINITY), 5);

  const spec: CampaignState = { ...base(), currentOfficeId: 'speculator', stateControl: Number.NaN };
  const stepped = stepStateSecurity(spec);
  assert.equal(stepped.stateControl, SPECULATOR_STATE_CONTROL_GAIN, 'NaN control is treated as zero');

  const corrupt: CampaignState = {
    ...base(),
    currentOfficeId: 'speculator',
    dinarii: 5000,
    stateControl: 40,
    imperialSuspicion: Number.NaN,
    oppositionPower: Number.NaN,
  };
  const swept = conductSurveillanceSweep(corrupt);
  assert.equal(swept.ok, true);
  assert.equal(swept.state.imperialSuspicion, 0, 'NaN suspicion cools to the floor');
  assert.equal(swept.state.oppositionPower, 47, 'NaN Opposition falls back to the 50 baseline');

  const broke: CampaignState = { ...corrupt, dinarii: Number.NaN };
  assert.equal(conductSurveillanceSweep(broke).ok, false, 'a corrupted purse cannot pay the sweep');
}],
  ['forceMarkusTakeover installs Markus and records the old companion (idempotent)', () => {
  const taken = forceMarkusTakeover(base());
  assert.equal(taken.profile.companionId, 'markus');
  assert.equal(taken.markusAttention?.takenOver, true);
  assert.equal(taken.markusTakeover?.previousCompanionId, 'sentinel');
  assert.equal(forceMarkusTakeover(taken), taken, 'idempotent');
}],
  ['legislation: only the Legifer/Imperator draft directly; everyone else petitions', () => {
  const start: CampaignState = { ...base(), dinarii: 5000 };
  assert.equal(hasLegislativeAuthority(start), false);
  assert.equal(hasLegislativeAuthority({ ...start, currentOfficeId: 'legifer' }), true);
  assert.equal(hasLegislativeAuthority({ ...start, currentOfficeId: 'imperator' }), true);

  // A realm without leverage is declined — but the petition fee is still spent.
  const lowDom = petitionLaw({ ...start, dominance: 5 }, 'law_mimetic_incursion');
  assert.ok(!lowDom.enactedLawIds.includes('law_mimetic_incursion'));
  assert.equal(lowDom.dinarii, start.dinarii - 120, 'the petition fee is spent');

  // A realm of sufficient leverage enacts the law through the petition.
  const enacted = petitionLaw({ ...start, dominance: 40 }, 'law_mimetic_incursion');
  assert.ok(enacted.enactedLawIds.includes('law_mimetic_incursion'));
}],
];











test('stateSecurityEngine.test.ts — 11 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'stateSecurityEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { WorldRitesPanel } from '../components/WorldRitesPanel';
import { canPerformStageGatedAction } from './actionGating';
import {
  civicRoleDuties,
  civicRoleTrust,
  civicRoleXp,
  getCivicDuty,
  performCivicRoleDuty,
} from './civicRoleEngine';
import { officePracticeView, performOfficePractice } from './officePractices';
import { applyZersetzung, ZERSETZUNG_TECHNIQUES } from './propagandaEngine';
import { createInitialCampaign } from './strategyEngine';
import {
  BROKERS_SCALE_COPY,
  BROKERS_SCALE_LABEL,
  BROKERS_SCALE_NAME,
  GUTTER_CLEAN_COPY,
  GUTTER_CUT_TITLE,
  PUBLIC_EXAMPLE_DELTAS,
  PUBLIC_EXAMPLE_ID,
  RUMOR_SEEDING_ID,
  RUMOR_SEEDING_INFLUENCE_DROP,
  RUMOR_SEEDING_SHADOW,
  formatRiteClamps,
  gutterCutOffer,
  sentenceOffer,
  whisperOffer,
  type GutterCutOffer,
  type SentenceOffer,
  type WhisperOffer,
} from './worldRites';
import type {
  CampaignState,
  CivicRoleId,
  DoctrinalOfficeId,
  Prisoner,
} from './types';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (rel: string) => readFile(path.join(here, '..', rel), 'utf8');

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

/** A vetted, rich campaign in the Citizen role — individual tests override office/purse. */
const readyCampaign = (overrides: Partial<CampaignState> = {}): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    dinarii: 1000,
    energyStockpile: 100,
    vetting: { ...base.vetting, completed: true, duelWon: true },
    currentOfficeId: 'civis',
    officePractices: {},
    ...overrides,
  };
};

const prisoner = (id: string, overrides: Partial<Prisoner> = {}): Prisoner => ({
  id,
  name: `Prisoner ${id}`,
  originNationId: 'n_test',
  originNationName: 'Test Nation',
  source: 'siege',
  capturedCycle: 1,
  infoValue: 20,
  broken: false,
  ...overrides,
});

/** The office → civic-role mapping used by the civic engine (for the all-roles sweep). */
const OFFICE_FOR_ROLE: Record<CivicRoleId, DoctrinalOfficeId> = {
  citizen: 'civis',
  vetting_agent: 'vetting_agent',
  legifer: 'legifer',
  archivist: 'archivist',
  envoy: 'diplomat',
  warden: 'executioner',
  steward: 'imperator',
};

const snapshot = (campaign: CampaignState): string => JSON.stringify(campaign);
const copy = (campaign: CampaignState): CampaignState => JSON.parse(snapshot(campaign)) as CampaignState;

// ---------------------------------------------------------------------------
// Applied-delta parity helpers — every `offer.applied*` field must equal the
// real engine's state diff when the engine is run on the same campaign.
// ---------------------------------------------------------------------------

function assertGutterParity(campaign: CampaignState, offer: GutterCutOffer): void {
  const xpBefore = civicRoleXp(campaign, offer.roleId);
  const trustBefore = civicRoleTrust(campaign, offer.roleId);
  const applied = performCivicRoleDuty(campaign, offer.dutyId, offer.choiceId);
  assert.equal(applied.ok, true, applied.message);
  assert.equal(
    offer.appliedXp,
    civicRoleXp(applied.state, offer.roleId) - xpBefore,
    'appliedXp = engine XP state diff'
  );
  assert.equal(
    offer.appliedTrust,
    civicRoleTrust(applied.state, offer.roleId) - trustBefore,
    'appliedTrust = engine trust state diff'
  );
  assert.equal(
    offer.appliedDinarii,
    applied.state.dinarii - campaign.dinarii,
    'appliedDinarii = engine DA state diff'
  );
  assert.equal(
    offer.appliedEthical,
    applied.state.ethicalScore - campaign.ethicalScore,
    'appliedEthical = engine Ethics state diff'
  );
  assert.equal(
    offer.appliedDominance,
    applied.state.dominance - campaign.dominance,
    'appliedDominance = engine Dominance state diff'
  );
  assert.equal(offer.clamped, offer.clamps.length > 0, 'clamped flag matches the clamp list');
  for (const entry of offer.clamps) {
    assert.notEqual(entry.nominal, entry.applied, `clamp ${entry.field} is a real difference`);
  }
}

function assertSentenceParity(campaign: CampaignState, offer: SentenceOffer): void {
  const prisoner = (campaign.prisoners ?? []).find((item) => item && item.id === offer.subjectId);
  const originId = prisoner?.originNationId;
  const beforeNation = (campaign.nations ?? []).find((item) => item.id === originId);
  const beforeRemains = new Set((campaign.remains ?? []).filter(Boolean).map((item) => item.id));
  const applied = performOfficePractice(campaign, 'executioner', 'public_example', offer.subjectId);
  assert.equal(applied.ok, true, applied.message);
  const afterNation = (applied.state.nations ?? []).find((item) => item.id === originId);
  assert.equal(
    offer.appliedDominance,
    applied.state.dominance - campaign.dominance,
    'appliedDominance = engine state diff'
  );
  assert.equal(
    offer.appliedTyranny,
    applied.state.alignment.tyranny - campaign.alignment.tyranny,
    'appliedTyranny = engine state diff'
  );
  assert.equal(
    offer.appliedEthical,
    applied.state.ethicalScore - campaign.ethicalScore,
    'appliedEthical = engine state diff'
  );
  assert.equal(
    offer.appliedSuspicion,
    applied.state.imperialSuspicion - campaign.imperialSuspicion,
    'appliedSuspicion = engine state diff'
  );
  assert.equal(
    offer.appliedStability,
    (afterNation?.stability ?? 0) - (beforeNation?.stability ?? 0),
    'appliedStability = origin nation stability state diff'
  );
  assert.equal(
    offer.appliedDinarii,
    applied.state.dinarii - campaign.dinarii,
    'appliedDinarii = engine state diff'
  );
  assert.equal(
    offer.appliedEnergy,
    applied.state.energyStockpile - campaign.energyStockpile,
    'appliedEnergy = engine state diff'
  );
  assert.equal(
    offer.appliedRemovesSubject,
    !(applied.state.prisoners ?? []).some((item) => item.id === offer.subjectId),
    'appliedRemovesSubject = prisoner removed by the engine'
  );
  assert.equal(
    offer.appliedRemainsAdded,
    (applied.state.remains ?? []).filter((item) => item && !beforeRemains.has(item.id)).length,
    'appliedRemainsAdded = new remains records recorded by the engine'
  );
  assert.equal(offer.clamped, offer.clamps.length > 0, 'clamped flag matches the clamp list');
}

function assertWhisperParity(campaign: CampaignState, offer: WhisperOffer): void {
  const before = (campaign.rivalFactions ?? []).find((item) => item.id === offer.rivalId);
  assert.ok(before, 'the rival is on the campaign');
  const applied = applyZersetzung(campaign, offer.rivalId, 'rival_faction', RUMOR_SEEDING_ID);
  assert.equal(applied.ok, true, applied.message);
  const after = (applied.state.rivalFactions ?? []).find((item) => item.id === offer.rivalId);
  assert.ok(after, 'the rival survives the whisper');
  assert.equal(offer.influenceBefore, before.influence, 'measured before = real before');
  assert.equal(offer.influenceAfter, after.influence, 'measured after = engine after');
  assert.equal(
    offer.appliedInfluenceDrop,
    before.influence - after.influence,
    'appliedInfluenceDrop = before − after (clamped at 0)'
  );
  assert.equal(offer.appliedInfluenceDrop, offer.influenceBefore - offer.influenceAfter);
  assert.equal(
    offer.appliedShadow,
    applied.state.alignment.shadow - campaign.alignment.shadow,
    'appliedShadow = engine state diff'
  );
  assert.equal(
    offer.appliedDinarii,
    campaign.dinarii - applied.state.dinarii,
    'appliedDinarii = engine state diff'
  );
  assert.equal(offer.disenfranchisedAfter, after.disenfranchised, 'disenfranchisement = engine after');
  assert.equal(offer.clamped, offer.clamps.length > 0, 'clamped flag matches the clamp list');
}

// ---------------------------------------------------------------------------
// The Gutter's Cut — the Broker's Scale
// ---------------------------------------------------------------------------

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['gutterCutOffer offers the Citizen first ready predatory choice with the engine\'s exact numbers and copy', () => {
  const campaign = readyCampaign();
  const before = snapshot(campaign);

  const result = gutterCutOffer(campaign);
  assert.equal(result.status, 'ready');
  assert.equal(result.reason, '');
  const offer = result.offer;
  assert.ok(offer, 'the Citizen has a ready cut at cycle start');

  assert.equal(offer.rite, 'gutter');
  assert.equal(offer.roleId, 'citizen');
  assert.equal(offer.roleName, 'Citizen');
  assert.equal(offer.dutyId, 'citizen-water-rota');
  assert.equal(offer.choiceId, 'sell-your-turn');
  assert.equal(offer.label, 'The Water Rota — Sell your turn to a water broker');
  assert.equal(offer.xp, 10);
  assert.equal(offer.trust, -5);
  assert.equal(offer.dinarii, 6);
  assert.equal(offer.ethical, 0);
  assert.equal(offer.dominance, 0);
  // Unclamped fixture: the measured applied deltas equal the nominal effects.
  assert.equal(offer.appliedXp, 10);
  assert.equal(offer.appliedTrust, -5);
  assert.equal(offer.appliedDinarii, 6);
  assert.equal(offer.appliedEthical, 0);
  assert.equal(offer.appliedDominance, 0);
  assert.equal(offer.clamped, false);
  assert.deepEqual(offer.clamps, []);

  // Copy comes verbatim from the authored duty, never retyped in the rites layer.
  const duty = getCivicDuty('citizen-water-rota');
  assert.ok(duty);
  const choice = duty.choices.find((item) => item.id === 'sell-your-turn');
  assert.ok(choice);
  assert.equal(offer.detail, choice.detail);
  assert.equal(offer.outcome, choice.outcome);
  assert.equal(offer.dutyTitle, duty.title);
  assert.equal(offer.dutyVerb, duty.verb);

  // The same choice the civic engine's own availability scan marks affordable.
  const engineRow = civicRoleDuties(campaign)[0];
  assert.equal(engineRow.duty.id, offer.dutyId);
  assert.equal(engineRow.reason, '');

  // Apply the cut through the real engine: the measured applied* fields == the
  // actual state diff, and in this unclamped fixture they equal the nominals.
  const xpBefore = civicRoleXp(campaign);
  const trustBefore = civicRoleTrust(campaign);
  const applied = performCivicRoleDuty(campaign, offer.dutyId, offer.choiceId);
  assert.equal(applied.ok, true, applied.message);
  assert.equal(offer.appliedXp, civicRoleXp(applied.state) - xpBefore);
  assert.equal(offer.appliedTrust, civicRoleTrust(applied.state) - trustBefore);
  assert.equal(offer.appliedDinarii, applied.state.dinarii - campaign.dinarii);
  assert.equal(offer.appliedEthical, applied.state.ethicalScore - campaign.ethicalScore);
  assert.equal(offer.appliedDominance, applied.state.dominance - campaign.dominance);
  assert.equal(offer.appliedXp, offer.xp);
  assert.equal(offer.appliedTrust, offer.trust);
  assert.equal(offer.appliedDinarii, offer.dinarii);
  assert.equal(offer.appliedEthical, offer.ethical);
  assert.equal(offer.appliedDominance, offer.dominance);
  assertGutterParity(campaign, offer);

  // Deterministic and read-only: the campaign is untouched by the scan.
  assert.equal(snapshot(campaign), before, 'gutterCutOffer never mutates the campaign');
  assert.deepEqual(gutterCutOffer(campaign), result, 'same campaign → same offer');
}],
  ['gutterCutOffer is closed before the Trial of Spirit and refuses to seal a pre-Trial duty', () => {
  const fresh = createInitialCampaign(PROFILE);
  assert.equal(fresh.vetting.completed, false, 'the fresh campaign is still at the Trial');
  const before = snapshot(fresh);

  const result = gutterCutOffer(fresh);
  assert.equal(result.offer, null, 'the Broker must not offer a cut before the Trial');
  assert.equal(result.status, 'unavailable');
  assert.match(result.reason, /Trial of Spirit/i, 'the refusal names the Trial gate');
  assert.equal(snapshot(fresh), before, 'the gate check never mutates the campaign');

  // After the Trial the same Citizen offer is back, with the engine's numbers.
  const vetted = readyCampaign();
  const afterTrial = gutterCutOffer(vetted);
  assert.equal(afterTrial.status, 'ready');
  assert.equal(afterTrial.offer?.dutyId, 'citizen-water-rota');
  assert.equal(afterTrial.offer?.choiceId, 'sell-your-turn');
}],
  ['gutterCutOffer moves to the next ready cut, then rank-locks, then reports the clean scale', () => {
  const start = readyCampaign();
  const first = gutterCutOffer(start).offer;
  assert.ok(first);

  const afterFirst = performCivicRoleDuty(start, first.dutyId, first.choiceId).state;
  const second = gutterCutOffer(afterFirst);
  assert.equal(second.status, 'ready');
  assert.equal(second.offer?.dutyId, 'citizen-tenement-repairs');
  assert.equal(second.offer?.choiceId, 'lend-tools-for-credit');
  assert.equal(second.offer?.label, 'The Leaking Landing — Lend your tools — for a name on the ledger');
  assert.equal(second.offer?.xp, 10);
  assert.equal(second.offer?.trust, -3);
  assert.equal(second.offer?.dinarii, 5);
  assert.equal(second.offer?.ethical, 0);
  assert.equal(second.offer?.dominance, 0);

  const afterSecond = performCivicRoleDuty(afterFirst, second.offer!.dutyId, second.offer!.choiceId).state;
  // 20 XP < 30 XP: the third duty (minRank 2) is rank-locked, so no cut is ready.
  const locked = gutterCutOffer(afterSecond);
  assert.equal(locked.status, 'locked');
  assert.equal(locked.offer, null);
  assert.match(locked.reason, /Locked: requires Citizen rank II \(30 XP\)/);

  // With the rank earned and all three duties sealed this cycle, the scale is clean.
  const sealedForCycle: CampaignState = {
    ...afterSecond,
    civicRole: {
      ...afterSecond.civicRole!,
      xpByRole: { ...afterSecond.civicRole!.xpByRole, citizen: 30 },
      dutyCycles: {
        ...afterSecond.civicRole!.dutyCycles,
        'citizen-water-rota': afterSecond.cycle,
        'citizen-tenement-repairs': afterSecond.cycle,
        'citizen-night-market-lamps': afterSecond.cycle,
      },
    },
  };
  const clean = gutterCutOffer(sealedForCycle);
  assert.equal(clean.status, 'sealed');
  assert.equal(clean.offer, null);
  assert.equal(clean.reason, GUTTER_CLEAN_COPY);
  assert.equal(clean.reason, 'The scale is clean this cycle.');
}],
  ['gutterCutOffer falls back to a dominance choice for the Warden (no dinarii cut exists)', () => {
  const campaign = readyCampaign({ currentOfficeId: 'executioner' });
  const result = gutterCutOffer(campaign);
  assert.equal(result.status, 'ready');
  const offer = result.offer;
  assert.ok(offer);
  assert.equal(offer.roleId, 'warden');
  assert.equal(offer.dutyId, 'warden-night-watch-rota');
  assert.equal(offer.choiceId, 'assign-both-to-the-rota');
  assert.equal(offer.label, 'The Night-Watch Rota — Assign both and keep your own evening');
  assert.equal(offer.xp, 10);
  assert.equal(offer.trust, -4);
  assert.equal(offer.dinarii, 0);
  assert.equal(offer.dominance, 2);
  assert.equal(offer.ethical, 0);

  const applied = performCivicRoleDuty(campaign, offer.dutyId, offer.choiceId);
  assert.equal(applied.ok, true, applied.message);
  assert.equal(offer.appliedDominance, 2);
  assert.equal(offer.appliedDominance, applied.state.dominance - campaign.dominance);
  assert.equal(offer.appliedDominance, offer.dominance, 'unclamped: applied == nominal');
  assert.equal(offer.clamped, false);
  assertGutterParity(campaign, offer);
  assert.equal(applied.state.dinarii, campaign.dinarii, 'the Warden cut pays in dominance, not coin');
}],
  ['every civic role has a ready Gutter\'s Cut at cycle start with real engine effects', () => {
  for (const roleId of Object.keys(OFFICE_FOR_ROLE) as CivicRoleId[]) {
    const campaign = readyCampaign({ currentOfficeId: OFFICE_FOR_ROLE[roleId] });
    const result = gutterCutOffer(campaign);
    assert.equal(result.status, 'ready', `${roleId} has a ready cut`);
    const offer = result.offer;
    assert.ok(offer, `${roleId} offer present`);
    assert.ok(
      offer.dinarii > 0 || offer.dominance > 0,
      `${roleId} cut is predatory (dinarii ${offer.dinarii}, dominance ${offer.dominance})`
    );
    assert.ok(offer.xp > 0, `${roleId} cut pays role XP`);
    assert.ok(offer.label.includes(' — '), `${roleId} label names the duty and choice`);
    const applied = performCivicRoleDuty(campaign, offer.dutyId, offer.choiceId);
    assert.equal(applied.ok, true, `${roleId}: ${applied.message}`);
    assert.equal(
      applied.state.dinarii - campaign.dinarii,
      offer.appliedDinarii,
      `${roleId} applied dinarii = engine diff`
    );
    assert.equal(
      applied.state.dominance - campaign.dominance,
      offer.appliedDominance,
      `${roleId} applied dominance = engine diff`
    );
    assertGutterParity(campaign, offer);
  }
}],
  ['gutterCutOffer is clamp-true at trust 1 and dominance 100 — applied* equals the real engine state diff', () => {
  const base = readyCampaign();
  const trustOne: CampaignState = {
    ...base,
    civicRole: { ...base.civicRole!, trustByRole: { citizen: 1 } },
  };
  const before = snapshot(trustOne);
  const result = gutterCutOffer(trustOne);
  assert.equal(result.status, 'ready');
  const offer = result.offer;
  assert.ok(offer);

  // Trust 1: the nominal −5 can only take the last point.
  assert.equal(civicRoleTrust(trustOne, 'citizen'), 1, 'fixture: trust starts at 1');
  assert.equal(offer.trust, -5, 'the authored nominal price stays available');
  assert.equal(offer.appliedTrust, -1, 'trust 1 → 0: the engine applies −1, not −5');
  assert.equal(offer.appliedXp, 10, 'the unclamped XP still applies in full');
  assert.equal(offer.appliedDinarii, 6, 'the unclamped DA still applies in full');
  assert.equal(offer.appliedEthical, 0);
  assert.equal(offer.appliedDominance, 0);
  assert.equal(offer.clamped, true);
  assert.deepEqual(offer.clamps, [
    { field: 'trust', label: 'trust', nominal: -5, applied: -1 },
  ]);
  assert.equal(formatRiteClamps(offer.clamps), 'trust −1 (nominal −5, clamped)');
  assertGutterParity(trustOne, offer);
  assert.equal(snapshot(trustOne), before, 'measuring applied deltas never mutates the campaign');

  // Warden fallback at dominance 100: nominal +2 → applied 0.
  const warden = readyCampaign({ currentOfficeId: 'executioner', dominance: 100 });
  const wardenOffer = gutterCutOffer(warden).offer;
  assert.ok(wardenOffer);
  assert.equal(warden.dominance, 100, 'fixture: dominance starts at 100');
  assert.equal(wardenOffer.dominance, 2, 'the authored nominal dominance stays available');
  assert.equal(wardenOffer.appliedDominance, 0, 'dominance 100 → 100: the engine applies 0');
  assert.equal(wardenOffer.appliedXp, wardenOffer.xp, 'unclamped XP applies in full');
  assert.equal(wardenOffer.appliedTrust, wardenOffer.trust, 'unclamped trust applies in full');
  assert.equal(wardenOffer.clamped, true);
  assert.deepEqual(wardenOffer.clamps, [
    { field: 'dominance', label: 'Dominance', nominal: 2, applied: 0 },
  ]);
  assertGutterParity(warden, wardenOffer);
}],
  ['gutterCutOffer fails closed, without throwing, on corrupt or unreadable campaign records', () => {
  assert.doesNotThrow(() => gutterCutOffer(undefined as unknown as CampaignState));
  const missing = gutterCutOffer(undefined as unknown as CampaignState);
  assert.equal(missing.offer, null);
  assert.equal(missing.status, 'unavailable');
  assert.ok(missing.reason.length > 0);

  // A corrupt cycle is refused by the engine — the scale repeats that reason.
  const badCycle = gutterCutOffer(readyCampaign({ cycle: Number.NaN }));
  assert.equal(badCycle.offer, null);
  assert.equal(badCycle.status, 'unavailable');
  assert.match(badCycle.reason, /cycle is invalid/i);

  // Missing/corrupt civicRole, XP and purse values fall back safely (still deterministic).
  const corrupt: CampaignState = {
    ...readyCampaign(),
    dinarii: Number.NaN,
    civicRole: {
      xpByRole: { citizen: Number.NaN },
      trustByRole: null as unknown as Record<string, number>,
      dutyCycles: 'not-a-map' as unknown as Record<string, number>,
      lastResult: null,
    },
  };
  const fromCorrupt = gutterCutOffer(corrupt);
  assert.equal(fromCorrupt.status, 'ready');
  assert.equal(fromCorrupt.offer?.dutyId, 'citizen-water-rota');
  assert.equal(fromCorrupt.offer?.choiceId, 'sell-your-turn');
  assert.ok(Number.isFinite(fromCorrupt.offer?.dinarii));
  assert.ok(Number.isFinite(fromCorrupt.offer?.appliedXp));
  assert.ok(Number.isFinite(fromCorrupt.offer?.appliedTrust));
  assert.ok(Number.isFinite(fromCorrupt.offer?.appliedDinarii));
  assert.ok(Number.isFinite(fromCorrupt.offer?.appliedEthical));
  assert.ok(Number.isFinite(fromCorrupt.offer?.appliedDominance));
  assert.equal(fromCorrupt.offer?.clamped, false, 'a corrupt-but-in-bounds fixture applies the nominals');

  // A sealed duty recorded under a non-numeric cycle never silently unlocks or throws.
  const garbageCycle: CampaignState = {
    ...readyCampaign(),
    civicRole: {
      ...readyCampaign().civicRole!,
      dutyCycles: { 'citizen-water-rota': 'soon' as unknown as number },
    },
  };
  assert.equal(gutterCutOffer(garbageCycle).status, 'ready');

  // A campaign whose role record is wiped still offers the role's first cut.
  const noRole = gutterCutOffer({ ...readyCampaign(), civicRole: undefined as unknown as CampaignState['civicRole'] });
  assert.equal(noRole.status, 'ready');
  assert.equal(noRole.offer?.dutyId, 'citizen-water-rota');
}],
  ['sentenceOffer previews Public Example on the first captive and its deltas are the engine\'s applied deltas', () => {
  const seed = readyCampaign();
  const nation = seed.nations[0];
  const captive = (id: string): Prisoner => prisoner(id, { originNationId: nation.id, originNationName: nation.name });
  const campaign = readyCampaign({
    currentOfficeId: 'executioner',
    prisoners: [captive('p1'), captive('p2')],
    dominance: 50,
    imperialSuspicion: 50,
    ethicalScore: 0,
    alignment: { ...seed.alignment, tyranny: 0 },
  });
  const before = snapshot(campaign);

  const result = sentenceOffer(campaign);
  assert.equal(result.status, 'ready');
  assert.equal(result.reason, '');
  const offer = result.offer;
  assert.ok(offer, 'the Carnifex has a captive');

  assert.equal(offer.subjectId, 'p1', 'subjects[0] — the first war captive');
  assert.equal(offer.subjectName, 'Prisoner p1');
  assert.equal(offer.subjectDetail, 'war captive · intel 20');
  assert.equal(offer.protocolId, PUBLIC_EXAMPLE_ID);
  assert.equal(offer.protocolName, 'Public Example');
  assert.equal(offer.label, 'Public Example on Prisoner p1');
  assert.equal(
    offer.detail,
    'removed · Dominance +4 · Tyranny +2 · Ethics −4 · Suspicion −3 · a body for the Libitinarius.'
  );

  // Exact effect text and live availability come from the same officePracticeView the Practica panel uses.
  const view = officePracticeView(campaign, 'executioner');
  const protocol = view.protocols.find((item) => item.id === 'public_example');
  assert.ok(protocol);
  assert.equal(protocol.available, true);
  assert.equal(offer.effect, protocol.effect);
  assert.equal(offer.protocolDescription, protocol.description);
  assert.equal(offer.dinarii, protocol.costDinarii);
  assert.equal(offer.energy, protocol.costEnergy);

  assert.deepEqual(
    {
      dominance: offer.dominance,
      tyranny: offer.tyranny,
      ethical: offer.ethical,
      suspicion: offer.suspicion,
      stability: offer.stability,
    },
    PUBLIC_EXAMPLE_DELTAS
  );
  // Unclamped fixture: applied == nominal for every counter and outcome.
  assert.equal(offer.appliedDominance, 4);
  assert.equal(offer.appliedTyranny, 2);
  assert.equal(offer.appliedEthical, -4);
  assert.equal(offer.appliedSuspicion, -3);
  assert.equal(offer.appliedStability, -2);
  assert.equal(offer.appliedDinarii, offer.dinarii);
  assert.equal(offer.appliedEnergy, offer.energy);
  assert.equal(offer.appliedRemovesSubject, true);
  assert.equal(offer.appliedRemainsAdded, 1);
  assert.equal(offer.clamped, false);
  assert.deepEqual(offer.clamps, []);

  // Run the engine: the measured applied* fields are the actual state diff,
  // and in this unclamped fixture they equal the nominal preview.
  const applied = performOfficePractice(campaign, 'executioner', 'public_example', offer.subjectId);
  assert.equal(applied.ok, true, applied.message);
  assert.equal(applied.state.dominance - campaign.dominance, offer.appliedDominance);
  assert.equal(applied.state.alignment.tyranny - campaign.alignment.tyranny, offer.appliedTyranny);
  assert.equal(applied.state.ethicalScore - campaign.ethicalScore, offer.appliedEthical);
  assert.equal(applied.state.imperialSuspicion - campaign.imperialSuspicion, offer.appliedSuspicion);
  const stabilityOf = (state: CampaignState) => state.nations.find((item) => item.id === nation.id)!.stability;
  assert.equal(stabilityOf(applied.state) - stabilityOf(campaign), offer.appliedStability);
  assert.equal(applied.state.dinarii - campaign.dinarii, offer.appliedDinarii);
  assert.deepEqual(applied.state.prisoners.map((item) => item.id), ['p2'], 'the named captive is removed');
  assert.equal((applied.state.remains?.length ?? 0) - (campaign.remains?.length ?? 0), 1, 'a body for the Libitinarius');
  assert.equal(applied.state.remains?.[applied.state.remains.length - 1]?.name, 'Prisoner p1');
  assert.ok((applied.state.deeds ?? []).some((deed) => deed.kind === 'execution'), 'an execution deed is recorded');
  assert.equal(offer.appliedDominance, offer.dominance);
  assert.equal(offer.appliedTyranny, offer.tyranny);
  assert.equal(offer.appliedEthical, offer.ethical);
  assert.equal(offer.appliedSuspicion, offer.suspicion);
  assert.equal(offer.appliedStability, offer.stability);
  assertSentenceParity(campaign, offer);

  // Deterministic and read-only.
  assert.equal(snapshot(campaign), before, 'sentenceOffer never mutates the campaign');
  assert.deepEqual(sentenceOffer(campaign), result, 'same campaign → same sentence');
}],
  ['sentenceOffer is clamp-true at every standing bound — nominal kept, applied* equals the real engine state diff', () => {
  const seed = readyCampaign();
  const nation = seed.nations[0];
  const campaign = readyCampaign({
    currentOfficeId: 'executioner',
    prisoners: [prisoner('p1', { originNationId: nation.id, originNationName: nation.name })],
    dominance: 100,
    imperialSuspicion: 0,
    ethicalScore: -100,
    alignment: { ...seed.alignment, tyranny: 100 },
    nations: seed.nations.map((item) => (item.id === nation.id ? { ...item, stability: 0 } : item)),
  });
  const before = snapshot(campaign);
  const result = sentenceOffer(campaign);
  assert.equal(result.status, 'ready');
  const offer = result.offer;
  assert.ok(offer);

  assert.equal(campaign.dominance, 100, 'fixture: dominance at its ceiling');
  assert.equal(campaign.imperialSuspicion, 0, 'fixture: suspicion at its floor');
  assert.equal(campaign.ethicalScore, -100, 'fixture: ethics at its floor');
  assert.equal(campaign.alignment.tyranny, 100, 'fixture: tyranny at its ceiling');
  assert.equal(campaign.nations.find((item) => item.id === nation.id)?.stability, 0, 'fixture: stability at 0');

  // The authored numbers survive as nominal…
  assert.deepEqual(
    {
      dominance: offer.dominance,
      tyranny: offer.tyranny,
      ethical: offer.ethical,
      suspicion: offer.suspicion,
      stability: offer.stability,
    },
    PUBLIC_EXAMPLE_DELTAS
  );
  assert.equal(
    offer.detail,
    'removed · Dominance +4 · Tyranny +2 · Ethics −4 · Suspicion −3 · a body for the Libitinarius.'
  );
  // …while every applied delta is 0 at the bounds.
  assert.equal(offer.appliedDominance, 0);
  assert.equal(offer.appliedTyranny, 0);
  assert.equal(offer.appliedEthical, 0);
  assert.equal(offer.appliedSuspicion, 0);
  assert.equal(offer.appliedStability, 0);
  assert.equal(offer.appliedDinarii, 0);
  assert.equal(offer.appliedEnergy, 0);
  assert.equal(offer.appliedRemovesSubject, true, 'the prisoner is still removed');
  assert.equal(offer.appliedRemainsAdded, 1, 'a body is still recorded');
  assert.equal(offer.clamped, true);
  assert.deepEqual(
    offer.clamps.map((entry) => entry.field),
    ['dominance', 'tyranny', 'ethical', 'suspicion', 'stability']
  );
  assert.equal(
    formatRiteClamps(offer.clamps),
    'Dominance 0 (nominal +4, clamped) · Tyranny 0 (nominal +2, clamped) · Ethics 0 (nominal −4, clamped) · Suspicion 0 (nominal −3, clamped) · Stability 0 (nominal −2, clamped)'
  );

  assertSentenceParity(campaign, offer);
  assert.equal(snapshot(campaign), before, 'the preview measurement never mutates the campaign');
  assert.deepEqual(sentenceOffer(campaign), result, 'deterministic even after repeated measurement');
}],
  ['sentenceOffer is clamp-true when the prisoner\'s origin nation is missing — no stability change is claimed', () => {
  const seed = readyCampaign();
  const campaign = readyCampaign({
    currentOfficeId: 'executioner',
    prisoners: [prisoner('p1', { originNationId: 'n_missing', originNationName: 'Nowhere' })],
    dominance: 50,
    imperialSuspicion: 50,
    ethicalScore: 0,
    alignment: { ...seed.alignment, tyranny: 0 },
  });
  const offer = sentenceOffer(campaign).offer;
  assert.ok(offer);

  assert.equal(
    campaign.nations.some((item) => item.id === 'n_missing'),
    false,
    'fixture: no nation has the prisoner\'s origin id'
  );
  assert.equal(offer.stability, -2, 'the authored nominal Stability −2 is kept');
  assert.equal(offer.appliedStability, 0, 'no origin nation → the engine changes no stability');
  assert.equal(offer.appliedDominance, 4);
  assert.equal(offer.appliedTyranny, 2);
  assert.equal(offer.appliedEthical, -4);
  assert.equal(offer.appliedSuspicion, -3);
  assert.equal(offer.appliedRemovesSubject, true);
  assert.equal(offer.appliedRemainsAdded, 1);
  assert.equal(offer.clamped, true);
  assert.deepEqual(offer.clamps, [
    { field: 'stability', label: 'Stability', nominal: -2, applied: 0 },
  ]);
  assert.equal(formatRiteClamps(offer.clamps), 'Stability 0 (nominal −2, clamped)');
  assertSentenceParity(campaign, offer);
}],
  ['sentenceOffer explains every gate: office, sealed cycle, and no captive', () => {
  const seed = readyCampaign();
  const nation = seed.nations[0];
  const captives = [
    prisoner('p1', { originNationId: nation.id, originNationName: nation.name }),
    prisoner('p2', { originNationId: nation.id, originNationName: nation.name }),
  ];

  // 1) Unheld office — the axe sleeps.
  const unheld = sentenceOffer(readyCampaign({ currentOfficeId: 'civis', prisoners: captives }));
  assert.equal(unheld.offer, null);
  assert.equal(unheld.status, 'office');
  assert.equal(unheld.reason, 'Requires the office of Executioner (or the Imperium).');

  // The Imperator may sentence too (officePracticeView.officeHeld is true for imperator).
  assert.equal(
    sentenceOffer(readyCampaign({ currentOfficeId: 'imperator', prisoners: captives })).status,
    'ready'
  );

  // 2) Already sealed this cycle.
  const spent = sentenceOffer(
    readyCampaign({
      currentOfficeId: 'executioner',
      prisoners: captives,
      officePractices: { lastCycle: { executioner: seed.cycle } },
    })
  );
  assert.equal(spent.offer, null);
  assert.equal(spent.status, 'spent');
  assert.equal(spent.reason, 'Already practised this cycle.');

  // A practice recorded for a previous cycle does not block this one.
  const reopened = sentenceOffer(
    readyCampaign({
      currentOfficeId: 'executioner',
      prisoners: captives,
      officePractices: { lastCycle: { executioner: seed.cycle - 1 } },
    })
  );
  assert.equal(reopened.status, 'ready');

  // 3) No war captive stands upon the marble.
  const empty = sentenceOffer(readyCampaign({ currentOfficeId: 'executioner', prisoners: [] }));
  assert.equal(empty.offer, null);
  assert.equal(empty.status, 'no_subject');
  assert.equal(empty.reason, 'No prisoner awaits sentence.');

  // After performing, the same campaign's next sentence is sealed for the cycle.
  const ready = sentenceOffer(readyCampaign({ currentOfficeId: 'executioner', prisoners: captives }));
  assert.ok(ready.offer);
  const applied = performOfficePractice(
    readyCampaign({ currentOfficeId: 'executioner', prisoners: captives }),
    'executioner',
    'public_example',
    ready.offer.subjectId
  );
  assert.equal(applied.ok, true, applied.message);
  const after = sentenceOffer(applied.state);
  assert.equal(after.offer, null);
  assert.equal(after.status, 'spent');
  assert.equal(after.reason, 'Already practised this cycle.');
}],
  ['sentenceOffer fails closed, without throwing, on corrupt prisoner records', () => {
  assert.doesNotThrow(() => sentenceOffer(undefined as unknown as CampaignState));
  assert.equal(sentenceOffer(undefined as unknown as CampaignState).offer, null);
  assert.equal(sentenceOffer(undefined as unknown as CampaignState).status, 'unavailable');

  const corruptPrisoners = sentenceOffer(
    readyCampaign({ currentOfficeId: 'executioner', prisoners: 'not-an-array' as unknown as Prisoner[] })
  );
  assert.equal(corruptPrisoners.offer, null);
  assert.equal(corruptPrisoners.status, 'unavailable');
  assert.ok(corruptPrisoners.reason.length > 0);

  const nullPrisoner = sentenceOffer(
    readyCampaign({ currentOfficeId: 'executioner', prisoners: [null as unknown as Prisoner] })
  );
  assert.equal(nullPrisoner.offer, null);
  assert.equal(nullPrisoner.status, 'unavailable');

  // A corrupt prisoner name still yields a readable preview, never `undefined` in the copy.
  const nameless = sentenceOffer(
    readyCampaign({
      currentOfficeId: 'executioner',
      prisoners: [prisoner('px', { name: '' })],
    })
  );
  assert.equal(nameless.status, 'ready');
  assert.equal(nameless.offer?.subjectName, 'Unnamed prisoner');
  assert.ok(nameless.offer?.label.includes('Unnamed prisoner'));

  // Garbage officePractices is tolerated by the engine view; the sentence stays ready.
  const garbagePractices = sentenceOffer(
    readyCampaign({
      currentOfficeId: 'executioner',
      prisoners: [prisoner('pz')],
      officePractices: 'junk' as unknown as CampaignState['officePractices'],
    })
  );
  assert.equal(garbagePractices.status, 'ready');
}],
  ['whisperOffer previews Rumor Seeding with the exact engine cost, influence drop and Shadow gain', () => {
  const campaign = readyCampaign({ currentOfficeId: 'custos_umbrae', dinarii: 1000 });
  const rival = campaign.rivalFactions[0];
  assert.ok(rival, 'the initial campaign has rival factions');
  const before = snapshot(campaign);

  const result = whisperOffer(campaign, rival.id);
  assert.equal(result.status, 'ready');
  assert.equal(result.reason, '');
  const offer = result.offer;
  assert.ok(offer, 'the Custos Umbrae may whisper');

  const technique = ZERSETZUNG_TECHNIQUES.find((item) => item.id === RUMOR_SEEDING_ID);
  assert.ok(technique);
  assert.equal(offer.rivalId, rival.id);
  assert.equal(offer.rivalName, rival.name);
  assert.equal(offer.leaderName, rival.leaderName);
  assert.equal(offer.leaderTitle, rival.leaderTitle);
  assert.equal(offer.techniqueId, 'rumor_seeding');
  assert.equal(offer.techniqueName, technique.name);
  assert.equal(offer.techniqueDescription, technique.description);
  assert.equal(offer.label, 'Rumor Seeding');
  assert.equal(offer.costDinarii, technique.costDinarii);
  assert.equal(offer.costDinarii, 60);
  assert.equal(offer.influenceDrop, RUMOR_SEEDING_INFLUENCE_DROP);
  assert.equal(offer.influenceDrop, 9);
  assert.equal(offer.shadow, RUMOR_SEEDING_SHADOW);
  assert.equal(offer.shadow, 3);
  assert.equal(offer.detail, '60 DA · influence −9 · Shadow +3');
  assert.equal(offer.influenceBefore, rival.influence);
  assert.equal(offer.influenceAfter, rival.influence - 9);
  assert.equal(offer.disenfranchisedAfter, false);
  // Unclamped fixture: applied == nominal for the drop, Shadow and DA price.
  assert.equal(offer.appliedInfluenceDrop, 9);
  assert.equal(offer.appliedShadow, 3);
  assert.equal(offer.appliedDinarii, 60);
  assert.equal(offer.clamped, false);
  assert.deepEqual(offer.clamps, []);

  // Run the real Zersetzung: the measured applied* fields are the actual state diff.
  const applied = applyZersetzung(campaign, offer.rivalId, 'rival_faction', RUMOR_SEEDING_ID);
  assert.equal(applied.ok, true, applied.message);
  assert.equal(campaign.dinarii - applied.state.dinarii, offer.appliedDinarii);
  assert.equal(applied.state.alignment.shadow - campaign.alignment.shadow, offer.appliedShadow);
  const target = applied.state.rivalFactions.find((item) => item.id === offer.rivalId);
  assert.ok(target);
  assert.equal(target.influence, offer.influenceAfter);
  assert.equal(rival.influence - target.influence, offer.appliedInfluenceDrop);
  assert.equal(target.disenfranchised, offer.disenfranchisedAfter);
  assert.equal(applied.state.zersetzungRecords?.[0]?.techniqueId, RUMOR_SEEDING_ID);
  assert.equal(offer.appliedInfluenceDrop, offer.influenceDrop);
  assert.equal(offer.appliedShadow, offer.shadow);
  assert.equal(offer.appliedDinarii, offer.costDinarii);
  assertWhisperParity(campaign, offer);

  // Deterministic and read-only.
  assert.equal(snapshot(campaign), before, 'whisperOffer never mutates the campaign');
  assert.deepEqual(whisperOffer(campaign, rival.id), result, 'same campaign + rival → same whisper');

  // Omitting rivalId selects the first rival legation.
  assert.deepEqual(whisperOffer(campaign), result);
  // Explicitly choosing another rival previews that rival.
  const second = campaign.rivalFactions[1];
  const other = whisperOffer(campaign, second.id);
  assert.equal(other.status, 'ready');
  assert.equal(other.offer?.rivalId, second.id);
  assert.equal(other.offer?.influenceBefore, second.influence);
  assert.equal(other.offer?.influenceAfter, Math.max(0, second.influence - 9));
}],
  ['whisperOffer predicts disenfranchisement exactly as applyZersetzung applies it', () => {
  const campaign = readyCampaign({ currentOfficeId: 'custos_umbrae', dinarii: 1000 });
  const rival = campaign.rivalFactions[0];

  const near = readyCampaign({
    currentOfficeId: 'custos_umbrae',
    dinarii: 1000,
    rivalFactions: campaign.rivalFactions.map((item) =>
      item.id === rival.id ? { ...item, influence: 24, disenfranchised: false } : item
    ),
  });
  const offer = whisperOffer(near, rival.id).offer;
  assert.ok(offer);
  assert.equal(offer.influenceAfter, 15);
  assert.equal(offer.appliedInfluenceDrop, 9, '24 → 15: the nominal 9 still applies in full');
  assert.equal(offer.disenfranchisedAfter, true, 'influence 15 ≤ 20 turns the legation crimson');
  const applied = applyZersetzung(near, rival.id, 'rival_faction', RUMOR_SEEDING_ID);
  assert.equal(applied.ok, true, applied.message);
  const after = applied.state.rivalFactions.find((item) => item.id === rival.id)!;
  assert.equal(after.influence, offer.influenceAfter);
  assert.equal(after.disenfranchised, offer.disenfranchisedAfter);

  // Floor at 0: a legation at 4 influence still previews 0 (not −5).
  const floored = whisperOffer(
    readyCampaign({
      currentOfficeId: 'custos_umbrae',
      dinarii: 1000,
      rivalFactions: campaign.rivalFactions.map((item) =>
        item.id === rival.id ? { ...item, influence: 4 } : item
      ),
    }),
    rival.id
  );
  assert.equal(floored.offer?.influenceAfter, 0);
  assert.equal(floored.offer?.disenfranchisedAfter, true);
  assert.equal(floored.offer?.influenceDrop, 9, 'nominal 9 is kept');
  assert.equal(floored.offer?.appliedInfluenceDrop, 4, '4 → 0: the actual drop is 4');
  assert.equal(floored.offer?.clamped, true);
}],
  ['whisperOffer is clamp-true at rival influence 5 — the applied drop is 5, not the nominal 9', () => {
  const base = readyCampaign({ currentOfficeId: 'custos_umbrae', dinarii: 1000 });
  const rival = base.rivalFactions[0];
  const campaign = readyCampaign({
    currentOfficeId: 'custos_umbrae',
    dinarii: 1000,
    rivalFactions: base.rivalFactions.map((item) =>
      item.id === rival.id ? { ...item, influence: 5, disenfranchised: false } : item
    ),
  });
  const before = snapshot(campaign);
  const result = whisperOffer(campaign, rival.id);
  assert.equal(result.status, 'ready');
  const offer = result.offer;
  assert.ok(offer);

  assert.equal(offer.influenceBefore, 5);
  assert.equal(offer.influenceAfter, 0, 'the floor is 0, not −4');
  assert.equal(offer.influenceDrop, 9, 'the authored nominal 9 is kept for the detail');
  assert.equal(offer.appliedInfluenceDrop, 5, 'actual influence drop = before − after');
  assert.equal(offer.appliedShadow, 3);
  assert.equal(offer.appliedDinarii, 60);
  assert.equal(offer.disenfranchisedAfter, true);
  assert.equal(offer.clamped, true);
  assert.deepEqual(offer.clamps, [
    { field: 'influenceDrop', label: 'influence', nominal: -9, applied: -5 },
  ]);
  assert.equal(formatRiteClamps(offer.clamps), 'influence −5 (nominal −9, clamped)');
  assert.equal(offer.detail, '60 DA · influence −9 · Shadow +3', 'authored nominal detail preserved');
  assertWhisperParity(campaign, offer);
  assert.equal(snapshot(campaign), before, 'the preview measurement never mutates the campaign');

  // At 0 influence there is nothing left to drop: the offer is still truthful.
  const spent = readyCampaign({
    currentOfficeId: 'custos_umbrae',
    dinarii: 1000,
    rivalFactions: base.rivalFactions.map((item) =>
      item.id === rival.id ? { ...item, influence: 0, disenfranchised: false } : item
    ),
  });
  const zero = whisperOffer(spent, rival.id).offer;
  assert.ok(zero);
  assert.equal(zero.influenceAfter, 0);
  assert.equal(zero.appliedInfluenceDrop, 0);
  assert.equal(zero.clamped, true);
  assert.deepEqual(zero.clamps, [
    { field: 'influenceDrop', label: 'influence', nominal: -9, applied: 0 },
  ]);
  assertWhisperParity(spent, zero);
}],
  ['whisperOffer enforces the Council\'s exact Zersetzung gate and explains stage, office, purse and target states', () => {
  const rival = readyCampaign().rivalFactions[0];

  // Stage gate — the Trial of Spirit is not complete.
  const unvetted = {
    ...readyCampaign({ currentOfficeId: 'custos_umbrae' }),
    vetting: { ...readyCampaign().vetting, completed: false },
  };
  const stage = whisperOffer(unvetted, rival.id);
  assert.equal(stage.offer, null);
  assert.equal(stage.status, 'stage');
  assert.equal(stage.reason, canPerformStageGatedAction(unvetted, 'zersetzung', 'zersetzung').reason);

  // Office gate — the exact gate the Council reads. The zersetzung FEATURE is
  // hegemon-stage, so reach that stage with Dominance while still holding a
  // citizen office: the stage gate passes and only the office gate is left.
  const citizen = readyCampaign({ currentOfficeId: 'civis', dominance: 60 });
  const office = whisperOffer(citizen, rival.id);
  assert.equal(office.offer, null);
  assert.equal(office.status, 'office');
  assert.equal(office.reason, canPerformStageGatedAction(citizen, 'zersetzung', 'zersetzung').reason);
  assert.equal(office.reason, 'Requires the custos_umbrae office (or an Imperial mandate).');

  // Both allowed offices, plus the Imperium, may whisper.
  for (const officeId of ['custos_umbrae', 'speculator', 'imperator'] as const) {
    const allowed = whisperOffer(readyCampaign({ currentOfficeId: officeId }), rival.id);
    assert.equal(allowed.status, 'ready', `${officeId} may whisper`);
    assert.ok(allowed.offer);
  }

  // Purse gate — the engine's own message.
  const poor = whisperOffer(readyCampaign({ currentOfficeId: 'custos_umbrae', dinarii: 59 }), rival.id);
  assert.equal(poor.offer, null);
  assert.equal(poor.status, 'purse');
  assert.equal(poor.reason, 'Requires 60 DA.');
  const exact = whisperOffer(readyCampaign({ currentOfficeId: 'custos_umbrae', dinarii: 60 }), rival.id);
  assert.equal(exact.status, 'ready', 'exactly 60 DA is enough');
  const nanPurse = whisperOffer(readyCampaign({ currentOfficeId: 'custos_umbrae', dinarii: Number.NaN }), rival.id);
  assert.equal(nanPurse.status, 'purse');
  assert.equal(nanPurse.reason, 'Requires 60 DA.');

  // Target gate — unknown rival id and an empty board.
  const unknown = whisperOffer(readyCampaign({ currentOfficeId: 'custos_umbrae' }), 'no_such_legation');
  assert.equal(unknown.offer, null);
  assert.equal(unknown.status, 'unknown_rival');
  assert.match(unknown.reason, /Unknown rival legation/);
  const none = whisperOffer(
    readyCampaign({ currentOfficeId: 'custos_umbrae', rivalFactions: [] })
  );
  assert.equal(none.offer, null);
  assert.equal(none.status, 'no_rival');
  assert.equal(none.reason, 'No rival legation stands to whisper against.');
  // An explicit rivalId on an empty board is an unknown target, not a silent no-op.
  const noneButNamed = whisperOffer(
    readyCampaign({ currentOfficeId: 'custos_umbrae', rivalFactions: [] }),
    rival.id
  );
  assert.equal(noneButNamed.offer, null);
  assert.equal(noneButNamed.status, 'unknown_rival');
}],
  ['whisperOffer fails closed, without throwing, on corrupt rival/faction records', () => {
  assert.doesNotThrow(() => whisperOffer(undefined as unknown as CampaignState));
  assert.equal(whisperOffer(undefined as unknown as CampaignState).status, 'unavailable');
  assert.equal(whisperOffer(undefined as unknown as CampaignState).offer, null);

  const garbageFactions = whisperOffer(
    readyCampaign({
      currentOfficeId: 'custos_umbrae',
      rivalFactions: 'not-an-array' as unknown as CampaignState['rivalFactions'],
    })
  );
  assert.equal(garbageFactions.offer, null);
  assert.equal(garbageFactions.status, 'no_rival');

  const withNull = whisperOffer(
    readyCampaign({
      currentOfficeId: 'custos_umbrae',
      rivalFactions: [null as unknown as CampaignState['rivalFactions'][number], ...readyCampaign().rivalFactions],
    })
  );
  assert.equal(withNull.status, 'ready');
  assert.ok(withNull.offer);

  // A corrupt influence value still yields finite preview numbers (never NaN in the copy).
  const corruptInfluence = readyCampaign({
    currentOfficeId: 'custos_umbrae',
    dinarii: 1000,
    rivalFactions: readyCampaign().rivalFactions.map((item, index) =>
      index === 0 ? { ...item, influence: Number.NaN } : item
    ),
  });
  const offer = whisperOffer(corruptInfluence).offer;
  assert.ok(offer);
  assert.ok(Number.isFinite(offer.influenceBefore));
  assert.ok(Number.isFinite(offer.influenceAfter));
  assert.ok(Number.isFinite(offer.influenceDrop));
  assert.ok(Number.isFinite(offer.shadow));
  assert.ok(Number.isFinite(offer.appliedInfluenceDrop));
  assert.ok(Number.isFinite(offer.appliedShadow));
  assert.ok(Number.isFinite(offer.appliedDinarii));
  assert.equal(offer.appliedInfluenceDrop, 0, 'a NaN influence is treated as 0 — no drop is claimed');
  assert.equal(offer.appliedShadow, 3);
  assert.equal(offer.appliedDinarii, 60);
  assert.equal(offer.clamped, true);
}],
  ['worldRites measures the real engines read-only: no React, DOM, randomness, clocks or state writes', async () => {
  const src = await read('game/worldRites.ts');
  const imports = [...src.matchAll(/from '([^']+)'/g)].map((match) => match[1]);
  for (const forbidden of ['react', 'three', 'react-dom']) {
    assert.ok(!imports.some((item) => item.includes(forbidden)), `no ${forbidden} import in the pure module`);
  }
  for (const helper of ['civicRoleDuties', 'civicDutyChoicesAvailable', 'civicRoleXp', 'civicRoleTrust', 'officePracticeView', 'canPerformStageGatedAction', 'ZERSETZUNG_TECHNIQUES']) {
    assert.ok(imports.length > 0 && src.includes(helper), `${helper} is the source of truth`);
  }
  // Strip comments before scanning for calls.
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  // The offer builders run the three real engines on the campaign to MEASURE
  // the applied delta (`applied*` fields); those calls are read-only and their
  // returned state is discarded. The module still never calls a state writer
  // or persists anything itself.
  for (const measured of ['performCivicRoleDuty(', 'performOfficePractice(', 'applyZersetzung(']) {
    assert.ok(code.includes(measured), `${measured} is called to measure the applied delta`);
  }
  for (const forbiddenCall of ['recordDeed(', 'recordRemains(', 'setCampaign(', 'localStorage', 'document.', 'window.']) {
    assert.equal(code.includes(forbiddenCall), false, `the pure module never writes/persists: ${forbiddenCall}`);
  }
  // The measured state is only diffed — offers never carry a CampaignState.
  assert.equal(code.includes('state: applied.state'), false);
  assert.equal(code.includes('offer.state'), false);
  for (const nondeterministic of ['Math.random', 'Date.now', 'new Date', 'performance.now', 'setTimeout']) {
    assert.equal(code.includes(nondeterministic), false, `no ${nondeterministic} in the pure module`);
  }
}],
  ['WorldRitesPanel exports the agreed props contract and reads offers from the pure module only', async () => {
  const src = await read('components/WorldRitesPanel.tsx');

  assert.match(src, /export interface WorldRitesPanelProps \{/);
  assert.match(src, /campaign: CampaignState;/);
  assert.match(src, /selectedEntityId\?: string \| null;/);
  assert.match(src, /onPerformCivicDuty: \(dutyId: string, choiceId: string\) => WorldRiteOutcome;/);
  assert.match(src, /onWorldSentence\?: \(subjectId: string\) => WorldRiteOutcome;/);
  assert.match(src, /onWorldWhisper\?: \(rivalId: string\) => WorldRiteOutcome;/);
  assert.match(src, /alwaysOn\?: boolean;/);
  assert.match(src, /export const WorldRitesPanel: React\.FC<WorldRitesPanelProps>/);
  assert.match(src, /export default WorldRitesPanel;/);

  const imports = [...src.matchAll(/from '([^']+)'/g)].map((match) => match[1]);
  for (const required of ['react', '../game/types', '../game/worldRites', '../game/worldRitesMachine', '../game/audio', '../game/arenaAudio']) {
    assert.ok(imports.includes(required), `${required} is imported`);
  }
  for (const helper of ['gutterCutOffer', 'sentenceOffer', 'whisperOffer']) {
    assert.ok(src.includes(`${helper}(campaign`), `${helper} is the source of truth`);
  }
  // The confirm lifecycle is the pure reducer, not ad-hoc component state.
  for (const wired of ['useReducer', 'worldRitesMachineReducer', 'createWorldRitesMachineState', "type: 'sync'", 'riteFocusTargets']) {
    assert.ok(src.includes(wired), `panel wires the pure state machine: ${wired}`);
  }
  assert.equal(src.includes('setConfirm'), false, 'no local setConfirm state remains in the panel');
  // The panel never calls an engine writer: App owns every mutation through
  // the three callbacks. (Strip comments, which name the functions by design.)
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  for (const writer of ['performCivicRoleDuty', 'performOfficePractice', 'applyZersetzung']) {
    assert.equal(code.includes(writer), false, `panel delegates ${writer} to its callbacks`);
  }
  for (const callback of ['onPerformCivicDuty(', 'onWorldSentence(', 'onWorldWhisper(']) {
    assert.ok(code.includes(callback), `${callback} is the side-effect boundary`);
  }

  // Entity ids the lead's world view must feed in.
  assert.ok(src.includes("'entity_brokers_scale'"));
  assert.ok(src.includes("'entity_office_executioner'"));
  assert.ok(src.includes("'entity_rival_'"));
  assert.ok(src.includes('export const BROKERS_SCALE_ENTITY_ID'));
  assert.ok(src.includes('export const EXECUTIONER_ENTITY_ID'));
  assert.ok(src.includes('export const RIVAL_ENTITY_PREFIX'));
}],
  ['WorldRitesPanel pins all three rite testids, the action testids and the two-step Sentence/Whisper flow', async () => {
  const src = await read('components/WorldRitesPanel.tsx');
  const testids = [
    'world-rites-panel',
    'world3d-rite-gutter',
    'world3d-rite-gutter-action',
    'world3d-rite-gutter-reason',
    'world3d-rite-sentence',
    'world3d-rite-sentence-action',
    'world3d-rite-sentence-confirm',
    'world3d-rite-sentence-cancel',
    'world3d-rite-sentence-reason',
    'world3d-rite-whisper',
    'world3d-rite-whisper-action',
    'world3d-rite-whisper-confirm',
    'world3d-rite-whisper-cancel',
    'world3d-rite-whisper-reason',
    'world3d-rite-feedback',
  ];
  for (const id of testids) {
    assert.ok(src.includes(`data-testid="${id}"`), `testid ${id} is pinned`);
  }
  // data-status carries the engine status for E2E assertions.
  assert.match(src, /data-testid="world3d-rite-gutter"[\s\S]{0,120}data-status=\{gutter\.status\}/);
  assert.match(src, /data-testid="world3d-rite-sentence"[\s\S]{0,120}data-status=\{sentence\.status\}/);
  assert.match(src, /data-testid="world3d-rite-whisper"[\s\S]{0,120}data-status=\{whisper\.status\}/);

  // Gutter is one-click: takeCut calls the existing civic-duty callback directly
  // and never arms a confirm state.
  const takeCut = src.slice(src.indexOf('const takeCut = () => {'), src.indexOf('const armSentence = () => {'));
  assert.ok(takeCut.includes('onPerformCivicDuty(offer.dutyId, offer.choiceId)'), 'the Cut calls the existing callback');
  assert.equal(takeCut.includes('dispatch'), false, 'the Cut has no second step');

  // Sentence and Whisper arm first (first click), then confirm (second click),
  // through the pure worldRitesMachine reducer (not local confirm state).
  const armSentence = src.slice(src.indexOf('const armSentence = () => {'), src.indexOf('const letAxeFall = () => {'));
  assert.ok(
    armSentence.includes("dispatch({ type: 'arm', rite: 'sentence', key: offer.subjectId })"),
    'Sentence first click only arms'
  );
  assert.equal(armSentence.includes('onWorldSentence('), false, 'arming does not sentence anyone');
  const letAxeFall = src.slice(src.indexOf('const letAxeFall = () => {'), src.indexOf('const armWhisper = () => {'));
  assert.ok(letAxeFall.includes('onWorldSentence(offer.subjectId)'), 'confirm calls the Sentence callback');
  assert.ok(
    letAxeFall.includes("dispatch({ type: 'confirm', rite: 'sentence', key: offer.subjectId })"),
    'confirm disarms through the machine (success reset)'
  );

  const armWhisper = src.slice(src.indexOf('const armWhisper = () => {'), src.indexOf('const sealWhisper = () => {'));
  assert.ok(armWhisper.includes("dispatch({ type: 'arm', rite: 'whisper'"), 'Whisper first click only arms');
  assert.equal(armWhisper.includes('onWorldWhisper('), false, 'arming does not whisper');
  const sealWhisper = src.slice(src.indexOf('const sealWhisper = () => {'), src.indexOf('const cancelConfirm = () => {'));
  assert.ok(sealWhisper.includes('onWorldWhisper(offer.rivalId)'), 'confirm calls the Whisper callback');
  assert.ok(
    sealWhisper.includes("dispatch({ type: 'confirm', rite: 'whisper'"),
    'confirm disarms through the machine (success reset)'
  );

  // Cancel + Escape both disarm through the machine; the confirm button takes
  // focus when armed and the machine's focus request is applied to the action
  // control (with the rite heading as the success fallback).
  assert.match(src, /const cancelConfirm = \(\) => \{[\s\S]*?dispatch\(\{ type: 'cancel' \}\)/);
  assert.ok(src.includes("event.key !== 'Escape'"));
  assert.ok(src.includes("dispatch({ type: 'escape' })"));
  assert.ok(src.includes('confirmRef.current?.focus()'));
  assert.ok(
    src.includes('riteFocusTargets(uid, machine.focus.rite, selectedRite)'),
    'focus targets come from the pure machine helper (action → selected rite action → article)'
  );
  assert.match(src, /document\.getElementById\(target\.id\)/);
  assert.ok(src.includes("target.kind === 'action'"), 'action controls are checked before article fallbacks');
  assert.ok(src.includes('article.focus()'), 'falls back to the rite container when the action is gone');
  assert.ok(src.includes('tabIndex={-1}'), 'rite articles are programmatically focusable');
  assert.ok(src.includes('if (!machine.focus) return;'), 'focus restore is driven by the machine request');
  assert.ok(
    src.includes('machine.focus.nonce === handledFocusNonce.current'),
    'each focus request is handled once (a later selection change does not replay it)'
  );
  assert.ok(src.includes('role="group"'));
  assert.ok(src.includes('aria-label={`Confirm the sentence on ${sentence.offer.subjectName}`}'));
  assert.ok(src.includes('aria-label={`Confirm the whisper against ${whisper.offer.leaderName}`}'));
}],
  ['worldRites exports the Broker\'s Scale copy for the new 3D pickable', () => {
  assert.equal(BROKERS_SCALE_NAME, "The Broker's Scale");
  assert.equal(GUTTER_CUT_TITLE, "The Gutter's Cut");
  assert.equal(BROKERS_SCALE_LABEL, "THE BROKER'S SCALE · The Gutter's Cut");
  assert.equal(
    BROKERS_SCALE_COPY,
    'A brass scale with a false bottom, kept by the broker who buys what the rota forgets. It weighs the honest answer against the one that pays.'
  );
}],
  ['WorldRitesPanel carries the W2-H copy, gate messages, applied deltas, clamp notes and accessible live feedback', async () => {
  const src = await read('components/WorldRitesPanel.tsx');
  // The Broker's Scale copy comes from the pure module's exported constant
  // (rendered verbatim by the SSR test below).
  assert.ok(src.includes('BROKERS_SCALE_COPY'), 'the Broker\'s Scale copy is imported from worldRites');
  assert.ok(src.includes('The Broker\'s Scale'));
  assert.ok(src.includes('The Gutter\'s Cut'));
  assert.ok(src.includes("Dark Rite · The Cut"));
  assert.ok(src.includes("Dark Rite · The Sentence"));
  assert.ok(src.includes("Dark Rite · The Whisper"));
  assert.ok(src.includes('Dark Rites'), 'a "Dark Rite" section heading is present');

  // Sentence + Whisper scene copy.
  assert.ok(src.includes('A war captive stands upon the marble. The axe has waited since dawn.'));
  assert.ok(src.includes('A whisper is cheaper than an army. The court will never trace whose mouth it left.'));

  // Every locked state explains itself (spec copy + the engine reason rendered beneath).
  assert.ok(src.includes('The axe sleeps. Hold the office of the Executioner — or the Imperium — to sentence here.'));
  assert.ok(src.includes('The sentence is sealed this cycle.'));
  assert.ok(src.includes('No war captive stands upon the marble.'));
  assert.ok(src.includes('Only the Custos Umbrae, the Speculator, or the Imperium can whisper against a legation.'));
  assert.ok(src.includes('No rival legation stands to whisper against.'));
  assert.ok(src.includes('Requires 60 DA.') || src.includes('whisper.reason'));
  assert.ok(src.includes('GUTTER_CLEAN_COPY'), 'the clean scale copy comes from the pure module');

  // CTA labels from the spec.
  for (const label of ['Take the cut', 'Pronounce the sentence', 'Let the axe fall', 'Whisper it', 'Seal the whisper']) {
    assert.ok(src.includes(label), `CTA copy: ${label}`);
  }

  // Applied deltas are rendered from the measured offer numbers (not retyped
  // in JSX). The nominal fields remain only as the gating condition that keeps
  // a clamped-to-zero effect visible as a `0` chip.
  for (const field of [
    'offer.appliedDinarii',
    'offer.appliedTrust',
    'offer.appliedXp',
    'offer.appliedEthical',
    'offer.appliedDominance',
  ]) {
    assert.ok(src.includes(field), `Gutter delta reads ${field}`);
  }
  for (const field of [
    'offer.appliedTyranny',
    'offer.appliedSuspicion',
    'offer.appliedStability',
    'offer.appliedRemovesSubject',
    'offer.appliedRemainsAdded',
  ]) {
    assert.ok(src.includes(field), `Sentence delta reads ${field}`);
  }
  for (const field of [
    'offer.appliedInfluenceDrop',
    'offer.appliedShadow',
    'offer.appliedDinarii',
  ]) {
    assert.ok(src.includes(field), `Whisper delta reads ${field}`);
  }
  assert.ok(src.includes('label="Applied Gutter\'s Cut effects"'));
  assert.ok(src.includes('label="Applied Sentence effects"'));
  assert.ok(src.includes('label="Applied Whisper effects"'));
  assert.ok(src.includes('aria-label={label}'), 'DeltaChips exposes the effect list as a named list');
  assert.ok(src.includes('aria-describedby={describedBy}'), 'clamped chips are described by the clamp note');

  // Clamp truth: the note formats the nominal-vs-applied mismatch, and the
  // authored detail paragraph is explicitly marked nominal when it was clamped.
  for (const id of [
    'world3d-rite-gutter-detail',
    'world3d-rite-sentence-detail',
    'world3d-rite-sentence-effect',
    'world3d-rite-whisper-detail',
  ]) {
    assert.ok(src.includes(`data-testid="${id}"`), `clamp-truth testid ${id} is pinned`);
  }
  // The clamp notes are rendered by <ClampNote testId=…>, so pin the prop value
  // (the SSR tests below pin the rendered data-testid attribute).
  for (const id of [
    'world3d-rite-gutter-clamped',
    'world3d-rite-sentence-clamped',
    'world3d-rite-whisper-clamped',
  ]) {
    assert.ok(src.includes(`testId="${id}"`), `clamp-note testid ${id} is pinned`);
  }
  assert.ok(src.includes('formatRiteClamps(clamps)'), 'the clamp note uses the shared pure formatter');
  assert.ok(src.includes('function formatRiteClamps') === false, 'the formatter lives in worldRites, not the panel');
  assert.equal(
    (src.match(/data-nominal=\{(gutter|sentence|whisper)\.offer\.clamped \? 'true' : 'false'\}/g) ?? []).length,
    4,
    'the authored detail paragraphs and the protocol effect text are marked nominal when clamped'
  );
  assert.ok(src.includes('Authored detail (nominal):'), 'the authored paragraph is marked nominal when clamped');
  assert.ok(src.includes('Clamped at the standing bound:'), 'a concise clamp note is rendered beside applied chips');

  // Accessibility: real buttons, labelled articles, and a live region that
  // exists from first render (sr-only until there is feedback).
  assert.match(src, /aria-labelledby=\{`\$\{uid\}-gutter-title`\}/);
  assert.match(src, /aria-labelledby=\{`\$\{uid\}-sentence-title`\}/);
  assert.match(src, /aria-labelledby=\{`\$\{uid\}-whisper-title`\}/);
  assert.ok(src.includes('role="status"'));
  assert.ok(src.includes('aria-live='));
  assert.ok(src.includes('aria-atomic="true"'));
  assert.ok(src.includes('sr-only'));
  assert.equal((src.match(/type="button"/g) ?? []).length, 7, 'every control is a real <button type="button">');
  assert.ok(src.includes('disabled={!gutterWired}'));
  assert.ok(src.includes('disabled={!sentenceWired}'));
  assert.ok(src.includes('disabled={!whisperWired}'));
  assert.ok(src.includes('MISSING_CALLBACK_COPY'));
  assert.ok(src.includes('disabled:cursor-not-allowed'));
  // Motion/audio is guarded: a failed cue can never break the rite.
  assert.ok(src.includes('function safeCue'));
  assert.ok(src.includes('playWhisper'));
  assert.ok(src.includes('arenaAudio.playArenaHorn(\'start\')'));
  assert.ok(src.includes('audioEngine.playCoins()'));
  assert.ok(src.includes('audioEngine.playSealStamp()'));
}],
  ['App wires the Three Dark Verbs: Sentence through office practice, Whisper through applyZersetzung, both exposed to the world view', async () => {
  const src = await read('App.tsx');

  // Named callbacks (the integration contract).
  assert.ok(src.includes('const performWorldSentence = useCallback('));
  assert.ok(
    src.includes("performOfficePracticeAction('executioner', 'public_example', subjectId)"),
    'Sentence routes through the existing office-practice handler'
  );
  assert.ok(src.includes('const performWorldWhisper = useCallback('));
  assert.ok(
    src.includes("applyZersetzung(campaign, rivalId, 'rival_faction', 'rumor_seeding')"),
    'Whisper uses the existing Zersetzung engine'
  );
  assert.ok(src.includes('const worldRiteCallbacks = {'));
  assert.ok(src.includes('onWorldSentence: performWorldSentence,'));
  assert.ok(src.includes('onWorldWhisper: performWorldWhisper,'));
  assert.ok(src.includes('{...worldRiteCallbacks}'), 'the handlers are spread into ImperiumWorld3DView');
  // The real WorldRiteOutcome contract (not the old `=> void`) types every
  // callback App hands to the world view / panel.
  assert.ok(
    src.includes("import type { WorldRiteOutcome } from './components/WorldRitesPanel';"),
    'App imports the shared WorldRiteOutcome contract'
  );
  assert.match(src, /const performWorldSentence = useCallback\(\s*\(subjectId: string\): WorldRiteOutcome =>/);
  assert.match(src, /const performWorldWhisper = useCallback\(\s*\(rivalId: string\): WorldRiteOutcome =>/);

  // Engine results update the campaign and toast (both handlers).
  assert.match(src, /const performWorldWhisper = useCallback\([\s\S]*?setCampaign\(res\.state\);[\s\S]*?showToast\(res\.message\);/);
  assert.match(src, /performOfficePracticeAction = useCallback\([\s\S]*?setCampaign\(res\.state\);[\s\S]*?showToast\(res\.message\);[\s\S]*?return \{ ok: true, message: res\.message \};/);

  // App's inline onPerformCivicDuty still runs the same engine call and now
  // returns the outcome for inline panel feedback.
  assert.ok(src.includes('onPerformCivicDuty={(dutyId, choiceId): WorldRiteOutcome => {'));
  assert.ok(src.includes('performCivicRoleDuty(campaign, dutyId, choiceId)'));
  assert.match(src, /onPerformCivicDuty=\{\(dutyId, choiceId\): WorldRiteOutcome => \{[\s\S]*?return \{ ok: result\.ok, message: result\.message \};[\s\S]*?\}\}/);

  // Existing world wiring is untouched by the addition.
  assert.ok(src.includes('onOpenOfficePractica={() => {'));
  assert.ok(src.includes('onAnswerVetting={(inquiryId, optionIdx) => {'));
}],
  ['WorldRitesPanel renders the Gutter\'s Cut at the Broker\'s Scale with the applied deltas and a one-step action', () => {
  const html = renderRites(readyCampaign(), 'entity_brokers_scale');
  assert.ok(html.includes('data-testid="world3d-rite-gutter"'));
  assert.equal(html.includes('data-testid="world3d-rite-sentence"'), false);
  assert.equal(html.includes('data-testid="world3d-rite-whisper"'), false);

  const text = decodeEntities(html);
  assert.ok(text.includes("The Broker's Scale"));
  assert.ok(text.includes("The Gutter's Cut"));
  assert.ok(text.includes('A brass scale with a false bottom'));
  assert.ok(text.includes("It weighs the honest answer against the one that pays."));
  assert.ok(text.includes('The Water Rota — Sell your turn to a water broker'));
  assert.ok(text.includes('Take the cut'));
  assert.ok(text.includes('+6 DA'));
  assert.ok(text.includes('trust −5'));
  assert.ok(text.includes('+10 XP'));
  const chips = chipsFor(html, "Applied Gutter's Cut effects");
  for (const chip of ['+6 DA', 'trust −5', '+10 XP']) {
    assert.ok(chips.includes(chip), `unclamped Gutter chip keeps the nominal: ${chip}`);
  }
  assert.equal(html.includes('data-testid="world3d-rite-gutter-clamped"'), false, 'no clamp note when unclamped');
  assert.match(html, /data-testid="world3d-rite-gutter-detail"[^>]*data-nominal="false"/);
  assert.equal(text.includes('Authored detail (nominal):'), false);

  assert.ok(html.includes('data-testid="world3d-rite-gutter-action"'));
  assert.ok(html.includes('data-testid="world3d-rite-feedback"'));
  assert.equal(html.includes('world3d-rite-gutter-confirm'), false, 'the Cut is one click — no confirm state exists');
}],
  ['WorldRitesPanel renders the Sentence at the Carnifex\'s Dais — preview only until confirmed', () => {
  const seed = readyCampaign();
  const nation = seed.nations[0];
  const captive: Prisoner = {
    id: 'p1',
    name: 'Prisoner p1',
    originNationId: nation.id,
    originNationName: nation.name,
    source: 'siege',
    capturedCycle: 1,
    infoValue: 20,
    broken: false,
  };
  const campaign = readyCampaign({
    currentOfficeId: 'executioner',
    prisoners: [captive],
    dominance: 50,
    imperialSuspicion: 50,
    ethicalScore: 0,
    alignment: { ...seed.alignment, tyranny: 0 },
  });
  const html = renderRites(campaign, 'entity_office_executioner');
  const text = decodeEntities(html);

  assert.ok(html.includes('data-testid="world3d-rite-sentence"'));
  assert.ok(text.includes("The Sentence at the Carnifex's Dais"));
  assert.ok(text.includes('A war captive stands upon the marble. The axe has waited since dawn.'));
  assert.ok(text.includes('Public Example on Prisoner p1'));
  assert.ok(text.includes('Dominance +4'));
  assert.ok(text.includes('Tyranny +2'));
  assert.ok(text.includes('Ethics −4'));
  assert.ok(text.includes('Suspicion −3'));
  assert.ok(text.includes('a body for the Libitinarius'));
  assert.ok(text.includes('Pronounce the sentence'));
  assert.ok(html.includes('data-testid="world3d-rite-sentence-action"'));
  assert.equal(html.includes('data-testid="world3d-rite-sentence-confirm"'), false, 'first render is unarmed');
  assert.equal(html.includes('data-testid="world3d-rite-gutter"'), false);
  const chips = chipsFor(html, 'Applied Sentence effects');
  for (const chip of ['Dominance +4', 'Tyranny +2', 'Ethics −4', 'Suspicion −3', 'Stability −2']) {
    assert.ok(chips.includes(chip), `unclamped Sentence chip: ${chip}`);
  }
  assert.equal(html.includes('data-testid="world3d-rite-sentence-clamped"'), false);
  assert.match(html, /data-testid="world3d-rite-sentence-detail"[^>]*data-nominal="false"/);
  assert.match(html, /data-testid="world3d-rite-sentence-effect"[^>]*data-nominal="false"/);
}],
  ['WorldRitesPanel renders the Whisper against the selected rival with its exact price and prediction', () => {
  const campaign = readyCampaign({ currentOfficeId: 'custos_umbrae' });
  const rival = campaign.rivalFactions[0];
  const html = renderRites(campaign, `entity_rival_${rival.id}`);
  const text = decodeEntities(html);

  assert.ok(html.includes('data-testid="world3d-rite-whisper"'));
  assert.ok(text.includes('The Whisper against the Legation'));
  assert.ok(text.includes('A whisper is cheaper than an army. The court will never trace whose mouth it left.'));
  assert.ok(text.includes(`Rumor Seeding — ${rival.leaderName}`));
  assert.ok(text.includes('60 DA · influence −9 · Shadow +3'));
  assert.ok(text.includes(`influence ${rival.influence} → ${rival.influence - 9}`));
  assert.ok(text.includes('Whisper it'));
  assert.ok(html.includes('data-testid="world3d-rite-whisper-action"'));
  assert.equal(html.includes('data-testid="world3d-rite-whisper-confirm"'), false, 'first render is unarmed');
  const chips = chipsFor(html, 'Applied Whisper effects');
  for (const chip of ['60 DA', 'influence −9', 'Shadow +3']) {
    assert.ok(chips.includes(chip), `unclamped Whisper chip: ${chip}`);
  }
  assert.equal(html.includes('data-testid="world3d-rite-whisper-clamped"'), false);
  assert.match(html, /data-testid="world3d-rite-whisper-detail"[^>]*data-nominal="false"/);

  // The crimson prediction is shown when this whisper crosses the ≤20 threshold.
  const near = readyCampaign({
    currentOfficeId: 'custos_umbrae',
    rivalFactions: campaign.rivalFactions.map((item) =>
      item.id === rival.id ? { ...item, influence: 24, disenfranchised: false } : item
    ),
  });
  const nearHtml = renderRites(near, `entity_rival_${rival.id}`);
  assert.ok(nearHtml.includes('data-testid="world3d-rite-whisper-disenfranchise"'));
  assert.ok(nearHtml.includes('DISENFRANCHISED'));
}],
  ['WorldRitesPanel renders clamp-true chips + clamp notes at the bounds and marks the authored detail nominal', () => {
  // 1) Gutter at trust 1: the chip says trust −1 (not −5), the note says why.
  const base = readyCampaign();
  const trustOne: CampaignState = {
    ...base,
    civicRole: { ...base.civicRole!, trustByRole: { citizen: 1 } },
  };
  const gutterHtml = renderRites(trustOne, 'entity_brokers_scale');
  const gutterText = decodeEntities(gutterHtml);
  const gutterChips = chipsFor(gutterHtml, "Applied Gutter's Cut effects");
  assert.ok(gutterChips.includes('trust −1'), 'the applied chip is the real −1');
  assert.ok(gutterChips.includes('+6 DA'), 'the unclamped DA is still shown in full');
  assert.ok(gutterChips.includes('+10 XP'));
  assert.equal(gutterChips.includes('trust −5'), false, 'the chip list no longer claims the nominal −5');
  assert.ok(gutterHtml.includes('data-testid="world3d-rite-gutter-clamped"'));
  assert.ok(gutterText.includes('Clamped at the standing bound: trust −1 (nominal −5, clamped).'));
  assert.match(gutterHtml, /data-testid="world3d-rite-gutter-detail"[^>]*data-nominal="true"/);
  assert.ok(gutterText.includes('Authored detail (nominal):'));
  assert.ok(gutterText.includes('(+10 XP, -5 trust, +6 DA)'), 'the authored detail is preserved, labelled nominal');
  assert.ok(gutterHtml.includes('aria-describedby='), 'the chips are described by the clamp note');

  // 2) Sentence at every bound: all five chips are 0, the note lists the nominal prices.
  const seed = readyCampaign();
  const nation = seed.nations[0];
  const boundSentence = readyCampaign({
    currentOfficeId: 'executioner',
    prisoners: [prisoner('p1', { originNationId: nation.id, originNationName: nation.name })],
    dominance: 100,
    imperialSuspicion: 0,
    ethicalScore: -100,
    alignment: { ...seed.alignment, tyranny: 100 },
    nations: seed.nations.map((item) => (item.id === nation.id ? { ...item, stability: 0 } : item)),
  });
  const sentenceHtml = renderRites(boundSentence, 'entity_office_executioner');
  const sentenceText = decodeEntities(sentenceHtml);
  const sentenceChips = chipsFor(sentenceHtml, 'Applied Sentence effects');
  for (const chip of [
    'removed',
    'Dominance 0',
    'Tyranny 0',
    'Ethics 0',
    'Suspicion 0',
    'Stability 0',
    'a body for the Libitinarius',
  ]) {
    assert.ok(sentenceChips.includes(chip), `clamped Sentence chip: ${chip}`);
  }
  assert.equal(sentenceChips.includes('Dominance +4'), false, 'the chip list no longer claims +4');
  assert.ok(sentenceText.includes('Clamped at the standing bound: Dominance 0 (nominal +4, clamped)'));
  assert.ok(sentenceText.includes('Stability 0 (nominal −2, clamped).'));
  assert.match(sentenceHtml, /data-testid="world3d-rite-sentence-detail"[^>]*data-nominal="true"/);
  assert.match(sentenceHtml, /data-testid="world3d-rite-sentence-effect"[^>]*data-nominal="true"/);
  assert.ok(sentenceText.includes('Authored detail (nominal):'));
  assert.ok(
    sentenceText.includes('Dominance +4 · Tyranny +2 · Ethics −4 · Suspicion −3'),
    'the nominal authored detail is preserved'
  );

  // 3) Whisper at rival influence 5: the chip says influence −5 and 5 → 0 is the row.
  const whisperBase = readyCampaign({ currentOfficeId: 'custos_umbrae', dinarii: 1000 });
  const rival = whisperBase.rivalFactions[0];
  const lowRival = readyCampaign({
    currentOfficeId: 'custos_umbrae',
    dinarii: 1000,
    rivalFactions: whisperBase.rivalFactions.map((item) =>
      item.id === rival.id ? { ...item, influence: 5, disenfranchised: false } : item
    ),
  });
  const whisperHtml = renderRites(lowRival, `entity_rival_${rival.id}`);
  const whisperText = decodeEntities(whisperHtml);
  const whisperChips = chipsFor(whisperHtml, 'Applied Whisper effects');
  assert.ok(whisperChips.includes('60 DA'));
  assert.ok(whisperChips.includes('influence −5'), 'the influence chip is the applied −5');
  assert.ok(whisperChips.includes('Shadow +3'));
  assert.equal(whisperChips.includes('influence −9'), false, 'the chip list no longer claims −9');
  assert.ok(whisperText.includes('influence 5 → 0'), 'before → after is the clamped truth');
  assert.ok(whisperText.includes('Clamped at the standing bound: influence −5 (nominal −9, clamped).'));
  assert.match(whisperHtml, /data-testid="world3d-rite-whisper-detail"[^>]*data-nominal="true"/);
  assert.ok(whisperText.includes('Authored detail (nominal):'));
  assert.ok(
    whisperText.includes('60 DA · influence −9 · Shadow +3'),
    'the authored nominal detail is preserved, labelled nominal'
  );
  assert.ok(whisperHtml.includes('data-testid="world3d-rite-whisper-disenfranchise"'));
}],
  ['WorldRitesPanel explains its locked states, ignores unrelated entities, and offers the alwaysOn ledger', () => {
  // Unheld Executioner office: the axe sleeps and no action button is offered.
  const unheld = renderRites(readyCampaign({ currentOfficeId: 'civis' }), 'entity_office_executioner');
  assert.ok(unheld.includes('data-testid="world3d-rite-sentence-reason"'));
  assert.ok(
    unheld.includes(
      'The axe sleeps. Hold the office of the Executioner — or the Imperium — to sentence here.'
    )
  );
  assert.equal(unheld.includes('data-testid="world3d-rite-sentence-action"'), false);

  // A light purse: the exact engine requirement is shown, no button.
  const rival = readyCampaign().rivalFactions[0];
  const poor = renderRites(
    readyCampaign({ currentOfficeId: 'custos_umbrae', dinarii: 10 }),
    `entity_rival_${rival.id}`
  );
  assert.ok(poor.includes('Requires 60 DA.'));
  assert.equal(poor.includes('data-testid="world3d-rite-whisper-action"'), false);

  // Every duty sealed: the Scale is clean.
  const base = readyCampaign();
  const allSealed: CampaignState = {
    ...base,
    civicRole: {
      ...base.civicRole!,
      dutyCycles: {
        ...base.civicRole!.dutyCycles,
        'citizen-water-rota': base.cycle,
        'citizen-tenement-repairs': base.cycle,
        'citizen-night-market-lamps': base.cycle,
      },
    },
  };
  assert.ok(renderRites(allSealed, 'entity_brokers_scale').includes('The scale is clean this cycle.'));

  // Unrelated entities render nothing; alwaysOn shows all three rites regardless.
  assert.equal(renderRites(readyCampaign(), 'entity_civic_post_0'), '');
  const all = renderRites(readyCampaign(), null, { alwaysOn: true });
  for (const id of ['gutter', 'sentence', 'whisper']) {
    assert.ok(all.includes(`data-testid="world3d-rite-${id}"`), `alwaysOn renders ${id}`);
  }
}],
];







// ---------------------------------------------------------------------------
// The Sentence — the Carnifex's Dais
// ---------------------------------------------------------------------------






// ---------------------------------------------------------------------------
// The Whisper — Rumor Seeding against a rival legation
// ---------------------------------------------------------------------------






// ---------------------------------------------------------------------------
// Cross-cutting purity / source contract
// ---------------------------------------------------------------------------


// ---------------------------------------------------------------------------
// WorldRitesPanel — source-level contract (the repo's UI-test convention)
// ---------------------------------------------------------------------------





// ---------------------------------------------------------------------------
// App wiring — the Sentence/Whisper callbacks exposed to the world view
// ---------------------------------------------------------------------------


// ---------------------------------------------------------------------------
// WorldRitesPanel — server-render smoke (real JSX + real offers, no DOM needed)
// ---------------------------------------------------------------------------

const decodeEntities = (html: string): string =>
  html
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

const renderRites = (
  campaign: CampaignState,
  selectedEntityId: string | null,
  overrides: Partial<React.ComponentProps<typeof WorldRitesPanel>> = {}
): string =>
  renderToStaticMarkup(
    React.createElement(WorldRitesPanel, {
      campaign,
      selectedEntityId,
      onPerformCivicDuty: () => undefined,
      onWorldSentence: () => undefined,
      onWorldWhisper: () => undefined,
      ...overrides,
    })
  );

/** The decoded text of one DeltaChips list — targets the chips, not the authored detail. */
const chipsFor = (html: string, label: string): string => {
  const decoded = decodeEntities(html);
  const start = decoded.indexOf(`aria-label="${label}"`);
  assert.ok(start >= 0, `DeltaChips list "${label}" is rendered`);
  const open = decoded.indexOf('>', start);
  const close = decoded.indexOf('</ul>', open);
  assert.ok(open >= 0 && close > open, `DeltaChips list "${label}" is closed`);
  return decoded.slice(open + 1, close);
};






test('worldRites.test.ts — 28 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'worldRites.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

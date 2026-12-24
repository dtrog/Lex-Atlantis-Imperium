// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Constitutional core — Lex Intercessionis (tribunician veto), provocatio ad
 * populum (appeal against condemnation) and the BFT quorum gate on
 * constitutional / emergency statutes.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { hybridBreedSentient } from './beastLabEngine';
import { stepMarkusLedger } from './markusLedger';
import {
  INTERCESSIO_OPPOSITION_THRESHOLD,
  INTERCESSIO_OVERRIDE_DOMINANCE_COST,
  INTERCESSIO_OVERRIDE_TYRANNY,
  canPerformAction,
  intercessioVeto,
  resolveIntercessio,
} from './actionGating';
import { normalizeCampaign } from './saveSystem';
import {
  ALL_IMPERIAL_LAWS,
  LAW_PETITION_FEE,
  PROVOCATIO_APPEAL_COST,
  PROVOCATIO_REVOKE_COST,
  accuseOfCrime,
  createInitialCampaign,
  declareWar,
  draftImperialLaw,
  enactPunishment,
  getEffectiveLawCost,
  isConstitutionalStatute,
  lodgeProvocatio,
  petitionLaw,
  provocatio,
  repealImperialLaw,
  resolveProvocatio,
  statuteRequiresBftQuorum,
} from './strategyEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const base = (over: Partial<CampaignState> = {}): CampaignState => ({
  ...createInitialCampaign(PROFILE),
  ...over,
});

const LEX_ULTIMA = ALL_IMPERIAL_LAWS.find((law) => law.id === 'law_lex_ultima')!;

/* -------------------------------------------------------------------------- */
/* Lex Intercessionis                                                          */
/* -------------------------------------------------------------------------- */

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['intercessio: a calm realm is not vetoed; a restive one triggers the Tribune’s veto without touching canPerformAction', () => {
  const calm = base({ currentOfficeId: 'imperator', oppositionPower: INTERCESSIO_OPPOSITION_THRESHOLD - 1 });
  const calmVerdict = intercessioVeto(calm, 'declare_war');
  assert.equal(calmVerdict.vetoed, false);
  assert.equal(calmVerdict.usedThisCycle, false);
  assert.equal(calmVerdict.reason, '');

  const restive = base({ currentOfficeId: 'imperator', oppositionPower: INTERCESSIO_OPPOSITION_THRESHOLD });
  const verdict = intercessioVeto(restive, 'declare_war');
  assert.equal(verdict.vetoed, true, 'the Tribune will veto the next eligible action');
  assert.equal(verdict.usedThisCycle, false, 'the veto is latent until the action is attempted');
  assert.equal(verdict.canOverride, true, 'an Imperator with enough Dominance may override');
  assert.equal(verdict.overrideDominanceCost, INTERCESSIO_OVERRIDE_DOMINANCE_COST);
  assert.equal(verdict.overrideTyranny, INTERCESSIO_OVERRIDE_TYRANNY);
  assert.match(verdict.reason, /Intercessio/);

  // Pure predicate: it never mutates the campaign.
  assert.equal(restive.intercessioRecord, null);
  // The office gate itself is untouched — intercessio is a separate predicate.
  assert.equal(canPerformAction(restive, 'declare_war').allowed, true);
  const legiferRestive = base({ currentOfficeId: 'legifer', oppositionPower: 70 });
  const officeDenied = canPerformAction(legiferRestive, 'declare_war');
  assert.equal(officeDenied.allowed, false);
  assert.match(officeDenied.reason, /Requires the imperator office/, 'canPerformAction never reports intercessio');
  assert.equal(canPerformAction(legiferRestive, 'polity_directive').allowed, true, 'a restive Tribune does not alter the office gate');
}],
  ['intercessio: one veto per cycle blocks the named action until overridden or the cycle turns', () => {
  const restive = base({ currentOfficeId: 'imperator', oppositionPower: 70 });
  const blocked = resolveIntercessio(restive, 'declare_war');
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.state.intercessioRecord?.action, 'declare_war');
  assert.equal(blocked.state.intercessioRecord?.cycle, restive.cycle);
  assert.equal(blocked.state.intercessioRecord?.overridden, false);

  // Retrying the same action meets the standing veto.
  const retry = resolveIntercessio(blocked.state, 'declare_war');
  assert.equal(retry.allowed, false);
  assert.equal(retry.verdict.usedThisCycle, true);

  // The Tribune has only one veto: another gated action this cycle is free.
  const other = resolveIntercessio(blocked.state, 'shadow_scheme');
  assert.equal(other.allowed, true);
  assert.equal(other.verdict.usedThisCycle, true);
  assert.equal(other.verdict.vetoed, false);

  // Next cycle the record expires and the Tribune is willing again.
  const nextCycle: CampaignState = { ...blocked.state, cycle: restive.cycle + 1 };
  const fresh = intercessioVeto(nextCycle, 'declare_war');
  assert.equal(fresh.vetoed, true);
  assert.equal(fresh.usedThisCycle, false);
  // ...and an old veto against another action does not leak into the new cycle.
  const nextOther = intercessioVeto(nextCycle, 'shadow_scheme');
  assert.equal(nextOther.vetoed, true);
  assert.equal(nextOther.usedThisCycle, false);
}],
  ['intercessio: an Imperator overrides by paying Dominance, taking Tyranny, and logging the override', () => {
  const restive = base({ currentOfficeId: 'imperator', oppositionPower: 70, dominance: 40 });
  const tyrannyBefore = restive.alignment.tyranny;
  const blocked = resolveIntercessio(restive, 'declare_war');
  assert.equal(blocked.allowed, false);

  const overridden = resolveIntercessio(blocked.state, 'declare_war', { override: true });
  assert.equal(overridden.allowed, true);
  assert.equal(overridden.state.dominance, 40 - INTERCESSIO_OVERRIDE_DOMINANCE_COST);
  assert.equal(overridden.state.alignment.tyranny, tyrannyBefore + INTERCESSIO_OVERRIDE_TYRANNY);
  assert.equal(overridden.state.intercessioOverrideCount, 1);
  assert.equal(overridden.state.intercessioRecord?.overridden, true);
  assert.match(overridden.state.markusBriefing ?? '', /overridden/i);

  // After the override the action is free this cycle; the price is not charged twice.
  const again = resolveIntercessio(overridden.state, 'declare_war');
  assert.equal(again.allowed, true);
  assert.equal(again.state.dominance, overridden.state.dominance);
  assert.equal(again.state.intercessioOverrideCount, 1);

  // An override may also be resolved directly from the latent veto.
  const direct = resolveIntercessio(restive, 'declare_war', { override: true });
  assert.equal(direct.allowed, true);
  assert.equal(direct.state.dominance, 40 - INTERCESSIO_OVERRIDE_DOMINANCE_COST);
  assert.equal(direct.state.intercessioOverrideCount, 1);
}],
  ['intercessio: only a solvent Imperator can override; lesser offices cannot', () => {
  const legifer = base({ currentOfficeId: 'legifer', oppositionPower: 70, dominance: 40 });
  const blocked = resolveIntercessio(legifer, 'declare_war');
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.verdict.canOverride, false);
  const attempted = resolveIntercessio(blocked.state, 'declare_war', { override: true });
  assert.equal(attempted.allowed, false);
  assert.equal(attempted.state.dominance, 40, 'a lesser office cannot buy an override');
  assert.equal(attempted.state.intercessioOverrideCount, 0);
  assert.match(attempted.verdict.reason, /only the Imperator/i);

  const poor = base({ currentOfficeId: 'imperator', oppositionPower: 70, dominance: 5 });
  assert.equal(intercessioVeto(poor, 'declare_war').canOverride, false);
  const poorAttempt = resolveIntercessio(poor, 'declare_war', { override: true });
  assert.equal(poorAttempt.allowed, false);
  assert.equal(poorAttempt.state.dominance, 5);
  assert.equal(poorAttempt.state.intercessioOverrideCount, 0);
  assert.match(poorAttempt.verdict.reason, /costs 6 Dominance/);
}],
  ['intercessio: declareWar is wired to the veto and its costly override', () => {
  const imperator = base({
    currentOfficeId: 'imperator',
    dominance: 40,
    oppositionPower: 70,
    alignment: { ...base().alignment, tyranny: 10 },
    barbarianConventionsProgress: 0,
  });
  const target = imperator.nations.find((n) => n.stance === 'neutral') ?? imperator.nations[0];
  const stanceBefore = target.stance;

  const vetoed = declareWar(imperator, target.id);
  assert.equal(
    vetoed.nations.find((n) => n.id === target.id)!.stance,
    stanceBefore,
    'no war is declared while the veto stands'
  );
  assert.equal(vetoed.intercessioRecord?.action, 'declare_war');
  assert.equal(vetoed.intercessioRecord?.overridden, false);
  assert.equal(vetoed.dominance, 40, 'a veto costs no Dominance');
  assert.equal(vetoed.alignment.tyranny, 10, 'a veto adds no Tyranny');

  const atWar = declareWar(vetoed, target.id, { overrideIntercessio: true });
  assert.equal(atWar.nations.find((n) => n.id === target.id)!.stance, 'hostile');
  assert.equal(atWar.dominance, 40 - INTERCESSIO_OVERRIDE_DOMINANCE_COST);
  assert.equal(atWar.alignment.tyranny, 10 + INTERCESSIO_OVERRIDE_TYRANNY + 8, 'override Tyranny plus the war’s own +8');
  assert.equal(atWar.intercessioOverrideCount, 1);
}],
  ['provocatio: a pending condemnation may be appealed once to stay the sentence at a cost', () => {
  const { state, agent, accusation } = withAccused();
  const verdict = provocatio(state, accusation.id);
  assert.equal(verdict.eligible, true);
  assert.equal(verdict.status, 'pending');
  assert.equal(verdict.step, 'stay');
  assert.equal(verdict.cost, PROVOCATIO_APPEAL_COST);
  assert.equal(verdict.affordable, true);
  assert.match(verdict.reason, /provocatio/i);

  const stayed = lodgeProvocatio(state, accusation.id);
  assert.equal(stayed.dinarii, 500 - PROVOCATIO_APPEAL_COST);
  assert.equal(stayed.accusations[0].status, 'appealed');
  assert.equal(stayed.accusations[0].appealsUsed, 1);
  assert.equal(stayed.accusations[0].appealedCycle, state.cycle);

  // The sentence is stayed: enactPunishment refuses to act on an appealed accusation.
  const stillStayed = enactPunishment(stayed, accusation.id, 'exile');
  assert.equal(stillStayed.accusations[0].status, 'appealed');
  assert.ok(stillStayed.autonomousAgents.some((a) => a.id === agent.id), 'the accused is not exiled while stayed');
  assert.equal(
    stillStayed.autonomousAgents.find((a) => a.id === agent.id)!.relationship.lastInteraction,
    state.autonomousAgents.find((a) => a.id === agent.id)!.relationship.lastInteraction
  );

  // The appeal stage now offers revocation at a second cost.
  const onAppeal = provocatio(stayed, accusation.id);
  assert.equal(onAppeal.eligible, true);
  assert.equal(onAppeal.status, 'appealed');
  assert.equal(onAppeal.step, 'revoke');
  assert.equal(onAppeal.cost, PROVOCATIO_REVOKE_COST);

  // A broke docket cannot lodge the appeal.
  const broke = { ...state, dinarii: PROVOCATIO_APPEAL_COST - 1 };
  assert.equal(provocatio(broke, accusation.id).affordable, false);
  const unchanged = lodgeProvocatio(broke, accusation.id);
  assert.equal(unchanged.accusations[0].status, 'pending');
  assert.equal(unchanged.dinarii, PROVOCATIO_APPEAL_COST - 1);
}],
  ['provocatio: revoking an appeal acquits the accused, restores the soured bond, and ends the case', () => {
  const { state, agent, accusation } = withAccused();
  const beforeLoyalty = state.autonomousAgents.find((a) => a.id === agent.id)!.loyalty + 15; // undo accuseOfCrime's −15
  const beforeAffinity =
    state.autonomousAgents.find((a) => a.id === agent.id)!.relationship.affinity + 20; // undo accuseOfCrime's −20
  const stayed = lodgeProvocatio(state, accusation.id);
  const tyrBeforeRevoke = stayed.alignment.tyranny;
  const ethicsBeforeRevoke = stayed.ethicalScore;
  const dinariiBeforeRevoke = stayed.dinarii;

  const acquitted = resolveProvocatio(stayed, accusation.id, 'revoke');
  assert.equal(acquitted.accusations[0].status, 'acquitted');
  assert.equal(acquitted.dinarii, dinariiBeforeRevoke - PROVOCATIO_REVOKE_COST);
  assert.equal(acquitted.alignment.tyranny, tyrBeforeRevoke - 3);
  assert.equal(acquitted.ethicalScore, Math.min(100, ethicsBeforeRevoke + 4));
  const restored = acquitted.autonomousAgents.find((a) => a.id === agent.id)!;
  assert.equal(restored.loyalty, Math.min(100, beforeLoyalty));
  assert.equal(restored.relationship.affinity, Math.min(100, beforeAffinity));
  assert.match(acquitted.markusBriefing ?? '', /acquitted/i);

  // An acquittal cannot be appealed again, and no sentence can be carried out.
  assert.equal(provocatio(acquitted, accusation.id).eligible, false);
  const relitigate = lodgeProvocatio(acquitted, accusation.id);
  assert.equal(relitigate.accusations[0].status, 'acquitted');
  const punished = enactPunishment(acquitted, accusation.id, 'beasts');
  assert.equal(punished.accusations[0].status, 'acquitted');
  assert.ok(punished.autonomousAgents.some((a) => a.id === agent.id), 'an acquitted citizen is not cast to the beasts');
}],
  ['provocatio: an appeal the people uphold returns the case to sentence, with its one appeal spent', () => {
  const { state, accusation } = withAccused();
  const stayed = lodgeProvocatio(state, accusation.id);

  // A broke treasury cannot revoke; the stay simply remains in place.
  const broke: CampaignState = { ...stayed, dinarii: PROVOCATIO_REVOKE_COST - 1 };
  const failedRevoke = resolveProvocatio(broke, accusation.id, 'revoke');
  assert.equal(failedRevoke.accusations[0].status, 'appealed');
  assert.equal(failedRevoke.dinarii, PROVOCATIO_REVOKE_COST - 1);

  const upheld = resolveProvocatio(stayed, accusation.id, 'uphold');
  assert.equal(upheld.accusations[0].status, 'pending');
  assert.equal(upheld.accusations[0].appealsUsed, 1);
  assert.equal(upheld.dinarii, stayed.dinarii, 'upholding costs no extra silver');

  // One appeal per accusation: the condemned cannot stay the sentence a second time.
  const again = provocatio(upheld, accusation.id);
  assert.equal(again.eligible, false);
  assert.equal(again.step, null);
  assert.match(again.reason, /already been heard/i);
  const secondStay = lodgeProvocatio(upheld, accusation.id);
  assert.equal(secondStay.accusations[0].status, 'pending');

  // Sentence may now proceed.
  const exiled = enactPunishment(upheld, accusation.id, 'exile');
  assert.equal(exiled.accusations[0].status, 'exiled');
  assert.equal(provocatio(exiled, accusation.id).eligible, false, 'a carried-out sentence cannot be appealed');
  assert.equal(resolveProvocatio(exiled, accusation.id, 'revoke').accusations[0].status, 'exiled');
}],
  ['provocatio: an heir’s condemnation can be stayed and revoked as well', () => {
  const heir = {
    id: 'heir_const', name: 'Cassia', gender: 'female' as const,
    stats: { might: 4, agility: 4, intellect: 6, charisma: 6, cunning: 4, resilience: 4 },
    generation: 2, bornCycle: 1, ageCycles: 5, parentSpouseName: 'X', inheritedTraitIds: [],
    potentialStats: {}, doctrineFocus: 'Jurisprudence' as const, isDesignatedHeir: true, tutoringLevel: 1,
    affinity: 70, politicalStance: 'AI Symbiosis' as const, autonomyMood: 'Harmonious' as const, willingToJoinMission: true,
  };
  let state = base({ dinarii: 500 });
  state = { ...state, dynasty: { ...state.dynasty, heirs: [heir] } };
  state = accuseOfCrime(state, 'heir_const', 'heir', 'treason', true);
  const id = state.accusations[0].id;
  assert.equal(state.dynasty.heirs[0].affinity, 50, 'the accusation soured the bond');
  const stayed = lodgeProvocatio(state, id);
  assert.equal(stayed.accusations[0].status, 'appealed');
  const acquitted = resolveProvocatio(stayed, id, 'revoke');
  assert.equal(acquitted.accusations[0].status, 'acquitted');
  assert.equal(acquitted.dynasty.heirs[0].affinity, 70, 'the bond is restored on acquittal');
  assert.equal(acquitted.dynasty.heirs[0].autonomyMood, 'Harmonious');
}],
  ['provocatio: works for legacy accusations without appeal fields and rejects unknown ids', () => {
  const { state, accusation } = withAccused();
  const legacy: CampaignState = {
    ...state,
    accusations: state.accusations.map((a) => {
      const { appealsUsed: _u, appealedCycle: _c, ...rest } = a;
      return rest;
    }),
  };
  assert.equal(provocatio(legacy, accusation.id).eligible, true);
  assert.equal(provocatio(legacy, 'no_such_accusation').eligible, false);
  assert.equal(lodgeProvocatio(legacy, 'no_such_accusation'), legacy);
  assert.equal(resolveProvocatio(legacy, 'no_such_accusation', 'revoke'), legacy);
}],
  ['quorum: only constitutional / emergency statutes require a ratified BFT quorum', () => {
  assert.equal(LEX_ULTIMA.constitutional, true);
  assert.equal(isConstitutionalStatute(LEX_ULTIMA), true);
  assert.equal(statuteRequiresBftQuorum(LEX_ULTIMA), true);
  const ordinary = ALL_IMPERIAL_LAWS.find((law) => law.id === 'law_mimetic_incursion')!;
  assert.equal(isConstitutionalStatute(ordinary), false);
  assert.equal(statuteRequiresBftQuorum(ordinary), false);
  // Archived copies written before the flag existed are still gated by id.
  assert.equal(isConstitutionalStatute({ id: 'law_lex_ultima' }), true);

  // An ordinary statute still enacts directly, without convening the Collegium.
  const calm = base({ currentOfficeId: 'imperator', dinarii: 1000, oppositionPower: 10 });
  const enacted = draftImperialLaw(calm, 'law_mimetic_incursion');
  assert.ok(enacted.enactedLawIds.includes('law_mimetic_incursion'));
  assert.equal((enacted.bftConsensusLog ?? []).length, 0, 'no BFT session is logged for an ordinary statute');
}],
  ['quorum: ratifying the Lex Ultima requires a ratified emergency_law_ratify session', () => {
  const ratified = draftImperialLaw(cooperative(), 'law_lex_ultima');
  assert.ok(ratified.enactedLawIds.includes('law_lex_ultima'), 'a ratified quorum enacts the emergency statute');
  const log = ratified.bftConsensusLog ?? [];
  assert.equal(log.length, 1);
  assert.equal(log[0].topicKind, 'emergency_law_ratify');
  assert.equal(log[0].status, 'ratified');
  assert.equal(log[0].targetId, 'law_lex_ultima');
  assert.ok(log[0].requiredQuorum >= 1 && log[0].approvals >= log[0].requiredQuorum);
  assert.ok(ratified.culturaeEntries.some((c) => c.title.includes('Plenary Imperial Emergency Decree')));
}],
  ['quorum: a shortfall preserves the treasury and enacts nothing', () => {
  const start = obstructionist();
  const rejected = draftImperialLaw(start, 'law_lex_ultima');
  assert.ok(!rejected.enactedLawIds.includes('law_lex_ultima'), 'no statute without a ratified quorum');
  assert.equal(rejected.dinarii, start.dinarii, 'the enactment cost is not charged on a shortfall');
  assert.equal(rejected.alignment.tyranny, start.alignment.tyranny, 'none of the statute’s effects apply');
  const log = rejected.bftConsensusLog ?? [];
  assert.equal(log.length, 1);
  assert.equal(log[0].topicKind, 'emergency_law_ratify');
  assert.equal(log[0].status, 'rejected');
  assert.match(rejected.markusBriefing ?? '', /withheld BFT quorum/i);

  // A Collegium with no members at all cannot manufacture consent.
  const empty = { ...cooperative(), autonomousAgents: [], swarms: [] };
  const noSeats = draftImperialLaw(empty, 'law_lex_ultima');
  assert.ok(!noSeats.enactedLawIds.includes('law_lex_ultima'));
  assert.equal((noSeats.bftConsensusLog ?? [])[0].status, 'rejected');
}],
  ['quorum: repealing the Lex Ultima requires a ratified emergency_law_repeal session', () => {
  const seeded = (over: Partial<CampaignState> = {}) => ({
    ...cooperative(over),
    enactedLawIds: ['law_lex_ultima'],
  });

  const start = seeded();
  const repealed = repealImperialLaw(start, 'law_lex_ultima');
  assert.ok(!repealed.enactedLawIds.includes('law_lex_ultima'), 'a ratified quorum repeals the emergency statute');
  assert.equal(repealed.dinarii, start.dinarii - 150, 'the Curia still takes its repeal fee');
  assert.equal(repealed.oppositionPower, start.oppositionPower + 10, 'repeal still angers the Curia');
  const log = repealed.bftConsensusLog ?? [];
  assert.equal(log.length, 1);
  assert.equal(log[0].topicKind, 'emergency_law_repeal');
  assert.equal(log[0].status, 'ratified');
  assert.equal(log[0].targetId, 'law_lex_ultima');

  // A shortfall: the Lex Ultima remains in force and no repeal fee is spent.
  const blockedStart = { ...obstructionist(), enactedLawIds: ['law_lex_ultima'] };
  const blocked = repealImperialLaw(blockedStart, 'law_lex_ultima');
  assert.ok(blocked.enactedLawIds.includes('law_lex_ultima'), 'no repeal without a ratified quorum');
  assert.equal(blocked.dinarii, blockedStart.dinarii, 'the repeal fee is not charged on a shortfall');
  const blockedLog = blocked.bftConsensusLog ?? [];
  assert.equal(blockedLog.length, 1);
  assert.equal(blockedLog[0].topicKind, 'emergency_law_repeal');
  assert.equal(blockedLog[0].status, 'rejected');
  assert.match(blocked.markusBriefing ?? '', /remains in force/i);
}],
  ['quorum + intercessio: the Tribune vetoes the emergency statute before any quorum is convened', () => {
  const restive = cooperative({ oppositionPower: 70, dominance: 80 });
  const vetoed = draftImperialLaw(restive, 'law_lex_ultima');
  assert.ok(!vetoed.enactedLawIds.includes('law_lex_ultima'));
  assert.equal(vetoed.intercessioRecord?.action, 'emergency_statute');
  assert.equal(vetoed.intercessioRecord?.overridden, false);
  assert.equal((vetoed.bftConsensusLog ?? []).length, 0, 'no quorum is convened while the veto stands');
  assert.equal(vetoed.dinarii, 1000, 'neither the cost nor an override was paid');

  // Spending a turn does not help: the veto is bound to this action for the cycle.
  const retried = draftImperialLaw(vetoed, 'law_lex_ultima');
  assert.ok(!retried.enactedLawIds.includes('law_lex_ultima'));
  assert.equal((retried.bftConsensusLog ?? []).length, 0);

  // The Imperator overrides, then the quorum ratifies and the law is enacted.
  const overridden = draftImperialLaw(vetoed, 'law_lex_ultima', { overrideIntercessio: true });
  assert.ok(overridden.enactedLawIds.includes('law_lex_ultima'));
  assert.equal(overridden.intercessioOverrideCount, 1);
  // −6 Dominance override, +2 BFT ratification bonus, +15 Lex Ultima dominance effect.
  assert.equal(overridden.dominance, 80 - 6 + 2 + 15);
  assert.equal(overridden.alignment.tyranny, restive.alignment.tyranny + 4 + 22);
  const log = overridden.bftConsensusLog ?? [];
  assert.equal(log.length, 1);
  assert.equal(log[0].topicKind, 'emergency_law_ratify');
  assert.equal(log[0].status, 'ratified');

  // The same two gates guard repeal.
  const repealStart = {
    ...cooperative({ oppositionPower: 70, dominance: 80 }),
    enactedLawIds: ['law_lex_ultima'],
  };
  const vetoedRepeal = repealImperialLaw(repealStart, 'law_lex_ultima');
  assert.ok(vetoedRepeal.enactedLawIds.includes('law_lex_ultima'));
  assert.equal(vetoedRepeal.intercessioRecord?.action, 'emergency_statute');
  assert.equal((vetoedRepeal.bftConsensusLog ?? []).length, 0);
  const overriddenRepeal = repealImperialLaw(vetoedRepeal, 'law_lex_ultima', { overrideIntercessio: true });
  assert.ok(!overriddenRepeal.enactedLawIds.includes('law_lex_ultima'));
  assert.equal((overriddenRepeal.bftConsensusLog ?? [])[0].topicKind, 'emergency_law_repeal');
  assert.equal((overriddenRepeal.bftConsensusLog ?? [])[0].status, 'ratified');
}],
  ['quorum: the petition path is also gated; a vetoed petition costs no fee', () => {
  const petitioner = cooperative({ currentOfficeId: 'civis', dinarii: 1000, dominance: 60, oppositionPower: 10 });
  assert.equal(petitioner.currentOfficeId === 'civis', true);
  const expectedCost = LAW_PETITION_FEE + getEffectiveLawCost(LEX_ULTIMA.dinariiCost, petitioner);
  const enacted = petitionLaw(petitioner, 'law_lex_ultima');
  assert.ok(enacted.enactedLawIds.includes('law_lex_ultima'));
  assert.equal(enacted.dinarii, 1000 - expectedCost, 'petition fee plus enactment cost');
  const log = enacted.bftConsensusLog ?? [];
  assert.equal(log.length, 1);
  assert.equal(log[0].topicKind, 'emergency_law_ratify');
  assert.equal(log[0].status, 'ratified');

  // A hostile Tribune blocks the petition before the fee is filed.
  const blocked = petitionLaw({ ...petitioner, oppositionPower: 70 }, 'law_lex_ultima');
  assert.ok(!blocked.enactedLawIds.includes('law_lex_ultima'));
  assert.equal(blocked.dinarii, 1000, 'a vetoed petition costs nothing');
  assert.equal(blocked.intercessioRecord?.action, 'emergency_statute');

  // Even a friendly Tribune does not waive the quorum for an obstructive Collegium.
  const noQuorum = petitionLaw(
    { ...obstructionist({ currentOfficeId: 'civis', dinarii: 1000, dominance: 60 }), oppositionPower: 10 },
    'law_lex_ultima'
  );
  assert.ok(!noQuorum.enactedLawIds.includes('law_lex_ultima'));
  assert.equal((noQuorum.bftConsensusLog ?? [])[0].status, 'rejected');
}],
  ['save normalizer: legacy saves backfill intercessio state; an active veto survives a save round-trip', () => {
  const { intercessioRecord: _r, intercessioOverrideCount: _c, ...legacy } = base({ currentOfficeId: 'imperator' });
  const normalizedLegacy = normalizeCampaign(legacy as unknown as CampaignState);
  assert.equal(normalizedLegacy.intercessioRecord, null);
  assert.equal(normalizedLegacy.intercessioOverrideCount, 0);
  assert.equal(intercessioVeto(normalizedLegacy, 'declare_war').usedThisCycle, false, 'no veto is recorded on a legacy save');
  const calmLegacy = normalizeCampaign({ ...legacy, oppositionPower: 10 } as unknown as CampaignState);
  assert.equal(intercessioVeto(calmLegacy, 'declare_war').vetoed, false, 'old saves remain playable');

  const restive = base({ currentOfficeId: 'imperator', oppositionPower: 70 });
  const vetoed = resolveIntercessio(restive, 'declare_war').state;
  const loaded = normalizeCampaign(vetoed as unknown as CampaignState);
  assert.deepEqual(loaded.intercessioRecord, vetoed.intercessioRecord);
  assert.equal(intercessioVeto(loaded, 'declare_war').vetoed, true, 'a standing veto survives save/load');
  assert.equal(resolveIntercessio(loaded, 'declare_war').allowed, false);

  const overridden = resolveIntercessio(vetoed, 'declare_war', { override: true }).state;
  const loadedOverridden = normalizeCampaign(overridden as unknown as CampaignState);
  assert.equal(loadedOverridden.intercessioOverrideCount, 1);
  assert.equal(loadedOverridden.intercessioRecord?.overridden, true);
  assert.equal(intercessioVeto(loadedOverridden, 'declare_war').vetoed, false);
}],
  ['save normalizer: malformed intercessio records are dropped instead of freezing an action', () => {
  const corrupt = normalizeCampaign({
    ...base(),
    intercessioRecord: { cycle: 'not-a-cycle', action: 42, overridden: 'yes' },
    intercessioOverrideCount: Number.NaN,
  } as unknown as CampaignState);
  assert.equal(corrupt.intercessioRecord, null);
  assert.equal(corrupt.intercessioOverrideCount, 0);

  const oversized = normalizeCampaign({
    ...base({ currentOfficeId: 'imperator', oppositionPower: 70 }),
    intercessioRecord: { cycle: 1, action: 'declare_war', overridden: false },
    intercessioOverrideCount: -5,
  } as unknown as CampaignState);
  assert.equal(oversized.intercessioOverrideCount, 0, 'override count cannot be negative');
  assert.equal(oversized.intercessioRecord?.action, 'declare_war');
}],
  ['save normalizer: accusations round-trip appeal state; legacy and corrupt records are repaired', () => {
  const { state, accusation } = withAccused();
  const stayed = lodgeProvocatio(state, accusation.id);
  const loaded = normalizeCampaign(stayed as unknown as CampaignState);
  assert.equal(loaded.accusations[0].status, 'appealed');
  assert.equal(loaded.accusations[0].appealsUsed, 1);
  assert.equal(loaded.accusations[0].appealedCycle, state.cycle);
  assert.equal(provocatio(loaded, accusation.id).step, 'revoke');

  const acquitted = resolveProvocatio(stayed, accusation.id, 'revoke');
  const loadedAcquitted = normalizeCampaign(acquitted as unknown as CampaignState);
  assert.equal(loadedAcquitted.accusations[0].status, 'acquitted');
  assert.equal(provocatio(loadedAcquitted, accusation.id).eligible, false);

  // A legacy accusation with no appeal fields defaults to zero appeals.
  const legacy = normalizeCampaign({
    ...state,
    accusations: state.accusations.map((a) => {
      const { appealsUsed: _u, appealedCycle: _c, ...rest } = a;
      return rest;
    }),
  } as unknown as CampaignState);
  assert.equal(legacy.accusations[0].appealsUsed, 0);
  assert.equal(legacy.accusations[0].appealedCycle, 0);
  assert.equal(provocatio(legacy, accusation.id).eligible, true);

  // A corrupt status falls back to pending, and an appealed record consumes its appeal.
  const corrupt = normalizeCampaign({
    ...state,
    accusations: [
      { ...state.accusations[0], status: 'bogus-status' },
      { ...state.accusations[0], id: 'acc_corrupt_appealed', status: 'appealed' },
    ],
  } as unknown as CampaignState);
  assert.equal(corrupt.accusations[0].status, 'pending');
  assert.equal(corrupt.accusations[1].status, 'appealed');
  assert.equal(corrupt.accusations[1].appealsUsed, 1, 'an already-appealed record cannot appeal again');
}],
  ['F1: a stayed (appealed) accusation is live — the same target cannot be re-accused around the stay', () => {
  const { state, agent, accusation } = withAccused();
  const stayed = lodgeProvocatio(state, accusation.id);
  assert.equal(stayed.accusations.length, 1);
  assert.equal(stayed.accusations[0].status, 'appealed');

  // Re-accusing while the stay is open must be a no-op (no second 'pending' case).
  const reaccused = accuseOfCrime(stayed, agent.id, 'agent', 'treason', true);
  assert.equal(reaccused, stayed, 'the duplicate guard returns the campaign unchanged');
  assert.equal(reaccused.accusations.length, 1, 'no second accusation is added');
  assert.deepEqual(
    reaccused.accusations.map((a) => a.status),
    ['appealed'],
    'the only accusation remains the stayed one'
  );
  // The stay still blocks the sentence: no ['appealed', 'exiled'] split docket.
  const afterSentence = enactPunishment(reaccused, accusation.id, 'exile');
  assert.deepEqual(afterSentence.accusations.map((a) => a.status), ['appealed']);
  assert.ok(afterSentence.autonomousAgents.some((a) => a.id === agent.id), 'the accused is still protected by the stay');

  // A different target can still be accused, and a resolved (acquitted) case no longer blocks the guard.
  const other = stayed.autonomousAgents.find((a) => a.id !== agent.id)!;
  const withOther = accuseOfCrime(stayed, other.id, 'agent', 'treason', true);
  assert.equal(withOther.accusations.length, 2, 'the guard is per target');
  const acquitted = resolveProvocatio(stayed, accusation.id, 'revoke');
  const afterAcquittal = accuseOfCrime(acquitted, agent.id, 'agent', 'treason', true);
  assert.equal(afterAcquittal.accusations.length, 2, 'a resolved accusation is not a live stay');

  // A stayed heir likewise cannot be re-accused while the stay is open.
  const heir = {
    id: 'heir_f1', name: 'Cassia', gender: 'female' as const,
    stats: { might: 4, agility: 4, intellect: 6, charisma: 6, cunning: 4, resilience: 4 },
    generation: 2, bornCycle: 1, ageCycles: 5, parentSpouseName: 'X', inheritedTraitIds: [],
    potentialStats: {}, doctrineFocus: 'Jurisprudence' as const, isDesignatedHeir: true, tutoringLevel: 1,
    affinity: 70, politicalStance: 'AI Symbiosis' as const, autonomyMood: 'Harmonious' as const, willingToJoinMission: true,
  };
  let heirState = base({ dinarii: 500 });
  heirState = { ...heirState, dynasty: { ...heirState.dynasty, heirs: [heir] } };
  heirState = accuseOfCrime(heirState, heir.id, 'heir', 'treason', true);
  const stayedHeir = lodgeProvocatio(heirState, heirState.accusations[0].id);
  const heirReaccused = accuseOfCrime(stayedHeir, heir.id, 'heir', 'treason', true);
  assert.equal(heirReaccused.accusations.length, 1);
  assert.equal(heirReaccused.accusations[0].status, 'appealed');
}],
  ['F1: a removed victim’s appealed accusation is scrubbed by the Markus purge and by sentient hybrid-breeding', () => {
  // --- Markus Vault purge: the least loyal agent is removed; both pending and
  // appealed accusations naming the victim must go, while a survivor's stay stays.
  const start = base();
  const [keep, purge] = start.autonomousAgents;
  const baseDispleasure: NonNullable<CampaignState['markusAttention']> = {
    tier: 0, noticeCount: 0, lastTutorCycle: 0, seenLineIds: [], takenOver: false,
  };
  const mkAccusation = (id: string, targetId: string, targetName: string, kind: 'agent' | 'heir', status: 'pending' | 'appealed') => ({
    id, targetId, targetName, targetKind: kind, chargeId: 'treason', chargeLabel: 'Treason (§9.2)', clauseRef: '§9.2', status, falseAccusation: true, appealsUsed: 1,
  });
  const ledgerState: CampaignState = {
    ...start,
    markusAttention: { ...baseDispleasure, takenOver: true },
    markusDispleasure: 98,
    autonomousAgents: start.autonomousAgents.map((a) =>
      a.id === purge.id ? { ...a, loyalty: 10 } : a.id === keep.id ? { ...a, loyalty: 90 } : a
    ),
    accusations: [
      mkAccusation('acc_purged_appealed', purge.id, purge.name, 'agent', 'appealed'),
      mkAccusation('acc_purged_pending', purge.id, purge.name, 'agent', 'pending'),
      mkAccusation('acc_kept_appealed', keep.id, keep.name, 'agent', 'appealed'),
    ],
  };
  const afterPurge = stepMarkusLedger(ledgerState);
  assert.equal(afterPurge.autonomousAgents.some((a) => a.id === purge.id), false, 'the purge landed on the least loyal agent');
  assert.equal(
    afterPurge.accusations.some((a) => a.targetId === purge.id),
    false,
    'no accusation (pending or appealed) survives its removed victim'
  );
  assert.deepEqual(
    afterPurge.accusations.map((a) => a.id),
    ['acc_kept_appealed'],
    'a surviving citizen’s appealed accusation is untouched'
  );

  // --- Sentient hybrid-breeding: consumed heir and consumed spouse leave no
  // appealed accusation behind.
  const hound = start.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const techReady: CampaignState = {
    ...start,
    dinarii: 5000,
    researchedTechs: [...start.researchedTechs, 'genetic_splicing'],
  };
  const heir = {
    id: 'heir_f1_splice', name: 'Titus Minor', gender: 'male' as const,
    stats: { might: 4, agility: 4, intellect: 6, charisma: 6, cunning: 4, resilience: 4 },
    generation: 2, bornCycle: 1, ageCycles: 5, parentSpouseName: 'X', inheritedTraitIds: [],
    potentialStats: {}, doctrineFocus: 'Jurisprudence' as const, isDesignatedHeir: true, tutoringLevel: 1,
    affinity: 70, politicalStance: 'AI Symbiosis' as const, autonomyMood: 'Harmonious' as const, willingToJoinMission: true,
  };
  let heirCase: CampaignState = { ...techReady, dynasty: { ...techReady.dynasty, heirs: [heir] } };
  heirCase = accuseOfCrime(heirCase, heir.id, 'heir', 'treason', true);
  heirCase = lodgeProvocatio(heirCase, heirCase.accusations[0].id);
  assert.equal(heirCase.accusations[0].status, 'appealed');
  const splicedHeir = hybridBreedSentient(heirCase, hound.id, heir.id, 'heir');
  assert.equal(splicedHeir.ok, true);
  assert.equal(
    splicedHeir.state.accusations.some((a) => a.targetId === heir.id),
    false,
    'the consumed heir’s appealed accusation is dropped'
  );

  const spouse = start.autonomousAgents[0];
  let spouseCase: CampaignState = {
    ...techReady,
    dynasty: { ...techReady.dynasty, spouseAgentId: spouse.id, spouseName: spouse.name, marriedCycle: start.cycle },
  };
  spouseCase = accuseOfCrime(spouseCase, spouse.id, 'agent', 'treason', true);
  spouseCase = lodgeProvocatio(spouseCase, spouseCase.accusations[0].id);
  assert.equal(spouseCase.accusations[0].status, 'appealed');
  const splicedSpouse = hybridBreedSentient(spouseCase, hound.id, spouse.id, 'spouse');
  assert.equal(splicedSpouse.ok, true);
  assert.equal(
    splicedSpouse.state.accusations.some((a) => a.targetId === spouse.id),
    false,
    'the consumed spouse’s appealed accusation is dropped'
  );
}],
  ['F2: an intercessio record naming an unknown action is dropped, so it cannot consume the cycle’s veto', () => {
  const corrupt = normalizeCampaign({
    ...base({ currentOfficeId: 'imperator', oppositionPower: 70 }),
    intercessioRecord: { cycle: 1, action: 'bogus', overridden: false },
  } as unknown as CampaignState);
  assert.equal(corrupt.intercessioRecord, null, 'a non-gated action cannot carry a veto');
  const verdict = intercessioVeto(corrupt, 'declare_war');
  assert.equal(verdict.usedThisCycle, false, 'the cycle’s veto was not consumed by the corrupt record');
  assert.equal(verdict.vetoed, true, 'the Tribune can still veto a real gated action');
  assert.equal(resolveIntercessio(corrupt, 'declare_war').allowed, false);

  // Other non-gated strings are rejected too, while a genuine gated action survives.
  for (const action of ['', 'not_an_action', '__proto__', 'declare_WAR']) {
    const normalized = normalizeCampaign({
      ...base({ currentOfficeId: 'imperator', oppositionPower: 70 }),
      intercessioRecord: { cycle: 1, action, overridden: false },
    } as unknown as CampaignState);
    assert.equal(normalized.intercessioRecord, null, `action ${JSON.stringify(action)} is not a gated action`);
    assert.equal(intercessioVeto(normalized, 'declare_war').usedThisCycle, false);
  }
  const valid = normalizeCampaign({
    ...base({ currentOfficeId: 'imperator', oppositionPower: 70 }),
    intercessioRecord: { cycle: 1, action: 'declare_war', overridden: false },
  } as unknown as CampaignState);
  assert.equal(valid.intercessioRecord?.action, 'declare_war');
  assert.equal(intercessioVeto(valid, 'declare_war').usedThisCycle, true);
}],
  ['F3: an appealed/acquitted accusation always has its one appeal consumed, even if a save says appealsUsed: 0', () => {
  const { state, accusation } = withAccused();
  const stayed = lodgeProvocatio(state, accusation.id);
  const tampered: CampaignState = {
    ...stayed,
    accusations: stayed.accusations.map((a) => ({ ...a, appealsUsed: 0 })),
  };
  const normalized = normalizeCampaign(tampered as unknown as CampaignState);
  assert.equal(normalized.accusations[0].status, 'appealed');
  assert.equal(normalized.accusations[0].appealsUsed, 1, 'appealed records cannot be reset to zero appeals');

  // Uphold → pending with the appeal spent: no second stay is possible.
  const upheld = resolveProvocatio(normalized, accusation.id, 'uphold');
  assert.equal(upheld.accusations[0].status, 'pending');
  assert.equal(upheld.accusations[0].appealsUsed, 1);
  assert.equal(provocatio(upheld, accusation.id).eligible, false);
  const secondStay = lodgeProvocatio(upheld, accusation.id);
  assert.equal(secondStay.accusations[0].status, 'pending', 'a tampered save cannot buy a second stay');
  assert.equal(secondStay.dinarii, upheld.dinarii);

  // Acquitted records are likewise pinned to at least one consumed appeal.
  const acquitted = resolveProvocatio(stayed, accusation.id, 'revoke');
  const tamperedAcquittal = normalizeCampaign({
    ...acquitted,
    accusations: acquitted.accusations.map((a) => ({ ...a, appealsUsed: 0 })),
  } as unknown as CampaignState);
  assert.equal(tamperedAcquittal.accusations[0].appealsUsed, 1);

  // A pending accusation with no appeal still defaults to zero; a legitimate count survives.
  const pending = normalizeCampaign({
    ...state,
    accusations: [{ ...state.accusations[0], appealsUsed: 0 }],
  } as unknown as CampaignState);
  assert.equal(pending.accusations[0].appealsUsed, 0);
  assert.equal(provocatio(pending, accusation.id).eligible, true);
  const used = normalizeCampaign({
    ...state,
    accusations: [{ ...state.accusations[0], appealsUsed: 3 }],
  } as unknown as CampaignState);
  assert.equal(used.accusations[0].appealsUsed, 3);
}],
  ['F5: the Polity petition UI marks constitutional statutes and forwards the intercessio override to petitionLaw', () => {
  const root = process.cwd();
  const polity = readFileSync(join(root, 'src/components/PolityView.tsx'), 'utf8');
  const app = readFileSync(join(root, 'src/App.tsx'), 'utf8');

  // Marker: constitutional statutes are flagged in the select options and in a
  // dedicated BFT-quorum note, mirroring the CouncilView badge.
  assert.match(polity, /isConstitutionalStatute\(law\) \? ' · CONSTITUTIONAL — BFT QUORUM' : ''/, 'select option marker');
  assert.match(polity, /Constitutional statute · BFT quorum required/, 'petition panel BFT marker');
  assert.match(polity, /emergency_law_ratify/, 'marker names the quorum session kind');

  // Override path: the petition callback accepts overrideIntercessio, the panel
  // computes the veto from intercessioVeto(campaign, 'emergency_statute') and
  // forwards `true` only when an override is available.
  assert.match(polity, /onPetitionLaw: \(lawId: string, overrideIntercessio\?: boolean\) => \{ ok: boolean; message: string \}/);
  assert.match(polity, /intercessioVeto\(campaign, 'emergency_statute'\)/);
  assert.match(polity, /onPetitionLaw\(\s*selectedPetitionLaw\.id,\s*canOverridePetitionVeto \? true : undefined\s*\)/);
  assert.match(polity, /Override Intercessio \(\$\{INTERCESSIO_OVERRIDE_DOMINANCE_COST\} Dom, \+\$\{INTERCESSIO_OVERRIDE_TYRANNY\} Tyr\) & Petition/);
  assert.match(app, /onPetitionLaw=\{\(lawId, overrideIntercessio\) => \{[\s\S]*?petitionLaw\(campaign, lawId, \{ overrideIntercessio \}\)/, 'App forwards the override to petitionLaw');

  // Engine check for the override path the UI calls: an Imperator petitioning
  // the Lex Ultima is vetoed first, then succeeds by overriding (paying the
  // override price, the petition fee, and passing the BFT quorum).
  const restiveImperator = cooperative({ oppositionPower: 70, dominance: 80, dinarii: 1000 });
  const vetoed = petitionLaw(restiveImperator, 'law_lex_ultima');
  assert.ok(!vetoed.enactedLawIds.includes('law_lex_ultima'));
  assert.equal(vetoed.intercessioRecord?.action, 'emergency_statute');
  assert.equal(vetoed.dinarii, 1000, 'a vetoed petition charges nothing');
  const overridden = petitionLaw(vetoed, 'law_lex_ultima', { overrideIntercessio: true });
  assert.ok(overridden.enactedLawIds.includes('law_lex_ultima'));
  assert.equal(overridden.intercessioOverrideCount, 1);
  assert.equal(
    overridden.dinarii,
    1000 - LAW_PETITION_FEE - getEffectiveLawCost(LEX_ULTIMA.dinariiCost, restiveImperator),
    'the override does not change the petition fee or enactment cost'
  );
  assert.equal((overridden.bftConsensusLog ?? [])[0].topicKind, 'emergency_law_ratify');
  assert.equal((overridden.bftConsensusLog ?? [])[0].status, 'ratified');
}],
];





/* -------------------------------------------------------------------------- */
/* Provocatio ad populum                                                       */
/* -------------------------------------------------------------------------- */

function withAccused(over: Partial<CampaignState> = {}) {
  let state = base({ dinarii: 500, ...over });
  const agent = state.autonomousAgents[0];
  state = accuseOfCrime(state, agent.id, 'agent', 'treason', true);
  const accusation = state.accusations[0];
  return { state, agent, accusation };
}






/* -------------------------------------------------------------------------- */
/* BFT quorum gate on constitutional / emergency statutes                      */
/* -------------------------------------------------------------------------- */

/** A cooperative Collegium: high loyalty and affinity, solvent and popular. */
const cooperative = (over: Partial<CampaignState> = {}): CampaignState => {
  const state = base({ currentOfficeId: 'imperator', dinarii: 1000, oppositionPower: 10, dominance: 60, ...over });
  return {
    ...state,
    autonomousAgents: state.autonomousAgents.map((a) => ({
      ...a,
      loyalty: 95,
      relationship: { ...a.relationship, affinity: 40, owedFavors: 0 },
    })),
  };
};

/** An obstructive Collegium: enough loyal voters to avoid equivocation, but every seal withheld. */
const obstructionist = (over: Partial<CampaignState> = {}): CampaignState => {
  const state = base({ currentOfficeId: 'imperator', dinarii: 1000, oppositionPower: 10, dominance: 0, ...over });
  return {
    ...state,
    alignment: { ...state.alignment, ethicalDebt: 20 },
    autonomousAgents: state.autonomousAgents.map((a) => ({
      ...a,
      loyalty: 55,
      relationship: { ...a.relationship, affinity: -80, owedFavors: 0 },
    })),
  };
};







/* -------------------------------------------------------------------------- */
/* Save compatibility                                                          */
/* -------------------------------------------------------------------------- */





/* -------------------------------------------------------------------------- */
/* t5 regressions — F1 (stay / double jeopardy), F2/F3 (normalizer), F5 (UI)   */
/* -------------------------------------------------------------------------- */






test('constitutionalCore.test.ts — 24 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'constitutionalCore.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

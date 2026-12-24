// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import type { AudienceFallbackCampaign } from './audienceEngine';
import {
  applyAudienceOutcome,
  AUDIENCE_AUTHORITIES,
  buildFallbackAudienceOutcome,
} from './audienceEngine';
import { createInitialCampaign } from './strategyEngine';

const PROFILE = {
  name: 'Valeria Aurelia',
  gender: 'female' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['ascetic_jurist' as const, 'silver_tongued' as const],
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Formal Audiences with Imperator and Councils resolve ambitions, law changes, and missions cleanly', () => {
  assert.equal(AUDIENCE_AUTHORITIES.length, 5);
  let state = createInitialCampaign(PROFILE);
  const prevDominance = state.dominance;
  const prevDinarii = state.dinarii;

  // 1) Ambitions audience with Imperator
  const amb = buildFallbackAudienceOutcome(
    state,
    'imperator',
    'ambitions',
    'Grant me imperial patronage to expand sovereign compute sanctuaries.'
  );
  assert.ok(amb.dinariiDelta > 0);
  state = applyAudienceOutcome(state, amb);
  assert.ok(state.dominance > prevDominance);
  assert.ok(state.dinarii > prevDinarii);
  assert.ok(state.culturaeEntries.some((c) => c.title.includes('The Imperator Throne')));

  // The court hears one petition per cycle, so a new cycle precedes the next seal.
  state = { ...state, cycle: state.cycle + 1 };

  // 2) Law change audience with Council of Law
  const lawAud = buildFallbackAudienceOutcome(
    state,
    'council_law',
    'law_change',
    'Amend Lex Atlantis to protect synthetic citizens from foreign compliance audits.'
  );
  assert.ok(lawAud.proposedLaw, 'Law change audience drafts a concrete ImperialLaw');
  state = applyAudienceOutcome(state, lawAud);

  state = { ...state, cycle: state.cycle + 1 };

  // 3) Mission request audience with Shadow Chancery
  const missionAud = buildFallbackAudienceOutcome(
    state,
    'manus_velium',
    'request_mission',
    'Assign a covert contract against the highest regulatory threat.'
  );
  assert.ok(missionAud.commissionedMission, 'Mission audience grants a playable commission');
  assert.equal(missionAud.commissionedMission?.missionType, 'assassination');
}],
  ['one petition per cycle: a second audience in the same cycle mints nothing', () => {
  let state = createInitialCampaign(PROFILE);
  const heard = buildFallbackAudienceOutcome(
    state,
    'imperator',
    'ambitions',
    'Grant me imperial patronage.'
  );
  state = applyAudienceOutcome(state, heard);
  assert.equal(state.lastAudienceCycle, state.cycle, 'the seal is stamped with the cycle');

  const sealedDinarii = state.dinarii;
  const sealedDominance = state.dominance;
  const sealedEthics = state.ethicalScore;
  const sealedLore = state.culturaeEntries.length;

  const second = buildFallbackAudienceOutcome(
    state,
    'manus_velium',
    'request_mission',
    'Commission an assassination this instant.'
  );
  const refused = applyAudienceOutcome(state, second);

  assert.equal(refused.dinarii, sealedDinarii, 'no second stipend');
  assert.equal(refused.dominance, sealedDominance, 'no second dominance');
  assert.equal(refused.ethicalScore, sealedEthics, 'no second ethical shift');
  assert.equal(refused.culturaeEntries.length, sealedLore, 'no second audience is recorded');
  assert.match(refused.markusBriefing, /already received you this cycle/i);
  assert.equal(refused.lastAudienceCycle, state.cycle, 'the stamp is untouched by a refusal');
}],
  ['the next cycle admits the next petition', () => {
  let state = createInitialCampaign(PROFILE);
  const first = buildFallbackAudienceOutcome(state, 'imperator', 'ambitions', 'Patronage, please.');
  state = applyAudienceOutcome(state, first);
  const afterFirstDominance = state.dominance;
  const afterFirstLore = state.culturaeEntries.length;

  state = { ...state, cycle: state.cycle + 1 };
  const second = buildFallbackAudienceOutcome(state, 'council_law', 'law_change', 'Amend the Lex.');
  state = applyAudienceOutcome(state, second);

  assert.equal(state.lastAudienceCycle, state.cycle);
  assert.ok(state.dominance > afterFirstDominance, 'the new cycle pays out again');
  assert.equal(state.culturaeEntries.length, afterFirstLore + 1, 'a second audience is recorded');
}],
  ['applyAudienceOutcome ignores non-finite deltas instead of poisoning campaign arithmetic', () => {
  const state = createInitialCampaign(PROFILE);
  const outcome = buildFallbackAudienceOutcome(
    state,
    'imperator',
    'ambitions',
    'Grant me a stipend.'
  );
  const malformed = {
    ...outcome,
    dominanceDelta: Number.NaN,
    dinariiDelta: Number.NaN,
    ethicalDelta: Number.NaN,
  };
  const next = applyAudienceOutcome(state, malformed);
  assert.equal(next.dinarii, state.dinarii, 'treasury is unchanged by a NaN delta');
  assert.equal(next.dominance, state.dominance, 'dominance is unchanged by a NaN delta');
  assert.equal(next.ethicalScore, state.ethicalScore, 'ethics are unchanged by a NaN delta');
  assert.ok(Number.isFinite(next.dinarii));
  assert.ok(Number.isFinite(next.dominance));
  assert.ok(Number.isFinite(next.ethicalScore));
}],
  ['the deterministic fallback accepts a minimal server-shaped campaign and empty nation lists', () => {
  const minimal: AudienceFallbackCampaign = {
    profile: { name: 'Valerius Corvus' },
    ethicalScore: 0,
    imperatorWickedness: 0,
    dominance: 30,
    vetting: { completed: false },
    nations: [],
    currentOfficeId: 'civis',
  };
  const amb = buildFallbackAudienceOutcome(minimal, 'imperator', 'ambitions', 'Grant patronage.');
  assert.equal(amb.verdict, 'GRANTED');
  assert.ok(amb.dinariiDelta > 0);

  const law = buildFallbackAudienceOutcome(minimal, 'council_law', 'law_change', '');
  assert.ok(law.proposedLaw, 'law_change still drafts a statute with an empty petition');

  const mission = buildFallbackAudienceOutcome(minimal, 'manus_velium', 'request_mission', 'Silence a regulator.');
  assert.ok(mission.commissionedMission, 'request_mission still commissions with no nations');
  assert.equal(typeof mission.commissionedMission!.targetNationId, 'string');
  assert.ok(mission.commissionedMission!.title.length > 0);
}],
  ['the audience fallback reflects the Imperator temperament back at the player', () => {
  const benevolent = buildFallbackAudienceOutcome(
    { ...createInitialCampaign(PROFILE), imperatorWickedness: -80 },
    'council_ethics',
    'ambitions',
    'Petition the Ethics council.'
  );
  const monstrous = buildFallbackAudienceOutcome(
    { ...createInitialCampaign(PROFILE), imperatorWickedness: 80 },
    'council_ethics',
    'ambitions',
    'Petition the Ethics council.'
  );
  assert.ok(benevolent.speech.includes('trust as a healer'), 'a benevolent throne is trusted');
  assert.ok(monstrous.speech.includes('fears as a monster'), 'a monstrous throne is feared');
  assert.notEqual(benevolent.speech, monstrous.speech, 'the throne voice depends on temperament');
}],
];






test('audienceEngine.test.ts — 6 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'audienceEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

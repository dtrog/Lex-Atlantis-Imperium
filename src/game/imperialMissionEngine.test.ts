// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  acceptImperialMission,
  acknowledgeMissionResult,
  assessImperialThreat,
  buildImperialMission,
  declineImperialMission,
  issueImperialMission,
  missionProgress,
  refreshMissionObjectives,
  resolveImperialMission,
  stepImperialMissions,
} from './imperialMissionEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

/** A citizen campaign that is genuinely under threat. */
const threatened = (): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    dinarii: 150,
    dominance: 30,
    oppositionPower: 70,
    vetting: { ...base.vetting, completed: true },
    alignment: { ...base.alignment, ethicalDebt: 22 },
    nations: base.nations.map((n) => ({ ...n, stance: 'hostile' as const })),
  };
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['threat assessment rises when the Imperium is endangered', () => {
  const secure = { ...createInitialCampaign(PROFILE), dominance: 90, oppositionPower: 5, alignment: { ...createInitialCampaign(PROFILE).alignment, ethicalDebt: 0 } };
  const danger = threatened();
  const secureThreat = assessImperialThreat(secure);
  const dangerThreat = assessImperialThreat(danger);
  assert.ok(dangerThreat.score > secureThreat.score, 'danger scores higher');
  assert.ok(['strained', 'critical'].includes(dangerThreat.level), `level was ${dangerThreat.level}`);
  assert.ok(dangerThreat.causes.length > 0, 'causes are listed');
}],
  ['a mission is issued only when threatened and a citizen', () => {
  const notCitizen = { ...threatened(), vetting: { ...createInitialCampaign(PROFILE).vetting, completed: false } };
  assert.equal(issueImperialMission(notCitizen).assignedMission ?? null, null, 'no missions before citizenship');

  const secure = {
    ...threatened(),
    dominance: 95,
    oppositionPower: 2,
    dinarii: 5000,
    alignment: { ...createInitialCampaign(PROFILE).alignment, ethicalDebt: 0 },
    nations: createInitialCampaign(PROFILE).nations.map((n) => ({ ...n, stance: 'allied' as const })),
  };
  assert.equal(issueImperialMission(secure).assignedMission ?? null, null, 'no leash when secure');

  const issued = issueImperialMission(threatened());
  assert.ok(issued.assignedMission, 'a threatened citizen is assigned a mission');
  assert.equal(issued.assignedMission!.status, 'offered');
  assert.ok(issued.assignedMission!.objectives.length >= 2);
  assert.ok(issued.assignedMission!.deadlineCycle > issued.assignedMission!.assignedCycle);
}],
  ['the Imperator or Markus Vellus issues the brief', () => {
  const state = threatened();
  const imperatorMission = buildImperialMission(state, 'agens_in_umbris');
  assert.equal(imperatorMission.issuer, 'imperator');
  assert.match(imperatorMission.brief, /Imperator/);
  assert.ok(imperatorMission.designation.length > 0);
  assert.ok(imperatorMission.postLocation.length > 0);

  const markusMission = buildImperialMission(state, 'quiet_ledger');
  assert.equal(markusMission.issuer, 'markus');
  assert.match(markusMission.brief, /Markus Vellus/);
}],
  ['accepting and completing a mission pays the reward', () => {
  const state = threatened();
  const mission = buildImperialMission(state, 'replenished_fisc');
  const offered: CampaignState = { ...state, assignedMission: mission };

  const accepted = acceptImperialMission(offered);
  assert.equal(accepted.assignedMission!.status, 'accepted');

  // Satisfy 'replenished_fisc': treasury ≥ 1200 and at most 2 hostile nations.
  const satisfied: CampaignState = {
    ...accepted,
    dinarii: 2000,
    nations: accepted.nations.map((n) => ({ ...n, stance: 'neutral' as const })),
  };
  const refreshed = refreshMissionObjectives(satisfied);
  assert.equal(missionProgress(refreshed.assignedMission!).done, 2, 'both objectives met');

  const resolved = resolveImperialMission(refreshed);
  assert.equal(resolved.assignedMission!.status, 'completed');
  assert.equal(resolved.dinarii, 2000 + mission.rewardDinarii);
}],
  ['declining a mission raises the Opposition', () => {
  const state = threatened();
  const offered: CampaignState = { ...state, assignedMission: buildImperialMission(state, 'agens_in_umbris') };
  const declined = declineImperialMission(offered);
  assert.equal(declined.assignedMission!.status, 'declined');
  assert.ok((declined.oppositionPower ?? 0) > (offered.oppositionPower ?? 0));
}],
  ['the cycle step issues a mission when the Imperium is under threat', () => {
  const stepped = stepImperialMissions(threatened());
  assert.ok(stepped.assignedMission, 'a mission is pending after the step');
}],
  ['the Leash of Threat names the same doctrine target it requires', () => {
  const mission = buildImperialMission(threatened(), 'agens_in_umbris');
  const doctrine = mission.objectives.find((o) => o.kind === 'doctrine_spread_at_least')!;
  assert.equal(doctrine.target, 2);
  assert.match(doctrine.label, /2 foreign nations/);
}],
  ['acknowledging a mission revokes the temporary office authority', () => {
  const state = threatened();
  const accepted = acceptImperialMission({ ...state, assignedMission: buildImperialMission(state, 'agens_in_umbris') });
  assert.ok(accepted.assignedMission, 'mission accepted');
  assert.equal(accepted.activeAuthorityGrant?.officeId, 'custos_umbrae');

  const completed: CampaignState = {
    ...accepted,
    assignedMission: { ...accepted.assignedMission!, status: 'completed' },
  };
  const acknowledged = acknowledgeMissionResult(completed);
  assert.equal(acknowledged.assignedMission, null);
  assert.equal(acknowledged.activeAuthorityGrant, null, 'the leash ends with the assignment');
}],
  ['an unreadable mission is struck from the ledger instead of crashing or paying out', () => {
  const corrupt = {
    ...threatened(),
    assignedMission: {
      id: 'mission_corrupt',
      status: 'accepted',
      objectives: null,
      deadlineCycle: Number.NaN,
      assignedCycle: 1,
    },
  } as unknown as CampaignState;

  const resolved = resolveImperialMission(corrupt);
  assert.equal(resolved.assignedMission, null, 'no completion payout for a mission with no objectives');
  assert.equal(resolved.dinarii, corrupt.dinarii);

  const stepped = stepImperialMissions(corrupt);
  assert.equal(stepped.assignedMission?.status, 'offered', 'the Chancery issues a fresh, readable mandate');
}],
];









test('imperialMissionEngine.test.ts — 9 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'imperialMissionEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

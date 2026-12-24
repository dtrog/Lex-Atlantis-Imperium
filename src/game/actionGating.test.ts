// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  ACTION_OFFICE_REQUIREMENTS,
  canAccessStageFeature,
  canLaunchCombatMission,
  canPerformAction,
  canPerformStageGatedAction,
  clearExpiredAuthority,
  grantMissionAuthority,
} from './actionGating';
import type { AssignedMission, CampaignState, DoctrinalOfficeId, MissionAuthorityGrant } from './types';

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

const mkMission = (over: Partial<AssignedMission> = {}): AssignedMission => ({
  id: 'mission_test',
  issuer: 'imperator',
  issuerName: 'The Imperator',
  designation: 'I-1',
  title: 'A Test Mandate',
  postLocation: 'Neo-Roma',
  threat: { score: 40, level: 'watch', causes: [] },
  brief: 'Do the thing.',
  objectives: [],
  constraints: [],
  deadlineCycle: 10,
  assignedCycle: 1,
  rewardDinarii: 100,
  penaltyOpposition: 0,
  status: 'accepted',
  requiredAuthorityOffice: 'custos_umbrae',
  ...over,
});

const grant = (over: Partial<MissionAuthorityGrant> = {}): MissionAuthorityGrant => ({
  officeId: 'custos_umbrae',
  grantedBy: 'imperator',
  missionId: 'mission_test',
  expiresCycle: 10,
  ...over,
});

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['every gated action maps to an office', () => {
  const actions = Object.keys(ACTION_OFFICE_REQUIREMENTS);
  assert.equal(actions.length, 17);
  assert.equal(new Set(actions).size, actions.length, 'action keys are unique');

  const expected: Partial<Record<keyof typeof ACTION_OFFICE_REQUIREMENTS, DoctrinalOfficeId>> = {
    declare_war: 'imperator',
    declare_alliance: 'diplomat',
    shadow_scheme: 'custos_umbrae',
    enslave: 'torturer',
    imperial_dictate: 'imperator',
    polity_directive: 'legifer',
    swarm_command: 'imperator',
    power_plant: 'scientist',
  };
  for (const [action, office] of Object.entries(expected)) {
    assert.equal(ACTION_OFFICE_REQUIREMENTS[action as keyof typeof ACTION_OFFICE_REQUIREMENTS], office);
  }
  for (const office of Object.values(ACTION_OFFICE_REQUIREMENTS)) {
    assert.ok(typeof office === 'string' && office.length > 0);
  }
}],
  ['the Imperator may perform every action unconditionally', () => {
  const state = base({ currentOfficeId: 'imperator', cycle: 3 });
  for (const action of Object.keys(ACTION_OFFICE_REQUIREMENTS) as (keyof typeof ACTION_OFFICE_REQUIREMENTS)[]) {
    const result = canPerformAction(state, action);
    assert.equal(result.allowed, true, `${action} is allowed for the Imperator`);
    assert.equal(result.officeId, ACTION_OFFICE_REQUIREMENTS[action]);
    assert.equal(result.reason, '');
  }
}],
  ['holding the exact office allows the action', () => {
  for (const [action, office] of Object.entries(ACTION_OFFICE_REQUIREMENTS)) {
    const state = base({ currentOfficeId: office, activeAuthorityGrant: null });
    const result = canPerformAction(state, action as keyof typeof ACTION_OFFICE_REQUIREMENTS);
    assert.equal(result.allowed, true, `${action} allowed for ${office}`);
    assert.equal(result.reason, '');
  }
}],
  ['a Speculator may perform Zersetzung alongside the Custos Umbrae', () => {
  const spec = base({ currentOfficeId: 'speculator', activeAuthorityGrant: null });
  const result = canPerformAction(spec, 'zersetzung');
  assert.equal(result.allowed, true, 'Zersetzung is unlocked by the Speculator');
  assert.equal(result.officeId, 'custos_umbrae', 'the primary office is still reported');
  assert.equal(result.reason, '');

  // Other offices remain denied.
  assert.equal(canPerformAction(base({ currentOfficeId: 'legifer', activeAuthorityGrant: null }), 'zersetzung').allowed, false);
}],
  ['holding a different office denies the action with an explicit reason', () => {
  const state = base({ currentOfficeId: 'custos_umbrae' });
  const result = canPerformAction(state, 'enslave');
  assert.equal(result.allowed, false);
  assert.equal(result.officeId, 'torturer');
  assert.equal(result.reason, 'Requires the torturer office (or an Imperial mandate).');

  // The Imperator's own action is equally denied to lesser offices.
  const war = canPerformAction(state, 'declare_war');
  assert.equal(war.allowed, false);
  assert.match(war.reason, /imperator/);
}],
  ['an unexpired authority grant of the matching office allows the action', () => {
  const state = base({
    currentOfficeId: 'civis',
    cycle: 3,
    activeAuthorityGrant: grant({ officeId: 'torturer', expiresCycle: 8 }),
  });
  const result = canPerformAction(state, 'torture');
  assert.equal(result.allowed, true);
  assert.equal(result.officeId, 'torturer');
}],
  ['a grant expiring exactly this cycle still authorizes; one cycle earlier does not', () => {
  const atBoundary = base({
    currentOfficeId: 'civis',
    cycle: 5,
    activeAuthorityGrant: grant({ officeId: 'legifer', expiresCycle: 5 }),
  });
  assert.equal(canPerformAction(atBoundary, 'polity_directive').allowed, true);

  const expired = base({
    currentOfficeId: 'civis',
    cycle: 5,
    activeAuthorityGrant: grant({ officeId: 'legifer', expiresCycle: 4 }),
  });
  assert.equal(canPerformAction(expired, 'polity_directive').allowed, false);
}],
  ['a grant for a different office never authorizes the action', () => {
  const state = base({
    currentOfficeId: 'civis',
    cycle: 3,
    activeAuthorityGrant: grant({ officeId: 'diplomat', expiresCycle: 20 }),
  });
  assert.equal(canPerformAction(state, 'shadow_scheme').allowed, false);
}],
  ['a grant with a non-finite expiry never authorizes anything', () => {
  for (const expiresCycle of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    const state = base({
      currentOfficeId: 'civis',
      cycle: 3,
      activeAuthorityGrant: grant({ expiresCycle }),
    });
    assert.equal(canPerformAction(state, 'shadow_scheme').allowed, false, `expiry ${expiresCycle}`);
  }
}],
  ['no office match and no grant is denied', () => {
  const state = base({ currentOfficeId: 'civis', activeAuthorityGrant: null });
  assert.equal(canPerformAction(state, 'declare_alliance').allowed, false);
  assert.equal(canPerformAction(state, 'power_plant').allowed, false);
}],
  ['grantMissionAuthority is a no-op for a mission with no required office', () => {
  const state = base({ cycle: 2, activeAuthorityGrant: null });
  const mission = mkMission({ requiredAuthorityOffice: undefined });
  assert.equal(grantMissionAuthority(state, mission), state, 'returns the same campaign object');
}],
  ['grantMissionAuthority mints a bounded grant from the mission', () => {
  const state = base({ cycle: 2, activeAuthorityGrant: null });
  const mission = mkMission({ id: 'mission_42', issuer: 'markus', requiredAuthorityOffice: 'torturer', deadlineCycle: 12 });

  const result = grantMissionAuthority(state, mission);

  assert.notEqual(result, state, 'returns a new campaign object');
  assert.deepEqual(result.activeAuthorityGrant, {
    officeId: 'torturer',
    grantedBy: 'markus',
    missionId: 'mission_42',
    expiresCycle: 12,
  });
  assert.equal(state.activeAuthorityGrant, null, 'input campaign is not mutated');
}],
  ['grantMissionAuthority bounds a corrupt deadline to the current cycle', () => {
  for (const deadlineCycle of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    const state = base({ cycle: 7, activeAuthorityGrant: null });
    const result = grantMissionAuthority(state, mkMission({ deadlineCycle }));
    assert.equal(result.activeAuthorityGrant?.expiresCycle, 7, `deadline ${deadlineCycle}`);
  }
}],
  ['clearExpiredAuthority is a no-op when there is no grant', () => {
  const state = base({ activeAuthorityGrant: null });
  assert.equal(clearExpiredAuthority(state), state);
}],
  ['clearExpiredAuthority revokes a grant with an unreadable expiry', () => {
  const state = base({ cycle: 3, activeAuthorityGrant: grant({ expiresCycle: Number.NaN }) });
  const result = clearExpiredAuthority(state);
  assert.equal(result.activeAuthorityGrant, null);
  assert.equal(result.cycle, 3, 'other campaign fields survive');
}],
  ['clearExpiredAuthority revokes a grant past its cycle', () => {
  const state = base({
    cycle: 9,
    assignedMission: mkMission({ id: 'mission_test', status: 'accepted' }),
    activeAuthorityGrant: grant({ expiresCycle: 8 }),
  });
  assert.equal(clearExpiredAuthority(state).activeAuthorityGrant, null);
}],
  ['clearExpiredAuthority keeps an unexpired grant for a live matching mission', () => {
  const state = base({
    cycle: 3,
    assignedMission: mkMission({ id: 'mission_test', status: 'accepted' }),
    activeAuthorityGrant: grant({ expiresCycle: 10 }),
  });
  assert.equal(clearExpiredAuthority(state), state, 'returns the same object when nothing expires');

  // At the exact expiry cycle the grant is still live.
  const atBoundary = { ...state, cycle: 10 };
  assert.equal(clearExpiredAuthority(atBoundary), atBoundary);
}],
  ['clearExpiredAuthority revokes a grant when its mission is gone or replaced', () => {
  for (const assignedMission of [
    undefined,
    null,
    mkMission({ id: 'mission_other', status: 'accepted' }),
  ] as (AssignedMission | null | undefined)[]) {
    const state = base({
      cycle: 3,
      assignedMission,
      activeAuthorityGrant: grant({ expiresCycle: 10 }),
    });
    assert.equal(clearExpiredAuthority(state).activeAuthorityGrant, null);
  }
}],
  ['clearExpiredAuthority revokes a grant when the mission is finished', () => {
  for (const status of ['completed', 'failed', 'declined'] as const) {
    const state = base({
      cycle: 3,
      assignedMission: mkMission({ id: 'mission_test', status }),
      activeAuthorityGrant: grant({ expiresCycle: 10 }),
    });
    assert.equal(clearExpiredAuthority(state).activeAuthorityGrant, null, `status ${status}`);
  }
}],
  ['grant -> act -> expiry flows through the full authority lifecycle', () => {
  const mission = mkMission({ id: 'mission_test', requiredAuthorityOffice: 'custos_umbrae', deadlineCycle: 6 });
  let state = base({ currentOfficeId: 'civis', cycle: 3, assignedMission: mission, activeAuthorityGrant: null });

  assert.equal(canPerformAction(state, 'shadow_scheme').allowed, false, 'forbidden before the grant');

  state = grantMissionAuthority(state, mission);
  assert.equal(canPerformAction(state, 'shadow_scheme').allowed, true, 'granted authority permits the action');
  assert.equal(canPerformAction(state, 'enslave').allowed, false, 'unrelated actions stay forbidden');

  state = { ...state, cycle: 6 };
  assert.equal(canPerformAction(state, 'shadow_scheme').allowed, true, 'still valid on the deadline cycle');

  state = clearExpiredAuthority(state);
  assert.ok(state.activeAuthorityGrant, 'not yet cleared on the deadline cycle');

  state = { ...state, cycle: 7, assignedMission: { ...mission, status: 'completed' } };
  state = clearExpiredAuthority(state);
  assert.equal(state.activeAuthorityGrant, null, 'cleared after the deadline and mission completion');
  assert.equal(canPerformAction(state, 'shadow_scheme').allowed, false, 'authority is gone');
}],
  ['canAccessStageFeature and canPerformStageGatedAction enforce progression stages', () => {
  const unvetted = base();
  assert.equal(canAccessStageFeature(unvetted, 'vetting_trial'), true);
  assert.equal(canAccessStageFeature(unvetted, 'wartable'), false);
  assert.equal(canPerformStageGatedAction(unvetted, 'declare_war').allowed, false);
  assert.equal(canLaunchCombatMission(unvetted, 'gladiator_games').allowed, false);

  const hegemon = base({
    vetting: { ...unvetted.vetting, completed: true },
    currentOfficeId: 'imperator',
    dominance: 75,
  });
  assert.equal(canAccessStageFeature(hegemon, 'swarms'), true);
  assert.equal(canPerformStageGatedAction(hegemon, 'develop_wonder_weapon', 'wunderwaffen').allowed, true);
  assert.equal(canLaunchCombatMission(hegemon, 'assassination').allowed, true);
}],
  ['a Speculator mission grant authorizes Zersetzung — and only Zersetzung', () => {
  const state = base({
    currentOfficeId: 'civis',
    cycle: 3,
    activeAuthorityGrant: grant({ officeId: 'speculator', expiresCycle: 8 }),
  });

  const zersetzung = canPerformAction(state, 'zersetzung');
  assert.equal(zersetzung.allowed, true, 'the grant confers the State Security Commission authority');
  assert.equal(zersetzung.officeId, 'custos_umbrae', 'the canonical office is still reported');

  assert.equal(
    canPerformAction(state, 'shadow_scheme').allowed,
    false,
    'the Speculator grant does not inherit the Custos Umbrae scheme monopoly'
  );
  assert.equal(canPerformAction(state, 'spy_mission').allowed, false);
}],
];






















test('actionGating.test.ts — 22 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'actionGating.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

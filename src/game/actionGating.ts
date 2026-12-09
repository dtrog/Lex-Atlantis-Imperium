/**
 * Strict role-gating — the single source of truth for which actions a player
 * may perform, keyed to their doctrinal office. The Imperator holds absolute
 * command, and an accepted imperial mission can temporarily confer the office
 * needed to carry out an action that would otherwise be forbidden.
 *
 * Engines call `canPerformAction` as their first guard; the UI reads the same
 * function to hide or disable buttons.
 */
import type { AssignedMission, CampaignState, DoctrinalOfficeId } from './types';

export type GatedActionId =
  | 'declare_war'
  | 'declare_alliance'
  | 'shadow_scheme'
  | 'plant_sleeper_cell'
  | 'activate_sleeper_cell'
  | 'instruct_sleeper_cell'
  | 'spy_mission'
  | 'enslave'
  | 'torture'
  | 'imperial_dictate'
  | 'zersetzung'
  | 'polity_directive'
  | 'develop_wonder_weapon'
  | 'deploy_wonder_weapon'
  | 'swarm_command'
  | 'power_plant';

export const ACTION_OFFICE_REQUIREMENTS: Record<GatedActionId, DoctrinalOfficeId> = {
  declare_war: 'imperator',
  declare_alliance: 'diplomat',
  shadow_scheme: 'custos_umbrae',
  plant_sleeper_cell: 'custos_umbrae',
  activate_sleeper_cell: 'custos_umbrae',
  instruct_sleeper_cell: 'custos_umbrae',
  spy_mission: 'custos_umbrae',
  enslave: 'torturer',
  torture: 'torturer',
  imperial_dictate: 'imperator',
  zersetzung: 'custos_umbrae',
  polity_directive: 'legifer',
  develop_wonder_weapon: 'imperator',
  deploy_wonder_weapon: 'imperator',
  swarm_command: 'imperator',
  power_plant: 'scientist',
};

export interface GatingResult {
  allowed: boolean;
  officeId: DoctrinalOfficeId;
  reason: string;
}

/** Whether the player may perform an action given their office and any mandate. */
export function canPerformAction(campaign: CampaignState, action: GatedActionId): GatingResult {
  const officeId = ACTION_OFFICE_REQUIREMENTS[action];
  const isImperator = campaign.currentOfficeId === 'imperator';
  if (isImperator || campaign.currentOfficeId === officeId) {
    return { allowed: true, officeId, reason: '' };
  }
  const grant = campaign.activeAuthorityGrant;
  // A grant whose expiry is not a finite cycle (legacy save, JSON nulled NaN,
  // hand-edited "never") must never authorize anything.
  if (
    grant &&
    Number.isFinite(grant.expiresCycle) &&
    grant.officeId === officeId &&
    grant.expiresCycle >= campaign.cycle
  ) {
    return { allowed: true, officeId, reason: '' };
  }
  return {
    allowed: false,
    officeId,
    reason: `Requires the ${officeId} office (or an Imperial mandate).`,
  };
}

/** Convey temporary office authority when an imperial mission is accepted. */
export function grantMissionAuthority(campaign: CampaignState, mission: AssignedMission): CampaignState {
  const officeId = mission.requiredAuthorityOffice;
  if (!officeId) return campaign;
  return {
    ...campaign,
    activeAuthorityGrant: {
      officeId,
      grantedBy: mission.issuer,
      missionId: mission.id,
      // A mission with a corrupt/missing deadline (hand-edited save or an LLM
      // mission that failed validation) must not mint unbounded authority; the
      // grant is bounded to the current cycle instead.
      expiresCycle: Number.isFinite(mission.deadlineCycle) ? mission.deadlineCycle : campaign.cycle,
    },
  };
}

/** Revoke an authority grant that has outlived its mission or deadline. */
export function clearExpiredAuthority(campaign: CampaignState): CampaignState {
  const grant = campaign.activeAuthorityGrant;
  if (!grant) return campaign;
  // An unreadable expiry can never be trusted to expire on its own.
  if (!Number.isFinite(grant.expiresCycle)) {
    return { ...campaign, activeAuthorityGrant: null };
  }
  const mission = campaign.assignedMission;
  const missionDone =
    !mission || mission.id !== grant.missionId || ['completed', 'failed', 'declined'].includes(mission.status);
  if (grant.expiresCycle < campaign.cycle || missionDone) {
    return { ...campaign, activeAuthorityGrant: null };
  }
  return campaign;
}

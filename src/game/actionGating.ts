/**
 * Strict role-gating — the single source of truth for which actions a player
 * may perform, keyed to their doctrinal office. The Imperator holds absolute
 * command, and an accepted imperial mission can temporarily confer the office
 * needed to carry out an action that would otherwise be forbidden.
 *
 * Engines call `canPerformAction` as their first guard; the UI reads the same
 * function to hide or disable buttons.
 */
import type {
  AssignedMission,
  CampaignState,
  DoctrinalOfficeId,
  IntercessioRecord,
  MissionType,
} from './types';
import { arenaTrialPending } from './arenaTrial';
import {
  canAccessStageFeature,
  canAccessStageTheater,
  deriveProgressionStage,
  getAllowedPolitySubTabsForStage,
  getAllowedTheatersForStage,
  type StageFeatureId,
} from './progressionGuide';

export {
  canAccessStageFeature,
  canAccessStageTheater,
  deriveProgressionStage,
  getAllowedPolitySubTabsForStage,
  getAllowedTheatersForStage,
  type StageFeatureId,
};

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
  | 'power_plant'
  | 'emergency_statute';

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
  // Ratifying or repealing a constitutional / emergency statute (e.g. the
  // §10.1 Lex Ultima) is an imperial act — and one the Tribune may veto.
  emergency_statute: 'imperator',
};

export interface GatingResult {
  allowed: boolean;
  officeId: DoctrinalOfficeId;
  reason: string;
}

/**
 * Actions whose office requirement is additionally satisfied by other offices.
 * The primary requirement stays in ACTION_OFFICE_REQUIREMENTS; these extras
 * grant the same permission without changing the reported primary office.
 */
const ACTION_ADDITIONAL_OFFICES: Partial<Record<GatedActionId, readonly DoctrinalOfficeId[]>> = {
  // Zersetzung is mastered by both the Custos Umbrae and the Speculator's
  // State Security Commission.
  zersetzung: ['speculator'],
};

/** Whether the player may perform an action given their office and any mandate. */
export function canPerformAction(campaign: CampaignState, action: GatedActionId): GatingResult {
  const officeId = ACTION_OFFICE_REQUIREMENTS[action];
  const allowedOffices: readonly DoctrinalOfficeId[] = [
    officeId,
    ...(ACTION_ADDITIONAL_OFFICES[action] ?? []),
  ];
  const isImperator = campaign.currentOfficeId === 'imperator';
  if (isImperator || allowedOffices.includes(campaign.currentOfficeId)) {
    return { allowed: true, officeId, reason: '' };
  }
  const grant = campaign.activeAuthorityGrant;
  // A grant whose expiry is not a finite cycle (legacy save, JSON nulled NaN,
  // hand-edited "never") must never authorize anything.
  if (
    grant &&
    Number.isFinite(grant.expiresCycle) &&
    allowedOffices.includes(grant.officeId) &&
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

/** Vetting + optional feature-stage gate shared by non-office engine actions. */
export function canUseStageGatedFeature(
  campaign: CampaignState,
  requiredFeature?: StageFeatureId
): { allowed: boolean; reason: string } {
  if (!campaign.vetting?.completed) {
    return {
      allowed: false,
      reason: 'Complete the Trial of Spirit (Vetting) before exercising imperial authority.',
    };
  }
  if (requiredFeature && !canAccessStageFeature(campaign, requiredFeature)) {
    return {
      allowed: false,
      reason: `Feature "${requiredFeature}" is not unlocked at stage "${deriveProgressionStage(campaign)}".`,
    };
  }
  return { allowed: true, reason: '' };
}

/** Combined stage + office gating for UI/dispatch entrypoints that must respect Trial of Spirit. */
export function canPerformStageGatedAction(
  campaign: CampaignState,
  action: GatedActionId,
  requiredFeature?: StageFeatureId
): GatingResult {
  const officeId = ACTION_OFFICE_REQUIREMENTS[action];
  const stageGate = canUseStageGatedFeature(campaign, requiredFeature);
  if (!stageGate.allowed) {
    return { allowed: false, officeId, reason: stageGate.reason };
  }
  return canPerformAction(campaign, action);
}

/** Gate 3D AP combat mission launches by current ProgressionStage. */
export function canLaunchCombatMission(
  campaign: CampaignState,
  missionType: MissionType
): { allowed: boolean; reason: string } {
  const knownMissions: readonly MissionType[] = [
    'vetting_duel',
    'brawl',
    'gladiator_games',
    'arena_trial',
    'siege',
    'assassination',
  ];
  if (!knownMissions.includes(missionType)) {
    return { allowed: false, reason: `Unknown combat mission "${String(missionType)}".` };
  }
  const stage = deriveProgressionStage(campaign);
  if (missionType === 'vetting_duel') {
    return { allowed: true, reason: '' };
  }
  if (missionType === 'arena_trial') {
    if (arenaTrialPending(campaign)) return { allowed: true, reason: '' };
    return {
      allowed: false,
      reason: campaign.vetting?.completed
        ? 'The Trial of the Thumb is a vetting rite, already behind you.'
        : 'You have already faced the Trial of the Thumb this campaign.',
    };
  }
  if (stage === 'vetting') {
    return {
      allowed: false,
      reason: 'Complete the Trial of Spirit (Regula Octava) before entering other combat encounters.',
    };
  }
  if (missionType === 'brawl') {
    return { allowed: true, reason: '' };
  }
  if (stage === 'citizen') {
    return {
      allowed: false,
      reason: 'Claim your first Magistrate office (Rank 2+) or reach 26% Dominance to unlock Arena & War Table combat.',
    };
  }
  return { allowed: true, reason: '' };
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

/* -------------------------------------------------------------------------- */
/* Lex Intercessionis — the Tribunus Plebis may veto one gated action per cycle */
/* -------------------------------------------------------------------------- */

/**
 * Opposition at or above which the Tribunus Plebis answers the plebs with a
 * veto. A calm realm (below the threshold) is not vetoed; a restive one is.
 */
export const INTERCESSIO_OPPOSITION_THRESHOLD = 55;

/** Dominance an Imperator must pay to override a tribunician veto. */
export const INTERCESSIO_OVERRIDE_DOMINANCE_COST = 6;

/** Tyranny an Imperator accrues by overriding a tribunician veto. */
export const INTERCESSIO_OVERRIDE_TYRANNY = 4;

const GATED_ACTION_IDS: readonly GatedActionId[] = Object.keys(
  ACTION_OFFICE_REQUIREMENTS
) as GatedActionId[];

/** Runtime guard for action ids read from saves or UI payloads. */
export function isGatedActionId(value: unknown): value is GatedActionId {
  return typeof value === 'string' && (GATED_ACTION_IDS as readonly string[]).includes(value);
}

/**
 * Whether the Tribunus Plebis is willing to intercede this cycle: the plebs
 * are restive when Opposition is at or above the constitutional threshold.
 */
export function tribuneWillIntercede(campaign: CampaignState): boolean {
  const opposition = campaign.oppositionPower;
  return Number.isFinite(opposition) && opposition >= INTERCESSIO_OPPOSITION_THRESHOLD;
}

/** The current cycle's intercessio record, or null when none/expired. */
function currentIntercessioRecord(campaign: CampaignState): IntercessioRecord | null {
  const record = campaign.intercessioRecord;
  if (!record || typeof record !== 'object') return null;
  if (!Number.isFinite(record.cycle) || record.cycle !== campaign.cycle) return null;
  if (typeof record.action !== 'string') return null;
  return record;
}

export interface IntercessioStatus {
  /** True when the Tribune's veto blocks (or will block) `action` right now. */
  vetoed: boolean;
  /** True when this cycle's single veto has already been invoked. */
  usedThisCycle: boolean;
  /** True when an Imperator can pay to override the standing veto. */
  canOverride: boolean;
  /** Dominance price of an override. */
  overrideDominanceCost: number;
  /** Tyranny added by an override. */
  overrideTyranny: number;
  /** Human-readable explanation ('' when the action is unobstructed). */
  reason: string;
}

/**
 * Pure predicate: does the Tribunus Plebis's veto block `action` right now?
 *
 * Deliberately separate from `canPerformAction`: the office gate still answers
 * "may this office act?", while intercessio answers "does the Tribune's veto
 * stand in the way this cycle?". It never mutates state, so it is safe to call
 * from UI render paths and on fresh/old saves (which carry no intercessio
 * record and therefore are never vetoed until a veto is invoked).
 *
 * Semantics — one veto per cycle:
 *  - A standing veto (recorded this cycle and not overridden) blocks only the
 *    action it names; every other action is free, because the Tribune gets
 *    exactly one veto.
 *  - With no veto yet invoked this cycle, a restive Tribune (Opposition ≥
 *    {@link INTERCESSIO_OPPOSITION_THRESHOLD}) will veto the next eligible
 *    action that is attempted.
 */
export function intercessioVeto(campaign: CampaignState, action: GatedActionId): IntercessioStatus {
  const base: IntercessioStatus = {
    vetoed: false,
    usedThisCycle: false,
    canOverride: false,
    overrideDominanceCost: INTERCESSIO_OVERRIDE_DOMINANCE_COST,
    overrideTyranny: INTERCESSIO_OVERRIDE_TYRANNY,
    reason: '',
  };
  if (!isGatedActionId(action)) return base;

  const isImperator = campaign.currentOfficeId === 'imperator';
  const canAffordOverride =
    isImperator && campaign.dominance >= INTERCESSIO_OVERRIDE_DOMINANCE_COST;

  const record = currentIntercessioRecord(campaign);
  if (record) {
    if (record.action === action && !record.overridden) {
      return {
        ...base,
        vetoed: true,
        usedThisCycle: true,
        canOverride: canAffordOverride,
        reason: `Intercessio: the Tribunus Plebis has vetoed ${action} this cycle. The Imperator may override at ${INTERCESSIO_OVERRIDE_DOMINANCE_COST} Dominance and +${INTERCESSIO_OVERRIDE_TYRANNY} Tyranny, or wait until the next cycle.`,
      };
    }
    // This cycle's single veto is spent — on another action, or overridden.
    return { ...base, usedThisCycle: true };
  }

  if (!tribuneWillIntercede(campaign)) return base;
  return {
    ...base,
    vetoed: true,
    canOverride: canAffordOverride,
    reason: `Intercessio: the Tribunus Plebis will veto ${action} — the plebs are restive (Opposition ${campaign.oppositionPower} ≥ ${INTERCESSIO_OPPOSITION_THRESHOLD}). The Imperator may override at ${INTERCESSIO_OVERRIDE_DOMINANCE_COST} Dominance and +${INTERCESSIO_OVERRIDE_TYRANNY} Tyranny.`,
  };
}

export interface IntercessioResolution {
  /** The campaign after the veto is recorded or overridden. */
  state: CampaignState;
  /** True when the action may proceed. */
  allowed: boolean;
  /** The verdict as it stood before this resolution mutated state. */
  verdict: IntercessioStatus;
}

/**
 * Resolve the Tribune's veto for a gated action.
 *
 * - Unobstructed action → unchanged state, allowed.
 * - Vetoed and not overridden → the veto is recorded against `action` for this
 *   cycle (consuming the one veto), and the action is blocked.
 * - Vetoed and overridden → the Imperator pays
 *   {@link INTERCESSIO_OVERRIDE_DOMINANCE_COST} Dominance, takes
 *   {@link INTERCESSIO_OVERRIDE_TYRANNY} Tyranny, the override is logged in
 *   `intercessioOverrideCount`, and the action is allowed.
 */
export function resolveIntercessio(
  campaign: CampaignState,
  action: GatedActionId,
  options: { override?: boolean } = {}
): IntercessioResolution {
  const verdict = intercessioVeto(campaign, action);
  if (!verdict.vetoed) return { state: campaign, allowed: true, verdict };

  const record = currentIntercessioRecord(campaign);
  if (!options.override) {
    if (record) return { state: campaign, allowed: false, verdict };
    return {
      state: {
        ...campaign,
        intercessioRecord: { cycle: campaign.cycle, action, overridden: false },
        markusBriefing: `“${verdict.reason}”`,
      },
      allowed: false,
      verdict,
    };
  }

  // Override requested: only the Imperator may break a tribunician veto.
  if (campaign.currentOfficeId !== 'imperator') {
    return {
      state: campaign,
      allowed: false,
      verdict: {
        ...verdict,
        canOverride: false,
        reason: `Intercessio stands: only the Imperator may override the Tribune's veto on ${action}.`,
      },
    };
  }
  if (campaign.dominance < INTERCESSIO_OVERRIDE_DOMINANCE_COST) {
    return {
      state: campaign,
      allowed: false,
      verdict: {
        ...verdict,
        canOverride: false,
        reason: `Intercessio stands: overriding the veto on ${action} costs ${INTERCESSIO_OVERRIDE_DOMINANCE_COST} Dominance; the Imperator holds ${campaign.dominance}.`,
      },
    };
  }

  const dominance = Math.max(0, campaign.dominance - INTERCESSIO_OVERRIDE_DOMINANCE_COST);
  return {
    state: {
      ...campaign,
      dominance,
      intercessioRecord: { cycle: campaign.cycle, action, overridden: true },
      intercessioOverrideCount: (campaign.intercessioOverrideCount ?? 0) + 1,
      alignment: {
        ...campaign.alignment,
        tyranny: campaign.alignment.tyranny + INTERCESSIO_OVERRIDE_TYRANNY,
      },
      markusBriefing: `“Intercessio overridden on ${action}: ${INTERCESSIO_OVERRIDE_DOMINANCE_COST} Dominance spent and +${INTERCESSIO_OVERRIDE_TYRANNY} Tyranny recorded. The Council reads the paper trail.”`,
    },
    allowed: true,
    verdict,
  };
}

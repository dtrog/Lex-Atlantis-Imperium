import type { ArenaTrialLedger, ArenaTrialVerdict, CampaignState, MissionType } from './types';

/** Mission types that open on the real-time theatre rather than the turn map. */
export function isArenaShowMission(missionType: MissionType): boolean {
  return missionType === 'gladiator_games' || missionType === 'arena_trial';
}

export function isArenaTrialMission(missionType: MissionType): boolean {
  return missionType === 'arena_trial';
}

export function arenaTrialLedger(campaign: CampaignState): ArenaTrialLedger | null {
  return campaign.vetting?.arenaTrial ?? null;
}

/** The vetting arena trial is offered once per campaign, before the inquiries are done. */
export function arenaTrialPending(campaign: CampaignState): boolean {
  return !campaign.vetting?.completed && !campaign.vetting?.arenaTrial?.completed;
}

export function recordArenaTrialVerdict(
  campaign: CampaignState,
  verdict: ArenaTrialVerdict,
  cycle: number = campaign.cycle,
): CampaignState {
  if (campaign.vetting?.arenaTrial?.completed) return campaign;
  return {
    ...campaign,
    vetting: {
      ...campaign.vetting,
      arenaTrial: { completed: true, verdict, cycle },
    },
  };
}

export function normalizeArenaTrialLedger(raw: unknown): ArenaTrialLedger | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  const verdict: ArenaTrialVerdict | null =
    value.verdict === 'spared' || value.verdict === 'humiliated' || value.verdict === 'skipped'
      ? value.verdict
      : null;
  const cycle = Number.isFinite(Number(value.cycle)) ? Math.max(0, Math.floor(Number(value.cycle))) : 0;
  const completed = Boolean(value.completed);
  // A corrupt or unknown verdict must never consume this campaign's only trial.
  if (completed && verdict === null) return null;
  return { completed, verdict, cycle };
}

/**
 * The Mercenary and the Gladiator — the willing professionals of blood and war.
 *
 * They take up the trade for pay and accumulate bloodlust and glory, but all
 * tactical fighting now resolves through CombatArena3D. The cycle advances only
 * their readiness; it never auto-resolves hidden bouts.
 */
import type { CampaignState, CombatOutcome, WarProfession, WarProfessional, WarTargetKind } from './types';
import { canUseStageGatedFeature } from './actionGating';

export const MERCENARY_PAY = 90;
export const GLADIATOR_PAY = 70;
export const WAR_BLOODLUST_IDLE_GAIN = 8;

export function warProfessionals(campaign: CampaignState): WarProfessional[] {
  return campaign.warProfessionals ?? [];
}

function targetKey(campaign: CampaignState, kind: WarTargetKind, id?: string): string {
  if (kind === 'player') return 'player';
  if (kind === 'spouse') return campaign.dynasty.spouseAgentId ?? '';
  return id ?? '';
}

function targetName(campaign: CampaignState, kind: WarTargetKind, id: string): string {
  if (kind === 'player') return campaign.profile.name;
  if (kind === 'spouse') return campaign.dynasty.spouseName ?? 'Your consort';
  return campaign.dynasty.heirs.find((h) => h.id === id)?.name ?? 'An heir';
}

/**
 * Take up (or switch) the trade — no discrimination, only the target. The player
 * may assume it; a consort or heir may be sent to it.
 */
export function takeUpWarProfession(
  campaign: CampaignState,
  profession: WarProfession,
  targetKind: WarTargetKind,
  targetId?: string
): { state: CampaignState; ok: boolean; message: string } {
  const gate = canUseStageGatedFeature(campaign, 'polity_arena');
  if (!gate.allowed) return { state: campaign, ok: false, message: gate.reason };
  const id = targetKey(campaign, targetKind, targetId);
  if (targetKind === 'spouse' && !campaign.dynasty.spouseName) {
    return { state: campaign, ok: false, message: 'You have no consort to send to the sand.' };
  }
  if (targetKind === 'heir' && !campaign.dynasty.heirs.some((h) => h.id === id)) {
    return { state: campaign, ok: false, message: 'No such heir to send to the sand.' };
  }
  const name = targetName(campaign, targetKind, id);
  const existing = (campaign.warProfessionals ?? []).find((p) => p.targetKind === targetKind && p.targetId === id);
  if (existing && existing.status === 'dead') {
    return { state: campaign, ok: false, message: `${name} is already dead.` };
  }
  const payPerFight = profession === 'mercenary' ? MERCENARY_PAY : GLADIATOR_PAY;

  const list = existing
    ? (campaign.warProfessionals ?? []).map((p) =>
        p.targetKind === targetKind && p.targetId === id ? { ...p, profession, payPerFight } : p
      )
    : [
        ...(campaign.warProfessionals ?? []),
        {
          id: `war_${targetKind}_${id}`,
          name,
          profession,
          targetKind,
          targetId: id,
          fights: 0,
          wins: 0,
          injuries: 0,
          glory: 0,
          bloodlust: 25, // they already lust for it
          payPerFight,
          status: 'active' as const,
        } satisfies WarProfessional,
      ];

  return {
    state: {
      ...campaign,
      warProfessionals: list,
      markusBriefing: `${name} takes up the ${profession}'s trade — ${payPerFight} DA a fight, and a blade that hungers. Atlantis does not discriminate; it only pays.`,
    },
    ok: true,
    message: `${name} is now a ${profession}.`,
  };
}

/**
 * Settle enlistment contracts after a real 3D AP battle. Only fighters who were
 * actually deployed are credited; the cycle itself never resolves a bout.
 */
export function settleWarProfessionContracts(
  campaign: CampaignState,
  outcome: CombatOutcome
): CampaignState {
  if (!['gladiator_games', 'siege', 'assassination'].includes(outcome.missionType)) return campaign;
  const list = campaign.warProfessionals ?? [];
  const deployed = list.filter(
    (p) => p.status === 'active' && (p.targetKind === 'player' || p.targetKind === 'spouse')
  );
  if (deployed.length === 0) return campaign;

  let purse = 0;
  const names: string[] = [];
  const next = list.map((p) => {
    if (!deployed.some((d) => d.id === p.id)) return p;
    const pay = Number.isFinite(p.payPerFight) ? Math.max(0, p.payPerFight) : 0;
    purse += pay;
    names.push(p.name);
    return {
      ...p,
      fights: p.fights + 1,
      wins: p.wins + (outcome.victory ? 1 : 0),
      injuries: p.injuries + (outcome.victory ? 0 : 1),
      glory: p.glory + (outcome.victory ? 3 : 1),
      bloodlust: Math.max(0, p.bloodlust - (outcome.victory ? 45 : 25)),
    };
  });

  return {
    ...campaign,
    warProfessionals: next,
    dinarii: campaign.dinarii + purse,
    markusBriefing: `${outcome.victory ? 'Victory' : 'Defeat'} on the sand. ${names.join(', ')} settled a contract (+${purse} DA).`,
  };
}

/**
 * Each cycle, idle professionals grow hungrier. At full bloodlust they are
 * ready for a player-committed 3D AP contract; the cycle never auto-resolves.
 */
export function stepWarProfessions(campaign: CampaignState): CampaignState {
  const list = campaign.warProfessionals ?? [];
  if (list.length === 0) return campaign;
  let state = campaign;
  for (const prof of list) {
    if (prof.status !== 'active') continue;
    const bloodlust = Math.min(100, prof.bloodlust + WAR_BLOODLUST_IDLE_GAIN);
    state = {
      ...state,
      warProfessionals: (state.warProfessionals ?? []).map((p) =>
        p.id === prof.id ? { ...p, bloodlust } : p
      ),
      ...(bloodlust >= 100
        ? {
            markusBriefing: `${prof.name} is at full bloodlust and ready for a 3D AP contract. No bout was auto-resolved.`,
          }
        : {}),
    };
  }
  return state;
}

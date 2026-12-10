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
/** A graduated Atlantis Mädchen commands the elite professional circuit rates. */
export const MADCHEN_CONTRACT_BONUS_DA = 30;
export const MADCHEN_CONTRACT_GLORY_BONUS = 5;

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

/** Whether the person behind a contract is still in the realm's roster. */
function professionalTargetExists(campaign: CampaignState, prof: WarProfessional): boolean {
  if (prof.targetKind === 'player') return true;
  if (prof.targetKind === 'heir') {
    return campaign.dynasty.heirs.some((h) => h.id === prof.targetId);
  }
  return campaign.autonomousAgents.some((a) => a.id === prof.targetId);
}

/**
 * Whether a professional actually entered the arena for this engagement — the
 * same deployment rule the combat engine uses. The sovereign fights every
 * non-spectator contract; a consort/heir only counts if they still exist in the
 * roster. Spectator retinue engagements keep the sovereign in the stands, and
 * a cinematic spectacle bout deploys no contract retinue at all.
 */
function deployedForContract(
  campaign: CampaignState,
  outcome: CombatOutcome,
  prof: WarProfessional
): boolean {
  if (prof.status !== 'active') return false;
  if (outcome.spectatorBout) return false;
  if (prof.targetKind === 'player') return outcome.spectator !== true;
  return professionalTargetExists(campaign, prof);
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
  // A legacy save may carry a spouse name without an agent id; without the id
  // the fighter can never deploy, so refuse rather than mint a dead contract.
  if (targetKind === 'spouse' && (!campaign.dynasty.spouseName || !campaign.dynasty.spouseAgentId)) {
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
  // Credit only the fighters who actually deployed into this encounter — never
  // an idle professional, a sovereign watching from the stands, or a bout that
  // did not field the contract retinue.
  const deployed = list.filter((p) => deployedForContract(campaign, outcome, p));
  if (deployed.length === 0) return campaign;

  let purse = 0;
  const names: string[] = [];
  const next = list.map((p) => {
    if (!deployed.some((d) => d.id === p.id)) return p;
    const pay = Number.isFinite(p.payPerFight) ? Math.max(0, p.payPerFight) : 0;
    const fights = Number.isFinite(p.fights) ? p.fights : 0;
    const wins = Number.isFinite(p.wins) ? p.wins : 0;
    const injuries = Number.isFinite(p.injuries) ? p.injuries : 0;
    const glory = Number.isFinite(p.glory) ? p.glory : 0;
    const bloodlust = Number.isFinite(p.bloodlust) ? Math.max(0, p.bloodlust) : 0;
    // A graduated Atlantis Mädchen is an elite professional blade: the
    // documented +30 DA / +5 Glory circuit bonus, on top of her contract pay.
    const graduate =
      p.targetKind === 'heir'
        ? campaign.dynasty.heirs.find((h) => h.id === p.targetId)
        : undefined;
    const eliteMadchen = Boolean(graduate?.madchen?.graduated);
    const contractPay = pay + (eliteMadchen ? MADCHEN_CONTRACT_BONUS_DA : 0);
    purse += contractPay;
    names.push(p.name);
    return {
      ...p,
      fights: fights + 1,
      wins: wins + (outcome.victory ? 1 : 0),
      injuries: injuries + (outcome.victory ? 0 : 1),
      glory: glory + (outcome.victory ? 3 : 1) + (eliteMadchen ? MADCHEN_CONTRACT_GLORY_BONUS : 0),
      bloodlust: Math.max(0, bloodlust - (outcome.victory ? 45 : 25)),
    };
  });

  return {
    ...campaign,
    warProfessionals: next,
    dinarii: (Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0) + purse,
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
  let changed = false;
  const next = list.map((prof) => {
    if (prof.status !== 'active') return prof;
    // A consort or heir who has died, been exiled or been cast to the beasts
    // can no longer answer a contract — close the ledger instead of accruing
    // readiness for a fighter who no longer exists.
    if (!professionalTargetExists(campaign, prof)) {
      changed = true;
      return { ...prof, status: 'dead' as const };
    }
    const current = Number.isFinite(prof.bloodlust) ? Math.max(0, prof.bloodlust) : 0;
    const bloodlust = Math.min(100, current + WAR_BLOODLUST_IDLE_GAIN);
    if (bloodlust === current) return prof;
    changed = true;
    return { ...prof, bloodlust };
  });
  const ready = next.filter((p) => p.status === 'active' && p.bloodlust >= 100);
  if (!changed && ready.length === 0) return campaign;
  return {
    ...campaign,
    warProfessionals: next,
    ...(ready.length > 0
      ? {
          markusBriefing: `${ready.map((p) => p.name).join(', ')} ${
            ready.length === 1 ? 'is' : 'are'
          } at full bloodlust and ready for a 3D AP contract. No bout was auto-resolved.`,
        }
      : {}),
  };
}

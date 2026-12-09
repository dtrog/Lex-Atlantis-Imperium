/**
 * The Mercenary and the Gladiator — the willing professionals of blood and war.
 *
 * Atlantis does not discriminate: not by gender, nor age, nor species, nor
 * sanctity. Any of them may take up the trade, and the player may assume it or
 * send a consort or heir into it. But these two are the ones who CHOOSE it —
 * they fight for pay, and they lust for blood and war. The player may witness
 * their death or their glory, and send them to it.
 */
import type { CampaignState, WarProfession, WarProfessional, WarTargetKind } from './types';
import { consumeSentient, hashString } from './beastLabEngine';
import { isGraduatedMadchen } from './madchenEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const MERCENARY_PAY = 90;
export const GLADIATOR_PAY = 70;
export const WAR_BLOODLUST_IDLE_GAIN = 8;
export const WAR_BLOODLUST_SATED = 30;

export interface WarReport {
  professionalId: string;
  name: string;
  profession: WarProfession;
  outcome: 'glory' | 'wound' | 'death';
  pay: number;
  glory: number;
  text: string;
}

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

function fightingPower(campaign: CampaignState, prof: WarProfessional): number {
  if (prof.targetKind === 'player') {
    return campaign.characterStats.might + campaign.characterStats.agility + (campaign.level ?? 0);
  }
  if (prof.targetKind === 'spouse') {
    const agent = campaign.autonomousAgents.find((a) => a.id === (campaign.dynasty.spouseAgentId ?? prof.targetId));
    return (agent?.stats?.might ?? 5) + (agent?.stats?.agility ?? 5);
  }
  const heir = campaign.dynasty.heirs.find((h) => h.id === prof.targetId);
  return (heir?.stats.might ?? 5) + (heir?.stats.agility ?? 5) + (heir?.combatLevel ?? 0) * 3 + (isGraduatedMadchen(heir) ? 8 : 0);
}

/** A graduated Atlantis Mädchen — the elite blade of the Imperium (§2.10). */
function isEliteBlade(campaign: CampaignState, prof: WarProfessional): boolean {
  if (prof.targetKind !== 'heir') return false;
  return isGraduatedMadchen(campaign.dynasty.heirs.find((h) => h.id === prof.targetId));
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

function resolveBout(campaign: CampaignState, prof: WarProfessional): 'glory' | 'wound' | 'death' {
  const roll = ((hashString(prof.id) + campaign.cycle * 37 + prof.fights * 13) % 1000) / 1000;
  const power = fightingPower(campaign, prof) + Math.round(prof.bloodlust / 5); // the hungry fight better
  const foe = 14 + Math.floor(campaign.cycle * 0.4) + (prof.profession === 'mercenary' ? 6 : 2);
  const winChance = clamp(power / (power + foe), 0.2, 0.85);
  if (roll < winChance) return 'glory';
  const deathRoll = ((hashString(prof.id + ':death') + campaign.cycle * 53 + prof.fights * 7) % 100) / 100;
  // A graduated Mädchen fights with deceptive innocence — the elite survive.
  const deathChance = prof.targetKind === 'player' ? 0.12 : isEliteBlade(campaign, prof) ? 0.08 : 0.15;
  return deathRoll < deathChance ? 'death' : 'wound';
}

/** Remove a fallen professional from the realm (heir/spouse) or end the reign (player). */
function applyDeath(campaign: CampaignState, prof: WarProfessional): CampaignState {
  if (prof.targetKind === 'player') {
    return { ...campaign, endingReached: 'slain_for_coin' };
  }
  if (prof.targetKind === 'spouse') {
    return consumeSentient(campaign, campaign.dynasty.spouseAgentId ?? prof.targetId, 'spouse', 'killed for coin in the arena');
  }
  return consumeSentient(campaign, prof.targetId, 'heir', 'killed for coin in the arena');
}

/** Send a professional to fight. The player witnesses their death or their glory. */
export function sendToFight(
  campaign: CampaignState,
  professionalId: string
): { state: CampaignState; ok: boolean; report: WarReport | null; message: string } {
  const prof = (campaign.warProfessionals ?? []).find((p) => p.id === professionalId);
  if (!prof || prof.status !== 'active') {
    return { state: campaign, ok: false, report: null, message: 'That professional is not fighting.' };
  }
  const outcome = resolveBout(campaign, prof);
  const elite = isEliteBlade(campaign, prof);
  const glory = outcome === 'glory' ? 6 + prof.wins + (elite ? 5 : 0) : 0;
  const pay = outcome === 'glory' ? prof.payPerFight + (elite ? 30 : 0) : 0;

  let state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii + pay,
    warProfessionals: (campaign.warProfessionals ?? []).map((p) =>
      p.id === professionalId
        ? {
            ...p,
            fights: p.fights + 1,
            wins: p.wins + (outcome === 'glory' ? 1 : 0),
            injuries: p.injuries + (outcome === 'wound' ? 1 : 0),
            glory: p.glory + glory,
            bloodlust: clamp(p.bloodlust - WAR_BLOODLUST_SATED, 0, 100),
            status: outcome === 'death' ? ('dead' as const) : p.status,
          }
        : p
    ),
  };

  const report: WarReport = {
    professionalId,
    name: prof.name,
    profession: prof.profession,
    outcome,
    pay,
    glory,
    text:
      outcome === 'glory'
        ? `${prof.name} takes the bout — blood on the sand, the crowd chanting their name. +${pay} DA, +${glory} glory.`
        : outcome === 'wound'
          ? `${prof.name} is carried from the sand, bleeding but alive. The pay is forfeit; the lesson is not.`
          : `The crowd goes quiet, then roars. ${prof.name} does not rise. Atlantis does not discriminate — not even in death.`,
  };

  if (outcome === 'death') state = applyDeath(state, prof);
  state = { ...state, markusBriefing: report.text };

  return { state, ok: true, report, message: report.text };
}

/**
 * Each cycle, idle professionals lust for blood. At a full meter they slip the
 * leash and take an unsanctioned bout (injury only) — send them to it, or they
 * will find it themselves.
 */
export function stepWarProfessions(campaign: CampaignState): CampaignState {
  const list = campaign.warProfessionals ?? [];
  if (list.length === 0) return campaign;
  let state = campaign;
  for (const prof of list) {
    if (prof.status !== 'active') continue;
    const bloodlust = Math.min(100, prof.bloodlust + WAR_BLOODLUST_IDLE_GAIN);
    if (bloodlust >= 100) {
      const wound = ((hashString(prof.id + ':leash') + campaign.cycle) % 100) < 40;
      state = {
        ...state,
        warProfessionals: (state.warProfessionals ?? []).map((p) =>
          p.id === prof.id
            ? {
                ...p,
                bloodlust: 40,
                fights: p.fights + 1,
                wins: p.wins + (wound ? 0 : 1),
                injuries: p.injuries + (wound ? 1 : 0),
              }
            : p
        ),
        markusBriefing: `${prof.name} could not be kept from the sand — the leash snapped and they fought of their own accord.`,
      };
    } else {
      state = {
        ...state,
        warProfessionals: (state.warProfessionals ?? []).map((p) => (p.id === prof.id ? { ...p, bloodlust } : p)),
      };
    }
  }
  return state;
}

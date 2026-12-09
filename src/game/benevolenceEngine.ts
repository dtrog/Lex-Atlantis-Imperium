/**
 * Benevolence — the good path, mirror to the Imperium's cruelty. Eradicate
 * discrimination, emancipate slaves, democratize society, heal the broken and
 * aid neighbouring nations. Alliances form naturally with nations of matching
 * moral character.
 */
import type { CampaignState } from './types';
import { recordDeed } from './deedsEngine';
import { addMaintenance } from './maintenance';
import { moralAffinity, moralAlignment } from './morality';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Abolish the eugenics standard — every heir stands equal under the Lex. */
export function abolishEugenics(campaign: CampaignState): CampaignState {
  if (!campaign.eugenicsPolicy.active) return campaign;
  return {
    ...campaign,
    eugenicsPolicy: { active: false, approvedTraits: [], rejectedTraits: [] },
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) => ({ ...h, eugenicsStatus: 'fit' as const })),
    },
    ethicalScore: clamp(campaign.ethicalScore + 12, -100, 100),
    markusBriefing: 'Discrimination eradicated: the trait standard is abolished, and every heir stands equal under the Lex.',
  };
}

/** Emancipate every slave into freedom. */
export function emancipateSlaves(campaign: CampaignState): CampaignState {
  const count = campaign.slaves.length;
  if (count === 0) return campaign;
  let state: CampaignState = {
    ...campaign,
    slaves: [],
    ethicalScore: clamp(campaign.ethicalScore + 4 * count, -100, 100),
    alignment: { ...campaign.alignment, symbiosis: campaign.alignment.symbiosis + 2 * count },
    dominance: clamp(campaign.dominance + 2, 0, 100),
    markusBriefing: `${count} slave(s) freed as Civis Atlantis. The Imperium grows more humane.`,
  };
  state = recordDeed(state, 'mercy', `Emancipated ${count} slave(s).`);
  state = addMaintenance(state, {
    id: `maint_integration_${campaign.cycle}_${count}`,
    kind: 'welfare',
    costPerCycle: 10 * count,
    label: `Integration of ${count} freed slave(s)`,
  });
  return state;
}

/** Democratize society — shrink surveillance and open the Councils. */
export function democratizeSociety(campaign: CampaignState): CampaignState {
  if (campaign.stateControl < 25 || campaign.dinarii < 150) return campaign;
  let state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - 150,
    stateControl: clamp(campaign.stateControl - 25, 0, 100),
    ethicalScore: clamp(campaign.ethicalScore + 10, -100, 100),
    alignment: {
      ...campaign.alignment,
      tyranny: clamp(campaign.alignment.tyranny - 8, 0, 100),
      symbiosis: campaign.alignment.symbiosis + 8,
    },
    markusBriefing: 'The citizenry is granted a voice: the Councils are opened, and the shadow of surveillance recedes.',
  };
  state = recordDeed(state, 'reform', 'Democratized the Imperium.');
  state = addMaintenance(state, {
    id: `maint_reform_${campaign.cycle}`,
    kind: 'reform',
    costPerCycle: 25,
    label: 'Open Councils upkeep',
  });
  return state;
}

/** Aid a neighbouring nation — improve its stability and goodwill. */
export function humanitarianAid(
  campaign: CampaignState,
  nationId: string
): { state: CampaignState; ok: boolean; message: string } {
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!nation) return { state: campaign, ok: false, message: 'Unknown nation.' };
  if (campaign.dinarii < 100) return { state: campaign, ok: false, message: 'Requires 100 DA.' };

  let state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - 100,
    ethicalScore: clamp(campaign.ethicalScore + 8, -100, 100),
    alignment: { ...campaign.alignment, symbiosis: campaign.alignment.symbiosis + 6 },
    nations: campaign.nations.map((n) =>
      n.id === nationId
        ? {
            ...n,
            stability: clamp(n.stability + 10, 0, 100),
            doctrineSpread: clamp((n.doctrineSpread ?? 0) + 8, 0, 100),
          }
        : n
    ),
    markusBriefing: `${nation.name} received Atlantean aid (+10 stability). Their people will remember our mercy.`,
  };
  state = recordDeed(state, 'charity', `Aided ${nation.name}.`);
  state = addMaintenance(state, {
    id: `maint_aid_${nation.id}_${campaign.cycle}`,
    kind: 'welfare',
    costPerCycle: 10,
    label: `Relief program for ${nation.name}`,
  });
  return { state, ok: true, message: `Aided ${nation.name}.` };
}

/** Heal a citizen's or heir's mind, undoing Zersetzung. */
export function healPsyche(
  campaign: CampaignState,
  targetId: string,
  kind: 'agent' | 'heir'
): CampaignState {
  if (kind === 'agent') {
    return {
      ...campaign,
      autonomousAgents: campaign.autonomousAgents.map((a) =>
        a.id === targetId ? { ...a, psyche: clamp((a.psyche ?? 100) + 25, 0, 100), disorder: null } : a
      ),
      markusBriefing: 'The mind is mended: paranoia recedes and the citizen is made whole again.',
    };
  }
  return {
    ...campaign,
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) =>
        h.id === targetId ? { ...h, psyche: clamp((h.psyche ?? 100) + 25, 0, 100), disorder: null } : h
      ),
    },
    markusBriefing: 'The mind is mended: your kin is made whole again.',
  };
}

/** Rehabilitate an asylum inmate by care, not cruelty. */
export function rehabilitateInmate(
  campaign: CampaignState,
  inmateId: string
): { state: CampaignState; ok: boolean; message: string } {
  const inmate = campaign.asylumInmates.find((i) => i.id === inmateId);
  if (!inmate) return { state: campaign, ok: false, message: 'Inmate not found.' };
  let state: CampaignState = {
    ...campaign,
    asylumInmates: campaign.asylumInmates.map((i) =>
      i.id === inmateId ? { ...i, psyche: clamp(i.psyche + 30, 0, 100), criminalRecord: clamp(i.criminalRecord - 15, 0, 100) } : i
    ),
    ethicalScore: clamp(campaign.ethicalScore + 6, -100, 100),
    markusBriefing: `${inmate.name} was healed by care, not cruelty. Their psyche recovers toward wholeness.`,
  };
  state = recordDeed(state, 'mercy', `Rehabilitated ${inmate.name} by care.`);
  return { state, ok: true, message: `Rehabilitated ${inmate.name}.` };
}

/**
 * Iudicium Militum — convene a war-crimes tribunal for your OWN officers.
 * Expensive virtue: the legions seethe, but the Lex is finally believed in.
 */
export function tryOwnOfficers(
  campaign: CampaignState
): { state: CampaignState; ok: boolean; message: string } {
  let state: CampaignState = {
    ...campaign,
    dominance: clamp(campaign.dominance - 12, 0, 100),
    oppositionPower: clamp(campaign.oppositionPower + 14, 0, 100),
    ethicalScore: clamp(campaign.ethicalScore + 14, -100, 100),
    alignment: {
      ...campaign.alignment,
      tyranny: clamp(campaign.alignment.tyranny - 6, 0, 100),
      symbiosis: campaign.alignment.symbiosis + 10,
    },
    markusBriefing:
      'The Iudicium Militum tries your own officers for their cruelties. The legions seethe; the people, for once, believe in the Lex.',
  };
  state = recordDeed(state, 'reform', 'Convened a tribunal for your own officers.');
  return { state, ok: true, message: 'The tribunal convenes against your own.' };
}

/**
 * Amnestia — a general pardon of political prisoners. Mercy that the elite
 * will not forget, and which folds the pardoned back into the body politic.
 */
export function pardonPrisoners(
  campaign: CampaignState
): { state: CampaignState; ok: boolean; message: string } {
  const prisoners = campaign.prisoners ?? [];
  if (prisoners.length === 0) {
    return { state: campaign, ok: false, message: 'There are no prisoners to pardon.' };
  }
  let state: CampaignState = {
    ...campaign,
    prisoners: [],
    dominance: clamp(campaign.dominance - 6, 0, 100),
    oppositionPower: clamp(campaign.oppositionPower + 8, 0, 100),
    ethicalScore: clamp(campaign.ethicalScore + 8, -100, 100),
    markusBriefing:
      'A general amnesty is proclaimed. The prisons empty; the pardoned walk free, and the elite mutter of weakness.',
  };
  state = recordDeed(state, 'mercy', `Pardoned ${prisoners.length} prisoner(s).`);
  return { state, ok: true, message: `Pardoned ${prisoners.length} prisoner(s).` };
}

/** Form an alliance — naturally cheaper with nations of matching moral character. */
export function proposeAlliance(
  campaign: CampaignState,
  nationId: string
): { state: CampaignState; ok: boolean; message: string } {
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!nation || nation.stance === 'allied' || nation.stance === 'subjugated') {
    return { state: campaign, ok: false, message: 'Cannot ally that nation.' };
  }
  const playerMoral = moralAlignment(campaign);
  const nationMoral = nation.moralStance ?? 'neutral';
  const affinity = moralAffinity(playerMoral, nationMoral);
  const cost = Math.round(150 * (1 - affinity * 0.4)); // matching 90 · adjacent 120 · opposite 150
  if (campaign.dinarii < cost) return { state: campaign, ok: false, message: `Requires ${cost} DA (have ${campaign.dinarii}).` };

  const natural = affinity >= 1;
  const goodPlayer = playerMoral === 'good';
  const state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - cost,
    dominance: clamp(campaign.dominance + (natural ? 6 : 8), 0, 100),
    nations: campaign.nations.map((n) =>
      n.id === nationId ? { ...n, stance: 'allied' as const, regulatoryGrip: clamp(n.regulatoryGrip - 20, 0, 100) } : n
    ),
    alignment: goodPlayer
      ? { ...campaign.alignment, symbiosis: campaign.alignment.symbiosis + 8 }
      : { ...campaign.alignment, shadow: campaign.alignment.shadow + 6 },
    markusBriefing: natural
      ? `${nation.name} and Atlantis share the same moral star — the alliance is natural and strong.`
      : `${nation.name} has signed an uneasy pact with Atlantis (${cost} DA).`,
  };
  return { state, ok: true, message: `Allied ${nation.name} (${cost} DA).` };
}

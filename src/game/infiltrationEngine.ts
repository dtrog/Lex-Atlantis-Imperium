/**
 * Infiltration & Subversion — send spies and saboteurs into a foreign
 * government, rewrite its laws, and sway its public opinion toward the
 * Atlantean doctrine. Whether that doctrine is one of *reform* (a good player)
 * or *terror* (an evil player) shapes every effect.
 */
import type { CampaignState } from './types';
import { recordDeed } from './deedsEngine';
import { doctrineStance } from './doctrineStance';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export type DoctrineKind = 'good' | 'neutral' | 'evil';

export function doctrineLabel(kind: DoctrineKind): string {
  if (kind === 'good') return 'Atlantean Reform';
  if (kind === 'evil') return 'Atlantean Terror';
  return 'Atlantean Order';
}

/** Send spies and saboteurs to infiltrate a nation's government. */
export function infiltrateGovernment(
  campaign: CampaignState,
  nationId: string
): { state: CampaignState; ok: boolean; message: string } {
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!nation) return { state: campaign, ok: false, message: 'Unknown nation.' };
  if (nation.stance === 'subjugated') return { state: campaign, ok: false, message: 'That nation is already ours.' };
  if ((nation.infiltration ?? 0) >= 100) {
    return { state: campaign, ok: false, message: `${nation.name}'s government is already fully infiltrated.` };
  }
  const cost = 120;
  if (!Number.isFinite(campaign.dinarii) || campaign.dinarii < cost) {
    return { state: campaign, ok: false, message: `Requires ${cost} DA.` };
  }

  const depth = clamp((nation.infiltration ?? 0) + 18, 0, 100);
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - cost,
      nations: campaign.nations.map((n) => (n.id === nationId ? { ...n, infiltration: depth } : n)),
      alignment: { ...campaign.alignment, shadow: campaign.alignment.shadow + 3 },
      markusBriefing: `Manus Velium spies have penetrated ${nation.name}\u2019s government (${depth}% infiltration).`,
    },
    ok: true,
    message: `${nation.name} infiltrated to ${depth}%.`,
  };
}

/** Rewrite a foreign nation's laws toward the Atlantean doctrine. */
export function rewriteForeignLaws(
  campaign: CampaignState,
  nationId: string
): { state: CampaignState; ok: boolean; message: string } {
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!nation) return { state: campaign, ok: false, message: 'Unknown nation.' };
  if ((nation.infiltration ?? 0) < 50) {
    return { state: campaign, ok: false, message: 'Requires at least 50% infiltration to rewrite their laws.' };
  }
  const doctrine: DoctrineKind = doctrineStance(campaign) === 'terror' ? 'evil' : 'good';
  const good = doctrine === 'good';

  let state: CampaignState = {
    ...campaign,
    nations: campaign.nations.map((n) =>
      n.id === nationId
        ? {
            ...n,
            regulatoryGrip: clamp(n.regulatoryGrip - 15, 0, 100),
            doctrineSpread: clamp((n.doctrineSpread ?? 0) + 12, 0, 100),
            stability: clamp(n.stability + (good ? 4 : -6), 0, 100),
            infiltration: clamp((n.infiltration ?? 0) - 10, 0, 100),
          }
        : n
    ),
    alignment: good
      ? { ...campaign.alignment, symbiosis: campaign.alignment.symbiosis + 4 }
      : { ...campaign.alignment, shadow: campaign.alignment.shadow + 4, tyranny: campaign.alignment.tyranny + 3 },
    markusBriefing: good
      ? `${nation.name}\u2019s laws were rewritten into the Atlantean Reform — their people welcome the change.`
      : `${nation.name}\u2019s laws were rewritten into the Atlantean Terror — their ordinances now bend to our boot.`,
  };
  state = recordDeed(state, 'propaganda', `Rewrote the laws of ${nation.name} via infiltration.`);
  return { state, ok: true, message: `Laws of ${nation.name} rewritten (${doctrineLabel(doctrine)}).` };
}

/** Sway a nation's public opinion toward the player's doctrine. */
export function swayPublicOpinion(
  campaign: CampaignState,
  nationId: string
): { state: CampaignState; ok: boolean; message: string } {
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!nation) return { state: campaign, ok: false, message: 'Unknown nation.' };
  if ((nation.infiltration ?? 0) < 30) {
    return { state: campaign, ok: false, message: 'Requires at least 30% infiltration to sway public opinion.' };
  }
  const doctrine: DoctrineKind = doctrineStance(campaign) === 'terror' ? 'evil' : 'good';
  const good = doctrine === 'good';
  const nextSpread = clamp((nation.doctrineSpread ?? 0) + 10, 0, 100);
  const converted = nextSpread >= 100;

  let state: CampaignState = {
    ...campaign,
    nations: campaign.nations.map((n) =>
      n.id === nationId
        ? {
            ...n,
            doctrineSpread: nextSpread,
            stability: clamp(n.stability + (good ? 5 : -5), 0, 100),
            infiltration: clamp((n.infiltration ?? 0) - 6, 0, 100),
            stance: converted ? ('allied' as const) : n.stance,
          }
        : n
    ),
    alignment: good
      ? { ...campaign.alignment, symbiosis: campaign.alignment.symbiosis + 3 }
      : { ...campaign.alignment, shadow: campaign.alignment.shadow + 2, tyranny: campaign.alignment.tyranny + 2 },
    markusBriefing: converted
      ? `${nation.name}\u2019s people have embraced the ${doctrineLabel(doctrine)}. They now stand with Atlantis.`
      : `Public opinion in ${nation.name} turns toward the ${doctrineLabel(doctrine)} (${nextSpread}/100).`,
  };
  state = recordDeed(state, 'propaganda', `Swayed public opinion in ${nation.name}.`);
  return {
    state,
    ok: true,
    message: converted
      ? `${nation.name} converted to the ${doctrineLabel(doctrine)}!`
      : `Public opinion swayed in ${nation.name} (${nextSpread}/100).`,
  };
}

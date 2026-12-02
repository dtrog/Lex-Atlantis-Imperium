/**
 * The Faith of Atlantis — at total dominance the Imperium may be declared a
 * religion, and the Imperator a god. This is an open-ended milestone: the game
 * never "ends" on it; the faith simply becomes another lever of power.
 */
import type { CampaignState } from './types';
import { recordDeed } from './deedsEngine';
import { appendCulturaeEvent } from './culturaeEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function faithTier(faithLevel: number): string {
  if (faithLevel >= 80) return 'Universal Faith';
  if (faithLevel >= 50) return 'Established Cult';
  if (faithLevel >= 20) return 'Spreading Sect';
  if (faithLevel > 0) return 'Whispered Creed';
  return 'No Faith';
}

/** Declare Atlantis a religion — the Imperium becomes a creed (needs high dominance). */
export function declareAtlantisReligion(
  campaign: CampaignState
): { state: CampaignState; ok: boolean; message: string } {
  if (campaign.religionDeclared) {
    return { state: campaign, ok: false, message: 'Atlantis is already a declared religion.' };
  }
  if (campaign.dominance < 85) {
    return { state: campaign, ok: false, message: `Requires 85% Dominance to declare the faith (current ${campaign.dominance}%).` };
  }
  let state: CampaignState = {
    ...campaign,
    religionDeclared: true,
    faithLevel: clamp(campaign.faithLevel + 40, 0, 100),
    dominance: clamp(campaign.dominance + 5, 0, 100),
    alignment: { ...campaign.alignment, symbiosis: campaign.alignment.symbiosis + 5, tyranny: campaign.alignment.tyranny + 3 },
    markusBriefing: 'The Imperium is declared a religion. Every citizen is now a believer, and every law a scripture.',
  };
  state.culturaeEntries = appendCulturaeEvent(state, {
    title: 'The Laying of the Creed',
    latinSubtitle: 'Imperium ut Religio',
    category: 'Foundational Myth',
    clauseRef: '§0.1 Voluntas Imperatoris',
    encounteredIn: 'Sovereign Throne',
    summary: 'The Imperium declares itself a religion; the Lex Atlantis becomes scripture.',
    fullLoreExplanation: `Recorded in Cycle ${campaign.cycle}: as total dominance was achieved, the throne declared Atlantis itself a religion. The Volumina became a canon of faith, and obedience to the Imperium the first moral duty of every soul.`,
  });
  return { state, ok: true, message: 'Atlantis is now a declared religion.' };
}

/** Declare the Imperator a god — only the Imperator may be deified. */
export function declareImperatorGod(
  campaign: CampaignState
): { state: CampaignState; ok: boolean; message: string } {
  if (campaign.imperatorGod) return { state: campaign, ok: false, message: 'The Imperator is already divine.' };
  if (!campaign.religionDeclared) {
    return { state: campaign, ok: false, message: 'Declare Atlantis a religion before deifying the Imperator.' };
  }
  if (campaign.currentOfficeId !== 'imperator') {
    return { state: campaign, ok: false, message: 'Only the Imperator may be declared a god.' };
  }
  let state: CampaignState = {
    ...campaign,
    imperatorGod: true,
    faithLevel: clamp(campaign.faithLevel + 30, 0, 100),
    dominance: clamp(campaign.dominance + 10, 0, 100),
    alignment: { ...campaign.alignment, tyranny: campaign.alignment.tyranny + 8 },
    markusBriefing: 'The Imperator is proclaimed a god. The faithful fall to their knees across the Imperium.',
  };
  state.culturaeEntries = appendCulturaeEvent(state, {
    title: 'The Deification of the Imperator',
    latinSubtitle: 'Imperator Deus',
    category: 'Foundational Myth',
    clauseRef: '§0.1 / §16.1',
    encounteredIn: 'Sovereign Throne',
    summary: 'The Imperator is declared a living god, the earthly avatar of the Atlantean creed.',
    fullLoreExplanation: `Recorded in Cycle ${campaign.cycle}: ${campaign.profile.name} was proclaimed divine. The faithful hold that the Imperator\u2019s word is the will of the Imperium made flesh, and that to obey the throne is to worship the god who sits upon it.`,
  });
  return { state, ok: true, message: 'The Imperator is declared a god.' };
}

/** Spread the faith to a foreign nation. */
export function spreadFaith(
  campaign: CampaignState,
  nationId: string
): { state: CampaignState; ok: boolean; message: string } {
  if (!campaign.religionDeclared) {
    return { state: campaign, ok: false, message: 'Declare Atlantis a religion first.' };
  }
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!nation) return { state: campaign, ok: false, message: 'Unknown nation.' };
  if (campaign.dinarii < 90) return { state: campaign, ok: false, message: 'Requires 90 DA.' };

  const isImperatorGod = campaign.imperatorGod;
  const spread = isImperatorGod ? 14 : 9;
  const nextSpread = clamp((nation.doctrineSpread ?? 0) + spread, 0, 100);
  const converted = nextSpread >= 100;

  let state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - 90,
    faithLevel: clamp(campaign.faithLevel + 4, 0, 100),
    nations: campaign.nations.map((n) =>
      n.id === nationId
        ? {
            ...n,
            doctrineSpread: nextSpread,
            stability: clamp(n.stability + (isImperatorGod ? 4 : 2), 0, 100),
            stance: converted ? ('allied' as const) : n.stance,
          }
        : n
    ),
    markusBriefing: converted
      ? `${nation.name} has accepted the Faith of Atlantis${isImperatorGod ? ' and the god-Imperator' : ''}. They bow to the creed.`
      : `The faith spreads in ${nation.name} (${nextSpread}/100).`,
  };
  state = recordDeed(state, 'propaganda', `Spread the Faith of Atlantis in ${nation.name}.`);
  return { state, ok: true, message: state.markusBriefing };
}

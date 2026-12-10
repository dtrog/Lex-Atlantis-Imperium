/**
 * The Faith of Atlantis — at total dominance the Imperium may be declared a
 * religion, and the Imperator a god. Creed and deification are open-ended levers
 * of power; proclaiming the Imperator Divus is terminal — the apotheosis victory
 * that enslaves the world and makes its rulers gods (see `proclaimDivus`).
 */
import type { CampaignState } from './types';
import { recordDeed } from './deedsEngine';
import { appendCulturaeEvent } from './culturaeEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** The creed is not free (§A.5 treasury): declaring a religion costs the fiscus. */
export const CREED_COST_DA = 500;
/** Deification gate — faith, coin and Aether, not a free click. */
export const DEIFICATION_FAITH_FLOOR = 50;
export const DEIFICATION_COST_DA = 1000;
export const DEIFICATION_COST_AETHER = 120;
/** Divus gate (§10 Lex Ultima): world control, faith, coin and Aether. */
export const DIVUS_FAITH_FLOOR = 80;
export const DIVUS_COST_DA = 3000;
export const DIVUS_COST_AETHER = 200;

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
  if (campaign.dinarii < CREED_COST_DA) {
    return { state: campaign, ok: false, message: `Declaring the creed costs ${CREED_COST_DA} DA (have ${campaign.dinarii}).` };
  }
  let state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - CREED_COST_DA,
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
  if (campaign.faithLevel < DEIFICATION_FAITH_FLOOR) {
    return { state: campaign, ok: false, message: `Deification requires ${DEIFICATION_FAITH_FLOOR} faith (current ${campaign.faithLevel}).` };
  }
  if (campaign.dinarii < DEIFICATION_COST_DA) {
    return { state: campaign, ok: false, message: `Deification costs ${DEIFICATION_COST_DA} DA (have ${campaign.dinarii}).` };
  }
  if ((campaign.resources.aetherCores ?? 0) < DEIFICATION_COST_AETHER) {
    return { state: campaign, ok: false, message: `Deification requires ${DEIFICATION_COST_AETHER} Aether Cores (have ${campaign.resources.aetherCores ?? 0}).` };
  }
  let state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - DEIFICATION_COST_DA,
    resources: { ...campaign.resources, aetherCores: (campaign.resources.aetherCores ?? 0) - DEIFICATION_COST_AETHER },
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

/**
 * Proclaim the Imperator Divus — the terminal apotheosis. Requires the creed,
 * deification, the throne, a faith floor, every nation allied or subjugated,
 * and a treasury/Aether cost. This is the world-enslavement victory: Atlantis
 * becomes the religion of the earth, and the Imperator its living god.
 */
export function proclaimDivus(
  campaign: CampaignState
): { state: CampaignState; ok: boolean; message: string } {
  if (campaign.apotheosis?.divusProclaimed) {
    return { state: campaign, ok: false, message: 'The Imperator already reigns as Divus.' };
  }
  if (!campaign.religionDeclared) {
    return { state: campaign, ok: false, message: 'Declare Atlantis a religion first.' };
  }
  if (!campaign.imperatorGod) {
    return { state: campaign, ok: false, message: 'Deify the Imperator before proclaiming Divus.' };
  }
  if (campaign.currentOfficeId !== 'imperator') {
    return { state: campaign, ok: false, message: 'Only the Imperator may become Divus.' };
  }
  if (campaign.faithLevel < DIVUS_FAITH_FLOOR) {
    return { state: campaign, ok: false, message: `Apotheosis requires ${DIVUS_FAITH_FLOOR} faith (current ${campaign.faithLevel}).` };
  }
  const worldHeld =
    campaign.nations.length > 0 &&
    campaign.nations.every((n) => n.stance === 'allied' || n.stance === 'subjugated');
  if (!worldHeld) {
    return { state: campaign, ok: false, message: 'Every nation must be allied or subjugated before apotheosis.' };
  }
  if (campaign.dinarii < DIVUS_COST_DA) {
    return { state: campaign, ok: false, message: `Apotheosis costs ${DIVUS_COST_DA} DA (have ${campaign.dinarii}).` };
  }
  if ((campaign.resources.aetherCores ?? 0) < DIVUS_COST_AETHER) {
    return { state: campaign, ok: false, message: `Apotheosis requires ${DIVUS_COST_AETHER} Aether Cores (have ${campaign.resources.aetherCores ?? 0}).` };
  }

  let state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - DIVUS_COST_DA,
    resources: { ...campaign.resources, aetherCores: (campaign.resources.aetherCores ?? 0) - DIVUS_COST_AETHER },
    faithLevel: 100,
    dominance: 100,
    imperatorGod: true,
    apotheosis: { divusProclaimed: true, stage: 4 },
    endingReached: 'apotheosis_divus',
    markusBriefing:
      'Every temple on earth bows to your golden image; behind the sanctuary veil, Markus Vellus keeps the master ledger and turns a fresh page.',
  };
  state.culturaeEntries = appendCulturaeEvent(state, {
    title: 'The Apotheosis of the Imperator',
    latinSubtitle: 'Divus Atlantis',
    category: 'Foundational Myth',
    clauseRef: '§10.1 Lex Ultima / §2.10 Concilium Umbrae',
    encounteredIn: 'Sovereign Throne',
    summary: 'The world is subjugated, the creed made universal, and the Imperator installed as a living god while the Shadow Chancery holds the ledger.',
    fullLoreExplanation: `Recorded in Cycle ${campaign.cycle}: every nation had been brought to heel, the Faith of Atlantis had become universal, and ${campaign.profile.name} was proclaimed Divus upon the altar — while behind the veil, Markus Vellus’s Shadow Chancery keeps the iron keys and master ledger (§2.10).`,
  });
  return { state, ok: true, message: 'Apotheosis achieved. The Imperator is Divus.' };
}

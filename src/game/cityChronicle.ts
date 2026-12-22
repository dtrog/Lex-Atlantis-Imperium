import type { CampaignState, RivalFaction } from './types';
import { computePublicMood, publicMoodLine } from './npcSentiment';

/**
 * The city's public chronicle: short, pure sentences that keep the walkable
 * city, the Throne Citadel and the rival legations honest about the war that
 * the War Table now runs from a magistrate's chair.
 */

export const NO_HOSTILE_WAR_LINE = 'No power stands in Hostile War; the War Table is quiet.';
export const REGULATORY_LEGATION_LINE =
  'Holographic foreign legation projecting regulatory sanctions against Atlantis.';

export interface CityWarFooting {
  count: number;
  names: string[];
  line: string;
}

/** Read the live war footing from the same `stance` the War Table calls Hostile War. */
export function cityWarFooting(campaign: CampaignState): CityWarFooting {
  const names = campaign.nations
    .filter((nation) => nation.stance === 'hostile')
    .map((nation) => nation.name);
  const count = names.length;
  const line =
    count === 0
      ? NO_HOSTILE_WAR_LINE
      : count === 1
        ? `1 power stands in Hostile War: ${names[0]}.`
        : `${count} powers stand in Hostile War: ${names.join(', ')}.`;
  return { count, names, line };
}

/**
 * The city's present temper, in the same voice the 3D HUD and the throne card
 * use. The authored publicMoodLine only breaks silence when a mood is loud
 * enough to shout; below that threshold this wrapper still reads the live
 * `computePublicMood` figures, so the player never gets a silent city.
 */
export function cityMoodLine(campaign: CampaignState): string {
  const spoken = publicMoodLine(campaign);
  if (spoken) return spoken;
  const mood = computePublicMood(campaign);
  const tally = `trust ${mood.trust} · fear ${mood.fear} · resentment ${mood.resentment}`;
  switch (mood.dominant) {
    case 'fear':
      return `The city obeys through fear — ${tally}.`;
    case 'resentment':
      return `The city mutters against the throne — ${tally}.`;
    case 'trust':
      return `The city still believes in the throne — ${tally}.`;
    default:
      return `The city watches and waits — ${tally}.`;
  }
}

/**
 * A rival's hologram reads its base nation's live stance: a power in Hostile
 * War is named as such, every other power keeps the regulatory-sanctions line.
 */
export function rivalLegationLine(rival: RivalFaction, campaign: CampaignState): string {
  const base = campaign.nations.find((nation) => nation.id === rival.baseNationId);
  if (base && base.stance === 'hostile') {
    return `Holographic legation of a power in Hostile War — ${base.name}, Regulatory Grip ${base.regulatoryGrip}%. Atlantis answers at the War Table.`;
  }
  return REGULATORY_LEGATION_LINE;
}

/**
 * The dynasty state stores "Domus Corvus"; the city prefixes "Domus", so say
 * the house name once. Accepts either a stored or already-short house name.
 */
export function houseShortName(houseName: string): string {
  const trimmed = (houseName ?? '').trim();
  const stripped = trimmed.replace(/^(?:domus|house)(?:\s+|$)/i, '').trim();
  return stripped || 'Atlantis';
}

/**
 * Public sentiment — how the citizenry and the court actually read your rule.
 * This is the "behaviour of the NPCs" layer: it converts the regime's numbers
 * (virtue, surveillance, hunger, suspicion, accumulated grievance) into one
 * legible mood the world can speak back to the player.
 *
 * It is also the first engine to READ `stateControl`: previously surveillance
 * was written by propaganda/reform but had no consumer anywhere.
 */
import type { CampaignState } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

export type MoodRegister = 'trust' | 'fear' | 'resentment' | 'indifference';

export interface PublicMood {
  /** 0-100 — love and legitimacy. */
  trust: number;
  /** 0-100 — compliance bought by surveillance and terror. */
  fear: number;
  /** 0-100 — stored grievance ready to spill. */
  resentment: number;
  /** The single dominant reading. */
  dominant: MoodRegister;
}

/** Derive the realm's mood from the regime's numbers. Pure; no save fields. */
export function computePublicMood(campaign: CampaignState): PublicMood {
  const ethical = clamp(num(campaign.ethicalScore), -100, 100);
  const control = clamp(num(campaign.stateControl), 0, 100);
  const opposition = clamp(num(campaign.oppositionPower), 0, 100);
  const suspicion = clamp(num(campaign.imperialSuspicion), 0, 100);
  const hunger = clamp(num(campaign.legioHunger), 0, 100);
  const wicked = clamp(num(campaign.imperatorWickedness), -100, 100);
  const tyranny = clamp(num(campaign.alignment?.tyranny), 0, 100);
  const symbiosis = clamp(num(campaign.alignment?.symbiosis), 0, 100);
  const ethicalDebt = clamp(num(campaign.alignment?.ethicalDebt), 0, 100);
  // Wave 89 — the belief the domestic propaganda craft has bought: signed
  // register points accumulated on propagandaBelief. A legacy save has no
  // field: num(undefined) is 0, so the mood below is byte-for-byte the old
  // reading.
  const belief = campaign.propagandaBelief;
  const beliefTrust = clamp(num(belief?.trust), -100, 100);
  const beliefFear = clamp(num(belief?.fear), -100, 100);
  const beliefResentment = clamp(num(belief?.resentment), -100, 100);

  const trust = clamp(
    Math.round(
      50 +
        ethical * 0.3 +
        symbiosis * 0.2 -
        opposition * 0.3 -
        control * 0.1 -
        hunger * 0.2 +
        beliefTrust
    ),
    0,
    100
  );
  const fear = clamp(
    Math.round(
      20 + control * 0.35 + suspicion * 0.2 + tyranny * 0.25 + wicked * 0.1 + beliefFear
    ),
    0,
    100
  );
  const resentment = clamp(
    Math.round(
      20 +
        opposition * 0.4 +
        ethicalDebt * 0.25 +
        control * 0.1 -
        trust * 0.2 +
        hunger * 0.15 +
        beliefResentment
    ),
    0,
    100
  );

  const dominant: MoodRegister =
    Math.max(trust, fear, resentment) < 35
      ? 'indifference'
      : trust >= fear && trust >= resentment
        ? 'trust'
        : fear >= resentment
          ? 'fear'
          : 'resentment';

  return { trust, fear, resentment, dominant };
}

/**
 * One spoken line of mood, or null when there is nothing worth saying. It is
 * deterministic, so the same realm state always produces the same neighbour's
 * remark — no hidden randomness leaks into the narrative.
 */
export function publicMoodLine(campaign: CampaignState): string | null {
  const mood = computePublicMood(campaign);
  const intensity = Math.max(mood.trust, mood.fear, mood.resentment);
  if (intensity < 60 && num(campaign.cycle) % 4 !== 0) return null;
  switch (mood.dominant) {
    case 'trust':
      return 'The markets are loud with affection for the throne — a rare, fragile loyalty.';
    case 'fear':
      return 'The streets are quiet in the way that costs money: patrols, informers, averted eyes.';
    case 'resentment':
      return 'The mood curdles. Neighbours no longer speak freely, and the whispered word is your name.';
    default:
      return 'Public mood is flat and watchful — the city endures and waits to see what you become.';
  }
}

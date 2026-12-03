/**
 * The Imperator's moral temperament — the hidden needle that colours the whole
 * Imperium, and above all the Amphitheatrum.
 *
 * `imperatorWickedness` runs -100 (benevolent reformer) to +100 (sadistic
 * tyrant). It is rolled once at game start and then drifted each cycle:
 * a besieged Imperium makes its ruler cruel; Markus Vellus's Machiavellian
 * counsel pulls toward cold pragmatism; and the sovereign's own good or evil
 * example bends the throne after them.
 *
 * The arena reads it directly: a sadistic Imperator savours brutality and
 * monstrous bouts, a benevolent one turns away in disgust, and the crowd's
 * roar is filtered through whichever sits upon the throne.
 */
import type { ArenaCategory, CampaignState, CharacterProfile } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export type ImperatorMood = 'benevolent' | 'pragmatic' | 'sadistic';

/** Bucket the Imperator's current temperament. */
export function getImperatorMood(wickedness: number): ImperatorMood {
  if (wickedness <= -40) return 'benevolent';
  if (wickedness >= 40) return 'sadistic';
  return 'pragmatic';
}

/** Roll the Imperator's starting temperament once, deterministically per profile. */
export function initialImperatorWickedness(profile: CharacterProfile): number {
  const seed = profile.name.length * 31 + profile.companionId.length * 17 + profile.sigilId.length * 7 + profile.roleId.length * 13;
  const roll = seed % 100;
  // Most Imperators begin somewhere in the cold middle; a few are saints or monsters.
  return clamp(roll - 55, -45, 45);
}

/** A campaign whose Imperator temperament is missing defaults safely (old saves). */
export function imperatorWickedness(campaign: CampaignState): number {
  return campaign.imperatorWickedness ?? 0;
}

/** Advance the Imperator's temperament one cycle toward whatever the world demands. */
export function stepImperatorTemperament(campaign: CampaignState): CampaignState {
  const wickedness = imperatorWickedness(campaign);
  let drift = 0;

  // A besieged Imperium hardens its ruler into cruelty.
  const hostileCount = campaign.nations.filter((n) => n.stance === 'hostile').length;
  drift += hostileCount * 1.5;
  if (campaign.oppositionPower >= 60) drift += 2;
  if (campaign.imperialSuspicion >= 40) drift += 1;

  // Markus Vellus is Machiavellian: he pulls the throne toward cold pragmatism.
  drift += 0.5;

  // The sovereign's own example bends the Imperator after them.
  drift += clamp(campaign.ethicalScore / 20, -2, 2) * -1; // a good sovereign tempers, an evil one incites

  const next = clamp(Math.round(wickedness + drift), -100, 100);
  if (next === wickedness) return campaign;
  return { ...campaign, imperatorWickedness: next };
}

// ---------------------------------------------------------------------------
// Arena commentary
// ---------------------------------------------------------------------------

export type ArenaPhase = 'charge' | 'clash' | 'result';

export interface ArenaCommentary {
  crowd: string;
  imperator: string | null;
  /** Whether the player's fighter is carrying the bout. */
  goingWell: boolean;
}

/**
 * What the crowd and (if present) the Imperator are shouting at the sand,
 * derived from the bout's phase, the two fighters' power, the tournament
 * category, and the Imperator's temperament.
 */
export function arenaCommentary(opts: {
  phase: ArenaPhase;
  playerPower: number;
  opponentPower: number;
  playerWon: boolean;
  category: ArenaCategory;
  imperatorPresent: boolean;
  wickedness: number;
  monstrous: boolean;
  comical: boolean;
}): ArenaCommentary {
  const { phase, playerPower, opponentPower, playerWon, category, imperatorPresent, wickedness, monstrous, comical } = opts;
  const goingWell = phase === 'result' ? playerWon : playerPower >= opponentPower;
  const mood = getImperatorMood(wickedness);

  let crowd = '';
  if (phase === 'charge') {
    crowd = comical
      ? 'The mob howls with laughter — this is farce, and they love it.'
      : monstrous
        ? 'A hush, then a roar of terrified delight — they have never seen such a thing.'
        : category === 'cruelty_match'
          ? 'The crowd bays for the child’s blood.'
          : 'The crowd roars for blood and the sand waits.';
  } else if (phase === 'clash') {
    crowd = goingWell
      ? 'The crowd is on its feet — your fighter is carrying the bout.'
      : 'The crowd senses blood against you and howls all the louder.';
  } else {
    crowd = playerWon
      ? 'The crowd erupts in a storm of approval.'
      : 'A groan rolls through the stands — but the mob got its spectacle.';
  }

  let imperator: string | null = null;
  if (imperatorPresent) {
    const brutal = category === 'cruelty_match' || monstrous;
    if (mood === 'sadistic') {
      imperator = brutal
        ? 'The Imperator leans forward, savoring every scream.'
        : playerWon
          ? 'The Imperator sneers: "Harder. Make the sand remember."'
          : 'The Imperator watches the blood with thin, pleased lips.';
    } else if (mood === 'benevolent') {
      imperator = brutal
        ? 'The Imperator turns away in disgust at this barbarity.'
        : playerWon
          ? 'The Imperator nods in quiet approval.'
          : 'The Imperator watches grimly, hoping for mercy.';
    } else {
      imperator = brutal
        ? 'The Imperator watches, counting coin against conscience.'
        : playerWon
          ? 'The Imperator observes: "Victory is a ledger entry."'
          : 'The Imperator observes, unreadable as ever.';
    }
  }

  return { crowd, imperator, goingWell };
}

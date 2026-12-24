/**
 * After the sand settles, a third thumb can make the fallen ridiculous instead
 * of dead. The verdict stores one random comedy rig per fallen opponent so the
 * log, reload and 3D stage all agree on what the crowd is laughing at.
 *
 * Randomness is injectable for tests; the renderer never rolls its own props.
 */
import type { HumiliationPropId, SpectacleHumiliation } from './types';
import type { ArenaSfxCue } from './arenaAudio';

export interface HumiliationPropDef {
  id: HumiliationPropId;
  /** Gear name shown in the verdict and the stage caption. */
  label: string;
  /** Short act name used above the HUMILIATION word. */
  moveName: string;
  /** Wind-up caption. No blood, only mockery. */
  windup: string;
  /** The mob's mocking line for this rig. */
  crowdLine: string;
}

export const HUMILIATION_PROP_DEFS: readonly HumiliationPropDef[] = [
  { id: 'pacifier_scepter', label: 'Pacifier Sceptre', moveName: 'The Pacifier Decree',
    windup: 'A golden babe’s sceptre for the fiercest hand on the sand.',
    crowdLine: 'Suck on that, champion!' },
  { id: 'rubber_chicken', label: 'Rubber Chicken', moveName: 'The Rubber Chicken Rebuke',
    windup: 'The crowd wants a jest — and the sand provides.',
    crowdLine: 'The tiers honk back in one glorious chorus!' },
  { id: 'pram_of_the_fallen', label: 'Pram of the Fallen', moveName: 'A Pram for the Fallen',
    windup: 'No cradle was spared for the would-be conqueror.',
    crowdLine: 'Back to the nursery, little lion!' },
  { id: 'cap_and_bells', label: 'Cap and Bells', moveName: 'The Cap and Bells',
    windup: 'The mightiest helm yields to a motley cap.',
    crowdLine: 'Jingle, jingle, mighty champion!' },
  { id: 'diaper_of_shame', label: 'Diaper of Shame', moveName: 'The Diaper of Shame',
    windup: 'Infancy is decided by the thumbs now.',
    crowdLine: 'The end of an age — and the beginning of a diaper!' },
];

export const HUMILIATION_PROP_IDS: readonly HumiliationPropId[] = HUMILIATION_PROP_DEFS.map((entry) => entry.id);

export function humiliationProp(id: HumiliationPropId): HumiliationPropDef {
  return HUMILIATION_PROP_DEFS.find((entry) => entry.id === id) ?? HUMILIATION_PROP_DEFS[0];
}

function unitRoll(random: () => number): number {
  const value = random();
  if (!Number.isFinite(value)) return 0;
  return Math.min(0.999999, Math.max(0, value));
}

/** Shuffle the deck with Fisher-Yates; a caller-supplied roll controls the deal. */
export function shuffleHumiliationProps(random: () => number = Math.random): HumiliationPropDef[] {
  const deck = [...HUMILIATION_PROP_DEFS];
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(unitRoll(random) * (i + 1));
    const swap = deck[i];
    deck[i] = deck[j];
    deck[j] = swap;
  }
  return deck;
}

/** One random rig per fallen opponent, dealt without replacement until the deck cycles. */
export function assignHumiliationProps(
  victims: readonly { id: string; name: string }[],
  random: () => number = Math.random
): SpectacleHumiliation[] {
  const deck = shuffleHumiliationProps(random);
  return victims.map((victim, index) => {
    const prop = deck[index % deck.length];
    return { unitId: victim.id, name: victim.name, propId: prop.id, propLabel: prop.label };
  });
}

export function humiliationPropList(entries: readonly SpectacleHumiliation[] | undefined): string {
  const list = entries ?? [];
  return list.map((entry) => `${entry.name} — ${entry.propLabel}`).join(' · ');
}

/**
 * Wave 96 — W2-AUDIO-16: each mockery rig has its own voice in the cue
 * catalog. Pure map (kept off HUMILIATION_PROP_DEFS so the defs stay data-only)
 * and total: an unknown id falls back to the pacifier squeak, never throws.
 */
const HUMILIATION_PROP_SOUNDS: Readonly<Record<HumiliationPropId, ArenaSfxCue>> = {
  rubber_chicken: 'chicken_honk',
  pacifier_scepter: 'pacifier_squeak',
  pram_of_the_fallen: 'pram_creak',
  cap_and_bells: 'jester_bells',
  diaper_of_shame: 'raspberry_rasp',
};

export function humiliationPropSound(propId: string): ArenaSfxCue {
  if (typeof propId !== 'string') return 'pacifier_squeak';
  return Object.prototype.hasOwnProperty.call(HUMILIATION_PROP_SOUNDS, propId)
    ? HUMILIATION_PROP_SOUNDS[propId as HumiliationPropId]
    : 'pacifier_squeak';
}

/**
 * Signature finishers for the arena "FATALITY" cut. Kept pure so the browser
 * effect and the source-contract tests agree on one small dispatch table.
 */
import type { ArenaSfxCue } from './arenaAudio';

export type FatalityStyleId = 'imperial' | 'vanguard' | 'maedchen' | 'carnifex' | 'gladiator' | 'beast';
export type FinisherClip = 'overhead' | 'thrust' | 'cleave' | 'bite';
export type FinisherElement = 'imperial' | 'aether' | 'pyro' | 'physical';

export interface FinisherStyle {
  id: FatalityStyleId;
  /** The move's own name, shown beneath FATALITY. */
  label: string;
  /** A short line in the wind-up title card. */
  windup: string;
  /** Which procedural attack clip carries the blow. */
  clip: FinisherClip;
  /** Clip progress (0..1) of the actual contact frame, e.g. overhead's key at 0.56. */
  impact: number;
  element: FinisherElement;
  accent: number;
  slashScale: number;
  burstCount: number;
}

export const FATALITY_ATTACK_DURATION = 1.2;
export const FATALITY_ATTACK_START = 0.05;

const STYLES: Record<FatalityStyleId, FinisherStyle> = {
  imperial: {
    id: 'imperial', label: 'Imperial Judgment', windup: 'The throne answers',
    clip: 'overhead', impact: 0.56, element: 'imperial', accent: 0xffd57a,
    slashScale: 2.1, burstCount: 34,
  },
  vanguard: {
    id: 'vanguard', label: 'Vanguard Ascendant', windup: 'The lance has the floor',
    clip: 'thrust', impact: 0.48, element: 'aether', accent: 0x8df5e7,
    slashScale: 1.75, burstCount: 30,
  },
  maedchen: {
    id: 'maedchen', label: "Mädchen's Edict", windup: 'The halo answers',
    clip: 'cleave', impact: 0.55, element: 'aether', accent: 0x7ee9d6,
    slashScale: 1.8, burstCount: 32,
  },
  carnifex: {
    id: 'carnifex', label: 'Carnifex Cleave', windup: 'The axe remembers its office',
    clip: 'cleave', impact: 0.55, element: 'pyro', accent: 0xff8a51,
    slashScale: 2.25, burstCount: 38,
  },
  gladiator: {
    id: 'gladiator', label: 'Crowd Verdict', windup: 'The crowd has seen enough',
    clip: 'cleave', impact: 0.55, element: 'physical', accent: 0xffc65c,
    slashScale: 1.9, burstCount: 30,
  },
  beast: {
    id: 'beast', label: 'Savage Maul', windup: 'The fangs take their due',
    clip: 'bite', impact: 0.5, element: 'physical', accent: 0xffb56b,
    slashScale: 0, burstCount: 40,
  },
};

export interface FinisherIdentity {
  unitId?: string;
  roleTag?: string;
  gender?: 'male' | 'female' | string;
  isBeast?: boolean;
  modelId?: string | null;
}

/** Pick the finisher by the actor the player actually sees, then by role as fallback. */
export function resolveFinisherStyle(identity: FinisherIdentity): FinisherStyle {
  if (identity.isBeast) return STYLES.beast;
  const role = (identity.roleTag ?? '').toLowerCase();
  const model = identity.modelId ?? '';
  if (/m\u00e4dchen|maedchen/.test(role) || model === 'heir_female') return STYLES.maedchen;
  if (model === 'executioner' || /carnifex|executioner/.test(role)) return STYLES.carnifex;
  if (model === 'vanguard' || /vanguard/.test(role)) return STYLES.vanguard;
  if (identity.unitId === 'hero' || /sovereign|imperator/.test(role)) return STYLES.imperial;
  return STYLES.gladiator;
}

/** Seconds from the player's click to the contact frame. */
export function finisherImpactDelay(style: FinisherStyle): number {
  return FATALITY_ATTACK_START + FATALITY_ATTACK_DURATION * style.impact;
}

export type FinisherKind = 'fatality' | 'humiliation';

/**
 * The contact stack per signature style, heaviest blow first so the arena's
 * loudest frame is a body, not just a cheer. Ids come from ARENA_SFX_CUES.
 */
const FINISHER_CONTACT_CUES: Record<FatalityStyleId, readonly ArenaSfxCue[]> = {
  imperial: ['knockout_drum', 'blade_clash', 'cast_chime'],
  vanguard: ['trident_thrust', 'impact_flesh'],
  maedchen: ['poleaxe_cleave', 'impact_flesh', 'cast_chime'],
  carnifex: ['poleaxe_cleave', 'impact_flesh', 'brazier_swell'],
  gladiator: ['swing_heavy', 'impact_flesh', 'blade_clash'],
  beast: ['beast_bite', 'impact_flesh'],
};

/**
 * Pure cue stack for the finisher's strike frame. A humiliation is a joke, not
 * a kill: the soft mockery stack never carries flesh impact. No Web Audio here.
 */
export function finisherContactCues(style: FatalityStyleId, kind: FinisherKind): ArenaSfxCue[] {
  if (kind === 'humiliation') return ['cast_chime', 'crowd_laugh'];
  return [...(FINISHER_CONTACT_CUES[style] ?? FINISHER_CONTACT_CUES.gladiator)];
}

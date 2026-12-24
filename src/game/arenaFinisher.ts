/**
 * Signature finishers for the arena "FATALITY" cut. Kept pure so the browser
 * effect and the source-contract tests agree on one small dispatch table.
 */
import type { ArenaSfxCue } from './arenaAudio';
import { humiliationPropSound } from './arenaHumiliation';
import type { HumiliationPropId } from './types';
import {
  BEAST_ATTACK_CLIPS,
  HUMANOID_ATTACK_CLIPS,
  type AttackVariant,
} from '../components/scene3d/actorAnimator';

export type FatalityStyleId = 'imperial' | 'vanguard' | 'maedchen' | 'carnifex' | 'gladiator' | 'beast';
export type FinisherClip = 'overhead' | 'thrust' | 'cleave' | 'bite';
export type FinisherElement = 'imperial' | 'aether' | 'pyro' | 'physical';

/**
 * Wave 95 — W2-ARENA-CONTACT-01: one contact clock for every arena strike.
 *
 * The procedural attack clips in `actorAnimator.ts` are authored as
 * rest → wind-up → strike → follow-through → rest. Their second key is the
 * strike frame: the moment the weapon (or claw) reaches the victim. Every
 * consumer of contact timing — the live show's attack→hit schedule, the
 * verdict's skeletal lead, the 3D pending strike VFX and the tests — reads the
 * fractions below, which are derived straight from those authored key tables
 * rather than restated by hand.
 */
export type ContactKind = 'humanoid' | 'quadruped';
/** Default duration (seconds) of the procedural `attack` state in ActorAnimController. */
export const ATTACK_CLIP_DURATION_SECONDS = 0.52;
export const ATTACK_CLIP_DURATION_MS = ATTACK_CLIP_DURATION_SECONDS * 1000;

interface KeyedClip {
  keys: ReadonlyArray<{ t: number }>;
}

/** The authored contact key: the second key of a procedural attack clip. */
function contactKeyFraction(clip: KeyedClip): number {
  const key = clip.keys[1];
  if (!key || !Number.isFinite(key.t) || key.t <= 0 || key.t > 1) {
    // Never silently return "contact at the end of the swing" for a malformed
    // table: fall through to the first real key (or a sane default).
    const first = clip.keys.find((k) => Number.isFinite(k.t) && k.t > 0 && k.t <= 1);
    return first ? first.t : 0.5;
  }
  return key.t;
}

const HUMANOID_CLIPS = HUMANOID_ATTACK_CLIPS as unknown as Record<AttackVariant, KeyedClip>;
const BEAST_CLIPS = BEAST_ATTACK_CLIPS as unknown as Record<'claw' | 'bite', KeyedClip>;

/** Authored contact fraction per humanoid attack variant (slash 0.50, thrust 0.48, …). */
const AUTHORED_HUMANOID_CONTACT = Object.fromEntries(
  (Object.keys(HUMANOID_CLIPS) as AttackVariant[]).map((variant) => [
    variant,
    contactKeyFraction(HUMANOID_CLIPS[variant]),
  ]),
) as Partial<Record<AttackVariant, number>>;
export const ATTACK_CONTACT_FRACTION: Record<AttackVariant, number> = {
  ...(AUTHORED_HUMANOID_CONTACT as Record<AttackVariant, number>),
  // A humanoid rig authors neither beast clip: the skinned cast resolves
  // `claw` and `bite` to the slash clip, so they share its contact frame.
  claw: AUTHORED_HUMANOID_CONTACT.slash ?? 0.5,
  bite: AUTHORED_HUMANOID_CONTACT.slash ?? 0.5,
};

/** Authored contact fraction for the two beast clips (claw 0.52, bite 0.50). */
export const BEAST_ATTACK_CONTACT_FRACTION = {
  claw: contactKeyFraction(BEAST_CLIPS.claw),
  bite: contactKeyFraction(BEAST_CLIPS.bite),
} as const;

/**
 * Fraction of the attack clip at which the contact key lands.
 * A quadruped rig only authors claw/bite; every other requested variant is
 * resolved to `claw` by the skinned cast, so it takes the claw fraction.
 */
export function attackContactFraction(
  variant: AttackVariant,
  kind: ContactKind = 'humanoid',
): number {
  if (kind === 'quadruped') {
    return variant === 'bite'
      ? BEAST_ATTACK_CONTACT_FRACTION.bite
      : BEAST_ATTACK_CONTACT_FRACTION.claw;
  }
  return ATTACK_CONTACT_FRACTION[variant] ?? ATTACK_CONTACT_FRACTION.slash;
}

/** Seconds from swing start to the authored contact frame. */
export function contactSeconds(
  variant: AttackVariant,
  durationSeconds: number = ATTACK_CLIP_DURATION_SECONDS,
  kind: ContactKind = 'humanoid',
): number {
  return durationSeconds * attackContactFraction(variant, kind);
}

/** Milliseconds from swing start to the authored contact frame. */
export function contactMs(
  variant: AttackVariant,
  kind: ContactKind = 'humanoid',
  durationMs: number = ATTACK_CLIP_DURATION_MS,
): number {
  return durationMs * attackContactFraction(variant, kind);
}

/** Map an arena show's style name to the authored attack variant it plays. */
export function contactVariantForStyle(style: string | undefined): AttackVariant | null {
  if (!style) return null;
  if (style === 'bolt') return 'cast';
  return style in ATTACK_CONTACT_FRACTION ? (style as AttackVariant) : null;
}

/** The live show's single entry point: swing start → hit due time (ms). */
export function contactMsForShowStyle(
  style: string | undefined,
  kind: ContactKind = 'humanoid',
): number {
  const variant = contactVariantForStyle(style) ?? 'slash';
  return contactMs(variant, kind);
}

export interface ArenaAttackVariantInput {
  /** The event's own choreography style (live show events always carry one). */
  attackStyle?: string | null;
  isBeast: boolean;
  abilityId?: string;
  /** Lower-cased ability name + event label, used for keyword fallbacks. */
  label: string;
  isMelee: boolean;
  isAoE: boolean;
  hasCombo: boolean;
  /** Heals or shields: a support cast, never a slam. */
  isSupport?: boolean;
  weapon?: string | null;
}

/**
 * Pure attack-variant dispatch shared by the arena effect layer and the tests.
 *
 * Wave 95: the event's authored `attackStyle` is authoritative and is read
 * first. Before this, a caster's power strike carried `attackStyle: 'cast'`
 * while its `isAoE` flag (the show's "power strike" bit) fell into the
 * `isAoE → slam` branch, so every special was drawn as a melee slam. The
 * guesswork below is only a fallback for turn-based events, which carry no
 * style; genuine slam/charge labels still resolve to `slam`.
 */
export function resolveArenaAttackVariant(input: ArenaAttackVariantInput): AttackVariant {
  const authored = contactVariantForStyle(input.attackStyle ?? undefined);
  if (authored) return authored;

  const { abilityId, label, isMelee, isAoE, hasCombo, isBeast } = input;
  if (isBeast) {
    if (abilityId === 'beast_pounce' || /pounce|leap/.test(label)) return 'bite';
    if (abilityId === 'beast_maul' || /maul|claw|rend|rake|bite|fang/.test(label)) return 'claw';
    if (abilityId === 'beast_charge' || /charge|gore|slam|stomp/.test(label)) return 'slam';
    if (abilityId === 'beast_firebreath' || abilityId === 'beast_venom' || /breath|spit|venom/.test(label)) {
      return 'cast';
    }
    return isMelee ? 'claw' : 'cast';
  }

  if (hasCombo) return 'combo';
  if (input.isSupport) return 'cast';
  if (isAoE) return 'slam';
  if (abilityId === 'bolter_shot' || abilityId === 'ally_spear') return 'thrust';
  if (abilityId === 'void_stiletto') return 'overhead';
  if (abilityId === 'promethium_salvo' || abilityId === 'orbital_lance') return 'slam';
  if (abilityId && /igniter|sanction|edict|arc|proof|breach|decree/.test(abilityId)) {
    return 'cast';
  }

  switch (input.weapon ?? 'none') {
    case 'sword':
      return isMelee ? 'slash' : 'overhead';
    case 'trident':
      return 'thrust';
    case 'axe':
    case 'halberd':
      return 'cleave';
    case 'staff':
    case 'scroll':
      return 'cast';
    default:
      return isMelee ? 'slash' : 'cast';
  }
}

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
  // Wave 96 — W2-AUDIO-16: mockery is one laugh and no impact cue at all; the
  // sparkle chime was still a "kill" voice on the joke. The full wind-up →
  // razz → fall score lives in finisherSoundTimeline below.
  if (kind === 'humiliation') return ['crowd_laugh'];
  return [...(FINISHER_CONTACT_CUES[style] ?? FINISHER_CONTACT_CUES.gladiator)];
}

/**
 * Wave 96 — W2-AUDIO-16: the finisher's wind-up → contact → verdict score.
 *
 * One pure beat list, relative to the click, that CombatArena3D schedules by
 * the same `beat(delay, …)` clock as the visuals. `atMs` values are derived
 * from `finisherImpactDelay` so the sound can never drift off the strike.
 * A fatality is a cadence — held breath, swing, flesh, crowd apex, hush, body,
 * armour, brass sting — and a humiliation is a shorter joke that never borrows
 * the kill voices (no apex/hush/clatter/sting/cast_chime).
 */
export type FinisherSoundBeat =
  | 'gasp'
  | 'riser'
  | 'contact'
  | 'apex'
  | 'hush'
  | 'fall'
  | 'clatter'
  | 'sting'
  | 'prop'
  | 'laugh'
  | 'razz';

export interface FinisherSoundCue {
  beat: FinisherSoundBeat;
  /** Milliseconds from the finisher cut start (`strikeDelay` in seconds × 1000). */
  atMs: number;
  cue: ArenaSfxCue;
  volume: number;
}

/** Contact stack gains, heaviest blow first (matches finisherContactCues order). */
export const FINISHER_CONTACT_GAINS: readonly number[] = [1, 0.85, 0.45];
/** Volume of the chosen mockery-prop voice (the joke's sound, not a kill). */
export const FINISHER_HUMILIATION_PROP_VOLUME = 0.8;

export function finisherSoundTimeline(
  style: FatalityStyleId,
  kind: FinisherKind,
  propId?: HumiliationPropId,
): FinisherSoundCue[] {
  const resolved = STYLES[style] ?? STYLES.gladiator;
  const id = resolved.id;
  const s = Math.round(finisherImpactDelay(resolved) * 1000);
  const cues: FinisherSoundCue[] = [];

  if (kind === 'humiliation') {
    cues.push({ beat: 'gasp', atMs: 0, cue: 'crowd_gasp', volume: 0.8 });
    cues.push({ beat: 'riser', atMs: Math.max(50, s - 320), cue: 'swing_riser', volume: 0.4 });
    cues.push({ beat: 'prop', atMs: s, cue: humiliationPropSound(propId ?? ''), volume: FINISHER_HUMILIATION_PROP_VOLUME });
    cues.push({ beat: 'laugh', atMs: s + 60, cue: 'crowd_laugh', volume: 0.85 });
    cues.push({ beat: 'razz', atMs: s + 220, cue: 'humiliation_razz', volume: 0.8 });
    cues.push({ beat: 'fall', atMs: s + 460, cue: 'body_fall', volume: 0.45 });
    return cues.sort((a, b) => a.atMs - b.atMs);
  }

  cues.push({ beat: 'gasp', atMs: 0, cue: 'crowd_gasp', volume: 0.85 });
  cues.push({ beat: 'riser', atMs: Math.max(50, s - 360), cue: 'swing_riser', volume: 0.55 });
  const contact = finisherContactCues(id, 'fatality');
  for (let i = 0; i < contact.length; i++) {
    cues.push({
      beat: 'contact',
      atMs: s + i * 18,
      cue: contact[i],
      volume: FINISHER_CONTACT_GAINS[i] ?? FINISHER_CONTACT_GAINS[FINISHER_CONTACT_GAINS.length - 1],
    });
  }
  cues.push({ beat: 'apex', atMs: s + 40, cue: 'crowd_apex', volume: 0.95 });
  cues.push({ beat: 'hush', atMs: s + 240, cue: 'crowd_hush', volume: 0.5 });
  cues.push({ beat: 'fall', atMs: s + 460, cue: 'body_fall', volume: 0.95 });
  // The beast has no armour to clatter: skip the plate voice for the maul.
  if (id !== 'beast') cues.push({ beat: 'clatter', atMs: s + 480, cue: 'armor_clatter', volume: 0.7 });
  cues.push({ beat: 'sting', atMs: s + 620, cue: 'brass_sting', volume: 0.8 });
  return cues.sort((a, b) => a.atMs - b.atMs);
}

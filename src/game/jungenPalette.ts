// Wave 116 Lane D — the thread: the one visual identity of the Atlantis Jungen.
// Doctrine: doctrine/atlantis-jungen.md ("Art direction — Shadow Before the Word").
//
// The Jungen borrow no Mädchen lilac, no palace holo-violet and no amber meter.
// Their five tokens are shadow-violet, thread-violet, the cyan knot, basalt and ink.

import {
  JUNGEN_SHADOW_TIERS,
  jungenShadowTier,
  type JungenShadowTierId,
} from './jungenStory';

/** The doctrine palette. The five core tokens are the only colours a Jungen surface needs. */
export const JUNGEN_PALETTE = {
  /** #4a2c5e — shadow-violet: the thread line, the meter's dark end. */
  shadowViolet: '#4a2c5e',
  /** #5c3a72 — thread-violet: one step lighter; the needle, the lit thread. */
  threadViolet: '#5c3a72',
  /** #22ccb8 — the cyan knot: the one bright thing in the shadow. */
  threadTeal: '#22ccb8',
  /** #10121d — basalt: the panel and the meter's far end. */
  basalt: '#10121d',
  /** #1e1d26 — ink: bars, borders and quiet surfaces. */
  ink: '#1e1d26',
  /** #04060b — soot: drop-shadow only. */
  soot: '#04060b',
  /** #ffcf78 — warm-white: the single gold concession, the speaker label only. */
  speaker: '#ffcf78',
  /** #3ee8d2 — psychiatrist cyan: the doctor's lamp, not a Jungen surface. */
  psychiatristCyan: '#3ee8d2',
  /** #d4a44a — brass: an ally's colour, never the Junge's. */
  brassAlly: '#d4a44a',
} as const;

export type JungenPaletteToken = keyof typeof JUNGEN_PALETTE;

/** The five tokens every Jungen surface must carry. */
export const JUNGEN_CORE_TOKENS = [
  JUNGEN_PALETTE.shadowViolet,
  JUNGEN_PALETTE.threadViolet,
  JUNGEN_PALETTE.threadTeal,
  JUNGEN_PALETTE.basalt,
  JUNGEN_PALETTE.ink,
] as const;

/** The bright holo-violet the Jungen explicitly are not. */
export const JUNGEN_HOLO_VIOLET = '#c792e8';

/**
 * Every colour literal that must not survive on a Jungen surface — the holo
 * violet, its lilac neighbours, the borrowed Mädchen lilac and the amber/coral
 * darkness meter. Lowercase #rrggbb so a source scan is case-insensitive.
 */
export const JUNGEN_BANNED_COLOURS = [
  JUNGEN_HOLO_VIOLET,
  // holo / lilac family
  '#b58ad9',
  '#b778d6',
  '#7b4fa6',
  '#6e487d',
  // Mädchen lilac borrowed onto the Junge
  '#e6c7f5',
  '#5c3148',
  '#6c4262',
  '#241627',
  '#261e23',
  // amber / coral darkness meter
  '#f08e8e',
  '#c9a85a',
  '#e6b58c',
] as const;

function rgbOf(value: string): [number, number, number] | null {
  const trimmed = value.trim().toLowerCase();
  const hex = trimmed.match(/^(?:#|0x)([0-9a-f]{6})$/);
  if (hex) {
    const digits = hex[1];
    return [
      parseInt(digits.slice(0, 2), 16),
      parseInt(digits.slice(2, 4), 16),
      parseInt(digits.slice(4, 6), 16),
    ];
  }
  const short = trimmed.match(/^#([0-9a-f]{3})$/);
  if (short) {
    const d = short[1];
    return [
      parseInt(d[0] + d[0], 16),
      parseInt(d[1] + d[1], 16),
      parseInt(d[2] + d[2], 16),
    ];
  }
  const rgba = trimmed.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (rgba) {
    return [Number(rgba[1]), Number(rgba[2]), Number(rgba[3])];
  }
  return null;
}

function canonicalHex(value: string): string | null {
  const rgb = rgbOf(value);
  if (!rgb) return null;
  return '#' + rgb.map((n) => n.toString(16).padStart(2, '0')).join('');
}

const BANNED_RGB = JUNGEN_BANNED_COLOURS.map((hex) => rgbOf(hex) as [number, number, number]);

/**
 * The banned-colour guard: true when a colour literal is one of
 * JUNGEN_BANNED_COLOURS. Accepts #rrggbb, 0xrrggbb, #rgb and rgb()/rgba().
 */
export function isJungenBannedColour(value: string): boolean {
  const rgb = rgbOf(value);
  if (!rgb) return false;
  return BANNED_RGB.some((b) => b[0] === rgb[0] && b[1] === rgb[1] && b[2] === rgb[2]);
}

/**
 * Throw when a colour is banned from Jungen surfaces; returns the input so it
 * can be used inline when building style values.
 */
export function assertJungenColour(value: string, label = 'Jungen colour'): string {
  if (isJungenBannedColour(value)) {
    throw new Error(label + ': ' + value + ' is banned on Jungen surfaces; use the shadow-violet thread palette.');
  }
  return value;
}

/**
 * Find every banned colour literal in a source string (the gate used by
 * jungenPalette.test.ts to keep the Jungen branches honest). Returns unique
 * lowercase #rrggbb values.
 */
export function findBannedJungenColours(source: string): string[] {
  const found = new Set<string>();
  const literals = source.match(/#[0-9a-fA-F]{6}\b|0x[0-9a-fA-F]{6}\b|rgba?\([^)]*\)/g) ?? [];
  for (const literal of literals) {
    if (!isJungenBannedColour(literal)) continue;
    const hex = canonicalHex(literal);
    if (hex) found.add(hex);
  }
  return [...found];
}

/**
 * The thread dye for each darkness tier: the line darkens from spun violet to
 * basalt as the Junge descends, and only seizure catches the cyan knot.
 */
const JUNGEN_TIER_DYE: Record<JungenShadowTierId, string> = {
  shadowless: JUNGEN_PALETTE.threadViolet,
  cunning: JUNGEN_PALETTE.shadowViolet,
  dark: JUNGEN_PALETTE.ink,
  umbrae: JUNGEN_PALETTE.basalt,
  seized: JUNGEN_PALETTE.threadTeal,
};

/**
 * Darkness tier id → thread colour. Built from JUNGEN_SHADOW_TIERS so a new
 * tier in jungenStory.ts cannot silently fall out of the palette.
 */
export const JUNGEN_SHADOW_TIER_COLOURS = Object.freeze(
  Object.fromEntries(
    JUNGEN_SHADOW_TIERS.map((tier) => [tier.id, JUNGEN_TIER_DYE[tier.id]]),
  ) as Record<JungenShadowTierId, string>,
) as Readonly<Record<JungenShadowTierId, string>>;

/** Colour for a darkness tier id. */
export function jungenTierColour(tier: JungenShadowTierId): string {
  return JUNGEN_SHADOW_TIER_COLOURS[tier];
}

/** Colour for a darkness reading (0–100+), resolved through jungenShadowTier. */
export function jungenDarknessColour(darkness: number): string {
  return jungenTierColour(jungenShadowTier(darkness).id);
}

/** The doctrine darkness meter fill: shadow-violet into basalt. */
export const JUNGEN_DARKNESS_GRADIENT = 'linear-gradient(90deg,#4a2c5e,#10121d)';

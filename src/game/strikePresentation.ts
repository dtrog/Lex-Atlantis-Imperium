/**
 * Wave 118 seat-07 — strikePresentation: the severity- and kind-true half of a
 * citadel strike.
 *
 * Wave 117 found the citadel stage had one look for every deed: a fixed 3000 ms
 * clock, one citizen rig for all four victim kinds, and a palette only the
 * Mädchen ever saw (docs/gamedev-team/wave-117/07-art-refiner.md). This module
 * is the pure lookup a world stage consumes:
 *
 *  - `strikeBeats(severity)` — the Mädchen's bloodlust ladder
 *    (src/game/madchenStrikeCine.ts:37-54) turned into time and blood: when the
 *    blow lands (the arena's own contact delay, src/game/arenaFinisher.ts:264-266),
 *    whether and for how long the world holds at 0.4×, whether the camera may
 *    push in to the arena's 4.4 m / 38° shot (src/components/CombatArena3D.tsx:2334-2347),
 *    how much mist and pool to spawn and which body part leaves.
 *  - `victimSilhouette(kind, species?)` — one rig recipe per victim kind
 *    (citizen, slave, pet, beast) so the outline reads as itself at the camera.
 *  - `MADCHEN_STRIKE_PALETTE` — crimson strike; `JUNGEN_STRIKE_PALETTE` — the
 *    shadow palette and the thread glyph (src/game/jungenPalette.ts tokens only).
 *
 * Pure data and arithmetic: no React, no THREE, no campaign mutation.
 */

import { JUNGEN_PALETTE } from './jungenPalette';
import { madchenStrikeSeverity, type MadchenStrikeSeverity } from './madchenStrikeCine';

export type StrikeSchool = 'madchen' | 'jungen';

/** The four things a strike in the citadel can fall on. */
export type StrikeVictimKind = 'citizen' | 'slave' | 'pet' | 'beast';

/** 0 = miss, 1 = blood … 4 = decapitate (MadchenStrikeCinematic3D.tsx:34-40). */
export type StrikeDepth = 0 | 1 | 2 | 3 | 4;

export const STRIKE_DEPTH: Record<MadchenStrikeSeverity, StrikeDepth> = {
  miss: 0,
  blood: 1,
  wound: 2,
  dismember: 3,
  decapitate: 4,
};

/** The ladder, lightest first — the order the stage escalates in. */
export const STRIKE_SEVERITIES: readonly MadchenStrikeSeverity[] = [
  'miss',
  'blood',
  'wound',
  'dismember',
  'decapitate',
];

export function isStrikeSeverity(value: unknown): value is MadchenStrikeSeverity {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(STRIKE_DEPTH, value);
}

// ---------------------------------------------------------------------------
// Palettes
// ---------------------------------------------------------------------------

/** The one mark a school's stage is allowed to show. */
export type StrikeMark = 'blade' | 'thread-glyph';

export interface StrikePalette {
  school: StrikeSchool;
  /** Art-direction name, also usable as a data attribute. */
  name: string;
  /** Night colour behind the stage. */
  background: string;
  /** Fog colour for the stage. */
  fog: string;
  /** Fill / hemisphere light. */
  ambient: string;
  /** Light on the killer. */
  keyLight: string;
  /** Rim light that separates the silhouette from the night. */
  rimLight: string;
  /** Impact flash on the contact frame. */
  flash: string;
  /** Blood spray and pool. */
  blood: string;
  /** Verdict accent (severity label, underline). */
  accent: string;
  /** The mark this school may show. */
  mark: StrikeMark;
  /** What this school's stage must never show. */
  never: string;
}

/**
 * The Mädchen's crimson strike palette, lifted from the old stage's own light
 * rig: background #06050a (MadchenStrikeCinematic3D.tsx:96), hemisphere
 * #c9c3ff (123), key #ffe2c0 (125), rim #b93b46 (126), flash #ff4a3a (127),
 * blood #9b1620 (185), verdict accent #e05b4e (311).
 */
export const MADCHEN_STRIKE_PALETTE: StrikePalette = {
  school: 'madchen',
  name: 'Crimson Strike',
  background: '#06050a',
  fog: '#06050a',
  ambient: '#c9c3ff',
  keyLight: '#ffe2c0',
  rimLight: '#b93b46',
  flash: '#ff4a3a',
  blood: '#9b1620',
  accent: '#e05b4e',
  mark: 'blade',
  never: 'the thread glyph, a violet thread or a cyan knot — the Jungen mark has no place on her stage',
};

/**
 * The Jungen's shadow palette. Every colour is a JUNGEN_PALETTE token or the
 * doctrine's humiliation-gauge crimson (doctrine/atlantis-jungen.md:403-410);
 * holo-violet and the other banned Jungen purples are absent (jungenPalette.ts:54-71).
 * The mark is the thread glyph, never a blade (doctrine/atlantis-jungen.md:417-424).
 */
export const JUNGEN_STRIKE_PALETTE: StrikePalette = {
  school: 'jungen',
  name: 'Shadow Thread',
  background: JUNGEN_PALETTE.soot,
  fog: JUNGEN_PALETTE.basalt,
  ambient: JUNGEN_PALETTE.ink,
  keyLight: JUNGEN_PALETTE.threadViolet,
  rimLight: JUNGEN_PALETTE.threadTeal,
  flash: JUNGEN_PALETTE.psychiatristCyan,
  blood: '#641c24',
  accent: JUNGEN_PALETTE.threadTeal,
  mark: 'thread-glyph',
  never: 'holo-violet or any Jungen-banned purple, and never the crimson bloodlust bar — darkness has its own meter',
};

export function strikePalette(school: StrikeSchool): StrikePalette {
  return school === 'jungen' ? JUNGEN_STRIKE_PALETTE : MADCHEN_STRIKE_PALETTE;
}

/**
 * The thread glyph's legibility floor: the needle is the thinnest stroke in
 * ThreadGlyph.tsx:26 (1.5 viewBox units of a 40-unit-tall box), so it only
 * reaches 1 rendered pixel at ceil(40 / 1.5) = 27 px tall. Below that the mark
 * smears back into the sub-pixel seam Wave 117 measured.
 */
export const THREAD_GLYPH_MIN_HEIGHT_PX = 27;

/** Rendered height for the thread glyph: the caller's preference, never under the floor. */
export function threadGlyphHeightPx(preferredPx = 20): number {
  const n = Number.isFinite(preferredPx) ? Math.round(preferredPx) : 0;
  return Math.max(THREAD_GLYPH_MIN_HEIGHT_PX, n);
}

// ---------------------------------------------------------------------------
// Victim silhouettes
// ---------------------------------------------------------------------------

export type BeastArchetypeName = 'arena_lion' | 'household_hound' | 'panther' | 'dire_wolf';

/**
 * Measured at rest with THREE.Box3.setFromObject (node + tsx, 2026-12-25):
 * preset scale, top of the head/back and nose-to-tail length in metres.
 * All four rungs share one rig geometry: heightAtPreset / presetScale = 0.719.
 */
export const BEAST_RIG_MEASURE: Record<
  BeastArchetypeName,
  { presetScale: number; heightAtPreset: number; spanAtPreset: number }
> = {
  arena_lion: { presetScale: 1.05, heightAtPreset: 0.755, spanAtPreset: 1.63 },
  household_hound: { presetScale: 0.85, heightAtPreset: 0.611, spanAtPreset: 1.319 },
  panther: { presetScale: 0.95, heightAtPreset: 0.683, spanAtPreset: 1.474 },
  dire_wolf: { presetScale: 1.0, heightAtPreset: 0.719, spanAtPreset: 1.552 },
};

/** A struck wild beast stands 1.05 m at the shoulder — 0.72 × its preset scale. */
export const BEAST_STRIKE_SCALE = 1.46;
export const BEAST_STRIKE_HEIGHT_M = 1.05;

export interface VictimSilhouette {
  kind: StrikeVictimKind;
  /** The one word the outline must read as at the camera. */
  readsAs: string;
  /** Body plan. */
  plan: 'upright' | 'stripped' | 'hound' | 'beast';
  /** The rig to build: call buildArticulatedHumanoid / buildArticulatedBeast with this. */
  rig: {
    builder: 'humanoid' | 'beast';
    archetype: string;
    scale: number;
    /** Humanoids only: the options that keep or strip the citizen look (rigFactory.ts:52-81). */
    weaponKind?: 'none' | 'scroll';
    cloakColor?: number;
    armorColor?: number;
    hasHoloHalo?: boolean;
  };
  /** Top of the silhouette at rest, metres. */
  heightM: number;
  /** Longest horizontal extent, metres — the clearance the stage needs. */
  spanM: number;
  /** Height the push-in aims at: 0.66 × heightM, the arena's .95 of a 1.44 m actor (CombatArena3D.tsx:2334-2337). */
  aimY: number;
  /** The one outline cue that must survive at 4.4 m. */
  cue: string;
  /** How it reads apart from its nearest neighbour on the same stage. */
  vs: string;
}

const CITIZEN_SILHOUETTE: VictimSilhouette = {
  kind: 'citizen',
  readsAs: 'townsman',
  plan: 'upright',
  // rigFactory.ts:258-267 — the citizen preset: scale .96, cloak 0x1d3b42, armor 0xc89b54, scroll.
  rig: { builder: 'humanoid', archetype: 'citizen', scale: 0.96, weaponKind: 'scroll', hasHoloHalo: true },
  heightM: 1.436,
  spanM: 0.634,
  aimY: 0.95,
  cue: 'upright, shoulder cloak and a scroll at the belt — a free citizen who still has his things',
  vs: 'against the slave: cloak, scroll and halo; against the beast: two legs',
};

const SLAVE_SILHOUETTE: VictimSilhouette = {
  kind: 'slave',
  readsAs: 'bound household slave',
  plan: 'stripped',
  // The world already builds household slaves on the citizen rig at .94
  // (ImperiumWorld3DView.tsx:7556-7562). Strip the citizen's props: no scroll,
  // no halo, undyed cloth and a wooden collar-ring colour at the throat.
  rig: {
    builder: 'humanoid',
    archetype: 'citizen',
    scale: 0.94,
    weaponKind: 'none',
    cloakColor: 0x5a5148,
    armorColor: 0x8a7a5a,
    hasHoloHalo: false,
  },
  heightM: 1.406,
  spanM: 0.62,
  aimY: 0.93,
  cue: 'stripped to undyed cloth, empty hands, no halo — and a collar ring at the throat that catches the rim light',
  vs: 'against the citizen: the missing cloak clasp, the missing scroll, the collar; the world already dresses slaves on the citizen rig at scale .94',
};

const PET_SILHOUETTE: VictimSilhouette = {
  kind: 'pet',
  readsAs: 'household hound',
  plan: 'hound',
  // The same rig the player walks past in the villa (ImperiumWorld3DView.tsx:7533-7546), at its preset scale .85.
  rig: { builder: 'beast', archetype: 'household_hound', scale: 0.85 },
  heightM: 0.611,
  spanM: 1.319,
  aimY: 0.4,
  cue: 'four legs at knee height, nose to the floor, tail low — the household hound the player already knows',
  vs: 'against the beast: knee-high, no mane, no saddle; its shoulder ends below the citizen hip',
};

/** Pick the beast rig from a species string (campaign.pets[].species, types.ts:939). */
export function beastArchetypeForSpecies(species?: string | null): BeastArchetypeName {
  const s = (species ?? '').toLowerCase();
  if (/panther|leopard/.test(s)) return 'panther';
  if (/wolf/.test(s)) return 'dire_wolf';
  if (/hound|dog|molossian/.test(s)) return 'household_hound';
  return 'arena_lion';
}

function beastReadsAs(archetype: BeastArchetypeName): string {
  if (archetype === 'panther') return 'panther';
  if (archetype === 'dire_wolf') return 'dire wolf';
  if (archetype === 'household_hound') return 'war hound';
  return 'arena lion';
}

/**
 * A wild beast: the quadruped rig, grown to shoulder height. The species picks
 * the animal so a panther target is not a generic lion.
 */
export function beastSilhouette(species?: string | null): VictimSilhouette {
  const archetype = species ? beastArchetypeForSpecies(species) : 'arena_lion';
  const m = BEAST_RIG_MEASURE[archetype];
  const k = BEAST_STRIKE_SCALE / m.presetScale;
  return {
    kind: 'beast',
    readsAs: beastReadsAs(archetype),
    plan: 'beast',
    rig: { builder: 'beast', archetype, scale: BEAST_STRIKE_SCALE },
    heightM: Math.round(m.heightAtPreset * k * 1000) / 1000,
    spanM: Math.round(m.spanAtPreset * k * 1000) / 1000,
    aimY: 0.69,
    cue:
      'four legs and a long back at shoulder height, head carried low — 1.05 m, above the citizen waist' +
      (archetype === 'arena_lion' ? ' with the mane a black ridge against the night' : ''),
    vs: 'against the pet: shoulder-high, long-backed and unowned; the collar-crowd gives it a wide berth',
  };
}

export const VICTIM_SILHOUETTES: Record<StrikeVictimKind, VictimSilhouette> = {
  citizen: CITIZEN_SILHOUETTE,
  slave: SLAVE_SILHOUETTE,
  pet: PET_SILHOUETTE,
  beast: beastSilhouette(null),
};

/**
 * Fold any raw victim kind the engine hands over into the four silhouettes.
 * Mädchen targets are citizen | beast | pet | heir | spouse | psychiatrist
 * (madchenExecutions.ts:286): family and authority are people, so they read as
 * citizens. A Junge act can name a slave or prisoner.
 */
export function strikeVictimKind(raw?: string | null): StrikeVictimKind {
  const v = (raw ?? '').toLowerCase();
  if (v === 'beast' || v === 'wild beast') return 'beast';
  if (v === 'pet') return 'pet';
  if (v === 'slave' || v === 'prisoner' || v === 'captive') return 'slave';
  return 'citizen';
}

/** The silhouette for any raw kind; species only matters for a beast. */
export function victimSilhouette(raw?: string | null, species?: string | null): VictimSilhouette {
  const kind = strikeVictimKind(raw);
  if (kind === 'beast' && species) return beastSilhouette(species);
  return VICTIM_SILHOUETTES[kind];
}

// ---------------------------------------------------------------------------
// Severity → time and blood
// ---------------------------------------------------------------------------

export type StrikeSever = 'none' | 'arm' | 'head';

/** The arena's own contact delay for the Mädchen's cleave: 0.05 s + 1.2 s × 0.55 = 0.71 s. */
export const STRIKE_CONTACT_MS = 710;
/** The arena's finisher hold: 1200 ms at 0.4× (CombatArena3D.tsx:578-580). */
export const STRIKE_HOLD_MS = 1200;
export const STRIKE_HOLD_TIME_SCALE = 0.4;
/** The arena's push-in: 4.4 m from the victim, camera at aim + 1.45 m, 38° (CombatArena3D.tsx:2345-2347). */
export const STRIKE_PUSH_IN = { distanceM: 4.4, riseM: 1.45, fovDeg: 38 } as const;

export interface StrikeBeatOptions {
  /** prefers-reduced-motion: no slow-motion hold, no push-in, the verdict comes sooner. */
  reducedMotion?: boolean;
  /** software WebGL: no push-in (the arena's own guard, CombatArena3D.tsx:2327-2329), lighter droplet budget. */
  softwareGl?: boolean;
}

export interface StrikeBeats {
  severity: MadchenStrikeSeverity;
  depth: StrikeDepth;
  /** ms from arrival on the stage camera to contact; 0 on a miss. */
  impactMs: number;
  /** ms the world holds in slow motion after contact; 0 = no hold. */
  holdMs: number;
  /** Animation clock multiplier while holding (1 = real time). */
  holdTimeScale: number;
  /** May the camera push in to the arena's 4.4 m / 38° shot during the hold. */
  pushIn: boolean;
  /** ms from arrival when the verdict may appear. */
  verdictMs: number;
  /** ms from arrival to the last verdict frame — the director then returns the camera. */
  totalMs: number;
  /** Impact flash light intensity; 0 = none. The old stage always flashed 6 (MadchenStrikeCinematic3D.tsx:251). */
  flash: number;
  /** vfx.spawnBloodMist power of the first gout; 0 = none (combatVfx3d.ts:140-144, range 0.2..4). */
  mistPower: number;
  /** A second, heavier gout over the first; 0 = none (CombatArena3D.tsx:3993-3999). */
  secondGoutPower: number;
  /** vfx.spawnBloodPool scale (pool diameter, metres); 0 = no pool (combatVfx3d.ts:146-151). */
  poolScale: number;
  /** Droplets on the hardware path: 40 + 22 × depth (the old stage's own count, :250-252). */
  droplets: number;
  /** Droplets on the software-GL path: 24 + 12 × depth. */
  dropletsSoftware: number;
  /** The body part the blow takes (the old stage severed at depth ≥ 3, :253-256). */
  sever: StrikeSever;
}

type StrikeBeatRow = Omit<StrikeBeats, 'severity' | 'depth'>;

const STRIKE_BEAT_ROWS: Record<MadchenStrikeSeverity, StrikeBeatRow> = {
  miss: {
    impactMs: 0,
    holdMs: 0,
    holdTimeScale: 1,
    pushIn: false,
    verdictMs: 250,
    totalMs: 1200,
    flash: 0,
    mistPower: 0,
    secondGoutPower: 0,
    poolScale: 0,
    droplets: 0,
    dropletsSoftware: 0,
    sever: 'none',
  },
  blood: {
    impactMs: STRIKE_CONTACT_MS,
    holdMs: 0,
    holdTimeScale: 1,
    pushIn: false,
    verdictMs: STRIKE_CONTACT_MS + 200,
    totalMs: STRIKE_CONTACT_MS + 640,
    flash: 2.5,
    mistPower: 1.5,
    secondGoutPower: 0,
    poolScale: 0.45,
    droplets: 62,
    dropletsSoftware: 36,
    sever: 'none',
  },
  wound: {
    impactMs: STRIKE_CONTACT_MS,
    holdMs: 0,
    holdTimeScale: 1,
    pushIn: false,
    verdictMs: STRIKE_CONTACT_MS + 200,
    totalMs: STRIKE_CONTACT_MS + 640,
    flash: 3.5,
    mistPower: 2.4,
    secondGoutPower: 3.4,
    poolScale: 0.8,
    droplets: 84,
    dropletsSoftware: 48,
    sever: 'none',
  },
  dismember: {
    impactMs: STRIKE_CONTACT_MS,
    holdMs: STRIKE_HOLD_MS,
    holdTimeScale: STRIKE_HOLD_TIME_SCALE,
    pushIn: true,
    verdictMs: STRIKE_CONTACT_MS + STRIKE_HOLD_MS + 200,
    totalMs: STRIKE_CONTACT_MS + STRIKE_HOLD_MS + 640,
    flash: 4.5,
    mistPower: 2.4,
    secondGoutPower: 3.4,
    poolScale: 1.0,
    droplets: 106,
    dropletsSoftware: 60,
    sever: 'arm',
  },
  decapitate: {
    impactMs: STRIKE_CONTACT_MS,
    holdMs: STRIKE_HOLD_MS,
    holdTimeScale: STRIKE_HOLD_TIME_SCALE,
    pushIn: true,
    verdictMs: STRIKE_CONTACT_MS + STRIKE_HOLD_MS + 200,
    totalMs: STRIKE_CONTACT_MS + STRIKE_HOLD_MS + 640,
    flash: 6,
    mistPower: 3.0,
    secondGoutPower: 3.8,
    poolScale: 1.25,
    droplets: 128,
    dropletsSoftware: 72,
    sever: 'head',
  },
};

/**
 * The beat sheet for a Mädchen severity rung. With no options the plain table
 * is returned; reduced motion collapses the hold and the push-in and pulls the
 * verdict forward; software WebGL drops the push-in and the heavy droplet count.
 */
export function strikeBeats(severity: MadchenStrikeSeverity, options: StrikeBeatOptions = {}): StrikeBeats {
  const key: MadchenStrikeSeverity = isStrikeSeverity(severity) ? severity : 'miss';
  const row = STRIKE_BEAT_ROWS[key];
  const depth = STRIKE_DEPTH[key];
  const software = options.softwareGl === true;
  const droplets = software ? row.dropletsSoftware : row.droplets;
  if (options.reducedMotion !== true) {
    return { ...row, severity: key, depth, pushIn: row.pushIn && !software, droplets };
  }
  const impactMs = row.impactMs;
  const missed = impactMs === 0;
  const verdictMs = missed ? row.verdictMs : impactMs + 200;
  const totalMs = missed ? row.totalMs : verdictMs + 440;
  return {
    ...row,
    severity: key,
    depth,
    holdMs: 0,
    holdTimeScale: 1,
    pushIn: false,
    verdictMs,
    totalMs,
    droplets,
  };
}

// ---------------------------------------------------------------------------
// The combined presentation
// ---------------------------------------------------------------------------

export interface StrikePresentationInput {
  school: StrikeSchool;
  /** Mädchen only: the bloodlust the deed was scored with (madchenStrikeCine.ts:47-54). */
  bloodlust?: number;
  /** Did the deed land? A failure is a miss, no blood. */
  success?: boolean;
  /** Force a rung (the engine already resolved one); otherwise the ladder decides. */
  severity?: MadchenStrikeSeverity;
  /** The victim kind, raw or canonical ('family', 'authority' fold into citizen). */
  victimKind?: string | null;
  /** The species of a beast victim, to pick its rig (campaign.pets[].species). */
  species?: string | null;
  reducedMotion?: boolean;
  softwareGl?: boolean;
}

export interface StrikePresentation {
  school: StrikeSchool;
  severity: MadchenStrikeSeverity;
  depth: StrikeDepth;
  palette: StrikePalette;
  silhouette: VictimSilhouette;
  beats: StrikeBeats;
  /** Jungen: paint the thread glyph at >= THREAD_GLYPH_MIN_HEIGHT_PX. Mädchen: the blade. */
  mark: StrikeMark;
  /** True when the stage should paint the thread glyph at THREAD_GLYPH_MIN_HEIGHT_PX. */
  threadGlyph: boolean;
}

/**
 * Everything a world stage needs to look like this strike and like its school:
 * the rung (severity → depth → beats), the school's palette and mark, and the
 * victim's own silhouette.
 *
 * The Jungen have no bloodlust ladder: unless the caller forces a rung, a
 * landed Junge act is staged at the wound rung (depth 2 — mist, a second gout,
 * a pool, no hold) and a failed one as a miss.
 */
export function strikePresentation(input: StrikePresentationInput): StrikePresentation {
  const school: StrikeSchool = input.school === 'jungen' ? 'jungen' : 'madchen';
  let severity: MadchenStrikeSeverity;
  if (isStrikeSeverity(input.severity)) {
    severity = input.severity;
  } else if (input.success === false) {
    severity = 'miss';
  } else if (school === 'madchen') {
    const bloodlust = typeof input.bloodlust === 'number' && Number.isFinite(input.bloodlust) ? input.bloodlust : 0;
    severity = madchenStrikeSeverity(bloodlust, true);
  } else {
    severity = 'wound';
  }
  const palette = strikePalette(school);
  const silhouette = victimSilhouette(input.victimKind, input.species);
  const beats = strikeBeats(severity, {
    reducedMotion: input.reducedMotion === true,
    softwareGl: input.softwareGl === true,
  });
  return {
    school,
    severity,
    depth: beats.depth,
    palette,
    silhouette,
    beats,
    mark: palette.mark,
    threadGlyph: palette.mark === 'thread-glyph',
  };
}

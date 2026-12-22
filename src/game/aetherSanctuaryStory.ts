/**
 * Pure lore + live-grid helpers for the Sanctuarium Aetheris ("the Aetherium")
 * and its keeper, Flamen Aetheris — the Aetheric creed's gothic chapel of
 * brass, basalt and cold cyan light on the southern rim of the island, its
 * open nave facing north across the plaza toward the palace.
 *
 * No DOM, no React, no Three.js, no save writes. Every line is flavour: it
 * reads fields the campaign already keeps — `faithLevel`, `dominance`,
 * `religionDeclared`, `imperatorGod`, `energyStockpile` and
 * `resources.aetherCores` — plus the existing `faithTier()` and
 * `aetherCapacity()` helpers. The grid charge (`energyStockpile` against
 * `aetherCapacity`) and the tradeable Aether-cores stock are kept as two
 * separate rows: `aetherCapacity` is the energy reserve cap (300, or 500 with
 * Void Capacitor), not a cap on `resources.aetherCores`. Imported saves are
 * untrusted, so every missing / NaN / out-of-range value degrades to a
 * labelled number instead of trusting it. Pinned by aetherSanctuaryStory.test.ts.
 */
import { aetherCapacity } from './diplomacyEngine';
import { faithTier } from './religionEngine';
import type { CampaignState } from './types';

export const AETHER_SANCTUARY_NAME = 'Sanctuarium Aetheris';
export const AETHER_LANDMARK_LABEL = 'Sanctuarium Aetheris · Flamen';
export const AETHER_SUBTITLE = 'The Aetherium · Faith & the Grid';
export const AETHER_FLAMEN_NAME = 'Flamen Aetheris';
export const AETHER_FLAMEN_SUBTITLE = 'Keeper of the Coil';
export const AETHER_CATEGORY = 'Aetheric Faith';
export const AETHER_ACTION_LABEL = 'Open the Aetherium Ledger';
export const AETHER_BOARD_CLOSING = 'The coil answers no prayer it cannot power.';

/** Height of the floating Aether core above the sanctuary floor (metres). */
export const AETHER_CORE_HEIGHT = 2.2;

/**
 * World XZ of the chapel. Wave 8 moved the Aetherium from its cramped
 * north-east parcel to the open southern rim of the main island: a 2.8 × 2.4
 * footprint at (-0.8, 13.1), turned 180° (`AETHER_SANCTUARY_YAW`) so the open
 * nave faces north across the civic plaza and the ocean is the backdrop. Every
 * corner is ≥ 1.7 m inside the r = 15.2 main-island walk mask (centre 0, 1);
 * it clears the Marble court at (4.0, 11.8) by 0.8 m, the Nocturne at
 * (-5.7, 12.0) by 1.6 m, the civic-post plaza by 3.7 m and the fountain at
 * (-8.2, 7.6) by 6.5 m. Pinned by aetherSanctuaryStory.test.ts.
 */
export const AETHER_SITE = {
  x: -0.8,
  z: 13.1,
  width: 2.8,
  depth: 2.4,
} as const;

/** The chapel's ground footprint (world XZ; the open front faces −z / north). */
export const AETHER_FOOTPRINT = {
  minX: AETHER_SITE.x - AETHER_SITE.width / 2,
  maxX: AETHER_SITE.x + AETHER_SITE.width / 2,
  minZ: AETHER_SITE.z - AETHER_SITE.depth / 2,
  maxZ: AETHER_SITE.z + AETHER_SITE.depth / 2,
} as const;

/** Local XZ offset of the Flamen's lectern side before the district's yaw. */
export const AETHER_FLAMEN_OFFSET = { x: -0.88, z: 0.32 } as const;

/** Yaw of the chapel group: the open nave faces north, toward the plaza. */
export const AETHER_SANCTUARY_YAW = Math.PI;

/** Flamen lectern in world XZ after the yaw (≈ 0.08, 12.78). */
export const AETHER_FLAMEN_WORLD = {
  x: AETHER_SITE.x - AETHER_FLAMEN_OFFSET.x,
  z: AETHER_SITE.z - AETHER_FLAMEN_OFFSET.z,
} as const;

/** Proximity radius around the Flamen that raises the status bubble. */
export const AETHER_INTERACT_RADIUS = 4.2;

export type AetherBoardTone = 'gold' | 'cyan' | 'muted';
export type AetherBoardRowId = 'faith' | 'dominance' | 'aether' | 'aether-cores' | 'creed';

export interface AetherBoardRow {
  id: AetherBoardRowId;
  label: string;
  value: string;
  tone: AetherBoardTone;
}

export interface AetherSanctuaryBoard {
  title: string;
  caption: string;
  rows: AetherBoardRow[];
  closing: string;
}

/** The validated, display-ready reading of the campaign's grid. */
export interface AetherGridSnapshot {
  faith: number;
  faithTierLabel: string;
  dominance: number;
  /** `energyStockpile` clamped to 0..capacity — the charge the grid shows. */
  gridCharge: number;
  /** `aetherCapacity(campaign)`: 300, or 500 with Void Capacitor. */
  capacity: number;
  /** `resources.aetherCores` — the tradeable stock, NOT capped by capacity. */
  aetherCores: number;
  religionDeclared: boolean;
  imperatorGod: boolean;
}

function clampInt(value: unknown, min: number, max: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function readNumber(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

function readCapacity(campaign: CampaignState): number {
  try {
    const cap = aetherCapacity(campaign);
    if (Number.isFinite(cap) && cap > 0) return Math.round(cap);
  } catch {
    // Old / hand-edited saves may have no researchedTechs array; fall back.
  }
  return aetherCapacity({ researchedTechs: [] } as unknown as CampaignState);
}

/**
 * Read the campaign's faith / dominance / Aether position without trusting any
 * of it. Faith and dominance are clamped to 0–100, cores floored at zero, and
 * a missing or corrupt `researchedTechs` still yields the base capacity.
 */
export function aetherGridSnapshot(campaign: CampaignState): AetherGridSnapshot {
  const raw = (campaign ?? {}) as unknown as Record<string, unknown>;
  const resources = (
    raw.resources && typeof raw.resources === 'object' ? raw.resources : {}
  ) as Record<string, unknown>;
  const faith = clampInt(raw.faithLevel, 0, 100);
  const capacity = readCapacity(campaign);
  const stock = clampInt(raw.energyStockpile, 0, capacity);
  return {
    faith,
    faithTierLabel: faithTier(faith),
    dominance: clampInt(raw.dominance, 0, 100),
    gridCharge: stock,
    capacity,
    aetherCores: Math.max(0, Math.round(readNumber(resources.aetherCores))),
    religionDeclared: raw.religionDeclared === true,
    imperatorGod: raw.imperatorGod === true,
  };
}

/**
 * One spoken line for the Flamen's proximity bubble. The variants walk the
 * real faith flags: undeclared (silent / whispered), declared with the
 * Imperator as God, and declared as a mortal creed.
 */
export function flamenAetherisLine(campaign: CampaignState): string {
  const g = aetherGridSnapshot(campaign);
  if (!g.religionDeclared) {
    if (g.faith > 0) {
      return `The creed is not yet spoken, yet ${g.faith}/100 of the city prays in the dark. The coil hears what the throne has not declared.`;
    }
    return 'No creed is spoken in the Imperium — yet the coil turns and the lamp-ribs burn. Power does not wait for a liturgy.';
  }
  if (g.imperatorGod) {
    if (g.faith >= 80) {
      return 'The Imperator is God, and the whole city hums his name. The coil holds; the world turns on its current.';
    }
    return `The Imperator is God — and the faith is yet a young flame (${g.faith}/100). Hold the rail; the coil will take your measure.`;
  }
  if (g.faith >= 50) {
    return `The creed is declared and the benches are full (${g.faith}/100 · ${g.faithTierLabel}); yet no god sits the throne. The coil keeps a chair empty for him.`;
  }
  return `The creed is declared, and only declared (${g.faith}/100). The Aetherium keeps its lamps lit for a god who has not been named.`;
}

/**
 * The Sanctuarium's dossier board. Always five rows — Faith, Dominance, the
 * Aether grid (energy stockpile against its real capacity), the tradeable
 * Aether-cores stock, and Creed (whether the state has declared a religion and
 * whether the Imperator is that god) — plus a closing line.
 */
export function aetherSanctuaryBoard(campaign: CampaignState): AetherSanctuaryBoard {
  const g = aetherGridSnapshot(campaign);
  const creedValue = g.religionDeclared
    ? g.imperatorGod
      ? 'Declared · Imperator God'
      : 'Declared · no god named'
    : 'Undeclared';
  return {
    title: 'The Aetherium Board',
    caption: 'Faith read live · the grid does not flatter',
    rows: [
      { id: 'faith', label: 'Faith', value: `${g.faith} / 100 · ${g.faithTierLabel}`, tone: 'cyan' },
      { id: 'dominance', label: 'Dominance', value: `${g.dominance}%`, tone: 'gold' },
      { id: 'aether', label: 'Aether grid', value: `${g.gridCharge} / ${g.capacity} charged`, tone: 'cyan' },
      { id: 'aether-cores', label: 'Aether cores', value: `${g.aetherCores} in reserve`, tone: 'gold' },
      { id: 'creed', label: 'Creed', value: creedValue, tone: g.religionDeclared ? 'gold' : 'muted' },
    ],
    closing: AETHER_BOARD_CLOSING,
  };
}

/** One compact stats line for the sanctuary's world-entity card. */
export function aetherSanctuaryStatsLine(campaign: CampaignState): string {
  const g = aetherGridSnapshot(campaign);
  return `Faith ${g.faith}/100 · ${g.faithTierLabel} · Dominance ${g.dominance}% · Aether grid ${g.gridCharge}/${g.capacity} · ${g.aetherCores} cores`;
}

/** One compact stats line for the Flamen's world-entity card. */
export function flamenAetherisStatsLine(campaign: CampaignState): string {
  const g = aetherGridSnapshot(campaign);
  const office = !g.religionDeclared
    ? 'Keeper of an undeclared coil'
    : g.imperatorGod
      ? 'Voice of the God-Imperator'
      : 'Priest of a mortal creed';
  return `${office} · Faith ${g.faith}/100 · ${g.faithTierLabel}`;
}

/** Dossier blurb for the chapel itself (live values, no new mechanics). */
export function aetherSanctuaryBlurb(campaign: CampaignState): string {
  const g = aetherGridSnapshot(campaign);
  const creed = !g.religionDeclared
    ? 'No creed has been declared; the lamps are lit on sufferance and curiosity.'
    : g.imperatorGod
      ? 'The Imperator is proclaimed God and the Aetheric creed is the state’s own.'
      : 'The Aetheric creed is declared, though the throne has not been named divine.';
  return `A gothic chapel of basalt, brass and cold cyan light on the southern rim of the city, its open nave looking north across the plaza to the palace, the ocean at its back. ${creed} The Aether core turns in its gyroscope rings above the ring pool, the lamp-ribs answer in cyan, and the Flamen reads the city’s belief as a live current: faith ${g.faith}/100 (${g.faithTierLabel}), dominance ${g.dominance}%, the Aether grid stands at ${g.gridCharge} of ${g.capacity} charged, with ${g.aetherCores} Aether cores in reserve. The Aetherium keeps the books of what the Imperium believes — and what it merely powers.`;
}

/** Dossier blurb for Flamen Aetheris (live values, no new mechanics). */
export function flamenAetherisBlurb(campaign: CampaignState): string {
  const g = aetherGridSnapshot(campaign);
  return `Flamen Aetheris keeps the coil at the Sanctuarium Aetheris: tender of the rings, the lamp-ribs and the ring pool, and reader of the grid. He asks no one to kneel — only to look at the current. Faith stands at ${g.faith}/100 (${g.faithTierLabel}), dominance at ${g.dominance}%, the grid reads ${g.gridCharge} of ${g.capacity} charged, and ${g.aetherCores} Aether cores sit in reserve.`;
}

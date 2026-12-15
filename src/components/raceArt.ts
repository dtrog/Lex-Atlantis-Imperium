import type { RaceConditionId, RaceHazardKind, RaceInterventionKind } from '../game/types';
import type { CursusHilarityBandId } from '../game/cursusChampionship';

/** Wave 40 — pure, dependency-free art constants shared by DOM and 3D. */

export interface HilarityBandArt {
  label: string;
  colour: string;
  energyAdd: number;
}

/** Display words for the live-Hilarity bands (engine ids stay cold/chuckling/roaring/hysterical). */
export const HILARITY_BAND_ART: Record<CursusHilarityBandId, HilarityBandArt> = {
  cold: { label: 'Stony', colour: '#A39887', energyAdd: 0 },
  chuckling: { label: 'Tittering', colour: '#B778D6', energyAdd: 0.08 },
  roaring: { label: 'Howling', colour: '#E6C7F5', energyAdd: 0.14 },
  hysterical: { label: 'Hysterical', colour: '#F08E8E', energyAdd: 0.18 },
};

export const HILARITY_BAND_ORDER: CursusHilarityBandId[] = ['cold', 'chuckling', 'roaring', 'hysterical'];

export const HILARITY_RAMP = 'linear-gradient(90deg,#7A5FA8 0%,#B778D6 35%,#E6C7F5 68%,#F08E8E 100%)';

export type MomentumArtId = 'cold' | 'warming' | 'roaring' | 'frenzied';

export const MOMENTUM_ART: Record<MomentumArtId, { colour: string; glow: string }> = {
  cold: { colour: '#7FA6C9', glow: 'rgba(127,166,201,0.25)' },
  warming: { colour: '#D4A44A', glow: 'rgba(212,164,74,0.25)' },
  roaring: { colour: '#E8703A', glow: 'rgba(232,112,58,0.32)' },
  frenzied: { colour: '#FFF1C2', glow: 'rgba(240,142,142,0.55)' },
};

export interface ConditionArt {
  chip: string;
  colour: string;
  border: string;
  tint: string;
}

export const CONDITION_ART: Record<RaceConditionId, ConditionArt> = {
  clear: { chip: 'No hilarity bonus', colour: '#8B7B63', border: '#3B322B', tint: '#473A2B' },
  mud: { chip: 'Applause ×1.25', colour: '#E6C7F5', border: '#B778D6', tint: '#4A3B33' },
  heat: { chip: 'Cruelty ×1.25', colour: '#FFD0A4', border: '#8C2F36', tint: '#5A2E1E' },
  night: { chip: 'Schemes ×1.5', colour: '#8FD3FF', border: '#3A5F8C', tint: '#2B3A55' },
};

const HAZARD_KINDS = new Set<string>(['hellhound', 'mauling_beast', 'breeding_beast', 'angry_spouse', 'ravens', 'cannibals']);

/** Whether the active condition boosts this act family (drives the ▴ pip on buttons). */
export function isHilarityBoosted(condition: RaceConditionId, kind: RaceInterventionKind | RaceHazardKind): boolean {
  const k = String(kind);
  if (condition === 'mud') return HAZARD_KINDS.has(k) || ['beat', 'humiliate', 'enter_track', 'decapitate', 'familicide'].includes(k);
  if (condition === 'heat') return HAZARD_KINDS.has(k) || ['decapitate', 'familicide'].includes(k);
  if (condition === 'night') return k.startsWith('dose_') || k.startsWith('sabotage_');
  return false;
}

/**
 * Wave 40 (43b §4.1) — the single crowd-energy scalar: base 0.12 + 0.50·momentum
 * + 0.30·hilarity + the live band add, clamped 0..1 and damped under reduced motion.
 */
export function raceCrowdEnergy(hilarity: number, momentum: number, reducedMotion = false): number {
  const h = Number.isFinite(hilarity) ? Math.min(100, Math.max(0, hilarity)) : 0;
  const m = Number.isFinite(momentum) ? Math.min(100, Math.max(0, momentum)) : 0;
  const base = 0.12 + 0.5 * (m / 100) + 0.3 * (h / 100);
  const add = h < 25 ? 0 : h < 50 ? 0.08 : h < 75 ? 0.14 : 0.18;
  const e = Math.min(1, base + add);
  return reducedMotion ? Math.min(0.35, 0.18 + e * 0.2) : e;
}

/** Camera offsets from stage.finishX (43b §7.2). */
export const FINISH_CAM = { pos: [7.5, 6.4, 16.5] as [number, number, number], target: [4.5, 1.6, 0] as [number, number, number] };
export const CEREMONY_CAM = { pos: [9.0, 4.4, 13.5] as [number, number, number], target: [3.6, 2.1, 0] as [number, number, number] };

export function roundPlaceLabel(place: number | null | undefined): string {
  if (place === 1) return '1st';
  if (place === 2) return '2nd';
  if (place === 3) return '3rd';
  if (place === 4) return '4th';
  if (place === 5) return '5th';
  return 'DNF';
}

export function momentumArtId(id: string): MomentumArtId {
  if (id === 'warming' || id === 'roaring' || id === 'frenzied') return id;
  return 'cold';
}

export const CURSUS_GOLD = '#D4A44A';
export const CURSUS_CREAM = '#F5DBA0';
export const CURSUS_LILAC = '#E6C7F5';

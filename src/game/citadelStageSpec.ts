// Wave 118 — seat-06 (art director): the citadel stage look spec.
//
// Wave 116/117 staged both schools in private full-screen rooms with their own
// renderer and locked camera (src/components/MadchenStrikeCinematic3D.tsx:314,
// src/components/Zersetzung3D.tsx:344). Wave 118 replays the deed in the world
// viewport the player already walks. This module is the pure look layer
// seat-08's worldStageDirector.ts reads: where a stage is set in the citadel,
// the arena's camera grammar re-aimed at that site and bounded to the
// citadel, the world-light snapshot and its dim/restore, and the two school
// palettes.
//
// No THREE, no React, no DOM: data and arithmetic only.

import { SOVEREIGN_BOUNDS } from '../components/world3d/worldSimulators';
import { JUNGEN_PALETTE } from './jungenPalette';
import { MADCHEN_YARD_LABEL, MADCHEN_YARD_SITE } from './madchenYardStory';

export type CitadelStageSchool = 'madchen' | 'jungen';

export type CitadelStageVec3 = [number, number, number];

/**
 * The camera grammar is the arena finisher's, re-measured for a citadel lane,
 * not invented for this wave:
 * — establish: VERDICT_CAMERA.establish, 44° / 5.6 m / 0.5 m rise
 *   (src/game/arenaVerdictCamera.ts:150-167); 44° is also the world camera's
 *   own fov (ImperiumWorld3DView.tsx:1655), so the first frame does not jump;
 * — strike: the finisher push-in on the 1.2 s held breath — 4.4 m standoff,
 *   eye 1.45 m above a 0.95 m target (0.55 m for a beast), 38° fov, 0.4
 *   slow-motion (CombatArena3D.tsx:2334-2349, :578-580).
 */
export const CITADEL_STAGE_CAMERA = {
  establish: { distance: 5.6, rise: 0.5, fovDeg: 44 },
  strike: { distance: 4.4, rise: 1.45, fovDeg: 38 },
  /** Target eye line — citizen and slave stand at 0.95, beast and pet at 0.55. */
  targetHeight: 0.95,
  beastTargetHeight: 0.55,
  /** The held breath after the blow (FINISHER_HOLD_MS, CombatArena3D.tsx:578). */
  holdMs: 1200,
  /** World-clock scale during the hold (FINISHER_SLOWMO, CombatArena3D.tsx:580). */
  slowmo: 0.4,
  /** Art guard: the lens never dips below this above the y = 0 ground plane. */
  floorClearance: 0.6,
  /** Ceiling: the overview landmark's eye line (ImperiumWorld3DView.tsx:468). */
  ceiling: 26,
} as const;

/**
 * The lens may leave the walk rectangle by at most one push-in standoff —
 * enough for a camera 4.4 m south of the Training Yard (z 11.9 + 4.4 = 16.3,
 * past the walk rectangle's z 14) to stand over the shore, and no further.
 * The walk rectangle is SOVEREIGN_BOUNDS (worldSimulators.ts:226-233).
 */
export const CITADEL_STAGE_CAMERA_BOUNDS = {
  minX: SOVEREIGN_BOUNDS.minX - CITADEL_STAGE_CAMERA.strike.distance,
  maxX: SOVEREIGN_BOUNDS.maxX + CITADEL_STAGE_CAMERA.strike.distance,
  minZ: SOVEREIGN_BOUNDS.minZ - CITADEL_STAGE_CAMERA.strike.distance,
  maxZ: SOVEREIGN_BOUNDS.maxZ + CITADEL_STAGE_CAMERA.strike.distance,
  minY: CITADEL_STAGE_CAMERA.floorClearance,
  maxY: CITADEL_STAGE_CAMERA.ceiling,
} as const;

/**
 * The one building keep-out the world states as a circle: the Amphitheatre
 * wall is 4.92 m around (10.2, 6.2) (ImperiumWorld3DView.tsx:515-518).
 */
export const CITADEL_AMPHITHEATRE_KEEPOUT = { x: 10.2, z: 6.2, radius: 4.92 } as const;

/** ASYLUM_ISLE_POS (ImperiumWorld3DView.tsx:505); the panopticon court is centred on it. */
export const CITADEL_ASYLUM_ISLE = { x: 21.5, z: 2.0 } as const;

export const CITADEL_STAGE_SITE_IDS = ['madchen_yard', 'jungen_umbra', 'asylum_cell'] as const;

export type CitadelStageSiteId = (typeof CITADEL_STAGE_SITE_IDS)[number];

export interface CitadelStageSite {
  readonly id: CitadelStageSiteId;
  readonly school: CitadelStageSchool;
  readonly act: 'madchen_strike' | 'jungen_zersetzung' | 'jungen_torture';
  readonly label: string;
  readonly x: number;
  readonly z: number;
  /** The world entity the stage is anchored to (ImperiumWorld3DView.tsx:1152, :1192, :967). */
  readonly anchorEntityId: string;
  /** Azimuth in radians of the camera around the mark: atan2(dx, dz), 0 = due south. */
  readonly defaultAzimuthRad: number;
}

const ASYLUM_CELL_OFFSET_M = 1.7;
const ASYLUM_CELL_AZIMUTH_RAD = -0.45;
const round3 = (value: number): number => Math.round(value * 1000) / 1000;

/**
 * Where the three stages stand.
 * — madchen_yard: the Training Yard (MADCHEN_YARD_SITE, madchenYardStory.ts:39-44),
 *   the yard the Vanguard and Drillmaster Vibia already hold (:1152, :1164, :1176);
 * — jungen_umbra: the Umbra's shadow post (JUNGEN_UMBRA_SITE, ImperiumWorld3DView.tsx:520);
 * — asylum_cell: the panopticon court floor on Asylum Isle, 1.7 m south-west of the
 *   Speculum pedestal — between the pedestal (0.82 m base) and the watch ring
 *   (2.3 m), inside the court floor (3.55 m) and the isle walk mask (4.8 m).
 *   The citadel has no cell-interior mesh; the Asylum is the ward the Junge's
 *   husks are sent to (doctrine/atlantis-jungen.md:34, :82, :110), so the graded
 *   torture act is heard there, under the ring of watching holo-eyes
 *   (ImperiumWorld3DView.tsx:3572-3614).
 */
export const CITADEL_STAGE_SITES: Record<CitadelStageSiteId, CitadelStageSite> = {
  madchen_yard: {
    id: 'madchen_yard',
    school: 'madchen',
    act: 'madchen_strike',
    label: MADCHEN_YARD_LABEL,
    x: MADCHEN_YARD_SITE.x,
    z: MADCHEN_YARD_SITE.z,
    anchorEntityId: 'entity_madchen_yard',
    defaultAzimuthRad: -0.35,
  },
  jungen_umbra: {
    id: 'jungen_umbra',
    school: 'jungen',
    act: 'jungen_zersetzung',
    label: 'Junge Umbra · Shadow Post',
    x: 9.78,
    z: 11.8,
    anchorEntityId: 'entity_jungen_umbra',
    defaultAzimuthRad: 0.9,
  },
  asylum_cell: {
    id: 'asylum_cell',
    school: 'jungen',
    act: 'jungen_torture',
    label: 'Asylum Isle · Panopticon Cell',
    x: round3(CITADEL_ASYLUM_ISLE.x + Math.sin(ASYLUM_CELL_AZIMUTH_RAD) * ASYLUM_CELL_OFFSET_M),
    z: round3(CITADEL_ASYLUM_ISLE.z + Math.cos(ASYLUM_CELL_AZIMUTH_RAD) * ASYLUM_CELL_OFFSET_M),
    anchorEntityId: 'entity_asylum',
    defaultAzimuthRad: ASYLUM_CELL_AZIMUTH_RAD,
  },
};

export interface CitadelStageFramingOptions {
  /** The walked camera's azimuth around the site (citadelStageAzimuth). */
  readonly azimuthRad?: number;
  /** 0.95 for citizen / slave, 0.55 for beast / pet. Defaults to targetHeight. */
  readonly targetHeight?: number;
}

export interface CitadelStagePose {
  position: CitadelStageVec3;
  target: CitadelStageVec3;
  fovDeg: number;
}

export interface CitadelStageFraming {
  readonly siteId: CitadelStageSiteId;
  readonly school: CitadelStageSchool;
  /** The azimuth actually used (may be the site default after a fallback). */
  readonly azimuthRad: number;
  /** True when the walk azimuth was refused and the site default was used. */
  readonly usedDefaultAzimuth: boolean;
  readonly establish: CitadelStagePose;
  readonly strike: CitadelStagePose;
}

interface CitadelShot {
  readonly distance: number;
  readonly rise: number;
  readonly fovDeg: number;
}

function rawPose(
  x: number,
  z: number,
  azimuthRad: number,
  targetHeight: number,
  shot: CitadelShot,
): CitadelStagePose {
  return {
    position: [
      x + Math.sin(azimuthRad) * shot.distance,
      targetHeight + shot.rise,
      z + Math.cos(azimuthRad) * shot.distance,
    ],
    target: [x, targetHeight, z],
    fovDeg: shot.fovDeg,
  };
}

function insideAmphitheatre(position: readonly [number, number, number]): boolean {
  const dx = position[0] - CITADEL_AMPHITHEATRE_KEEPOUT.x;
  const dz = position[2] - CITADEL_AMPHITHEATRE_KEEPOUT.z;
  return dx * dx + dz * dz <= CITADEL_AMPHITHEATRE_KEEPOUT.radius * CITADEL_AMPHITHEATRE_KEEPOUT.radius;
}

/** Clamp a camera position into CITADEL_STAGE_CAMERA_BOUNDS; returns a fresh tuple. */
export function clampCitadelStageCamera(
  position: readonly [number, number, number],
): CitadelStageVec3 {
  const b = CITADEL_STAGE_CAMERA_BOUNDS;
  return [
    Math.min(Math.max(position[0], b.minX), b.maxX),
    Math.min(Math.max(position[1], b.minY), b.maxY),
    Math.min(Math.max(position[2], b.minZ), b.maxZ),
  ];
}

export function isCitadelStageCameraInBounds(
  position: readonly [number, number, number],
): boolean {
  const b = CITADEL_STAGE_CAMERA_BOUNDS;
  return (
    position[0] >= b.minX && position[0] <= b.maxX &&
    position[1] >= b.minY && position[1] <= b.maxY &&
    position[2] >= b.minZ && position[2] <= b.maxZ
  );
}

/** In bounds and outside the Amphitheatre wall — a camera that will not clip the world. */
export function isCitadelStageCameraClear(
  position: readonly [number, number, number],
): boolean {
  return isCitadelStageCameraInBounds(position) && !insideAmphitheatre(position);
}

/**
 * The walked camera's azimuth around the stage point, in the convention of
 * CITADEL_STAGE_SITES[id].defaultAzimuthRad: atan2(dx, dz); 0 = due south.
 */
export function citadelStageAzimuth(
  cameraPosition: readonly [number, number, number],
  target: { x: number; z: number },
): number {
  return Math.atan2(cameraPosition[0] - target.x, cameraPosition[2] - target.z);
}

/**
 * The two poses the stage travels through: establish, then the strike push-in.
 * The arena keeps the walked azimuth so the push-in reads as a dolly, not a
 * cut (CombatArena3D.tsx:2339-2343); this does too whenever that azimuth
 * lands both poses outside the Amphitheatre wall. If it does not, the site's
 * authored default azimuth is used instead and usedDefaultAzimuth is true.
 */
export function citadelStageFraming(
  siteId: CitadelStageSiteId,
  options: CitadelStageFramingOptions = {},
): CitadelStageFraming {
  const site = CITADEL_STAGE_SITES[siteId];
  const targetHeight = options.targetHeight ?? CITADEL_STAGE_CAMERA.targetHeight;
  const requested =
    options.azimuthRad !== undefined && Number.isFinite(options.azimuthRad)
      ? options.azimuthRad
      : undefined;
  let azimuthRad = requested ?? site.defaultAzimuthRad;
  let usedDefaultAzimuth = requested === undefined;
  if (requested !== undefined) {
    const probeStrike = rawPose(site.x, site.z, requested, targetHeight, CITADEL_STAGE_CAMERA.strike);
    const probeEstablish = rawPose(site.x, site.z, requested, targetHeight, CITADEL_STAGE_CAMERA.establish);
    if (insideAmphitheatre(probeStrike.position) || insideAmphitheatre(probeEstablish.position)) {
      azimuthRad = site.defaultAzimuthRad;
      usedDefaultAzimuth = true;
    }
  }
  const establish = rawPose(site.x, site.z, azimuthRad, targetHeight, CITADEL_STAGE_CAMERA.establish);
  const strike = rawPose(site.x, site.z, azimuthRad, targetHeight, CITADEL_STAGE_CAMERA.strike);
  establish.position = clampCitadelStageCamera(establish.position);
  strike.position = clampCitadelStageCamera(strike.position);
  return {
    siteId,
    school: site.school,
    azimuthRad,
    usedDefaultAzimuth,
    establish,
    strike,
  };
}

/**
 * A snapshot of every world-lighting value the stage touches. Read them from
 * the live scene at stage request (ImperiumWorld3DView.tsx:1628-1705):
 * renderer.toneMappingExposure, sunLight.intensity, the HemisphereLight's
 * intensity, scene.environmentIntensity, scene.fog.density, the fog colour
 * hex, the scene.background hex, and the ten point-light intensities — the
 * cyan holo (:1689-1691) plus the nine ambient pulse lights (:1696, :1701,
 * :1705, :3984, :4822, :4826, :5692, :5696, :6293), in that order
 * (index 0 = holoPoint, 1..9 = ambientPulseLights in insertion order). The
 * Asylum's static glow (asylumGlow, :3684, 2.0) is deliberately outside this
 * snapshot: leave it as the Asylum's own lamp during a stage.
 */
export interface CitadelStageLightingSnapshot {
  exposure: number;
  sunIntensity: number;
  hemisphereIntensity: number;
  fogDensity: number;
  fogColorHex: string;
  backgroundColorHex: string;
  environmentIntensity: number;
  pointLightIntensities: number[];
}

/**
 * The desktop-GL baseline those fields hold in the Wave 118 world before a
 * stage — a fixture for tests and a fallback only. Snapshot the live values
 * at runtime; never dim from this constant while a scene is running.
 */
export const CITADEL_WORLD_LIGHTING_BASE: CitadelStageLightingSnapshot = {
  exposure: 1.18,
  sunIntensity: 2.35,
  hemisphereIntensity: 1.15,
  fogDensity: 0.012,
  fogColorHex: '#0b1220',
  backgroundColorHex: '#0b1220',
  environmentIntensity: 0.5,
  pointLightIntensities: [2.8, 2.2, 2.6, 2.2, 2.4, 2.2, 1.8, 1.9, 1.5, 2.4],
};

export interface CitadelStagePalette {
  /** The act's own light: Mädchen crimson, Junge thread-teal. */
  readonly accentHex: string;
  /** The second light on the silhouette: Mädchen rim, Junge thread-violet. */
  readonly secondaryHex: string;
  /** The stage floor / background tone. */
  readonly groundHex: string;
  /** The stage fog tone. */
  readonly hazeHex: string;
  /** The name / receipt gold. */
  readonly goldHex: string;
  /** The deepest vignette. */
  readonly shadowHex: string;
}

/**
 * The two stage palettes. Mädchen: the crimson strike room's own literals
 * (MadchenStrikeCinematic3D.tsx:311, :124-128, :140, :154, :330; the panel
 * ground SchoolStrikePanel.tsx:147). Jungen: jungenPalette.ts only —
 * threadTeal, threadViolet, basalt, ink, speaker, soot (jungenPalette.ts:14-33).
 * psychiatristCyan is the doctor's lamp, not a Junge surface (:29-30), and
 * brassAlly is an ally's colour (:31-32); neither is used here.
 */
export const CITADEL_STAGE_PALETTE: Record<CitadelStageSchool, CitadelStagePalette> = {
  madchen: {
    accentHex: '#e05b4e',
    secondaryHex: '#b93b46',
    groundHex: '#0c0a11',
    hazeHex: '#2a1230',
    goldHex: '#f5dba0',
    shadowHex: '#130f16',
  },
  jungen: {
    accentHex: JUNGEN_PALETTE.threadTeal,
    secondaryHex: JUNGEN_PALETTE.threadViolet,
    groundHex: JUNGEN_PALETTE.basalt,
    hazeHex: JUNGEN_PALETTE.ink,
    goldHex: JUNGEN_PALETTE.speaker,
    shadowHex: JUNGEN_PALETTE.soot,
  },
};

export interface CitadelStageLightRig {
  /** scene.background during the stage (the school's ground tone). */
  readonly backgroundHex: string;
  /** scene.fog colour during the stage (the school's haze tone). */
  readonly fogColorHex: string;
  /** Multiplier on the snapshotted fog density. */
  readonly fogDensityScale: number;
  /** renderer.toneMappingExposure during the stage — the arena's own 1.44 (CombatArena3D.tsx:2449). */
  readonly exposure: number;
  readonly sunScale: number;
  readonly hemisphereScale: number;
  readonly environmentScale: number;
  readonly pointLightScale: number;
}

/**
 * The held-beat light: the world goes dark the way the arena does (exposure
 * 1.44 with the key dimmed), without switching scene. Mädchen burn warmer and
 * shallower (the yard, the strike room's crimson); Jungen go deeper (the
 * shadow tier's basalt/ink).
 */
export const CITADEL_STAGE_LIGHTING: Record<CitadelStageSchool, CitadelStageLightRig> = {
  madchen: {
    backgroundHex: CITADEL_STAGE_PALETTE.madchen.groundHex,
    fogColorHex: CITADEL_STAGE_PALETTE.madchen.hazeHex,
    fogDensityScale: 1.75,
    exposure: 1.44,
    sunScale: 0.28,
    hemisphereScale: 0.45,
    environmentScale: 0.4,
    pointLightScale: 0.42,
  },
  jungen: {
    backgroundHex: CITADEL_STAGE_PALETTE.jungen.groundHex,
    fogColorHex: CITADEL_STAGE_PALETTE.jungen.hazeHex,
    fogDensityScale: 2.0,
    exposure: 1.44,
    sunScale: 0.2,
    hemisphereScale: 0.38,
    environmentScale: 0.3,
    pointLightScale: 0.32,
  },
};

/**
 * snapshot → the values to write while the stage is held. Pure: the snapshot
 * is not touched. Always dim from the saved snapshot, never from the current
 * scene (which already holds the previous dim).
 */
export function dimCitadelLighting(
  saved: CitadelStageLightingSnapshot,
  school: CitadelStageSchool,
): CitadelStageLightingSnapshot {
  const rig = CITADEL_STAGE_LIGHTING[school];
  return {
    exposure: rig.exposure,
    sunIntensity: saved.sunIntensity * rig.sunScale,
    hemisphereIntensity: saved.hemisphereIntensity * rig.hemisphereScale,
    fogDensity: saved.fogDensity * rig.fogDensityScale,
    fogColorHex: rig.fogColorHex,
    backgroundColorHex: rig.backgroundHex,
    environmentIntensity: saved.environmentIntensity * rig.environmentScale,
    pointLightIntensities: saved.pointLightIntensities.map((value) => value * rig.pointLightScale),
  };
}

/** snapshot → a fresh copy of exactly the values that were read. Write these back on the restore beat. */
export function restoreCitadelLighting(
  saved: CitadelStageLightingSnapshot,
): CitadelStageLightingSnapshot {
  return { ...saved, pointLightIntensities: [...saved.pointLightIntensities] };
}

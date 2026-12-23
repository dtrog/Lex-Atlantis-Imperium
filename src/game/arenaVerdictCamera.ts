/**
 * Wave two — "the house answers the verdict": the geometry of the verdict
 * camera used for the fatality / humiliation cinematics.
 *
 * Doctrine: in the Lex Atlantis arena a verdict is a public act performed
 * before the city. The old establish shot (4.15 m beside the pair, eye 2.25 m,
 * fov 36°) and the death-blow push-in (3.15 m, eye 2.0 m, fov 33°) both kept
 * the horizon above the top of the frame (top edge +2.05° and −0.80°): the
 * cavea existed in the world but never in the shot. The tiers answered a
 * verdict the player could not see.
 *
 * The rig below turns the camera back toward the house: a wider, lower
 * establish shot and a strike shot that both keep the top edge of the
 * frustum above the horizon, while the lens never leaves the sand
 * (horizontal radius ≤ SAND_RADIUS 9.6 m − 1.0 m = 8.6 m from the arena
 * centre). When the pair stands near the wall the preferred side-on offset
 * would leave the bowl, so the offset is swung toward the arena centre until
 * it fits; for long line-ups the shot backs off (and, at the bowl limit,
 * widens) just enough to keep the end actors inside the frame.
 *
 * Pure math, no THREE import: the contract is unit-testable without WebGL and
 * CombatArena3D.tsx feeds the returned numbers straight into the camera and
 * the OrbitControls target.
 */

export interface VerdictCameraInput {
  /** Midpoint (world XZ) between the attacker and the last fallen opponent. */
  midX: number;
  midZ: number;
  /** Unit XZ direction attacker → last victim (the line-up axis). */
  dirX: number;
  dirZ: number;
  /** Unit XZ direction perpendicular to the line-up, pointing to the preferred camera side. */
  sideX: number;
  sideZ: number;
  /** Target height of the pair (1.05 m standing fighter, 0.95 m beast). */
  midHeight: number;
  /** Number of fallen opponents beyond the first (cineVictims.length − 1). */
  lineupSpread: number;
  /** Viewport aspect (camera.aspect). Clamped to [minAspect, maxAspect]. */
  aspect?: number;
}

export interface VerdictCameraVec3 {
  x: number;
  y: number;
  z: number;
}

export interface VerdictCameraShot {
  pos: VerdictCameraVec3;
  target: VerdictCameraVec3;
  fovDeg: number;
  /** Horizontal camera-to-target distance (m). */
  horizontalDistance: number;
  /** Horizontal distance of the lens from the arena centre (m). */
  horizontalRadius: number;
  /** How far (deg) the preferred side offset had to swing toward the arena centre to stay on the sand. */
  rotatedInwardDeg: number;
  /** Elevation above the horizon of the top edge of the vertical frustum (deg). */
  topFrustumClearanceDeg: number;
  /** Worst horizontal frame fraction over every actor torso corner (≤ 1 is inside the frame). */
  worstActorFrameFraction: number;
}

export interface VerdictCameraPlan {
  mid: { x: number; z: number };
  midHeight: number;
  lineupSpread: number;
  halfSpan: number;
  aspect: number;
  establish: VerdictCameraShot;
  strike: VerdictCameraShot;
  /** Lowest top-frustum clearance (deg) sampled along the establish → strike lerp. */
  pathMinClearanceDeg: number;
  /** t in [0,1] where pathMinClearanceDeg was sampled. */
  pathMinAt: number;
}

const DEG = 180 / Math.PI;
const RAD = Math.PI / 180;

/** Attacker stands 1.6 m from the first victim; each further victim 1.55 m apart (CombatArena3D.tsx). */
export const VERDICT_LINEUP = { attackerLead: 1.6, victimSpacing: 1.55 } as const;

export const VERDICT_CAMERA = {
  /** SAND_RADIUS (arenaEnvironment.ts) is 9.6 m; keep one metre of sand in front of the podium wall. */
  maxHorizontalRadius: 8.6,
  minEstablishClearanceDeg: 14,
  minStrikeClearanceDeg: 4,
  /** Half a torso either side of an actor's root. */
  bodyMargin: 0.45,
  /** Actors' torso corners may sit at most this share of the half-width of the frame. */
  frameShare: 0.92,
  /** Aspect is clamped so a degenerate viewport cannot drive the lens. */
  minAspect: 1.2,
  maxAspect: 2.4,
  maxFovDeg: 90,
  establish: { fovDeg: 44, rise: 0.5, targetRise: 0, baseDistance: 5.6, spreadGain: 0.9 },
  strike: { fovDeg: 36, rise: 0.3, targetRise: -0.04, baseDistance: 3.9, spreadGain: 0.9 },
  /** Half the attacker-to-last-victim span for a single victim (1.6 m / 2). */
  baseHalfSpan: VERDICT_LINEUP.attackerLead / 2,
} as const;

/** Offsets (m, along the attacker → victim axis) of every actor in the verdict line-up, relative to its midpoint. */
export function verdictLineupOffsets(lineupSpread: number): number[] {
  const spread = Math.max(0, Math.floor(lineupSpread));
  const halfSpan = (VERDICT_LINEUP.attackerLead + VERDICT_LINEUP.victimSpacing * spread) / 2;
  const offsets = [-halfSpan];
  for (let i = 0; i <= spread; i += 1) offsets.push(-halfSpan + VERDICT_LINEUP.attackerLead + VERDICT_LINEUP.victimSpacing * i);
  return offsets;
}

/**
 * Elevation above the horizon of the top edge of the vertical field of view:
 * the camera pitches down by atan(rise / distance) toward the target and the
 * top of the frustum sits fov / 2 above the view axis. Positive means the
 * frame reaches above the horizon (where the cavea sits); negative means the
 * whole background is sand and podium wall.
 */
export function topFrustumClearanceDeg(fovDeg: number, rise: number, horizontalDistance: number): number {
  if (!(horizontalDistance > 1e-6)) return -90;
  return fovDeg / 2 - Math.atan2(rise, horizontalDistance) * DEG;
}

/** Measure a concrete camera state (also used for live DOM diagnostics). */
export function measureVerdictCamera(
  pos: VerdictCameraVec3,
  target: VerdictCameraVec3,
  fovDeg: number,
): { horizontalDistance: number; horizontalRadius: number; topFrustumClearanceDeg: number } {
  const horizontalDistance = Math.hypot(pos.x - target.x, pos.z - target.z);
  return {
    horizontalDistance,
    horizontalRadius: Math.hypot(pos.x, pos.z),
    topFrustumClearanceDeg: topFrustumClearanceDeg(fovDeg, pos.y - target.y, horizontalDistance),
  };
}

/**
 * Horizontal frame fraction of a world point: 0 at the view axis, 1 at the edge
 * of the horizontal field of view. Values > 1 are outside the frame.
 */
export function horizontalFrameFraction(
  pos: VerdictCameraVec3,
  target: VerdictCameraVec3,
  fovDeg: number,
  aspect: number,
  pointX: number,
  pointZ: number,
): number {
  const fx = target.x - pos.x;
  const fz = target.z - pos.z;
  const flen = Math.hypot(fx, fz) || 1;
  const ax = pointX - pos.x;
  const az = pointZ - pos.z;
  const along = (ax * fx + az * fz) / flen;
  const lateral = Math.abs(ax * fz - az * fx) / flen;
  if (along <= 0) return Infinity;
  const tanHalfH = Math.tan((fovDeg / 2) * RAD) * aspect;
  return lateral / (along * tanHalfH);
}

interface ShotSpec { readonly fovDeg: number; readonly rise: number; readonly targetRise: number; readonly baseDistance: number; readonly spreadGain: number }

/**
 * Place the lens `distance` from mid along the preferred side offset, swinging
 * the offset toward the arena centre only when the preferred spot would leave
 * the disc of radius maxRadius. Keeps the requested distance exactly; the
 * chord of the disc always contains a solution for mid inside the bowl.
 */
function placeOnSand(
  midX: number,
  midZ: number,
  sideX: number,
  sideZ: number,
  distance: number,
  maxRadius: number,
): { x: number; z: number; rotatedDeg: number } {
  const sideLen = Math.hypot(sideX, sideZ) || 1;
  const ux = sideX / sideLen;
  const uz = sideZ / sideLen;
  const r = Math.hypot(midX, midZ);
  const candidate = { x: midX + ux * distance, z: midZ + uz * distance };
  if (Math.hypot(candidate.x, candidate.z) <= maxRadius + 1e-9 || r < 1e-9) {
    return { ...candidate, rotatedDeg: 0 };
  }
  // inward unit direction (toward the arena centre)
  const ix = -midX / r;
  const iz = -midZ / r;
  // |mid + d·u|² ≤ R²  ⇔  cos(angle(u, inward)) ≥ (r² + d² − R²) / (2 r d)
  const cosMax = (r * r + distance * distance - maxRadius * maxRadius) / (2 * r * distance);
  const cos0 = ux * ix + uz * iz;
  if (cos0 >= cosMax) return { ...candidate, rotatedDeg: 0 };
  const psi0 = Math.acos(Math.max(-1, Math.min(1, cos0)));
  const psiMax = Math.acos(Math.max(-1, Math.min(1, cosMax)));
  const delta = psi0 - psiMax; // rotate toward the inward direction
  let wx = ix - ux * cos0;
  let wz = iz - uz * cos0;
  const wlen = Math.hypot(wx, wz);
  if (wlen < 1e-12) {
    // The preferred side points straight out through the wall: both in-plane
    // perpendiculars are equally 'toward the centre', take either one.
    wx = -uz;
    wz = ux;
  } else {
    wx /= wlen;
    wz /= wlen;
  }
  const c = Math.cos(delta);
  const s = Math.sin(delta);
  const vx = ux * c + wx * s;
  const vz = uz * c + wz * s;
  const x = midX + vx * distance;
  const z = midZ + vz * distance;
  // Guard the last floating-point ulp: never report a lens a hair outside the sand limit.
  const placedRadius = Math.hypot(x, z);
  if (placedRadius > maxRadius) {
    const k = (maxRadius * (1 - 1e-12)) / placedRadius;
    return { x: x * k, z: z * k, rotatedDeg: delta * DEG };
  }
  return { x, z, rotatedDeg: delta * DEG };
}

function worstActorFrameFraction(
  placed: { x: number; z: number },
  target: VerdictCameraVec3,
  fovDeg: number,
  aspect: number,
  input: VerdictCameraInput,
  offsets: number[],
): number {
  const fx = target.x - placed.x;
  const fz = target.z - placed.z;
  const flen = Math.hypot(fx, fz) || 1;
  const lateralX = -fz / flen;
  const lateralZ = fx / flen;
  const pos = { x: placed.x, y: target.y, z: placed.z };
  let worst = 0;
  for (const offset of offsets) {
    const cx = input.midX + input.dirX * offset;
    const cz = input.midZ + input.dirZ * offset;
    for (const side of [-VERDICT_CAMERA.bodyMargin, VERDICT_CAMERA.bodyMargin]) {
      const f = horizontalFrameFraction(pos, target, fovDeg, aspect, cx + lateralX * side, cz + lateralZ * side);
      if (f > worst) worst = f;
    }
  }
  return worst;
}

function buildShot(
  spec: ShotSpec,
  input: VerdictCameraInput,
  aspect: number,
  halfSpan: number,
  offsets: number[],
): VerdictCameraShot {
  const targetY = input.midHeight + spec.targetRise;
  const camY = targetY + spec.rise;
  const target: VerdictCameraVec3 = { x: input.midX, y: targetY, z: input.midZ };
  // Design distance: a wide establish for the single-victim base case, backing
  // off as the line-up lengthens. Then verify the *exact* projected torso
  // corners and only back off further (to the bowl limit) or widen the lens
  // when the geometry demands it — a rotated offset brings one end actor
  // closer to the lens than the centre distance alone suggests.
  let distance = Math.min(
    VERDICT_CAMERA.maxHorizontalRadius,
    spec.baseDistance + spec.spreadGain * Math.max(0, halfSpan - VERDICT_CAMERA.baseHalfSpan),
  );
  let fovDeg = spec.fovDeg;
  let placed = placeOnSand(input.midX, input.midZ, input.sideX, input.sideZ, distance, VERDICT_CAMERA.maxHorizontalRadius);
  let worst = worstActorFrameFraction(placed, target, fovDeg, aspect, input, offsets);
  for (let guard = 0; worst > VERDICT_CAMERA.frameShare + 1e-9 && guard < 600; guard += 1) {
    if (distance < VERDICT_CAMERA.maxHorizontalRadius - 1e-9) {
      distance = Math.min(VERDICT_CAMERA.maxHorizontalRadius, distance + 0.1);
      placed = placeOnSand(input.midX, input.midZ, input.sideX, input.sideZ, distance, VERDICT_CAMERA.maxHorizontalRadius);
    } else if (fovDeg < VERDICT_CAMERA.maxFovDeg) {
      // A wider lens at the same height only raises the top-frustum clearance.
      fovDeg = Math.min(VERDICT_CAMERA.maxFovDeg, fovDeg + 0.25);
    } else {
      break;
    }
    worst = worstActorFrameFraction(placed, target, fovDeg, aspect, input, offsets);
  }
  const pos: VerdictCameraVec3 = { x: placed.x, y: camY, z: placed.z };
  const measured = measureVerdictCamera(pos, target, fovDeg);
  return {
    pos,
    target,
    fovDeg,
    horizontalDistance: measured.horizontalDistance,
    horizontalRadius: measured.horizontalRadius,
    rotatedInwardDeg: placed.rotatedDeg,
    topFrustumClearanceDeg: measured.topFrustumClearanceDeg,
    worstActorFrameFraction: worst,
  };
}

/**
 * Plan the two verdict shots. `strike` is where the camera settles after the
 * contact beat; the render loop lerps position, target and fov from establish
 * to strike with one shared alpha, so the path is a straight interpolation of
 * all three and is sampled here for its worst top-frustum clearance.
 */
export function planVerdictCamera(input: VerdictCameraInput): VerdictCameraPlan {
  const spread = Math.max(0, Math.floor(input.lineupSpread));
  const halfSpan = (VERDICT_LINEUP.attackerLead + VERDICT_LINEUP.victimSpacing * spread) / 2;
  const rawAspect = Number.isFinite(input.aspect) ? (input.aspect as number) : 16 / 9;
  const aspect = Math.min(VERDICT_CAMERA.maxAspect, Math.max(VERDICT_CAMERA.minAspect, rawAspect));
  const offsets = verdictLineupOffsets(spread);
  const establish = buildShot(VERDICT_CAMERA.establish, input, aspect, halfSpan, offsets);
  const strike = buildShot(VERDICT_CAMERA.strike, input, aspect, halfSpan, offsets);

  let pathMinClearanceDeg = Infinity;
  let pathMinAt = 0;
  const steps = 64;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const pos = {
      x: establish.pos.x + (strike.pos.x - establish.pos.x) * t,
      y: establish.pos.y + (strike.pos.y - establish.pos.y) * t,
      z: establish.pos.z + (strike.pos.z - establish.pos.z) * t,
    };
    const target = {
      x: establish.target.x + (strike.target.x - establish.target.x) * t,
      y: establish.target.y + (strike.target.y - establish.target.y) * t,
      z: establish.target.z + (strike.target.z - establish.target.z) * t,
    };
    const fov = establish.fovDeg + (strike.fovDeg - establish.fovDeg) * t;
    const c = measureVerdictCamera(pos, target, fov).topFrustumClearanceDeg;
    if (c < pathMinClearanceDeg) {
      pathMinClearanceDeg = c;
      pathMinAt = t;
    }
  }

  return {
    mid: { x: input.midX, z: input.midZ },
    midHeight: input.midHeight,
    lineupSpread: spread,
    halfSpan,
    aspect,
    establish,
    strike,
    pathMinClearanceDeg,
    pathMinAt,
  };
}

/** True when the plan satisfies the verdict-camera contract (sand radius, both clearances, actor fit). */
export function verdictCameraPlanWithinLimits(plan: VerdictCameraPlan): boolean {
  return (
    plan.establish.horizontalRadius <= VERDICT_CAMERA.maxHorizontalRadius + 1e-6 &&
    plan.strike.horizontalRadius <= VERDICT_CAMERA.maxHorizontalRadius + 1e-6 &&
    plan.establish.topFrustumClearanceDeg >= VERDICT_CAMERA.minEstablishClearanceDeg &&
    plan.strike.topFrustumClearanceDeg >= VERDICT_CAMERA.minStrikeClearanceDeg &&
    plan.pathMinClearanceDeg >= VERDICT_CAMERA.minStrikeClearanceDeg &&
    plan.establish.worstActorFrameFraction <= VERDICT_CAMERA.frameShare + 1e-6 &&
    plan.strike.worstActorFrameFraction <= VERDICT_CAMERA.frameShare + 1e-6
  );
}

/** Compact DOM-safe diagnostic written to data-arena-verdict-camera while a verdict plays. */
export function describeVerdictCameraStage(stage: 'wind-up' | 'strike', pos: VerdictCameraVec3, target: VerdictCameraVec3, fovDeg: number): string {
  const m = measureVerdictCamera(pos, target, fovDeg);
  return JSON.stringify({
    stage,
    radius: Number(m.horizontalRadius.toFixed(2)),
    clearanceDeg: Number(m.topFrustumClearanceDeg.toFixed(2)),
    fov: Number(fovDeg.toFixed(1)),
  });
}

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
  /**
   * Wave 95 (W2-VERDICT-SAFE-FRAME-01) — opt-in poster-safe framing. When
   * present the planner lifts the lens/target together and, if needed, backs
   * off or widens so every supplied world point sits below the type band and
   * inside the side/bottom margins. Omitted ⇒ the legacy shot numbers are
   * returned bit-for-bit (pinned by the 5000-plan sweep).
   */
  poster?: VerdictPosterSpec;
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
  /** Vertical lift (m) added to both lens and target for the poster band (0 without a poster spec). */
  posterLiftM: number;
  /** Projected extents of the poster points at this shot, in [0,1] viewport shares (null without a poster spec). */
  posterExtent: VerdictPosterExtent | null;
}

/** Screen-space box of the sampled figure points, in viewport shares: x 0 = left, y 0 = top. */
export interface VerdictPosterExtent {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * W2-VERDICT-SAFE-FRAME-01 — the verdict poster contract. The wave-94 audit
 * measured the strike type stack reaching 334–371 px of a 900 px frame
 * (37–41%) while the attacker's raised arm/blade sat underneath it, and the
 * condemned body ran off the right edge. The band is therefore a hard
 * ceiling on the type block, and the camera keeps the sampled figures wholly
 * below it with a measurable gap.
 */
export interface VerdictPosterSpec {
  /** World points (m) sampled off the rendered figures; all must land inside the safe picture. */
  points: VerdictCameraVec3[];
  /** Share of the viewport height reserved at the top for the strike type stack (≤ 0.34). */
  topShare: number;
  /** Share reserved for the smaller wind-up card; defaults to topShare. */
  establishTopShare?: number;
  /** Share of viewport height kept clear between the band and the top-most figure point. */
  gapShare?: number;
  /** Share of viewport width kept clear at each side edge. */
  sideMarginShare?: number;
  /** Share of viewport height kept clear at the bottom edge. */
  bottomShare?: number;
}

/**
 * The shared poster contract consumed by CombatArena3D (camera + overlay) and
 * the unit tests. Shares are of the viewport; at the audited 1440×900 frame
 * 0.34 = 306 px, gap 0.02 = 18 px, side 0.04 = 57.6 px, bottom 0.04 = 36 px —
 * every one clears the 16 px safety margin with room to spare.
 */
export const VERDICT_POSTER = {
  /** Hard ceiling from the wave-94 audit: 34% of a 900 px frame = 306 px. */
  maxBandShare: 0.34,
  /** Reserved band per verdict kind; the JSX type stack is sized in vh to fit inside it. */
  bandShare: { fatality: 0.266, humiliation: 0.328 },
  /** The wind-up card is only the kicker + wind-up line. */
  establishTopShare: 0.2,
  gapShare: 0.02,
  sideMarginShare: 0.04,
  bottomShare: 0.04,
  /** Minimum clearance (px) required at the 1440×900 reference frame. */
  minMarginPx: 16,
  reference: { width: 1440, height: 900 },
} as const;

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

/**
 * Project one world point through the verdict camera (pinhole, vertical fov,
 * no roll, up = +Y). Returns viewport shares: x 0 = left edge, y 0 = top edge.
 * Null when the point is on or behind the lens plane.
 */
export function projectVerdictPoint(
  pos: VerdictCameraVec3,
  target: VerdictCameraVec3,
  fovDeg: number,
  aspect: number,
  point: VerdictCameraVec3,
): { x: number; y: number } | null {
  const fx = target.x - pos.x;
  const fy = target.y - pos.y;
  const fz = target.z - pos.z;
  const flen = Math.hypot(fx, fy, fz) || 1;
  const nfx = fx / flen;
  const nfy = fy / flen;
  const nfz = fz / flen;
  // right = normalize(forward × up), up = right × forward (matches THREE lookAt with up=+Y).
  let rx = nfy * 0 - nfz * 1;
  let ry = nfz * 0 - nfx * 0;
  let rz = nfx * 1 - nfy * 0;
  const rlen = Math.hypot(rx, ry, rz);
  if (rlen < 1e-9) {
    rx = 1;
    ry = 0;
    rz = 0;
  } else {
    rx /= rlen;
    ry /= rlen;
    rz /= rlen;
  }
  const ux = ry * nfz - rz * nfy;
  const uy = rz * nfx - rx * nfz;
  const uz = rx * nfy - ry * nfx;
  const vx = point.x - pos.x;
  const vy = point.y - pos.y;
  const vz = point.z - pos.z;
  const depth = vx * nfx + vy * nfy + vz * nfz;
  if (!(depth > 1e-6)) return null;
  const tanHalf = Math.tan((fovDeg / 2) * RAD);
  const ndcX = (vx * rx + vy * ry + vz * rz) / (depth * tanHalf * aspect);
  const ndcY = (vx * ux + vy * uy + vz * uz) / (depth * tanHalf);
  return { x: ndcX * 0.5 + 0.5, y: 1 - (ndcY * 0.5 + 0.5) };
}

/** Screen-space extent of every poster point; null when any point falls on/behind the lens. */
export function verdictPosterExtent(
  pos: VerdictCameraVec3,
  target: VerdictCameraVec3,
  fovDeg: number,
  aspect: number,
  points: VerdictCameraVec3[],
): VerdictPosterExtent | null {
  if (points.length === 0) return null;
  let left = Infinity;
  let right = -Infinity;
  let top = Infinity;
  let bottom = -Infinity;
  for (const point of points) {
    const p = projectVerdictPoint(pos, target, fovDeg, aspect, point);
    if (!p) return null;
    if (p.x < left) left = p.x;
    if (p.x > right) right = p.x;
    if (p.y < top) top = p.y;
    if (p.y > bottom) bottom = p.y;
  }
  return { left, right, top, bottom };
}

interface PosterTuning {
  topShare: number;
  gapShare: number;
  sideMarginShare: number;
  bottomShare: number;
}

function posterTuning(poster: VerdictPosterSpec, defaultTop: number): PosterTuning {
  return {
    topShare: Math.min(VERDICT_POSTER.maxBandShare, Math.max(0, defaultTop)),
    gapShare: Math.max(0, poster.gapShare ?? VERDICT_POSTER.gapShare),
    sideMarginShare: Math.max(0, poster.sideMarginShare ?? VERDICT_POSTER.sideMarginShare),
    bottomShare: Math.max(0, poster.bottomShare ?? VERDICT_POSTER.bottomShare),
  };
}

/**
 * Poster-safe shot: keep the legacy design distance/fov as the starting point,
 * then (1) bisect the vertical lift that lands the top-most figure point
 * exactly on band + gap (raising lens and target together leaves the view
 * direction — and therefore the top-frustum clearance — untouched), and
 * (2) if the rest of the figure then spills past the side/bottom margins,
 * back off toward the sand limit and only then widen up to `fovCeiling`.
 */
function fitPosterShot(
  placed: { x: number; z: number; rotatedDeg: number },
  distance: number,
  fovDeg: number,
  spec: ShotSpec,
  input: VerdictCameraInput,
  aspect: number,
  poster: VerdictPosterSpec,
  tuning: PosterTuning,
  fovCeiling: number,
): { placed: { x: number; z: number; rotatedDeg: number }; distance: number; fovDeg: number; lift: number; extent: VerdictPosterExtent | null } {
  const requiredTop = tuning.topShare + tuning.gapShare;
  const baseTargetY = input.midHeight + spec.targetRise;
  const maxLiftM = 9;
  let lift = 0;
  let extent: VerdictPosterExtent | null = null;
  const evalAt = (l: number): VerdictPosterExtent | null =>
    verdictPosterExtent(
      { x: placed.x, y: baseTargetY + spec.rise + l, z: placed.z },
      { x: input.midX, y: baseTargetY + l, z: input.midZ },
      fovDeg,
      aspect,
      poster.points,
    );
  for (let guard = 0; guard < 700; guard += 1) {
    const atZero = evalAt(0);
    if (atZero && atZero.top >= requiredTop - 1e-9) {
      lift = 0;
      extent = atZero;
    } else {
      let lo = 0;
      let hi = maxLiftM;
      for (let it = 0; it < 42; it += 1) {
        const mid = (lo + hi) / 2;
        const e = evalAt(mid);
        if (!e || e.top < requiredTop) lo = mid;
        else hi = mid;
      }
      lift = hi;
      extent = evalAt(lift);
    }
    // `top >= requiredTop` is the hard poster contract (figures wholly below
    // the band). A top *lower* than the band (i.e. a larger share) is fine —
    // a wide establish shot simply leaves open cavea above the figures; the
    // old snug upper-bound drove wide 3-victim shots to a fisheye fov of 90°.
    const fitted =
      extent !== null &&
      extent.top >= requiredTop - 1e-4 &&
      extent.bottom <= 1 - tuning.bottomShare + 1e-6 &&
      extent.left >= tuning.sideMarginShare - 1e-6 &&
      extent.right <= 1 - tuning.sideMarginShare + 1e-6;
    if (fitted) break;
    if (distance < VERDICT_CAMERA.maxHorizontalRadius - 1e-9) {
      distance = Math.min(VERDICT_CAMERA.maxHorizontalRadius, distance + 0.1);
      placed = placeOnSand(input.midX, input.midZ, input.sideX, input.sideZ, distance, VERDICT_CAMERA.maxHorizontalRadius);
    } else if (fovDeg < fovCeiling - 1e-9) {
      fovDeg = Math.min(fovCeiling, fovDeg + 0.25);
    } else {
      break;
    }
  }
  return { placed, distance, fovDeg, lift, extent };
}

function buildShot(
  spec: ShotSpec,
  input: VerdictCameraInput,
  aspect: number,
  halfSpan: number,
  offsets: number[],
  poster: VerdictPosterSpec | null = null,
  topShare = 0,
  fovCeiling: number = VERDICT_CAMERA.maxFovDeg,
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
  let lift = 0;
  let extent: VerdictPosterExtent | null = null;
  if (poster && poster.points.length > 0) {
    const tuning = posterTuning(poster, topShare);
    // Legacy torso fit first (unchanged rule), then the poster fit on top of it.
    const legacy = (): void => {
      for (let guard = 0; worst > VERDICT_CAMERA.frameShare + 1e-9 && guard < 600; guard += 1) {
        if (distance < VERDICT_CAMERA.maxHorizontalRadius - 1e-9) {
          distance = Math.min(VERDICT_CAMERA.maxHorizontalRadius, distance + 0.1);
          placed = placeOnSand(input.midX, input.midZ, input.sideX, input.sideZ, distance, VERDICT_CAMERA.maxHorizontalRadius);
        } else if (fovDeg < VERDICT_CAMERA.maxFovDeg) {
          fovDeg = Math.min(VERDICT_CAMERA.maxFovDeg, fovDeg + 0.25);
        } else {
          break;
        }
        worst = worstActorFrameFraction(placed, target, fovDeg, aspect, input, offsets);
      }
    };
    legacy();
    const fitted = fitPosterShot(placed, distance, fovDeg, spec, input, aspect, poster, tuning, Math.max(fovCeiling, fovDeg));
    placed = fitted.placed;
    distance = fitted.distance;
    fovDeg = fitted.fovDeg;
    lift = fitted.lift;
    extent = fitted.extent;
    worst = worstActorFrameFraction(placed, target, fovDeg, aspect, input, offsets);
  } else {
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
  }
  const pos: VerdictCameraVec3 = { x: placed.x, y: camY + lift, z: placed.z };
  const finalTarget: VerdictCameraVec3 = { x: target.x, y: target.y + lift, z: target.z };
  const measured = measureVerdictCamera(pos, finalTarget, fovDeg);
  return {
    pos,
    target: finalTarget,
    fovDeg,
    horizontalDistance: measured.horizontalDistance,
    horizontalRadius: measured.horizontalRadius,
    rotatedInwardDeg: placed.rotatedDeg,
    topFrustumClearanceDeg: measured.topFrustumClearanceDeg,
    worstActorFrameFraction: worst,
    posterLiftM: lift,
    posterExtent: extent,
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
  const poster = input.poster && input.poster.points.length > 0 ? input.poster : null;
  const establishTop = poster ? (poster.establishTopShare ?? poster.topShare) : 0;
  const establish = buildShot(VERDICT_CAMERA.establish, input, aspect, halfSpan, offsets, poster, establishTop, VERDICT_CAMERA.maxFovDeg);
  // The wave-94 audit + existing e2e require the strike lens to tighten or hold,
  // never widen past the planned establish lens.
  const strikeCeiling = Math.min(
    VERDICT_CAMERA.maxFovDeg,
    Math.max(VERDICT_CAMERA.strike.fovDeg, establish.fovDeg),
  );
  const strike = buildShot(VERDICT_CAMERA.strike, input, aspect, halfSpan, offsets, poster, poster ? poster.topShare : 0, strikeCeiling);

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

/**
 * W2-VERDICT-SAFE-FRAME-01 — deterministic layout for the "attacker executes
 * victim" line. Wave-94 P0 #4: a long heir name ran off the fixed tracking
 * line. The line is wrapped greedily to at most `maxLines` and the font is
 * shrunk (never below `minFontPx`) until every line fits `maxWidthPx` by a
 * conservative uppercase-display advance estimate (0.72 em glyph + 0.14 em
 * tracking, 0.34 em space). Words are copied verbatim — no truncation and no
 * invented Latin. Pure math so it is unit-testable without a DOM.
 */
export interface VerdictDuelLayout {
  fontSizePx: number;
  lines: string[];
}

const DUEL_GLYPH_EM = 0.72;
const DUEL_TRACKING_EM = 0.14;
const DUEL_SPACE_EM = 0.34;

function duelTextWidthEm(text: string): number {
  let width = 0;
  for (const ch of text) width += ch === ' ' ? DUEL_SPACE_EM : DUEL_GLYPH_EM + DUEL_TRACKING_EM;
  return width;
}

export function layoutVerdictDuel(
  attacker: string,
  verb: string,
  victim: string,
  options: { maxWidthPx: number; maxFontPx: number; minFontPx?: number; maxLines?: number },
): VerdictDuelLayout {
  const maxWidthPx = Math.max(40, options.maxWidthPx);
  const maxFontPx = Math.max(6, options.maxFontPx);
  const minFontPx = Math.min(maxFontPx, Math.max(6, options.minFontPx ?? 11));
  const maxLines = Math.max(1, Math.floor(options.maxLines ?? 2));
  const tokens = `${attacker} ${verb} ${victim}`.trim().split(/\s+/).filter(Boolean);
  const wrap = (fontPx: number): string[] => {
    const lines: string[] = [];
    let current = '';
    for (const token of tokens) {
      const candidate = current ? `${current} ${token}` : token;
      if (current && duelTextWidthEm(candidate) * fontPx > maxWidthPx) {
        lines.push(current);
        current = token;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
    return lines;
  };
  for (let fontPx = maxFontPx; fontPx >= minFontPx - 1e-9; fontPx -= 0.5) {
    const lines = wrap(fontPx);
    if (lines.length <= maxLines && lines.every((line) => duelTextWidthEm(line) * fontPx <= maxWidthPx)) {
      return { fontSizePx: Math.round(fontPx * 10) / 10, lines };
    }
  }
  return { fontSizePx: minFontPx, lines: wrap(minFontPx) };
}

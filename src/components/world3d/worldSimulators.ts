import type {
  AutonomousAgentRole,
  CampaignState,
} from '../../game/types';
import type {
  ActorAnimState,
  AttackVariant,
  HumanoidRigOptions,
  VfxElementTheme,
  VisualThemeId,
} from '../scene3d';

export type CitizenRigArchetype = 'shadow_agent' | 'councillor' | 'citizen';

export type WorldVfxCue =
  | {
      kind: 'slashArc';
      actorId: string;
      origin: [number, number, number];
      directionYaw: number;
      element: VfxElementTheme;
      scale?: number;
      duration?: number;
    }
  | {
      kind: 'projectile';
      actorId: string;
      from: [number, number, number];
      toActorId: string;
      to: [number, number, number];
      element: VfxElementTheme;
      speed?: number;
      arcHeight?: number;
    }
  | {
      kind: 'hitBurst';
      actorId: string;
      position: [number, number, number];
      element: VfxElementTheme;
      count?: number;
      speed?: number;
    }
  | {
      kind: 'shockwaveRing';
      actorId: string;
      position: [number, number, number];
      element: VfxElementTheme;
      maxRadius?: number;
    }
  | {
      kind: 'callout';
      actorId: string;
      position: [number, number, number];
      text: string;
      color: string;
      duration?: number;
    };

export const HEIR_ATTACK_DURATION = 0.65;

const SOFTWARE_WEBGL_RE = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i;

export function isSoftwareWebGLRendererName(renderer: string): boolean {
  return SOFTWARE_WEBGL_RE.test(renderer);
}

/**
 * Computes post-render adaptive cooldown (ms) for software WebGL rasterizers.
 * Ensures at least an 80ms idle gap (scaling at 1.25x render duration up to 220ms)
 * so the browser compositor and CDP IPC remain responsive without stalling Frame 1
 * after an initial shader-compilation spike.
 */
export function computeSoftwareGlCooldownMs(lastRenderDuration: number): number {
  const safeDuration = Number.isFinite(lastRenderDuration)
    ? Math.max(0, lastRenderDuration)
    : 0;
  return Math.min(220, Math.max(80, safeDuration * 1.25));
}

/**
 * Post-render adaptive cooldown for software WebGL rasterizers (e.g., SwiftShader).
 * Hardware GPUs are never throttled. Under software WebGL, enforces an idle gap
 * after each finished render of at least computeSoftwareGlCooldownMs(lastRenderDuration).
 */
export function shouldThrottleSoftwareFrame(
  now: number,
  lastRenderEnd: number,
  lastRenderDuration: number,
  isSoftwareGl: boolean,
): boolean {
  if (!isSoftwareGl) return false;
  if (
    !Number.isFinite(now) ||
    !Number.isFinite(lastRenderEnd) ||
    !Number.isFinite(lastRenderDuration)
  ) {
    return false;
  }
  const cooldownMs = computeSoftwareGlCooldownMs(lastRenderDuration);
  return now - lastRenderEnd < cooldownMs;
}

export function clampFinite(
  value: number,
  min: number,
  max: number,
  fallback = min,
): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function clampDt(dt: number): number {
  if (!Number.isFinite(dt)) return 0;
  return Math.min(0.05, Math.max(0, dt));
}

/**
 * Computes a deterministic primitive key capturing ONLY structural 3D scene inputs.
 * Volatile fields (dinarii, dominance, cycle, ethicalScore, polityTick, stats, etc.)
 * are intentionally excluded so the WebGL scene never rebuilds on campaign ticks.
 */
export function computeStructuralSceneKey(
  campaign: CampaignState,
  officeTitle: string,
): string {
  const agentsKey = campaign.autonomousAgents
    .map((a) => `${a.id}|${a.role}|${a.name}|${a.officeTitle}`)
    .join(';');

  const heirsKey = campaign.dynasty.heirs
    .slice(0, 4)
    .map((h) => `${h.id}|${h.name}|${h.doctrineFocus}`)
    .join(';');

  // Rival influence is a volatile cycle stat (+3 per cycle): the «Rival · Inf N%»
  // sprite repaints its texture in place, so it must not invalidate the cast.
  const rivalsKey = campaign.rivalFactions
    .map(
      (r) =>
        `${r.id}|${r.disenfranchised ? 1 : 0}|${r.leaderName}|${r.stigmatizedSuffix}`,
    )
    .join(';');

  const theme: VisualThemeId = campaign.visualTheme ?? 'imperial_gold';
  const gender = campaign.profile.gender === 'female' ? 'female' : 'male';
  const slavesKey = campaign.slaves
    .filter((slave) => slave.health > 0)
    .map((slave) => `${slave.id}|${slave.name}|${slave.gender}`)
    .join(';');
  const activeRetinueKey = [
    campaign.activeAllySupport?.id ?? '',
    campaign.activeSlaveId ?? '',
    campaign.activePetId ?? '',
  ].join('|');

  return [
    campaign.profile.name,
    gender,
    campaign.vetting.completed ? 'vetting-sealed' : 'vetting-open',
    theme,
    officeTitle,
    agentsKey,
    campaign.dynasty.houseName,
    String(campaign.dynasty.generation),
    campaign.dynasty.spouseName ?? '',
    heirsKey,
    String(campaign.gladiatorWins),
    rivalsKey,
    String((campaign.remains ?? []).length),
    slavesKey,
    activeRetinueKey,
  ].join('::');
}

export function resolveSovereignRigOptions(
  campaign: CampaignState,
  castShadow = false,
  receiveShadow = false,
): HumanoidRigOptions {
  return {
    archetype: 'sovereign',
    gender: campaign.profile.gender === 'female' ? 'female' : 'male',
    visualTheme: campaign.visualTheme ?? 'imperial_gold',
    hasHoloHalo: true,
    weaponKind: 'sword',
    castShadow,
    receiveShadow,
  };
}

export function resolveCitizenArchetype(
  role: AutonomousAgentRole | string,
): CitizenRigArchetype {
  if (role === 'custos_umbrae') return 'shadow_agent';
  if (role.startsWith('consiliarius_') || role === 'legifer') {
    return 'councillor';
  }
  return 'citizen';
}

export interface SovereignStepInput {
  x: number;
  z: number;
  targetX: number | null;
  targetZ: number | null;
  yaw: number;
  pressedKeys: ReadonlySet<string> | readonly string[];
  dt: number;
  speed?: number;
}

export interface SovereignStepResult {
  x: number;
  z: number;
  y: number;
  yaw: number;
  moving: boolean;
  targetX: number | null;
  targetZ: number | null;
  onAcropolis: boolean;
}

export const SOVEREIGN_BOUNDS = {
  minX: -14,
  // Extended east across the asylum bridge to reach the Medicus Animi isle.
  maxX: 27.5,
  // Extended across the north bridge so the whole Civic Quarter island is walkable.
  minZ: -24,
  maxZ: 14,
} as const;

/**
 * The walkable footprint is more than the bounding rectangle: the main island,
 * the Civic Quarter island, Asylum Isle and the two bridges. Walking or clicking
 * must never leave land, even though the rectangular bounds still allow ocean
 * corners (e.g. 27.5, 8).
 */
const WALKABLE_ISLANDS = [
  { x: 0, z: 1, radius: 15.2 }, // main Atlantis island
  { x: 0, z: -16.2, radius: 7.2 }, // Civic Quarter island
  { x: 21.5, z: 2, radius: 4.8 }, // Asylum Isle
] as const;

const WALKABLE_BRIDGES = [
  { minX: -1.4, maxX: 1.4, minZ: -14.3, maxZ: -8.1 }, // north bridge to the Civic Quarter
  { minX: 13.9, maxX: 18.9, minZ: 0.9, maxZ: 3.1 }, // east bridge to Asylum Isle
] as const;

/** Bridge gates used to route a click across water. */
const WALK_GATES: ReadonlyArray<WalkWaypoint> = [
  { x: 0, z: -8.1 },
  { x: 0, z: -14.3 },
  { x: 13.9, z: 2.0 },
  { x: 18.9, z: 2.0 },
];

export interface WalkWaypoint {
  x: number;
  z: number;
}

/** True when a point lies on one of the three islands or either bridge. */
export function isWalkableWorldPoint(x: number, z: number): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  for (const island of WALKABLE_ISLANDS) {
    if (Math.hypot(x - island.x, z - island.z) <= island.radius) return true;
  }
  for (const bridge of WALKABLE_BRIDGES) {
    if (
      x >= bridge.minX &&
      x <= bridge.maxX &&
      z >= bridge.minZ &&
      z <= bridge.maxZ
    ) {
      return true;
    }
  }
  return false;
}

/** Sample the straight line (0.2-unit steps) and report whether it stays on land. */
export function isStraightWalkable(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
): boolean {
  if (![fromX, fromZ, toX, toZ].every(Number.isFinite)) return false;
  const distance = Math.hypot(toX - fromX, toZ - fromZ);
  const steps = Math.max(1, Math.ceil(distance / 0.2));
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    if (!isWalkableWorldPoint(fromX + (toX - fromX) * t, fromZ + (toZ - fromZ) * t)) {
      return false;
    }
  }
  return true;
}

/**
 * Route a click target across the islands. If the straight line stays on land
 * it returns the target alone. Otherwise it finds the shortest sequence of
 * bridge gates whose connecting segments are all walkable (start -> gate(s) ->
 * target). Returns [] if the target is water or no route exists.
 */
export function routeWalkTarget(
  startX: number,
  startZ: number,
  targetX: number,
  targetZ: number,
): WalkWaypoint[] {
  if (!isWalkableWorldPoint(targetX, targetZ)) return [];
  if (isStraightWalkable(startX, startZ, targetX, targetZ)) {
    return [{ x: targetX, z: targetZ }];
  }

  const nodes: WalkWaypoint[] = [
    { x: startX, z: startZ },
    ...WALK_GATES,
    { x: targetX, z: targetZ },
  ];
  const targetIndex = nodes.length - 1;
  const dist = new Array<number>(nodes.length).fill(Number.POSITIVE_INFINITY);
  const prev = new Array<number>(nodes.length).fill(-1);
  const visited = new Array<boolean>(nodes.length).fill(false);
  dist[0] = 0;

  for (let count = 0; count < nodes.length; count += 1) {
    let current = -1;
    for (let i = 0; i < nodes.length; i += 1) {
      if (!visited[i] && dist[i] < Number.POSITIVE_INFINITY && (current === -1 || dist[i] < dist[current])) {
        current = i;
      }
    }
    if (current === -1 || current === targetIndex) break;
    visited[current] = true;
    for (let next = 0; next < nodes.length; next += 1) {
      if (visited[next] || next === current) continue;
      if (!isStraightWalkable(nodes[current].x, nodes[current].z, nodes[next].x, nodes[next].z)) continue;
      const weight = Math.hypot(nodes[next].x - nodes[current].x, nodes[next].z - nodes[current].z);
      if (dist[current] + weight < dist[next]) {
        dist[next] = dist[current] + weight;
        prev[next] = current;
      }
    }
  }

  if (prev[targetIndex] === -1) return [];
  const path: WalkWaypoint[] = [];
  let cursor = targetIndex;
  while (cursor !== 0 && cursor !== -1) {
    path.push(nodes[cursor]);
    cursor = prev[cursor];
  }
  path.reverse();
  return path;
}

export function isOnPalaceAcropolis(x: number, z: number): boolean {
  return Math.abs(x) < 3.8 && z < -2.2 && z > -8.6;
}

function hasKey(
  keys: ReadonlySet<string> | readonly string[],
  key: string,
): boolean {
  if (Array.isArray(keys)) return keys.includes(key);
  return (keys as ReadonlySet<string>).has(key);
}

export function computeSovereignStep(
  input: SovereignStepInput,
): SovereignStepResult {
  const dt = clampDt(input.dt);
  const speed = clampFinite(input.speed ?? 5.4, 0.5, 25, 5.4);

  let nextX = clampFinite(
    input.x,
    SOVEREIGN_BOUNDS.minX,
    SOVEREIGN_BOUNDS.maxX,
    0,
  );
  let nextZ = clampFinite(
    input.z,
    SOVEREIGN_BOUNDS.minZ,
    SOVEREIGN_BOUNDS.maxZ,
    1.8,
  );
  let nextYaw = Number.isFinite(input.yaw) ? input.yaw : 0;
  let targetX =
    input.targetX !== null && Number.isFinite(input.targetX)
      ? clampFinite(input.targetX, SOVEREIGN_BOUNDS.minX, SOVEREIGN_BOUNDS.maxX)
      : null;
  let targetZ =
    input.targetZ !== null && Number.isFinite(input.targetZ)
      ? clampFinite(input.targetZ, SOVEREIGN_BOUNDS.minZ, SOVEREIGN_BOUNDS.maxZ)
      : null;

  let vx = 0;
  let vz = 0;
  if (hasKey(input.pressedKeys, 'w') || hasKey(input.pressedKeys, 'arrowup')) {
    vz -= 1;
  }
  if (hasKey(input.pressedKeys, 's') || hasKey(input.pressedKeys, 'arrowdown')) {
    vz += 1;
  }
  if (hasKey(input.pressedKeys, 'a') || hasKey(input.pressedKeys, 'arrowleft')) {
    vx -= 1;
  }
  if (hasKey(input.pressedKeys, 'd') || hasKey(input.pressedKeys, 'arrowright')) {
    vx += 1;
  }

  let moving = false;

  if (vx !== 0 || vz !== 0) {
    const len = Math.hypot(vx, vz);
    const fromX = nextX;
    const fromZ = nextZ;
    const proposedX = clampFinite(
      nextX + (vx / len) * speed * dt,
      SOVEREIGN_BOUNDS.minX,
      SOVEREIGN_BOUNDS.maxX,
    );
    const proposedZ = clampFinite(
      nextZ + (vz / len) * speed * dt,
      SOVEREIGN_BOUNDS.minZ,
      SOVEREIGN_BOUNDS.maxZ,
    );
    if (isWalkableWorldPoint(proposedX, proposedZ)) {
      nextX = proposedX;
      nextZ = proposedZ;
    } else if (isWalkableWorldPoint(proposedX, fromZ)) {
      // Slide along the shore instead of walking onto the water.
      nextX = proposedX;
    } else if (isWalkableWorldPoint(fromX, proposedZ)) {
      nextZ = proposedZ;
    }
    moving = nextX !== fromX || nextZ !== fromZ;
    nextYaw = Math.atan2(vx, vz);
    targetX = null;
    targetZ = null;
  } else if (targetX !== null && targetZ !== null) {
    const dx = targetX - nextX;
    const dz = targetZ - nextZ;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.15) {
      targetX = null;
      targetZ = null;
      moving = false;
    } else {
      const stepDist = Math.min(dist, speed * dt);
      const fromX = nextX;
      const fromZ = nextZ;
      const proposedX = clampFinite(
        nextX + (dx / dist) * stepDist,
        SOVEREIGN_BOUNDS.minX,
        SOVEREIGN_BOUNDS.maxX,
      );
      const proposedZ = clampFinite(
        nextZ + (dz / dist) * stepDist,
        SOVEREIGN_BOUNDS.minZ,
        SOVEREIGN_BOUNDS.maxZ,
      );
      if (isWalkableWorldPoint(proposedX, proposedZ)) {
        nextX = proposedX;
        nextZ = proposedZ;
      } else if (isWalkableWorldPoint(proposedX, fromZ)) {
        nextX = proposedX;
      } else if (isWalkableWorldPoint(fromX, proposedZ)) {
        nextZ = proposedZ;
      }
      moving = nextX !== fromX || nextZ !== fromZ;
      nextYaw = Math.atan2(dx, dz);
      // A target across open water is refused rather than walked into.
      if (!moving) {
        targetX = null;
        targetZ = null;
      }
    }
  }

  const onAcropolis = isOnPalaceAcropolis(nextX, nextZ);
  return {
    x: nextX,
    z: nextZ,
    y: onAcropolis ? 1.1 : 0.02,
    yaw: nextYaw,
    moving,
    targetX,
    targetZ,
    onAcropolis,
  };
}

export interface SimulatedActorPose {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  state: ActorAnimState;
  attackVariant?: AttackVariant;
  stateRevision: number;
  hitColor?: number;
}

export type ArenaPhase =
  | 'idle_stance'
  | 'approach_move'
  | 'murmillo_slash'
  | 'retiarius_thrust'
  | 'lion_pounce'
  | 'finisher_defeat'
  | 'recover_respawn';

export const ARENA_CENTER_WORLD: readonly [number, number, number] = [
  10.2, 0.16, 6.2,
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export class ArenaDuelSimulator {
  private phase: ArenaPhase = 'idle_stance';
  private phaseTime = 0;
  private boutCount = 0;
  private phaseStepRevision = 1;
  private cuesScratch: WorldVfxCue[] = [];
  private clashImpulseTimer = 0;

  readonly murmillo: SimulatedActorPose = {
    id: 'murmillo',
    x: -1.45,
    y: 0,
    z: -0.15,
    yaw: Math.PI / 2,
    state: 'idle',
    attackVariant: 'slash',
    stateRevision: 1,
  };

  readonly retiarius: SimulatedActorPose = {
    id: 'retiarius',
    x: 1.45,
    y: 0,
    z: -0.15,
    yaw: -Math.PI / 2,
    state: 'idle',
    attackVariant: 'thrust',
    stateRevision: 1,
  };

  readonly arenaLion: SimulatedActorPose = {
    id: 'arenaLion',
    x: 0,
    y: 0,
    z: 1.55,
    yaw: Math.PI,
    state: 'idle',
    attackVariant: 'slam',
    stateRevision: 1,
  };

  getPhase(): ArenaPhase {
    return this.phase;
  }

  getBoutCount(): number {
    return this.boutCount;
  }

  getActors(): readonly SimulatedActorPose[] {
    return [this.murmillo, this.retiarius, this.arenaLion];
  }

  private worldCoords(pose: SimulatedActorPose, yOffset = 0.9): [number, number, number] {
    return [
      ARENA_CENTER_WORLD[0] + pose.x,
      ARENA_CENTER_WORLD[1] + pose.y + yOffset,
      ARENA_CENTER_WORLD[2] + pose.z,
    ];
  }

  private setActorState(
    actor: SimulatedActorPose,
    state: ActorAnimState,
    variant?: AttackVariant,
    hitColor?: number,
    forceBump = false,
  ): void {
    const changed =
      forceBump ||
      actor.state !== state ||
      (variant !== undefined && actor.attackVariant !== variant);
    actor.state = state;
    if (variant !== undefined) actor.attackVariant = variant;
    actor.hitColor = hitColor;
    if (changed) {
      this.phaseStepRevision += 1;
      actor.stateRevision = this.phaseStepRevision;
    }
  }

  private enterPhase(next: ArenaPhase): void {
    this.phase = next;
    this.phaseTime = 0;

    if (next === 'idle_stance') {
      this.setActorState(this.murmillo, 'idle');
      this.setActorState(this.retiarius, 'idle');
      this.setActorState(this.arenaLion, 'idle');
    } else if (next === 'approach_move') {
      this.setActorState(this.murmillo, 'move');
      this.setActorState(this.retiarius, 'move');
      this.setActorState(this.arenaLion, 'move');
    } else if (next === 'murmillo_slash') {
      this.setActorState(this.murmillo, 'attack', 'slash', undefined, true);
      this.setActorState(this.retiarius, 'hit', undefined, 0xff6e2e, true);
      this.setActorState(this.arenaLion, 'move');
      this.cuesScratch.push(
        {
          kind: 'slashArc',
          actorId: 'murmillo',
          origin: this.worldCoords(this.murmillo, 0.95),
          directionYaw: this.murmillo.yaw,
          element: 'imperial',
          scale: 1.05,
        },
        {
          kind: 'hitBurst',
          actorId: 'retiarius',
          position: this.worldCoords(this.retiarius, 0.95),
          element: 'pyro',
          count: 16,
        },
        {
          kind: 'callout',
          actorId: 'retiarius',
          position: this.worldCoords(this.retiarius, 1.75),
          text: '-24 SLASH',
          color: '#F5DBA0',
        },
      );
    } else if (next === 'retiarius_thrust') {
      this.setActorState(this.retiarius, 'attack', 'thrust', undefined, true);
      this.setActorState(this.murmillo, 'hit', undefined, 0x3ee8d2, true);
      this.setActorState(this.arenaLion, 'idle');
      this.cuesScratch.push(
        {
          kind: 'projectile',
          actorId: 'retiarius',
          from: this.worldCoords(this.retiarius, 1.0),
          toActorId: 'murmillo',
          to: this.worldCoords(this.murmillo, 0.95),
          element: 'volt',
          speed: 14,
          arcHeight: 0.25,
        },
        {
          kind: 'hitBurst',
          actorId: 'murmillo',
          position: this.worldCoords(this.murmillo, 0.95),
          element: 'volt',
          count: 16,
        },
        {
          kind: 'callout',
          actorId: 'murmillo',
          position: this.worldCoords(this.murmillo, 1.75),
          text: '-28 VOLT',
          color: '#3EE8D2',
        },
      );
    } else if (next === 'lion_pounce') {
      const target = this.boutCount % 2 === 0 ? this.retiarius : this.murmillo;
      const bystander = this.boutCount % 2 === 0 ? this.murmillo : this.retiarius;
      this.setActorState(this.arenaLion, 'attack', 'slam', undefined, true);
      this.setActorState(target, 'hit', undefined, 0xff7b32, true);
      this.setActorState(bystander, 'idle');
      this.cuesScratch.push(
        {
          kind: 'shockwaveRing',
          actorId: 'arenaLion',
          position: this.worldCoords(this.arenaLion, 0.08),
          element: 'pyro',
          maxRadius: 2.1,
        },
        {
          kind: 'hitBurst',
          actorId: target.id,
          position: this.worldCoords(target, 0.9),
          element: 'pyro',
          count: 18,
        },
        {
          kind: 'callout',
          actorId: 'arenaLion',
          position: this.worldCoords(this.arenaLion, 1.45),
          text: 'LION POUNCE!',
          color: '#FF9442',
        },
      );
    } else if (next === 'finisher_defeat') {
      const mode = this.boutCount % 3;
      if (mode === 0) {
        this.setActorState(this.murmillo, 'attack', 'slam', undefined, true);
        this.setActorState(this.retiarius, 'defeat', undefined, undefined, true);
        this.setActorState(this.arenaLion, 'idle');
        this.cuesScratch.push(
          {
            kind: 'slashArc',
            actorId: 'murmillo',
            origin: this.worldCoords(this.murmillo, 0.95),
            directionYaw: this.murmillo.yaw,
            element: 'imperial',
            scale: 1.2,
          },
          {
            kind: 'shockwaveRing',
            actorId: 'retiarius',
            position: this.worldCoords(this.retiarius, 0.06),
            element: 'imperial',
            maxRadius: 2.0,
          },
          {
            kind: 'callout',
            actorId: 'retiarius',
            position: this.worldCoords(this.retiarius, 1.75),
            text: 'DEFEATED!',
            color: '#F08E8E',
          },
        );
      } else if (mode === 1) {
        this.setActorState(this.retiarius, 'attack', 'thrust', undefined, true);
        this.setActorState(this.murmillo, 'defeat', undefined, undefined, true);
        this.setActorState(this.arenaLion, 'idle');
        this.cuesScratch.push(
          {
            kind: 'shockwaveRing',
            actorId: 'murmillo',
            position: this.worldCoords(this.murmillo, 0.06),
            element: 'volt',
            maxRadius: 2.0,
          },
          {
            kind: 'hitBurst',
            actorId: 'murmillo',
            position: this.worldCoords(this.murmillo, 0.9),
            element: 'volt',
            count: 20,
          },
          {
            kind: 'callout',
            actorId: 'murmillo',
            position: this.worldCoords(this.murmillo, 1.75),
            text: 'DEFEATED!',
            color: '#3EE8D2',
          },
        );
      } else {
        this.setActorState(this.murmillo, 'attack', 'slash', undefined, true);
        this.setActorState(this.retiarius, 'attack', 'thrust', undefined, true);
        this.setActorState(this.arenaLion, 'defeat', undefined, undefined, true);
        this.cuesScratch.push(
          {
            kind: 'shockwaveRing',
            actorId: 'arenaLion',
            position: this.worldCoords(this.arenaLion, 0.06),
            element: 'pyro',
            maxRadius: 2.2,
          },
          {
            kind: 'callout',
            actorId: 'arenaLion',
            position: this.worldCoords(this.arenaLion, 1.4),
            text: 'BEAST FELLED!',
            color: '#F5DBA0',
          },
        );
      }
    } else if (next === 'recover_respawn') {
      this.boutCount += 1;
      this.setActorState(this.murmillo, 'move');
      this.setActorState(this.retiarius, 'move');
      this.setActorState(this.arenaLion, 'move');
      this.cuesScratch.push({
        kind: 'callout',
        actorId: 'murmillo',
        position: [
          ARENA_CENTER_WORLD[0],
          ARENA_CENTER_WORLD[1] + 2.1,
          ARENA_CENTER_WORLD[2],
        ],
        text: 'NEXT BOUT',
        color: '#7CE0C9',
      });
    }
  }

  /**
   * Immediately triggers an energetic Arena Clash (attack/hit/VFX burst)
   * without waiting for the ambient idle/approach timer.
   */
  triggerClash(): WorldVfxCue[] {
    this.cuesScratch.length = 0;
    this.clashImpulseTimer = 0.6;
    this.murmillo.x = -0.82;
    this.murmillo.z = -0.1;
    this.retiarius.x = 0.82;
    this.retiarius.z = -0.1;
    this.arenaLion.x = 0;
    this.arenaLion.z = 1.05;
    this.enterPhase('murmillo_slash');
    this.cuesScratch.push({
      kind: 'shockwaveRing',
      actorId: 'murmillo',
      position: [
        ARENA_CENTER_WORLD[0],
        ARENA_CENTER_WORLD[1] + 0.08,
        ARENA_CENTER_WORLD[2],
      ],
      element: 'imperial',
      maxRadius: 2.5,
    });
    return this.cuesScratch;
  }

  step(dt: number): readonly WorldVfxCue[] {
    const safeDt = clampDt(dt);
    this.cuesScratch.length = 0;
    this.phaseTime += safeDt;
    if (this.clashImpulseTimer > 0) {
      this.clashImpulseTimer = Math.max(0, this.clashImpulseTimer - safeDt);
    }

    const durations: Record<ArenaPhase, number> = {
      idle_stance: 0.6,
      approach_move: 0.9,
      murmillo_slash: 0.65,
      retiarius_thrust: 0.65,
      lion_pounce: 0.75,
      finisher_defeat: 1.35,
      recover_respawn: 0.8,
    };

    const dur = durations[this.phase];
    const progress = Math.min(1, this.phaseTime / Math.max(0.05, dur));

    // Update local arena positions & facings cleanly (zero allocations)
    if (this.phase === 'idle_stance') {
      this.murmillo.x = -1.45;
      this.murmillo.z = -0.15;
      this.retiarius.x = 1.45;
      this.retiarius.z = -0.15;
      this.arenaLion.x = 0;
      this.arenaLion.z = 1.55;
    } else if (this.phase === 'approach_move') {
      this.murmillo.x = lerp(-1.45, -0.82, progress);
      this.murmillo.z = lerp(-0.15, -0.05, progress);
      this.retiarius.x = lerp(1.45, 0.82, progress);
      this.retiarius.z = lerp(-0.15, -0.05, progress);
      this.arenaLion.x = Math.sin(progress * Math.PI) * 0.55;
      this.arenaLion.z = lerp(1.55, 1.05, progress);
    } else if (this.phase === 'murmillo_slash') {
      this.murmillo.x = -0.82 + Math.sin(progress * Math.PI) * 0.36;
      this.retiarius.x = 0.82 + Math.sin(progress * Math.PI) * 0.12;
      this.arenaLion.x = 0.45 * Math.cos(progress * Math.PI * 0.5);
      this.arenaLion.z = 1.15;
    } else if (this.phase === 'retiarius_thrust') {
      this.retiarius.x = 0.82 - Math.sin(progress * Math.PI) * 0.34;
      this.murmillo.x = -0.82 - Math.sin(progress * Math.PI) * 0.12;
      this.arenaLion.x = -0.25;
      this.arenaLion.z = 1.25;
    } else if (this.phase === 'lion_pounce') {
      const targetX = this.boutCount % 2 === 0 ? 0.65 : -0.65;
      this.arenaLion.x = lerp(-0.25, targetX * 0.55, Math.sin(progress * Math.PI));
      this.arenaLion.z = lerp(1.25, 0.35, Math.sin(progress * Math.PI));
    } else if (this.phase === 'recover_respawn') {
      this.murmillo.x = lerp(this.murmillo.x, -1.45, safeDt * 5);
      this.murmillo.z = lerp(this.murmillo.z, -0.15, safeDt * 5);
      this.retiarius.x = lerp(this.retiarius.x, 1.45, safeDt * 5);
      this.retiarius.z = lerp(this.retiarius.z, -0.15, safeDt * 5);
      this.arenaLion.x = lerp(this.arenaLion.x, 0, safeDt * 5);
      this.arenaLion.z = lerp(this.arenaLion.z, 1.55, safeDt * 5);
    }

    // Face opposing combatants
    this.murmillo.yaw = Math.atan2(
      this.retiarius.x - this.murmillo.x,
      this.retiarius.z - this.murmillo.z,
    );
    this.retiarius.yaw = Math.atan2(
      this.murmillo.x - this.retiarius.x,
      this.murmillo.z - this.retiarius.z,
    );
    this.arenaLion.yaw = Math.atan2(
      -this.arenaLion.x,
      -0.1 - this.arenaLion.z,
    );

    if (this.phaseTime >= dur) {
      const order: ArenaPhase[] = [
        'idle_stance',
        'approach_move',
        'murmillo_slash',
        'retiarius_thrust',
        'lion_pounce',
        'finisher_defeat',
        'recover_respawn',
      ];
      const nextIdx = (order.indexOf(this.phase) + 1) % order.length;
      this.enterPhase(order[nextIdx]);
    }

    return this.cuesScratch;
  }
}

export const FRONTIER_CENTER_WORLD: readonly [number, number, number] = [
  0, 0, -15.6,
];

const RAIDER_HOME_POSITIONS: ReadonlyArray<readonly [number, number]> = [
  [-1.8, -1.1],
  [1.8, -1.1],
  [-0.9, -2.0],
  [1.1, -2.0],
];

/** Ambient frontier diorama. All tactical combat belongs to CombatArena3D. */
export class BarbarianFrontierSimulator {
  private elapsed = 0;
  private revision = 1;
  private cuesScratch: WorldVfxCue[] = [];

  readonly warlord: SimulatedActorPose = {
    id: 'warlord',
    x: 0,
    y: 0,
    z: -0.2,
    yaw: 0,
    state: 'idle',
    attackVariant: 'slam',
    stateRevision: 1,
  };

  readonly raiders: SimulatedActorPose[] = RAIDER_HOME_POSITIONS.map(
    ([rx, rz], idx) => ({
      id: `raider_${idx}`,
      x: rx,
      y: 0,
      z: rz,
      yaw: 0,
      state: 'idle',
      attackVariant: 'slash',
      stateRevision: 1,
    }),
  );

  getActors(): readonly SimulatedActorPose[] {
    return [this.warlord, ...this.raiders];
  }

  private setActorState(actor: SimulatedActorPose, state: ActorAnimState): void {
    if (actor.state === state) return;
    actor.state = state;
    this.revision += 1;
    actor.stateRevision = this.revision;
  }

  step(dt: number): readonly WorldVfxCue[] {
    const safeDt = clampDt(dt);
    this.cuesScratch.length = 0;
    this.elapsed += safeDt;

    const wCycle = Math.sin(this.elapsed * 0.9);
    const warlordMoving = Math.abs(Math.cos(this.elapsed * 0.9)) > 0.35;
    this.warlord.x = clampFinite(wCycle * 0.75, -2.5, 2.5);
    this.warlord.z = -0.2 + Math.cos(this.elapsed * 0.45) * 0.28;
    this.warlord.yaw = Math.cos(this.elapsed * 0.9) >= 0 ? 0.25 : -0.25;
    this.setActorState(this.warlord, warlordMoving ? 'move' : 'idle');

    this.raiders.forEach((raider, idx) => {
      const [hx, hz] = RAIDER_HOME_POSITIONS[idx];
      const phase = this.elapsed * (0.85 + idx * 0.14) + idx * 1.4;
      raider.x = clampFinite(hx + Math.sin(phase) * 0.45, -2.6, 2.6);
      raider.z = clampFinite(hz + Math.cos(phase * 0.7) * 0.35, -2.6, 0.6);
      raider.yaw = Math.atan2(Math.cos(phase), -Math.sin(phase * 0.7));
      this.setActorState(raider, Math.abs(Math.cos(phase)) > 0.3 ? 'move' : 'idle');
    });

    return this.cuesScratch;
  }
}

export interface CitizenPatrolInput {
  index: number;
  elapsed: number;
  /**
   * How many citizens the council ring currently holds. Omitted = the legacy
   * 7-seat Curia arc. With N seats the arc is spaced evenly so everyone has
   * their own place; seats 0..6 of a count of 7 land exactly on the old angles.
   */
  count?: number;
}

export interface PatrolPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  state: ActorAnimState;
  attackVariant?: AttackVariant;
}

export function computeCitizenPatrolPose(
  input: CitizenPatrolInput,
  out?: PatrolPose,
): PatrolPose {
  const baseAngle = citizenPatrolArcAngle(input.index, input.count);
  const cycle = (input.elapsed * 0.32 + input.index * 0.73) % (Math.PI * 2);
  const strollWave = Math.sin(cycle);
  // Periodically pause in council deliberation facing the BFT Core at (-10.2, -3.5)
  const moving = Math.abs(Math.cos(cycle)) > 0.42;
  const arcAngle = baseAngle + strollWave * 0.16;
  const radius = 3.1 + Math.sin(cycle * 2) * 0.12;
  const x = -10.2 + Math.cos(arcAngle) * radius;
  const z = -3.5 + Math.sin(arcAngle) * radius;

  // Face direction of travel when moving, or face Curia BFT Core when deliberating
  const tangentX = -Math.sin(arcAngle) * Math.sign(Math.cos(cycle) || 1);
  const tangentZ = Math.cos(arcAngle) * Math.sign(Math.cos(cycle) || 1);
  const yaw = moving
    ? Math.atan2(tangentX, tangentZ)
    : Math.atan2(-10.2 - x, -3.5 - z);

  if (out) {
    out.x = x;
    out.y = 0.24;
    out.z = z;
    out.yaw = yaw;
    out.state = moving ? 'move' : 'idle';
    return out;
  }
  return {
    x,
    y: 0.24,
    z,
    yaw,
    state: moving ? 'move' : 'idle',
  };
}

/**
 * The council ring angle for seat index in a crowd of count. The front arc
 * (±0.475π) is the historical 7-seat Curia line-up and stays byte-identical
 * for seven; larger populations widen the fan just enough to fit (capped at
 * ±0.75π so nobody is pushed behind the columns into the apse wall).
 */
export function citizenPatrolArcAngle(index: number, count?: number): number {
  const safeIndex = Number.isFinite(index) ? Math.max(0, Math.floor(index)) : 0;
  const rawCount = count === undefined ? 7 : count;
  const safeCount = Number.isFinite(rawCount) ? Math.max(1, Math.floor(rawCount)) : 7;
  if (safeCount === 1) return 0;
  const halfSpan = Math.min(Math.PI * 0.75, Math.PI * 0.475 * (safeCount / 7));
  const clampedIndex = Math.min(safeIndex, safeCount - 1);
  return -halfSpan + (2 * halfSpan * clampedIndex) / (safeCount - 1);
}

export function computeSpousePatrolPose(
  elapsed: number,
  out?: PatrolPose,
  formationCount = 4,
): PatrolPose {
  const t = elapsed * 0.42;
  const moving = Math.sin(t * 0.65) > -0.25;
  // In a five-child portrait the matriarch keeps her own place to the left of
  // the fan instead of walking through the centre of the family line-up.
  const largeHousehold = formationCount >= 5;
  const centerX = largeHousehold ? -10.6 : -7.6;
  const centerZ = largeHousehold ? 10.4 : 10.55;
  const radiusX = largeHousehold ? 0.22 : 0.65;
  const radiusZ = largeHousehold ? 0.12 : 0.3;
  const x = centerX + Math.sin(t) * radiusX;
  const z = centerZ + Math.cos(t * 0.8) * radiusZ;
  const vx = Math.cos(t) * radiusX;
  const vz = -Math.sin(t * 0.8) * radiusZ * 0.8;
  // At ease the household turns south toward visitors instead of showing their backs.
  const yaw = moving
    ? Math.atan2(vx, vz)
    : 0;
  if (out) {
    out.x = x;
    out.y = 0;
    out.z = z;
    out.yaw = yaw;
    out.state = moving ? 'move' : 'idle';
    return out;
  }
  return {
    x,
    y: 0,
    z,
    yaw,
    state: moving ? 'move' : 'idle',
  };
}

export function computeHeirCourtyardPose(
  index: number,
  elapsed: number,
  isMartial: boolean,
  out?: PatrolPose,
  formationCount = 4,
): PatrolPose {
  // Household terrace: south of the villas, on open ground the Domus camera can see.
  // Up to four children use the close family portrait; five or more get the
  // wider Domus camera and a diagonal fan perpendicular to its view direction.
  // This spreads the family across the screen instead of lining them up behind
  // one another, and the fifth child is no longer dropped by the old four-slot cap.
  const largeHousehold = formationCount >= 5;
  const homeX = largeHousehold ? -8.25 + (index - 2) * 0.9 * 0.531 : -9.05 + index * 1.02;
  const homeZ = largeHousehold ? 10.35 + (index - 2) * 0.9 * 0.847 : 10.6;
  const phase = elapsed * 0.65 + index * 1.35;
  const swingWindowSeconds = (phase % 4.5) / 0.65;

  if (isMartial && swingWindowSeconds < HEIR_ATTACK_DURATION) {
    if (out) {
      out.x = homeX;
      out.y = 0;
      out.z = homeZ - 0.18;
      out.yaw = Math.PI;
      out.state = 'attack';
      out.attackVariant = 'slash';
      return out;
    }
    return {
      x: homeX,
      y: 0,
      z: homeZ - 0.18,
      yaw: Math.PI,
      state: 'attack',
      attackVariant: 'slash',
    };
  }

  const moving = Math.sin(phase * 0.7) > 0.15;
  const x = homeX + Math.sin(phase) * 0.12;
  const z = homeZ + Math.cos(phase * 0.9) * 0.16;
  // At ease the heirs face the south terrace visitor; the braid, laurel and sash read at a glance.
  // A large-household portrait also keeps its front-facing stance while shuffling.
  const yaw = largeHousehold ? 0 : moving
    ? Math.atan2(Math.cos(phase), -Math.sin(phase * 0.9))
    : 0;

  if (out) {
    out.x = x;
    out.y = 0;
    out.z = z;
    out.yaw = yaw;
    out.state = moving ? 'move' : 'idle';
    out.attackVariant = undefined;
    return out;
  }
  return {
    x,
    y: 0,
    z,
    yaw,
    state: moving ? 'move' : 'idle',
  };
}

export function computeHouseholdHoundPatrolPose(
  elapsed: number,
  out?: PatrolPose,
): PatrolPose {
  const cx = -8.0;
  const cz = 10.55;
  const radius = 1.2;
  const cycle = elapsed * 0.78;
  // Pause to sniff & wag tail periodically
  const sniffGate = Math.sin(cycle * 0.45);
  const moving = sniffGate > -0.35;
  const angle = cycle * 0.85;
  const x = cx + Math.cos(angle) * radius;
  const z = cz + Math.sin(angle) * radius;
  const tx = -Math.sin(angle);
  const tz = Math.cos(angle);

  if (out) {
    out.x = x;
    out.y = 0;
    out.z = z;
    out.yaw = Math.atan2(tx, tz);
    out.state = moving ? 'move' : 'idle';
    return out;
  }
  return {
    x,
    y: 0,
    z,
    yaw: Math.atan2(tx, tz),
    state: moving ? 'move' : 'idle',
  };
}

export class NpcCrowdController {
  readonly citizenPoses: PatrolPose[];
  readonly spousePose: PatrolPose = { x: -7.6, y: 0, z: 10.55, yaw: 0, state: 'idle' };
  readonly heirPoses: PatrolPose[];
  readonly houndPose: PatrolPose = { x: -8.0, y: 0, z: 11.75, yaw: 0, state: 'idle' };

  constructor(maxCitizens = 7, maxHeirs = 4) {
    this.citizenPoses = Array.from({ length: maxCitizens }, (_, idx) =>
      computeCitizenPatrolPose({ index: idx, elapsed: 0, count: maxCitizens }),
    );
    this.heirPoses = Array.from({ length: maxHeirs }, (_, idx) =>
      computeHeirCourtyardPose(idx, 0, false),
    );
  }

  /**
   * Grow the council ring so every living citizen has a pose. Never shrinks:
   * dropped citizens simply stop being updated (update() clamps to the count).
   */
  ensureCitizens(count: number): number {
    const safeCount = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
    if (safeCount > this.citizenPoses.length) {
      // Re-seat the WHOLE ring at the new count: a half-old, half-new arc
      // would leave clumps and gaps where the 7-seat formula met the wider one.
      this.citizenPoses.length = 0;
      for (let index = 0; index < safeCount; index += 1) {
        this.citizenPoses.push(computeCitizenPatrolPose({ index, elapsed: 0, count: safeCount }));
      }
    }
    return this.citizenPoses.length;
  }

  update(
    elapsed: number,
    citizenCount: number,
    heirMartialFlags: readonly boolean[],
  ): void {
    const safeElapsed = Number.isFinite(elapsed) ? elapsed : 0;
    const requested = Number.isFinite(citizenCount) ? Math.max(0, Math.floor(citizenCount)) : 0;
    // Auto-grow: the ring seats every living citizen (no silent 7-seat cap).
    if (requested > this.citizenPoses.length) this.ensureCitizens(requested);
    const cCount = Math.min(this.citizenPoses.length, requested);
    for (let i = 0; i < cCount; i++) {
      computeCitizenPatrolPose(
        { index: i, elapsed: safeElapsed, count: cCount },
        this.citizenPoses[i],
      );
    }

    const hCount = Math.min(this.heirPoses.length, heirMartialFlags.length);
    computeSpousePatrolPose(safeElapsed, this.spousePose, hCount);
    for (let i = 0; i < hCount; i++) {
      computeHeirCourtyardPose(
        i,
        safeElapsed,
        Boolean(heirMartialFlags[i]),
        this.heirPoses[i],
        hCount,
      );
    }

    computeHouseholdHoundPatrolPose(safeElapsed, this.houndPose);
  }
}

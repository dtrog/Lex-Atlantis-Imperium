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
    .slice(0, 7)
    .map((a) => `${a.id}|${a.role}|${a.name}|${a.officeTitle}`)
    .join(';');

  const heirsKey = campaign.dynasty.heirs
    .slice(0, 4)
    .map((h) => `${h.id}|${h.name}|${h.doctrineFocus}`)
    .join(';');

  const rivalsKey = campaign.rivalFactions
    .map(
      (r) =>
        `${r.id}|${r.disenfranchised ? 1 : 0}|${r.leaderName}|${r.stigmatizedSuffix}|${r.influence}`,
    )
    .join(';');

  const theme: VisualThemeId = campaign.visualTheme ?? 'imperial_gold';
  const gender = campaign.profile.gender === 'female' ? 'female' : 'male';

  return [
    campaign.profile.name,
    gender,
    theme,
    officeTitle,
    agentsKey,
    campaign.dynasty.houseName,
    String(campaign.dynasty.generation),
    campaign.dynasty.spouseName ?? '',
    heirsKey,
    String(campaign.gladiatorWins),
    rivalsKey,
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
  maxX: 14,
  minZ: -18.5,
  maxZ: 14,
} as const;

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
    nextX = clampFinite(
      nextX + (vx / len) * speed * dt,
      SOVEREIGN_BOUNDS.minX,
      SOVEREIGN_BOUNDS.maxX,
    );
    nextZ = clampFinite(
      nextZ + (vz / len) * speed * dt,
      SOVEREIGN_BOUNDS.minZ,
      SOVEREIGN_BOUNDS.maxZ,
    );
    nextYaw = Math.atan2(vx, vz);
    targetX = null;
    targetZ = null;
    moving = true;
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
      nextX = clampFinite(
        nextX + (dx / dist) * stepDist,
        SOVEREIGN_BOUNDS.minX,
        SOVEREIGN_BOUNDS.maxX,
      );
      nextZ = clampFinite(
        nextZ + (dz / dist) * stepDist,
        SOVEREIGN_BOUNDS.minZ,
        SOVEREIGN_BOUNDS.maxZ,
      );
      nextYaw = Math.atan2(dx, dz);
      moving = true;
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

export type FrontierSkirmishPhase =
  | 'ambient_patrol'
  | 'skirmish_charge'
  | 'skirmish_impact'
  | 'skirmish_rout'
  | 'skirmish_rally';

const RAIDER_HOME_POSITIONS: ReadonlyArray<readonly [number, number]> = [
  [-1.8, -1.1],
  [1.8, -1.1],
  [-0.9, -2.0],
  [1.1, -2.0],
];

export class BarbarianFrontierSimulator {
  private phase: FrontierSkirmishPhase = 'ambient_patrol';
  private phaseTime = 0;
  private elapsed = 0;
  private sparCooldown = 1.6;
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

  getPhase(): FrontierSkirmishPhase {
    return this.phase;
  }

  getActors(): readonly SimulatedActorPose[] {
    return [this.warlord, ...this.raiders];
  }

  private worldCoords(
    pose: SimulatedActorPose,
    yOffset = 0.95,
  ): [number, number, number] {
    return [
      FRONTIER_CENTER_WORLD[0] + pose.x,
      FRONTIER_CENTER_WORLD[1] + pose.y + yOffset,
      FRONTIER_CENTER_WORLD[2] + pose.z,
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
      this.revision += 1;
      actor.stateRevision = this.revision;
    }
  }

  triggerSkirmish(): WorldVfxCue[] {
    this.cuesScratch.length = 0;
    this.enterSkirmishPhase('skirmish_charge');
    return this.cuesScratch;
  }

  private enterSkirmishPhase(next: FrontierSkirmishPhase): void {
    this.phase = next;
    this.phaseTime = 0;

    if (next === 'skirmish_charge') {
      this.setActorState(this.warlord, 'attack', 'slam', undefined, true);
      this.raiders.forEach((r, idx) => {
        this.setActorState(
          r,
          idx < 2 ? 'attack' : 'move',
          'slash',
          undefined,
          true,
        );
      });
      this.cuesScratch.push(
        {
          kind: 'slashArc',
          actorId: 'warlord',
          origin: this.worldCoords(this.warlord, 1.05),
          directionYaw: this.warlord.yaw,
          element: 'pyro',
          scale: 1.25,
        },
        {
          kind: 'shockwaveRing',
          actorId: 'warlord',
          position: this.worldCoords(this.warlord, 0.08),
          element: 'pyro',
          maxRadius: 2.4,
        },
      );
    } else if (next === 'skirmish_impact') {
      this.setActorState(this.warlord, 'hit', undefined, 0x3ee8d2, true);
      this.raiders.forEach((r) => {
        this.setActorState(r, 'hit', undefined, 0x62e6cb, true);
      });
      this.cuesScratch.push(
        {
          kind: 'hitBurst',
          actorId: 'warlord',
          position: this.worldCoords(this.warlord, 1.0),
          element: 'aether',
          count: 22,
        },
        {
          kind: 'callout',
          actorId: 'warlord',
          position: this.worldCoords(this.warlord, 2.05),
          text: '-42 LEX STRIKE',
          color: '#3EE8D2',
        },
      );
    } else if (next === 'skirmish_rout') {
      this.setActorState(this.warlord, 'defeat', undefined, undefined, true);
      this.raiders.forEach((r, idx) => {
        if (idx < 2) {
          this.setActorState(r, 'defeat', undefined, undefined, true);
        } else {
          this.setActorState(r, 'hit', undefined, 0xff6e2e, true);
        }
      });
      this.cuesScratch.push(
        {
          kind: 'shockwaveRing',
          actorId: 'warlord',
          position: this.worldCoords(this.warlord, 0.08),
          element: 'imperial',
          maxRadius: 2.6,
        },
        {
          kind: 'callout',
          actorId: 'warlord',
          position: this.worldCoords(this.warlord, 1.9),
          text: 'HORDE ROUTED!',
          color: '#F5DBA0',
        },
      );
    } else if (next === 'skirmish_rally') {
      this.setActorState(this.warlord, 'move', undefined, undefined, true);
      this.raiders.forEach((r) => {
        this.setActorState(r, 'move', undefined, undefined, true);
      });
      this.cuesScratch.push({
        kind: 'callout',
        actorId: 'warlord',
        position: this.worldCoords(this.warlord, 1.95),
        text: 'RALLYING',
        color: '#F08E8E',
      });
    } else {
      this.setActorState(this.warlord, 'idle');
      this.raiders.forEach((r) => this.setActorState(r, 'idle'));
    }
  }

  step(dt: number): readonly WorldVfxCue[] {
    const safeDt = clampDt(dt);
    this.cuesScratch.length = 0;
    this.elapsed += safeDt;
    this.phaseTime += safeDt;

    if (this.phase === 'ambient_patrol') {
      // Warlord paces slowly near watchfires; raiders alternate patrol & sparring
      const wCycle = Math.sin(this.elapsed * 0.9);
      const warlordMoving = Math.abs(Math.cos(this.elapsed * 0.9)) > 0.35;
      this.warlord.x = clampFinite(wCycle * 0.75, -2.5, 2.5);
      this.warlord.z = -0.2 + Math.cos(this.elapsed * 0.45) * 0.28;
      this.warlord.yaw = Math.cos(this.elapsed * 0.9) >= 0 ? 0.25 : -0.25;

      this.sparCooldown -= safeDt;
      if (this.sparCooldown <= 0) {
        this.sparCooldown = 2.8;
        this.setActorState(this.warlord, 'attack', 'slam', undefined, true);
        this.setActorState(this.raiders[0], 'attack', 'slash', undefined, true);
        this.setActorState(this.raiders[1], 'hit', undefined, 0xff6e2e, true);
        this.cuesScratch.push(
          {
            kind: 'slashArc',
            actorId: 'raider_0',
            origin: this.worldCoords(this.raiders[0], 0.9),
            directionYaw: this.raiders[0].yaw,
            element: 'pyro',
            scale: 0.85,
          },
          {
            kind: 'hitBurst',
            actorId: 'raider_1',
            position: this.worldCoords(this.raiders[1], 0.9),
            element: 'pyro',
            count: 10,
          },
        );
      } else {
        if (this.phaseTime > 0.65) {
          this.setActorState(this.warlord, warlordMoving ? 'move' : 'idle');
        }
        this.raiders.forEach((r, idx) => {
          const [hx, hz] = RAIDER_HOME_POSITIONS[idx];
          const phase = this.elapsed * (0.85 + idx * 0.14) + idx * 1.4;
          const dx = Math.sin(phase) * 0.45;
          const dz = Math.cos(phase * 0.7) * 0.35;
          r.x = clampFinite(hx + dx, -2.6, 2.6);
          r.z = clampFinite(hz + dz, -2.6, 0.6);
          r.yaw = Math.atan2(Math.cos(phase), -Math.sin(phase * 0.7));
          const isMoving = Math.abs(Math.cos(phase)) > 0.3;
          if (this.phaseTime > 0.65) {
            this.setActorState(r, isMoving ? 'move' : 'idle');
          }
        });
      }
      return this.cuesScratch;
    }

    const skirmishDurations: Record<
      Exclude<FrontierSkirmishPhase, 'ambient_patrol'>,
      number
    > = {
      skirmish_charge: 0.55,
      skirmish_impact: 0.55,
      skirmish_rout: 1.4,
      skirmish_rally: 0.75,
    };

    if (this.phase === 'skirmish_charge') {
      this.warlord.z = lerp(this.warlord.z, 0.35, safeDt * 4);
      this.raiders.forEach((r, idx) => {
        const [, hz] = RAIDER_HOME_POSITIONS[idx];
        r.z = lerp(r.z, hz + 0.55, safeDt * 4);
      });
    } else if (this.phase === 'skirmish_rally') {
      this.warlord.x = lerp(this.warlord.x, 0, safeDt * 5);
      this.warlord.z = lerp(this.warlord.z, -0.2, safeDt * 5);
      this.raiders.forEach((r, idx) => {
        const [hx, hz] = RAIDER_HOME_POSITIONS[idx];
        r.x = lerp(r.x, hx, safeDt * 5);
        r.z = lerp(r.z, hz, safeDt * 5);
      });
    }

    const dur = skirmishDurations[this.phase];
    if (this.phaseTime >= dur) {
      if (this.phase === 'skirmish_charge') {
        this.enterSkirmishPhase('skirmish_impact');
      } else if (this.phase === 'skirmish_impact') {
        this.enterSkirmishPhase('skirmish_rout');
      } else if (this.phase === 'skirmish_rout') {
        this.enterSkirmishPhase('skirmish_rally');
      } else {
        this.enterSkirmishPhase('ambient_patrol');
      }
    }

    return this.cuesScratch;
  }
}

export interface CitizenPatrolInput {
  index: number;
  elapsed: number;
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
  const baseAngle = ((input.index - 3) / 6) * Math.PI * 0.95;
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

export function computeSpousePatrolPose(
  elapsed: number,
  out?: PatrolPose,
): PatrolPose {
  const t = elapsed * 0.42;
  const moving = Math.sin(t * 0.65) > -0.25;
  const x = -7.5 + Math.sin(t) * 0.65;
  const z = 6.7 + Math.cos(t * 0.8) * 0.45;
  const vx = Math.cos(t) * 0.65;
  const vz = -Math.sin(t * 0.8) * 0.45 * 0.8;
  const yaw = moving
    ? Math.atan2(vx, vz)
    : Math.atan2(-8.2 - x, 7.6 - z);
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
): PatrolPose {
  const homeX = -8.8 + index * 0.95;
  const homeZ = 8.6;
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
  const x = homeX + Math.sin(phase) * 0.32;
  const z = homeZ + Math.cos(phase * 0.9) * 0.26;
  const yaw = moving
    ? Math.atan2(Math.cos(phase), -Math.sin(phase * 0.9))
    : Math.atan2(-8.2 - x, 7.6 - z);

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
  const cx = -8.2;
  const cz = 7.6;
  const radius = 1.35;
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
  readonly spousePose: PatrolPose = { x: -7.5, y: 0, z: 6.7, yaw: 0, state: 'idle' };
  readonly heirPoses: PatrolPose[];
  readonly houndPose: PatrolPose = { x: -7.1, y: 0, z: 7.9, yaw: 0, state: 'idle' };

  constructor(maxCitizens = 7, maxHeirs = 4) {
    this.citizenPoses = Array.from({ length: maxCitizens }, (_, idx) =>
      computeCitizenPatrolPose({ index: idx, elapsed: 0 }),
    );
    this.heirPoses = Array.from({ length: maxHeirs }, (_, idx) =>
      computeHeirCourtyardPose(idx, 0, false),
    );
  }

  update(
    elapsed: number,
    citizenCount: number,
    heirMartialFlags: readonly boolean[],
  ): void {
    const safeElapsed = Number.isFinite(elapsed) ? elapsed : 0;
    const cCount = Math.min(this.citizenPoses.length, Math.max(0, citizenCount));
    for (let i = 0; i < cCount; i++) {
      computeCitizenPatrolPose(
        { index: i, elapsed: safeElapsed },
        this.citizenPoses[i],
      );
    }

    computeSpousePatrolPose(safeElapsed, this.spousePose);

    const hCount = Math.min(this.heirPoses.length, heirMartialFlags.length);
    for (let i = 0; i < hCount; i++) {
      computeHeirCourtyardPose(
        i,
        safeElapsed,
        Boolean(heirMartialFlags[i]),
        this.heirPoses[i],
      );
    }

    computeHouseholdHoundPatrolPose(safeElapsed, this.houndPose);
  }
}

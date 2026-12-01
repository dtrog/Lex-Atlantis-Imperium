import type {
  AICompanionId,
  CampaignState,
  NationStance,
  NationState,
} from '../../game/types';
import type {
  ActorAnimState,
  AttackVariant,
  HeroGender,
  HumanoidArchetype,
  VfxElementTheme,
  VisualThemeId,
} from '../scene3d';

export const CITADEL_CLEARANCE = {
  floorTopY: 0.0,
  lowerPlinthTopY: 0.36,
  lowerPlinthBottomRadius: 3.6,
  lowerPlinthClearanceRadius: 3.75,
  upperPlinthTopY: 0.805,
  upperPlinthPodiumRadius: 1.6,
  keepBodyRadius: 1.18,
  buttressAnglesRad: [
    Math.PI * 0.25,
    Math.PI * 0.75,
    Math.PI * 1.25,
    Math.PI * 1.75,
  ] as readonly number[],
  pylonOrbitRadius: 4.65,
  pylonPedestalRadius: 0.46,
  pylonClearanceDist: 0.72,
  courtyardMinRadius: 5.45,
  courtyardMaxRadius: 7.65,
} as const;

export type CitadelActorFaction = 'player' | 'allied' | 'hostile';
export type CitadelActorBehavior =
  | 'courtyard_duelist'
  | 'podium_guard'
  | 'pylon_patrol';

export interface CitadelPylonObstacle {
  id: string;
  name: string;
  stance: NationStance;
  regulatoryGrip: number;
  index: number;
  angle: number;
  x: number;
  z: number;
}

export interface CitadelSimActor {
  id: string;
  name: string;
  roleLabel: string;
  archetype: HumanoidArchetype;
  faction: CitadelActorFaction;
  behavior: CitadelActorBehavior;
  isHologram: boolean;
  isSimulacrum: boolean;
  nationId?: string;
  scale: number;
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeY: number;
  homeZ: number;
  facingYaw: number;
  homeYaw: number;
  hp: number;
  maxHp: number;
  animState: ActorAnimState;
  attackVariant: AttackVariant;
  stateTimer: number;
  stateDuration: number;
  animRevision: number;
  attackCooldown: number;
  respawnTimer: number;
  patrolRadius: number;
  patrolAngle: number;
  patrolDirection: number;
  patrolPauseTimer: number;
  patrolTargetIdx: number;
  hitFlashColor: number;
  phaseOffset: number;
}

export type CitadelVfxEvent =
  | {
      kind: 'slash';
      x: number;
      y: number;
      z: number;
      directionYaw: number;
      element: VfxElementTheme;
      scale: number;
      duration: number;
    }
  | {
      kind: 'projectile';
      fromX: number;
      fromY: number;
      fromZ: number;
      toX: number;
      toY: number;
      toZ: number;
      element: VfxElementTheme;
      arcHeight: number;
      duration: number;
      spawnHitBurstOnImpact: boolean;
      attackerId?: string;
      targetActorId?: string;
      damage?: number;
      calloutText?: string;
    }
  | {
      kind: 'hitBurst';
      x: number;
      y: number;
      z: number;
      element: VfxElementTheme;
      count: number;
      speed: number;
      duration: number;
    }
  | {
      kind: 'shockwave';
      x: number;
      y: number;
      z: number;
      element: VfxElementTheme;
      maxRadius: number;
      duration: number;
    }
  | {
      kind: 'callout';
      x: number;
      y: number;
      z: number;
      text: string;
      color: string;
      duration: number;
      riseDistance: number;
      scale: number;
    };

export interface CitadelSimulationState {
  actors: CitadelSimActor[];
  pylons: CitadelPylonObstacle[];
  skirmishActive: boolean;
  visualTheme: VisualThemeId;
  gender: HeroGender;
  companionId: AICompanionId;
  selectedEntityId: string;
  pendingVfx: CitadelVfxEvent[];
  strikeCount: number;
  skirmishExchangeTimer: number;
}

const DEFAULT_ATTACK_DURATION = 0.52;
const DEFAULT_HIT_DURATION = 0.36;
const DEFAULT_DEFEAT_HOLD_DURATION = 2.4;
const COURTYARD_SPEED = 1.45;
const PATROL_ANGULAR_SPEED = 0.22;

const scratchClampOut = { x: 0, z: 0 };

export function themeToVfxElement(theme?: VisualThemeId): VfxElementTheme {
  switch (theme) {
    case 'cyber_cyan':
      return 'volt';
    case 'crimson_siege':
      return 'pyro';
    case 'obsidian_eclipse':
      return 'void';
    case 'imperial_gold':
    default:
      return 'imperial';
  }
}

export function themeToCalloutHex(theme?: VisualThemeId): string {
  switch (theme) {
    case 'cyber_cyan':
      return '#3EE8D2';
    case 'crimson_siege':
      return '#FF6E2E';
    case 'obsidian_eclipse':
      return '#A864F0';
    case 'imperial_gold':
    default:
      return '#F5DBA0';
  }
}

export function companionToColorHex(companionId: AICompanionId): number {
  switch (companionId) {
    case 'justiciar':
      return 0xf2c45a;
    case 'sentinel':
      return 0xff6e42;
    case 'logician':
    default:
      return 0x3ee8d2;
  }
}

export function isRaycastClick(
  dx: number,
  dy: number,
  threshold = 5,
): boolean {
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || !Number.isFinite(threshold)) {
    return false;
  }
  return Math.hypot(dx, dy) < threshold;
}

export function computePylonPositions(
  nations: readonly NationState[],
): CitadelPylonObstacle[] {
  const count = Math.max(1, nations.length);
  return nations.map((nation, idx) => {
    const angle = (idx / count) * Math.PI * 2;
    return {
      id: `pylon_${nation.id}`,
      name: nation.name,
      stance: nation.stance,
      regulatoryGrip: nation.regulatoryGrip,
      index: idx,
      angle,
      x: Math.cos(angle) * CITADEL_CLEARANCE.pylonOrbitRadius,
      z: Math.sin(angle) * CITADEL_CLEARANCE.pylonOrbitRadius,
    };
  });
}

export function clampCourtyardPosition(
  x: number,
  z: number,
  pylons: readonly CitadelPylonObstacle[],
  out: { x: number; z: number } = { x: 0, z: 0 },
): { x: number; z: number } {
  let nx = Number.isFinite(x) ? x : CITADEL_CLEARANCE.courtyardMinRadius;
  let nz = Number.isFinite(z) ? z : 0;

  let r = Math.hypot(nx, nz);
  if (r < 0.0001) {
    nx = CITADEL_CLEARANCE.courtyardMinRadius;
    nz = 0;
    r = CITADEL_CLEARANCE.courtyardMinRadius;
  }

  if (r < CITADEL_CLEARANCE.courtyardMinRadius) {
    const scale = CITADEL_CLEARANCE.courtyardMinRadius / r;
    nx *= scale;
    nz *= scale;
  } else if (r > CITADEL_CLEARANCE.courtyardMaxRadius) {
    const scale = CITADEL_CLEARANCE.courtyardMaxRadius / r;
    nx *= scale;
    nz *= scale;
  }

  const minPylonDist = CITADEL_CLEARANCE.pylonClearanceDist;
  for (let i = 0; i < pylons.length; i++) {
    const p = pylons[i];
    const dx = nx - p.x;
    const dz = nz - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist < minPylonDist) {
      if (dist < 0.0001) {
        const angle = p.angle;
        nx = p.x + Math.cos(angle) * minPylonDist;
        nz = p.z + Math.sin(angle) * minPylonDist;
      } else {
        const push = minPylonDist / dist;
        nx = p.x + dx * push;
        nz = p.z + dz * push;
      }
      const pushedR = Math.hypot(nx, nz);
      if (pushedR < CITADEL_CLEARANCE.courtyardMinRadius && pushedR > 0.0001) {
        const scale = CITADEL_CLEARANCE.courtyardMinRadius / pushedR;
        nx *= scale;
        nz *= scale;
      } else if (pushedR > CITADEL_CLEARANCE.courtyardMaxRadius) {
        const scale = CITADEL_CLEARANCE.courtyardMaxRadius / pushedR;
        nx *= scale;
        nz *= scale;
      }
    }
  }

  out.x = nx;
  out.z = nz;
  return out;
}

function yawBetween(fromX: number, fromZ: number, toX: number, toZ: number): number {
  return Math.atan2(toX - fromX, toZ - fromZ);
}

function buildHostileActors(
  campaign: CampaignState,
  pylons: readonly CitadelPylonObstacle[],
): CitadelSimActor[] {
  const hostileNations = campaign.nations.filter((n) => n.stance === 'hostile');
  const hostiles: CitadelSimActor[] = [];

  const primaryNation = hostileNations[0];
  const primaryHome = clampCourtyardPosition(5.95, 0.95, pylons, { x: 0, z: 0 });
  hostiles.push({
    id: 'citadel_infiltrator_0',
    name: primaryNation
      ? `${primaryNation.name.split(' ')[0]} Infiltrator`
      : 'Threat Simulacrum α',
    roleLabel: primaryNation ? 'Hostile Infiltrator' : 'Training Simulacrum',
    archetype: 'infiltrator',
    faction: 'hostile',
    behavior: 'courtyard_duelist',
    isHologram: true,
    isSimulacrum: !primaryNation,
    nationId: primaryNation?.id,
    scale: 0.86,
    x: primaryHome.x,
    y: CITADEL_CLEARANCE.floorTopY,
    z: primaryHome.z,
    homeX: primaryHome.x,
    homeY: CITADEL_CLEARANCE.floorTopY,
    homeZ: primaryHome.z,
    facingYaw: yawBetween(primaryHome.x, primaryHome.z, 3.85, 4.25),
    homeYaw: yawBetween(primaryHome.x, primaryHome.z, 3.85, 4.25),
    hp: 100,
    maxHp: 100,
    animState: 'idle',
    attackVariant: 'slash',
    stateTimer: 0,
    stateDuration: 1,
    animRevision: 1,
    attackCooldown: 1.1,
    respawnTimer: 0,
    patrolRadius: 0,
    patrolAngle: 0,
    patrolDirection: 1,
    patrolPauseTimer: 0,
    patrolTargetIdx: 0,
    hitFlashColor: 0xff4438,
    phaseOffset: 1.7,
  });

  if (hostileNations.length >= 2) {
    const secondNation = hostileNations[1];
    const pylon = pylons.find((p) => p.id === `pylon_${secondNation.id}`);
    const rawX = pylon ? Math.cos(pylon.angle - 0.08) * 5.87 : -5.85;
    const rawZ = pylon ? Math.sin(pylon.angle - 0.08) * 5.87 : 0.45;
    const secHome =
      secondNation.id === 'eurasia'
        ? clampCourtyardPosition(-5.85, 0.45, pylons, { x: 0, z: 0 })
        : clampCourtyardPosition(rawX, rawZ, pylons, { x: 0, z: 0 });
    const angle0 = Math.atan2(secHome.z, secHome.x);
    hostiles.push({
      id: 'citadel_infiltrator_1',
      name: `${secondNation.name.split(' ')[0]} Raider`,
      roleLabel: 'Hostile Raider',
      archetype: 'barbarian_raider',
      faction: 'hostile',
      behavior: 'courtyard_duelist',
      isHologram: false,
      isSimulacrum: false,
      nationId: secondNation.id,
      scale: 0.86,
      x: secHome.x,
      y: CITADEL_CLEARANCE.floorTopY,
      z: secHome.z,
      homeX: secHome.x,
      homeY: CITADEL_CLEARANCE.floorTopY,
      homeZ: secHome.z,
      facingYaw: yawBetween(secHome.x, secHome.z, 0, 0),
      homeYaw: yawBetween(secHome.x, secHome.z, 0, 0),
      hp: 110,
      maxHp: 110,
      animState: 'idle',
      attackVariant: 'slam',
      stateTimer: 0,
      stateDuration: 1,
      animRevision: 1,
      attackCooldown: 1.8,
      respawnTimer: 0,
      patrolRadius: Math.hypot(secHome.x, secHome.z),
      patrolAngle: angle0,
      patrolDirection: 1,
      patrolPauseTimer: 0.6,
      patrolTargetIdx: 0,
      hitFlashColor: 0xff5533,
      phaseOffset: 2.9,
    });
  }

  return hostiles;
}

export function buildCitadelActors(campaign: CampaignState): CitadelSimActor[] {
  const pylons = computePylonPositions(campaign.nations);
  const archivistAgent = campaign.autonomousAgents[0];
  const citizenAgent =
    campaign.autonomousAgents[6] ?? campaign.autonomousAgents[1];

  const archivistAngle = 0.45;
  const archivistRadius = 5.65;
  const archivistPos = clampCourtyardPosition(
    Math.cos(archivistAngle) * archivistRadius,
    Math.sin(archivistAngle) * archivistRadius,
    pylons,
    { x: 0, z: 0 },
  );

  const citizenAngle = 0.45 + Math.PI;
  const citizenRadius = 5.85;
  const citizenPos = clampCourtyardPosition(
    Math.cos(citizenAngle) * citizenRadius,
    Math.sin(citizenAngle) * citizenRadius,
    pylons,
    { x: 0, z: 0 },
  );

  const sovPos = clampCourtyardPosition(3.85, 4.25, pylons, { x: 0, z: 0 });
  const vanPos = clampCourtyardPosition(2.45, 5.15, pylons, { x: 0, z: 0 });

  const actors: CitadelSimActor[] = [
    {
      id: 'citadel_sovereign',
      name: campaign.profile.name || 'Sovereign',
      roleLabel: 'Player Sovereign',
      archetype: 'sovereign',
      faction: 'player',
      behavior: 'courtyard_duelist',
      isHologram: false,
      isSimulacrum: false,
      scale: 0.9,
      x: sovPos.x,
      y: CITADEL_CLEARANCE.floorTopY,
      z: sovPos.z,
      homeX: sovPos.x,
      homeY: CITADEL_CLEARANCE.floorTopY,
      homeZ: sovPos.z,
      facingYaw: yawBetween(sovPos.x, sovPos.z, 5.95, 0.95),
      homeYaw: yawBetween(sovPos.x, sovPos.z, 5.95, 0.95),
      hp: 150,
      maxHp: 150,
      animState: 'idle',
      attackVariant: 'slash',
      stateTimer: 0,
      stateDuration: 1,
      animRevision: 1,
      attackCooldown: 1.4,
      respawnTimer: 0,
      patrolRadius: 0,
      patrolAngle: 0,
      patrolDirection: 1,
      patrolPauseTimer: 0,
      patrolTargetIdx: 0,
      hitFlashColor: 0xff4438,
      phaseOffset: 0.1,
    },
    {
      id: 'citadel_sentinel_east',
      name: 'Praetorian Sentinel (East)',
      roleLabel: 'Upper Plinth Guard',
      archetype: 'citadel_sentinel',
      faction: 'allied',
      behavior: 'podium_guard',
      isHologram: false,
      isSimulacrum: false,
      scale: 0.84,
      x: CITADEL_CLEARANCE.upperPlinthPodiumRadius,
      y: CITADEL_CLEARANCE.upperPlinthTopY,
      z: 0,
      homeX: CITADEL_CLEARANCE.upperPlinthPodiumRadius,
      homeY: CITADEL_CLEARANCE.upperPlinthTopY,
      homeZ: 0,
      facingYaw: Math.PI / 2,
      homeYaw: Math.PI / 2,
      hp: 120,
      maxHp: 120,
      animState: 'idle',
      attackVariant: 'cast',
      stateTimer: 0,
      stateDuration: 1,
      animRevision: 1,
      attackCooldown: 2.6,
      respawnTimer: 0,
      patrolRadius: 0,
      patrolAngle: 0,
      patrolDirection: 1,
      patrolPauseTimer: 0,
      patrolTargetIdx: 0,
      hitFlashColor: 0x3ee8d2,
      phaseOffset: 0.8,
    },
    {
      id: 'citadel_sentinel_south',
      name: 'Praetorian Sentinel (South)',
      roleLabel: 'Upper Plinth Guard',
      archetype: 'citadel_sentinel',
      faction: 'allied',
      behavior: 'podium_guard',
      isHologram: false,
      isSimulacrum: false,
      scale: 0.84,
      x: 0,
      y: CITADEL_CLEARANCE.upperPlinthTopY,
      z: CITADEL_CLEARANCE.upperPlinthPodiumRadius,
      homeX: 0,
      homeY: CITADEL_CLEARANCE.upperPlinthTopY,
      homeZ: CITADEL_CLEARANCE.upperPlinthPodiumRadius,
      facingYaw: 0,
      homeYaw: 0,
      hp: 120,
      maxHp: 120,
      animState: 'idle',
      attackVariant: 'thrust',
      stateTimer: 0,
      stateDuration: 1,
      animRevision: 1,
      attackCooldown: 3.4,
      respawnTimer: 0,
      patrolRadius: 0,
      patrolAngle: 0,
      patrolDirection: 1,
      patrolPauseTimer: 0,
      patrolTargetIdx: 0,
      hitFlashColor: 0x3ee8d2,
      phaseOffset: 1.5,
    },
    {
      id: 'citadel_sentinel_vanguard',
      name: 'Praetorian Vanguard',
      roleLabel: 'Courtyard Defender',
      archetype: 'citadel_sentinel',
      faction: 'allied',
      behavior: 'courtyard_duelist',
      isHologram: false,
      isSimulacrum: false,
      scale: 0.86,
      x: vanPos.x,
      y: CITADEL_CLEARANCE.floorTopY,
      z: vanPos.z,
      homeX: vanPos.x,
      homeY: CITADEL_CLEARANCE.floorTopY,
      homeZ: vanPos.z,
      facingYaw: yawBetween(vanPos.x, vanPos.z, 5.95, 0.95),
      homeYaw: yawBetween(vanPos.x, vanPos.z, 5.95, 0.95),
      hp: 125,
      maxHp: 125,
      animState: 'idle',
      attackVariant: 'thrust',
      stateTimer: 0,
      stateDuration: 1,
      animRevision: 1,
      attackCooldown: 0.9,
      respawnTimer: 0,
      patrolRadius: 0,
      patrolAngle: 0,
      patrolDirection: 1,
      patrolPauseTimer: 0,
      patrolTargetIdx: 0,
      hitFlashColor: 0xff4438,
      phaseOffset: 0.45,
    },
    {
      id: 'citadel_archivist',
      name: archivistAgent?.name ?? 'Aurelia-VII',
      roleLabel: archivistAgent?.officeTitle ?? 'Council Archivist',
      archetype: 'councillor',
      faction: 'allied',
      behavior: 'pylon_patrol',
      isHologram: false,
      isSimulacrum: false,
      scale: 0.84,
      x: archivistPos.x,
      y: CITADEL_CLEARANCE.floorTopY,
      z: archivistPos.z,
      homeX: archivistPos.x,
      homeY: CITADEL_CLEARANCE.floorTopY,
      homeZ: archivistPos.z,
      facingYaw: archivistAngle + Math.PI * 0.5,
      homeYaw: archivistAngle + Math.PI * 0.5,
      hp: 95,
      maxHp: 95,
      animState: 'move',
      attackVariant: 'cast',
      stateTimer: 0,
      stateDuration: 1,
      animRevision: 1,
      attackCooldown: 0,
      respawnTimer: 0,
      patrolRadius: archivistRadius,
      patrolAngle: archivistAngle,
      patrolDirection: 1,
      patrolPauseTimer: 0,
      patrolTargetIdx: 1 % Math.max(1, pylons.length),
      hitFlashColor: 0x3ee8d2,
      phaseOffset: 2.1,
    },
    {
      id: 'citadel_citizen',
      name: citizenAgent?.name ?? 'Mercator-V',
      roleLabel: citizenAgent?.officeTitle ?? 'Autonomous Citizen',
      archetype: 'citizen',
      faction: 'allied',
      behavior: 'pylon_patrol',
      isHologram: false,
      isSimulacrum: false,
      scale: 0.82,
      x: citizenPos.x,
      y: CITADEL_CLEARANCE.floorTopY,
      z: citizenPos.z,
      homeX: citizenPos.x,
      homeY: CITADEL_CLEARANCE.floorTopY,
      homeZ: citizenPos.z,
      facingYaw: citizenAngle - Math.PI * 0.5,
      homeYaw: citizenAngle - Math.PI * 0.5,
      hp: 85,
      maxHp: 85,
      animState: 'move',
      attackVariant: 'cast',
      stateTimer: 0,
      stateDuration: 1,
      animRevision: 1,
      attackCooldown: 0,
      respawnTimer: 0,
      patrolRadius: citizenRadius,
      patrolAngle: citizenAngle,
      patrolDirection: -1,
      patrolPauseTimer: 0,
      patrolTargetIdx: Math.min(4, Math.max(0, pylons.length - 1)),
      hitFlashColor: 0x3ee8d2,
      phaseOffset: 3.3,
    },
  ];

  return actors.concat(buildHostileActors(campaign, pylons));
}

export function createCitadelSimulation(
  campaign: CampaignState,
  skirmishActive = true,
): CitadelSimulationState {
  const pylons = computePylonPositions(campaign.nations);
  const actors = buildCitadelActors(campaign);
  return {
    actors,
    pylons,
    skirmishActive,
    visualTheme: campaign.visualTheme ?? 'imperial_gold',
    gender: campaign.profile.gender ?? 'male',
    companionId: campaign.profile.companionId,
    selectedEntityId: 'citadel_sovereign',
    pendingVfx: [],
    strikeCount: 0,
    skirmishExchangeTimer: 0,
  };
}

export function syncCitadelSimulationWithCampaign(
  sim: CitadelSimulationState,
  campaign: CampaignState,
): boolean {
  sim.pylons = computePylonPositions(campaign.nations);
  sim.visualTheme = campaign.visualTheme ?? 'imperial_gold';
  sim.gender = campaign.profile.gender ?? 'male';
  sim.companionId = campaign.profile.companionId;

  const sov = sim.actors.find((a) => a.id === 'citadel_sovereign');
  if (sov && campaign.profile.name) {
    sov.name = campaign.profile.name;
  }

  const nextHostiles = buildHostileActors(campaign, sim.pylons);
  const currentHostiles = sim.actors.filter((a) => a.faction === 'hostile');

  const changed =
    nextHostiles.length !== currentHostiles.length ||
    nextHostiles.some((nh, idx) => {
      const ch = currentHostiles[idx];
      return (
        !ch ||
        ch.id !== nh.id ||
        ch.archetype !== nh.archetype ||
        ch.nationId !== nh.nationId ||
        ch.isSimulacrum !== nh.isSimulacrum
      );
    });

  if (changed) {
    sim.actors = sim.actors
      .filter((a) => a.faction !== 'hostile')
      .concat(nextHostiles);
    if (
      !sim.actors.some((a) => a.id === sim.selectedEntityId) &&
      !sim.pylons.some((p) => p.id === sim.selectedEntityId)
    ) {
      sim.selectedEntityId = 'citadel_sovereign';
    }
    return true;
  }

  for (let i = 0; i < nextHostiles.length; i++) {
    const nh = nextHostiles[i];
    const existing = currentHostiles.find((ch) => ch.id === nh.id);
    if (existing) {
      existing.name = nh.name;
      existing.roleLabel = nh.roleLabel;
    }
  }
  return false;
}

function setActorAnim(
  actor: CitadelSimActor,
  state: ActorAnimState,
  duration: number,
  variant?: AttackVariant,
  forceRestart = false,
): void {
  const changed = actor.animState !== state || forceRestart;
  actor.animState = state;
  actor.stateTimer = 0;
  actor.stateDuration = duration;
  if (variant) {
    actor.attackVariant = variant;
  }
  if (changed) {
    actor.animRevision += 1;
  }
}

export function applyActorDamage(
  sim: CitadelSimulationState,
  attackerId: string,
  targetId: string,
  damage: number,
  element: VfxElementTheme,
  calloutText?: string,
): void {
  let target: CitadelSimActor | null = null;
  let attacker: CitadelSimActor | null = null;
  for (let i = 0; i < sim.actors.length; i++) {
    const a = sim.actors[i];
    if (a.id === targetId) target = a;
    if (a.id === attackerId) attacker = a;
  }
  if (!target || target.animState === 'defeat') return;

  const safeDamage = Math.max(1, Math.round(Number.isFinite(damage) ? damage : 20));
  target.hp = Math.max(0, target.hp - safeDamage);
  if (attacker) {
    target.facingYaw = yawBetween(target.x, target.z, attacker.x, attacker.z);
  }

  if (target.hp <= 0) {
    target.respawnTimer = DEFAULT_DEFEAT_HOLD_DURATION;
    setActorAnim(target, 'defeat', 0.65, undefined, true);
    sim.pendingVfx.push({
      kind: 'hitBurst',
      x: target.x,
      y: target.y + 0.85,
      z: target.z,
      element,
      count: 20,
      speed: 3.4,
      duration: 0.55,
    });
    sim.pendingVfx.push({
      kind: 'shockwave',
      x: target.x,
      y: target.y + 0.04,
      z: target.z,
      element,
      maxRadius: 1.55,
      duration: 0.55,
    });
    sim.pendingVfx.push({
      kind: 'callout',
      x: target.x,
      y: target.y + 1.45,
      z: target.z,
      text: target.faction === 'hostile' ? 'NEUTRALIZED' : 'FALLEN',
      color: target.faction === 'hostile' ? '#62E6CB' : '#FF6E2E',
      duration: 0.95,
      riseDistance: 0.85,
      scale: 1.0,
    });
  } else {
    target.hitFlashColor = element === 'imperial' ? 0xf5dba0 : element === 'aether' ? 0x62e6cb : 0xff4438;
    setActorAnim(target, 'hit', DEFAULT_HIT_DURATION, undefined, true);
    sim.pendingVfx.push({
      kind: 'hitBurst',
      x: target.x,
      y: target.y + 0.88,
      z: target.z,
      element,
      count: 14,
      speed: 2.6,
      duration: 0.42,
    });
    sim.pendingVfx.push({
      kind: 'callout',
      x: target.x,
      y: target.y + 1.38,
      z: target.z,
      text: calloutText ?? `-${safeDamage}`,
      color: target.faction === 'hostile' ? '#F5DBA0' : '#FF7866',
      duration: 0.78,
      riseDistance: 0.65,
      scale: 0.9,
    });
  }
}

function findActorById(
  sim: CitadelSimulationState,
  id: string,
): CitadelSimActor | null {
  for (let i = 0; i < sim.actors.length; i++) {
    if (sim.actors[i].id === id) return sim.actors[i];
  }
  return null;
}

function findNearestLivingEnemy(
  sim: CitadelSimulationState,
  from: CitadelSimActor,
  wantHostile: boolean,
): CitadelSimActor | null {
  let best: CitadelSimActor | null = null;
  let bestDist = Infinity;
  for (let i = 0; i < sim.actors.length; i++) {
    const candidate = sim.actors[i];
    const isHostile = candidate.faction === 'hostile';
    if (isHostile !== wantHostile) continue;
    if (candidate.animState === 'defeat' || candidate.hp <= 0) continue;
    if (candidate.behavior === 'podium_guard' || candidate.behavior === 'pylon_patrol') {
      continue;
    }
    const d = Math.hypot(candidate.x - from.x, candidate.z - from.z);
    if (d < bestDist) {
      bestDist = d;
      best = candidate;
    }
  }
  return best;
}

function moveActorToward(
  actor: CitadelSimActor,
  targetX: number,
  targetZ: number,
  stopDist: number,
  speed: number,
  dt: number,
  pylons: readonly CitadelPylonObstacle[],
): boolean {
  const dx = targetX - actor.x;
  const dz = targetZ - actor.z;
  const dist = Math.hypot(dx, dz);
  if (dist > 0.001) {
    actor.facingYaw = Math.atan2(dx, dz);
  }
  if (dist <= stopDist) {
    return true;
  }
  const step = Math.min(dist - stopDist, speed * dt);
  const nx = actor.x + (dx / dist) * step;
  const nz = actor.z + (dz / dist) * step;
  const clamped = clampCourtyardPosition(nx, nz, pylons, scratchClampOut);
  actor.x = clamped.x;
  actor.z = clamped.z;
  if (actor.animState !== 'move') {
    setActorAnim(actor, 'move', 1.0);
  }
  return false;
}

function stepPylonPatrolActor(
  actor: CitadelSimActor,
  sim: CitadelSimulationState,
  dt: number,
): void {
  if (actor.patrolPauseTimer > 0) {
    actor.patrolPauseTimer -= dt;
    if (actor.animState !== 'idle') {
      setActorAnim(actor, 'idle', 1.0);
    }
    if (sim.pylons.length > 0) {
      const pylon = sim.pylons[actor.patrolTargetIdx % sim.pylons.length];
      actor.facingYaw = yawBetween(actor.x, actor.z, pylon.x, pylon.z);
    }
    if (actor.patrolPauseTimer <= 0) {
      actor.patrolTargetIdx =
        (actor.patrolTargetIdx + (actor.patrolDirection >= 0 ? 1 : -1) + Math.max(1, sim.pylons.length)) %
        Math.max(1, sim.pylons.length);
      setActorAnim(actor, 'move', 1.0);
    }
    return;
  }

  const prevAngle = actor.patrolAngle;
  actor.patrolAngle =
    (actor.patrolAngle + actor.patrolDirection * PATROL_ANGULAR_SPEED * dt + Math.PI * 2) %
    (Math.PI * 2);

  const rawX = Math.cos(actor.patrolAngle) * actor.patrolRadius;
  const rawZ = Math.sin(actor.patrolAngle) * actor.patrolRadius;
  const clamped = clampCourtyardPosition(rawX, rawZ, sim.pylons, scratchClampOut);
  actor.x = clamped.x;
  actor.z = clamped.z;
  actor.facingYaw =
    actor.patrolAngle + (actor.patrolDirection >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
  if (actor.animState !== 'move') {
    setActorAnim(actor, 'move', 1.0);
  }

  if (sim.pylons.length > 0) {
    const pylon = sim.pylons[actor.patrolTargetIdx % sim.pylons.length];
    const angularDelta = Math.abs(
      Math.atan2(
        Math.sin(actor.patrolAngle - pylon.angle),
        Math.cos(actor.patrolAngle - pylon.angle),
      ),
    );
    const prevDelta = Math.abs(
      Math.atan2(
        Math.sin(prevAngle - pylon.angle),
        Math.cos(prevAngle - pylon.angle),
      ),
    );
    if (angularDelta < 0.08 && prevDelta >= 0.08) {
      actor.patrolPauseTimer = 1.55;
      setActorAnim(actor, 'idle', 1.0);
    }
  }
}

export function stepCitadelSimulation(
  sim: CitadelSimulationState,
  dt: number,
  _elapsed: number,
): void {
  const safeDt = Math.min(0.05, Math.max(0, Number.isFinite(dt) ? dt : 0));
  if (safeDt <= 0) return;

  const sovElement = themeToVfxElement(sim.visualTheme);

  for (let i = 0; i < sim.actors.length; i++) {
    const actor = sim.actors[i];

    // 1. Defeat & Respawn recovery lifecycle
    if (actor.animState === 'defeat') {
      actor.stateTimer = Math.min(actor.stateDuration, actor.stateTimer + safeDt);
      actor.respawnTimer -= safeDt;
      if (actor.respawnTimer <= 0) {
        actor.x = actor.homeX;
        actor.y = actor.homeY;
        actor.z = actor.homeZ;
        actor.facingYaw = actor.homeYaw;
        actor.hp = actor.maxHp;
        actor.attackCooldown = 1.1;
        setActorAnim(actor, 'idle', 1.0, undefined, true);
        sim.pendingVfx.push({
          kind: 'shockwave',
          x: actor.x,
          y: actor.y + 0.04,
          z: actor.z,
          element: actor.faction === 'hostile' ? 'void' : 'aether',
          maxRadius: 1.15,
          duration: 0.45,
        });
      }
      continue;
    }

    // 2. Advance timed one-shot animations (attack / hit -> idle)
    if (actor.animState === 'attack' || actor.animState === 'hit') {
      actor.stateTimer += safeDt;
      if (actor.stateTimer >= actor.stateDuration) {
        setActorAnim(actor, 'idle', 1.0);
      }
      continue;
    }

    if (actor.attackCooldown > 0) {
      actor.attackCooldown = Math.max(0, actor.attackCooldown - safeDt);
    }

    // 3. Autonomous Council Archivist & Citizen pylon inspection patrol
    if (actor.behavior === 'pylon_patrol') {
      stepPylonPatrolActor(actor, sim, safeDt);
      continue;
    }

    // 4. Upper Plinth Praetorian Sentinels (cardinal podiums)
    if (actor.behavior === 'podium_guard') {
      if (sim.skirmishActive && actor.attackCooldown <= 0) {
        const hostile = findNearestLivingEnemy(sim, actor, true);
        if (hostile) {
          actor.facingYaw = yawBetween(actor.x, actor.z, hostile.x, hostile.z);
          setActorAnim(actor, 'attack', DEFAULT_ATTACK_DURATION, 'cast', true);
          actor.attackCooldown = 4.6;
          sim.pendingVfx.push({
            kind: 'shockwave',
            x: actor.x,
            y: actor.y + 0.05,
            z: actor.z,
            element: 'aether',
            maxRadius: 0.85,
            duration: 0.48,
          });
          sim.pendingVfx.push({
            kind: 'projectile',
            fromX: actor.x,
            fromY: actor.y + 1.05,
            fromZ: actor.z,
            toX: hostile.x,
            toY: hostile.y + 0.85,
            toZ: hostile.z,
            element: 'aether',
            arcHeight: 0.75,
            duration: 0.44,
            spawnHitBurstOnImpact: true,
            attackerId: actor.id,
            targetActorId: hostile.id,
            damage: 16,
            calloutText: '-16 WARD',
          });
        }
      } else if (actor.animState !== 'idle') {
        setActorAnim(actor, 'idle', 1.0);
      }
      continue;
    }

    // 5. Courtyard Duelists (Sovereign, Vanguard Sentinel, Hostile Infiltrators)
    if (!sim.skirmishActive) {
      const atHome = moveActorToward(
        actor,
        actor.homeX,
        actor.homeZ,
        0.08,
        COURTYARD_SPEED,
        safeDt,
        sim.pylons,
      );
      if (atHome) {
        actor.facingYaw = actor.homeYaw;
        if (actor.animState !== 'idle') {
          setActorAnim(actor, 'idle', 1.0);
        }
      }
      continue;
    }

    if (actor.id === 'citadel_infiltrator_1') {
      // Secondary raider patrols outer courtyard near 2nd hostile pylon & fires volt/pyro bolts
      actor.patrolAngle =
        (actor.patrolAngle + actor.patrolDirection * 0.25 * safeDt + Math.PI * 2) %
        (Math.PI * 2);
      const targetX = actor.homeX + Math.cos(actor.patrolAngle * 3) * 0.55;
      const targetZ = actor.homeZ + Math.sin(actor.patrolAngle * 3) * 0.55;
      const clamped = clampCourtyardPosition(targetX, targetZ, sim.pylons, scratchClampOut);
      const moved = moveActorToward(
        actor,
        clamped.x,
        clamped.z,
        0.08,
        COURTYARD_SPEED * 0.65,
        safeDt,
        sim.pylons,
      );
      if (moved && actor.attackCooldown <= 0) {
        const vanguard = findActorById(sim, 'citadel_sentinel_vanguard');
        if (vanguard && vanguard.animState !== 'defeat') {
          actor.facingYaw = yawBetween(actor.x, actor.z, vanguard.x, vanguard.z);
          setActorAnim(actor, 'attack', DEFAULT_ATTACK_DURATION, 'slam', true);
          actor.attackCooldown = 3.8;
          sim.pendingVfx.push({
            kind: 'slash',
            x: actor.x,
            y: actor.y + 0.9,
            z: actor.z,
            directionYaw: actor.facingYaw,
            element: 'pyro',
            scale: 0.9,
            duration: 0.35,
          });
        }
      }
      continue;
    }

    if (actor.id === 'citadel_sovereign') {
      const target = findNearestLivingEnemy(sim, actor, true);
      if (!target) {
        const atHome = moveActorToward(
          actor,
          actor.homeX,
          actor.homeZ,
          0.08,
          COURTYARD_SPEED,
          safeDt,
          sim.pylons,
        );
        if (atHome && actor.animState !== 'idle') {
          setActorAnim(actor, 'idle', 1.0);
        }
        continue;
      }
      // Sovereign holds vanguard command range around (4.15, 3.65) and engages with blade/aether
      const cmdPos = clampCourtyardPosition(4.18, 3.68, sim.pylons, scratchClampOut);
      const distToTarget = Math.hypot(target.x - actor.x, target.z - actor.z);
      if (distToTarget > 2.2) {
        moveActorToward(
          actor,
          cmdPos.x,
          cmdPos.z,
          0.12,
          COURTYARD_SPEED * 0.9,
          safeDt,
          sim.pylons,
        );
      } else {
        actor.facingYaw = yawBetween(actor.x, actor.z, target.x, target.z);
        if (actor.animState !== 'idle') {
          setActorAnim(actor, 'idle', 1.0);
        }
      }
      if (actor.attackCooldown <= 0) {
        actor.facingYaw = yawBetween(actor.x, actor.z, target.x, target.z);
        const variant: AttackVariant = distToTarget <= 1.85 ? 'slash' : 'cast';
        setActorAnim(actor, 'attack', DEFAULT_ATTACK_DURATION, variant, true);
        actor.attackCooldown = 2.7;
        sim.pendingVfx.push({
          kind: 'slash',
          x: actor.x,
          y: actor.y + 0.92,
          z: actor.z,
          directionYaw: actor.facingYaw,
          element: sovElement,
          scale: 1.12,
          duration: 0.36,
        });
        if (distToTarget <= 1.95) {
          applyActorDamage(sim, actor.id, target.id, 30, sovElement);
        } else {
          sim.pendingVfx.push({
            kind: 'projectile',
            fromX: actor.x,
            fromY: actor.y + 1.02,
            fromZ: actor.z,
            toX: target.x,
            toY: target.y + 0.85,
            toZ: target.z,
            element: sovElement,
            arcHeight: 0.38,
            duration: 0.34,
            spawnHitBurstOnImpact: true,
            attackerId: actor.id,
            targetActorId: target.id,
            damage: 28,
          });
        }
      }
      continue;
    }

    if (actor.id === 'citadel_sentinel_vanguard') {
      const target = findNearestLivingEnemy(sim, actor, true);
      if (!target) {
        const atHome = moveActorToward(
          actor,
          actor.homeX,
          actor.homeZ,
          0.08,
          COURTYARD_SPEED,
          safeDt,
          sim.pylons,
        );
        if (atHome && actor.animState !== 'idle') {
          setActorAnim(actor, 'idle', 1.0);
        }
        continue;
      }
      const inRange = moveActorToward(
        actor,
        target.x,
        target.z,
        1.25,
        COURTYARD_SPEED,
        safeDt,
        sim.pylons,
      );
      if (inRange) {
        if (actor.animState !== 'idle') {
          setActorAnim(actor, 'idle', 1.0);
        }
        if (actor.attackCooldown <= 0) {
          actor.facingYaw = yawBetween(actor.x, actor.z, target.x, target.z);
          setActorAnim(actor, 'attack', DEFAULT_ATTACK_DURATION, 'thrust', true);
          actor.attackCooldown = 1.95;
          sim.pendingVfx.push({
            kind: 'slash',
            x: actor.x,
            y: actor.y + 0.88,
            z: actor.z,
            directionYaw: actor.facingYaw,
            element: 'aether',
            scale: 0.96,
            duration: 0.34,
          });
          applyActorDamage(sim, actor.id, target.id, 24, 'aether');
        }
      }
      continue;
    }

    if (actor.id === 'citadel_infiltrator_0') {
      const target =
        findActorById(sim, 'citadel_sentinel_vanguard') ??
        findActorById(sim, 'citadel_sovereign');
      const liveTarget =
        target && target.animState !== 'defeat'
          ? target
          : findNearestLivingEnemy(sim, actor, false);
      if (!liveTarget) {
        if (actor.animState !== 'idle') setActorAnim(actor, 'idle', 1.0);
        continue;
      }
      // Advance into foreground clash zone around (4.72, 2.78) toward Vanguard
      const inRange = moveActorToward(
        actor,
        liveTarget.x,
        liveTarget.z,
        1.25,
        COURTYARD_SPEED * 0.95,
        safeDt,
        sim.pylons,
      );
      if (inRange) {
        if (actor.animState !== 'idle') {
          setActorAnim(actor, 'idle', 1.0);
        }
        if (actor.attackCooldown <= 0) {
          actor.facingYaw = yawBetween(actor.x, actor.z, liveTarget.x, liveTarget.z);
          setActorAnim(actor, 'attack', DEFAULT_ATTACK_DURATION, 'slash', true);
          actor.attackCooldown = 2.25;
          sim.pendingVfx.push({
            kind: 'slash',
            x: actor.x,
            y: actor.y + 0.88,
            z: actor.z,
            directionYaw: actor.facingYaw,
            element: 'pyro',
            scale: 0.95,
            duration: 0.34,
          });
          applyActorDamage(sim, actor.id, liveTarget.id, 22, 'pyro');
        }
      }
    }
  }
}

export function triggerSovereignStrike(
  sim: CitadelSimulationState,
): CitadelSimActor | null {
  const sovereign = findActorById(sim, 'citadel_sovereign');
  if (!sovereign) return null;

  // Revive Sovereign if defeated
  if (sovereign.animState === 'defeat') {
    sovereign.x = sovereign.homeX;
    sovereign.y = sovereign.homeY;
    sovereign.z = sovereign.homeZ;
    sovereign.hp = sovereign.maxHp;
    sovereign.respawnTimer = 0;
  }

  // Pick selected hostile if alive, else nearest living hostile, else revive infiltrator_0
  let target: CitadelSimActor | null = null;
  const selected = findActorById(sim, sim.selectedEntityId);
  if (selected && selected.faction === 'hostile' && selected.animState !== 'defeat') {
    target = selected;
  } else {
    target = findNearestLivingEnemy(sim, sovereign, true);
  }

  if (!target) {
    const fallbackHostile = findActorById(sim, 'citadel_infiltrator_0');
    if (fallbackHostile) {
      fallbackHostile.x = fallbackHostile.homeX;
      fallbackHostile.y = fallbackHostile.homeY;
      fallbackHostile.z = fallbackHostile.homeZ;
      fallbackHostile.hp = fallbackHostile.maxHp;
      fallbackHostile.respawnTimer = 0;
      setActorAnim(fallbackHostile, 'idle', 1.0, undefined, true);
      target = fallbackHostile;
    }
  }

  if (!target) return null;

  sim.strikeCount += 1;
  const element = themeToVfxElement(sim.visualTheme);
  const calloutHex = themeToCalloutHex(sim.visualTheme);

  sovereign.facingYaw = yawBetween(sovereign.x, sovereign.z, target.x, target.z);
  sovereign.attackCooldown = 1.6;
  setActorAnim(sovereign, 'attack', DEFAULT_ATTACK_DURATION, 'cast', true);

  sim.pendingVfx.push({
    kind: 'slash',
    x: sovereign.x,
    y: sovereign.y + 0.96,
    z: sovereign.z,
    directionYaw: sovereign.facingYaw,
    element,
    scale: 1.35,
    duration: 0.42,
  });

  sim.pendingVfx.push({
    kind: 'shockwave',
    x: sovereign.x,
    y: sovereign.y + 0.04,
    z: sovereign.z,
    element,
    maxRadius: 1.45,
    duration: 0.48,
  });

  sim.pendingVfx.push({
    kind: 'callout',
    x: sovereign.x,
    y: sovereign.y + 1.55,
    z: sovereign.z,
    text: 'LEX STRIKE!',
    color: calloutHex,
    duration: 0.85,
    riseDistance: 0.72,
    scale: 1.02,
  });

  sim.pendingVfx.push({
    kind: 'projectile',
    fromX: sovereign.x,
    fromY: sovereign.y + 1.05,
    fromZ: sovereign.z,
    toX: target.x,
    toY: target.y + 0.88,
    toZ: target.z,
    element,
    arcHeight: 0.45,
    duration: 0.24,
    spawnHitBurstOnImpact: true,
    attackerId: sovereign.id,
  });

  // Apply immediate primary strike damage so E2E/HUD sees immediate reaction (<160ms)
  applyActorDamage(sim, sovereign.id, target.id, 60, element, '-60 LEX');

  return target;
}

export function toggleSkirmish(sim: CitadelSimulationState): boolean {
  sim.skirmishActive = !sim.skirmishActive;
  return sim.skirmishActive;
}

export function resetCitadelSimulation(sim: CitadelSimulationState): void {
  sim.pendingVfx.length = 0;
  for (let i = 0; i < sim.actors.length; i++) {
    const actor = sim.actors[i];
    actor.x = actor.homeX;
    actor.y = actor.homeY;
    actor.z = actor.homeZ;
    actor.facingYaw = actor.homeYaw;
    actor.hp = actor.maxHp;
    actor.respawnTimer = 0;
    actor.patrolPauseTimer = 0;
    actor.attackCooldown = actor.behavior === 'podium_guard' ? 2.2 : 0.8;
    setActorAnim(
      actor,
      actor.behavior === 'pylon_patrol' ? 'move' : 'idle',
      1.0,
      undefined,
      true,
    );
  }
}

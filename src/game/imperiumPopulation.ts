/**
 * Wave 201 — the 3D Imperium's human population.
 *
 * The world once staged only seven citizens on the Curia arc, two slaves by
 * the Domus and a palace throne without a roster of authorities. This pure
 * module is the single source for who stands where:
 *   - the four Audience authorities (Imperator + the three Curia seats),
 *   - every living autonomous agent on the council ring,
 *   - every living slave on the dedicated slave field west of the Basilica,
 *   - Markus Vellus as a civic hologram — the one id the world refuses to pick.
 *
 * It is UI-agnostic so the unit suite can prove the population counts without
 * WebGL (see src/game/imperiumPopulation.test.ts).
 */
import { AUDIENCE_AUTHORITIES } from './audienceEngine';
import type { CampaignState, Slave } from './types';

export type ImperiumAuthorityId =
  | 'imperator'
  | 'council_law'
  | 'council_ethics'
  | 'council_integrity';

/** Fixed order: throne first, then law, ethics and integrity around the BFT dais. */
export const IMPERIUM_AUTHORITY_IDS: readonly ImperiumAuthorityId[] = [
  'imperator',
  'council_law',
  'council_ethics',
  'council_integrity',
];

export interface ImperiumAuthoritySeat {
  authorityId: ImperiumAuthorityId;
  /** The only pickable entity id attached to this authority's rig. */
  entityId: string;
  /** Audience speakerName — also the name the Torture Dungeon roster lists. */
  name: string;
  latinTitle: string;
  clauseRef: string;
  position: [number, number, number];
  yaw: number;
  gender: 'male' | 'female';
  /** Which humanoid rig the world builds for the seat. */
  rigArchetype: 'imperator' | 'councillor';
}

/** Centre of the Curia (Basilica) floor and the dais the three seats face. */
const CURIA_CENTER = { x: -10.2, z: -3.5 } as const;
const CURIA_FLOOR_Y = 0.28;
/** The BFT dais at the Basilica's north end (the three councillors turn to it). */
const CURIA_DAIS = { x: -10.2, z: -4.65 } as const;

function faceDais(x: number, z: number): number {
  return Math.atan2(CURIA_DAIS.x - x, CURIA_DAIS.z - z);
}

interface AuthoritySeatSpec {
  entityId: string;
  position: [number, number, number];
  yaw: number;
  gender: 'male' | 'female';
  rigArchetype: 'imperator' | 'councillor';
}

const AUTHORITY_SEAT_SPECS: Record<ImperiumAuthorityId, AuthoritySeatSpec> = {
  imperator: {
    entityId: 'entity_authority_imperator',
    // The same throne dais spot as the Imperator rig built in
    // ImperiumWorld3DView.tsx (acropolis y = 1.3, front dais z = -3.14).
    position: [0, 1.3, -3.14],
    yaw: 0,
    gender: 'male',
    rigArchetype: 'imperator',
  },
  council_law: {
    entityId: 'entity_authority_council_law',
    position: [-12.2, CURIA_FLOOR_Y, -3.65],
    yaw: faceDais(-12.2, -3.65),
    gender: 'male',
    rigArchetype: 'councillor',
  },
  council_ethics: {
    entityId: 'entity_authority_council_ethics',
    position: [-10.2, CURIA_FLOOR_Y, -6.05],
    yaw: faceDais(-10.2, -6.05),
    gender: 'female',
    rigArchetype: 'councillor',
  },
  council_integrity: {
    entityId: 'entity_authority_council_integrity',
    position: [-8.2, CURIA_FLOOR_Y, -3.65],
    yaw: faceDais(-8.2, -3.65),
    gender: 'male',
    rigArchetype: 'councillor',
  },
};

function buildImperiumAuthorities(): ImperiumAuthoritySeat[] {
  return IMPERIUM_AUTHORITY_IDS.map((authorityId) => {
    const def = AUDIENCE_AUTHORITIES.find((authority) => authority.id === authorityId);
    if (!def) {
      throw new Error('imperiumPopulation: audience authority "' + authorityId + '" is missing');
    }
    const spec = AUTHORITY_SEAT_SPECS[authorityId];
    return {
      authorityId,
      entityId: spec.entityId,
      name: def.speakerName,
      latinTitle: def.latinTitle,
      clauseRef: def.clauseRef,
      position: [...spec.position] as [number, number, number],
      yaw: spec.yaw,
      gender: spec.gender,
      rigArchetype: spec.rigArchetype,
    };
  });
}

/**
 * The four touchable authorities of the world. Names come from
 * AUDIENCE_AUTHORITIES (speakerName) so the world and the Torture Dungeon
 * roster (tortureDungeonRoster) never drift apart. Markus Vellus
 * (manus_velium) is deliberately not here: the hologram is not a person.
 */
let cachedAuthorities: ImperiumAuthoritySeat[] | null = null;

/**
 * Lazily built on purpose: this module imports AUDIENCE_AUTHORITIES, which
 * transitively re-enters tortureEngine (tortureEngine → us → audienceEngine).
 * Reading the audience table at module-evaluation time would hit its TDZ
 * binding during that cycle (ReferenceError from tortureDungeonRoster tests),
 * so the seats are resolved on first call instead.
 */
export function imperiumAuthorities(): ImperiumAuthoritySeat[] {
  if (!cachedAuthorities) cachedAuthorities = buildImperiumAuthorities();
  return cachedAuthorities;
}

/** Speaker names of the four authorities, throne first. */
export function imperiumAuthorityNames(): string[] {
  return imperiumAuthorities().map((authority) => authority.name);
}

/** The civic hologram on the palace steps — the one face in the city that is not a body. */
export const MARKUS_HOLOGRAM_ENTITY_ID = 'entity_markus';

/** What the world says when a hand passes through the hologram. */
export const CIVIC_HOLOGRAM_REFUSAL =
  'Your hand passes through Chancellor Markus Vellus. A civic hologram cast by the Palatium has nothing to strike.';

/**
 * Any pick — or any strike staged through a pick — on a hologram is refused.
 * Only the palace-steps Markus projection is a hologram; the Shadow Chancery
 * desk is his real, reachable seat.
 */
export function isHologramEntityId(entityId: string | null | undefined): boolean {
  return entityId === MARKUS_HOLOGRAM_ENTITY_ID;
}

/** The dedicated open slave field on the west flank, inside the main island walk mask. */
export const SLAVE_FIELD_SITE = { x: -13.0, z: 2.4, w: 3.0, d: 2.8 } as const;

export const SLAVE_FIELD_LABEL = 'Slave Field';
export const SLAVE_FIELD_SUBLABEL = 'Campus Servorum';

export interface SlaveFieldPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/**
 * Where the idx-th living slave stands on the field for a roster of count.
 * Up to four columns, unlimited rows (row pitch shrinks to fit), all inside
 * SLAVE_FIELD_SITE and facing east toward the city.
 */
export function slaveFieldPose(index: number, count: number): SlaveFieldPose {
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  if (safeCount === 0) {
    return { x: SLAVE_FIELD_SITE.x, y: 0, z: SLAVE_FIELD_SITE.z, yaw: Math.PI / 2 };
  }
  const safeIndex = Math.min(
    safeCount - 1,
    Math.max(0, Number.isFinite(index) ? Math.floor(index) : 0),
  );
  const cols = Math.min(4, safeCount);
  const rows = Math.ceil(safeCount / cols);
  const col = safeIndex % cols;
  const row = Math.floor(safeIndex / cols);
  const colGap = cols > 1 ? Math.min(1.0, (SLAVE_FIELD_SITE.w - 0.5) / (cols - 1)) : 0;
  const rowGap = rows > 1 ? Math.min(0.62, (SLAVE_FIELD_SITE.d - 0.5) / (rows - 1)) : 0;
  const x = SLAVE_FIELD_SITE.x + (col - (cols - 1) / 2) * colGap;
  const z = SLAVE_FIELD_SITE.z + (row - (rows - 1) / 2) * rowGap;
  return { x, y: 0, z, yaw: Math.PI / 2 };
}

/** Every slave still alive, the battle-bound one first (same order the world stages). */
export function livingImperiumSlaves(campaign: CampaignState | null | undefined): Slave[] {
  const slaves = campaign?.slaves ?? [];
  return slaves
    .filter((slave) => Boolean(slave) && slave.health > 0)
    .sort(
      (a, b) =>
        Number(b.id === campaign?.activeSlaveId) - Number(a.id === campaign?.activeSlaveId),
    );
}

export function slaveEntityId(slaveId: string): string {
  return 'entity_slave_' + slaveId;
}

export interface ImperiumPopulationCounts {
  /** Every living autonomous agent (all get a Council ring seat). */
  citizens: number;
  /** Imperator + the three Curia authorities. */
  authorities: number;
  /** Every living slave on the slave field. */
  slaves: number;
  /** The untouchable civic hologram (Markus at the palace steps). */
  holograms: number;
  /** citizens + authorities + slaves + holograms. */
  total: number;
}

/** The counts the world container exposes as data-world-population-* attributes. */
export function imperiumPopulationCounts(
  campaign: CampaignState | null | undefined,
): ImperiumPopulationCounts {
  const citizens = campaign?.autonomousAgents?.length ?? 0;
  const authorities = imperiumAuthorities().length;
  const slaves = livingImperiumSlaves(campaign).length;
  const holograms = 1;
  return { citizens, authorities, slaves, holograms, total: citizens + authorities + slaves + holograms };
}

/** All pickable entity ids contributed by the population (not the buildings). */
export function imperiumPopulationEntityIds(
  campaign: CampaignState | null | undefined,
): string[] {
  return [
    ...imperiumAuthorities().map((authority) => authority.entityId),
    MARKUS_HOLOGRAM_ENTITY_ID,
    ...(campaign?.autonomousAgents ?? []).map((agent) => 'entity_agent_' + agent.id),
    ...livingImperiumSlaves(campaign).map((slave) => slaveEntityId(slave.id)),
  ];
}

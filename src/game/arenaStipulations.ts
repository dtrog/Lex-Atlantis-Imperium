/**
 * Ludus Magni stipulations (Wave 6 §1.1) — the three vows that change the
 * sand itself.
 *
 * A stipulation is applied once, immediately after `createCombatEncounter`
 * builds a `gladiator_games` card. `CombatState.arenaStipulation` is the
 * idempotence marker: a card that already carries one (same or different) is
 * returned untouched. Nothing here reads a clock or an RNG.
 */
import type {
  ArenaStipulationId,
  BattlefieldTile,
  CombatState,
  CombatUnit,
} from './types';

export interface ArenaStipulationInfo {
  id: ArenaStipulationId;
  label: string;
  effectLine: string;
  stipendDinarii: number;
}

/** The catalog, in the order the UI and the deterministic draws use. */
export const ARENA_STIPULATIONS: readonly ArenaStipulationInfo[] = [
  {
    id: 'burning_sand',
    label: 'The Burning Sand',
    effectLine: 'Three dry lanes become oil trenches.',
    stipendDinarii: 25,
  },
  {
    id: 'beast_gate',
    label: 'The Beast Gate',
    effectLine: 'A wild arena wolf joins the other side.',
    stipendDinarii: 35,
  },
  {
    id: 'no_quarter',
    label: 'No Quarter',
    effectLine: 'Every enemy enters the sand with +2 attack.',
    stipendDinarii: 30,
  },
];

/** Look up one stipulation by id; unknown/missing ids are inert (`null`). */
export function arenaStipulationById(
  id: ArenaStipulationId | null | undefined
): ArenaStipulationInfo | null {
  if (typeof id !== 'string' || id.length === 0) return null;
  return ARENA_STIPULATIONS.find((entry) => entry.id === id) ?? null;
}

const WOLF_ID = 'arena_stipulation_wolf';

const finite = (value: unknown, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

function isRecordLike(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** A tile "occupied" by any unit, living or not, blocks conversion/placement. */
function occupiedKeys(units: readonly CombatUnit[]): Set<string> {
  const keys = new Set<string>();
  for (const unit of units) {
    if (!unit) continue;
    keys.add(`${finite(unit.x, -1)},${finite(unit.y, -1)}`);
  }
  return keys;
}

function sortedTiles(tiles: readonly BattlefieldTile[]): BattlefieldTile[] {
  return tiles
    .filter((tile): tile is BattlefieldTile => Boolean(tile))
    .slice()
    .sort((a, b) => finite(a.y) - finite(b.y) || finite(a.x) - finite(b.x));
}

function applyBurningSand(combat: CombatState, units: readonly CombatUnit[]): CombatState {
  const occupied = occupiedKeys(units);
  const tiles = Array.isArray(combat.tiles) ? combat.tiles.slice() : [];
  const converted = new Set<string>();

  for (const tile of sortedTiles(tiles)) {
    if (converted.size >= 3) break;
    if (!tile || tile.terrain !== 'stone') continue;
    if (finite(tile.x, -1) < 2) continue;
    if (occupied.has(`${tile.x},${tile.y}`)) continue;
    converted.add(`${tile.x},${tile.y}`);
  }
  if (converted.size === 0) return { ...combat, tiles, arenaStipulation: 'burning_sand' };

  return {
    ...combat,
    tiles: tiles.map((tile) =>
      tile && converted.has(`${tile.x},${tile.y}`)
        ? { ...tile, terrain: 'oil_trench' as const }
        : tile
    ),
    arenaStipulation: 'burning_sand',
  };
}

function hasWolf(units: readonly CombatUnit[]): boolean {
  return units.some((unit) => Boolean(unit) && unit.id === WOLF_ID);
}

function applyBeastGate(combat: CombatState, units: readonly CombatUnit[]): CombatState {
  const marker = (nextUnits: CombatUnit[]): CombatState => ({
    ...combat,
    units: nextUnits,
    arenaStipulation: 'beast_gate',
  });
  if (hasWolf(units)) return marker(units.slice());

  const width = Math.max(0, Math.trunc(finite(combat.width, 0)));
  const height = Math.max(0, Math.trunc(finite(combat.height, 0)));
  const occupied = occupiedKeys(units);
  const livingPlayers = units.filter(
    (unit) => Boolean(unit) && unit.faction === 'player' && finite(unit.hp) > 0
  );

  const candidates = sortedTiles(Array.isArray(combat.tiles) ? combat.tiles : []).filter((tile) => {
    const x = finite(tile.x, -1);
    const y = finite(tile.y, -1);
    if (width > 0 && (x < 0 || x >= width)) return false;
    if (height > 0 && (y < 0 || y >= height)) return false;
    if (occupied.has(`${x},${y}`)) return false;
    return livingPlayers.every(
      (player) =>
        Math.abs(finite(player.x) - x) + Math.abs(finite(player.y) - y) > 1
    );
  });

  if (candidates.length === 0) return marker(units.slice());

  const tile = candidates[0];
  const wolf: CombatUnit = {
    id: WOLF_ID,
    name: 'Stipulated Arena Wolf',
    faction: 'enemy',
    roleTag: 'Stipulation Beast',
    archetype: 'enforcer',
    beastArchetype: 'dire_wolf',
    x: finite(tile.x),
    y: finite(tile.y),
    hp: 52,
    maxHp: 52,
    shield: 0,
    ap: 2,
    maxAp: 2,
    attack: 15,
    armor: 2,
    moveRange: 3,
    hasMoved: false,
    prime: null,
    stunned: false,
    abilityIds: [],
    facing: 'left',
  };
  return marker([...units, wolf]);
}

function applyNoQuarter(combat: CombatState, units: readonly CombatUnit[]): CombatState {
  return {
    ...combat,
    units: units.map((unit) =>
      unit &&
      unit.faction === 'enemy' &&
      finite(unit.hp) > 0
        ? { ...unit, attack: finite(unit.attack) + 2 }
        : unit
    ),
    arenaStipulation: 'no_quarter',
  };
}

/**
 * Shape a combat for one stipulation exactly once.
 *
 * If `combat.arenaStipulation` is already set (same or different) the input is
 * returned unchanged. Unknown ids are inert. The marker is set even when a
 * stipulation converts/places nothing.
 */
export function applyArenaStipulation(
  combat: CombatState,
  id: ArenaStipulationId
): CombatState {
  if (!isRecordLike(combat)) return combat;
  if (!arenaStipulationById(id)) return combat;
  if (combat.arenaStipulation !== undefined && combat.arenaStipulation !== null) return combat;
  const units = Array.isArray(combat.units) ? combat.units.slice() : [];

  if (id === 'burning_sand') return applyBurningSand(combat, units);
  if (id === 'beast_gate') return applyBeastGate(combat, units);
  return applyNoQuarter(combat, units);
}

/**
 * The purse bonus a victor earns under a stipulation. A loss (or an unknown id)
 * pays nothing.
 */
export function arenaStipulationStipend(
  id: ArenaStipulationId | null | undefined,
  victory: boolean
): number {
  if (victory !== true) return 0;
  return arenaStipulationById(id)?.stipendDinarii ?? 0;
}

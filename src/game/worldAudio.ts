/**
 * Pure world-audio routing helpers (no Web Audio imports) for the walkable city.
 * The view calls these on the animation loop / landmark jumps and only plays a
 * cue when something actually changed.
 */
export type WorldZoneId =
  | 'forum'
  | 'civic_quarter'
  | 'asylum_isle'
  | 'amphitheatrum'
  | 'palace'
  | 'gate';

export const WORLD_ZONES: readonly WorldZoneId[] = [
  'forum',
  'civic_quarter',
  'asylum_isle',
  'amphitheatrum',
  'palace',
  'gate',
];

/** Pure zone lookup from the same world coordinates the 3D walk uses. */
export function worldZoneFor(x: number, z: number): WorldZoneId {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return 'forum';
  if (Math.hypot(x - 21.5, z - 2.0) <= 6.0) return 'asylum_isle';
  if (z <= -9.0) return 'civic_quarter';
  if (Math.hypot(x - 10.2, z - 6.2) <= 7.0) return 'amphitheatrum';
  if (Math.abs(x) <= 5.2 && z >= -9.0 && z <= -2.2) return 'palace';
  if (Math.hypot(x + 2.75, z - 0.95) <= 5.0) return 'gate';
  return 'forum';
}

/** Only a real change of zone should trigger a zone cue. */
export function nextZoneCue(prev: WorldZoneId | null, next: WorldZoneId): WorldZoneId | null {
  if (!next || next === prev) return null;
  return next;
}

/**
 * Examinator attention uses hysteresis: true on the first entry inside `inRadius`,
 * and stays false after leaving until the hero is outside `outRadius`.
 * Returns true only on the false→true transition.
 */
export function examinatorSting(
  distance: number,
  wasArmed: boolean,
  inRadius = 4.4,
  outRadius = 5.4,
): { armed: boolean; sting: boolean } {
  if (!Number.isFinite(distance)) return { armed: wasArmed, sting: false };
  if (wasArmed) {
    if (distance > outRadius) return { armed: false, sting: false };
    return { armed: true, sting: false };
  }
  if (distance <= inRadius) return { armed: true, sting: true };
  return { armed: false, sting: false };
}


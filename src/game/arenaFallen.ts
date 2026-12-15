/**
 * Wave 38 — The Wall of Names.
 *
 * The arena is lethal. When a roster fighter falls on the sand it leaves the
 * roster, but the Ludus remembers: `recordArenaFallen` snapshots the fallen
 * fighter's latest career and byname into `campaign.arenaFallen`, newest first
 * (capped at `ARENA_FALLEN_LIMIT`). Every name on the wall also lends the house
 * its opening fervor in `createCrowd` (`ARENA_FALLEN_FERVOR_CAP`, +1 per name).
 *
 * Pure helpers over the optional `campaign.arenaFallen` array; old saves read
 * as an empty wall.
 */
import type {
  ArenaFallRecord,
  ArenaWeaponId,
  ArenaWound,
  CampaignState,
  CombatOutcome,
} from './types';
import { arenaTitleForFighter } from './arenaHonour';

export const ARENA_FALLEN_LIMIT = 24;
export const ARENA_FALLEN_FERVOR_CAP = 5;

function finiteNonNegative(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.floor(value))
    : fallback;
}

/** Validate a persisted wall: corrupt entries drop, duplicates collapse, cap enforced. */
export function normalizeArenaFallen(value: unknown): ArenaFallRecord[] {
  if (!Array.isArray(value)) return [];
  const out: ArenaFallRecord[] = [];
  const seen = new Set<string>();
  for (const raw of value) {
    if (out.length >= ARENA_FALLEN_LIMIT) break;
    if (!raw || typeof raw !== 'object') continue;
    const entry = raw as Partial<ArenaFallRecord>;
    const fighterKey = typeof entry.fighterKey === 'string' ? entry.fighterKey.trim() : '';
    if (!fighterKey || seen.has(fighterKey)) continue;
    seen.add(fighterKey);
    const bouts = finiteNonNegative(entry.bouts);
    const wins = Math.min(bouts, finiteNonNegative(entry.wins));
    const bestStreak = Math.max(0, Math.min(wins, finiteNonNegative(entry.bestStreak)));
    out.push({
      fighterKey,
      name:
        typeof entry.name === 'string' && entry.name.trim()
          ? entry.name.trim()
          : fighterKey,
      byname:
        typeof entry.byname === 'string' && entry.byname.trim()
          ? entry.byname.trim()
          : null,
      wins,
      bouts,
      bestStreak,
      fellCycle: finiteNonNegative(entry.fellCycle),
    });
  }
  return out;
}

/** Every fighter key carved on the Wall of Names. */
export function arenaFallenKeySet(campaign: CampaignState): Set<string> {
  const keys = new Set<string>();
  for (const entry of campaign.arenaFallen ?? []) {
    if (entry && typeof entry.fighterKey === 'string' && entry.fighterKey) {
      keys.add(entry.fighterKey);
    }
  }
  return keys;
}

/**
 * Release the arena state of fallen fighters: their fitted weapon (plus the
 * `hybrid:<id>` twin of a `beast:<id>` fitting), their training marker and
 * every wound row they carry. Careers and the Wall of Names are kept, as is
 * every other fighter's state. Returns the same campaign reference when
 * nothing needed pruning.
 */
export function pruneFallenFighterState(
  campaign: CampaignState,
  fighterKeys: Iterable<string>
): CampaignState {
  const remove = new Set<string>();
  for (const key of fighterKeys) {
    if (typeof key !== 'string' || !key) continue;
    remove.add(key);
  }
  if (remove.size === 0) return campaign;
  // A `beast:<id>` and `hybrid:<id>` key are twins: a fall releases both.
  for (const key of remove) {
    if (key.startsWith('beast:')) remove.add(`hybrid:${key.slice('beast:'.length)}`);
    else if (key.startsWith('hybrid:')) remove.add(`beast:${key.slice('hybrid:'.length)}`);
  }

  let loadoutsChanged = false;
  let nextLoadouts: Record<string, ArenaWeaponId> | null = null;
  const loadouts = campaign.arenaWeaponLoadouts;
  if (loadouts) {
    for (const key of Object.keys(loadouts)) {
      if (!remove.has(key)) continue;
      if (!nextLoadouts) nextLoadouts = { ...loadouts };
      delete nextLoadouts[key];
      loadoutsChanged = true;
    }
  }

  let trainingChanged = false;
  let nextTraining: Record<string, number> | null = null;
  const training = campaign.arenaTraining;
  if (training) {
    for (const key of Object.keys(training)) {
      if (!remove.has(key)) continue;
      if (!nextTraining) nextTraining = { ...training };
      delete nextTraining[key];
      trainingChanged = true;
    }
  }

  let woundsChanged = false;
  let nextWounds: ArenaWound[] | null = null;
  const wounds = campaign.arenaWounds;
  if (wounds && wounds.length > 0) {
    const kept = wounds.filter((wound) => !wound || !remove.has(wound.fighterKey));
    if (kept.length !== wounds.length) {
      nextWounds = kept;
      woundsChanged = true;
    }
  }

  if (!loadoutsChanged && !trainingChanged && !woundsChanged) return campaign;
  return {
    ...campaign,
    ...(loadoutsChanged && nextLoadouts ? { arenaWeaponLoadouts: nextLoadouts } : {}),
    ...(trainingChanged && nextTraining ? { arenaTraining: nextTraining } : {}),
    ...(woundsChanged && nextWounds ? { arenaWounds: nextWounds } : {}),
  };
}

/**
 * Add this card's fallen house fighters to the wall. Only reports with
 * `survived === false` are remembered; the snapshot (`wins`, `bouts`,
 * `bestStreak`, `byname`) is read from the campaign AFTER careers have been
 * recorded, so a fighter's last bout is included. A fighter already on the wall
 * is never added twice (a repeat settlement is a no-op), and older names fall
 * off past `ARENA_FALLEN_LIMIT`.
 */
export function recordArenaFallen(campaign: CampaignState, outcome: CombatOutcome): CampaignState {
  if (!outcome || !Array.isArray(outcome.arenaFighters) || outcome.arenaFighters.length === 0) {
    return campaign;
  }
  const existing = campaign.arenaFallen ?? [];
  const seen = new Set(existing.map((entry) => entry.fighterKey));
  const fresh: ArenaFallRecord[] = [];
  for (const report of outcome.arenaFighters) {
    if (!report || report.survived !== false) continue;
    if (typeof report.fighterKey !== 'string' || !report.fighterKey) continue;
    // Ridicule-bout victims are stage props, never house fighters on the wall.
    if (report.fighterKey.startsWith('ally:bout_')) continue;
    if (typeof report.unitId === 'string' && report.unitId.startsWith('ally_bout_')) continue;
    if (seen.has(report.fighterKey)) continue;
    seen.add(report.fighterKey);
    const career = campaign.arenaCareers?.[report.fighterKey];
    const title = arenaTitleForFighter(campaign, report.fighterKey);
    fresh.push({
      fighterKey: report.fighterKey,
      name: report.name || career?.name || report.fighterKey,
      byname: title?.label ?? null,
      wins: career?.wins ?? 0,
      bouts: career?.bouts ?? 0,
      bestStreak: career?.bestStreak ?? 0,
      fellCycle: Number.isFinite(campaign.cycle) ? campaign.cycle : 0,
    });
  }
  if (fresh.length === 0) return campaign;
  const withWall: CampaignState = {
    ...campaign,
    arenaFallen: [...fresh, ...existing].slice(0, ARENA_FALLEN_LIMIT),
  };
  return pruneFallenFighterState(
    withWall,
    fresh.map((entry) => entry.fighterKey)
  );
}

/** Opening fervor the wall lends the house: +1 per fallen name, capped at 5. */
export function arenaFallenFervor(campaign: CampaignState): number {
  return Math.min(ARENA_FALLEN_FERVOR_CAP, (campaign.arenaFallen ?? []).length);
}

/** The wall, newest name first (the stored order). */
export function arenaWallOfNames(campaign: CampaignState): ArenaFallRecord[] {
  return campaign.arenaFallen ?? [];
}

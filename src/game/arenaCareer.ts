/**
 * Arena memory — the title ladder and the bout ledger (Wave 3 §2).
 *
 * The mob remembers. `ArenaRecord.lastBouts` is a capped, newest-first ledger of
 * the last six settled arena cards; the title above the fighter's name is
 * derived from durable arena fame, wins and the current streak. Nothing here is
 * stored except the ledger: titles are a pure read, so an old save simply reads
 * as a Sand-Rookie and never throws.
 */
import { normalizeArenaRecord } from './arenaCircuitEngine';
import type { ArenaBoutRecord, ArenaRecord } from './types';

/** The ledger length the mob actually remembers. */
export const ARENA_BOUT_LEDGER_CAP = 6;

/** How many recent bouts the career strip shows. */
export const ARENA_CAREER_VISIBLE_BOUTS = 3;

/**
 * One rung of the title ladder.
 *
 * `minFame` / `minWins` are the documented thresholds. `minStreak` is the
 * alternative route for *Champion of the Sands* (a three-bout streak), and
 * `requireAll` marks *Legend of Atlantis*, the only rung that demands both fame
 * and wins. Every other rung is satisfied by either threshold.
 */
export interface ArenaTitleRow {
  readonly title: string;
  readonly minFame: number;
  readonly minWins: number;
  readonly minStreak?: number;
  readonly requireAll?: boolean;
}

/**
 * The ladder, lowest first. `arenaTitle` walks it from the top and returns the
 * first rung that matches, so the highest earned title always wins.
 */
export const ARENA_TITLES: ReadonlyArray<ArenaTitleRow> = [
  { title: 'Sand-Rookie', minFame: 0, minWins: 0, requireAll: true },
  { title: "Crowd's Darling", minFame: 20, minWins: 3 },
  { title: 'Champion of the Sands', minFame: 40, minWins: 0, minStreak: 3 },
  { title: 'Pride of the Amphitheatre', minFame: 65, minWins: 0 },
  { title: 'Legend of Atlantis', minFame: 85, minWins: 10, requireAll: true },
];

/** Does the record satisfy this rung? (Never throws on corrupt counters.) */
function rowMatches(row: ArenaTitleRow, fame: number, wins: number, streak: number): boolean {
  if (row.minStreak !== undefined && streak >= row.minStreak) return true;
  if (row.requireAll) return fame >= row.minFame && wins >= row.minWins;
  // Either threshold earns the rung; a zero threshold is a floor, not a demand.
  return (row.minFame > 0 && fame >= row.minFame) || (row.minWins > 0 && wins >= row.minWins);
}

/** The arena title the record currently earns. Legacy/absent ⇒ Sand-Rookie. */
export function arenaTitle(record: ArenaRecord | null | undefined): string {
  const normalized = normalizeArenaRecord(record);
  const fame = normalized.arenaFame;
  const wins = normalized.tournamentsWon;
  const streak = normalized.streak;
  for (let i = ARENA_TITLES.length - 1; i >= 0; i -= 1) {
    if (rowMatches(ARENA_TITLES[i], fame, wins, streak)) return ARENA_TITLES[i].title;
  }
  return ARENA_TITLES[0].title;
}

/**
 * The newest-first ledger slice for the UI: at most `limit` bouts (default 3),
 * sanitized and capped at the six the record stores. A legacy record has none.
 */
export function recentBouts(
  record: ArenaRecord | null | undefined,
  limit: number = ARENA_CAREER_VISIBLE_BOUTS
): ArenaBoutRecord[] {
  const safeLimit = Number.isFinite(limit)
    ? Math.max(0, Math.min(ARENA_BOUT_LEDGER_CAP, Math.floor(limit)))
    : ARENA_CAREER_VISIBLE_BOUTS;
  return normalizeArenaRecord(record).lastBouts.slice(0, safeLimit);
}

/** How far a record is from a rung, written in the mob's language. */
function milestoneText(row: ArenaTitleRow): string {
  const fame = `${row.minFame} arena fame`;
  const wins = `${row.minWins} win${row.minWins === 1 ? '' : 's'}`;
  const streak = `${row.minStreak ?? 0}-bout streak`;
  if (row.title === 'Legend of Atlantis') return `${fame} and ${wins}`;
  if (row.minStreak !== undefined && row.minFame > 0) return `${fame} or a ${streak}`;
  if (row.minFame > 0 && row.minWins > 0) return `${fame} or ${wins}`;
  return row.minFame > 0 ? fame : wins;
}

/**
 * The next rung's target, or `null` at the top of the ladder. Deterministic and
 * copy-safe for the HUD:
 * `Next: Crowd's Darling — 20 arena fame or 3 wins.`
 */
export function nextArenaMilestone(record: ArenaRecord | null | undefined): string | null {
  const current = arenaTitle(record);
  const index = ARENA_TITLES.findIndex((row) => row.title === current);
  const next = ARENA_TITLES[index + 1];
  if (!next) return null;
  return `Next: ${next.title} — ${milestoneText(next)}.`;
}

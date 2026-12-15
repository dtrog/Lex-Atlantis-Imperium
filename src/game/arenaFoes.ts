/**
 * Wave 36 — The Rivals' Dossier.
 *
 * The arena's enemy champions are named, recurring figures: the Murmillo Arena
 * Champion, the Retiarius Trident-Master, the Caspian Arena Lion, the wild
 * beasts of the Ludi Cursus cards. Every settled arena card reports its enemy
 * fighters (`outcome.arenaFoes`), and this engine keeps a record per named
 * champion — bouts, wins and losses against the house, streaks, and a byname.
 *
 * A rival's byname has teeth too: its `attack` / `maxHp` boon is applied to
 * that champion's unit when the next arena encounter is built. Old saves read
 * as no rivals.
 *
 * (This is separate from `arenaRivals.ts`, the Ludus Magni patron-season rival
 * champions used by `arenaSeason.ts`.)
 */
import type {
  ArenaFighterReport,
  ArenaRivalRecord,
  CampaignState,
  CombatOutcome,
} from './types';

export const ARENA_RIVAL_LIMIT = 64;
export const ARENA_RIVAL_SCOURGE_WINS = 5;
export const ARENA_RIVAL_BREAKER_WINS = 3;
export const ARENA_RIVAL_BOARD_SIZE = 5;

/** Stable `foe:<slug>` key from a unit name (`Murmillo Arena Champion` → `foe:murmillo-arena-champion`). */
export function arenaRivalKeyForName(name: string): string {
  const slug = (typeof name === 'string' ? name : '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `foe:${slug || 'unknown'}`;
}

export type ArenaRivalTitleId =
  | 'scourge'
  | 'house_breaker'
  | 'unfallen'
  | 'blooded'
  | 'fallen';

export interface ArenaRivalTitleDef {
  id: ArenaRivalTitleId;
  label: string;
  description: string;
  /** Lower number wins when a rival qualifies for several bynames. */
  priority: number;
}

export const ARENA_RIVAL_TITLES: ArenaRivalTitleDef[] = [
  {
    id: 'scourge',
    label: 'the Scourge of the House',
    description: `Has beaten the house ${ARENA_RIVAL_SCOURGE_WINS} times.`,
    priority: 10,
  },
  {
    id: 'house_breaker',
    label: 'the House-Breaker',
    description: `Has beaten the house ${ARENA_RIVAL_BREAKER_WINS} times.`,
    priority: 20,
  },
  {
    id: 'unfallen',
    label: 'the Unfallen',
    description: 'Has never lost to the house.',
    priority: 30,
  },
  {
    id: 'blooded',
    label: 'the Blooded',
    description: 'Has beaten the house at least once.',
    priority: 40,
  },
  {
    id: 'fallen',
    label: 'the Fallen',
    description: 'Has fallen to the house at least once.',
    priority: 50,
  },
];

export const ARENA_RIVAL_TITLE_IDS: ArenaRivalTitleId[] = ARENA_RIVAL_TITLES.map((title) => title.id);

export function getArenaRivalTitle(id: string): ArenaRivalTitleDef | undefined {
  return ARENA_RIVAL_TITLES.find((title) => title.id === id);
}

export interface ArenaRivalBoon {
  attack: number;
  maxHp: number;
}

export const ARENA_RIVAL_BOON_ZERO: ArenaRivalBoon = Object.freeze({ attack: 0, maxHp: 0 });

export const ARENA_RIVAL_BOONS: Record<ArenaRivalTitleId, ArenaRivalBoon> = {
  scourge: Object.freeze({ attack: 3, maxHp: 0 }),
  house_breaker: Object.freeze({ attack: 2, maxHp: 0 }),
  unfallen: Object.freeze({ attack: 0, maxHp: 4 }),
  blooded: Object.freeze({ attack: 1, maxHp: 0 }),
  fallen: ARENA_RIVAL_BOON_ZERO,
};

export function getArenaRivalBoon(id: string): ArenaRivalBoon {
  return ARENA_RIVAL_BOONS[id as ArenaRivalTitleId] ?? ARENA_RIVAL_BOON_ZERO;
}

function finiteNonNegative(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.floor(value))
    : fallback;
}

/** Validate a persisted rivals map: corrupt entries drop, counter math is repaired. */
export function normalizeArenaRivals(value: unknown): Record<string, ArenaRivalRecord> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out: Record<string, ArenaRivalRecord> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (Object.keys(out).length >= ARENA_RIVAL_LIMIT) break;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const entry = raw as Partial<ArenaRivalRecord>;
    const foeKey =
      typeof entry.foeKey === 'string' && entry.foeKey ? entry.foeKey : key || 'foe:unknown';
    if (!foeKey) continue;
    const bouts = finiteNonNegative(entry.bouts);
    const wins = Math.min(bouts, finiteNonNegative(entry.wins));
    const losses = Math.min(bouts - wins, finiteNonNegative(entry.losses));
    const currentStreak = Math.min(wins, finiteNonNegative(entry.currentStreak));
    const bestStreak = Math.max(
      currentStreak,
      Math.min(wins, finiteNonNegative(entry.bestStreak))
    );
    out[foeKey] = {
      foeKey,
      name:
        typeof entry.name === 'string' && entry.name.trim()
          ? entry.name.trim()
          : (typeof entry.foeKey === 'string' ? entry.foeKey : key),
      bouts,
      wins,
      losses,
      currentStreak,
      bestStreak,
      lastBoutCycle: finiteNonNegative(entry.lastBoutCycle),
    };
  }
  return out;
}

/**
 * Fold one settled arena card's enemy fighters (`outcome.arenaFoes`) into the
 * rivals' records. Per named champion, one entry per card: `bouts + 1`; the
 * rival's `wins` when the house lost and the rival survived; its `losses` when
 * it fell. A rival that survived a house victory is a no-decision (bout only).
 * The current streak extends on a win, resets on a loss, and is kept on a
 * no-decision; best streak is the high-water mark; `lastBoutCycle` is the
 * settling cycle. Outcomes without `arenaFoes` return the campaign untouched.
 */
export function recordArenaRivals(campaign: CampaignState, outcome: CombatOutcome): CampaignState {
  if (!outcome || !Array.isArray(outcome.arenaFoes) || outcome.arenaFoes.length === 0) return campaign;
  const rivals: Record<string, ArenaRivalRecord> = { ...(campaign.arenaRivals ?? {}) };
  const seen = new Set<string>();
  let changed = false;
  for (const report of outcome.arenaFoes as ArenaFighterReport[]) {
    if (!report || typeof report !== 'object' || typeof report.name !== 'string' || !report.name) continue;
    const foeKey =
      typeof report.fighterKey === 'string' && report.fighterKey
        ? report.fighterKey
        : arenaRivalKeyForName(report.name);
    if (seen.has(foeKey)) continue;
    seen.add(foeKey);
    const prev: ArenaRivalRecord = rivals[foeKey] ?? {
      foeKey,
      name: report.name,
      bouts: 0,
      wins: 0,
      losses: 0,
      currentStreak: 0,
      bestStreak: 0,
      lastBoutCycle: campaign.cycle,
    };
    const survived = report.survived !== false;
    const rivalWon = outcome.victory === false && survived;
    const rivalLost = !survived;
    const currentStreak = rivalWon ? prev.currentStreak + 1 : rivalLost ? 0 : prev.currentStreak;
    rivals[foeKey] = {
      ...prev,
      name: report.name || prev.name,
      bouts: prev.bouts + 1,
      wins: prev.wins + (rivalWon ? 1 : 0),
      losses: prev.losses + (rivalLost ? 1 : 0),
      currentStreak,
      bestStreak: Math.max(prev.bestStreak, currentStreak),
      lastBoutCycle: Number.isFinite(campaign.cycle) ? campaign.cycle : prev.lastBoutCycle,
    };
    changed = true;
  }
  if (!changed) return campaign;
  return { ...campaign, arenaRivals: rivals };
}

export function arenaRivalFor(campaign: CampaignState, foeKey: string): ArenaRivalRecord | undefined {
  return campaign.arenaRivals?.[foeKey];
}

/** Every byname a rival currently qualifies for, best (lowest priority) first. */
export function arenaRivalTitlesFor(campaign: CampaignState, foeKey: string): ArenaRivalTitleDef[] {
  const record = arenaRivalFor(campaign, foeKey);
  if (!record) return [];
  const defs: ArenaRivalTitleDef[] = [];
  const add = (id: ArenaRivalTitleId) => {
    const def = getArenaRivalTitle(id);
    if (def) defs.push(def);
  };
  if (record.wins >= ARENA_RIVAL_SCOURGE_WINS) add('scourge');
  if (record.wins >= ARENA_RIVAL_BREAKER_WINS) add('house_breaker');
  if (record.bouts >= 1 && record.losses === 0) add('unfallen');
  if (record.wins >= 1) add('blooded');
  if (record.losses >= 1) add('fallen');
  return defs.sort((a, b) => a.priority - b.priority);
}

export function arenaRivalTitleFor(campaign: CampaignState, foeKey: string): ArenaRivalTitleDef | null {
  return arenaRivalTitlesFor(campaign, foeKey)[0] ?? null;
}

export function arenaRivalTitleForName(campaign: CampaignState, name: string): ArenaRivalTitleDef | null {
  return arenaRivalTitleFor(campaign, arenaRivalKeyForName(name));
}

/** The boon a named champion's current byname grants its unit. */
export function arenaRivalBoonForName(campaign: CampaignState, name: string): ArenaRivalBoon {
  const title = arenaRivalTitleForName(campaign, name);
  return title ? getArenaRivalBoon(title.id) : ARENA_RIVAL_BOON_ZERO;
}

export interface ArenaRivalBoardEntry {
  record: ArenaRivalRecord;
  title: ArenaRivalTitleDef | null;
}

/**
 * Rivals' Dossier ranking: recorded rivals (bouts > 0) by wins against the
 * house, then best streak, then bouts, then key; top `limit` (default 5).
 */
export function arenaRivalBoard(
  campaign: CampaignState,
  limit: number = ARENA_RIVAL_BOARD_SIZE
): ArenaRivalBoardEntry[] {
  const safeLimit = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : ARENA_RIVAL_BOARD_SIZE;
  return Object.values(campaign.arenaRivals ?? {})
    .filter((record) => record && record.bouts > 0)
    .sort(
      (a, b) =>
        b.wins - a.wins ||
        b.bestStreak - a.bestStreak ||
        b.bouts - a.bouts ||
        a.foeKey.localeCompare(b.foeKey)
    )
    .slice(0, safeLimit)
    .map((record) => ({
      record,
      title: arenaRivalTitleFor(campaign, record.foeKey),
    }));
}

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

function arenaRivalSlug(name: string): string {
  return (typeof name === 'string' ? name : '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Wave 42 — canonical champions: display aliases resolve to one rival identity. */
export interface ArenaRivalChampionDef {
  key: string;
  name: string;
  /** Other display names the same champion appears under on the card roster. */
  aliases: readonly string[];
}

export const ARENA_RIVAL_CHAMPIONS: ReadonlyArray<ArenaRivalChampionDef> = [
  {
    key: 'foe:murmillo-arena-champion',
    name: 'Murmillo Arena Champion',
    aliases: ['Murmillo Champion'],
  },
  {
    key: 'foe:retiarius-trident-master',
    name: 'Retiarius Trident-Master',
    aliases: ['The Retiarius'],
  },
  {
    key: 'foe:caspian-arena-lion',
    name: 'Caspian Arena Lion',
    aliases: ['Wild Caspian Lion'],
  },
  { key: 'foe:the-executor', name: 'The Executor', aliases: [] },
  { key: 'foe:barbarian-champion', name: 'Barbarian Champion', aliases: [] },
];

/** Stock enemies that are beasts, fowl, captives or cadets — never rivals. */
export const ARENA_NON_CHAMPION_NAMES: ReadonlyArray<string> = [
  'Starved Arena Wolf',
  'Ravenous Dire Wolf',
  'Starved Cockerel',
  'Battle-Fed Rooster',
  'Rival Captive',
  'Mädchen Cadet',
  'Chimeric Arena Horror',
];

const ARENA_RIVAL_ALIAS_BY_SLUG: ReadonlyMap<string, string> = (() => {
  const map = new Map<string, string>();
  for (const champion of ARENA_RIVAL_CHAMPIONS) {
    map.set(arenaRivalSlug(champion.name), champion.key);
    for (const alias of champion.aliases) map.set(arenaRivalSlug(alias), champion.key);
  }
  return map;
})();

const ARENA_RIVAL_CHAMPION_BY_KEY: ReadonlyMap<string, ArenaRivalChampionDef> = (() => {
  const map = new Map<string, ArenaRivalChampionDef>();
  for (const champion of ARENA_RIVAL_CHAMPIONS) map.set(champion.key, champion);
  return map;
})();

const ARENA_NON_CHAMPION_SLUGS: ReadonlySet<string> = new Set(
  ARENA_NON_CHAMPION_NAMES.map(arenaRivalSlug)
);

/** Stable canonical `foe:<slug>` key; display-name aliases share their champion's key. */
export function arenaRivalKeyForName(name: string): string {
  const slug = arenaRivalSlug(name);
  return ARENA_RIVAL_ALIAS_BY_SLUG.get(slug) ?? `foe:${slug || 'unknown'}`;
}

/** The canonical display name of a known champion (or the trimmed input name). */
export function arenaRivalCanonicalName(name: string): string {
  const raw = typeof name === 'string' ? name.trim() : '';
  const champion = ARENA_RIVAL_CHAMPION_BY_KEY.get(arenaRivalKeyForName(raw));
  return champion ? champion.name : raw || 'Unknown Champion';
}

/** True only for a canonical stock champion or one of its display aliases. */
export function isArenaRivalChampionName(name: string): boolean {
  return ARENA_RIVAL_ALIAS_BY_SLUG.has(arenaRivalSlug(name));
}

/**
 * A unit counts as a rival champion when its name is a known champion/alias or
 * its roleTag brands it as one (Champion's Court appends `champion`, the Ludus
 * Magni brands `Rival Champion`). Spectacle beasts, fowl, captives and cadets
 * are not rivals.
 */
export function isArenaRivalChampionUnit(
  unit: { name?: string; roleTag?: string } | null | undefined
): boolean {
  if (!unit || typeof unit !== 'object') return false;
  if (isArenaRivalChampionName(unit.name ?? '')) return true;
  return typeof unit.roleTag === 'string' && /\bchampion\b/i.test(unit.roleTag);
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

function compareRivalStrength(
  a: { record: ArenaRivalRecord; index: number },
  b: { record: ArenaRivalRecord; index: number }
): number {
  return (
    b.record.wins - a.record.wins ||
    b.record.bouts - a.record.bouts ||
    b.record.bestStreak - a.record.bestStreak ||
    b.record.lastBoutCycle - a.record.lastBoutCycle ||
    a.index - b.index
  );
}

/**
 * Validate a persisted rivals map. Corrupt entries drop, counter math is
 * repaired, display aliases merge into their canonical champion (`The
 * Retiarius` and `Retiarius Trident-Master` are one rival), stock non-champions
 * (wolves, cockerels, captives, cadets) are dropped, and the strongest
 * `ARENA_RIVAL_LIMIT` records survive (wins → bouts → best streak → last bout →
 * insertion order breaks ties).
 */
export function normalizeArenaRivals(value: unknown): Record<string, ArenaRivalRecord> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const merged = new Map<string, ArenaRivalRecord>();
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const entry = raw as Partial<ArenaRivalRecord>;
    const rawKey =
      typeof entry.foeKey === 'string' && entry.foeKey ? entry.foeKey : key || 'foe:unknown';
    if (!rawKey) continue;
    const rawName =
      typeof entry.name === 'string' && entry.name.trim()
        ? entry.name.trim()
        : typeof entry.foeKey === 'string' && entry.foeKey
          ? entry.foeKey
          : key;
    const nameSlug = arenaRivalSlug(rawName);
    // A legacy key can still carry the identity when the display name is
    // missing (`foe:the-retiarius`): match on the key's slug too.
    const keySlug = rawKey.startsWith('foe:') ? arenaRivalSlug(rawKey.slice(4)) : '';
    if (ARENA_NON_CHAMPION_SLUGS.has(nameSlug) || (keySlug && ARENA_NON_CHAMPION_SLUGS.has(keySlug))) {
      continue;
    }
    const alias =
      ARENA_RIVAL_ALIAS_BY_SLUG.get(nameSlug) ?? (keySlug ? ARENA_RIVAL_ALIAS_BY_SLUG.get(keySlug) : undefined);
    const foeKey = alias ?? rawKey;
    const name = alias ? ARENA_RIVAL_CHAMPION_BY_KEY.get(alias)?.name ?? rawName : rawName;
    const boutsRaw = finiteNonNegative(entry.bouts);
    const winsRaw = Math.min(boutsRaw, finiteNonNegative(entry.wins));
    const lossesRaw = Math.min(boutsRaw - winsRaw, finiteNonNegative(entry.losses));
    const currentRaw = Math.min(winsRaw, finiteNonNegative(entry.currentStreak));
    const bestRaw = Math.max(currentRaw, Math.min(winsRaw, finiteNonNegative(entry.bestStreak)));
    const lastRaw = finiteNonNegative(entry.lastBoutCycle);
    const prev = merged.get(foeKey);
    if (!prev) {
      merged.set(foeKey, {
        foeKey,
        name,
        bouts: boutsRaw,
        wins: winsRaw,
        losses: lossesRaw,
        currentStreak: currentRaw,
        bestStreak: bestRaw,
        lastBoutCycle: lastRaw,
      });
      continue;
    }
    const bouts = prev.bouts + boutsRaw;
    const wins = Math.min(bouts, prev.wins + winsRaw);
    const losses = Math.min(bouts - wins, prev.losses + lossesRaw);
    const currentStreak =
      lastRaw > prev.lastBoutCycle
        ? currentRaw
        : lastRaw < prev.lastBoutCycle
          ? prev.currentStreak
          : Math.max(prev.currentStreak, currentRaw);
    merged.set(foeKey, {
      foeKey,
      name: prev.name || name,
      bouts,
      wins,
      losses,
      currentStreak,
      bestStreak: Math.max(prev.bestStreak, bestRaw, currentStreak),
      lastBoutCycle: Math.max(prev.lastBoutCycle, lastRaw),
    });
  }
  const ordered = [...merged.entries()]
    .map(([foeKey, record], index) => ({ foeKey, record, index }))
    .sort(compareRivalStrength);
  const out: Record<string, ArenaRivalRecord> = {};
  for (const { foeKey, record } of ordered.slice(0, ARENA_RIVAL_LIMIT)) out[foeKey] = record;
  return out;
}

/**
 * Fold one settled arena card's enemy fighters (`outcome.arenaFoes`) into the
 * rivals' records. Per named champion, one entry per card: `bouts + 1`; the
 * rival's `wins` when the house lost and the rival survived; its `losses` when
 * it fell. Two enemies sharing one canonical identity on the same card are one
 * rival for that card — it counts as having survived if ANY namesake survived
 * (so report order never changes the result). A rival that survived a house
 * victory is a no-decision (bout only).
 * The current streak extends on a win, resets on a loss, and is kept on a
 * no-decision; best streak is the high-water mark; `lastBoutCycle` is the
 * settling cycle. Display aliases resolve to the canonical rival and the
 * record name is canonicalized. The map stays at most `ARENA_RIVAL_LIMIT`
 * records (strongest first, insertion order breaks ties). Outcomes without
 * `arenaFoes` return the campaign untouched.
 */
export function recordArenaRivals(campaign: CampaignState, outcome: CombatOutcome): CampaignState {
  if (!outcome || !Array.isArray(outcome.arenaFoes) || outcome.arenaFoes.length === 0) return campaign;
  const groups = new Map<string, { name: string; survived: boolean }>();
  for (const report of outcome.arenaFoes as ArenaFighterReport[]) {
    if (!report || typeof report !== 'object' || typeof report.name !== 'string' || !report.name) continue;
    if (ARENA_NON_CHAMPION_SLUGS.has(arenaRivalSlug(report.name))) continue;
    const foeKey = arenaRivalKeyForName(report.name);
    if (!foeKey) continue;
    const survived = report.survived !== false;
    const existing = groups.get(foeKey);
    if (existing) {
      existing.survived = existing.survived || survived;
    } else {
      groups.set(foeKey, { name: arenaRivalCanonicalName(report.name), survived });
    }
  }
  if (groups.size === 0) return campaign;
  // Repair the persisted map first so a legacy alias-keyed record merges into
  // its canonical rival instead of lingering as a second identity.
  const rivals: Record<string, ArenaRivalRecord> = { ...normalizeArenaRivals(campaign.arenaRivals ?? {}) };
  for (const [foeKey, grouped] of groups) {
    const prev: ArenaRivalRecord = rivals[foeKey] ?? {
      foeKey,
      name: grouped.name,
      bouts: 0,
      wins: 0,
      losses: 0,
      currentStreak: 0,
      bestStreak: 0,
      lastBoutCycle: campaign.cycle,
    };
    const rivalWon = outcome.victory === false && grouped.survived;
    const rivalLost = !grouped.survived;
    const currentStreak = rivalWon ? prev.currentStreak + 1 : rivalLost ? 0 : prev.currentStreak;
    rivals[foeKey] = {
      ...prev,
      name: grouped.name || prev.name,
      bouts: prev.bouts + 1,
      wins: prev.wins + (rivalWon ? 1 : 0),
      losses: prev.losses + (rivalLost ? 1 : 0),
      currentStreak,
      bestStreak: Math.max(prev.bestStreak, currentStreak),
      lastBoutCycle: Number.isFinite(campaign.cycle) ? campaign.cycle : prev.lastBoutCycle,
    };
  }
  const ordered = Object.entries(rivals)
    .map(([foeKey, record], index) => ({ foeKey, record, index }))
    .sort(compareRivalStrength);
  const capped: Record<string, ArenaRivalRecord> = {};
  for (const { foeKey, record } of ordered.slice(0, ARENA_RIVAL_LIMIT)) capped[foeKey] = record;
  return { ...campaign, arenaRivals: capped };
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

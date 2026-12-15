/**
 * Wave 33 — The Roll of Honour.
 *
 * Every roster fighter keeps a persistent arena career — bouts, wins, the
 * current and best win streak, last bout cycle — recorded from the
 * `arenaFighters` report of each settled arena card. From that career, the
 * fighter's current gear and any active wound, the engine derives its
 * bynames (epithets): the Crowd's Own, the Unbroken, the Veteran of the Sand,
 * the Shamed, the Laughing-Stock, the Scarred, the Blooded.
 *
 * (This is separate from `arenaCareer.ts`'s global title ladder and recent
 * bout strip; these epithets are per-fighter and stored in `arenaCareers`.)
 * Pure helpers over `campaign.arenaCareers`; old saves read as empty.
 */
import type {
  ArenaCareer,
  CampaignState,
  CombatState,
  CombatOutcome,
  SpectatorBout,
} from './types';
import { arenaFighterKeyForUnit, arenaWeaponForFighter } from './arenaGear';
import { activeArenaWounds } from './arenaWounds';

export const ARENA_CAREER_LIMIT = 64;
export const ARENA_EPITHET_CROWD_WINS = 5;
export const ARENA_EPITHET_STREAK = 3;
export const ARENA_EPITHET_VETERAN_BOUTS = 8;
export const ARENA_LEGEND_BOARD_SIZE = 5;

export type ArenaEpithetId =
  | 'crowd_own'
  | 'unbroken'
  | 'veteran'
  | 'shamed'
  | 'jester'
  | 'scarred'
  | 'blooded';

export interface ArenaEpithetDef {
  id: ArenaEpithetId;
  label: string;
  description: string;
  /** Lower number wins when a fighter has several epithets. */
  priority: number;
}

export const ARENA_EPITHETS: ArenaEpithetDef[] = [
  {
    id: 'crowd_own',
    label: "the Crowd's Own",
    description: `Owns ${ARENA_EPITHET_CROWD_WINS} arena victories.`,
    priority: 10,
  },
  {
    id: 'unbroken',
    label: 'the Unbroken',
    description: `Won ${ARENA_EPITHET_STREAK} arena bouts in a row.`,
    priority: 20,
  },
  {
    id: 'veteran',
    label: 'the Veteran of the Sand',
    description: `Has fought ${ARENA_EPITHET_VETERAN_BOUTS} arena bouts.`,
    priority: 30,
  },
  {
    id: 'shamed',
    label: 'the Shamed',
    description: 'Walks the sand in humiliation gear.',
    priority: 40,
  },
  {
    id: 'jester',
    label: 'the Laughing-Stock',
    description: 'Fights in comical gear for the crowd\'s laugh.',
    priority: 50,
  },
  {
    id: 'scarred',
    label: 'the Scarred',
    description: 'Currently carries an arena wound.',
    priority: 60,
  },
  {
    id: 'blooded',
    label: 'the Blooded',
    description: 'Has won at least one arena bout.',
    priority: 70,
  },
];

export const ARENA_EPITHET_IDS: ArenaEpithetId[] = ARENA_EPITHETS.map((epithet) => epithet.id);

export function getArenaEpithet(id: string): ArenaEpithetDef | undefined {
  return ARENA_EPITHETS.find((epithet) => epithet.id === id);
}

function finiteNonNegative(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.floor(value))
    : fallback;
}

/** Validate a persisted careers map: corrupt entries drop, stats are repaired. */
export function normalizeArenaCareers(value: unknown): Record<string, ArenaCareer> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out: Record<string, ArenaCareer> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (Object.keys(out).length >= ARENA_CAREER_LIMIT) break;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const entry = raw as Partial<ArenaCareer>;
    const fighterKey = typeof entry.fighterKey === 'string' && entry.fighterKey ? entry.fighterKey : key;
    if (!fighterKey) continue;
    const bouts = finiteNonNegative(entry.bouts);
    const wins = Math.min(bouts, finiteNonNegative(entry.wins));
    const currentStreak = Math.min(wins, finiteNonNegative(entry.currentStreak));
    const bestStreak = Math.max(
      currentStreak,
      Math.min(wins, finiteNonNegative(entry.bestStreak))
    );
    out[fighterKey] = {
      fighterKey,
      name:
        typeof entry.name === 'string' && entry.name.trim() ? entry.name.trim() : fighterKey,
      bouts,
      wins,
      currentStreak,
      bestStreak,
      lastBoutCycle: finiteNonNegative(entry.lastBoutCycle),
    };
  }
  return out;
}

/**
 * Record one settled arena card's fighters into their careers. A winner
 * (`victory && survived !== false`) adds a win and extends the streak; a fallen
 * fighter or a defeat adds only the bout and resets the current streak. A
 * fighter appears at most once per outcome, and outcomes without an
 * `arenaFighters` report leave the campaign untouched.
 */
export function recordArenaCareers(campaign: CampaignState, outcome: CombatOutcome): CampaignState {
  if (!outcome || !Array.isArray(outcome.arenaFighters) || outcome.arenaFighters.length === 0) {
    return campaign;
  }
  const careers: Record<string, ArenaCareer> = { ...(campaign.arenaCareers ?? {}) };
  const seen = new Set<string>();
  let changed = false;
  for (const report of outcome.arenaFighters) {
    if (!report || typeof report.fighterKey !== 'string' || !report.fighterKey) continue;
    // Ridicule-bout victims are stage props, never house careers.
    if (report.fighterKey.startsWith('ally:bout_')) continue;
    if (typeof report.unitId === 'string' && report.unitId.startsWith('ally_bout_')) continue;
    if (seen.has(report.fighterKey)) continue;
    seen.add(report.fighterKey);
    const prev: ArenaCareer = careers[report.fighterKey] ?? {
      fighterKey: report.fighterKey,
      name: report.name || report.fighterKey,
      bouts: 0,
      wins: 0,
      currentStreak: 0,
      bestStreak: 0,
      lastBoutCycle: campaign.cycle,
    };
    const won = outcome.victory === true && report.survived !== false;
    const currentStreak = won ? prev.currentStreak + 1 : 0;
    careers[report.fighterKey] = {
      ...prev,
      name: report.name || prev.name,
      bouts: prev.bouts + 1,
      wins: prev.wins + (won ? 1 : 0),
      currentStreak,
      bestStreak: Math.max(prev.bestStreak, currentStreak),
      lastBoutCycle: Number.isFinite(campaign.cycle) ? campaign.cycle : prev.lastBoutCycle,
    };
    changed = true;
  }
  if (!changed) return campaign;
  return { ...campaign, arenaCareers: careers };
}

/** The equipped weapon for a `kind:id` loadout key (undefined when none). */
export function arenaWeaponForKey(campaign: CampaignState, fighterKey: string) {
  const separator = fighterKey.indexOf(':');
  if (separator <= 0) return undefined;
  const kind = fighterKey.slice(0, separator);
  const id = fighterKey.slice(separator + 1);
  if (!id) return undefined;
  return arenaWeaponForFighter(campaign, kind, id);
}

export function arenaCareerFor(campaign: CampaignState, fighterKey: string): ArenaCareer | undefined {
  return campaign.arenaCareers?.[fighterKey];
}

/**
 * Every epithet a fighter currently qualifies for, best (lowest priority
 * number) first. Pure: derived from career, equipped gear and active wounds.
 */
export function arenaEpithetsForFighter(
  campaign: CampaignState,
  fighterKey: string
): ArenaEpithetDef[] {
  const career = arenaCareerFor(campaign, fighterKey);
  const weapon = arenaWeaponForKey(campaign, fighterKey);
  const wounded = activeArenaWounds(campaign).some((wound) => wound.fighterKey === fighterKey);
  const defs: ArenaEpithetDef[] = [];
  const add = (id: ArenaEpithetId) => {
    const def = getArenaEpithet(id);
    if (def) defs.push(def);
  };
  if (career && career.wins >= ARENA_EPITHET_CROWD_WINS) add('crowd_own');
  if (career && career.bestStreak >= ARENA_EPITHET_STREAK) add('unbroken');
  if (career && career.bouts >= ARENA_EPITHET_VETERAN_BOUTS) add('veteran');
  if (weapon?.humiliation) add('shamed');
  if (weapon?.comical) add('jester');
  if (wounded) add('scarred');
  if (career && career.wins >= 1) add('blooded');
  return defs.sort((a, b) => a.priority - b.priority);
}

/** The single byname shown for a fighter: its highest-priority epithet, or null. */
export function arenaTitleForFighter(
  campaign: CampaignState,
  fighterKey: string
): ArenaEpithetDef | null {
  return arenaEpithetsForFighter(campaign, fighterKey)[0] ?? null;
}

/** The byname for a live CombatState unit id (`pet_*`, `slave_*`, `ally_*`). */
export function arenaTitleForUnit(
  campaign: CampaignState,
  unitId: string
): ArenaEpithetDef | null {
  const key = arenaFighterKeyForUnit(campaign, unitId);
  return key ? arenaTitleForFighter(campaign, key) : null;
}

export interface ArenaLegendEntry {
  career: ArenaCareer;
  title: ArenaEpithetDef | null;
}

/**
 * The Roll of Honour: recorded careers ranked by wins, then best streak, then
 * bouts, then key (stable). Fighters with no recorded bout never appear.
 */
export function arenaLegendBoard(
  campaign: CampaignState,
  limit: number = ARENA_LEGEND_BOARD_SIZE
): ArenaLegendEntry[] {
  const safeLimit = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : ARENA_LEGEND_BOARD_SIZE;
  return Object.values(campaign.arenaCareers ?? {})
    .filter((career) => career && career.bouts > 0)
    .sort(
      (a, b) =>
        b.wins - a.wins ||
        b.bestStreak - a.bestStreak ||
        b.bouts - a.bouts ||
        a.fighterKey.localeCompare(b.fighterKey)
    )
    .slice(0, safeLimit)
    .map((career) => ({
      career,
      title: arenaTitleForFighter(campaign, career.fighterKey),
    }));
}

// ---------------------------------------------------------------------------
// Wave 35 — bynames with teeth: the boon each byname grants its fighter
// ---------------------------------------------------------------------------

export interface ArenaEpithetBoon {
  attack: number;
  maxHp: number;
  spectacle: number;
  fervor: number;
  bloodlust: number;
}

export const ARENA_BOON_ZERO: ArenaEpithetBoon = Object.freeze({
  attack: 0,
  maxHp: 0,
  spectacle: 0,
  fervor: 0,
  bloodlust: 0,
});

/**
 * Only a fighter's current byname (the highest-priority epithet) grants its
 * boon. Numbers are deliberately small: a byname tilts a bout, it does not
 * decide it.
 */
export const ARENA_EPITHET_BOONS: Record<ArenaEpithetId, ArenaEpithetBoon> = {
  crowd_own: Object.freeze({ attack: 0, maxHp: 0, spectacle: 3, fervor: 6, bloodlust: 0 }),
  unbroken: Object.freeze({ attack: 2, maxHp: 0, spectacle: 0, fervor: 0, bloodlust: 0 }),
  veteran: Object.freeze({ attack: 0, maxHp: 4, spectacle: 0, fervor: 2, bloodlust: 0 }),
  shamed: Object.freeze({ attack: 0, maxHp: 0, spectacle: 4, fervor: 0, bloodlust: 3 }),
  jester: Object.freeze({ attack: 0, maxHp: 0, spectacle: 2, fervor: 4, bloodlust: 0 }),
  scarred: Object.freeze({ attack: 1, maxHp: 0, spectacle: 2, fervor: 2, bloodlust: 0 }),
  blooded: Object.freeze({ attack: 1, maxHp: 0, spectacle: 1, fervor: 0, bloodlust: 0 }),
};

export function getArenaEpithetBoon(id: string): ArenaEpithetBoon {
  return ARENA_EPITHET_BOONS[id as ArenaEpithetId] ?? ARENA_BOON_ZERO;
}

/** The boon of the fighter's current byname, or the zero boon with no title. */
export function arenaEpithetBoonForKey(campaign: CampaignState, fighterKey: string): ArenaEpithetBoon {
  const title = arenaTitleForFighter(campaign, fighterKey);
  return title ? getArenaEpithetBoon(title.id) : ARENA_BOON_ZERO;
}

/** Boon for a fighter `kind` + `id` (`hybrid` shares the `beast` key). */
export function arenaEpithetBoonForFighter(
  campaign: CampaignState,
  kind: string,
  id: string
): ArenaEpithetBoon {
  if (!id) return ARENA_BOON_ZERO;
  const normalizedKind = kind === 'hybrid' ? 'beast' : kind;
  return arenaEpithetBoonForKey(campaign, `${normalizedKind}:${id}`);
}

/** Boon for a live CombatState unit id (`pet_*`, `slave_*`, `ally_*`). */
export function arenaEpithetBoonForUnit(campaign: CampaignState, unitId: string): ArenaEpithetBoon {
  const key = arenaFighterKeyForUnit(campaign, unitId);
  return key ? arenaEpithetBoonForKey(campaign, key) : ARENA_BOON_ZERO;
}

export interface ArenaCombatBoonEntry {
  unitId: string;
  title: ArenaEpithetDef;
  boon: ArenaEpithetBoon;
}

/**
 * The current bynames of the player-side units on a card (one entry per
 * fighter; a legacy spectator card without a matching unit falls back to its
 * card fighter). Pure.
 */
export function arenaBoonsForCombat(
  campaign: CampaignState,
  combat: CombatState | null | undefined,
  card?: SpectatorBout
): ArenaCombatBoonEntry[] {
  const entries: ArenaCombatBoonEntry[] = [];
  const seen = new Set<string>();
  if (combat && Array.isArray(combat.units)) {
    for (const unit of combat.units) {
      if (!unit || unit.faction !== 'player') continue;
      const key = arenaFighterKeyForUnit(campaign, unit.id);
      if (!key || seen.has(key)) continue;
      const title = arenaTitleForFighter(campaign, key);
      if (!title) continue;
      seen.add(key);
      entries.push({ unitId: unit.id, title, boon: getArenaEpithetBoon(title.id) });
    }
  }
  if (entries.length === 0 && card?.fighter) {
    const kind = card.fighter.kind;
    const fighterKey = `${kind}:${card.fighter.id}`;
    const title = arenaTitleForFighter(campaign, fighterKey);
    if (title) {
      entries.push({
        unitId: `card:${card.fighter.kind}:${card.fighter.id}`,
        title,
        boon: getArenaEpithetBoon(title.id),
      });
    }
  }
  return entries;
}

export function arenaBoonSummaryForCombat(
  campaign: CampaignState,
  combat: CombatState | null | undefined,
  card?: SpectatorBout
): ArenaEpithetBoon {
  const total: ArenaEpithetBoon = { attack: 0, maxHp: 0, spectacle: 0, fervor: 0, bloodlust: 0 };
  for (const entry of arenaBoonsForCombat(campaign, combat, card)) {
    total.attack += entry.boon.attack;
    total.maxHp += entry.boon.maxHp;
    total.spectacle += entry.boon.spectacle;
    total.fervor += entry.boon.fervor;
    total.bloodlust += entry.boon.bloodlust;
  }
  return total;
}

/** Human-readable boon line, e.g. `+3 spectacle, +6 fervor`. */
export function arenaEpithetBoonLabel(boon: ArenaEpithetBoon): string {
  const parts: string[] = [];
  const push = (value: number, label: string) => {
    if (value === 0) return;
    parts.push(`${value > 0 ? '+' : '−'}${Math.abs(value)} ${label}`);
  };
  push(boon.attack, 'attack');
  push(boon.maxHp, 'max HP');
  push(boon.spectacle, 'spectacle');
  push(boon.fervor, 'fervor');
  push(boon.bloodlust, 'bloodlust');
  return parts.length > 0 ? parts.join(', ') : 'no arena boon';
}

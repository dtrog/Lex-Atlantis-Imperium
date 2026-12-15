/**
 * Wave 30 — The Sand Remembers.
 *
 * Arena wounds are persistent, save-backed scars on the roster. A surviving
 * house fighter can take one home from an arena card; it wears on their 3D
 * rig, lowers their attack / max HP until it heals, and can be treated by the
 * Medicus in the Armory for coin. Pure helpers over `campaign.arenaWounds`;
 * `advanceGlobalCycle` prunes healed wounds.
 */
import type {
  ArenaFighterReport,
  ArenaWound,
  ArenaWoundId,
  CampaignState,
  CombatOutcome,
} from './types';
import { hashString } from './beastLabEngine';
import { arenaFighterKeyForUnit } from './arenaGear';

export interface ArenaWoundDef {
  id: ArenaWoundId;
  name: string;
  description: string;
  /** Added to the fighter's attack while the wound is active (negative). */
  attackMod: number;
  /** Added to the fighter's max HP while the wound is active (negative or 0). */
  maxHpMod: number;
  /** The wound heals on its own when the campaign reaches gainedCycle + this. */
  healCycles: number;
  /** The name of the visual prop attached to the 3D rig. */
  visual: string;
}

export const ARENA_WOUND_CHANCE = 35;
export const ARENA_WOUND_DEFEAT_CHANCE = 55;
export const ARENA_WOUND_MAX_ACTIVE = 2;
export const ARENA_WOUND_TREAT_COST = 30;
export const ARENA_WOUND_LIMIT = 64;

export const ARENA_WOUNDS: ArenaWoundDef[] = [
  {
    id: 'split_brow',
    name: 'Split Brow',
    description: 'A puckered line above the eye; the crowd remembers where it came from.',
    attackMod: -1,
    maxHpMod: 0,
    healCycles: 3,
    visual: 'brow',
  },
  {
    id: 'black_eye',
    name: 'Black Eye',
    description: 'The socket stays swollen for days; depth perception suffers.',
    attackMod: -1,
    maxHpMod: 0,
    healCycles: 2,
    visual: 'eye',
  },
  {
    id: 'bandaged_arm',
    name: 'Bandaged Arm',
    description: 'The sword arm is wrapped to the shoulder; every swing pulls.',
    attackMod: -2,
    maxHpMod: 0,
    healCycles: 4,
    visual: 'arm',
  },
  {
    id: 'rib_wrap',
    name: 'Cracked Ribs',
    description: 'Breathing hurts; the wrap holds the rib and steals a little wind.',
    attackMod: -1,
    maxHpMod: -6,
    healCycles: 5,
    visual: 'ribs',
  },
  {
    id: 'gored_shoulder',
    name: 'Gored Shoulder',
    description: 'A beast\'s horn or a spear point found the joint; the arm is half dead weight.',
    attackMod: -3,
    maxHpMod: -4,
    healCycles: 5,
    visual: 'shoulder',
  },
  {
    id: 'leg_splint',
    name: 'Splinted Leg',
    description: 'A wooden splint and a tight binding; the fighter stands, but does not spring.',
    attackMod: -2,
    maxHpMod: 0,
    healCycles: 4,
    visual: 'leg',
  },
  {
    id: 'knuckle_wrap',
    name: 'Broken Knuckles',
    description: 'The sword hand is half-mummified in linen; the grip is not what it was.',
    attackMod: -2,
    maxHpMod: 0,
    healCycles: 3,
    visual: 'hand',
  },
  {
    id: 'bandaged_eye',
    name: 'Bandaged Eye',
    description: 'A black patch and a clean linen bandage; the other eye does all the work.',
    attackMod: -2,
    maxHpMod: 0,
    healCycles: 3,
    visual: 'eyepatch',
  },
];

export const ARENA_WOUND_IDS: ArenaWoundId[] = ARENA_WOUNDS.map((wound) => wound.id);

export function getArenaWound(woundId: string): ArenaWoundDef | undefined {
  return ARENA_WOUNDS.find((wound) => wound.id === woundId);
}

/** Validate a persisted wound list: unknown wounds and corrupt entries drop out. */
export function normalizeArenaWounds(value: unknown): ArenaWound[] {
  if (!Array.isArray(value)) return [];
  const out: ArenaWound[] = [];
  for (const raw of value) {
    if (out.length >= ARENA_WOUND_LIMIT) break;
    if (!raw || typeof raw !== 'object') continue;
    const entry = raw as Partial<ArenaWound>;
    const def = typeof entry.woundId === 'string' ? getArenaWound(entry.woundId) : undefined;
    const fighterKey = typeof entry.fighterKey === 'string' ? entry.fighterKey.trim() : '';
    if (!def || !fighterKey) continue;
    const gainedCycle = Number.isFinite(entry.gainedCycle)
      ? Math.max(0, Math.floor(entry.gainedCycle as number))
      : 0;
    const healRaw = Number.isFinite(entry.healOnCycle)
      ? Math.floor(entry.healOnCycle as number)
      : gainedCycle + def.healCycles;
    const fighterName =
      typeof entry.fighterName === 'string' && entry.fighterName.trim()
        ? entry.fighterName.trim()
        : fighterKey;
    out.push({
      woundId: def.id,
      fighterKey,
      fighterName,
      gainedCycle,
      healOnCycle: Math.max(gainedCycle + 1, healRaw),
    });
  }
  return out;
}

/** Wounds that still bite at the campaign's current cycle. */
export function activeArenaWounds(campaign: CampaignState): ArenaWound[] {
  const cycle = Number.isFinite(campaign.cycle) ? campaign.cycle : 0;
  return (campaign.arenaWounds ?? []).filter((wound) => {
    if (!wound || !getArenaWound(wound.woundId)) return false;
    return cycle < wound.healOnCycle;
  });
}

export function woundsForFighter(campaign: CampaignState, fighterKey: string): ArenaWound[] {
  return activeArenaWounds(campaign).filter((wound) => wound.fighterKey === fighterKey);
}

export interface ArenaWoundModifiers {
  attack: number;
  maxHp: number;
}

/** Sum the active wound penalties for a loadout key (`beast:<id>`, `child:<id>`…). */
export function arenaWoundModifiers(campaign: CampaignState, fighterKey: string): ArenaWoundModifiers {
  let attack = 0;
  let maxHp = 0;
  for (const wound of woundsForFighter(campaign, fighterKey)) {
    const def = getArenaWound(wound.woundId);
    if (!def) continue;
    attack += def.attackMod;
    maxHp += def.maxHpMod;
  }
  return { attack, maxHp };
}

/** The key a `FighterKind` + id uses in `arenaWounds` (`hybrid` shares `beast`). */
export function arenaWoundKey(kind: string, id: string): string {
  return `${kind === 'hybrid' ? 'beast' : kind}:${id}`;
}

/** Wound penalties for a fighter kind/id (used by `getFighterCombatStats`). */
export function arenaWoundModifiersForFighter(
  campaign: CampaignState,
  kind: string,
  id: string
): ArenaWoundModifiers {
  if (!id) return { attack: 0, maxHp: 0 };
  return arenaWoundModifiers(campaign, arenaWoundKey(kind, id));
}

/**
 * The wound shown on a live combat unit: the first active wound for the
 * fighter its unit id resolves to. Null for hero, companion, enemies or a hale
 * fighter.
 */
export function arenaWoundForUnit(
  campaign: CampaignState,
  unitId: string
): { wound: ArenaWound; def: ArenaWoundDef } | null {
  const key = arenaFighterKeyForUnit(campaign, unitId);
  if (!key) return null;
  for (const wound of activeArenaWounds(campaign)) {
    if (wound.fighterKey !== key) continue;
    const def = getArenaWound(wound.woundId);
    if (def) return { wound, def };
  }
  return null;
}

export function remainingWoundCycles(campaign: CampaignState, wound: ArenaWound): number {
  return Math.max(0, wound.healOnCycle - campaign.cycle);
}

interface WoundRoll {
  fighter: ArenaFighterReport;
  roll: number;
}

/**
 * Decide the fresh wounds from one arena card. Deterministic per
 * (cycle, fighter key, unit id): a surviving fighter rolls once; the roll is
 * under 35 % for a victory (55 % for a survival after a defeat). A victory
 * always leaves at least one mark — the lowest-rolling survivor takes the
 * wound. At most `ARENA_WOUND_MAX_ACTIVE` wounds per fighter and one new wound
 * per fighter per cycle. Pure; callers append via `applyArenaWounds`.
 */
export function planArenaWounds(
  campaign: CampaignState,
  fighters: ArenaFighterReport[] | undefined,
  victory: boolean
): ArenaWound[] {
  const reports = (Array.isArray(fighters) ? fighters : []).filter(
    (fighter) =>
      fighter &&
      fighter.survived &&
      typeof fighter.fighterKey === 'string' &&
      fighter.fighterKey &&
      // Ridicule-bout victims are stage props, never wounded house fighters.
      !fighter.fighterKey.startsWith('ally:bout_') &&
      !(typeof fighter.unitId === 'string' && fighter.unitId.startsWith('ally_bout_'))
  );
  if (reports.length === 0) return [];

  const active = activeArenaWounds(campaign);
  const cycle = campaign.cycle;
  const chance = victory ? ARENA_WOUND_CHANCE : ARENA_WOUND_DEFEAT_CHANCE;

  const rolls: WoundRoll[] = [];
  for (const fighter of reports) {
    // One fresh wound per fighter per cycle keeps a re-settlement idempotent.
    if (active.some((w) => w.fighterKey === fighter.fighterKey && w.gainedCycle === cycle)) continue;
    if (active.filter((w) => w.fighterKey === fighter.fighterKey).length >= ARENA_WOUND_MAX_ACTIVE) continue;
    const roll = hashString(`${cycle}|${fighter.fighterKey}|${fighter.unitId}|arena-wound`) % 100;
    rolls.push({ fighter, roll });
  }
  if (rolls.length === 0) return [];

  let chosen = rolls.filter((entry) => entry.roll < chance);
  if (victory && chosen.length === 0) {
    chosen = [...rolls].sort((a, b) => a.roll - b.roll || a.fighter.fighterKey.localeCompare(b.fighter.fighterKey)).slice(0, 1);
  }

  const fresh: ArenaWound[] = [];
  for (const { fighter } of chosen) {
    const existing = active.filter((w) => w.fighterKey === fighter.fighterKey);
    if (existing.length >= ARENA_WOUND_MAX_ACTIVE) continue;
    const seed = hashString(`${cycle}|${fighter.fighterKey}|${fighter.unitId}|arena-wound-kind`);
    let def: ArenaWoundDef | undefined;
    for (let offset = 0; offset < ARENA_WOUND_IDS.length; offset += 1) {
      const candidate = ARENA_WOUNDS[(seed + offset) % ARENA_WOUNDS.length];
      if (!candidate) continue;
      if (!existing.some((w) => w.woundId === candidate.id) && !fresh.some((w) => w.fighterKey === fighter.fighterKey && w.woundId === candidate.id)) {
        def = candidate;
        break;
      }
    }
    if (!def) continue;
    fresh.push({
      woundId: def.id,
      fighterKey: fighter.fighterKey,
      fighterName: fighter.name || fighter.fighterKey,
      gainedCycle: cycle,
      healOnCycle: cycle + def.healCycles,
    });
  }
  return fresh;
}

/** Append the freshly rolled wounds from an arena outcome (idempotent per cycle). */
export function applyArenaWounds(campaign: CampaignState, outcome: CombatOutcome): CampaignState {
  if (!outcome || !Array.isArray(outcome.arenaFighters) || outcome.arenaFighters.length === 0) return campaign;
  const fresh = planArenaWounds(campaign, outcome.arenaFighters, outcome.victory === true);
  if (fresh.length === 0) return campaign;
  return { ...campaign, arenaWounds: [...(campaign.arenaWounds ?? []), ...fresh] };
}

/** Drop wounds whose healing cycle has arrived (called after the cycle increments). */
export function tickArenaWounds(campaign: CampaignState): CampaignState {
  const current = campaign.arenaWounds;
  if (!current || current.length === 0) return campaign;
  const next = current.filter((wound) => campaign.cycle < wound.healOnCycle);
  if (next.length === current.length) return campaign;
  return { ...campaign, arenaWounds: next };
}

export interface ArenaWoundTreatResult {
  state: CampaignState;
  ok: boolean;
  message: string;
  cost: number;
  treated: number;
}

/**
 * The Medicus: treat every active wound on one fighter for
 * `ARENA_WOUND_TREAT_COST` DA each. Refused (state untouched) with no wounds or
 * a short purse.
 */
export function treatArenaWounds(campaign: CampaignState, fighterKey: string): ArenaWoundTreatResult {
  const active = woundsForFighter(campaign, fighterKey);
  if (active.length === 0) {
    return { state: campaign, ok: false, message: 'The Medicus finds no wound to treat on that fighter.', cost: 0, treated: 0 };
  }
  const cost = active.length * ARENA_WOUND_TREAT_COST;
  if (campaign.dinarii < cost) {
    return {
      state: campaign,
      ok: false,
      message: `The Medicus requires ${cost} DA to treat ${active.length} wound${active.length === 1 ? '' : 's'} (have ${campaign.dinarii}).`,
      cost,
      treated: 0,
    };
  }
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - cost,
      arenaWounds: (campaign.arenaWounds ?? []).filter((wound) => wound.fighterKey !== fighterKey),
    },
    ok: true,
    message: `The Medicus treats ${active.length} wound${active.length === 1 ? '' : 's'} for ${cost} DA.`,
    cost,
    treated: active.length,
  };
}

/** Short human-readable effect line for the Armory. */
export function arenaWoundEffectLabel(def: ArenaWoundDef): string {
  const parts: string[] = [];
  if (def.attackMod !== 0) parts.push(`${def.attackMod > 0 ? '+' : '−'}${Math.abs(def.attackMod)} attack`);
  if (def.maxHpMod !== 0) parts.push(`${def.maxHpMod > 0 ? '+' : '−'}${Math.abs(def.maxHpMod)} max HP`);
  return parts.join(', ') || 'no stat penalty';
}

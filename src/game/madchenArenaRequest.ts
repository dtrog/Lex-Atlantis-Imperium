/**
 * Wave 103 (E4) — the Mädchen's request to the arena for a class of opponent.
 *
 * Tiers (each opens exactly at its own threshold; no hidden gates):
 *   captives      — open to every enrolled Mädchen. Before her First Blood is
 *                   sealed the Ludi supplies the male Unterkind through
 *                   `madchenFirstBloodOpponent`; at First Blood the pool becomes
 *                   Rival Captive / Mädchen Cadet.
 *   beasts        — bloodlust ≥ 30 OR Beastmastery level 1.
 *   pets          — bloodlust ≥ 50. Her tamed household pets answer first; with
 *                   none on the roll the arena keeps stock house pets.
 *   named_rivals  — bloodlust ≥ 75 OR legend tier ≥ 2 (`madchenLegendUnlocksRequestAnything`).
 *   anything      — legend tier ≥ 3. The mixed pool includes the Chimeric Arena Horror.
 *
 * A request spends bloodlust scaled by class and leaves a `pending` latch on
 * the heir. `madchenArenaRequestBoutSetup` turns that latch into the card the
 * launcher stages; `recordMadchenBloodRiteBout` consumes it when the bout
 * settles (a beast/pet slay also raises the arena's crowd favour there).
 */
import type {
  CampaignState,
  DynastyHeir,
  MadchenArenaRequestPending,
  MadchenArenaRequestsRecord,
  MadchenGloryOpponentClass,
  MadchenOpponentClass,
  MadchenOpponentPool,
  SpectatorBout,
} from './types';
import { ARENA_NON_CHAMPION_NAMES, ARENA_RIVAL_CHAMPIONS, arenaRivalKeyForName } from './arenaFoes';
import { MADCHEN_BLOODLUST_MAX, madchenBloodlust } from './madchenOperations';
import { madchenBeastmasteryUnlocked } from './madchenTraining';
import {
  MADCHEN_FIRST_BLOOD_NO_CANDIDATE,
  madchenBloodRiteRecord,
  madchenFirstBloodOpponent,
} from './madchenBloodRites';
import { madchenLegendRank, madchenLegendUnlocksRequestAnything } from './warProfessionEngine';

/** Bloodlust at which the beast pool opens (Beastmastery level 1 also opens it). */
export const MADCHEN_BEAST_OPPONENT_BLOODLUST = 30;
/** Bloodlust at which the household pets open. */
export const MADCHEN_PET_OPPONENT_BLOODLUST = 50;
/** Bloodlust at which named rivals open (legend tier 2 also opens them). */
export const MADCHEN_RIVAL_OPPONENT_BLOODLUST = 75;
/** Legend tier at which "anything" opens — Legend itself (tier 3). */
export const MADCHEN_ANYTHING_OPPONENT_LEGEND_TIER = 3;

export const MADCHEN_OPPONENT_CLASSES: readonly MadchenOpponentClass[] = [
  'captives',
  'beasts',
  'pets',
  'named_rivals',
  'anything',
];

/** Bloodlust spent by one request of each class. */
export const MADCHEN_OPPONENT_BLOODLUST_COST: Record<MadchenOpponentClass, number> = {
  captives: 5,
  beasts: 10,
  pets: 15,
  named_rivals: 20,
  anything: 25,
};

export interface MadchenOpponentClassDef {
  id: MadchenOpponentClass;
  label: string;
  blurb: string;
}

export const MADCHEN_OPPONENT_CLASS_DEFS: Record<MadchenOpponentClass, MadchenOpponentClassDef> = {
  captives: {
    id: 'captives',
    label: 'Captives',
    blurb: "Rival Captive or Mädchen Cadet — before First Blood the Ludi supplies its male Unterkind.",
  },
  beasts: {
    id: 'beasts',
    label: 'Beasts',
    blurb: 'Arena wolves and fighting cockerels; Beastmastery level 1 opens the pens as surely as bloodlust 30.',
  },
  pets: {
    id: 'pets',
    label: 'Pets',
    blurb: 'Her tamed household hounds, cats and familiars — or the arena\'s stock house pets.',
  },
  named_rivals: {
    id: 'named_rivals',
    label: 'Named rivals',
    blurb: 'The stock champions of the Ludi: Murmillo, Retiarius, Caspian lion, Executor, Barbarian.',
  },
  anything: {
    id: 'anything',
    label: 'Anything',
    blurb: 'The whole arena: captives, beasts, pets, named rivals and the Chimeric Arena Horror.',
  },
};

export function isMadchenOpponentClass(value: unknown): value is MadchenOpponentClass {
  return typeof value === 'string' && (MADCHEN_OPPONENT_CLASSES as readonly string[]).includes(value);
}

/** One resolvable opponent offered by a class pool. */
export interface MadchenArenaOpponentOption {
  id: string;
  name: string;
  pool: MadchenOpponentPool;
  category: SpectatorBout['category'];
  /** Present when a slay of this opponent should add arena crowd favour. */
  gloryClass?: MadchenGloryOpponentClass;
  /** True when the option came from a live roster (Unterkind child, household pet). */
  fromRoster?: boolean;
  /** True for the First Blood card against the Ludi's male Unterkind. */
  firstBlood?: boolean;
}

interface OpponentRow {
  name: string;
  category: SpectatorBout['category'];
}

const BEAST_ROWS: readonly OpponentRow[] = [
  { name: 'Starved Arena Wolf', category: 'beast_venatio' },
  { name: 'Ravenous Dire Wolf', category: 'beast_venatio' },
  { name: 'Starved Cockerel', category: 'poultry_spectacle' },
  { name: 'Battle-Fed Rooster', category: 'poultry_spectacle' },
];

const CAPTIVE_NAMES: readonly string[] = ['Rival Captive', 'Mädchen Cadet'];
const CHIMERIC_HORROR_NAME = 'Chimeric Arena Horror';
/** Stock house pets for a house whose own roll has none tamed. */
export const MADCHEN_STOCK_PET_NAMES: readonly string[] = ['Household Hound', 'Alley Cat', 'Temple Familiar'];

function option(
  name: string,
  pool: MadchenOpponentPool,
  category: SpectatorBout['category'],
  extra: Partial<Pick<MadchenArenaOpponentOption, 'id' | 'gloryClass' | 'fromRoster' | 'firstBlood'>> = {},
): MadchenArenaOpponentOption {
  return {
    id: extra.id ?? arenaRivalKeyForName(name),
    name,
    pool,
    category,
    ...(extra.gloryClass ? { gloryClass: extra.gloryClass } : {}),
    ...(extra.fromRoster ? { fromRoster: true } : {}),
    ...(extra.firstBlood ? { firstBlood: true } : {}),
  };
}

function firstBloodOption(campaign: CampaignState): MadchenArenaOpponentOption {
  const victim = madchenFirstBloodOpponent(campaign);
  return option(victim.name, 'unterkind', 'unterkind_practice', {
    id: victim.id,
    fromRoster: victim.fromRoster,
    firstBlood: true,
  });
}

function captiveOptions(campaign: CampaignState, heir: Pick<DynastyHeir, 'madchen'>): MadchenArenaOpponentOption[] {
  if (madchenBloodRiteRecord(heir).completed < 1) return [firstBloodOption(campaign)];
  return CAPTIVE_NAMES.map((name) => option(name, 'captive', 'captivi_arena'));
}

function beastOptions(): MadchenArenaOpponentOption[] {
  return BEAST_ROWS.map((row) => option(row.name, 'beast', row.category, { gloryClass: 'beasts' }));
}

function petOptions(campaign: CampaignState): MadchenArenaOpponentOption[] {
  const roster = (campaign.pets ?? [])
    .filter((p) => p && p.tamed === true && p.origin === 'Pet')
    .slice()
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  if (roster.length > 0) {
    return roster.map((p) =>
      option(p.name, 'pet', 'beast_venatio', { id: `pet:${p.id}`, gloryClass: 'pets', fromRoster: true }),
    );
  }
  return MADCHEN_STOCK_PET_NAMES.map((name) => option(name, 'pet', 'beast_venatio', { gloryClass: 'pets' }));
}

function namedRivalOptions(): MadchenArenaOpponentOption[] {
  return ARENA_RIVAL_CHAMPIONS.map((champion) =>
    option(champion.name, 'named_rival', 'captivi_arena', { id: champion.key }),
  );
}

function chimericOptions(): MadchenArenaOpponentOption[] {
  if (!ARENA_NON_CHAMPION_NAMES.includes(CHIMERIC_HORROR_NAME)) return [];
  return [option(CHIMERIC_HORROR_NAME, 'chimeric_horror', 'monstrum_match')];
}

/**
 * The full pool a class resolves against — shown to the player before choosing
 * and rotated deterministically by the request count. A locked class still
 * shows its pool; `madchenOpponentClassUnlocked` is the gate.
 */
export function madchenOpponentPool(
  campaign: CampaignState,
  heirId: string,
  opponentClass: MadchenOpponentClass,
): MadchenArenaOpponentOption[] {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir?.madchen?.enrolled || !isMadchenOpponentClass(opponentClass)) return [];
  switch (opponentClass) {
    case 'captives':
      return captiveOptions(campaign, heir);
    case 'beasts':
      return beastOptions();
    case 'pets':
      return petOptions(campaign);
    case 'named_rivals':
      return namedRivalOptions();
    case 'anything':
      return [
        ...captiveOptions(campaign, heir),
        ...beastOptions(),
        ...petOptions(campaign),
        ...namedRivalOptions(),
        ...chimericOptions(),
      ];
    default:
      return [];
  }
}

/** True when this Mädchen may ask the arena for this class today. */
export function madchenOpponentClassUnlocked(
  campaign: CampaignState,
  heirId: string,
  opponentClass: MadchenOpponentClass,
): boolean {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir?.madchen?.enrolled || !isMadchenOpponentClass(opponentClass)) return false;
  const lust = madchenBloodlust(heir);
  switch (opponentClass) {
    case 'captives':
      return true;
    case 'beasts':
      return lust >= MADCHEN_BEAST_OPPONENT_BLOODLUST || madchenBeastmasteryUnlocked(heir);
    case 'pets':
      return lust >= MADCHEN_PET_OPPONENT_BLOODLUST;
    case 'named_rivals':
      return lust >= MADCHEN_RIVAL_OPPONENT_BLOODLUST || madchenLegendUnlocksRequestAnything(campaign, heirId);
    case 'anything':
      return madchenLegendRank(campaign, heirId).tier >= MADCHEN_ANYTHING_OPPONENT_LEGEND_TIER;
    default:
      return false;
  }
}

export interface MadchenOpponentClassUnlockView {
  id: MadchenOpponentClass;
  label: string;
  blurb: string;
  bloodlustCost: number;
  unlocked: boolean;
  /** What opens the class, or what is still missing. */
  reason: string;
  pool: MadchenArenaOpponentOption[];
}

function lockedReason(opponentClass: MadchenOpponentClass): string {
  switch (opponentClass) {
    case 'beasts':
      return 'Beasts answer a bloodlust of 30 or Beastmastery level 1.';
    case 'pets':
      return 'Pets answer a bloodlust of 50.';
    case 'named_rivals':
      return 'Named rivals answer a bloodlust of 75 or legend rank Night Regulator.';
    case 'anything':
      return 'Anything answers legend rank Legend.';
    default:
      return MADCHEN_FIRST_BLOOD_NO_CANDIDATE;
  }
}

/** UI view for one opponent class: label, cost, gate, current pool. */
export function madchenOpponentClassUnlock(
  campaign: CampaignState,
  heirId: string,
  opponentClass: MadchenOpponentClass,
): MadchenOpponentClassUnlockView {
  const def = MADCHEN_OPPONENT_CLASS_DEFS[opponentClass];
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  const unlocked = madchenOpponentClassUnlocked(campaign, heirId, opponentClass);
  const pool = madchenOpponentPool(campaign, heirId, opponentClass);
  let reason = lockedReason(opponentClass);
  if (unlocked && heir?.madchen?.enrolled) {
    const lust = madchenBloodlust(heir);
    switch (opponentClass) {
      case 'captives':
        reason =
          madchenBloodRiteRecord(heir).completed < 1
            ? "First Blood: the Ludi supplies the arena's male Unterkind."
            : 'Her First Blood is sealed: Rival Captive and Mädchen Cadet answer.';
        break;
      case 'beasts':
        reason =
          lust >= MADCHEN_BEAST_OPPONENT_BLOODLUST
            ? `Her bloodlust of ${lust} fills the pens.`
            : 'Beastmastery opens the pens.';
        break;
      case 'pets':
        reason = `Her bloodlust of ${lust} offers her the household.`;
        break;
      case 'named_rivals':
        reason =
          lust >= MADCHEN_RIVAL_OPPONENT_BLOODLUST
            ? `Her bloodlust of ${lust} calls out the named champions.`
            : 'Her legend calls out the named champions.';
        break;
      case 'anything':
        reason = 'Her legend invites every opponent in the arena.';
        break;
      default:
        break;
    }
  }
  return {
    id: opponentClass,
    label: def.label,
    blurb: def.blurb,
    bloodlustCost: MADCHEN_OPPONENT_BLOODLUST_COST[opponentClass],
    unlocked,
    reason,
    pool,
  };
}

/** All five classes in ladder order, for the request card. */
export function madchenOpponentClassUnlocks(
  campaign: CampaignState,
  heirId: string,
): MadchenOpponentClassUnlockView[] {
  return MADCHEN_OPPONENT_CLASSES.map((cls) => madchenOpponentClassUnlock(campaign, heirId, cls));
}

// ── persisted record (optional field, tolerant on old saves) ─────────────────

const POOLS: readonly MadchenOpponentPool[] = ['unterkind', 'captive', 'beast', 'pet', 'named_rival', 'chimeric_horror'];

export function normalizeMadchenArenaRequests(value: unknown): MadchenArenaRequestsRecord {
  const raw = (value && typeof value === 'object' ? value : {}) as {
    pending?: unknown;
    requests?: unknown;
    lastClass?: unknown;
  };
  const requests =
    typeof raw.requests === 'number' && Number.isFinite(raw.requests)
      ? Math.max(0, Math.floor(raw.requests))
      : 0;
  const normalized: MadchenArenaRequestsRecord = { requests };
  if (isMadchenOpponentClass(raw.lastClass)) normalized.lastClass = raw.lastClass;
  const rawPending = raw.pending && typeof raw.pending === 'object' ? (raw.pending as Partial<MadchenArenaRequestPending>) : null;
  if (
    rawPending &&
    isMadchenOpponentClass(rawPending.class) &&
    typeof rawPending.opponentId === 'string' &&
    rawPending.opponentId.length > 0 &&
    typeof rawPending.opponentName === 'string' &&
    rawPending.opponentName.length > 0 &&
    typeof rawPending.opponentPool === 'string' &&
    (POOLS as readonly string[]).includes(rawPending.opponentPool) &&
    typeof rawPending.category === 'string' &&
    rawPending.category.length > 0
  ) {
    const pending: MadchenArenaRequestPending = {
      class: rawPending.class,
      opponentId: rawPending.opponentId,
      opponentName: rawPending.opponentName,
      opponentPool: rawPending.opponentPool as MadchenOpponentPool,
      category: rawPending.category as SpectatorBout['category'],
      firstBlood: rawPending.firstBlood === true,
      cycle:
        typeof rawPending.cycle === 'number' && Number.isFinite(rawPending.cycle)
          ? Math.max(0, Math.floor(rawPending.cycle))
          : 0,
    };
    if (rawPending.gloryClass === 'beasts' || rawPending.gloryClass === 'pets') pending.gloryClass = rawPending.gloryClass;
    normalized.pending = pending;
  }
  return normalized;
}

export function madchenArenaRequestsForHeir(
  heir: Pick<DynastyHeir, 'madchen'> | undefined,
): MadchenArenaRequestsRecord {
  return normalizeMadchenArenaRequests(heir?.madchen?.arenaRequests);
}

/** The outstanding request for this Mädchen, or null. */
export function madchenArenaRequestPending(
  campaign: CampaignState,
  heirId: string,
): MadchenArenaRequestPending | null {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir) return null;
  return madchenArenaRequestsForHeir(heir).pending ?? null;
}

// ── request ──────────────────────────────────────────────────────────────────

export interface MadchenArenaRequestResult {
  ok: boolean;
  state: CampaignState;
  class: MadchenOpponentClass;
  reason?: string;
  message: string;
  opponent?: MadchenArenaOpponentOption;
  pending?: MadchenArenaRequestPending;
  bloodlustBefore: number;
  bloodlustSpent: number;
  bloodlustAfter: number;
  firstBlood: boolean;
}

/**
 * Ask the arena for an opponent of `opponentClass`. Deterministic: the pool is
 * rotated by the number of requests she has already made. A refusal never
 * touches the campaign. A success spends the class's bloodlust cost (clamped at
 * 0), stores the pending bout on the heir and briefs the court.
 */
export function requestMadchenOpponent(
  campaign: CampaignState,
  heirId: string,
  opponentClass: MadchenOpponentClass,
): MadchenArenaRequestResult {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  const bloodlustBefore = heir ? madchenBloodlust(heir) : 0;
  const refuse = (message: string): MadchenArenaRequestResult => ({
    ok: false,
    state: campaign,
    class: opponentClass,
    reason: message,
    message,
    bloodlustBefore,
    bloodlustSpent: 0,
    bloodlustAfter: bloodlustBefore,
    firstBlood: false,
  });
  if (!isMadchenOpponentClass(opponentClass)) return refuse('Unknown opponent class.');
  if (!heir?.madchen?.enrolled) return refuse(MADCHEN_FIRST_BLOOD_NO_CANDIDATE);
  const unlock = madchenOpponentClassUnlock(campaign, heirId, opponentClass);
  if (!unlock.unlocked) return refuse(unlock.reason);
  if (unlock.pool.length === 0) return refuse(`The arena has no ${unlock.label.toLowerCase()} to send.`);
  const record = madchenArenaRequestsForHeir(heir);
  const index = (record.requests ?? 0) % unlock.pool.length;
  const opponent = unlock.pool[index];
  const cost = MADCHEN_OPPONENT_BLOODLUST_COST[opponentClass];
  const bloodlustAfter = Math.max(0, Math.min(MADCHEN_BLOODLUST_MAX, bloodlustBefore - cost));
  const bloodlustSpent = bloodlustBefore - bloodlustAfter;
  const firstBlood = opponent.pool === 'unterkind';
  const pending: MadchenArenaRequestPending = {
    class: opponentClass,
    opponentId: opponent.id,
    opponentName: opponent.name,
    opponentPool: opponent.pool,
    category: opponent.category,
    firstBlood,
    ...(opponent.gloryClass ? { gloryClass: opponent.gloryClass } : {}),
    cycle: typeof campaign.cycle === 'number' && Number.isFinite(campaign.cycle) ? Math.max(0, Math.floor(campaign.cycle)) : 0,
  };
  const nextRecord: MadchenArenaRequestsRecord = {
    ...record,
    pending,
    requests: (record.requests ?? 0) + 1,
    lastClass: opponentClass,
  };
  const message = `${heir.name} requests ${unlock.label.toLowerCase()}: the arena sends ${opponent.name}. Bloodlust −${bloodlustSpent} (${bloodlustBefore} → ${bloodlustAfter}).`;
  const state: CampaignState = {
    ...campaign,
    markusBriefing: message,
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) =>
        h.id === heirId
          ? {
              ...h,
              madchen: {
                ...h.madchen!,
                bloodlust: bloodlustAfter,
                arenaRequests: nextRecord,
              },
            }
          : h,
      ),
    },
  };
  return {
    ok: true,
    state,
    class: opponentClass,
    message,
    opponent,
    pending,
    bloodlustBefore,
    bloodlustSpent,
    bloodlustAfter,
    firstBlood,
  };
}

/** Drop a pending request without counting it (e.g. the bout was lost before settlement). */
export function clearMadchenArenaRequest(campaign: CampaignState, heirId: string): CampaignState {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir?.madchen) return campaign;
  const record = madchenArenaRequestsForHeir(heir);
  if (!record.pending) return campaign;
  const { pending: _pending, ...rest } = record;
  return {
    ...campaign,
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) =>
        h.id === heirId ? { ...h, madchen: { ...h.madchen!, arenaRequests: rest } } : h,
      ),
    },
  };
}

// ── bout setup for the launcher ──────────────────────────────────────────────

export interface MadchenArenaRequestBoutSetup {
  class: MadchenOpponentClass;
  category: SpectatorBout['category'];
  fighter: { kind: 'madchen'; id: string; name: string; heirId: string };
  opponent: {
    id: string;
    name: string;
    pool: MadchenOpponentPool;
    firstBlood: boolean;
    gloryClass?: MadchenGloryOpponentClass;
  };
  /** Legacy SpectatorBout victim shape; present only for the First Blood Unterkind. */
  victim?: { kind: 'unterkind'; id: string; name: string; gender: 'male' };
  /** True when the launcher can stage this as the legacy unterkind_practice bout as-is. */
  usesUnterkindVictim: boolean;
}

/**
 * Turn the heir's pending request into the bout the launcher should stage.
 * Only the First Blood Unterkind has a SpectatorBout victim shape today; for
 * every other class the launcher must build the opponent card (captives, beasts,
 * pets, rivals, the Chimeric Arena Horror) around `opponent` — the combat engine
 * does not yet accept a non-Unterkind `victim`.
 */
export function madchenArenaRequestBoutSetup(
  campaign: CampaignState,
  heirId: string,
): MadchenArenaRequestBoutSetup | null {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir) return null;
  const pending = madchenArenaRequestsForHeir(heir).pending;
  if (!pending) return null;
  const isUnterkind = pending.opponentPool === 'unterkind';
  const setup: MadchenArenaRequestBoutSetup = {
    class: pending.class,
    category: pending.category,
    fighter: { kind: 'madchen', id: heir.id, name: heir.name, heirId: heir.id },
    opponent: {
      id: pending.opponentId,
      name: pending.opponentName,
      pool: pending.opponentPool,
      firstBlood: pending.firstBlood,
      ...(pending.gloryClass ? { gloryClass: pending.gloryClass } : {}),
    },
    usesUnterkindVictim: isUnterkind,
  };
  if (isUnterkind) {
    setup.victim = { kind: 'unterkind', id: pending.opponentId, name: pending.opponentName, gender: 'male' };
  }
  return setup;
}

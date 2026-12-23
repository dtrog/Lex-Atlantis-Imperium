/**
 * The Callings of the Ludus — Breeder, Slaver, Beastmaster, Psychiatrist and
 * the four Doctrinal Office callings (Executioner, Eugenicist, Chemist,
 * Libitinarius). Each calling keeps one trade deal and one signature arena
 * spectacle per cycle. Trades build standing (0–100), which raises the rank
 * and swells trade payouts; the spectacles are the real arena shows, staged
 * through the existing launch paths with the calling's chosen stock.
 */
import type {
  ArenaCallingId,
  ArenaCallingProgress,
  ArenaCallingsState,
  BeastCompanion,
  CampaignState,
  CombatState,
  DoctrinalOfficeId,
  Slave,
} from './types';
import { canUseStageGatedFeature } from './actionGating';
import { beastPower } from './beastArenaEngine';
import { beastSalePrice, guildBeastSalePrice } from './beastLabEngine';
import { SLAVE_MARKET_RESALE_CAP, slaveValue } from './slaveEconomyEngine';
import { psychStateLabel, stateOf } from './officePractices';

export const ARENA_CALLING_IDS: readonly ArenaCallingId[] = [
  'breeder',
  'slaver',
  'beastmaster',
  'psychiatrist',
  'executioner',
  'eugenicist',
  'chemist',
  'libitinarius',
];

export const ARENA_CALLING_STANDING_PER_TRADE = 8;
export const ARENA_CALLING_STANDING_PER_SPECTACLE = 12;
export const ARENA_CALLING_STANDING_MAX = 100;
/** Trade payout = base × (1 + standing / 200): standing 100 = +50%. */
export const ARENA_CALLING_TRADE_BONUS_DIVISOR = 200;
export const ARENA_CALLING_BREEDER_STUD_BASE = 20;
export const ARENA_CALLING_PSYCH_BASE = 25;
export const ARENA_CALLING_PSYCH_HEAL = 12;
export const ARENA_CALLING_EXECUTIONER_BASE = 25;
export const ARENA_CALLING_EXECUTIONER_PER_PRISONER = 5;
export const ARENA_CALLING_EXECUTIONER_MAX_PRISONERS = 10;
export const ARENA_CALLING_EUGENICIST_BASE = 20;
export const ARENA_CALLING_EUGENICIST_PER_TIER = 10;
export const ARENA_CALLING_CHEMIST_BASE = 35;
export const ARENA_CALLING_CHEMIST_ENERGY = 20;
export const ARENA_CALLING_LIBITINARIUS_BASE = 30;
export const ARENA_CALLING_LIBITINARIUS_PER_REMAIN = 5;
export const ARENA_CALLING_LIBITINARIUS_MAX_REMAINS = 6;
/** Calling-rank boon scaling: +8% HP/attack per rank tier. */
export const ARENA_CALLING_BOON_PER_TIER = 0.08;
/** Psychiatrist rank boon: +8 starting shield per rank tier. */
export const ARENA_CALLING_PSYCH_SHIELD_PER_TIER = 8;

/** Existing arena-card purses for each calling's spectacle (mirrors BOUT_PURSES). */
export const ARENA_CALLING_SPECTACLE_PURSE: Record<ArenaCallingId, number> = {
  breeder: 180,
  slaver: 80,
  beastmaster: 140,
  psychiatrist: 110,
  executioner: 120,
  eugenicist: 180,
  chemist: 200,
  libitinarius: 110,
};

export const ARENA_CALLING_RANKS = [
  { min: 0, label: 'Apprentice' },
  { min: 30, label: 'Journeyman' },
  { min: 60, label: 'Master' },
  { min: 85, label: 'Grandmaster' },
] as const;

export type ArenaCallingBoonTier = 0 | 1 | 2 | 3;

export interface ArenaCallingBoon {
  tier: ArenaCallingBoonTier;
  label: string;
  detail: string;
}

const ARENA_CALLING_BOON_LABELS: Record<ArenaCallingId, string> = {
  breeder: 'Bloodline Pride',
  slaver: 'Desperation of the Chain',
  beastmaster: 'Pack Fury',
  psychiatrist: 'Nerves of Steel',
  executioner: 'Deterrence',
  eugenicist: 'Selective Perfection',
  chemist: 'Adrenal Fire',
  libitinarius: 'Grave Tithe',
};

/** Tier thresholds mirror the rank ladder: Journeyman 30, Master 60, Grandmaster 85. */
export function arenaCallingBoonTier(standing: number): ArenaCallingBoonTier {
  const safe = clamp(Number.isFinite(standing) ? standing : 0, 0, ARENA_CALLING_STANDING_MAX);
  if (safe >= 85) return 3;
  if (safe >= 60) return 2;
  if (safe >= 30) return 1;
  return 0;
}

/** Human-readable boon for a calling at a given standing (always includes the unlock hint at tier 0). */
export function arenaCallingBoon(id: ArenaCallingId, standing: number): ArenaCallingBoon {
  const tier = arenaCallingBoonTier(standing);
  const label = ARENA_CALLING_BOON_LABELS[id] ?? ARENA_CALLING_BOON_LABELS.breeder;
  const percent = Math.round(ARENA_CALLING_BOON_PER_TIER * tier * 100);
  const shield = ARENA_CALLING_PSYCH_SHIELD_PER_TIER * tier;
  if (tier === 0) {
    const hint: Record<ArenaCallingId, string> = {
      breeder: 'house +8% max HP',
      slaver: 'house +8% attack',
      beastmaster: 'house +8% max HP and attack',
      psychiatrist: 'house +8 starting shield',
      executioner: 'enemy −8% attack',
      eugenicist: 'house +8% max HP and +8 starting shield',
      chemist: 'house +8% attack and +8 starting shield',
      libitinarius: 'enemy −8% max HP',
    };
    return { tier, label, detail: `Unlocks at Journeyman (30 standing): ${hint[id] ?? hint.breeder}.` };
  }
  let detail: string;
  if (id === 'breeder') detail = `House +${percent}% max HP in this show.`;
  else if (id === 'slaver') detail = `House +${percent}% attack in this show.`;
  else if (id === 'beastmaster') detail = `House +${percent}% max HP and attack in this show.`;
  else if (id === 'psychiatrist') detail = `House +${shield} starting shield in this show.`;
  else if (id === 'executioner') detail = `Enemy −${percent}% attack in this show.`;
  else if (id === 'eugenicist') detail = `House +${percent}% max HP and +${shield} starting shield in this show.`;
  else if (id === 'chemist') detail = `House +${percent}% attack and +${shield} starting shield in this show.`;
  else detail = `Enemy −${percent}% max HP in this show.`;
  return { tier, label, detail };
}

export interface ArenaCallingDef {
  id: ArenaCallingId;
  name: string;
  latin: string;
  blurb: string;
  tradeName: string;
  spectacleName: string;
  tradeRequirement: string;
  spectacleRequirement: string;
  /** Present when this calling is a Doctrinal Office (all relevant offices are callings). */
  officeId?: DoctrinalOfficeId;
}

export const ARENA_CALLINGS: readonly ArenaCallingDef[] = [
  {
    id: 'breeder',
    name: 'Breeder',
    latin: 'Vivarius',
    blurb: 'Sells tomorrow’s bloodlines and sends the spliced progeny to the sand.',
    tradeName: 'Stud Contract',
    spectacleName: 'Ludi Monstrorum',
    tradeRequirement: 'A tamed beast of generation 1+ is needed.',
    spectacleRequirement: 'A living tier-2+ spliced slave is needed.',
  },
  {
    id: 'slaver',
    name: 'Slaver',
    latin: 'Manciparius',
    blurb: 'Auctioneer of the chain and purveyor of bodies for the games.',
    tradeName: 'Auction Lot',
    spectacleName: 'The Slave Games',
    tradeRequirement: 'A healthy non-active slave is needed.',
    spectacleRequirement: 'A living slave is needed.',
  },
  {
    id: 'beastmaster',
    name: 'Beastmaster',
    latin: 'Bestiarius',
    blurb: 'Tames, trains and brokers the menagerie — then looses it on the sand.',
    tradeName: 'Menagerie Sale',
    spectacleName: 'The Beast Hunt',
    tradeRequirement: 'A non-active tamed beast is needed.',
    spectacleRequirement: 'An active tamed beast is needed.',
  },
  {
    id: 'psychiatrist',
    name: 'Psychiatrist',
    latin: 'Medicus Mentis',
    blurb: 'Keeps the asylum, sells sound minds and stages the broken for the mob.',
    tradeName: 'Private Practice',
    spectacleName: 'Ludi Asyli',
    tradeRequirement: 'An asylum inmate is needed for a consultation.',
    spectacleRequirement: 'An asylum inmate is needed for the Asylum Games.',
    officeId: 'psychiatrist',
  },
  {
    id: 'executioner',
    name: 'Executioner',
    latin: 'Carnifex Imperii',
    blurb: 'Turns the condemned into public examples and the amphitheatre into a warning.',
    tradeName: 'Deterrence Fee',
    spectacleName: 'Supplicium Gallinaceum',
    tradeRequirement: 'A war captive under your seal is needed.',
    spectacleRequirement: 'Someone condemned — an asylum inmate, captive or Unterkind — is needed.',
    officeId: 'executioner',
  },
  {
    id: 'eugenicist',
    name: 'Eugenicist',
    latin: 'Magister Generis',
    blurb: 'Reads the bloodline, grades the stock and refines the chosen for the sand.',
    tradeName: 'Pedigree Assay',
    spectacleName: 'Ludi Monstrorum',
    tradeRequirement: 'A living slave is needed for the pedigree assay.',
    spectacleRequirement: 'A living tier-2+ spliced slave is needed.',
    officeId: 'eugenicist',
  },
  {
    id: 'chemist',
    name: 'Chemist',
    latin: 'Magister Chemiae',
    blurb: 'Sells the tincture that steadies a hand or lights a fire under the condemned.',
    tradeName: 'Tincture Batch',
    spectacleName: 'Ludi Captivorum',
    tradeRequirement: '20 energy is needed for the alembic.',
    spectacleRequirement: 'A war captive is needed for the dosed games.',
    officeId: 'chemist',
  },
  {
    id: 'libitinarius',
    name: 'Libitinarius',
    latin: 'Undertaker of the Marble',
    blurb: 'Reads the last rites for the fallen and takes the grave’s due before the sand drinks.',
    tradeName: 'Funeral Rites',
    spectacleName: 'Ludi Asyli',
    tradeRequirement: 'A body awaiting the rites is needed.',
    spectacleRequirement: 'An asylum inmate is needed for the Asylum Games.',
    officeId: 'libitinarius',
  },
];

export interface ArenaCallingTradeOffer {
  available: boolean;
  reason: string;
  title: string;
  assetId?: string;
  assetName?: string;
  payout?: number;
  detail: string;
}

export interface ArenaCallingSpectacleOffer {
  available: boolean;
  reason: string;
  title: string;
  assetId?: string;
  assetName?: string;
  detail: string;
}

export interface ArenaCallingOffer {
  id: ArenaCallingId;
  definition: ArenaCallingDef;
  progress: ArenaCallingProgress;
  rank: string;
  nextRankAt: number | null;
  /** Rank privilege applied only when this calling stages its own spectacle. */
  boon: ArenaCallingBoon;
  trade: ArenaCallingTradeOffer;
  spectacle: ArenaCallingSpectacleOffer;
}

const clamp = (value: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, value));
const finiteInt = (value: unknown, fallback = 0): number => {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.max(0, Math.floor(n));
};

function safeList<T>(value: T[] | undefined | null): T[] {
  return Array.isArray(value) ? value : [];
}

function effectiveCycle(campaign: CampaignState): number {
  return Number.isFinite(campaign?.cycle) ? Math.max(0, Math.floor(campaign.cycle)) : 0;
}

function callingMap(campaign: CampaignState): ArenaCallingsState {
  const raw = campaign?.arenaCallings;
  return raw && typeof raw === 'object' ? raw : {};
}

export function arenaCallingProgressOf(
  campaign: CampaignState,
  id: ArenaCallingId
): ArenaCallingProgress {
  const raw = callingMap(campaign)[id];
  const progress: ArenaCallingProgress = {
    standing: clamp(finiteInt(raw?.standing), 0, ARENA_CALLING_STANDING_MAX),
    trades: finiteInt(raw?.trades),
    spectacles: finiteInt(raw?.spectacles),
  };
  if (Number.isFinite(raw?.lastTradeCycle)) progress.lastTradeCycle = Math.max(0, Math.floor(raw!.lastTradeCycle!));
  if (Number.isFinite(raw?.lastSpectacleCycle)) {
    progress.lastSpectacleCycle = Math.max(0, Math.floor(raw!.lastSpectacleCycle!));
  }
  return progress;
}

/** Repair/sanitise the optional persisted calling records on save-load. */
export function normalizeArenaCallings(value: unknown): ArenaCallingsState {
  if (!value || typeof value !== 'object') return {};
  const raw = value as Record<string, unknown>;
  const out: ArenaCallingsState = {};
  for (const id of ARENA_CALLING_IDS) {
    const entry = raw[id];
    if (!entry || typeof entry !== 'object') continue;
    const record = entry as Partial<ArenaCallingProgress>;
    const progress: ArenaCallingProgress = {
      standing: clamp(finiteInt(record.standing), 0, ARENA_CALLING_STANDING_MAX),
      trades: finiteInt(record.trades),
      spectacles: finiteInt(record.spectacles),
    };
    if (Number.isFinite(record.lastTradeCycle)) {
      progress.lastTradeCycle = Math.max(0, Math.floor(record.lastTradeCycle as number));
    }
    if (Number.isFinite(record.lastSpectacleCycle)) {
      progress.lastSpectacleCycle = Math.max(0, Math.floor(record.lastSpectacleCycle as number));
    }
    out[id] = progress;
  }
  return out;
}

export function arenaCallingRank(standing: number): { label: string; nextAt: number | null } {
  const safe = clamp(Number.isFinite(standing) ? standing : 0, 0, ARENA_CALLING_STANDING_MAX);
  let label: string = ARENA_CALLING_RANKS[0].label;
  let nextAt: number | null = null;
  for (const rank of ARENA_CALLING_RANKS) {
    if (safe >= rank.min) label = rank.label;
    else {
      nextAt = rank.min;
      break;
    }
  }
  return { label, nextAt };
}

/** Pay = round(base × (1 + standing / 200)); safe for corrupt inputs. */
export function arenaCallingTradePayout(base: number, standing: number): number {
  const safeBase = Number.isFinite(base) ? Math.max(0, Math.round(base)) : 0;
  const safeStanding = clamp(Number.isFinite(standing) ? standing : 0, 0, ARENA_CALLING_STANDING_MAX);
  return Math.round(safeBase * (1 + safeStanding / ARENA_CALLING_TRADE_BONUS_DIVISOR));
}

function finiteNonNegative(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : 0;
}

/**
 * Apply the calling's rank boon to a battle before the arena show starts.
 * Player buffs touch living player-faction units; the two office debuffs
 * (Executioner attack, Libitinarius max HP) touch living enemy units. Dead
 * units and the untargeted side survive unchanged. Never mutates the input.
 */
export function applyArenaCallingBoon(
  combat: CombatState,
  campaign: CampaignState,
  id: ArenaCallingId
): CombatState {
  const progress = arenaCallingProgressOf(campaign, id);
  const tier = arenaCallingBoonTier(progress.standing);
  if (tier <= 0 || !combat || !Array.isArray(combat.units) || combat.units.length === 0) {
    return combat;
  }
  const rate = ARENA_CALLING_BOON_PER_TIER * tier;
  const playerHp = id === 'breeder' || id === 'beastmaster' || id === 'eugenicist';
  const playerAttack = id === 'slaver' || id === 'beastmaster' || id === 'chemist';
  const playerShield =
    id === 'psychiatrist' || id === 'eugenicist' || id === 'chemist';
  const enemyAttackPenalty = id === 'executioner';
  const enemyMaxHpPenalty = id === 'libitinarius';
  let changed = false;
  const units = combat.units.map((unit) => {
    if (!unit || (unit.faction !== 'player' && unit.faction !== 'enemy')) return unit;
    const hp = finiteNonNegative(unit.hp);
    if (hp <= 0) return unit;
    if (unit.faction === 'enemy') {
      let next = unit;
      if (enemyAttackPenalty) {
        const attack = finiteNonNegative(unit.attack);
        next = { ...next, attack: Math.max(0, attack - Math.round(attack * rate)) };
      }
      if (enemyMaxHpPenalty) {
        const maxHp = Math.max(finiteNonNegative(unit.maxHp), hp);
        const reducedMax = Math.max(0, maxHp - Math.round(maxHp * rate));
        next = { ...next, maxHp: reducedMax, hp: Math.min(hp, reducedMax) };
      }
      if (next !== unit) changed = true;
      return next;
    }
    let next = unit;
    if (playerHp) {
      const maxHp = Math.max(finiteNonNegative(unit.maxHp), hp);
      const bonus = Math.round(maxHp * rate);
      next = { ...next, maxHp: maxHp + bonus, hp: Math.min(maxHp + bonus, hp + bonus) };
    }
    if (playerAttack) {
      const attack = finiteNonNegative(next.attack);
      next = { ...next, attack: attack + Math.round(attack * rate) };
    }
    if (playerShield) {
      const shield = finiteNonNegative(next.shield) + ARENA_CALLING_PSYCH_SHIELD_PER_TIER * tier;
      next = { ...next, shield };
    }
    if (next !== unit) changed = true;
    return next;
  });
  return changed ? { ...combat, units } : combat;
}

function guildSlavePrice(slave: Slave, standing: number): number {
  const base = slaveValue(slave);
  const withBonus = base + Math.round((base * clamp(standing, 0, 100)) / 200);
  // Keep the auction-house arbitrage cap intact: a bought slave never resells
  // above 59 DA, even through the Slaver's guild lot.
  return slave.origin === 'Market Auction'
    ? Math.min(SLAVE_MARKET_RESALE_CAP, withBonus)
    : withBonus;
}

function pickPreferred<T extends { id: string }>(ordered: T[], preferredId?: string): T | undefined {
  return (preferredId ? ordered.find((item) => item.id === preferredId) : undefined) ?? ordered[0];
}

function eligibleBredBeast(campaign: CampaignState, preferredId?: string): BeastCompanion | undefined {
  const ordered = safeList(campaign.pets)
    .filter((b) => b && b.tamed === true && (b.generation ?? 0) >= 1)
    .slice()
    .sort((a, b) => beastPower(b) - beastPower(a) || a.id.localeCompare(b.id));
  return pickPreferred(ordered, preferredId);
}

function eligibleBeastToSell(campaign: CampaignState, preferredId?: string): BeastCompanion | undefined {
  const ordered = safeList(campaign.pets)
    .filter((b) => b && b.tamed === true && b.id !== campaign.activePetId)
    .slice()
    .sort((a, b) => beastSalePrice(a) - beastSalePrice(b) || a.id.localeCompare(b.id));
  return pickPreferred(ordered, preferredId);
}

function eligibleSlaveToAuction(campaign: CampaignState, preferredId?: string): Slave | undefined {
  const ordered = safeList(campaign.slaves)
    .filter((s) => s && s.health > 0 && s.id !== campaign.activeSlaveId)
    .slice()
    .sort((a, b) => slaveValue(a) - slaveValue(b) || a.id.localeCompare(b.id));
  return pickPreferred(ordered, preferredId);
}

function eligiblePatient(campaign: CampaignState, preferredId?: string): CampaignState['asylumInmates'][number] | undefined {
  const ordered = safeList(campaign.asylumInmates)
    .filter((p) => p && !p.enslaved)
    .slice()
    .sort((a, b) => a.psyche - b.psyche || a.id.localeCompare(b.id));
  return pickPreferred(ordered, preferredId);
}

function eligibleSlaveForSpectacle(campaign: CampaignState, preferredId?: string): Slave | undefined {
  const ordered = safeList(campaign.slaves)
    .filter((s) => s && s.health > 0)
    .slice()
    .sort(
      (a, b) =>
        (b.combatLevel ?? 1) - (a.combatLevel ?? 1) ||
        b.health - a.health ||
        a.id.localeCompare(b.id)
    );
  return pickPreferred(ordered, preferredId);
}

function eligibleSplicedSlave(campaign: CampaignState, preferredId?: string): Slave | undefined {
  return pickPreferred(
    safeList(campaign.slaves).filter((s) => s && s.health > 0 && (s.geneticTier ?? 0) >= 2),
    preferredId
  );
}

function eligibleActiveBeast(campaign: CampaignState): BeastCompanion | undefined {
  return safeList(campaign.pets).find((b) => b && b.id === campaign.activePetId && b.tamed === true);
}

function eligibleAsylumInmate(campaign: CampaignState, preferredId?: string): CampaignState['asylumInmates'][number] | undefined {
  // Keep the selection identical to launchSpectatorBout('ludi_asyli').
  return pickPreferred(safeList(campaign.asylumInmates), preferredId);
}

function eligibleExecutionerPrisoner(campaign: CampaignState, preferredId?: string) {
  return pickPreferred(safeList(campaign.prisoners), preferredId);
}

function eligibleEugenicistSlave(campaign: CampaignState, preferredId?: string): Slave | undefined {
  const ordered = safeList(campaign.slaves)
    .filter((s) => s && s.health > 0)
    .slice()
    .sort(
      (a, b) =>
        (b.geneticTier ?? 0) - (a.geneticTier ?? 0) ||
        finiteNonNegative(b.workRate) - finiteNonNegative(a.workRate) ||
        a.id.localeCompare(b.id)
    );
  return pickPreferred(ordered, preferredId);
}

function availableChemistEnergy(campaign: CampaignState): number {
  const raw = campaign.energyStockpile;
  // Energy can legitimately be fractional (hoard decay); qualify and deduct in
  // the same units so a batch burns exactly 20, never a rounded 20.5.
  return Number.isFinite(raw) ? Math.max(0, raw as number) : 0;
}

function eligibleLibitinariusRemains(campaign: CampaignState, preferredId?: string) {
  return pickPreferred(safeList(campaign.remains), preferredId);
}

/** Exactly the precedence launchSpectatorBout('poultry_spectacle') uses. */
function eligibleRoosterCondemned(
  campaign: CampaignState,
  preferredId?: string
): { id: string; name: string } | undefined {
  const condemned = [
    ...safeList(campaign.asylumInmates),
    ...safeList(campaign.prisoners),
    ...safeList(campaign.unterkind),
  ];
  return pickPreferred(condemned, preferredId);
}

export interface ArenaCallingSubjectOption {
  id: string;
  name: string;
  detail: string;
}

/**
 * Eligible trade subjects in the same order as the automatic default picks.
 * The first option is what the calling would choose without a preference;
 * Chemist has no subject (its trade only spends energy).
 */
export function arenaCallingTradeSubjects(
  campaign: CampaignState,
  id: ArenaCallingId
): ArenaCallingSubjectOption[] {
  if (id === 'breeder') {
    return safeList(campaign.pets)
      .filter((b) => b && b.tamed === true && (b.generation ?? 0) >= 1)
      .slice()
      .sort((a, b) => beastPower(b) - beastPower(a) || a.id.localeCompare(b.id))
      .map((b) => ({
        id: b.id,
        name: b.name,
        detail: `generation ${b.generation ?? 0} · power ${beastPower(b)}`,
      }));
  }
  if (id === 'beastmaster') {
    return safeList(campaign.pets)
      .filter((b) => b && b.tamed === true && b.id !== campaign.activePetId)
      .slice()
      .sort((a, b) => beastSalePrice(a) - beastSalePrice(b) || a.id.localeCompare(b.id))
      .map((b) => ({ id: b.id, name: b.name, detail: `${beastSalePrice(b)} DA` }));
  }
  if (id === 'slaver') {
    return safeList(campaign.slaves)
      .filter((s) => s && s.health > 0 && s.id !== campaign.activeSlaveId)
      .slice()
      .sort((a, b) => slaveValue(a) - slaveValue(b) || a.id.localeCompare(b.id))
      .map((s) => ({ id: s.id, name: s.name, detail: `appraisal ${slaveValue(s)} DA` }));
  }
  if (id === 'psychiatrist') {
    return safeList(campaign.asylumInmates)
      .filter((p) => p && !p.enslaved)
      .slice()
      .sort((a, b) => a.psyche - b.psyche || a.id.localeCompare(b.id))
      .map((p) => ({ id: p.id, name: p.name, detail: `psyche ${p.psyche}` }));
  }
  if (id === 'executioner') {
    return safeList(campaign.prisoners).map((p) => ({ id: p.id, name: p.name, detail: 'war captive' }));
  }
  if (id === 'eugenicist') {
    return safeList(campaign.slaves)
      .filter((s) => s && s.health > 0)
      .slice()
      .sort(
        (a, b) =>
          (b.geneticTier ?? 0) - (a.geneticTier ?? 0) ||
          finiteNonNegative(b.workRate) - finiteNonNegative(a.workRate) ||
          a.id.localeCompare(b.id)
      )
      .map((s) => ({
        id: s.id,
        name: s.name,
        detail: `genetic tier ${Math.max(0, Math.floor(s.geneticTier ?? 0))} · workRate ${finiteNonNegative(s.workRate)}`,
      }));
  }
  if (id === 'libitinarius') {
    return safeList(campaign.remains).map((r) => ({
      id: r.id,
      name: r.name,
      detail: 'awaiting the rites',
    }));
  }
  return [];
}

/**
 * Eligible spectacle subjects in the same order as the automatic default
 * picks. Selecting one makes that calling's arena launch use exactly that
 * fighter. Beastmaster only ever has the active tamed beast (0 or 1 options).
 */
export function arenaCallingSpectacleSubjects(
  campaign: CampaignState,
  id: ArenaCallingId
): ArenaCallingSubjectOption[] {
  if (id === 'breeder' || id === 'eugenicist') {
    return safeList(campaign.slaves)
      .filter((s) => s && s.health > 0 && (s.geneticTier ?? 0) >= 2)
      .map((s) => ({
        id: s.id,
        name: s.name,
        detail: `genetic tier ${Math.max(0, Math.floor(s.geneticTier ?? 0))} · health ${finiteNonNegative(s.health)}`,
      }));
  }
  if (id === 'slaver') {
    return safeList(campaign.slaves)
      .filter((s) => s && s.health > 0)
      .slice()
      .sort(
        (a, b) =>
          (b.combatLevel ?? 1) - (a.combatLevel ?? 1) ||
          b.health - a.health ||
          a.id.localeCompare(b.id)
      )
      .map((s) => ({
        id: s.id,
        name: s.name,
        detail: `combat level ${s.combatLevel ?? 1} · health ${finiteNonNegative(s.health)}`,
      }));
  }
  if (id === 'psychiatrist') {
    return safeList(campaign.asylumInmates).map((p) => ({
      id: p.id,
      name: p.name,
      detail: `psyche ${finiteNonNegative(p.psyche)} · ${psychStateLabel(stateOf(campaign, p.id))}`,
    }));
  }
  if (id === 'libitinarius') {
    return safeList(campaign.asylumInmates).map((p) => ({
      id: p.id,
      name: p.name,
      detail: `psyche ${finiteNonNegative(p.psyche)}`,
    }));
  }
  if (id === 'executioner') {
    return [
      ...safeList(campaign.asylumInmates).map((p) => ({
        id: p.id,
        name: p.name,
        detail: 'asylum inmate',
      })),
      ...safeList(campaign.prisoners).map((p) => ({
        id: p.id,
        name: p.name,
        detail: 'war captive',
      })),
      ...safeList(campaign.unterkind).map((u) => ({
        id: u.id,
        name: u.name,
        detail: 'Unterkind',
      })),
    ];
  }
  if (id === 'chemist') {
    return safeList(campaign.prisoners).map((p) => ({
      id: p.id,
      name: p.name,
      detail: 'war captive',
    }));
  }
  if (id === 'beastmaster') {
    const active = eligibleActiveBeast(campaign);
    return active ? [{ id: active.id, name: active.name, detail: 'active beast' }] : [];
  }
  return [];
}

/**
 * Full, side-effect-free preview for one calling: rank, current progress, and
 * whether its trade and spectacle are available this cycle (and with which
 * asset, for exactly matching UI copy and launch calls).
 */
export function arenaCallingOffer(
  campaign: CampaignState,
  id: ArenaCallingId,
  preferredTradeAssetId?: string,
  preferredSpectacleAssetId?: string
): ArenaCallingOffer {
  const definition = ARENA_CALLINGS.find((c) => c.id === id) ?? ARENA_CALLINGS[0];
  const progress = arenaCallingProgressOf(campaign, id);
  const rank = arenaCallingRank(progress.standing);
  const boon = arenaCallingBoon(id, progress.standing);
  const cycle = effectiveCycle(campaign);
  const gate = canUseStageGatedFeature(campaign, 'polity_arena');
  const tradeTitle = definition.tradeName;
  const spectacleTitle = definition.spectacleName;

  let trade: ArenaCallingTradeOffer;
  let spectacle: ArenaCallingSpectacleOffer;

  if (!gate.allowed) {
    trade = { available: false, reason: gate.reason, title: tradeTitle, detail: gate.reason };
    spectacle = { available: false, reason: gate.reason, title: spectacleTitle, detail: gate.reason };
    return { id, definition, progress, rank: rank.label, nextRankAt: rank.nextAt, boon, trade, spectacle };
  }

  const tradedThisCycle = progress.lastTradeCycle === cycle;
  const stagedThisCycle = progress.lastSpectacleCycle === cycle;

  if (tradedThisCycle) {
    trade = {
      available: false,
      reason: 'Already traded this cycle.',
      title: tradeTitle,
      detail: 'Already traded this cycle.',
    };
  } else if (id === 'breeder') {
    const beast = eligibleBredBeast(campaign, preferredTradeAssetId);
    if (!beast) {
      trade = { available: false, reason: definition.tradeRequirement, title: tradeTitle, detail: definition.tradeRequirement };
    } else {
      const payout = arenaCallingTradePayout(
        ARENA_CALLING_BREEDER_STUD_BASE + beastPower(beast),
        progress.standing
      );
      trade = {
        available: true,
        reason: '',
        title: tradeTitle,
        assetId: beast.id,
        assetName: beast.name,
        payout,
        detail: `Stud rights for ${beast.name}; the beast stays with you.`,
      };
    }
  } else if (id === 'beastmaster') {
    const beast = eligibleBeastToSell(campaign, preferredTradeAssetId);
    if (!beast) {
      trade = { available: false, reason: definition.tradeRequirement, title: tradeTitle, detail: definition.tradeRequirement };
    } else {
      trade = {
        available: true,
        reason: '',
        title: tradeTitle,
        assetId: beast.id,
        assetName: beast.name,
        payout: guildBeastSalePrice(beast, progress.standing),
        detail: `Sell ${beast.name} to a foreign menagerie; the beast leaves your roster.`,
      };
    }
  } else if (id === 'slaver') {
    const slave = eligibleSlaveToAuction(campaign, preferredTradeAssetId);
    if (!slave) {
      trade = { available: false, reason: definition.tradeRequirement, title: tradeTitle, detail: definition.tradeRequirement };
    } else {
      trade = {
        available: true,
        reason: '',
        title: tradeTitle,
        assetId: slave.id,
        assetName: slave.name,
        payout: guildSlavePrice(slave, progress.standing),
        detail: `Auction ${slave.name}; the slave leaves your roster.`,
      };
    }
  } else if (id === 'psychiatrist') {
    const patient = eligiblePatient(campaign, preferredTradeAssetId);
    if (!patient) {
      trade = { available: false, reason: definition.tradeRequirement, title: tradeTitle, detail: definition.tradeRequirement };
    } else {
      trade = {
        available: true,
        reason: '',
        title: tradeTitle,
        assetId: patient.id,
        assetName: patient.name,
        // Wave 79 (W2-PSYCH-03) — the consulting fee is neutral in psyche.
        // Before this the asylum billed 25 + floor(psyche / 4): a *healthier*
        // patient paid more, so every healing raised the next invoice. The fee
        // is now the flat ARENA_CALLING_PSYCH_BASE regardless of recovery.
        payout: arenaCallingTradePayout(ARENA_CALLING_PSYCH_BASE, progress.standing),
        detail: `Treat ${patient.name}: psyche +${ARENA_CALLING_PSYCH_HEAL}, consulting fee paid by the asylum.`,
      };
    }
  } else if (id === 'executioner') {
    const prisoner = eligibleExecutionerPrisoner(campaign, preferredTradeAssetId);
    if (!prisoner) {
      trade = { available: false, reason: definition.tradeRequirement, title: tradeTitle, detail: definition.tradeRequirement };
    } else {
      const counted = Math.min(safeList(campaign.prisoners).length, ARENA_CALLING_EXECUTIONER_MAX_PRISONERS);
      trade = {
        available: true,
        reason: '',
        title: tradeTitle,
        assetId: prisoner.id,
        assetName: prisoner.name,
        payout: arenaCallingTradePayout(
          ARENA_CALLING_EXECUTIONER_BASE + ARENA_CALLING_EXECUTIONER_PER_PRISONER * counted,
          progress.standing
        ),
        detail: `Sell the deterrence of ${prisoner.name} and the condemned under your seal (${counted} counted); no prisoner is consumed.`,
      };
    }
  } else if (id === 'eugenicist') {
    const slave = eligibleEugenicistSlave(campaign, preferredTradeAssetId);
    if (!slave) {
      trade = { available: false, reason: definition.tradeRequirement, title: tradeTitle, detail: definition.tradeRequirement };
    } else {
      const geneticTier = Math.max(0, Math.floor(slave.geneticTier ?? 0));
      trade = {
        available: true,
        reason: '',
        title: tradeTitle,
        assetId: slave.id,
        assetName: slave.name,
        payout: arenaCallingTradePayout(
          ARENA_CALLING_EUGENICIST_BASE +
            ARENA_CALLING_EUGENICIST_PER_TIER * geneticTier +
            Math.floor(finiteNonNegative(slave.workRate) / 10),
          progress.standing
        ),
        detail: `Assay ${slave.name}'s pedigree (genetic tier ${geneticTier}); the slave stays on your roster.`,
      };
    }
  } else if (id === 'chemist') {
    const energy = availableChemistEnergy(campaign);
    if (energy < ARENA_CALLING_CHEMIST_ENERGY) {
      trade = { available: false, reason: definition.tradeRequirement, title: tradeTitle, detail: definition.tradeRequirement };
    } else {
      trade = {
        available: true,
        reason: '',
        title: tradeTitle,
        payout: arenaCallingTradePayout(ARENA_CALLING_CHEMIST_BASE, progress.standing),
        detail: `Distil a tincture batch from ${ARENA_CALLING_CHEMIST_ENERGY} energy; the energy is consumed.`,
      };
    }
  } else {
    const remains = eligibleLibitinariusRemains(campaign, preferredTradeAssetId);
    if (!remains) {
      trade = { available: false, reason: definition.tradeRequirement, title: tradeTitle, detail: definition.tradeRequirement };
    } else {
      const counted = Math.min(safeList(campaign.remains).length, ARENA_CALLING_LIBITINARIUS_MAX_REMAINS);
      trade = {
        available: true,
        reason: '',
        title: tradeTitle,
        assetId: remains.id,
        assetName: remains.name,
        payout: arenaCallingTradePayout(
          ARENA_CALLING_LIBITINARIUS_BASE + ARENA_CALLING_LIBITINARIUS_PER_REMAIN * counted,
          progress.standing
        ),
        detail: `Read the last rites over ${remains.name} and the unquiet dead (${counted} counted); the bodies remain yours to bury.`,
      };
    }
  }

  if (stagedThisCycle) {
    spectacle = {
      available: false,
      reason: 'Already staged this cycle.',
      title: spectacleTitle,
      detail: 'Already staged this cycle.',
    };
  } else if (id === 'breeder') {
    const slave = eligibleSplicedSlave(campaign, preferredSpectacleAssetId);
    spectacle = slave
      ? {
          available: true,
          reason: '',
          title: spectacleTitle,
          assetId: slave.id,
          assetName: slave.name,
          detail: `Present ${slave.name} in the Ludi Monstrorum against the chimeric horror.`,
        }
      : { available: false, reason: definition.spectacleRequirement, title: spectacleTitle, detail: definition.spectacleRequirement };
  } else if (id === 'slaver') {
    const slave = eligibleSlaveForSpectacle(campaign, preferredSpectacleAssetId);
    spectacle = slave
      ? {
          available: true,
          reason: '',
          title: spectacleTitle,
          assetId: slave.id,
          assetName: slave.name,
          detail: `Send ${slave.name} to the sand against the Murmillo Champion.`,
        }
      : { available: false, reason: definition.spectacleRequirement, title: spectacleTitle, detail: definition.spectacleRequirement };
  } else if (id === 'beastmaster') {
    const beast = eligibleActiveBeast(campaign);
    spectacle = beast
      ? {
          available: true,
          reason: '',
          title: spectacleTitle,
          assetId: beast.id,
          assetName: beast.name,
          detail: `Loose ${beast.name} on the sand in the Beast Hunt.`,
        }
      : { available: false, reason: definition.spectacleRequirement, title: spectacleTitle, detail: definition.spectacleRequirement };
  } else if (id === 'psychiatrist') {
    const inmate = eligibleAsylumInmate(campaign, preferredSpectacleAssetId);
    spectacle = inmate
      ? {
          available: true,
          reason: '',
          title: spectacleTitle,
          assetId: inmate.id,
          assetName: inmate.name,
          detail: `Lead ${inmate.name} out for the Ludi Asyli.`,
        }
      : { available: false, reason: definition.spectacleRequirement, title: spectacleTitle, detail: definition.spectacleRequirement };
  } else if (id === 'executioner') {
    const condemned = eligibleRoosterCondemned(campaign, preferredSpectacleAssetId);
    spectacle = condemned
      ? {
          available: true,
          reason: '',
          title: spectacleTitle,
          assetId: condemned.id,
          assetName: condemned.name,
          detail: `Hand ${condemned.name} to the roosters in the Supplicium Gallinaceum.`,
        }
      : { available: false, reason: definition.spectacleRequirement, title: spectacleTitle, detail: definition.spectacleRequirement };
  } else if (id === 'eugenicist') {
    const slave = eligibleSplicedSlave(campaign, preferredSpectacleAssetId);
    spectacle = slave
      ? {
          available: true,
          reason: '',
          title: spectacleTitle,
          assetId: slave.id,
          assetName: slave.name,
          detail: `Present ${slave.name} in the Ludi Monstrorum as the Eugenicist's perfected specimen.`,
        }
      : { available: false, reason: definition.spectacleRequirement, title: spectacleTitle, detail: definition.spectacleRequirement };
  } else if (id === 'chemist') {
    const prisoner = eligibleExecutionerPrisoner(campaign, preferredSpectacleAssetId);
    spectacle = prisoner
      ? {
          available: true,
          reason: '',
          title: spectacleTitle,
          assetId: prisoner.id,
          assetName: prisoner.name,
          detail: `Dose ${prisoner.name} and send them into the Ludi Captivorum.`,
        }
      : { available: false, reason: definition.spectacleRequirement, title: spectacleTitle, detail: definition.spectacleRequirement };
  } else {
    const inmate = eligibleAsylumInmate(campaign, preferredSpectacleAssetId);
    spectacle = inmate
      ? {
          available: true,
          reason: '',
          title: spectacleTitle,
          assetId: inmate.id,
          assetName: inmate.name,
          detail: `Lead ${inmate.name} out for the Ludi Asyli with the Libitinarius at the graveside.`,
        }
      : { available: false, reason: definition.spectacleRequirement, title: spectacleTitle, detail: definition.spectacleRequirement };
  }

  return { id, definition, progress, rank: rank.label, nextRankAt: rank.nextAt, boon, trade, spectacle };
}

/**
 * Perform one calling's trade deal for this cycle. The offer's assetId is the
 * sole asset touched; only the Slaver/Beastmaster conveyances consume stock.
 */
export function performArenaCallingTrade(
  campaign: CampaignState,
  id: ArenaCallingId,
  preferredTradeAssetId?: string
): { state: CampaignState; ok: boolean; message: string } {
  const offer = arenaCallingOffer(campaign, id, preferredTradeAssetId);
  if (!offer.trade.available || offer.trade.payout === undefined) {
    return { state: campaign, ok: false, message: offer.trade.reason };
  }
  const progress = offer.progress;
  const cycle = effectiveCycle(campaign);
  const payout = offer.trade.payout;
  const base = {
    ...campaign,
    dinarii: (Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0) + payout,
  };
  let state: CampaignState = base;
  let message: string;

  if (id === 'breeder') {
    message = `The Breeder's stud contract with ${offer.trade.assetName} earns ${payout} DA.`;
  } else if (id === 'beastmaster') {
    const beast = safeList(campaign.pets).find((b) => b.id === offer.trade.assetId);
    if (!beast) return { state: campaign, ok: false, message: 'That beast is no longer available.' };
    state = { ...base, pets: safeList(campaign.pets).filter((b) => b.id !== offer.trade.assetId) };
    message = `The Beastmaster sold ${beast.name} to a foreign menagerie for ${payout} DA.`;
  } else if (id === 'slaver') {
    const slave = safeList(campaign.slaves).find((s) => s.id === offer.trade.assetId);
    if (!slave) return { state: campaign, ok: false, message: 'That slave is no longer available.' };
    state = { ...base, slaves: safeList(campaign.slaves).filter((s) => s.id !== offer.trade.assetId) };
    message = `The Slaver auctioned ${slave.name} under the guild hammer for ${payout} DA.`;
  } else if (id === 'psychiatrist') {
    const patient = safeList(campaign.asylumInmates).find((p) => p.id === offer.trade.assetId);
    if (!patient) return { state: campaign, ok: false, message: 'That patient is no longer in the asylum.' };
    state = {
      ...base,
      asylumInmates: safeList(campaign.asylumInmates).map((p) =>
        p.id === patient.id ? { ...p, psyche: clamp(p.psyche + ARENA_CALLING_PSYCH_HEAL, 0, 100) } : p
      ),
    };
    message = `The Psychiatrist treated ${patient.name}: psyche +${ARENA_CALLING_PSYCH_HEAL}, consulting fees ${payout} DA.`;
  } else if (id === 'executioner') {
    const prisoner = safeList(campaign.prisoners).find((p) => p.id === offer.trade.assetId);
    if (!prisoner) return { state: campaign, ok: false, message: 'That prisoner is no longer under your seal.' };
    message = `The Executioner sells the deterrence of ${prisoner.name} and the condemned for ${payout} DA.`;
  } else if (id === 'eugenicist') {
    const slave = safeList(campaign.slaves).find((s) => s.id === offer.trade.assetId);
    if (!slave) return { state: campaign, ok: false, message: 'That slave is no longer available for the assay.' };
    message = `The Eugenicist assays ${slave.name}'s pedigree for ${payout} DA.`;
  } else if (id === 'chemist') {
    const energy = availableChemistEnergy(campaign);
    if (energy < ARENA_CALLING_CHEMIST_ENERGY) {
      return { state: campaign, ok: false, message: 'The alembic needs 20 energy.' };
    }
    state = { ...base, energyStockpile: energy - ARENA_CALLING_CHEMIST_ENERGY };
    message = `The Chemist distils a tincture batch from ${ARENA_CALLING_CHEMIST_ENERGY} energy and sells it for ${payout} DA.`;
  } else {
    const remains = safeList(campaign.remains).find((r) => r.id === offer.trade.assetId);
    if (!remains) return { state: campaign, ok: false, message: 'Those remains are no longer awaiting the rites.' };
    message = `The Libitinarius reads the last rites over ${remains.name} for ${payout} DA.`;
  }

  const nextProgress: ArenaCallingProgress = {
    ...progress,
    standing: Math.min(
      ARENA_CALLING_STANDING_MAX,
      progress.standing + ARENA_CALLING_STANDING_PER_TRADE
    ),
    trades: progress.trades + 1,
    lastTradeCycle: cycle,
  };
  return {
    state: {
      ...state,
      arenaCallings: { ...callingMap(campaign), [id]: nextProgress },
      markusBriefing: message,
    },
    ok: true,
    message,
  };
}

/**
 * Record that a calling's spectacle has actually been launched. Call this only
 * after the existing arena launch path accepted the bout.
 */
export function recordArenaCallingSpectacle(
  campaign: CampaignState,
  id: ArenaCallingId,
  preferredSpectacleAssetId?: string
): { state: CampaignState; ok: boolean; message: string } {
  const offer = arenaCallingOffer(campaign, id, undefined, preferredSpectacleAssetId);
  if (!offer.spectacle.available) {
    return { state: campaign, ok: false, message: offer.spectacle.reason };
  }
  const progress = offer.progress;
  const cycle = effectiveCycle(campaign);
  const nextProgress: ArenaCallingProgress = {
    ...progress,
    standing: Math.min(
      ARENA_CALLING_STANDING_MAX,
      progress.standing + ARENA_CALLING_STANDING_PER_SPECTACLE
    ),
    spectacles: progress.spectacles + 1,
    lastSpectacleCycle: cycle,
  };
  const message = `${offer.definition.name} stages ${offer.spectacle.title} with ${offer.spectacle.assetName}; calling standing +${ARENA_CALLING_STANDING_PER_SPECTACLE}.`;
  return {
    state: {
      ...campaign,
      arenaCallings: { ...callingMap(campaign), [id]: nextProgress },
      markusBriefing: message,
    },
    ok: true,
    message,
  };
}

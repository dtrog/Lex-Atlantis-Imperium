/**
 * The Four Callings of the Ludus (Wave 12) — Breeder, Slaver, Beastmaster and
 * Psychiatrist. Each calling keeps one trade deal and one signature arena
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
  Slave,
} from './types';
import { canUseStageGatedFeature } from './actionGating';
import { beastPower } from './beastArenaEngine';
import { beastSalePrice, guildBeastSalePrice } from './beastLabEngine';
import { SLAVE_MARKET_RESALE_CAP, slaveValue } from './slaveEconomyEngine';

export const ARENA_CALLING_IDS: readonly ArenaCallingId[] = [
  'breeder',
  'slaver',
  'beastmaster',
  'psychiatrist',
];

export const ARENA_CALLING_STANDING_PER_TRADE = 8;
export const ARENA_CALLING_STANDING_PER_SPECTACLE = 12;
export const ARENA_CALLING_STANDING_MAX = 100;
/** Trade payout = base × (1 + standing / 200): standing 100 = +50%. */
export const ARENA_CALLING_TRADE_BONUS_DIVISOR = 200;
export const ARENA_CALLING_BREEDER_STUD_BASE = 20;
export const ARENA_CALLING_PSYCH_BASE = 25;
export const ARENA_CALLING_PSYCH_HEAL = 12;

/** Existing arena-card purses for each calling's spectacle (mirrors BOUT_PURSES). */
export const ARENA_CALLING_SPECTACLE_PURSE: Record<ArenaCallingId, number> = {
  breeder: 180,
  slaver: 80,
  beastmaster: 140,
  psychiatrist: 110,
};

export const ARENA_CALLING_RANKS = [
  { min: 0, label: 'Apprentice' },
  { min: 30, label: 'Journeyman' },
  { min: 60, label: 'Master' },
  { min: 85, label: 'Grandmaster' },
] as const;

export interface ArenaCallingDef {
  id: ArenaCallingId;
  name: string;
  latin: string;
  blurb: string;
  tradeName: string;
  spectacleName: string;
  tradeRequirement: string;
  spectacleRequirement: string;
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

function guildSlavePrice(slave: Slave, standing: number): number {
  const base = slaveValue(slave);
  const withBonus = base + Math.round((base * clamp(standing, 0, 100)) / 200);
  // Keep the auction-house arbitrage cap intact: a bought slave never resells
  // above 59 DA, even through the Slaver's guild lot.
  return slave.origin === 'Market Auction'
    ? Math.min(SLAVE_MARKET_RESALE_CAP, withBonus)
    : withBonus;
}

function eligibleBredBeast(campaign: CampaignState): BeastCompanion | undefined {
  return safeList(campaign.pets)
    .filter((b) => b && b.tamed === true && (b.generation ?? 0) >= 1)
    .slice()
    .sort((a, b) => beastPower(b) - beastPower(a) || a.id.localeCompare(b.id))[0];
}

function eligibleBeastToSell(campaign: CampaignState): BeastCompanion | undefined {
  return safeList(campaign.pets)
    .filter((b) => b && b.tamed === true && b.id !== campaign.activePetId)
    .slice()
    .sort((a, b) => beastSalePrice(a) - beastSalePrice(b) || a.id.localeCompare(b.id))[0];
}

function eligibleSlaveToAuction(campaign: CampaignState): Slave | undefined {
  return safeList(campaign.slaves)
    .filter((s) => s && s.health > 0 && s.id !== campaign.activeSlaveId)
    .slice()
    .sort((a, b) => slaveValue(a) - slaveValue(b) || a.id.localeCompare(b.id))[0];
}

function eligiblePatient(campaign: CampaignState): CampaignState['asylumInmates'][number] | undefined {
  return safeList(campaign.asylumInmates)
    .filter((p) => p && !p.enslaved)
    .slice()
    .sort((a, b) => a.psyche - b.psyche || a.id.localeCompare(b.id))[0];
}

function eligibleSlaveForSpectacle(campaign: CampaignState): Slave | undefined {
  return safeList(campaign.slaves)
    .filter((s) => s && s.health > 0)
    .slice()
    .sort(
      (a, b) =>
        (b.combatLevel ?? 1) - (a.combatLevel ?? 1) ||
        b.health - a.health ||
        a.id.localeCompare(b.id)
    )[0];
}

function eligibleSplicedSlave(campaign: CampaignState): Slave | undefined {
  return safeList(campaign.slaves).find(
    (s) => s && s.health > 0 && (s.geneticTier ?? 0) >= 2
  );
}

function eligibleActiveBeast(campaign: CampaignState): BeastCompanion | undefined {
  return safeList(campaign.pets).find((b) => b && b.id === campaign.activePetId && b.tamed === true);
}

function eligibleAsylumInmate(campaign: CampaignState): CampaignState['asylumInmates'][number] | undefined {
  // Keep the selection identical to launchSpectatorBout('ludi_asyli').
  return safeList(campaign.asylumInmates)[0];
}

/**
 * Full, side-effect-free preview for one calling: rank, current progress, and
 * whether its trade and spectacle are available this cycle (and with which
 * asset, for exactly matching UI copy and launch calls).
 */
export function arenaCallingOffer(campaign: CampaignState, id: ArenaCallingId): ArenaCallingOffer {
  const definition = ARENA_CALLINGS.find((c) => c.id === id) ?? ARENA_CALLINGS[0];
  const progress = arenaCallingProgressOf(campaign, id);
  const rank = arenaCallingRank(progress.standing);
  const cycle = effectiveCycle(campaign);
  const gate = canUseStageGatedFeature(campaign, 'polity_arena');
  const tradeTitle = definition.tradeName;
  const spectacleTitle = definition.spectacleName;

  let trade: ArenaCallingTradeOffer;
  let spectacle: ArenaCallingSpectacleOffer;

  if (!gate.allowed) {
    trade = { available: false, reason: gate.reason, title: tradeTitle, detail: gate.reason };
    spectacle = { available: false, reason: gate.reason, title: spectacleTitle, detail: gate.reason };
    return { id, definition, progress, rank: rank.label, nextRankAt: rank.nextAt, trade, spectacle };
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
    const beast = eligibleBredBeast(campaign);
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
    const beast = eligibleBeastToSell(campaign);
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
    const slave = eligibleSlaveToAuction(campaign);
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
  } else {
    const patient = eligiblePatient(campaign);
    if (!patient) {
      trade = { available: false, reason: definition.tradeRequirement, title: tradeTitle, detail: definition.tradeRequirement };
    } else {
      trade = {
        available: true,
        reason: '',
        title: tradeTitle,
        assetId: patient.id,
        assetName: patient.name,
        payout: arenaCallingTradePayout(
          ARENA_CALLING_PSYCH_BASE + Math.floor(Math.max(0, patient.psyche) / 4),
          progress.standing
        ),
        detail: `Treat ${patient.name}: psyche +${ARENA_CALLING_PSYCH_HEAL}, consulting fee paid by the asylum.`,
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
    const slave = eligibleSplicedSlave(campaign);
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
    const slave = eligibleSlaveForSpectacle(campaign);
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
  } else {
    const inmate = eligibleAsylumInmate(campaign);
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
  }

  return { id, definition, progress, rank: rank.label, nextRankAt: rank.nextAt, trade, spectacle };
}

/**
 * Perform one calling's trade deal for this cycle. The offer's assetId is the
 * sole asset touched; only the Slaver/Beastmaster conveyances consume stock.
 */
export function performArenaCallingTrade(
  campaign: CampaignState,
  id: ArenaCallingId
): { state: CampaignState; ok: boolean; message: string } {
  const offer = arenaCallingOffer(campaign, id);
  if (!offer.trade.available || !offer.trade.assetId || offer.trade.payout === undefined) {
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
  } else {
    const patient = safeList(campaign.asylumInmates).find((p) => p.id === offer.trade.assetId);
    if (!patient) return { state: campaign, ok: false, message: 'That patient is no longer in the asylum.' };
    state = {
      ...base,
      asylumInmates: safeList(campaign.asylumInmates).map((p) =>
        p.id === patient.id ? { ...p, psyche: clamp(p.psyche + ARENA_CALLING_PSYCH_HEAL, 0, 100) } : p
      ),
    };
    message = `The Psychiatrist treated ${patient.name}: psyche +${ARENA_CALLING_PSYCH_HEAL}, consulting fees ${payout} DA.`;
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
  id: ArenaCallingId
): { state: CampaignState; ok: boolean; message: string } {
  const offer = arenaCallingOffer(campaign, id);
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

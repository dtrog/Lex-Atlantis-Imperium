/**
 * Civic Instruments — the role-bound home of the three non-war instruments.
 *
 * The War Table itself is stage-gated (hidden below Magistrate, live again at
 * Magistrate+); these three role-bound civic systems are always available:
 *  - Officina Scientiae (research window) belongs to the Archivist role, which
 *    covers the Scientist, Chemist, Psychiatrist, Eugenicist, Libitinarius and
 *    Archivist offices.
 *  - Legation Licences (allied technology exchange) belongs to the Envoy role.
 *  - Port Ledger (AMS trade corridors) belongs to the Steward role.
 *
 * Every helper here is pure and reads the same engine functions the War Table
 * used, so the roster, prices, prerequisites, route yields and costs cannot
 * drift from the real actions. A role that does not carry an instrument sees
 * the lock and which offices unlock it — never a dead button.
 */
import type { CampaignState, CivicRoleId } from './types';
import { TECHNOLOGIES, techLicensePrice } from './diplomacyEngine';
import {
  TRADE_ROUTE_COST,
  computeRouteEconomics,
  countOpenableTradeRoutes,
  listOpenableTradePairs,
} from './strategyEngine';

export type CivicInstrumentId = 'research' | 'licensing' | 'trade';

export interface CivicInstrumentDef {
  id: CivicInstrumentId;
  /** The civic role that carries this instrument. */
  roleId: CivicRoleId;
  roleName: string;
  latin: string;
  title: string;
  summary: string;
  /** Shown when the current role does not carry the instrument. */
  unlockHint: string;
}

export interface CivicInstrumentOutcome {
  ok: boolean;
  message: string;
}

export const CIVIC_INSTRUMENTS: readonly CivicInstrumentDef[] = [
  {
    id: 'research',
    roleId: 'archivist',
    roleName: 'Archivist',
    latin: 'Officina Scientiae',
    title: 'Research Window',
    summary:
      'Commit the city’s labour and energy across the four research lanes. Research is permanent, prerequisites are absolute, and the Aether Grid gates every late node.',
    unlockHint:
      'Unlocks with the Archivist role — Archivist, Scientist, Chemist, Psychiatrist, Eugenicist or Libitinarius.',
  },
  {
    id: 'licensing',
    roleId: 'envoy',
    roleName: 'Envoy',
    latin: 'Legation Licences',
    title: 'Tech Exchange',
    summary:
      'An allied legation may license a follow-on technology for 70% of the domestic research price. Tier-1 roots are research-only, the Trial of Spirit gates the desk, and prerequisites still have to be understood before any licence is signed.',
    unlockHint:
      'Unlocks with the Envoy role — Diplomat, Secret Agent, Custos Umbrae or Speculator Civitatis.',
  },
  {
    id: 'trade',
    roleId: 'steward',
    roleName: 'Steward',
    latin: 'Port Ledger',
    title: 'AMS Trade Corridors',
    summary:
      'Open a 200 DA corridor on the richest unblocked lane. Each new route thins the monopoly’s margin; hostile pairings and closed chokepoints sever a lane.',
    unlockHint:
      'Unlocks with the Steward role — Debt Collector, Consiliarius Integritatis or Imperator.',
  },
];

const INSTRUMENT_BY_ROLE: Partial<Record<CivicRoleId, CivicInstrumentId>> = {
  archivist: 'research',
  envoy: 'licensing',
  steward: 'trade',
};

/** Which instrument the current civic role carries; all other roles carry none. */
export function civicInstrumentForRole(roleId: CivicRoleId): CivicInstrumentDef | null {
  const id = INSTRUMENT_BY_ROLE[roleId];
  return id ? CIVIC_INSTRUMENTS.find((instrument) => instrument.id === id) ?? null : null;
}

export interface ResearchStats {
  researched: number;
  total: number;
}

/** Researched count against the full tech tree (for the panel’s progress line). */
export function researchStats(campaign: CampaignState): ResearchStats {
  const known = new Set(TECHNOLOGIES.map((tech) => tech.id));
  const researched = (campaign.researchedTechs ?? []).filter((id) => known.has(id)).length;
  return { researched, total: TECHNOLOGIES.length };
}

export interface TechLicenseOption {
  /** Unique select value: `${allyId}::${techId}`. */
  key: string;
  allyId: string;
  allyName: string;
  techId: string;
  techName: string;
  tier: number;
  /** `techLicensePrice(tech)` — 70% of the domestic research price. */
  price: number;
  affordable: boolean;
}

/**
 * Allied technology licences the player could sign right now: every allied
 * legation × every unresearched follow-on technology (tier 2+) whose
 * prerequisites are already understood. Tier-1 roots have no prerequisites and
 * are research-only, so they never appear here; the same Trial-of-Spirit gate
 * and prerequisite rule are enforced by `exchangeTech`. Unaffordable options
 * stay visible so the price is discoverable.
 */
export function techLicenseOptions(campaign: CampaignState): TechLicenseOption[] {
  if (!campaign.vetting?.completed) return [];
  const allied = (campaign.nations ?? []).filter((nation) => nation.stance === 'allied');
  if (allied.length === 0) return [];
  const researched = new Set(campaign.researchedTechs ?? []);
  const funds = Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0;
  const options: TechLicenseOption[] = [];
  for (const tech of TECHNOLOGIES) {
    if (researched.has(tech.id)) continue;
    const prerequisites = [
      ...(tech.requires ? [tech.requires] : []),
      ...(tech.requiresAll ?? []),
    ];
    if (prerequisites.length === 0 || prerequisites.some((id) => !researched.has(id))) continue;
    const price = techLicensePrice(tech);
    for (const ally of allied) {
      options.push({
        key: `${ally.id}::${tech.id}`,
        allyId: ally.id,
        allyName: ally.name,
        techId: tech.id,
        techName: tech.name,
        tier: tech.tier,
        price,
        affordable: funds >= price,
      });
    }
  }
  options.sort(
    (a, b) =>
      a.tier - b.tier ||
      a.price - b.price ||
      a.techName.localeCompare(b.techName) ||
      a.allyName.localeCompare(b.allyName)
  );
  return options;
}

export interface TradeRouteOffer {
  fromNationId: string;
  toNationId: string;
  fromNationName: string;
  toNationName: string;
  /** Gross after saturation, before upkeep and semantic tax. */
  grossYield: number;
  /** Net DA/cycle the corridor would clear at the current fleet size + 1. */
  netYield: number;
  /** One-time charter cost (`TRADE_ROUTE_COST` = 200 DA). */
  cost: number;
  affordable: boolean;
}

/**
 * The richest unblocked, not-yet-open corridor, priced exactly as
 * `establishTradeRoute` will price it (including the next lane’s saturation).
 */
export function bestTradeRouteOffer(campaign: CampaignState): TradeRouteOffer | null {
  if (!campaign.vetting?.completed) return null;
  const pairs = listOpenableTradePairs(campaign);
  const pair = pairs[0];
  if (!pair) return null;
  const from = (campaign.nations ?? []).find((nation) => nation.id === pair.fromNationId);
  const to = (campaign.nations ?? []).find((nation) => nation.id === pair.toNationId);
  const fleetSize = (campaign.tradeRoutes?.length ?? 0) + 1;
  const economics = computeRouteEconomics(pair.grossYield, fleetSize);
  const funds = Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0;
  return {
    fromNationId: pair.fromNationId,
    toNationId: pair.toNationId,
    fromNationName: from?.name ?? pair.fromNationId,
    toNationName: to?.name ?? pair.toNationId,
    grossYield: economics.gross,
    netYield: economics.net,
    cost: TRADE_ROUTE_COST,
    affordable: funds >= TRADE_ROUTE_COST,
  };
}

export interface TradeRouteStats {
  active: number;
  routes: number;
  /** Sum of netYield over active corridors, DA/cycle. */
  net: number;
  openable: number;
  affordable: number;
  affordableCost: number;
  cost: number;
}

/** Current corridor ledger + what the treasury can still open. */
export function tradeRouteStats(campaign: CampaignState): TradeRouteStats {
  const routes = campaign.tradeRoutes ?? [];
  const activeRoutes = routes.filter((route) => route.active);
  const count = countOpenableTradeRoutes(campaign);
  return {
    active: activeRoutes.length,
    routes: routes.length,
    net: activeRoutes.reduce(
      (sum, route) => sum + Math.max(0, Math.round(Number.isFinite(route.netYield) ? route.netYield : 0)),
      0
    ),
    openable: count.openable,
    affordable: count.affordable,
    affordableCost: count.affordableCost,
    cost: TRADE_ROUTE_COST,
  };
}

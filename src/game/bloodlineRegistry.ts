/**
 * Bloodline Registry — the pure, read-only ledger behind the Officina Generis.
 *
 * Everything the in-world "Bloodline Ledger" dossier shows is projected here
 * from existing CampaignState: the trait standard (`eugenicsPolicy`), the
 * dynasty heirs judged by the engine's own `isHeirFit`, the slave stock graded
 * by `phrenologyGrade`, and eugenics-caused remains counted as struck names.
 *
 * No new save fields and no writes: the campaign passed in is never mutated.
 * Every array, string and number is validated so a corrupt or legacy save
 * degrades to neutral copy instead of throwing. The dossier renders at most
 * `BLOODLINE_LINE_CAP` (5) lines; the row caps keep the ledger a window, not
 * a dashboard.
 */
import { isHeirFit, TRAIT_LABELS } from './eugenicsEngine';
import {
  isForeignSlave,
  phrenologyGrade,
  type PhrenologyGrade,
} from './eugenicsGeneticsEngine';
import { AETHER_UPKEEP_GENE_VATS } from './financeEngine';
import type { CampaignState, EugenicsPolicy, PsychState } from './types';

export const BLOODLINE_HEIR_CAP = 3;
export const BLOODLINE_STOCK_CAP = 2;
export const BLOODLINE_LINE_CAP = 5;
/** The 3-Aether/cycle draw financeEngine charges while the gene-vats are heated. */
export const BLOODLINE_VAT_UPKEEP = AETHER_UPKEEP_GENE_VATS;

/** Short psych labels for the ledger line (`Lucid`, not the arena effect text). */
export const BLOODLINE_PSYCH_LABELS: Record<PsychState, string> = {
  steady: 'Steady',
  feral: 'Feral',
  serene: 'Serene',
  devout: 'Devout',
  lucid: 'Lucid',
};

const PSYCH_STATES: readonly PsychState[] = ['steady', 'feral', 'serene', 'devout', 'lucid'];

/** Fallback strain for stock the gene-vats have never touched. */
export const BLOODLINE_UNREFINED_STRAIN = 'Unrefined';

export interface BloodlineHeirRow {
  id: string;
  name: string;
  generation: number;
  /** Human-readable trait labels, in the heir's inherited order. */
  traits: string[];
  /** The raw trait ids as stored on the heir (unknown ids are kept verbatim). */
  inheritedTraitIds: string[];
  /** Engine verdict from `isHeirFit` (always true while the standard is abolished). */
  fit: boolean;
}

export interface BloodlineStockRow {
  id: string;
  name: string;
  /** `experimentalStrain` (e.g. "Oracle Strain"), or "Unrefined". */
  strain: string;
  /** Splice tier clamped to 0–3. */
  tier: number;
  /** e.g. "Tier 2/3". */
  tierLabel: string;
  psychState: PsychState;
  psychLabel: string;
  /** Deterministic phrenology band from `phrenologyGrade`. */
  grade: PhrenologyGrade;
  /** Sum of the six classic stats (missing/NaN treated as 6 by the engine). */
  score: number;
  /** `isForeignSlave` — the Bureau's preferred stock. */
  foreign: boolean;
  /** True once a gene-vat or splice has marked the subject. */
  spliced: boolean;
}

export interface BloodlineStandard {
  active: boolean;
  /** Human-readable approved trait labels, in policy order. */
  approved: string[];
  /** Human-readable rejected trait labels, in policy order. */
  rejected: string[];
  /** Raw approved trait ids, in policy order. */
  approvedTraitIds: string[];
  /** Raw rejected trait ids, in policy order. */
  rejectedTraitIds: string[];
}

export interface BloodlineRegistry {
  house: string;
  generation: number;
  standard: BloodlineStandard;
  /** At most `BLOODLINE_HEIR_CAP` rows: UNFIT heirs first so the struck names are seen. */
  heirs: BloodlineHeirRow[];
  /** At most `BLOODLINE_STOCK_CAP` rows: spliced / higher-tier stock first. */
  stock: BloodlineStockRow[];
  /** Living entries before the row caps (for the dossier stats line). */
  heirTotal: number;
  stockTotal: number;
  /** Remains whose cause names the trait standard / eugenics — names struck from the roll. */
  struckCount: number;
  /** `eugenicsPolicy.active`: the vats glow only while the standard is in force. */
  heated: boolean;
  /** Aether/cycle drawn while heated (constant; `heated` decides whether it applies). */
  upkeep: number;
}

export type BloodlineLineKind = 'standard' | 'heir' | 'stock' | 'empty' | 'vats';

export interface BloodlineLedgerLine {
  id: string;
  kind: BloodlineLineKind;
  /** The full plain-text line. The dossier renders this exact string, in order. */
  text: string;
  /** Heir verdict, with the word spelled out (never colour-only). */
  verdict?: 'FIT' | 'UNFIT';
  /** True when an UNFIT heir is struck from the roll. */
  struck?: boolean;
  /** Leading slice of `text` that gets the quiet red strike-through (the heir's name). */
  struckPrefix?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function finiteOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clampInt(value: unknown, lo: number, hi: number, fallback: number): number {
  const n = finiteOr(value, fallback);
  return Math.max(lo, Math.min(hi, Math.trunc(n)));
}

function nonEmptyText(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

/** Human-readable trait label for a known id; unknown/corrupt ids stay readable. */
function readableTrait(traitId: string): string {
  const known = (TRAIT_LABELS as Record<string, string | undefined>)[traitId];
  if (known) return known;
  const cleaned = traitId.replace(/[_-]+/g, ' ').trim();
  if (!cleaned) return 'Unrecorded trait';
  return cleaned.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/** Filter a raw trait array to non-empty unique strings (never throws). */
function normalizeTraitIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string' || item.length === 0 || seen.has(item)) continue;
    seen.add(item);
    out.push(item);
  }
  return out;
}

function normalizePsychState(value: unknown): PsychState {
  return typeof value === 'string' && (PSYCH_STATES as readonly string[]).includes(value)
    ? (value as PsychState)
    : 'steady';
}

interface PolicyView {
  policy: EugenicsPolicy;
  active: boolean;
  approvedIds: string[];
  rejectedIds: string[];
}

/** A defensive copy of `eugenicsPolicy`, authoritative for `isHeirFit`. */
function readPolicy(source: Record<string, unknown>): PolicyView {
  const raw = isRecord(source.eugenicsPolicy) ? source.eugenicsPolicy : null;
  const active = raw?.active === true;
  // A cold/abolished standard has no lists: the engine returns "fit" for all.
  const approvedIds = active ? normalizeTraitIds(raw?.approvedTraits) : [];
  const rejectedIds = active ? normalizeTraitIds(raw?.rejectedTraits) : [];
  const policy: EugenicsPolicy = {
    active,
    approvedTraits: approvedIds as unknown as EugenicsPolicy['approvedTraits'],
    rejectedTraits: rejectedIds as unknown as EugenicsPolicy['rejectedTraits'],
  };
  return { policy, active, approvedIds, rejectedIds };
}

function collectHeirs(
  rawHeirs: unknown[],
  policy: EugenicsPolicy
): { rows: BloodlineHeirRow[]; total: number } {
  const scored: Array<{ row: BloodlineHeirRow; order: number }> = [];
  rawHeirs.forEach((raw, order) => {
    if (!isRecord(raw)) return;
    const inheritedTraitIds = normalizeTraitIds(raw.inheritedTraitIds);
    // `isHeirFit` only reads `inheritedTraitIds`; the copy keeps the raw object
    // untouched and guarantees the field is an array.
    const candidate = { ...raw, inheritedTraitIds } as unknown as Parameters<typeof isHeirFit>[0];
    let fit = true;
    try {
      fit = isHeirFit(candidate, policy);
    } catch {
      fit = true;
    }
    const traits = inheritedTraitIds.map(readableTrait);
    scored.push({
      order,
      row: {
        id: nonEmptyText(raw.id, `heir-${order}`),
        name: nonEmptyText(raw.name, 'Unnamed heir'),
        generation: clampInt(raw.generation, 1, 9999, 1),
        traits,
        inheritedTraitIds,
        fit,
      },
    });
  });
  // UNFIT first (stable), so the cap can never hide the struck names.
  const sorted = scored.sort((a, b) => {
    if (a.row.fit === b.row.fit) return a.order - b.order;
    return a.row.fit ? 1 : -1;
  });
  return {
    rows: sorted.slice(0, BLOODLINE_HEIR_CAP).map((entry) => entry.row),
    total: scored.length,
  };
}

function collectStock(rawSlaves: unknown[]): { rows: BloodlineStockRow[]; total: number } {
  const scored: Array<{ row: BloodlineStockRow; order: number }> = [];
  rawSlaves.forEach((raw, order) => {
    if (!isRecord(raw)) return;
    // `phrenologyGrade` reads `stats.*`; a corrupt/missing block becomes "{}"
    // so the engine's own per-stat fallback (6) yields a neutral Common 36/72.
    const stats = isRecord(raw.stats) ? raw.stats : {};
    const probe = { ...raw, stats } as unknown as Parameters<typeof phrenologyGrade>[0];
    let grade: PhrenologyGrade = 'Common';
    let score = 36;
    try {
      const graded = phrenologyGrade(probe);
      grade = graded.grade;
      score = Number.isFinite(graded.score) ? graded.score : 36;
    } catch {
      grade = 'Common';
      score = 36;
    }
    const origin = typeof raw.origin === 'string' && raw.origin.trim().length > 0 ? raw.origin : '';
    let foreign = false;
    if (origin) {
      try {
        foreign = isForeignSlave(probe);
      } catch {
        foreign = false;
      }
    }
    const rawStrain = typeof raw.experimentalStrain === 'string' ? raw.experimentalStrain.trim() : '';
    const strain = rawStrain || BLOODLINE_UNREFINED_STRAIN;
    const tier = clampInt(raw.geneticTier, 0, 3, 0);
    const psychState = normalizePsychState(raw.psychState);
    scored.push({
      order,
      row: {
        id: nonEmptyText(raw.id, `stock-${order}`),
        name: nonEmptyText(raw.name, 'Unnamed stock'),
        strain,
        tier,
        tierLabel: `Tier ${tier}/3`,
        psychState,
        psychLabel: BLOODLINE_PSYCH_LABELS[psychState],
        grade,
        score,
        foreign,
        spliced: tier > 0 || rawStrain.length > 0,
      },
    });
  });
  // Most-refined stock first (stable): spliced before unrefined, higher tier first.
  const sorted = scored.sort((a, b) => {
    const aSpliced = a.row.spliced ? 0 : 1;
    const bSpliced = b.row.spliced ? 0 : 1;
    if (aSpliced !== bSpliced) return aSpliced - bSpliced;
    if (a.row.tier !== b.row.tier) return b.row.tier - a.row.tier;
    return a.order - b.order;
  });
  return {
    rows: sorted.slice(0, BLOODLINE_STOCK_CAP).map((entry) => entry.row),
    total: scored.length,
  };
}

/** Remains whose cause names the trait standard / eugenics were struck from the roll. */
export function isEugenicsRemains(record: unknown): boolean {
  if (!isRecord(record)) return false;
  const cause = typeof record.cause === 'string' ? record.cause.toLowerCase() : '';
  return cause.includes('trait standard') || cause.includes('eugenic');
}

/**
 * Project the live bloodline ledger from a campaign. Pure and defensive: never
 * writes, never throws, never requires new state.
 */
export function buildBloodlineRegistry(campaign: CampaignState): BloodlineRegistry {
  const source: Record<string, unknown> = isRecord(campaign) ? campaign : {};
  const dynasty: Record<string, unknown> = isRecord(source.dynasty) ? source.dynasty : {};
  const { policy, active, approvedIds, rejectedIds } = readPolicy(source);
  const rawHeirs = Array.isArray(dynasty.heirs) ? dynasty.heirs : [];
  const rawSlaves = Array.isArray(source.slaves) ? source.slaves : [];
  const rawRemains = Array.isArray(source.remains) ? source.remains : [];

  const heirs = collectHeirs(rawHeirs, policy);
  const stock = collectStock(rawSlaves);
  let struckCount = 0;
  for (const record of rawRemains) {
    if (isEugenicsRemains(record)) struckCount += 1;
  }

  return {
    house: nonEmptyText(dynasty.houseName, 'Unrecorded House'),
    generation: clampInt(dynasty.generation, 1, 9999, 1),
    standard: {
      active,
      approved: approvedIds.map(readableTrait),
      rejected: rejectedIds.map(readableTrait),
      approvedTraitIds: approvedIds,
      rejectedTraitIds: rejectedIds,
    },
    heirs: heirs.rows,
    stock: stock.rows,
    heirTotal: heirs.total,
    stockTotal: stock.total,
    struckCount,
    heated: active,
    upkeep: BLOODLINE_VAT_UPKEEP,
  };
}

function standardLedgerLine(registry: BloodlineRegistry): BloodlineLedgerLine {
  if (!registry.standard.active) {
    return {
      id: 'standard',
      kind: 'standard',
      text: 'Trait Standard — ABOLISHED (+12 Ethical)',
    };
  }
  const { approved, rejected } = registry.standard;
  if (approved.length === 0 && rejected.length === 0) {
    return {
      id: 'standard',
      kind: 'standard',
      text: 'Trait Standard — ACTIVE · no approved or rejected traits set',
    };
  }
  const approvedText = approved.length > 0 ? approved.join(', ') : 'none';
  const rejectedText = rejected.length > 0 ? rejected.join(', ') : 'none';
  return {
    id: 'standard',
    kind: 'standard',
    text: `Trait Standard — ACTIVE · approved: ${approvedText} · rejected: ${rejectedText}`,
  };
}

function heirLedgerLine(heir: BloodlineHeirRow, index: number): BloodlineLedgerLine {
  const traitsText = heir.traits.length > 0 ? heir.traits.join(', ') : 'no recorded trait';
  const verdict: 'FIT' | 'UNFIT' = heir.fit ? 'FIT' : 'UNFIT';
  const text = `${heir.name} · Gen ${heir.generation} · ${traitsText} · ${
    heir.fit ? 'FIT' : 'UNFIT — struck through'
  }`;
  return {
    id: `heir-${index}`,
    kind: 'heir',
    text,
    verdict,
    struck: !heir.fit,
    struckPrefix: heir.fit ? undefined : heir.name,
  };
}

function stockLedgerLine(stock: BloodlineStockRow, index: number): BloodlineLedgerLine {
  return {
    id: `stock-${index}`,
    kind: 'stock',
    text: `Stock — ${stock.name} · ${stock.strain} · ${stock.tierLabel} · ${stock.psychLabel} · ${stock.grade} ${stock.score}/72`,
  };
}

function vatsLedgerLine(registry: BloodlineRegistry): BloodlineLedgerLine {
  return {
    id: 'vats',
    kind: 'vats',
    text: registry.heated
      ? `Vats heated · −${registry.upkeep} Aether/cycle · ${registry.struckCount} struck from the roll`
      : `Vats cold · 0 Aether/cycle · ${registry.struckCount} struck from the roll`,
  };
}

/**
 * Turn the registry into the at-most-five dossier lines. One line is always the
 * trait standard, one is always the vats, and the three seats between them go
 * first to the notable rows (UNFIT heirs, spliced stock) and then to neutral
 * copy when a list is empty. Never exceeds `BLOODLINE_LINE_CAP`.
 */
export function bloodlineLedgerLines(registry: BloodlineRegistry): BloodlineLedgerLine[] {
  const lines: BloodlineLedgerLine[] = [standardLedgerLine(registry)];
  const liveSeats = BLOODLINE_LINE_CAP - 2; // standard + vats always take one line each
  const hasHeirs = registry.heirs.length > 0;
  const hasStock = registry.stock.length > 0;

  let heirRows: BloodlineHeirRow[] = [];
  let stockRows: BloodlineStockRow[] = [];
  if (hasHeirs && hasStock) {
    // Keep at least one stock line beside the heirs; two heirs tops.
    heirRows = registry.heirs.slice(0, Math.min(2, liveSeats - 1));
    stockRows = registry.stock.slice(0, liveSeats - heirRows.length);
  } else if (hasHeirs) {
    heirRows = registry.heirs.slice(0, liveSeats);
  } else if (hasStock) {
    stockRows = registry.stock.slice(0, Math.min(BLOODLINE_STOCK_CAP, liveSeats));
  }

  heirRows.forEach((heir, index) => lines.push(heirLedgerLine(heir, index)));
  stockRows.forEach((stock, index) => lines.push(stockLedgerLine(stock, index)));
  let used = lines.length - 1;

  if (used < liveSeats && !hasHeirs) {
    lines.push({
      id: 'heirs-empty',
      kind: 'empty',
      text: 'No heirs are written in the bloodline roll.',
    });
    used += 1;
  }
  if (used < liveSeats && !hasStock) {
    lines.push({
      id: 'stock-empty',
      kind: 'empty',
      text: 'No stock stands in the gene-vats.',
    });
  }

  lines.push(vatsLedgerLine(registry));
  return lines;
}

/** Live dossier blurb for the Bloodline Ledger entity (state-driven, no dashboard). */
export function bloodlineLedgerBlurb(registry: BloodlineRegistry): string {
  const standard = registry.standard.active
    ? `The trait standard is ACTIVE; the vats are heated at −${registry.upkeep} Aether/cycle.`
    : 'The trait standard is ABOLISHED; every heir stands equal under the Lex and the vats are cold.';
  const heirs =
    registry.heirTotal === 0
      ? 'No heir is written in the roll.'
      : `${registry.heirTotal} ${registry.heirTotal === 1 ? 'heir is' : 'heirs are'} written in the roll; ${registry.struckCount} ${registry.struckCount === 1 ? 'name is' : 'names are'} struck from it.`;
  const stock =
    registry.stockTotal === 0
      ? 'No stock stands in the gene-vats.'
      : `${registry.stockTotal} ${registry.stockTotal === 1 ? 'subject stands' : 'subjects stand'} in the gene-vats.`;
  return `The Officina Generis is a chapel-quiet body shop of marble and basalt: a brass-capped glass gene-vat with a horned beast silhouette, a phrenology table beneath its holo skull, and the Bloodline Ledger open on its lectern. ${standard} ${heirs} ${stock}`;
}

/** The gold dossier stats line for the Bloodline Ledger entity. */
export function bloodlineLedgerStatsLine(registry: BloodlineRegistry): string {
  return `House ${registry.house} · Gen ${registry.generation} · Trait Standard ${
    registry.standard.active ? 'ACTIVE' : 'ABOLISHED'
  } · ${registry.heirTotal} heirs · ${registry.stockTotal} stock · ${registry.struckCount} struck · Vats ${
    registry.heated ? `heated −${registry.upkeep} Aether/cycle` : 'cold'
  }`;
}

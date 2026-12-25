/**
 * Jungen story — the shadow in the city (Wave 116, W2-STORY-115-01).
 *
 * Pure, read-only view models for the Concilium Umbrae's one visible post:
 *   - the five darkness tiers of doctrine/atlantis-jungen.md (exact labels),
 *   - the Umbra's living dossier blurb and stats line for the world view,
 *   - the whispered Acta Diurna line raised by a landed shadow strike.
 *
 * Reads only `campaign.dynasty.heirs[].jungen` (darkness, operations, gang).
 * No state is written, no clock or dice are rolled: the same campaign yields
 * the same words. A missing or corrupt record falls back to the authored
 * quiet lines, never printing `undefined`, `null` or `NaN`.
 */
import {
  JUNGEN_DARKNESS_MAX,
  JUNGEN_MAX_GANG,
  JUNGEN_SHADOW_SEIZURE_THRESHOLD,
  heirJungenDarkness,
  jungenRankLabel,
} from './jungenEngine';
import type { CampaignState, DynastyHeir, JungenOperationRecord } from './types';

/* -------------------------------------------------------------------------- */
/* Darkness tiers — doctrine/atlantis-jungen.md, the darkness meter.          */
/* -------------------------------------------------------------------------- */

export type JungenShadowTierId = 'shadowless' | 'cunning' | 'dark' | 'umbrae' | 'seized';

export interface JungenShadowTier {
  id: JungenShadowTierId;
  /** The doctrine's label, verbatim: Shadowless, Cunning, Dark, Umbrae, Seized. */
  label: string;
  /** Lowest darkness that reaches this tier (inclusive). */
  min: number;
  /** Authored copy for the tier, in the Umbra's voice. */
  copy: string;
}

/** The darkness meter's five tiers, low to high, at their doctrine thresholds. */
export const JUNGEN_SHADOW_TIERS: readonly JungenShadowTier[] = [
  {
    id: 'shadowless',
    label: 'Shadowless',
    min: 0,
    copy: 'The shadow has not yet touched him; the daylight still has his ear.',
  },
  {
    id: 'cunning',
    label: 'Cunning',
    min: 25,
    copy: 'He has begun to notice what the daylight misses, and to keep it to himself.',
  },
  {
    id: 'dark',
    label: 'Dark',
    min: 50,
    copy: 'The dark has his confidence now; he works without asking leave.',
  },
  {
    id: 'umbrae',
    label: 'Umbrae',
    min: 75,
    copy: 'He walks in the Umbrae, and the shadow answers when he calls.',
  },
  {
    id: 'seized',
    label: 'Seized',
    min: JUNGEN_SHADOW_SEIZURE_THRESHOLD,
    copy: 'The shadow has Seized him; what it took, the daylight will not get back.',
  },
] as const;

/**
 * The darkness tier for a 0–100 darkness value: the highest tier whose `min`
 * is reached. Anything non-finite counts as 0 (Shadowless).
 */
export function jungenShadowTier(darkness: number): JungenShadowTier {
  const value = typeof darkness === 'number' && Number.isFinite(darkness) ? darkness : 0;
  let tier: JungenShadowTier = JUNGEN_SHADOW_TIERS[0];
  for (const candidate of JUNGEN_SHADOW_TIERS) {
    if (value >= candidate.min) tier = candidate;
  }
  return tier;
}

/** Convenience: the tier's doctrine label only. */
export function jungenShadowTierLabel(darkness: number): string {
  return jungenShadowTier(darkness).label;
}

/* -------------------------------------------------------------------------- */
/* The Umbra dossier — entity_jungen_umbra.                                   */
/* -------------------------------------------------------------------------- */

/** The post's standing description: the sentence voice kept from the old literal. */
export const JUNGEN_UMBRA_BASE_BLURB =
  'A hooded Junge of the Concilium Umbrae keeps his post on the shore lane at the east flank of the Atlantis Mädchen yard: ink cloak, gold piping, crimson sash, and a wound spool of shadow-violet thread at his hip. He watches the Vanguard drill and notes what the daylight misses.';

/** Authored line when no son of the house has been sent to the shadow school. */
export const JUNGEN_UMBRA_WAITING_LINE =
  'The council waits: no son of the house has yet been sent to the Concilium Umbrae.';

/** The whole dossier blurb when the house has no Junge act (deterministic fallback). */
export const JUNGEN_UMBRA_FALLBACK_BLURB = `${JUNGEN_UMBRA_BASE_BLURB} ${JUNGEN_UMBRA_WAITING_LINE}`;

/** Today's literal stats line, kept verbatim for the no-Junge fallback. */
export const JUNGEN_UMBRA_FALLBACK_STATS_LINE =
  'Concilium Umbrae · Shadow-Council Aspirant · Post: Atlantis Mädchen yard, east flank';

export const JUNGEN_UMBRA_FALLBACK_STATS = `${JUNGEN_UMBRA_FALLBACK_STATS_LINE} · no son enrolled`;

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' ? (value as Record<string, unknown>) : null;
}

/** Collapse whitespace; anything that is not a non-empty string becomes ''. */
function oneLine(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function heirsOf(campaign: CampaignState): DynastyHeir[] {
  const state = asRecord(campaign);
  const dynasty = asRecord(state?.dynasty);
  const raw = dynasty?.heirs;
  if (!Array.isArray(raw)) return [];
  return raw.filter((heir): heir is DynastyHeir => asRecord(heir) !== null);
}

function isEnrolled(heir: DynastyHeir): boolean {
  const junge = asRecord((heir as unknown as { jungen?: unknown }).jungen);
  return junge?.enrolled === true;
}

function operationsOf(heir: DynastyHeir): JungenOperationRecord[] {
  const junge = asRecord((heir as unknown as { jungen?: unknown }).jungen);
  const raw = junge?.operations;
  if (!Array.isArray(raw)) return [];
  return raw.filter((op): op is JungenOperationRecord => asRecord(op) !== null);
}

function kindOf(op: JungenOperationRecord): string {
  return typeof op.kind === 'string' ? op.kind.toLowerCase() : '';
}

function cycleOf(op: JungenOperationRecord): number | null {
  const raw = (op as unknown as { cycle?: unknown }).cycle;
  return typeof raw === 'number' && Number.isFinite(raw) ? Math.trunc(raw) : null;
}

function displayDarkness(darkness: number): number {
  const value = Number.isFinite(darkness) ? Math.round(darkness) : 0;
  return Math.max(0, Math.min(JUNGEN_DARKNESS_MAX, value));
}

function brothersOf(heir: DynastyHeir): number {
  const junge = asRecord((heir as unknown as { jungen?: unknown }).jungen);
  const raw = junge?.gang;
  if (!Array.isArray(raw)) return 0;
  const own = oneLine(heir.id);
  const brothers = new Set<string>();
  for (const id of raw) {
    const name = oneLine(id);
    if (name && name !== own) brothers.add(name);
  }
  return Math.min(JUNGEN_MAX_GANG, brothers.size);
}

interface EnrolledJunge {
  heir: DynastyHeir;
  darkness: number;
}

function enrolledJungen(campaign: CampaignState): EnrolledJunge[] {
  const out: EnrolledJunge[] = [];
  for (const heir of heirsOf(campaign)) {
    if (!isEnrolled(heir)) continue;
    out.push({ heir, darkness: displayDarkness(heirJungenDarkness(heir)) });
  }
  return out;
}

/** The voice of the house: the enrolled Junge with the most darkness (ties: first in line). */
function leadJunge(entries: EnrolledJunge[]): EnrolledJunge {
  let lead = entries[0];
  for (const entry of entries) {
    if (entry.darkness > lead.darkness) lead = entry;
  }
  return lead;
}

/** The latest shadow seizure through this Junge's hands (a successful `seizure` op). */
function latestSeizure(heir: DynastyHeir): JungenOperationRecord | null {
  let best: JungenOperationRecord | null = null;
  let bestRank = Number.NEGATIVE_INFINITY;
  for (const op of operationsOf(heir)) {
    if (op.success !== true) continue;
    if (!kindOf(op).includes('seizure')) continue;
    if (!oneLine(op.targetName)) continue;
    const cycle = cycleOf(op);
    const rank = cycle === null ? Number.NEGATIVE_INFINITY : cycle;
    if (best && rank < bestRank) continue;
    best = op;
    bestRank = rank;
  }
  return best;
}

/**
 * The living dossier blurb for `entity_jungen_umbra`. With no enrolled Junge it
 * falls back to the standing post description plus the council's waiting line.
 * With one, it names the leading Junge, his darkness and tier, and — once a
 * shadow seizure has passed through him — that he has been Seized and the name
 * of the broken mind. Pure: the same campaign always gives the same blurb.
 */
export function jungenUmbraBlurb(campaign: CampaignState): string {
  const entries = enrolledJungen(campaign);
  if (entries.length === 0) return JUNGEN_UMBRA_FALLBACK_BLURB;
  const lead = leadJunge(entries);
  const name = oneLine(lead.heir.name) || 'a son of the house';
  const rank = jungenRankLabel(lead.heir) ?? 'Junge';
  const tier = jungenShadowTier(lead.darkness);
  const parts: string[] = [JUNGEN_UMBRA_BASE_BLURB];
  parts.push(
    `On the roll of the Concilium Umbrae stands ${name}, ${rank}: darkness ${lead.darkness}/100 — ${tier.label}. ${tier.copy}`
  );
  const seizure = latestSeizure(lead.heir);
  if (seizure) {
    parts.push(
      `The shadow has already taken a mind through him: ${oneLine(seizure.targetName)} is broken, and he has been Seized. No leave was asked.`
    );
  } else {
    parts.push('No mind has yet broken under his hand.');
  }
  if (entries.length > 1) {
    const others = entries
      .filter((entry) => entry !== lead)
      .map((entry) => oneLine(entry.heir.name) || 'a nameless son')
      .join(', ');
    parts.push(`The shadow keeps ${entries.length} of the house's sons on its roll: ${others} also walks with him.`);
  }
  return parts.join(' ');
}

/**
 * The dossier stats line. Empty house: today's literal post line plus
 * `no son enrolled`. Enrolled: names the leading Junge, `Darkness n/100 · tier`,
 * and `Brothers b/4`.
 */
export function jungenUmbraStatsLine(campaign: CampaignState): string {
  const entries = enrolledJungen(campaign);
  if (entries.length === 0) return JUNGEN_UMBRA_FALLBACK_STATS;
  const lead = leadJunge(entries);
  const name = oneLine(lead.heir.name) || 'a son of the house';
  const rank = jungenRankLabel(lead.heir) ?? 'Junge';
  const tier = jungenShadowTier(lead.darkness);
  const brothers = brothersOf(lead.heir);
  const stats = `Concilium Umbrae · ${name} (${rank}) · Darkness ${lead.darkness}/100 · ${tier.label} · Brothers ${brothers}/${JUNGEN_MAX_GANG}`;
  return entries.length > 1 ? `${stats} · ${entries.length} on the roll` : stats;
}

/* -------------------------------------------------------------------------- */
/* The Acta Diurna whisper — a landed strike, and only a landed strike.       */
/* -------------------------------------------------------------------------- */

export type JungenStrikeMethod = 'zersetzung' | 'torture';

/** Longest whisper line the Acta prints, trailing ellipsis included. */
export const JUNGEN_WHISPER_MAX = 140;

export const JUNGEN_ACTA_WHISPER_PREFIX = 'A whisper in the Civic Quarter: ';

export interface JungenLandedStrike {
  heirId: string;
  heirName: string;
  operationId: string;
  targetId: string;
  targetName: string;
  /** The method read from the operation (method field or detail label), or null. */
  method: JungenStrikeMethod | null;
  cycle: number | null;
  /** The whisper line the Acta Diurna can carry — names the target. */
  whisper: string;
}

function clipWhisper(text: string): string {
  if (text.length <= JUNGEN_WHISPER_MAX) return text;
  const cut = text.slice(0, JUNGEN_WHISPER_MAX - 1);
  const lastSpace = cut.lastIndexOf(' ');
  const body = lastSpace > 0 ? cut.slice(0, lastSpace).trimEnd() : cut;
  return `${body}…`;
}

/** Authored whisper for a landed strike. Empty target name gives ''. */
export function jungenActaWhisperFor(
  targetName: string,
  method: JungenStrikeMethod | null = null
): string {
  const name = oneLine(targetName);
  if (!name) return '';
  const ending =
    method === 'torture'
      ? 'is said to have fallen silent.'
      : method === 'zersetzung'
        ? 'is said to have turned on their friends.'
        : 'is spoken of in the dark.';
  return clipWhisper(`${JUNGEN_ACTA_WHISPER_PREFIX}${name} ${ending}`);
}

function isLandedStrike(op: JungenOperationRecord): boolean {
  if (op.success !== true) return false;
  if (!kindOf(op).includes('strike')) return false;
  return oneLine(op.targetName).length > 0;
}

function strikeMethodOf(op: JungenOperationRecord): JungenStrikeMethod | null {
  // Lane A's optional `method` field wins; the unchanged detail label is the fallback.
  const fromField = oneLine((op as unknown as { method?: unknown }).method).toLowerCase();
  if (fromField === 'torture' || fromField === 'zersetzung') return fromField;
  const raw = oneLine(op.detail).toLowerCase();
  if (raw.includes('torture')) return 'torture';
  if (raw.includes('zersetzung')) return 'zersetzung';
  return null;
}

/**
 * The newest landed shadow strike across the house's enrolled Jungen. A failed
 * roll is not an act and is skipped. Ties go to the later operation; selection
 * is deterministic (highest cycle, then latest in array order).
 */
export function newestJungenStrike(campaign: CampaignState): JungenLandedStrike | null {
  let best: JungenLandedStrike | null = null;
  let bestRank = Number.NEGATIVE_INFINITY;
  for (const { heir } of enrolledJungen(campaign)) {
    for (const op of operationsOf(heir)) {
      if (!isLandedStrike(op)) continue;
      const cycle = cycleOf(op);
      const rank = cycle === null ? Number.NEGATIVE_INFINITY : cycle;
      if (best && rank < bestRank) continue;
      const targetName = oneLine(op.targetName);
      const method = strikeMethodOf(op);
      best = {
        heirId: oneLine(heir.id),
        heirName: oneLine(heir.name),
        operationId: oneLine((op as unknown as { id?: unknown }).id),
        targetId: oneLine(op.targetId),
        targetName,
        method,
        cycle,
        whisper: jungenActaWhisperFor(targetName, method),
      };
      bestRank = rank;
    }
  }
  return best;
}

/**
 * The Acta Diurna whisper for the newest landed shadow strike, or null when no
 * strike has landed (a failed roll adds no line).
 */
export function jungenActaWhisper(campaign: CampaignState): string | null {
  return newestJungenStrike(campaign)?.whisper ?? null;
}

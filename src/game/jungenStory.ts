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
  JUNGEN_RITE_ORDER,
  JUNGEN_SHADOW_SEIZURE_THRESHOLD,
  heirJungenDarkness,
  jungenHeatLedgerLine,
  jungenPsychiatristLedgerLine,
  jungenRankLabel,
  sealedJungenRites,
} from './jungenEngine';
import { madchenBloodRiteRecord } from './madchenBloodRites';
import { MADCHEN_TRAINING_CYCLES } from './madchenEngine';
import {
  schoolReceiptForDeed,
  type SchoolReceipt,
  type SchoolReceiptBelief,
  type SchoolReceiptDeed,
  type SchoolReceiptWitness,
} from './schoolReceipts';
import type { CampaignState, DynastyHeir, JungenLedgerSon, JungenOperationRecord } from './types';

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
export const JUNGEN_ACTA_FACE_MAX = 43;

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

const JUNGEN_FACE_FALLBACKS: Readonly<Record<'zersetzung' | 'torture' | 'unknown', readonly string[]>> = {
  zersetzung: [
    'A neighbour turned on their friends',
    'A friend was named in whispers',
    'A quiet betrayal is spoken of',
  ],
  torture: [
    'A neighbour fell silent',
    'A prisoner broke in the dark',
    'A voice is heard no more',
  ],
  unknown: [
    'A whisper is spoken in the dark',
    'A name is spoken in the dark',
    'The dark has taken a name',
  ],
};

function whisperNameWords(name: string): string[] {
  return name
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length >= 2);
}

function avoidsWhisperTargetName(candidate: string, name: string): boolean {
  const lower = candidate.toLowerCase();
  const own = new Set(lower.split(/[^\p{L}\p{N}]+/u).filter(Boolean));
  return whisperNameWords(name).every((word) => !own.has(word) && (word.length < 4 || !lower.includes(word)));
}

/**
 * Short bronze-face form of a landed Jungen whisper so the charge survives the
 * 56-char face budget (after `CYCLE N — “` and closing `”`). Drops the 32-char
 * Civic Quarter prefix, keeps the whole target name + charge when it fits, or
 * falls back to an authored whole-sentence whisper that borrows no word of the
 * target's name — never an ellipsis or clipped fragment.
 */
export function jungenActaFaceFor(
  targetName: string,
  method: JungenStrikeMethod | null = null,
  maxAct: number = JUNGEN_ACTA_FACE_MAX
): string | null {
  const limit = Math.trunc(Number(maxAct));
  if (!Number.isFinite(limit) || limit <= 0) return null;
  const name = oneLine(targetName);
  const key = method === 'torture' || method === 'zersetzung' ? method : 'unknown';
  if (name) {
    const primary =
      key === 'torture'
        ? `${name} fell silent`
        : key === 'zersetzung'
          ? `${name} turned on their friends`
          : `${name} is spoken of in the dark`;
    if (primary.length <= limit) return primary;
    if (key === 'zersetzung') {
      const shorter = `${name} turned on friends`;
      if (shorter.length <= limit) return shorter;
    }
    for (const candidate of JUNGEN_FACE_FALLBACKS[key]) {
      if (candidate.length <= limit && avoidsWhisperTargetName(candidate, name)) return candidate;
    }
    return null;
  }
  for (const candidate of JUNGEN_FACE_FALLBACKS[key]) {
    if (candidate.length <= limit) return candidate;
  }
  return null;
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
  const kind = kindOf(op);
  if (!kind.includes('strike') && !kind.includes('mission')) return false;
  return oneLine(op.targetName).length > 0;
}

function strikeMethodOf(op: JungenOperationRecord): JungenStrikeMethod | null {
  // Lane A's optional `method` field wins; the unchanged detail label is the fallback.
  const fromField = oneLine((op as unknown as { method?: unknown }).method).toLowerCase();
  if (fromField === 'torture' || fromField === 'zersetzung') return fromField;
  const raw = oneLine(op.detail).toLowerCase();
  if (raw.includes('torture')) return 'torture';
  if (raw.includes('zersetzung') || raw.includes('destroy character') || raw.includes('hire actors')) {
    return 'zersetzung';
  }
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

/* -------------------------------------------------------------------------- */
/* Mädchen Acta record, Vellus authored school lines & world heir dossier.     */
/* -------------------------------------------------------------------------- */

export interface MadchenLandedDeed {
  heirId: string;
  heirName: string;
  deedId: string;
  deedKind: string;
  cycle: number | null;
  note: string;
  line: string;
}

const MADCHEN_DEED_KINDS = new Set([
  'arena_humiliation',
  'assassination',
  'execution',
  'zersetzung',
  'familicide',
  'harsh_punishment',
]);

const MADCHEN_VERB_PREFIXES = [
  ' assassinated ',
  ' humiliated ',
  ' struck ',
  ' executed ',
  ' had ',
  ' led a Mädchen ',
  ' killed ',
  ' fell on ',
  ', near-berserk, ',
  ', her keeper failing,',
];

function isEnrolledMadchen(heir: DynastyHeir): boolean {
  const m = asRecord((heir as unknown as { madchen?: unknown }).madchen);
  return m?.enrolled === true;
}

function enrolledMadchen(campaign: CampaignState): DynastyHeir[] {
  return heirsOf(campaign).filter(isEnrolledMadchen);
}

function madchenQuietOpSuccess(heir: DynastyHeir): boolean {
  const m = asRecord((heir as unknown as { madchen?: unknown }).madchen);
  const raw = m?.operations;
  if (!Array.isArray(raw)) return false;
  return raw.some((op) => asRecord(op)?.success === true);
}

function madchenDeedMatch(deed: Record<string, unknown>, madchenHeirs: DynastyHeir[]): { heir: DynastyHeir; note: string } | null {
  const kind = oneLine(deed.kind).toLowerCase();
  if (!MADCHEN_DEED_KINDS.has(kind)) return null;
  const note = oneLine(deed.note);
  if (!note) return null;
  for (const heir of madchenHeirs) {
    const hName = oneLine(heir.name);
    if (!hName || !note.startsWith(hName)) continue;
    const rest = note.slice(hName.length);
    if (MADCHEN_VERB_PREFIXES.some((v) => rest.startsWith(v))) {
      return { heir, note };
    }
  }
  return null;
}

/**
 * Newest landed Mädchen deed recorded in `campaign.deeds` for an enrolled
 * Mädchen daughter, or null when no Mädchen deed has landed.
 */
export function newestMadchenDeed(campaign: CampaignState): MadchenLandedDeed | null {
  const heirs = enrolledMadchen(campaign);
  if (heirs.length === 0) return null;
  const state = asRecord(campaign);
  const deeds = state?.deeds;
  if (!Array.isArray(deeds)) return null;
  let best: MadchenLandedDeed | null = null;
  let bestRank = Number.NEGATIVE_INFINITY;
  for (const raw of deeds) {
    const deed = asRecord(raw);
    if (!deed) continue;
    const matched = madchenDeedMatch(deed, heirs);
    if (!matched) continue;
    const rawCycle = deed.cycle;
    const cycle = typeof rawCycle === 'number' && Number.isFinite(rawCycle) ? Math.trunc(rawCycle) : null;
    const rank = cycle === null ? Number.NEGATIVE_INFINITY : cycle;
    if (best && rank < bestRank) continue;
    const line = clipWhisper(`The city does not look away: ${matched.note}`);
    best = {
      heirId: oneLine(matched.heir.id),
      heirName: oneLine(matched.heir.name),
      deedId: oneLine(deed.id),
      deedKind: oneLine(deed.kind),
      cycle,
      note: matched.note,
      line,
    };
    bestRank = rank;
  }
  return best;
}

/** The Acta Diurna line for the newest landed Mädchen deed, or null when none has landed. */
export function madchenActaLine(campaign: CampaignState): string | null {
  return newestMadchenDeed(campaign)?.line ?? null;
}

function madchenDrillsOf(heir: DynastyHeir): number {
  const m = asRecord((heir as unknown as { madchen?: unknown }).madchen);
  const raw = m?.trainingCycles;
  const count = typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, Math.floor(raw)) : 0;
  return Math.min(MADCHEN_TRAINING_CYCLES, count);
}

function madchenGraduatedOf(heir: DynastyHeir): boolean {
  const m = asRecord((heir as unknown as { madchen?: unknown }).madchen);
  return m?.graduated === true;
}

function madchenBloodlustOf(heir: DynastyHeir): number {
  const m = asRecord((heir as unknown as { madchen?: unknown }).madchen);
  const raw = m?.bloodlust;
  return typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, Math.min(100, Math.round(raw))) : 0;
}

/**
 * Authored line from Chancellor Markus Vellus about the house's Junge(n),
 * state-driven by enrolment, shadow tier, sealed rites, Elite status, seizure,
 * and landed strikes. Returns null when no son is enrolled in the Concilium Umbrae.
 */
export function jungenVellusLine(campaign: CampaignState): string | null {
  const entries = enrolledJungen(campaign);
  if (entries.length === 0) return null;
  const lead = leadJunge(entries);
  const name = oneLine(lead.heir.name) || 'the boy';
  const rank = jungenRankLabel(lead.heir) ?? 'Junge';
  const seizure = latestSeizure(lead.heir);
  const strike = newestJungenStrike(campaign);
  if (seizure) {
    const target = oneLine(seizure.targetName);
    return `Markus Vellus lowers his voice: “${name} (${rank}) did not spare ${target}, and the shadow took its toll. A hand that is never seen still leaves its mark on the ledger.”`;
  }
  if (strike && strike.heirId === oneLine(lead.heir.id)) {
    return `Markus Vellus turns a page in his ledger: “${name} made the Forum whisper of ${strike.targetName}. A rumour backed by our boys becomes the city’s truth.”`;
  }
  if (rank.includes('Elite')) {
    return `Markus Vellus nods once: “${name} walks as ${rank}, Darkness ${lead.darkness}/100. The darkness is no longer a drill, my lord — it is his inheritance.”`;
  }
  const rites = sealedJungenRites(lead.heir).length;
  return `Markus Vellus keeps his eye on the east flank: “${name} stands on the Umbrae roll — ${rites}/${JUNGEN_RITE_ORDER.length} rites sealed, Darkness ${lead.darkness}/100. Teach him to break a man with a whisper before he raises a hand.”`;
}

/**
 * Authored line from Chancellor Markus Vellus about the house's Mädchen,
 * state-driven by enrolment, sealed bloods, drill cycles, Elite status, and
 * landed deeds. Returns null when no daughter is enrolled in the Atlantis Mädchen.
 */
export function madchenVellusLine(campaign: CampaignState): string | null {
  const daughters = enrolledMadchen(campaign);
  if (daughters.length === 0) return null;
  const lead = daughters.find(madchenGraduatedOf) ?? daughters[0];
  const name = oneLine(lead.name) || 'the girl';
  const bloods = madchenBloodRiteRecord(lead).completed;
  const drills = madchenDrillsOf(lead);
  const elite = madchenGraduatedOf(lead);
  const deed = newestMadchenDeed(campaign);
  if (deed && deed.heirId === oneLine(lead.id)) {
    return `Markus Vellus folds the dawn bulletin: “${deed.note} The sand took its blood, the city took her name, and the ledger now holds both.”`;
  }
  if (elite) {
    return `Markus Vellus smiles without warmth: “${name} stands as Mädchen · Elite — ${bloods}/4 bloods sealed, ${drills}/${MADCHEN_TRAINING_CYCLES} drills done. The school returns her as something the city cannot look away from.”`;
  }
  if (madchenQuietOpSuccess(lead) || bloods > 0) {
    return `Markus Vellus marks the yard roll: “${name} has tasted iron — ${bloods}/4 bloods sealed, ${drills}/${MADCHEN_TRAINING_CYCLES} drills, bloodlust ${madchenBloodlustOf(lead)}/100. She is learning to be chosen, and then to be feared.”`;
  }
  return `Markus Vellus watches the yard: “${name} walks the Atlantis Mädchen sand — ${bloods}/4 bloods, ${drills}/${MADCHEN_TRAINING_CYCLES} drills. The school takes her as she is and sharpens her into a blade.”`;
}

/**
 * Combined authored Vellus school observation for the world dossier (`entity_markus`),
 * covering both schools when a mixed house has enrolled both, or null when neither
 * school has an enrolled heir (so the caller keeps `campaign.markusBriefing`).
 */
export function vellusSchoolLine(campaign: CampaignState): string | null {
  const mLine = madchenVellusLine(campaign);
  const jLine = jungenVellusLine(campaign);
  if (mLine && jLine) return `${mLine} ${jLine}`;
  return mLine ?? jLine;
}

/**
 * Short school badge for an heir's world dossier subtitle/stats so the two
 * schools are immediately told apart: `Mädchen · Elite (4/4 Bloods · 4/4 Drills)`
 * vs `Junge · Elite (4/4 Rites · Darkness 60/100)`, or null for an unenrolled heir.
 */
export function heirSchoolDossierBadge(heir: DynastyHeir): string | null {
  if (!asRecord(heir)) return null;
  const parts: string[] = [];
  if (isEnrolledMadchen(heir)) {
    const label = madchenGraduatedOf(heir) ? 'Mädchen · Elite' : 'Mädchen';
    const bloods = madchenBloodRiteRecord(heir).completed;
    const drills = madchenDrillsOf(heir);
    parts.push(`${label} (${bloods}/4 Bloods · ${drills}/${MADCHEN_TRAINING_CYCLES} Drills)`);
  }
  if (isEnrolled(heir)) {
    const rank = jungenRankLabel(heir) ?? 'Junge';
    const rites = sealedJungenRites(heir).length;
    const darkness = displayDarkness(heirJungenDarkness(heir));
    const tier = jungenShadowTierLabel(darkness);
    parts.push(`${rank} (${rites}/${JUNGEN_RITE_ORDER.length} Rites · Darkness ${darkness}/100 · ${tier})`);
  }
  return parts.length > 0 ? parts.join(' · ') : null;
}

/**
 * School-aware description line for an heir's world dossier (`entity_heir_<id>`).
 * Tells Mädchen and Jungen apart by school, rank, rites/bloods and darkness/bloodlust,
 * or returns null when the heir is not enrolled in either school.
 */
export function heirSchoolDossierLine(heir: DynastyHeir): string | null {
  if (!asRecord(heir)) return null;
  const name = oneLine(heir.name) || 'This scion';
  const parts: string[] = [];
  if (isEnrolledMadchen(heir)) {
    const bloods = madchenBloodRiteRecord(heir).completed;
    const drills = madchenDrillsOf(heir);
    const bloodlust = madchenBloodlustOf(heir);
    const status = madchenGraduatedOf(heir) ? 'Mädchen · Elite of the yard' : 'enrolled in the Atlantis Mädchen';
    parts.push(
      `${name} is ${status} (${bloods}/4 bloods sealed, ${drills}/${MADCHEN_TRAINING_CYCLES} drills, bloodlust ${bloodlust}/100).`
    );
  }
  if (isEnrolled(heir)) {
    const rank = jungenRankLabel(heir) ?? 'Junge';
    const rites = sealedJungenRites(heir).length;
    const darkness = displayDarkness(heirJungenDarkness(heir));
    const tier = jungenShadowTierLabel(darkness);
    const brothers = brothersOf(heir);
    parts.push(
      `${name} walks with the Concilium Umbrae as ${rank} (${rites}/${JUNGEN_RITE_ORDER.length} rites sealed, Darkness ${darkness}/100 — ${tier}, Brothers ${brothers}/${JUNGEN_MAX_GANG}).`
    );
  }
  return parts.length > 0 ? parts.join(' ') : null;
}

/**
 * Convenience wrapper over `schoolReceiptForDeed` so both schools' landed-deed
 * paths can request their one printed receipt (including belief delta) from
 * `jungenStory` as well as directly from `schoolReceipts.ts`.
 */
export function schoolDeedReceipt(input: {
  school: 'madchen' | 'jungen';
  deed: SchoolReceiptDeed;
  landed?: boolean;
  cycle?: number | null;
  actorName?: string | null;
  targetName?: string | null;
  witness?: SchoolReceiptWitness | null;
  gang?: number | null;
  belief?: Partial<SchoolReceiptBelief> | null;
}): SchoolReceipt | null {
  return schoolReceiptForDeed(input);
}

/**
 * Wave 135 — the shadow ledger's line for the Forum: what the street's heat
 * billed and what the family psychiatrist's fee took, in the words the
 * Cycle Ledger Digest prints. Null when no ledger exists, when the ledger
 * belongs to another cycle, or when it holds nothing to announce.
 */
export function jungenLedgerActaLine(campaign: CampaignState): string | null {
  const ledger = campaign.jungenCycleLedger;
  if (!ledger || typeof ledger !== 'object') return null;
  const cycle = Number.isFinite(campaign.cycle) ? Math.floor(campaign.cycle) : 0;
  const ledgerCycle = Number.isFinite(ledger.cycle) ? Math.floor(ledger.cycle) : null;
  if (ledgerCycle === null || ledgerCycle !== cycle) return null;
  const parts: string[] = [];
  if (ledger.heat) parts.push(jungenHeatLedgerLine(ledger.heat));
  if (ledger.psychiatrist && ledger.psychiatrist.sessions > 0) {
    parts.push(jungenPsychiatristLedgerLine(ledger.psychiatrist));
  }
  if (parts.length === 0) return null;
  return parts.join(' ');
}

/** Wave 138 — the son behind the share line, so the face, the panel and the Acta line name the same son. */
export interface JungenLedgerShareSubject {
  heirId: string;
  name: string;
  charged: number;
  billed: number;
}

/**
 * Wave 137 — the shadow ledger has a name. The son who carries the heaviest
 * share of this cycle's bill is the largest charged share (then the largest
 * billed, then ledger order). Null when no ledger stands for this cycle or
 * no son carries a heat line.
 */
export function jungenLedgerShareSubject(campaign: CampaignState): JungenLedgerShareSubject | null {
  const ledger = campaign.jungenCycleLedger;
  if (!ledger || typeof ledger !== 'object') return null;
  const cycle = Number.isFinite(campaign.cycle) ? Math.floor(campaign.cycle) : 0;
  const ledgerCycle = Number.isFinite(ledger.cycle) ? Math.floor(ledger.cycle) : null;
  if (ledgerCycle === null || ledgerCycle !== cycle) return null;
  const sons = Array.isArray(ledger.sons) ? ledger.sons : [];
  let best: JungenLedgerSon | null = null;
  let bestCharged = -1;
  let bestBilled = -1;
  for (const son of sons) {
    const heat = son?.heat;
    if (!heat) continue;
    const charged = Number.isFinite(heat.charged) ? Math.max(0, Math.floor(heat.charged)) : 0;
    const billed = Number.isFinite(heat.billed) ? Math.max(0, Math.floor(heat.billed)) : 0;
    if (charged > bestCharged || (charged === bestCharged && billed > bestBilled)) {
      best = son;
      bestCharged = charged;
      bestBilled = billed;
    }
  }
  if (!best) return null;
  const named = campaign.dynasty?.heirs?.find((h) => h?.id === best!.heirId);
  const name = named && typeof named.name === 'string' && named.name.trim().length > 0 ? named.name.trim() : best.heirId;
  return { heirId: best.heirId, name, charged: bestCharged, billed: bestBilled };
}

export function jungenLedgerShareLine(campaign: CampaignState): string | null {
  const share = jungenLedgerShareSubject(campaign);
  if (!share) return null;
  return `The heaviest share of the shadow's bill: ${share.name} — ${share.charged} DA charged of ${share.billed} DA billed.`;
}

/**
 * Wave 138 — the heaviest shareholder in a face-sized voice for the bronze
 * Acta Diurna: `HEAVIEST SHARE — Octavius: 60 DA charged of 60 DA`.
 * The same chooser as jungenLedgerShareLine; null when no share is named.
 */
export function jungenLedgerShareFaceLine(campaign: CampaignState): string | null {
  const share = jungenLedgerShareSubject(campaign);
  if (!share) return null;
  return `HEAVIEST SHARE — ${share.name}: ${share.charged} DA charged of ${share.billed} DA`;
}

/**
 * Pure lore + live-ledger helpers for the Chancery of the Veil — Markus
 * Vellus's shadow chancery, behind the palace's west stair.
 *
 * No DOM, no Three.js, no save writes. The ledger reads the real campaign
 * state: `currentOfficeId` lights one of the 22 Cursus Honorum seats,
 * `damnatio[]` fills the chiselled plaques of the Lacuna wall / Witness Chain,
 * and `markusBriefing` (plus `markusTakeover` / `markusDispleasure`) gives the
 * desk its current voice. Imported JSON is untrusted, so every missing or
 * corrupt field degrades to a labelled blank instead of NaN.
 */
import { DOCTRINAL_OFFICES, getOfficeDef, isDoctrinalOfficeId } from './polityEngine';
import type { CampaignState, DoctrinalOfficeId } from './types';

export const CHANCERY_NAME = 'Chancery of the Veil';
export const CHANCERY_LANDMARK_LABEL = 'Chancery of the Veil · Cursus Honorum';
export const CHANCERY_MARKUS_NAME = 'Markus Vellus';
export const CHANCERY_SCRIBE_NAME = 'The Margin';
export const CHANCERY_CATEGORY = 'Shadow Chancery';
export const CHANCERY_ACTION_LABEL = 'Open the Civic Dossier';

/**
 * World XZ of the rear-west court. The lore's suggested (-4.8, -3.0) cannot
 * hold a 3.4 × 2.4 footprint: the palace acropolis plinth is x[-3.8, 3.8] ×
 * z[-8.6, -2.4] and the Basilica nave floor is an r = 5.0 disc at
 * (-10.2, -3.5) whose east edge is x ≈ -5.2 there — a gap of only ~1.4 m.
 * The court therefore sits unrotated at the palace's rear-west corner, 0.5 m
 * clear of the acropolis, 0.77 m clear of the Basilica floor and 2.9 m clear
 * of the north bridge, ≥ 0.86 m inside the walk mask. Pinned by
 * chanceryStory.test.ts.
 */
export const CHANCERY_SITE = {
  x: -6.0,
  z: -9.9,
  width: 3.4,
  depth: 2.4,
} as const;

/** The court's ground footprint (world XZ; the open front faces +z / south). */
export const CHANCERY_FOOTPRINT = {
  minX: CHANCERY_SITE.x - CHANCERY_SITE.width / 2,
  maxX: CHANCERY_SITE.x + CHANCERY_SITE.width / 2,
  minZ: CHANCERY_SITE.z - CHANCERY_SITE.depth / 2,
  maxZ: CHANCERY_SITE.z + CHANCERY_SITE.depth / 2,
} as const;

/** Local XZ offset of Markus's desk seat (world ≈ -5.98, -10.34). */
export const CHANCERY_MARKUS_OFFSET = { x: 0.02, z: -0.44 } as const;

/** Local XZ offset of The Margin's scribe slot (world ≈ -4.84, -9.32). */
export const CHANCERY_SCRIBE_OFFSET = { x: 1.16, z: 0.58 } as const;

/** Proximity radius around the court centre (reserved for a future cue). */
export const CHANCERY_INTERACT_RADIUS = 4.2;

/** The Cursus Honorum wall carries every doctrinal office — all 22 seats. */
export const CHANCERY_SEAT_COUNT = 22;
/** The Lacuna wall carries twelve blank / chiselled plaques (lore §I). */
export const CHANCERY_LACUNA_PLAQUES = 12;
/** The dossier ledger renders at most six lines (5 always, +1 briefing). */
export const CHANCERY_LINE_CAP = 6;

/** The two Storyteller-owned Markus quotes the wall and the dossier keep. */
export const CHANCERY_QUOTES = [
  'The dead may advise the living. They may never rule them.',
  'The Imperium does not forget — it refiles.',
] as const;

type LooseRecord = Record<string, unknown>;

function asRecord(value: unknown): LooseRecord | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as LooseRecord)
    : null;
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function boundedInt(value: unknown, min: number, max: number, fallback: number): number {
  return Math.max(min, Math.min(max, Math.round(finiteNumber(value, fallback))));
}

function oneLine(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function truncate(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, Math.max(1, maxLength - 1)).trimEnd()}…`;
}

/** Stable 1-based seat index (1..22) of every doctrinal office on the wall. */
const SEAT_BY_OFFICE = new Map<DoctrinalOfficeId, number>(
  [...DOCTRINAL_OFFICES]
    .map((office, index) => ({ office, index }))
    .sort((a, b) => a.office.rank - b.office.rank || a.index - b.index)
    .map((entry, seat) => [entry.office.id, seat + 1] as const),
);

/** The 22 seats in Cursus order: tier 0 first, the Imperator last. */
export const CURSUS_HONORUM_ORDER: readonly DoctrinalOfficeId[] = [...SEAT_BY_OFFICE.entries()]
  .sort((a, b) => a[1] - b[1])
  .map(([officeId]) => officeId);

export interface CursusSeatView {
  /** 1-based seat on the wall (1..22), the number the lit plaque carries. */
  rank: number;
  officeId: DoctrinalOfficeId;
  title: string;
  latinTitle: string;
  /** Doctrinal tier from the office definition (0..7). */
  tier: number;
  /** True only for the office the sovereign currently holds. */
  lit: boolean;
}

/** Read the held office safely from untrusted state (never throws, never NaN). */
export function chanceryOfficeId(campaign: CampaignState): DoctrinalOfficeId {
  const raw = (campaign as unknown as LooseRecord | null | undefined)?.currentOfficeId;
  return isDoctrinalOfficeId(raw) ? raw : 'aspirans';
}

/** All 22 Cursus Honorum seats in ladder order, exactly one lit. */
export function cursusHonorumSeats(officeId: DoctrinalOfficeId): CursusSeatView[] {
  const held = isDoctrinalOfficeId(officeId) ? officeId : 'aspirans';
  return CURSUS_HONORUM_ORDER.map((id, index) => {
    const def = getOfficeDef(id);
    return {
      rank: index + 1,
      officeId: id,
      title: def.title,
      latinTitle: def.latinTitle,
      tier: def.rank,
      lit: id === held,
    };
  });
}

export interface ChanceryLacunaView {
  /** Plaques on the Lacuna wall (12). */
  plaqueCount: number;
  /** Plaques that carry a chiselled name (capped at 12). */
  chiselled: number;
  /** Plaques left blank (12 − chiselled). */
  blank: number;
  /** Valid Witness Chain records (capped at 12). */
  records: number;
  /** Records the chain has already surfaced. */
  exposed: number;
  /** Records still due to surface on a later cycle. */
  pending: number;
  /** Records sealed under State Control (exposesOnCycle 0). */
  shielded: number;
  /** Newest non-empty deterministic witness seal, '' when the chain is silent. */
  witnessHash: string;
  /** True when at least one chiselled plaque / witness record exists. */
  hasWitness: boolean;
}

/**
 * Read `campaign.damnatio` into the Lacuna wall's display-safe ledger.
 * Unknown records, wrong types and out-of-band values are ignored/clamped.
 */
export function chanceryLacuna(campaign: CampaignState): ChanceryLacunaView {
  const raw = campaign as unknown as LooseRecord | null | undefined;
  const list = Array.isArray(raw?.damnatio) ? (raw!.damnatio as unknown[]) : [];
  const records = list
    .map(asRecord)
    .filter(
      (record): record is LooseRecord =>
        record !== null &&
        typeof record.targetFactionId === 'string' &&
        typeof record.targetName === 'string',
    )
    .slice(0, CHANCERY_LACUNA_PLAQUES);

  let exposed = 0;
  let pending = 0;
  let shielded = 0;
  for (const record of records) {
    if (record.exposed === true) exposed += 1;
    else if (finiteNumber(record.exposesOnCycle, 0) > 0) pending += 1;
    else shielded += 1;
  }

  const chiselled = records.length;
  const witnessHash = records.length > 0 ? oneLine(records[0].witnessHash) : '';

  return {
    plaqueCount: CHANCERY_LACUNA_PLAQUES,
    chiselled,
    blank: CHANCERY_LACUNA_PLAQUES - chiselled,
    records: records.length,
    exposed,
    pending,
    shielded,
    witnessHash,
    hasWitness: chiselled > 0,
  };
}

/**
 * The current markusBriefing, collapsed to one line and clipped on a word
 * boundary for the dossier block. Empty / corrupt values read as ''.
 */
export function markusBriefingExcerpt(campaign: CampaignState, maxLength = 168): string {
  const text = oneLine((campaign as unknown as LooseRecord | null | undefined)?.markusBriefing);
  if (!text) return '';
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, Math.max(1, maxLength - 1));
  const lastSpace = cut.lastIndexOf(' ');
  const head = lastSpace > Math.floor(maxLength * 0.55) ? cut.slice(0, lastSpace) : cut;
  return `${head.replace(/[\s,;:—–-]+$/, '')}…`;
}

/** Prerequisite office titles from the first seat up to the held office. */
function chainTitles(officeId: DoctrinalOfficeId): string[] {
  const chain: DoctrinalOfficeId[] = [];
  const seen = new Set<DoctrinalOfficeId>();
  let cursor: DoctrinalOfficeId | undefined = officeId;
  while (cursor && !seen.has(cursor) && chain.length < CHANCERY_SEAT_COUNT) {
    seen.add(cursor);
    chain.unshift(cursor);
    cursor = getOfficeDef(cursor).requirements.requiresOfficeId;
  }
  return chain.map((id) => getOfficeDef(id).title);
}

/** Valid `unlockedOfficeIds` + the held office, capped to the 22 seats. */
function unlockedSeatCount(campaign: CampaignState, held: DoctrinalOfficeId): number {
  const raw = (campaign as unknown as LooseRecord | null | undefined)?.unlockedOfficeIds;
  const ids = new Set<DoctrinalOfficeId>();
  if (Array.isArray(raw)) {
    for (const value of raw) {
      if (isDoctrinalOfficeId(value)) ids.add(value);
    }
  }
  ids.add(held);
  return Math.max(1, Math.min(CHANCERY_SEAT_COUNT, ids.size));
}

export interface ChanceryLedger {
  officeId: DoctrinalOfficeId;
  officeTitle: string;
  latinTitle: string;
  /** 1-based rank of the lit seat on the 22-slot wall. */
  seat: number;
  seats: number;
  /** Doctrinal tier of the held office (0..7). */
  tier: number;
  /** Titles of the prerequisite chain, from the first seat to the held office. */
  chain: string[];
  /** Seats opened on the wall (valid unlockedOfficeIds + the held office). */
  unlockedSeats: number;
  lacuna: ChanceryLacunaView;
  /** Clipped current markusBriefing ('' when the desk is silent). */
  briefing: string;
  /** True once Markus has taken over as sole adviser. */
  takeover: boolean;
  /** Chancery displeasure with the sovereign, 0–100. */
  displeasure: number;
}

/** One display-safe snapshot of everything the Chancery reads from state. */
export function chanceryLedger(campaign: CampaignState): ChanceryLedger {
  const officeId = chanceryOfficeId(campaign);
  const def = getOfficeDef(officeId);
  const raw = campaign as unknown as LooseRecord | null | undefined;
  const attention = asRecord(raw?.markusAttention);
  return {
    officeId,
    officeTitle: def.title,
    latinTitle: def.latinTitle,
    seat: SEAT_BY_OFFICE.get(officeId) ?? 1,
    seats: CHANCERY_SEAT_COUNT,
    tier: def.rank,
    chain: chainTitles(officeId),
    unlockedSeats: unlockedSeatCount(campaign, officeId),
    lacuna: chanceryLacuna(campaign),
    briefing: markusBriefingExcerpt(campaign),
    takeover: Boolean(attention?.takenOver) || Boolean(raw?.markusTakeover),
    displeasure: boundedInt(raw?.markusDispleasure, 0, 100, 0),
  };
}

export type ChanceryLineId =
  | 'cursus'
  | 'legitimacy'
  | 'lacuna'
  | 'markus'
  | 'briefing'
  | 'door';

export interface ChanceryLine {
  id: ChanceryLineId;
  kind: ChanceryLineId;
  text: string;
}

function cursusLine(ledger: ChanceryLedger): string {
  return `Cursus Honorum — ${ledger.seats} seats · ${ledger.officeTitle} lit at rank ${ledger.seat} of ${ledger.seats} · tier ${ledger.tier}`;
}

function legitimacyLine(ledger: ChanceryLedger): string {
  const chain = ledger.chain.length > 0 ? ledger.chain.join(' → ') : ledger.officeTitle;
  const seat = ledger.chain.length > 1 ? chain : `${chain}, the first seat`;
  return `Chain of title — ${seat} · held by appointment, audit and decree; withdrawn only by the Chancery or the Throne`;
}

function lacunaLine(ledger: ChanceryLedger): string {
  const l = ledger.lacuna;
  const wall = `Lacuna wall — ${l.plaqueCount} plaques · ${l.chiselled} chiselled, ${l.blank} blank`;
  if (l.records === 0) return `${wall} · the Witness Chain is silent`;
  const newest = l.witnessHash ? ` · newest ${truncate(l.witnessHash, 38)}` : '';
  return (
    `${wall} · Witness Chain: ${l.records} ${l.records === 1 ? 'record' : 'records'} ` +
    `(${l.exposed} surfaced, ${l.pending} pending, ${l.shielded} sealed)${newest}`
  );
}

function markusLine(): string {
  return `Markus Vellus — “${CHANCERY_QUOTES[0]}” “${CHANCERY_QUOTES[1]}”`;
}

function doorLine(ledger: ChanceryLedger): string {
  return ledger.takeover
    ? 'The door has no handle — the brass ledger-knocker answers only the Chancellor, and the Chancellor now sits behind the desk.'
    : 'The door has no handle — the brass ledger-knocker answers only a name already written in the ledger.';
}

/**
 * The dossier ledger: five always-live lines (Cursus Honorum, chain of title,
 * Lacuna wall, Markus's two quotes, the handle-less door) plus the current
 * markusBriefing when the desk has one — never more than six.
 */
export function chanceryDossierLines(campaign: CampaignState): ChanceryLine[] {
  const ledger = chanceryLedger(campaign);
  const lines: ChanceryLine[] = [
    { id: 'cursus', kind: 'cursus', text: cursusLine(ledger) },
    { id: 'legitimacy', kind: 'legitimacy', text: legitimacyLine(ledger) },
    { id: 'lacuna', kind: 'lacuna', text: lacunaLine(ledger) },
    { id: 'markus', kind: 'markus', text: markusLine() },
  ];
  if (ledger.briefing) {
    lines.push({ id: 'briefing', kind: 'briefing', text: `Desk briefing — ${ledger.briefing}` });
  }
  lines.push({ id: 'door', kind: 'door', text: doorLine(ledger) });
  return lines.slice(0, CHANCERY_LINE_CAP);
}

/** Hall dossier copy: the door, the two walls, the desk and the live state. */
export function chanceryBlurb(campaign: CampaignState): string {
  const l = chanceryLedger(campaign);
  const lacuna = l.lacuna;
  const chain =
    lacuna.records === 0
      ? 'The Witness Chain is silent.'
      : `The Witness Chain holds ${lacuna.records} ${lacuna.records === 1 ? 'record' : 'records'}: ${lacuna.exposed} surfaced, ${lacuna.pending} pending, ${lacuna.shielded} sealed.`;
  return (
    'A low black-basalt door with no handle, set behind the palace’s west stair; the brass ledger-knocker is the only knock it answers. ' +
    `Inside: the Cursus Honorum wall (${l.seats} brass seats, ${l.officeTitle} lit at rank ${l.seat}), ` +
    `the Lacuna wall (${lacuna.plaqueCount} plaques, ${lacuna.chiselled} chiselled, ${lacuna.blank} blank) beneath one cyan witness strip, ` +
    'and a desk with an open ledger and a glowing map. ' +
    `Markus Vellus works the Veil from behind the desk; The Margin keeps the lacuna. ${chain}`
  );
}

/** Markus dossier copy: the real ruler at the desk, with his current brief. */
export function chanceryMarkusBlurb(campaign: CampaignState): string {
  const l = chanceryLedger(campaign);
  const brief = l.briefing
    ? ` Latest briefing: ${l.briefing}`
    : ' The desk is quiet — no new briefing this cycle.';
  return (
    'Markus Vellus — the Veil’s Hand and shadow chancellor — holds the real seat of Atlantis ' +
    'at a desk the palace plan does not show. From the Chancery he keeps the ' +
    `${l.seats} seats of the Cursus Honorum in view (${l.officeTitle} lit at rank ${l.seat}) ` +
    `and answers only to the Witness Chain. “${CHANCERY_QUOTES[0]}” “${CHANCERY_QUOTES[1]}”${brief}`
  );
}

/** The Margin dossier copy: the silent scribe of the Lacuna wall. */
export function chanceryScribeBlurb(campaign: CampaignState): string {
  const l = chanceryLedger(campaign);
  const lacuna = l.lacuna;
  const wall =
    lacuna.records === 0
      ? 'All twelve plaques are still blank and the cyan witness strip is dark; the chain has nothing yet to hide.'
      : `Of the twelve plaques, ${lacuna.chiselled} ${lacuna.chiselled === 1 ? 'bears' : 'bear'} a chiselled name and ${lacuna.blank} remain blank; the cyan witness strip is lit.`;
  return (
    'Hooded, ink-stained and silent, The Margin writes the lacuna and never reads it aloud. ' +
    `${wall} The scribe keeps the Witness Chain’s one cyan strip and the ledger’s clean hand.`
  );
}

/** One-line dossier stat bar for the hall. */
export function chanceryStatsLine(campaign: CampaignState): string {
  const l = chanceryLedger(campaign);
  return (
    `Cursus Honorum ${l.seats} seats · ${l.officeTitle} lit at rank ${l.seat} · ` +
    `Lacuna ${l.lacuna.chiselled}/${l.lacuna.plaqueCount} chiselled · ` +
    `Witness Chain ${l.lacuna.records} ${l.lacuna.records === 1 ? 'record' : 'records'} · ` +
    `${l.unlockedSeats}/${l.seats} seats opened`
  );
}

/** One-line dossier stat bar for Markus Vellus. */
export function chanceryMarkusStatsLine(campaign: CampaignState): string {
  const l = chanceryLedger(campaign);
  return (
    `The Veil’s Hand · ${l.officeTitle} lit at rank ${l.seat} of ${l.seats} · ` +
    `Chancery displeasure ${l.displeasure}/100 · Witness Chain ${l.lacuna.records} ` +
    `${l.lacuna.records === 1 ? 'record' : 'records'}`
  );
}

/** One-line dossier stat bar for The Margin. */
export function chanceryScribeStatsLine(campaign: CampaignState): string {
  const l = chanceryLedger(campaign);
  return (
    `Scribe of the Lacuna · ${l.lacuna.plaqueCount} plaques · ${l.lacuna.chiselled} chiselled · ` +
    `Witness Chain ${l.lacuna.records} ${l.lacuna.records === 1 ? 'record' : 'records'} · ` +
    `witness strip ${l.lacuna.hasWitness ? 'lit' : 'dark'}`
  );
}

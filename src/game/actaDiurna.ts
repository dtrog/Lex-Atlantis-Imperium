/**
 * Acta Diurna — the Forum's bronze notice board and its crier.
 *
 * A pure, read-only view model of what the living city already knows:
 *   - its temper (`cityMoodLine`),
 *   - the war it is paying for (`cityWarFooting().line`),
 *   - the newest usable act of `polityChronicle` (headline + cycle),
*   - the newest pending `livingWorld.dispatches` (title + actorName only).
 *   - the whisper raised by the newest landed Concilium Umbrae strike
 *     (`jungenStory.newestJungenStrike`) — a failed roll adds no line.
 *
 * No state is written, no LLM is called, no clock or dice are read: the same
 * campaign always produces the same board. Imported saves are untrusted, so
 * missing or corrupt entries are skipped in favour of the next usable one and
 * every empty source falls back to authored copy that never prints
 * `undefined`, `null` or `NaN`.
 *
 * Wave 96 (W2-PROP-04): `verdictActa` authors the one-line act that carries an
 * amphitheatre verdict to the Forum. It is pure authored copy — the board
 * still only reads `polityChronicle`; it never writes one.
 *
 * The board may omit; it may not invent a war or an event. It never prints a
 * dispatch `body`, response or hidden outcome — only the title and the actor
 * who set it.
 */
import { cityMoodLine, cityWarFooting } from './cityChronicle';
import {
  jungenActaFaceFor,
  jungenActaWhisper,
  jungenLedgerActaLine,
  jungenLedgerShareLine,
  jungenLedgerShareFaceLine,
  madchenActaLine,
  newestJungenStrike,
  type JungenLandedStrike,
} from './jungenStory';
import { verdictBeliefLine } from './propagandaEngine';
import type { CampaignState } from './types';

export const ACTA_DIURNA_ENTITY_ID = 'entity_acta_diurna';
export const ACTA_DIURNA_NAME = 'Acta Diurna';
export const ACTA_DIURNA_SUBTITLE = 'Forum · Posted Acts of the City';
export const ACTA_DIURNA_CATEGORY = 'Forum Gazette';

/** Longest headline the board prints, including the trailing ellipsis. */
export const ACTA_DIURNA_HEADLINE_MAX = 140;

/** Authored copy when the chronicle has no usable act to post. */
export const ACTA_DIURNA_NO_CHRONICLE_LINE =
  'No act is posted to the Acta this cycle; the chronicle is silent.';
/** Authored copy when no dispatch is pending. */
export const ACTA_DIURNA_NO_DISPATCH_LINE = 'No dispatch waits upon the city’s answer.';

/**
 * World XZ of the notice board on the Forum's south promenade (walk mask:
 * centre (0, 1), radius 15.2). The slab is 2.2 × 0.5 m; the view turns its
 * reading face north (−z) into the open Forum, since the Marble court's
 * columbarium wall stands ~1.1 m to the south. Pinned by actaDiurna.test.ts:
 * every sampled point stays inside the walk mask with margin, and the slab
 * clears the three civic posts, the Chancery, the Aetherium, the Marble court
 * and the arena bowl.
 */
export const ACTA_DIURNA_SITE = {
  x: 2.9,
  z: 8.95,
  width: 2.2,
  depth: 0.5,
} as const;

/** The board's ground footprint (world XZ). */
export const ACTA_DIURNA_FOOTPRINT = {
  minX: ACTA_DIURNA_SITE.x - ACTA_DIURNA_SITE.width / 2,
  maxX: ACTA_DIURNA_SITE.x + ACTA_DIURNA_SITE.width / 2,
  minZ: ACTA_DIURNA_SITE.z - ACTA_DIURNA_SITE.depth / 2,
  maxZ: ACTA_DIURNA_SITE.z + ACTA_DIURNA_SITE.depth / 2,
} as const;

export interface ActaDiurnaChronicle {
  /** Cycle stamped on the posted act, or null when the entry carried none. */
  cycle: number | null;
  /** The headline as printed (whitespace-normalised and clipped). */
  headline: string;
  /** True when the headline was clipped to fit the board. */
  clipped: boolean;
}

export interface ActaDiurnaDispatch {
  /** Only the title and the actor are ever published. */
  title: string;
  actorName: string;
  cycle: number | null;
}

export interface ActaDiurnaBoard {
  /** `cityMoodLine(campaign)` — verbatim, never abbreviated. */
  moodLine: string;
  /** `cityWarFooting(campaign).line` — verbatim, never abbreviated. */
  warLine: string;
  /** Number of powers in Hostile War, as `cityWarFooting` counts them. */
  warCount: number;
  /** The newest usable act of the chronicle, or null when none is posted. */
  chronicle: ActaDiurnaChronicle | null;
  /** Headline line as printed (or the authored fallback). */
  chronicleLine: string;
  /** The newest pending dispatch, or null when none waits. */
  dispatch: ActaDiurnaDispatch | null;
  /** Dispatch line as printed (or the authored fallback). */
  dispatchLine: string;
  /** Dossier stat line: `Forum bulletin · Hostile War: N`. */
  statsLine: string;
  /** The newest landed Jungen whisper, or null when none has landed. */
  jungenWhisper: string | null;
  /** The newest landed Mädchen deed line, or null when none has landed. */
  madchenLine: string | null;
  /** Wave 135 — the shadow ledger's line for the cycle now open, or null. */
  jungenLedgerLine: string | null;
  /** Wave 137 — the heaviest shareholder named by the same ledger, or null. */
  jungenShareLine: string | null;
  /**
   * The posted lines, in order: mood, war, chronicle, dispatch — then the
   * Jungen whisper and/or Mädchen line when a school deed has landed, then
   * the shadow ledger's line for this cycle when one stands.
   */
  lines: string[];
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' ? (value as Record<string, unknown>) : null;
}

/** Collapse whitespace and drop anything that is not a non-empty string. */
function oneLine(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function finiteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export interface ActaHeadlineClip {
  text: string;
  clipped: boolean;
}

/**
 * Clip a headline to `max` characters at a word boundary, ending with `…`.
 * Text that already fits is returned with whitespace normalised. A headline
 * with no space inside the limit is cut hard so the result still fits and
 * still ends with the ellipsis.
 */
export function clipActaHeadline(
  text: string,
  max: number = ACTA_DIURNA_HEADLINE_MAX,
): ActaHeadlineClip {
  const limit = Math.max(2, Math.trunc(max));
  const normalised = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '';
  if (normalised.length <= limit) return { text: normalised, clipped: false };

  // Reserve one code unit for the ellipsis; cut back to the last whole word.
  const room = limit - 1;
  const head = normalised.slice(0, room);
  const space = head.lastIndexOf(' ');
  let cut = space > 0 ? head.slice(0, space) : head;
  // A dangling comma, colon or dash before the ellipsis would read as a typo.
  cut = cut.replace(/[\s,;:.–—-]+$/u, '');
  if (!cut) cut = head;
  return { text: `${cut}…`, clipped: true };
}

/** Input names for the act that follows an arena verdict; both are optional. */
export interface VerdictActaInput {
  /** The sovereign's fighter / the hand that gave the thumb. */
  fighter?: string | null;
  /** The fallen, spared or mocked opponent the headline must name. */
  victim?: string | null;
  /** Optional: the prop the victim was made to wear (humiliate only). */
  propLabel?: string | null;
  /** Optional: further fallen opponents beyond the named victim. */
  others?: number | null;
}

/** Authored fallback when a malformed outcome carries no victim name. */
export const VERDICT_ACTA_UNKNOWN_VICTIM = 'the fallen opponent';

/**
 * Wave 96 (W2-PROP-04) — the Acta Diurna act that follows an arena verdict.
 *
 * Pure and total: an unknown or absent verdict returns null and authors
 * nothing. For `slay`, `spare` and `humiliate` it returns one headline in the
 * board's voice — distinct wording per verdict, always naming the victim,
 * never longer than ACTA_DIURNA_HEADLINE_MAX (140, trailing ellipsis
 * included). Missing or corrupt names fall back to authored copy so the
 * headline never prints `undefined`, `null` or `NaN`.
 */
export function verdictActa(verdict: unknown, input?: VerdictActaInput | null): string | null {
  if (verdict !== 'slay' && verdict !== 'spare' && verdict !== 'humiliate') return null;
  const victimRaw = oneLine(input?.victim);
  // Keep the victim name short enough that clipping can never cut it out of
  // the finished headline (prefixes are at most 17 code units). A single very
  // long name is cut from its tail, not at its first space, so the victim is
  // still recognisable ("Maximus…" rather than just the first word).
  const victim = victimRaw
    ? victimRaw.length <= 60
      ? victimRaw
      : `${victimRaw.slice(0, 59).trimEnd()}…`
    : VERDICT_ACTA_UNKNOWN_VICTIM;
  const fighter = oneLine(input?.fighter);
  const forFighter = fighter ? ` for ${fighter}` : '';
  let headline: string;
  if (verdict === 'slay') {
    headline = `The arena claims ${victim} — the crowd bays${forFighter}`;
  } else if (verdict === 'spare') {
    headline = `The sands spare ${victim} — the thumbs turn up${forFighter}`;
  } else {
    const prop = oneLine(input?.propLabel);
    const others = typeof input?.others === 'number' && Number.isFinite(input.others)
      ? Math.max(0, Math.trunc(input.others))
      : 0;
    const more = others > 0 ? ` (+${others} more)` : '';
    headline = `The sands mock ${victim}${prop ? ` as ${prop}` : ''}${more} — the crowd howls${forFighter}`;
  }
  return clipActaHeadline(headline, ACTA_DIURNA_HEADLINE_MAX).text;
}

/**
 * Wave 99 (exploits lane) — the Acta face line that follows an arena verdict.
 *
 * The 140-character chronicle headline cannot be read on the 1.9 m bronze
 * face; `verdictActaFace` authors a short, distinct act per verdict that fits
 * the face's headline budget (ACTA_VERDICT_ACT_MAX = 44 code units, so the
 * whole `CYCLE n — “…”` line stays within ACTA_FACE_LINE_MAX = 56).
 *
 * Wave 102 (W2-PROP-101A) — the bronze face never prints a fragment of a
 * victim's name. It prints the whole name once, or it prints none of it:
 *   1. prefix + whole name + tail   (e.g. `The sands spare Brutus — the thumbs turn up`)
 *   2. prefix + whole name          (the tail is the first thing dropped; the name
 *                                    is never cut — e.g. `The sands spare Decimus Varro`)
 *   3. a verdict-distinct sentence that shares no word with the name, when even
 *      the whole name cannot fit (e.g. `The arena claims a life`)
 * No ellipsis is ever used. An unknown verdict, or a budget too small even for
 * a generic act, returns null so the caller keeps its ordinary clipped act.
 */
export const ACTA_VERDICT_ACT_MAX = 44;

export type VerdictActVerdict = 'slay' | 'spare' | 'humiliate';

const VERDICT_FACE_PREFIX: Readonly<Record<VerdictActVerdict, string>> = {
  slay: 'The arena claims ',
  spare: 'The sands spare ',
  humiliate: 'The sands mock ',
};

const VERDICT_FACE_TAIL: Readonly<Record<VerdictActVerdict, string>> = {
  slay: '',
  spare: ' — the thumbs turn up',
  humiliate: ' — the crowd howls',
};

/** Short face-only fallback when the authored long fallback cannot fit. */
const VERDICT_FACE_SHORT_VICTIM = 'the foe';

/**
 * Whole acts used only when the whole victim name cannot fit the face. They are
 * tried in order; the first whose words do not occur in the victim's name wins,
 * so the face carries no part of a long name (not a lone first name, not a
 * stray word shared with it). Each is short enough for the default budget.
 */
const VERDICT_FACE_FALLBACKS: Readonly<Record<VerdictActVerdict, readonly string[]>> = {
  slay: [
    'Death takes its due',
    'Another falls today',
    'A grave is owed',
    'Doom has spoken',
    'Blood answers blood',
    'A life is ended',
  ],
  spare: [
    'Mercy prevails',
    'Clemency wins today',
    'A life is granted',
    'Grace answers',
    'Pardon is given',
    'A reprieve is spoken',
  ],
  humiliate: [
    'Laughter rings out',
    'Mockery reigns',
    'Jests are served',
    'Ridicule prevails',
    'Mirth bursts forth',
    'A jeer is answered',
  ],
};

function nameWords(name: string): string[] {
  return name
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length >= 2);
}

/** True when the candidate sentence borrows no word of the victim's name. */
function avoidsVictimName(candidate: string, name: string): boolean {
  const lower = candidate.toLowerCase();
  const own = new Set(lower.split(/[^\p{L}\p{N}]+/u).filter(Boolean));
  return nameWords(name).every((word) => !own.has(word) && (word.length < 4 || !lower.includes(word)));
}

/** A generic whole act for this verdict that fits `limit` and names no part of the victim. */
function verdictFaceFallback(verdict: VerdictActVerdict, name: string, limit: number): string | null {
  for (const candidate of VERDICT_FACE_FALLBACKS[verdict]) {
    if (candidate.length <= limit && avoidsVictimName(candidate, name)) return candidate;
  }
  return null;
}

export function verdictActaFace(
  verdict: unknown,
  input?: VerdictActaInput | null,
  maxAct: number = ACTA_VERDICT_ACT_MAX,
): string | null {
  if (verdict !== 'slay' && verdict !== 'spare' && verdict !== 'humiliate') return null;
  const limit = Math.trunc(Number(maxAct));
  if (!Number.isFinite(limit)) return null;
  const prefix = VERDICT_FACE_PREFIX[verdict];
  const tail = VERDICT_FACE_TAIL[verdict];
  const rawName = oneLine(input?.victim);
  if (!rawName) {
    const fallback = limit - prefix.length >= VERDICT_ACTA_UNKNOWN_VICTIM.length ? VERDICT_ACTA_UNKNOWN_VICTIM : VERDICT_FACE_SHORT_VICTIM;
    if (limit - prefix.length < fallback.length) return null;
    return `${prefix}${fallback}`;
  }
  // 1. Whole name with the verdict's tail, when it all fits.
  const full = `${prefix}${rawName}${tail}`;
  if (full.length <= limit) return full;
  // 2. Whole name without the tail — the name is never split.
  const bare = `${prefix}${rawName}`;
  if (bare.length <= limit) return bare;
  // 3. No part of the name at all.
  return verdictFaceFallback(verdict, rawName, limit);
}

/** The verdict carried by an `arena_verdict_*` chronicle id, or null. */
export function verdictFromActId(id: unknown): VerdictActVerdict | null {
  if (typeof id !== 'string' || !id.startsWith('arena_verdict_')) return null;
  const token = id.slice(id.lastIndexOf('_') + 1);
  return token === 'slay' || token === 'spare' || token === 'humiliate' ? token : null;
}

/** Best-effort victim name recovered from the long chronicle verdict act. */
function verdictVictimFromActHeadline(verdict: VerdictActVerdict, headline: string): string | null {
  let rest = '';
  if (verdict === 'slay') {
    const prefix = 'The arena claims ';
    if (!headline.startsWith(prefix)) return null;
    rest = headline.slice(prefix.length);
    const tailAt = rest.indexOf(' — the crowd bays');
    if (tailAt >= 0) rest = rest.slice(0, tailAt);
  } else if (verdict === 'spare') {
    const prefix = 'The sands spare ';
    if (!headline.startsWith(prefix)) return null;
    rest = headline.slice(prefix.length);
    const tailAt = rest.indexOf(' — the thumbs turn up');
    if (tailAt >= 0) rest = rest.slice(0, tailAt);
  } else {
    const prefix = 'The sands mock ';
    if (!headline.startsWith(prefix)) return null;
    rest = headline.slice(prefix.length);
    const tailAt = rest.indexOf(' — the crowd howls');
    if (tailAt < 0) return null;
    rest = rest.slice(0, tailAt).replace(/ \(\+\d+ more\)$/u, '').replace(/ as .*$/u, '');
  }
  const victim = oneLine(rest);
  return victim || null;
}

/** The face-fitting verdict act for the newest chronicle entry, when it is one. */
function verdictFaceHeadline(campaign: CampaignState, budget: number): string | null {
  const source = newestActaSource(campaign);
  if (!source) return null;
  const strike = newestJungenStrike(campaign);
  if (strike && whisperIsNewerThanSource(source, strike)) return null;
  const verdict = verdictFromActId(source.entry.id);
  if (!verdict) return null;
  const victim = verdictVictimFromActHeadline(verdict, source.rawHeadline);
  return verdictActaFace(verdict, { victim }, budget);
}

/** The short bronze-face charge when a landed Jungen whisper leads the board. */
function whisperFaceHeadline(campaign: CampaignState, budget: number): string | null {
  const strike = newestJungenStrike(campaign);
  if (!strike) return null;
  const source = newestActaSource(campaign);
  if (!whisperIsNewerThanSource(source, strike)) return null;
  return jungenActaFaceFor(strike.targetName, strike.method, budget);
}

/**
 * The newest usable act of `polityChronicle`. The array is newest-first (the
 * state prepends), so the first entry with a non-empty string headline wins;
 * corrupt entries (`null`, non-objects, `headline: null`, blank headlines) are
 * skipped rather than printed. A missing/non-numeric cycle is omitted from the
 * line, never rendered as `undefined`.
 */
export function newestActaChronicle(campaign: CampaignState): ActaDiurnaChronicle | null {
  const source = newestActaSource(campaign);
  const strike = newestJungenStrike(campaign);
  if (strike && whisperIsNewerThanSource(source, strike)) {
    const clip = clipActaHeadline(strike.whisper);
    return { cycle: strike.cycle, headline: clip.text, clipped: clip.clipped };
  }
  if (!source) return null;
  return { cycle: source.cycle, headline: source.headline, clipped: source.clipped };
}

/**
 * True when the landed strike's whisper should be the newest posted act: it is
 * newer than the newest chronicle entry, or the same cycle and that entry
 * does not already name the target. An undated whisper never displaces a
 * dated entry; when the chronicle already carries the strike (naming the
 * target), the richer chronicle entry stands.
 */
function whisperIsNewerThanSource(
  source: ActaChronicleSource | null,
  strike: JungenLandedStrike
): boolean {
  if (!source) return true;
  if (strike.cycle === null) return false;
  if (source.cycle === null) return true;
  if (strike.cycle !== source.cycle) return strike.cycle > source.cycle;
  return !source.rawHeadline.includes(strike.targetName);
}

/** The raw newest usable chronicle entry plus its normalised, clipped view. */
interface ActaChronicleSource {
  entry: Record<string, unknown>;
  cycle: number | null;
  rawHeadline: string;
  headline: string;
  clipped: boolean;
}

function newestActaSource(campaign: CampaignState): ActaChronicleSource | null {
  const state = asRecord(campaign);
  const raw = state?.polityChronicle;
  if (!Array.isArray(raw)) return null;
  for (const candidate of raw) {
    const entry = asRecord(candidate);
    if (!entry) continue;
    const rawHeadline = oneLine(entry.headline);
    if (!rawHeadline) continue;
    const cycle = finiteNumber(entry.cycle);
    const clip = clipActaHeadline(rawHeadline);
    return {
      entry,
      cycle: cycle === null ? null : Math.trunc(cycle),
      rawHeadline,
      headline: clip.text,
      clipped: clip.clipped,
    };
  }
  return null;
}

/**
 * The newest pending dispatch: `status === 'pending'` with both a non-empty
 * `title` and a non-empty `actorName`. "Newest" is the highest cycle, then the
 * highest seq, then the latest array position. Only the title and the actor
 * are returned — the `body`, responses and outcome stay hidden.
 */
export function newestPendingActaDispatch(campaign: CampaignState): ActaDiurnaDispatch | null {
  const state = asRecord(campaign);
  const livingWorld = asRecord(state?.livingWorld);
  const raw = livingWorld?.dispatches;
  if (!Array.isArray(raw)) return null;
  const NEG = Number.NEGATIVE_INFINITY;
  let best: ActaDiurnaDispatch | null = null;
  let bestCycle = NEG;
  let bestSeq = NEG;
  let bestIndex = -1;
  for (let index = 0; index < raw.length; index += 1) {
    const entry = asRecord(raw[index]);
    if (!entry || entry.status !== 'pending') continue;
    const title = oneLine(entry.title);
    const actorName = oneLine(entry.actorName);
    if (!title || !actorName) continue;
    const cycle = finiteNumber(entry.cycle);
    const seq = finiteNumber(entry.seq);
    const rankCycle = cycle === null ? NEG : cycle;
    const rankSeq = seq === null ? NEG : seq;
    const newer =
      rankCycle > bestCycle ||
      (rankCycle === bestCycle &&
        (rankSeq > bestSeq || (rankSeq === bestSeq && index > bestIndex)));
    if (!best || newer) {
      best = { title, actorName, cycle: cycle === null ? null : Math.trunc(cycle) };
      bestCycle = rankCycle;
      bestSeq = rankSeq;
      bestIndex = index;
    }
  }
  return best;
}

/**
 * The posted lines — mood, war, chronicle, dispatch, and the Jungen whisper
 * when a shadow strike has landed. Pure: reads only the campaign it is handed.
 */
export function actaDiurnaBoard(campaign: CampaignState): ActaDiurnaBoard {
  const moodLine = cityMoodLine(campaign);
  const footing = cityWarFooting(campaign);
  const warLine = footing.line;
  const chronicle = newestActaChronicle(campaign);
  const dispatch = newestPendingActaDispatch(campaign);
  const jungenWhisper = jungenActaWhisper(campaign);
  const madchenLine = madchenActaLine(campaign);
  const jungenLedgerLine = jungenLedgerActaLine(campaign);
  const jungenShareLine = jungenLedgerShareLine(campaign);

  const chronicleLine = chronicle
    ? chronicle.cycle === null
      ? `The newest act of the chronicle — “${chronicle.headline}”`
      : `The newest act of the chronicle, cycle ${chronicle.cycle} — “${chronicle.headline}”`
    : ACTA_DIURNA_NO_CHRONICLE_LINE;
  const dispatchLine = dispatch
    ? `Unanswered dispatch: “${dispatch.title}” — set by ${dispatch.actorName}.`
    : ACTA_DIURNA_NO_DISPATCH_LINE;

  const lines = [moodLine, warLine, chronicleLine, dispatchLine];
  if (jungenWhisper) lines.push(jungenWhisper);
  if (madchenLine) lines.push(madchenLine);
  if (jungenLedgerLine) lines.push(jungenLedgerLine);
  if (jungenShareLine) lines.push(jungenShareLine);

  return {
    moodLine,
    warLine,
    warCount: footing.count,
    chronicle,
    chronicleLine,
    dispatch,
    dispatchLine,
    statsLine: `Forum bulletin · Hostile War: ${footing.count}`,
    jungenWhisper,
    madchenLine,
    jungenLedgerLine,
    jungenShareLine,
    lines,
  };
}

/** Longest line set on the bronze face, trailing ellipsis included. */
export const ACTA_FACE_LINE_MAX = 56;

export interface ActaDiurnaInscription {
  /**
   * Joined face lines. Equal text means the bronze need not be re-etched, so
   * the 3D view redraws the texture only when a line really changed.
   */
  key: string;
  /** The lines cut into the bronze reading face, top to bottom: three, plus a fourth when the heaviest shareholder is named. */
  lines: readonly string[];
}

/**
 * The lines set on the bronze reading face, in the board's own voice:
 *   1. `CYCLE <n> — “<headline>”` — the newest posted act,
 *   2. `HOSTILE WAR · <n> POWER(S)` — or `PAX` when no power stands hostile,
 *   3. `UNANSWERED — “<title>” — <actorName>` — or the authored quiet line.
 *   4. `HEAVIEST SHARE — <name>: <charged> DA charged of <billed> DA` — cut
 *      below the dispatch only when this cycle's shadow ledger names the
 *      heaviest shareholder of the Junge heat bill (Wave 138).
 * The face is 1.9 m wide, so every line is clipped at a word boundary to
 * ACTA_FACE_LINE_MAX (ellipsis included) instead of shrinking the type below
 * legibility. Pure: the same campaign always yields the same inscription, and
 * `key` changes exactly when one of the lines changes.
 */
export function actaDiurnaInscription(campaign: CampaignState): ActaDiurnaInscription {
  const board = actaDiurnaBoard(campaign);
  const max = ACTA_FACE_LINE_MAX;

  // 1 — the cycle and the newest headline. An undated act omits the number
  // rather than borrowing the current cycle; a silent chronicle says so.
  let actLine: string;
  if (board.chronicle) {
    const cycle = board.chronicle.cycle;
    const lead = cycle === null ? 'CYCLE — “' : `CYCLE ${cycle} — “`;
    const budget = Math.max(2, max - lead.length - 1);
    // Wave 99: a verdict keeps its own short act (victim + outcome, no ellipsis).
    // Wave 118: a newer whisper drops the 32-char prefix so the charge survives.
    const whisperAct = whisperFaceHeadline(campaign, budget);
    const verdictAct = verdictFaceHeadline(campaign, budget);
    actLine = `${lead}${whisperAct ?? verdictAct ?? clipActaHeadline(board.chronicle.headline, budget).text}”`;
  } else {
    const cycle = finiteNumber(asRecord(campaign)?.cycle);
    actLine =
      cycle === null
        ? 'NO ACT IS POSTED THIS CYCLE'
        : `CYCLE ${Math.trunc(cycle)} — NO ACT IS POSTED`;
  }

  // 2 — the war footing, word for word what cityWarFooting counts.
  const warLine =
    board.warCount > 0
      ? `HOSTILE WAR · ${board.warCount} ${board.warCount === 1 ? 'POWER' : 'POWERS'}`
      : 'PAX';

  // 3 — the dispatch that still waits: title and actor only, clipped to the
  // face. The actor keeps about half the room so neither half disappears.
  let dispatchLine: string;
  if (!board.dispatch) {
    dispatchLine = ACTA_DIURNA_NO_DISPATCH_LINE;
  } else {
    const lead = 'UNANSWERED — “';
    const join = '” — ';
    const { title, actorName } = board.dispatch;
    const room = Math.max(4, max - lead.length - join.length);
    if (title.length + actorName.length <= room) {
      dispatchLine = `${lead}${title}${join}${actorName}`;
    } else {
      let actor = clipActaHeadline(actorName, Math.max(4, Math.floor(room * 0.45)));
      const titleClip = clipActaHeadline(title, Math.max(2, room - actor.text.length));
      const spare = room - titleClip.text.length - actor.text.length;
      if (spare > 0 && actor.clipped) {
        actor = clipActaHeadline(actorName, actor.text.length + spare);
      }
      dispatchLine = `${lead}${titleClip.text}${join}${actor.text}`;
    }
  }

  // 4 — Wave 138: the heaviest shareholder of the shadow's bill. Only a
  // current-cycle ledger with a charged son produces this fourth line.
  const shareFaceLine = jungenLedgerShareFaceLine(campaign);

  // A pathological cycle number could overrun the lead; the final cut keeps
  // the invariant that every line fits the face.
  const lines = [actLine, warLine, dispatchLine, ...(shareFaceLine ? [shareFaceLine] : [])].map((line) =>
    clipActaHeadline(line, max).text
  );
  return { key: lines.join('\n'), lines };
}

/**
 * The Veteran Citizen's spoken reading of the board: the same four lines in
 * the voice of the neighbour who has watched the Forum for forty winters.
 * Deterministic; changes only when the state the board reads changes.
 */
export function actaDiurnaCrierLine(campaign: CampaignState): string {
  const board = actaDiurnaBoard(campaign);
  return `I have kept this watch through worse winters than yours, citizen. Read the Acta and know your city: ${board.lines.join(' ')}`;
}

/** The veteran's dossier blurb — the in-world man and the crier line he speaks. */
export function actaDiurnaVeteranBlurb(campaign: CampaignState): string {
  // Wave 99: after an arena verdict the veteran says what the city now believes.
  const source = newestActaSource(campaign);
  const verdict = source ? verdictFromActId(source.entry.id) : null;
  const belief = verdict ? verdictBeliefLine(verdict) : null;
  return `A weathered veteran of the old campaigns, watching the Forum from the edge of the square, his coat older than most offices. He reads the Acta Diurna aloud for whoever stops. “Hear it, then: ${actaDiurnaCrierLine(campaign)}${belief ? ` ${belief}` : ''}”`;
}

/** The board's own dossier blurb. */
export function actaDiurnaBlurb(): string {
  return 'A bronze notice board at the edge of the Forum, re-inked each dawn by the state criers. Citizens stop to read the city’s temper, the war it is paying for, the newest act of the chronicle, and the dispatch that still waits an answer. It may omit; it does not invent.';
}

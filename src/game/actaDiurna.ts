/**
 * Acta Diurna — the Forum's bronze notice board and its crier.
 *
 * A pure, read-only view model of what the living city already knows:
 *   - its temper (`cityMoodLine`),
 *   - the war it is paying for (`cityWarFooting().line`),
 *   - the newest usable act of `polityChronicle` (headline + cycle),
 *   - the newest pending `livingWorld.dispatches` (title + actorName only).
 *
 * No state is written, no LLM is called, no clock or dice are read: the same
 * campaign always produces the same board. Imported saves are untrusted, so
 * missing or corrupt entries are skipped in favour of the next usable one and
 * every empty source falls back to authored copy that never prints
 * `undefined`, `null` or `NaN`.
 *
 * The board may omit; it may not invent a war or an event. It never prints a
 * dispatch `body`, response or hidden outcome — only the title and the actor
 * who set it.
 */
import { cityMoodLine, cityWarFooting } from './cityChronicle';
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
 * centre (0, 1), radius 15.2). The slab is 2.2 × 0.5 m with its reading face
 * toward +z (south). Pinned by actaDiurna.test.ts: every sampled point stays
 * inside the walk mask with margin, and the slab clears the three civic posts,
 * the Chancery, the Aetherium, the Marble court and the arena bowl.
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
  /** The four posted lines, in order: mood, war, chronicle, dispatch. */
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

/**
 * The newest usable act of `polityChronicle`. The array is newest-first (the
 * state prepends), so the first entry with a non-empty string headline wins;
 * corrupt entries (`null`, non-objects, `headline: null`, blank headlines) are
 * skipped rather than printed. A missing/non-numeric cycle is omitted from the
 * line, never rendered as `undefined`.
 */
export function newestActaChronicle(campaign: CampaignState): ActaDiurnaChronicle | null {
  const state = asRecord(campaign);
  const raw = state?.polityChronicle;
  if (!Array.isArray(raw)) return null;
  for (const candidate of raw) {
    const entry = asRecord(candidate);
    if (!entry) continue;
    const headline = oneLine(entry.headline);
    if (!headline) continue;
    const cycle = finiteNumber(entry.cycle);
    const clip = clipActaHeadline(headline);
    return {
      cycle: cycle === null ? null : Math.trunc(cycle),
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
 * The four posted lines. Pure: reads only the campaign it is handed.
 */
export function actaDiurnaBoard(campaign: CampaignState): ActaDiurnaBoard {
  const moodLine = cityMoodLine(campaign);
  const footing = cityWarFooting(campaign);
  const warLine = footing.line;
  const chronicle = newestActaChronicle(campaign);
  const dispatch = newestPendingActaDispatch(campaign);

  const chronicleLine = chronicle
    ? chronicle.cycle === null
      ? `The newest act of the chronicle — “${chronicle.headline}”`
      : `The newest act of the chronicle, cycle ${chronicle.cycle} — “${chronicle.headline}”`
    : ACTA_DIURNA_NO_CHRONICLE_LINE;
  const dispatchLine = dispatch
    ? `Unanswered dispatch: “${dispatch.title}” — set by ${dispatch.actorName}.`
    : ACTA_DIURNA_NO_DISPATCH_LINE;

  return {
    moodLine,
    warLine,
    warCount: footing.count,
    chronicle,
    chronicleLine,
    dispatch,
    dispatchLine,
    statsLine: `Forum bulletin · Hostile War: ${footing.count}`,
    lines: [moodLine, warLine, chronicleLine, dispatchLine],
  };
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
  return `A weathered veteran of the old campaigns, watching the Forum from the edge of the square, his coat older than most offices. He reads the Acta Diurna aloud for whoever stops. “Hear it, then: ${actaDiurnaCrierLine(campaign)}”`;
}

/** The board's own dossier blurb. */
export function actaDiurnaBlurb(): string {
  return 'A bronze notice board at the edge of the Forum, re-inked each dawn by the state criers. Citizens stop to read the city’s temper, the war it is paying for, the newest act of the chronicle, and the dispatch that still waits an answer. It may omit; it does not invent.';
}

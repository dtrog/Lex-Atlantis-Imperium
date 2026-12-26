/**
 * The printed school receipt — Wave 118, seat-15 (Propagandist).
 *
 * Wave 117 found the arena's belief circuit working and the schools' missing:
 * a verdict prints through the Acta and moves `propagandaBelief`
 * (src/game/propagandaEngine.ts:34-65, src/game/strategyEngine.ts:3841-3855),
 * while a landed Mädchen strike left the method table's belief at {0,0,0} and
 * a landed Junge strike moved belief with no printed record. This module is
 * the single pure receipt both schools' landed-deed paths can print.
 *
 * One receipt per landed deed:
 *   schoolReceiptForDeed({ school, deed, landed, cycle, actorName, targetName })
 *     → SchoolReceipt | null        (null when the roll did not land)
 *
 * The receipt states in one line what the city is left believing: the deed,
 * the hand it blames (only when a public witness saw it), and the belief
 * delta. `applySchoolReceipt` prepends the Acta chronicle entry and adds the
 * delta to `campaign.propagandaBelief` through the existing
 * `addPropagandaBelief` (src/game/propagandaEngine.ts:72-87).
 *
 * Canonical belief table (seat-15 proposal for the lead to bind):
 *   Mädchen — humiliate resentment +2; assassinate fear +2, trust −1;
 *     sabotage fear +1; bombing trust −1, fear +1; assassination trust −1,
 *     fear +2; kidnapping trust −1; arson trust −1, fear +1; garrison_turn
 *     trust −1; spectacle_execution resentment +2.
 *   Junge — zersetzung trust −1, resentment +1; torture fear +2; talk trust
 *     −1, resentment +1; extort fear +1; intimidate fear +2; hire_actors
 *     trust −1, resentment +2; destroy_character trust −2, fear +1,
 *     resentment +3; seizure fear +1; petition carries the summed board delta.
 *   Witness — 'public' names the hand; 'none' leaves it unknown; 'gang' is a
 *     Junge whisper backed by his brothers (doctrine/jungen-manual.md:62):
 *     +1 fear at one or two brothers, +2 at three or four.
 *
 * Pure: no clocks, no randomness, no campaign read except the two writers at
 * the bottom that return a new CampaignState.
 */
import { addPropagandaBelief } from './propagandaEngine';
import type { CampaignState, PolityChronicleEntry } from './types';

export type SchoolId = 'madchen' | 'jungen';

/** Who the city had watching: nobody, the Junge's gang, or the whole city. */
export type SchoolReceiptWitness = 'none' | 'gang' | 'public';

export interface SchoolReceiptBelief {
  trust: number;
  fear: number;
  resentment: number;
}

/**
 * Local deed keys. 'assassinate' is the arena strike method and
 * 'assassination' the quiet-ladder operation (they share a belief move);
 * 'petition' is the Junge mission board's resolved, summed record.
 */
export type SchoolReceiptDeed =
  | 'humiliate'
  | 'assassinate'
  | 'sabotage'
  | 'bombing'
  | 'assassination'
  | 'kidnapping'
  | 'arson'
  | 'garrison_turn'
  | 'spectacle_execution'
  | 'zersetzung'
  | 'torture'
  | 'talk'
  | 'extort'
  | 'intimidate'
  | 'hire_actors'
  | 'destroy_character'
  | 'seizure'
  | 'petition';

export const SCHOOL_RECEIPT_HEADLINE_MAX = 140;
export const SCHOOL_RECEIPT_FACE_MAX = 44;
export const JUNGEN_GANG_WITNESS_CAP = 4;
export const SCHOOL_RECEIPT_CHRONICLE_LIMIT = 28;

export interface SchoolReceiptDef {
  deed: SchoolReceiptDeed;
  school: SchoolId;
  label: string;
  witness: SchoolReceiptWitness;
  belief: Readonly<SchoolReceiptBelief>;
  /** Sentence without the named hand and without the belief suffix. */
  phrase: string;
  /** Junge deeds carried by the Civic Quarter whisper (jungenStory.ts:294-307). */
  whisper: boolean;
}

const def = (
  deed: SchoolReceiptDeed,
  school: SchoolId,
  label: string,
  witness: SchoolReceiptWitness,
  belief: Readonly<SchoolReceiptBelief>,
  phrase: string,
  whisper: boolean,
): SchoolReceiptDef => ({ deed, school, label, witness, belief, phrase, whisper });

export const SCHOOL_RECEIPT_TABLE: Readonly<Record<SchoolReceiptDeed, SchoolReceiptDef>> = {
  humiliate: def('humiliate', 'madchen', 'Humiliate', 'public', { trust: 0, fear: 0, resentment: 2 },
    '{target} is humiliated before the city; the crowd howls', false),
  assassinate: def('assassinate', 'madchen', 'Assassinate', 'public', { trust: -1, fear: 2, resentment: 0 },
    '{target} is dead, and the city knows exactly who was there', false),
  sabotage: def('sabotage', 'madchen', 'Sabotage', 'none', { trust: 0, fear: 1, resentment: 0 },
    'Sabotage in {target}: the city\'s will breaks, and no one knows who was there', false),
  bombing: def('bombing', 'madchen', 'Bombing', 'public', { trust: -1, fear: 1, resentment: 0 },
    'Bombing in {target}: the machine of rule breaks louder', false),
  assassination: def('assassination', 'madchen', 'Assassination', 'public', { trust: -1, fear: 2, resentment: 0 },
    'the ruler of {target} is dead, and the city knows exactly who was there', false),
  kidnapping: def('kidnapping', 'madchen', 'Kidnapping', 'none', { trust: -1, fear: 0, resentment: 0 },
    'a magistrate of {target} is taken off the street, and no one knows the hand', false),
  arson: def('arson', 'madchen', 'Arson', 'public', { trust: -1, fear: 1, resentment: 0 },
    'the granaries of {target} burn in the night; the city smells it', false),
  garrison_turn: def('garrison_turn', 'madchen', 'Garrison Turn', 'none', { trust: -1, fear: 0, resentment: 0 },
    'the garrison of {target} changes masters in the night, and no one knows the hand', false),
  spectacle_execution: def('spectacle_execution', 'madchen', 'Spectacle Execution', 'public', { trust: 0, fear: 0, resentment: 2 },
    'a killing is staged in {target}\'s arena; the Regulator is publicly shamed', false),
  zersetzung: def('zersetzung', 'jungen', 'Zersetzung', 'none', { trust: -1, fear: 0, resentment: 1 },
    '{target} is said to have turned on their friends', true),
  torture: def('torture', 'jungen', 'Torture', 'none', { trust: 0, fear: 2, resentment: 0 },
    '{target} is said to have fallen silent', true),
  talk: def('talk', 'jungen', 'Talk', 'none', { trust: -1, fear: 0, resentment: 1 },
    '{target} was heard to slander the crown in the Forum', true),
  extort: def('extort', 'jungen', 'Extort', 'none', { trust: 0, fear: 1, resentment: 0 },
    '{target} now pays for silence', true),
  intimidate: def('intimidate', 'jungen', 'Intimidate', 'none', { trust: 0, fear: 2, resentment: 0 },
    '{target} has been made an example of', true),
  hire_actors: def('hire_actors', 'jungen', 'Hire Actors', 'none', { trust: -1, fear: 0, resentment: 2 },
    '{target} is said to have betrayed their own, on a paid actor\'s word', true),
  destroy_character: def('destroy_character', 'jungen', 'Destroy Character', 'none', { trust: -2, fear: 1, resentment: 3 },
    '{target} is said to have betrayed their friends', true),
  seizure: def('seizure', 'jungen', 'Shadow Seizure', 'none', { trust: 0, fear: 1, resentment: 0 },
    'The shadow took {target}; no one asks who did it', false),
  petition: def('petition', 'jungen', 'Petition', 'none', { trust: 0, fear: 0, resentment: 0 },
    'the Junge\'s petition is answered: {target}', true),
};

export const SCHOOL_RECEIPT_DEEDS: readonly SchoolReceiptDeed[] = Object.keys(SCHOOL_RECEIPT_TABLE) as SchoolReceiptDeed[];

const AXES: readonly (keyof SchoolReceiptBelief)[] = ['trust', 'fear', 'resentment'];

function intOrZero(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : 0;
}

function oneLine(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim();
}

/** Cut at a word boundary (never mid-word) with a trailing ellipsis. */
function clipText(raw: string, max: number): string {
  const text = raw.trim();
  if (max <= 0) return '';
  if (text.length <= max) return text;
  if (max === 1) return '…';
  let cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  if (space > Math.floor((max - 1) / 2)) cut = cut.slice(0, space);
  return cut.trimEnd() + '…';
}

function slug(value: string, fallback: string): string {
  const cleaned = value.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24);
  return cleaned || fallback;
}

/** Copy a belief delta to three whole numbers; junk axes are zero. */
export function normalizeSchoolReceiptBelief(value: Partial<SchoolReceiptBelief> | null | undefined): SchoolReceiptBelief {
  return { trust: intOrZero(value?.trust), fear: intOrZero(value?.fear), resentment: intOrZero(value?.resentment) };
}

/** 'trust -1, fear +2' or 'no belief moved' — the printed charge of a receipt. */
export function schoolReceiptBeliefLine(value: Partial<SchoolReceiptBelief> | null | undefined): string {
  const belief = normalizeSchoolReceiptBelief(value);
  const parts: string[] = [];
  for (const axis of AXES) {
    const amount = belief[axis];
    if (amount !== 0) parts.push(axis + ' ' + (amount > 0 ? '+' : '') + amount);
  }
  return parts.length > 0 ? parts.join(', ') : 'no belief moved';
}

/** Sum any number of belief deltas (e.g. the mission board's per-target deltas). */
export function schoolReceiptSumBelief(
  deltas: ReadonlyArray<Partial<SchoolReceiptBelief> | null | undefined> | null | undefined,
): SchoolReceiptBelief {
  const total: SchoolReceiptBelief = { trust: 0, fear: 0, resentment: 0 };
  if (!Array.isArray(deltas)) return total;
  for (const delta of deltas) {
    const belief = normalizeSchoolReceiptBelief(delta);
    total.trust += belief.trust;
    total.fear += belief.fear;
    total.resentment += belief.resentment;
  }
  return total;
}

/**
 * Fear added by gang witnesses: one or two brothers firm the whisper by +1,
 * three or four by +2 (doctrine/jungen-manual.md:62 — a whisper backed by
 * four of my boys becomes a rumour, backed by the gang it becomes the truth).
 */
export function gangWitnessFear(gang: number): number {
  const brothers = Math.max(0, Math.min(JUNGEN_GANG_WITNESS_CAP, intOrZero(gang)));
  if (brothers <= 0) return 0;
  return brothers <= 2 ? 1 : 2;
}

export interface SchoolReceiptInput {
  school: SchoolId;
  deed: SchoolReceiptDeed;
  /** Pass the roll's outcome; only a landed deed prints (default true). */
  landed?: boolean;
  cycle?: number | null;
  /** The hand that did it — printed only when a public witness saw it. */
  actorName?: string | null;
  /** The one who paid: victim, nation, or the board's 'N names broken'. */
  targetName?: string | null;
  /** Defaults to the table's witness; 'gang' needs at least one brother. */
  witness?: SchoolReceiptWitness | null;
  /** Brothers present in the Junge's gang (0..4). */
  gang?: number | null;
  /** The delta actually applied; defaults to the tabled belief. Gang bonus adds on top. */
  belief?: Partial<SchoolReceiptBelief> | null;
}

export interface SchoolReceipt {
  id: string;
  school: SchoolId;
  deed: SchoolReceiptDeed;
  label: string;
  cycle: number | null;
  actorName: string | null;
  targetName: string;
  witness: SchoolReceiptWitness;
  /** Brothers backing a gang whisper; 0 otherwise. */
  gang: number;
  /** Who the city believes did it: the named hand for 'public', else null. */
  blamed: string | null;
  /** The printed belief delta (tabled belief + the gang witness bonus, or the override). */
  belief: SchoolReceiptBelief;
  /** The one-line Acta headline, always ending in the belief delta; ≤ 140. */
  headline: string;
  /** Face-size form: '<Label> — <target>'; ≤ 44. */
  shortHeadline: string;
  /** 'trust -1, fear +2' or 'no belief moved'. */
  beliefLine: string;
  /** 'No one knows who was there.' / 'The whisper is backed by 3 of his brothers.' / '<name> is named.' */
  witnessLine: string;
}

function resolveWitness(def: SchoolReceiptDef, gang: number, asked: SchoolReceiptWitness | null | undefined): SchoolReceiptWitness {
  const explicit = asked === 'none' || asked === 'gang' || asked === 'public' ? asked : null;
  if (def.school === 'jungen') {
    // The Junge's whisper never names him (jungenStory.ts:294-307): only silence
    // or the gang can witness it. A 'public' ask is not available to him.
    if (explicit === 'none' || explicit === 'public') return 'none';
    if (explicit === 'gang') return gang > 0 ? 'gang' : 'none';
    return gang > 0 ? 'gang' : 'none';
  }
  // Mädchen: the city either saw it (public) or did not (none). The gang is the Junge's alone.
  if (explicit === 'public' || explicit === 'none') return explicit;
  return def.witness;
}

function composeSentence(
  def: SchoolReceiptDef,
  actor: string,
  target: string,
  witness: SchoolReceiptWitness,
  gang: number,
): string {
  const phrase = def.phrase.split('{target}').join(target);
  if (def.school === 'jungen') {
    if (def.whisper && witness === 'gang') {
      return 'A whisper in the Civic Quarter, backed by ' + gang + ' of his brothers: ' + phrase;
    }
    if (def.whisper) return 'A whisper in the Civic Quarter: ' + phrase;
    return phrase;
  }
  if (witness === 'public' && actor !== '') return actor + ' — ' + phrase;
  return phrase;
}

function witnessLineFor(witness: SchoolReceiptWitness, actorName: string | null, gang: number): string {
  if (witness === 'public') return actorName ? actorName + ' is named.' : 'The city names no one.';
  if (witness === 'gang') return 'The whisper is backed by ' + gang + ' of his brothers.';
  return 'No one knows who was there.';
}

/**
 * One receipt for one landed deed, or null when it did not land / is not a
 * deed of that school. Never throws on junk input and never prints
 * 'undefined', 'null' or 'NaN'.
 */
export function schoolReceiptForDeed(input: SchoolReceiptInput): SchoolReceipt | null {
  if (!input || typeof input !== 'object') return null;
  if (input.landed === false) return null;
  if (input.school !== 'madchen' && input.school !== 'jungen') return null;
  const deed = input.deed;
  if (typeof deed !== 'string' || !Object.prototype.hasOwnProperty.call(SCHOOL_RECEIPT_TABLE, deed)) return null;
  const entry = SCHOOL_RECEIPT_TABLE[deed as SchoolReceiptDeed];
  if (!entry || entry.school !== input.school) return null;

  const actor = oneLine(input.actorName);
  const target = oneLine(input.targetName) || 'the target';
  const gang = Math.max(0, Math.min(JUNGEN_GANG_WITNESS_CAP, intOrZero(input.gang)));
  const witness = resolveWitness(entry, gang, input.witness);
  const usedGang = witness === 'gang' ? gang : 0;

  const base = normalizeSchoolReceiptBelief(input.belief !== null && input.belief !== undefined ? input.belief : entry.belief);
  const bonus = witness === 'gang' ? gangWitnessFear(usedGang) : 0;
  const belief: SchoolReceiptBelief = { trust: base.trust, fear: base.fear + bonus, resentment: base.resentment };

  const beliefLine = schoolReceiptBeliefLine(belief);
  const suffix = '(' + beliefLine + ')';
  const budget = Math.max(1, SCHOOL_RECEIPT_HEADLINE_MAX - suffix.length - 1);
  const sentence = composeSentence(entry, actor, target, witness, usedGang);
  const headline = clipText(sentence, budget) + ' ' + suffix;
  const shortHeadline = clipText(entry.label + ' — ' + target, SCHOOL_RECEIPT_FACE_MAX);
  const cycle = typeof input.cycle === 'number' && Number.isFinite(input.cycle) ? Math.trunc(input.cycle) : null;
  const actorName = actor === '' ? null : actor;
  const blamed = witness === 'public' ? actorName : null;
  const id = 'school_receipt_' + entry.school + '_' + entry.deed + '_' + (cycle === null ? 'x' : String(cycle)) + '_' + slug(target, 'deed');

  return {
    id,
    school: entry.school,
    deed: entry.deed,
    label: entry.label,
    cycle,
    actorName,
    targetName: target,
    witness,
    gang: usedGang,
    blamed,
    belief,
    headline,
    shortHeadline,
    beliefLine,
    witnessLine: witnessLineFor(witness, actorName, usedGang),
  };
}

/** The Acta chronicle entry for one receipt: the printed act, ready to prepend. */
export function schoolReceiptChronicleEntry(
  receipt: SchoolReceipt,
  campaign: Pick<CampaignState, 'cycle' | 'polityTick' | 'polityChronicle'>,
): PolityChronicleEntry {
  const chronicle = Array.isArray(campaign?.polityChronicle) ? campaign.polityChronicle : [];
  const rawCycle = campaign?.cycle;
  const rawTick = campaign?.polityTick;
  const cycle = typeof rawCycle === 'number' && Number.isFinite(rawCycle) ? Math.max(0, Math.trunc(rawCycle)) : receipt.cycle ?? 0;
  const tick = typeof rawTick === 'number' && Number.isFinite(rawTick) ? Math.max(0, Math.trunc(rawTick)) : 0;
  return {
    id: receipt.id + '_' + chronicle.length,
    cycle,
    tick,
    speakers: ['The Acta Diurna'],
    kind: 'civic_life',
    headline: receipt.headline,
    body: 'The city believes: ' + receipt.beliefLine + '. ' + receipt.witnessLine,
  };
}

/**
 * One landed deed, one printed act: prepend the chronicle entry and add the
 * receipt's belief delta with the existing addPropagandaBelief. Pure — the
 * campaign argument is never mutated; a null receipt is a no-op.
 */
export function applySchoolReceipt(campaign: CampaignState, receipt: SchoolReceipt | null | undefined): CampaignState {
  if (!receipt) return campaign;
  const chronicleRaw = Array.isArray(campaign.polityChronicle) ? campaign.polityChronicle : [];
  const entry = schoolReceiptChronicleEntry(receipt, campaign);
  return {
    ...campaign,
    propagandaBelief: addPropagandaBelief(campaign.propagandaBelief, receipt.belief),
    polityChronicle: [entry, ...chronicleRaw].slice(0, SCHOOL_RECEIPT_CHRONICLE_LIMIT),
  };
}

/** True for a polityChronicle entry written by this module. */
export function isSchoolReceiptEntry(entry: unknown): boolean {
  if (!entry || typeof entry !== 'object') return false;
  const id = (entry as { id?: unknown }).id;
  return typeof id === 'string' && id.startsWith('school_receipt_');
}

/** The newest school receipts on the chronicle, newest first, for the Acta board. */
export function recentSchoolReceiptEntries(campaign: CampaignState, max = 3): PolityChronicleEntry[] {
  const cap = intOrZero(max);
  if (cap <= 0) return [];
  const list = Array.isArray(campaign?.polityChronicle) ? campaign.polityChronicle : [];
  const out: PolityChronicleEntry[] = [];
  for (const entry of list) {
    if (isSchoolReceiptEntry(entry)) out.push(entry);
    if (out.length >= cap) break;
  }
  return out;
}

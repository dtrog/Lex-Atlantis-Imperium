/**
 * The Arena Circuit — progression, the Imperator's demands, and the house edge.
 *
 * This module is deliberately free of tournament simulation: it owns the
 * long-horizon meta around the sand. Crowd fervour and victories raise the
 * circuit rank; the Imperator issues a demand each cycle (monstrosities and
 * humiliation for a sadistic throne, clean glory for a benevolent one); and
 * fulfilling a demand pays an Imperator's Purse while quieting suspicion.
 *
 * Everything is deterministic and save-safe: every field is optional and
 * derived from the campaign when absent.
 */
import type {
  ArenaCategory,
  ArenaBoutRecord,
  ArenaFighter,
  ArenaRecord,
  ArenaTournament,
  CampaignState,
  ImperatorArenaDemand,
  ArenaStipulationId,
  SpectacleGradeId,
} from './types';
import { getImperatorMood } from './imperatorTemperament';
import { deriveProgressionStage } from './progressionGuide';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function hashInt(n: number): number {
  let x = n | 0;
  x = ((x >> 16) ^ x) * 0x45d9f3b;
  x = ((x >> 16) ^ x) * 0x45d9f3b;
  x = (x >> 16) ^ x;
  return x >>> 0;
}

function roll01(seed: number): number {
  return (hashInt(seed) % 10000) / 10000;
}

// ---------------------------------------------------------------------------
// Circuit ranks
// ---------------------------------------------------------------------------

export interface ArenaCircuitRank {
  tier: number;
  id: 'infima' | 'media' | 'summa' | 'imperialis';
  latinName: string;
  name: string;
  minWins: number;
  /** Percentage added to the base purse and the losing consolation. */
  purseBonusPct: number;
  blurb: string;
}

export const ARENA_CIRCUIT_RANKS: ArenaCircuitRank[] = [
  {
    tier: 0,
    id: 'infima',
    latinName: 'Ludi Infima',
    name: 'The Lower Sand',
    minWins: 0,
    purseBonusPct: 0,
    blurb: 'Provincial brackets, cheap sand and cheaper lives. Win here to be noticed.',
  },
  {
    tier: 1,
    id: 'media',
    latinName: 'Ludi Media',
    name: 'The Middle Circuit',
    minWins: 3,
    purseBonusPct: 10,
    blurb: 'The city turns out. Purses rise, the Imperator begins to watch, and the crowd expects a freak.',
  },
  {
    tier: 2,
    id: 'summa',
    latinName: 'Ludi Summa',
    name: 'The High Circuit',
    minWins: 8,
    purseBonusPct: 20,
    blurb: 'Patrician money and provincial delegations. Only monstrous stock or immaculate technique survives.',
  },
  {
    tier: 3,
    id: 'imperialis',
    latinName: 'Ludi Imperiales',
    name: 'The Imperial Circuit',
    minWins: 15,
    purseBonusPct: 35,
    blurb: "The Imperator's own games. Every bout is a state occasion and every defeat a political act.",
  },
];

export function getArenaCircuitRank(record?: ArenaRecord | null): ArenaCircuitRank {
  const wins = record?.tournamentsWon ?? 0;
  let current = ARENA_CIRCUIT_RANKS[0];
  for (const rank of ARENA_CIRCUIT_RANKS) {
    if (wins >= rank.minWins) current = rank;
  }
  return current;
}

export function circuitPurseBonus(record: ArenaRecord | null | undefined, basePurse: number): number {
  return circuitPurseBonusForTier(getArenaCircuitRank(record).tier, basePurse);
}

/** Circuit purse bonus for an explicit tier (used by tournament previews). */
export function circuitPurseBonusForTier(tier: number | undefined, basePurse: number): number {
  const rank = ARENA_CIRCUIT_RANKS[tier ?? 0] ?? ARENA_CIRCUIT_RANKS[0];
  return Math.round(basePurse * (rank.purseBonusPct / 100));
}

/** The next circuit rank and how many more wins are needed (null at the top). */
export function nextCircuitRank(record?: ArenaRecord | null): { rank: ArenaCircuitRank; winsNeeded: number } | null {
  const current = getArenaCircuitRank(record);
  const next = ARENA_CIRCUIT_RANKS.find((r) => r.tier === current.tier + 1);
  if (!next) return null;
  return { rank: next, winsNeeded: Math.max(0, next.minWins - (record?.tournamentsWon ?? 0)) };
}

// ---------------------------------------------------------------------------
// Imperator demands
// ---------------------------------------------------------------------------

interface DemandTemplate {
  key: string;
  tone: ImperatorArenaDemand['tone'];
  title: string;
  description: string;
  category: ArenaCategory | 'any';
  requiredTags: string[];
  baseSpectacle: number;
  baseReward: number;
  rewardFervor: number;
  suspicionOnFail: number;
}

// Demands target brackets that the cinematic Amphitheatrum can actually field.
// Direct-AP gladiator_games cards have no fighter-category tags at settlement,
// so a demand must be satisfiable by a playable spectator card: Ludi Asyli,
// Ludi Captivorum, Ludi Unterkind, Supplicium Gallinaceum, Ludi Monstrorum,
// The Gilded Pram, The Red Sand Mandate, The Colossus Trial, the Beast Hunt,
// the Child's Trial, the Consort's Duel and the Slave Games. `requiredTags`
// is left empty for generated demands because cinematic settlement passes no
// tag list; legacy/custom demands may still carry tags and are evaluated
// normally.
const SADISTIC_DEMANDS: DemandTemplate[] = [
  {
    key: 'monstrum',
    tone: 'monstrous',
    title: 'The Monstrum Edict',
    description:
      'The Imperator wants a thing that should not exist on the sand: a cross-bred, inbred or spliced horror, dragged into the light while the mob decides whether to cheer or vomit.',
    category: 'monstrum_match',
    requiredTags: [],
    baseSpectacle: 52,
    baseReward: 320,
    rewardFervor: 12,
    suspicionOnFail: 10,
  },
  {
    key: 'pram',
    tone: 'humiliation',
    title: 'The Gilded Pram',
    description:
      'A slave in a diaper and pacifier, wheeled into the arena in a gilded pram and made to fight for the mob. The Imperator does not want a duel. He wants the sound the crowd makes.',
    category: 'pram_spectacle',
    requiredTags: [],
    baseSpectacle: 58,
    baseReward: 300,
    rewardFervor: 14,
    suspicionOnFail: 12,
  },
  {
    key: 'blood',
    tone: 'blood',
    title: 'The Red Sand Mandate',
    description:
      'No clean kills, no merciful pauses. The Imperator demands a card that ends in blood, with a captive or a monster at its centre. The mob must leave disturbed and satisfied.',
    category: 'cruelty_match',
    requiredTags: [],
    baseSpectacle: 62,
    baseReward: 380,
    rewardFervor: 16,
    suspicionOnFail: 15,
  },
  {
    key: 'colossus',
    tone: 'monstrous',
    title: 'The Colossus Trial',
    description:
      'The throne is bored of trained beasts. It wants a champion bred until the bloodline screams — inbred, enormous, and barely controllable. Win, and the Imperator will call it art.',
    category: 'hybrid_spectacle',
    requiredTags: [],
    baseSpectacle: 48,
    baseReward: 260,
    rewardFervor: 10,
    suspicionOnFail: 8,
  },
];

const PRAGMATIC_DEMANDS: DemandTemplate[] = [
  {
    key: 'glory',
    tone: 'glory',
    title: 'A Clean Laurel',
    description:
      'The Imperator wants a victory that needs no excuse: a disciplined fighter, a cheering crowd, and a purse well spent. No freak show, no martyrs.',
    category: 'any',
    requiredTags: [],
    baseSpectacle: 38,
    baseReward: 180,
    rewardFervor: 8,
    suspicionOnFail: 5,
  },
  {
    key: 'hybrid',
    tone: 'monstrous',
    title: 'A Useful Monster',
    description:
      "A monstrous but *stable* cross-breed would impress the throne — proof that the laboratory can be trusted with the Imperium's violence.",
    category: 'hybrid_spectacle',
    requiredTags: [],
    baseSpectacle: 44,
    baseReward: 240,
    rewardFervor: 9,
    suspicionOnFail: 7,
  },
];

const BENEVOLENT_DEMANDS: DemandTemplate[] = [
  {
    key: 'mercy',
    tone: 'glory',
    title: 'A Games the People Can Bear',
    description:
      'The Imperator wants a games the people can bear: a victory that ends in cheers, not a scream. Win, and let the crowd leave lighter than it came.',
    category: 'any',
    requiredTags: [],
    baseSpectacle: 30,
    baseReward: 150,
    rewardFervor: 6,
    suspicionOnFail: 4,
  },
];

function pickTemplate(mood: 'benevolent' | 'pragmatic' | 'sadistic', roll: number): DemandTemplate {
  if (mood === 'benevolent') return BENEVOLENT_DEMANDS[0];
  if (mood === 'pragmatic') return PRAGMATIC_DEMANDS[roll < 0.6 ? 0 : 1];
  // Sadistic: favour monstrosity and humiliation, but keep the blood card in rotation.
  if (roll < 0.34) return SADISTIC_DEMANDS[0];
  if (roll < 0.62) return SADISTIC_DEMANDS[1];
  if (roll < 0.82) return SADISTIC_DEMANDS[2];
  return SADISTIC_DEMANDS[3];
}

/** The demand the Imperator would issue right now (pure, no state mutation). */
export function generateArenaDemand(campaign: CampaignState): ImperatorArenaDemand | null {
  const record = campaign.arenaRecord;
  const mood = getImperatorMood(campaign.imperatorWickedness ?? 0);
  const rank = getArenaCircuitRank(record);
  const seed = campaign.cycle * 733 + (campaign.imperatorWickedness ?? 0) * 31 + (record?.tournamentsHeld ?? 0) * 17;
  const roll = roll01(seed);
  // Benevolent thrones only occasionally impose a demand; sadistic ones never stop.
  if (mood === 'benevolent' && roll > 0.45) return null;
  if (mood === 'pragmatic' && roll > 0.72) return null;
  const template = pickTemplate(mood, roll);
  const cycleScale = 1 + rank.tier * 0.15;
  // Cinematic spectacle settlement credits a base of 30 spectacle (plus combo
  // bonuses), so a generated demand above 30 could never be met on the sand.
  const demandSpectacle = Math.min(30, clamp(Math.round(template.baseSpectacle * cycleScale), 0, 100));
  return {
    id: `demand_${campaign.cycle}_${template.key}`,
    cycle: campaign.cycle,
    title: template.title,
    description: template.description,
    category: template.category,
    requiredTags: [...template.requiredTags],
    minSpectacle: demandSpectacle,
    rewardDinarii: Math.round(template.baseReward * cycleScale),
    rewardFervor: template.rewardFervor + rank.tier * 2,
    suspicionOnFail: template.suspicionOnFail,
    tone: template.tone,
  };
}

/** The ledger cap: the mob remembers six bouts, no more. */
const ARENA_BOUT_LEDGER_CAP = 6;

/** The valid grades, duplicated here to avoid an engine import cycle. */
const SPECTACLE_GRADE_IDS: ReadonlyArray<SpectacleGradeId> = [
  'damnatio',
  'mediocre',
  'good',
  'magnificent',
  'legendary',
];

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const ARENA_STIPULATION_IDS: readonly ArenaStipulationId[] = [
  'burning_sand',
  'beast_gate',
  'no_quarter',
];

/** Trimmed, non-empty persisted string, or null. */
function boutString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

/**
 * Sanitize one ledger row from a save; `null` means the row is unusable and is
 * dropped. Never throws.
 */
function normalizeBoutRecord(value: unknown): ArenaBoutRecord | null {
  try {
    if (!isPlainObject(value)) return null;
    const { cycle, label, victory, spectacle, grade, purse, crowdDemandMet } = value;
    if (typeof cycle !== 'number' || !Number.isFinite(cycle) || cycle < 0) return null;
    if (typeof label !== 'string' || label.length === 0) return null;
    if (typeof victory !== 'boolean') return null;
    if (typeof spectacle !== 'number' || !Number.isFinite(spectacle)) return null;
    if (grade !== null && !SPECTACLE_GRADE_IDS.includes(grade as SpectacleGradeId)) return null;
    if (typeof purse !== 'number' || !Number.isFinite(purse) || purse < 0) return null;
    if (typeof crowdDemandMet !== 'boolean') return null;
    // Wave 6 card metadata is optional: keep only well-formed values and omit
    // the key entirely otherwise (legacy rows read back unchanged).
    const opponentRivalId = boutString((value as Record<string, unknown>).opponentRivalId);
    const opponentName = boutString((value as Record<string, unknown>).opponentName);
    const rawStipulation = (value as Record<string, unknown>).stipulationId;
    const stipulationId =
      typeof rawStipulation === 'string' &&
      ARENA_STIPULATION_IDS.includes(rawStipulation as ArenaStipulationId)
        ? (rawStipulation as ArenaStipulationId)
        : null;
    return {
      cycle,
      label,
      victory,
      spectacle: clamp(spectacle, 0, 100),
      grade: grade as SpectacleGradeId | null,
      purse,
      crowdDemandMet,
      ...(opponentRivalId !== null ? { opponentRivalId } : {}),
      ...(opponentName !== null ? { opponentName } : {}),
      ...(stipulationId !== null ? { stipulationId } : {}),
    };
  } catch {
    return null;
  }
}

/**
 * Sanitize the bout ledger: drop unusable rows, keep stored order (newest
 * first) and cap at six. A legacy save without the field reads as `[]`.
 */
function normalizeLastBouts(value: unknown): ArenaBoutRecord[] {
  try {
    if (!Array.isArray(value)) return [];
    const rows: ArenaBoutRecord[] = [];
    for (const entry of value) {
      const row = normalizeBoutRecord(entry);
      if (row) rows.push(row);
      if (rows.length >= ARENA_BOUT_LEDGER_CAP) break;
    }
    return rows;
  } catch {
    return [];
  }
}

/** Total read of the field: a corrupt record cannot throw the loader. */
function lastBoutsFrom(record?: ArenaRecord | null): ArenaBoutRecord[] {
  try {
    return normalizeLastBouts(record?.lastBouts);
  } catch {
    return [];
  }
}

/** Make sure the record object exists with finite counters (including old saves). */
export function normalizeArenaRecord(record?: ArenaRecord | null): Required<ArenaRecord> {
  const counter = (value: number | undefined, max = Number.MAX_SAFE_INTEGER): number =>
    typeof value === 'number' && Number.isFinite(value) ? clamp(Math.floor(value), 0, max) : 0;
  return {
    tournamentsHeld: counter(record?.tournamentsHeld),
    tournamentsWon: counter(record?.tournamentsWon),
    spectacleHigh: counter(record?.spectacleHigh),
    crowdFervor: counter(record?.crowdFervor, 100),
    demandsFulfilled: counter(record?.demandsFulfilled),
    demandsFailed: counter(record?.demandsFailed),
    humiliations: counter(record?.humiliations),
    streak: counter(record?.streak),
    crowdBoredom: counter(record?.crowdBoredom, 100),
    arenaFame: counter(record?.arenaFame, 100),
    lastBouts: lastBoutsFrom(record),
  };
}

/**
 * Record a finished arena bout: `wins` counts victories added (0 for a loss),
 * and every call represents one more tournament held. Returns a new, normalized
 * record so the integrator can wire gladiator wins/losses here without touching
 * strategyEngine.
 */
export function advanceArenaCircuit(record: ArenaRecord | null | undefined, wins: number): ArenaRecord {
  const base = normalizeArenaRecord(record);
  const addedWins = Math.max(0, Math.floor(wins));
  return {
    ...base,
    tournamentsWon: base.tournamentsWon + addedWins,
    tournamentsHeld: base.tournamentsHeld + 1,
    // The mob backs a favourite until it tires of them; a loss breaks the run.
    streak: addedWins > 0 ? base.streak + 1 : 0,
  };
}

/**
 * Advance the demand clock one cycle: expire a stale demand (with a
 * consequence) and consider issuing a new one. Called from advanceGlobalCycle.
 */
export function stepArenaDemand(campaign: CampaignState): CampaignState {
  // The Arena itself is Stage 3 (`magistrate`) content. Issuing a demand before
  // then would only manufacture suspicion for a card the sovereign cannot enter.
  const stage = deriveProgressionStage(campaign);
  if (stage === 'vetting' || stage === 'citizen') return campaign;

  const record = normalizeArenaRecord(campaign.arenaRecord);
  const existing = campaign.imperatorArenaDemand ?? null;

  if (existing && campaign.cycle <= existing.cycle + 1) {
    return campaign;
  }

  let next: CampaignState = campaign;
  if (existing) {
    next = {
      ...campaign,
      arenaRecord: {
        ...record,
        demandsFailed: record.demandsFailed + 1,
        crowdFervor: clamp(record.crowdFervor - 4, 0, 100),
      },
      imperialSuspicion: clamp((campaign.imperialSuspicion ?? 0) + existing.suspicionOnFail, 0, 100),
      imperatorArenaDemand: null,
      markusBriefing: `The Imperator's demand — "${existing.title}" — went unanswered. The throne remembers.`,
    };
    return next;
  }

  const fresh = generateArenaDemand(campaign);
  if (!fresh) return campaign;
  return {
    ...campaign,
    imperatorArenaDemand: fresh,
    arenaRecord: { ...record },
    markusBriefing: `The Imperator issues a demand for the arena: "${fresh.title}". Fulfil it and the Imperator's Purse is yours; ignore it and suspicion grows.`,
  };
}

export interface ArenaDemandOutcome {
  demand: ImperatorArenaDemand;
  matched: boolean;
  rewardDinarii: number;
  fervorDelta: number;
  suspicionDelta: number;
  message: string;
}

/** Judge a finished tournament against the active demand. Pure. */
export function evaluateArenaDemand(
  campaign: CampaignState,
  category: ArenaCategory,
  spectacle: number,
  playerTags: string[]
): ArenaDemandOutcome | null {
  const demand = campaign.imperatorArenaDemand;
  if (!demand) return null;
  const categoryOk = demand.category === 'any' || demand.category === category;
  const requiredTags = demand.requiredTags ?? [];
  const tagsOk = requiredTags.every((tag) => playerTags.includes(tag));
  const spectacleOk = spectacle >= demand.minSpectacle;
  const matched = categoryOk && tagsOk && spectacleOk;

  if (matched) {
    return {
      demand,
      matched: true,
      rewardDinarii: demand.rewardDinarii,
      fervorDelta: demand.rewardFervor,
      suspicionDelta: -Math.round(demand.suspicionOnFail / 2),
      message: `The Imperator is pleased: "${demand.title}" is satisfied. The Imperator's Purse adds ${demand.rewardDinarii} DA.`,
    };
  }
  return {
    demand,
    matched: false,
    rewardDinarii: 0,
    fervorDelta: -3,
    suspicionDelta: demand.suspicionOnFail,
    message: `The Imperator's demand "${demand.title}" is unmet — no purse, and the throne takes note.`,
  };
}

/** Human-readable reason a card failed a demand, for the recap UI. */
export function demandFailureReason(
  demand: ImperatorArenaDemand,
  tournament: ArenaTournament,
  spectacle: number,
  playerTags: string[]
): string {
  if (demand.category !== 'any' && demand.category !== tournament.category) {
    return `wrong bracket (wanted ${demand.category.replace(/_/g, ' ')})`;
  }
  const missing = (demand.requiredTags ?? []).filter((tag) => !playerTags.includes(tag));
  if (missing.length > 0) return `missing ${missing.join(' + ')}`;
  if (spectacle < demand.minSpectacle) return `only ${spectacle}/${demand.minSpectacle} spectacle`;
  return 'unfulfilled';
}

/** The fighter's tags plus any gear tags, ready for demand checks. */
export function fighterDemandTags(fighter: ArenaFighter, gearTags: string[] = []): string[] {
  return [...fighter.spectacleTags, ...gearTags];
}

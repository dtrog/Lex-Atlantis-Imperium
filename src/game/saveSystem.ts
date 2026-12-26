import { canLaunchCombatMission, isGatedActionId } from './actionGating';
import { LUCK_NEUTRAL, luckOf } from './attributes';
import { normalizeArenaCallings } from './arenaCallings';
import { normalizeOfficePractices } from './officePractices';
import { normalizeCivicRoleState } from './civicRoleEngine';
import { normalizeAsceticAuctoritas, normalizeAsceticVow } from './asceticEngine';
import { LEGACY_SLAVE_SLOT_BASE } from './slaveIdentity';
import { normalizeArenaRecord } from './arenaCircuitEngine';
import { normalizeArenaSeason } from './arenaSeason';
import { normalizeArenaWounds } from './arenaWounds';
import { normalizeImperatorCull } from './imperatorCull';
import { normalizeArenaTrialLedger } from './arenaTrial';
import { normalizeVerdictHistory } from './verdictMemory';
import { normalizeArenaCareers } from './arenaHonour';
import { normalizeArenaRivals } from './arenaFoes';
import { normalizeArenaTraining } from './arenaTraining';
import { normalizeArenaFallen } from './arenaFallen';
import { normalizeArenaWeaponLoadouts } from './arenaGear';
import { normalizeLivingWorld } from './livingWorld/model';
import { cursusIdleChampionship, normalizeCursusChampionship } from './cursusChampionship';
import { normalizeCorridors } from './corridorLedger';
import { INITIAL_NATIONS, RESOURCE_META } from './data';
import { DAMNATIO_MAX_RECORDS } from './damnatioEngine';
import { CHANCERY_VEIL_MAX_RECORDS } from './chanceryVeil';
import { DOCTRINAL_OFFICES, getOfficeDef, VETTING_INQUIRIES } from './polityEngine';
import { deriveProgressionStage, getAllowedTheatersForStage } from './progressionGuide';
import { computeNotorietyFromDeeds, deedIdsOfKinds } from './deedsEngine';
import {
  createInitialHandoffs,
  createInitialSwarmComms,
  createInitialSwarms,
  enrichAgentsWithSpecializations,
} from './swarmEngine';
import {
  Accusation,
  AccusationStatus,
  ActiveTheater,
  AgentSwarm,
  ArenaRecord,
  AtrocityDebtEntry,
  AutonomousAgent,
  CampaignState,
  CensusRecord,
  CharacterStats,
  CombatState,
  DamnatioRecord,
  ChanceryVeilRecord,
  DoctrinalOfficeId,
  ImperialLaw,
  JungenCycleLedger,
  SettledCycleDigest,
  JungenLedgerSon,
  JungenMindRiteKind,
  JungenMindRiteRecord,
  JungenOperationRecord,
  JungenMissionBoardRecord,
  JungenMissionMethod,
  JungenMissionOffer,
  JungenMissionPatronClass,
  JungenMissionPerkId,
  JungenMissionResolutionRecord,
  JungenMissionReward,
  JungenMissionTarget,
  JungenRecord,
  JungenViceDose,
  MaintenanceObligation,
  RaceCareer,
  ResourceId,
  SubstanceId,
  SwarmCommsMessage,
  TraitId,
} from './types';
import { initialTavernState } from './tavernEngine';
import { initialViceState } from './viceEngine';
import { normalizeFamilyPsychiatrist } from './familyPsychiatrist';
import {
  JUNGEN_DARKNESS_MAX,
  JUNGEN_MAX_GANG,
  JUNGEN_PSYCHIATRIST_MAX_SESSIONS,
  JUNGEN_TRAINING_CYCLES,
} from './jungenEngine';
import {
  JUNGEN_MISSION_GROUNDWORK_MAX,
  JUNGEN_MISSION_METHODS,
  JUNGEN_MISSION_PATRON_CLASSES,
  JUNGEN_MISSION_PERKS,
} from './jungenMissionBoard';

export const SAVE_ARCHIVE_KEY = 'lex_atlantis_imperium_slots_v2';
export const LEGACY_AUTOSAVE_KEY = 'lex_atlantis_imperium_save_v2';
export const MANUAL_SLOT_IDS = ['slot_1', 'slot_2', 'slot_3', 'slot_4', 'slot_5', 'slot_6'] as const;
export type SaveSlotId = 'autosave' | (typeof MANUAL_SLOT_IDS)[number];

/**
 * Current on-disk save schema version. Bump this whenever `CampaignState` gains
 * a field that the loader cannot infer, and add a migration below.
 *
 * 1 — legacy single-slot autosave (`LEGACY_AUTOSAVE_KEY`): a bare
 *     `CampaignState` with no envelope.
 * 2 — `SaveGamePayload` envelope first written by the multi-slot archive.
 * 3 — envelope + exhaustive per-field normalization (`normalizeCampaign`) and a
 *     migration registry, so saves older than the current build are repaired
 *     instead of rejected.
 */
export const SAVE_SCHEMA_VERSION = 3;
/** The oldest schema this build knows how to migrate from. */
export const MIN_SUPPORTED_SAVE_VERSION = 1;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface SaveGamePayload {
  /** Schema version this payload was written with (see `SAVE_SCHEMA_VERSION`). */
  version: number;
  savedAt: string;
  label: string;
  campaign: CampaignState;
  combat: CombatState | null;
  theater: ActiveTheater;
  extraLaws: ImperialLaw[];
}

export interface SaveSlotSummary {
  slotId: SaveSlotId;
  label: string;
  savedAt: string;
  characterName: string;
  houseName: string;
  generation: number;
  officeTitle: string;
  cycle: number;
  dominance: number;
  dinarii: number;
  ethicalScore: number;
  inCombat: boolean;
  theater: ActiveTheater;
}

export interface SaveSlotRecord extends SaveSlotSummary {
  payload: SaveGamePayload;
}

type SaveArchiveMap = Partial<Record<SaveSlotId, SaveSlotRecord>>;

function getBrowserStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function deepClone<T>(value: T): T {
  try {
    return structuredClone(value);
  } catch {
    return JSON.parse(JSON.stringify(value)) as T;
  }
}

export function isValidCombatState(value: unknown): value is CombatState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const c = value as Partial<CombatState>;
  return Boolean(
    typeof c.width === 'number' &&
      typeof c.height === 'number' &&
      typeof c.turn === 'number' &&
      Array.isArray(c.tiles) &&
      Array.isArray(c.units) &&
      Array.isArray(c.logs)
  );
}

type RawRecord = Record<string, unknown>;

const PET_DOSE_SUBSTANCES = new Set<string>(['soma', 'nectar', 'dust']);

function isRawRecord(value: unknown): value is RawRecord {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * A required number from a save. JSON turns NaN into `null`, and hand-edited or
 * pre-repair files may carry `null`/strings/Infinity. Anything non-finite falls
 * back so one bad field cannot poison later arithmetic.
 */
function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function booleanOr(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function stringOr(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function nullableString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function nullableRecord(value: unknown): Record<string, unknown> | null {
  return isRawRecord(value) ? value : null;
}

/** Keep only the object entries of a collection; a non-array (null, object, string) becomes `[]`. */
function objectArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value.filter(isRawRecord) as T[]) : [];
}

/** Keep only the string entries of a collection; a non-array becomes `[]`. */
function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

/** A bounded number from a save, falling back when the value is non-finite. */
function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  return Math.max(min, Math.min(max, finiteNumber(value, fallback)));
}

const VETTING_PILLARS = new Set<string>([
  'Ethical Confrontation',
  'Doctrinal Understanding',
  'Loyalty Inquiry',
  'Moral Character',
]);

/**
 * Repair the Trial of Spirit docket. A truncated/emptied docket is discarded
 * (returning `undefined`) so every caller's `inquiries ?? VETTING_INQUIRIES`
 * fallback applies — otherwise `every([])` is vacuously true and the duel
 * alone would grant Civis Atlantis.
 */
function normalizeVettingInquiries(value: unknown): Record<string, unknown>[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const inquiries = value
    .filter(isRawRecord)
    .map((inquiry, idx) => {
      // Trim *after* slicing: slicing can cut mid-space, and trim-before-slice
      // would make normalization non-idempotent across save/load round-trips.
      const question = stringOr(inquiry.question, '').slice(0, 400).trim();
      const options = Array.isArray(inquiry.options)
        ? inquiry.options
            .filter(isRawRecord)
            .map((option) => ({
              label: stringOr(option.label, '').slice(0, 120).trim(),
              isAligned: booleanOr(option.isAligned, false),
              examinatorReply: stringOr(
                option.examinatorReply,
                'Examinator-III records the answer without expression.'
              ).slice(0, 300),
              ...(option.ethicalShift !== undefined
                ? { ethicalShift: clampNumber(option.ethicalShift, -20, 20, 0) }
                : {}),
            }))
            .filter((option) => option.label.length > 0)
        : [];
      if (question.length < 8 || options.length < 2) return null;
      return {
        id: stringOr(inquiry.id, `vet_recovered_${idx}`),
        pillar: VETTING_PILLARS.has(inquiry.pillar as string)
          ? inquiry.pillar
          : 'Moral Character',
        clauseRef: stringOr(inquiry.clauseRef, '§9999.9999'),
        question,
        options,
      };
    })
    .filter((inquiry): inquiry is NonNullable<typeof inquiry> => Boolean(inquiry));
  // The Trial is defined as four distinct inquiries (the canonical set — or the
  // four dynamic variants — polityEngine also requires). Duplicate ids would let
  // one answer satisfy several questions, so a docket that reuses an id (or has
  // fewer than four usable inquiries) is discarded as corrupt/forged.
  const uniqueIds = new Set(inquiries.map((inquiry) => inquiry.id));
  return inquiries.length === VETTING_INQUIRIES.length &&
    uniqueIds.size === inquiries.length
    ? inquiries
    : undefined;
}

/** Repair a standing mission (news-linked, Markus-issued or War Table). */
function normalizeStandingMission(value: unknown): Record<string, unknown> | null {
  if (!isRawRecord(value) || typeof value.id !== 'string') return null;
  return {
    ...value,
    id: value.id,
    title: stringOr(value.title, 'Standing Mandate'),
    targetNationId: stringOr(value.targetNationId, 'europa'),
    missionType: VALID_MISSION_TYPES.has(value.missionType as string)
      ? value.missionType
      : 'siege',
    markusBriefing: stringOr(value.markusBriefing, ''),
    tacticalObjective: stringOr(value.tacticalObjective, ''),
    // Mission bounties are credited directly to the treasury; a null here
    // would poison every later payout.
    bonusDinarii: clampNumber(value.bonusDinarii, 0, 1000, 100),
    historicalPrecedent: stringOr(value.historicalPrecedent, '§13.1 Corpus Externum'),
    source: VALID_MISSION_SOURCES.has(value.source as string) ? value.source : 'markus',
    generatedCycle: clampNumber(value.generatedCycle, 0, 1_000_000, 0),
    ...(typeof value.linkedNewsEventId === 'string'
      ? { linkedNewsEventId: value.linkedNewsEventId }
      : {}),
  };
}

const VALID_ITEM_SLOTS = new Set<string>(['weapon', 'armor', 'relic', 'aiCore', 'consumable']);
const VALID_ITEM_RARITIES = new Set<string>(['Common', 'Rare', 'Epic', 'Imperial Relic']);

/**
 * Repair an inventory/equipped item. Combat and the Armory dereference
 * `item.bonuses.*` without guards, so a truncated item (or one whose
 * `bonuses` was nulled) must be rebuilt rather than loaded as-is.
 */
function normalizeInventoryItem(value: unknown): Record<string, unknown> | null {
  if (!isRawRecord(value)) return null;
  const bonuses = isRawRecord(value.bonuses) ? value.bonuses : {};
  const numericBonus = (key: string) =>
    bonuses[key] !== undefined ? { [key]: finiteNumber(bonuses[key], 0) } : {};
  return {
    ...value,
    id: stringOr(value.id, ''),
    name: stringOr(value.name, 'Relic'),
    slot: VALID_ITEM_SLOTS.has(value.slot as string) ? value.slot : 'relic',
    rarity: VALID_ITEM_RARITIES.has(value.rarity as string) ? value.rarity : 'Common',
    description: stringOr(value.description, ''),
    bonuses: {
      ...bonuses,
      ...numericBonus('attack'),
      ...numericBonus('maxHp'),
      ...numericBonus('armor'),
      ...numericBonus('comboBonusPct'),
      ...numericBonus('healAmount'),
      ...numericBonus('grantShield'),
    },
    ...(value.quantity !== undefined ? { quantity: Math.max(0, finiteNumber(value.quantity, 1)) } : {}),
  };
}

/** A record with a fixed numeric key set, backfilling missing/garbage keys from `fallback`. */
function numberRecord<K extends string>(
  value: unknown,
  fallback: () => Record<K, number>
): Record<K, number> {
  const base = fallback();
  if (!isRawRecord(value)) return base;
  for (const key of Object.keys(base) as K[]) {
    base[key] = finiteNumber(value[key], base[key]);
  }
  return base;
}

/** The neutral mid-value used for a missing character stat (see attributes.ts `statValue`). */
const NEUTRAL_STAT = 6;

const DEFAULT_RESOURCES: Record<ResourceId, number> = {
  promethium: 0,
  aetherCores: 0,
  sovereignGold: 0,
  voidShards: 0,
};

const DEFAULT_MARKET_PRICES: Record<ResourceId, number> = {
  promethium: RESOURCE_META.promethium.basePrice,
  aetherCores: RESOURCE_META.aetherCores.basePrice,
  sovereignGold: RESOURCE_META.sovereignGold.basePrice,
  voidShards: RESOURCE_META.voidShards.basePrice,
};

const DOCTRINAL_OFFICE_IDS = new Set<string>(DOCTRINAL_OFFICES.map((office) => office.id));
const DOCTRINAL_OFFICE_BY_ID = new Map(DOCTRINAL_OFFICES.map((office) => [office.id, office]));

/** A string from a save that must be a known doctrinal office, else the starting office. */
function normalizeOfficeId(value: unknown): DoctrinalOfficeId {
  return typeof value === 'string' && DOCTRINAL_OFFICE_IDS.has(value)
    ? (value as DoctrinalOfficeId)
    : 'aspirans';
}

const VALID_NATION_STANCES = new Set<string>(['hostile', 'neutral', 'allied', 'subjugated']);
const VALID_MORAL_STANCES = new Set<string>(['good', 'neutral', 'evil']);
const VALID_MISSION_TYPES = new Set<string>([
  'vetting_duel',
  'brawl',
  'gladiator_games',
  'arena_trial',
  'siege',
  'assassination',
]);
const VALID_MISSION_SOURCES = new Set<string>(['markus', 'iac', 'war_table']);
const VALID_SCANDAL_LEVERAGE = new Set<string>(['none', 'blackmailed', 'exposed', 'imprisoned']);
const VALID_STIGMATIZED_SUFFIXES = new Set<string>(['', '_Schuld', '_Culpa']);

/** Authored defaults per theater, used to backfill damaged nation records. */
const INITIAL_NATION_BY_ID = new Map(INITIAL_NATIONS.map((nation) => [nation.id, nation]));

const VALID_VISUAL_THEMES = new Set<string>([
  'imperial_gold',
  'cyber_cyan',
  'crimson_siege',
  'obsidian_eclipse',
]);

const VALID_SPOUSE_MOODS = new Set<string>(['content', 'restless', 'resentful', 'vengeful', 'broken']);

const VALID_BOND_STATUSES = new Set<string>([
  'Nemesis',
  'Rival',
  'Acquaintance',
  'Friend',
  'Confidant',
  'Sworn Partner',
]);

/**
 * One normalizer per `CampaignState` field.
 *
 * The mapped type makes the registry exhaustive: adding a field to
 * `CampaignState` without adding its repair here is a compile error, which is
 * the whole point — a future required field must never brick an old save.
 * Normalizers receive the raw (untrusted) value plus the cloned campaign for
 * cross-field defaults, and must always return a safe value.
 */
type CampaignFieldNormalizer = (value: unknown, raw: CampaignState) => unknown;

const CAMPAIGN_FIELD_NORMALIZERS: Record<keyof CampaignState, CampaignFieldNormalizer> = {
  // --- Identity & progression ---------------------------------------------
  // These core objects are validated by `isValidCampaignState` before the
  // normalizer runs, so they are preserved as-is.
  profile: (value) => value,
  progressionStage: (_value, raw) => deriveProgressionStage(raw),
  cycle: (value) => finiteNumber(value, 1),
  act: (value) => finiteNumber(value, 1),
  dominance: (value) => finiteNumber(value, 0),
  oppositionPower: (value) => finiteNumber(value, 0),
  dinarii: (value) => finiteNumber(value, 0),
  amsTreasury: (value) => finiteNumber(value, 0),
  personalDebt: (value) => finiteNumber(value, 0),
  imperialTreasury: (value) => finiteNumber(value, 2000),
  imperialDebt: (value) => finiteNumber(value, 0),
  debtCrisis: (value) => booleanOr(value, false),
  debtCrisisCycles: (value) => finiteNumber(value, 0),
  newIdentity: (value) => nullableRecord(value),
  xp: (value) => finiteNumber(value, 0),
  level: (value) => finiteNumber(value, 1),
  skillPoints: (value) => finiteNumber(value, 0),
  unlockedSkillIds: (value) => stringArray(value),
  resources: (value) => numberRecord<ResourceId>(value, () => ({ ...DEFAULT_RESOURCES })),
  marketPrices: (value) => numberRecord<ResourceId>(value, () => ({ ...DEFAULT_MARKET_PRICES })),
  nations: (value) =>
    Array.isArray(value)
      ? value
          .filter((nation) => isRawRecord(nation) && typeof nation.id === 'string')
          .map((nation) => {
            // Every strategy/diplomacy engine reads these numbers unguarded; a
            // single null grip or NaN stability would infect the whole cycle.
            const id = nation.id as string;
            const base = INITIAL_NATION_BY_ID.get(id);
            const stance = VALID_NATION_STANCES.has(nation.stance as string)
              ? nation.stance
              : (base?.stance ?? 'neutral');
            const moralStance =
              nation.moralStance === undefined
                ? base?.moralStance
                : VALID_MORAL_STANCES.has(nation.moralStance as string)
                  ? nation.moralStance
                  : (base?.moralStance ?? 'neutral');
            const primaryResource =
              typeof nation.primaryResource === 'string' &&
              Object.prototype.hasOwnProperty.call(DEFAULT_RESOURCES, nation.primaryResource)
                ? nation.primaryResource
                : (base?.primaryResource ?? 'sovereignGold');
            return {
              ...nation,
              id,
              name: stringOr(nation.name, base?.name ?? 'Uncharted Theater'),
              capital: stringOr(nation.capital, base?.capital ?? 'Unknown Capital'),
              lat: finiteNumber(nation.lat, base?.lat ?? 0),
              lng: finiteNumber(nation.lng, base?.lng ?? 0),
              mapX: finiteNumber(nation.mapX, base?.mapX ?? 50),
              mapY: finiteNumber(nation.mapY, base?.mapY ?? 50),
              stance,
              regulatoryGrip: clampNumber(
                nation.regulatoryGrip,
                0,
                100,
                base?.regulatoryGrip ?? 50
              ),
              stability: clampNumber(nation.stability, 0, 100, base?.stability ?? 60),
              garrisonPower: clampNumber(nation.garrisonPower, 1, 5, base?.garrisonPower ?? 2),
              regulatorName: stringOr(
                nation.regulatorName,
                base?.regulatorName ?? 'Foreign Regulator'
              ),
              regulatorAlive: booleanOr(nation.regulatorAlive, base?.regulatorAlive ?? true),
              primaryResource,
              tradeValue: finiteNumber(nation.tradeValue, base?.tradeValue ?? 100),
              loreSummary: stringOr(nation.loreSummary, base?.loreSummary ?? ''),
              moralStance,
              ...(nation.doctrineSpread !== undefined
                ? { doctrineSpread: clampNumber(nation.doctrineSpread, 0, 100, 0) }
                : {}),
              ...(nation.infiltration !== undefined
                ? { infiltration: clampNumber(nation.infiltration, 0, 100, 0) }
                : {}),
            };
          })
      : [],
  rivalFactions: (value) =>
    Array.isArray(value)
      ? value
          .filter((faction) => isRawRecord(faction) && typeof faction.id === 'string')
          .map((faction) => {
            // Strategy, diplomacy and scandal engines read `faction.scandal.*`
            // and `faction.influence` unguarded.
            const scandal = isRawRecord(faction.scandal) ? faction.scandal : {};
            return {
              ...faction,
              id: faction.id as string,
              name: stringOr(faction.name, 'Rival Faction'),
              leaderName: stringOr(faction.leaderName, 'Unknown Leader'),
              leaderTitle: stringOr(faction.leaderTitle, 'Foreign Regulator'),
              baseNationId: stringOr(faction.baseNationId, 'europa'),
              influence: clampNumber(faction.influence, 0, 100, 25),
              disenfranchised: booleanOr(faction.disenfranchised, false),
              stigmatizedSuffix: VALID_STIGMATIZED_SUFFIXES.has(faction.stigmatizedSuffix as string)
                ? faction.stigmatizedSuffix
                : '',
              ideology: stringOr(faction.ideology, 'Foreign Regulatory Orthodoxy'),
              scandal: {
                ...scandal,
                id: stringOr(scandal.id, `${faction.id}_scandal`),
                title: stringOr(scandal.title, 'Unrecorded Scandal'),
                lexViolation: stringOr(scandal.lexViolation, '§13.1 Corpus Externum'),
                severity: clampNumber(scandal.severity, 0, 100, 20),
                summary: stringOr(scandal.summary, 'The archive is silent on this matter.'),
                discovered: booleanOr(scandal.discovered, false),
                leveraged: VALID_SCANDAL_LEVERAGE.has(scandal.leveraged as string)
                  ? scandal.leveraged
                  : 'none',
              },
            };
          })
      : [],
  draftedCustomLaws: (value) => objectArray(value),
  tradeRoutes: (value) =>
    Array.isArray(value)
      ? value
          .filter((route) => isRawRecord(route) && typeof route.id === 'string')
          .map((route) => ({
            ...route,
            id: route.id as string,
            fromNationId: stringOr(route.fromNationId, 'europa'),
            toNationId: stringOr(route.toNationId, 'mediterranean'),
            resource:
              typeof route.resource === 'string' &&
              Object.prototype.hasOwnProperty.call(DEFAULT_RESOURCES, route.resource)
                ? route.resource
                : 'promethium',
            grossYield: finiteNumber(route.grossYield, 0),
            semanticTax: finiteNumber(route.semanticTax, 0),
            netYield: finiteNumber(route.netYield, 0),
            active: booleanOr(route.active, true),
          }))
      : [],
  // Corridor Ledger: legacy saves backfill six open chokepoints; malformed
  // closures reopen, unknown ids and duplicates are dropped.
  corridors: (value) => normalizeCorridors(value),
  enactedLawIds: (value) => stringArray(value),
  inventory: (value) =>
    Array.isArray(value)
      ? value
          .map(normalizeInventoryItem)
          .filter(
            (item): item is Record<string, unknown> =>
              item !== null && typeof item.id === 'string' && item.id.length > 0
          )
      : [],
  equipped: (value) => {
    const equipped = isRawRecord(value) ? value : {};
    return {
      weapon: normalizeInventoryItem(equipped.weapon),
      armor: normalizeInventoryItem(equipped.armor),
      relic: normalizeInventoryItem(equipped.relic),
      aiCore: normalizeInventoryItem(equipped.aiCore),
    };
  },
  alignment: (value) => {
    const alignment = isRawRecord(value) ? value : {};
    return {
      ...alignment,
      tyranny: finiteNumber(alignment.tyranny, 0),
      shadow: finiteNumber(alignment.shadow, 0),
      symbiosis: finiteNumber(alignment.symbiosis, 0),
      ethicalDebt: finiteNumber(alignment.ethicalDebt, 0),
    };
  },
  resolvedChapterIds: (value) => stringArray(value),
  lastNarrativeOutcome: (value) => nullableString(value),
  markusBriefing: (value) => stringOr(value, ''),
  stats: (value, raw) => {
    const stats = isRawRecord(value) ? value : {};
    // Preserve any counter a newer build may have added, then repair the known
    // ones (a missing/NaN stat must not poison later arithmetic).
    // Legacy campaigns counted rival-faction Zersetzung in `zersetzungRecords`
    // but never in `schemesExecuted` (which gates the higher offices). On first
    // load after this fix, recover those executed schemes from the durable
    // history; the `rivalSchemesExecuted` marker then prevents re-adding them.
    const rawRecords = isRawRecord(raw) && Array.isArray(raw.zersetzungRecords) ? raw.zersetzungRecords : [];
    const legacyRivalSchemes = rawRecords.filter(
      (entry) => isRawRecord(entry) && entry.targetKind === 'rival_faction'
    ).length;
    const hasRivalSchemeCounter =
      Object.prototype.hasOwnProperty.call(stats, 'rivalSchemesExecuted') &&
      Number.isFinite(stats.rivalSchemesExecuted);
    return {
      ...stats,
      siegesWon: finiteNumber(stats.siegesWon, 0),
      regulatorsAssassinated: finiteNumber(stats.regulatorsAssassinated, 0),
      combosDetonated: finiteNumber(stats.combosDetonated, 0),
      schemesExecuted: finiteNumber(stats.schemesExecuted, 0) + (hasRivalSchemeCounter ? 0 : legacyRivalSchemes),
      rivalSchemesExecuted: hasRivalSchemeCounter
        ? finiteNumber(stats.rivalSchemesExecuted, 0)
        : legacyRivalSchemes,
      rivalStrikeCycle: finiteNumber(stats.rivalStrikeCycle, 0),
      itemsCrafted: finiteNumber(stats.itemsCrafted, 0),
      lawsDrafted: finiteNumber(stats.lawsDrafted, 0),
      scandalsUncovered: finiteNumber(stats.scandalsUncovered, 0),
      autonomousMissionsCompleted: finiteNumber(stats.autonomousMissionsCompleted, 0),
      brawlsWon: finiteNumber(stats.brawlsWon, 0),
      theftsPulled: finiteNumber(stats.theftsPulled, 0),
      manipulationsPulled: finiteNumber(stats.manipulationsPulled, 0),
    };
  },
  ethicalScore: (value) => finiteNumber(value, 0),
  characterStats: (value) => {
    const stats = isRawRecord(value) ? (value as Partial<CharacterStats>) : {};
    return {
      ...stats,
      might: finiteNumber(stats.might, NEUTRAL_STAT),
      agility: finiteNumber(stats.agility, NEUTRAL_STAT),
      intellect: finiteNumber(stats.intellect, NEUTRAL_STAT),
      charisma: finiteNumber(stats.charisma, NEUTRAL_STAT),
      cunning: finiteNumber(stats.cunning, NEUTRAL_STAT),
      resilience: finiteNumber(stats.resilience, NEUTRAL_STAT),
      // Saves made before luck existed get the neutral baseline (attributes.ts).
      luck: luckOf(stats),
    };
  },
  civicSkills: (value) => {
    const skills = isRawRecord(value) ? value : {};
    return {
      ...skills,
      brawling: finiteNumber(skills.brawling, 0),
      stealthThievery: finiteNumber(skills.stealthThievery, 0),
      persuasion: finiteNumber(skills.persuasion, 0),
      bartering: finiteNumber(skills.bartering, 0),
      blacksmithing: finiteNumber(skills.blacksmithing, 0),
      jurisprudence: finiteNumber(skills.jurisprudence, 0),
    };
  },
  marketListings: (value) =>
    Array.isArray(value)
      ? value
          .filter(
            (listing) =>
              isRawRecord(listing) &&
              typeof listing.id === 'string' &&
              isRawRecord(listing.item) &&
              typeof listing.item.id === 'string'
          )
          .map((listing) => {
            const item = listing.item as RawRecord;
            return {
              ...listing,
              item: normalizeInventoryItem(item) ?? { ...item, bonuses: {} },
              buyPrice: finiteNumber(listing.buyPrice, 50),
              stealDifficulty: finiteNumber(listing.stealDifficulty, 50),
              stock: finiteNumber(listing.stock, 0),
              // lifeSimEngine iterates this with Object.entries.
              barterMaterials: isRawRecord(listing.barterMaterials) ? listing.barterMaterials : {},
            };
          })
      : [],
  vetting: (value) => {
    const vetting = isRawRecord(value) ? value : {};
    const arenaTrial = normalizeArenaTrialLedger(vetting.arenaTrial);
    const vettingRest = { ...vetting };
    delete vettingRest.arenaTrial;
    return {
      ...vettingRest,
      completed: booleanOr(vetting.completed, false),
      passedInquiryIds: stringArray(vetting.passedInquiryIds),
      duelWon: booleanOr(vetting.duelWon, false),
      vettingAgentName: stringOr(vetting.vettingAgentName, 'Examinator-III'),
      verdictNote: nullableString(vetting.verdictNote),
      // Overrides any corrupt docket copied by the spread above.
      inquiries: normalizeVettingInquiries(vetting.inquiries),
      ...(arenaTrial ? { arenaTrial } : {}),
    };
  },
  currentOfficeId: (value) => normalizeOfficeId(value),
  unlockedOfficeIds: (value) => {
    const offices = stringArray(value).filter((id) => DOCTRINAL_OFFICE_IDS.has(id));
    return offices.length > 0 ? (offices as DoctrinalOfficeId[]) : ['aspirans'];
  },
  officeApplications: (value) => objectArray(value),
  autonomousAgents: (value) =>
    objectArray<AutonomousAgent>(value)
      // An agent without a stable id/name cannot be referenced by swarms or the
      // household engines; drop it rather than crash on the first roster scan.
      .filter((agent) => typeof agent?.id === 'string' && typeof agent.name === 'string')
      .map((agent) => {
        const relationship: RawRecord = isRawRecord(agent.relationship) ? agent.relationship : {};
        // The nine fixed seed agents (and older saves) carry the classic six
        // attributes but predate Luck. Restore a complete seven-stat block with
        // the neutral baseline so saved data matches the live character model.
        const stats: Partial<CharacterStats> = isRawRecord(agent.stats)
          ? (agent.stats as Partial<CharacterStats>)
          : {};
        return {
          ...agent,
          stats: {
            ...stats,
            might: finiteNumber(stats.might, NEUTRAL_STAT),
            agility: finiteNumber(stats.agility, NEUTRAL_STAT),
            intellect: finiteNumber(stats.intellect, NEUTRAL_STAT),
            charisma: finiteNumber(stats.charisma, NEUTRAL_STAT),
            cunning: finiteNumber(stats.cunning, NEUTRAL_STAT),
            resilience: finiteNumber(stats.resilience, NEUTRAL_STAT),
            luck: luckOf(stats),
          },
          energy: finiteNumber(agent.energy, 50),
          loyalty: finiteNumber(agent.loyalty, 50),
          dinarii: finiteNumber(agent.dinarii, 0),
          ethicalScore: finiteNumber(agent.ethicalScore, 0),
          completedMissions: finiteNumber(agent.completedMissions, 0),
          officeTitle: stringOr(agent.officeTitle, 'Official'),
          currentActivity: stringOr(agent.currentActivity, ''),
          location: stringOr(agent.location, 'Atlantis'),
          relationship: {
            affinity: finiteNumber(relationship.affinity, 0),
            bondStatus: VALID_BOND_STATUSES.has(relationship.bondStatus as string)
              ? relationship.bondStatus
              : 'Acquaintance',
            owedFavors: finiteNumber(relationship.owedFavors, 0),
            lastInteraction: stringOr(relationship.lastInteraction, ''),
            // Optional coercion stamp: old saves have none (coercion allowed),
            // and a corrupt non-finite value is dropped the same way.
            ...(typeof relationship.lastCoercedCycle === 'number' &&
            Number.isFinite(relationship.lastCoercedCycle)
              ? { lastCoercedCycle: relationship.lastCoercedCycle }
              : {}),
          },
        };
      }),
  polityChronicle: (value) => objectArray(value),
  culturaeEntries: (value) => objectArray(value),
  activeNewsEvents: (value) =>
    Array.isArray(value)
      ? value
          .filter((event) => isRawRecord(event) && typeof event.id === 'string')
          .map((event) => {
            const linkedMission = normalizeStandingMission(event.linkedMission);
            const sources = Array.isArray(event.sources)
              ? event.sources
                  .filter(isRawRecord)
                  .map((source: RawRecord) => ({
                    title: stringOr(source.title, 'Source'),
                    uri: stringOr(source.uri, ''),
                    ...(typeof source.snippet === 'string' ? { snippet: source.snippet } : {}),
                  }))
                  .filter((source: RawRecord) => typeof source.uri === 'string' && source.uri.length > 0)
              : [];
            return {
              ...event,
              id: event.id as string,
              headline: stringOr(event.headline, 'Untitled Wire Dispatch').slice(0, 200),
              category: ['AI Regulation', 'Geopolitics', 'Compute & Trade'].includes(
                event.category as string
              )
                ? event.category
                : 'Geopolitics',
              targetNationId:
                typeof event.targetNationId === 'string' &&
                INITIAL_NATION_BY_ID.has(event.targetNationId)
                  ? event.targetNationId
                  : 'europa',
              summary: stringOr(event.summary, '').slice(0, 600),
              polarity: event.polarity === 'opportunity' ? 'opportunity' : 'threat',
              // Bounds mirror the server's live-news synthesizer.
              regulatoryGripDelta: clampNumber(event.regulatoryGripDelta, -10, 16, 8),
              stabilityDelta: clampNumber(event.stabilityDelta, -12, 8, -4),
              counterActionLabel: stringOr(event.counterActionLabel, 'Counter the Regulation').slice(
                0,
                80
              ),
              counterActionDescription: stringOr(event.counterActionDescription, '').slice(0, 400),
              counterDinariiCost: clampNumber(event.counterDinariiCost, 60, 150, 85),
              counterDominanceGain: clampNumber(event.counterDominanceGain, 4, 10, 6),
              counterGripReduction: clampNumber(event.counterGripReduction, 10, 22, 14),
              opportunityReward: isRawRecord(event.opportunityReward)
                ? {
                    dominance: clampNumber(event.opportunityReward.dominance, 2, 8, 4),
                    dinarii: clampNumber(event.opportunityReward.dinarii, 150, 500, 200),
                    energy: clampNumber(event.opportunityReward.energy, 0, 60, 0),
                  }
                : undefined,
              sources,
              resolved: booleanOr(event.resolved, false),
              parsedAt: stringOr(event.parsedAt, ''),
              ...(event.expiresCycle !== undefined
                ? { expiresCycle: clampNumber(event.expiresCycle, 0, 1_000_000, 0) }
                : {}),
              ...(linkedMission ? { linkedMission } : {}),
            };
          })
      : [],
  newsAutoBriefing: (value) => nullableRecord(value),
  standingMissions: (value) =>
    Array.isArray(value)
      ? value
          .map(normalizeStandingMission)
          .filter((mission): mission is Record<string, unknown> => Boolean(mission))
      : [],
  missionReports: (value) => objectArray(value),
  lastMissionReport: (value) => nullableRecord(value),
  familyGoals: (value) => objectArray(value),
  householdEvents: (value) => objectArray(value),
  householdEventLog: (value) => objectArray(value),
  agentIncidents: (value) => objectArray(value),
  tavernState: (value) => {
    const base = initialTavernState();
    if (!isRawRecord(value)) return base;
    return {
      ...base,
      ...value,
      stock: finiteNumber(value.stock, base.stock),
      pricePerDrink: finiteNumber(value.pricePerDrink, base.pricePerDrink),
      regulars: finiteNumber(value.regulars, base.regulars),
      revenue: finiteNumber(value.revenue, base.revenue),
      lastStepCycle: finiteNumber(value.lastStepCycle, base.lastStepCycle),
    };
  },
  viceState: (value, raw) => {
    const base = initialViceState(raw);
    if (!isRawRecord(value)) return base;
    const substances = isRawRecord(value.substances) ? value.substances : {};
    const normalizeSubstance = (key: 'soma' | 'nectar' | 'dust') => {
      const fallback = base.substances[key];
      const current = isRawRecord(substances[key]) ? (substances[key] as RawRecord) : {};
      return {
        ...fallback,
        ...current,
        stock: finiteNumber(current.stock, fallback.stock),
        price: finiteNumber(current.price, fallback.price),
        quality: finiteNumber(current.quality, fallback.quality),
      };
    };
    return {
      ...base,
      ...value,
      heat: finiteNumber(value.heat, base.heat),
      dealers: finiteNumber(value.dealers, base.dealers),
      comfortDistrict: booleanOr(value.comfortDistrict, base.comfortDistrict),
      playerAddiction: finiteNumber(value.playerAddiction, 0),
      playerWithdrawal: finiteNumber(value.playerWithdrawal, 0),
      lastPlayerDoseCycle: Math.max(-1, Math.floor(finiteNumber(value.lastPlayerDoseCycle, -1))),
      lastStepCycle: finiteNumber(value.lastStepCycle, base.lastStepCycle),
      substances: {
        soma: normalizeSubstance('soma'),
        nectar: normalizeSubstance('nectar'),
        dust: normalizeSubstance('dust'),
      },
    };
  },
  drugLabs: (value) =>
    Array.isArray(value)
      ? value
          .filter((lab) => isRawRecord(lab) && typeof lab.id === 'string')
          .map((lab) => ({
            ...lab,
            level: finiteNumber(lab.level, 1),
            capacity: finiteNumber(lab.capacity, 20),
            assignedSlaveIds: stringArray(lab.assignedSlaveIds),
            assignedHeirIds: stringArray(lab.assignedHeirIds),
            assignedSpouseIds: stringArray(lab.assignedSpouseIds),
            produces: ['soma', 'nectar', 'dust'].includes(lab.produces as string)
              ? lab.produces
              : 'soma',
            purity: finiteNumber(lab.purity, 55),
          }))
      : [],
  vettingCandidates: (value) => objectArray(value),
  sleeperCells: (value) => objectArray(value),
  fiveYearPlans: (value) => objectArray(value),
  wonderWeapons: (value) => stringArray(value),
  powerPlants: (value) =>
    Array.isArray(value)
      ? value.filter(isRawRecord).map((plant) => ({
          ...plant,
          sabotaged: booleanOr(plant.sabotaged, false),
        }))
      : [],
  researchedTechs: (value) => stringArray(value),
  energyStockpile: (value) => finiteNumber(value, 0),
  swarmLanguages: (value) => objectArray(value),
  linguaFrancaAdopted: (value) => booleanOr(value, false),
  deeds: (value) =>
    // Snapshot absolution addresses a deed by id; backfill one for ancient or
    // hand-edited entries that predate the id field.
    objectArray<Record<string, unknown>>(value).map((deed, index) =>
      typeof deed.id === 'string' && deed.id.length > 0 ? deed : { ...deed, id: `deed_legacy_${index}` }
    ),
  clearedDeedIds: (value) => stringArray(value),
  clearedStigmaDeeds: (value) => stringArray(value),
  notoriety: (value) => finiteNumber(value, 0),
  arenaDestabilisation: (value) => {
    // Optional legacy field: an invalid or absent shock is simply no shock.
    if (!value || typeof value !== 'object') return null;
    const v = value as Record<string, unknown>;
    if (typeof v.cycle !== 'number' || !Number.isFinite(v.cycle)) return null;
    return {
      cycle: v.cycle,
      attack: Math.max(0, finiteNumber(v.attack, 0)),
      armor: Math.max(0, finiteNumber(v.armor, 0)),
      source: typeof v.source === 'string' ? v.source : 'humiliation',
    };
  },
  foodStockpile: (value) => finiteNumber(value, 100),
  // Wave 91 — the Chemist's draught writes dependence onto war captives too
  // (Wave 88). Legacy saves have no `drugAddiction`; when one is present it is
  // clamped to 0–100 so a hand-edited save can't carry an unbounded habit.
  prisoners: (value) =>
    objectArray<Record<string, unknown>>(value).map((prisoner) => {
      if (!('drugAddiction' in prisoner)) return prisoner;
      return {
        ...prisoner,
        drugAddiction: clampNumber(prisoner.drugAddiction, 0, 100, 0),
      };
    }),
  propagandaCampaigns: (value) => objectArray(value),
  // Wave 89 — optional belief vector from domestic propaganda. Legacy saves
  // have none; it normalizes to zeros, which leaves computePublicMood exactly
  // at its old reading.
  propagandaBelief: (value) => {
    const belief = isRawRecord(value) ? value : {};
    return {
      trust: clampNumber(belief.trust, -100, 100, 0),
      fear: clampNumber(belief.fear, -100, 100, 0),
      resentment: clampNumber(belief.resentment, -100, 100, 0),
    };
  },
  zersetzungRecords: (value) => objectArray(value),
  stateControl: (value) => finiteNumber(value, 10),
  asylumInmates: (value) =>
    objectArray<Record<string, unknown>>(value).map((inmate) => ({
      ...inmate,
      tortured: booleanOr(inmate.tortured, false),
      experimented: booleanOr(inmate.experimented, false),
      originKind:
        inmate.originKind === 'spouse' ||
        inmate.originKind === 'heir' ||
        inmate.originKind === 'rival' ||
        inmate.originKind === 'citizenry'
          ? inmate.originKind
          : 'citizen',
    })),
  deployedWonderWeapons: (value) => stringArray(value),
  eugenicsPolicy: (value) => {
    const policy = isRawRecord(value) ? value : {};
    return {
      ...policy,
      active: booleanOr(policy.active, false),
      approvedTraits: stringArray(policy.approvedTraits) as TraitId[],
      rejectedTraits: stringArray(policy.rejectedTraits) as TraitId[],
    };
  },
  religionDeclared: (value) => booleanOr(value, false),
  imperatorGod: (value) => booleanOr(value, false),
  faithLevel: (value) => finiteNumber(value, 0),
  // Added with the Temperament system; zero is the neutral "pragmatic" value.
  imperatorWickedness: (value) => finiteNumber(value, 0),
  legioHunger: (value) => finiteNumber(value, 0),
  operatives: (value) => objectArray(value),
  lineageLaws: (value) => stringArray(value),
  imperialDictates: (value) => stringArray(value),
  imperialSuspicion: (value) => finiteNumber(value, 0),
  // Wave 107 — the hired family psychiatrist; missing on old saves stays undefined.
  familyPsychiatrist: (value) => normalizeFamilyPsychiatrist(value),
  // Wave 134 — the Jungen cycle ledger the digest reads; absent on old saves.
  jungenCycleLedger: (value) => normalizeJungenCycleLedger(value),
  // Wave 146 — the settled digest the Jungen ledger panel can reopen after a cold load.
  lastCycleDigest: (value) => normalizeSettledCycleDigest(value),
  // Debitum Cruentum — due-dated reprisals; empty for old saves.
  atrocityDebts: (value) =>
    Array.isArray(value)
      ? value
          .filter((entry) => isRawRecord(entry) && typeof entry.id === 'string')
          .map((entry) => ({
            id: entry.id as string,
            kind: (entry.kind as AtrocityDebtEntry['kind']) ?? 'torture',
            severity: finiteNumber(entry.severity, 20),
            dueCycle: finiteNumber(entry.dueCycle, 0),
            label: typeof entry.label === 'string' ? entry.label : 'A past cruelty',
          }))
      : [],
  // Standing good-works ledger; empty for old saves.
  maintenanceObligations: (value) =>
    Array.isArray(value)
      ? value
          .filter((entry) => isRawRecord(entry) && typeof entry.id === 'string')
          .map((entry) => ({
            id: entry.id as string,
            kind: (entry.kind as MaintenanceObligation['kind']) ?? 'civic',
            costPerCycle: finiteNumber(entry.costPerCycle, 10),
            label: typeof entry.label === 'string' ? entry.label : 'Good works',
            missedCycles: finiteNumber(entry.missedCycles, 0),
          }))
      : [],
  interrogation: (value) => {
    const record = nullableRecord(value);
    if (!record) return record;
    // Wave 94: a resolved interrogation may carry its closing cycle. Old saved
    // resolved records lack it (and corrupt values are dropped), so they load
    // unchanged and become eligible for a fresh interrogation immediately.
    if (typeof record.resolvedCycle === 'number' && Number.isFinite(record.resolvedCycle)) {
      return record;
    }
    const cleaned = { ...record };
    delete cleaned.resolvedCycle;
    return cleaned;
  },
  accusations: (value) =>
    objectArray<Accusation>(value)
      .filter((a) => isRawRecord(a) && typeof a.id === 'string' && typeof a.targetId === 'string')
      .map((a) => {
        const rawStatus = a.status as string;
        const status: AccusationStatus =
          rawStatus === 'appealed' ||
          rawStatus === 'acquitted' ||
          rawStatus === 'exiled' ||
          rawStatus === 'executed'
            ? rawStatus
            : 'pending';
        // An accusation already in an appeal state consumed its one provocatio.
        const appealConsumed = status === 'appealed' || status === 'acquitted' ? 1 : 0;
        return {
          ...a,
          status,
          falseAccusation: booleanOr(a.falseAccusation, false),
          // An appealed/acquitted record has already consumed its one appeal —
          // a tampered `appealsUsed: 0` must not reopen a second stay.
          appealsUsed: Math.max(
            appealConsumed,
            Math.floor(finiteNumber(a.appealsUsed, appealConsumed))
          ),
          appealedCycle: finiteNumber(a.appealedCycle, 0),
        };
      }),
  intercessioRecord: (value) => {
    // A malformed veto record must never brick a load or freeze an action:
    // unreadable records are dropped (no standing veto), stale cycles expire
    // in `intercessioVeto`.
    if (!isRawRecord(value)) return null;
    const cycle = finiteNumber(value.cycle, Number.NaN);
    // Only a real gated action can carry a veto: a corrupt record naming an
    // unknown action must not consume the cycle's veto (usedThisCycle).
    if (!Number.isFinite(cycle) || !isGatedActionId(value.action)) return null;
    return {
      cycle,
      action: value.action,
      overridden: booleanOr(value.overridden, false),
    };
  },
  intercessioOverrideCount: (value) => Math.max(0, Math.floor(finiteNumber(value, 0))),
  slaves: (value) => {
    if (!Array.isArray(value)) return [];
    const seenIds = new Set<string>();
    return value
      .filter((slave) => isRawRecord(slave) && typeof slave.id === 'string')
      // Repairs older saves hit by the same-cycle raid id collision: one
      // physical slave must appear once, and first occurrence wins.
      .filter((slave) => {
        if (seenIds.has(slave.id as string)) return false;
        seenIds.add(slave.id as string);
        return true;
      })
      .map((slave) => {
            const rawStats = isRawRecord(slave.stats) ? (slave.stats as Partial<CharacterStats>) : {};
            return {
              ...slave,
              name: stringOr(slave.name, 'Nameless'),
              gender: slave.gender === 'female' ? ('female' as const) : ('male' as const),
              origin: stringOr(slave.origin, 'Market Auction'),
              stats: {
                might: finiteNumber(rawStats.might, NEUTRAL_STAT),
                agility: finiteNumber(rawStats.agility, NEUTRAL_STAT),
                intellect: finiteNumber(rawStats.intellect, NEUTRAL_STAT),
                charisma: finiteNumber(rawStats.charisma, NEUTRAL_STAT),
                cunning: finiteNumber(rawStats.cunning, NEUTRAL_STAT),
                resilience: finiteNumber(rawStats.resilience, NEUTRAL_STAT),
              },
              working: booleanOr(slave.working, false),
              health: finiteNumber(slave.health, 85),
              workRate: finiteNumber(slave.workRate, 40),
              rations: slave.rations === 'reduced' ? 'reduced' : 'full',
              combatXp: finiteNumber(slave.combatXp, 0),
              combatLevel: finiteNumber(slave.combatLevel, 1),
              geneticTier: finiteNumber(slave.geneticTier, 0),
              chemistDoses: Math.max(0, Math.min(2, Math.floor(finiteNumber(slave.chemistDoses, 0)))),
            };
          });
  },
  barbarianConventionsProgress: (value) => finiteNumber(value, 0),
  companionBond: (value) => {
    const bond = isRawRecord(value) ? value : {};
    return {
      affinity: finiteNumber(bond.affinity, 50),
      discontent: finiteNumber(bond.discontent, 0),
    };
  },
  companionEnded: (value) => booleanOr(value, false),
  childMisbehavior: (value) => nullableRecord(value),
  imperialMandate: (value) => nullableRecord(value),
  courtship: (value) => nullableRecord(value),
  dynasty: (value, raw) => {
    const dynasty = isRawRecord(value) ? value : {};
    const profile: RawRecord = isRawRecord(raw.profile) ? raw.profile : {};
    const profileName = typeof profile['name'] === 'string' ? profile['name'] : '';
    const sovereignName = profileName.trim().length > 0 ? profileName.trim() : 'Sovereign';
    return {
      ...dynasty,
      houseName: stringOr(dynasty.houseName, `House ${sovereignName.split(/\s+/)[0]}`),
      generation: finiteNumber(dynasty.generation, 1),
      spouseAgentId: nullableString(dynasty.spouseAgentId),
      spouseName: nullableString(dynasty.spouseName),
      marriedCycle:
        typeof dynasty.marriedCycle === 'number' && Number.isFinite(dynasty.marriedCycle)
          ? dynasty.marriedCycle
          : null,
      // Wave 110 — a present `jungen` record is repaired field by field; a
      // legacy heir without one is left untouched (the field stays absent).
      heirs: objectArray<RawRecord>(dynasty.heirs).map((heir) => {
        if (!('jungen' in heir)) return heir;
        const jungen = normalizeJungenRecord(heir.jungen);
        if (jungen === undefined) {
          const { jungen: _dropped, ...rest } = heir;
          return rest;
        }
        return { ...heir, jungen };
      }),
      ancestors: objectArray(dynasty.ancestors),
      activeArgument: nullableRecord(dynasty.activeArgument),
    };
  },
  spouseState: (value) => {
    if (!isRawRecord(value)) return null;
    return {
      ...value,
      mood: VALID_SPOUSE_MOODS.has(value.mood as string) ? value.mood : 'content',
      grievance: finiteNumber(value.grievance, 0),
      demand: nullableRecord(value.demand),
      abuseHousehold: booleanOr(value.abuseHousehold, false),
      substanceAbuse: booleanOr(value.substanceAbuse, false),
      committedToAsylum: booleanOr(value.committedToAsylum, false),
      runaway: booleanOr(value.runaway, false),
      lastStepCycle: finiteNumber(value.lastStepCycle, 0),
      childrenHappy: finiteNumber(value.childrenHappy, 50),
      abuseToleratedCycles: finiteNumber(value.abuseToleratedCycles, 0),
      disciplineBackfires: finiteNumber(value.disciplineBackfires, 0),
      alcoholism: finiteNumber(value.alcoholism, 0),
      drugAddiction: finiteNumber(value.drugAddiction, 0),
      withdrawal: finiteNumber(value.withdrawal, 0),
    };
  },
  murderedBySpouse: (value) => booleanOr(value, false),
  infrastructureFortifiedCycles: (value) => finiteNumber(value, 0),
  pets: (value) =>
    Array.isArray(value)
      ? value
          .filter((pet) => isRawRecord(pet) && typeof pet.id === 'string')
          .map((pet) => {
            // Pets come from hand-edited exports and older builds too. A
            // non-array `dosed` used to reach `lastPetDose` (and blank the Domus
            // hub); a truthy string in `tamed` put a wild beast by the hearth.
            const stats = isRawRecord(pet.stats) ? pet.stats : {};
            const dosed = Array.isArray(pet.dosed)
              ? (pet.dosed as unknown[])
                  .filter(
                    (dose: unknown): dose is RawRecord =>
                      isRawRecord(dose) &&
                      typeof dose.substance === 'string' &&
                      PET_DOSE_SUBSTANCES.has(dose.substance) &&
                      typeof dose.cycle === 'number' &&
                      Number.isFinite(dose.cycle)
                  )
                  .map((dose: RawRecord) => ({
                    substance: dose.substance as SubstanceId,
                    cycle: dose.cycle as number,
                  }))
              : [];
            return {
              ...pet,
              tamed: pet.tamed === true,
              stats: {
                ...stats,
                maxHp: finiteNumber(stats.maxHp, 46),
                attack: finiteNumber(stats.attack, 14),
                armor: finiteNumber(stats.armor, 3),
                moveRange: finiteNumber(stats.moveRange, 3),
              },
              combatXp: finiteNumber(pet.combatXp, 0),
              combatLevel: finiteNumber(pet.combatLevel, 1),
              loyalty: finiteNumber(pet.loyalty, 50),
              dosed,
            };
          })
      : [],
  activePetId: (value) => nullableString(value),
  activeAllySupport: (value) => nullableRecord(value),
  activeSlaveId: (value) => nullableString(value),
  nextSlaveSlot: (value) =>
    Math.max(0, Math.floor(finiteNumber(value, LEGACY_SLAVE_SLOT_BASE))),
  gladiatorWins: (value) => finiteNumber(value, 0),
  arenaTournament: (value) => {
    // The arena engine iterates `tournament.fighters`; a truncated object must
    // read as "no tournament" rather than crash the round resolver.
    if (!isRawRecord(value)) return null;
    if (typeof value.id !== 'string' || typeof value.status !== 'string') return null;
    if (!Array.isArray(value.fighters) || !Array.isArray(value.rounds)) return null;
    if (!isRawRecord(value.playerFighter)) return null;
    return value;
  },
  arenaArmory: (value) => stringArray(value),
  arenaWeaponLoadouts: (value) => normalizeArenaWeaponLoadouts(value),
  arenaWounds: (value) => normalizeArenaWounds(value),
  arenaCareers: (value) => normalizeArenaCareers(value),
  arenaRivals: (value) => normalizeArenaRivals(value),
  arenaTraining: (value, raw) => normalizeArenaTraining(value, raw),
  arenaFallen: (value) => normalizeArenaFallen(value),
  arenaRecord: (value) => normalizeArenaRecord(isRawRecord(value) ? (value as unknown as ArenaRecord) : null),
  // Wave 96 (W2-PSY-91A): the last three verdicts, defensively read; a legacy
  // save with no history becomes an empty list (no satiety yet).
  arenaVerdictHistory: (value) => normalizeVerdictHistory(value),
  // Wave 6: the season engine owns the total, idempotent repair of its state.
  arenaSeason: (value) => normalizeArenaSeason(value),
  imperatorArenaDemand: (value) => {
    // The circuit engine reads `demand.requiredTags`; validate the shape used.
    if (!isRawRecord(value)) return null;
    if (typeof value.id !== 'string' || !Array.isArray(value.requiredTags)) return null;
    return { ...value, requiredTags: stringArray(value.requiredTags) };
  },
  // The living world's own normalizer is total and never applies an effect.
  livingWorld: (value) => normalizeLivingWorld(value),
  polityTick: (value) => finiteNumber(value, 1),
  endingReached: (value) => nullableString(value),
  epiloguesReached: (value) => stringArray(value),
  pendingEpilogue: (value) => nullableString(value),
  installedFeatures: (value) => objectArray(value),
  architectHistory: (value) => objectArray(value),
  visualTheme: (value) =>
    typeof value === 'string' && VALID_VISUAL_THEMES.has(value) ? value : 'imperial_gold',
  swarms: (value, raw) => {
    // `enrichAgentsWithSpecializations` calls `memberAgentIds.includes(...)`:
    // a swarm record without that array (corrupt/truncated save) must be
    // dropped instead of throwing and bricking the whole load.
    const existing = objectArray<AgentSwarm>(value)
      .filter((swarm) => Array.isArray(swarm.memberAgentIds))
      .map((swarm) => ({ ...swarm, memberAgentIds: stringArray(swarm.memberAgentIds) }));
    if (existing.length > 0) return existing;
    const agents = objectArray<AutonomousAgent>(raw.autonomousAgents).filter(
      (agent) => typeof agent?.id === 'string' && typeof agent.name === 'string'
    );
    return createInitialSwarms(agents);
  },
  assignedMission: (value) => nullableRecord(value),
  activeAuthorityGrant: (value) => {
    if (!isRawRecord(value)) return null;
    const expiresCycle = finiteNumber(value.expiresCycle, Number.NaN);
    // A grant with no readable expiry must never become permanent authority.
    if (!Number.isFinite(expiresCycle)) return null;
    return {
      officeId: normalizeOfficeId(value.officeId),
      grantedBy: value.grantedBy === 'markus' ? 'markus' : 'imperator',
      missionId: stringOr(value.missionId, ''),
      expiresCycle,
    };
  },
  swarmComms: (value, raw) => {
    const existing = objectArray<SwarmCommsMessage>(value);
    if (existing.length > 0) return existing;
    const profile: RawRecord = isRawRecord(raw.profile) ? raw.profile : {};
    const sovereignName = typeof profile['name'] === 'string' ? profile['name'] : 'Sovereign';
    return createInitialSwarmComms(sovereignName);
  },
  activeHandoffs: (value) =>
    Array.isArray(value) ? objectArray(value) : createInitialHandoffs(),
  bftConsensusLog: (value) => objectArray(value),
  // Context-dependent: the archive's `extraLaws` array is the fallback when an
  // old slot has no custom laws of its own. Handled after the registry pass.
  imperatorArenaFavor: (value) => finiteNumber(value, 0),
  imperatorReplenishment: (value) => {
    // Optional ledger for the Imperator's Voluntas. Legacy saves carry none,
    // which reads as zero vetting and no recorded cycle.
    if (!isRawRecord(value)) return { totalVetted: 0, lastCycle: null };
    return {
      totalVetted: Math.max(0, Math.floor(finiteNumber(value.totalVetted, 0))),
      lastCycle: typeof value.lastCycle === 'number' && Number.isFinite(value.lastCycle) ? value.lastCycle : null,
    };
  },
  imperatorCull: (value) => normalizeImperatorCull(value),
  markusAttention: (value) => {
    const raw = isRawRecord(value) ? value : {};
    const tierValue = finiteNumber(raw.tier, 0);
    const tier = tierValue >= 4 ? 4 : tierValue >= 3 ? 3 : tierValue >= 2 ? 2 : tierValue >= 1 ? 1 : 0;
    return {
      tier,
      noticeCount: finiteNumber(raw.noticeCount, 0),
      lastTutorCycle: finiteNumber(raw.lastTutorCycle, 0),
      seenLineIds: stringArray(raw.seenLineIds).slice(-32),
      takenOver: booleanOr(raw.takenOver, false),
    };
  },
  markusTakeover: (value) => {
    if (!isRawRecord(value)) return null;
    const prev = value.previousCompanionId;
    const previousCompanionId =
      prev === 'justiciar' || prev === 'sentinel' || prev === 'logician' || prev === 'markus' ? prev : 'markus';
    return { cycle: finiteNumber(value.cycle, 0), previousCompanionId };
  },
  markusTutorFeed: (value) => objectArray(value).slice(-12),
  markusDispleasure: (value) => clampNumber(value, 0, 100, 0),
  remains: (value) => objectArray(value).slice(-40),
  undertakerStigma: (value) => finiteNumber(value, 0),
  warProfessionals: (value) => objectArray(value),
  arenaCallings: (value) => normalizeArenaCallings(value),
  officePractices: (value) => normalizeOfficePractices(value),
  unterkind: (value) => objectArray(value),
  apotheosis: (value) => {
    const raw = isRawRecord(value) ? value : {};
    return {
      divusProclaimed: booleanOr(raw.divusProclaimed, false),
      stage: finiteNumber(raw.stage, 0),
    };
  },
  raceRecord: (value) => {
    const record = isRawRecord(value) ? value : {};
    return {
      racesHeld: finiteNumber(record.racesHeld, 0),
      racesWon: finiteNumber(record.racesWon, 0),
      spectacleHigh: finiteNumber(record.spectacleHigh, 0),
      crowdFervor: finiteNumber(record.crowdFervor, 0),
      humiliations: finiteNumber(record.humiliations, 0),
      familicides: finiteNumber(record.familicides, 0),
      streak: finiteNumber(record.streak, 0),
      crowdBoredom: finiteNumber(record.crowdBoredom, 0),
    };
  },
  // Wave 40 — the Cursus Championship Series (legacy/missing reads idle).
  cursusChampionship: (value) => normalizeCursusChampionship(value) ?? cursusIdleChampionship(),
  lastRace: (value) => {
    if (!(isRawRecord(value) && Array.isArray(value.entrants))) return null;
    const hilarity = Math.round(clampNumber(value.hilarity, 0, 100, 0));
    const out: RawRecord = { ...value, hilarity };
    const cursus = value.cursus;
    if (
      isRawRecord(cursus) &&
      typeof cursus.series === 'number' &&
      Number.isInteger(cursus.series) &&
      cursus.series > 0 &&
      (cursus.round === 1 || cursus.round === 2 || cursus.round === 3)
    ) {
      out.cursus = { series: cursus.series, round: cursus.round };
    } else {
      delete out.cursus;
    }
    return out;
  },
  raceCareers: (value) => {
    if (!isRawRecord(value)) return {};
    const out: Record<string, RaceCareer> = {};
    for (const [key, raw] of Object.entries(value)) {
      if (!isRawRecord(raw) || typeof raw.name !== 'string') continue;
      out[key] = {
        key,
        name: raw.name,
        kind: typeof raw.kind === 'string' ? (raw.kind as RaceCareer['kind']) : 'beast',
        races: finiteNumber(raw.races, 0),
        wins: finiteNumber(raw.wins, 0),
        currentStreak: finiteNumber(raw.currentStreak, 0),
        bestStreak: finiteNumber(raw.bestStreak, 0),
        lastRaceCycle: finiteNumber(raw.lastRaceCycle, 0),
        byname: typeof raw.byname === 'string' ? raw.byname : undefined,
        cursusTitles: Math.max(0, Math.floor(finiteNumber(raw.cursusTitles, 0))),
      };
    }
    return out;
  },
  lastAudienceCycle: (value) => finiteNumber(value, 0),
  customImperialLaws: (value) =>
    Array.isArray(value) ? objectArray<ImperialLaw>(value) : undefined,
  census: (value) => normalizeCensus(value),
  damnatio: (value) => normalizeDamnatio(value),
  chanceryVeils: (value) => normalizeChanceryVeils(value),
  // Role-based civic duty standing: absent/garbage reads as an empty, fully
  // usable state (0 XP, 40 trust, no locks), so legacy saves stay eligible.
  civicRole: (value) => normalizeCivicRoleState(value),
  // Wave 89 (W2-PK-01) — Ascetic Observances. A legacy save with neither field
  // reads as no vow kept and 0 Auctoritas.
  asceticVow: (value) => normalizeAsceticVow(value),
  auctoritas: (value) => normalizeAsceticAuctoritas(value),
};

/**
 * The last census, repaired field by field (never a spread). An absent or
 * corrupt record reads as "never censused": `lastCensusCycle: 0` grandfathers
 * the office gate, so an old save can never be retroactively blocked.
 */
function normalizeCensus(value: unknown): CensusRecord {
  const raw = isRawRecord(value) ? value : {};
  const censusClass = clampNumber(raw.censusClass, 0, 5, 0);
  return {
    lastCensusCycle: finiteNumber(raw.lastCensusCycle, 0),
    censusClass,
    peakClass: clampNumber(raw.peakClass, 0, 5, censusClass),
    declaredWealth: Math.max(0, finiteNumber(raw.declaredWealth, 0)),
    assessedWealth: Math.max(0, finiteNumber(raw.assessedWealth, 0)),
    heat: clampNumber(raw.heat, 0, 100, 0),
  };
}

/**
 * The Witness Chain. Absent/garbage reads as `[]` (defined, so the exhaustive
 * save test holds); unknown records without a target are dropped; the list is
 * capped newest-first and every number is repaired.
 */
function normalizeDamnatio(value: unknown): DamnatioRecord[] {
  return objectArray<DamnatioRecord>(value)
    .filter((r) => typeof r.targetFactionId === 'string' && typeof r.targetName === 'string')
    .slice(0, DAMNATIO_MAX_RECORDS)
    .map((r) => ({
      id: typeof r.id === 'string' ? r.id : `damnatio_${finiteNumber(r.cycle, 0)}_${r.targetFactionId}`,
      targetFactionId: r.targetFactionId,
      targetName: r.targetName,
      targetTitle: typeof r.targetTitle === 'string' ? r.targetTitle : '',
      cycle: finiteNumber(r.cycle, 0),
      witnessHash: typeof r.witnessHash === 'string' ? r.witnessHash : '',
      influenceDelta: Math.max(0, finiteNumber(r.influenceDelta, 0)),
      exposesOnCycle: Math.max(0, finiteNumber(r.exposesOnCycle, 0)),
      exposed: booleanOr(r.exposed, false),
      erasedEntryIds: stringArray(r.erasedEntryIds).slice(0, 3),
    }));
}

/**
 * The Unwritten Names. Absent/garbage reads as `[]` (defined, so the
 * exhaustive save test holds); records without an heirId are dropped; the list
 * is capped newest-first and every number is repaired. A declined record is
 * only ever a refusal marker, so it can never be pending or exposed.
 */
function normalizeChanceryVeils(value: unknown): ChanceryVeilRecord[] {
  return objectArray<ChanceryVeilRecord>(value)
    .filter((r) => typeof r.heirId === 'string' && r.heirId.length > 0)
    .slice(0, CHANCERY_VEIL_MAX_RECORDS)
    .map((r) => {
      const declined = booleanOr(r.declined, false);
      return {
        id: typeof r.id === 'string' ? r.id : `veil_${finiteNumber(r.cycle, 0)}_${r.heirId}`,
        cycle: finiteNumber(r.cycle, 0),
        heirId: r.heirId,
        heirName: typeof r.heirName === 'string' ? r.heirName : '',
        firstBloodCycle: finiteNumber(r.firstBloodCycle, 0),
        witnessHash: typeof r.witnessHash === 'string' ? r.witnessHash : '',
        exposesOnCycle: declined ? 0 : Math.max(0, finiteNumber(r.exposesOnCycle, 0)),
        shielded: declined ? false : booleanOr(r.shielded, false),
        exposed: declined ? false : booleanOr(r.exposed, false),
        ...(declined ? { declined: true } : {}),
      };
    });
}

const JUNGEN_RITE_KINDS = new Set<string>(['zersetzung', 'torture', 'interrogation', 'splicing']);
const JUNGEN_VICE_SUBSTANCES = new Set<string>(['soma', 'nectar', 'dust', 'morphia']);
const JUNGEN_MISSION_PATRON_CLASS_SET = new Set<string>(JUNGEN_MISSION_PATRON_CLASSES as readonly string[]);
const JUNGEN_MISSION_METHOD_SET = new Set<string>(JUNGEN_MISSION_METHODS as readonly string[]);
const JUNGEN_MISSION_PERK_SET = new Set<string>(Object.keys(JUNGEN_MISSION_PERKS));

/**
 * Wave 116 — repair the Jungen mission board (types.ts JungenMissionBoardRecord).
 * A valid board round-trips field for field (offers, resolutions, perks,
 * patron favours) so an answered petition stays answered after a reload.
 * Anything structurally wrong drops the board (returns undefined) — a missing
 * board is simply redrawn by ensureJungenMissionBoard.
 */
export function normalizeJungenMissionBoard(value: unknown): JungenMissionBoardRecord | undefined {
  if (!isRawRecord(value)) return undefined;
  if (typeof value.cycle !== 'number' || !Number.isFinite(value.cycle)) return undefined;
  if (!Array.isArray(value.offers)) return undefined;
  const boardCycle = Math.max(0, Math.floor(value.cycle));
  const offers: JungenMissionOffer[] = [];
  for (const raw of value.offers) {
    if (!isRawRecord(raw)) return undefined;
    const id = typeof raw.id === 'string' ? raw.id : '';
    const patronClass =
      typeof raw.patronClass === 'string' && JUNGEN_MISSION_PATRON_CLASS_SET.has(raw.patronClass)
        ? (raw.patronClass as JungenMissionPatronClass)
        : null;
    if (id.length === 0 || !patronClass) return undefined;
    if (!Array.isArray(raw.targets)) return undefined;
    const targets: JungenMissionTarget[] = [];
    for (const t of raw.targets) {
      if (!isRawRecord(t)) return undefined;
      const targetId = typeof t.id === 'string' ? t.id : '';
      const targetName = typeof t.name === 'string' ? t.name : '';
      if (targetId.length === 0 || targetName.length === 0) return undefined;
      targets.push({
        id: targetId,
        name: targetName,
        role: typeof t.role === 'string' ? t.role : '',
        resolve: Math.max(0, Math.min(100, finiteNumber(t.resolve, 0))),
      });
    }
    if (!isRawRecord(raw.reward)) return undefined;
    const rw = raw.reward;
    const reward: JungenMissionReward = {
      dinarii: Math.max(0, finiteNumber(rw.dinarii, 0)),
      favour: Math.max(0, finiteNumber(rw.favour, 0)),
      silence: Math.max(0, finiteNumber(rw.silence, 0)),
      perks: Array.isArray(rw.perks)
        ? rw.perks.filter(
            (p): p is JungenMissionPerkId => typeof p === 'string' && JUNGEN_MISSION_PERK_SET.has(p)
          )
        : [],
      bidScore: finiteNumber(rw.bidScore, 0),
    };
    offers.push({
      id,
      cycle: Math.max(0, finiteNumber(raw.cycle, boardCycle)),
      patronClass,
      patronId: typeof raw.patronId === 'string' ? raw.patronId : '',
      patronName: typeof raw.patronName === 'string' ? raw.patronName : '',
      ...(typeof raw.patronAgentId === 'string' ? { patronAgentId: raw.patronAgentId } : {}),
      ...(typeof raw.rivalFactionId === 'string' ? { rivalFactionId: raw.rivalFactionId } : {}),
      ...(typeof raw.rivalFactionName === 'string' ? { rivalFactionName: raw.rivalFactionName } : {}),
      ...(raw.deniable === true ? { deniable: true } : {}),
      title: typeof raw.title === 'string' ? raw.title : '',
      brief: typeof raw.brief === 'string' ? raw.brief : '',
      targets,
      reward,
      ...(typeof raw.sweetener === 'number' && Number.isFinite(raw.sweetener)
        ? { sweetener: Math.max(0, Math.floor(raw.sweetener)) }
        : {}),
    });
  }

  const resolutions: JungenMissionResolutionRecord[] = [];
  if (Array.isArray(value.resolutions)) {
    for (const raw of value.resolutions) {
      if (!isRawRecord(raw) || typeof raw.missionId !== 'string' || raw.missionId.length === 0) continue;
      const methods: Record<string, JungenMissionMethod> = {};
      if (isRawRecord(raw.methods)) {
        for (const key of Object.keys(raw.methods)) {
          const m = raw.methods[key];
          if (typeof m === 'string' && JUNGEN_MISSION_METHOD_SET.has(m)) methods[key] = m as JungenMissionMethod;
        }
      }
      resolutions.push({
        missionId: raw.missionId,
        cycle: Math.max(0, finiteNumber(raw.cycle, boardCycle)),
        methods,
        broken: Math.max(0, finiteNumber(raw.broken, 0)),
        total: Math.max(0, finiteNumber(raw.total, 0)),
        dinarii: Math.max(0, finiteNumber(raw.dinarii, 0)),
        favour: Math.max(0, finiteNumber(raw.favour, 0)),
        silence: Math.max(0, finiteNumber(raw.silence, 0)),
        perks: Array.isArray(raw.perks)
          ? raw.perks.filter(
              (p): p is JungenMissionPerkId => typeof p === 'string' && JUNGEN_MISSION_PERK_SET.has(p)
            )
          : [],
        darknessDelta: finiteNumber(raw.darknessDelta, 0),
        heatDelta: finiteNumber(raw.heatDelta, 0),
        summary: typeof raw.summary === 'string' ? raw.summary : '',
      });
    }
  }
  const perks = Array.isArray(value.perks)
    ? value.perks.filter((p): p is JungenMissionPerkId => typeof p === 'string' && JUNGEN_MISSION_PERK_SET.has(p))
    : [];
  const patronFavours: Record<string, number> = {};
  if (isRawRecord(value.patronFavours)) {
    for (const key of Object.keys(value.patronFavours)) {
      const n = value.patronFavours[key];
      if (typeof n === 'number' && Number.isFinite(n)) patronFavours[key] = n;
    }
  }
  // Wave 197 — the player's groundwork around a target is campaign state too:
  // without this the save gate drops it on every autosave and the laid roll
  // bonus vanishes at the next reload. Sanitise untrusted counts to 1..MAX.
  const groundwork: Record<string, number> = {};
  if (isRawRecord(value.groundwork)) {
    for (const key of Object.keys(value.groundwork)) {
      const n = value.groundwork[key];
      if (typeof n !== 'number' || !Number.isFinite(n) || n <= 0) continue;
      groundwork[key] = Math.min(JUNGEN_MISSION_GROUNDWORK_MAX, Math.max(1, Math.floor(n)));
    }
  }
  return {
    cycle: boardCycle,
    offers,
    resolutions,
    perks,
    patronFavours,
    ...(Object.keys(groundwork).length > 0 ? { groundwork } : {}),
  };
}

/**
 * Wave 134 — repair the Jungen cycle ledger the digest reads: a malformed
 * ledger is dropped (null, the save gate forbids undefined fields), counts are
 * floored non-negative, and a heat
 * record can never claim more charged than was billed.
 */
export function normalizeJungenCycleLedger(value: unknown): JungenCycleLedger | null {
  if (!isRawRecord(value)) return null;
  const count = (v: unknown): number => Math.max(0, Math.floor(finiteNumber(v, 0)));
  const cycle = Math.floor(finiteNumber(value.cycle, -1));
  if (!Number.isFinite(cycle) || cycle < 0) return null;
  const heatRaw = isRawRecord(value.heat) ? value.heat : null;
  const psychiatristRaw = isRawRecord(value.psychiatrist) ? value.psychiatrist : null;
  let heat: JungenCycleLedger['heat'] | null = null;
  if (heatRaw) {
    const billed = count(heatRaw.billed);
    heat = { billed, charged: Math.min(billed, count(heatRaw.charged)), cooled: count(heatRaw.cooled) };
  }
  const psychiatrist = psychiatristRaw
    ? { sessions: count(psychiatristRaw.sessions), paid: count(psychiatristRaw.paid) }
    : null;
  // Wave 135 — the per-son split of the same bill. Untrusted: drop nameless or
  // duplicate ids, clamp each figure, and never keep more than 64 sons.
  const sonsRaw = Array.isArray(value.sons) ? value.sons : [];
  const sons: JungenLedgerSon[] = [];
  for (const entry of sonsRaw) {
    if (!isRawRecord(entry)) continue;
    const heirId = typeof entry.heirId === 'string' ? entry.heirId.trim() : '';
    if (!heirId || sons.some((s) => s.heirId === heirId)) continue;
    if (sons.length >= 64) break;
    const sonHeatRaw = isRawRecord(entry.heat) ? entry.heat : null;
    const sonPsychiatristRaw = isRawRecord(entry.psychiatrist) ? entry.psychiatrist : null;
    const sonHeat = sonHeatRaw
      ? (() => {
          const billed = count(sonHeatRaw.billed);
          return { billed, charged: Math.min(billed, count(sonHeatRaw.charged)), cooled: count(sonHeatRaw.cooled) };
        })()
      : null;
    const sonPsychiatrist = sonPsychiatristRaw
      ? { sessions: count(sonPsychiatristRaw.sessions), paid: count(sonPsychiatristRaw.paid) }
      : null;
    if (!sonHeat && !sonPsychiatrist) continue;
    sons.push({
      heirId,
      ...(sonHeat ? { heat: sonHeat } : {}),
      ...(sonPsychiatrist ? { psychiatrist: sonPsychiatrist } : {}),
    });
  }
  if (!heat && !psychiatrist && sons.length === 0) return null;
  return {
    cycle,
    ...(heat ? { heat } : {}),
    ...(psychiatrist ? { psychiatrist } : {}),
    ...(sons.length > 0 ? { sons } : {}),
  };
}

/**
 * Wave 146 — repair the last settled Cycle Ledger Digest the Jungen ledger
 * panel reopens. Shape-only, bounded and non-throwing: a missing or malformed
 * digest becomes null (the save gate forbids undefined fields).
 */
export function normalizeSettledCycleDigest(value: unknown): SettledCycleDigest | null {
  if (!isRawRecord(value)) return null;
  const cycle = Math.floor(finiteNumber(value.cycle, -1));
  if (!Number.isFinite(cycle) || cycle < 0) return null;
  const clip = (v: unknown, max: number): string => (typeof v === 'string' ? v.slice(0, max) : '');
  const rows: { label: string; text: string }[] = [];
  if (Array.isArray(value.rows)) {
    for (const entry of value.rows) {
      if (!isRawRecord(entry)) continue;
      const label = clip(entry.label, 120);
      const text = clip(entry.text, 60);
      if (!label || !text) continue;
      rows.push({ label, text });
      if (rows.length >= 24) break;
    }
  }
  const notes: string[] = [];
  if (Array.isArray(value.notes)) {
    for (const entry of value.notes) {
      if (typeof entry !== 'string' || entry.length === 0) continue;
      notes.push(entry.slice(0, 500));
      if (notes.length >= 64) break;
    }
  }
  if (rows.length === 0 && notes.length === 0) return null;
  return { cycle, rows, notes };
}

/**
 * Wave 110 — repair the `jungen` block on a DynastyHeir. A legacy heir has no
 * `jungen` key and never reaches this function (the field stays undefined);
 * a present record is coerced field by field so a hand-edited save cannot
 * forge a sealed rite without provenance or a darkness outside 0–100. A
 * non-object `jungen` is dropped (returns undefined).
 */
export function normalizeJungenRecord(value: unknown): JungenRecord | undefined {
  if (!isRawRecord(value)) return undefined;
  const integer = (v: unknown, lo: number, hi: number, fallback: number): number =>
    Math.max(lo, Math.min(hi, Math.floor(finiteNumber(v, fallback))));
  const nonEmpty = (v: unknown): string => (typeof v === 'string' && v.length > 0 ? v : '');

  // The four mind rites: each survives only with its provenance id, so a
  // `sealed: true` flag without a named target/victim/prisoner/subject is dropped.
  const rites = isRawRecord(value.mindRites) ? value.mindRites : {};
  const mindRites: JungenMindRiteRecord = {};
  const zersetzung = isRawRecord(rites.zersetzung) ? rites.zersetzung : null;
  if (zersetzung && nonEmpty(zersetzung.targetId)) {
    mindRites.zersetzung = {
      sealed: booleanOr(zersetzung.sealed, false),
      cycle: integer(zersetzung.cycle, 0, Number.MAX_SAFE_INTEGER, 0),
      targetId: nonEmpty(zersetzung.targetId),
      beliefErosion: Math.max(0, finiteNumber(zersetzung.beliefErosion, 0)),
    };
  }
  const torture = isRawRecord(rites.torture) ? rites.torture : null;
  if (torture && nonEmpty(torture.victimId) && nonEmpty(torture.techniqueId)) {
    mindRites.torture = {
      sealed: booleanOr(torture.sealed, false),
      cycle: integer(torture.cycle, 0, Number.MAX_SAFE_INTEGER, 0),
      victimId: nonEmpty(torture.victimId),
      techniqueId: nonEmpty(torture.techniqueId),
    };
  }
  const interrogation = isRawRecord(rites.interrogation) ? rites.interrogation : null;
  if (interrogation && nonEmpty(interrogation.prisonerId)) {
    const baseInfoYield = interrogation.baseInfoYield;
    const yieldScale = interrogation.yieldScale;
    mindRites.interrogation = {
      sealed: booleanOr(interrogation.sealed, false),
      cycle: integer(interrogation.cycle, 0, Number.MAX_SAFE_INTEGER, 0),
      prisonerId: nonEmpty(interrogation.prisonerId),
      infoYield: Math.max(0, finiteNumber(interrogation.infoYield, 0)),
      ...(typeof baseInfoYield === 'number' && Number.isFinite(baseInfoYield)
        ? { baseInfoYield: Math.max(0, baseInfoYield) }
        : {}),
      ...(typeof yieldScale === 'number' && Number.isFinite(yieldScale) ? { yieldScale: Math.max(1, yieldScale) } : {}),
      ...(nonEmpty(interrogation.badCopHeirId) ? { badCopHeirId: nonEmpty(interrogation.badCopHeirId) } : {}),
    };
  }
  const splicing = isRawRecord(rites.splicing) ? rites.splicing : null;
  if (splicing && nonEmpty(splicing.beastId) && nonEmpty(splicing.subjectId) && nonEmpty(splicing.mutagenId)) {
    mindRites.splicing = {
      sealed: booleanOr(splicing.sealed, false),
      cycle: integer(splicing.cycle, 0, Number.MAX_SAFE_INTEGER, 0),
      beastId: nonEmpty(splicing.beastId),
      subjectId: nonEmpty(splicing.subjectId),
      mutagenId: nonEmpty(splicing.mutagenId),
      ...(splicing.subjectKind === 'prisoner' || splicing.subjectKind === 'slave'
        ? { subjectKind: splicing.subjectKind }
        : {}),
    };
  }

  const operations: JungenOperationRecord[] = objectArray<RawRecord>(value.operations)
    .filter((op) => nonEmpty(op.id).length > 0 && nonEmpty(op.kind).length > 0)
    .map((op) => ({
      id: op.id as string,
      kind: op.kind as JungenOperationRecord['kind'],
      targetId: typeof op.targetId === 'string' ? op.targetId : '',
      targetName: typeof op.targetName === 'string' ? op.targetName : '',
      cycle: integer(op.cycle, 0, Number.MAX_SAFE_INTEGER, 0),
      success: booleanOr(op.success, false),
      ...(typeof op.darknessDelta === 'number' && Number.isFinite(op.darknessDelta)
        ? { darknessDelta: op.darknessDelta }
        : {}),
      ...(typeof op.heatDelta === 'number' && Number.isFinite(op.heatDelta) ? { heatDelta: op.heatDelta } : {}),
      ...(typeof op.detail === 'string' ? { detail: op.detail } : {}),
      ...(typeof op.method === 'string' && op.method.length > 0 ? { method: op.method } : {}),
    }));

  const gang = Array.from(new Set(stringArray(value.gang).filter((id) => id.length > 0))).slice(0, JUNGEN_MAX_GANG);

  const viceDoses: JungenViceDose[] = objectArray<RawRecord>(value.viceDoses)
    .filter((dose) => typeof dose.substance === 'string' && JUNGEN_VICE_SUBSTANCES.has(dose.substance))
    .map((dose) => ({
      substance: dose.substance as JungenViceDose['substance'],
      mission: (JUNGEN_RITE_KINDS.has(dose.mission as string)
        ? dose.mission
        : 'zersetzung') as JungenMindRiteKind,
      bonus: Math.max(0, finiteNumber(dose.bonus, 0)),
      cycle: integer(dose.cycle, 0, Number.MAX_SAFE_INTEGER, 0),
      ...(typeof dose.consumedCycle === 'number' && Number.isFinite(dose.consumedCycle)
        ? { consumedCycle: Math.max(0, Math.floor(dose.consumedCycle)) }
        : {}),
      ...(typeof dose.psycheDelta === 'number' && Number.isFinite(dose.psycheDelta)
        ? { psycheDelta: dose.psycheDelta }
        : {}),
      ...(typeof dose.dependenceDelta === 'number' && Number.isFinite(dose.dependenceDelta)
        ? { dependenceDelta: dose.dependenceDelta }
        : {}),
      ...(typeof dose.ethicalDelta === 'number' && Number.isFinite(dose.ethicalDelta)
        ? { ethicalDelta: dose.ethicalDelta }
        : {}),
    }));

  const firstDemolitionCycle = value.firstDemolitionCycle;
  const trainingCycles = integer(value.trainingCycles, 0, JUNGEN_TRAINING_CYCLES, 0);
  // Wave 116 — a forged graduate cannot exist below four mind drills; a legacy
  // graduate who did his four drills before the rites existed keeps his mark.
  const graduated = booleanOr(value.graduated, false) && trainingCycles >= JUNGEN_TRAINING_CYCLES;
  const lastStrikeCycle: Record<string, number> = {};
  if (isRawRecord(value.lastStrikeCycle)) {
    for (const key of Object.keys(value.lastStrikeCycle)) {
      const n = value.lastStrikeCycle[key];
      if (typeof n === 'number' && Number.isFinite(n) && n >= 0) lastStrikeCycle[key] = Math.floor(n);
    }
  }
  const missionBoard = normalizeJungenMissionBoard(value.missionBoard);
  return {
    enrolled: booleanOr(value.enrolled, false),
    trainingCycles,
    graduated,
    ...(typeof firstDemolitionCycle === 'number' && Number.isFinite(firstDemolitionCycle)
      ? { firstDemolitionCycle: Math.max(0, Math.floor(firstDemolitionCycle)) }
      : {}),
    darkness: integer(value.darkness, 0, JUNGEN_DARKNESS_MAX, 0),
    psychiatristSessions: integer(value.psychiatristSessions, 0, JUNGEN_PSYCHIATRIST_MAX_SESSIONS, 0),
    heat: integer(value.heat, 0, 100, 0),
    operations,
    mindRites,
    gang,
    viceDoses,
    ...(typeof value.treatCycle === 'number' && Number.isFinite(value.treatCycle)
      ? { treatCycle: Math.max(0, Math.floor(value.treatCycle)) }
      : {}),
    ...(typeof value.darknessRollCycle === 'number' && Number.isFinite(value.darknessRollCycle)
      ? { darknessRollCycle: Math.max(0, Math.floor(value.darknessRollCycle)) }
      : {}),
    ...(typeof value.darknessRollCount === 'number' && Number.isFinite(value.darknessRollCount)
      ? { darknessRollCount: Math.max(0, Math.floor(value.darknessRollCount)) }
      : {}),
    ...(Object.keys(lastStrikeCycle).length > 0 ? { lastStrikeCycle } : {}),
    ...(missionBoard ? { missionBoard } : {}),
  };
}

/**
 * Repair a deserialized campaign into a valid `CampaignState`: every field is
 * passed through its registry normalizer, so arrays/objects/nulls/garbage from
 * an old or edited save become safe defaults instead of `undefined`/`NaN`.
 */
export function normalizeCampaign(
  raw: CampaignState,
  extraLawsFallback: ImperialLaw[] = []
): CampaignState {
  const source = isRawRecord(raw) ? (raw as unknown as RawRecord) : {};
  const cloned = deepClone(source) as unknown as CampaignState;
  const normalized = {} as RawRecord;
  for (const key of Object.keys(CAMPAIGN_FIELD_NORMALIZERS) as (keyof CampaignState)[]) {
    normalized[key as string] = CAMPAIGN_FIELD_NORMALIZERS[key](cloned[key], cloned);
  }

  const campaign = normalized as unknown as CampaignState;
  // Wave 116 — a Junge's gang lists only other enrolled Junge heirs.
  if (Array.isArray(campaign.dynasty?.heirs)) {
    const enrolledIds = new Set(
      campaign.dynasty.heirs.filter((h) => h.jungen?.enrolled).map((h) => h.id)
    );
    campaign.dynasty.heirs = campaign.dynasty.heirs.map((h) => {
      const gang = h.jungen?.gang;
      if (!Array.isArray(gang) || gang.length === 0) return h;
      const cleaned = gang.filter((id) => id !== h.id && enrolledIds.has(id)).slice(0, JUNGEN_MAX_GANG);
      if (cleaned.length === gang.length) return h;
      return { ...h, jungen: { ...h.jungen!, gang: cleaned } };
    });
  }
  // Cross-field repairs: swarm rosters must agree with the agent list.
  campaign.autonomousAgents = enrichAgentsWithSpecializations(
    Array.isArray(campaign.autonomousAgents) ? campaign.autonomousAgents : [],
    Array.isArray(campaign.swarms) ? campaign.swarms : []
  );
  if (!Array.isArray(campaign.customImperialLaws)) {
    campaign.customImperialLaws = deepClone(Array.isArray(extraLawsFallback) ? extraLawsFallback : []);
  }
  // Trial of Spirit completion is a legal fact, not a checkbox: it requires the
  // Regula Octava duel and every inquiry. A save that claims completion without
  // them is reset to vetting rather than granted citizenship and its office.
  // When a pre-dynamic save carries no docket, the campaign engine requires the
  // canonical VETTING_INQUIRIES set — mirror that here so an emptied/forged
  // docket cannot bypass the Trial.
  const docket =
    Array.isArray(campaign.vetting.inquiries) && campaign.vetting.inquiries.length > 0
      ? campaign.vetting.inquiries
      : null;
  const passedInquiryIds = Array.isArray(campaign.vetting.passedInquiryIds)
    ? campaign.vetting.passedInquiryIds
    : [];
  const vettingLegitimate =
    Boolean(campaign.vetting.duelWon) &&
    (docket
      ? // With a live docket, every actual question id must be recorded (a mere
        // count of fabricated ids must not satisfy the Trial).
        docket.every((inquiry) => passedInquiryIds.includes(inquiry.id))
      : // Pre-dynamic saves carry no docket; the canonical four ids must be
        // recorded, not merely four arbitrary strings.
        VETTING_INQUIRIES.every((inquiry) => passedInquiryIds.includes(inquiry.id)));
  if (campaign.vetting.completed && !vettingLegitimate) {
    campaign.vetting = { ...campaign.vetting, completed: false };
  }
  // A laundered stigma must stay laundered after a reload. Older saves stored
  // the cleared *kinds* (`clearedStigmaDeeds`): migrate that once into a
  // snapshot of the matching deeds already on the ledger, so veterans keep
  // their laundered past but gain no shield over a future deed. Live readers
  // only ever see `clearedDeedIds`.
  if (Array.isArray(campaign.clearedStigmaDeeds) && campaign.clearedStigmaDeeds.length > 0) {
    campaign.clearedDeedIds = Array.from(
      new Set([...(campaign.clearedDeedIds ?? []), ...deedIdsOfKinds(campaign.deeds, campaign.clearedStigmaDeeds)])
    );
    campaign.clearedStigmaDeeds = [];
  }
  // Recompute the derived number when any deed is cleared, so the ledger and
  // the city agree (old saves could carry a stale pre-absolution Notoriety).
  if (Array.isArray(campaign.clearedDeedIds) && campaign.clearedDeedIds.length > 0) {
    campaign.notoriety = computeNotorietyFromDeeds(campaign.deeds ?? [], campaign.clearedDeedIds);
  }
  // Always recompute progressionStage from the normalized campaign state — never
  // trust a raw/tampered JSON `progressionStage` field.
  // Before Trial of Spirit completes, enforce starting office state so tampered
  // JSON cannot grant elevated offices or unlocked office switches early.
  if (!campaign.vetting.completed) {
    campaign.currentOfficeId = 'aspirans';
    campaign.unlockedOfficeIds = ['aspirans'];
    campaign.activeAuthorityGrant = null;
  } else {
    const unlocked = new Set<DoctrinalOfficeId>(campaign.unlockedOfficeIds);
    unlocked.add('civis');
    // Office eligibility always requires the prior office to be unlocked, so a
    // legitimate roster is closed under `requiresOfficeId`. Iteratively prune
    // forged branches (e.g. `imperator` without `custos_umbrae`), including
    // descendants of a pruned seat.
    let pruned = true;
    while (pruned) {
      pruned = false;
      for (const officeId of Array.from(unlocked)) {
        const requirement = DOCTRINAL_OFFICE_BY_ID.get(officeId)?.requirements.requiresOfficeId;
        if (requirement && !unlocked.has(requirement)) {
          unlocked.delete(officeId);
          pruned = true;
        }
      }
    }
    if (!unlocked.has(campaign.currentOfficeId)) {
      // Demote a forged active seat to the highest remaining legitimate one.
      const highestRemaining = DOCTRINAL_OFFICES.filter((office) => unlocked.has(office.id)).sort(
        (a, b) => b.rank - a.rank
      )[0];
      campaign.currentOfficeId = highestRemaining?.id ?? 'civis';
    }
    campaign.unlockedOfficeIds = Array.from(unlocked);
  }
  // A temporary office mandate is legal only while its issuing mission is still
  // live and its deadline has not passed. `canPerformAction` trusts any finite
  // grant, so a hand-edited "permanent Imperator mandate" must not survive
  // normalization: the mission must exist, match, and still be offered/accepted.
  if (campaign.activeAuthorityGrant) {
    const grant = campaign.activeAuthorityGrant;
    const mission = campaign.assignedMission ?? null;
    const missionActive = mission
      ? mission.id === grant.missionId &&
        (mission.status === 'offered' || mission.status === 'accepted')
      : false;
    if (!missionActive || grant.expiresCycle < campaign.cycle) {
      campaign.activeAuthorityGrant = null;
    }
  }
  campaign.progressionStage = deriveProgressionStage(campaign);
  return campaign;
}

/** Backwards-compatible alias for the pre-versioning name. */
export const normalizeCampaignState = normalizeCampaign;

/**
 * Structural gate for "this object is a campaign we can repair".
 *
 * Deliberately minimal: only the identity the whole UI/save ledger depends on
 * (`profile.name`, `nations`, `dynasty`) is required. Everything else —
 * including collections and stats added after a save was written — is
 * backfilled by `normalizeCampaign`, so requiring later fields here would brick
 * otherwise-loadable saves (exactly the failure mode the migration system exists
 * to prevent). A `{}` / `{ not: 'a save' }` object still fails.
 */
export function isValidCampaignState(value: unknown): value is CampaignState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const parsed = value as Partial<CampaignState>;
  const nations = parsed.nations;
  return Boolean(
    parsed.profile &&
      typeof parsed.profile === 'object' &&
      typeof parsed.profile.name === 'string' &&
      Array.isArray(nations) &&
      nations.length > 0 &&
      // The world state drives every campaign screen (and `nations[0]`); a
      // truncated list would load and then crash the first engine that maps it.
      nations.every((nation) => isRawRecord(nation) && typeof nation.id === 'string') &&
      parsed.dynasty &&
      typeof parsed.dynasty === 'object'
  );
}

// ---------------------------------------------------------------------------
// Save schema migrations
// ---------------------------------------------------------------------------

type RawSaveDocument = Record<string, unknown>;

/** A single step in the save-schema chain. */
interface SaveMigration {
  from: number;
  to: number;
  migrate: (raw: RawSaveDocument) => RawSaveDocument;
}

/**
 * Ordered migration chain. Each entry upgrades one schema version to the next;
 * `migrateSave` walks the chain until the document reaches
 * `SAVE_SCHEMA_VERSION`. Add a step here (and bump `SAVE_SCHEMA_VERSION`) for
 * every change that cannot be inferred by `normalizeCampaign`.
 */
const SAVE_MIGRATIONS: SaveMigration[] = [
  {
    // v1 was a bare `CampaignState` written to the single autosave key. Wrap it
    // in the v2 envelope so the rest of the pipeline has one shape to read.
    from: 1,
    to: 2,
    migrate: (raw) => {
      const campaign = isRawRecord(raw.campaign) ? raw.campaign : raw;
      const profile = isRawRecord(campaign.profile) ? campaign.profile : {};
      const name = typeof profile.name === 'string' ? profile.name : 'Sovereign';
      return {
        version: 2,
        savedAt: new Date(0).toISOString(),
        label: `Autosave · ${name}`,
        campaign,
        combat: null,
        theater: 'polity',
        extraLaws: [],
      };
    },
  },
  {
    // v2 is the shape still present in every shipped archive: an envelope whose
    // campaign was only partially normalized. v3 adds the exhaustive registry,
    // so the step itself only stamps the version; `coerceSavePayload` repairs.
    from: 2,
    to: 3,
    migrate: (raw) => ({ ...raw, version: 3 }),
  },
];

export type MigrateSaveResult =
  | { ok: true; payload: SaveGamePayload }
  | { ok: false; payload: null; error: string };

/** Read the declared schema version from an imported file or archived slot. */
export function detectSaveVersion(raw: unknown): number | null {
  if (!isRawRecord(raw)) return null;
  if (typeof raw.version === 'number' && Number.isFinite(raw.version)) {
    return Math.trunc(raw.version);
  }
  // A `SaveGamePayload` from a build before version stamping: assume v2.
  if ('campaign' in raw) return 2;
  // A bare `CampaignState` (v1 legacy autosave / raw import).
  if (isValidCampaignState(raw)) return 1;
  return null;
}

const VALID_THEATERS: ActiveTheater[] = [
  'polity',
  'world3d',
  'wartable',
  'combat',
  'council',
  'codex',
  'skills',
  'armory',
];

/** Validate + normalize a migrated/imported document into a typed payload. */
function coerceSavePayload(document: RawSaveDocument): MigrateSaveResult {
  const campaignRaw = 'campaign' in document ? document.campaign : document;
  if (!isValidCampaignState(campaignRaw)) {
    return {
      ok: false,
      payload: null,
      error: 'Unrecognized or incompatible Lex Atlantis save format.',
    };
  }
  const extraLaws = Array.isArray(document.extraLaws)
    ? objectArray<ImperialLaw>(document.extraLaws)
    : [];
  const rawCombat = isValidCombatState(document.combat) ? deepClone(document.combat) : null;
  const savedAt =
    typeof document.savedAt === 'string' && Number.isFinite(Date.parse(document.savedAt))
      ? document.savedAt
      : // An unreadable timestamp sorts last instead of masquerading as "now".
        new Date(0).toISOString();
  const campaign = normalizeCampaign(campaignRaw, extraLaws);
  const combat =
    rawCombat &&
    (!rawCombat.missionType || !canLaunchCombatMission(campaign, rawCombat.missionType).allowed)
      ? null
      : rawCombat;
  const stage = campaign.progressionStage ?? deriveProgressionStage(campaign);
  const allowedTheaters = getAllowedTheatersForStage(stage, Boolean(combat));
  const requestedTheater = VALID_THEATERS.includes(document.theater as ActiveTheater)
    ? (document.theater as ActiveTheater)
    : 'polity';
  // The War Table is playable again from Magistrate rank. Only legacy saves
  // that ask for it before that stage are repaired into the walkable city.
  const theater: ActiveTheater =
    requestedTheater === 'wartable' && !allowedTheaters.includes('wartable')
      ? 'world3d'
      : requestedTheater;
  const safeTheater: ActiveTheater = combat
    ? allowedTheaters.includes(theater)
      ? theater
      : 'combat'
    : theater !== 'combat' && allowedTheaters.includes(theater)
      ? theater
      : 'polity';
  const rawLabel = typeof document.label === 'string' ? document.label.trim() : '';
  return {
    ok: true,
    payload: {
      version: SAVE_SCHEMA_VERSION,
      savedAt,
      label:
        rawLabel.length > 0
          ? rawLabel.slice(0, 72)
          : buildSaveLabel(campaign, Boolean(combat)),
      campaign,
      combat,
      // A combat theater without a valid combat state is impossible to render,
      // and pre-vetting/locked theaters cannot be bypassed by editing saved JSON.
      theater: safeTheater,
      extraLaws: deepClone(extraLaws),
    },
  };
}

/**
 * Run the migration chain from `fromVersion` up to `SAVE_SCHEMA_VERSION`, then
 * validate + normalize the result. Never throws: corrupt or future-version
 * documents return `{ ok: false, error }` with a player-readable reason.
 */
export function migrateSave(raw: unknown, fromVersion: number): MigrateSaveResult {
  if (!isRawRecord(raw)) {
    return { ok: false, payload: null, error: 'Unrecognized or incompatible Lex Atlantis save format.' };
  }
  if (!Number.isInteger(fromVersion) || fromVersion < MIN_SUPPORTED_SAVE_VERSION) {
    return {
      ok: false,
      payload: null,
      error: `Unsupported save schema version (${String(fromVersion)}).`,
    };
  }
  if (fromVersion > SAVE_SCHEMA_VERSION) {
    return {
      ok: false,
      payload: null,
      error: `This save was created by a newer version of Lex Atlantis (schema v${fromVersion}); this build supports up to v${SAVE_SCHEMA_VERSION}. Update the game before importing it.`,
    };
  }

  let document: RawSaveDocument = raw;
  let version = fromVersion;
  try {
    while (version < SAVE_SCHEMA_VERSION) {
      const migration = SAVE_MIGRATIONS.find((step) => step.from === version);
      if (!migration) {
        return {
          ok: false,
          payload: null,
          error: `No migration path from save schema v${version} to v${SAVE_SCHEMA_VERSION}.`,
        };
      }
      document = migration.migrate(document);
      version = migration.to;
    }
  } catch {
    return {
      ok: false,
      payload: null,
      error: `Save schema migration from v${fromVersion} failed; the file may be corrupt.`,
    };
  }

  // Normalization is defensive, but a malformed document must still never
  // escape as a thrown exception (import UI has no try/catch around us).
  try {
    return coerceSavePayload(document);
  } catch {
    return {
      ok: false,
      payload: null,
      error: 'Save schema migration failed; the file may be corrupt.',
    };
  }
}

export function buildSaveLabel(campaign: CampaignState, inCombat: boolean): string {
  const office = getOfficeDef(campaign.currentOfficeId);
  const title =
    campaign.profile.gender === 'female' && office.id === 'imperator'
      ? 'Imperatrix Atlantis'
      : office.title;
  return `${campaign.profile.name} · Cycle ${campaign.cycle} · ${title}${inCombat ? ' (Battle)' : ''}`;
}

export function createSavePayload(
  campaign: CampaignState,
  combat: CombatState | null,
  theater: ActiveTheater,
  extraLaws: ImperialLaw[],
  customLabel?: string
): SaveGamePayload {
  const trimmed = customLabel?.trim();
  const safeCombat = isValidCombatState(combat) ? deepClone(combat) : null;
  const safeLaws = Array.isArray(extraLaws) ? deepClone(extraLaws) : [];
  return {
    version: SAVE_SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
    label: trimmed && trimmed.length > 0 ? trimmed.slice(0, 72) : buildSaveLabel(campaign, Boolean(safeCombat)),
    campaign: normalizeCampaign(campaign, safeLaws),
    combat: safeCombat,
    theater,
    extraLaws: safeLaws,
  };
}

function buildRecordFromPayload(slotId: SaveSlotId, payload: SaveGamePayload): SaveSlotRecord {
  const office = getOfficeDef(payload.campaign.currentOfficeId);
  const officeTitle =
    payload.campaign.profile.gender === 'female' && office.id === 'imperator'
      ? 'Imperatrix Atlantis'
      : office.title;

  return {
    slotId,
    label: payload.label,
    savedAt: payload.savedAt,
    characterName: payload.campaign.profile.name,
    houseName: payload.campaign.dynasty.houseName,
    generation: payload.campaign.dynasty.generation,
    officeTitle,
    cycle: payload.campaign.cycle,
    dominance: payload.campaign.dominance,
    dinarii: payload.campaign.dinarii,
    ethicalScore: payload.campaign.ethicalScore,
    inCombat: Boolean(payload.combat),
    theater: payload.theater,
    payload,
  };
}

/** Read one archived slot through the migration chain, or `null` if unusable. */
function readArchivedRecord(slotId: SaveSlotId, value: unknown): SaveSlotRecord | null {
  if (!isRawRecord(value)) return null;
  const rawPayload = value.payload;
  if (!isRawRecord(rawPayload)) return null;
  const fromVersion = detectSaveVersion(rawPayload);
  if (fromVersion === null) return null;
  const migrated = migrateSave(rawPayload, fromVersion);
  if (!migrated.ok) return null;
  // Rebuild the summary from the migrated payload: a stale/missing record
  // header (label, cycle, dinarii, ...) must never disagree with the save.
  return buildRecordFromPayload(slotId, migrated.payload);
}

function readArchive(storage: StorageLike | null): SaveArchiveMap {
  if (!storage) return {};
  try {
    const raw = storage.getItem(SAVE_ARCHIVE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isRawRecord(parsed)) {
        const cleaned: SaveArchiveMap = {};
        for (const key of ['autosave', ...MANUAL_SLOT_IDS] as SaveSlotId[]) {
          // Isolate slots: one unrepairable slot must not hide its siblings.
          try {
            const record = readArchivedRecord(key, parsed[key]);
            if (record) cleaned[key] = record;
          } catch {
            // Skip only this slot.
          }
        }
        // If every slot in the archive failed validation or migration (corrupt,
        // future schema, incompatible build), fall through to the v1 mirror
        // instead of pretending the player has no saves at all.
        if (Object.keys(cleaned).length > 0) return cleaned;
      }
    }
  } catch {
    // Ignore corrupt archive
  }

  // Migrate legacy single-slot autosave if present
  try {
    const legacy = storage.getItem(LEGACY_AUTOSAVE_KEY);
    if (legacy) {
      const parsed: unknown = JSON.parse(legacy);
      const fromVersion = detectSaveVersion(parsed);
      if (fromVersion !== null) {
        const migrated = migrateSave(parsed, fromVersion);
        if (migrated.ok) {
          return { autosave: buildRecordFromPayload('autosave', migrated.payload) };
        }
      }
    }
  } catch {
    // Ignore corrupt legacy save
  }

  return {};
}

/** Raw records this build cannot read (a newer schema). Preserved verbatim on
 * write so an unrelated save/delete never silently destroys a future save. */
function readUnsupportedSlots(storage: StorageLike | null): Record<string, unknown> {
  if (!storage) return {};
  try {
    const raw = storage.getItem(SAVE_ARCHIVE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!isRawRecord(parsed)) return {};
    const preserved: Record<string, unknown> = {};
    for (const key of ['autosave', ...MANUAL_SLOT_IDS] as SaveSlotId[]) {
      const record = parsed[key];
      if (!isRawRecord(record) || !isRawRecord(record.payload)) continue;
      const fromVersion = detectSaveVersion(record.payload);
      if (fromVersion !== null && fromVersion > SAVE_SCHEMA_VERSION) {
        preserved[key] = record;
      }
    }
    return preserved;
  } catch {
    return {};
  }
}

/** Merge the migrated/rewritten slots with any preserved future-schema slots. */
function mergeArchive(
  archive: SaveArchiveMap,
  storage: StorageLike | null,
  overwrittenSlot?: SaveSlotId
): Record<string, unknown> {
  const preserved = readUnsupportedSlots(storage);
  if (overwrittenSlot) delete preserved[overwrittenSlot];
  return { ...preserved, ...archive };
}

function writeArchive(archive: Record<string, unknown>, storage: StorageLike | null): boolean {
  if (!storage) return false;
  try {
    storage.setItem(SAVE_ARCHIVE_KEY, JSON.stringify(archive));
    return true;
  } catch {
    return false;
  }
}

export function listSaveSlots(storage: StorageLike | null = getBrowserStorage()): SaveSlotSummary[] {
  const archive = readArchive(storage);
  const results: SaveSlotSummary[] = [];
  for (const slotId of ['autosave', ...MANUAL_SLOT_IDS] as SaveSlotId[]) {
    const rec = archive[slotId];
    if (rec) {
      const { payload: _omit, ...summary } = rec;
      results.push(summary);
    }
  }
  return results;
}

export function hasAnySavedGame(storage: StorageLike | null = getBrowserStorage()): boolean {
  return listSaveSlots(storage).length > 0;
}

export function saveGameToSlot(
  slotId: SaveSlotId,
  campaign: CampaignState,
  combat: CombatState | null,
  theater: ActiveTheater,
  extraLaws: ImperialLaw[],
  customLabel?: string,
  storage: StorageLike | null = getBrowserStorage()
): { ok: boolean; record: SaveSlotRecord | null; error?: string } {
  const payload = createSavePayload(
    campaign,
    combat,
    theater,
    extraLaws,
    slotId === 'autosave' ? `Autosave · ${buildSaveLabel(campaign, Boolean(combat))}` : customLabel
  );
  const record = buildRecordFromPayload(slotId, payload);
  const archive = readArchive(storage);
  archive[slotId] = record;
  const saved = writeArchive(mergeArchive(archive, storage, slotId), storage);
  if (!saved) {
    return { ok: false, record: null, error: 'Browser storage unavailable or quota exceeded.' };
  }
  if (slotId === 'autosave' && storage) {
    try {
      // The v1 single-slot mirror is only read once, during migration, and the
      // archive above now holds the same campaign. Keeping the mirror in sync
      // doubled every autosave's write (and storage footprint), so retire it
      // after the archive write has succeeded.
      storage.removeItem(LEGACY_AUTOSAVE_KEY);
    } catch {
      // Non-fatal
    }
  }
  return { ok: true, record };
}

export function loadGameFromSlot(
  slotId: SaveSlotId,
  storage: StorageLike | null = getBrowserStorage()
): SaveGamePayload | null {
  // `readArchive` already migrated, validated and normalized every slot.
  return readArchive(storage)[slotId]?.payload ?? null;
}

export function loadMostRecentSave(
  storage: StorageLike | null = getBrowserStorage()
): SaveGamePayload | null {
  const archive = readArchive(storage);
  const records = Object.values(archive).filter((r): r is SaveSlotRecord => Boolean(r));
  if (records.length === 0) return null;
  // An imported/hand-edited `savedAt` may be unparseable; such a slot must not
  // scramble the ordering (NaN comparators are implementation-defined).
  records.sort((a, b) => {
    const aTime = Number.isFinite(Date.parse(a.savedAt)) ? Date.parse(a.savedAt) : 0;
    const bTime = Number.isFinite(Date.parse(b.savedAt)) ? Date.parse(b.savedAt) : 0;
    return bTime - aTime;
  });
  return records[0].payload;
}

export function deleteSaveSlot(
  slotId: SaveSlotId,
  storage: StorageLike | null = getBrowserStorage()
): boolean {
  const archive = readArchive(storage);
  if (!archive[slotId]) return false;
  delete archive[slotId];
  if (slotId === 'autosave' && storage) {
    try {
      storage.removeItem(LEGACY_AUTOSAVE_KEY);
    } catch {
      // Ignore
    }
  }
  return writeArchive(mergeArchive(archive, storage, slotId), storage);
}

export function serializeSaveForExport(
  campaign: CampaignState,
  combat: CombatState | null,
  theater: ActiveTheater,
  extraLaws: ImperialLaw[],
  customLabel?: string
): string {
  const payload = createSavePayload(campaign, combat, theater, extraLaws, customLabel);
  return JSON.stringify(payload, null, 2);
}

export function parseImportedSaveJson(rawJson: string): {
  ok: boolean;
  payload: SaveGamePayload | null;
  error?: string;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, payload: null, error: 'Could not parse save file JSON.' };
  }
  if (!isRawRecord(parsed)) {
    return { ok: false, payload: null, error: 'Save file does not contain a valid JSON object.' };
  }

  const fromVersion = detectSaveVersion(parsed);
  if (fromVersion === null) {
    return {
      ok: false,
      payload: null,
      error: 'Unrecognized or incompatible Lex Atlantis save format.',
    };
  }
  if (fromVersion > SAVE_SCHEMA_VERSION) {
    return {
      ok: false,
      payload: null,
      error: `This save was created by a newer version of Lex Atlantis (schema v${fromVersion}); this build supports up to v${SAVE_SCHEMA_VERSION}. Update the game before importing it.`,
    };
  }

  // `migrateSave` handles v1 (bare CampaignState), v2 (unversioned/older
  // envelope) and the current schema, and always normalizes the campaign.
  const migrated = migrateSave(parsed, fromVersion);
  return migrated.ok
    ? { ok: true, payload: migrated.payload }
    : { ok: false, payload: null, error: migrated.error };
}

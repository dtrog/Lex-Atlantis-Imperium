import { luckOf } from './attributes';
import { getOfficeDef } from './polityEngine';
import {
  createInitialHandoffs,
  createInitialSwarmComms,
  createInitialSwarms,
  enrichAgentsWithSpecializations,
} from './swarmEngine';
import { ActiveTheater, CampaignState, CombatState, ImperialLaw, TraitId } from './types';

export const SAVE_ARCHIVE_KEY = 'lex_atlantis_imperium_slots_v2';
export const LEGACY_AUTOSAVE_KEY = 'lex_atlantis_imperium_save_v2';
export const MANUAL_SLOT_IDS = ['slot_1', 'slot_2', 'slot_3', 'slot_4', 'slot_5', 'slot_6'] as const;
export type SaveSlotId = 'autosave' | (typeof MANUAL_SLOT_IDS)[number];

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface SaveGamePayload {
  version: 2;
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

export function normalizeCampaignState(
  raw: CampaignState,
  extraLawsFallback: ImperialLaw[] = []
): CampaignState {
  const cloned = deepClone(raw);
  const swarms =
    Array.isArray(cloned.swarms) && cloned.swarms.length > 0
      ? cloned.swarms
      : createInitialSwarms(cloned.autonomousAgents);
  const enrichedAgents = enrichAgentsWithSpecializations(cloned.autonomousAgents, swarms);
  return {
    ...cloned,
    // Saves made before luck existed get the neutral baseline (see attributes.ts).
    characterStats: { ...cloned.characterStats, luck: luckOf(cloned.characterStats) },
    activeNewsEvents: Array.isArray(cloned.activeNewsEvents) ? cloned.activeNewsEvents : [],
    standingMissions: Array.isArray(cloned.standingMissions) ? cloned.standingMissions : [],
    sleeperCells: Array.isArray(cloned.sleeperCells) ? cloned.sleeperCells : [],
    fiveYearPlans: Array.isArray(cloned.fiveYearPlans) ? cloned.fiveYearPlans : [],
    wonderWeapons: Array.isArray(cloned.wonderWeapons) ? cloned.wonderWeapons : [],
    powerPlants: Array.isArray(cloned.powerPlants)
      ? cloned.powerPlants.map((p) => ({ ...p, sabotaged: Boolean((p as { sabotaged?: boolean }).sabotaged) }))
      : [],
    infrastructureFortifiedCycles: typeof cloned.infrastructureFortifiedCycles === 'number' ? cloned.infrastructureFortifiedCycles : 0,
    researchedTechs: Array.isArray(cloned.researchedTechs) ? cloned.researchedTechs : [],
    energyStockpile: typeof cloned.energyStockpile === 'number' ? cloned.energyStockpile : 0,
    swarmLanguages: Array.isArray(cloned.swarmLanguages) ? cloned.swarmLanguages : [],
    linguaFrancaAdopted: Boolean(cloned.linguaFrancaAdopted),
    deeds: Array.isArray(cloned.deeds) ? cloned.deeds : [],
    clearedStigmaDeeds: Array.isArray(cloned.clearedStigmaDeeds) ? cloned.clearedStigmaDeeds : [],
    notoriety: typeof cloned.notoriety === 'number' ? cloned.notoriety : 0,
    foodStockpile: typeof cloned.foodStockpile === 'number' ? cloned.foodStockpile : 100,
    personalDebt: typeof cloned.personalDebt === 'number' ? cloned.personalDebt : 0,
    imperialTreasury: typeof cloned.imperialTreasury === 'number' ? cloned.imperialTreasury : 2000,
    imperialDebt: typeof cloned.imperialDebt === 'number' ? cloned.imperialDebt : 0,
    debtCrisis: Boolean(cloned.debtCrisis),
    debtCrisisCycles: typeof cloned.debtCrisisCycles === 'number' ? cloned.debtCrisisCycles : 0,
    prisoners: Array.isArray(cloned.prisoners) ? cloned.prisoners : [],
    propagandaCampaigns: Array.isArray(cloned.propagandaCampaigns) ? cloned.propagandaCampaigns : [],
    zersetzungRecords: Array.isArray(cloned.zersetzungRecords) ? cloned.zersetzungRecords : [],
    stateControl: typeof cloned.stateControl === 'number' ? cloned.stateControl : 10,
    asylumInmates: Array.isArray(cloned.asylumInmates) ? cloned.asylumInmates : [],
    deployedWonderWeapons: Array.isArray(cloned.deployedWonderWeapons) ? cloned.deployedWonderWeapons : [],
    eugenicsPolicy:
      cloned.eugenicsPolicy && typeof cloned.eugenicsPolicy === 'object'
        ? {
            active: Boolean((cloned.eugenicsPolicy as { active?: boolean }).active),
            approvedTraits: Array.isArray((cloned.eugenicsPolicy as { approvedTraits?: unknown[] }).approvedTraits) ? (cloned.eugenicsPolicy as { approvedTraits: TraitId[] }).approvedTraits : [],
            rejectedTraits: Array.isArray((cloned.eugenicsPolicy as { rejectedTraits?: unknown[] }).rejectedTraits) ? (cloned.eugenicsPolicy as { rejectedTraits: TraitId[] }).rejectedTraits : [],
          }
        : { active: false, approvedTraits: [], rejectedTraits: [] },
    religionDeclared: Boolean(cloned.religionDeclared),
    imperatorGod: Boolean(cloned.imperatorGod),
    faithLevel: typeof cloned.faithLevel === 'number' ? cloned.faithLevel : 0,
    legioHunger: typeof cloned.legioHunger === 'number' ? cloned.legioHunger : 0,
    operatives: Array.isArray(cloned.operatives) ? cloned.operatives : [],
    assignedMission: cloned.assignedMission ?? null,
    activeAuthorityGrant: cloned.activeAuthorityGrant ?? null,
    newsAutoBriefing: cloned.newsAutoBriefing ?? null,
    spouseState:
      cloned.spouseState && typeof cloned.spouseState === 'object'
        ? {
            ...cloned.spouseState,
            childrenHappy: typeof (cloned.spouseState as { childrenHappy?: number }).childrenHappy === 'number' ? (cloned.spouseState as { childrenHappy?: number }).childrenHappy : 50,
            abuseToleratedCycles: typeof (cloned.spouseState as { abuseToleratedCycles?: number }).abuseToleratedCycles === 'number' ? (cloned.spouseState as { abuseToleratedCycles?: number }).abuseToleratedCycles : 0,
            disciplineBackfires: typeof (cloned.spouseState as { disciplineBackfires?: number }).disciplineBackfires === 'number' ? (cloned.spouseState as { disciplineBackfires?: number }).disciplineBackfires : 0,
          }
        : null,
    lineageLaws: Array.isArray(cloned.lineageLaws) ? cloned.lineageLaws : [],
    imperialDictates: Array.isArray(cloned.imperialDictates) ? cloned.imperialDictates : [],
    imperialSuspicion: typeof cloned.imperialSuspicion === 'number' ? cloned.imperialSuspicion : 0,
    interrogation: cloned.interrogation ?? null,
    accusations: Array.isArray(cloned.accusations) ? cloned.accusations : [],
    slaves: Array.isArray(cloned.slaves)
      ? cloned.slaves.map((s) => ({
          ...s,
          working: Boolean((s as { working?: boolean }).working),
          health: (s as { health?: number }).health ?? 85,
          workRate: (s as { workRate?: number }).workRate ?? 40,
          rations: ((s as { rations?: 'full' | 'reduced' }).rations ?? 'full') as 'full' | 'reduced',
          combatXp: (s as { combatXp?: number }).combatXp ?? 0,
          combatLevel: (s as { combatLevel?: number }).combatLevel ?? 1,
        }))
      : [],
    barbarianConventionsProgress: typeof cloned.barbarianConventionsProgress === 'number' ? cloned.barbarianConventionsProgress : 0,
    companionBond:
      cloned.companionBond && typeof cloned.companionBond === 'object'
        ? { affinity: Number(cloned.companionBond.affinity ?? 50) || 0, discontent: Number(cloned.companionBond.discontent ?? 0) || 0 }
        : { affinity: 50, discontent: 0 },
    companionEnded: Boolean(cloned.companionEnded),
    childMisbehavior: cloned.childMisbehavior ?? null,
    imperialMandate: cloned.imperialMandate ?? null,
    polityChronicle: Array.isArray(cloned.polityChronicle) ? cloned.polityChronicle : [],
    installedFeatures: Array.isArray(cloned.installedFeatures) ? cloned.installedFeatures : [],
    architectHistory: Array.isArray(cloned.architectHistory) ? cloned.architectHistory : [],
    autonomousAgents: enrichedAgents,
    swarms,
    swarmComms:
      Array.isArray(cloned.swarmComms) && cloned.swarmComms.length > 0
        ? cloned.swarmComms
        : createInitialSwarmComms(cloned.profile.name),
    activeHandoffs: Array.isArray(cloned.activeHandoffs)
      ? cloned.activeHandoffs
      : createInitialHandoffs(),
    bftConsensusLog: Array.isArray(cloned.bftConsensusLog) ? cloned.bftConsensusLog : [],
    customImperialLaws: Array.isArray(cloned.customImperialLaws)
      ? cloned.customImperialLaws
      : deepClone(extraLawsFallback),
    epiloguesReached: Array.isArray(cloned.epiloguesReached) ? cloned.epiloguesReached : [],
    pendingEpilogue: cloned.pendingEpilogue ?? null,
    gladiatorWins: typeof cloned.gladiatorWins === 'number' ? cloned.gladiatorWins : 0,
    activePetId: cloned.activePetId ?? null,
    activeAllySupport: cloned.activeAllySupport ?? null,
    activeSlaveId: cloned.activeSlaveId ?? null,
    arenaTournament: cloned.arenaTournament ?? null,
    arenaRecord:
      cloned.arenaRecord && typeof cloned.arenaRecord === 'object'
        ? {
            tournamentsHeld: Number(cloned.arenaRecord.tournamentsHeld ?? 0) || 0,
            tournamentsWon: Number(cloned.arenaRecord.tournamentsWon ?? 0) || 0,
            spectacleHigh: Number(cloned.arenaRecord.spectacleHigh ?? 0) || 0,
            crowdFervor: Number(cloned.arenaRecord.crowdFervor ?? 0) || 0,
          }
        : { tournamentsHeld: 0, tournamentsWon: 0, spectacleHigh: 0, crowdFervor: 0 },
    pets: Array.isArray(cloned.pets)
      ? cloned.pets.map((p) => ({
          ...p,
          combatXp: (p as { combatXp?: number }).combatXp ?? 0,
          combatLevel: (p as { combatLevel?: number }).combatLevel ?? 1,
        }))
      : [],
  };
}

export function isValidCampaignState(value: unknown): value is CampaignState {
  if (!value || typeof value !== 'object') return false;
  const parsed = value as Partial<CampaignState>;
  return Boolean(
    parsed.profile &&
      typeof parsed.profile.name === 'string' &&
      Array.isArray(parsed.nations) &&
      Array.isArray(parsed.rivalFactions) &&
      parsed.vetting &&
      Array.isArray(parsed.autonomousAgents) &&
      Array.isArray(parsed.culturaeEntries) &&
      parsed.characterStats &&
      parsed.civicSkills &&
      parsed.dynasty &&
      Array.isArray(parsed.pets)
  );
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
    version: 2,
    savedAt: new Date().toISOString(),
    label: trimmed && trimmed.length > 0 ? trimmed.slice(0, 72) : buildSaveLabel(campaign, Boolean(safeCombat)),
    campaign: normalizeCampaignState(campaign, safeLaws),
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

function readArchive(storage: StorageLike | null): SaveArchiveMap {
  if (!storage) return {};
  try {
    const raw = storage.getItem(SAVE_ARCHIVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SaveArchiveMap;
      if (parsed && typeof parsed === 'object') {
        const cleaned: SaveArchiveMap = {};
        for (const key of ['autosave', ...MANUAL_SLOT_IDS] as SaveSlotId[]) {
          const rec = parsed[key];
          if (rec && rec.payload && isValidCampaignState(rec.payload.campaign)) {
            const safeLaws = Array.isArray(rec.payload.extraLaws) ? rec.payload.extraLaws : [];
            const safeCombat = isValidCombatState(rec.payload.combat) ? rec.payload.combat : null;
            cleaned[key] = {
              ...rec,
              inCombat: Boolean(safeCombat),
              payload: {
                ...rec.payload,
                campaign: normalizeCampaignState(rec.payload.campaign, safeLaws),
                combat: safeCombat,
                extraLaws: safeLaws,
              },
            };
          }
        }
        return cleaned;
      }
    }
  } catch {
    // Ignore corrupt archive
  }

  // Migrate legacy single-slot autosave if present
  try {
    const legacy = storage.getItem(LEGACY_AUTOSAVE_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy);
      if (isValidCampaignState(parsed)) {
        const payload = createSavePayload(parsed, null, 'polity', [], `Autosave · ${parsed.profile.name}`);
        return { autosave: buildRecordFromPayload('autosave', payload) };
      }
    }
  } catch {
    // Ignore corrupt legacy save
  }

  return {};
}

function writeArchive(archive: SaveArchiveMap, storage: StorageLike | null): boolean {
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
  const saved = writeArchive(archive, storage);
  if (!saved) {
    return { ok: false, record: null, error: 'Browser storage unavailable or quota exceeded.' };
  }
  if (slotId === 'autosave' && storage) {
    try {
      storage.setItem(LEGACY_AUTOSAVE_KEY, JSON.stringify(campaign));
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
  const archive = readArchive(storage);
  const record = archive[slotId];
  if (!record || !isValidCampaignState(record.payload.campaign)) {
    return null;
  }
  return record.payload;
}

export function loadMostRecentSave(
  storage: StorageLike | null = getBrowserStorage()
): SaveGamePayload | null {
  const archive = readArchive(storage);
  const records = Object.values(archive).filter((r): r is SaveSlotRecord => Boolean(r));
  if (records.length === 0) return null;
  records.sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime());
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
  return writeArchive(archive, storage);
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
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, payload: null, error: 'Save file does not contain a valid JSON object.' };
    }

    // Full v2 SaveGamePayload
    if (parsed.campaign && isValidCampaignState(parsed.campaign)) {
      const validTheaters: ActiveTheater[] = [
        'polity',
        'world3d',
        'wartable',
        'combat',
        'council',
        'codex',
        'skills',
        'armory',
      ];
      const theater: ActiveTheater = validTheaters.includes(parsed.theater)
        ? parsed.theater
        : 'polity';
      const safeLaws = Array.isArray(parsed.extraLaws) ? parsed.extraLaws : [];
      const safeCombat = isValidCombatState(parsed.combat) ? deepClone(parsed.combat) : null;
      const payload: SaveGamePayload = {
        version: 2,
        savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
        label:
          typeof parsed.label === 'string' && parsed.label.trim().length > 0
            ? parsed.label.trim().slice(0, 72)
            : buildSaveLabel(parsed.campaign, Boolean(safeCombat)),
        campaign: normalizeCampaignState(parsed.campaign, safeLaws),
        combat: safeCombat,
        theater: safeCombat ? theater : theater === 'combat' ? 'polity' : theater,
        extraLaws: deepClone(safeLaws),
      };
      return { ok: true, payload };
    }

    // Raw CampaignState fallback
    if (isValidCampaignState(parsed)) {
      const payload = createSavePayload(parsed, null, 'polity', []);
      return { ok: true, payload };
    }

    return {
      ok: false,
      payload: null,
      error: 'Unrecognized or incompatible Lex Atlantis save format.',
    };
  } catch {
    return { ok: false, payload: null, error: 'Could not parse save file JSON.' };
  }
}

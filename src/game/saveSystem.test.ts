// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { createCombatEncounter } from './combatEngine';
import {
  deleteSaveSlot,
  detectSaveVersion,
  hasAnySavedGame,
  LEGACY_AUTOSAVE_KEY,
  listSaveSlots,
  loadGameFromSlot,
  loadMostRecentSave,
  migrateSave,
  normalizeCampaign,
  normalizeCampaignState,
  parseImportedSaveJson,
  SAVE_ARCHIVE_KEY,
  SAVE_SCHEMA_VERSION,
  saveGameToSlot,
  serializeSaveForExport,
  StorageLike,
} from './saveSystem';
import { createInitialCampaign } from './strategyEngine';
import { computeBrands, recordDeed } from './deedsEngine';
import { deriveProgressionStage } from './progressionGuide';
import { LEGACY_SLAVE_SLOT_BASE } from './slaveIdentity';
import type { CampaignState, DynastyHeir } from './types';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

const TEST_PROFILE = {
  name: 'Valeria Corvus',
  gender: 'female' as const,
  roleId: 'inquisitor' as const,
  companionId: 'sentinel' as const,
  sigilId: 'eclipse' as const,
  traitIds: ['shadow_fingered' as const, 'ruthless_machiavellian' as const],
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Multi-slot save, load, overwrite, and delete persist complete campaign & combat state', () => {
  const storage = createMemoryStorage();
  assert.equal(hasAnySavedGame(storage), false);

  const base = createInitialCampaign(TEST_PROFILE);
  const passedInquiries = (base.vetting.inquiries ?? []).map((i) => i.id);
  const campaign: CampaignState = {
    ...base,
    cycle: 5,
    dinarii: 777,
    dominance: 42,
    vetting: {
      ...base.vetting,
      completed: true,
      duelWon: true,
      passedInquiryIds: passedInquiries,
    },
    currentOfficeId: 'legifer',
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent', 'legifer'],
  };
  const combat = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);

  const saveRes = saveGameToSlot(
    'slot_1',
    campaign,
    combat,
    'combat',
    [],
    'Arena Run Before Boss',
    storage
  );
  assert.equal(saveRes.ok, true);
  assert.equal(hasAnySavedGame(storage), true);

  const slots = listSaveSlots(storage);
  assert.equal(slots.length, 1);
  assert.equal(slots[0].label, 'Arena Run Before Boss');
  assert.equal(slots[0].inCombat, true);
  assert.equal(slots[0].dinarii, 777);

  const loaded = loadGameFromSlot('slot_1', storage);
  assert.ok(loaded);
  assert.equal(loaded.campaign.dinarii, 777);
  assert.equal(loaded.campaign.cycle, 5);
  assert.equal(loaded.theater, 'combat');
  assert.equal(loaded.combat?.missionType, 'gladiator_games');

  // Overwrite slot_1 with updated state
  const updatedCampaign = { ...campaign, cycle: 9, dinarii: 1200 };
  saveGameToSlot('slot_1', updatedCampaign, null, 'codex', [], 'Imperial Triumph', storage);
  const reloaded = loadGameFromSlot('slot_1', storage);
  assert.equal(reloaded?.campaign.cycle, 9);
  assert.equal(reloaded?.combat, null);
  assert.equal(reloaded?.theater, 'codex');

  // Autosave + most recent retrieval
  saveGameToSlot('autosave', updatedCampaign, null, 'polity', [], undefined, storage);
  const recent = loadMostRecentSave(storage);
  assert.ok(recent);
  assert.equal(recent.campaign.dinarii, 1200);

  // Delete slot_1
  assert.equal(deleteSaveSlot('slot_1', storage), true);
  assert.equal(loadGameFromSlot('slot_1', storage), null);
}],
  ['Portable JSON export and import round-trip validly and reject corrupt data', () => {
  const base = createInitialCampaign(TEST_PROFILE);
  const campaign = {
    ...base,
    vetting: {
      ...base.vetting,
      completed: true,
      duelWon: true,
      passedInquiryIds: (base.vetting.inquiries ?? []).map((i) => i.id),
    },
    cycle: 7,
    dominance: 63,
  };
  const json = serializeSaveForExport(campaign, null, 'wartable', [], 'Backup Cycle 7');

  const parsed = parseImportedSaveJson(json);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.payload?.label, 'Backup Cycle 7');
  assert.equal(parsed.payload?.campaign.dominance, 63);
  assert.equal(
    parsed.payload?.theater,
    'wartable',
    'a Magistrate+ save parked at the War Table resumes there now that war is playable again'
  );

  const invalid = parseImportedSaveJson('{"not":"a save"}');
  assert.equal(invalid.ok, false);

  const malformed = parseImportedSaveJson('{broken json');
  assert.equal(malformed.ok, false);
}],
  ['A legacy save missing newer stat counters is repaired instead of poisoning arithmetic', () => {
  const campaign = createInitialCampaign(TEST_PROFILE);
  const legacyStats: Partial<CampaignState['stats']> = {
    ...campaign.stats,
    siegesWon: 7,
  };
  delete legacyStats.theftsPulled;
  delete legacyStats.manipulationsPulled;
  delete legacyStats.brawlsWon;
  delete legacyStats.autonomousMissionsCompleted;
  const legacy = {
    ...campaign,
    stats: legacyStats as CampaignState['stats'],
  };
  delete (legacy as Partial<CampaignState>).imperatorWickedness;
  // Simulate the other ways a persisted number can rot: null (what
  // JSON.stringify(NaN) writes), a stray string, and a missing tick counter.
  (legacy as unknown as Record<string, unknown>).dominance = null;
  (legacy as unknown as Record<string, unknown>).dinarii = 'oops';
  delete (legacy as Partial<CampaignState>).polityTick;

  const repaired = normalizeCampaignState(legacy as CampaignState);
  assert.equal(repaired.dominance, 0, 'null dominance is repaired');
  assert.equal(repaired.dinarii, 0, 'non-numeric dinarii is repaired');
  assert.equal(repaired.polityTick, 1, 'missing tick counter is repaired');
  assert.equal(repaired.stats.theftsPulled, 0);
  assert.equal(repaired.stats.manipulationsPulled, 0);
  assert.equal(repaired.stats.brawlsWon, 0);
  assert.equal(repaired.stats.autonomousMissionsCompleted, 0);
  assert.equal(repaired.stats.siegesWon, 7, 'existing counters are preserved');
  assert.equal(repaired.imperatorWickedness, 0, 'missing temperament defaults to pragmatic');
  assert.equal(repaired.stats.theftsPulled + 1, 1, 'counter arithmetic stays numeric, not NaN');

  // The same repair runs on the real save/load path.
  const storage = createMemoryStorage();
  const saved = saveGameToSlot('slot_1', legacy as CampaignState, null, 'polity', [], 'Legacy', storage);
  assert.equal(saved.ok, true);
  const loaded = loadGameFromSlot('slot_1', storage);
  assert.ok(loaded);
  assert.equal(loaded.campaign.stats.manipulationsPulled + 1, 1);
}],
  ['Autosave writes the archive once and retires the redundant legacy mirror', () => {
  const map = new Map<string, string>();
  const writes: string[] = [];
  const storage: StorageLike = {
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => {
      writes.push(k);
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
  const campaign = createInitialCampaign(TEST_PROFILE);
  map.set(LEGACY_AUTOSAVE_KEY, JSON.stringify(campaign));

  const res = saveGameToSlot('autosave', campaign, null, 'polity', [], undefined, storage);
  assert.equal(res.ok, true);
  assert.deepEqual(writes, [SAVE_ARCHIVE_KEY], 'only the archive is written per autosave');
  assert.equal(map.has(LEGACY_AUTOSAVE_KEY), false, 'the stale v1 mirror is removed after a successful archive write');
  assert.ok(loadGameFromSlot('autosave', storage));
}],
  ['A legacy-only v1 autosave still migrates before the mirror is retired', () => {
  const storage = createMemoryStorage();
  const campaign = { ...createInitialCampaign(TEST_PROFILE), cycle: 4, dinarii: 321 };
  storage.setItem(LEGACY_AUTOSAVE_KEY, JSON.stringify(campaign));

  const slots = listSaveSlots(storage);
  assert.equal(slots.length, 1);
  assert.equal(slots[0].slotId, 'autosave');
  assert.equal(slots[0].dinarii, 321);
  assert.equal(loadGameFromSlot('autosave', storage)?.campaign.cycle, 4);
}],
  ['A corrupt archive with no valid slot falls back to the v1 autosave mirror', () => {
  const storage = createMemoryStorage();
  const campaign = { ...createInitialCampaign(TEST_PROFILE), cycle: 6 };
  storage.setItem(SAVE_ARCHIVE_KEY, JSON.stringify({ autosave: { payload: { campaign: { nope: true } } } }));
  storage.setItem(LEGACY_AUTOSAVE_KEY, JSON.stringify(campaign));

  const slots = listSaveSlots(storage);
  assert.equal(slots.length, 1, 'the legacy mirror rescues an unusable archive');
  assert.equal(slots[0].slotId, 'autosave');
  assert.equal(loadGameFromSlot('autosave', storage)?.campaign.cycle, 6);
}],
  ['A pre-feature save missing pets/culturaeEntries still loads and is repaired', () => {
  const storage = createMemoryStorage();
  const base = createInitialCampaign(TEST_PROFILE);
  const older = { ...base } as Partial<CampaignState>;
  delete older.pets;
  delete older.culturaeEntries;
  storage.setItem(LEGACY_AUTOSAVE_KEY, JSON.stringify(older));

  const loaded = loadGameFromSlot('autosave', storage);
  assert.ok(loaded, 'the missing optional collections do not reject the save');
  assert.deepEqual(loaded.campaign.pets, []);
  assert.deepEqual(loaded.campaign.culturaeEntries, []);

  const imported = parseImportedSaveJson(JSON.stringify(older));
  assert.equal(imported.ok, true);
  assert.deepEqual(imported.payload?.campaign.pets, []);
}],
  ['A save-schema migration chain upgrades v1 and v2 documents to the current schema', () => {
  const campaign = createInitialCampaign(TEST_PROFILE);
  assert.equal(detectSaveVersion(campaign), 1, 'a bare CampaignState is schema v1');

  const v1 = migrateSave(campaign, 1);
  assert.equal(v1.ok, true);
  if (v1.ok) {
    assert.equal(v1.payload.version, SAVE_SCHEMA_VERSION);
    assert.equal(v1.payload.campaign.profile.name, TEST_PROFILE.name);
    assert.equal(v1.payload.theater, 'polity');
    assert.deepEqual(v1.payload.extraLaws, []);
    assert.equal(v1.payload.combat, null);
  }

  const v2 = {
    version: 2,
    savedAt: new Date().toISOString(),
    label: 'Legacy v2 envelope',
    campaign,
    combat: null,
    theater: 'codex' as const,
    extraLaws: [],
  };
  assert.equal(detectSaveVersion(v2), 2);
  const upgraded = migrateSave(v2, 2);
  assert.equal(upgraded.ok, true);
  if (upgraded.ok) {
    assert.equal(upgraded.payload.version, SAVE_SCHEMA_VERSION);
    assert.equal(upgraded.payload.label, 'Legacy v2 envelope');
    assert.equal(upgraded.payload.theater, 'codex');
  }

  // A document that already declares the current schema passes through.
  assert.equal(migrateSave(v2, SAVE_SCHEMA_VERSION).ok, true);

  // Versions with no migration path are rejected with an actionable error.
  const ancient = migrateSave(campaign, 0);
  assert.equal(ancient.ok, false);
  if (!ancient.ok) assert.match(ancient.error, /Unsupported save schema version/);
  const fractional = migrateSave(campaign, 1.5);
  assert.equal(fractional.ok, false);
}],
  ['An old-shape save missing fields, with wrong types and null numbers, loads into a valid defaulted state', () => {
  const storage = createMemoryStorage();
  const base = createInitialCampaign(TEST_PROFILE);
  const legacy = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;

  // Fields added after the save was written (the normalizer must backfill them).
  for (const key of [
    'resources',
    'marketPrices',
    'inventory',
    'equipped',
    'alignment',
    'unlockedSkillIds',
    'draftedCustomLaws',
    'tradeRoutes',
    'enactedLawIds',
    'resolvedChapterIds',
    'lastNarrativeOutcome',
    'markusBriefing',
    'marketListings',
    'currentOfficeId',
    'unlockedOfficeIds',
    'officeApplications',
    'missionReports',
    'lastMissionReport',
    'courtship',
    'murderedBySpouse',
    'arenaArmory',
    'arenaWeaponLoadouts',
    'imperatorArenaDemand',
    'endingReached',
    'visualTheme',
    'newIdentity',
    'stats',
    'civicSkills',
    'characterStats',
    'rivalFactions',
    'vetting',
    'tavernState',
    'viceState',
    'pets',
    'activeAuthorityGrant',
    // Wave 89 (W2-PK-01) — old saves predate the ascetic loop.
    'asceticVow',
    'auctoritas',
  ]) {
    delete legacy[key];
  }

  // Hand-edited / pre-repair rot in both required and optional fields.
  legacy.cycle = null;
  legacy.dominance = 'not-a-number';
  legacy.dinarii = Number.NaN;
  legacy.amsTreasury = null;
  legacy.foodStockpile = null;
  legacy.stateControl = 'high';
  legacy.stats = { siegesWon: 'seven', theftsPulled: null };
  legacy.characterStats = null;
  legacy.civicSkills = { brawling: 'six' };
  legacy.alignment = 'garbage';
  legacy.resources = null;
  legacy.marketPrices = { promethium: 'free' };
  legacy.equipped = 'not-an-object';
  legacy.powerPlants = [{ id: 'plant_1', level: 1, sabotaged: 'yes' }];
  legacy.slaves = { not: 'an array' };
  legacy.pets = { nope: 1 };
  legacy.arenaRecord = { crowdFervor: Number.NaN, tournamentsHeld: 'many' };
  legacy.spouseState = { childrenHappy: null, grievance: 'high' };
  legacy.viceState = { heat: null, substances: { soma: { stock: 'many' } } };
  legacy.tavernState = null;
  legacy.eugenicsPolicy = { active: 'yes', approvedTraits: 'x' };
  legacy.activeAuthorityGrant = {
    officeId: 'imperator',
    grantedBy: 'imperator',
    missionId: 'm1',
    expiresCycle: 'never',
  };
  legacy.dynasty = { ...(base.dynasty as object), generation: 'first', heirs: 'none' };
  if (typeof legacy.dynasty === 'object' && legacy.dynasty) {
    (legacy.dynasty as Record<string, unknown>).houseName = base.dynasty.houseName;
  }

  storage.setItem(LEGACY_AUTOSAVE_KEY, JSON.stringify(legacy));

  // A throw here fails the test, proving migration/normalization never throws.
  const loaded = loadGameFromSlot('autosave', storage);
  assert.ok(loaded);
  const campaign = loaded.campaign;

  assert.equal(loaded.version, SAVE_SCHEMA_VERSION);

  // Every CampaignState field is present (undefined would be a bricked save).
  const canonicalKeys = Object.keys(normalizeCampaign(createInitialCampaign(TEST_PROFILE))).sort();
  assert.deepEqual(Object.keys(campaign).sort(), canonicalKeys, 'all campaign fields are backfilled');
  for (const [key, value] of Object.entries(campaign)) {
    // Wave 6: the season state is optional and its total normalizer returns
    // `undefined` for a legacy save with no active season.
    if (key === 'arenaSeason') continue;
    assert.notEqual(value, undefined, `campaign.${key} must be defined after normalization`);
  }

  // Arithmetic roots are finite even where the file carried null/strings/NaN.
  for (const key of [
    'cycle',
    'act',
    'dominance',
    'oppositionPower',
    'dinarii',
    'amsTreasury',
    'personalDebt',
    'imperialTreasury',
    'imperialDebt',
    'xp',
    'level',
    'skillPoints',
    'ethicalScore',
    'polityTick',
    'foodStockpile',
    'stateControl',
    'energyStockpile',
    'notoriety',
    'faithLevel',
    'legioHunger',
    'imperialSuspicion',
    'barbarianConventionsProgress',
    'gladiatorWins',
    'infrastructureFortifiedCycles',
  ]) {
    assert.ok(
      Number.isFinite(campaign[key as keyof typeof campaign] as number),
      `${key} must be a finite number after normalization`
    );
  }
  assert.equal(campaign.stats.siegesWon, 0);
  assert.equal(campaign.stats.theftsPulled, 0);
  for (const stat of Object.keys(campaign.stats) as Array<keyof typeof campaign.stats>) {
    assert.ok(Number.isFinite(campaign.stats[stat]), `stats.${String(stat)} is finite`);
  }
  for (const stat of ['might', 'agility', 'intellect', 'charisma', 'cunning', 'resilience', 'luck'] as const) {
    assert.ok(Number.isFinite(campaign.characterStats[stat]), `characterStats.${stat} is finite`);
  }
  for (const skill of [
    'brawling',
    'stealthThievery',
    'persuasion',
    'bartering',
    'blacksmithing',
    'jurisprudence',
  ] as const) {
    assert.ok(Number.isFinite(campaign.civicSkills[skill]), `civicSkills.${skill} is finite`);
  }
  for (const resource of ['promethium', 'aetherCores', 'sovereignGold', 'voidShards'] as const) {
    assert.ok(Number.isFinite(campaign.resources[resource]), `resources.${resource} is finite`);
    assert.ok(Number.isFinite(campaign.marketPrices[resource]), `marketPrices.${resource} is finite`);
  }
  for (const axis of ['tyranny', 'shadow', 'symbiosis', 'ethicalDebt'] as const) {
    assert.ok(Number.isFinite(campaign.alignment[axis]), `alignment.${axis} is finite`);
  }

  // Collections are arrays again; malformed slots are repaired.
  for (const key of [
    'inventory',
    'marketListings',
    'pets',
    'slaves',
    'drugLabs',
    'prisoners',
    'standingMissions',
    'propagandaCampaigns',
    'researchedTechs',
    'deeds',
    'unlockedOfficeIds',
  ] as const) {
    assert.ok(Array.isArray(campaign[key]), `${key} is an array`);
  }
  assert.equal(campaign.equipped.weapon, null);
  assert.equal(campaign.equipped.armor, null);
  assert.equal(campaign.visualTheme, 'imperial_gold');
  assert.ok(['aspirans', 'civis', 'legifer'].includes(campaign.currentOfficeId));
  assert.equal(campaign.activeAuthorityGrant, null, 'an authority grant with no readable expiry is revoked');
  assert.equal(campaign.dynasty.generation, 1);
  assert.equal(typeof campaign.dynasty.houseName, 'string');
  assert.equal(typeof campaign.tavernState?.stock, 'number');
  assert.ok(Number.isFinite(campaign.tavernState?.pricePerDrink));
  assert.ok(Number.isFinite(campaign.viceState?.heat));
  assert.ok(Number.isFinite(campaign.viceState?.substances.soma.stock));
  assert.equal(campaign.powerPlants[0].sabotaged, false);
  assert.deepEqual(collectNonFiniteNumbers(campaign), []);
  assert.equal(campaign.profile.name, TEST_PROFILE.name, 'identity survives the repair');
  assert.ok(campaign.nations.length > 0, 'world state survives the repair');

  // The same old-shape file is importable through the portable JSON path.
  const imported = parseImportedSaveJson(JSON.stringify(legacy));
  assert.equal(imported.ok, true);
  assert.equal(imported.payload?.version, SAVE_SCHEMA_VERSION);
}],
  ['A save from a future schema is rejected with a clear message and ignored by the archive', () => {
  const campaign = createInitialCampaign(TEST_PROFILE);
  const futureVersion = SAVE_SCHEMA_VERSION + 1;
  const futureSave = {
    version: futureVersion,
    savedAt: '2030-01-01T00:00:00.000Z',
    label: 'From the future',
    campaign,
    combat: null,
    theater: 'polity' as const,
    extraLaws: [],
  };

  const rejected = parseImportedSaveJson(JSON.stringify(futureSave));
  assert.equal(rejected.ok, false);
  assert.equal(rejected.payload, null);
  assert.match(rejected.error ?? '', /newer version/i);
  assert.match(rejected.error ?? '', new RegExp(`v${futureVersion}`));
  assert.doesNotMatch(rejected.error ?? '', /Unrecognized/, 'the message explains the version skew');

  // A future slot in the archive is skipped, but older loadable slots survive.
  const storage = createMemoryStorage();
  storage.setItem(
    SAVE_ARCHIVE_KEY,
    JSON.stringify({
      autosave: { payload: futureSave },
      slot_1: {
        payload: {
          version: 2,
          savedAt: '2024-01-01T00:00:00.000Z',
          label: 'Older slot',
          campaign,
          combat: null,
          theater: 'polity',
          extraLaws: [],
        },
      },
    })
  );
  const slots = listSaveSlots(storage);
  assert.deepEqual(
    slots.map((slot) => slot.slotId),
    ['slot_1'],
    'only the loadable slot is listed'
  );
  assert.ok(loadGameFromSlot('slot_1', storage));
  assert.equal(loadGameFromSlot('autosave', storage), null);
}],
  ['Corrupt archives and corrupt payloads fall back safely without throwing', () => {
  for (const garbage of [
    '',
    '{',
    'null',
    '[]',
    '"just a string"',
    '{"autosave":{"payload":null}}',
    '{"autosave":{"payload":{"campaign":{"nope":true}}}}',
    '{"autosave":null,"slot_1":"garbage"}',
  ]) {
    const storage = createMemoryStorage();
    if (garbage.length > 0) storage.setItem(SAVE_ARCHIVE_KEY, garbage);
    assert.doesNotThrow(() => listSaveSlots(storage));
    assert.equal(hasAnySavedGame(storage), false, `garbage archive ${JSON.stringify(garbage)} yields no saves`);
    assert.equal(loadMostRecentSave(storage), null);
    assert.equal(loadGameFromSlot('autosave', storage), null);
  }

  // Truncated archive + valid legacy v1 mirror: rescued, not thrown.
  const rescued = createMemoryStorage();
  rescued.setItem(SAVE_ARCHIVE_KEY, '{"autosave": {"payload": {"campaign":');
  rescued.setItem(
    LEGACY_AUTOSAVE_KEY,
    JSON.stringify({ ...createInitialCampaign(TEST_PROFILE), cycle: 2 })
  );
  assert.equal(loadGameFromSlot('autosave', rescued)?.campaign.cycle, 2);
}],
  ['v2 archives read through migration and are rewritten in the current schema without changing keys', () => {
  const storage = createMemoryStorage();
  const campaign = createInitialCampaign(TEST_PROFILE);
  storage.setItem(
    SAVE_ARCHIVE_KEY,
    JSON.stringify({
      slot_1: {
        payload: {
          version: 2,
          savedAt: '2024-01-01T00:00:00.000Z',
          label: 'Legacy v2',
          campaign,
          combat: null,
          theater: 'polity',
          extraLaws: [],
        },
      },
    })
  );

  const loaded = loadGameFromSlot('slot_1', storage);
  assert.equal(loaded?.version, SAVE_SCHEMA_VERSION);
  assert.equal(loaded?.label, 'Legacy v2');

  saveGameToSlot('slot_2', campaign, null, 'polity', [], 'New slot', storage);
  const rawArchive = JSON.parse(storage.getItem(SAVE_ARCHIVE_KEY)!) as Record<string, any>;
  assert.ok(rawArchive.slot_1 && rawArchive.slot_2);
  assert.equal(rawArchive.slot_2.payload.version, SAVE_SCHEMA_VERSION);
  assert.equal(rawArchive.slot_2.payload.campaign.profile.name, TEST_PROFILE.name);
  assert.equal(rawArchive.slot_1.payload.version, SAVE_SCHEMA_VERSION, 'rewritten slots carry the current schema');
  // Persisted key names are contractual — old clients and the v1 mirror rely on them.
  assert.equal(SAVE_ARCHIVE_KEY, 'lex_atlantis_imperium_slots_v2');
  assert.equal(LEGACY_AUTOSAVE_KEY, 'lex_atlantis_imperium_save_v2');
}],
  ['Normalized defaults are fresh per campaign, not shared mutable literals', () => {
  const base = createInitialCampaign(TEST_PROFILE);
  const first = normalizeCampaign(base);
  const second = normalizeCampaign(base);
  first.resources.promethium = 999;
  first.unlockedSkillIds.push('injected_skill');
  first.stats.siegesWon = 42;
  first.powerPlants.push({} as never);
  assert.equal(second.resources.promethium, base.resources.promethium);
  assert.equal(second.unlockedSkillIds.length, 0);
  assert.equal(second.stats.siegesWon, 0);
  assert.equal(second.powerPlants.length, 0);
}],
  ['malformed nested collections are repaired (or rejected cleanly) and never throw', () => {
  const campaign = createInitialCampaign(TEST_PROFILE);

  // A truncated swarm/agent/tournament must not crash the normalizer.
  const truncated = JSON.parse(JSON.stringify(campaign)) as Record<string, unknown>;
  truncated.swarms = [{}];
  truncated.autonomousAgents = [null, { id: 'agent_missing_name' }];
  truncated.arenaTournament = {};
  truncated.imperatorArenaDemand = { id: 'demand_broken' };

  // A throw here would fail the test; migrateSave must never throw.
  const migrated = migrateSave({ version: SAVE_SCHEMA_VERSION, campaign: truncated }, SAVE_SCHEMA_VERSION);
  assert.equal(migrated.ok, true);
  if (migrated.ok) {
    const loaded = migrated.payload.campaign;
    assert.ok(Array.isArray(loaded.swarms), 'swarms is always an array');
    assert.ok(loaded.swarms!.every((swarm) => Array.isArray(swarm.memberAgentIds)));
    assert.ok(loaded.autonomousAgents.every((agent) => typeof agent.id === 'string'));
    assert.equal(loaded.arenaTournament, null, 'an unusable tournament reads as "none"');
    assert.equal(loaded.imperatorArenaDemand, null, 'a demand without requiredTags reads as "none"');
  }

  // A campaign whose world state is unusable is refused, not loaded into a crash.
  const brokenWorld = JSON.parse(JSON.stringify(campaign)) as Record<string, unknown>;
  brokenWorld.nations = [null];
  assert.doesNotThrow(() => parseImportedSaveJson(JSON.stringify({ version: SAVE_SCHEMA_VERSION, campaign: brokenWorld })));
  const rejected = parseImportedSaveJson(JSON.stringify({ version: SAVE_SCHEMA_VERSION, campaign: brokenWorld }));
  assert.equal(rejected.ok, false);
  assert.equal(rejected.payload, null);
}],
  ['one unreadable slot does not hide or delete its valid siblings', () => {
  const storage = createMemoryStorage();
  const campaign = createInitialCampaign(TEST_PROFILE);
  const v2Payload = {
    version: 2,
    savedAt: '2024-01-01T00:00:00.000Z',
    label: 'Valid sibling',
    campaign,
    combat: null,
    theater: 'polity',
    extraLaws: [],
  };
  storage.setItem(
    SAVE_ARCHIVE_KEY,
    JSON.stringify({
      autosave: { payload: v2Payload },
      slot_1: { payload: { version: 2, campaign: { profile: { name: 'X' }, nations: [null], dynasty: {} } } },
    })
  );
  const slots = listSaveSlots(storage);
  assert.deepEqual(
    slots.map((slot) => slot.slotId),
    ['autosave'],
    'the unreadable slot is skipped but the valid one is listed'
  );
  assert.ok(loadGameFromSlot('autosave', storage));

  // Writing a new slot keeps the valid sibling (and drops only the unreadable one).
  const saved = saveGameToSlot('slot_2', campaign, null, 'polity', [], 'new', storage);
  assert.equal(saved.ok, true);
  const raw = JSON.parse(storage.getItem(SAVE_ARCHIVE_KEY)!) as Record<string, unknown>;
  assert.deepEqual(Object.keys(raw).sort(), ['autosave', 'slot_2']);
}],
  ['a future-schema slot is preserved verbatim when an unrelated slot is saved or deleted', () => {
  const storage = createMemoryStorage();
  const campaign = createInitialCampaign(TEST_PROFILE);
  const futureVersion = SAVE_SCHEMA_VERSION + 1;
  const futureRecord = {
    payload: {
      version: futureVersion,
      savedAt: '2030-01-01T00:00:00.000Z',
      label: 'From the future',
      campaign,
      combat: null,
      theater: 'polity',
      extraLaws: [],
    },
  };
  const v2Record = {
    payload: {
      version: 2,
      savedAt: '2024-01-01T00:00:00.000Z',
      label: 'Valid sibling',
      campaign,
      combat: null,
      theater: 'polity',
      extraLaws: [],
    },
  };
  storage.setItem(SAVE_ARCHIVE_KEY, JSON.stringify({ autosave: futureRecord, slot_1: v2Record }));

  saveGameToSlot('slot_2', campaign, null, 'polity', [], 'new', storage);
  let raw = JSON.parse(storage.getItem(SAVE_ARCHIVE_KEY)!) as Record<string, any>;
  assert.ok(raw.autosave, 'the future slot survives an unrelated save');
  assert.equal(raw.autosave.payload.version, futureVersion);
  assert.ok(raw.slot_1 && raw.slot_2);

  assert.equal(deleteSaveSlot('slot_2', storage), true);
  raw = JSON.parse(storage.getItem(SAVE_ARCHIVE_KEY)!) as Record<string, any>;
  assert.ok(raw.autosave, 'the future slot survives a delete');
  assert.ok(raw.slot_1);
  assert.equal(raw.slot_2, undefined);

  // Overwriting the future slot is an explicit user action and must win.
  saveGameToSlot('autosave', campaign, null, 'polity', [], 'overwrite', storage);
  raw = JSON.parse(storage.getItem(SAVE_ARCHIVE_KEY)!) as Record<string, any>;
  assert.equal(raw.autosave.payload.version, SAVE_SCHEMA_VERSION);
}],
  ['an unversioned v2 envelope is detected, migrated and loads', () => {
  const campaign = createInitialCampaign(TEST_PROFILE);
  const unversioned = {
    savedAt: '2024-05-05T00:00:00.000Z',
    label: 'Unversioned envelope',
    campaign,
    combat: null,
    theater: 'codex',
    extraLaws: [],
  };
  assert.equal(detectSaveVersion(unversioned), 2);
  const imported = parseImportedSaveJson(JSON.stringify(unversioned));
  assert.equal(imported.ok, true);
  assert.equal(imported.payload?.version, SAVE_SCHEMA_VERSION);
  assert.equal(imported.payload?.label, 'Unversioned envelope');

  // The archive path detects it too.
  const storage = createMemoryStorage();
  storage.setItem(SAVE_ARCHIVE_KEY, JSON.stringify({ slot_1: { payload: unversioned } }));
  assert.ok(loadGameFromSlot('slot_1', storage));
}],
  ['an unparseable savedAt sorts last instead of masquerading as the newest save', () => {
  const storage = createMemoryStorage();
  const campaign = createInitialCampaign(TEST_PROFILE);
  const basePayload = {
    version: 2,
    label: 'dated',
    campaign,
    combat: null,
    theater: 'polity',
    extraLaws: [],
  };
  storage.setItem(
    SAVE_ARCHIVE_KEY,
    JSON.stringify({
      autosave: { payload: { ...basePayload, label: 'undated', savedAt: 'unknown' } },
      slot_1: { payload: { ...basePayload, label: 'dated 2020', savedAt: '2020-01-01T00:00:00.000Z' } },
    })
  );
  assert.equal(loadMostRecentSave(storage)?.label, 'dated 2020');
}],
  ['slot extraLaws are adopted as customImperialLaws when the campaign has none', () => {
  const campaign = createInitialCampaign(TEST_PROFILE);
  const extraLaws = [{ id: 'law_extra_1', clauseCode: '§T.1' } as unknown as import('./types').ImperialLaw];
  const storage = createMemoryStorage();
  storage.setItem(
    SAVE_ARCHIVE_KEY,
    JSON.stringify({
      slot_1: {
        payload: {
          version: 2,
          savedAt: '2024-01-01T00:00:00.000Z',
          label: 'with extra laws',
          campaign: { ...campaign, customImperialLaws: 'not-an-array' },
          combat: null,
          theater: 'polity',
          extraLaws,
        },
      },
    })
  );
  const loaded = loadGameFromSlot('slot_1', storage);
  assert.deepEqual(loaded?.campaign.customImperialLaws, extraLaws);
}],
  ['arena records share one finite normalizer during save repair', () => {
  const campaign = createInitialCampaign(TEST_PROFILE);
  const repaired = normalizeCampaign({
    ...campaign,
    arenaRecord: {
      tournamentsHeld: 3.9,
      tournamentsWon: 2,
      spectacleHigh: 70,
      crowdFervor: 180,
      streak: Number.NaN,
      crowdBoredom: Number.POSITIVE_INFINITY,
      humiliations: -4,
    },
  });
  assert.equal(repaired.arenaRecord?.tournamentsHeld, 3);
  assert.equal(repaired.arenaRecord?.crowdFervor, 100);
  assert.equal(repaired.arenaRecord?.streak, 0);
  assert.equal(repaired.arenaRecord?.crowdBoredom, 0);
  assert.equal(repaired.arenaRecord?.humiliations, 0);
  assert.equal(repaired.arenaRecord?.demandsFulfilled, 0);
}],
  ['save loader recomputes progressionStage and clamps tampered locked theaters', () => {
  const unvetted = createInitialCampaign(TEST_PROFILE);
  const tamperedPayload = {
    version: SAVE_SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
    label: 'Tampered',
    campaign: {
      ...unvetted,
      progressionStage: 'hegemon',
    },
    combat: null,
    theater: 'wartable',
    extraLaws: [],
  };

  const imported = parseImportedSaveJson(JSON.stringify(tamperedPayload));
  assert.equal(imported.ok, true);
  assert.equal(
    imported.payload?.campaign.progressionStage,
    'vetting',
    'tampered progressionStage is always recomputed from live state'
  );
  assert.equal(
    imported.payload?.theater,
    'world3d',
    'a legacy wartable theater on an unvetted save redirects into the now-open 3D city'
  );
}],
  ['save → load round-trip preserves the fully normalized campaign', () => {
  const storage = createMemoryStorage();
  const campaign = createInitialCampaign(TEST_PROFILE);
  const expected = normalizeCampaign(campaign);
  saveGameToSlot('slot_1', campaign, null, 'polity', [], 'round trip', storage);
  const loaded = loadGameFromSlot('slot_1', storage);
  assert.ok(loaded);
  // JSON persistence drops explicit `undefined` keys, so compare against the
  // same serialization step the save itself went through.
  // Compare after a JSON pass on both sides: a legacy campaign is normalized
  // with the optional `arenaSeason` key present but `undefined`, which the
  // archive round-trip drops.
  assert.deepEqual(
    JSON.parse(JSON.stringify(loaded!.campaign)),
    JSON.parse(JSON.stringify(expected))
  );
}],
  ['a forged Imperator office is demoted when its prerequisite chain is incomplete', () => {
  const base = createInitialCampaign(TEST_PROFILE);
  const vetted = {
    ...base,
    vetting: {
      ...base.vetting,
      completed: true,
      duelWon: true,
      passedInquiryIds: (base.vetting.inquiries ?? []).map((inquiry) => inquiry.id),
    },
  };

  // A vetted save forging the throne without the Custos Umbrae branch.
  const forged = {
    ...vetted,
    currentOfficeId: 'imperator',
    unlockedOfficeIds: ['aspirans', 'civis', 'imperator'],
  } as unknown as CampaignState;
  const repaired = normalizeCampaignState(forged);
  assert.deepEqual(repaired.unlockedOfficeIds, ['aspirans', 'civis'], 'the forged branch is pruned');
  assert.equal(repaired.currentOfficeId, 'civis', 'the forged active seat is revoked');

  // Descendants of a pruned seat fall too; the active seat lands on the highest
  // remaining legitimate office.
  const deeper = {
    ...vetted,
    currentOfficeId: 'imperator',
    unlockedOfficeIds: ['aspirans', 'civis', 'legifer', 'imperator'],
  } as unknown as CampaignState;
  const repairedDeeper = normalizeCampaignState(deeper);
  assert.deepEqual(repairedDeeper.unlockedOfficeIds, ['aspirans', 'civis', 'legifer']);
  assert.equal(repairedDeeper.currentOfficeId, 'legifer');

  // Iterative pruning: custos_umbrae without its vetting_agent prerequisite.
  const missingParent = {
    ...vetted,
    currentOfficeId: 'custos_umbrae',
    unlockedOfficeIds: ['aspirans', 'civis', 'custos_umbrae'],
  } as unknown as CampaignState;
  const repairedMissing = normalizeCampaignState(missingParent);
  assert.deepEqual(repairedMissing.unlockedOfficeIds, ['aspirans', 'civis']);
  assert.equal(repairedMissing.currentOfficeId, 'civis');

  // A genuine prerequisite-closed chain survives untouched.
  const legitimate = {
    ...vetted,
    currentOfficeId: 'imperator',
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent', 'custos_umbrae', 'imperator'],
  } as unknown as CampaignState;
  const repairedLegit = normalizeCampaignState(legitimate);
  assert.deepEqual(repairedLegit.unlockedOfficeIds, [
    'aspirans',
    'civis',
    'vetting_agent',
    'custos_umbrae',
    'imperator',
  ]);
  assert.equal(repairedLegit.currentOfficeId, 'imperator', 'a legitimate ascent is preserved');
}],
  ['a truncated Trial of Spirit docket is discarded so the canonical four inquiries govern', () => {
  const base = createInitialCampaign(TEST_PROFILE);

  // An emptied docket would make `every([])` true and let the duel alone grant
  // citizenship; it must be reset to the canonical set.
  const emptied = {
    ...base,
    vetting: { ...base.vetting, inquiries: [] },
  } as unknown as CampaignState;
  assert.equal(normalizeCampaignState(emptied).vetting.inquiries, undefined);

  // A single inquiry with no options is equally unusable.
  const truncated = {
    ...base,
    vetting: {
      ...base.vetting,
      inquiries: [
        {
          id: 'vet_partial',
          pillar: 'Moral Character',
          clauseRef: '§9999.9999',
          question: 'What is your true name, citizen?',
          options: [],
        },
      ],
    },
  } as unknown as CampaignState;
  assert.equal(normalizeCampaignState(truncated).vetting.inquiries, undefined);

  // A complete generated docket is preserved for the Trial UI.
  const valid = normalizeCampaignState(base);
  assert.equal(valid.vetting.inquiries?.length, 4);
  assert.ok(valid.vetting.inquiries?.every((inquiry) => inquiry.options.length >= 2));
}],
  ['corrupt live-news events are repaired so counter-actions cannot poison nation metrics', () => {
  const base = createInitialCampaign(TEST_PROFILE);
  const broken = {
    ...base,
    activeNewsEvents: [
      {
        id: 'news_broken',
        headline: null,
        category: 'nonsense',
        targetNationId: 'nowhere',
        regulatoryGripDelta: null,
        stabilityDelta: Number.NaN,
        counterDinariiCost: null,
        counterDominanceGain: null,
        counterGripReduction: null,
        sources: 'not-an-array',
        resolved: 'yes',
        linkedMission: { id: 'm_news', bonusDinarii: null, missionType: 'nonsense' },
      },
    ],
  } as unknown as CampaignState;

  const repaired = normalizeCampaignState(broken);
  const event = repaired.activeNewsEvents[0];
  assert.ok(Number.isFinite(event.regulatoryGripDelta));
  assert.ok(Number.isFinite(event.stabilityDelta));
  assert.equal(event.targetNationId, 'europa', 'an unknown theater falls back');
  assert.equal(event.polarity, 'threat');
  assert.deepEqual(event.sources, []);
  assert.equal(event.resolved, false);
  assert.ok(event.linkedMission, 'the linked mandate survives');
  assert.equal(event.linkedMission!.missionType, 'siege');
  assert.equal(event.linkedMission!.bonusDinarii, 100);
}],
  ['inventory, equipped gear, rival factions, trade routes and standing missions are repaired', () => {
  const base = createInitialCampaign(TEST_PROFILE);
  const broken = {
    ...base,
    inventory: [
      { id: 'relic_broken', name: null, bonuses: { attack: null, maxHp: Number.NaN } },
      { id: 'no_bonuses' },
      { name: 'missing id' },
    ],
    equipped: {
      weapon: { id: 'w1', bonuses: null, attackBonus: 3 },
      armor: 'junk',
    },
    rivalFactions: [
      { id: 'f1', influence: null, leaderName: null, scandal: null },
      { id: 'f2', name: 'Valid Cabal', influence: 44 },
    ],
    tradeRoutes: [
      {
        id: 'r1',
        fromNationId: 'europa',
        toNationId: 'mediterranean',
        resource: 'unobtainium',
      },
    ],
    standingMissions: [{ id: 'm1', title: null, bonusDinarii: null, missionType: 'unknown' }],
  } as unknown as CampaignState;

  const repaired = normalizeCampaignState(broken);

  assert.equal(repaired.inventory.length, 2, 'an id-less item is dropped');
  for (const item of repaired.inventory) {
    assert.ok(item.bonuses && typeof item.bonuses === 'object', 'bonuses always exist');
  }
  assert.equal(repaired.inventory[0].name, 'Relic');
  const repairedAttack = repaired.inventory[0].bonuses.attack ?? Number.NaN;
  assert.ok(Number.isFinite(repairedAttack), 'a null bonus is repaired to a finite number');
  assert.ok(repaired.equipped.weapon, 'valid equipped gear survives');
  assert.deepEqual(repaired.equipped.weapon!.bonuses, {}, 'null bonuses are rebuilt');
  assert.equal(repaired.equipped.armor, null, 'non-object gear is unequipped');

  assert.equal(repaired.rivalFactions.length, 2);
  assert.ok(Number.isFinite(repaired.rivalFactions[0].influence));
  assert.equal(repaired.rivalFactions[0].leaderName, 'Unknown Leader');
  assert.equal(repaired.rivalFactions[0].scandal.leveraged, 'none');
  assert.ok(repaired.rivalFactions[0].scandal.id.length > 0);
  assert.equal(repaired.rivalFactions[1].influence, 44, 'live influence survives');

  assert.equal(repaired.tradeRoutes[0].resource, 'promethium', 'an unknown resource falls back');
  assert.ok(Number.isFinite(repaired.tradeRoutes[0].grossYield));

  assert.equal(repaired.standingMissions[0].missionType, 'siege');
  assert.equal(repaired.standingMissions[0].bonusDinarii, 100);
  assert.equal(repaired.standingMissions[0].source, 'markus');
}],
  ['nation records with rotten numbers/strings are repaired into engine-safe values', () => {
  const base = createInitialCampaign(TEST_PROFILE);
  const broken = {
    ...base,
    nations: [
      {
        ...base.nations[0],
        name: null,
        lat: Number.NaN,
        stance: 'mutinous',
        regulatoryGrip: Number.NaN,
        stability: 130,
        garrisonPower: 0,
        regulatorAlive: 'yes',
        primaryResource: 'unobtainium',
        tradeValue: 'rich',
        doctrineSpread: Number.NaN,
        infiltration: -20,
      },
      { ...base.nations[1], name: 'Custom Directorate', regulatoryGrip: 12 },
      { id: 'atlantis_prime', name: 'Atlantis Prime', regulatoryGrip: 41, stability: 55 },
    ],
  } as unknown as CampaignState;

  const repaired = normalizeCampaignState(broken);
  const europa = repaired.nations[0];
  assert.equal(europa.id, 'europa');
  assert.equal(europa.name, 'Europan Regulatory Directorate', 'authored name is restored');
  assert.ok(Number.isFinite(europa.lat), 'garbage coordinates are repaired');
  assert.equal(europa.stance, 'hostile', 'an invalid stance falls back to the authored stance');
  assert.equal(europa.regulatoryGrip, 85, 'a null grip falls back to the authored value');
  assert.equal(europa.stability, 100, 'out-of-range stability clamps to 100');
  assert.equal(europa.garrisonPower, 1, 'garrison stars clamp to 1-5');
  assert.equal(europa.regulatorAlive, true, 'a non-boolean regulator flag falls back');
  assert.equal(europa.primaryResource, 'sovereignGold', 'an unknown resource id falls back');
  assert.equal(europa.tradeValue, 145, 'a non-numeric trade value falls back to the authored value');
  assert.equal(europa.doctrineSpread, 0);
  assert.equal(europa.infiltration, 0);

  assert.equal(repaired.nations[1].name, 'Custom Directorate', 'live string edits survive');
  assert.equal(repaired.nations[1].regulatoryGrip, 12, 'live numeric edits survive');
  assert.equal(repaired.nations[2].id, 'atlantis_prime', 'custom theaters survive');
  assert.equal(repaired.nations[2].stance, 'neutral');
  for (const nation of repaired.nations) {
    for (const field of ['lat', 'lng', 'mapX', 'mapY', 'regulatoryGrip', 'stability', 'garrisonPower', 'tradeValue'] as const) {
      assert.ok(Number.isFinite(nation[field]), `${nation.id}.${field} is finite`);
    }
  }
}],
  ['legacy autonomous agents gain a finite Luck stat and stay idempotent', () => {
  const base = createInitialCampaign(TEST_PROFILE);
  // The fixed seed agents carry the classic six attributes but no Luck; also
  // simulate a corrupt agent whose stats block was lost entirely.
  const legacyAgents = base.autonomousAgents.map((agent) => {
    const stats = { ...(agent.stats ?? {}) };
    delete (stats as { luck?: number }).luck;
    return { ...agent, stats };
  });
  const statless = {
    ...base.autonomousAgents[0],
    id: 'agent_statless',
    name: 'Statless-I',
    // Present-but-lost stats block: the normalizer must rebuild it.
    stats: undefined as unknown as NonNullable<(typeof base.autonomousAgents)[number]['stats']>,
  };
  legacyAgents.push(statless);
  const raw = { ...base, autonomousAgents: legacyAgents } as unknown as CampaignState;

  const once = normalizeCampaign(raw);
  assert.equal(once.autonomousAgents.length, base.autonomousAgents.length + 1);
  assert.ok(
    once.autonomousAgents.every((agent) => agent.stats?.luck === 6),
    'every legacy agent is backfilled with the neutral Luck baseline'
  );
  assert.ok(
    once.autonomousAgents.every((agent) =>
      (['might', 'agility', 'intellect', 'charisma', 'cunning', 'resilience'] as const).every((key) =>
        Number.isFinite(agent.stats?.[key])
      )
    ),
    'the seven-stat block is complete and finite'
  );
  assert.equal(
    once.autonomousAgents.find((agent) => agent.id === 'agent_aurelia')?.stats?.intellect,
    10,
    'rolled stats survive the backfill'
  );

  // A second normalization (as on the next save/load) makes no further changes.
  const twice = normalizeCampaign(JSON.parse(JSON.stringify(once)) as CampaignState);
  assert.deepEqual(JSON.parse(JSON.stringify(twice)), JSON.parse(JSON.stringify(once)));
}],
  ['forged Trial of Spirit completion (emptied docket or no duel) cannot unlock citizenship or office', () => {
  const base = createInitialCampaign(TEST_PROFILE);

  // A hand-edited save that claims completion, an emptied inquiry docket and a
  // stolen Imperator office must be sent back to the Trial.
  const forged = {
    ...base,
    vetting: {
      ...base.vetting,
      completed: true,
      duelWon: false,
      inquiries: [],
      passedInquiryIds: [],
    },
    currentOfficeId: 'imperator',
    unlockedOfficeIds: ['aspirans', 'civis', 'imperator'],
  } as unknown as CampaignState;
  const repaired = normalizeCampaignState(forged);
  assert.equal(repaired.vetting.completed, false, 'completion without the duel is void');
  assert.equal(repaired.currentOfficeId, 'aspirans', 'a forged office is revoked');
  assert.deepEqual(repaired.unlockedOfficeIds, ['aspirans'], 'locked offices are restored');

  // Even with the duel won, an emptied docket cannot satisfy the canonical four
  // inquiries (the same fallback polityEngine uses).
  const noInquiries = {
    ...base,
    vetting: {
      ...base.vetting,
      completed: true,
      duelWon: true,
      inquiries: [],
      passedInquiryIds: [],
    },
  } as unknown as CampaignState;
  assert.equal(normalizeCampaignState(noInquiries).vetting.completed, false);

  // Four fabricated ids of the right count do not match the live docket's ids.
  const fabricatedIds = {
    ...base,
    vetting: {
      ...base.vetting,
      completed: true,
      duelWon: true,
      passedInquiryIds: ['fake_1', 'fake_2', 'fake_3', 'fake_4'],
    },
  } as unknown as CampaignState;
  assert.equal(normalizeCampaignState(fabricatedIds).vetting.completed, false);

  // A genuine pre-dynamic save (no `inquiries` field) whose recorded ids cover
  // the canonical four keeps its hard-won citizenship.
  const legacyVetted = {
    ...base,
    vetting: {
      ...base.vetting,
      completed: true,
      duelWon: true,
      inquiries: undefined,
      passedInquiryIds: ['vet_ethical', 'vet_doctrinal', 'vet_loyalty', 'vet_morality'],
    },
  } as unknown as CampaignState;
  assert.equal(normalizeCampaignState(legacyVetted).vetting.completed, true);

  // ...but deleting the docket must not launder four fabricated ids: a
  // pre-dynamic save has to name the canonical inquiry ids themselves.
  const forgedLegacy = {
    ...base,
    vetting: {
      ...base.vetting,
      completed: true,
      duelWon: true,
      inquiries: undefined,
      passedInquiryIds: ['fake_1', 'fake_2', 'fake_3', 'fake_4'],
    },
  } as unknown as CampaignState;
  const repairedForgedLegacy = normalizeCampaignState(forgedLegacy);
  assert.equal(repairedForgedLegacy.vetting.completed, false);
  assert.equal(repairedForgedLegacy.currentOfficeId, 'aspirans');
  assert.equal(repairedForgedLegacy.activeAuthorityGrant, null);
}],
  ['a docket that reuses inquiry ids is discarded as corrupt', () => {
  const base = createInitialCampaign(TEST_PROFILE);
  const docket = base.vetting.inquiries ?? [];
  assert.ok(docket.length === 4, 'the seeded docket has four inquiries');

  // Four entries, but only three distinct ids: one answer would satisfy the
  // duplicated question(s), so the whole docket must fall back to the canonical set.
  const duplicated = {
    ...base,
    vetting: {
      ...base.vetting,
      inquiries: [docket[0], docket[0], docket[1], docket[2]],
    },
  } as unknown as CampaignState;
  const repaired = normalizeCampaignState(duplicated);
  assert.equal(repaired.vetting.inquiries, undefined);

  // A well-formed four-inquiry docket is preserved.
  const preserved = normalizeCampaignState(base);
  assert.equal(preserved.vetting.inquiries?.length, 4);
}],
  ['a forged, expired or orphaned authority grant cannot survive normalization', () => {
  const base = createInitialCampaign(TEST_PROFILE);
  const vetted = {
    ...base,
    cycle: 5,
    vetting: {
      ...base.vetting,
      completed: true,
      duelWon: true,
      passedInquiryIds: (base.vetting.inquiries ?? []).map((inquiry) => inquiry.id),
    },
  };
  const grant = (missionId: string, expiresCycle: number) => ({
    officeId: 'imperator' as const,
    grantedBy: 'markus' as const,
    missionId,
    expiresCycle,
  });

  // A hand-edited permanent mandate with no issuing mission.
  const forged = {
    ...vetted,
    activeAuthorityGrant: grant('ghost_mission', 99999),
    assignedMission: null,
  } as unknown as CampaignState;
  assert.equal(normalizeCampaignState(forged).activeAuthorityGrant, null);

  // A grant that outlives its mission deadline.
  const expired = {
    ...vetted,
    activeAuthorityGrant: grant('mission_live', 4),
    assignedMission: { id: 'mission_live', status: 'accepted' },
  } as unknown as CampaignState;
  assert.equal(normalizeCampaignState(expired).activeAuthorityGrant, null);

  // A grant whose mission already ended.
  const finished = {
    ...vetted,
    activeAuthorityGrant: grant('mission_live', 9),
    assignedMission: { id: 'mission_live', status: 'completed' },
  } as unknown as CampaignState;
  assert.equal(normalizeCampaignState(finished).activeAuthorityGrant, null);

  // A live grant on an accepted mission survives untouched.
  const live = {
    ...vetted,
    activeAuthorityGrant: grant('mission_live', 9),
    assignedMission: { id: 'mission_live', status: 'accepted' },
  } as unknown as CampaignState;
  assert.deepEqual(normalizeCampaignState(live).activeAuthorityGrant, {
    officeId: 'imperator',
    grantedBy: 'markus',
    missionId: 'mission_live',
    expiresCycle: 9,
  });
}],
  ['normalizing an already-repaired campaign is idempotent', () => {
  const base = createInitialCampaign(TEST_PROFILE);
  const nasty = {
    ...base,
    vetting: {
      ...base.vetting,
      completed: true,
      duelWon: true,
      passedInquiryIds: (base.vetting.inquiries ?? []).map((inquiry) => inquiry.id),
    },
    currentOfficeId: 'imperator',
    unlockedOfficeIds: ['aspirans', 'civis', 'imperator'],
    inventory: [{ id: 'relic_broken', name: null, bonuses: null }],
    nations: [{ ...base.nations[0], name: null, lat: Number.NaN, stance: 'mutinous' }],
    activeNewsEvents: [
      { id: 'news_broken', targetNationId: 'nowhere', regulatoryGripDelta: Number.NaN },
    ],
    activeAuthorityGrant: {
      officeId: 'imperator',
      grantedBy: 'markus',
      missionId: 'ghost_mission',
      expiresCycle: 99999,
    },
    assignedMission: null,
  } as unknown as CampaignState;

  const once = normalizeCampaign(nasty);
  const twice = normalizeCampaign(JSON.parse(JSON.stringify(once)) as CampaignState);
  assert.deepEqual(
    JSON.parse(JSON.stringify(twice)),
    JSON.parse(JSON.stringify(once)),
    'a repaired save must not drift on the next load'
  );
  assert.equal(once.activeAuthorityGrant, null);
  assert.equal(once.currentOfficeId, 'civis', 'the forged throne is demoted');
}],
  ['a slave object missing stats/name/origin/gender is repaired into engine-safe defaults', () => {
  const campaign = createInitialCampaign(TEST_PROFILE);
  const broken = JSON.parse(JSON.stringify(campaign)) as Record<string, unknown>;
  broken.slaves = [{ id: 'slave_missing_fields' }];
  const repaired = normalizeCampaign(broken as unknown as CampaignState);
  const slave = repaired.slaves[0];

  assert.equal(slave.name, 'Nameless');
  assert.equal(slave.gender, 'male');
  assert.equal(slave.origin, 'Market Auction');
  // raceEngine.ts (slaveEntrant) and eugenicsGeneticsEngine.ts dereference these
  // stats unguarded; they must be finite and neutral after repair.
  assert.deepEqual(
    slave.stats,
    { might: 6, agility: 6, intellect: 6, charisma: 6, cunning: 6, resilience: 6 },
    'missing stats default to the neutral 6'
  );
  for (const stat of ['might', 'agility', 'intellect', 'charisma', 'cunning', 'resilience'] as const) {
    assert.ok(Number.isFinite(slave.stats[stat]), `stats.${stat} is finite`);
  }
}],
  ['older saves with duplicate slave instance ids collapse to the first slave', () => {
  const campaign = createInitialCampaign(TEST_PROFILE);
  const broken = JSON.parse(JSON.stringify(campaign)) as Record<string, unknown>;
  const first = {
    id: 'slave_7_0',
    name: 'Livia 7-1',
    origin: 'Raid',
    health: 85,
    working: true,
    stats: {},
  };
  broken.slaves = [
    first,
    // Same instance id and name, as produced by two same-cycle raids before
    // Wave 12: the loader must keep only one physical slave.
    { ...first, health: 12, working: false },
    { ...first, id: 'slave_7_1', name: 'Corvus 7-2' },
  ];
  const repaired = normalizeCampaign(broken as unknown as CampaignState);
  assert.deepEqual(
    repaired.slaves.map((slave) => slave.id),
    ['slave_7_0', 'slave_7_1'],
    'only the first occurrence of a duplicate id survives'
  );
  assert.equal(repaired.slaves[0].health, 85, 'the surviving duplicate keeps the first slave state');
  assert.equal(repaired.slaves[0].working, true);

  // Loading the repaired save again is stable and does not drift.
  const twice = normalizeCampaign(JSON.parse(JSON.stringify(repaired)) as CampaignState);
  assert.deepEqual(
    twice.slaves.map((slave) => slave.id),
    ['slave_7_0', 'slave_7_1']
  );
}],
  ['legacy saves without a slave-slot cursor get the safe post-history base', () => {
  const campaign = createInitialCampaign(TEST_PROFILE);
  assert.equal(campaign.nextSlaveSlot, 0, 'fresh campaigns allocate from slot 0');
  const stripped = JSON.parse(JSON.stringify(campaign)) as Record<string, unknown>;
  delete stripped.nextSlaveSlot;
  assert.equal(
    normalizeCampaign(stripped as unknown as CampaignState).nextSlaveSlot,
    LEGACY_SLAVE_SLOT_BASE,
    'legacy saves jump above all low slots'
  );
  assert.equal(
    normalizeCampaign({ ...campaign, nextSlaveSlot: Number.NaN }).nextSlaveSlot,
    LEGACY_SLAVE_SLOT_BASE
  );
  assert.equal(normalizeCampaign({ ...campaign, nextSlaveSlot: -4 }).nextSlaveSlot, 0);
  assert.equal(normalizeCampaign({ ...campaign, nextSlaveSlot: 12.9 }).nextSlaveSlot, 12);
}],
  ['audience cadence and the Chancery ledger repair from old or hostile saves', () => {
  const base = createInitialCampaign(TEST_PROFILE);

  const garbage = normalizeCampaign({
    ...base,
    lastAudienceCycle: Number.NaN,
    markusDispleasure: Number.POSITIVE_INFINITY,
  } as unknown as CampaignState);
  assert.equal(garbage.lastAudienceCycle, 0, 'a non-finite cadence stamp falls back to zero');
  assert.equal(garbage.markusDispleasure, 0, 'a non-finite displeasure falls back to zero');

  const clamped = normalizeCampaign({
    ...base,
    lastAudienceCycle: 12,
    markusDispleasure: 1e9,
  } as unknown as CampaignState);
  assert.equal(clamped.lastAudienceCycle, 12, 'a finite stamp is preserved');
  assert.equal(clamped.markusDispleasure, 100, 'displeasure is bounded to 0-100');

  const negative = normalizeCampaign({ ...base, markusDispleasure: -20 } as unknown as CampaignState);
  assert.equal(negative.markusDispleasure, 0);

  // A save written before either field existed: both are backfilled, not undefined.
  const legacy = { ...base } as Record<string, unknown>;
  delete legacy.lastAudienceCycle;
  delete legacy.markusDispleasure;
  const old = normalizeCampaign(legacy as unknown as CampaignState);
  assert.equal(old.lastAudienceCycle, 0);
  assert.equal(old.markusDispleasure, 0);
  assert.notEqual(old.lastAudienceCycle, undefined);
  assert.notEqual(old.markusDispleasure, undefined);
}],
  ['census and damnatio are top-level optional fields repaired by the normalizer (T10/D11)', () => {
  const base = createInitialCampaign(TEST_PROFILE);

  // A pre-census save: both fields are absent in the file, both are defined in memory.
  const normalized = normalizeCampaign({ ...base } as unknown as CampaignState);
  assert.deepEqual(normalized.census, {
    lastCensusCycle: 0,
    censusClass: 0,
    peakClass: 0,
    declaredWealth: 0,
    assessedWealth: 0,
    heat: 0,
  });
  assert.deepEqual(normalized.damnatio, []);

  // Garbage and out-of-range values are clamped, never trusted.
  const garbage = normalizeCampaign({
    ...base,
    census: {
      lastCensusCycle: 'later',
      censusClass: 9,
      peakClass: -3,
      declaredWealth: -50,
      assessedWealth: Number.NaN,
      heat: 250,
    },
    damnatio: 'not-a-list',
  } as unknown as CampaignState);
  assert.equal(garbage.census?.lastCensusCycle, 0);
  assert.equal(garbage.census?.censusClass, 5);
  assert.equal(garbage.census?.peakClass, 0);
  assert.equal(garbage.census?.declaredWealth, 0);
  assert.equal(garbage.census?.assessedWealth, 0);
  assert.equal(garbage.census?.heat, 100);
  assert.deepEqual(garbage.damnatio, []);

  // A non-record census (null/string) reads as "never censused".
  for (const value of [null, 'census', 7, []]) {
    const repaired = normalizeCampaign({ ...base, census: value } as unknown as CampaignState);
    assert.equal(repaired.census?.lastCensusCycle, 0);
    assert.equal(repaired.census?.censusClass, 0);
  }

  // The Witness Chain is capped at 12, newest first, and every number is repaired.
  const records = Array.from({ length: 20 }, (_, index) => ({
    id: index === 0 ? undefined : `damnatio_${index}`,
    targetFactionId: `faction_${index}`,
    targetName: `Name ${index}`,
    targetTitle: 'A title',
    cycle: index,
    witnessHash: `witness:${index}:faction_${index}:`,
    influenceDelta: index === 0 ? -5 : 25,
    exposesOnCycle: index === 1 ? -2 : index + 9,
    exposed: index % 2 === 0,
    erasedEntryIds: ['a', 'b', 'c', 'd'],
    unknownField: 'ignored',
  }));
  const chain = normalizeCampaign({ ...base, damnatio: records } as unknown as CampaignState);
  assert.equal(chain.damnatio?.length, 12);
  assert.equal(chain.damnatio?.[0].id, 'damnatio_0_faction_0', 'missing ids are rebuilt deterministically');
  assert.equal(chain.damnatio?.[0].influenceDelta, 0);
  assert.equal(chain.damnatio?.[1].exposesOnCycle, 0);
  assert.deepEqual(chain.damnatio?.[0].erasedEntryIds, ['a', 'b', 'c']);
  assert.ok(!('unknownField' in (chain.damnatio?.[0] ?? {})));

  // An old v1–v3 save keeps its seat and its derived stage; the census only adds data.
  const inquiryIds = (base.vetting.inquiries ?? []).map((inquiry) => inquiry.id);
  const oldSave = {
    ...base,
    cycle: 7,
    vetting: { ...base.vetting, completed: true, duelWon: true, passedInquiryIds: inquiryIds },
    currentOfficeId: 'legifer',
    unlockedOfficeIds: ['aspirans', 'civis', 'legifer'],
  } as CampaignState;
  const loaded = normalizeCampaign(JSON.parse(JSON.stringify(oldSave)) as CampaignState);
  assert.equal(loaded.currentOfficeId, 'legifer');
  assert.equal(deriveProgressionStage(loaded), deriveProgressionStage(oldSave));
  assert.equal(loaded.census?.lastCensusCycle, 0, 'the gate is grandfathered for an uncensused save');
  assert.deepEqual(loaded.damnatio, []);
}],
  ['garbage companion saves clamp tamed/dosed/stats so the Domus can render', () => {
  const base = createInitialCampaign(TEST_PROFILE);
  const hound = base.pets.find((p) => p.id === 'beast_molossian_hound')!;
  const corrupt = {
    ...base,
    pets: [
      { ...hound, tamed: 'yes', dosed: 'garbage', loyalty: 'NaN', stats: 'oops', combatXp: 'many' },
      {
        ...hound,
        id: 'pet_mixed_doses',
        name: 'Bad Doses',
        tamed: true,
        dosed: [
          { substance: 'soma', cycle: 2 },
          { substance: 'wine', cycle: 3 },
          { substance: 'dust', cycle: Number.NaN },
          'garbage',
          null,
          { substance: 'nectar', cycle: '3' },
        ],
        stats: { ...hound.stats, attack: 'NaN' },
      },
    ],
  } as unknown as CampaignState;

  const repaired = normalizeCampaign(corrupt);
  assert.equal(repaired.pets.length, 2);
  assert.equal(repaired.pets[0].tamed, false, 'only a literal true tames a companion');
  assert.deepEqual(repaired.pets[0].dosed, []);
  assert.equal(repaired.pets[0].loyalty, 50);
  assert.deepEqual(repaired.pets[0].stats, { maxHp: 46, attack: 14, armor: 3, moveRange: 3 });
  assert.equal(repaired.pets[0].combatXp, 0);
  assert.deepEqual(repaired.pets[1].dosed, [{ substance: 'soma', cycle: 2 }]);
  assert.equal(repaired.pets[1].stats.attack, 14);
  assert.ok(Number.isFinite(repaired.pets[1].stats.maxHp));
}],
  ['legacy kind-only absolution migrates to a deed-id snapshot on load', () => {
  let state = createInitialCampaign(TEST_PROFILE);
  state = recordDeed(state, 'torture', 'A graded act.');
  state = recordDeed(state, 'torture', 'Another graded act.');
  const oldSave = {
    ...JSON.parse(JSON.stringify(state)),
    clearedStigmaDeeds: ['torture'],
    notoriety: 0,
  };
  const loaded = normalizeCampaign(oldSave);
  assert.deepEqual(loaded.clearedStigmaDeeds, [], 'the kind list is consumed at load');
  assert.equal(loaded.clearedDeedIds?.length, 2, 'both torture deeds present at load are snapshotted');
  assert.equal(loaded.notoriety, 0, 'the laundered past stays laundered');
  assert.deepEqual(computeBrands(loaded), []);

  const after = recordDeed(loaded, 'torture', 'A third graded act.');
  assert.ok(computeBrands(after).includes('Torturer'), 'the old kind list grants no future immunity');
  assert.equal(after.notoriety, 11, 'the new −22 deed counts in full (22 / 2)');
}],
  ['W2-PSYCH-87-01 — normalizeCampaign keeps an inmate heirSnapshot intact through a save round-trip', () => {
  const base = createInitialCampaign(TEST_PROFILE);
  const heirSnapshot: DynastyHeir = {
    id: 'heir_snapshot_save',
    name: 'Aurelius Corvus',
    gender: 'male',
    stats: {
      might: 19,
      agility: 11,
      intellect: 13,
      charisma: 9,
      cunning: 7,
      resilience: 12,
      luck: 8,
    },
    generation: 2,
    bornCycle: 4,
    ageCycles: 14,
    parentSpouseName: 'Livia Corvus',
    inheritedTraitIds: ['iron_blooded', 'silver_tongued'],
    potentialStats: { might: 22, charisma: 15 },
    doctrineFocus: 'Martial',
    isDesignatedHeir: true,
    tutoringLevel: 2,
    affinity: 62,
    politicalStance: 'Civic Reform',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
    persona: 'A disciplined young hawk who quotes the Lex from memory.',
    combatXp: 80,
    alcoholism: 12,
    drugAddiction: 4,
    madchen: { enrolled: true, trainingCycles: 5, graduated: true },
  };
  const saved: CampaignState = {
    ...base,
    cycle: 7,
    asylumInmates: [
      {
        id: 'inmate_snapshot_save',
        name: heirSnapshot.name,
        originKind: 'heir',
        originId: heirSnapshot.id,
        psyche: 0,
        disorder: 'Mental breakdown',
        criminalRecord: 20,
        institutionalized: true,
        enslaved: false,
        tortured: false,
        committedCycle: 5,
        heirSnapshot,
      },
    ],
  };

  const loaded = normalizeCampaign(JSON.parse(JSON.stringify(saved)) as CampaignState);
  assert.equal(loaded.asylumInmates.length, 1);
  assert.ok(loaded.asylumInmates[0].heirSnapshot, 'the optional snapshot is not stripped by normalization');
  assert.deepEqual(loaded.asylumInmates[0].heirSnapshot, heirSnapshot);
  assert.equal(loaded.asylumInmates[0].heirSnapshot?.combatXp, 80);
  assert.equal(loaded.asylumInmates[0].heirSnapshot?.madchen?.graduated, true);
  assert.equal(loaded.asylumInmates[0].heirSnapshot?.isDesignatedHeir, true);
}],
  ['ascetic vow and auctoritas survive the save → load round-trip (Wave 89, W2-PK-01)', () => {
  const storage = createMemoryStorage();
  const campaign: CampaignState = {
    ...createInitialCampaign(TEST_PROFILE),
    cycle: 4,
    asceticVow: { streak: 2, total: 5, lastCycle: 3 },
    auctoritas: 37,
  };
  saveGameToSlot('slot_1', campaign, null, 'polity', [], 'ascetic round trip', storage);
  const loaded = loadGameFromSlot('slot_1', storage);
  assert.ok(loaded);
  assert.deepEqual(loaded!.campaign.asceticVow, { streak: 2, total: 5, lastCycle: 3 });
  assert.equal(loaded!.campaign.auctoritas, 37);

  // Old saves without the two optional fields normalize to the documented defaults.
  const legacy = createInitialCampaign(TEST_PROFILE) as unknown as Record<string, unknown>;
  delete legacy.asceticVow;
  delete legacy.auctoritas;
  const repaired = normalizeCampaign(legacy as unknown as CampaignState);
  assert.deepEqual(repaired.asceticVow, { streak: 0, total: 0, lastCycle: -1 });
  assert.equal(repaired.auctoritas, 0);

  // Corrupt values are clamped: streak ≤ total, total ≥ 0, lastCycle integer ≥ -1, Auctoritas 0–100.
  const clamped = normalizeCampaign({
    ...createInitialCampaign(TEST_PROFILE),
    asceticVow: { streak: 99, total: 2, lastCycle: -7.5 },
    auctoritas: 999,
  });
  assert.deepEqual(clamped.asceticVow, { streak: 2, total: 2, lastCycle: -1 });
  assert.equal(clamped.auctoritas, 100);

  const garbage = normalizeCampaign({
    ...createInitialCampaign(TEST_PROFILE),
    asceticVow: { streak: Number.NaN, total: -5, lastCycle: 'x' },
    auctoritas: Number.POSITIVE_INFINITY,
  } as unknown as CampaignState);
  assert.deepEqual(garbage.asceticVow, { streak: 0, total: 0, lastCycle: -1 });
  assert.equal(garbage.auctoritas, 0);
}],
  ['war-captive drugAddiction is typed, survives normalizeCampaign and clamps to 0–100 (Wave 91)', () => {
  const base = createInitialCampaign(TEST_PROFILE);
  const captive = (id: string, extra: Record<string, unknown> = {}) => ({
    id,
    name: `Captive ${id}`,
    originNationId: 'n1',
    originNationName: 'Hostile Nation',
    source: 'siege' as const,
    capturedCycle: 2,
    infoValue: 40,
    broken: false,
    psychState: 'feral' as const,
    ...extra,
  });
  const campaign: CampaignState = {
    ...base,
    cycle: 2,
    prisoners: [
      captive('p1', { drugAddiction: 37 }),
      captive('p2', { drugAddiction: 144 }),
      captive('p3', { drugAddiction: -12 }),
      captive('p4', { drugAddiction: Number.NaN }),
      captive('p5'),
    ],
  };

  const normalized = normalizeCampaign(JSON.parse(JSON.stringify(campaign)) as CampaignState);
  assert.equal(normalized.prisoners[0].drugAddiction, 37, 'a valid dependence round-trips');
  assert.equal(normalized.prisoners[1].drugAddiction, 100, 'over-cap dependence clamps to 100');
  assert.equal(normalized.prisoners[2].drugAddiction, 0, 'negative dependence clamps to 0');
  assert.equal(normalized.prisoners[3].drugAddiction, 0, 'a corrupt dependence falls back to 0');
  assert.equal('drugAddiction' in normalized.prisoners[4], false, 'legacy rows without the field keep none');

  const storage = createMemoryStorage();
  saveGameToSlot('slot_1', campaign, null, 'polity', [], 'prisoner ledger', storage);
  const loaded = loadGameFromSlot('slot_1', storage);
  assert.equal(loaded!.campaign.prisoners[0].drugAddiction, 37);
  assert.equal(loaded!.campaign.prisoners[1].drugAddiction, 100);
}],
  ['lastCoercedCycle is optional, survives normalization and drops corrupt values (Wave 94)', () => {
  const base = createInitialCampaign(TEST_PROFILE);

  // A legacy save written before the coercion stamp existed loads with no
  // stamp, so the first coercion is still allowed.
  const legacy = JSON.parse(JSON.stringify(base)) as CampaignState;
  delete legacy.autonomousAgents[0].relationship.lastCoercedCycle;
  const normalizedLegacy = normalizeCampaign(legacy);
  assert.equal('lastCoercedCycle' in normalizedLegacy.autonomousAgents[0].relationship, false);

  // A stamped citizen keeps their stamp across normalize + save/load.
  const stamped = JSON.parse(JSON.stringify(base)) as CampaignState;
  stamped.autonomousAgents[0].relationship.lastCoercedCycle = 7;
  const storage = createMemoryStorage();
  saveGameToSlot('slot_1', stamped, null, 'polity', [], 'coercion ledger', storage);
  const loaded = loadGameFromSlot('slot_1', storage);
  assert.equal(loaded!.campaign.autonomousAgents[0].relationship.lastCoercedCycle, 7);
  assert.equal('lastCoercedCycle' in loaded!.campaign.autonomousAgents[1].relationship, false);

  // Corrupt non-finite values are dropped rather than persisted as NaN/∞/strings.
  const corruptValues: unknown[] = [Number.NaN, Number.POSITIVE_INFINITY, '7'];
  for (const bad of corruptValues) {
    const corrupt = JSON.parse(JSON.stringify(base)) as CampaignState;
    corrupt.autonomousAgents[0].relationship.lastCoercedCycle = bad as number;
    const repaired = normalizeCampaign(corrupt);
    assert.equal('lastCoercedCycle' in repaired.autonomousAgents[0].relationship, false);
  }
}],
];







/** Collect every non-finite number in a campaign tree (NaN/Infinity poison). */
function collectNonFiniteNumbers(value: unknown, path = 'campaign', out: string[] = []): string[] {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) out.push(path);
  } else if (Array.isArray(value)) {
    value.forEach((item, index) => collectNonFiniteNumbers(item, `${path}[${index}]`, out));
  } else if (value && typeof value === 'object') {
    for (const [key, nested] of Object.entries(value)) {
      collectNonFiniteNumbers(nested, `${path}.${key}`, out);
    }
  }
  return out;
}





































test('saveSystem.test.ts — 43 cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const lines = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return "  - " + caseName + ": " + message;
  });
  throw new Error(
    failures.length + " of " + CASES.length + " case(s) failed in " + 'saveSystem.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

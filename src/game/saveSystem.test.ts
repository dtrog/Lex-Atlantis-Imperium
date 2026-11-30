import assert from 'node:assert/strict';
import test from 'node:test';
import { createCombatEncounter } from './combatEngine';
import {
  deleteSaveSlot,
  hasAnySavedGame,
  listSaveSlots,
  loadGameFromSlot,
  loadMostRecentSave,
  parseImportedSaveJson,
  saveGameToSlot,
  serializeSaveForExport,
  StorageLike,
} from './saveSystem';
import { createInitialCampaign } from './strategyEngine';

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

test('Multi-slot save, load, overwrite, and delete persist complete campaign & combat state', () => {
  const storage = createMemoryStorage();
  assert.equal(hasAnySavedGame(storage), false);

  const campaign = {
    ...createInitialCampaign(TEST_PROFILE),
    cycle: 5,
    dinarii: 777,
    dominance: 42,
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
});

test('Portable JSON export and import round-trip validly and reject corrupt data', () => {
  const campaign = { ...createInitialCampaign(TEST_PROFILE), cycle: 7, dominance: 63 };
  const json = serializeSaveForExport(campaign, null, 'wartable', [], 'Backup Cycle 7');

  const parsed = parseImportedSaveJson(json);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.payload?.label, 'Backup Cycle 7');
  assert.equal(parsed.payload?.campaign.dominance, 63);
  assert.equal(parsed.payload?.theater, 'wartable');

  const invalid = parseImportedSaveJson('{"not":"a save"}');
  assert.equal(invalid.ok, false);

  const malformed = parseImportedSaveJson('{broken json');
  assert.equal(malformed.ok, false);
});

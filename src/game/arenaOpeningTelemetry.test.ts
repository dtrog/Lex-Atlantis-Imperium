/**
 * F4: every arena launcher captures the opening NPC/ally exchange.
 *
 * `executeNpcAlliesTurn` acts the companion/retinue/spectator fighter before the
 * player ever sees the sand, and returns its events in `lastActionEvents`. The
 * launchers used to set that state as `combat` without appending its events, so
 * the Barker, the crowd meter and the grade started one exchange late.
 *
 * There is no component test harness for App.tsx, so the launcher shape is
 * pinned at the source level, and the engine half is proven behaviourally: a
 * fresh spectator bout really does have an opening exchange to capture.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCombatEncounter, executeNpcAlliesTurn } from './combatEngine';
import { createInitialCampaign } from './strategyEngine';

const here = path.dirname(fileURLToPath(import.meta.url));

test('F4: a fresh spectator bout has an opening exchange to capture', () => {
  const campaign = createInitialCampaign({
    name: 'Valerius Corvus',
    roleId: 'arbitrator',
    companionId: 'sentinel',
    sigilId: 'aquila',
  });
  const combat = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: {
      category: 'poultry_spectacle',
      fighter: { kind: 'asylum', id: 'inmate_opening', name: 'Inmate Opening' },
    },
  });
  assert.deepEqual(combat.lastActionEvents ?? [], [], 'the encounter starts without a stream');
  const started = executeNpcAlliesTurn(combat, campaign);
  assert.ok(
    (started.lastActionEvents ?? []).length > 0,
    'the opening ally/NPC exchange exists and must be appended'
  );
});

test('F4: all five arena launchers append the opening exchange', async () => {
  const source = await readFile(path.join(here, '..', 'App.tsx'), 'utf8');
  const started = source.match(/const started = executeNpcAlliesTurn\((?:encounter|branded), campaign\);/g);
  assert.equal(started?.length, 5, 'the five launchers all capture the opening turn');
  const captured = source.match(/setBoutEvents\(started\.lastActionEvents \?\? \[\]\);/g);
  assert.equal(captured?.length, 5, 'each captured opening turn reaches the bout stream');
  assert.equal(
    /setCombat\(\s*\{?\s*(?:\.\.\.)?executeNpcAlliesTurn\(/.test(source),
    false,
    'no launcher sets combat straight from executeNpcAlliesTurn and drops its events'
  );
  assert.equal(
    (source.match(/brandChallengerChampion\(encounter, launch\.challengerName\)/g) ?? []).length,
    1,
    'the living-world challenge launcher brands the named champion before the ally turn'
  );
});

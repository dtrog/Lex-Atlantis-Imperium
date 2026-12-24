// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 7 — every arena launcher opens the one real-time auto-resolved show.
 *
 * Before the pivot, every arena launch captured `executeNpcAlliesTurn` as its
 * opening exchange (F4). Now an arena card must call `startArenaShow` instead,
 * and NON-arena missions keep the old ally-turn opening untouched. There is no
 * component harness for App.tsx, so the launcher shape is pinned at the source
 * level; the engine half is proven behaviourally against `arenaShow.ts`.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCombatEncounter, executeNpcAlliesTurn } from './combatEngine';
import { createInitialCampaign } from './strategyEngine';
import { startArenaShow } from './arenaShow';

const here = path.dirname(fileURLToPath(import.meta.url));

const makeCampaign = () =>
  createInitialCampaign({
    name: 'Valerius Corvus',
    roleId: 'arbitrator',
    companionId: 'sentinel',
    sigilId: 'aquila',
  });

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['non-arena missions still open with the NPC ally exchange', () => {
  const campaign = makeCampaign();
  const combat = createCombatEncounter(campaign.nations[0], 'brawl', campaign, {});
  assert.deepEqual(combat.lastActionEvents ?? [], [], 'the encounter starts without a stream');
  const started = executeNpcAlliesTurn(combat, campaign);
  assert.ok(
    (started.lastActionEvents ?? []).length > 0,
    'non-arena opening ally/NPC exchange still exists and is captured by App'
  );
  assert.equal(started.arenaShow, undefined, 'non-arena combat is never turned into a show');
}],
  ['every arena card shape starts a real-time show runtime (house, retinue, named bout)', () => {
  for (const opts of [
    {},
    { spectator: true },
    {
      spectator: true,
      spectatorBout: {
        category: 'poultry_spectacle' as const,
        fighter: { kind: 'asylum' as const, id: 'inmate_opening', name: 'Inmate Opening' },
      },
    },
  ]) {
    const campaign = makeCampaign();
    const combat = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, opts);
    const started = startArenaShow(combat, campaign);
    assert.ok(started.arenaShow, 'the arena launch carries an arenaShow runtime');
    assert.equal(started.arenaShow?.version, 1);
    assert.equal(started.arenaShow?.elapsedMs, 0);
    assert.equal(started.arenaShow?.finished, false);
    assert.equal(started.phase, 'player', 'the show opens on the live pre-fight gate');
    assert.equal(started.spectacle, true);
    assert.equal(started.turn, 1);
    assert.deepEqual(
      started.lastActionEvents ?? [],
      [],
      'a show starts with an empty action stream; the 50 ms engine emits the events'
    );
    assert.equal(startArenaShow(started, campaign), started, 'startArenaShow is idempotent');
  }
}],
  ['source: all arena-show missions, including the vetting trial, start through the six show calls and never the ally turn', async () => {
  const source = await readFile(path.join(here, '..', 'App.tsx'), 'utf8');
  assert.match(source, /from '\.\/game\/arenaShow'/);
  assert.equal(
    (source.match(/startArenaShow\(/g) ?? []).length,
    6,
    'six startArenaShow call sites cover launchCombatMission (gladiator and trial paths), spectator arena, spectator bout, own-fighter bout, world challenge and season card'
  );
  // launchCombatMission branches: every arena-show mission (including the
  // once-per-campaign vetting trial) starts a show; anything else -> old ally turn.
  assert.match(
    source,
    /const started = isArenaShowMission\(missionType\)\s*\?\s*startArenaShow\(encounter, campaign\)\s*:\s*executeNpcAlliesTurn\(encounter, campaign\)/
  );
  // The only remaining executeNpcAlliesTurn calls are the non-arena branch and
  // the non-arena turn handler — no arena launch path executes an ally turn.
  assert.equal((source.match(/executeNpcAlliesTurn\(/g) ?? []).length, 2);
  assert.match(source, /const afterAllies = executeNpcAlliesTurn\(afterEnemy, campaign\);/);
  assert.equal(
    /const started = executeNpcAlliesTurn\((?:encounter|branded|ready|stagedCampaign),/.test(source),
    false,
    'no launcher assigns executeNpcAlliesTurn as its opening state'
  );
  assert.equal(
    /setCombat\(\s*\{?\s*(?:\.\.\.)?executeNpcAlliesTurn\(/.test(source),
    false,
    'no launcher sets combat straight from executeNpcAlliesTurn and drops its events'
  );
}],
  ['Wave 7: arena launch sequence brands/stipulates before the show starts, then clears telemetry', async () => {
  const source = await readFile(path.join(here, '..', 'App.tsx'), 'utf8');
  assert.equal(
    (source.match(/brandChallengerChampion\(encounter, launch\.challengerName\)/g) ?? []).length,
    1,
    'the living-world challenge launcher brands the named champion'
  );
  const challengeBrand = source.indexOf('brandChallengerChampion(encounter, launch.challengerName)');
  const challengeReady = source.indexOf('livingWorldChallengeId: launch.challengeId');
  const challengeShow = source.indexOf('startArenaShow(ready, campaign)');
  assert.ok(challengeBrand > 0, 'challenge branding exists');
  assert.ok(challengeReady > challengeBrand, 'the challenge metadata is attached before the show');
  assert.ok(challengeShow > challengeReady, 'the show starts on the fully shaped challenge card');

  const stipulation = source.indexOf('applyArenaStipulation(encounter, launch.stipulationId)');
  const branding = source.indexOf("brandGladiatorRival(stipulated, rival, launch.kind === 'finale')");
  const seasonShow = source.indexOf('startArenaShow(ready, stagedCampaign)');
  assert.ok(stipulation > 0, 'the launch path applies the card stipulation');
  assert.ok(branding > stipulation, 'the rival is branded after the stipulation shapes the sand');
  assert.ok(seasonShow > branding, 'both happen before the real-time show starts');
  assert.equal(
    (source.match(/startArenaShow\(ready, stagedCampaign\)/g) ?? []).length,
    1,
    'one season-card launch path covers patron cards and the finale'
  );
  assert.match(
    source,
    /const carded: CombatState = \{\s*\.\.\.started,\s*arenaSeasonCard: launch\.card,\s*arenaOpponent: launch\.opponent,/,
    'the show result keeps the season card metadata for settlement'
  );
  assert.match(source, /const res = openArenaSeason\(campaign\);/, 'the board open callback uses the engine');
  assert.match(
    source,
    /const res = stageArenaSeasonCard\(campaign, target\);/,
    'staging and finale entry use the engine launch contract'
  );

  assert.ok(
    (source.match(/setBoutEvents\(\[\]\);/g) ?? []).length >= 6,
    'every arena launch clears the bout event stream'
  );
  assert.ok(
    (source.match(/setSpectacleLedger\(\[\]\);/g) ?? []).length >= 6,
    'every arena launch clears the intervention ledger'
  );
}],
];




test('arenaOpeningTelemetry.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaOpeningTelemetry.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (rel: string) => readFile(path.join(here, '..', rel), 'utf8');

test('the Arena callings panel renders eight calling offers and disabled-reason buttons', async () => {
  const panel = await read('components/ArenaCallingsPanel.tsx');
  assert.ok(panel.includes("data-testid=\"arena-callings\""), 'panel test id');
  assert.ok(panel.includes('The Eight Callings of the Ludus'), 'panel title');
  assert.ok(panel.includes('Five Doctrinal Office callings'), 'office callings subtitle');
  assert.ok(panel.includes('data-office={definition.officeId ?? \'free\'}'), 'cards declare their office');
  assert.ok(panel.includes('data-office-id') === false || panel.includes('title={`Doctrinal Office: ${definition.officeId}`}'));
  assert.ok(panel.includes('>Doctrinal Office<') || panel.includes('Doctrinal Office'));
  assert.ok(panel.includes('grid-cols-1 gap-2 xl:grid-cols-2'), 'full-width panel uses two columns on wide screens');
  assert.ok(panel.includes('ARENA_CALLINGS.map'), 'one card per calling');
  assert.ok(panel.includes('arenaCallingOffer(campaign, calling.id)'), 'cards come from the pure offer model');
  assert.match(panel, /data-testid=\{`arena-calling-trade-\$\{offer\.id\}`\}/);
  assert.match(panel, /data-testid=\{`arena-calling-spectacle-\$\{offer\.id\}`\}/);
  assert.ok(panel.includes('disabled={!tradeAvailable}'));
  assert.ok(panel.includes('disabled={!spectacleAvailable}'));
  assert.ok(panel.includes('if (!tradeAvailable) return;'));
  assert.ok(panel.includes('if (!spectacleAvailable) return;'));
  assert.ok(panel.includes('onTradeArenaCalling(offer.id)'));
  assert.ok(panel.includes('onStageArenaCalling(offer.id)'));
  assert.ok(panel.includes('role="progressbar"'));
  assert.ok(panel.includes('aria-valuemax={100}'));
  assert.ok(panel.includes('{progress.standing}/100'));
  assert.ok(panel.includes('{offer.rank}'));
  assert.ok(panel.includes('{progress.trades} trade'));
  assert.ok(panel.includes('{progress.spectacles}'));
  assert.ok(panel.includes('ARENA_CALLING_SPECTACLE_PURSE'), 'spectacle purse is shown');
  assert.ok(panel.includes('Purse {spectaclePurse} DA · Lethal'), 'the lethal card and purse warning sit on every spectacle');
  assert.ok(panel.includes('Lethal card.'), 'button tooltip repeats the lethal warning');
  assert.match(panel, /data-testid=\{`arena-calling-boon-\$\{offer\.id\}`\}/);
  assert.ok(panel.includes('data-boon-tier={boon.tier}'));
  assert.ok(panel.includes('<strong>{boon.label}</strong> — {boon.detail}'));
  assert.ok(panel.includes('boon.label}: ${boon.detail}'), 'the spectacle tooltip includes the rank boon');
});

test('PolityView mounts the callings panel and forwards both callbacks', async () => {
  const polity = await read('components/PolityView.tsx');
  assert.ok(polity.includes("import { ArenaCallingsPanel } from './ArenaCallingsPanel';"));
  assert.ok(polity.includes('onTradeArenaCalling: (id: ArenaCallingId) => void;'));
  assert.ok(polity.includes('onStageArenaCalling: (id: ArenaCallingId) => void;'));
  assert.ok(
    polity.includes('\n  onTradeArenaCalling,\n  onStageArenaCalling,\n'),
    'both callbacks are destructured from the PolityView props'
  );
  assert.match(
    polity,
    /<ArenaCallingsPanel\s+campaign=\{campaign\}\s+onTradeArenaCalling=\{onTradeArenaCalling\}\s+onStageArenaCalling=\{onStageArenaCalling\}\s*\/>/
  );
});

test('App wires all eight callings to the real arena launch paths and records standing only after launch', async () => {
  const app = await read('App.tsx');
  assert.ok(app.includes('performArenaCallingTrade'));
  assert.ok(app.includes('recordArenaCallingSpectacle'));
  assert.ok(app.includes('arenaCallingOffer'));
  assert.match(
    app,
    /onTradeArenaCalling=\{tradeArenaCalling\}\s+onStageArenaCalling=\{stageArenaCalling\}/
  );
  // Trade callback.
  assert.match(
    app,
    /const tradeArenaCalling = useCallback\(\s*\(id: ArenaCallingId\) => \{\s*const res = performArenaCallingTrade\(campaign, id\);/
  );
  assert.ok(app.includes('if (recorded.ok) setCampaign(recorded.state);'));
  // Spectacle mapping: each calling lands on its existing arena category.
  assert.ok(app.includes("if (id === 'breeder') launched = launchSpectatorBout('monstrum_match', id);"));
  assert.ok(app.includes("else if (id === 'psychiatrist') launched = launchSpectatorBout('ludi_asyli', id);"));
  assert.ok(app.includes("else if (id === 'executioner') launched = launchSpectatorBout('poultry_spectacle', id);"));
  assert.ok(app.includes("else if (id === 'eugenicist') launched = launchSpectatorBout('monstrum_match', id);"));
  assert.ok(app.includes("else if (id === 'chemist') launched = launchSpectatorBout('captivi_arena', id);"));
  assert.ok(app.includes("else if (id === 'libitinarius') launched = launchSpectatorBout('ludi_asyli', id);"));
  assert.ok(app.includes("else if (id === 'beastmaster') launched = launchOwnFighterBout('beast_venatio', undefined, id);"));
  assert.ok(app.includes("launched = launchOwnFighterBout('slave_ludus', offer.spectacle.assetId, id);"));
  assert.ok(app.includes('if (!launched) return;'), 'no standing when launch fails');

  // Launch callbacks now report success so the calling record cannot be
  // committed for a rejected bout.
  const spectatorFn = app.slice(
    app.indexOf('const launchSpectatorBout = useCallback('),
    app.indexOf('const launchOwnFighterBout = useCallback(')
  );
  const ownFn = app.slice(
    app.indexOf('const launchOwnFighterBout = useCallback('),
    app.indexOf('/** Wave 12–14 — the arena callings')
  );
  assert.ok(spectatorFn.includes('return false;'), 'spectator launch reports rejection');
  assert.ok(spectatorFn.includes('return true;'), 'spectator launch reports success');
  assert.ok(ownFn.includes('return false;'), 'own-fighter launch reports rejection');
  assert.ok(ownFn.includes('return true;'), 'own-fighter launch reports success');
  // Wave 13: both launch paths accept a trailing calling id, apply the boon to
  // the encounter before startArenaShow, and leave normal launches untouched.
  for (const [name, fn] of [
    ['spectator', spectatorFn],
    ['own-fighter', ownFn],
  ] as const) {
    assert.ok(fn.includes('let encounter = createCombatEncounter('), `${name} uses a mutable encounter`);
    assert.ok(fn.includes('if (calling) encounter = applyArenaCallingBoon(encounter, campaign, calling);'));
    assert.ok(
      fn.indexOf('applyArenaCallingBoon(encounter, campaign, calling)') <
        fn.indexOf('startArenaShow(encounter, campaign)'),
      `${name} applies the boon before the show starts`
    );
    assert.ok(fn.includes('startArenaShow(encounter, campaign)'), `${name} starts the boosted encounter`);
  }
  assert.ok(spectatorFn.includes('calling?: ArenaCallingId'));
  assert.ok(ownFn.includes('fighterId?: string,') && ownFn.includes('calling?: ArenaCallingId'));
});

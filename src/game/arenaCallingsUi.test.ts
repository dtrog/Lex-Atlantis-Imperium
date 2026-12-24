// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (rel: string) => readFile(path.join(here, '..', rel), 'utf8');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the Arena callings panel renders eight calling offers and disabled-reason buttons', async () => {
  const panel = await read('components/ArenaCallingsPanel.tsx');
  assert.ok(panel.includes("data-testid=\"arena-callings\""), 'panel test id');
  assert.ok(panel.includes('The Eight Callings of the Ludus'), 'panel title');
  assert.ok(panel.includes('Five Doctrinal Office callings'), 'office callings subtitle');
  assert.ok(panel.includes('data-office={definition.officeId ?? \'free\'}'), 'cards declare their office');
  assert.ok(panel.includes('data-office-id') === false || panel.includes('title={`Doctrinal Office: ${definition.officeId}`}'));
  assert.ok(panel.includes('>Doctrinal Office<') || panel.includes('Doctrinal Office'));
  assert.ok(panel.includes('grid-cols-1 gap-2 xl:grid-cols-2'), 'full-width panel uses two columns on wide screens');
  assert.ok(panel.includes('ARENA_CALLINGS.map'), 'one card per calling');
  assert.ok(panel.includes('arenaCallingTradeSubjects(campaign, calling.id)'), 'eligible trade subjects are listed');
  assert.ok(panel.includes('arenaCallingOffer(campaign, calling.id, selectedSubjectId, selectedSpectacleId)'), 'the offer previews the chosen trade and spectacle subjects');
  assert.match(panel, /data-testid=\{`arena-calling-trade-\$\{offer\.id\}`\}/);
  assert.match(panel, /data-testid=\{`arena-calling-spectacle-\$\{offer\.id\}`\}/);
  assert.ok(panel.includes('disabled={!tradeAvailable}'));
  assert.ok(panel.includes('disabled={!spectacleAvailable}'));
  assert.ok(panel.includes('if (!tradeAvailable) return;'));
  assert.ok(panel.includes('if (!spectacleAvailable) return;'));
  assert.ok(panel.includes('onTradeArenaCalling(offer.id, selectedSubjectId)'));
  assert.ok(panel.includes('onStageArenaCalling(offer.id, selectedSpectacleId)'));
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
  assert.match(panel, /data-testid=\{`arena-calling-trade-subject-\$\{offer\.id\}`\}/);
  assert.ok(panel.includes('aria-label={`${definition.name} trade subject`}'));
  assert.ok(panel.includes('{subjects.length > 1 && ('), 'single-subject and Chemist cards stay compact');
  assert.ok(panel.includes('const [tradeChoices, setTradeChoices] = useState<Partial<Record<ArenaCallingId, string>>>({});'));
  assert.ok(panel.includes('subjects.some((subject) => subject.id === preferred)'), 'stale choices fall back to the first eligible subject');
  assert.ok(panel.includes('setTradeChoices((prev) => ({ ...prev, [offer.id]: event.target.value }))'));
  assert.ok(panel.includes('selectedSubjectId = subjects.some') || panel.includes('selectedSubjectId'));
  assert.ok(panel.includes('{subject.name} — {subject.detail}'));
  assert.ok(panel.includes('arenaCallingSpectacleSubjects(campaign, calling.id)'), 'eligible spectacle subjects are listed');
  assert.match(panel, /data-testid=\{`arena-calling-spectacle-subject-\$\{offer\.id\}`\}/);
  assert.ok(panel.includes('aria-label={`${definition.name} spectacle subject`}'));
  assert.ok(panel.includes('const [spectacleChoices, setSpectacleChoices] = useState<Partial<Record<ArenaCallingId, string>>>({});'));
  assert.ok(panel.includes('spectacleSubjects.some((subject) => subject.id === preferredSpectacle)'));
  assert.ok(panel.includes('setSpectacleChoices((prev) => ({ ...prev, [offer.id]: event.target.value }))'));
  assert.ok(panel.includes('Choose spectacle subject'));
}],
  ['the Arena callings panel collapses cards into an accordion with one open calling (Wave 19)', async () => {
  const panel = await read('components/ArenaCallingsPanel.tsx');

  // State: undefined = player has not chosen, so the first available calling opens.
  assert.ok(
    panel.includes(
      'const [chosenCalling, setChosenCalling] = useState<ArenaCallingId | null | undefined>(undefined);'
    ),
    'the chosen calling is explicit accordion state'
  );
  assert.match(
    panel,
    /const defaultExpandedId =\s*offers\.find\(\(\{ offer \}\) => offer\.trade\.available \|\| offer\.spectacle\.available\)\?\.offer\.id \?\?\s*offers\[0\]\.offer\.id;/
  );
  assert.ok(
    panel.includes('const expandedId = chosenCalling === undefined ? defaultExpandedId : chosenCalling;'),
    'no choice follows the default, null closes every card'
  );

  // Toggle button and its aria contract + the setChosenCalling logic.
  assert.ok(panel.includes('data-testid={`arena-calling-toggle-${offer.id}`}'));
  assert.ok(panel.includes('aria-expanded={isExpanded}'));
  assert.ok(panel.includes('aria-controls={`arena-calling-body-${offer.id}`}'));
  assert.ok(panel.includes('setChosenCalling((current) => {'));
  assert.ok(panel.includes('const openId = current === undefined ? defaultExpandedId : current;'));
  assert.ok(
    panel.includes('return openId === offer.id ? null : offer.id;'),
    'clicking the open calling closes it; clicking another opens only that one'
  );

  // Body wrapper hidden when collapsed.
  assert.ok(panel.includes('id={`arena-calling-body-${offer.id}`}'));
  assert.ok(panel.includes('hidden={!isExpanded}'));

  // Status chips shown on the collapsed header.
  assert.ok(panel.includes('Trade ready · +${trade.payout} DA'));
  assert.ok(panel.includes('Spectacle ready'));
  assert.ok(panel.includes("'Trade locked'"));
  assert.ok(panel.includes("'Spectacle locked'"));

  // The old intro now lives in a closed "about" details block.
  assert.ok(panel.includes('data-testid="arena-callings-about"'));
  const aboutMarker = panel.indexOf('data-testid="arena-callings-about"');
  const aboutStart = panel.lastIndexOf('<details', aboutMarker);
  const aboutEnd = panel.indexOf('</details>', aboutStart);
  assert.ok(aboutMarker > 0 && aboutStart > 0 && aboutEnd > aboutStart, 'the about intro is a details element');
  const about = panel.slice(aboutStart, aboutEnd + '</details>'.length);
  assert.ok(about.includes('How the Eight Callings work'), 'the about block has a summary');
  assert.ok(
    about.includes('The Breeder sells pedigree and stages monsters; the Slaver auctions the chain and sends'),
    'the old intro paragraph moved inside the about details'
  );
  assert.ok(about.includes('takes the grave’s due.'), 'the whole old intro is preserved');
  assert.ok(about.includes('Each calling’s spectacle carries its own rank boon onto the sand.'));
  assert.equal(about.includes(' open='), false, 'the about details starts collapsed');

  // The old trade and spectacle blocks live inside the collapsible body, after it opens.
  const bodyStart = panel.indexOf('id={`arena-calling-body-${offer.id}`}');
  const bodyEnd = panel.indexOf('</article>', bodyStart);
  assert.ok(bodyStart > 0 && bodyEnd > bodyStart, 'the body wrapper closes inside the card');
  const body = panel.slice(bodyStart, bodyEnd);
  assert.ok(body.includes('hidden={!isExpanded}'), 'hidden is on the body wrapper');
  for (const token of [
    'Trade · {trade.title}',
    'Spectacle · {spectacle.title}',
    'data-testid={`arena-calling-trade-${offer.id}`}',
    'data-testid={`arena-calling-spectacle-${offer.id}`}',
    'data-testid={`arena-calling-trade-subject-${offer.id}`}',
    'data-testid={`arena-calling-spectacle-subject-${offer.id}`}',
    'data-testid={`arena-calling-boon-${offer.id}`}',
    'disabled={!tradeAvailable}',
    'disabled={!spectacleAvailable}',
    'aria-label={`${definition.name} trade subject`}',
    'aria-label={`${definition.name} spectacle subject`}',
    'Purse {spectaclePurse} DA · Lethal',
    'Lethal card.',
    'onTradeArenaCalling(offer.id, selectedSubjectId)',
    'onStageArenaCalling(offer.id, selectedSpectacleId)',
  ]) {
    assert.ok(body.includes(token), `${token} stays inside the collapsible body`);
  }

  // Prior pinned tokens stay outside or inside the accordion unchanged.
  for (const token of [
    'ARENA_CALLING_SPECTACLE_PURSE',
    'role="progressbar"',
    'aria-valuemax={100}',
    '{progress.standing}/100',
    '{progress.trades} trade',
    '{progress.spectacles}',
    'grid-cols-1 gap-2 xl:grid-cols-2',
    'ARENA_CALLINGS.map',
    'arenaCallingTradeSubjects(campaign, calling.id)',
    'arenaCallingOffer(campaign, calling.id, selectedSubjectId, selectedSpectacleId)',
  ]) {
    assert.ok(panel.includes(token), `${token} remains pinned`);
  }
  assert.ok(
    panel.indexOf('data-testid="arena-callings-about"') <
      panel.indexOf('id={`arena-calling-body-${offer.id}`}'),
    'the about block sits above the cards'
  );
}],
  ['PolityView mounts the callings panel and forwards both callbacks', async () => {
  const polity = await read('components/PolityView.tsx');
  assert.ok(polity.includes("import { ArenaCallingsPanel } from './ArenaCallingsPanel';"));
  assert.ok(polity.includes('onTradeArenaCalling: (id: ArenaCallingId, preferredTradeAssetId?: string) => void;'));
  assert.ok(polity.includes('onStageArenaCalling: (id: ArenaCallingId, preferredSpectacleAssetId?: string) => void;'));
  assert.ok(
    polity.includes('\n  onTradeArenaCalling,\n  onStageArenaCalling,\n'),
    'both callbacks are destructured from the PolityView props'
  );
  assert.match(
    polity,
    /<ArenaCallingsPanel\s+campaign=\{campaign\}\s+onTradeArenaCalling=\{onTradeArenaCalling\}\s+onStageArenaCalling=\{onStageArenaCalling\}\s*\/>/
  );
}],
  ['App wires all eight callings to the real arena launch paths and records standing only after launch', async () => {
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
    /const tradeArenaCalling = useCallback\(\s*\(id: ArenaCallingId, preferredTradeAssetId\?: string\) => \{\s*const res = performArenaCallingTrade\(campaign, id, preferredTradeAssetId\);/
  );
  assert.ok(app.includes('if (recorded.ok) setCampaign(recorded.state);'));
  // Spectacle mapping: each calling lands on its existing arena category.
  assert.ok(app.includes("if (id === 'breeder') launched = launchSpectatorBout('monstrum_match', id, offer.spectacle.assetId);"));
  assert.ok(app.includes("else if (id === 'psychiatrist') launched = launchSpectatorBout('ludi_asyli', id, offer.spectacle.assetId);"));
  assert.ok(app.includes("else if (id === 'executioner') launched = launchSpectatorBout('poultry_spectacle', id, offer.spectacle.assetId);"));
  assert.ok(app.includes("else if (id === 'eugenicist') launched = launchSpectatorBout('monstrum_match', id, offer.spectacle.assetId);"));
  assert.ok(app.includes("else if (id === 'chemist') launched = launchSpectatorBout('captivi_arena', id, offer.spectacle.assetId);"));
  assert.ok(app.includes("else if (id === 'libitinarius') launched = launchSpectatorBout('ludi_asyli', id, offer.spectacle.assetId);"));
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
  assert.ok(spectatorFn.includes('subjectId?: string'), 'spectator launch accepts a chosen subject id');
  assert.ok(spectatorFn.includes('const hasSubject = typeof subjectId === \'string\' && subjectId.length > 0;'));
  assert.ok(spectatorFn.includes('const selectedInmate = hasSubject'));
  assert.ok(spectatorFn.includes('const selectedPrisoner = hasSubject'));
  assert.ok(spectatorFn.includes('const selectedUnterkind = hasSubject'));
  assert.ok(spectatorFn.includes('const selectedSpliced = hasSubject'));
  assert.ok(spectatorFn.includes('hasSubject\n            ? selectedSpliced'), 'monstrum_match uses only the chosen spliced slave');
  assert.ok(spectatorFn.includes('category === \'ludi_asyli\' && inmate'), 'ludi_asyli uses the selected inmate');
  assert.ok(spectatorFn.includes('category === \'captivi_arena\' && prisoner'), 'captivi_arena uses the selected prisoner');
  assert.ok(spectatorFn.includes('? selectedInmate'), 'poultry_spectacle picks the selected asylum inmate first');
  assert.ok(spectatorFn.includes('? selectedPrisoner'), 'poultry_spectacle picks the selected prisoner');
  assert.ok(ownFn.includes('fighterId?: string,') && ownFn.includes('calling?: ArenaCallingId'));
}],
];




test('arenaCallingsUi.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaCallingsUi.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

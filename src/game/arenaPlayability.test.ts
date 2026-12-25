// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 7 §4 — playability invariants that only exist in the UI layer.
 *
 * There is no component harness for CombatArena3D / App, so these are pinned at
 * the source level (the same convention as arenaOpeningTelemetry.test.ts). The
 * pure show/live-book maths is covered behaviourally in arenaShow.test.ts.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (rel: string) => readFile(path.join(here, '..', rel), 'utf8');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['§4.1 short-screen spectacle root scrolls with dvh, safe-area padding and a usable stage', async () => {
  const src = await read('components/CombatArena3D.tsx');

  const root = src.match(/combat\.spectacle\s*\?\s*'([^']*overflow-y-auto[^']*)'/);
  assert.ok(root, 'the spectacle root must enable vertical scrolling');
  assert.match(root[1], /overflow-y-auto/);
  assert.match(root[1], /h-\[100dvh\]/, 'the scroll root tracks the dynamic viewport');
  assert.match(root[1], /fixed inset-0/, 'the spectacle stays a full-screen show');
  assert.match(root[1], /overflow-x-hidden/);

  assert.match(src, /paddingTop: 'env\(safe-area-inset-top\)'/);
  assert.match(src, /paddingBottom: 'env\(safe-area-inset-bottom\)'/);
  assert.match(src, /paddingLeft: 'env\(safe-area-inset-left\)'/);
  assert.match(src, /paddingRight: 'env\(safe-area-inset-right\)'/);

  // The main column must not clamp the show to the viewport any more.
  assert.equal(
    /flex-1 flex flex-col min-h-0/.test(src),
    false,
    'the spectacle main column may not force overflow hidden/shrink'
  );
  // The 3D stage keeps a usable minimum height in spectacle mode.
  assert.match(src, /relative min-h-\[300px\] flex-1 overflow-hidden sm:min-h-\[360px\]/);
  // Existing testids the e2e follow-up relies on stay put.
  for (const id of ['combat-conclude', 'spectacle-verdict']) {
    assert.ok(src.includes(`data-testid="${id}"`), `${id} must stay`);
  }
  for (const id of [
    'data-testid={`spectacle-dose-${substance}`}',
    'data-testid={`spectacle-mob-${kind}`}',
  ]) {
    assert.ok(src.includes(id), `${id} must stay`);
  }
}],
  ['§4.2 pause is per-bout only: prefs persist speed/camera, Space is guarded', async () => {
  const arena = await read('components/CombatArena3D.tsx');
  const app = await read('App.tsx');

  assert.equal(
    /interface ArenaPrefs \{[^}]*paused/.test(arena),
    false,
    'ArenaPrefs must not carry pause'
  );
  assert.equal(
    /paused:\s*parsed\.paused === true/.test(arena),
    false,
    'an old paused:true in localStorage must never restore'
  );
  assert.match(
    arena,
    /JSON\.stringify\(\{\s*speed: arenaPrefs\.speed,\s*preset: arenaPrefs\.preset,?\s*\}\)/,
    'only speed and camera are persisted'
  );
  assert.match(arena, /const \[paused, setPaused\] = useState<boolean>\(false\)/);
  assert.match(arena, /onClick=\{\(\) => setPaused\(\(wasPaused\) => !wasPaused\)\}/);
  assert.equal(
    /setArenaPrefs\(\(prefs\) => \(\{ \.\.\.prefs, paused:/.test(arena),
    false,
    'the pause toggle must not write the persisted prefs object'
  );

  // The global Space handler never ends a spectacle turn (so Pause/Resume keeps
  // its native Space activation) and never steals Space from text entry; in
  // tactical combat Space still ends the turn and prevents re-activating a
  // focused tile/ability button.
  assert.match(
    app,
    /if \(combat\.spectacle \|\| isTyping \|\| targetEl\?\.closest\('\[contenteditable\]'\)\) return;/
  );
  assert.match(app, /e\.preventDefault\(\);\s*handleEndCombatTurn\(\);/);
  assert.match(app, /if \(e\.key === ' '\) \{/);
  // Wave 7: real-time arena shows are watch-only on the keyboard too.
  assert.match(app, /if \(combat\.arenaShow\) return;[\s\S]{0,120}if \(e\.key === ' '\)/);
  assert.match(app, /if \(!combat \|\| combat\.phase !== 'player' \|\| combat\.arenaShow\) return;/);
}],
  ['§4.3 wager dock shows stake → return (profit) and the verdict projects the purse', async () => {
  const arena = await read('components/CombatArena3D.tsx');

  assert.match(arena, /quoteArenaWager,?\s*\n?\s*projectArenaWagerResult|projectArenaWagerResult,?\s*\n?\s*quoteArenaWager/);
  assert.match(arena, /projectArenaWagerResult\(combat\.arenaWager, combat\.phase === 'victory', grade \?\? null\)/);
  assert.match(arena, /Purse \{wagerTerminalView\.won \? 'WON' : 'LOST'\}/);
  assert.match(arena, /stake \{wagerTerminalView\.stake\} DA · payout/);
  assert.match(arena, /net \{signed\(wagerTerminalView\.net\)\} DA/);
  assert.ok(arena.includes("wagerResultBlock('arena-wager-result')"));
  assert.equal(
    (arena.match(/wagerResultBlock\('spectacle-wager-result'\)/g) ?? []).length,
    2,
    'the spectacle verdict (graded + fallback) shows the wager result'
  );

  // Dock quote text: total return + profit, and the locked ticket stays visible.
  assert.match(arena, /→ return \{quote\.payout\} DA \(\{signed\(quote\.profit\)\} profit\)/);
  assert.match(arena, /Stake \{combat\.arenaWager\.amount\} DA → total return/);
  assert.match(arena, /total return/);
  assert.match(arena, /DA profit\)/);
  assert.ok(arena.includes('data-testid="arena-wager-placed"'));
  assert.ok(arena.includes("{combat.arenaWager.settled ? 'Settled' : 'Riding on the sand'}"));

  // Existing testids and the wager dock remain.
  for (const id of ['arena-wager', 'arena-wager-win', 'arena-wager-spectacle']) {
    assert.ok(arena.includes(`data-testid="${id}"`), `${id} must stay`);
  }
  assert.ok(arena.includes('data-testid={`arena-wager-amount-${stake}`}'));

  // Wave 7: the pre-fight dock stays open until the first fall in a real show.
  assert.match(
    arena,
    /arenaShow\s*\n?\s*\?\s*!arenaShow\.finished && arenaShow\.liveMarket\.round === 0\s*\n?\s*:\s*combat\.turn === 1/
  );
}],
  ['§4.4 inspect-first target preview on coarse pointer/keyboard, immediate mouse intact', async () => {
  const arena = await read('components/CombatArena3D.tsx');

  assert.match(arena, /const \[inspectedEnemyId, setInspectedEnemyId\] = useState<string \| null>\(null\)/);
  assert.match(arena, /pointerType !== 'mouse'/);
  assert.match(arena, /inspectFirst: event\.detail === 0 \|\| isCoarsePointer\(\)/);
  assert.match(arena, /options\?\.inspectFirst && !moveMode && inspectedEnemyId !== enemyId/);
  assert.match(arena, /pointer: coarse/);
  assert.match(arena, /const previewTarget =\s*hoveredEnemy \?\? inspectedEnemy \?\? \(enemyUnits\.length === 1 \? enemyUnits\[0\] : undefined\)/);

  // Preview: pinned data hooks, HP estimate, and an explicit Strike button.
  // Wave 7: the preview/Strike is gated out of the watch-only arena show.
  assert.ok(arena.includes('data-testid="attack-preview"'));
  assert.ok(arena.includes('data-pinned={previewPinned}'));
  assert.ok(arena.includes('data-testid="attack-preview-hp"'));
  assert.match(arena, /HP \{previewTarget\.hp\}\/\{previewTarget\.maxHp\} → est\./);
  assert.ok(arena.includes('data-testid="attack-preview-strike"'));
  assert.match(arena, /onClick=\{\(\) => commitEnemyStrike\(previewTarget\)\}/);
  assert.match(arena, /\{!combat\.spectacle && !combat\.arenaShow && attackPreview && previewTarget && \(/);
  // Keyboard focus on the hostile card/tile pins without executing.
  assert.match(arena, /onFocus=\{\(\) => \{/);
  assert.match(arena, /pointerFocusRef\.current/);
}],
  ['§4.5 capped bout telemetry rides on CombatState and hydrates from a loaded combat', async () => {
  const app = await read('App.tsx');

  // Wave 7: the visual-event history keeps 300 events (long real-time shows),
  // while the intervention ledger keeps its own 60-entry cap.
  assert.match(app, /export const BOUT_EVENT_CAP = 300;/);
  assert.match(app, /boutEvents: boutEvents\.slice\(-BOUT_EVENT_CAP\)/);
  assert.equal(
    /spectacleLedger: spectacleLedger\.slice\(-BOUT_EVENT_CAP\)/.test(app),
    false,
    'the event cap must not raise the intervention ledger cap'
  );

  // State → combat mirror (reference-guarded, so no setState loop).
  assert.match(
    app,
    /useEffect\(\(\) => \{\s*setCombat\(\(prev\) => \{[\s\S]{0,400}?prev\.boutEvents === boutEvents && prev\.spectacleLedger === spectacleLedger/
  );
  assert.match(app, /boutEvents: boutEvents\.slice\(-BOUT_EVENT_CAP\),\s*\n?\s*spectacleLedger,/);
  // Hydrate (legacy-safe Array.isArray) inside applyLoadedPayload.
  assert.match(
    app,
    /setBoutEvents\(\s*Array\.isArray\(payload\.combat\?\.boutEvents\)[\s\S]{0,160}?\.slice\(-BOUT_EVENT_CAP\)/
  );
  assert.match(
    app,
    /setSpectacleLedger\(\s*Array\.isArray\(payload\.combat\?\.spectacleLedger\)[\s\S]{0,160}?\.slice\(-60\)/
  );
  // Both streams stay capped wherever they grow.
  assert.match(app, /setBoutEvents\(\(prev\) => \[\.\.\.prev, \.\.\.events\]\.slice\(-BOUT_EVENT_CAP\)\)/);
  assert.equal(
    (app.match(/\]\.slice\(-60\)\);/g) ?? []).length >= 4,
    true,
    'all four intervention ledger appends are capped'
  );
  // Wave 7: the real-time tick's events reach the same capped stream.
  assert.match(app, /const events = res\.events;/);
}],
  ['Wave 7 — App tick loop: synchronous refs, advanceArenaShow, commits, events, toasts, stable props', async () => {
  const app = await read('App.tsx');

  assert.match(
    app,
    /import \{ advanceArenaShow, placeArenaShowLiveBet, startArenaShow \} from '\.\/game\/arenaShow';/
  );
  // Latest-state refs synced every render, plus a synchronous publish in the tick.
  assert.match(app, /const campaignRef = useRef\(campaign\);/);
  assert.match(app, /const combatRef = useRef<CombatState \| null>\(combat\);/);
  assert.match(app, /campaignRef\.current = campaign;\s*\n\s*combatRef\.current = combat;/);
  const tickStart = app.indexOf('const handleArenaShowTick = useCallback(');
  const tickEnd = app.indexOf('/** Wave 7 — stake on the next fighter to fall', tickStart);
  assert.ok(tickStart > 0 && tickEnd > tickStart, 'the tick handler exists');
  const tick = app.slice(tickStart, tickEnd);
  assert.match(tick, /advanceArenaShow\(campaignRef\.current, currentCombat, dtMs\)/);
  assert.match(tick, /campaignRef\.current = res\.campaign;/);
  assert.match(tick, /combatRef\.current = res\.combat;/);
  assert.match(tick, /setBoutEvents\(\(prev\) => \[\.\.\.prev, \.\.\.events\]\.slice\(-BOUT_EVENT_CAP\)\)/);
  assert.match(tick, /showToast\(message\)/);
  assert.match(tick, /res\.messages\[res\.messages\.length - 1\]/, 'only the latest message is toasted');
  assert.match(tick, /arenaAudio\.playArenaBet\(/);
  assert.match(tick, /autosaveFlushRef\.current\?\.\(\)/, 'a live show flushes autosave on a slower cadence');
  assert.match(tick, /\[showToast\]/, 'the callback depends only on the stable showToast (stable prop)');

  // Live-bet handler is stable too and commits both campaign and combat refs.
  const betStart = app.indexOf('const handlePlaceArenaShowLiveBet = useCallback(');
  assert.ok(betStart > 0);
  const bet = app.slice(betStart, app.indexOf('const handleConcludeCombat', betStart));
  assert.match(bet, /placeArenaShowLiveBet\(campaignRef\.current, currentCombat, side, amount\)/);
  assert.match(bet, /campaignRef\.current = res\.campaign;/);
  assert.match(bet, /combatRef\.current = res\.combat;/);
  assert.match(bet, /setCampaign\(res\.campaign\)/);
  assert.match(bet, /setCombat\(res\.combat\)/);
  assert.match(bet, /arenaAudio\.playArenaBet\('stake'\)/);
  assert.match(bet, /\[showToast\]/);

  assert.match(app, /onArenaShowTick=\{handleArenaShowTick\}/);
  assert.match(app, /onPlaceArenaShowLiveBet=\{handlePlaceArenaShowLiveBet\}/);
  // The tick handler never routes back into the old turn functions.
  assert.equal(/handleEndCombatTurn|executeEnemyTurn|executeNpcAlliesTurn/.test(tick), false);
}],
  ['Wave 7 — CombatArena3D rAF accumulator batches one call per frame (cap 2000 ms, engine substeps 50 ms)', async () => {
  const arena = await read('components/CombatArena3D.tsx');

  assert.match(arena, /import \{[\s\S]*?ARENA_SHOW_STEP_MS,[\s\S]*?\} from '\.\.\/game\/arenaShow';/);
  assert.match(arena, /const onArenaShowTickRef = useRef\(onArenaShowTick\);/);
  assert.match(arena, /onArenaShowTickRef\.current = onArenaShowTick;/);
  const tickStart = arena.indexOf('if (!arenaShowLive) return;');
  assert.ok(tickStart > 0, 'the rAF effect guards on a live show');
  const tick = arena.slice(tickStart, arena.indexOf('// Wave 7 audio:', tickStart));
  assert.match(tick, /requestAnimationFrame\(tick\)/);
  assert.match(tick, /cancelAnimationFrame\(raf\)/);
  assert.match(tick, /acc \+= elapsed \* speed/);
  assert.match(tick, /if \(acc < ARENA_SHOW_STEP_MS\) return;/);
  assert.match(tick, /const dtMs = Math\.min\(2000, acc\);/);
  assert.match(tick, /acc -= dtMs;/);
  assert.match(tick, /onArenaShowTickRef\.current\?\.\(dtMs\);/);
  assert.equal(
    (tick.match(/onArenaShowTickRef\.current\?\.\(/g) ?? []).length,
    1,
    'onArenaShowTick is called exactly once per frame with the accumulated batch'
  );
  assert.equal(
    /while \(acc >=|steps < 4|ARENA_SHOW_STEP_MS\)\s*;/.test(tick),
    false,
    'no 4×50 ms per-frame loop may batch away earlier lastActionEvents'
  );
  assert.match(tick, /Math\.min\(250, now - last\)/);
  assert.match(
    arena,
    /\}, \[arenaShowLive, paused, holdActive, spectacleIntro, speed\]\);/
  );
  assert.match(
    arena,
    /const arenaShowLive = Boolean\(arenaShow\) && combat\.phase === 'player' && !arenaShow\?\.finished;/
  );
  // The legacy spectator auto-end-turn timer must not run for arena shows.
  assert.match(
    arena,
    /if \(combat\.arenaShow\) return;[\s\S]{0,400}if \(!combat\.spectator \|\| combat\.phase !== 'player'\) return;/
  );
  // Root data hooks for the e2e clock.
  assert.ok(arena.includes("data-arena-show={arenaShow ? 'live' : 'none'}"));
  assert.ok(arena.includes('data-arena-elapsed={Math.round(arenaShow?.elapsedMs ?? 0)}'));
}],
  ['Wave 7 — arena shows are watch-only: no AP/End Turn controls, 3D commands gated', async () => {
  const arena = await read('components/CombatArena3D.tsx');

  // The show bill is now used for any arenaShow, including house cards with no spectatorBout.
  assert.match(
    arena,
    /const showSpectacleHeader = Boolean\(combat\.spectacle && \(spectacleCard \|\| arenaShow\)\);/
  );
  assert.match(arena, /\{showSpectacleHeader && \(/);
  assert.match(arena, /const houseShowTitle = /);
  assert.match(arena, /'House Card — The Sand Decides'/);

  // 3D tile/actor click handlers bail out of any spectacle show.
  assert.match(arena, /const clickEnemy = [\s\S]{0,500}?if \(combat\.arenaShow \|\| combat\.spectacle\) return;/);
  assert.match(arena, /const clickTile = [\s\S]{0,400}?if \(combat\.arenaShow \|\| combat\.spectacle\) return;/);
  assert.match(arena, /const commitEnemyStrike = [\s\S]{0,300}?if \(combat\.arenaShow \|\| combat\.spectacle\) return;/);
  // No tactical skill bar / move controls / attack preview for arena shows.
  assert.match(arena, /\{!combat\.spectacle && \(\s*<div className="gothic-panel rounded-md p-3\.5 space-y-3">/);
  assert.match(arena, /\{!combat\.spectacle && !combat\.arenaShow && attackPreview && previewTarget && \(/);
  // The full-screen spectacle layout is driven by combat.spectacle (set by startArenaShow).
  assert.match(arena, /role=\{combat\.spectacle \? 'dialog' : undefined\}/);
}],
  ['Wave 7 — real-time attack VFX uses engine isRanged (melee slash/trail, not projectiles) and strikeId hit correlation', async () => {
  const arena = await read('components/CombatArena3D.tsx');
  assert.match(
    arena,
    /const isMelee =\s*\n?\s*ev\.isRanged !== undefined\s*\n?\s*\? !ev\.isRanged\s*\n?\s*: ev\.abilityId === 'beast_maul'/
  );
  // The legacy non-arena fallback heuristic is kept intact.
  for (const legacy of [
    "ev.abilityId === 'beast_pounce'",
    "ev.abilityId === 'void_stiletto'",
    "ev.abilityId !== 'bolter_shot'",
    'manhattan(ev.fromX, ev.fromY, ev.toX, ev.toY) <= 1',
  ]) {
    assert.ok(arena.includes(legacy), `the old tactical heuristic keeps ${legacy}`);
  }
  assert.match(
    arena,
    /ev\.strikeId && candidate\.strikeId\s*\n?\s*\? candidate\.strikeId === ev\.strikeId/
  );
  assert.ok(arena.includes('candidate.stepIndex === ev.stepIndex'));
}],
  ['Wave 7 — fighter rail: names, weapons, HP, portraits, side accents, FALLEN', async () => {
  const arena = await read('components/CombatArena3D.tsx');

  assert.ok(arena.includes('data-testid="arena-fighter-rail"'));
  assert.ok(arena.includes('data-testid="arena-fighter-card"'));
  assert.ok(arena.includes('data-unit-id={unit.id}'));
  assert.ok(arena.includes('data-side={side}'));
  assert.ok(arena.includes('data-hp={unit.hp}'));
  assert.ok(arena.includes('data-max-hp={unit.maxHp}'));
  assert.ok(arena.includes('data-weapon={weaponLabel}'));
  assert.ok(arena.includes('const weaponLabel ='));
  assert.ok(arena.includes('fighterState?.weaponLabel'));
  assert.ok(arena.includes('resolvePortraitForUnit(unit, campaign)'));
  assert.ok(arena.includes('>FALLEN</div>'));
  // Leader naming for the dose label (house shows have no spectatorBout.fighter).
  assert.match(arena, /const spectacleLeadName =\s*\n?\s*combat\.spectatorBout\?\.fighter\.name \?\? arenaShowLeader\?\.name \?\? 'your champion';/);
  assert.ok(arena.includes('Dose {spectacleLeadName}:'));
}],
  ['Wave 7 — live book: required testids, odds, stakes, quote, gated button, tickets', async () => {
  const arena = await read('components/CombatArena3D.tsx');

  for (const id of [
    'arena-live-book',
    'arena-live-side-house',
    'arena-live-side-enemy',
    'arena-live-book-place',
    'arena-live-bet',
  ]) {
    assert.ok(arena.includes(`data-testid="${id}"`), `${id} must exist`);
  }
  assert.ok(arena.includes('data-testid={`arena-live-amount-${stake}`}'));
  assert.ok(arena.includes('ARENA_SHOW_LIVE_BET_STAKES.map((stake) => ('));
  assert.ok(arena.includes('liveBookOdds(combat)'));
  assert.match(arena, /const liveQuotePayout = Math\.round\(liveBookStake \* liveSideOdds\);/);
  assert.ok(arena.includes('total return {liveQuotePayout} DA'));
  assert.ok(arena.includes('disabled={Boolean(livePlaceBlockedReason)}'));
  assert.ok(arena.includes('title={\n                livePlaceBlockedReason ??'));
  assert.ok(arena.includes('data-round={arenaShow.liveMarket.round}'));
  assert.ok(arena.includes('data-open={liveBookOpen}'));
  assert.ok(arena.includes('data-finished={Boolean(arenaShow.finished)}'));
  assert.ok(arena.includes('data-side={bet.side}'));
  assert.ok(arena.includes('data-amount={bet.amount}'));
  assert.ok(arena.includes('data-odds={bet.odds}'));
  assert.ok(arena.includes('data-settled={bet.settled}'));
  assert.ok(arena.includes('data-won={bet.settled ? String(Boolean(bet.won)) : \'false\'}'));
  assert.ok(arena.includes('data-payout={bet.payout ?? 0}'));
  assert.ok(arena.includes('The Live Book — who takes the next fall?'));
  // Closed after the show finishes.
  assert.match(
    arena,
    /const liveBookOpen = Boolean\(arenaShow\) && !arenaShow\?\.finished && combat\.phase === 'player';/
  );
  assert.match(arena, /!liveBookOpen\s*\n?\s*\? 'The live book is closed — the sand has spoken\.'/);
}],
  ['Wave 7 — 3D detail: hazards, player nameplates, action-camera default, audio wiring', async () => {
  const arena = await read('components/CombatArena3D.tsx');
  const app = await read('App.tsx');

  // Hazards from arenaShow.hazards with disposal + pulsing.
  assert.ok(arena.includes('function syncHazardVisuals('));
  assert.ok(arena.includes('combat.arenaShow?.hazards ?? []'));
  assert.ok(arena.includes('new THREE.CircleGeometry(radius, 28)'));
  assert.ok(arena.includes('new THREE.TorusGeometry(radius, 0.055, 6, 36)'));
  assert.ok(arena.includes("hazardGroup.name = 'arena_show_hazards'"));
  assert.ok(arena.includes('while (hazardGroup.children.length > 0)'));
  assert.ok(arena.includes('disposeObject3D(ch)'));
  assert.ok(arena.includes('ctx.hazardGroup.children.length'));
  assert.ok(arena.includes('pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(clock.elapsed * 3.1 + i * 1.7)'));

  // Player-side nameplates mirror enemy plates.
  assert.ok(arena.includes('function buildNameplate('));
  assert.ok(arena.includes("buildNameplate(unitName, 'ENEMY', '#ff4438', '#ff7b6e')"));
  // Berserk heirs keep their house plate but gain a red battle-fury prefix.
  assert.ok(arena.includes("buildNameplate(\n      unitName,\n      berserk ? 'BERSERK HEIR' : 'HOUSE',"));
  assert.ok(arena.includes('buildPlayerMarkers(unit.controller !== \'npc\', unit.name, Boolean(unit.berserk))'));

  // Real-time shows default to the closer Action camera (v2 prefs key); old
  // v1 board-camera preferences are intentionally ignored.
  assert.match(
    arena,
    /readArenaPrefs\(\s*combat\.arenaShow \? 'action' : combat\.spectacle \? 'cinematic' : 'tactical',?\s*\)/
  );
  // A saved tactical/close preset is normalised before first render so the
  // framing, camera bar and Action director cannot disagree.
  assert.match(
    arena,
    /if \(combat\.arenaShow\) \{\s*if \(prefs\.preset === 'tactical' \|\| prefs\.preset === 'close'\) \{\s*return \{ \.\.\.prefs, preset: 'action' \};/
  );
  assert.ok(arena.includes("const ARENA_PREFS_KEY = 'lex_atlantis_arena_prefs_v2';"));
  assert.ok(arena.includes('  action: {\n    fov: 46,'));
  assert.ok(arena.includes("['action', 'Action'],"));
  assert.match(arena, /const initialPreset: Exclude<CameraPreset, 'close'> = combat\.arenaShow/);
  // The first-render guard must not overwrite the saved prefs.
  assert.ok(arena.includes('if (!prefsPersistReadyRef.current) {'));

  // Audio wiring (all calls guarded).
  assert.match(arena, /import \{[^}]*\barenaAudio\b[^}]*\} from '\.\.\/game\/arenaAudio';/);
  assert.match(arena, /import \{[^}]*\barenaAudio\b[^}]*\} from '\.\.\/game\/arenaAudio';/);
  assert.ok(arena.includes('arenaAudio.startArenaAmbience(crowdIntensity)'));
  assert.ok(arena.includes("arenaAudio.playArenaHorn('start')"));
  assert.ok(arena.includes('arenaAudio.setArenaAmbience(crowdIntensity)'));
  assert.ok(arena.includes('arenaAudio.stopArenaAmbience()'));
  assert.ok(arena.includes("arenaAudio.playArenaHorn(combat.phase === 'victory' ? 'victory' : 'defeat')"));
  assert.ok(arena.includes("arenaAudio.playArenaCrowd(combat.phase === 'victory' ? 'cheer' : 'gasp')"));
  assert.ok(arena.includes('arenaAudio.playArenaVisualEvent(ev, { includeMove: true, actor: voiceActor ?? undefined })'));
  assert.ok(arena.includes('arenaAudio.playArenaIntervention(kind)'));
  assert.ok(arena.includes('arenaAudio.stopArenaAudio()'));
  assert.ok(arena.includes("arenaAudio.playArenaBet('stake')") === false, 'bet stake cue lives in App');
  assert.ok(app.includes("arenaAudio.playArenaBet('stake')"));
  assert.ok(app.includes('arenaAudio.playArenaBet(/lost/i.test(text) ? \'lose\' : \'win\')'));
  assert.ok(app.includes('arenaAudio.unlock();'));
}],
  ['Wave 8 — Fight Plan panel: engine catalogue, testids, pressed state, first-fall lock', async () => {
  const arena = await read('components/CombatArena3D.tsx');
  const app = await read('App.tsx');

  // Engine contract imports (Wave 8).
  assert.match(
    arena,
    /ARENA_SHOW_PLANS,[\s\S]{0,160}arenaShowPlanOf,[\s\S]{0,160}\} from '\.\.\/game\/arenaShow';/
  );
  assert.match(arena, /ArenaShowPlanId,/);
  assert.match(arena, /onSetArenaShowPlan\?: \(plan: ArenaShowPlanId\) => void;/);
  assert.match(arena, /const arenaShowPlan = arenaShow \? arenaShowPlanOf\(combat\) : 'balanced';/);
  assert.match(
    arena,
    /const fightPlanSealed = Boolean\(\s*\n?\s*arenaShow && \(!arenaShowLive \|\| arenaShow\.liveMarket\.round > 0\),?\s*\n?\s*\);/
  );

  // Panel hooks and the four real buttons.
  assert.match(arena, /\{arenaShow && \(\s*<div\s+data-testid="arena-fight-plan"/);
  assert.ok(arena.includes('data-plan={arenaShowPlan}'));
  assert.ok(arena.includes('Fight Plan — how shall the house fight?'));
  assert.ok(arena.includes('ARENA_SHOW_PLANS.map((plan) => {'));
  assert.ok(arena.includes('data-testid={`arena-plan-${plan.id}`}'));
  assert.ok(arena.includes('data-plan-id={plan.id}'));
  assert.ok(arena.includes('aria-pressed={active}'));
  assert.ok(arena.includes('{plan.label}'));
  assert.ok(arena.includes('{plan.effectLine}'));
  assert.ok(arena.includes('disabled={fightPlanSealed}'));
  assert.ok(arena.includes("'The first fall has sealed the plan.'"));
  assert.ok(arena.includes('The first fall has sealed the plan.'));
  assert.ok(arena.includes('onSetArenaShowPlan?.(plan.id)'));

  // The panel is a pure plan picker: no turn-based battle action hides in it.
  const panelStart = arena.indexOf('data-testid="arena-fight-plan"');
  assert.ok(panelStart > 0);
  const panel = arena.slice(panelStart - 80, arena.indexOf('{/* The Purse and the Odds', panelStart));
  assert.equal(/onEndTurn|onExecuteMove|onExecuteAbility|combat-end-turn|End Turn/.test(panel), false);

  // App handler: synchronous ref + state commit, toast, optional cue, stable
  // callback deps, and never routed through the old turn functions.
  assert.ok(
    app.includes("import { setArenaShowPlan } from './game/arenaShow';"),
    'the Fight Plan setter is imported from the engine'
  );
  assert.match(app, /ArenaShowPlanId,/);
  const start = app.indexOf('const handleSetArenaShowPlan = useCallback(');
  assert.ok(start > 0, 'App has the fight plan handler');
  const handler = app.slice(start, app.indexOf('const handleSpectacleDose', start));
  assert.match(handler, /const currentCombat = combatRef\.current;/);
  assert.match(handler, /setArenaShowPlan\(currentCombat, plan\)/);
  assert.match(handler, /combatRef\.current = res\.combat;/);
  assert.match(handler, /setCombat\(res\.combat\)/);
  assert.match(handler, /showToast\(res\.message\)/);
  assert.match(handler, /arenaAudio\.playArenaCue\('buff_chime'\)/);
  assert.match(handler, /\[showToast\],?\s*\);/);
  assert.equal(
    /handleEndCombatTurn|executeEnemyTurn|executeNpcAlliesTurn|executeMove\(|executeAbility\(/.test(handler),
    false,
    'the Fight Plan setter must not use turn-based actions'
  );
  assert.match(app, /onSetArenaShowPlan=\{handleSetArenaShowPlan\}/);
}],
  ['Wave 8 — Action director camera: armed on Action, drag disarms, Action re-arms, follows living centroid', async () => {
  const arena = await read('components/CombatArena3D.tsx');

  // Follow ref starts armed only when a real-time show opens on Action, and
  // the rAF loop can see live-show status through a ref (empty effect deps).
  assert.match(
    arena,
    /const directorFollowRef = useRef<boolean>\(\s*Boolean\(combat\.arenaShow\) && arenaPrefs\.preset === 'action',?\s*\)/
  );
  assert.match(arena, /const arenaShowLiveRef = useRef<boolean>\(arenaShowLive\);/);
  assert.match(arena, /arenaShowLiveRef\.current = arenaShowLive;/);

  // Dragging the orbit controls hands the camera to the player for good.
  const controlStart = arena.indexOf('const onControlStart = () => {');
  const onStart = arena.slice(controlStart, arena.indexOf("controls.addEventListener('start', onControlStart);", controlStart));
  assert.match(onStart, /directorFollowRef\.current = false;/);
  assert.match(onStart, /ctx\.cameraAnimating = false;/);

  // Selecting Action re-arms the director; other presets disable it.
  const presetStart = arena.indexOf('const applyCameraPreset = (preset: CameraPreset) => {');
  const apply = arena.slice(presetStart, arena.indexOf('const commitEnemyStrike', presetStart));
  assert.match(apply, /directorFollowRef\.current = preset === 'action';/);
  assert.match(apply, /ctx\.cameraAnimating = true;/);

  // Live-show follow: living-fighter centroid + horizontal spread, mapped from
  // grid coordinates through gridToWorld into the existing lerp targets.
  // The follow condition also yields while the Finisher Camera holds the shot
  // (performance.now() < finisherCamRef.current), so anchor on the guard.
  const followStart = arena.indexOf('performance.now() >= finisherCamRef.current');
  assert.ok(followStart > 0, 'director follow block exists');
  const follow = arena.slice(followStart, arena.indexOf('// 5. Update 3D tile highlight overlays', followStart));
  assert.match(follow, /const living = combat\.units\.filter\(\(unit\) => unit\.hp > 0\);/);
  assert.match(follow, /gridToWorld\(/);
  assert.match(follow, /const centroidX = sumX \/ living\.length;/);
  assert.match(follow, /const centroidZ = sumZ \/ living\.length;/);
  assert.match(follow, /spread = Math\.max\(spread, Math\.hypot\(/);
  assert.match(follow, /ctx\.desiredTarget\.set\(goalX, 1\.0, goalZ\);/);
  assert.match(follow, /ctx\.desiredCamPos\.set\(goalX, followHeight, goalZ \+ planar\);/);
  assert.match(follow, /ctx\.desiredFov = 45 \+ goalSpread \* 0\.55;/);
  assert.match(follow, /const followDistance = 8\.3 \+ goalSpread \* 0\.5;/);
  assert.match(follow, /const followHeight = 4\.2 \+ goalSpread \* 0\.24;/);
  assert.match(follow, /ctx\.cameraAnimating = true;/);
  // Reduced motion: coarser, wider, steadier - never a snap or a broken frame.
  assert.match(follow, /const reducedMotion = prefersReducedMotion\(\);/);
  assert.match(follow, /Math\.round\(centroidX \* 2\) \/ 2/);
  assert.match(follow, /const goalSpread = reducedMotion \? Math\.max\(3\.2, spreadClamped\) : spreadClamped;/);
  assert.match(follow, /if \(!reducedMotion \|\| drift >= 0\.25\)/);

  // The render loop eases toward the director targets, slower under reduced motion.
  const loopStart = arena.indexOf('const directorEase =');
  assert.ok(loopStart > 0);
  const loopEase = arena.slice(loopStart, arena.indexOf('for (const [id, actor] of actors.entries())', loopStart));
  assert.match(loopEase, /if \(ctx\.cameraAnimating\) \{/);
  assert.match(loopEase, /const directorEase = directorFollowRef\.current && arenaShowLiveRef\.current;/);
  assert.match(loopEase, /camera\.position\.lerp\(ctx\.desiredCamPos, cameraAlpha\);/);
  assert.match(loopEase, /controls\.target\.lerp\(ctx\.desiredTarget, cameraAlpha\);/);
  assert.match(loopEase, /camera\.fov \+= \(ctx\.desiredFov - camera\.fov\) \* cameraAlpha;/);
  // Orbit controls stay enabled: nothing may turn the player's orbit off.
  assert.equal(/controls\.enabled\s*=\s*false/.test(arena), false);
}],
  ['Wave 8 — persistent blood pools at defeats and heavy hits, with existing blood mist kept', async () => {
  const arena = await read('components/CombatArena3D.tsx');

  // Pools belong to arena/spectacle combat only (non-arena combat unchanged).
  assert.match(arena, /const bloodOnSand = Boolean\(arenaShow \|\| combat\.spectacle\);/);
  // Real heavy strikes (they carry strikeId) leave a smaller stain at the
  // defender's feet; hazard ticks and splash must never churn the pool ring.
  assert.match(
    arena,
    /bloodOnSand &&\s*Boolean\(ev\.strikeId\) &&\s*!ev\.isSplash &&\s*\(ev\.isAoE \|\| \(ev\.damage \?\? 0\) >= 10\)/
  );
  assert.match(arena, /scale: Math\.max\(0\.4, Math\.min\(0\.72, 0\.42 \+ \(ev\.damage \?\? 14\) \/ 160\)\),/);
  // Defeat: larger pool (0.8-1.25) at the fallen actor or target-tile world
  // position, sized by damage and beast bulk.
  assert.match(arena, /const fallenWorld = actor \? actor\.rig\.root\.position : tilePos;/);
  assert.match(arena, /isBeastCombatUnit\(fallenUnit\) \? 0\.22 : 0/);
  assert.match(arena, /const fallScale = Math\.max\(\s*0\.8,\s*Math\.min\(\s*1\.25,/);
  assert.match(
    arena,
    /position: ctx\.dustScratch\.set\(fallenWorld\.x, 0\.03, fallenWorld\.z\),\s*\n\s*scale: fallScale,/
  );
  const pools = arena.match(/vfx\.spawnBloodPool\(\{/g) ?? [];
  assert.equal(pools.length, 2, 'exactly two persistent pool spawn sites: defeat and heavy hit');
  // Existing blood mist is untouched and still accompanies both.
  assert.ok(arena.includes('vfx.spawnBloodMist({ position: hitChest, power: hitPower });'));
  assert.ok(arena.includes('vfx.spawnBloodMist({ position: ctx.chestScratch, power: 1.35 });'));
}],
  ['Wave 9 — Imperator/Crowd presets read the shared anchors, saved prefs and arena-only camera bar', async () => {
  const arena = await read('components/CombatArena3D.tsx');

  // Imported directly from the environment module (not the barrel) so the PiP
  // camera and the presets can never drift from the visuals owner's anchors.
  assert.ok(
    arena.includes("import { ARENA_CAMERA_ANCHORS } from './scene3d/arenaEnvironment';")
  );

  assert.match(
    arena,
    /type CameraPreset =\s*\n\s*\| 'action'[\s\S]{0,200}?\| 'imperator'[\s\S]{0,80}?\| 'crowd'[\s\S]{0,160}?\| 'overhead'[\s\S]{0,80}?\| 'cinematic';/
  );

  const framingsStart = arena.indexOf('const CAMERA_FRAMINGS');
  assert.ok(framingsStart > 0);
  const framings = arena.slice(framingsStart, arena.indexOf('const CLOSE_FOV', framingsStart));
  assert.match(
    framings,
    /imperator: \{\s*\n\s*fov: ARENA_CAMERA_ANCHORS\.imperator\.fov,\s*\n\s*position: ARENA_CAMERA_ANCHORS\.imperator\.position,\s*\n\s*target: ARENA_CAMERA_ANCHORS\.imperator\.target,/
  );
  assert.match(
    framings,
    /crowd: \{\s*\n\s*fov: ARENA_CAMERA_ANCHORS\.crowd\.fov,\s*\n\s*position: ARENA_CAMERA_ANCHORS\.crowd\.position,\s*\n\s*target: ARENA_CAMERA_ANCHORS\.crowd\.target,/
  );

  // v2 prefs accept both new values so a saved imperator/crowd view reopens.
  const prefsStart = arena.indexOf('function readArenaPrefs');
  const prefsFn = arena.slice(prefsStart, arena.indexOf('interface CameraPresetBarProps', prefsStart));
  assert.match(prefsFn, /parsed\.preset === 'imperator' \|\|/);
  assert.match(prefsFn, /parsed\.preset === 'crowd' \|\|/);
  // Wave 8's normalization of legacy tactical/close prefs stays intact.
  assert.match(
    arena,
    /if \(combat\.arenaShow\) \{\s*if \(prefs\.preset === 'tactical' \|\| prefs\.preset === 'close'\) \{\s*return \{ \.\.\.prefs, preset: 'action' \};/
  );
  assert.equal(
    /if \(combat\.arenaShow &&[^\n]*imperator[^\n]*\) \{\s*return \{ \.\.\.prefs, preset: 'action'/.test(arena),
    false,
    'saved imperator/crowd prefs must not be normalized to action'
  );
  // Selecting a preset keeps using the smooth static move and disarms/arms the
  // director (only Action re-arms it).
  assert.match(arena, /directorFollowRef\.current = preset === 'action';/);
  assert.match(arena, /const framing = CAMERA_FRAMINGS\[preset\];/);
  assert.match(arena, /ctx\.desiredCamPos\.set\(\.\.\.framing\.position\);/);
  assert.match(arena, /ctx\.desiredTarget\.set\(\.\.\.framing\.target\);/);
  assert.match(arena, /ctx\.desiredFov = framing\.fov;/);
  assert.match(arena, /ctx\.cameraAnimating = true;/);

  // Arena-show camera bar: Action · Close · Imperator · Crowd · Top · Cinematic.
  const barStart = arena.indexOf('const CameraPresetBar: React.FC<CameraPresetBarProps>');
  assert.ok(barStart > 0);
  const bar = arena.slice(barStart, arena.indexOf('const BARKER_SPEAKER_CLASS', barStart));
  assert.match(
    bar,
    /const arenaPresets[\s\S]{0,200}\['imperator', 'Imperator'\],\s*\n\s*\['crowd', 'Crowd'\],/
  );
  assert.match(
    bar,
    /\['action', 'Action'\],\s*\n\s*\['close', 'Close'\],\s*\n\s*\.\.\.arenaPresets,\s*\n\s*\['overhead', 'Top'\],\s*\n\s*\['cinematic', 'Cinematic'\],/
  );
  // Non-arena cards keep the old Tactical/Close/Top layout.
  assert.match(
    bar,
    /\['tactical', 'Tactical'\],\s*\n\s*\['close', 'Close'\],\s*\n\s*\.\.\.arenaPresets,\s*\n\s*\['overhead', 'Top'\],/
  );
  assert.match(bar, /className="flex flex-wrap items-center gap-1"/);
  // Match JSX uses, not the `<CameraPresetBarProps>` interface declaration.
  const barUses = arena.match(/<CameraPresetBar\n[\s\S]*?\/>/g) ?? [];
  assert.ok(barUses.length >= 2, 'spectacle and tactical headers both render the bar');
  for (const use of barUses) {
    assert.match(use, /includeArenaPresets=\{Boolean\(arenaShow\)\}/);
  }
}],
  ['Wave 9 — Imperial Box PiP: second camera, gated scissored pass after the main render, state restored', async () => {
  const arena = await read('components/CombatArena3D.tsx');

  assert.match(arena, /interface SceneCtx \{[\s\S]{0,800}?insetCamera: THREE\.PerspectiveCamera;/);
  assert.match(arena, /const hasArenaShow = Boolean\(arenaShow\);/);
  assert.match(arena, /const arenaShowActiveRef = useRef<boolean>\(hasArenaShow\);/);
  assert.match(arena, /arenaShowActiveRef\.current = hasArenaShow;/);

  // Second PerspectiveCamera at the imperator framing and the inset aspect.
  const camStart = arena.indexOf('const insetCamera = new THREE.PerspectiveCamera(');
  assert.ok(camStart > 0, 'a second PerspectiveCamera is created');
  const cam = arena.slice(camStart, arena.indexOf('renderer.setPixelRatio', camStart));
  assert.match(cam, /ARENA_CAMERA_ANCHORS\.inset\.width \/ ARENA_CAMERA_ANCHORS\.inset\.height/);
  assert.match(cam, /insetCamera\.position\.set\(\.\.\.CAMERA_FRAMINGS\.imperator\.position\);/);
  assert.match(cam, /insetCamera\.lookAt\(\.\.\.CAMERA_FRAMINGS\.imperator\.target\);/);
  assert.match(arena, /camera,\s*\n\s*insetCamera,\s*\n\s*controls,/);

  // The PiP pass runs after renderer.render(scene, camera) in the render loop.
  const frameStart = arena.indexOf('const renderFrame = () => {');
  assert.ok(frameStart > 0);
  const frame = arena.slice(frameStart, arena.indexOf('const loop = (now: number) => {', frameStart));
  const mainAt = frame.indexOf('renderer.render(scene, camera);');
  const insetAt = frame.indexOf('renderer.render(scene, insetCamera);');
  assert.ok(mainAt > 0 && insetAt > mainAt, 'PiP renders after the main pass');
  assert.match(
    frame,
    /if \(arenaShowActiveRef\.current && insetEligibleRef\.current(?: && !arenaTheatreCleanRef\.current)?\) \{/
  );
  assert.match(frame, /const w = container\.clientWidth;/);
  assert.match(frame, /const h = container\.clientHeight;/);
  assert.match(frame, /if \(w >= 600 && h >= 240\) \{/);
  assert.match(frame, /const insetW = ARENA_CAMERA_ANCHORS\.inset\.width;/);
  assert.match(frame, /const insetH = ARENA_CAMERA_ANCHORS\.inset\.height;/);
  assert.match(frame, /const margin = ARENA_CAMERA_ANCHORS\.inset\.margin;/);
  assert.match(frame, /const x = Math\.max\(0, w - insetW - margin\);/);
  assert.match(frame, /const y = Math\.max\(0, Math\.min\(h - insetH, margin\)\);/);
  assert.match(frame, /renderer\.setScissorTest\(true\);/);
  assert.match(frame, /renderer\.setViewport\(x, y, insetW, insetH\);/);
  assert.match(frame, /renderer\.setScissor\(x, y, insetW, insetH\);/);
  assert.match(frame, /renderer\.clearDepth\(\);/);
  // State restored afterwards so the main canvas/controls/screenshots keep working.
  assert.match(frame, /renderer\.setScissorTest\(false\);/);
  assert.match(frame, /renderer\.getSize\(renderSizeScratch\);/);
  assert.match(frame, /renderer\.setViewport\(0, 0, renderSizeScratch\.x, renderSizeScratch\.y\);/);
  assert.ok(frame.indexOf('renderer.setScissorTest(false);') > insetAt);
  assert.ok(frame.indexOf('renderer.setViewport(0, 0, renderSizeScratch.x, renderSizeScratch.y);') > insetAt);

  // One renderer/canvas, one rAF loop: the inset adds neither.
  assert.equal((arena.match(/new THREE\.WebGLRenderer\(/g) ?? []).length, 1);
  // Main canvas still owns the DOM and the resize path is unchanged.
  assert.ok(arena.includes('container.appendChild(renderer.domElement);'));
  assert.ok(arena.includes('renderer.setSize(w0, h0, false);'));
  assert.match(arena, /const resize = \(\) => \{\s*\n\s*const w = Math\.max\(280, container\.clientWidth \|\| 640\);/);
  assert.equal(/controls\.enabled\s*=\s*false/.test(arena), false);
}],
  ['Wave 9 — imperial-inset frame mirrors the 284×152 rect, is arena-only and hidden on small stages', async () => {
  const arena = await read('components/CombatArena3D.tsx');

  assert.ok(arena.includes('data-testid="imperial-inset"'));
  assert.ok(arena.includes('data-inset="imperial-box"'));
  const overlayStart = arena.indexOf('data-testid="imperial-inset"');
  const overlay = arena.slice(overlayStart, arena.indexOf('Arena show HUD', overlayStart));
  assert.match(
    overlay,
    /className="absolute right-3 bottom-3 w-\[284px\] h-\[152px\] pointer-events-none z-20 /
  );
  assert.ok(overlay.includes('IMPERIAL BOX · LIVE'));
  assert.ok(overlay.includes('spectacleImperatorLine'));
  assert.ok(overlay.includes('crowdView.label'));
  assert.ok(overlay.includes('border-[#D4A44A]'));

  // Mounted only during an arena show on a stage that clears the render threshold.
  assert.match(
    arena,
    /\{arenaShow && insetEligible && \(\s*<div\s*\n\s*data-testid="imperial-inset"/
  );
  assert.match(arena, /const \[insetEligible, setInsetEligible\] = useState<boolean>\(false\);/);
  assert.match(
    arena,
    /const next =\s*window\.innerWidth >= 768 &&\s*container\.clientWidth >= 600 &&\s*container\.clientHeight >= 240;/
  );
  assert.ok(arena.includes('insetEligibleRef.current = false;'), 'the inset eligibility resets when the show goes away');
  assert.ok(arena.includes('insetEligibleRef.current = next;'), 'the render loop and overlay share one eligibility gate');
  assert.match(arena, /new ResizeObserver\(measure\)/);
  // Above the canvas/HUD layers that must not cover the barker (top-right), and
  // never intercepts orbit clicks/drags.
  assert.match(overlay, /pointer-events-none/);
  assert.match(overlay, /z-20/);
  // The inset reuses the main shadow map instead of doubling it, and the
  // Imperator camera anchor is reachable under OrbitControls' polar clamp.
  assert.ok(arena.includes('renderer.shadowMap.autoUpdate = false;'));
  assert.ok(arena.includes('if (!isSoftwareGl) renderer.shadowMap.needsUpdate = true;'));
  assert.ok(arena.includes('controls.maxPolarAngle = Math.PI * 0.49;'));
}],
  ['Wave 9 — Imperator reactions fire on falls and combos, only for real-time arena shows', async () => {
  const arena = await read('components/CombatArena3D.tsx');

  // Guarded calls so older handles/tests remain safe.
  assert.ok(arena.includes("sceneRef.current?.stadium.triggerImperatorReaction?.('awe')"));
  assert.ok(arena.includes("sceneRef.current?.stadium.triggerImperatorReaction?.('approve')"));
  assert.ok(arena.includes("sceneRef.current?.stadium.triggerImperatorReaction?.('rage')"));
  assert.equal(
    (arena.match(/triggerImperatorReaction\?\.\(/g) ?? []).length,
    4,
    'exactly one approve, one rage, one combo awe and one Wave 10 surge awe call site'
  );

  // Reaction mapping lives in the existing visual-event handler.
  const playStart = arena.indexOf('const events = combat.lastActionEvents ?? [];');
  assert.ok(playStart > 0);
  assert.ok(
    arena.indexOf('const playEvent = (ev: CombatVisualEvent) => {', playStart) > playStart,
    'the reaction flags sit in the visual-event batch before playEvent'
  );
  const play = arena.slice(
    playStart,
    arena.indexOf('const grouped = new Map<number, CombatVisualEvent[]>();', playStart)
  );
  assert.match(play, /const hasDefeatEvent = events\.some\(\(ev\) => ev\.kind === 'defeat'\);/);
  // combo → awe only with an arena show and no fall in the same event batch.
  assert.match(
    play,
    /if \(arenaShow && !hasDefeatEvent\) \{\s*sceneRef\.current\?\.stadium\.triggerImperatorReaction\?\.\('awe'\);\s*if \(voiceActor !== 'hero'\) arenaAudio\.playArenaMotif\('imperator'\);\s*\}/
  );
  const defeatStart = play.indexOf("case 'defeat':");
  assert.ok(defeatStart > 0, 'the defeat case exists');
  const defeat = play.slice(defeatStart, play.indexOf("if (ev.kind === 'attack')", defeatStart));
  assert.match(defeat, /if \(arenaShow\) \{/);
  assert.match(
    defeat,
    /const fallenFaction =\s*\n?\s*unitById\.get\(ev\.unitId\)\?\.faction \?\? actor\?\.rig\.root\.userData\.faction;/
  );
  // enemy falls → approve; house (player) falls → rage.
  assert.match(
    defeat,
    /if \(fallenFaction === 'enemy'\) \{\s*sceneRef\.current\?\.stadium\.triggerImperatorReaction\?\.\('approve'\);\s*\} else if \(fallenFaction === 'player'\) \{\s*sceneRef\.current\?\.stadium\.triggerImperatorReaction\?\.\('rage'\);\s*\}/
  );
  // The reaction calls exist only inside the arenaShow-guarded handler (not
  // in the non-arena tactical paths).
  const comboStart = play.indexOf("case 'combo':");
  const combo = play.slice(comboStart, defeatStart);
  assert.match(combo, /if \(arenaShow && !hasDefeatEvent\) \{/);
}],
  ['Wave 10 — Mob Momentum strip: helper imports, testids, constants-driven copy, finished state', async () => {
  const arena = await read('components/CombatArena3D.tsx');

  // Engine contract imports (Wave 10): constants + the pure view helper.
  assert.match(
    arena,
    /ARENA_SHOW_MOMENTUM_GAIN,[\s\S]{0,160}ARENA_SHOW_STEP_MS,[\s\S]{0,80}ARENA_SHOW_SURGE,[\s\S]{0,120}arenaShowMomentumOf,[\s\S]{0,120}\} from '\.\.\/game\/arenaShow';/
  );
  // Total, guarded view: only computed for an arena show, absent otherwise.
  assert.match(arena, /const momentumView = arenaShow \? arenaShowMomentumOf\(combat\) : null;/);

  // The strip lives outside the 3D stage: after the fighter rail and before the
  // WebGL viewport, so it survives dedicated Imperator/Crowd clean shots.
  const stripAt = arena.indexOf('data-testid="arena-momentum"');
  const viewportAt = arena.indexOf('{/* 3D WebGL Arena Viewport */}');
  const railAt = arena.indexOf('data-testid="arena-fighter-rail"');
  const stageOverlayAt = arena.indexOf('data-testid="arena-crowd-surge"');
  assert.ok(railAt > 0 && stripAt > railAt && viewportAt > stripAt, 'strip sits between rail and stage');
  assert.ok(stageOverlayAt > viewportAt, 'the surge pill is inside the 3D stage');
  const strip = arena.slice(stripAt - 80, viewportAt);

  // Present whenever combat.arenaShow exists (including finished shows).
  assert.match(arena, /\{arenaShow && momentumView && \(/);
  // Required data hooks.
  assert.ok(strip.includes('data-testid="arena-momentum"'));
  assert.ok(strip.includes('data-momentum={momentumView.momentum}'));
  assert.ok(strip.includes('data-surge={momentumView.surgeActive}'));
  assert.ok(strip.includes('data-surge-count={momentumView.surgeCount}'));
  // Label, progressbar and numeric value.
  assert.ok(strip.includes("THE MOB'S MOMENTUM"));
  assert.match(strip, /role="progressbar"[\s\S]{0,220}aria-valuenow=\{momentumView\.momentum\}/);
  assert.ok(strip.includes('{Math.max(0, Math.round(momentumView.momentum))}/100'));
  // 0-100 bar width = momentum% (clamped to the track).
  assert.match(strip, /width: `\$\{Math\.max\(0, Math\.min\(100, momentumView\.momentum\)\)\}%`/);

  // Inactive copy is built from the engine constants, not hard-coded numbers.
  assert.match(
    strip,
    /Enemy falls \+{ARENA_SHOW_MOMENTUM_GAIN\.houseFall}[\s\S]{0,200}ARENA_SHOW_MOMENTUM_GAIN\.houseCombo}[\s\S]{0,200}ARENA_SHOW_MOMENTUM_GAIN\.enemyFallLoss}/
  );
  assert.equal(
    /Enemy falls \+55|house combos \+15|house falls cost 25/.test(strip),
    false,
    'the inactive copy reads its numbers from ARENA_SHOW_MOMENTUM_GAIN'
  );
  // Active copy: exact label with ceil(remaining/1000) and the effect readout.
  assert.ok(strip.includes('CROWD SURGE ACTIVE — {Math.ceil(momentumView.surgeRemainingMs / 1000)}s'));
  assert.match(strip, /House \+{Math\.round\(\(ARENA_SHOW_SURGE\.damageMultiplier - 1\) \* 100\)}% damage/);
  assert.match(strip, /Math\.round\(\(ARENA_SHOW_SURGE\.attackRateMultiplier - 1\) \* 100\)\}% attack speed/);
  assert.match(strip, /Math\.round\(\(ARENA_SHOW_SURGE\.moveSpeedMultiplier - 1\) \* 100\)\}% move/);
  // Vivid gold/red active style.
  assert.match(strip, /momentumView\.surgeActive\s*\n?\s*\? 'border-\[#F0A43A\]/);
  // Finished show: settled copy and no active countdown (active branch guards finished).
  assert.match(strip, /\{momentumView\.surgeActive && !arenaShow\.finished \?/);
  assert.ok(strip.includes('The sand has settled'));
  assert.ok(strip.includes('data-finished={Boolean(arenaShow.finished)}'));
}],
  ['Wave 10 — Crowd Surge stage pill: surge + HUD gating, pointer-events-none, gold glow, motion-safe', async () => {
  const arena = await read('components/CombatArena3D.tsx');

  // Shown only while the surge is live and the stage HUD is not hidden, so the
  // dedicated Imperator/Crowd clean shots stay clear with the other HUD.
  assert.match(arena, /\{arenaShow && momentumView\?\.surgeActive && !stageHudHidden && \(/);
  assert.ok(
    arena.includes(
      "const stageHudHidden = Boolean(arenaShow) && (cameraPreset === 'imperator' || cameraPreset === 'crowd');"
    )
  );
  const at = arena.indexOf('data-testid="arena-crowd-surge"');
  assert.ok(at > 0);
  const pill = arena.slice(at, arena.indexOf('{combat.spectacle && spectacleIntro && (', at));
  assert.ok(pill.includes('CROWD SURGE — {Math.ceil(momentumView.surgeRemainingMs / 1000)}s'));
  assert.ok(pill.includes('pointer-events-none'));
  // Gold/red glow, static (no animation at all → reduced-motion safe).
  assert.ok(pill.includes('shadow-[0_0_18px_rgba(255,190,80,0.75),0_0_36px_rgba(220,64,36,0.5)]'));
  assert.equal(/animate-|animation:|transition-/.test(pill), false, 'no essential motion in the surge pill');

  // It is a flow child of the top briefing stack, after the crowd meter and
  // before the intro overlay, so it can never cover the card bill / crowd
  // meter / Barker's Box; no z-index of its own (inherits the HUD z-10, below
  // the z-20 barker/inset and the z-30 header/modals).
  const meterAt = arena.indexOf('data-testid="crowd-meter"');
  const barkerAt = arena.indexOf('data-testid="barker-box"');
  assert.ok(meterAt > 0 && meterAt < at && at < barkerAt);
  assert.equal(/z-\d|z-\[/.test(pill), false, 'the pill stays at the HUD layer below controls/modals');
  // The pill is inside the stage: after the viewport marker and before the
  // stage closes (the next-in-DOM barker box comes after it inside the stage).
  assert.ok(at > arena.indexOf('{/* 3D WebGL Arena Viewport */}'));
}],
  ['Wave 10 — surge beat: once per new surgeCount, cheer + war horn + Imperator awe, mount/reload silent', async () => {
  const arena = await read('components/CombatArena3D.tsx');

  // Ref initialised from the current engine count so mount/reload cannot replay.
  assert.match(arena, /const surgeCount = momentumView\?\.surgeCount \?\? 0;/);
  assert.match(arena, /const surgeCountSeenRef = useRef<number>\(surgeCount\);/);
  assert.match(arena, /const surgeLoadSeenRef = useRef<number>\(loadEpoch\);/);

  const effStart = arena.indexOf('// Wave 10 — surge beat:');
  assert.ok(effStart > 0, 'the surge beat effect exists');
  const effEnd = arena.indexOf('arenaAudio.stopArenaAudio()', effStart);
  assert.ok(effEnd > effStart);
  const eff = arena.slice(effStart, effEnd);

  // Strictly-greater count only, live show only; the ref always tracks the
  // latest count so a lower count (new show / reload) or an equal count after a
  // remount / StrictMode re-run never replays the cue.
  assert.match(eff, /const prev = surgeCountSeenRef\.current;/);
  assert.match(eff, /surgeCountSeenRef\.current = surgeCount;/);
  assert.match(eff, /const loaded = surgeLoadSeenRef\.current !== loadEpoch;/);
  assert.match(eff, /if \(loaded\) return;/);
  assert.match(eff, /if \(surgeCount <= prev \|\| !arenaShowLive\) return;/);
  assert.match(eff, /\}, \[surgeCount, arenaShowLive, loadEpoch\]\);/);

  // Exactly one guarded cheer + war horn + Imperator awe inside the beat.
  for (const call of [
    "arenaAudio.playArenaCrowd('cheer')",
    "arenaAudio.playArenaCue('war_horn')",
    "sceneRef.current?.stadium.triggerImperatorReaction?.('awe')",
  ]) {
    assert.equal(eff.split(call).length - 1, 1, `${call} fires once in the surge beat`);
  }
  assert.match(
    eff,
    /try \{\s*arenaAudio\.playArenaCrowd\('cheer'\);\s*arenaAudio\.playArenaCue\('war_horn'\);[\s\S]{0,200}?arenaAudio\.playArenaMotif\('imperator'\);\s*\} catch \{/
  );
  // App supplies a save-load epoch that changes when a saved payload replaces
  // the mounted combat, so loading a saved surge does not replay its beat.
  const app = await read('App.tsx');
  assert.ok(app.includes('setCombatLoadEpoch((epoch) => epoch + 1);'));
  assert.ok(app.includes('loadEpoch={combatLoadEpoch}'));

  // One extra Imperator reaction site on top of Wave 9's approve / rage / combo awe.
  assert.equal(
    (arena.match(/triggerImperatorReaction\?\.\(/g) ?? []).length,
    4,
    'approve, rage, combo awe and surge awe'
  );
}],
  ['Wave 11 — Focus on the Sand: local state, root ref, scoped CSS, gated class and sticky header button', async () => {
  const arena = await read('components/CombatArena3D.tsx');

  // Local-only state and the root ref attached to the arena root.
  assert.ok(arena.includes('const [focusMode, setFocusMode] = useState(false);'));
  assert.ok(arena.includes('const arenaRootRef = useRef<HTMLDivElement | null>(null);'));
  assert.match(arena, /<div\s+ref=\{arenaRootRef\}\s+data-testid="combat-arena-3d"/);
  assert.equal(
    /interface ArenaPrefs \{[^}]*focusMode/.test(arena),
    false,
    'focus mode is local to the bout and never stored in ArenaPrefs'
  );

  // The class is appended only inside the spectacle branch, only for a live
  // arenaShow, and only while focusMode is on. Tactical stays unchanged.
  assert.match(
    arena,
    /combat\.spectacle\s*\?\s*'fixed inset-0[^']*select-none'\s*\+\s*\(\s*arenaShow && focusMode\s*\?\s*' arena-focus-mode'\s*:\s*''\s*\)\s*:\s*'space-y-3 select-none'/
  );
  assert.equal(
    (arena.match(/arena-focus-mode'/g) ?? []).length,
    1,
    'the focus class is gated in exactly one expression'
  );

  // Scoped stylesheet: the ten briefing testids plus (Wave 23) the three
  // in-stage broadcast chrome testids hidden with !important, and nothing
  // else. Panels are only display:none — they stay mounted.
  const cssStart = arena.indexOf('<style>{`');
  const cssEnd = arena.indexOf('`}</style>', cssStart);
  assert.ok(cssStart > 0 && cssEnd > cssStart, 'inline scoped style exists');
  const css = arena.slice(cssStart, cssEnd);
  const hiddenTestIds = [
    'arena-stipulation-banner',
    'arena-rival-banner',
    'arena-verdict',
    'arena-fight-plan',
    'arena-wager',
    'arena-live-book',
    'champion-court-banner',
    'crowd-demand',
    'arena-career',
    'combat-combo-banner',
    'arena-stage-bill',
    'crowd-meter',
    'barker-box',
  ];
  for (const id of hiddenTestIds) {
    assert.ok(
      css.includes(`.arena-focus-mode [data-testid='${id}']`),
      `${id} is hidden in focus mode`
    );
  }
  assert.equal(
    (css.match(/\.arena-focus-mode \[data-testid='[^']+'\]/g) ?? []).length,
    hiddenTestIds.length,
    'only the listed briefing testids are hidden'
  );
  assert.match(css, /display: none !important;/);
  assert.equal((css.match(/display: none/g) ?? []).length, 1, 'one display:none rule only');
  for (const preserved of ['arena-fighter-rail', 'arena-momentum', 'canvas', 'combat-arena-3d']) {
    assert.equal(css.includes(preserved), false, `${preserved} must stay visible in focus mode`);
  }
  assert.ok(
    cssStart > arena.indexOf('data-testid="combat-arena-3d"'),
    'the stylesheet lives inside the arena root'
  );

  // Header button inside the sticky spectacle header, beside the camera bar
  // and Pause, rendered only when arenaShow exists.
  const buttonAt = arena.indexOf('data-testid="arena-focus-toggle"');
  assert.ok(buttonAt > 0);
  const buttonOpen = arena.lastIndexOf('<button', buttonAt);
  const buttonClose = arena.indexOf('</button>', buttonAt);
  const button = arena.slice(buttonOpen, buttonClose);
  assert.match(button, /type="button"/);
  assert.match(button, /aria-pressed=\{focusMode\}/);
  assert.ok(button.includes("'Focus on the Sand'"));
  assert.ok(button.includes("'Show Briefing'"));
  assert.ok(button.includes('Hide Fight Plan, wagers and briefings to watch the arena'));
  assert.ok(button.includes('Show the Fight Plan, wagers and briefings'));
  assert.match(button, /title=\{/);
  assert.match(button, /aria-label=\{/);
  assert.match(button, /onClick=\{\(\) => setFocusMode\(\(wasFocused\) => !wasFocused\)\}/);
  assert.match(button, /text-\[10px\]/);
  assert.ok(button.includes('border-[#D4A44A]'), 'active state has the gold border');
  // Rendered only for arena shows: immediately wrapped in `{arenaShow && (` ...
  // `)}` and placed before the Pause button inside the show header cluster.
  assert.match(arena.slice(arena.lastIndexOf('/>', buttonAt), buttonAt), /\{arenaShow && \(/);
  assert.match(arena.slice(buttonClose, buttonClose + 80), /^<\/button>\s*\)\}/);
  const headerAt = arena.indexOf('{showSpectacleHeader && (');
  const pauseAt = arena.indexOf('data-testid="spectacle-pause"', buttonAt);
  assert.ok(headerAt > 0 && headerAt < buttonAt && buttonAt < pauseAt, 'button sits in the sticky show header');
  assert.equal((arena.match(/data-testid="arena-focus-toggle"/g) ?? []).length, 1);
}],
  ['Wave 11 — Focus on the Sand scrolls the root to the top via rAF and respects reduced motion', async () => {
  const arena = await read('components/CombatArena3D.tsx');
  const effStart = arena.indexOf('// Wave 11 — Focus on the Sand: when the briefing');
  assert.ok(effStart > 0, 'focus scroll effect exists');
  const effEnd = arena.indexOf('}, [focusMode, hasArenaShow]);', effStart);
  assert.ok(effEnd > effStart, 'effect has the focusMode/hasArenaShow dependency list');
  const eff = arena.slice(effStart, effEnd + '}, [focusMode, hasArenaShow]);'.length);

  assert.match(eff, /if \(!focusMode \|\| !hasArenaShow\) return;/);
  assert.match(eff, /window\.requestAnimationFrame\(\(\) => \{/);
  assert.match(eff, /arenaRootRef\.current\?\.scrollTo\(\{/);
  assert.match(eff, /top: 0,/);
  assert.match(eff, /behavior: prefersReducedMotion\(\) \? 'auto' : 'smooth',/);
  assert.match(eff, /return \(\) => window\.cancelAnimationFrame\(raf\);/);
  assert.equal(eff.includes('localStorage'), false, 'focus mode is not persisted');
}],
  ['Wave 11 — Surge atmosphere: display-only SURGE_FERVOR_BOOST in the stadium sync effect', async () => {
  const arena = await read('components/CombatArena3D.tsx');

  assert.ok(arena.includes('const SURGE_FERVOR_BOOST = 0.22;'));
  assert.equal(
    (arena.match(/SURGE_FERVOR_BOOST/g) ?? []).length,
    2,
    'one declaration and one surge-gated use'
  );

  // Isolate the existing crowd-fervor stadium sync effect.
  const baseAt = arena.indexOf('ctx.baseFervor = Math.min(1, Math.max(0, fervor + surgeBoost))');
  const effStart = arena.lastIndexOf('useEffect(() => {', baseAt);
  const depsAt = arena.indexOf('}, [', effStart);
  const effEnd = arena.indexOf(']);', depsAt) + ']);'.length;
  const eff = arena.slice(effStart, effEnd);
  assert.ok(effStart > 0 && effEnd > depsAt && eff.includes('setCrowdFervor'));

  // Boost is applied only while the momentum view reports a surge, and the
  // existing clamp (and surge-off value of 0) is kept.
  assert.match(eff, /const surgeBoost = momentumView\?\.surgeActive \? SURGE_FERVOR_BOOST : 0;/);
  assert.match(eff, /ctx\.baseFervor = Math\.min\(1, Math\.max\(0, fervor \+ surgeBoost\)\);/);
  assert.match(eff, /ctx\.stadium\.setCrowdFervor\(Math\.min\(1, ctx\.baseFervor \+ ctx\.fervorBoost\)\);/);
  // The fixed formula that fed the stadium before Wave 11 is still intact.
  assert.match(eff, /0\.45 \+/);
  assert.match(eff, /Math\.min\(0\.09, combat\.combosTriggered \* 0\.015\)/);
  assert.match(eff, /\(combat\.phase === 'victory' \? 0\.08 : 0\)/);

  // Surge start/end re-runs the stadium effect even without a new event; all
  // pre-existing dependencies stay in place.
  assert.match(
    eff,
    /\}, \[\s*combat\.spectacle,\s*combat\.spectatorBout,\s*combat\.combosTriggered,\s*combat\.phase,\s*combat\.lastActionSeq,\s*combat\.spectator,\s*crowd,\s*momentumView\?\.surgeActive,\s*\]\);/
  );

  // Display only: no crowd/engine/campaign mutation and no save write here.
  assert.equal(/\bcrowd\.[A-Za-z_$][\w$]*\s*=[^=]/.test(eff), false);
  assert.equal(/\bcombat\.[\w.]+\s*=[^=]/.test(eff), false);
  assert.equal(/\bcampaign\.[\w.]+\s*=[^=]/.test(eff), false);
  assert.equal(eff.includes('localStorage'), false);
  assert.equal(eff.includes('updateCrowdMeter'), false);
}],
];

























test('arenaPlayability.test.ts — 25 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaPlayability.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

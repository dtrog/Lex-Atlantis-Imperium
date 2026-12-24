// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const readSrc = (name: string) => readFile(new URL('../' + name, import.meta.url), 'utf8');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['a world-launched gladiator show carries its origin on combat, not on a stale app ref', async () => {
  const [app, types] = await Promise.all([readSrc('App.tsx'), readSrc('game/types.ts')]);
  assert.match(types, /arenaOrigin\?: 'world3d';/);
  const launch = app.slice(app.indexOf('const launchCombatMission'), app.indexOf('const launchSpectatorArena'));
  assert.ok(launch.includes('theatreOnOpen && isArenaShowMission(missionType)'), 'theatre entry covers real-time shows including the vetting trial');
  assert.match(
    launch,
    /missionType === 'gladiator_games'\s*\?\s*\{ \.\.\.started, arenaOrigin: 'world3d' as const \}\s*:\s*\{ \.\.\.started \}/,
    'only the world gladiator show carries the arena origin; the trial gets its own state object without it'
  );
  assert.ok(launch.includes("{ ...started, arenaOrigin: 'world3d' as const }"), 'origin is attached to the actual combat object');
  assert.ok(launch.includes('arenaTheatreEntryRef.current = shown === started ? null : shown;'), 'the auto-theatre identity still sees the same started show');
  assert.ok(launch.includes('setCombat(shown);'), 'the marked state is what enters combat');
}],
  ['settlement restores the arena terrace only for a world-origin gladiator card and keeps the Polity fallback', async () => {
  const app = await readSrc('App.tsx');
  const conclude = app.slice(app.indexOf('const handleConcludeCombat'), app.indexOf('const handleSetArenaShowPlan'));
  assert.ok(conclude.includes("const returnToWorldArena = combat.missionType === 'gladiator_games' && combat.arenaOrigin === 'world3d';"), 'return branch is tied to the gladiator world origin');
  assert.ok(conclude.includes("const returnTheater: ActiveTheater = returnToWorldArena\n      ? 'world3d'\n      : combat.missionType === 'brawl' || combat.missionType === 'gladiator_games'\n        ? 'polity'"), 'world origin overrides only the gladiator fallback');
  assert.ok(conclude.includes('const nonce = ++arenaReturnFocusNonceRef.current;'), 'every return bumps a new one-shot request');
  assert.ok(conclude.includes("setArenaReturnFocusRequest({ landmarkId: 'gladiators', nonce });"), 'the one-shot camera request frames the arena and beasts');
  assert.ok(app.includes('arenaReturnFocusRequest={arenaReturnFocusRequest}'), 'the request reaches the remounted world');
  assert.ok(app.includes('onArenaReturnFocusHandled={() => setArenaReturnFocusRequest(null)}'), 'the request is consumed once');
}],
  ['the world view consumes the return focus after mounting and exposes the active landmark', async () => {
  const view = await readSrc('components/ImperiumWorld3DView.tsx');
  assert.match(view, /arenaReturnFocusRequest\?: \{ landmarkId: 'gladiators'; nonce: number \} \| null;/);
  const effect = view.slice(view.indexOf('const handledArenaReturnFocusRef'), view.indexOf('  const galleryCategory ='));
  assert.ok(effect.includes('if (!arenaReturnFocusRequest) return;'));
  assert.ok(effect.includes('if (handledArenaReturnFocusRef.current === arenaReturnFocusRequest.nonce) return;'), 'same nonce cannot refocus');
  assert.ok(effect.includes('jumpToLandmark(arenaReturnFocusRequest.landmarkId);'), 'landing uses the existing arena-and-beasts camera path');
  assert.ok(effect.includes('onArenaReturnFocusHandled?.();'), 'parent clears the one-shot after it is used');
  assert.ok(view.includes("if (id === 'gladiators') containerRef.current.setAttribute('data-world-arena-focus', '1');"));
  assert.ok(view.includes('data-world-active-landmark={activeLandmark}'), 'E2E can read the restored landmark');
}],
];



test('arenaReturnFlow.test.ts — 3 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaReturnFlow.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});

#!/usr/bin/env node
/**
 * Visual capture for the enriched Amphitheatrum in CombatArena3D.
 *
 * Boots a fresh autostart campaign through the same AppDriver used by the e2e
 * suites, launches Gladiator Games, captures the tactical wide shot, moves and
 * strikes to catch a mid-clash frame, zooms in for a weapon close-up, then
 * launches a cinematic spectacle card (Beast Hunt) for the wide bowl shot.
 *
 * Output: docs/screenshots/arena-{wide,battle,closeup,spectacle}.png
 *
 * Usage:
 *   CHROME_BIN=/tmp/chrome-no-sandbox.sh node tests/e2e/arena-visual-capture.mjs
 *   SWIFTSHADER=1      force ANGLE/SwiftShader software WebGL
 *   SPECTACLE_ONLY=1   skip the tactical battle and capture only the cinematic
 *                      spectacle + extreme-orbit sky check (shorter, more stable;
 *                      writes arena-wide/-spectacle/-spectacle-later/-spectacle-sky)
 *
 * The CHROME_BIN wrapper is needed only where Chrome's own sandbox cannot
 * initialize (exec ... --no-sandbox "$@"). AppDriver allocates an ephemeral
 * port and driver.close() tears down the server + browser in `finally`.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, COMBAT_CANVAS_SELECTOR, sleep } from './app-driver.mjs';
import { diffPng } from './png-diff.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const SWIFTSHADER = process.env.SWIFTSHADER === '1';
// Short mode: skip the tactical battle session and only capture the cinematic
// spectacle (used for the eclipse/orbit reachability check).
const SPECTACLE_ONLY = process.env.SPECTACLE_ONLY === '1';

const saved = [];

async function saveFrame(name, buffer, label) {
  const file = path.join(OUT_DIR, name);
  await writeFile(file, buffer);
  saved.push({ name, file, bytes: buffer.length, label });
  console.log(`[capture] saved ${name} (${buffer.length} bytes) — ${label}`);
}

async function capture(canvasSelector) {
  return await driver.captureCanvasPng(canvasSelector);
}

async function cardSnapshot() {
  return await driver.cdp.evaluate(() => {
    const arena = document.querySelector('[data-testid="combat-arena-3d"]');
    if (!arena) return { found: false };
    const cards = Array.from(arena.querySelectorAll('button'))
      .filter((b) => b.querySelector('img'))
      .map((b) => ({
        name: b.querySelector('img')?.getAttribute('alt') || '',
        text: (b.textContent || '').replace(/\s+/g, ' ').trim(),
        weapon: b.getAttribute('data-weapon'),
        shield: b.getAttribute('data-shield'),
      }));
    const abilities = Array.from(arena.querySelectorAll('[data-testid^="combat-ability"]')).map((b) => ({
      testid: b.getAttribute('data-testid'),
      text: (b.textContent || '').replace(/\s+/g, ' ').trim(),
      disabled: b.disabled,
    }));
    const primeHtml = Array.from(arena.querySelectorAll('button'))
      .filter((b) => /FROSTED|OILED|CHARGED|CORRUPTED/i.test(b.textContent || ''))
      .map((b) => (b.textContent || '').replace(/\s+/g, ' ').trim());
    return {
      found: true,
      cards,
      abilities,
      primeHtml,
      turn: ((document.body.innerText || '').match(/Turn\s+\d+/i) || [''])[0],
      cameraButtons: Array.from(arena.querySelectorAll('button'))
        .map((b) => (b.textContent || '').trim())
        .filter((t) => /^(Tactical|Close|Top|Cinematic)$/.test(t)),
    };
  });
}

let driver;
try {
  await mkdir(OUT_DIR, { recursive: true });

  driver = await AppDriver.start({ swiftshader: SWIFTSHADER });
  console.log(`[capture] server on ${driver.baseUrl} (swiftshader=${SWIFTSHADER})`);
  await driver.resetAndBoot('?autostart=1');
  await driver.launchGladiatorGames();
  await driver.waitForCanvasReady(COMBAT_CANVAS_SELECTOR, 240, 200);
  await sleep(1400);

  const canvasInfo = await driver.getCanvasInfo(COMBAT_CANVAS_SELECTOR);
  console.log(
    `[capture] canvas ${Math.round(canvasInfo.width)}x${Math.round(canvasInfo.height)} renderer="${canvasInfo.renderer}" glError=${canvasInfo.glError}`
  );
  let state = await cardSnapshot();
  console.log('[capture] tactical state:', JSON.stringify(state, null, 2));

  // 1. Default (tactical) framing.
  await saveFrame('arena-wide.png', await capture(COMBAT_CANVAS_SELECTOR), 'default tactical camera, full bowl');

  if (!SPECTACLE_ONLY) {
  // 2. Play a real turn: advance the sovereign, strike a defender, catch the clash.
  const tiles = await driver.getGridTiles();
  const occupied = tiles.filter((t) => t.unitName);
  console.log(
    '[capture] occupied tiles:',
    JSON.stringify(
      occupied.map((t) => ({ x: t.x, y: t.y, unit: t.unitName, hp: t.hp, shield: t.shield, prime: t.prime })),
      null,
      2
    )
  );
  const enemyNames = /Murmillo|Retiarius|Arena Lion|Executioner|Champion|Wolf/i;
  // Prefer the shielded Murmillo: it is the armed defender that produces a
  // weapon clash / block read, and it stands 3 tiles from the sovereign's start.
  const enemy =
    occupied.find((t) => /Murmillo/i.test(t.unitName || '')) ||
    occupied.find((t) => enemyNames.test(t.unitName || ''));
  const hero =
    occupied.find((t) => !enemyNames.test(t.unitName || '') && t.x <= 2) || occupied[0];

  if (hero && enemy) {
    // Walk toward the enemy: try the nearest free tile in the enemy's direction.
    const candidates = [];
    for (let dx = 1; dx <= 3; dx++) {
      candidates.push({ x: hero.x + dx, y: hero.y });
    }
    for (const c of candidates) {
      const info = (await driver.getGridTiles()).find((t) => t.x === c.x && t.y === c.y);
      if (info && !info.unitName) {
        await driver.clickTile(c.x, c.y);
        console.log(`[capture] moved sovereign ${hero.x},${hero.y} -> ${c.x},${c.y}`);
        break;
      }
    }

    const before = await capture(COMBAT_CANVAS_SELECTOR);
    const targetBefore = (await driver.getGridTiles()).find(
      (t) => t.x === enemy.x && t.y === enemy.y
    );
    const beforeHp = targetBefore?.hp;
    const beforeShield = targetBefore?.shield;

    // Prefer the first enabled ability whose hotkey badge is [1] or [2].
    const ability = state.abilities.find((a) => !a.disabled && /^\[[12]\]/.test(a.text));
    if (ability) {
      await driver.clickAbility(1).catch(async () => {
        await driver.clickAbility(2).catch(() => {});
      });
    } else {
      await driver.clickAbility(1).catch(() => {});
    }

    const aimed = await driver
      .clickCombatUnit(new RegExp(enemy.unitName.split(' ')[0], 'i'))
      .catch(async () => await driver.clickTile(enemy.x, enemy.y).catch(() => null));

    // Burst-capture the swing (attack clips run ~0.6-0.9s).
    const burst = [];
    for (let i = 0; i < 6; i++) {
      await sleep(i === 0 ? 60 : 90);
      const frame = await capture(COMBAT_CANVAS_SELECTOR);
      const diff = diffPng(before, frame, 8);
      burst.push({ i, frame, changedPixels: diff.changedPixels });
    }
    burst.sort((a, b) => b.changedPixels - a.changedPixels);
    const best = burst[0];
    await saveFrame(
      'arena-battle.png',
      best.frame,
      `turn ${state.turn || '?'} strike on ${enemy.unitName}, ${best.changedPixels} px changed vs pre-attack`
    );
    const targetAfter = (await driver.getGridTiles()).find(
      (t) => t.x === enemy.x && t.y === enemy.y
    );
    console.log(
      `[capture] strike aimed=${Boolean(aimed)} target ${enemy.unitName} hp ${beforeHp} -> ${targetAfter?.hp}, shield ${beforeShield} -> ${targetAfter?.shield}; burst diffs=${burst
        .map((b) => b.changedPixels)
        .join(',')}`
    );
    // Save a second-best burst frame so a whiff never hides the swing.
    if (burst[1]) {
      await saveFrame(
        'arena-clash-alt.png',
        burst[1].frame,
        `alternate swing frame, ${burst[1].changedPixels} px changed`
      );
    }
    state = await cardSnapshot();
    console.log('[capture] post-strike cards:', JSON.stringify(state.cards, null, 2));
    console.log('[capture] post-strike primes:', JSON.stringify(state.primeHtml));
    const primedCards = state.cards.filter((c) => /\bFROSTED\b|\bOILED\b|\bCHARGED\b|\bCORRUPTED\b/i.test(c.text));
    console.log(
      `[capture] primed unit cards: ${JSON.stringify(primedCards)}; word-boundary regex ${
        primedCards.length > 0 ? 'PASS (weapon badge separated from prime word)' : 'FAIL/no prime'
      }`
    );

    // Keep a frame ~1.5s after the clash (aftermath / held choreography).
    await sleep(1500);
    await saveFrame(
      'arena-battle-aftermath.png',
      await capture(COMBAT_CANVAS_SELECTOR),
      'aftermath after the strike settled'
    );

    // 3. Enemy turn: let the retinue and hostiles trade blows, catch the best frame.
    const endTurn = await driver
      .clickSelector('[data-testid="combat-end-turn"]')
      .then(() => true)
      .catch(() => false);
    if (endTurn) {
      const enemyBefore = await capture(COMBAT_CANVAS_SELECTOR);
      let enemyBest = null;
      for (let i = 0; i < 10; i++) {
        await sleep(280);
        const frame = await capture(COMBAT_CANVAS_SELECTOR);
        const diff = diffPng(enemyBefore, frame, 8);
        if (!enemyBest || diff.changedPixels > enemyBest.changedPixels) {
          enemyBest = { frame, changedPixels: diff.changedPixels };
        }
      }
      await saveFrame(
        'arena-enemy-turn.png',
        enemyBest.frame,
        `enemy-turn action, ${enemyBest.changedPixels} px changed`
      );
    } else {
      console.warn('[capture] end-turn control not found; enemy-turn frame skipped');
    }

    // 4. Zoom in on the fighters, then the Close preset for the weapon meshes.
    await driver.wheelCanvas(COMBAT_CANVAS_SELECTOR, -240);
    await sleep(900);
    await saveFrame('arena-closeup.png', await capture(COMBAT_CANVAS_SELECTOR), 'zoomed close-up (wheel -240)');
    // Select the scutum-bearing companion, then the Close preset + further
    // dolly so the weapon and shield meshes are legible.
    await driver.clickCombatUnit(/Sentinel-IV/i).catch(() => {});
    const closePreset = await driver
      .clickButton(/^Close$/, '[data-testid="combat-arena-3d"]')
      .then(() => true)
      .catch(() => false);
    if (closePreset) {
      await sleep(900);
      const presetState = await driver.cdp.evaluate(() => ({
        active: Array.from(
          document.querySelectorAll('[data-testid="combat-arena-3d"] button')
        )
          .filter((b) => /^(Tactical|Close|Top|Cinematic)$/.test((b.textContent || '').trim()))
          .map((b) => ({
            label: (b.textContent || '').trim(),
            active: /bg-\[#261E16\]/.test(b.className),
          })),
      }));
      console.log('[capture] camera preset state:', JSON.stringify(presetState));
      await driver.wheelCanvas(COMBAT_CANVAS_SELECTOR, -240);
      await driver.wheelCanvas(COMBAT_CANVAS_SELECTOR, -240);
      await driver.wheelCanvas(COMBAT_CANVAS_SELECTOR, -240);
      await sleep(700);
      await saveFrame(
        'arena-loadout.png',
        await capture(COMBAT_CANVAS_SELECTOR),
        'Close preset on Sentinel-IV — gladius & scutum meshes'
      );
    }
  } else {
    console.warn('[capture] could not identify hero/enemy tiles for the battle frame');
  }

  }

  // 4. Cinematic spectacle bout: fresh boot -> Polity -> Arena -> own Beast Hunt.
  await driver.resetAndBoot('?autostart=1');
  await driver.clickNavTab(/^(Polity|Vetting.*)$/i);
  await driver.clickSelector('[data-testid="polity-subtab-arena"]');
  const spectacleLaunched = await driver
    .clickSelector('[data-testid="arena-own-bout-beast"]')
    .then(() => true)
    .catch(() => false);
  if (spectacleLaunched) {
    await driver.waitForCombatArenaReady();
    // The 2.2s intro card covers the canvas; let it clear before capturing.
    await sleep(3200);
    const spectacleState = await cardSnapshot();
    console.log('[capture] spectacle state:', JSON.stringify(spectacleState, null, 2));
    await saveFrame(
      'arena-spectacle.png',
      await capture(COMBAT_CANVAS_SELECTOR),
      'cinematic spectacle camera (Beast Hunt)'
    );
    try {
      await sleep(1600);
      await saveFrame(
        'arena-spectacle-later.png',
        await capture(COMBAT_CANVAS_SELECTOR),
        'cinematic spectacle, later beat'
      );
      // The eclipse sits high in the dome; pull the orbit to its flattest allowed
      // angle and widest distance, then check whether the sky is reachable at all.
      await driver.wheelCanvas(COMBAT_CANVAS_SELECTOR, 240);
      await driver.wheelCanvas(COMBAT_CANVAS_SELECTOR, 240);
      await driver.wheelCanvas(COMBAT_CANVAS_SELECTOR, 240);
      await driver.dragCanvas(COMBAT_CANVAS_SELECTOR, 0, -180, 12);
      await sleep(1000);
      await saveFrame(
        'arena-spectacle-sky.png',
        await capture(COMBAT_CANVAS_SELECTOR),
        'spectacle orbited up/widest — eclipse visibility check'
      );
    } catch (optionalErr) {
      console.warn('[capture] optional post-spectacle frames skipped:', optionalErr.message);
    }
  } else {
    console.warn('[capture] arena-own-bout-beast not reachable; falling back to the tactical close view');
    await saveFrame('arena-spectacle.png', await capture(COMBAT_CANVAS_SELECTOR), 'fallback (spectacle unreachable)');
  }

  const errors = driver.cdp.getErrors();
  console.log('[capture] consoleErrors:', JSON.stringify(errors.consoleErrors, null, 2));
  console.log('[capture] exceptions:', JSON.stringify(errors.exceptions, null, 2));
  try {
    console.log('[capture] webglErrors:', JSON.stringify(await driver.checkWebGlErrors()));
  } catch (glErr) {
    console.warn('[capture] could not query WebGL errors:', glErr.message);
  }
  console.log(`[capture] saved ${saved.length} frames: ${saved.map((s) => s.name).join(', ')}`);
} finally {
  if (driver) await driver.close();
}

#!/usr/bin/env node
/**
 * Wave 23 doc screenshots: the real-time arena show's broadcast clarity pass.
 *
 * Launches the live watch-only Gladiator Games show, pauses the clock on a
 * live frame, and captures:
 *   docs/screenshots/arena-broadcast-action.png     Action camera, broadcast HUD on
 *   docs/screenshots/arena-broadcast-focus.png      Focus on the Sand (clean stage)
 *   docs/screenshots/arena-broadcast-cinematic.png  Cinematic camera, small nameplates
 *
 * Usage:
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/capture-arena-broadcast.mjs
 *   SWIFTSHADER=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/capture-arena-broadcast.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, COMBAT_CANVAS_SELECTOR, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const SWIFTSHADER = process.env.SWIFTSHADER === '1';

async function save(name, buffer) {
  const file = path.join(OUT_DIR, name);
  await writeFile(file, buffer);
  console.log(`saved ${path.relative(REPO_ROOT, file)} (${buffer.length} bytes)`);
}

const driver = await AppDriver.start({ swiftshader: SWIFTSHADER });
let failed = false;
try {
  await mkdir(OUT_DIR, { recursive: true });
  await driver.resetAndBoot('?autostart=1');
  await driver.launchGladiatorGamesWatch();
  await driver.waitForCanvasReady(COMBAT_CANVAS_SELECTOR, 240, 200);
  // Let the intro card clear and the real-time show settle into the Action follow.
  await sleep(2600);
  await driver.pauseArenaShow();
  await sleep(700);

  // Bring the 3D stage into view so the Action capture shows the broadcast
  // chrome (card bill, crowd meter, Barker's Box) around the fighters.
  await driver.cdp.evaluate(() => {
    const root = document.querySelector('[data-testid="combat-arena-3d"]');
    const canvas = root?.querySelector('canvas');
    if (!root || !canvas) return;
    const top = canvas.getBoundingClientRect().top;
    root.scrollTop += top - 64;
  });
  await sleep(500);
  await save('arena-broadcast-action.png', await driver.cdp.captureScreenshot());

  // Wave 23 — Focus on the Sand folds the briefings AND the in-stage broadcast
  // chrome (bill, crowd meter, Barker's Box) while keeping the surge pill.
  await driver.clickSelector('[data-testid="arena-focus-toggle"]');
  await sleep(900);
  await save('arena-broadcast-focus.png', await driver.cdp.captureScreenshot());

  // Cinematic framing: plates must be the same small size as in the close Action
  // camera instead of shrinking to a speck in this wide sky shot.
  await driver.clickSelector('[data-testid="camera-preset-cinematic"]');
  await sleep(1400);
  await save('arena-broadcast-cinematic.png', await driver.cdp.captureScreenshot());

  const report = await driver.cdp.evaluate(() => {
    const root = document.querySelector('[data-testid="combat-arena-3d"]');
    const hidden = (id) => {
      const el = root?.querySelector(`[data-testid="${id}"]`);
      if (!el) return { present: false };
      const s = getComputedStyle(el);
      return { present: true, display: s.display, visible: s.display !== 'none' };
    };
    return {
      focusClass: root?.classList.contains('arena-focus-mode') ?? null,
      bill: hidden('arena-stage-bill'),
      crowdMeter: hidden('crowd-meter'),
      barker: hidden('barker-box'),
      surgePill: hidden('arena-crowd-surge'),
      canvas: Boolean(root?.querySelector('canvas')),
    };
  });
  console.log(JSON.stringify(report, null, 2));
} catch (err) {
  failed = true;
  console.error('capture failed:', err);
} finally {
  try {
    await driver.close();
  } catch (err) {
    console.error('driver close failed:', err);
  }
}
process.exit(failed ? 1 : 0);

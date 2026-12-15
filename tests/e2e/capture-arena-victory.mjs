#!/usr/bin/env node
/**
 * Victory Tableau capture: the wide victory shot after the final finisher.
 *
 * Launches the watch-only Gladiator Games show at 2× in the default Action
 * follow, waits for the victory phase, then captures:
 *   docs/screenshots/arena-victory-tableau.png        ~1.3 s after victory
 *   docs/screenshots/arena-victory-tableau-late.png   ~3.1 s after victory
 *
 * Usage:
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/capture-arena-victory.mjs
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
  // Leave the camera on the default Action follow (do NOT pick Cinematic): the
  // Victory Tableau only moves an armed director follow.
  await driver.cdp.evaluate(() => {
    const b = document.querySelector('[data-testid="spectacle-speed"]');
    if (b && b.getAttribute('data-speed') !== '2') b.click();
  });
  await sleep(1400);

  const phase = await driver.waitFor(
    () => {
      const root = document.querySelector('[data-testid="combat-arena-3d"]');
      const p = root?.getAttribute('data-combat-phase');
      return p === 'victory' || p === 'defeat' ? p : null;
    },
    120000,
    60,
    'the real-time show never reached a terminal phase'
  );
  console.log('terminal phase:', phase);
  if (phase !== 'victory') throw new Error(`expected victory, got ${phase}`);

  await sleep(1300);
  await save('arena-victory-tableau.png', await driver.cdp.captureScreenshot());
  await sleep(1800);
  await save('arena-victory-tableau-late.png', await driver.cdp.captureScreenshot());

  const state = await driver.cdp.evaluate(() => {
    const root = document.querySelector('[data-testid="combat-arena-3d"]');
    return {
      phase: root?.getAttribute('data-combat-phase') ?? null,
      actionActive: document.querySelector('[data-testid="camera-preset-action"]')?.getAttribute('data-active') ?? null,
      verdict: Boolean(document.querySelector('[data-testid="arena-verdict"]')),
    };
  });
  console.log(JSON.stringify(state, null, 2));
} catch (err) {
  failed = true;
  console.error('victory capture failed:', err);
} finally {
  try {
    await driver.close();
  } catch (err) {
    console.error('driver close failed:', err);
  }
}
process.exit(failed ? 1 : 0);

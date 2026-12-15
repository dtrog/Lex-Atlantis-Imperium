#!/usr/bin/env node
/**
 * Laurel shower capture: the victory petal shower over the sand.
 *
 * Launches the watch-only Gladiator Games show at 2×, waits for the victory
 * phase on the arena root, then captures the petal fall:
 *   docs/screenshots/arena-laurel-shower.png        ~1.4 s after victory
 *   docs/screenshots/arena-laurel-shower-late.png   ~3.6 s after victory
 *
 * Usage:
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/capture-arena-laurel.mjs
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
  await driver.cdp.evaluate(() => {
    const b = document.querySelector('[data-testid="spectacle-speed"]');
    if (b && b.getAttribute('data-speed') !== '2') b.click();
  });
  await sleep(600);
  // Watch the show in the wide Cinematic framing so the victory roar's raised
  // arms (and the laurel shower) are in frame the instant victory lands.
  await driver.cdp.evaluate(() => {
    document.querySelector('[data-testid="camera-preset-cinematic"]')?.click();
  });
  await sleep(700);

  // The show resolves itself; wait for the victory phase to land on the root.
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

  // Victory-pulse roar: the whole cavea throws its arms up while the pulse is
  // fresh (fully up from pulse 0.8, fading out by 0.2 — about 1.9 s).
  await sleep(160);
  await save('arena-crowd-arms.png', await driver.cdp.captureScreenshot());

  // ~1.4 s after victory: the laurel shower over the bowl, in the same wide shot.
  await sleep(1150);
  await save('arena-laurel-shower-wide.png', await driver.cdp.captureScreenshot());
  await sleep(2200);
  await save('arena-laurel-shower-wide-late.png', await driver.cdp.captureScreenshot());

  const state = await driver.cdp.evaluate(() => {
    const root = document.querySelector('[data-testid="combat-arena-3d"]');
    return {
      phase: root?.getAttribute('data-combat-phase') ?? null,
      arenaShow: root?.getAttribute('data-arena-show') ?? null,
      verdict: Boolean(document.querySelector('[data-testid="arena-verdict"]')),
      canvas: Boolean(root?.querySelector('canvas')),
    };
  });
  console.log(JSON.stringify(state, null, 2));
} catch (err) {
  failed = true;
  console.error('laurel capture failed:', err);
} finally {
  try {
    await driver.close();
  } catch (err) {
    console.error('driver close failed:', err);
  }
}
process.exit(failed ? 1 : 0);

#!/usr/bin/env node
/**
 * Finisher Camera capture: the 1.2 s death-blow push-in on the real-time show.
 *
 * Launches the watch-only Gladiator Games show, sets 2× speed, waits for the
 * finisher banner (a processed defeat -> the finisher hold), then captures:
 *   docs/screenshots/arena-finisher-cam.png     mid-hold, pushed in on the fallen fighter
 *   docs/screenshots/arena-finisher-after.png   after the hold, back on the Action follow
 *
 * Usage:
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/capture-arena-finisher.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, COMBAT_CANVAS_SELECTOR, sleep } from './app-driver.mjs';
import { diffPng } from './png-diff.mjs';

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
  // 2× so the starter card reaches its first fall quickly.
  await driver.cdp.evaluate(() => {
    const b = document.querySelector('[data-testid="spectacle-speed"]');
    if (b && b.getAttribute('data-speed') !== '2') b.click();
  });
  await sleep(1600);

  const t0 = Date.now();
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="finisher-banner"]')),
    60000,
    25,
    'the real-time show never reached its first finisher hold'
  );
  const bannerMs = Date.now() - t0;
  // Let the push-in travel most of the way, then capture inside the 1.2 s hold.
  await sleep(380);
  const camBuf = await driver.cdp.captureScreenshot();
  await save('arena-finisher-cam.png', camBuf);

  const during = await driver.cdp.evaluate(() => ({
    banner: Boolean(document.querySelector('[data-testid="finisher-banner"]')),
    actionPressed: document.querySelector('[data-testid="camera-preset-action"]')?.getAttribute('aria-pressed') ?? null,
  }));

  // Wait for the hold to end and the robot camera to settle back on the Action follow.
  await driver.waitFor(
    () => !document.querySelector('[data-testid="finisher-banner"]'),
    6000,
    40,
    'the finisher hold never ended'
  );
  await sleep(1100);
  const afterBuf = await driver.cdp.captureScreenshot();
  await save('arena-finisher-after.png', afterBuf);

  // The camera must actually have moved: the mid-hold shot differs broadly from
  // the after shot, while both stay the same 1440x900 viewport.
  let changed = null;
  try {
    changed = diffPng(camBuf, afterBuf, 12).changedPixels ?? null;
  } catch (e) {
    changed = `diff failed: ${e}`;
  }
  console.log(JSON.stringify({ bannerMs, during, changedPixels: changed }, null, 2));
} catch (err) {
  failed = true;
  console.error('finisher capture failed:', err);
} finally {
  try {
    await driver.close();
  } catch (err) {
    console.error('driver close failed:', err);
  }
}
process.exit(failed ? 1 : 0);

#!/usr/bin/env node
/**
 * Focused E2E for the first texture pass (Wave 5):
 *   • Basilica rose-window GLB decal (crop from the 2D Basilica plate)
 *   • generated Atlantean marble apse backdrop
 *
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/texture-decal.mjs
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const SHOT = path.join(OUT_DIR, 'basilica-rose-textured-live.png');

const driver = await AppDriver.start({
  build: process.env.CIVIC_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});

try {
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'citizen' });
  await sleep(400);
  if (!(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="world3d-view"]'))))) {
    await driver.clickNavTab(/^3D Imperium$/i);
  }
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-view"]')),
    8000,
    40,
    'The 3D world did not mount for the texture proof',
  );
  await sleep(700);

  await openWorldTravel(driver);
  const clicked = await driver.cdp.evaluate(() => {
    const button = Array.from(document.querySelectorAll('button')).find((candidate) =>
      /^Councils & AI Senate$/i.test((candidate.textContent || '').replace(/\s+/g, ' ').trim()),
    );
    if (!button) return false;
    button.click();
    return true;
  });
  assert.equal(clicked, true, 'Councils & AI Senate landmark was not found');

  await driver.waitFor(
    () => Boolean(document.querySelector('[data-rose-texture-loaded="1"]')),
    10000,
    50,
    'The textured rose-window decal did not finish loading',
  );
  await driver.waitFor(
    () => performance.getEntriesByType('resource').some((entry) => entry.name.includes('basilica_rose_window.glb')),
    6000,
    50,
    'basilica_rose_window.glb was not requested',
  );
  await driver.waitFor(
    () => performance.getEntriesByType('resource').some((entry) => entry.name.includes('atlantean_marble.jpg')),
    6000,
    50,
    'atlantean_marble.jpg was not requested',
  );
  const resources = await driver.cdp.evaluate(() =>
    performance.getEntriesByType('resource')
      .filter((entry) => /basilica_rose_window\.glb|atlantean_marble\.jpg/.test(entry.name))
      .map((entry) => ({ name: entry.name.replace(/^.*\//, ''), transferSize: entry.transferSize })),
  );
  assert.ok(resources.some((entry) => entry.name === 'basilica_rose_window.glb' && entry.transferSize > 100_000));
  assert.ok(resources.some((entry) => entry.name === 'atlantean_marble.jpg' && entry.transferSize > 100_000));

  await sleep(300);
  await mkdir(OUT_DIR, { recursive: true });
  await driver.waitFor(
    () => !(document.body.innerText || '').includes('Loaded "'),
    6000,
    100,
    'The Loaded toast did not clear before the Basilica texture capture',
  );
  await driver.cdp.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await sleep(400);
  const shot = await driver.cdp.send(
    'Page.captureScreenshot',
    { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1440, height: 1260, scale: 1 } },
    15000,
  );
  await writeFile(SHOT, Buffer.from(shot.data, 'base64'));

  await driver.clearErrorsAndAssertClean('texture-decal');
  console.log(
    JSON.stringify(
      {
        ok: true,
        texturedRoseLoaded: true,
        resources,
        screenshots: { basilica: SHOT },
      },
      null,
      2,
    ),
  );
} finally {
  await driver.close();
}

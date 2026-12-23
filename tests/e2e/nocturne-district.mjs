#!/usr/bin/env node
/**
 * Focused E2E for Wave 3's new district: The Nocturne tavern & Vice Domus.
 * Proves the landmark, live ledger, Tapster GLB load + pickable dossier and
 * captures docs/screenshots/nocturne-live.png.
 *
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/nocturne-district.mjs
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const NOCTURNE_SHOT = path.join(OUT_DIR, 'nocturne-live.png');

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
    'The 3D world did not mount for the Nocturne proof',
  );
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-landmark-nocturne"]')),
    6000,
    45,
    'The Nocturne landmark button did not mount',
  );
  await openWorldTravel(driver);
  await driver.cdp.evaluate(() => {
    document.querySelector('[data-testid="world3d-landmark-nocturne"]')?.click();
  });
  await sleep(1100);

  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="nocturne-ledger-lines"]')),
    5000,
    40,
    'The Nocturne ledger did not mount in the dossier',
  );
  const district = await driver.cdp.evaluate(() => {
    const dossier = document.querySelector('[data-testid="world3d-dossier"]');
    const ledger = document.querySelector('[data-testid="nocturne-ledger-lines"]');
    const lines = Array.from(ledger?.querySelectorAll('[data-testid^="nocturne-ledger-line-"]') || []);
    return {
      entityId: dossier?.getAttribute('data-entity-id') || '',
      text: (dossier?.innerText || '').replace(/\s+/g, ' ').trim(),
      lineCount: lines.length,
      lines: lines.map((line) => (line.textContent || '').replace(/\s+/g, ' ').trim()),
      quip: (document.querySelector('[data-testid="nocturne-tapster-quip"]')?.textContent || '').trim(),
      hasAction: Boolean(document.querySelector('[data-testid="world3d-entity-action"]')),
    };
  });
  assert.equal(district.entityId, 'entity_nocturne', 'The Nocturne landmark must select entity_nocturne');
  assert.match(district.text, /The Nocturne/i, 'Dossier names the hall');
  assert.match(district.text, /Open Tavern & Vice/i, 'Dossier carries the Open Tavern & Vice action');
  assert.equal(district.hasAction, true, 'The Open Tavern & Vice action button should be mounted');
  assert.equal(district.lineCount, 5, `The Nocturne ledger should show five live lines (got ${district.lineCount})`);
  const joined = district.lines.join(' | ');
  assert.match(joined, /Soma/i, 'ledger has Soma');
  assert.match(joined, /Nectar/i, 'ledger has Nectar');
  assert.match(joined, /Dust/i, 'ledger has Dust');
  assert.match(joined, /Tap-room/i, 'ledger has the tap-room line');
  assert.match(joined, /Household/i, 'ledger has the household dependence line');
  assert.ok(!/NaN|undefined|null/.test(joined), 'ledger lines never leak NaN/undefined/null');
  assert.ok(district.quip.length > 8, 'Tapster quip should render');

  await driver.waitFor(
    () => performance.getEntriesByType('resource').some((entry) => entry.name.includes('nocturne_tapster.glb')),
    8000,
    50,
    'The Nocturne Tapster GLB was not requested',
  );
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-tapster-loaded="1"]')),
    8000,
    50,
    'The Nocturne Tapster GLB did not finish loading into the scene',
  );
  const tapsterEntry = await driver.cdp.evaluate(() =>
    performance.getEntriesByType('resource')
      .filter((entry) => entry.name.includes('nocturne_tapster.glb'))
      .map((entry) => ({ name: entry.name, transferSize: entry.transferSize })),
  );
  assert.ok(
    tapsterEntry.length > 0 && tapsterEntry[0].transferSize > 100_000,
    'The Tapster GLB must load as a real payload',
  );

  await mkdir(OUT_DIR, { recursive: true });
  // Let the 4.2 s "Loaded" autosave toast clear before the top-page capture.
  await sleep(1700);
  await driver.cdp.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await sleep(400);
  const topShot = await driver.cdp.send(
    'Page.captureScreenshot',
    { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1440, height: 1260, scale: 1 } },
    15000,
  );
  await writeFile(NOCTURNE_SHOT, Buffer.from(topShot.data, 'base64'));

  // The Tapster is a real roster/pickable entity with its own dossier.
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-roster-entity_nocturne_tapster"]')),
    5000,
    40,
    'The Tapster roster entry did not mount',
  );
  await driver.cdp.evaluate(() => {
    document.querySelector('[data-testid="world3d-roster-entity_nocturne_tapster"]')?.click();
  });
  await sleep(700);
  const tapster = await driver.cdp.evaluate(() => {
    const dossier = document.querySelector('[data-testid="world3d-dossier"]');
    return {
      entityId: dossier?.getAttribute('data-entity-id') || '',
      text: (dossier?.innerText || '').replace(/\s+/g, ' ').trim(),
    };
  });
  assert.equal(tapster.entityId, 'entity_nocturne_tapster', 'The Tapster roster/pickable must open its own dossier');
  assert.match(tapster.text, /Tapster/i, 'The Tapster dossier names the keeper');

  await driver.clearErrorsAndAssertClean('nocturne-district');
  console.log(
    JSON.stringify(
      {
        ok: true,
        district: {
          entityId: district.entityId,
          lineCount: district.lineCount,
          lines: district.lines,
          quip: district.quip,
        },
        tapster: { entityId: tapster.entityId, text: tapster.text.slice(0, 220) },
        tapsterGlb: tapsterEntry,
        screenshots: { nocturne: NOCTURNE_SHOT },
      },
      null,
      2,
    ),
  );
} finally {
  await driver.close();
}

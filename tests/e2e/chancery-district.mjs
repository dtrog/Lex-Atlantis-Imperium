#!/usr/bin/env node
/**
 * Focused E2E for Wave 4's Chancery of the Veil: landmark, live Cursus
 * Honorum/Lacuna/Markus dossier, The Margin GLB and its pickable dossier.
 *
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/chancery-district.mjs
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const CHANCERY_SHOT = path.join(OUT_DIR, 'chancery-live.png');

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
    'The 3D world did not mount for the Chancery proof',
  );
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-landmark-chancery"]')),
    6000,
    45,
    'The Chancery landmark button did not mount',
  );
  await openWorldTravel(driver);
  await driver.cdp.evaluate(() => {
    document.querySelector('[data-testid="world3d-landmark-chancery"]')?.click();
  });
  await sleep(1200);
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="chancery-lines"]')),
    5000,
    40,
    'The Chancery dossier did not mount',
  );

  const chancery = await driver.cdp.evaluate(() => {
    const dossier = document.querySelector('[data-testid="world3d-dossier"]');
    const lines = Array.from(document.querySelectorAll('[data-testid^="chancery-line-"]'));
    return {
      entityId: dossier?.getAttribute('data-entity-id') || '',
      text: (dossier?.innerText || '').replace(/\s+/g, ' ').trim(),
      lineCount: lines.length,
      lineIds: lines.map((line) => line.getAttribute('data-testid') || ''),
      cursus: (document.querySelector('[data-testid="chancery-line-cursus"]')?.textContent || '').trim(),
      lacuna: (document.querySelector('[data-testid="chancery-lacuna-line"]')?.textContent || '').trim(),
      markus: (document.querySelector('[data-testid="chancery-markus-line"]')?.textContent || '').trim(),
      hasDoor: Boolean(document.querySelector('[data-testid="chancery-line-door"]')),
    };
  });
  assert.equal(chancery.entityId, 'entity_chancery', 'The Chancery landmark must select entity_chancery');
  assert.match(
    chancery.cursus,
    /Cursus Honorum — 22 seats · Civis Atlantis lit at rank 2 of 22 · tier 1/i,
    'the citizen-stage Cursus seat is live',
  );
  assert.match(chancery.lacuna, /Lacuna wall — 12 plaques · 0 chiselled, 12 blank/i, 'fresh Lacuna wall is live');
  assert.match(chancery.markus, /The dead may advise the living\. They may never rule them\./, 'Markus corpus quote is shown');
  assert.equal(chancery.hasDoor, true, 'the handle-less door line is shown');
  assert.ok(chancery.lineCount >= 5 && chancery.lineCount <= 6, `Chancery lines are capped 5–6 (got ${chancery.lineCount})`);
  assert.ok(!/NaN|undefined|null/.test(chancery.text), 'Chancery dossier never leaks NaN/undefined/null');

  await driver.waitFor(
    () => performance.getEntriesByType('resource').some((entry) => entry.name.includes('chancery_scribe.glb')),
    10000,
    50,
    'The Margin GLB was not requested',
  );
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-scribe-loaded="1"]')),
    8000,
    50,
    'The Margin GLB did not finish loading into the scene',
  );
  const scribeGlb = await driver.cdp.evaluate(() =>
    performance.getEntriesByType('resource')
      .filter((entry) => entry.name.includes('chancery_scribe.glb'))
      .map((entry) => ({ name: entry.name, transferSize: entry.transferSize })),
  );
  assert.ok(
    scribeGlb.length > 0 && scribeGlb[0].transferSize > 100_000,
    'The Margin GLB must load as a real payload',
  );

  await mkdir(OUT_DIR, { recursive: true });
  // Let the 4.2 s "Loaded" autosave toast clear before the top-page capture.
  await driver.waitFor(
    () => !(document.body.innerText || '').includes('Loaded "'),
    6000,
    100,
    'The Loaded toast did not clear before the Chancery capture',
  );
  await driver.cdp.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await sleep(400);
  const topShot = await driver.cdp.send(
    'Page.captureScreenshot',
    { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1440, height: 1260, scale: 1 } },
    15000,
  );
  await writeFile(CHANCERY_SHOT, Buffer.from(topShot.data, 'base64'));

  // Markus and The Margin each have their own dossier entry and still show the Chancery ledger.
  for (const [entityId, namePattern] of [
    ['entity_chancery_markus', /Markus Vellus/i],
    ['entity_chancery_scribe', /The Margin/i],
  ]) {
    await driver.waitFor(
      (id) => Boolean(document.querySelector(`[data-testid="world3d-roster-${id}"]`)),
      5000,
      40,
      `Roster entry ${entityId} did not mount`,
      [entityId],
    );
    await driver.cdp.evaluate((id) => {
      document.querySelector(`[data-testid="world3d-roster-${id}"]`)?.click();
    }, entityId);
    await sleep(650);
    const result = await driver.cdp.evaluate(() => {
      const dossier = document.querySelector('[data-testid="world3d-dossier"]');
      return {
        id: dossier?.getAttribute('data-entity-id') || '',
        text: (dossier?.innerText || '').replace(/\s+/g, ' ').trim(),
        hasLines: Boolean(document.querySelector('[data-testid="chancery-lines"]')),
      };
    });
    assert.equal(result.id, entityId, `Roster click must open ${entityId}`);
    assert.match(result.text, namePattern, `${entityId} dossier should name the character`);
    assert.equal(result.hasLines, true, `${entityId} dossier should still expose chancery-lines`);
  }

  await driver.clearErrorsAndAssertClean('chancery-district');
  console.log(
    JSON.stringify(
      {
        ok: true,
        chancery: {
          entityId: chancery.entityId,
          lineCount: chancery.lineCount,
          lineIds: chancery.lineIds,
          cursus: chancery.cursus,
          lacuna: chancery.lacuna,
          markus: chancery.markus,
        },
        scribeGlb,
        screenshots: { chancery: CHANCERY_SHOT },
      },
      null,
      2,
    ),
  );
} finally {
  await driver.close();
}

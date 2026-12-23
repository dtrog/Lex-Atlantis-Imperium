#!/usr/bin/env node
/**
 * Focused E2E for Wave 8's Sanctuarium Aetheris / The Aetherium and Flamen
 * Aetheris: landmark button, live Aetherium board, keeper dossier, Flamen's
 * line, non-blank 3D canvas and the live screenshot.
 *
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/aether-sanctuary.mjs
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, analyzePng, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const AETHER_SHOT = path.join(OUT_DIR, 'aether-sanctuary-live.png');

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
    'The 3D world did not mount for the Aetherium proof',
  );
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-landmark-aether"]')),
    6000,
    45,
    'The Sanctuarium Aetheris landmark button did not mount',
  );
  await openWorldTravel(driver);

  // The landmark button is located by its visible text (label: 'Sanctuarium Aetheris · Flamen').
  const landmarkButton = await driver.cdp.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('[data-testid^="world3d-landmark-"]'));
    const match = buttons.find((b) => /Sanctuarium Aetheris/i.test(b.textContent || ''));
    return {
      testId: match?.getAttribute('data-testid') || '',
      text: (match?.textContent || '').replace(/\s+/g, ' ').trim(),
    };
  });
  assert.equal(landmarkButton.testId, 'world3d-landmark-aether', 'the landmark is addressable by visible text');
  assert.match(landmarkButton.text, /Sanctuarium Aetheris/, 'the landmark button names the sanctuary');

  await driver.cdp.evaluate(() => {
    document.querySelector('[data-testid="world3d-landmark-aether"]')?.click();
  });
  await sleep(1200);
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="aether-grid-board"]')),
    5000,
    40,
    'The Aetherium dossier board did not mount after the landmark click',
  );
  // The Blender Flamen (W8-B, public/models/aether_flamen.glb) swaps into the slot.
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-aether-flamen-loaded="1"]')),
    6000,
    45,
    'The Blender Flamen Aetheris GLB did not swap into the aether_flamen_slot',
  );

  const readDossier = () =>
    driver.cdp.evaluate(() => {
      const dossier = document.querySelector('[data-testid="world3d-dossier"]');
      const rows = Array.from(document.querySelectorAll('[data-testid^="aether-grid-row-"]'));
      return {
        entityId: dossier?.getAttribute('data-entity-id') || '',
        text: (dossier?.innerText || '').replace(/\s+/g, ' ').trim(),
        boardText: (document.querySelector('[data-testid="aether-grid-board"]')?.innerText || '')
          .replace(/\s+/g, ' ')
          .trim(),
        rowIds: rows.map((row) => row.getAttribute('data-testid') || ''),
        rows: rows.map((row) => (row.textContent || '').replace(/\s+/g, ' ').trim()),
        flamenLine: (document.querySelector('[data-testid="aether-flamen-line"]')?.textContent || '').trim(),
        flamenGlbLoaded: Boolean(document.querySelector('[data-aether-flamen-loaded="1"]')),
        actionLabel: (
          document.querySelector('[data-testid="world3d-entity-action"]')?.textContent || ''
        )
          .replace(/\s+/g, ' ')
          .trim(),
      };
    });

  const flamen = await readDossier();
  assert.equal(flamen.entityId, 'entity_flamen_aetheris', 'the Aetherium landmark must select Flamen Aetheris');
  assert.ok(flamen.rowIds.includes('aether-grid-row-faith'), 'the Faith row is live');
  assert.ok(flamen.rowIds.includes('aether-grid-row-dominance'), 'the Dominance row is live');
  assert.ok(flamen.rowIds.includes('aether-grid-row-aether'), 'the Aether grid row is live');
  assert.ok(flamen.rows.length >= 3, `the board exposes its rows (got ${flamen.rows.length})`);

  const rowBy = (id) => flamen.rows[flamen.rowIds.indexOf(`aether-grid-row-${id}`)] || '';
  assert.match(rowBy('faith'), /Faith\s*\d+ \/ 100 · (No Faith|Whispered Creed|Spreading Sect|Established Cult|Universal Faith)/);
  assert.match(rowBy('dominance'), /Dominance\s*\d+%/);
  assert.match(rowBy('aether'), /Aether grid\s*\d+ \/ (300|500) charged/);
  assert.match(rowBy('creed'), /Creed\s*(Undeclared|Declared · Imperator God|Declared · no god named)/);
  assert.match(flamen.flamenLine, /No creed is spoken in the Imperium|The creed is not yet spoken/, 'the Flamen speaks with the Aetherium voice');
  assert.match(flamen.text, /Flamen Aetheris/, 'the dossier names the keeper');
  assert.ok(!/NaN|undefined|null/.test(flamen.boardText), 'the Aetherium board never leaks NaN/undefined/null');
  assert.match(flamen.actionLabel, /Open the Aetherium Ledger/i, 'the dossier action opens the existing polity theater');
  assert.equal(flamen.flamenGlbLoaded, true, 'the Blender Flamen GLB replaced the procedural keeper');

  // Non-blank canvas via the driver's real pixels helper (default GPU, no swiftshader).
  let canvasStats = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const canvasPng = await driver.captureCanvasPng('main canvas');
    canvasStats = analyzePng(canvasPng);
    if (!canvasStats.isBlank) break;
    await sleep(300);
  }
  assert.equal(canvasStats?.isBlank, false, 'the 3D Aetherium canvas must not be blank');
  assert.ok(canvasStats.uniqueSampleColors > 4, 'the canvas carries real scene colour');

  // The chapel has its own roster row and the same board when selected directly.
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-roster-entity_sanctuary_aetheris"]')),
    5000,
    40,
    'The Sanctuarium Aetheris roster row did not mount',
  );
  await driver.cdp.evaluate(() => {
    document.querySelector('[data-testid="world3d-roster-entity_sanctuary_aetheris"]')?.click();
  });
  await sleep(700);
  const chapel = await readDossier();
  assert.equal(chapel.entityId, 'entity_sanctuary_aetheris', 'roster click must open Sanctuarium Aetheris');
  assert.match(chapel.text, /Sanctuarium Aetheris/, 'the chapel dossier names the district');
  assert.ok(chapel.rows.length >= 3, 'the chapel dossier still exposes the Aetherium board');

  await mkdir(OUT_DIR, { recursive: true });
  // Let the 4.2 s "Loaded" autosave toast clear before the top-page capture.
  await driver.waitFor(
    () => !(document.body.innerText || '').includes('Loaded "'),
    6000,
    100,
    'The Loaded toast did not clear before the Aetherium capture',
  );
  await driver.cdp.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await sleep(400);
  const topShot = await driver.cdp.send(
    'Page.captureScreenshot',
    { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1440, height: 1260, scale: 1 } },
    15000,
  );
  await writeFile(AETHER_SHOT, Buffer.from(topShot.data, 'base64'));

  await driver.clearErrorsAndAssertClean('aether-sanctuary');
  console.log(
    JSON.stringify(
      {
        ok: true,
        landmarkButton,
        flamen: {
          entityId: flamen.entityId,
          rows: flamen.rows,
          flamenLine: flamen.flamenLine,
          actionLabel: flamen.actionLabel,
          flamenGlbLoaded: flamen.flamenGlbLoaded,
        },
        chapelEntityId: chapel.entityId,
        canvas: {
          width: canvasStats.width,
          height: canvasStats.height,
          uniqueSampleColors: canvasStats.uniqueSampleColors,
          nonBackgroundRatio: Number(canvasStats.nonBackgroundRatio.toFixed(3)),
          meanLuma: Number(canvasStats.meanLuma.toFixed(1)),
          isBlank: canvasStats.isBlank,
        },
        screenshots: { aether: AETHER_SHOT },
      },
      null,
      2,
    ),
  );
} finally {
  await driver.close();
}

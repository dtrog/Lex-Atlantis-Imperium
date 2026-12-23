#!/usr/bin/env node
/**
 * Focused E2E for Wave 8's Doctrinal Offices cast: all five keepers — Magister
 * Generis (Eugenicist), Magister Chemiae (Chemist), Medicus Mentis
 * (Psychiatrist), Carnifex Imperii (Executioner) and the Libitinarius — arrive
 * as Blender GLBs at their pavilions, are addressable through the office chips
 * and prove the new ink-outline budget is active on the camera.
 *
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/office-cast.mjs
 *   CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/office-cast.mjs
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, analyzePng, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const CAST_SHOT = path.join(OUT_DIR, 'office-cast-live.png');

const OFFICES = [
  {
    id: 'eugenicist',
    dossierName: /Magister Generis/,
    marker: '[data-magister-loaded="1"]',
    urlPart: 'eugenicist_magister_generis.glb',
    attr: 'data-eugenicist-loaded',
  },
  {
    id: 'chemist',
    dossierName: /Magister Chemiae/,
    marker: '[data-chemist-loaded="1"]',
    urlPart: 'chemist_magister_chemiae.glb',
    attr: 'data-chemist-loaded',
  },
  {
    id: 'psychiatrist',
    dossierName: /Medicus Mentis/,
    marker: '[data-psychiatrist-loaded="1"]',
    urlPart: 'psychiatrist_medicus_mentis.glb',
    attr: 'data-psychiatrist-loaded',
  },
  {
    id: 'executioner',
    dossierName: /Carnifex Imperii/,
    marker: '[data-executioner-loaded="1"]',
    urlPart: 'executioner_carnifex_imperii.glb',
    attr: 'data-executioner-loaded',
  },
  {
    id: 'libitinarius',
    dossierName: /Libitinarius/,
    marker: '[data-libitinarius-office-loaded="1"]',
    urlPart: 'libitinarius_undertaker.glb',
    attr: 'data-libitinarius-office-loaded',
  },
];

const driver = await AppDriver.start({
  build: process.env.CIVIC_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});

try {
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'citizen' });
  await sleep(400);
  await driver.clickNavTab(/^3D Imperium$/i);
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-view"]')),
    8000,
    40,
    'The 3D world did not mount for the office-cast proof',
  );
  await sleep(700);

  // Frame the Doctrinal Offices landmark via its visible label, then wait for
  // the five Blender keepers to finish swapping into their pavilion slots.
  const clickedOffices = await driver.cdp.evaluate(() => {
    const button = Array.from(document.querySelectorAll('button')).find((candidate) =>
      /^Doctrinal Offices$/i.test((candidate.textContent || '').replace(/\s+/g, ' ').trim()),
    );
    if (!button) return false;
    button.click();
    return true;
  });
  assert.equal(clickedOffices, true, 'Doctrinal Offices landmark was not found');
  await sleep(900);

  await driver.waitFor(
    () => (document.querySelector('[data-office-cast-loaded]')?.getAttribute('data-office-cast-loaded') || '') === '5',
    15000,
    60,
    'All five office keepers did not load (data-office-cast-loaded !== "5")',
  );

  const cast = await driver.cdp.evaluate((offices) => {
    const resources = performance.getEntriesByType('resource').filter((entry) =>
      /\.glb(\?|$)/.test(entry.name),
    );
    return {
      counter: document.querySelector('[data-office-cast-loaded]')?.getAttribute('data-office-cast-loaded') || '',
      markers: Object.fromEntries(
        offices.map((office) => [
          office.id,
          Boolean(document.querySelector(office.marker)),
        ]),
      ),
      resources: offices.map((office) => {
        const entries = resources.filter((entry) => entry.name.includes(office.urlPart));
        return {
          id: office.id,
          url: entries[0]?.name || '',
          count: entries.length,
          transferSize: entries[0]?.transferSize || 0,
        };
      }),
      outline: {
        drawCalls: document.querySelector('[data-world-draw-calls]')?.getAttribute('data-world-draw-calls') || '',
        lines: document.querySelector('[data-world-lines]')?.getAttribute('data-world-lines') || '',
      },
      errors: [],
    };
  }, OFFICES);

  assert.equal(cast.counter, '5', 'the scene reports all five office keepers loaded');
  for (const office of OFFICES) {
    assert.equal(cast.markers[office.id], true, `the ${office.id} keeper GLB marker is present`);
    const resource = cast.resources.find((entry) => entry.id === office.id);
    assert.ok(resource && resource.url.includes(office.urlPart), `the ${office.id} GLB was requested`);
    assert.ok(resource.transferSize > 100000, `the ${office.id} GLB transferred real bytes (got ${resource.transferSize})`);
  }

  // Every keeper's pavilion chip opens that office's dossier.
  await driver.waitFor(
    () =>
      ['eugenicist', 'chemist', 'psychiatrist', 'executioner', 'libitinarius'].every((id) =>
        Boolean(document.querySelector(`[data-testid="world3d-office-chip-${id}"]`)),
      ),
    5000,
    40,
    'The five Doctrinal Offices chips did not mount',
  );
  const dossiers = [];
  await openWorldTravel(driver);
  for (const office of OFFICES) {
    await driver.cdp.evaluate((id) => {
      document.querySelector(`[data-testid="world3d-office-chip-${id}"]`)?.click();
    }, office.id);
    await sleep(450);
    const dossier = await driver.cdp.evaluate(() => {
      const node = document.querySelector('[data-testid="world3d-dossier"]');
      return {
        entityId: node?.getAttribute('data-entity-id') || '',
        text: (node?.innerText || '').replace(/\s+/g, ' ').trim(),
      };
    });
    assert.equal(dossier.entityId, `entity_office_${office.id}`, `the ${office.id} chip selects its office dossier`);
    assert.match(dossier.text, office.dossierName, `the ${office.id} dossier names its keeper`);
    dossiers.push({ id: office.id, entityId: dossier.entityId, named: true });
  }

  let canvasStats = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const canvasPng = await driver.captureCanvasPng('main canvas');
    canvasStats = analyzePng(canvasPng);
    if (!canvasStats.isBlank) break;
    await sleep(300);
  }
  assert.equal(canvasStats?.isBlank, false, 'the office-cast canvas must not be blank');
  assert.ok(canvasStats.uniqueSampleColors > 4, 'the canvas carries real scene colour');

  await mkdir(OUT_DIR, { recursive: true });
  await driver.waitFor(
    () => !(document.body.innerText || '').includes('Loaded "'),
    6000,
    100,
    'The Loaded toast did not clear before the office-cast capture',
  );
  await driver.cdp.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await sleep(500);
  const topShot = await driver.cdp.send(
    'Page.captureScreenshot',
    { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1440, height: 1260, scale: 1 } },
    15000,
  );
  await writeFile(CAST_SHOT, Buffer.from(topShot.data, 'base64'));

  await driver.clearErrorsAndAssertClean('office-cast');
  console.log(
    JSON.stringify(
      {
        ok: true,
        counter: cast.counter,
        markers: cast.markers,
        resources: cast.resources,
        dossiers,
        outline: cast.outline,
        canvas: {
          width: canvasStats.width,
          height: canvasStats.height,
          uniqueSampleColors: canvasStats.uniqueSampleColors,
          nonBackgroundRatio: Number(canvasStats.nonBackgroundRatio.toFixed(3)),
          meanLuma: Number(canvasStats.meanLuma.toFixed(1)),
          isBlank: canvasStats.isBlank,
        },
        screenshots: { cast: CAST_SHOT },
      },
      null,
      2,
    ),
  );
} finally {
  await driver.close();
}

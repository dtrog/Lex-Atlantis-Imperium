#!/usr/bin/env node
/**
 * Focused E2E proof for The Marble's Remains board.
 *
 * Split out of civic-role-open-world.mjs (Wave 5). Root cause of the crashes
 * that started in Wave 4: on macOS 26+ Background Task Management (BTM) treats
 * the real Google Chrome.app launched with --headless=new as a background app
 * with no visible UI, and loginwindow force-quits it (SIGTERM) about 30 s after
 * it transitions to non-foreground — surfacing as "CDP WebSocket closed" or
 * "CDP call timed out: Runtime.evaluate". The pre-Wave-4 civic run was shorter
 * than that window; adding the Asylum + Marble steps pushed it past it. This
 * focused run keeps every Marble assertion from that file while keeping both
 * runs well under ~30 s (civic ≈ 20 s, marble ≈ 16 s solo). Do not add long
 * sleeps here without re-checking that budget, and avoid running many of these
 * Chrome instances concurrently:
 *
 *   1. Boot the real production client at the citizen stage, open the 3D
 *      world, select The Marble from the landmark bar and assert the clean
 *      campaign dossier: Libitinarius, zero remains, 0/3 shrouded biers and
 *      the office-practica empty line.
 *   2. Open the real Save & Load archive, seed three remains into the autosave
 *      payload, Load Autosave, re-open The Marble and assert the live count,
 *      3/3 shrouded biers, the seeded Remains-board lines and wording.
 *   3. Capture docs/screenshots/marble-live.png and assert the canvas is not
 *      blank.
 *
 * Role panel/duties, duty sealing, the Water Rota-style office switch through
 * Save/Load, Asylum/Medicus and the role-panel captures stay in
 * civic-role-open-world.mjs.
 *
 * Usage:
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/marble-remains.mjs
 *   MARBLE_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/marble-remains.mjs
 */

import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, WORLD_CANVAS_SELECTOR, sleep } from './app-driver.mjs';
import { analyzePng } from './png-diff.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const MARBLE_SHOT = path.join(OUT_DIR, 'marble-live.png');
const SAVE_STORAGE_KEY = 'lex_atlantis_imperium_slots_v2';

const driver = await AppDriver.start({
  build: process.env.MARBLE_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});

try {
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'citizen' });
  await sleep(400);

  await driver.clickNavTab(/^3D Imperium$/i);
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="civic-role-panel"]')),
    8000,
    40,
    'Civic role panel did not mount in the 3D world',
  );
  await driver.waitForCanvasReady(WORLD_CANVAS_SELECTOR, 300, 300);
  await driver.waitFor(
    () => performance.getEntriesByType('resource').some((entry) => entry.name.includes('civic_quarter.glb')),
    10000,
    50,
    'Civic Quarter GLB was not requested',
  );
  await sleep(1600);

  // 1) Clean campaign (0 remains): The Marble opens the Libitinarius dossier
  // with an empty Remains board and no shrouded biers.
  const clickedMarble = await driver.cdp.evaluate(() => {
    const button = Array.from(document.querySelectorAll('button')).find((candidate) =>
      /The Marble · Libitinarius/i.test((candidate.textContent || '').replace(/\s+/g, ' ').trim()),
    );
    if (!button) return false;
    button.click();
    return true;
  });
  assert.equal(clickedMarble, true, 'The Marble landmark button was not found');
  await sleep(1200);
  const marbleEmpty = await driver.cdp.evaluate(() => {
    const dossier = document.querySelector('[data-testid="world3d-dossier"]');
    const board = dossier?.querySelector('[data-testid="marble-remains-board"]');
    return {
      id: dossier?.getAttribute('data-entity-id') || '',
      text: (dossier?.innerText || '').replace(/\s+/g, ' ').trim(),
      empty: (board?.querySelector('[data-testid="marble-remains-empty"]')?.textContent || '').trim(),
      hasBoard: Boolean(board),
    };
  });
  assert.equal(marbleEmpty.id, 'entity_libitinarius', 'The Marble landmark must select the Libitinarius dossier');
  assert.equal(marbleEmpty.hasBoard, true, 'The Libitinarius dossier must render the Remains board');
  assert.match(marbleEmpty.text, /Remains awaiting the rites: 0/, 'A clean campaign shows zero remains');
  assert.match(marbleEmpty.text, /0\/3 biers shrouded/, 'A clean campaign shrouds none of the three biers');
  assert.equal(marbleEmpty.empty, 'No remains await the rites.', 'The empty Remains board uses the office-practica line');

  // 2) Seed three remains through the real Save & Load archive: open Save,
  // write the seeded remains into the autosave payload, then Load Autosave.
  await driver.activateButtonByText(/^Save$/i);
  const saveDialog = '[aria-labelledby="save-load-modal-title"]';
  await driver.waitFor(
    () => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),
    5000,
    35,
    'Save dialog did not open for the seeded-remains proof',
  );
  await driver.waitFor(
    () =>
      Array.from(document.querySelectorAll('[aria-labelledby="save-load-modal-title"] button')).some((button) =>
        /^Load Autosave$/i.test((button.textContent || '').trim()),
      ),
    5000,
    35,
    'Save dialog did not offer Load Autosave',
  );
  await driver.cdp.evaluate((key) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const camp = archive?.autosave?.payload?.campaign;
    if (!camp) return;
    camp.remains = [
      { id: 'remains_e2e_1', name: 'Titus Varro', kind: 'other', cause: 'fell by the lion', cycle: 1, location: 'the sand' },
      { id: 'remains_e2e_2', name: 'A slave of the house', kind: 'slave', cause: 'worked to death', cycle: 1, location: 'the marble' },
      { id: 'remains_e2e_3', name: 'A prisoner of war', kind: 'prisoner', cause: 'executed by the Carnifex (Public Example)', cycle: 1, location: 'the marble' },
    ];
    localStorage.setItem(key, JSON.stringify(archive));
  }, SAVE_STORAGE_KEY);
  await driver.activateButtonByText(/^Load Autosave$/i, saveDialog);
  await driver.waitFor(
    () => !document.querySelector('[aria-labelledby="save-load-modal-title"]'),
    5000,
    35,
    'Save dialog did not close after loading the seeded autosave',
  );
  await sleep(650);

  // The load can land on another theater; make sure the 3D world is mounted.
  const worldMounted = await driver.cdp.evaluate(() =>
    Boolean(document.querySelector('[data-testid="civic-role-panel"]')),
  );
  if (!worldMounted) {
    await driver.clickNavTab(/^3D Imperium$/i);
  }
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="civic-role-panel"]')),
    7000,
    40,
    'The 3D world did not remount after loading the seeded autosave',
  );
  await driver.waitForCanvasReady(WORLD_CANVAS_SELECTOR, 300, 300);

  // The Marble — seeded with three remains: board lines, bier count, and the
  // live 3D slab capture.
  const clickedMarbleSeeded = await driver.cdp.evaluate(() => {
    const button = Array.from(document.querySelectorAll('button')).find((candidate) =>
      /The Marble · Libitinarius/i.test((candidate.textContent || '').replace(/\s+/g, ' ').trim()),
    );
    if (!button) return false;
    button.click();
    return true;
  });
  assert.equal(clickedMarbleSeeded, true, 'The Marble landmark button was not found after loading seeded remains');
  await sleep(1300);
  const marbleSeeded = await driver.cdp.evaluate(() => {
    const dossier = document.querySelector('[data-testid="world3d-dossier"]');
    const board = dossier?.querySelector('[data-testid="marble-remains-board"]');
    return {
      id: dossier?.getAttribute('data-entity-id') || '',
      text: (dossier?.innerText || '').replace(/\s+/g, ' ').trim(),
      lines: Array.from(board?.querySelectorAll('[data-testid^="marble-remains-"]') || [])
        .filter((element) => element.getAttribute('data-testid') !== 'marble-remains-empty')
        .map((element) => element.textContent?.replace(/\s+/g, ' ').trim() || ''),
    };
  });
  assert.equal(marbleSeeded.id, 'entity_libitinarius', 'Seeded Marble visit selects the Libitinarius dossier');
  assert.match(marbleSeeded.text, /Remains awaiting the rites: 3/, 'The dossier reads the live remains count');
  assert.match(marbleSeeded.text, /3\/3 biers shrouded/, 'Three remains shroud all three biers');
  assert.match(marbleSeeded.text, /Titus Varro/, 'The Remains board names the newest dead');
  assert.equal(marbleSeeded.lines.length, 3, 'The seeded Remains board renders one line per body');
  assert.ok(
    marbleSeeded.text.includes('awaiting the rites · Prisoner · executed by the Carnifex (Public Example) · cycle 1'),
    'The Remains board uses the office-practica wording',
  );
  // The 4.2 s system toast from loading the seeded autosave must clear before
  // the Marble capture; otherwise it covers the district plate.
  await sleep(4400);
  const marbleShot = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
  await writeFile(MARBLE_SHOT, marbleShot);
  const marbleStats = analyzePng(marbleShot);
  assert.ok(!marbleStats.isBlank, 'The Marble canvas capture must not be blank');
  assert.ok(
    marbleStats.nonBackgroundRatio > 0.08,
    `The Marble canvas capture should show substantial scene content (got ${marbleStats.nonBackgroundRatio})`,
  );

  await driver.clearErrorsAndAssertClean('marble-remains');
  console.log(
    JSON.stringify(
      {
        ok: true,
        seededVia: 'Save & Load autosave',
        marble: {
          empty: {
            dossierEntityId: marbleEmpty.id,
            emptyLine: marbleEmpty.empty,
            zeroRemainsLine: 'Remains awaiting the rites: 0',
            bierStats: '0/3 shrouded',
            hasBoard: marbleEmpty.hasBoard,
          },
          seeded: {
            dossierEntityId: marbleSeeded.id,
            count: 3,
            seededLines: marbleSeeded.lines,
            bierStats: '3/3 shrouded',
          },
          screenshot: MARBLE_SHOT,
          stats: { nonBackgroundRatio: marbleStats.nonBackgroundRatio, isBlank: marbleStats.isBlank },
        },
      },
      null,
      2,
    ),
  );
} finally {
  await driver.close();
}

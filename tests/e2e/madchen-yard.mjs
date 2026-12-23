#!/usr/bin/env node
/**
 * Wave 14 — The Mädchen Yard: the drill court, the Blender Vanguard and the
 * live Roll. Seeds an adult graduate, a girl in training and a candidate,
 * then proves the landmark, the roster entities, the yard board, the Vanguard
 * GLB swap, the trainer's proximity line, and a real screenshot.
 *
 * Run: E2E_CHROME_NO_SANDBOX=1 node tests/e2e/madchen-yard.mjs
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, analyzePng, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const SHOT = path.join(OUT_DIR, 'madchen-yard-live.png');
const SAVE_STORAGE_KEY = 'lex_atlantis_imperium_slots_v2';
const SAVE_DIALOG = '[aria-labelledby="save-load-modal-title"]';
const WORLD_CANVAS = '[data-testid="world3d-view"] canvas';

const driver = await AppDriver.start({
  build: process.env.CIVIC_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});

async function evaluateRetry(fnOrExpr, ...args) {
  let lastErr = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      return await driver.cdp.evaluate(fnOrExpr, ...args);
    } catch (err) {
      lastErr = err;
      await sleep(250);
    }
  }
  throw lastErr;
}

async function waitFor(fnOrExpr, timeoutMs, pollMs, message, args = []) {
  const deadline = Date.now() + timeoutMs;
  let lastErr = null;
  while (Date.now() < deadline) {
    try {
      const value = await evaluateRetry(fnOrExpr, ...args);
      if (value) return value;
    } catch (err) {
      lastErr = err;
    }
    await sleep(pollMs);
  }
  throw new Error(`${message} (after ${timeoutMs}ms)${lastErr ? ` [lastErr: ${lastErr.message}]` : ''}`);
}

const HEIR_BASE = {
  generation: 2,
  bornCycle: 0,
  parentSpouseName: 'Livia Corvus',
  inheritedTraitIds: [],
  potentialStats: {},
  doctrineFocus: 'Martial',
  isDesignatedHeir: false,
  tutoringLevel: 0,
  affinity: 22,
  politicalStance: 'Iron Tyranny',
  autonomyMood: 'Devoted',
  willingToJoinMission: false,
};

try {
  await driver.resetAndBoot('?autostart=1');
  await sleep(500);
  await waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-view"]')),
    9000,
    60,
    'The 3D world did not mount',
  );

  // ------------------------------------------------------------ seed through Save
  await driver.activateButtonByText(/^Save$/i);
  await waitFor(
    () => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),
    5000,
    40,
    'Save dialog did not open for the yard seed',
  );
  await waitFor(
    () =>
      Array.from(document.querySelectorAll('[aria-labelledby="save-load-modal-title"] button')).some(
        (button) => /^Load Autosave$/i.test((button.textContent || '').trim()),
      ),
    5000,
    40,
    'Save dialog did not offer Load Autosave',
  );
  const seeded = await evaluateRetry((key, base) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const camp = archive?.autosave?.payload?.campaign;
    if (!camp) return 'no autosave campaign';
    const gritty = { might: 20, agility: 22, intellect: 22, charisma: 24, cunning: 20, resilience: 22 };
    camp.dynasty = {
      ...camp.dynasty,
      spouseName: 'Livia Corvus',
      heirs: [
        {
          ...base,
          id: 'heir_e2e_lyra',
          name: 'Lyra Corvus',
          gender: 'female',
          stats: { ...gritty, might: 26, agility: 28, resilience: 30 },
          ageCycles: 20,
          madchen: { enrolled: true, trainingCycles: 4, graduated: true },
        },
        {
          ...base,
          id: 'heir_e2e_aemilia',
          name: 'Aemilia Vex',
          gender: 'female',
          stats: { ...gritty },
          ageCycles: 18,
          madchen: { enrolled: true, trainingCycles: 1, graduated: false },
        },
        {
          ...base,
          id: 'heir_e2e_cornelia',
          name: 'Cornelia Corvus',
          gender: 'female',
          stats: { ...gritty, might: 18, agility: 18, resilience: 20 },
          ageCycles: 18,
          doctrineFocus: 'Jurisprudence',
        },
      ],
    };
    localStorage.setItem(key, JSON.stringify(archive));
    return 'ok';
  }, SAVE_STORAGE_KEY, HEIR_BASE);
  assert.equal(seeded, 'ok', `The autosave seed must succeed (got ${seeded})`);
  await driver.activateButtonByText(/^Load Autosave$/i, SAVE_DIALOG);
  await waitFor(
    () => !document.querySelector('[aria-labelledby="save-load-modal-title"]'),
    5000,
    40,
    'Save dialog did not close after loading the yard seed',
  );
  await sleep(700);

  // ------------------------------------------------------------ landmark → yard
  await waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-landmark-madchen"]')),
    7000,
    50,
    'The Mädchen Yard landmark button did not mount',
  );
  await openWorldTravel(driver);
  await evaluateRetry(() => {
    document.querySelector('[data-testid="world3d-landmark-madchen"]')?.click();
  });
  await sleep(1200);
  await waitFor(
    () => Boolean(document.querySelector('[data-testid="madchen-yard-board"]')),
    6000,
    60,
    'The yard board did not mount after the landmark click',
  );
  await waitFor(
    () => Boolean(document.querySelector('[data-madchen-vanguard-loaded="1"]')),
    8000,
    60,
    'The Blender Mädchen Vanguard GLB did not swap into the yard slot',
  );
  await sleep(800);

  const readYard = () =>
    evaluateRetry(() => {
      const dossier = document.querySelector('[data-testid="world3d-dossier"]');
      const text = (testid) =>
        (document.querySelector(`[data-testid="${testid}"]`)?.textContent || '').replace(/\s+/g, ' ').trim();
      const rows = Array.from(document.querySelectorAll('[data-testid^="madchen-yard-row-"]')).map((row) =>
        (row.innerText || '').replace(/\s+/g, ' ').trim(),
      );
      return {
        entityId: dossier?.getAttribute('data-entity-id') || '',
        dossierText: (dossier?.innerText || '').replace(/\s+/g, ' ').trim(),
        boardText: text('madchen-yard-board'),
        rows,
        onRoll: text('madchen-yard-count'),
        elite: text('madchen-elite-count'),
        candidates: text('madchen-yard-candidates'),
        closing: text('madchen-yard-closing'),
        actionLabel: text('world3d-entity-action'),
        vanguardLoaded: Boolean(document.querySelector('[data-madchen-vanguard-loaded="1"]')),
      };
    });

  const yard = await readYard();
  assert.equal(yard.entityId, 'entity_madchen_yard', 'the yard landmark selects the yard dossier');
  assert.match(yard.onRoll, /On the roll 2/, 'two enrolled heirs are on the roll');
  assert.match(yard.elite, /Elite 1/, 'one graduated Mädchen carries the Elite mark');
  assert.equal(yard.rows.length, 2, 'the board lists exactly the two enrolled heirs');
  assert.match(yard.rows[0], /Lyra Corvus[\s\S]*Mädchen · Elite · Martial/i, 'the graduate is named and Elite');
  assert.match(yard.rows[1], /Aemilia Vex[\s\S]*Mädchen · Martial/i, 'the trainee is named and not yet Elite');
  assert.match(yard.candidates, /1 heir of promise waits for the yard: Cornelia Corvus\./, 'the candidate line names Cornelia');
  assert.match(yard.closing, /Grit 14 makes a candidate; 4 drills make a Mädchen\./, 'the closing copy states the rule');
  assert.match(yard.actionLabel, /Open the Mädchen Roll/i, 'the dossier action opens the existing polity theater');
  assert.equal(yard.vanguardLoaded, true, 'the Blender Vanguard GLB replaced the procedural stand-in');

  // Clean top-page capture: the yard landmark, the Vanguard in the slot, the
  // roll board and the tower bar, before the walk brings the bubble in.
  let canvasStats = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const png = await driver.captureCanvasPng('main canvas');
    canvasStats = analyzePng(png);
    if (!canvasStats.isBlank) break;
    await sleep(350);
  }
  assert.equal(canvasStats?.isBlank, false, 'the 3D yard canvas must not be blank');
  assert.ok(canvasStats.uniqueSampleColors > 4, 'the canvas carries real scene colour');
  await waitFor(
    () => !(document.body.innerText || '').includes('Loaded "'),
    6000,
    100,
    'The Loaded toast did not clear before the yard capture',
  );
  await evaluateRetry(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await sleep(450);
  await mkdir(OUT_DIR, { recursive: true });
  const topShot = await driver.cdp.send(
    'Page.captureScreenshot',
    { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1440, height: 1260, scale: 1 } },
    15000,
  );
  await writeFile(SHOT, Buffer.from(topShot.data, 'base64'));

  // The roster row selects the Vanguard directly and carries the same live board.
  await waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-roster-entity_madchen_vanguard"]')),
    5000,
    40,
    'The Vanguard roster row did not mount',
  );
  await evaluateRetry(() => {
    document.querySelector('[data-testid="world3d-roster-entity_madchen_vanguard"]')?.click();
  });
  await sleep(600);
  const vanguard = await readYard();
  assert.equal(vanguard.entityId, 'entity_madchen_vanguard', 'the roster selects the Vanguard dossier');
  assert.match(vanguard.dossierText, /Mädchen Vanguard/, 'the dossier names the Vanguard');
  assert.match(vanguard.candidates, /Cornelia Corvus/, 'the Vanguard dossier carries the same live roll');

  // ------------------------------------------------------------ proximity bubble
  // Walk south then east from the spawn (0, 1.8) at 5.4 m/s to the yard.
  await evaluateRetry(() => {
    const active = document.activeElement;
    if (active && typeof active.blur === 'function') active.blur();
  });
  await driver.cdp.keyDown('KeyS');
  await sleep(1850);
  await driver.cdp.keyUp('KeyS');
  await sleep(180);
  await driver.cdp.keyDown('KeyD');
  await sleep(1550);
  await driver.cdp.keyUp('KeyD');
  await waitFor(
    () => Boolean(document.querySelector('[data-testid="madchen-bubble"]')),
    6000,
    70,
    'The drillmaster proximity bubble did not wake near the yard',
  );
  const bubble = await evaluateRetry(() => ({
    text: (document.querySelector('[data-testid="madchen-bubble-text"]')?.textContent || '').replace(/\s+/g, ' ').trim(),
    all: (document.querySelector('[data-testid="madchen-bubble"]')?.innerText || '').replace(/\s+/g, ' ').trim(),
  }));
  assert.match(bubble.text, /Aemilia Vex is mine until the blade is hers\. 4 drills, and she walks out Elite\./, 'the trainer line tracks the live roll');
  assert.match(bubble.all, /DRILLMASTER VIBIA FEROX/i, 'the bubble names the drillmaster');
  assert.match(bubble.all, /MÄDCHEN/i, 'the bubble belongs to the Mädchen yard');

  await driver.clearErrorsAndAssertClean('madchen-yard');
  console.log(
    JSON.stringify(
      {
        ok: true,
        yard: {
          entityId: yard.entityId,
          onRoll: yard.onRoll,
          elite: yard.elite,
          rows: yard.rows,
          candidates: yard.candidates,
          actionLabel: yard.actionLabel,
          vanguardLoaded: yard.vanguardLoaded,
        },
        vanguardEntityId: vanguard.entityId,
        bubble,
        canvas: {
          width: canvasStats.width,
          height: canvasStats.height,
          uniqueSampleColors: canvasStats.uniqueSampleColors,
          nonBackgroundRatio: Number(canvasStats.nonBackgroundRatio.toFixed(3)),
          meanLuma: Number(canvasStats.meanLuma.toFixed(1)),
          isBlank: canvasStats.isBlank,
        },
        screenshot: SHOT,
      },
      null,
      2,
    ),
  );
} finally {
  await driver.close();
}

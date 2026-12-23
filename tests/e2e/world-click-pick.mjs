#!/usr/bin/env node
/**
 * Focused E2E proof: a REAL mouse click on the Three.js world canvas raycasts a
 * pickable and updates the dossier (not a roster button or landmark chip).
 *
 * Flow:
 *   1. Boot the seeded citizen campaign, enter 3D Imperium and click the
 *      "Imperium Overview" landmark chip so the camera sits at
 *      LANDMARK_CAMERAS.overview (pos [2.5, 26, 36] -> target [2.4, 1.0, -4.2], FOV 44).
 *   2. Project the arena floor centre (world 10.2, 0.16, 6.2) through that
 *      deterministic camera into canvas-relative pixels.
 *   3. Dispatch a real CDP Input.dispatchMouseEvent mouseMoved/mousePressed/
 *      mouseReleased sequence at that client point and assert
 *      [data-testid="world3d-dossier"] data-entity-id becomes entity_gladiator_arena.
 *   4. Double-click the same pickable: dossier stays, hero HUD never says MOVE.
 *   5. Click open ground (world 1.0, 0, 9.1): HUD `Sovereign: MOVE` and the dossier
 *      stays on the arena (ground clicks walk, they do not select).
 *
 * Run:  E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-click-pick.mjs
 * Env:  CIVIC_E2E_BUILD=1 / SWIFTSHADER=1 are forwarded like the other focused tests.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';
import { analyzePng } from './png-diff.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const LIVE_SHOT = path.join(OUT_DIR, 'world-click-pick-live.png');

const WORLD_CANVAS_SELECTOR = '[data-testid="world3d-view"] canvas';

/** LANDMARK_CAMERAS.overview in src/components/ImperiumWorld3DView.tsx. */
const OVERVIEW_CAMERA = {
  pos: [2.5, 26, 36],
  target: [2.4, 1.0, -4.2],
  fovDeg: 44,
};

/** Arena sand-floor centre/top: ARENA_CENTER_WORLD = (10.2, y, 6.2). */
const ARENA_PICK_WORLD = [10.2, 0.16, 6.2];
// Wave 8: the Sanctuarium Aetheris and the new pickables crowd the old
// south-lane point (0, 10.5). This narrow open patch between the sanctuary
// steps and the Marble court still raycasts to bare ground (verified with a
// screen-grid sweep of the overview camera).
const OPEN_GROUND_WORLD = [1.0, 0, 9.1];

/**
 * Project a world point to canvas-relative ratios through the app's overview
 * camera (three.js PerspectiveCamera lookAt with up [0,1,0], vertical FOV).
 * Returns { u, v } in [0,1] where u is from the left edge and v from the top.
 */
function projectOverview(world, aspect) {
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const norm = (a) => {
    const len = Math.hypot(a[0], a[1], a[2]);
    return [a[0] / len, a[1] / len, a[2] / len];
  };
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  // Camera basis: z points from target to eye, x right, y up.
  const z = norm(sub(OVERVIEW_CAMERA.pos, OVERVIEW_CAMERA.target));
  const x = norm(cross([0, 1, 0], z));
  const y = cross(z, x);
  const v = sub(world, OVERVIEW_CAMERA.pos);
  const cx = dot(v, x);
  const cy = dot(v, y);
  const cz = dot(v, z);
  assert.ok(cz < 0, 'projected point must be in front of the camera');
  const f = 1 / Math.tan(((OVERVIEW_CAMERA.fovDeg * Math.PI) / 180) / 2);
  const ndcX = ((f / aspect) * cx) / -cz;
  const ndcY = (f * cy) / -cz;
  return { u: ndcX * 0.5 + 0.5, v: 1 - (ndcY * 0.5 + 0.5) };
}

/** Project a world point and translate the ratio into current client pixels. */
async function projectToClient(driver, world) {
  const info = await driver.getCanvasInfo(WORLD_CANVAS_SELECTOR);
  assert.ok(info.found, `world canvas not found: ${WORLD_CANVAS_SELECTOR}`);
  assert.ok(info.width >= 200 && info.height >= 200, `world canvas too small: ${info.width}x${info.height}`);
  const { u, v } = projectOverview(world, info.width / info.height);
  assert.ok(u > 0.02 && u < 0.98 && v > 0.02 && v < 0.98, `projected point ${u},${v} is outside the canvas`);
  const x = info.x + info.width * u;
  const y = info.y + info.height * v;
  return { x, y, u, v, canvas: { x: info.x, y: info.y, width: info.width, height: info.height } };
}

async function readSelection(driver) {
  return await driver.cdp.evaluate(() => {
    const dossier = document.querySelector('[data-testid="world3d-dossier"]');
    const hud = document.querySelector('[data-testid="world3d-sovereign-state"]');
    return {
      entityId: dossier?.getAttribute('data-entity-id') || '',
      dossierText: (dossier?.innerText || '').replace(/\s+/g, ' ').trim(),
      hud: (hud?.textContent || '').trim(),
    };
  });
}

const driver = await AppDriver.start({
  build: process.env.CIVIC_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});

try {
  const t0 = Date.now();
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'citizen' });
  await driver.navigateToWorld3D();

  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-landmark-overview"]')),
    8000,
    40,
    'The Imperium Overview landmark chip did not mount',
  );
  await driver.waitFor(
    () => performance.getEntriesByType('resource').some((entry) => entry.name.includes('civic_quarter.glb')),
    10000,
    50,
    'The Civic Quarter GLB never finished loading',
  );
  await sleep(700);

  // The world may mount on the close-up vetting camera; the overview landmark
  // chip is a deterministic camera reset (it never selects an entity itself).
  await openWorldTravel(driver);
  await driver.clickButton(/Imperium Overview/i);
  await sleep(450);
  // Drop the autosave banner so it cannot cover anything (it is fixed at top centre).
  await driver.cdp.evaluate(() => {
    document.querySelector('button[aria-label="Dismiss notification"]')?.click();
  });

  const before = await readSelection(driver);
  assert.notEqual(before.entityId, '', 'The initial dossier must expose a data-entity-id');
  assert.notEqual(before.entityId, 'entity_gladiator_arena', 'Arena must not be selected before the canvas click');
  assert.match(before.hud, /Sovereign:\s*IDLE/i, 'The hero starts idle');

  // ---- 1. Real mouse click on the arena (canvas pixel from overview projection). ----
  const arena = await projectToClient(driver, ARENA_PICK_WORLD);
  const hitTag = await driver.cdp.evaluate((x, y) => {
    const el = document.elementFromPoint(x, y);
    return el ? `${el.tagName.toLowerCase()}${el === document.querySelector('[data-testid="world3d-view"] canvas') ? '#world-canvas' : ''}` : 'none';
  }, arena.x, arena.y);
  assert.equal(hitTag, 'canvas#world-canvas', `Something overlays the world canvas at ${arena.x},${arena.y}: ${hitTag}`);

  await driver.cdp.mouseClick(arena.x, arena.y);
  await driver.waitFor(
    () => document.querySelector('[data-testid="world3d-dossier"]')?.getAttribute('data-entity-id') === 'entity_gladiator_arena',
    2000,
    35,
    `Real canvas click at (${Math.round(arena.x)}, ${Math.round(arena.y)}) did not select entity_gladiator_arena`,
  );
  await sleep(350);
  const afterClick = await readSelection(driver);
  assert.equal(afterClick.entityId, 'entity_gladiator_arena', 'The dossier data-entity-id must be the raycast arena pickable');
  assert.ok(afterClick.dossierText.length > 0, 'The arena dossier must render text');
  assert.ok(!/NaN|undefined|null/.test(afterClick.dossierText), 'The arena dossier must not leak NaN/undefined/null');
  assert.match(afterClick.hud, /Sovereign:\s*IDLE/i, 'A single click on a pickable selects it without walking');
  const picked = {
    clickClient: { x: Math.round(arena.x * 10) / 10, y: Math.round(arena.y * 10) / 10 },
    ratio: { u: +arena.u.toFixed(4), v: +arena.v.toFixed(4) },
    canvas: arena.canvas,
    beforeEntityId: before.entityId,
    afterEntityId: afterClick.entityId,
    dossierText: afterClick.dossierText.slice(0, 160),
    hud: afterClick.hud,
  };

  // ---- 2. Double-clicking the same pickable must never walk the hero. ----
  await driver.cdp.mouseDoubleClick(arena.x, arena.y);
  let walkedOnDouble = false;
  let afterDouble = null;
  for (let i = 0; i < 10; i++) {
    await sleep(55);
    afterDouble = await readSelection(driver);
    if (/Sovereign:\s*MOVE/i.test(afterDouble.hud)) walkedOnDouble = true;
  }
  assert.equal(walkedOnDouble, false, `Double-clicking the arena pickable must not walk the hero (HUD: ${afterDouble?.hud})`);
  assert.equal(afterDouble.entityId, 'entity_gladiator_arena', 'Double-clicking the arena pickable keeps its dossier selected');

  // ---- 3. Clicking open ground walks the hero (real mouse events, no dossier change). ----
  const ground = await projectToClient(driver, OPEN_GROUND_WORLD);
  const groundHitTag = await driver.cdp.evaluate((x, y) => {
    const el = document.elementFromPoint(x, y);
    return el ? el.tagName.toLowerCase() : 'none';
  }, ground.x, ground.y);
  assert.equal(groundHitTag, 'canvas', `Open-ground click point ${ground.x},${ground.y} is not on the canvas (${groundHitTag})`);
  await driver.cdp.mouseClick(ground.x, ground.y);
  await driver.waitFor(
    () => /Sovereign:\s*MOVE/i.test(document.querySelector('[data-testid="world3d-sovereign-state"]')?.textContent || ''),
    1500,
    35,
    `Clicking open ground at (${Math.round(ground.x)}, ${Math.round(ground.y)}) did not start a walk (HUD never showed MOVE)`,
  );
  const walking = await readSelection(driver);
  assert.equal(walking.entityId, 'entity_gladiator_arena', 'A ground click must not change the dossier selection');
  // The hero should arrive and return to IDLE — proves the MOVE state was a real walk, not a stuck HUD.
  await driver.waitFor(
    () => /Sovereign:\s*IDLE/i.test(document.querySelector('[data-testid="world3d-sovereign-state"]')?.textContent || ''),
    5000,
    50,
    'The hero never returned to IDLE after walking to the ground click point',
  );
  const walked = {
    clickClient: { x: Math.round(ground.x * 10) / 10, y: Math.round(ground.y * 10) / 10 },
    ratio: { u: +ground.u.toFixed(4), v: +ground.v.toFixed(4) },
    hudDuringWalk: walking.hud,
    hudAfterWalk: (await readSelection(driver)).hud,
    entityIdUnchanged: walking.entityId,
  };

  // ---- 4. Evidence: live full-page capture showing the canvas selection + dossier. ----
  const canvasShot = await driver.captureCanvasPng(WORLD_CANVAS_SELECTOR);
  const canvasStats = analyzePng(canvasShot);
  assert.ok(!canvasStats.isBlank, 'The world canvas capture after the click must not be blank');
  assert.ok(canvasStats.nonBackgroundRatio > 0.08, `The world canvas capture should show scene content (got ${canvasStats.nonBackgroundRatio})`);
  // Reset scroll so sticky header/sidebar paint at the top of the beyond-viewport capture.
  await driver.cdp.evaluate(() => window.scrollTo(0, 0));
  await sleep(200);
  const shotMeta = await driver.cdp.evaluate(() => {
    const dossier = document.querySelector('[data-testid="world3d-dossier"]');
    const rect = dossier?.getBoundingClientRect();
    const dossierBottom = rect ? rect.bottom + window.scrollY : 0;
    return {
      width: window.innerWidth,
      height: Math.min(Math.ceil(dossierBottom + 24), Math.max(document.documentElement.scrollHeight, 1260)),
    };
  });
  const fullShot = await driver.cdp.send(
    'Page.captureScreenshot',
    {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: shotMeta.width, height: shotMeta.height, scale: 1 },
    },
    15000,
  );
  await writeFile(LIVE_SHOT, Buffer.from(fullShot.data, 'base64'));
  const fullStats = analyzePng(Buffer.from(fullShot.data, 'base64'));

  await driver.clearErrorsAndAssertClean('world-click-pick');
  console.log(
    JSON.stringify(
      {
        ok: true,
        pick: picked,
        doubleClick: { walkedOnDouble, entityId: afterDouble.entityId, hud: afterDouble.hud },
        walk: walked,
        canvas: { width: canvasStats.width, height: canvasStats.height, nonBackgroundRatio: canvasStats.nonBackgroundRatio },
        screenshot: { path: LIVE_SHOT, width: shotMeta.width, height: shotMeta.height, nonBackgroundRatio: fullStats.nonBackgroundRatio },
        elapsedMs: Date.now() - t0,
      },
      null,
      2,
    ),
  );
} finally {
  await driver.close();
}

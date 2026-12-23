#!/usr/bin/env node
/**
 * Living atmosphere art pass: GIMP-polished eclipse sky, tidal caustics
 * and Aquila hologram must load (never fall back) in the live 3D world,
 * and immersive mode must fill the viewport from keyboard and pointer.
 *
 *   node tests/e2e/living-atmosphere.mjs
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';
import { analyzePng } from './png-diff.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const WORLD = '[data-testid="world3d-view"]';
const ASSETS = [
  { file: 'aether-eclipse-sky.jpg', attr: 'data-atmosphere-sky-loaded', fallback: 'data-atmosphere-sky-fallback', minBytes: 250_000 },
  { file: 'tidal-caustics.jpg', attr: 'data-atmosphere-water-loaded', fallback: 'data-atmosphere-water-fallback', minBytes: 350_000 },
  { file: 'aquila-hologram.png', attr: 'data-atmosphere-aquila-loaded', fallback: 'data-atmosphere-aquila-fallback', minBytes: 500_000 },
];

async function writeShot(driver, file) {
  // Capture the real 1440x900 viewport. Chromium rejects oversized clips in
  // headless mode; the layout assertions below check the full-bleed geometry.
  const buf = await driver.cdp.captureScreenshot();
  await writeFile(path.join(OUT_DIR, file), buf);
  const png = analyzePng(buf);
  assert.equal(png.isBlank, false, `${file} must not be blank`);
  return { file: `docs/screenshots/${file}`, bytes: buf.length, width: png.width, height: png.height, colors: png.uniqueSampleColors };
}

async function readArtState(driver) {
  return driver.cdp.evaluate(() => {
    const holder = document.querySelector('[data-world-canvas]');
    const attrs = {};
    for (const attr of holder?.attributes || []) {
      if (/atmosphere.*(?:loaded|fallback)/.test(attr.name)) attrs[attr.name] = attr.value;
    }
    const resources = performance
      .getEntriesByType('resource')
      .filter((entry) => entry.name.includes('/textures/living-atmosphere/'))
      .map((entry) => ({
        file: entry.name.split('/').pop(),
        transferSize: entry.transferSize,
        decodedBodySize: entry.decodedBodySize,
      }));
    return { attrs, resources };
  });
}

async function theaterState(driver) {
  return driver.cdp.evaluate(() => {
    const root = document.querySelector('[data-testid="world3d-view"]');
    const stage = document.querySelector('[data-testid="world3d-stage"]');
    const canvas = document.querySelector('[data-world-canvas]');
    const canvasRect = canvas?.getBoundingClientRect();
    const stageRect = stage?.getBoundingClientRect();
    const aside = document.querySelector('[data-testid="world3d-dossier"]');
    return {
      immersive: root?.getAttribute('data-immersive') === 'true',
      nativeFullscreenStage: Boolean(document.fullscreenElement && stage && document.fullscreenElement === stage),
      nativeFullscreenElement: document.fullscreenElement?.tagName || null,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      canvas: canvasRect && { x: canvasRect.x, y: canvasRect.y, width: canvasRect.width, height: canvasRect.height },
      stage: stageRect && { x: stageRect.x, y: stageRect.y, width: stageRect.width, height: stageRect.height },
      asideDisplay: aside ? getComputedStyle(aside).display : null,
      exitButton: Boolean(document.querySelector('[data-testid="world3d-immersive-exit"]')),
      enterButton: Boolean(document.querySelector('[data-testid="world3d-immersive-enter"]')),
      bodyOverflow: document.body.style.overflow,
      bg: root ? getComputedStyle(root).backgroundColor : null,
    };
  });
}

await mkdir(OUT_DIR, { recursive: true });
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
    () => Boolean(document.querySelector('[data-testid="world3d-view"] canvas')),
    8000,
    40,
    'The 3D world canvas did not mount for the living-atmosphere proof',
  );
  assert.equal(
    await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="hud-fullscreen-toggle"]'))),
    true,
    'The persistent HUD must expose its browser-fullscreen toggle',
  );
  const attrs = ASSETS.map((asset) => asset.attr);
  await driver.waitFor(
    (names) => names.every((name) => document.querySelector(`[${name}="1"]`)),
    30000,
    80,
    'Not every living-atmosphere asset finished loading',
    [attrs],
  );
  await sleep(1100);

  const art = await readArtState(driver);
  for (const asset of ASSETS) {
    assert.equal(art.attrs[asset.attr], '1', `${asset.file} must set ${asset.attr}`);
    assert.equal(art.attrs[asset.fallback], undefined, `${asset.file} must not use its fallback`);
    const resource = art.resources.find((entry) => entry.file === asset.file);
    assert.ok(resource, `${asset.file} must appear in performance resources`);
    assert.ok(resource.transferSize >= asset.minBytes, `${asset.file} transferred too little: ${resource.transferSize}`);
  }

  // Overview view in the normal document layout, with the new sky/horizon.
  await openWorldTravel(driver);
  await driver.cdp.evaluate(() => document.querySelector('[data-testid="world3d-landmark-overview"]')?.click());
  await sleep(1900);
  await driver.cdp.evaluate(() => {
    document.querySelector('[data-world-canvas]')?.scrollIntoView({ block: 'start', behavior: 'instant' });
  });
  await sleep(900);
  const overviewShot = await writeShot(driver, 'living-atmosphere-overview.png');

  // Trusted pointer click => native fullscreen if available, CSS theater otherwise.
  await driver.clickSelector('[data-testid="world3d-immersive-enter"]');
  await driver.waitFor(
    () => document.querySelector('[data-testid="world3d-view"]')?.getAttribute('data-immersive') === 'true',
    3000,
    50,
    'Immersive mode did not activate after clicking its enter button',
  );
  await sleep(1400);
  const immersive = await theaterState(driver);
  assert.ok(immersive.canvas.width >= immersive.viewport.width - 2, `immersive canvas ${immersive.canvas.width} must span viewport ${immersive.viewport.width}`);
  assert.ok(immersive.canvas.height >= immersive.viewport.height * 0.78, `immersive canvas ${immersive.canvas.height} must dominate viewport height ${immersive.viewport.height}`);
  assert.ok(immersive.canvas.x <= 1 && immersive.canvas.y <= 1, 'immersive canvas must start at viewport origin');
  assert.equal(immersive.asideDisplay, 'none', 'dossier must be hidden in immersive mode');
  assert.equal(immersive.exitButton, true, 'immersive exit button must be present');
  assert.equal(immersive.enterButton, false, 'immersive enter button must be replaced');
  assert.equal(immersive.bodyOverflow, 'hidden', 'page scroll must lock behind the theater');
  const immersiveShot = await writeShot(driver, 'living-atmosphere-immersive.png');

  // Escape is the promised exit; verify state and layout return.
  await driver.cdp.keyTap('Escape');
  await driver.waitFor(
    () => document.querySelector('[data-testid="world3d-view"]')?.getAttribute('data-immersive') !== 'true',
    4000,
    60,
    'Escape did not leave immersive mode',
  );
  await sleep(900);
  const restored = await theaterState(driver);
  assert.equal(restored.immersive, false, 'normal layout must be restored after Escape');
  assert.equal(restored.enterButton, true, 'immersive enter button must return');
  assert.notEqual(restored.asideDisplay, 'none', 'dossier must return after Escape');
  assert.ok(restored.canvas.height < immersive.viewport.height * 0.88, 'normal layout should return to its document-sized canvas');
  const pauseOpened = await driver.cdp.evaluate(() => document.body.innerText.includes('Campaign Suspended'));
  assert.equal(pauseOpened, false, 'Escape used to leave immersive mode must not also open the pause dialog');

  // F opens the theater as a keyboard shortcut; its on-screen exit button closes it.
  await driver.cdp.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await driver.cdp.keyTap('KeyF');
  await driver.waitFor(
    () => document.querySelector('[data-testid="world3d-view"]')?.getAttribute('data-immersive') === 'true',
    3000,
    50,
    'F did not enter immersive mode',
  );
  await sleep(500);
  await driver.clickSelector('[data-testid="world3d-immersive-exit"]');
  await driver.waitFor(
    () => document.querySelector('[data-testid="world3d-view"]')?.getAttribute('data-immersive') !== 'true',
    3000,
    50,
    'The on-screen Exit Immersive button did not restore the page',
  );
  await sleep(700);
  assert.equal(
    await driver.cdp.evaluate(() => document.body.innerText.includes('Campaign Suspended')),
    false,
    'Exiting via the on-screen button must not open the pause dialog',
  );

  // Palace camera: show the Aquila hologram in its final location.
  await openWorldTravel(driver);
  await driver.cdp.evaluate(() => document.querySelector('[data-testid="world3d-landmark-palace"]')?.click());
  await driver.waitFor(
    () => document.querySelector('[data-testid="world3d-view"]')?.getAttribute('data-palace-subject-visible') === '1',
    5000,
    80,
    'Palace camera did not become active for the hologram screenshot',
  );
  await sleep(1900);
  await driver.cdp.evaluate(() => {
    document.querySelector('[data-world-canvas]')?.scrollIntoView({ block: 'start', behavior: 'instant' });
  });
  await sleep(900);
  const palaceShot = await writeShot(driver, 'living-atmosphere-palace.png');

  await driver.clearErrorsAndAssertClean('living-atmosphere');

  // The title screen has its own browser-fullscreen entry point.
  await driver.cdp.navigate(driver.baseUrl + '/');
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="title-fullscreen-toggle"]')),
    5000,
    80,
    'The title screen must expose its browser-fullscreen toggle',
  );
  const titleFullscreenToggle = true;
  await driver.clearErrorsAndAssertClean('living-atmosphere-title');

  console.log(JSON.stringify({
    ok: true,
    assets: art,
    overviewShot,
    immersiveLayout: immersive,
    immersiveShot,
    restored,
    palaceShot,
    titleFullscreenToggle,
  }, null, 2));
} finally {
  await driver.close();
}

#!/usr/bin/env node
/**
 * Wave 18 — four more image-mapped surfaces:
 *   • Asylum Isle court floor        (asylum_mindweb_mosaic.jpg)
 *   • Chancery of the Veil back wall (chancery_veil_velvet.jpg)
 *   • Mädchen training-yard floor    (madchen_drill_floor.jpg)
 *   • Palatium steps                 (palace_porphyry.jpg)
 *
 * Proves each real JPEG crossed the wire, its `data-…-texture-loaded="1"`
 * marker lands on the world container (no fallback marker), and captures one
 * live view per surface.
 *
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/texture-pass.mjs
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

/** Must stay in sync with src/components/world3d/worldTexturesWave18.ts. */
const EXPECTED = [
  { key: 'asylumMindwebMosaic', file: 'asylum_mindweb_mosaic.jpg', attr: 'data-asylum-mindweb-texture-loaded', fallbackAttr: 'data-asylum-mindweb-texture-fallback' },
  { key: 'chanceryVeilVelvet', file: 'chancery_veil_velvet.jpg', attr: 'data-chancery-veil-texture-loaded', fallbackAttr: 'data-chancery-veil-texture-fallback' },
  { key: 'madchenDrillFloor', file: 'madchen_drill_floor.jpg', attr: 'data-madchen-floor-texture-loaded', fallbackAttr: 'data-madchen-floor-texture-fallback' },
  { key: 'palacePorphyry', file: 'palace_porphyry.jpg', attr: 'data-palace-porphyry-texture-loaded', fallbackAttr: 'data-palace-porphyry-texture-fallback' },
];
const SHOTS = [
  { landmark: 'asylum', file: 'texture-pass-asylum-live.png', label: 'Asylum Isle court: eye-mandala opus sectile' },
  { landmark: 'chancery', file: 'texture-pass-chancery-live.png', label: 'Chancery back wall: violet veil velvet with gold thread' },
  { landmark: 'madchen', file: 'texture-pass-madchen-live.png', label: 'Mädchen training-yard drill floor: marble, basalt, crimson chevrons' },
  { landmark: 'palace', file: 'texture-pass-palace-live.png', label: 'Palatium steps: imperial porphyry with eagle-and-laurel inlay' },
];

async function readMarkers(driver) {
  return driver.cdp.evaluate(() => {
    const holder = document.querySelector('[data-testid="world3d-view"] canvas')?.parentElement;
    const attrs = {};
    for (const a of holder?.attributes || []) {
      if (a.name.startsWith('data-') && /texture|fallback/.test(a.name)) attrs[a.name] = a.value;
    }
    return attrs;
  });
}

async function readTextureResources(driver) {
  return driver.cdp.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .filter((entry) => /\/textures\/[^/]+\.jpg$/.test(entry.name))
      .map((entry) => ({ file: entry.name.replace(/^.*\//, ''), transferSize: entry.transferSize })),
  );
}

async function snap(driver, file) {
  await driver.cdp.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await sleep(500);
  const shot = await driver.cdp.send(
    'Page.captureScreenshot',
    { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1440, height: 1260, scale: 1 } },
    20000,
  );
  const buf = Buffer.from(shot.data, 'base64');
  await writeFile(path.join(OUT_DIR, file), buf);
  const analysis = analyzePng(buf);
  assert.equal(analysis.isBlank, false, `${file} should not be a blank capture`);
  return {
    file: `docs/screenshots/${file}`,
    bytes: buf.length,
    width: analysis.width,
    height: analysis.height,
    uniqueSampleColors: analysis.uniqueSampleColors,
  };
}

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
    'The 3D world canvas did not mount for the Wave-18 texture proof',
  );

  const attrs = EXPECTED.map((e) => e.attr);
  await driver.waitFor(
    (names) => names.every((attr) => document.querySelector(`[${attr}="1"]`)),
    25000,
    60,
    'Not all Wave-18 texture-loaded markers appeared (stale dist/ without Wave 18? rebuild, or CIVIC_E2E_BUILD=1)',
    [attrs],
  );
  await sleep(500);

  const markers = await readMarkers(driver);
  for (const spec of EXPECTED) {
    assert.equal(markers[spec.attr], '1', `${spec.key} must report ${spec.attr}="1" after a real load`);
    assert.equal(markers[spec.fallbackAttr], undefined, `${spec.key} must not set fallback ${spec.fallbackAttr}`);
  }

  const resources = await readTextureResources(driver);
  const transferred = {};
  for (const spec of EXPECTED) {
    const hit = resources.find((r) => r.file === spec.file);
    assert.ok(hit, `${spec.file} was not requested as a texture resource`);
    assert.ok(hit.transferSize > 50_000, `${spec.file} transferred only ${hit.transferSize} bytes`);
    transferred[spec.file] = hit.transferSize;
  }

  await mkdir(OUT_DIR, { recursive: true });
  const screenshots = {};
  for (const shot of SHOTS) {
    await openWorldTravel(driver);
    const clicked = await driver.cdp.evaluate((landmark) => {
      const button = document.querySelector(`[data-testid="world3d-landmark-${landmark}"]`);
      if (!button) return false;
      button.click();
      return true;
    }, shot.landmark);
    assert.equal(clicked, true, `landmark ${shot.landmark} was not found`);
    await sleep(1500);
    screenshots[shot.landmark] = { ...(await snap(driver, shot.file)), label: shot.label };
    const live = await readMarkers(driver);
    for (const spec of EXPECTED) {
      assert.equal(live[spec.attr], '1', `${spec.attr} dropped after visiting ${shot.landmark}`);
      assert.equal(live[spec.fallbackAttr], undefined, `${spec.fallbackAttr} appeared after visiting ${shot.landmark}`);
    }
  }

  await driver.clearErrorsAndAssertClean('texture-pass');
  console.log(JSON.stringify({ ok: true, markers, transferred, screenshots }, null, 2));
} finally {
  await driver.close();
}

#!/usr/bin/env node
/**
 * Focused E2E for Wave 6's texture expansion — seven image-mapped surfaces:
 *   • Nocturne back-bar mural   (nocturne_bar_still.jpg — copper still/bottles plate crop)
 *   • Nocturne bar front        (gilded_bronze.jpg)
 *   • Arena sand floor          (arena_sand.jpg)
 *   • Palace/civic plaza apron  (marble_opus.jpg)
 *   • Oxblood damask banners    (oxblood_damask.jpg — Basilica nave + Nocturne)
 *   • Marble columbarium wall   (basalt_ashlar.jpg)
 * plus the Wave-5 markers (rose decal, Atlantean marble apse backdrop).
 *
 * Every surface sets its `data-…-texture-loaded="1"` marker on the canvas
 * container only after its texture decoded; a failure would set the matching
 * `data-…-texture-fallback="1"` instead. This script proves the real bytes
 * were fetched, the markers are live, the fallback markers are absent, and
 * captures the Nocturne, arena, paving and marble views.
 *
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/texture-expansion.mjs
 *   CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/texture-expansion.mjs   # rebuild dist first
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';
import { CdpClient } from './cdp-client.mjs';
import { analyzePng } from './png-diff.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');

/** Must stay in sync with src/components/world3d/worldTextures.ts (src/game/worldTextures.test.ts guards the TS side). */
const EXPECTED = [
  { key: 'nocturneBarMural', file: 'nocturne_bar_still.jpg', attr: 'data-nocturne-bar-texture-loaded', fallbackAttr: 'data-nocturne-bar-texture-fallback' },
  { key: 'nocturneBarBronze', file: 'gilded_bronze.jpg', attr: 'data-bar-bronze-texture-loaded', fallbackAttr: 'data-bar-bronze-texture-fallback' },
  { key: 'arenaSand', file: 'arena_sand.jpg', attr: 'data-arena-sand-texture-loaded', fallbackAttr: 'data-arena-sand-texture-fallback' },
  { key: 'marblePaving', file: 'marble_opus.jpg', attr: 'data-marble-floor-texture-loaded', fallbackAttr: 'data-marble-floor-texture-fallback' },
  { key: 'oxbloodDamask', file: 'oxblood_damask.jpg', attr: 'data-damask-texture-loaded', fallbackAttr: 'data-damask-texture-fallback' },
  { key: 'basaltAshlar', file: 'basalt_ashlar.jpg', attr: 'data-basalt-texture-loaded', fallbackAttr: 'data-basalt-texture-fallback' },
];
const WAVE5 = [
  { key: 'basilicaRose', file: 'basilica_rose_window.glb', attr: 'data-rose-texture-loaded' },
  { key: 'atlanteanMarble', file: 'atlantean_marble.jpg', attr: 'data-marble-texture-loaded', fallbackAttr: 'data-marble-texture-fallback' },
];
const SHOTS = [
  { landmark: 'nocturne', file: 'texture-expansion-nocturne-live.png', label: 'Nocturne back-bar mural, damask banners and gilded bar front' },
  { landmark: 'gladiators', file: 'texture-expansion-arena-live.png', label: 'Amphitheatrum sand with the blood pools kept in place' },
  { landmark: 'vetting', file: 'texture-expansion-paving-live.png', label: 'Opus sectile marble apron before the palace steps' },
  { landmark: 'marble', file: 'texture-expansion-marble-live.png', label: 'Basalt-ashlar columbarium wall' },
];

/** Reads the markers from the world canvas' container (the ref the view sets them on). */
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
      .filter((entry) => /\/textures\/[^/]+\.jpg$|\/models\/basilica_rose_window\.glb$/.test(entry.name))
      .map((entry) => ({ file: entry.name.replace(/^.*\//, ''), transferSize: entry.transferSize })),
  );
}

async function snap(driver, file) {
  // Let the "Loaded …" toast clear so it never sits over the canvas header.
  await driver.waitFor(
    () => !(document.body.innerText || '').includes('Loaded "'),
    8000,
    100,
    `The Loaded toast did not clear before ${file}`,
  );
  await driver.cdp.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await sleep(500);
  const shot = await driver.cdp.send(
    'Page.captureScreenshot',
    { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1440, height: 1260, scale: 1 } },
    20000,
  );
  const buf = Buffer.from(shot.data, 'base64');
  const target = path.join(OUT_DIR, file);
  await writeFile(target, buf);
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

/**
 * Optional dev-server boot (TEXTURE_E2E_DEV=1). The default AppDriver.start
 * serves the pre-built dist/ (NODE_ENV=production) and only rebuilds it with
 * CIVIC_E2E_BUILD=1. For local iteration without touching dist/, spawn the same
 * server.ts with its Vite dev middleware on an ephemeral port and wrap it in an
 * AppDriver. CI / the normal run keeps using the built bundle.
 */
async function startDevDriver() {
  const port = await new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const p = probe.address().port;
      probe.close(() => resolve(p));
    });
  });
  const serverProc = spawn(path.join(REPO_ROOT, 'node_modules', '.bin', 'tsx'), ['server.ts'], {
    cwd: REPO_ROOT,
    env: { ...process.env, NODE_ENV: 'development', PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  serverProc.stdout.on('data', (d) => { log = (log + d).slice(-4000); });
  serverProc.stderr.on('data', (d) => { log = (log + d).slice(-4000); });
  const baseUrl = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 25_000;
  let ready = false;
  while (Date.now() < deadline && serverProc.exitCode === null) {
    try {
      const resp = await fetch(`${baseUrl}/`, { headers: { Connection: 'close' } });
      if (resp.ok) {
        await resp.text();
        ready = true;
        break;
      }
    } catch {
      /* retry */
    }
    await sleep(150);
  }
  if (!ready) {
    try { serverProc.kill('SIGKILL'); } catch { /* ignore */ }
    throw new Error(`texture-expansion dev server did not start:\n${log}`);
  }
  const cdp = await CdpClient.launch({ swiftshader: process.env.SWIFTSHADER === '1' });
  return new AppDriver({ port, baseUrl, serverProc, cdp, swiftshader: process.env.SWIFTSHADER === '1' });
}

const driver = process.env.TEXTURE_E2E_DEV === '1'
  ? await startDevDriver()
  : await AppDriver.start({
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
    'The 3D world canvas did not mount for the texture-expansion proof',
  );

  // Every Wave-6 texture and both Wave-5 markers must land on the container.
  const allAttrs = [...EXPECTED.map((e) => e.attr), ...WAVE5.map((e) => e.attr)];
  await driver.waitFor(
    (attrs) => attrs.every((attr) => document.querySelector(`[${attr}="1"]`)),
    25000,
    60,
    'Not all texture-loaded markers appeared (a stale dist/ without Wave 6? rebuild, or CIVIC_E2E_BUILD=1)',
    [allAttrs],
  );
  await sleep(500);

  const markers = await readMarkers(driver);
  for (const spec of [...EXPECTED, ...WAVE5]) {
    assert.equal(markers[spec.attr], '1', `${spec.key} must report ${spec.attr}="1" after a real load`);
  }
  for (const spec of [...EXPECTED, ...WAVE5]) {
    if (!spec.fallbackAttr) continue;
    assert.equal(markers[spec.fallbackAttr], undefined, `${spec.key} must not set its fallback marker ${spec.fallbackAttr}`);
  }

  // Prove the bytes really crossed the wire (not a cached empty 200 or a stub).
  const resources = await readTextureResources(driver);
  const transferred = {};
  for (const spec of [...EXPECTED, ...WAVE5]) {
    const hit = resources.find((r) => r.file === spec.file);
    assert.ok(hit, `${spec.file} was not requested as a texture resource`);
    assert.ok(hit.transferSize > 50_000, `${spec.file} transferred only ${hit.transferSize} bytes`);
    transferred[spec.file] = hit.transferSize;
  }

  await mkdir(OUT_DIR, { recursive: true });
  const screenshots = {};
  const markerSnapshot = {};
  for (const shot of SHOTS) {
    await openWorldTravel(driver);
    const clicked = await driver.cdp.evaluate((landmark) => {
      const button = document.querySelector(`[data-testid="world3d-landmark-${landmark}"]`);
      if (!button) return false;
      button.click();
      return true;
    }, shot.landmark);
    assert.equal(clicked, true, `landmark ${shot.landmark} was not found`);
    await sleep(1300);
    screenshots[shot.landmark] = { ...(await snap(driver, shot.file)), label: shot.label };
    // The markers must stay live while the landmark cameras move around.
    const live = await readMarkers(driver);
    for (const spec of EXPECTED) {
      assert.equal(live[spec.attr], '1', `${spec.attr} dropped after visiting ${shot.landmark}`);
      assert.equal(live[spec.fallbackAttr], undefined, `${spec.fallbackAttr} appeared after visiting ${shot.landmark}`);
    }
    markerSnapshot[shot.landmark] = live;
  }

  await driver.clearErrorsAndAssertClean('texture-expansion');
  console.log(
    JSON.stringify(
      {
        ok: true,
        markers,
        transferred,
        screenshots,
        landmarkMarkers: markerSnapshot,
      },
      null,
      2,
    ),
  );
} finally {
  await driver.close();
}

#!/usr/bin/env node
/**
 * Wave 7 — renderer draw-call / triangle budget proof.
 *
 * ImperiumWorld3DView publishes renderer.info on the world container at most
 * once per ~1s after renderFrame() (never per frame):
 *   data-world-draw-calls, data-world-triangles, data-world-lines,
 *   data-world-points, data-world-geometries, data-world-textures,
 *   data-world-perf-at
 *
 * This focused E2E boots the real production client at the citizen stage,
 * opens the 3D world, visits the landmark cameras (overview, offices,
 * gladiators, nocturne, marble, chancery), waits >1.5s after each jump and
 * for a fresh data-world-perf-at, then asserts the telemetry is numeric
 * non-zero and prints the measured table. It also probes the WebGL renderer
 * string (for the report environment) and captures
 * docs/screenshots/perf-budget-overview-live.png.
 *
 * Usage:
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-perf-budget.mjs
 *   CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-perf-budget.mjs
 *   SWIFTSHADER=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/world-perf-budget.mjs
 *
 * Keep the run short: on macOS 26+ Background Task Management force-quits
 * headless Chrome about 30 s after it goes non-foreground (see the header of
 * marble-remains.mjs). Six landmarks × ~1.6 s + boot stays under that.
 */

import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, WORLD_CANVAS_SELECTOR, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const OVERVIEW_SHOT = path.join(OUT_DIR, 'perf-budget-overview-live.png');

const LANDMARKS = ['overview', 'offices', 'gladiators', 'nocturne', 'marble', 'chancery'];
const SETTLE_MS = 1600; // > 1.5 s after each jump, as the budget contract requires
const IS_SWIFTSHADER = process.env.SWIFTSHADER === '1';

const driver = await AppDriver.start({
  build: process.env.CIVIC_E2E_BUILD === '1',
  swiftshader: IS_SWIFTSHADER,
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
    'The 3D world view did not mount',
  );
  await driver.waitForCanvasReady(WORLD_CANVAS_SELECTOR, 300, 300);
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-landmark-overview"]')),
    8000,
    40,
    'The landmark fast-travel bar did not mount',
  );
  await driver.waitFor(
    () => {
      const el = document.querySelector('[data-world-draw-calls]');
      return Boolean(el) && Number(el.getAttribute('data-world-draw-calls')) > 0;
    },
    8000,
    60,
    'Renderer telemetry (data-world-draw-calls) never became numeric non-zero',
  );

  const readTelemetry = () =>
    driver.cdp.evaluate(() => {
      const el = document.querySelector('[data-world-draw-calls]');
      const canvas = document.querySelector('main canvas');
      const rect = canvas ? canvas.getBoundingClientRect() : null;
      const n = (name) => {
        const raw = el ? el.getAttribute(name) : null;
        return raw === null || raw === '' ? NaN : Number(raw);
      };
      return {
        drawCalls: n('data-world-draw-calls'),
        triangles: n('data-world-triangles'),
        lines: n('data-world-lines'),
        points: n('data-world-points'),
        geometries: n('data-world-geometries'),
        textures: n('data-world-textures'),
        perfAt: n('data-world-perf-at'),
        canvasBuffer: canvas ? [canvas.width, canvas.height] : null,
        canvasCss: rect ? [Math.round(rect.width), Math.round(rect.height)] : null,
        viewport: [window.innerWidth, window.innerHeight],
        devicePixelRatio: window.devicePixelRatio,
      };
    });

  const rows = [];
  for (const landmark of LANDMARKS) {
    const before = await readTelemetry();
    await openWorldTravel(driver);
    const clicked = await driver.cdp.evaluate((id) => {
      const button = document.querySelector(`[data-testid="world3d-landmark-${id}"]`);
      if (!button) return false;
      button.click();
      return true;
    }, landmark);
    assert.equal(clicked, true, `Landmark button world3d-landmark-${landmark} was not found`);
    const jumpAt = Date.now();
    // Wait for a telemetry publication that happened AFTER the camera jump.
    await driver.waitFor(
      (prev) => {
        const el = document.querySelector('[data-world-draw-calls]');
        if (!el) return false;
        const at = Number(el.getAttribute('data-world-perf-at'));
        return Number.isFinite(at) && at > 0 && at !== prev;
      },
      8000,
      50,
      `Telemetry (data-world-perf-at) did not refresh after jumping to ${landmark}`,
      [before.perfAt],
    );
    const remaining = SETTLE_MS - (Date.now() - jumpAt);
    if (remaining > 0) await sleep(remaining);
    const sample = await readTelemetry();
    assert.ok(
      Number.isFinite(sample.perfAt) && sample.perfAt > before.perfAt,
      `${landmark}: data-world-perf-at must freshen after the jump (before=${before.perfAt}, after=${sample.perfAt})`,
    );
    for (const key of ['drawCalls', 'triangles', 'geometries', 'textures']) {
      assert.ok(
        Number.isFinite(sample[key]) && sample[key] > 0,
        `${landmark}: ${key} must be numeric non-zero (got ${sample[key]})`,
      );
    }
    for (const key of ['lines', 'points']) {
      assert.ok(
        Number.isFinite(sample[key]) && sample[key] >= 0,
        `${landmark}: ${key} must be numeric (got ${sample[key]})`,
      );
    }
    assert.ok(
      (sample.canvasCss?.[0] ?? 0) >= 300 && (sample.canvasCss?.[1] ?? 0) >= 300,
      `${landmark}: world canvas must be laid out (got ${JSON.stringify(sample.canvasCss)})`,
    );
    rows.push({ landmark, ...sample });

    // The canonical live shot is the GPU run; the software run never overwrites it.
    if (landmark === 'overview' && !IS_SWIFTSHADER) {
      await mkdir(OUT_DIR, { recursive: true });
      const shot = await driver.cdp.captureScreenshot();
      await writeFile(OVERVIEW_SHOT, shot);
    }
  }

  // Probe the WebGL adapter after all samples so it cannot perturb the world.
  const environment = await driver.cdp.evaluate(() => {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    let renderer = null;
    let vendor = null;
    let version = null;
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      vendor = ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
      version = gl.getParameter(gl.VERSION);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    return {
      renderer,
      vendor,
      version,
      userAgent: navigator.userAgent,
      viewport: [window.innerWidth, window.innerHeight],
      devicePixelRatio: window.devicePixelRatio,
    };
  });

  const header = ['landmark', 'drawCalls', 'triangles', 'geometries', 'textures', 'lines', 'points'];
  const table = [
    header.map((h) => h.padEnd(h === 'landmark' ? 12 : 11)).join(' '),
    header.map((h) => '-'.repeat(h === 'landmark' ? 12 : 11)).join(' '),
    ...rows.map((r) =>
      [
        String(r.landmark).padEnd(12),
        String(r.drawCalls).padEnd(11),
        String(r.triangles).padEnd(11),
        String(r.geometries).padEnd(11),
        String(r.textures).padEnd(11),
        String(r.lines).padEnd(11),
        String(r.points).padEnd(11),
      ].join(' '),
    ),
  ].join('\n');
  console.log(`\nRenderer budget telemetry (renderer.info after renderFrame, sampled ~1/s):\n${table}\n`);
  console.log(
    JSON.stringify(
      {
        ok: true,
        swiftshader: IS_SWIFTSHADER,
        environment,
        canvas: { buffer: rows[0].canvasBuffer, css: rows[0].canvasCss },
        rows,
        screenshot: IS_SWIFTSHADER ? null : path.relative(REPO_ROOT, OVERVIEW_SHOT),
      },
      null,
      2,
    ),
  );
} finally {
  await driver.close();
}

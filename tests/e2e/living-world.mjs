#!/usr/bin/env node
/**
 * Living-world proof: the ocean waves, shore foam, citizen idles, lamp flicker
 * and windblown banners are present in the built game, and the scene is
 * measurably calmer under prefers-reduced-motion.
 *
 *   CIVIC_E2E_BUILD=1 node tests/e2e/living-world.mjs
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';
import { analyzePng, decodePng, diffPng } from './png-diff.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const WORLD = '[data-testid="world3d-view"]';
const CANVAS = '[data-world-canvas]';
const MARKER = 'ocean+citizens+lamps+wind';

async function writeShot(driver, name) {
  const buf = await driver.cdp.captureScreenshot();
  await writeFile(path.join(OUT_DIR, name), buf);
  const png = analyzePng(buf);
  assert.equal(png.isBlank, false, name + ' must not be blank');
  return { name, buf, png };
}

function rectDiff(a, b, rect, threshold = 10) {
  const A = decodePng(a), B = decodePng(b);
  let changed = 0, total = 0, sum = 0;
  for (let y = rect.y; y < rect.y + rect.h; y += 1) {
    for (let x = rect.x; x < rect.x + rect.w; x += 1) {
      const i = (y * A.width + x) * 4;
      const d = Math.max(Math.abs(A.rgba[i] - B.rgba[i]), Math.abs(A.rgba[i+1] - B.rgba[i+1]), Math.abs(A.rgba[i+2] - B.rgba[i+2]));
      sum += d; total += 1; if (d > threshold) changed += 1;
    }
  }
  return { changed, total, ratio: changed / total, mean: sum / total };
}

async function bootLivingWorld(driver, reducedMotion) {
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'citizen', reducedMotion });
  await sleep(420);
  if (!(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="world3d-view"]'))))) {
    await driver.clickNavTab(/^3D Imperium$/i);
  }
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"] canvas')), 12000, 60, 'world canvas did not mount');
  await driver.waitFor(() => Boolean(
    document.querySelector('[data-atmosphere-sky-loaded="1"]') &&
    document.querySelector('[data-atmosphere-water-loaded="1"]') &&
    document.querySelector('[data-atmosphere-aquila-loaded="1"]')
  ), 40000, 100, 'living atmosphere textures did not load');
  await openWorldTravel(driver);
  await driver.cdp.evaluate(() => document.querySelector('[data-testid="world3d-landmark-overview"]')?.click());
  await sleep(1900);
  await driver.cdp.evaluate(() => document.querySelector('[data-world-canvas]')?.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await sleep(1200);
  const state = await driver.cdp.evaluate(() => {
    const holder = document.querySelector('[data-world-canvas]');
    return {
      sea: holder?.getAttribute('data-atmosphere-sea-motion') || null,
      foam: holder?.getAttribute('data-atmosphere-foam-ribbons') || null,
      motion: holder?.getAttribute('data-living-world-motion') || null,
      reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    };
  });
  assert.equal(state.sea, '1', 'animated sea surface marker must be present');
  assert.equal(state.foam, '3', 'three shore-foam ribbons must exist');
  assert.equal(state.motion, MARKER, 'living-world motion layer must be active');
  assert.equal(state.reduced, reducedMotion, 'reduced-motion media emulation must be active');
  return state;
}

async function measureFrames(driver) {
  const first = await writeShot(driver, 'living-world-motion-a.png');
  await sleep(1300);
  const second = await writeShot(driver, 'living-world-motion-b.png');
  const diff = diffPng(first.buf, second.buf, 10);
  // Left-lower perimeter of the overview is mostly open sea; assert the swell is
  // actually moving there, not just glowing motes in the sky.
  const water = rectDiff(first.buf, second.buf, { x: 276, y: 480, w: 150, h: 145 }, 10);
  return { first, second, diff, water };
}

const driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1' });
try {
  await mkdir(OUT_DIR, { recursive: true });
  await bootLivingWorld(driver, false);
  const normal = await measureFrames(driver);
  assert.ok(normal.diff.diffRatio > 0.015, 'living world must visibly animate between frames');
  assert.ok(normal.diff.maxChannelDelta > 30, 'animation must cause visible pixel change');
  assert.ok(normal.water.ratio > 0.015, 'open sea region must itself change between frames');
  await driver.clearErrorsAndAssertClean('living-world-normal');

  await bootLivingWorld(driver, true);
  const reduced = await measureFrames(driver);
  assert.ok(reduced.diff.diffRatio > 0, 'reduced-motion keeps a minimal breathing scene rather than a blank screenshot');
  assert.ok(reduced.diff.diffRatio < normal.diff.diffRatio * 0.7,
    'prefers-reduced-motion must materially reduce motion');
  assert.ok(reduced.water.ratio < normal.water.ratio * 0.4,
    'the sea surface must calm down under reduced motion');
  await driver.clearErrorsAndAssertClean('living-world-reduced');

  console.log(JSON.stringify({
    ok: true,
    marker: MARKER,
    normal: { diff: normal.diff, water: normal.water, shotA: normal.first.name, shotB: normal.second.name },
    reduced: { diff: reduced.diff, water: reduced.water },
  }, null, 2));
} finally {
  await driver.close();
}

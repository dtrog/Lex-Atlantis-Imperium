#!/usr/bin/env node
/**
 * W2-PALACE-01 — the Palatium stage proof.
 *
 * Frames Imperator Aurelian on a real throne dais in front of the cased
 * basalt hall, under a controlled brass dome; measures the dome crop and the
 * rendered subject height, and captures docs/screenshots/palace-throne-live.png.
 *
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/palace-throne.mjs
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';
import { decodePng } from './png-diff.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const SHOT = path.join(OUT_DIR, 'palace-throne-live.png');
// Art Director crop for the dome, in 1440-wide CSS pixels (1440×1260 capture).
const DOME_CROP = { x0: 640, y0: 600, x1: 1060, y1: 800 };

function measureCrop(png, { x0, y0, x1, y1 }) {
  const { width, height, rgba } = decodePng(png);
  assert.ok(x0 >= 0 && y0 >= 0 && x1 <= width && y1 <= height, 'dome crop must stay inside the capture');
  let sum = 0;
  let bright = 0;
  let n = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * width + x) * 4;
      const luma = 0.2126 * rgba[i] + 0.7152 * rgba[i + 1] + 0.0722 * rgba[i + 2];
      sum += luma;
      if (luma > 200) bright++;
      n++;
    }
  }
  return {
    meanLuma: Math.round((sum / n) * 10) / 10,
    brightFraction: Math.round((bright / n) * 1000) / 1000,
    pixels: n,
  };
}

async function readReadout(driver) {
  return driver.cdp.evaluate(() => {
    const view = document.querySelector('[data-testid="world3d-view"]');
    const holder = view?.querySelector('canvas')?.parentElement ?? null;
    return {
      visible: view?.getAttribute('data-palace-subject-visible') ?? null,
      height: holder?.getAttribute('data-palace-subject-height') ?? null,
      hallAshlar: holder?.getAttribute('data-palace-hall-ashlar') ?? null,
      porphyryLoaded: holder?.getAttribute('data-palace-porphyry-texture-loaded') ?? null,
      porphyryFallback: holder?.getAttribute('data-palace-porphyry-texture-fallback') ?? null,
    };
  });
}

const driver = await AppDriver.start({
  build: process.env.CIVIC_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});

try {
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'citizen' });
  await sleep(500);
  if (!(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="world3d-view"]'))))) {
    await driver.clickNavTab(/^3D Imperium$/i);
  }
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-view"] canvas')),
    8000,
    40,
    'The 3D world canvas did not mount for the palace proof',
  );
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-landmark-palace"]')),
    10000,
    40,
    'The palace landmark button did not appear',
  );

  await openWorldTravel(driver);
  const clicked = await driver.cdp.evaluate(() => {
    const button = document.querySelector('[data-testid="world3d-landmark-palace"]');
    if (!button) return false;
    button.click();
    return true;
  });
  assert.equal(clicked, true, 'palace landmark button should be clickable');

  await driver.waitFor(
    () => {
      const view = document.querySelector('[data-testid="world3d-view"]');
      const holder = view?.querySelector('canvas')?.parentElement;
      return (
        view?.getAttribute('data-palace-subject-visible') === '1' &&
        Boolean(holder?.getAttribute('data-palace-subject-height')) &&
        holder?.getAttribute('data-palace-hall-ashlar') === '1' &&
        holder?.getAttribute('data-palace-porphyry-texture-loaded') === '1'
      );
    },
    30000,
    60,
    'Palace stage readout (subject, height, basalt ashlar, porphyry inlay) did not settle (stale dist? rebuild)',
  );
  await sleep(1400);

  const readout = await readReadout(driver);
  assert.equal(readout.visible, '1', 'the palace camera should publish data-palace-subject-visible="1"');
  assert.equal(readout.hallAshlar, '1', 'the hall face should use the basalt ashlar texture');
  assert.equal(readout.porphyryLoaded, '1', 'the palace porphyry sheet should load');
  assert.equal(readout.porphyryFallback, null, 'the porphyry sheet must not be on its fallback');
  const subjectHeight = Number(readout.height);
  assert.ok(
    Number.isFinite(subjectHeight) && subjectHeight >= 150,
    `Imperator body should be at least 150 px tall on the 752 px canvas (readout ${readout.height})`,
  );

  await driver.cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }, 20000).catch(() => null);
  const shot = await driver.cdp.send(
    'Page.captureScreenshot',
    { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1440, height: 1260, scale: 1 } },
    20000,
  );
  const buf = Buffer.from(shot.data, 'base64');
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(SHOT, buf);

  const dome = measureCrop(buf, DOME_CROP);
  assert.ok(dome.meanLuma <= 110, `dome crop mean luma ${dome.meanLuma} should be ≤ 110`);
  assert.ok(dome.brightFraction < 0.05, `dome crop share above 200 luma ${dome.brightFraction} should be < 5%`);

  await driver.clearErrorsAndAssertClean('palace-throne');
  console.log(
    JSON.stringify(
      {
        ok: true,
        readout: { ...readout, subjectHeightPx: subjectHeight },
        domeCrop: { ...DOME_CROP, ...dome },
        screenshot: 'docs/screenshots/palace-throne-live.png',
        bytes: buf.length,
      },
      null,
      2,
    ),
  );
} finally {
  await driver.close();
}
